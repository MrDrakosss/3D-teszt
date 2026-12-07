import manifest from 'virtual:asset-manifest';

const files = new Set(manifest);
const BASE = import.meta.env.BASE_URL;

/** True when public/<path> exists (decided at build time, no network probing). */
export const hasAsset = (path: string) => files.has(path);

export const assetUrl = (path: string) => `${BASE}${path}`;

export interface ResponsiveImage {
  src: string;
  sources: { type: string; srcSet: string }[];
  /** srcset of the fallback format. */
  srcSet?: string;
}

const TYPES: Record<string, string> = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

/**
 * For `hero/back.jpg`, finds generated variants such as `hero/back-1920.avif` and builds
 * <picture> sources. Works with a lone original too.
 */
export function responsiveImage(path: string): ResponsiveImage {
  const dot = path.lastIndexOf('.');
  const stem = path.slice(0, dot);
  const ext = path.slice(dot + 1);
  const escaped = stem.replace(/[.*+?^$()|[\]\\{}]/g, (c) => '\\' + c);
  const pattern = new RegExp('^' + escaped + '-(\\d+)\\.(avif|webp|jpg|png)$');
  const byType = new Map<string, { w: number; file: string }[]>();
  for (const file of manifest) {
    const m = pattern.exec(file);
    if (!m) continue;
    const list = byType.get(m[2]) ?? [];
    list.push({ w: Number(m[1]), file });
    byType.set(m[2], list);
  }
  const srcSetOf = (type: string) =>
    (byType.get(type) ?? [])
      .sort((a, b) => a.w - b.w)
      .map((v) => `${assetUrl(v.file)} ${v.w}w`)
      .join(', ');
  const sources = ['avif', 'webp']
    .filter((t) => byType.has(t))
    .map((t) => ({ type: TYPES[t], srcSet: srcSetOf(t) }));
  const fallback = byType.has(ext) ? srcSetOf(ext) : undefined;
  return { src: assetUrl(path), sources, srcSet: fallback };
}

/** Picks the best single URL for an image used in JS (canvas, preload): webp near `targetWidth`. */
export function bestImageUrl(path: string, targetWidth: number): string {
  const img = responsiveImage(path);
  const webp = img.sources.find((s) => s.type === 'image/webp')?.srcSet ?? img.srcSet;
  if (!webp) return img.src;
  const candidates = webp.split(', ').map((entry) => {
    const [url, w] = entry.split(' ');
    return { url, w: parseInt(w, 10) };
  });
  const enough = candidates.find((c) => c.w >= targetWidth);
  return (enough ?? candidates[candidates.length - 1]).url;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      img
        .decode()
        .catch(() => undefined)
        .then(() => resolve(img));
    };
    img.onerror = () => reject(new Error(`Could not load ${url}`));
    img.src = url;
  });
}
