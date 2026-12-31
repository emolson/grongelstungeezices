import { useId } from 'react';

const BODY_PATH = 'M11.5 33.2 L13.5 51.2 A46.5 9.6 0 0 0 106.5 51.2 L108.5 33.2 Z';

const BUBBLES: ReadonlyArray<readonly [number, number, number]> = [
  [21, 31.8, 1.2],
  [24.5, 33.4, 0.8],
  [38, 32.8, 1.0],
  [43, 34.2, 0.7],
  [53, 32.2, 0.9],
  [67, 32.5, 1.0],
  [79, 33.6, 0.85],
  [96, 32.2, 1.2],
  [99.5, 30.8, 0.8],
];

const BACK_GUYS: ReadonlyArray<readonly [number, number, number, string]> = [
  [2, 35, 16.2, 'M35 19.3V27.5M35 21.8L29.5 17M35 21.8L39.5 26'],
  [3, 51, 14.8, 'M51 17.9V26.8M51 20.5L46.5 24.8M51 20.5L55.5 24.8'],
  [4, 69, 14.8, 'M69 17.9V26.8M69 20.3L64 16.5M69 20.3L74 16.5'],
  [5, 85, 16.2, 'M85 19.3V27.5M85 21.8L80.5 26M85 21.8L90.5 17'],
];

const FRONT_GUYS: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [1, 22, 22.2, 3.4, 'M22 25.6V33.5M22 27.8L26.5 31.8M22 27.8L13.5 29L11.5 33.2'],
  [6, 60, 23.5, 3.5, 'M60 27V36.5M60 29.8L53.5 34M60 29.8L66.5 34'],
  [7, 98, 22.2, 3.4, 'M98 25.6V33.5M98 27.8L93.5 31.8M98 27.8L106.5 29L108.5 33.2'],
];

export function HotTubLogo({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 8 120 57"
      fill="none"
      className={className}
      aria-label="3D hot tub with 7 stick figure guys"
      role="img"
    >
      <defs>
        <linearGradient id={id('body')} x1="11" y1="45" x2="109" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1a3b5c" />
          <stop offset="26%" stopColor="#2e6594" />
          <stop offset="52%" stopColor="#1d476e" />
          <stop offset="82%" stopColor="#102944" />
          <stop offset="100%" stopColor="#091729" />
        </linearGradient>
        <linearGradient id={id('rim')} x1="12" y1="21" x2="108" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="30%" stopColor="#7dd3fc" />
          <stop offset="68%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={id('lip')} x1="10" y1="40" x2="110" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369a1" />
          <stop offset="28%" stopColor="#7dd3fc" />
          <stop offset="65%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </linearGradient>
        <radialGradient id={id('water')} cx="52%" cy="46%" r="55%" fx="46%" fy="40%">
          <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#075985" stopOpacity="0.96" />
        </radialGradient>
        <linearGradient id={id('inner')} x1="16" y1="28" x2="104" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#082f49" />
          <stop offset="48%" stopColor="#0c4a6e" />
          <stop offset="100%" stopColor="#071e33" />
        </linearGradient>
        <clipPath id={id('basin')}>
          <ellipse cx={60} cy={31} rx={44.5} ry={8.2} />
        </clipPath>
        <clipPath id={id('body-clip')}>
          <path d={BODY_PATH} />
        </clipPath>
      </defs>

      <ellipse cx={60} cy={60.8} rx={47} ry={2.8} fill="#020617" opacity={0.6} />
      <path d={BODY_PATH} fill={`url(#${id('body')})`} />

      <g clipPath={`url(#${id('body-clip')})`}>
        <path
          d="M17.2 35L18.8 60M25.2 37L26.5 61M35.2 38L36.2 62M47.4 39L47.8 62M60 39V62M72.6 39L72.2 62M84.8 38L83.8 62M94.8 37L93.5 61M102.8 35L101.2 60"
          stroke="#081424"
          strokeWidth={1.15}
          opacity={0.55}
        />
        <path
          d="M26.3 37L27.6 61M36.3 38L37.3 62M48.5 39L48.9 62"
          stroke="#bae6fd"
          strokeWidth={0.8}
          opacity={0.22}
        />
        <path
          d="M12.4 41.2 A47.6 10.2 0 0 0 107.6 41.2"
          stroke="#7dd3fc"
          strokeOpacity={0.65}
          strokeWidth={1.55}
        />
        <path
          d="M13.1 47.4 A46.9 9.8 0 0 0 106.9 47.4"
          stroke="#38bdf8"
          strokeOpacity={0.55}
          strokeWidth={1.55}
        />
        <rect
          x={76.5}
          y={45.2}
          width={7.5}
          height={3.2}
          rx={1.1}
          fill="#081424"
          stroke="#38bdf8"
          strokeWidth={0.85}
          strokeOpacity={0.8}
        />
        <circle cx={79} cy={46.8} r={0.75} fill="#38bdf8" />
        <rect x={80.8} y={46.3} width={2.1} height={1} rx={0.4} fill="#a5f3fc" />
      </g>

      <path d={BODY_PATH} stroke="#38bdf8" strokeOpacity={0.65} strokeWidth={1.2} strokeLinejoin="round" />
      <path
        d="M9.5 31 L9.5 34.2 A50.5 11.2 0 0 0 110.5 34.2 L110.5 31 A50.5 11.2 0 0 1 9.5 31 Z"
        fill={`url(#${id('lip')})`}
        stroke="#0c4a6e"
        strokeWidth={0.7}
      />
      <ellipse
        cx={60}
        cy={31}
        rx={50.5}
        ry={11.2}
        fill={`url(#${id('rim')})`}
        stroke="#e0f2fe"
        strokeOpacity={0.65}
        strokeWidth={0.9}
      />
      <ellipse cx={60} cy={31} rx={44.5} ry={8.2} fill={`url(#${id('inner')})`} />

      <g clipPath={`url(#${id('basin')})`}>
        <ellipse cx={60} cy={33.2} rx={44.5} ry={8.0} fill={`url(#${id('water')})`} />
        <g stroke="#e0f2fe" strokeLinecap="round" opacity={0.7}>
          <path d="M24 31.5Q31 29.8 39 31.2M46 30.2Q54 29 63 30.2M74 31Q83 29.8 92 31.4" strokeWidth={0.9} />
          <path d="M35 35.8Q45 34.5 55 35.8M68 35.6Q77 34.4 86 35.8" strokeWidth={0.85} opacity={0.6} />
        </g>
        <g fill="#f0f9ff" opacity={0.85}>
          {BUBBLES.map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </g>

      <ellipse cx={60} cy={31} rx={44.5} ry={8.2} stroke="#082f49" strokeWidth={1.1} strokeOpacity={0.75} />

      <g stroke="#e0f2fe" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
        {BACK_GUYS.map(([guy, cx, cy, d]) => (
          <g key={guy} data-guy={guy}>
            <circle cx={cx} cy={cy} r={3.1} fill="#0b192c" />
            <path d={d} />
          </g>
        ))}
      </g>

      <path
        d="M31 28Q35 29.2 39 28M47 27.2Q51 28.4 55 27.2M65 27.2Q69 28.4 73 27.2M81 28Q85 29.2 89 28"
        stroke="#bae6fd"
        strokeWidth={0.9}
        strokeLinecap="round"
        opacity={0.75}
      />

      <g stroke="#f0f9ff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {FRONT_GUYS.map(([guy, cx, cy, r, d]) => (
          <g key={guy} data-guy={guy}>
            <circle cx={cx} cy={cy} r={r} fill="#0b192c" />
            <path d={d} />
          </g>
        ))}
      </g>

      <g stroke="#e0f2fe" strokeWidth={0.95} strokeLinecap="round" opacity={0.85}>
        <path d="M54.5 36.8 Q60 38.2 65.5 36.8" />
        <circle cx={52} cy={35.8} r={0.85} fill="#e0f2fe" stroke="none" />
        <circle cx={68} cy={35.8} r={0.85} fill="#e0f2fe" stroke="none" />
      </g>

      <path d="M15.5 31 A44.5 8.2 0 0 0 104.5 31" stroke="#bae6fd" strokeWidth={1.0} strokeOpacity={0.7} />
    </svg>
  );
}
