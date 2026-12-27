import { act, fireEvent, render, screen } from "@testing-library/react-native";
import PilotTab from "../../app/(tabs)/pilot";
import RemoteView from "../../app/pilot/[id]";
import { PRESS_TIMEOUT_MS, XbpmClient, type TokenVault } from "../client";
import { AppError } from "../errors";
import { scopesFor } from "../oauth";
import type { Pilot, PilotElement } from "../types";
import { POLL_MS } from "../useFollowPress";
import { fakeFetch, json, META } from "../../test/helpers";

const mockClient = { pilots: jest.fn(), pilot: jest.fn(), pressPilot: jest.fn(), pilotActivity: jest.fn() };
const mockPush = jest.fn();
const mockSession = {
  client: mockClient,
  lang: "pl",
  saved: { server: "https://xbpm.example.com" },
  account: { username: "anna", scopes: ["pilots.use"] as string[] },
  connect: jest.fn(async () => undefined),
  refreshAccount: jest.fn(async () => undefined),
};
let mockLeave: (() => void)[] = [];
jest.mock("../session", () => ({ useSession: () => mockSession }));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    Stack: { Screen: () => null },
    useRouter: () => ({ push: mockPush }),
    useLocalSearchParams: () => ({ id: "p1" }),
    // a screen in front: the effect runs, `mockLeave` stands for leaving it
    useFocusEffect: (effect: () => void | (() => void)) =>
      useEffect(() => {
        const stop = effect();
        if (stop) mockLeave.push(stop);
        return stop;
      }, [effect]),
  };
});

const key = (id: string, value: string, action: PilotElement["action"]): PilotElement => ({ id, type: "letter", value, action });
const PILOT: Pilot = {
  id: "p1",
  name: "Biuro",
  owner_name: "Anna Testowa",
  buttons: 3,
  updated_at: "2026-12-20T10:00:00Z",
  rows: [
    {
      id: "r1",
      columns: [
        {
          id: "c1",
          elements: [
            key("a", "A", { kind: "process", available: true, reason: null, target: "Raport", key: "k1", details: { values: [{ label: "Miesiąc", value: "grudzień" }], input: "" } }),
            key("b", "B", { kind: "mcp", available: false, reason: "no_access" }),
            key("x", "X", null),
          ],
        },
      ],
    },
  ],
};

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole("button", { name }));
};
const open = async () => {
  mockClient.pilot.mockResolvedValue(PILOT);
  const view = await render(<RemoteView />);
  await screen.findByText("Co się dzieje");
  return view;
};

jest.setTimeout(20_000);
let account = 0;
beforeEach(() => {
  jest.resetAllMocks();
  mockLeave = [];
  // another account: the presses of the previous test are gone
  mockSession.account = { username: `u${++account}`, scopes: ["pilots.use"] };
  mockSession.refreshAccount.mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

describe("list of remotes", () => {
  it("shows the remotes, pages and opens one", async () => {
    mockClient.pilots.mockResolvedValue({ items: [PILOT], total: 1 });
    await render(<PilotTab />);
    expect(await screen.findByText("Przyciski: 3 · Anna Testowa")).toBeTruthy();
    await press("Biuro");
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/pilot/[id]", params: { id: "p1", name: "Biuro" } });
  });

  it("asks an old sign in to sign in again", async () => {
    mockSession.account = { username: "old", scopes: ["runs.read"] };
    await render(<PilotTab />);
    await press("Zaloguj się ponownie");
    expect(mockSession.connect).toHaveBeenCalledWith("https://xbpm.example.com");
    expect(mockClient.pilots).not.toHaveBeenCalled();
  });
});

describe("a remote", () => {
  it("runs only available buttons and follows the run to its result", async () => {
    await open();
    expect(screen.getByRole("button", { name: "B: Nie masz dostępu do tego, co uruchamia ten przycisk." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "X" })).toBeDisabled();
    expect(screen.getByText("Miesiąc: grudzień")).toBeTruthy();
    jest.useFakeTimers();
    mockClient.pressPilot.mockResolvedValue({ kind: "process", target: "Raport", ok: true, run_id: "r9" });
    mockClient.pilotActivity
      .mockResolvedValueOnce({ id: "r9", status: "running", finished: false, error: null, steps: [{ id: "s", title: "Zbieram dane", status: "running", output: "" }] })
      .mockResolvedValue({ id: "r9", status: "succeeded", finished: true, error: null, result: "Gotowy raport" });
    await press("A: Raport");
    expect(mockClient.pressPilot).toHaveBeenCalledWith("p1", "a", "k1");
    expect(screen.getByText("• Zbieram dane")).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(POLL_MS));
    expect(screen.getByText("Gotowy raport")).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(5 * POLL_MS));
    expect(mockClient.pilotActivity).toHaveBeenCalledTimes(2);
  });

  it("stops asking when the screen is left", async () => {
    await open();
    jest.useFakeTimers();
    mockClient.pressPilot.mockResolvedValue({ kind: "agent", target: "Asystent", ok: true, agent_run_id: "g1" });
    mockClient.pilotActivity.mockResolvedValue({ id: "g1", status: "running", finished: false, error: null, tools: ["search"] });
    await press("A: Raport");
    expect(mockClient.pilotActivity).toHaveBeenCalledWith("agent", "g1");
    await act(async () => mockLeave.forEach((stop) => stop()));
    await act(() => jest.advanceTimersByTimeAsync(5 * POLL_MS));
    expect(mockClient.pilotActivity).toHaveBeenCalledTimes(1);
  });

  it("does not press twice while XBPM has not answered", async () => {
    await open();
    mockClient.pressPilot.mockReturnValue(new Promise(() => undefined));
    await press("A: Raport");
    const button = screen.getByRole("button", { name: "A: Raport" });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(mockClient.pressPilot).toHaveBeenCalledTimes(1);
  });

  it("reads the remote again when the button was changed", async () => {
    await open();
    mockClient.pressPilot.mockRejectedValue(new AppError("server.message", { message: "Ten przycisk ktoś właśnie zmienił.", code: "pilot.changed" }));
    await press("A: Raport");
    expect(screen.getByText("Ten przycisk ktoś właśnie zmienił.")).toBeTruthy();
    expect(mockClient.pilot).toHaveBeenCalledTimes(2);
  });

  it("shows the result and the error of a tool at once", async () => {
    await open();
    mockClient.pressPilot.mockResolvedValue({ kind: "mcp", target: "CRM · find", ok: true, result: "Znaleziono 2" });
    await press("A: Raport");
    expect(screen.getByText("Znaleziono 2")).toBeTruthy();
    mockClient.pressPilot.mockResolvedValue({ kind: "mcp", target: "CRM · find", ok: false, error: "Serwer nie odpowiada." });
    await press("A: Raport");
    expect(screen.getByText("Serwer nie odpowiada.")).toBeTruthy();
    expect(mockClient.pilotActivity).not.toHaveBeenCalled();
  });
});

describe("remote calls", () => {
  const vault: TokenVault = { load: async () => "R1", save: async () => undefined };

  it("asks for the scope only when the server knows it", () => {
    expect(scopesFor(META)).not.toContain("pilots.use");
    expect(scopesFor({ ...META, scopes_supported: ["pilots.use"] })).toContain("pilots.use");
  });

  it("builds the addresses and sends only the button and what was seen", async () => {
    const { fetch, calls } = fakeFetch(() => json(200, {}));
    const client = new XbpmClient(META, vault, fetch);
    await client.accept({ access_token: "A", refresh_token: "R", expires_in: 900 });
    await client.pilots("a b", 30);
    await client.pilot("p 1");
    await client.pressPilot("p1", "e1", "k1");
    await client.pilotActivity("agent", "g1");
    const base = "https://xbpm.example.com/api/ext/v1/addons/pilot";
    expect(calls.map((c) => [c.method, c.url, c.body])).toEqual([
      ["GET", `${base}/pilots?q=a+b&offset=30&limit=30`, ""],
      ["GET", `${base}/pilots/p%201`, ""],
      ["POST", `${base}/pilots/p1/press`, '{"element_id":"e1","seen":"k1"}'],
      ["GET", `${base}/activity/agent/g1`, ""],
    ]);
  });

  it("waits long for a press and then says the server did not answer", async () => {
    jest.useFakeTimers();
    const fetch = ((_: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))))) as typeof globalThis.fetch;
    const client = new XbpmClient(META, vault, fetch);
    await client.accept({ access_token: "A", refresh_token: "R", expires_in: 900 });
    let failed: unknown = null;
    client.pressPilot("p1", "e1", "k1").catch((err: unknown) => (failed = err));
    await jest.advanceTimersByTimeAsync(PRESS_TIMEOUT_MS - 1000);
    expect(failed).toBeNull();
    await jest.advanceTimersByTimeAsync(1000);
    expect(failed).toMatchObject({ code: "timeout" });
  });
});
