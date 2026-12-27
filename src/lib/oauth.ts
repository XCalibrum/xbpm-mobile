import { AppError, serverMessage } from "./errors";
import { challengeFor, createState, createVerifier } from "./pkce";
import { isTrustedUrl } from "./server";

/**
 * Sign in to XBPM with OAuth 2.0 Authorization Code and PKCE (RFC 8252 for native apps). The system browser
 * (ASWebAuthenticationSession on iOS, Custom Tabs on Android) shows the XBPM sign in and consent pages, the code
 * comes back on the app's private scheme `pl.calibrum.xbpm:/oauth`, which XBPM accepts only for this app.
 */

export const CLIENT_ID = "xbpm-mobile";
export const REDIRECT_URI = "pl.calibrum.xbpm:/oauth";
export const SCOPES = "processes.read runs.start runs.read";
/** Asked for only when the server offers them (an older XBPM refuses an unknown scope). */
export const EXTRA_SCOPES = ["tasks.read", "tasks.decide", "files.write", "agents.chat", "pilots.use"] as const;
const TOKEN_PATH = "/api/ext/oauth/token";

export type FetchFn = typeof fetch;

export interface Metadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  revocation_endpoint?: string;
  scopes_supported?: string[];
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope?: string;
}

/** Opens the system browser on the sign in page and returns the address XBPM sent the browser back to. */
export type OpenAuth = (url: string, redirectUri: string) => Promise<{ type: "success"; url: string } | { type: string }>;

function timeout(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(ms) : undefined;
}

/** Reads the authorization server metadata (RFC 8414) of the XBPM the person typed. */
export async function discover(server: string, fetchFn: FetchFn = fetch): Promise<Metadata> {
  let res: Response;
  try {
    res = await fetchFn(`${server}/.well-known/oauth-authorization-server`, {
      headers: { Accept: "application/json" },
      signal: timeout(15_000),
    });
  } catch {
    throw new AppError("network", { server });
  }
  if (res.status === 404) {
    const err = await serverMessage(res);
    throw new AppError(err?.code === "not_found" ? "disabled" : "notXbpm");
  }
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) throw new AppError("notXbpm");
  const meta = (await res.json()) as Partial<Metadata> & { code_challenge_methods_supported?: string[] };
  const supported = Array.isArray(meta.scopes_supported)
    ? meta.scopes_supported.filter((x): x is string => typeof x === "string").slice(0, 50)
    : undefined;
  const endpoints = [meta.authorization_endpoint, meta.token_endpoint];
  if (
    !endpoints.every((u): u is string => typeof u === "string" && isTrustedUrl(u)) ||
    !meta.token_endpoint?.endsWith(TOKEN_PATH) ||
    !(meta.code_challenge_methods_supported ?? []).includes("S256")
  ) {
    throw new AppError("notXbpm");
  }
  const revocation = meta.revocation_endpoint && isTrustedUrl(meta.revocation_endpoint) ? meta.revocation_endpoint : undefined;
  return {
    issuer: String(meta.issuer ?? ""),
    authorization_endpoint: meta.authorization_endpoint as string,
    token_endpoint: meta.token_endpoint,
    revocation_endpoint: revocation,
    scopes_supported: supported,
  };
}

/** Scopes the app asks for: the extra ones only when this XBPM knows them. */
export function scopesFor(meta: Metadata): string {
  const known = meta.scopes_supported ?? [];
  return [SCOPES, ...EXTRA_SCOPES.filter((s) => known.includes(s))].join(" ");
}

/** Address of the XBPM API: the token endpoint without its path (through the bridge it is the public address). */
export function apiBase(meta: Metadata): string {
  return meta.token_endpoint.slice(0, -TOKEN_PATH.length);
}

async function tokenCall(meta: Metadata, form: Record<string, string>, fetchFn: FetchFn): Promise<Tokens> {
  let res: Response;
  try {
    res = await fetchFn(meta.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams(form).toString(),
      signal: timeout(20_000),
    });
  } catch {
    throw new AppError("network", { server: new URL(meta.token_endpoint).host });
  }
  if (!res.ok) {
    const err = await serverMessage(res);
    if (err?.code === "invalid_grant" || res.status === 401) throw new AppError("signedOut");
    if (res.status === 404) throw new AppError("disabled");
    throw new AppError("http", { status: String(res.status) });
  }
  const body = (await res.json()) as Partial<Tokens>;
  if (typeof body.access_token !== "string" || typeof body.refresh_token !== "string") throw new AppError("notXbpm");
  return {
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_in: Number(body.expires_in) || 900,
    scope: body.scope,
  };
}

export function refresh(meta: Metadata, refreshToken: string, fetchFn: FetchFn = fetch): Promise<Tokens> {
  return tokenCall(meta, { grant_type: "refresh_token", refresh_token: refreshToken, client_id: CLIENT_ID }, fetchFn);
}

/** Tells XBPM to forget the refresh token (sign out). Errors are ignored: the token is dropped on the phone anyway. */
export async function revoke(meta: Metadata, refreshToken: string, fetchFn: FetchFn = fetch): Promise<void> {
  if (!meta.revocation_endpoint) return;
  try {
    await fetchFn(meta.revocation_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken, client_id: CLIENT_ID }).toString(),
      signal: timeout(10_000),
    });
  } catch {
    // offline: the grant can still be removed in XBPM, Connected apps
  }
}

export function authorizeUrl(meta: Metadata, state: string, challenge: string): string {
  const url = new URL(meta.authorization_endpoint);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: scopesFor(meta),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return url.href;
}

/** Query parameters of the return address (`pl.calibrum.xbpm:/oauth?code=...&state=...`). */
export function returnParams(url: string): URLSearchParams {
  const q = url.indexOf("?");
  return new URLSearchParams(q < 0 ? "" : url.slice(q + 1).split("#")[0]);
}

/** Full sign in: browser, code with the right `state`, token exchange. */
export async function login(meta: Metadata, openAuth: OpenAuth, fetchFn: FetchFn = fetch): Promise<Tokens> {
  const verifier = createVerifier();
  const state = createState();
  const result = await openAuth(authorizeUrl(meta, state, await challengeFor(verifier)), REDIRECT_URI);
  if (result.type !== "success" || !("url" in result)) throw new AppError("cancelled");
  const params = returnParams(result.url);
  if (params.get("state") !== state) throw new AppError("state");
  const error = params.get("error");
  const code = params.get("code");
  if (!code) throw new AppError(error === "access_denied" ? "denied" : "http", { status: error ?? "invalid_request" });
  return tokenCall(
    meta,
    { grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, client_id: CLIENT_ID, code_verifier: verifier },
    fetchFn,
  );
}
