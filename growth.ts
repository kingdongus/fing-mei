import { Pixels } from "./pixel.js";
import { drawDragon, longDragon, shape } from "./art.js";
import { day, hour, minute, stage, stages, type Stage, type Pet } from "./life.js";
const forms = Object.keys(stages) as Stage[];
const ages: Record<Stage, string> = {
  Egg: "At the start",
  Hatchling: "5 minutes",
  Wyrmling: "1 hour",
  Young: "1 day",
  Adult: "4 days",
  Elder: "14 days",
  Spirit: "21 days",
};
const $ = (id: string) => document.getElementById(id)!;
const portrait = new Pixels($("portrait") as HTMLCanvasElement);

function display(s: Stage, current: Stage) {
  const i = forms.indexOf(s),
    g = portrait;
  g.g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  const big = longDragon(s);
  const base = big ? 111 : Math.round((118 + shape[s].top) / 2);
  g.oval("#7263484a", 77, base, big ? 57 : 22, 4);
  if (s === "Spirit") g.g.globalAlpha = 0.6;
  const offset = big ? 24 : s === "Young" ? 8 : s === "Wyrmling" ? 6 : 0;
  g.at(77 - offset, base, () =>
    drawDragon(g, {
      stage: s,
      time: 0.8,
      weather: "Clear",
      expression: "calm",
      blink: false,
      sick: false,
      spots: [],
      gaze: { x: 0, y: 0 },
      tilt: 0,
      stride: 0,
      reach: 0,
    }),
  );
  g.g.globalAlpha = 1;
  $("milestone").replaceChildren(s);
  const age = document.createElement("small");
  age.textContent = s === current ? "Current form" : ages[s];
  $("next").hidden = s !== current;
  $("previewButtons").hidden = s === current;
  $("tryForm").dataset.form = s;
  $("backToPet").textContent = "Back to " + current;
  $("backToPet").onclick = () => display(current, current);
  $("milestone").append(age);
  $("growthTrack").replaceChildren(
    ...forms.map((_, j) => {
      const dot = document.createElement("i");
      if (i === j) dot.className = "selected";
      return dot;
    }),
  );
  $("younger").onclick = () => display(forms[(i + forms.length - 1) % forms.length], current);
  $("older").onclick = () => display(forms[(i + 1) % forms.length], current);
}
export function showGrowth(p: Pet) {
  display(stage(p), stage(p));
}
export function growthProgress(p: Pet) {
  const s = stage(p);
  if (p.end) return "Her charms and postcards stay with you.";
  if (s === "Egg") return "A little warmth, music or polishing helps her hatch.";
  const next = forms[forms.indexOf(s) + 1];
  const remaining = stages[next] - (p.tick - p.born);
  const unit = remaining > day ? day : remaining > hour ? hour : minute;
  const n = Math.ceil(remaining / unit);
  const label = unit === day ? "day" : unit === hour ? "hour" : "minute";
  return "About " + n + " " + label + (n === 1 ? "" : "s") + " until " + next + ".";
}
