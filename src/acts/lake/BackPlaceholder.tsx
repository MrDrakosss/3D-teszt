/** Stand-in for public/hero/back.jpg: dusk sky with layered ridges, in hero image space. */
export function BackPlaceholder() {
  return (
    <svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{ width: '100%', height: '100%', display: 'block' }}>
      <defs>
        <linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a3150" />
          <stop offset="0.45" stopColor="#4f6f93" />
          <stop offset="0.6" stopColor="#c99a86" />
          <stop offset="0.66" stopColor="#2a3a4c" />
          <stop offset="1" stopColor="#03060a" />
        </linearGradient>
        <linearGradient id="ph-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9cc" />
          <stop offset="1" stopColor="#38475a" />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#ph-sky)" />
      <path d="M0 520 L180 470 L320 495 L520 410 L640 455 L760 400 L900 450 L1040 395 L1200 440 L1330 405 L1500 455 L1660 420 L1800 460 L1920 440 L1920 600 L0 600Z" fill="url(#ph-snow)" opacity="0.9" />
      <path d="M0 560 L240 520 L460 548 L700 512 L940 556 L1180 520 L1420 552 L1700 516 L1920 548 L1920 620 L0 620Z" fill="#1c2836" />
    </svg>
  );
}
