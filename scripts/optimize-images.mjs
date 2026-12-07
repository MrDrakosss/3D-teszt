// Turns the raw photos in assets-src/ into graded, responsive images in public/.
// Run with `npm run images`. Raw sources are git-ignored; outputs are committed.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SRC = 'assets-src';
const OUT = 'public';

// Per-channel multipliers [r, g, b] give every photo the same dusk grade.
const DUSK_SKY = [0.74, 0.8, 0.92];
const WARM_INTERIOR = [0.9, 0.82, 0.72];
const NIGHT = [1, 0.96, 0.9];
const BOARD = [1, 0.98, 0.95];

/** @type {{ src: string, out: string, widths: number[], grade: number[], formats: string[], crop?: { aspect: number, focusY?: number } }[]} */
const JOBS = [
  { src: 'back.jpg', out: 'hero/back', widths: [1280, 1920, 2560], grade: DUSK_SKY, formats: ['avif', 'webp', 'jpg'], crop: { aspect: 16 / 9 } },
  { src: 'house-close.jpg', out: 'hero/house-close', widths: [1280, 2400], grade: NIGHT, formats: ['webp', 'jpg'] },
  { src: 'entrance.jpg', out: 'interior/rooms/entrance', widths: [1280, 2400], grade: WARM_INTERIOR, formats: ['webp', 'jpg'] },
  { src: 'great-room.jpg', out: 'interior/rooms/great-room', widths: [1280, 2400], grade: WARM_INTERIOR, formats: ['webp', 'jpg'] },
  { src: 'kitchen.jpg', out: 'interior/rooms/kitchen', widths: [1280, 2400], grade: WARM_INTERIOR, formats: ['webp', 'jpg'] },
  { src: 'study.jpg', out: 'interior/rooms/study', widths: [1600, 3200], grade: [1.08, 1.02, 0.94], formats: ['webp', 'jpg'] },
  { src: 'lantern-hero.jpg', out: 'lantern/hero', widths: [1280, 2560], grade: BOARD, formats: ['webp', 'jpg'] },
  { src: 'lantern-exterior.jpg', out: 'lantern/exterior', widths: [1200], grade: BOARD, formats: ['webp', 'jpg'] },
  { src: 'lantern-int-1.jpg', out: 'lantern/interior-1', widths: [1200], grade: BOARD, formats: ['webp', 'jpg'] },
  { src: 'lantern-int-2.jpg', out: 'lantern/interior-2', widths: [1200], grade: BOARD, formats: ['webp', 'jpg'] },
  { src: 'lantern-int-3.jpg', out: 'lantern/interior-3', widths: [1200], grade: BOARD, formats: ['webp', 'jpg'] },
  { src: 'lantern-int-4.jpg', out: 'lantern/interior-4', widths: [1200], grade: BOARD, formats: ['webp', 'jpg'] },
];

const ENCODERS = {
  avif: (img) => img.avif({ quality: 55, effort: 4 }),
  webp: (img) => img.webp({ quality: 80 }),
  jpg: (img) => img.jpeg({ quality: 82, mozjpeg: true, progressive: true }),
};

for (const job of JOBS) {
  const input = path.join(SRC, job.src);
  if (!existsSync(input)) {
    console.warn(`skip ${job.src} (missing)`);
    continue;
  }
  await mkdir(path.dirname(path.join(OUT, job.out)), { recursive: true });
  const meta = await sharp(input).metadata();
  const largest = Math.max(...job.widths);

  for (const width of job.widths) {
    for (const format of job.formats) {
      let img = sharp(input);
      if (job.crop) {
        const h = Math.round(meta.width / job.crop.aspect);
        const top = Math.max(0, Math.round((meta.height - h) * (job.crop.focusY ?? 0.5)));
        img = img.extract({ left: 0, top, width: meta.width, height: Math.min(h, meta.height) });
      }
      img = img.resize({ width: Math.min(width, meta.width), withoutEnlargement: true });
      img = img.linear(job.grade, [0, 0, 0]);
      const file = `${job.out}-${width}.${format}`;
      await ENCODERS[format](img).toFile(path.join(OUT, file));
      // The largest JPEG is also written under the canonical name listed in ASSETS.md.
      if (width === largest && format === 'jpg') {
        await ENCODERS.jpg(sharp(path.join(OUT, file))).toFile(path.join(OUT, `${job.out}.jpg`));
      }
      console.log('wrote', file);
    }
  }
}
