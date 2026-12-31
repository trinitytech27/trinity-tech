import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import "./intro-v9.css";

// This is a silent, already-rendered original Trinity Tech film. Keeping the
// landscape framing intact on phones means none of the domain footage or the
// final wordmark is clipped.
export default function IntroV9({ onFinish }: { onFinish: () => void }) {
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const waitTimer = useRef<number | undefined>(undefined);
  const fadeTimer = useRef<number | undefined>(undefined);
  const finished = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const [mobile] = useState(() => matchMedia("(max-width: 900px)").matches);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    window.clearTimeout(waitTimer.current);
    window.clearTimeout(fadeTimer.current);
    finishRef.current();
  }, []);
  const onPlaying = () => window.clearTimeout(waitTimer.current);
  const onWaiting = () => {
    if (finished.current) return;
    window.clearTimeout(waitTimer.current);
    waitTimer.current = window.setTimeout(finish, 2500);
  };
  const onEnded = () => {
    if (finished.current) return;
    window.clearTimeout(waitTimer.current);
    setLeaving(true);
    fadeTimer.current = window.setTimeout(finish, 400);
  };

  useEffect(() => {
    // Never trap someone in a loading intro or unsupported autoplay browser.
    if (!finished.current) waitTimer.current = window.setTimeout(finish, 3000);
    const hardLimit = window.setTimeout(finish, 18000);
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const change = (e: MediaQueryListEvent) => { if (e.matches) finish(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); finish(); }
    };
    reduceMotion.addEventListener("change", change);
    window.addEventListener("keydown", key);
    if (reduceMotion.matches) finish();
    return () => {
      window.clearTimeout(waitTimer.current);
      window.clearTimeout(fadeTimer.current);
      window.clearTimeout(hardLimit);
      reduceMotion.removeEventListener("change", change);
      window.removeEventListener("keydown", key);
    };
  }, [finish]);

  return (
    <div
      className={"tt-intro-v9" + (leaving ? " is-leaving" : "")}
      role="dialog"
      aria-label="Trinity Tech introduction"
      aria-modal="true"
    >
      <video
        src={mobile ? "/brand/intro-v9-mobile.mp4" : "/brand/intro-v9-master.mp4"}
        poster="/brand/intro-v9-poster.webp"
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={onPlaying}
        onWaiting={onWaiting}
        onError={finish}
        onEnded={onEnded}
      />
      <button type="button" autoFocus onClick={finish}>
        Skip introduction <ArrowUpRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}