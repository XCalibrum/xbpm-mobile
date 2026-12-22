/** Where a tap on a notification goes. XBPM sends `{type: "task" | "run", id}`; anything else is ignored. */
export type PushTarget = { pathname: "/task/[id]" | "/run/[id]"; params: { id: string } };

const ID = /^[\w-]{1,64}$/;

export function routeOf(data: unknown): PushTarget | null {
  if (!data || typeof data !== "object") return null;
  const { type, id } = data as { type?: unknown; id?: unknown };
  if (typeof id !== "string" || !ID.test(id)) return null;
  if (type === "task") return { pathname: "/task/[id]", params: { id } };
  if (type === "run") return { pathname: "/run/[id]", params: { id } };
  return null;
}
