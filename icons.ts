import { Pixels, tau } from "./pixel.js";
const ink = "#243149",
  rose = "#fa576e",
  berry = "#ae395b",
  amber = "#ffb238",
  sun = "#ffdf61",
  ivory = "#fff8d8",
  white = "#fff";
export function ball(g: Pixels, t: number) {
  g.oval(ink, 0, 0, 9);
  g.oval(berry, 0, 0, 8);
  g.oval(rose, -1, -1, 7);
  const a = Math.sin(t),
    b = Math.cos(t);
  for (let y = -7; y <= 7; y++) {
    const r = Math.floor(Math.sqrt(64 - y * y));
    for (let x = -r; x <= r; x++) {
      const h = Math.sqrt(64 - y * y - x * x);
      const light = y - x * -0.5 < 4;
      if (Math.cos(Math.atan2(a * x + b * y, h) * 3 + 0.4) < -0.1 || Math.abs(b * x - a * y) < 1.6) {
        g.box(light ? ivory : "#ffa37c", x, y);
      }
    }
  }
  g.oval(ink, 0, 0, 3);
  g.oval(amber, 0, 0, 2);
  g.box(sun, -1, -1, 2, 2);
  g.line(white, [-6, -3, -5, -5, -3, -6], 2);
}
export function pearl(g: Pixels, time: number, caught: number) {
  g.oval("#fffaba6b", 0, 0, 13);
  g.oval("#503973", 0, 0, 9);
  g.oval("#a976e8", 0, 0, 8);
  g.oval("#ffbfe6", -1, -1, 7);
  g.oval("#92daff", 0, -2, 6);
  g.oval("#d8fffb", -1, -2, 5);
  g.oval(white, -3, -4, 2);
  star(g, white, 5, 2, 2);
  const gleam = Math.round(Math.sin(time * 4) * 1.5);
  star(g, "#fffcd7", 9, -8, 3 + gleam);
  star(g, white, -10, 4, 3 - gleam);
  for (let i = 0; i < 3; i++) {
    g.oval(ink, (i - 1) * 6, 14, 2);
    g.oval(i < caught ? sun : ivory, (i - 1) * 6, 14, 1);
  }
}
export function dumpling(g: Pixels) {
  g.poly(
    "#d78862",
    [-9, 2, -8, -2, -4, -5, -2, -6, 0, -8, 3, -6, 7, -4, 9, 0, 9, 3, 6, 6, -6, 6, -9, 4],
    ink,
  );
  g.oval(ivory, 0, 1, 8, 4);
  g.poly(ivory, [-6, -2, -1, -6, 1, -6, 7, -2]);
  g.line("#eba86b", [-4, -3, -2, -5, -2, -2]);
  g.line("#eba86b", [1, -5, 4, -3, 5, 0]);
  g.line(white, [-6, 0, -4, -2]);
  g.box(ink, -4, 1, 1, 2);
  g.box(ink, 4, 1, 1, 2);
  g.box("#ffaf8a", -6, 3, 2);
  g.box("#ffaf8a", 5, 3, 2);
  g.box(ink, -1, 3, 3);
}
export function bubble(g: Pixels, x: number, y: number, r: number) {
  g.oval("#447eb5", x, y, r);
  g.oval("#aeecff", x, y, r - 1);
  if (r > 2) {
    g.oval("#75c4f6", x, y + 1, r - 2);
    g.box("#ffe1f6", x - 1, y + r - 1, 3);
  }
  g.box(white, x - Math.floor(r / 2), y - Math.floor(r / 2), r > 2 ? 2 : 1, 1);
}
export function sponge(g: Pixels) {
  g.poly("#cf6d39", [-10, 1, -9, -3, 6, -6, 9, -5, 11, 3, 9, 5, -6, 8, -9, 7], ink);
  g.poly(amber, [-9, 1, -8, -2, 7, -5, 9, -2, 9, 3, -7, 7]);
  g.poly(sun, [-9, 1, -8, -2, 7, -5, 9, -1, -8, 3]);
  g.line(ivory, [-8, -1, 6, -4, 8, -3]);
  for (const [x, y] of [
    [-6, 1],
    [-1, -1],
    [4, 2],
    [6, -2],
    [-3, 4],
  ])
    g.box("#df7d39", x, y, 2, 2);
  bubble(g, -7, -4, 3);
  bubble(g, -2, -4, 3);
  bubble(g, 2, -7, 2);
}
export function pinwheel(g: Pixels, t: number) {
  g.box(ink, -1, 0, 3, 22);
  g.box(amber, 0, 1, 1, 21);
  g.oval(ink, 0, 21, 6, 2);
  g.oval("#b56546", 0, 21, 5, 1);
  g.box(amber, -4, 20, 7);
  for (let i = 0; i < 4; i++) {
    const a = t + (i * tau) / 4,
      s = Math.sin(a),
      c = Math.cos(a);
    function turn(p: number[]) {
      const points = [];
      for (let j = 0; j < p.length; j += 2)
        points.push(Math.round(p[j] * c - p[j + 1] * s), Math.round(p[j] * s + p[j + 1] * c));
      return points;
    }
    g.poly([rose, "#5bd9cf", sun, "#b691ff"][i], turn([0, 0, -6, -5, -5, -12, 5, -12, 2, -4]), ink);
    g.poly([berry, "#2781a3", "#e37e38", "#7952cb"][i], turn([0, -1, -4, -6, -4, -11]));
    g.line(ivory, turn([-3, -11, 3, -11, 2, -9]));
  }
  g.oval(ink, 0, 0, 3);
  g.oval(amber, 0, 0, 2);
  g.box(ivory, -1, -1, 2, 2);
}
export function lantern(g: Pixels, x: number, y: number, t: number, lit: boolean, anchor: number) {
  const swing = Math.round(Math.sin(t * 1.6) * 2);
  g.line(ink, [anchor, 0, anchor, Math.max(0, y - 42), x + swing, y]);
  g.at(x + swing, y, () => {
    if (lit) for (let i = 4; i > 0; i--) g.oval("#ffba4d1c", 0, 0, 11 + 3 * i);
    g.box(ink, -4, -13, 9, 25);
    g.box(amber, -3, -12, 7, 23);
    g.box(ink, -2, 12, 5, 9);
    g.box(rose, -1, 12, 3, 8);
    g.box(sun, -1, 14, 3, 1);
    g.oval(ink, 0, 0, 10, 10);
    g.oval(berry, 0, 0, 9, 9);
    g.oval(lit ? "#ff8b38" : rose, 0, -1, 7, 8);
    g.oval(lit ? sun : "#ff8750", 0, 0, 4, 9);
    g.box(ink, -5, -11, 11, 2);
    g.box(ink, -5, 9, 11, 2);
    g.box(amber, -4, -10, 9);
    g.box(amber, -4, 9, 9);
    g.poly(ivory, [0, -6, 1, -2, 5, 0, 1, 2, 0, 6, -1, 2, -5, 0, -1, -2]);
    g.box("#ff824b", 0, -1, 1, 3);
  });
}
export function star(g: Pixels, c: string, x: number, y: number, r: number) {
  g.box(c, x - r, y, 2 * r + 1);
  g.box(c, x, y - r, 1, 2 * r + 1);
  if (r >= 3) g.box(c, x - 1, y - 1, 3, 3);
}
export function heart(g: Pixels, x: number, y: number) {
  g.at(x, y, () => {
    g.poly(rose, [0, -3, 3, -5, 5, -5, 7, -3, 7, 0, 0, 7, -7, 0, -7, -3, -5, -5, -3, -5], ink);
    g.line(berry, [-5, 1, 0, 5, 5, 1]);
    g.box(white, -5, -3, 2, 2);
  });
}
function drawIcon(g: Pixels, name: string) {
  switch (name) {
    case "Food":
      dumpling(g);
      break;
    case "Joy":
      heart(g, 0, 0);
      break;
    case "Energy":
      g.poly(sun, [0, -10, 7, -10, 2, -2, 8, -2, -4, 10, -2, 2, -7, 2], ink);
      g.line(white, [1, -8, -4, 0]);
      break;
    case "Hygiene":
      g.poly("#53c4ff", [-7, 1, 0, -10, 7, 1, 7, 5, 4, 8, -4, 8, -7, 5], ink);
      g.line(white, [-4, 1, -2, -2], 2);
      g.line("#368bd1", [-4, 5, -1, 6, 3, 6, 5, 4]);
      break;
    case "Play":
      ball(g, 0.6);
      break;
    case "Clean":
      sponge(g);
      break;
    case "Nap":
      g.poly(
        "#a383e5",
        [0, -10, -2, -6, -2, -2, 0, 2, 4, 4, 9, 3, 6, 7, 2, 9, -4, 9, -8, 6, -10, 2, -10, -3, -6, -8],
        ink,
      );
      g.line("#efd5ff", [-8, 1, -8, -3, -5, -7, -3, -7]);
      star(g, ink, 6, -5, 5);
      star(g, amber, 6, -5, 4);
      g.box(ivory, 6, -5);
      break;
    case "Heal":
      g.box(ink, -5, -10, 11, 5);
      g.box(white, -3, -8, 7, 3);
      g.box(ink, -10, -6, 21, 15);
      g.box("#36ae95", -9, -5, 19, 13);
      g.box("#60dfb7", -9, -5, 18, 11);
      g.box(white, -1, -3, 3, 9);
      g.box(white, -4, 0, 9, 3);
      g.box(ivory, -8, -4, 3);
      break;
    case "Warm":
      g.poly("#ff7039", [-7, 6, -8, 2, -6, -4, -4, -1, 1, -10, 5, -6, 8, 2, 7, 6, 3, 9, -3, 9], ink);
      g.poly(sun, [-4, 5, -2, 0, -1, 2, 2, -4, 5, 4, 3, 8, -2, 8]);
      g.oval(ivory, 0, 6, 2);
      break;
    case "Sing":
      g.line(ink, [-4, 4, -4, -6, 7, -9, 7, 1], 3);
      g.line(ink, [-4, -4, 7, -7], 2);
      g.line(rose, [-4, 3, -4, -6, 7, -9, 7, 0]);
      for (const [x, y] of [
        [-7, 5],
        [4, 2],
      ]) {
        g.oval(ink, x, y, 4, 3);
        g.oval(rose, x, y, 3, 2);
        g.box(white, x - 1, y - 1, 2);
      }
      break;
    case "Camera":
      g.box(ink, -6, -10, 11, 6);
      g.box(ink, -11, -7, 23, 15);
      g.box("#36ae95", -10, -6, 21, 13);
      g.box("#76e6bf", -10, -6, 21, 6);
      g.oval(ink, 0, 0, 6);
      g.oval(ivory, 0, 0, 5);
      g.oval(ink, 0, 0, 4);
      g.oval("#476b96", 0, 1, 2);
      g.box(white, -2, -3, 2, 2);
      g.box(rose, 7, -5, 3, 2);
      break;
    case "Settings":
      for (let i = 0; i < 8; i++) {
        const x = Math.round(Math.cos((i * tau) / 8) * 8),
          y = Math.round(Math.sin((i * tau) / 8) * 8);
        g.box(ink, x - 2, y - 2, 5, 5);
      }
      g.oval(ink, 0, 0, 8);
      g.oval("#7abfbc", 0, 0, 6);
      g.oval(ink, 0, 0, 4);
      g.oval(ivory, 0, 0, 2);
      break;
    case "Clear":
      g.pair(() => {
        g.box(ink, 8, -1, 3, 3);
        g.box(ink, -1, 8, 3, 3);
        g.box(ink, -1, -10, 3, 3);
        g.box(ink, 6, 6, 2, 2);
        g.box(ink, 6, -7, 2, 2);
      });
      g.oval(ink, 0, 0, 6);
      g.oval(amber, 0, 0, 5);
      g.oval(sun, -1, -1, 4);
      g.box(white, -3, -3, 2);
      break;
    case "Storm":
    case "Rain":
    case "Cloudy":
    case "Snow":
      for (const [x, y, r] of [
        [-5, -1, 4],
        [1, -3, 6],
        [6, 0, 4],
      ])
        g.oval(ink, x, y, r);
      for (const [x, y, r] of [
        [-5, -1, 3],
        [1, -3, 5],
        [6, 0, 3],
      ])
        g.oval(white, x, y, r);
      g.box("#9ccae2", -6, 1, 14, 2);
      if (name === "Storm") g.line(ink, [1, 3, -2, 7, 2, 7, -1, 10], 2);
      else if (name === "Rain") for (const x of [-5, 0, 5]) g.line("#3776a2", [x, 6, x - 1, 8], 2);
      else if (name === "Snow") for (const x of [-6, 0, 6]) star(g, "#3376ad", x, x === 0 ? 9 : 7, 2);
      break;
  }
}
const icons = new Map<string, string>();
export function icon(name: string) {
  if (!icons.has(name)) {
    const g = Pixels.make(25, 25);
    g.at(12, 12, () => drawIcon(g, name));
    icons.set(name, g.canvas.toDataURL());
  }
  return '<img alt="" draggable="false" src="' + icons.get(name) + '">';
}

export function medicine(g: Pixels) {
  g.poly("#286078", [-4, -9, 4, -9, 4, -4, 8, -1, 8, 6, 5, 9, -5, 9, -8, 6, -8, -1, -4, -4], ink);
  g.oval("#75eec7", 0, 2, 7, 6);
  g.oval("#d8ffdf", -1, 0, 6, 4);
  g.box("#36ae95", -6, 1, 13, 5);
  g.box(white, -1, -1, 3, 7);
  g.box(white, -3, 1, 7, 3);
  g.box(ink, -5, -11, 11, 5);
  g.box(amber, -4, -10, 9, 3);
  g.box(white, -5, -2, 2, 2);
  g.box(white, -3, -10, 4);
}
