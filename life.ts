import type { Charm } from "./charms.js";
export const minute = 60000,
  hour = 60 * minute,
  day = 24 * hour;
export const stages = {
  Egg: 0,
  Hatchling: 5 * minute,
  Wyrmling: hour,
  Young: day,
  Adult: 4 * day,
  Elder: 14 * day,
  Spirit: 21 * day,
};
export type Stage = keyof typeof stages;
export const meters = ["Food", "Joy", "Hygiene", "Energy"] as const;
export type Pet = {
  born: number;
  tick: number;
  nap: number;
  sick: boolean;
  stress: number;
  mess: boolean;
  nextMess: number;
  end: "" | "illness" | "age";
  generation: number;
  charms?: Charm[];
  wearing?: Charm;
  bestRally?: number;
} & Record<(typeof meters)[number], number>;
export function create(now: number, generation = 1): Pet {
  return {
    born: now,
    tick: now,
    nap: 0,
    sick: false,
    stress: 0,
    mess: false,
    nextMess: now + 2 * hour,
    end: "",
    generation,
    Food: 82,
    Joy: 75,
    Hygiene: 100,
    Energy: 88,
  };
}
export function nextGeneration(p: Pet, now: number) {
  return { ...create(now, p.generation + 1), charms: p.charms, wearing: p.wearing, bestRally: p.bestRally };
}
export function stage(p: Pet): Stage {
  if (p.end) return "Spirit";
  return (Object.keys(stages) as Stage[]).reverse().find((s) => p.tick - p.born >= stages[s]) ?? "Egg";
}
export function sleeping(p: Pet) {
  const h = new Date(p.tick).getHours();
  return !p.end && stage(p) !== "Egg" && (p.nap > p.tick || h >= 22 || h < 7);
}
export function advance(p: Pet, now: number) {
  // Keep the fractional minute for the next update, even after reloading.
  while (!p.end && p.tick + minute <= now) {
    p.tick += minute;
    const age = p.tick - p.born;
    if (age >= stages.Spirit) {
      p.end = "age";
      break;
    }
    if (age <= stages.Hatchling) continue;
    if (sleeping(p)) {
      p.Energy = Math.min(100, p.Energy + 0.3);
      continue;
    }
    const rate = age < hour ? 3 : age < day ? 1.4 : age >= 14 * day ? 1.2 : 1;
    if (p.tick >= p.nextMess) p.mess = true;
    p.Food = Math.max(0, p.Food - rate / 6);
    p.Joy = Math.max(0, p.Joy - rate / 9);
    p.Hygiene = Math.max(0, p.Hygiene - (p.mess ? 0.35 : 0.1));
    p.Energy = Math.max(0, p.Energy - 0.085);
    const neglected = meters.some((m) => p[m] < 10);
    p.stress = Math.max(0, p.stress + (neglected || p.sick ? 1 : -2));
    if (p.stress >= 120) p.sick = true;
    if (p.stress >= 840) p.end = "illness";
  }
}
// Visible dust uses the same minute clock as care, including offline catch-up.
export function dirt(p: Pet) {
  if (p.end || stage(p) === "Egg") return 0;
  return Math.max(p.mess ? 3 : 0, Math.ceil((99 - p.Hygiene) / 10));
}
export function care(p: Pet, i: number, now: number) {
  advance(p, now);
  if (p.end) return "My star will always shine for you.";
  if (stage(p) === "Egg") {
    if (i === 4) return "A tiny heartbeat!";
    p.born -= minute;
    if (stage(p) !== "Egg") return "Hello, world!";
    return ["So toasty!", "I love that song!", "Ooh, shiny!", "Rock me gently…"][i];
  }
  if (sleeping(p)) {
    if (i === 3 && p.nap > p.tick) {
      p.nap = 0;
      return sleeping(p) ? "Bedtime… zzz" : "What a lovely nap!";
    }
    return p.nap > p.tick ? "Shhh… just a nap." : "Shhh… sleeping until 7 AM.";
  }
  switch (i) {
    case 0:
      if (p.Food >= 98) return "My tummy is full!";
      p.Food = Math.min(100, p.Food + 38);
      return "Mmm, dumplings!";
    case 1:
      if (p.Energy < 10) return "A little nap first?";
      p.Joy = Math.min(100, p.Joy + 11);
      p.Energy -= 1.5;
      p.Hygiene = Math.max(0, p.Hygiene - 0.65);
      return "Again, again!";
    case 2:
      p.Hygiene = 100;
      if (p.mess) p.nextMess = p.tick + 4 * hour;
      p.mess = false;
      return "Squeaky clean!";
    case 3:
      p.nap = p.tick + 90 * minute;
      return "Sweet dreams…";
    default:
      if (!p.sick) return "Feeling fine!";
      p.sick = false;
      p.stress = 0;
      return "Much better, thank you!";
  }
}
