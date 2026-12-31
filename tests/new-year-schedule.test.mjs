import test from "node:test";
import assert from "node:assert/strict";
import { getNewYearPlan, SLOT_MINUTES } from "../src/newYearSchedule.mjs";

test("seven India and Germany bursts occur only in each visitor's local time", () => {
  const previousZone = process.env.TZ;
  try {
    for (const [zone, utc, other] of [
      ["Asia/Kolkata", "2026-12-31T18:30:00.000Z", "2026-12-31T23:00:00.000Z"],
      ["Europe/Berlin", "2026-12-31T23:00:00.000Z", "2026-12-31T18:30:00.000Z"],
    ]) {
      process.env.TZ = zone;
      const midnight = Date.parse(utc);
      assert.equal(getNewYearPlan(midnight - 1).active, null, zone);
      assert.equal(getNewYearPlan(midnight - 1).nextAt, midnight, zone);
      for (const m of SLOT_MINUTES) {
        const time = midnight + m * 60000;
        assert.equal(getNewYearPlan(time).active?.minutes, m, zone + " slot " + m);
        assert.equal(getNewYearPlan(time + 8999).active?.minutes, m, zone);
        assert.equal(getNewYearPlan(time + 9000).active, null, zone);
        assert.equal(getNewYearPlan(time + 9000).nextAt, m < 30 ? time + 300000 : null, zone);
      }
      assert.equal(getNewYearPlan(Date.parse(other)).active, null, zone);
      assert.equal(getNewYearPlan(midnight + 30 * 60000 + 9000).nextAt, null, zone);
    }
  } finally {
    if (previousZone) process.env.TZ = previousZone;
    else delete process.env.TZ;
  }
});