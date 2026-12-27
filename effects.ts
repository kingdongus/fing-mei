import { Pixels, type Point } from "./pixel.js";
import { bubble, star, heart } from "./icons.js";
type Kind =
  "soap" | "star" | "heart" | "crumb" | "note" | "sleep" | "petal" | "spark" | "dust" | "heal" | "shell";
type Particle = Point & { kind: Kind; vx: number; vy: number; age: number; life: number; size: number };
export class Effects {
  private particles: Particle[] = [];
  clear() {
    this.particles = [];
  }
  add(kind: Kind, at: Point, n = 1) {
    for (let i = 0; i < n; i++) {
      const scatter = kind === "crumb" || kind === "dust" || kind === "shell",
        slow = kind === "sleep";
      const span = scatter ? 60 : slow ? 6 : 23;
      this.particles.push({
        kind,
        x: at.x,
        y: at.y,
        age: 0,
        life: slow ? 2.3 : 0.55 + Math.random() * 0.78,
        size: 2 + Math.floor(Math.random() * 4),
        vx: (Math.random() - 0.5) * span * 2,
        vy: -(slow ? 12 : 13 + Math.random() * span),
      });
    }
    if (this.particles.length > 120) this.particles.splice(0, this.particles.length - 120);
  }
  draw(g: Pixels, dt: number) {
    this.particles = this.particles.filter((a) => (a.age += dt) < a.life);
    for (const a of this.particles) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (["crumb", "shell", "dust"].includes(a.kind)) a.vy += 140 * dt;
      const x = a.x + Math.sin(7 * a.age) * 1.5,
        y = a.y,
        r = a.size,
        fade = a.age / a.life;
      g.g.globalAlpha = Math.min(1, (1 - fade) * 5);
      switch (a.kind) {
        case "soap":
          if (fade > 0.86) star(g, "#fff", x, y, 3);
          else {
            g.g.globalAlpha *= 0.8;
            bubble(g, x, y, Math.round(r * (0.7 + fade * 0.45)));
          }
          break;
        case "heart":
          heart(g, x, y);
          break;
        case "star":
          star(g, "#ffbb40", x, y, r + 1);
          star(g, "#fffcdc", x, y, r - 1);
          break;
        case "spark":
          star(g, "#fff2a1", x, y, 2);
          break;
        case "shell":
          g.oval("#dca666", x, y, r, 2);
          g.oval("#fff7c0", x, y - 1, r - 1, 2);
          break;
        case "crumb":
          g.box("#bc623e", x, y, 2, 2);
          g.box("#fff4b1", x, y - 1, 2, 2);
          break;
        case "dust":
          g.oval("#f9f2ba", x, y, 2, 1);
          break;
        case "petal":
          g.oval(r % 2 ? "#ff8b9b" : "#ffe1d1", x, y, 2, 1);
          break;
        case "heal":
          g.box("#fff", x - 1, y - 4, 3, 9);
          g.box("#fff", x - 4, y - 1, 9, 3);
          star(g, "#42dbab", x, y, 3);
          break;
        case "sleep":
          g.line("#233655", [x - r, y - r, x + r, y - r, x - r, y + r, x + r, y + r], 3);
          g.line("#fffbe7", [x - r, y - r, x + r, y - r, x - r, y + r, x + r, y + r]);
          break;
        case "note":
          g.line("#382853", [x, y, x, y - 9, x + 5, y - 7], 2);
          g.oval("#382853", x - 2, y, 3, 2);
          g.oval("#ff7190", x - 2, y, 2, 1);
          break;
      }
    }
    g.g.globalAlpha = 1;
  }
}

export class Sounds {
  private context?: AudioContext;
  private lastPop = 0;
  constructor(private enabled: HTMLInputElement) {}
  unlock() {
    if (!this.enabled.checked) return;
    this.context ??= new AudioContext();
    if (this.context.state === "suspended") void this.context.resume();
  }
  play(kind: "chime" | "bounce" | "pop" | "throw" | "bite") {
    const ctx = this.context;
    if (!this.enabled.checked || !ctx) return;
    switch (kind) {
      case "chime":
        this.tone(ctx, 1480, 1470, 0.2, 0.065);
        this.tone(ctx, 3540, 3510, 0.09, 0.018);
        break;
      case "pop":
        if (ctx.currentTime - this.lastPop < 0.065) return;
        this.lastPop = ctx.currentTime;
        this.tone(ctx, 460 + Math.random() * 210, 1200, 0.08);
        break;
      case "bounce":
        this.tone(ctx, 230, 74, 0.12);
        break;
      case "throw":
        this.tone(ctx, 225, 680, 0.15);
        break;
      case "bite":
        this.tone(ctx, 310, 100, 0.07, 0.085, "triangle");
        break;
    }
  }
  private tone(
    ctx: AudioContext,
    start: number,
    end: number,
    duration: number,
    peak = 0.085,
    type: OscillatorType = "sine",
  ) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(t + duration);
  }
}
