import { useEffect, useRef, useState } from "react";
import { getNewYearPlan, type CelebrationSlot } from "./newYearSchedule.mjs";
import "./new-year-celebration.css";

const groups = [
  { x: 18, y: 29, spread: 1, delay: 0 },
  { x: 82, y: 30, spread: .94, delay: .28 },
  { x: 34, y: 72, spread: .8, delay: .7 },
  { x: 68, y: 68, spread: .83, delay: .94 },
];
const particles = Array.from({ length: 20 }, (_, index) => {
  const angle = (index / 20) * Math.PI * 2;
  const distance = index % 2 ? .68 : 1;
  return {
    dx: (Math.cos(angle) * distance).toFixed(3),
    dy: (Math.sin(angle) * distance).toFixed(3),
    size: index % 3 === 0 ? 4 : 2,
    color: ["#ffeab2", "#dfaa50", "#ffda8b", "#fff8e8"][index % 4],
  };
});

export default function NewYearCelebration() {
  const seen = useRef(new Set<number>());
  const [slot, setSlot] = useState<CelebrationSlot | null>(null);
  useEffect(() => {
    let nextTimer: number | undefined;
    let clearTimer: number | undefined;
    const clear = () => {
      window.clearTimeout(nextTimer);
      window.clearTimeout(clearTimer);
    };
    const check = () => {
      clear();
      if (document.hidden) { setSlot(null); return; }
      const now = Date.now();
      const { active, nextAt } = getNewYearPlan(now);
      if (active) {
        const key = "tt-new-year-2027-" + active.start;
        let previouslySeen = seen.current.has(active.start);
        try { previouslySeen ||= sessionStorage.getItem(key) === "1"; } catch { /* optional storage */ }
        if (!previouslySeen) {
          seen.current.add(active.start);
          try { sessionStorage.setItem(key, "1"); } catch { /* optional storage */ }
          setSlot(active);
        }
        clearTimer = window.setTimeout(() => setSlot(null), Math.max(0, active.end - now));
      } else {
        setSlot(null);
      }
      // One one-shot timeout to the next real slot; nothing runs after the
      // final 00:30 burst. Long sleeps are clamped only for platform limits.
      if (nextAt !== null) {
        nextTimer = window.setTimeout(check, Math.min(2147480000, Math.max(0, nextAt - now)));
      }
    };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      clear();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  if (!slot) return null;
  return <div key={slot.start} className="tt-new-year" data-celebration-minute={slot.minutes}>
    <div className="tt-new-year-fireworks" aria-hidden="true">
      {groups.map((group, groupId) => <div key={groupId} className="tt-new-year-burst" style={{
        left: group.x + "%", top: group.y + "%",
        "--spread-multiplier": group.spread,
        "--delay": group.delay + "s",
      } as React.CSSProperties}>
        {particles.map((particle, index) => <i key={index} style={{
          "--dx": particle.dx, "--dy": particle.dy, "--size": particle.size + "px",
          "--spark-color": particle.color,
        } as React.CSSProperties} />)}
      </div>)}
    </div>
    <div className="tt-new-year-greeting" role="status">Happy New Year <b>2027</b></div>
  </div>;
}