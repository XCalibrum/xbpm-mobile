import { XbpmClient, type TokenVault } from "../client";
import { initialValues, missingField, valuesToSend } from "../taskform";
import type { TaskForm } from "../types";
import { fakeFetch, json, META } from "../../test/helpers";

function vault(): TokenVault {
  return { load: async () => "R1", save: async () => undefined };
}

async function signedIn(handler: Parameters<typeof fakeFetch>[0]) {
  const { fetch, calls } = fakeFetch(handler);
  const client = new XbpmClient(META, vault(), fetch);
  await client.accept({ access_token: "A", refresh_token: "R", expires_in: 900 });
  return { client, calls };
}

describe("tasks, files and chats on the client", () => {
  it("reads tasks and one task", async () => {
    const { client, calls } = await signedIn((c) => (c.url.endsWith("/tasks") ? json(200, { items: [{ id: "t1", title: "Zatwierdź" }] }) : json(200, { id: "t 2", body: "# x" })));
    expect(await client.tasks()).toEqual([{ id: "t1", title: "Zatwierdź" }]);
    await client.task("t 2");
    expect(calls[1]!.url).toBe("https://xbpm.example.com/api/ext/v1/tasks/t%202");
  });

  it("sends a decision as JSON", async () => {
    const { client, calls } = await signedIn(() => json(200, { id: "t1", status: "done" }));
    await client.decide("t1", { decision: "approve", text: "ok" });
    expect(calls[0]).toMatchObject({ method: "POST", url: "https://xbpm.example.com/api/ext/v1/tasks/t1/decision" });
    expect(JSON.parse(calls[0]!.body)).toEqual({ decision: "approve", text: "ok" });
    expect(calls[0]!.headers["Content-Type"]).toBe("application/json");
  });

  it("uploads a file as a form without a fixed content type", async () => {
    const { client, calls } = await signedIn(() => json(201, { id: "f1", name: "a.jpg", content_type: "image/jpeg", size: 3 }));
    const ref = await client.upload({ uri: "file:///a.jpg", name: "a.jpg", type: "image/jpeg" });
    expect(ref.id).toBe("f1");
    expect(calls[0]!.url).toBe("https://xbpm.example.com/api/ext/v1/files");
    expect(calls[0]!.headers["Content-Type"]).toBeUndefined();
  });

  it("gives a picture address only for XBPM files, with the access header", async () => {
    const { client } = await signedIn(() => json(200, {}));
    expect(await client.imageSource("/api/ext/v1/files/abc")).toEqual({ uri: "https://xbpm.example.com/api/ext/v1/files/abc", headers: { Authorization: "Bearer A" } });
    expect(await client.imageSource("/api/ext/v1/tasks")).toBeNull();
    expect(await client.imageSource("https://evil.example/x.png")).toBeNull();
  });

  it("asks for agents and chats with the page, the search and the filters", async () => {
    const { client, calls } = await signedIn(() => json(200, { items: [], total: 0 }));
    await client.agents("kasa", 30);
    await client.chats({ q: "faktura", offset: 30, agentId: "a1", favorite: true });
    expect(calls[0]!.url).toBe("https://xbpm.example.com/api/ext/v1/agents?q=kasa&offset=30&limit=30");
    expect(calls[1]!.url).toBe("https://xbpm.example.com/api/ext/v1/conversations?q=faktura&offset=30&limit=30&agent_id=a1&favorite=true");
  });

  it("sends a message with the ids of the files", async () => {
    const { client, calls } = await signedIn(() => json(201, { id: "m1" }));
    await client.sendMessage("c1", "cześć", ["f1"]);
    expect(calls[0]!.url).toBe("https://xbpm.example.com/api/ext/v1/conversations/c1/messages");
    expect(JSON.parse(calls[0]!.body)).toEqual({ text: "cześć", files: ["f1"] });
  });

  it("deletes a chat without reading a body", async () => {
    const { client, calls } = await signedIn(() => json(204, null));
    await expect(client.deleteChat("c1")).resolves.toBeUndefined();
    expect(calls[0]!.method).toBe("DELETE");
  });
});

const FORM: TaskForm = {
  read_only: false,
  values: { name: "Jan", rows: [{ a: 1 }, { a: 2 }], tags: ["x"] },
  fields: [
    { key: "name", label: "Imię", type: "text", required: true, help: "", editable: true },
    { key: "locked", label: "Stały", type: "text", required: false, help: "", editable: false },
    { key: "ok", label: "Zgoda", type: "boolean", required: true, help: "", editable: true },
    { key: "tags", label: "Tagi", type: "multi", required: false, help: "", editable: true },
    { key: "rows", label: "Wiersze", type: "table", required: true, help: "", editable: true, select: "many" },
    { key: "note", label: "Info", type: "info", required: false, help: "", editable: false, text: "x" },
  ],
};

describe("task form", () => {
  it("starts from what XBPM filled in", () => {
    expect(initialValues(FORM)).toEqual({ name: "Jan", ok: false, tags: ["x"], rows: [] });
  });

  it("sends only what the person may change and skips empty values", () => {
    expect(valuesToSend(FORM, { name: "Ola", locked: "hack", ok: true, tags: [], rows: [1], note: "z", empty: "" })).toEqual({ name: "Ola", ok: true, tags: [], rows: [1] });
    expect(valuesToSend(FORM, { name: "", ok: false, rows: [0] })).toEqual({ ok: false, rows: [0] });
  });

  it("finds the first empty required field, a check box and a table included", () => {
    expect(missingField(FORM, { name: "", ok: false, rows: [0] })?.key).toBe("name");
    expect(missingField(FORM, { name: "A", ok: false, rows: [] })?.key).toBe("rows");
    expect(missingField(FORM, { name: "A", ok: false, rows: [1] })).toBeUndefined();
  });
});
