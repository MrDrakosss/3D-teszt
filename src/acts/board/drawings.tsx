/**
 * Inline architectural line drawings. Every stroke has pathLength=1 and the `draw` class,
 * so it can be animated with stroke-dashoffset when its panel enters.
 */

const D = { pathLength: 1, className: 'draw' } as const;

function Spruce({ x, y, h }: { x: number; y: number; h: number }) {
  const w = h * 0.34;
  const t = h / 4;
  return (
    <path
      {...D}
      d={`M${x},${y - h} L${x - w * 0.45},${y - h + t * 1.2} L${x - w * 0.2},${y - h + t * 1.1} L${x - w * 0.7},${y - h + t * 2.3} L${x - w * 0.35},${y - h + t * 2.2} L${x - w},${y - t * 0.4} L${x + w},${y - t * 0.4} L${x + w * 0.35},${y - h + t * 2.2} L${x + w * 0.7},${y - h + t * 2.3} L${x + w * 0.2},${y - h + t * 1.1} L${x + w * 0.45},${y - h + t * 1.2} Z M${x},${y - t * 0.4} V${y}`}
    />
  );
}

export function LocationMap() {
  return (
    <svg className="drawing" viewBox="0 0 400 300" role="img" aria-label="Helyszínrajz: a tó északi partja, a telek jelölésével">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <path {...D} d="M40,150 C60,95 130,80 190,96 C250,110 300,78 350,104 C384,122 380,182 334,204 C286,226 230,210 180,224 C120,240 56,222 44,186 C40,174 38,162 40,150 Z" strokeWidth="1.4" />
        <path {...D} d="M20,120 C70,52 160,44 220,62 C280,80 330,40 384,74" opacity="0.5" />
        <path {...D} d="M10,96 C70,22 170,18 236,36 C300,54 350,14 396,40" opacity="0.35" />
        <path {...D} d="M14,250 C70,276 160,268 220,254 C290,238 340,262 392,240" opacity="0.4" />
        <path {...D} d="M0,70 C90,0 200,4 260,14 C320,24 360,0 400,10" opacity="0.25" />
        <path {...D} d="M0,272 C60,262 120,286 180,280 C240,274 300,290 400,276" strokeDasharray="0.012 0.012" opacity="0.7" />
        {[
          [120, 88],
          [150, 84],
          [228, 100],
          [262, 94],
          [296, 86],
          [318, 92],
        ].map(([x, y]) => (
          <rect key={`${x}`} {...D} x={x - 4} y={y - 9} width="8" height="6" />
        ))}
        <circle {...D} cx="196" cy="90" r="11" strokeWidth="1.4" />
        <path {...D} d="M188,90 H204 M196,82 V98" />
        <path {...D} d="M196,79 L206,54 H290" />
        <path {...D} d="M356,30 L364,52 L356,46 L348,52 Z" />
        <path {...D} d="M40,292 H120 M40,288 V296 M80,290 V294 M120,288 V296" />
      </g>
      <g className="drawing__text">
        <text x="210" y="50">THE LANTERN</text>
        <text x="352" y="68">É</text>
        <text x="40" y="284">0</text>
        <text x="108" y="284">250 m</text>
        <text x="160" y="160" className="drawing__text--water">ARDMERE-TÓ</text>
      </g>
    </svg>
  );
}

export function Elevation() {
  const glazing: number[] = [];
  for (let x = 236; x <= 364; x += 16) glazing.push(x);
  return (
    <svg className="drawing" viewBox="0 0 600 380" role="img" aria-label="Déli homlokzat vonalrajza: meredek nyeregtető, teljesen üvegezett oromzat">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <path {...D} d="M0,318 C120,312 200,322 300,320 C420,318 500,306 600,300" strokeWidth="1.4" />
        <path {...D} d="M210,320 V214 L300,104 L390,214 V320" strokeWidth="1.6" />
        <path {...D} d="M196,228 L300,92 L404,228" strokeWidth="2.2" />
        <path {...D} d="M224,312 V222 L300,128 L376,222 V312 Z" />
        {glazing.map((x) => {
          const top = x < 300 ? 222 - ((x - 224) / 76) * 94 : 222 - ((376 - x) / 76) * 94;
          return <path key={x} {...D} d={`M${x},${Math.max(top, 128)} V312`} opacity="0.7" />;
        })}
        <path {...D} d="M224,250 H376" opacity="0.8" />
        <path {...D} d="M150,320 H450 M150,326 H450" opacity="0.6" />
        <Spruce x={110} y={318} h={150} />
        <Spruce x={150} y={320} h={110} />
        <Spruce x={480} y={308} h={140} />
        <Spruce x={520} y={306} h={100} />
        <path {...D} d="M440,320 V300 M440,304 l-4,6 M440,304 l4,6 M436,286 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0" opacity="0.8" />
        <path {...D} d="M560,320 V92 M554,320 H566 M554,92 H566" opacity="0.6" />
        <path {...D} d="M188,340 H412 M188,334 V346 M412,334 V346" opacity="0.6" />
      </g>
      <g className="drawing__text">
        <text x="572" y="210">12,0 m</text>
        <text x="282" y="362">14,0 m</text>
        <text x="20" y="300">+2710</text>
      </g>
    </svg>
  );
}

export function FloorPlan() {
  return (
    <svg className="drawing" viewBox="0 0 520 360" role="img" aria-label="Földszinti alaprajz: nappali, konyha, étkező, hálók, dolgozószoba és wellness">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <rect {...D} x="20" y="20" width="400" height="300" strokeWidth="2.4" />
        <rect {...D} x="28" y="28" width="384" height="284" />
        <path {...D} d="M200,28 V180 M200,220 V312" strokeWidth="1.6" />
        <path {...D} d="M28,190 H120 M150,190 H200" strokeWidth="1.6" />
        <path {...D} d="M300,190 H412 M300,190 V260 M300,290 V312" strokeWidth="1.6" />
        <path {...D} d="M200,180 A40,40 0 0,1 240,220" opacity="0.6" />
        <path {...D} d="M120,190 A30,30 0 0,0 150,160" opacity="0.6" />
        <path {...D} d="M300,260 A30,30 0 0,1 330,290" opacity="0.6" />
        <rect {...D} x="230" y="60" width="140" height="44" rx="4" />
        <rect {...D} x="250" y="120" width="70" height="40" />
        <circle {...D} cx="110" cy="110" r="34" />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return <circle key={i} {...D} cx={110 + Math.cos(a) * 46} cy={110 + Math.sin(a) * 46} r="7" />;
        })}
        <rect {...D} x="44" y="230" width="90" height="60" />
        <rect {...D} x="330" y="210" width="60" height="40" />
        <path {...D} d="M420,60 H500 V280 H420" strokeDasharray="0.01 0.012" />
        {[80, 110, 140, 170, 200, 230, 260].map((y) => (
          <path key={y} {...D} d={`M420,${y} H500`} opacity="0.35" />
        ))}
        <path {...D} d="M470,330 L478,350 L470,344 L462,350 Z" />
      </g>
      <g className="drawing__text">
        <text x="290" y="40">NAPPALI</text>
        <text x="80" y="40">ÉTKEZŐ</text>
        <text x="80" y="176">KONYHA</text>
        <text x="80" y="214">HÁLÓ</text>
        <text x="222" y="300">DOLGOZÓ</text>
        <text x="320" y="300">WELLNESS</text>
        <text x="432" y="52">TERASZ</text>
      </g>
    </svg>
  );
}

/** Isometric projection of a gabled volume with a terrace. */
export function Isometric() {
  const c = Math.cos(Math.PI / 6);
  const s = Math.sin(Math.PI / 6);
  const k = 22;
  const p = (x: number, y: number, z: number) => `${(200 + (x - z) * c * k).toFixed(1)},${(190 + (x + z) * s * k - y * k).toFixed(1)}`;
  const L = 8;
  const W = 5;
  const H = 2.6;
  const R = 6.2;
  const lines = [
    [p(0, 0, 0), p(L, 0, 0), p(L, 0, W), p(0, 0, W), p(0, 0, 0)],
    [p(0, 0, 0), p(0, H, 0)],
    [p(L, 0, 0), p(L, H, 0)],
    [p(L, 0, W), p(L, H, W)],
    [p(0, 0, W), p(0, H, W)],
    [p(0, H, 0), p(L, H, 0)],
    [p(0, H, W), p(L, H, W)],
    [p(0, H, 0), p(0, R, W / 2), p(0, H, W)],
    [p(L, H, 0), p(L, R, W / 2), p(L, H, W)],
    [p(0, R, W / 2), p(L, R, W / 2)],
  ];
  const glazing: string[][] = [];
  for (let i = 1; i < 5; i++) {
    const z = (W / 5) * i;
    const top = H + (R - H) * (1 - Math.abs(z - W / 2) / (W / 2));
    glazing.push([p(L, 0.2, z), p(L, top - 0.3, z)]);
  }
  const deck = [p(L, 0, -0.5), p(L + 3, 0, -0.5), p(L + 3, 0, W + 0.5), p(L, 0, W + 0.5)];
  return (
    <svg className="drawing" viewBox="0 0 420 340" role="img" aria-label="Axonometrikus vonalrajz a házról és teraszáról">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinejoin="round">
        {lines.map((pts, i) => (
          <polyline key={i} {...D} points={pts.join(' ')} strokeWidth={i < 1 ? 1.6 : 1.1} />
        ))}
        {glazing.map((pts, i) => (
          <polyline key={`g${i}`} {...D} points={pts.join(' ')} opacity="0.7" />
        ))}
        <polyline {...D} points={[...deck, deck[0]].join(' ')} opacity="0.8" />
        {[1, 2].map((i) => (
          <polyline key={`d${i}`} {...D} points={[p(L + i, 0, -0.5), p(L + i, 0, W + 0.5)].join(' ')} opacity="0.4" />
        ))}
        <polyline {...D} points={[p(-2, 0, -2), p(L + 5, 0, -2)].join(' ')} opacity="0.3" />
        <polyline {...D} points={[p(-2, 0, W + 2), p(L + 5, 0, W + 2)].join(' ')} opacity="0.3" />
      </g>
    </svg>
  );
}

export function Section() {
  return (
    <svg className="drawing" viewBox="0 0 600 360" role="img" aria-label="Keresztmetszet a nyári és téli napsugarak beesési szögével">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <path {...D} d="M0,300 C140,296 260,306 360,300 C460,294 520,280 600,270" strokeWidth="1.4" />
        <path {...D} d="M150,300 V180 L300,60 L450,180 V300" strokeWidth="2.4" />
        <path {...D} d="M120,204 L300,46 L480,204" strokeWidth="1.6" />
        <path {...D} d="M150,210 H330" strokeWidth="2.4" />
        <rect {...D} x="330" y="150" width="60" height="150" />
        {[160, 180, 200, 220, 240, 260, 280].map((y) => (
          <path key={y} {...D} d={`M330,${y} L390,${y - 18}`} opacity="0.4" />
        ))}
        <path {...D} d="M150,300 H450 M150,310 H450" />
        <path {...D} d="M40,40 L470,206" strokeDasharray="0.02 0.015" opacity="0.8" />
        <path {...D} d="M40,250 L460,286" strokeDasharray="0.02 0.015" opacity="0.8" />
        <circle {...D} cx="40" cy="40" r="10" />
        <circle {...D} cx="40" cy="250" r="7" />
        <path {...D} d="M450,250 L440,226 M450,250 L460,226" opacity="0.6" />
      </g>
      <g className="drawing__text">
        <text x="58" y="34">NYÁR 68°</text>
        <text x="54" y="244">TÉL 21°</text>
        <text x="336" y="140">GRÁNITMAG</text>
        <text x="200" y="200">GALÉRIA</text>
      </g>
    </svg>
  );
}

export function SunPath() {
  return (
    <svg className="drawing" viewBox="0 0 300 300" role="img" aria-label="Napút-diagram: nyári, napéjegyenlőségi és téli pálya">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        {[130, 100, 70, 40].map((r) => (
          <circle key={r} {...D} cx="150" cy="150" r={r} opacity={r === 130 ? 1 : 0.35} />
        ))}
        <path {...D} d="M150,14 V286 M14,150 H286" opacity="0.4" />
        <path {...D} d="M38,190 C70,40 230,40 262,190" strokeWidth="1.6" />
        <path {...D} d="M30,150 C70,86 230,86 270,150" strokeWidth="1.3" />
        <path {...D} d="M64,108 C100,130 200,130 236,108" strokeWidth="1.1" />
        <rect {...D} x="138" y="140" width="24" height="20" />
      </g>
      <g fill="currentColor">
        <circle cx="150" cy="78" r="5" className="sun-dot" />
        <circle cx="150" cy="102" r="4" className="sun-dot" />
        <circle cx="150" cy="124" r="3.5" className="sun-dot" />
      </g>
      <g className="drawing__text">
        <text x="146" y="10">É</text>
        <text x="290" y="154">K</text>
        <text x="146" y="298">D</text>
        <text x="0" y="154">NY</text>
        <text x="200" y="64">JÚN. 21.</text>
        <text x="214" y="98">MÁRC. 21.</text>
        <text x="190" y="140">DEC. 21.</text>
      </g>
    </svg>
  );
}

export function SunHoursChart({ data, labels, title }: { data: number[]; labels: string[]; title: string }) {
  const max = Math.max(...data);
  const bw = 16;
  const gap = 8;
  const h = 120;
  return (
    <figure className="chart">
      <figcaption className="label">{title}</figcaption>
      <svg viewBox={`0 0 ${data.length * (bw + gap)} ${h + 18}`} role="img" aria-label={`${title}: ${data.join(', ')}`}>
        {data.map((v, i) => (
          <g key={i}>
            <rect className="chart__bar" x={i * (bw + gap)} y={h - (v / max) * h} width={bw} height={(v / max) * h} />
            <text x={i * (bw + gap) + bw / 2} y={h + 14} textAnchor="middle">
              {labels[i]}
            </text>
          </g>
        ))}
        <line x1="0" y1={h + 0.5} x2={data.length * (bw + gap)} y2={h + 0.5} stroke="currentColor" opacity="0.4" />
      </svg>
    </figure>
  );
}

export function Donut({ items, caption }: { items: { label: string; value: number }[]; caption: string }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  let acc = 0;
  const shades = ['#1d1b19', '#8C6F58', '#b8a18c', '#55483d', '#cdbfb0', '#a68b74'];
  return (
    <figure className="donut">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${caption}: ${items.map((i) => `${i.label} ${i.value}%`).join(', ')}`}>
        {items.map((item, i) => {
          const len = (item.value / total) * 100;
          const offset = -acc;
          acc += len;
          return (
            <circle
              key={item.label}
              className="donut__seg"
              cx="60"
              cy="60"
              r="44"
              pathLength={100}
              fill="none"
              stroke={shades[i % shades.length]}
              strokeWidth="14"
              strokeDasharray={`${Math.max(0, len - 0.6)} ${100 - Math.max(0, len - 0.6)}`}
              strokeDashoffset={offset}
              transform="rotate(-90 60 60)"
              data-len={Math.max(0, len - 0.6)}
            />
          );
        })}
        <text x="60" y="58" textAnchor="middle" className="donut__total">
          640
        </text>
        <text x="60" y="72" textAnchor="middle" className="donut__unit">
          m²
        </text>
      </svg>
      <figcaption>
        <p className="label">{caption}</p>
        <ul className="donut__legend">
          {items.map((item, i) => (
            <li key={item.label}>
              <span className="donut__swatch" style={{ background: shades[i % shades.length] }} />
              <span>{item.label}</span>
              <span className="donut__value">{item.value}%</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
