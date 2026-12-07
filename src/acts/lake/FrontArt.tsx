import { memo } from 'react';

/**
 * Procedural front plate: houses, terraces, rocks, pines and their reflection, with a
 * transparent sky. Authored in the 1920×1080 hero image space. Used when
 * public/hero/front.png is missing.
 */

const W = 1920;
const WATER = 708;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A spruce silhouette: jagged tiers widening towards the base. */
function spruce(x: number, top: number, base: number, halfW: number, rnd: () => number): string {
  const h = base - top;
  const tiers = 7 + Math.floor(rnd() * 4);
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers;
    const y = top + h * t * 0.9;
    const tierH = (h * 0.9) / tiers;
    const hwL = halfW * (0.12 + 0.88 * t) * (0.82 + rnd() * 0.36);
    const hwR = halfW * (0.12 + 0.88 * t) * (0.82 + rnd() * 0.36);
    left.push(`${r1(x - hwL * 0.42)},${r1(y - tierH * 0.62)}`, `${r1(x - hwL)},${r1(y + rnd() * 3)}`);
    right.unshift(`${r1(x + hwR)},${r1(y + rnd() * 3)}`, `${r1(x + hwR * 0.42)},${r1(y - tierH * 0.62)}`);
  }
  const trunk = halfW * 0.1;
  return `M${r1(x)},${r1(top)}L${left.join('L')}L${r1(x - trunk)},${r1(base)}L${r1(x + trunk)},${r1(base)}L${right.join('L')}Z`;
}

function forest(seed: number, opts: { from: number; to: number; spacing: [number, number]; top: (x: number) => number; base: number; halfW: [number, number] }) {
  const rnd = mulberry32(seed);
  const parts: string[] = [];
  for (let x = opts.from; x < opts.to; x += opts.spacing[0] + rnd() * (opts.spacing[1] - opts.spacing[0])) {
    const halfW = opts.halfW[0] + rnd() * (opts.halfW[1] - opts.halfW[0]);
    parts.push(spruce(x, opts.top(x) + rnd() * 26 - 13, opts.base, halfW, rnd));
  }
  return parts.join('');
}

interface House {
  cx: number;
  hw: number;
  eave: number;
  peak: number;
  base: number;
  glow: number;
  glazing: 'full' | 'lower' | 'windows';
}

const HOUSES: House[] = [
  { cx: 252, hw: 118, eave: 630, peak: 534, base: 700, glow: 0.7, glazing: 'windows' },
  { cx: 612, hw: 138, eave: 622, peak: 506, base: 702, glow: 0.85, glazing: 'lower' },
  { cx: 960, hw: 168, eave: 626, peak: 486, base: 704, glow: 1, glazing: 'full' },
  { cx: 1336, hw: 142, eave: 624, peak: 504, base: 702, glow: 0.8, glazing: 'full' },
  { cx: 1688, hw: 120, eave: 632, peak: 532, base: 700, glow: 0.65, glazing: 'windows' },
];

const LAMP = { x: 1050, y: 648 };

function gable(h: House, inset = 0) {
  const { cx, hw, eave, peak, base } = h;
  const slope = (eave - peak) / hw;
  const i = inset;
  return `M${cx - hw + i},${base - i * 0.6}L${cx - hw + i},${eave + i * 0.3}L${cx},${peak + i * Math.sqrt(1 + slope * slope)}L${cx + hw - i},${eave + i * 0.3}L${cx + hw - i},${base - i * 0.6}Z`;
}

function Glazing({ h, id }: { h: House; id: string }) {
  const { cx, hw, eave, peak, base, glazing } = h;
  const inset = 15;
  const mullions: number[] = [];
  for (let x = cx - hw + inset + 30; x < cx + hw - inset - 10; x += 30) mullions.push(x);

  if (glazing === 'windows') {
    const w = hw * 0.42;
    return (
      <g>
        <rect x={cx - hw + 20} y={eave + 14} width={w} height={base - eave - 26} fill={`url(#${id})`} opacity={h.glow} />
        <rect x={cx + hw - 20 - w * 0.7} y={eave + 22} width={w * 0.7} height={base - eave - 34} fill={`url(#${id})`} opacity={h.glow * 0.7} />
        <path d={`M${cx - 7},${peak + 34}L${cx + 7},${peak + 34}L${cx + 7},${eave + 4}L${cx - 7},${eave + 4}Z`} fill={`url(#${id})`} opacity={h.glow * 0.9} />
      </g>
    );
  }

  const clipId = `${id}-clip`;
  const lowerOnly = glazing === 'lower';
  return (
    <g>
      <clipPath id={clipId}>
        {lowerOnly ? (
          <rect x={cx - hw + inset} y={eave - 12} width={(hw - inset) * 2} height={base - eave + 2} />
        ) : (
          <path d={gable(h, inset)} />
        )}
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x={cx - hw} y={peak} width={hw * 2} height={base - peak} fill={`url(#${id})`} opacity={h.glow} />
        {/* interior depth: back wall shading, slab, furniture */}
        <rect x={cx - hw} y={peak} width={hw * 2} height={(eave - peak) * 0.55} fill="#3a1e08" opacity={0.28} />
        <rect x={cx - hw} y={eave + 4} width={hw * 2} height={5} fill="#1a0f06" opacity={0.85} />
        <path d={`M${cx - hw * 0.62},${base - 6}h${hw * 0.5}v-12h-${hw * 0.08}v-6h-${hw * 0.34}v6h-${hw * 0.08}z`} fill="#2a1406" opacity={0.75} />
        <path d={`M${cx + hw * 0.28},${base - 6}l6,-30l6,30z`} fill="#2a1406" opacity={0.6} />
        <line x1={cx} y1={peak + 30} x2={cx} y2={eave - 16} stroke="#2a1406" strokeWidth={1.2} opacity={0.8} />
        <circle cx={cx} cy={eave - 14} r={4} fill="#fff4dc" />
        <circle cx={cx - hw * 0.4} cy={eave + 26} r={2.6} fill="#fff1d6" />
        <circle cx={cx + hw * 0.4} cy={eave + 26} r={2.6} fill="#fff1d6" />
        {mullions.map((x) => (
          <line key={x} x1={x} y1={peak} x2={x} y2={base} stroke="#120a04" strokeWidth={2} opacity={0.85} />
        ))}
      </g>
    </g>
  );
}

function HouseShape({ h, index }: { h: House; index: number }) {
  const { cx, hw, eave, peak, base } = h;
  const over = 18;
  const slope = (eave - peak) / hw;
  const roof = `M${cx - hw - over},${eave + over * slope + 2}L${cx},${peak - 9}L${cx + hw + over},${eave + over * slope + 2}`;
  const claddingLines: number[] = [];
  for (let x = cx - hw + 8; x < cx + hw; x += 9) claddingLines.push(x);
  return (
    <g>
      <path d={gable(h)} fill="#0a0f14" />
      <g opacity={0.55}>
        {claddingLines.map((x) => (
          <line key={x} x1={x} y1={peak + Math.abs(x - cx) * slope} x2={x} y2={base} stroke="#131c24" strokeWidth={1} />
        ))}
      </g>
      <Glazing h={h} id={`glass-${index}`} />
      <path d={roof} fill="none" stroke="#04070a" strokeWidth={13} strokeLinejoin="miter" />
      <path d={roof} fill="none" stroke="#9db2c8" strokeWidth={1.4} opacity={0.32} transform="translate(0,-6.5)" />
      <rect x={cx - hw - 4} y={base - 8} width={hw * 2 + 8} height={10} fill="#1b2026" />
    </g>
  );
}

function Terrace({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const posts: number[] = [];
  for (let x = x0 + 10; x < x1; x += 42) posts.push(x);
  return (
    <g>
      <rect x={x0} y={y} width={x1 - x0} height={6} fill="#0c1116" />
      <rect x={x0} y={y - 17} width={x1 - x0} height={17} fill="#ffd6a3" opacity={0.05} />
      <line x1={x0} y1={y - 17} x2={x1} y2={y - 17} stroke="#ffd9ad" strokeWidth={1.2} opacity={0.32} />
      {posts.map((x) => (
        <line key={x} x1={x} y1={y + 6} x2={x} y2={WATER + 4} stroke="#080c10" strokeWidth={3} />
      ))}
    </g>
  );
}

const BACK_FOREST = forest(11, {
  from: -30,
  to: W + 30,
  spacing: [8, 15],
  top: (x) => 584 + 18 * Math.sin(x / 230) + 10 * Math.sin(x / 71 + 1.3),
  base: 712,
  halfW: [10, 17],
});

const MID_FOREST = forest(29, {
  from: -30,
  to: W + 30,
  spacing: [11, 22],
  top: (x) => 626 + 14 * Math.sin(x / 180 + 0.7),
  base: 712,
  halfW: [13, 21],
});

const NEAR_PINES = (() => {
  const rnd = mulberry32(73);
  const trees: [number, number, number][] = [
    [8, 528, 62],
    [92, 566, 46],
    [150, 600, 30],
    [404, 556, 34],
    [430, 590, 26],
    [772, 560, 30],
    [790, 594, 22],
    [1148, 556, 30],
    [1170, 592, 24],
    [1518, 548, 34],
    [1546, 590, 26],
    [1836, 570, 46],
    [1906, 526, 62],
  ];
  return trees.map(([x, top, hw]) => spruce(x, top, 714, hw, rnd)).join('');
})();

const ROCKS = (() => {
  const rnd = mulberry32(5);
  let d = `M-20,${WATER - 4}`;
  for (let x = -20; x <= W + 20; x += 18 + rnd() * 30) d += `L${r1(x)},${r1(WATER - 6 + rnd() * 9)}`;
  d += `L${W + 20},${WATER + 6}L-20,${WATER + 6}Z`;
  const boulders = [
    [330, 8, 26],
    [372, 5, 16],
    [890, 7, 22],
    [1210, 9, 30],
    [1252, 5, 14],
    [1610, 8, 24],
  ]
    .map(([x, h, w]) => `M${x - w},${WATER + 6}Q${x - w * 0.6},${WATER - h * 2.2} ${x},${WATER - h * 2.4}Q${x + w * 0.7},${WATER - h * 2} ${x + w},${WATER + 6}Z`)
    .join('');
  return d + boulders;
})();

const WATER_STREAKS = (() => {
  const rnd = mulberry32(91);
  const lines: { x: number; y: number; w: number; o: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const y = WATER + 30 + Math.pow(rnd(), 1.4) * 340;
    lines.push({ x: rnd() * W, y, w: 40 + rnd() * 260 * (y / 900), o: 0.03 + rnd() * 0.08 });
  }
  return lines;
})();

function FrontArtImpl({ animateRipple }: { animateRipple: boolean }) {
  return (
    <svg className="front-art" viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        {HOUSES.map((h, i) => (
          <linearGradient key={i} id={`glass-${i}`} x1="0" y1={h.peak} x2="0" y2={h.base} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffe2b4" />
            <stop offset="0.55" stopColor="#ffb468" />
            <stop offset="1" stopColor="#f08a3c" />
          </linearGradient>
        ))}
        <linearGradient id="mist" x1="0" y1="560" x2="0" y2="712" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#a9bdd3" stopOpacity="0" />
          <stop offset="0.6" stopColor="#a9bdd3" stopOpacity="0.13" />
          <stop offset="1" stopColor="#a9bdd3" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="reflectFade" x1="0" y1={WATER} x2="0" y2="1000" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="reflectMask" maskUnits="userSpaceOnUse" x="0" y={WATER} width="1920" height="372">
          <rect x="0" y={WATER} width="1920" height="372" fill="url(#reflectFade)" />
        </mask>
        <linearGradient id="waterShade" x1="0" y1={WATER} x2="0" y2="1080" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#02060b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#000" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id="lampGlow">
          <stop offset="0" stopColor="#ffe6bd" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#ffc47c" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ff9a45" stopOpacity="0" />
        </radialGradient>
        <filter id="bloom" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="bloomWide" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="46" />
        </filter>
        <filter id="waterRipple" x="0" y="-5%" width="100%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.09" numOctaves="2" seed="7" result="noise">
            {animateRipple ? (
              <animate attributeName="baseFrequency" dur="18s" values="0.0035 0.09;0.0045 0.11;0.0035 0.09" repeatCount="indefinite" />
            ) : null}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" result="displaced" />
          <feGaussianBlur in="displaced" stdDeviation="1.6 0.6" />
        </filter>
      </defs>

      {/* water tone over the photographic lake */}
      <rect x="0" y={WATER} width="1920" height={1080 - WATER} fill="url(#waterShade)" />

      <g id="shore">
        <path d={BACK_FOREST} fill="#15212c" />
        <rect x="0" y="560" width="1920" height="152" fill="url(#mist)" />
        <path d={MID_FOREST} fill="#0d151c" />

        <g filter="url(#bloomWide)" opacity="0.55">
          {HOUSES.map((h, i) => (
            <path key={i} d={gable(h, 20)} fill="#ff9d4d" opacity={h.glow * (h.glazing === 'windows' ? 0.35 : 0.8)} />
          ))}
        </g>

        <rect x="740" y="664" width="56" height="40" fill="#0b1015" />
        <rect x="750" y="676" width="34" height="11" fill="#ffb468" opacity="0.5" />
        <rect x="1124" y="660" width="76" height="44" fill="#0b1015" />
        <rect x="1132" y="672" width="58" height="12" fill="#ffc07a" opacity="0.75" />

        {HOUSES.map((h, i) => (
          <HouseShape key={i} h={h} index={i} />
        ))}

        <g filter="url(#bloom)" opacity="0.75">
          {HOUSES.filter((h) => h.glazing !== 'windows').map((h, i) => (
            <path key={i} d={gable(h, 24)} fill="#ffb066" opacity={h.glow * 0.7} />
          ))}
        </g>

        {/* entrance door + lantern of the central house */}
        <rect x="1004" y="652" width="28" height="48" fill="#ffd9a6" />
        <rect x="1016.5" y="652" width="3" height="48" fill="#6b3a12" opacity="0.6" />
        <line x1={LAMP.x} y1={LAMP.y + 6} x2={LAMP.x} y2="704" stroke="#05080b" strokeWidth="3" />
        <circle cx={LAMP.x} cy={LAMP.y} r="44" fill="url(#lampGlow)" />
        <rect x={LAMP.x - 5} y={LAMP.y - 6} width="10" height="12" rx="1.5" fill="#fff1d4" />

        <Terrace x0={500} x1={760} y={702} />
        <Terrace x0={800} x1={1190} y={704} />
        <Terrace x0={1214} x1={1480} y={702} />

        <path d={NEAR_PINES} fill="#060a0e" />
        <path d={ROCKS} fill="#070b0f" />
      </g>

      {/* reflection: the whole shore mirrored around the waterline */}
      <g mask="url(#reflectMask)">
        <use href="#shore" transform={`translate(0 ${WATER * 2}) scale(1 -1)`} filter="url(#waterRipple)" opacity="0.62" />
      </g>

      <g>
        {WATER_STREAKS.map((s, i) => (
          <rect key={i} x={s.x} y={s.y} width={s.w} height={1.2} fill="#b9cce0" opacity={s.o} />
        ))}
      </g>
    </svg>
  );
}

export const FrontArt = memo(FrontArtImpl);
