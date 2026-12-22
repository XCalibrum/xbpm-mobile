import { routeOf } from "../pushRoute";

describe("routeOf", () => {
  it("opens a task and a run from the data XBPM sends", () => {
    expect(routeOf({ type: "task", id: "abc-123" })).toEqual({ pathname: "/task/[id]", params: { id: "abc-123" } });
    expect(routeOf({ type: "run", id: "r_1" })).toEqual({ pathname: "/run/[id]", params: { id: "r_1" } });
  });

  it("ignores anything else, also ids that could change the path", () => {
    expect(routeOf(null)).toBeNull();
    expect(routeOf("task")).toBeNull();
    expect(routeOf({ type: "other", id: "a" })).toBeNull();
    expect(routeOf({ type: "task" })).toBeNull();
    expect(routeOf({ type: "task", id: "../../settings" })).toBeNull();
    expect(routeOf({ type: "task", id: "a".repeat(65) })).toBeNull();
    expect(routeOf({ type: "task", id: 7 })).toBeNull();
  });
});
