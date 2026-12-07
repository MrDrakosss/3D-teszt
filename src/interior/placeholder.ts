import type { Quad, RoomConfig } from '../config';

/**
 * Canvas stand-ins for missing room renders: a one-point-perspective room with a wooden
 * ceiling, a big window onto glowing mountains, warm lights, the configured doorway and,
 * in the study, a laptop exactly at the configured screen quad.
 */
export function drawPlaceholderRoom(room: RoomConfig, index: number, w = 1800, h = 1100): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const hue = [28, 32, 24, 20][index % 4];

  // Back wall rectangle (vanishing box).
  const bx0 = w * 0.3;
  const bx1 = w * 0.7;
  const by0 = h * 0.3;
  const by1 = h * 0.68;

  // Walls
  const wall = g.createLinearGradient(0, 0, w, 0);
  wall.addColorStop(0, `hsl(${hue} 22% 16%)`);
  wall.addColorStop(0.5, `hsl(${hue} 28% 30%)`);
  wall.addColorStop(1, `hsl(${hue} 22% 14%)`);
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);

  // Ceiling (wood slats)
  g.fillStyle = `hsl(${hue} 45% 22%)`;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  g.lineTo(bx1, by0);
  g.lineTo(bx0, by0);
  g.closePath();
  g.fill();
  g.strokeStyle = `hsla(${hue} 50% 40% / 0.5)`;
  g.lineWidth = 2;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    g.beginPath();
    g.moveTo(t * w, 0);
    g.lineTo(bx0 + t * (bx1 - bx0), by0);
    g.stroke();
  }

  // Floor
  const floor = g.createLinearGradient(0, by1, 0, h);
  floor.addColorStop(0, `hsl(${hue} 20% 22%)`);
  floor.addColorStop(1, `hsl(${hue} 25% 10%)`);
  g.fillStyle = floor;
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(w, h);
  g.lineTo(bx1, by1);
  g.lineTo(bx0, by1);
  g.closePath();
  g.fill();

  // Back wall with a big window onto the mountains.
  g.fillStyle = `hsl(${hue} 18% 24%)`;
  g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  const wx0 = bx0 + (bx1 - bx0) * 0.08;
  const wx1 = bx1 - (bx1 - bx0) * 0.08;
  const wy0 = by0 + (by1 - by0) * 0.1;
  const wy1 = by1 - (by1 - by0) * 0.12;
  const sky = g.createLinearGradient(0, wy0, 0, wy1);
  sky.addColorStop(0, '#20395a');
  sky.addColorStop(0.65, '#d39a7a');
  sky.addColorStop(1, '#3a3640');
  g.fillStyle = sky;
  g.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  g.fillStyle = '#1c2633';
  g.beginPath();
  g.moveTo(wx0, wy1);
  for (let i = 0; i <= 12; i++) {
    const x = wx0 + ((wx1 - wx0) * i) / 12;
    g.lineTo(x, wy0 + (wy1 - wy0) * (0.55 + 0.18 * Math.sin(i * 1.7 + index)));
  }
  g.lineTo(wx1, wy1);
  g.closePath();
  g.fill();
  g.strokeStyle = '#0b0d10';
  g.lineWidth = 6;
  for (let i = 1; i < 4; i++) {
    const x = wx0 + ((wx1 - wx0) * i) / 4;
    g.beginPath();
    g.moveTo(x, wy0);
    g.lineTo(x, wy1);
    g.stroke();
  }

  // Doorway to the next room
  if (room.doorway) {
    const d = room.doorway;
    const glow = g.createLinearGradient(0, d.y0 * h, 0, d.y1 * h);
    glow.addColorStop(0, '#ffd9a6');
    glow.addColorStop(1, '#c97a3c');
    g.fillStyle = glow;
    g.fillRect(d.x0 * w, d.y0 * h, (d.x1 - d.x0) * w, (d.y1 - d.y0) * h);
    g.strokeStyle = '#120c08';
    g.lineWidth = 8;
    g.strokeRect(d.x0 * w, d.y0 * h, (d.x1 - d.x0) * w, (d.y1 - d.y0) * h);
  }

  // Warm pendant lights
  for (let i = 0; i < 3; i++) {
    const x = w * (0.36 + i * 0.14);
    const y = h * 0.24;
    const r = g.createRadialGradient(x, y, 0, x, y, h * 0.2);
    r.addColorStop(0, 'rgba(255, 214, 160, 0.85)');
    r.addColorStop(1, 'rgba(255, 170, 90, 0)');
    g.fillStyle = r;
    g.fillRect(x - h * 0.2, y - h * 0.2, h * 0.4, h * 0.4);
  }

  if (room.laptopQuad) drawLaptop(g, room.laptopQuad, w, h);

  // Vignette
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  return c;
}

function drawLaptop(g: CanvasRenderingContext2D, q: Quad, w: number, h: number) {
  const pts = q.map((p) => ({ x: p.x * w, y: p.y * h }));
  // Desk
  g.fillStyle = '#2a1d14';
  g.fillRect(0, pts[2].y + h * 0.04, w, h);
  // Lid with bezel
  g.fillStyle = '#0d0f12';
  g.beginPath();
  g.moveTo(pts[0].x - 10, pts[0].y - 10);
  g.lineTo(pts[1].x + 10, pts[1].y - 10);
  g.lineTo(pts[2].x + 10, pts[2].y + 10);
  g.lineTo(pts[3].x - 10, pts[3].y + 10);
  g.closePath();
  g.fill();
  // Screen
  g.fillStyle = '#e9e5de';
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
  g.fill();
  // Keyboard base
  g.fillStyle = '#1a1c20';
  g.beginPath();
  g.moveTo(pts[3].x - 10, pts[3].y + 10);
  g.lineTo(pts[2].x + 10, pts[2].y + 10);
  g.lineTo(pts[2].x + 60, pts[2].y + h * 0.12);
  g.lineTo(pts[3].x - 60, pts[3].y + h * 0.12);
  g.closePath();
  g.fill();
}
