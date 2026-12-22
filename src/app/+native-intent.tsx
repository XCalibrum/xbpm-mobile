import { systemPath } from "../lib/share";

/** A link the system opens the app with: the share sheet and the end of the sign in are not screens. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string | null {
  try {
    return systemPath(path);
  } catch {
    return "/";
  }
}
