import { TERMINAL, type Chat, type ChatMessage } from "./types";

/** The answer of the agent is still being written (the chat names it, or the last message is not final). */
export function isAnswering(chat: Chat | null): boolean {
  if (!chat) return false;
  if (chat.active_run_id) return true;
  const last = chat.messages[chat.messages.length - 1];
  return Boolean(last && !TERMINAL.has(last.status));
}

/** A color of an agent avatar when XBPM sent a plain hex color, otherwise null (the caller picks one). */
export function avatarColor(color: string | undefined): string | null {
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color : null;
}

/** The chat with a message replaced (after sending) or added, newest last. */
export function withMessage(chat: Chat, message: ChatMessage): Chat {
  const rest = chat.messages.filter((m) => m.id !== message.id);
  return { ...chat, messages: [...rest, message], active_run_id: TERMINAL.has(message.status) ? null : message.id };
}

/** Pause between two reads of a chat while the agent answers (the answer does not stream through React Native). */
export const CHAT_POLL_MS = 1500;
