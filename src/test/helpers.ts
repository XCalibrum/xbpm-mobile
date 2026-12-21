import type { FetchFn, Metadata } from "../lib/oauth";

export const META: Metadata = {
  issuer: "https://xbpm.example.com",
  authorization_endpoint: "https://xbpm.example.com/oauth/authorize",
  token_endpoint: "https://xbpm.example.com/api/ext/oauth/token",
  revocation_endpoint: "https://xbpm.example.com/api/ext/oauth/revoke",
  scopes_supported: ["processes.read", "runs.start", "runs.read", "tasks.read"],
};

export interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
}

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

/** A fetch that answers from a list of handlers and records the calls. */
export function fakeFetch(handler: (call: Call) => Response | Promise<Response>): { fetch: FetchFn; calls: Call[] } {
  const calls: Call[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof init?.body === "string" ? init.body : "",
    };
    calls.push(call);
    return handler(call);
  }) as FetchFn;
  return { fetch, calls };
}
