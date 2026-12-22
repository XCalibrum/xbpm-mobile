import { parseServerCode } from "../server";

describe("parseServerCode", () => {
  it("takes the address of XBPM from a QR code", () => {
    expect(parseServerCode("https://xbpm.firma.pl")).toBe("https://xbpm.firma.pl");
    expect(parseServerCode(" https://xbpm.firma.pl/?utm=1#x \n")).toBe("https://xbpm.firma.pl");
    expect(parseServerCode("http://192.168.1.16:8100")).toBe("http://192.168.1.16:8100");
  });

  it("refuses anything that is not a plain web address", () => {
    expect(parseServerCode("xbpm.firma.pl")).toBeNull();
    expect(parseServerCode("BEGIN:VCARD\nFN:Jan")).toBeNull();
    expect(parseServerCode("javascript:alert(1)")).toBeNull();
    expect(parseServerCode("https://a.pl https://b.pl")).toBeNull();
    expect(parseServerCode("http://xbpm.firma.pl")).toBeNull();
    expect(parseServerCode("https://user:pass@xbpm.firma.pl")).toBeNull();
    expect(parseServerCode("")).toBeNull();
  });
});
