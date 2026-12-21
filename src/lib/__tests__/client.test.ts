import { XbpmClient, type TokenVault } from "../client";
import { fakeFetch, json, META } from "../../test/helpers";

function memoryVault(initial: string | null = "R1"): TokenVault & { value: string | null } {
  const v = {
    value: initial,
    load: async () => v.value,
    save: async (token: string | null) => {
      v.value = token;
    },
  };
  return v;
}

const isToken = (url: string) => url.endsWith("/api/ext/oauth/token");

describe("XbpmClient", () => {
  it("calls the global fetch without binding it to the client", async () => {
    const seen: unknown[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = function (this: unknown) {
      seen.push(this);
      return Promise.resolve(json(200, { username: "anna", display_name: "Anna" }));
    } as typeof fetch;
    try {
      const client = new XbpmClient(META, memoryVault());
      await client.accept({ access_token: "A", refresh_token: "R", expires_in: 900 });
      await client.me();
    } finally {
      globalThis.fetch = original;
    }
    expect(seen).toHaveLength(1);
    expect(seen[0]).not.toBeInstanceOf(XbpmClient);
  });

  it("renews the access token once for parallel calls and rotates the refresh token", async () => {
    const vault = memoryVault();
    const { fetch, calls } = fakeFetch(async (call) => {
      if (isToken(call.url)) return json(200, { access_token: "A2", refresh_token: "R2", expires_in: 900 });
      return json(200, { items: [] });
    });
    const client = new XbpmClient(META, vault, fetch);
    await Promise.all([client.processes(), client.runs(), client.processes()]);
    expect(calls.filter((c) => isToken(c.url))).toHaveLength(1);
    expect(vault.value).toBe("R2");
    const api = calls.filter((c) => !isToken(c.url));
    expect(api.every((c) => c.headers.Authorization === "Bearer A2")).toBe(true);
    expect(api[0]!.url).toBe("https://xbpm.example.com/api/ext/v1/processes");
  });

  it("forgets the refresh token when XBPM refuses it", async () => {
    const vault = memoryVault();
    const { fetch } = fakeFetch(() => json(400, { error: "invalid_grant" }));
    const client = new XbpmClient(META, vault, fetch);
    await expect(client.me()).rejects.toMatchObject({ code: "signedOut" });
    expect(vault.value).toBeNull();
  });

  it("retries once after a 401 and shows the server message of other errors", async () => {
    const vault = memoryVault();
    let n = 0;
    const { fetch } = fakeFetch((call) => {
      if (isToken(call.url)) return json(200, { access_token: `A${++n}`, refresh_token: `R${n}`, expires_in: 900 });
      if (call.url.endsWith("/me") && call.headers.Authorization === "Bearer A1") return json(401, {});
      if (call.url.endsWith("/runs")) return json(404, { error: { code: "ext.channel", message: "Proces nie jest dostępny." } });
      return json(200, { username: "anna", display_name: "Anna" });
    });
    const client = new XbpmClient(META, vault, fetch);
    expect((await client.me()).username).toBe("anna");
    await expect(client.start({ process_id: "p", text: "", values: {} })).rejects.toMatchObject({ code: "server.message", params: { message: "Proces nie jest dostępny." } });
  });

  it("registers the push token and signs out with revocation", async () => {
    const vault = memoryVault();
    const { fetch, calls } = fakeFetch((call) => {
      if (isToken(call.url)) return json(200, { access_token: "A", refresh_token: "R2", expires_in: 900 });
      if (call.url.endsWith("/push")) return json(204, null);
      return new Response(null, { status: 200 });
    });
    const client = new XbpmClient(META, vault, fetch);
    await client.registerPush("ExponentPushToken[abc]", "ios", "pl-PL");
    const push = calls.find((c) => c.url.endsWith("/push"))!;
    expect(push.method).toBe("PUT");
    expect(JSON.parse(push.body)).toEqual({ token: "ExponentPushToken[abc]", platform: "ios", locale: "pl-PL" });
    await client.signOut();
    expect(vault.value).toBeNull();
    const revoke = calls.find((c) => c.url.endsWith("/revoke"))!;
    expect(new URLSearchParams(revoke.body).get("token")).toBe("R2");
  });
});
