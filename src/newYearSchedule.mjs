export const CELEBRATION_DURATION_MS = 9000;
export const SLOT_MINUTES = Object.freeze([0, 5, 10, 15, 20, 25, 30]);

/** Browser-local Jan 1 2027. The OS timezone is intentional: India and
 * Germany see their own midnight, with no geolocation or server requests. */
export function getNewYearPlan(now = Date.now()) {
  const slots = SLOT_MINUTES.map((minutes) => {
    const start = new Date(2027, 0, 1, 0, minutes, 0, 0).getTime();
    return { minutes, start, end: start + CELEBRATION_DURATION_MS };
  });
  const active = slots.find((slot) => now >= slot.start && now < slot.end) ?? null;
  const nextAt = slots.find((slot) => slot.start > now)?.start ?? null;
  return { active, nextAt };
}