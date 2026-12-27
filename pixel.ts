// One drawing unit is one texel. Keep edges on the grid, even during motion.
export type Point = { x: number; y: number };
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const tau = Math.PI * 2;
export function seeded(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export class Pixels {
  g: CanvasRenderingContext2D;
  constructor(public canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d")!;
    this.g.imageSmoothingEnabled = false;
  }
  static make(width: number, height: number) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return new Pixels(c);
  }
  at(x: number, y: number, draw: () => void, mirror = false) {
    this.g.save();
    this.g.translate(Math.round(x), Math.round(y));
    if (mirror) this.g.scale(-1, 1);
    draw();
    this.g.restore();
  }
  pair(draw: () => void) {
    draw();
    this.at(1, 0, draw, true);
  }
  box(c: string, x: number, y: number, w = 1, h = 1) {
    this.g.fillStyle = c;
    this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  oval(c: string, x: number, y: number, a: number, b = a) {
    a = Math.round(a);
    b = Math.round(b);
    this.g.fillStyle = c;
    x = Math.round(x);
    y = Math.round(y);
    if (!b) {
      this.g.fillRect(x - a, y, a * 2 + 1, 1);
      return;
    }
    for (let i = -b; i <= b; i++) {
      const r = Math.floor((a + 0.5) * Math.sqrt(1 - (i * i) / ((b + 0.5) * (b + 0.5))));
      this.g.fillRect(x - r, y + i, r * 2 + 1, 1);
    }
  }
  line(c: string, points: number[], size = 1) {
    this.g.fillStyle = c;
    const d = Math.floor(size / 2);
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2],
        y = points[i - 1],
        dx = points[i] - x,
        dy = points[i + 1] - y;
      const n = Math.max(Math.ceil(Math.abs(dx)), Math.ceil(Math.abs(dy)), 1);
      for (let j = 0; j <= n; j++)
        this.g.fillRect(Math.round(x + (dx * j) / n) - d, Math.round(y + (dy * j) / n) - d, size, size);
    }
  }
  // Fill each scanline, then close the silhouette with a one-pixel contour.
  poly(c: string, p: number[], edge = c) {
    let top = p[1],
      bottom = top;
    for (let i = 3; i < p.length; i += 2) {
      top = Math.min(top, p[i]);
      bottom = Math.max(bottom, p[i]);
    }
    for (let y = Math.ceil(top); y < bottom; y++) {
      const row: number[] = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        if (p[i + 1] > y !== p[j + 1] > y)
          row.push(p[i] + ((y - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1]));
      }
      row.sort((a, b) => a - b);
      for (let i = 0; i < row.length; i += 2)
        this.box(c, Math.round(row[i]), y, Math.round(row[i + 1]) - Math.round(row[i]));
    }
    this.line(edge, p.concat(p[0], p[1]));
  }
}
