import type { ReplyButton } from "../channels/channel";
import { de } from "./messages.de";

export const ACTIONS = ["confirm", "change", "discard"] as const;
export type Action = (typeof ACTIONS)[number];

export const buttonId = (proposalId: string, action: Action) => `p:${proposalId}:${action}`;

export function parseButtonId(id: string): { proposalId: string; action: Action } | null {
  const m = /^p:([A-Za-z0-9_-]{6,64}):(confirm|change|discard)$/.exec(id);
  return m ? { proposalId: m[1], action: m[2] as Action } : null;
}

/**
 * "Bestätigen" is always first (the one main action). With count = 2 (design guide), "Verwerfen" is
 * offered as text after "Ändern"; typing "nein" / "verwerfen" always works, and the discard id stays valid.
 * Switch with APPROVAL_BUTTONS=2|3.
 */
export function proposalButtons(proposalId: string, count: 2 | 3 = 3): ReplyButton[] {
  return ACTIONS.slice(0, count).map((a) => ({ id: buttonId(proposalId, a), title: de.buttons[a] }));
}
