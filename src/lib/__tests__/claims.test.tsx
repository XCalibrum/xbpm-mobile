import { act, fireEvent, render, screen } from "@testing-library/react-native";
import TaskView from "../../app/task/[id]";
import { AppError } from "../errors";
import { CLAIM_BEAT_MS } from "../claims";
import { XbpmClient, type TokenVault } from "../client";
import type { TaskClaim, TaskDetail } from "../types";
import { fakeFetch, json, META } from "../../test/helpers";

const mockClient = { task: jest.fn(), claim: jest.fn(), renewClaim: jest.fn(), release: jest.fn(), speak: jest.fn(), decide: jest.fn() };
const mockSession = { client: mockClient, lang: "pl", saved: { meta: null }, refreshTasks: jest.fn(async () => []) };
jest.mock("../session", () => ({ useSession: () => mockSession }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useRouter: () => ({ back: jest.fn() }), useLocalSearchParams: () => ({ id: "t1" }) }));

const TASK: TaskDetail = {
  id: "t1",
  kind: "approval",
  title: "Zatwierdź ofertę",
  process_name: "Oferty",
  run_id: "r1",
  created_at: "2026-12-20T10:00:00Z",
  url: "https://xbpm.example.com/tasks?task=t1",
  body: "",
  status: "open",
  can_decide: true,
  inline: true,
  allow_reject: true,
  needs_reason: true,
  assistant: null,
  form: null,
  modes: null,
  repair: false,
  claim: null,
};
const MINE: TaskClaim = { user_id: "u1", name: "Anna Testowa", since: "2026-12-20T10:05:00Z", mine: true };
const OTHER: TaskClaim = { user_id: "u2", name: "Jan Testowy", since: "2026-12-20T10:07:00Z", mine: false };

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole("button", { name }));
};
const open = async (task: TaskDetail) => {
  mockClient.task.mockResolvedValue(task);
  await render(<TaskView />);
  await screen.findByText(task.title);
};

// the first render of a screen loads React Native, which takes a while
jest.setTimeout(20_000);
beforeEach(() => {
  jest.resetAllMocks();
  mockClient.claim.mockResolvedValue(null);
  mockClient.renewClaim.mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());

describe("taking a task on the phone", () => {
  it("takes a free task and gives it back", async () => {
    await open(TASK);
    mockClient.claim.mockResolvedValue(MINE);
    await press("Biorę to");
    expect(await screen.findByText(/Masz to zadanie od/)).toBeTruthy();
    expect(mockClient.claim).toHaveBeenCalledWith("t1", undefined);
    mockClient.release.mockResolvedValue(null);
    await press("Oddaj");
    expect(await screen.findByRole("button", { name: "Biorę to" })).toBeTruthy();
  });

  it("takes over only after a question, and does not answer somebody else's task", async () => {
    await open({ ...TASK, claim: OTHER });
    expect(screen.getByRole("button", { name: "Zatwierdź" })).toBeDisabled();
    await press("Przejmij");
    expect(mockClient.claim).not.toHaveBeenCalled();
    mockClient.claim.mockResolvedValue(MINE);
    await press("Przejmij");
    expect(mockClient.claim).toHaveBeenCalledWith("t1", "u2");
    expect(screen.getByRole("button", { name: "Zatwierdź" })).not.toBeDisabled();
  });

  it("shows who was faster and keeps the typed text", async () => {
    await open(TASK);
    await fireEvent.changeText(screen.getByLabelText("Uwagi (wymagane przy odrzuceniu)"), "Moje uwagi");
    mockClient.task.mockResolvedValue({ ...TASK, claim: OTHER });
    mockClient.decide.mockRejectedValue(new AppError("server.message", { message: "x", code: "human.claimed" }));
    await press("Zatwierdź");
    expect(await screen.findByText("Zadanie ma teraz: Jan Testowy. Twój tekst zostaje na ekranie.")).toBeTruthy();
    expect(screen.getByDisplayValue("Moje uwagi")).toBeTruthy();
  });

  it("says the task was closed meanwhile and keeps the text", async () => {
    await open(TASK);
    await fireEvent.changeText(screen.getByLabelText("Uwagi (wymagane przy odrzuceniu)"), "Moje uwagi");
    mockClient.task.mockResolvedValue({ ...TASK, status: "done" });
    mockClient.decide.mockRejectedValue(new AppError("server.message", { message: "x", code: "human.closed" }));
    await press("Zatwierdź");
    expect(await screen.findByText(/zamknięto w międzyczasie/)).toBeTruthy();
    expect(screen.getByDisplayValue("Moje uwagi")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Zatwierdź" })).toBeNull();
  });

  it("extends only a claim that is still one's own", async () => {
    jest.useFakeTimers();
    await open({ ...TASK, claim: MINE });
    await act(() => jest.advanceTimersByTimeAsync(CLAIM_BEAT_MS));
    expect(mockClient.claim).toHaveBeenCalledTimes(1);
    mockClient.task.mockResolvedValue(TASK);
    await act(() => jest.advanceTimersByTimeAsync(CLAIM_BEAT_MS));
    expect(mockClient.claim).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Biorę to" })).toBeTruthy();
  });

  it("keeps the claim with renew, which never takes a released task", async () => {
    jest.useFakeTimers();
    await open({ ...TASK, shared: true, claim: MINE });
    await act(() => jest.advanceTimersByTimeAsync(CLAIM_BEAT_MS));
    expect(mockClient.renewClaim).toHaveBeenCalledWith("t1");
    expect(mockClient.claim).not.toHaveBeenCalled();
  });

  it("does not offer to take a task only one person can decide", async () => {
    await open({ ...TASK, shared: false });
    expect(screen.queryByRole("button", { name: "Biorę to" })).toBeNull();
  });

  it("shows nothing about claims with an older XBPM", async () => {
    const old: TaskDetail = { ...TASK };
    delete old.claim;
    jest.useFakeTimers();
    await open(old);
    expect(screen.queryByRole("button", { name: "Biorę to" })).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(3 * CLAIM_BEAT_MS));
    expect(mockClient.task).toHaveBeenCalledTimes(1);
  });
});

describe("claim calls", () => {
  const vault: TokenVault = { load: async () => "R1", save: async () => undefined };

  it("sends take, take over and release, and passes the error code on", async () => {
    let refuse = false;
    const { fetch, calls } = fakeFetch((c) =>
      refuse ? json(409, { error: { code: "human.claimed", message: "Zadanie ma teraz: Jan." } }) : json(200, { id: "t 1", claim: c.method === "DELETE" ? null : MINE }),
    );
    const client = new XbpmClient(META, vault, fetch);
    await client.accept({ access_token: "A", refresh_token: "R", expires_in: 900 });
    expect(await client.claim("t 1")).toEqual(MINE);
    await client.claim("t 1", "u2");
    expect(await client.release("t 1")).toBeNull();
    const url = "https://xbpm.example.com/api/ext/v1/tasks/t%201/claim";
    expect(calls.map((c) => [c.method, c.url, c.body])).toEqual([
      ["POST", url, "{}"],
      ["POST", url, '{"take_from":"u2"}'],
      ["DELETE", url, ""],
    ]);
    client.speak("en");
    await client.renewClaim("t 1");
    expect(calls.at(-1)).toMatchObject({ method: "POST", url: `${url}/renew`, headers: { "Accept-Language": "en" } });
    refuse = true;
    await expect(client.claim("t 1")).rejects.toMatchObject({ code: "server.message", params: { code: "human.claimed" } });
  });
});
