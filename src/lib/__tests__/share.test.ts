import { shareToPrompt, systemPath } from "../share";

describe("shareToPrompt", () => {
  it("takes the shared text as the prompt", () => {
    expect(shareToPrompt({ text: " Kiedy był chrzest Polski? ", webUrl: null, meta: null, files: null })).toEqual({ text: "Kiedy był chrzest Polski?", files: [] });
  });

  it("puts the title of a shared page before its address", () => {
    expect(shareToPrompt({ text: "https://x.pl/a", webUrl: "https://x.pl/a", meta: { title: "Artykuł" }, files: null }).text).toBe("Artykuł\nhttps://x.pl/a");
    expect(shareToPrompt({ text: "Artykuł https://x.pl/a", webUrl: "https://x.pl/a", meta: { title: "Artykuł" }, files: null }).text).toBe("Artykuł https://x.pl/a");
  });

  it("turns shared files into files to attach and skips ones without a path", () => {
    const out = shareToPrompt({
      text: null,
      webUrl: null,
      meta: null,
      files: [
        { path: "file:///cache/IMG_1.jpg", mimeType: "image/jpeg", fileName: "IMG_1.jpg", width: 1, height: 1, size: 1, duration: null },
        { path: "", mimeType: "", fileName: "", width: null, height: null, size: null, duration: null },
        { path: "content://x/2", mimeType: "", fileName: "", width: null, height: null, size: null, duration: null },
      ],
    });
    expect(out.text).toBe("");
    expect(out.files).toEqual([
      { uri: "file:///cache/IMG_1.jpg", name: "IMG_1.jpg", type: "image/jpeg" },
      { uri: "content://x/2", name: "shared-3", type: "application/octet-stream" },
    ]);
  });
});

describe("systemPath", () => {
  it("does not make a screen of the share link", () => {
    expect(systemPath("pl.calibrum.xbpm://dataUrl=pl.calibrum.xbpmShareKey")).toBe("/");
  });

  it("leaves the end of the sign in alone", () => {
    expect(systemPath("pl.calibrum.xbpm:/oauth?code=abc&state=xyz")).toBeNull();
    expect(systemPath("pl.calibrum.xbpm:/oauth?error=access_denied")).toBeNull();
  });

  it("passes other paths through", () => {
    expect(systemPath("/task/abc")).toBe("/task/abc");
  });
});
