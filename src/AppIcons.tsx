/**
 * The app tiles used in the "tools you already trust" scene, drawn as SVG so
 * they stay sharp at any size: Codex, Pencil, Claude, Figma, Blocks, VS Code,
 * GitHub, Vercel, Supabase and Tailwind CSS.
 * Each draws in a 100×100 box; the rounded tile itself is CSS (.tt-app).
 */
export type AppId =
  | "codex"
  | "pencil"
  | "claude"
  | "figma"
  | "blocks"
  | "vscode"
  | "github"
  | "vercel"
  | "supabase"
  | "tailwind";

export const APP_NAMES: Record<AppId, string> = {
  codex: "Codex",
  pencil: "Pencil",
  claude: "Claude",
  figma: "Figma",
  blocks: "Blocks",
  vscode: "VS Code",
  github: "GitHub",
  vercel: "Vercel",
  supabase: "Supabase",
  tailwind: "Tailwind CSS",
};

function Codex({ uid }: { uid: string }) {
  const g = `tt-codex-${uid}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="30" y1="18" x2="62" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d2c2ff" />
          <stop offset="0.45" stopColor="#8f86ff" />
          <stop offset="1" stopColor="#4146ec" />
        </linearGradient>
      </defs>
      <g fill={`url(#${g})`}>
        <circle cx="50" cy="51" r="22" />
        <circle cx="35" cy="38" r="15" />
        <circle cx="53" cy="30" r="15.5" />
        <circle cx="69" cy="41" r="14.5" />
        <circle cx="70" cy="61" r="14.5" />
        <circle cx="52" cy="71" r="15" />
        <circle cx="33" cy="62" r="15" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M37 40l10 10-10 10" />
        <path d="M53 63h15" />
      </g>
    </svg>
  );
}

function Pencil({ uid }: { uid: string }) {
  const y = `tt-pencil-y-${uid}`;
  const w = `tt-pencil-w-${uid}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={y} x1="0" y1="24" x2="0" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff45a" />
          <stop offset="1" stopColor="#f3dc00" />
        </linearGradient>
        <linearGradient id={w} x1="0" y1="54" x2="0" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e9e6df" />
        </linearGradient>
      </defs>
      <rect x="29" y="24" width="42" height="30" rx="1.5" fill={`url(#${y})`} />
      <path d="M29 54h42L57 68H43z" fill={`url(#${w})`} />
      <path d="M43 68h14l-7 8.5z" fill="#141414" />
    </svg>
  );
}

function Claude() {
  // a hand-drawn feeling starburst: spokes of slightly different lengths
  const spokes = [33, 27, 31, 25, 34, 28, 30, 26, 33, 29, 31, 27];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g stroke="#fff" strokeWidth="5.2" strokeLinecap="round">
        {spokes.map((len, i) => {
          const a = ((i * 30 + (i % 2 ? 7 : -4)) * Math.PI) / 180;
          const r0 = 5;
          return (
            <line
              key={i}
              x1={50 + Math.cos(a) * r0}
              y1={50 + Math.sin(a) * r0}
              x2={50 + Math.cos(a) * len}
              y2={50 + Math.sin(a) * len}
            />
          );
        })}
      </g>
    </svg>
  );
}

function Figma() {
  const r = 9.5;
  const x = 50 - 2 * r;
  const y = 50 - 3 * r;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={`M${x + r} ${y}H${x + 2 * r}V${y + 2 * r}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`} fill="#ff3d1f" />
      <path d={`M${x + 2 * r} ${y}H${x + 3 * r}A${r} ${r} 0 0 1 ${x + 3 * r} ${y + 2 * r}H${x + 2 * r}Z`} fill="#ff7a59" />
      <path d={`M${x + r} ${y + 2 * r}H${x + 2 * r}V${y + 4 * r}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y + 2 * r}Z`} fill="#a64dff" />
      <circle cx={x + 3 * r} cy={y + 3 * r} r={r} fill="#19d0ff" />
      <path
        d={`M${x + r} ${y + 4 * r}H${x + 2 * r}V${y + 5 * r}A${r} ${r} 0 0 1 ${x + r} ${y + 6 * r}A${r} ${r} 0 0 1 ${x + r} ${y + 4 * r}Z`}
        fill="#1fe07a"
      />
    </svg>
  );
}

function Blocks() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x="21" y="21" width="30" height="30" fill="#fff" />
      <rect x="27" y="27" width="20" height="20" fill="#8fbdf0" />
      <rect x="51" y="21" width="28" height="28" fill="#fff" />
      <rect x="21" y="51" width="28" height="28" fill="#fff" />
    </svg>
  );
}

function VSCode({ uid }: { uid: string }) {
  const g = `tt-vscode-${uid}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3aa8f0" />
          <stop offset="1" stopColor="#0b66c2" />
        </linearGradient>
      </defs>
      {/* the folded ribbon: a tall right panel and two arms meeting on the left */}
      <path d="M66 19 79 25v50l-13 6L37 54 25 63l-5-3V40l5-3 12 9z" fill={`url(#${g})`} />
      <path d="M66 35 49 50l17 15z" fill="#fff" />
      <path d="M25 44v12l7-6z" fill="#fff" />
      <path d="M66 19 79 25v50l-13 6z" fill="#0a5aab" opacity="0.55" />
    </svg>
  );
}

function GitHub() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="29" fill="#fff" />
      {/* cat head with ears, and a tail curling off the chin */}
      <path
        d="M36 33l5 6a24 24 0 0 1 18 0l5-6 2 10c3 3 4 7 4 11 0 9-6 14-15 15v8h-10v-8c-9-1-15-6-15-15 0-4 1-8 4-11z"
        fill="#181b20"
      />
      <path d="M40 69c-4 0-6-2-8-5" fill="none" stroke="#181b20" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Vercel() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 26 76 71H24z" fill="#fff" />
    </svg>
  );
}

function Supabase({ uid }: { uid: string }) {
  const g = `tt-supabase-${uid}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="30" y1="20" x2="70" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5fe3a8" />
          <stop offset="1" stopColor="#24a86c" />
        </linearGradient>
      </defs>
      <path d="M55 17 26 57h25l-6 26 29-40H49z" fill={`url(#${g})`} />
    </svg>
  );
}

function Tailwind() {
  // two stacked waves
  const wave = "c4-8 9-12 16-12 10 0 11 7 16 9 4 1 8 0 11-3-4 8-9 12-16 12-10 0-11-7-16-9-4-1-8 0-11 3z";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={`M34 44${wave}`} fill="#22b8e8" />
      <path d={`M18 62${wave}`} fill="#22b8e8" />
    </svg>
  );
}

export function AppGlyph({ app, uid }: { app: AppId; uid: string }) {
  switch (app) {
    case "codex":
      return <Codex uid={uid} />;
    case "pencil":
      return <Pencil uid={uid} />;
    case "claude":
      return <Claude />;
    case "figma":
      return <Figma />;
    case "vscode":
      return <VSCode uid={uid} />;
    case "github":
      return <GitHub />;
    case "vercel":
      return <Vercel />;
    case "supabase":
      return <Supabase uid={uid} />;
    case "tailwind":
      return <Tailwind />;
    default:
      return <Blocks />;
  }
}

export function AppTile({ app, uid, className = "" }: { app: AppId; uid: string; className?: string }) {
  return (
    <span className={`tt-app tt-app-${app} ${className}`.trim()}>
      <AppGlyph app={app} uid={uid} />
    </span>
  );
}
