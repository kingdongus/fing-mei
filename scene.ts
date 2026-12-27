import { Pixels, seeded, clamp } from "./pixel.js";
import type { Weather } from "./art.js";

export function daylight(hour: number) {
  return hour < 6 || hour >= 20 ? "night" : hour < 9 ? "dawn" : hour >= 17 ? "dusk" : "day";
}
type Light = ReturnType<typeof daylight>;
const colors = {
  day: [
    "#569fdf",
    "#90dce9",
    "#fff5c7",
    "#fff8c2",
    "#fffdec",
    "#9dcdd1",
    "#6aafbc",
    "#3f8e9b",
    "#296c7d",
    "#8ad6cb",
    "#3795aa",
  ],
  dawn: [
    "#918cdd",
    "#ffb5b9",
    "#ffecbd",
    "#fff6c1",
    "#fff3d4",
    "#d699ab",
    "#927fac",
    "#736b99",
    "#48587e",
    "#e8aea9",
    "#6a8faf",
  ],
  dusk: [
    "#60569f",
    "#fb847b",
    "#ffda86",
    "#fff4a8",
    "#ffcab1",
    "#ce7d87",
    "#996587",
    "#6c5480",
    "#494268",
    "#ffae78",
    "#97678f",
  ],
  night: [
    "#192052",
    "#3b529d",
    "#a0abe2",
    "#fff5cb",
    "#7985c9",
    "#5169ab",
    "#3a508f",
    "#273971",
    "#1c2a59",
    "#6277bb",
    "#253e79",
  ],
  overcast: [
    "#61789e",
    "#95b5ce",
    "#d2e8de",
    "#f5ecdc",
    "#eaf6ff",
    "#8aa9b9",
    "#698fa4",
    "#496a89",
    "#375772",
    "#83b6c3",
    "#478099",
  ],
};
function fade(g: Pixels, w: number, from: number, to: number, a: string, b: string) {
  const brush = g.g.createLinearGradient(0, from, 0, to);
  brush.addColorStop(0, a);
  brush.addColorStop(1, b);
  g.g.fillStyle = brush;
  g.g.fillRect(0, from, w, to - from);
}
function cloud(g: Pixels, c: string, x: number, y: number, r: number, random: () => number) {
  g.at(x, y, () => {
    for (let i = -3; i <= 3; i++) {
      const h = Math.round((1 - Math.abs(i) / 4) * r * (0.18 + random() * 0.42));
      g.oval(c, (i * r) / 4, 1 - h, r * 0.27, h);
    }
    g.box(c, -r, 0, r * 2, 2);
    g.box(c, -r - 6, 3, r * 0.6);
    g.box(c, r * 0.3, 4, r);
    g.box(c, -r * 0.2, 6, r * 0.4);
  });
}
function pine(g: Pixels, c: string, x: number, y: number, h: number) {
  g.box(c, x, y - h, 1, h);
  for (let j = 2; j < h; j++) {
    const r = Math.floor((j % 4) * 0.5 + j * 0.16);
    g.box(c, x - r, y - h + j, 1 + 2 * r);
  }
}
function karst(
  g: Pixels,
  p: string[],
  x: number,
  y: number,
  width: number,
  h: number,
  k: number,
  rand: () => number,
) {
  const mid = p[k],
    dark = p[k + 1];
  // Build a fluted rock face with narrow shelves and trees at the crest.
  let noise = 0;
  for (let j = -width; j <= width; j++) {
    const t = j / width;
    noise = noise * 0.8 + rand() * 2 - 1;
    const depth = 1 / (1 + Math.pow(Math.abs(t) * 1.9, 3.8));
    const top = Math.round(y - h * depth + noise * 1.6 + Math.sin(j * 0.42) * 1.5);
    g.box(mid, x + j, top, 1, y - top + 1);
    g.g.globalAlpha = 0.35;
    const face = Math.sin(j * 0.76) + Math.cos(j * 0.46) * 0.6;
    const start = Math.round(top + (y - top) * clamp(0.65 + t + face * 0.22, 0, 1));
    g.box(dark, x + j, start, 1, y - start + 1);
    g.g.globalAlpha = 1;
    if (rand() < 0.24 && depth > 0.19) pine(g, mid, x + j, top + 2, Math.round(rand() * 5) + 3);
  }
}
function pagoda(g: Pixels, x: number, y: number, night: boolean) {
  const beam = night ? "#252552" : "#5f4054",
    tile = night ? "#312d67" : "#494368",
    trim = night ? "#af625d" : "#e77752";
  g.at(x, y, () => {
    g.box(beam, 0, -44, 1, 10);
    g.oval(trim, 0, -42, 1);
    for (let i = 0; i < 3; i++) {
      const v = i * 11 - 29,
        r = 9 + i * 3;
      g.box(beam, -r + 4, v, r * 2 - 7, 10);
      g.box(trim, -r + 5, v + 2, r * 2 - 9, 7);
      for (let j = 0; j < 3; j++) {
        const u = (j - 1) * (i * 3 + 3);
        g.box(beam, u - 1, v + 2, 4, 7);
        g.box(night ? "#ffbb57" : "#ffdc97", u, v + 3, 2, 4);
        if (night) g.box("#fff7a4", u, v + 3, 1, 3);
      }
      g.poly(
        tile,
        [
          -r - 2,
          v - 3,
          -r + 1,
          v - 2,
          -4,
          v - 6,
          0,
          v - 10,
          4,
          v - 6,
          r - 1,
          v - 2,
          r + 2,
          v - 3,
          r,
          v,
          -r,
          v,
        ],
        beam,
      );
      g.line("#948194", [-r, v - 2, -4, v - 6, 0, v - 9, 4, v - 6, r, v - 2]);
      g.box(trim, -r + 1, v, 2 * r - 1);
      g.box(beam, -r + 1, v + 1, 2 * r - 1);
      g.pair(() => {
        g.oval("#fa6454", r - 2, v + 3, 1, 2);
        g.box("#ffdf85", r - 2, v + 2, 1, 2);
      });
    }
    g.box(beam, -13, 0, 27, 2);
    g.box("#b89280", -5, 0, 11, 3);
  });
}
function skyline(
  g: Pixels,
  w: number,
  shore: number,
  ground: number,
  p: string[],
  night: boolean,
  weather: Weather,
) {
  const rand = seeded(717);
  fade(g, w, 0, Math.round(shore * 0.61), p[0], p[1]);
  fade(g, w, Math.round(shore * 0.61), shore, p[1], p[2]);
  const sun = Math.round(w * 0.68),
    sunY = Math.round(shore * 0.4);
  if (night)
    for (let i = 0; i < w * 0.55; i++) {
      const x = rand() * w,
        y = rand() * shore * 0.72;
      g.g.globalAlpha = rand() * 0.65 + 0.3;
      g.box(p[3], x, y);
      if (i % 11 === 0) {
        g.box(p[3], x - 1, y, 3);
        g.box(p[3], x, y - 1, 1, 3);
      }
    }
  if (weather === "Clear") {
    for (let i = 5; i > 0; i--) {
      g.g.globalAlpha = 0.085;
      g.oval(p[3], sun, sunY, 15 + i * 5);
    }
    g.g.globalAlpha = 1;
    g.oval(p[3], sun, sunY, 15);
    if (night) {
      g.oval("#f2d9b8", sun + 5, sunY - 6, 4);
      g.oval("#f2d9b8", sun - 6, sunY - 2, 2);
      g.oval("#f2d9b8", sun, sunY + 9, 3);
    }
  }
  for (let i = 0; i < w / 20; i++) {
    const x = rand() * w,
      y = (0.26 + rand() * 0.56) * shore;
    if (Math.abs(x - sun) < 40 && Math.abs(y - sunY) < 23) continue;
    g.g.globalAlpha = rand() * 0.4 + 0.5;
    cloud(g, p[4], x, y, Math.round(8 + rand() * 22), rand);
  }
  g.g.globalAlpha = 1;
  for (let k = 0; k < 2; k++) {
    for (let x = 0; x < w + 45; x += Math.round(27 + rand() * 41)) {
      const h = Math.round(
        (0.25 + 0.34 * rand() - k * 0.09) * shore * (0.64 + 0.36 * Math.abs((2 * x) / w - 1)),
      );
      karst(g, p, x, shore, Math.round(28 + rand() * 31), h, 5 + k, rand);
    }
    g.g.globalAlpha = 0.32;
    fade(g, w, Math.round(shore * 0.62), shore, p[2] + "00", p[2]);
    g.g.globalAlpha = 0.5;
    for (let i = 0; i < w / 40; i++)
      cloud(g, p[4], rand() * w, shore - 5 - rand() * 19, 10 + Math.round(rand() * 18), rand);
    g.g.globalAlpha = 1;
  }
  fade(g, w, shore, ground, p[9], p[10]);
  const temple = Math.round(w * 0.214);
  for (let x = 0; x < w; x++) {
    const amount = Math.max(0, 1 - Math.min(x, w - x) / (w * 0.34));
    const y =
      shore - Math.round(Math.max(0, amount * 22 + Math.sin(x * 0.09) * 2 + Math.cos(x * 0.17) * 1.5));
    g.box(p[7], x, y, 1, shore - y + 1);
    if (amount > 0.12 && rand() < 0.52) pine(g, p[7], x, y + 1, Math.floor(4 + rand() * amount * 15));
  }
  pagoda(g, temple, shore - 8, night);
  for (let x = 0; x < w; x++) {
    const hill = Math.max(0, 10 - Math.abs(x - temple) * 0.34, 13 - Math.min(x, w - x) * 0.14);
    if (hill === 0) continue;
    const y = shore - Math.round(hill + Math.sin(x * 0.15));
    g.box(p[8], x, y, 1, shore - y + 3);
    if (rand() < 0.26 && Math.abs(x - temple) > 10) pine(g, p[8], x, y + 1, Math.round(3 + rand() * 8));
  }
  // Broken reflection in the lake.
  for (let y = 3; y < ground - shore; y++) {
    g.g.globalAlpha = 0.24 * (1 - y / (ground - shore));
    g.g.drawImage(g.canvas, 0, shore - y, w, 1, Math.round(rand() * 6 - 3), shore + y, w, 1);
  }
  g.g.globalAlpha = 1;
  for (let i = 0; i < w * 0.8; i++) {
    const x = rand() * w,
      y = rand() * (ground - shore);
    g.g.globalAlpha = 0.14 + rand() * 0.44;
    g.box(Math.abs(x - sun) < 14 ? p[3] : rand() < 0.5 ? p[9] : p[10], x, shore + y, rand() * 11 + 2);
  }
  g.g.globalAlpha = 1;
}

function blossom(g: Pixels, x: number, y: number, petal: string, center: string) {
  g.box(petal, x - 2, y - 1, 5, 2);
  g.box(petal, x - 1, y - 2, 3, 4);
  g.box(petal, x - 1, y + 2);
  g.box(petal, x + 1, y + 2);
  g.box(center, x, y, 2);
}
function bough(g: Pixels, w: number, h: number, seed: number) {
  const rand = seeded(seed);
  const branch = "#502f4e",
    wood = "#854055";
  const len = Math.round(Math.min(w * 0.3, 115)),
    height = Math.round(Math.min(h * 0.25, 52));
  const b = [
    -5,
    height + 28,
    7,
    height + 4,
    len * 0.4,
    height - 5,
    len * 0.6,
    height - 6,
    len * 0.82,
    height - 14,
    len,
    height - 15,
  ];
  g.line(branch, [-3, height + 45, 1, height + 19, 10, height], 10);
  g.line(branch, b, 5);
  g.line(wood, b, 2);
  g.line(branch, [15, height, 20, height - 18, 24, 0], 4);
  g.line(branch, [len * 0.58, height - 7, len * 0.69, height + 1, len * 0.85, height + 2], 2);
  const pink = ["#b04b70", "#d7637d", "#f38597", "#ffa7ad", "#ffcebe", "#fff0d3"];
  for (let i = 0; i < 34; i++) {
    const cx = rand() * len,
      cy = height * (1 - (cx / len) * 0.65) * rand();
    const r = 6 + rand() * 12;
    for (let j = 0; j < 20; j++) {
      const x = cx + rand() * r * 2 - r,
        y = cy + rand() * r * 1.1 - r * 0.5;
      g.oval(pink[Math.floor(rand() * 2)], x, y, 3 + rand() * 5, 3 + rand() * 4);
    }
  }
  for (let i = 0; i < len * 3; i++) {
    const x = rand() * len,
      y = rand() * (height + 6) * (1 - (x / len) * 0.55);
    const c = Math.floor(rand() * 2 + 1 + (1 - y / height));
    g.oval(pink[c], x, y, 3 + rand() * 5, 2 + rand() * 4);
    for (let j = 0; j < 10; j++) {
      const a = x + rand() * 12 - 6,
        b = y + rand() * 6 - 5;
      g.box(pink[c + 1], a, b, rand() * 4 + 1, rand() * 2 + 1);
      if (j === 0) blossom(g, a, b, pink[c + 2], "#ffbf68");
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = rand() * len,
      y = height + rand() * 12 - (x / len) * 22;
    g.box(pink[2 + Math.floor(rand() * 3)], x, y, 2, 1);
  }
}
function bank(g: Pixels, w: number, h: number, ground: number, snow: boolean) {
  const rand = seeded(840);
  const grass = snow
    ? ["#6496af", "#8abdd4", "#b5deeb", "#dcf3ff", "#fffef4"]
    : ["#18595b", "#29816a", "#58a960", "#93ca61", "#cde86c"];
  for (let x = 0; x < w; x++) {
    const f = Math.abs(x - w / 2) / (w / 2);
    const y = ground - 16 - Math.round(f * f * 11 + Math.sin(x / 12) * 1.2 + rand() * 3);
    g.box(grass[1], x, y, 1, h - y);
    g.box(grass[2], x, y, 1, Math.round(32 + rand() * 6));
    g.box(grass[3], x, y, 1, Math.round(23 + rand() * 5));
    g.box(grass[4], x, y, 1, Math.round(4 + rand() * 3));
    if (rand() < 0.24) g.box(grass[4], x, y - 2, 1, 4);
  }
  for (let i = 0; i < w * 2; i++) {
    const x = rand() * w,
      y = ground - 14 + rand() * 34;
    g.box(grass[rand() < 0.5 ? 2 : 4], x, y, 1 + rand() * 5);
    if (rand() < 0.16) g.line(grass[1], [x - 1, y - 2, x, y, x + 2, y - 3]);
  }
  // A worn sand clearing with little tufts intruding from the edges.
  const a = Math.round(Math.min(w * 0.48, 152));
  for (let i = -a; i <= a; i++) {
    const d = Math.round((15 + Math.cos(i * 0.085) * 1.5) * Math.sqrt(1 - (i * i) / (a * a)));
    const y = ground + 3;
    g.box(snow ? "#cbe2f1" : "#d4c779", w / 2 + i, y - d, 1, d * 2 + Math.round(rand() * 3));
    g.box(snow ? "#f8f6f7" : "#f5de91", w / 2 + i, y - d + rand() * 3, 1, Math.max(1, d * 2 - 3));
    if (rand() < 0.5)
      g.box(snow ? "#fff" : "#ffedab", w / 2 + i, y + (rand() - 0.5) * d * 1.4, 1 + rand() * 3);
    if (rand() < 0.16)
      g.box(snow ? "#aed4eb" : "#dca665", w / 2 + i, y + (rand() - 0.5) * d * 1.8, rand() * 2 + 1);
  }
  for (let i = 0; i < w * 0.85; i++) {
    const x = rand() * w,
      y = ground + 20 + rand() * (h - ground);
    g.oval(grass[Math.floor(rand() * 3)], x, y, rand() * 12 + 3, rand() * 6 + 3);
  }
  for (let i = 0; i < w * 0.84; i++) {
    const x = rand() * w,
      f = Math.abs(x - w / 2) / (w / 2);
    const front = i % 2 === 0;
    if (f < 0.54 && !front) continue;
    const y = front
      ? ground + 26 + rand() * (h - ground - 23) - 8 * f
      : ground - 16 + rand() * 8 - 10 * f * f;
    const c = grass[Math.floor(rand() * 3)],
      r = rand() * 6 + 2;
    g.oval(c, x, y, r + 2, r);
    for (let j = 0; j < 6; j++) {
      const a = x + rand() * 12 - 6,
        b = y - r * 0.8 + rand() * 3;
      g.line(grass[2 + Math.round(rand())], [a, b + 3, a - 2, b - 2, a + 1, b + 1, a + 3, b - 3]);
      if (rand() < 0.14)
        blossom(g, a, b - 3, ["#fff6d5", "#ff9da8", "#fff", "#ffcd4c"][Math.floor(rand() * 4)], "#f2993f");
    }
  }
}
export type Layout = { width: number; height: number; floor: number };
export function landscape({ width: w, height: h, floor }: Layout, weather: Weather, light: Light) {
  const night = light === "night",
    p = colors[!night && weather !== "Clear" ? "overcast" : light];
  const g = Pixels.make(w, h);
  const shore = Math.round(floor * 0.69);
  skyline(g, w, shore, floor, p, night, weather);
  bank(g, w, h, floor, weather === "Snow");
  bough(g, w, floor, 90);
  g.at(w, 0, () => bough(g, w * 0.87, floor * 0.9, 72), true);
  if (light !== "day" || weather !== "Clear") {
    const c = night
      ? "#1b205bb0"
      : light === "dusk"
        ? "#af2e5540"
        : light === "dawn"
          ? "#d95d8230"
          : "#3f5d852e";
    fade(g, w, 0, floor, night ? "#1b205b00" : c, c);
    g.box(c, 0, floor, w, h - floor);
  }
  return g.canvas;
}
export function air(g: Pixels, { width: w, floor }: Layout, t: number, night: boolean, weather: Weather) {
  const shore = Math.round(floor * 0.69);
  for (let i = 0; i < w * 0.19; i++) {
    const x = ((i * 3711) % w) + Math.sin(t + i) * 4,
      y = shore + ((i * 53.41) % (floor - shore - 17));
    g.box(i % 3 ? "#fffee795" : "#a6efec77", x, y, Math.max(1, Math.sin(t * 2 + i) * 5));
  }
  if (!night && weather === "Clear") {
    for (let i = 0; i < 4; i++) {
      const x = ((t * 4 + 75 + i * 7) % (w + 40)) - 20,
        y = shore * 0.53 + Math.abs(i - 2) * 4 + Math.sin(0.7 * t + i);
      const v = Math.sin(t * 4 + i) * 1.7;
      g.line("#465279", [x - 3, y + v, x, y, x + 3, y + v]);
    }
  }
  if (night) {
    for (let i = 0; i < w * 0.11; i++) {
      const x = ((i * 31.12) % w) + Math.cos(t + i) * 5,
        y = floor - 6 - ((i * 47.7) % 48) + Math.sin(t + i) * 5;
      if (Math.sin(t * 2 + i) > 0) g.oval("#ffed7344", x, y, 2);
      g.box("#fffca1", x, y);
    }
  }
  for (let i = 0; i < w * 0.06; i++) {
    const x = ((i * 71.8 + t * 4) % w) + Math.sin(t + i) * 6,
      y = (i * 94.32 + t * (6 + (i % 4))) % (floor + 16);
    g.box(i % 2 ? "#ff9da8" : "#ffcdc1", x, y, 2 + Math.sin(t * 3 + i), 1);
    g.box("#ffecda", x + 1, y + 1);
  }
  if (weather === "Rain" || weather === "Snow" || weather === "Storm") {
    const snow = weather === "Snow";
    for (let i = 0; i < w * 0.36; i++) {
      const y = (i * 71.31 + t * (snow ? 14 + (i % 5) : 165 + (i % 35))) % (floor + 11);
      const x = (i * 73.9 + w - ((y * 0.2) % w) + Math.sin(t + i) * (snow ? 6 : 1)) % w;
      if (snow) g.box("#ffffffca", x, y, 1 + (i % 2), 1 + (i % 2));
      else if (y >= floor - 1) g.line("#ffffffa4", [x - 2, y - 1, x, y, x + 2, y - 1]);
      else g.line("#dcf3ff91", [x, y, x + 1, y - 4]);
    }
    if (weather === "Storm" && t % 14 < 0.14) g.box("#ffffff36", 0, 0, w, floor);
  }
}

export function waterline(floor: number) {
  const shore = Math.round(floor * 0.69);
  return Math.round((shore + floor - 16) / 2);
}
export class Koi {
  x: number;
  private to: number;
  private from = 0;
  private leap = 0;
  private called = false;
  private direction = 1;
  private time = 0;
  constructor(
    public width: number,
    public y: number,
  ) {
    this.x = this.to = width * 0.76;
  }
  get jumping() {
    return this.leap > 0;
  }
  get position() {
    return { x: this.x, y: this.y + 1 - Math.sin(this.leap * Math.PI) * 29 };
  }
  swim(x: number) {
    if (!this.leap && !this.called) this.to = clamp(x, 12, this.width - 12);
  }
  call(x: number) {
    this.to = clamp(x, 12, this.width - 12);
    this.called = true;
  }
  jump() {
    this.called = false;
    this.from = this.x;
    this.direction = this.x > this.width / 2 ? -1 : 1;
    this.to = this.x + this.direction * 33;
    this.leap = 0.001;
  }
  step(dt: number) {
    this.time += dt;
    if (this.leap) {
      this.leap += dt;
      this.x = this.from + (this.to - this.from) * Math.min(1, this.leap);
      if (this.leap >= 1) {
        this.leap = 0;
        return "splash";
      }
    } else if (Math.abs(this.to - this.x) > 1) {
      this.direction = Math.sign(this.to - this.x);
      const speed = this.called ? this.width * 1.3 : 38;
      this.x += clamp(this.to - this.x, -dt * speed, dt * speed);
    } else if (this.called) return "called";
    else this.swim(this.x < this.width / 2 ? this.width * 0.83 : this.width * 0.17);
    return false;
  }
  draw(g: Pixels) {
    const { x, y } = this.position,
      t = this.time;
    const lift = this.leap ? Math.round(Math.cos(Math.PI * this.leap) * 4) : 0;
    g.at(
      x,
      y,
      () => {
        const wiggle = Math.round(Math.sin(t * 7));
        g.g.globalAlpha = this.jumping ? 1 : 0.84;
        g.poly(
          "#fa694f",
          [-3, lift, -10, lift * 2 - 3 + wiggle, -9, lift * 2 + wiggle, -10, lift * 2 + 3 + wiggle],
          "#934250",
        );
        g.poly(
          "#fff9d8",
          [-5, lift, -1, -3, 4, -lift - 3, 7, -lift - 1, 7, -lift + 1, 3, -lift + 3, -1, 3],
          "#743855",
        );
        g.oval("#fa5a40", 3, -lift - 1, 2);
        g.oval("#f77940", -2, lift / 2, 2);
        g.box("#2b2642", 5, -lift);
        g.box("#fff", 4, -lift - 1);
        g.box("#f39c52", -1, 2, 2, 2);
      },
      this.direction < 0,
    );
    if (!this.jumping) {
      g.box("#77cddca8", x - 10, y, 19, 3);
      g.box("#dafff4", x - 8, y, 7);
      g.box("#b6fff1", x + 5, y + 2, 6);
    } else {
      const r = 6 + Math.round(this.leap * 10);
      g.box("#e5fff7", this.from - r, this.y, r * 0.7);
      g.box("#e5fff7", this.from + r * 0.4, this.y - 1, r * 0.7);
    }
  }
}
