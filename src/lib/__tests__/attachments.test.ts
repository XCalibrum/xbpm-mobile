import { addFiles, createAttachmentStore, fileName, MAX_FILE_BYTES, queueShared, readyIds, removeFile, takeShared, uploading } from "../attachments";
import type { AttachmentRef, PickedFile } from "../types";

const file = (name: string, size?: number): PickedFile & { size?: number } => ({ uri: `file:///${name}`, name, type: "image/jpeg", size });
const refOf = (f: PickedFile): AttachmentRef => ({ id: `id-${f.name}`, name: f.name, content_type: f.type, size: 1 });

describe("attachments", () => {
  it("uploads each file at once and keeps the id", async () => {
    const store = createAttachmentStore();
    const seen: string[] = [];
    const pending = addFiles(store, { upload: async (f) => (seen.push(f.name), refOf(f)) }, [file("a.jpg"), file("b.jpg")], String);
    expect(uploading(store.get())).toBe(true);
    expect(await pending).toEqual([]);
    expect(readyIds(store.get())).toEqual(["id-a.jpg", "id-b.jpg"]);
    expect(seen).toEqual(["a.jpg", "b.jpg"]);
  });

  it("keeps a failed file with its problem and does not send its id", async () => {
    const store = createAttachmentStore();
    await addFiles(store, { upload: async (f) => (f.name === "bad.jpg" ? Promise.reject(new Error("boom")) : refOf(f)) }, [file("ok.jpg"), file("bad.jpg")], (e) => `x:${(e as Error).message}`);
    expect(store.get().map((i) => i.state)).toEqual(["ready", "failed"]);
    expect(store.get()[1]!.error).toBe("x:boom");
    expect(readyIds(store.get())).toEqual(["id-ok.jpg"]);
  });

  it("refuses a file that is too big without calling the server", async () => {
    const store = createAttachmentStore();
    const upload = jest.fn(async (f: PickedFile) => refOf(f));
    const refused = await addFiles(store, { upload }, [file("big.pdf", MAX_FILE_BYTES + 1), file("fine.pdf", 100)], String);
    expect(refused).toEqual([{ name: "big.pdf", reason: "size" }]);
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("stops at ten files", async () => {
    const store = createAttachmentStore();
    const many = Array.from({ length: 12 }, (_, i) => file(`f${i}.jpg`));
    const refused = await addFiles(store, { upload: async (f) => refOf(f) }, many, String);
    expect(store.get()).toHaveLength(10);
    expect(refused.map((r) => r.reason)).toEqual(["count", "count"]);
  });

  it("removes a file and tells the listeners", async () => {
    const store = createAttachmentStore();
    let calls = 0;
    store.subscribe(() => calls++);
    await addFiles(store, { upload: async (f) => refOf(f) }, [file("a.jpg")], String);
    const before = calls;
    removeFile(store, store.get()[0]!.key);
    expect(store.get()).toEqual([]);
    expect(calls).toBe(before + 1);
  });

  it("hands over shared files once", () => {
    queueShared([file("x.png")]);
    queueShared([file("y.png")]);
    expect(takeShared().map((f) => f.name)).toEqual(["x.png", "y.png"]);
    expect(takeShared()).toEqual([]);
  });

  it("cuts a path down to a file name", () => {
    expect(fileName("C:\\a\\b\\plan.pdf", "file")).toBe("plan.pdf");
    expect(fileName("/data/x/zdjęcie.jpg", "file")).toBe("zdjęcie.jpg");
    expect(fileName("", "file")).toBe("file");
    expect(fileName(null, "file")).toBe("file");
  });
});
