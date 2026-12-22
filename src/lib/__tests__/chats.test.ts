import { avatarColor, isAnswering, withMessage } from "../chats";
import type { Chat, ChatMessage } from "../types";

const msg = (id: string, status: string, answer = ""): ChatMessage => ({ id, status, text: "pytanie", attachments: [], answer, error: null, created_at: null, finished_at: null });
const chat = (messages: ChatMessage[], active: string | null = null): Chat => ({
  id: "c1",
  agent_id: "a1",
  agent_name: "Agent",
  title: "t",
  favorite: false,
  tags: [],
  created_at: "",
  updated_at: "",
  agent: { id: "a1", name: "Agent", role: "", description: "", avatar: { color: "#112233", variant: 1 }, folder: null },
  messages,
  active_run_id: active,
  can_attach: false,
});

describe("chats", () => {
  it("knows the agent is still answering from the active run or from the last message", () => {
    expect(isAnswering(null)).toBe(false);
    expect(isAnswering(chat([msg("m1", "succeeded", "ok")]))).toBe(false);
    expect(isAnswering(chat([msg("m1", "succeeded")], "m2"))).toBe(true);
    expect(isAnswering(chat([msg("m1", "running")]))).toBe(true);
    expect(isAnswering(chat([msg("m1", "failed")]))).toBe(false);
  });

  it("adds the sent message at the end and marks the answer as running", () => {
    const next = withMessage(chat([msg("m1", "succeeded", "ok")]), msg("m2", "running"));
    expect(next.messages.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(next.active_run_id).toBe("m2");
    expect(isAnswering(next)).toBe(true);
  });

  it("replaces a message it already has instead of doubling it", () => {
    const next = withMessage(chat([msg("m1", "running")], "m1"), msg("m1", "succeeded", "gotowe"));
    expect(next.messages).toHaveLength(1);
    expect(next.active_run_id).toBeNull();
  });

  it("takes only a plain hex color for the avatar", () => {
    expect(avatarColor("#aabbcc")).toBe("#aabbcc");
    expect(avatarColor("red")).toBeNull();
    expect(avatarColor("url(javascript:1)")).toBeNull();
    expect(avatarColor(undefined)).toBeNull();
  });
});
