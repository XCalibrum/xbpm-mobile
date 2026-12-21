import { createHash } from "node:crypto";
import { AppError } from "../errors";
import { authorizeUrl, CLIENT_ID, discover, login, REDIRECT_URI, returnParams, scopesFor } from "../oauth";
import { challengeFor } from "../pkce";
import { fakeFetch, json, META } from "../../test/helpers";

jest.mock("expo-crypto", () => {
  const { createHash: hash, randomBytes } = jest.requireActual<typeof import("node:crypto")>("node:crypto");
  return {
    CryptoDigestAlgorithm: { SHA256: "SHA-256" },
    CryptoEncoding: { BASE64: "base64" },
    getRandomBytes: (n: number) => new Uint8Array(randomBytes(n)),
    digestStringAsync: async (_alg: string, data: string) => hash("sha256").update(data).digest("base64"),
  };
});

const WELL_KNOWN = {
  issuer: META.issuer,
  authorization_endpoint: META.authorization_endpoint,
  token_endpoint: META.token_endpoint,
  revocation_endpoint: META.revocation_endpoint,
  scopes_supported: ["processes.read", "runs.start", "runs.read", "tasks.read", "agents.chat"],
  code_challenge_methods_supported: ["S256"],
};

describe("discover", () => {
  it("reads the metadata and keeps only trusted endpoints", async () => {
    const { fetch, calls } = fakeFetch(() => json(200, WELL_KNOWN));
    const meta = await discover("https://xbpm.example.com", fetch);
    expect(calls[0]!.url).toBe("https://xbpm.example.com/.well-known/oauth-authorization-server");
    expect(meta.token_endpoint).toBe(META.token_endpoint);
    expect(scopesFor(meta)).toBe("processes.read runs.start runs.read tasks.read agents.chat");
  });

  it("tells a turned off API from a server that is not XBPM", async () => {
    const off = fakeFetch(() => json(404, { error: { code: "not_found", message: "" } }));
    await expect(discover("https://a.example.com", off.fetch)).rejects.toMatchObject({ code: "disabled" });
    const other = fakeFetch(() => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }));
    await expect(discover("https://a.example.com", other.fetch)).rejects.toMatchObject({ code: "notXbpm" });
    const plain = fakeFetch(() => json(200, { ...WELL_KNOWN, token_endpoint: "http://evil.example.com/api/ext/oauth/token" }));
    await expect(discover("https://a.example.com", plain.fetch)).rejects.toMatchObject({ code: "notXbpm" });
  });

  it("reports a network problem with the server name", async () => {
    const { fetch } = fakeFetch(() => {
      throw new TypeError("offline");
    });
    await expect(discover("https://a.example.com", fetch)).rejects.toMatchObject({ code: "network", params: { server: "https://a.example.com" } });
  });
});

describe("login", () => {
  it("opens the consent page with PKCE and exchanges the code from the private scheme", async () => {
    let opened = "";
    const { fetch, calls } = fakeFetch(() => json(200, { access_token: "A", refresh_token: "R", expires_in: 900 }));
    const tokens = await login(
      META,
      async (url, redirect) => {
        opened = url;
        expect(redirect).toBe(REDIRECT_URI);
        const state = new URL(url).searchParams.get("state");
        return { type: "success", url: `${REDIRECT_URI}?code=KOD&state=${state}` };
      },
      fetch,
    );
    expect(tokens).toMatchObject({ access_token: "A", refresh_token: "R" });
    const q = new URL(opened).searchParams;
    expect(q.get("client_id")).toBe(CLIENT_ID);
    expect(q.get("redirect_uri")).toBe("pl.calibrum.xbpm:/oauth");
    expect(q.get("code_challenge_method")).toBe("S256");
    const form = new URLSearchParams(calls[0]!.body);
    expect(form.get("code")).toBe("KOD");
    const verifier = form.get("code_verifier")!;
    const expected = createHash("sha256").update(verifier).digest("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(q.get("code_challenge")).toBe(expected);
  });

  it("refuses an answer with another state, a refusal and a closed browser", async () => {
    const { fetch, calls } = fakeFetch(() => json(200, {}));
    await expect(login(META, async () => ({ type: "success", url: `${REDIRECT_URI}?code=K&state=obcy` }), fetch)).rejects.toMatchObject({ code: "state" });
    await expect(
      login(META, async (url) => ({ type: "success", url: `${REDIRECT_URI}?error=access_denied&state=${new URL(url).searchParams.get("state")}` }), fetch),
    ).rejects.toMatchObject({ code: "denied" });
    await expect(login(META, async () => ({ type: "cancel" }), fetch)).rejects.toBeInstanceOf(AppError);
    expect(calls).toHaveLength(0);
  });
});

describe("helpers", () => {
  it("reads the query of a private scheme address", () => {
    expect(returnParams("pl.calibrum.xbpm:/oauth?code=a%20b&state=s#x").get("code")).toBe("a b");
    expect(returnParams("pl.calibrum.xbpm:/oauth").get("code")).toBeNull();
  });

  it("builds the authorization address with every parameter", () => {
    const url = new URL(authorizeUrl(META, "S", "C"));
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ response_type: "code", state: "S", code_challenge: "C" });
  });

  it("makes a url safe challenge", async () => {
    expect(await challengeFor("abc")).not.toMatch(/[+/=]/);
  });
});
