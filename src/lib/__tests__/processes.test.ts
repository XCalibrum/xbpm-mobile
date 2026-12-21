import { translate } from "../i18n";
import { cleanValues, firstMissing, initialValues, matches, missingRequired, ordered } from "../processes";
import { moodOf, statusKey } from "../runs";
import { normalizeServer, serverCandidates } from "../server";
import { withRecent } from "../store";
import type { ChannelProcess, RunBrief } from "../types";

const PROCESS: ChannelProcess = {
  id: "p1",
  name: "Oferta",
  description: "Przygotuj ofertę",
  input_key: "opis",
  show_result: true,
  inputs: [
    { key: "opis", label: "Opis", type: "textarea", required: true },
    { key: "kwota", label: "Kwota", type: "amount", required: true },
    { key: "pilne", label: "Pilne", type: "boolean", required: false },
    { key: "waluta", label: "Waluta", type: "choice", required: true, default: "PLN", options: [{ key: "PLN", label: "PLN" }] },
  ],
};

describe("processes", () => {
  it("knows which fields still need the form", () => {
    expect(missingRequired(PROCESS).map((f) => f.key)).toEqual(["kwota"]);
    expect(initialValues(PROCESS)).toEqual({ pilne: false, waluta: "PLN" });
  });

  it("checks the prompt for its field and turns typed numbers into numbers", () => {
    expect(firstMissing(PROCESS, " ", { kwota: "10" })?.key).toBe("opis");
    expect(firstMissing(PROCESS, "tekst", { kwota: "" })?.key).toBe("kwota");
    expect(firstMissing(PROCESS, "tekst", { kwota: "10", waluta: "PLN" })).toBeNull();
    expect(cleanValues(PROCESS, { kwota: "1 234,5", pilne: false, waluta: "PLN", obcy: 1 })).toEqual({ kwota: 1234.5, pilne: false, waluta: "PLN" });
  });

  it("searches by name and description and puts recent ones first", () => {
    expect(matches(PROCESS, "OFERT")).toBe(true);
    expect(matches(PROCESS, "faktura")).toBe(false);
    const list = ["Zeta", "Alfa", "Beta"].map((name) => ({ ...PROCESS, id: name, name }));
    expect(ordered(list, ["Zeta"]).map((p) => p.name)).toEqual(["Zeta", "Alfa", "Beta"]);
    expect(withRecent(["a", "b", "c"], "c")).toEqual(["c", "a", "b"]);
  });
});

describe("server address", () => {
  it("adds https, drops the page path and refuses plain http outside the local network", () => {
    expect(normalizeServer("xbpm.example.com/")).toBe("https://xbpm.example.com");
    expect(normalizeServer("http://192.168.1.16:8100")).toBe("http://192.168.1.16:8100");
    expect(normalizeServer("http://xbpm.example.com")).toBeNull();
    expect(serverCandidates("https://xbpm.example.com/tasks/12")).toEqual(["https://xbpm.example.com/tasks/12", "https://xbpm.example.com"]);
  });
});

describe("runs and texts", () => {
  it("shows a mood and a status for every run", () => {
    const run = { status: "running" } as RunBrief;
    expect(moodOf(run)).toBe("busy");
    expect(moodOf({ ...run, status: "succeeded" })).toBe("happy");
    expect(moodOf({ ...run, status: "failed" })).toBe("oops");
    expect(statusKey("dziwny")).toBe("status.running");
  });

  it("has no long dash and no semicolon in the texts", () => {
    for (const lang of ["pl", "en"] as const) {
      for (const key of ["run.empty", "connect.help", "error.disabled", "result.working"] as const) {
        expect(translate(lang, key, { name: "X" })).not.toMatch(/[—;]/);
      }
    }
  });
});
