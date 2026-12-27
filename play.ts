import { clamp, distance, type Point } from "./pixel.js";
import { longDragon, shape, dirtPoints } from "./art.js";
import type { Stage } from "./life.js";
export type Bounds = { left: number; right: number; top: number; bottom: number };
export type BallState = "rest" | "held" | "flying" | "caught" | "return" | "loose";
type Sample = Point & { time: number };
const gravity = 226;
export class Ball {
  state: BallState = "rest";
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  spin = 0;
  hold = 0;
  private samples: Sample[] = [];
  private origin: Point = { x: 0, y: 0 };
  dragged = false;
  constructor(public bounds: Bounds) {
    this.x = bounds.right - 7;
    this.y = bounds.bottom;
  }
  move(q: Point) {
    this.x = clamp(q.x, this.bounds.left, this.bounds.right);
    this.y = clamp(q.y, this.bounds.top, this.bounds.bottom);
  }
  drop() {
    this.state = "loose";
    this.vx = this.vy = 0;
  }
  grab(q: Point, time: number) {
    this.state = "held";
    this.vx = this.vy = 0;
    this.origin = { x: q.x, y: q.y };
    this.samples = [{ ...this.origin, time }];
    this.dragged = false;
  }
  drag(q: Point, time: number) {
    if (distance(this.origin, q) > 2) this.dragged = true;
    if (!this.dragged) return;
    this.spin += (q.x - this.x) / 9;
    this.move(q);
    this.samples.push({ ...q, time });
    while (this.samples.length > 2 && this.samples[0].time < time - 0.105) this.samples.shift();
  }
  release(q: Point, time: number) {
    this.drag(q, time);
    if (!this.dragged) return;
    const first = this.samples[0],
      last = this.samples[this.samples.length - 2];
    const dt = Math.max(0.032, time - first.time);
    const speed = last.time < time - 0.15 ? 0 : Math.min(1 / dt, 295 / Math.max(1, distance(q, first)));
    this.vx = (q.x - first.x) * speed;
    this.vy = (q.y - first.y) * speed;
    this.state = "flying";
  }
  toss(target: Point, seconds: number, returning = false) {
    this.dragged = false;
    this.vx = (target.x - this.x) / seconds;
    this.vy = (target.y - this.y) / seconds - (gravity * seconds) / 2;
    this.state = returning ? "return" : "flying";
  }
  // Lead a player's throw by a quarter second. Stay put for an assisted
  // serve, or when the ball is already heading straight for the paws.
  intercept(mouth: Point) {
    if (this.state !== "flying" || !this.dragged) return;
    const dx = this.x - mouth.x;
    const lead = dx + this.vx * 0.25;
    if (Math.abs(dx) < 33 || dx * lead <= 0 || Math.abs(lead) < 22) return;
    return mouth.x + lead;
  }
  // Small steps keep a fast throw from crossing the whole catch zone between frames.
  step(dt: number, mouth: Point, canCatch: boolean) {
    if (this.state === "caught") {
      this.move(mouth);
      this.hold -= dt;
      if (this.hold <= 0) {
        const b = this.bounds;
        const edge = mouth.x < (b.left + b.right) / 2 ? b.right - 9 : b.left + 9;
        this.toss({ x: edge, y: b.bottom - 8 }, 1.26, true);
        return "throw";
      }
      return;
    }
    if (this.state === "rest" || this.state === "held") return;
    const b = this.bounds;
    let bounce = false;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      dt -= h;
      this.x += this.vx * h;
      this.y += this.vy * h + (gravity * h * h) / 2;
      this.spin += (this.vx * h) / 9;
      this.vy += gravity * h;
      if (this.state === "flying" && canCatch && Math.hypot(this.x - mouth.x, this.y - mouth.y + 7) < 33) {
        this.state = "caught";
        this.hold = 0.55;
        this.move(mouth);
        this.vx = this.vy = 0;
        return "catch";
      }
      if (this.x < b.left || this.x > b.right) {
        this.vx *= -0.74;
        this.x = clamp(this.x, b.left, b.right);
      }
      if (this.y < b.top) {
        this.y = b.top;
        this.vy = Math.abs(this.vy) * 0.68;
      }
      if (this.y >= b.bottom) {
        this.y = b.bottom;
        if (this.state === "return") this.state = "loose";
        bounce ||= this.vy > 32;
        this.vy = this.vy < 19 ? 0 : -this.vy * 0.57;
        this.vx *= this.vy === 0 ? Math.exp(-h * 6) : 0.83;
        if (!this.vy && Math.abs(this.vx) < 2) {
          this.vx = 0;
          this.state = "rest";
          break;
        }
      }
    }
    if (bounce) return "bounce";
  }
}
export function touchesDragon(s: Stage, q: Point, pad = 0) {
  const h = shape[s].head;
  if (Math.hypot(q.x, q.y + h) <= 22 + pad) return true;
  if (!longDragon(s)) return Math.abs(q.x) <= 16 + pad && q.y >= -h && q.y <= 2 + pad;
  return [
    [0, -40, 15],
    [0, -23, 16],
    [13, -14, 14],
    [29, -21, 14],
    [45, -35, 14],
    [57, -31, 12],
    [69, -13, 12],
    [81, -21, 10],
    [79, -38, 8],
    [83, -55, 9],
  ].some(([x, y, r]) => Math.hypot(q.x - x, q.y - y) < r + pad);
}

export class Bath {
  marks: number[];
  rubbed = 0;
  private startCount: number;
  constructor(
    public stage: Stage,
    count: number,
  ) {
    this.startCount = count;
    this.marks = Array.from({ length: count }, (_, i) => i);
  }
  get progress() {
    const effort = Math.min(1, this.rubbed / 45);
    return this.startCount ? effort * 0.4 + 0.6 * (1 - this.marks.length / this.startCount) : effort;
  }
  scrub(from: Point, to: Point, foam: (at: Point) => void) {
    const length = distance(from, to);
    const steps = Math.ceil(length / 2);
    const targets = dirtPoints(this.stage);
    for (let i = 1; i <= steps; i++) {
      const q = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
      if (!touchesDragon(this.stage, q, 6)) continue;
      const before = Math.floor(this.rubbed / 3);
      this.rubbed += length / steps;
      if (before < Math.floor(this.rubbed / 3)) foam(q);
      this.marks = this.marks.filter((j) => distance(q, targets[j]) > 14);
    }
    return this.progress >= 1;
  }
}

// A tug moves the lantern along an arc. Integrating the damped pendulum
// in short steps keeps the returning swing smooth on slow displays.
export class HangingLantern {
  x: number;
  y: number;
  private angle = 0;
  private speed = 0;
  private length: number;
  constructor(readonly rest: Point) {
    this.x = rest.x;
    this.y = rest.y;
    this.length = Math.min(42, rest.y * 0.68);
  }
  pull(dx: number) {
    const reach = clamp(dx, Math.max(11 - this.rest.x, -this.length * 0.6), this.length * 0.6);
    this.angle = Math.asin(reach / this.length);
    this.speed = 0;
    this.place();
  }
  step(dt: number) {
    while (dt > 0) {
      const h = Math.min(dt, 1 / 90);
      this.speed -= h * (50 * Math.sin(this.angle) + 2.4 * this.speed);
      this.angle += h * this.speed;
      dt -= h;
    }
    this.place();
  }
  private place() {
    this.x = this.rest.x + Math.sin(this.angle) * this.length;
    this.y = this.rest.y - (1 - Math.cos(this.angle)) * this.length;
  }
}

export function spinDelta(hub: Point, from: Point, to: Point) {
  const ax = from.x - hub.x,
    ay = from.y - hub.y,
    bx = to.x - hub.x,
    by = to.y - hub.y;
  if (Math.hypot(ax, ay) < 2 || Math.hypot(bx, by) < 2) return 0;
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
}
