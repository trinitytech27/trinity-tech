export const CELEBRATION_DURATION_MS: number;
export const SLOT_MINUTES: readonly number[];
export type CelebrationSlot = { minutes: number; start: number; end: number };
export function getNewYearPlan(now?: number): { active: CelebrationSlot | null; nextAt: number | null };