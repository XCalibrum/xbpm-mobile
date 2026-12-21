/** The prompt being typed: it stays when the person opens a process form or another tab and comes back. */
let text = "";

export function getDraft(): string {
  return text;
}

export function setDraft(value: string): void {
  text = value;
}
