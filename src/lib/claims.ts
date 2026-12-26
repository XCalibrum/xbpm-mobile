/** How often an open task (and the list) asks who has it. A claim lapses after 30 minutes without this. */
export const CLAIM_BEAT_MS = 60_000;
/** After this long without a touch or typing the own claim is not extended any more. */
export const CLAIM_IDLE_MS = 10 * 60_000;
