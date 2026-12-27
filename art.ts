import { paintCharm, type Charm } from "./charms.js";
import type { Stage } from "./life.js";
import { Pixels, clamp, type Point } from "./pixel.js";

export type Weather = "Clear" | "Cloudy" | "Rain" | "Snow" | "Storm";
export type Expression =
  "calm" | "love" | "laugh" | "alert" | "chew" | "sad" | "sleep" | "sing" | "focus" | "wink";
export type Pose = {
  stage: Stage;
  charm?: Charm;
  weather: Weather;
  time: number;
  sick: boolean;
  expression: Expression;
  gaze: Point;
  turn?: number;
  stride: number;
  reach: number;
  tilt: number;
  blink: boolean;
  spots: number[];
};
export const longDragon = (s: Stage) => s === "Adult" || s === "Elder" || s === "Spirit";
// Measured from the ground between her feet. The same anchors drive collisions,
// the food and ball, her speech balloon and the art.
export const shape = {
  Egg: { head: 30, top: 54, left: 29, right: 29 },
  Hatchling: { head: 28, top: 52, left: 28, right: 34 },
  Wyrmling: { head: 34, top: 63, left: 30, right: 43 },
  Young: { head: 40, top: 74, left: 34, right: 52 },
  Adult: { head: 61, top: 105, left: 42, right: 96 },
  Elder: { head: 64, top: 109, left: 42, right: 96 },
  Spirit: { head: 63, top: 108, left: 42, right: 96 },
};
const ink = "#1c3246",
  deep = "#155568",
  shade = "#158b88",
  jade = "#33c49a",
  mint = "#71edb6",
  glow = "#baffcc",
  cream = "#fff2b0",
  ivory = "#fffadd",
  amber = "#ffbb50",
  sun = "#ffdf72",
  ochre = "#c57041",
  rose = "#ff8082",
  wine = "#873e54";

function claw(g: Pixels, x: number, y: number, adult = false) {
  g.at(x, y, () => {
    g.oval(ink, 0, 0, adult ? 6 : 5, 4);
    g.oval(shade, 0, 0, adult ? 5 : 4, 3);
    g.oval(mint, -1, -1, adult ? 4 : 3, 2);
    for (const a of [-3, 0, 3]) {
      if (adult) g.poly(ivory, [a - 1, 1, a, 5, a + 1, 2], deep);
      else g.box(deep, a === 0 ? 1 : -2, 1, 1, 2);
    }
  });
}
function mane(g: Pixels, white: boolean, wave: number) {
  const base = white ? "#a0d4da" : deep,
    mid = white ? "#dcf7ee" : shade,
    light = white ? "#fffce8" : "#33d5a5";
  g.poly(
    base,
    [
      10,
      -12,
      24,
      -14,
      31,
      -21 + wave,
      30,
      -12,
      26,
      -8,
      36,
      -10 + wave,
      32,
      -2,
      27,
      1,
      36,
      3 + wave,
      30,
      9,
      24,
      10,
      31,
      16 + wave,
      21,
      17,
      25,
      24 + wave,
      13,
      20,
      7,
      11,
    ],
    ink,
  );
  g.poly(mid, [
    13,
    -11,
    25,
    -12,
    29,
    -16 + wave,
    23,
    -6,
    32,
    -8,
    23,
    2,
    31,
    4 + wave,
    21,
    7,
    26,
    13 + wave,
    17,
    12,
    21,
    19 + wave,
    11,
    15,
  ]);
  g.line(light, [14, -7, 22, -9, 25, -11]);
  g.line(light, [17, 5, 21, 5, 26, 4]);
  g.line(light, [13, 8, 17, 12, 20, 13]);
}
function horn(g: Pixels, grown: boolean, younger: boolean) {
  if (!grown) {
    g.poly(
      amber,
      [9, -10, 11, -17, 10, -23, 12, -25, 15, -23, 16, -19, 20, -21, 21, -18, 16, -14, 15, -10],
      ink,
    );
    g.line(cream, [12, -23, 13, -19, 13, -16]);
    return;
  }
  const a = younger ? 0.7 : 1;
  // Draw with integer coordinates even on the intermediate growth stage.
  const antler = (p: number[]) => p.map((v, i) => Math.round(i % 2 ? -12 + (v + 12) * a : 10 + (v - 10) * a));
  g.poly(
    ochre,
    antler([
      9, -13, 15, -24, 14, -33, 17, -37, 18, -28, 24, -33, 27, -42, 29, -43, 30, -39, 28, -32, 23, -26, 31,
      -27, 37, -32, 38, -29, 34, -24, 28, -22, 21, -22, 17, -15, 14, -10,
    ]),
    ink,
  );
  g.poly(
    amber,
    antler([
      11, -14, 17, -24, 16, -33, 18, -26, 25, -33, 28, -40, 26, -32, 21, -24, 32, -26, 35, -28, 32, -25, 21,
      -23, 15, -14,
    ]),
  );
  g.line(cream, antler([12, -15, 17, -25, 25, -32, 28, -40]));
  g.line(sun, antler([22, -25, 31, -26, 36, -30]));
}
function ear(g: Pixels, up: number) {
  g.poly(jade, [13, -10, 21, -15, 28, -15 + up, 26, -11 + up, 24, -5 + up, 18, -2, 13, -3], ink);
  g.poly(cream, [17, -9, 22, -13, 26, -13 + up, 23, -8 + up, 19, -6]);
  g.line(ochre, [18, -7, 21, -10, 24, -11 + up]);
  g.line(glow, [17, -11, 21, -13]);
}
function eye(g: Pixels, x: number, y: number, sign: number, p: Pose, adult: boolean) {
  const e = p.expression,
    closed =
      p.blink ||
      e === "sleep" ||
      e === "laugh" ||
      e === "love" ||
      e === "chew" ||
      (e === "wink" && sign === 1);
  const lookX = Math.round(clamp(p.gaze.x, -1, 1) * 2),
    lookY = Math.round(clamp(p.gaze.y, -1, 1) * 2);
  g.at(x * sign, y, () => {
    const eyebrows =
      e === "sad"
        ? [-4, -9, 0, -8, 4, -8]
        : e === "alert"
          ? [-3, -10, 0, -12, 4, -11]
          : e === "focus"
            ? [-4, -6, 0, -9, 5, -10, 8, -12]
            : adult
              ? [-4, -9, 0, -10, 5, -10, 8, -12]
              : [-3, -8, 1, -9, 4, -8];
    g.at(
      0,
      0,
      () => {
        g.line(adult ? deep : shade, eyebrows, adult ? 3 : 2);
        if (adult) g.line(p.stage === "Elder" ? ivory : sun, eyebrows);
        if (closed) {
          const k = e === "sleep" || p.blink ? 1 : -1;
          g.line(ink, [-4, 1, 0, 1 + 2 * k, 4, 1, 5, 0], 2);
        }
      },
      sign < 0,
    );
    if (closed) return;
    const size = e === "alert" ? 6 : 5;
    g.oval(ink, 0, 0, 5, size + 1);
    g.oval(ivory, 0, 0, 4, size);
    const u = clamp(lookX, -2, 2),
      v = clamp(lookY, -2, adult ? 1 : 2);
    g.oval("#18273e", u, v, 3, size - 1);
    if (adult) g.box("#18273e", u - 2, v - 3, 5, 5);
    g.oval(adult ? "#da702c" : "#246379", u, v + size - 3, 2, 1);
    g.box(adult ? sun : "#8aece2", u - 1, v + size - 2, 3);
    g.box("#fff", u - 2, v - 2, 2, 2);
    g.box("#fff", u + 1, v + 1);
    if (adult) g.line(ink, [sign * 3, -4, sign * 6, -4, sign * 7, -6], 2);
    if (e === "sad") {
      g.oval("#317694", sign * 3, 6, 2, 2);
      g.oval("#a1f3fc", sign * 3, 6, 1, 1);
    }
  });
}
function whiskers(g: Pixels, adult: boolean, white: boolean, t: number) {
  const w = Math.round(Math.sin(t * 2) * 2);
  if (!adult) {
    g.line(ink, [8, 10, 16, 12, 21, 11, 28, 6 + w, 31, 6 + w, 32, 8 + w, 30, 9 + w]);
    g.line(amber, [9, 9, 16, 11, 21, 10, 28, 5 + w, 31, 5 + w, 32, 7 + w]);
    return;
  }
  const line = [
    9,
    12,
    16,
    16,
    23,
    17,
    29,
    15,
    37,
    8 + w,
    42,
    7 + w,
    45,
    9 + w,
    45,
    13 + w,
    42,
    15 + w,
    40,
    13 + w,
  ];
  g.line(ink, line, 3);
  g.line(white ? ivory : sun, line);
  g.line(white ? ivory : amber, [10, 14, 15, 19, 21, 22 + w, 28, 22 + w]);
}
function muzzle(g: Pixels, p: Pose, adult: boolean) {
  const e = p.expression;
  const r = adult ? 13 : 10;
  g.oval(ink, 0, 9, r, adult ? 9 : 7);
  g.oval("#ecb16a", 0, 9, r - 1, adult ? 8 : 6);
  g.oval(cream, 0, 8, r - 1, adult ? 7 : 5);
  g.pair(() => {
    g.oval(cream, 4, 5, adult ? 6 : 4, 3);
    g.line(ivory, [2, 3, 6, 3, 8, 4]);
    g.oval("#764248", adult ? 5 : 4, 6, 1, 1);
  });
  const y = adult ? 12 : 11;
  if (e === "laugh" || e === "sing" || e === "love" || p.reach > 0.8) {
    g.oval(ink, 0, y, 5, 3);
    g.oval(wine, 0, y, 4, 2);
    g.oval(rose, 0, y + 1, 3, 1);
    g.box(ivory, -4, y - 1, 2, 2);
    g.box(ivory, 3, y - 1, 2, 2);
  } else if (e === "alert") g.oval(ink, 0, y, 2, 2);
  else if (e === "sad") g.line(ink, [-4, y + 1, -2, y - 1, 2, y - 1, 4, y + 1]);
  else if (e === "chew") g.line(ink, [-2, y, 1, y, 0, y + 1, 1, y + 2, -2, y + 2]);
  else
    g.pair(() => {
      g.line(ink, [0, y - 1, 2, y + 1, 4, y + 1, 6, y - 1]);
      if (adult) g.poly(ivory, [6, y, 7, y + 3, 8, y - 1], ochre);
    });
}
function forelock(g: Pixels, adult: boolean, white: boolean) {
  const base = white ? "#b5e3de" : shade,
    cap = white ? "#fffdeb" : jade;
  g.poly(
    base,
    [
      -13, -13, -10, -20, -6, -22, -7, -17, -3, -23, 3, -25, 1, -20, 7, -22, 12, -20, 9, -18, 14, -13, 6, -14,
      1, -10, -2, -14, -6, -12, -6, -15,
    ],
    ink,
  );
  g.poly(
    cap,
    [
      -10, -16, -7, -19, -8, -16, -5, -16, -3, -21, 0, -23, -2, -17, 6, -20, 8, -20, 4, -17, 9, -15, 3, -15,
      0, -13, -3, -16, -5, -15,
    ],
  );
  g.line(glow, [-5, -18, -3, -21, 0, -22]);
  if (adult) {
    g.poly(amber, [0, -17, 5, -11, 0, -5, -5, -11], ink);
    g.poly(rose, [0, -15, 3, -11, 0, -7, -3, -11], wine);
    g.box(ivory, -1, -13, 2, 2);
  }
}
function head(g: Pixels, p: Pose) {
  const s = p.stage,
    adult = longDragon(s),
    white = s === "Elder" || s === "Spirit",
    baby = s === "Hatchling" || s === "Egg";
  const wave = Math.round(Math.sin(p.time * 2)),
    rain = p.expression !== "sleep" && (p.weather === "Rain" || p.weather === "Storm");
  g.pair(() => {
    if (adult) mane(g, white, wave);
    else if (!baby)
      g.poly(shade, [14, -10, 24, -9, 22, -5, 27, -3, 23, 1, 27, 5, 22, 6, 24, 11, 14, 11], ink);
    if (!baby) horn(g, adult || s === "Young", s === "Young");
    else {
      g.oval(ink, 12, -17, 4, 5);
      g.oval(amber, 12, -17, 3, 4);
      g.oval(sun, 11, -18, 2, 2);
      g.box(ivory, 10, -19, 2);
    }
    ear(g, p.expression === "sad" || p.expression === "sleep" ? 6 : wave);
  });
  if (adult)
    g.poly(
      white ? ivory : cream,
      [
        -10,
        9,
        -11,
        20,
        -6,
        18,
        -7,
        white ? 30 : 24,
        -2,
        22,
        0,
        white ? 36 : 29,
        5,
        21,
        8,
        white ? 29 : 24,
        7,
        17,
        12,
        20,
        9,
        9,
      ],
      ink,
    );
  g.oval(ink, 0, -1, 21, 17);
  g.oval(ink, 0, 4, 22, 12);
  g.oval(shade, 0, -1, 20, 16);
  g.oval(shade, 0, 4, 21, 11);
  g.oval(jade, 0, -2, 20, 15);
  g.oval(mint, -1, -3, 19, 14);
  g.oval(mint, 0, 4, 20, 8);
  g.pair(() => {
    g.line(glow, [14, -11, 16, -9, 18, -5]);
    g.box(glow, 17, -3, 2);
    g.oval(rose, 16, 6, 4, 2);
    g.line("#ffc4a4", [14, 6, 15, 5]);
    g.line("#ffc4a4", [17, 6, 18, 5]);
  });
  forelock(g, adult, white);
  eye(g, 11, 0, -1, p, adult);
  eye(g, 11, 0, 1, p, adult);
  muzzle(g, p, adult);
  if (adult || s === "Young") g.pair(() => whiskers(g, adult, white, p.time));
  if (rain) {
    g.poly(
      amber,
      [-24, -10, -17, -17, -6, -23, 0, -24, 7, -23, 20, -15, 24, -10, 18, -9, 9, -11, -9, -11, -18, -9],
      ink,
    );
    g.poly(sun, [-21, -12, -7, -21, 0, -23, 8, -20, 18, -13, 0, -15]);
    g.line(ochre, [-18, -11, 0, -14, 19, -11]);
    g.line(ivory, [-14, -16, -5, -21, 0, -22]);
    g.box(ink, -2, -26, 5, 3);
    g.box(rose, -1, -26, 3, 2);
  }
  if (p.charm) g.at(-20, -10, () => paintCharm(g, p.charm!));
  if (p.sick) {
    g.box(ink, -8, -17, 17, 9);
    g.box(ivory, -7, -16, 15, 7);
    g.box(rose, -1, -16, 3, 7);
    g.box(rose, -3, -14, 7, 3);
  }
}
function shell(g: Pixels, holding: boolean) {
  g.poly(
    "#e49959",
    [
      -21, -22, -12, -15, -7, -20, 1, -13, 9, -19, 14, -15, 21, -22, 21, -11, 18, -6, 12, -2, 6, 0, -6, 0,
      -12, -2, -18, -6, -21, -11,
    ],
    ink,
  );
  g.poly(
    cream,
    [
      -20, -20, -12, -14, -7, -19, 1, -12, 9, -18, 14, -14, 20, -20, 19, -10, 13, -5, 6, -3, -9, -3, -16, -7,
      -20, -13,
    ],
  );
  g.poly(
    ivory,
    [-20, -20, -12, -14, -7, -19, 1, -12, 9, -18, 14, -14, 19, -18, 16, -11, 8, -7, 0, -6, -12, -8, -18, -12],
  );
  g.oval(amber, -10, -10, 3);
  g.oval(amber, 10, -10, 2, 3);
  g.oval(amber, 1, -6, 2);
  g.box(sun, -16, -14, 2, 2);
  g.box(sun, 15, -14, 2, 2);
  if (!holding) g.pair(() => claw(g, 14, -17));
}
function plume(g: Pixels, x: number, y: number, white: boolean, wave: number) {
  g.at(x, y, () => {
    g.poly(
      white ? "#a0d4de" : shade,
      [-4, 3, -8, -4, -8, -11, -4, -8, -2, -15, 3 + wave, -19, 2, -10, 10 + wave, -15, 9, -6, 5, -1, 2, 4],
      ink,
    );
    g.poly(white ? ivory : mint, [-2, 1, -6, -7, -3, -5, 0, -12, 1 + wave, -14, 0, -6, 7 + wave, -11, 4, -4]);
    g.line(white ? sun : glow, [-1, -1, 1, -5, 4, -7]);
  });
}
function youngBody(g: Pixels, p: Pose) {
  const s = p.stage,
    young = s === "Young",
    tiny = s === "Hatchling",
    h = shape[s].head,
    swish = Math.round(Math.sin(p.time * 2) * 2);
  const x = tiny ? 23 : young ? 40 : 32,
    y = (tiny ? -13 : young ? -29 : -21) + swish;
  if (!tiny) plume(g, x, y, false, swish);
  else g.oval(ink, x, y, 4, 4);
  const tail = [5, -11, x * 0.52, -7, x * 0.75, -7, x * 0.93, -12, x, y];
  g.line(ink, tail, 9);
  g.line(shade, tail, 7);
  g.line(
    jade,
    tail.map((v, i) => (i % 2 ? v - 1 : v)),
    5,
  );
  g.line(mint, [13, -11, x * 0.71, -10, x * 0.86, -13, x - 2, y]);
  if (tiny) {
    g.oval(ink, x, y, 4);
    g.oval(jade, x, y, 3);
    g.oval(mint, x - 1, y - 1, 2);
  }
  if (young) for (const a of [18, 23, 28]) g.poly(amber, [a, -11, a + 3, -15, a + 4, -11], deep);
  const r = tiny ? 12 : young ? 16 : 14;
  g.oval(ink, 0, -h / 2, r, h / 2);
  g.oval(shade, 0, -h / 2, r - 1, h / 2 - 1);
  g.oval(jade, -1, -h / 2, r - 2, h / 2 - 2);
  g.oval(cream, 0, -h / 2, 10, h / 2 - 2);
  for (let y = -7; y > -h + 12; y -= 5) g.line("#efb66f", [-8, y - 1, -3, y, 3, y, 8, y - 1]);
  if (young) {
    g.line(ink, [-12, -h + 13, 0, -h + 21, 12, -h + 13], 3);
    g.line("#e95359", [-12, -h + 13, 0, -h + 21, 12, -h + 13], 2);
    g.oval(ink, 0, -h + 22, 4);
    g.oval(amber, 0, -h + 22, 3);
    g.oval(sun, -1, -h + 23, 2);
    g.box(ivory, -2, -h + 20, 2);
    g.box(ochre, -2, -h + 23, 5);
    g.box(deep, 0, -h + 23, 1, 2);
  }
  for (const sign of [-1, 1]) {
    const lift = Math.max(0, sign * p.stride);
    claw(g, sign * (r - 1), -4 - lift);
    if (p.reach || p.expression === "sleep") continue;
    const ax = sign * (r - 1),
      ay = -h + (tiny ? 18 : 20);
    g.oval(ink, ax, ay, 4, tiny ? 4 : 6);
    g.oval(shade, ax, ay, 3, tiny ? 3 : 5);
    g.oval(mint, ax, ay + 1, 3, tiny ? 2 : 3);
    g.box(deep, ax - 1, ay + 2, 1, 2);
    g.box(deep, ax + 1, ay + 2, 1, 2);
  }
}
type Section = { x: number; y: number; r: number };
function spine(anchors: number[][]) {
  const path: Section[] = [];
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 2] || anchors[i - 1],
      b = anchors[i - 1],
      c = anchors[i],
      d = anchors[i + 1] || c;
    const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
    for (let j = 0; j < n; j++) {
      const k = j / n;
      function s(t: number) {
        const l = (c[t] - a[t]) * 0.5,
          r = (d[t] - b[t]) * 0.5;
        return b[t] + k * (l + k * (3 * (c[t] - b[t]) - 2 * l - r + k * (2 * (b[t] - c[t]) + l + r)));
      }
      path.push({ x: Math.round(s(0)), y: Math.round(s(1)), r: Math.round(s(2)) });
    }
  }
  return path;
}
function limb(g: Pixels, x: number, y: number, stride: number, front: boolean) {
  const a = front ? -1 : 1;
  const bend = 3 + stride;
  const arm = [x, y, x + a * 6, y + 5, x + a * bend, y + 12, x + a * (bend + 2), y + 17];
  g.line(ink, arm, 9);
  g.line(shade, arm, 7);
  g.line(jade, arm, 5);
  g.line(mint, [x - 2, y - 1, x + a * 6 - 1, y + 4], 2);
  g.poly(cream, [x + a * 4, y + 11, x + a * 10, y + 8, x + a * 8, y + 13, x + a * 4, y + 14], deep);
  claw(g, arm[6], arm[7], true);
}
function foreleg(g: Pixels, stride: number) {
  const foot = -23 + stride;
  const y = -10;
  const arm = [-7, -31, -23, -25, foot - 2, y - 5, foot, y];
  g.line(ink, arm, 10);
  g.line(shade, arm, 8);
  g.line(jade, arm, 5);
  g.poly(cream, [-21, -26, -32, -26, -28, -23, -32, -21, -24, -18, -21, -21], ink);
  g.line(amber, [-28, -24, -23, -22, -27, -21]);
  claw(g, foot, y, true);
}
function longBody(g: Pixels, p: Pose) {
  const elder = p.stage !== "Adult",
    t = p.time;
  const wave = Math.round(Math.sin(t * 1.9) * 3),
    curl = Math.round(Math.sin(t * 1.9 + 1) * 4);
  const lift = p.expression === "sleep" ? 26 : 0;
  const base = elder ? "#9ddcdf" : jade,
    light = elder ? "#d4ffef" : mint;
  // The tail sweeps back into the distance as she pivots, with the feet
  // and belly plates following the very same projection as the spine.
  const turn = p.turn ?? 1;
  const project = ([x, y, r]: number[]) => [
    x > 0 ? Math.round(x * turn) : x,
    y - Math.round(Math.max(0, x) * (1 - turn) * 0.34),
    r,
  ];
  const path = spine(
    [
      [83, -54 + curl, 3],
      [77, -36 + wave, 5],
      [81, -17, 7],
      [73, -11, 8],
      [64, -17, 9],
      [56, -34 + wave, 10],
      [45, -37 + wave, 11],
      [33, -26, 12],
      [23, -16, 13],
      [9, -14, 13],
      [-4, -21, 14],
      [-4, -34 + lift / 2, 14],
      [4, -47 + lift, 13],
      [p.tilt, -shape[p.stage].head + lift, 12],
    ].map(project),
  );
  const [tailX, tailY] = project([83, -55 + curl]);
  plume(g, tailX, tailY, elder, wave);
  const [backX, backY] = project([38, -24]);
  limb(g, backX, backY, -p.stride, false);
  if (!p.reach && !lift) foreleg(g, -p.stride);
  // The ridge follows the outside of each bend, including the curl of the tail.
  for (let i = 6; i < path.length - 6; i += 7) {
    const { x, y, r } = path[i],
      a = path[i - 4],
      b = path[i + 4],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = (b.y - a.y) / d,
      v = (a.x - b.x) / d;
    const k = i < 33 || (x > 20 && v > 0) ? -1 : 1,
      dx = k * u,
      dy = k * v;
    if (dy > 0.28 || i > path.length - 22 || turn < 0.45 || y > -15) continue;
    const tipX = x + dx * (r + 6) - dy * 4,
      tipY = y + dy * (r + 6) + dx * 4;
    g.poly(
      elder ? ivory : amber,
      [
        x + dx * (r - 2) - dy * 4,
        y + dy * (r - 2) + dx * 4,
        tipX,
        tipY,
        x + dx * r + dy * 4,
        y + dy * r - dx * 4,
      ],
      ink,
    );
    g.line(cream, [x + dx * r, y + dy * r, tipX - dx * 2, tipY - dy * 2]);
  }
  for (const { x, y, r } of path) g.oval(ink, x, y, r + 1);
  for (const { x, y, r } of path) g.oval(deep, x, y, r);
  for (const { x, y, r } of path) g.oval(shade, x, y - 1, r - 1);
  for (const { x, y, r } of path) g.oval(base, x, y - 2, r - 2);
  for (let i = 0; i < path.length; i += 5) {
    const { x, y, r } = path[i];
    if (r < 6) continue;
    g.line(shade, [x - 2, y - 3, x, y - 1, x + 2, y - 3]);
    g.line(light, [x - 2, y - 4, x, y - 2, x + 2, y - 4]);
    if (r > 9 && y < -25) {
      g.line(shade, [x - 4, y - 7, x - 2, y - 5, x, y - 7]);
      g.line(light, [x - 4, y - 8, x - 2, y - 6, x, y - 8]);
    } else g.box(light, x, y - 5, 2);
  }
  const belly = spine(
    [
      [71, -10, 1],
      [67, -13, 2],
      [60, -18, 3],
      [54, -28 + wave, 4],
      [45, -30 + wave, 4],
      [35, -20, 4],
      [24, -10, 5],
      [9, -8, 6],
      [-8, -17, 7],
      [-11, -32 + lift / 2, 7],
      [-3, -46 + lift, 7],
      [0, -51 + lift, 8],
    ].map(project),
  );
  for (const { x, y, r } of belly) g.oval(ochre, x, y, r);
  for (const { x, y, r } of belly) g.oval(cream, x, y, r - 1);
  for (let i = 4; i < belly.length - 4; i += 5) {
    const { x, y, r } = belly[i],
      a = belly[i - 3],
      b = belly[i + 3],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      u = (b.y - a.y) / d,
      v = (a.x - b.x) / d;
    g.line("#e99d5c", [x - u * (r - 1), y - v * (r - 1), x + v, y - u, x + u * (r - 1), y + v * (r - 1)]);
  }
  const [hipX, hipY] = project([52, -26 + wave / 2]);
  limb(g, hipX, hipY, p.stride, false);
  if (!p.reach && !lift) limb(g, 12, -24, p.stride, true);
}
export function catchingPaws(g: Pixels, big: boolean) {
  g.pair(() => {
    g.oval(ink, 9, 4, 4, 5);
    g.oval(shade, 9, 4, 3, 4);
    g.oval(mint, 8, 4, 2, 3);
    for (const a of [2, 5]) g.line(big ? ivory : deep, [6, a, 8, a]);
  });
}
function scarf(g: Pixels, y: number, t: number) {
  const rise = Math.round(Math.sin(3 * t) * 2);
  g.poly("#d74456", [9, y, 23, y + 4, 33, y + rise, 39, y + 6 + rise, 25, y + 11, 12, y + 7], ink);
  g.line(sun, [32, y + 2 + rise, 35, y + 7 + rise], 2);
  g.oval(ink, 0, y, 18, 6);
  g.oval("#d74456", 0, y, 17, 5);
  g.oval("#ff6a58", -1, y - 1, 16, 3);
  g.box(cream, -11, y - 3, 2, 6);
  g.box(cream, -7, y - 3, 2, 7);
}
export function dirtPoints(s: Stage) {
  const h = shape[s].head;
  const body = longDragon(s)
    ? [
        [46, -36],
        [1, -28],
        [76, -16],
        [24, -14],
        [-9, -23],
      ]
    : [
        [0, -7],
        [12, -6],
        [-12, -5],
        [6, -10],
        [-5, -9],
      ];
  return [
    [-16, -h - 8],
    body[0],
    [16, -h + 9],
    body[1],
    [10, -h - 11],
    body[2],
    [-12, -h + 9],
    body[3],
    [0, -h - 7],
    body[4],
  ].map(([x, y]) => ({ x, y }));
}
function mud(g: Pixels, x: number, y: number, i: number) {
  g.at(
    x,
    y,
    () => {
      g.oval("#784344", 0, 0, 4, 3);
      g.oval("#a15b3b", 1, -1, 3, 3);
      g.oval("#a15b3b", -3, -2, 2);
      g.box("#cc8952", -3, -3, 3);
      g.box("#76403e", 2, 2, 2, 3);
      g.box("#9e5e3b", -6, 1, 2, 2);
      g.box("#814039", 5, -4, 2, 2);
    },
    i % 3 === 0,
  );
}
export function drawDragon(g: Pixels, p: Pose) {
  const s = p.stage,
    adult = longDragon(s),
    nap = p.expression === "sleep";
  const y =
    -shape[s].head +
    (nap ? (adult ? 26 : shape[s].head - 28) : Math.round(Math.sin(p.time * 2))) +
    Math.round(Math.abs(p.stride) * 0.45);
  if (adult) longBody(g, p);
  else if (s !== "Egg") youngBody(g, p);
  if (p.weather === "Snow" && s !== "Egg" && !nap) scarf(g, y + 17, p.time);
  g.at(p.tilt, y, () => head(g, p));
  if (p.reach && adult)
    g.pair(() => {
      const arm = [9, -24, 16, -32, 10, y + 17];
      g.line(ink, arm, 9);
      g.line(shade, arm, 7);
      g.line(jade, arm, 5);
      g.line(mint, [17, -33, 11, y + 17], 2);
      g.poly(cream, [16, -30, 22, -33, 19, -28, 15, -26], deep);
    });
  if (s === "Egg") shell(g, !!p.reach);
  if (nap && s !== "Egg") quilt(g, adult, p.time);
  const spots = dirtPoints(s);
  for (const i of p.spots) {
    const a = spots[i],
      face = i % 2 === 0;
    if (nap && !face) continue;
    const depth = face ? 0 : Math.max(0, a.x) * (1 - (p.turn ?? 1));
    mud(g, a.x - depth + (face ? p.tilt : 0), a.y - depth * 0.34 + (face ? y + shape[s].head : 0), i);
  }
}

export function pillow(g: Pixels, big: boolean) {
  const r = big ? 43 : 31;
  g.at(big ? 17 : 0, 0, () => {
    g.oval(ink, 0, -1, r, 9);
    g.oval("#a43964", 0, -1, r - 1, 8);
    g.oval("#e96170", 0, -3, r - 2, 6);
    g.oval("#ff917c", -2, -5, r - 6, 4);
    g.pair(() => {
      g.line(sun, [0, 3, r - 15, 3, r - 5, 1, r, -2]);
      g.box(ink, r - 2, -1, 3, 7);
      g.oval(ochre, r - 1, 6, 2, 3);
      g.box(sun, r - 2, 4, 2, 4);
      g.oval(cream, r - 1, 2, 1);
    });
  });
}
function quilt(g: Pixels, big: boolean, t: number) {
  const rise = Math.round(Math.sin(t * 2)),
    x = big ? 3 : 0;
  g.at(x, 0, () => {
    g.poly(
      "#574a91",
      [
        -21,
        -4,
        -20,
        -9,
        -18,
        -13,
        -13,
        -14,
        -8,
        -12 + rise,
        5,
        -11 + rise,
        14,
        -14,
        19,
        -13,
        22,
        -4,
        18,
        0,
        8,
        2,
        -12,
        2,
        -18,
        0,
      ],
      ink,
    );
    g.poly("#8771d0", [-19, -5, -17, -10, -3, -9 + rise, 15, -11, 19, -9, 20, -5, 13, -2, 0, 0, -12, -1]);
    g.line("#453675", [-20, -9, -14, -9, 0, -6 + rise, 13, -8, 19, -10], 2);
    g.line("#ddd6ff", [-19, -11, -15, -12, 0, -9 + rise, 14, -12, 18, -11], 3);
    g.line(ivory, [-17, -13, 0, -10 + rise, 16, -13]);
    for (const a of [-14, -6, 3, 12]) {
      const y = a === 3 ? -3 : -5;
      g.box(sun, a - 1, y, 3);
      g.box(cream, a, y - 1, 1, 3);
    }
    g.pair(() => claw(g, 15, -13));
  });
}

// A single cached pose. Idle breathing has far fewer distinct pixel frames
// than the lake or a flying ball, and movement still repaints immediately.
export class DragonSprite {
  private layer = Pixels.make(154, 128);
  private key = "";
  paint(g: Pixels, p: Pose) {
    p.time = Math.floor(p.time * 12) / 12;
    p.gaze.x = Math.round(p.gaze.x * 2) / 2;
    p.gaze.y = Math.round(p.gaze.y * 2) / 2;
    const key = JSON.stringify(p);
    if (this.key !== key) {
      this.key = key;
      this.layer.g.clearRect(0, 0, 154, 128);
      this.layer.at(53, 115, () => drawDragon(this.layer, p));
    }
    g.g.drawImage(this.layer.canvas, -53, -115);
  }
}
