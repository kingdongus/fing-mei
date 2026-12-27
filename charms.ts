import { Pixels } from "./pixel.js";
import type { Pet } from "./life.js";

export const charms = {
  Blossom: "Stroke Fing Mei from ear to ear.",
  Pearl: "Scrub off a muddy spot and finish the bath.",
  Bow: "Tap a leaping koi.",
  Star: "Catch three returns in a row.",
};
export type Charm = keyof typeof charms;

export function discover(p: Pet, item: Charm) {
  if (p.charms?.includes(item)) return false;
  p.charms = [...(p.charms ?? []), item];
  return true;
}

export function paintCharm(g: Pixels, item: Charm) {
  const ink = "#552d4c",
    yellow = "#ffca48",
    shine = "#fff6c1";
  switch (item) {
    case "Blossom":
      g.poly("#58c069", [0, 0, -8, -2, -8, 3, -3, 4], ink);
      for (const [x, y] of [
        [0, -4],
        [-4, -1],
        [-2, 3],
        [2, 3],
        [4, -1],
      ]) {
        g.oval(ink, x, y, 3);
        g.oval("#ff76a0", x, y, 2);
        g.box("#ffefdc", x - 1, y - 1, 2);
      }
      g.oval(ink, 0, 0, 3);
      g.oval(yellow, 0, 0, 2);
      g.box(shine, -1, -1, 2, 2);
      break;
    case "Pearl":
      g.pair(() => {
        g.poly(yellow, [1, 1, 7, -4, 7, 0, 5, 4, 0, 6], ink);
        g.line(shine, [4, 2, 6, -1]);
      });
      g.oval(ink, 0, -1, 5);
      g.oval("#758af3", 0, -1, 4);
      g.oval("#a2efff", -1, -2, 3);
      g.oval("#fff", -2, -3, 1);
      g.box("#ffd0fd", 0, 1, 3);
      break;
    case "Bow":
      g.pair(() => {
        g.poly("#ff5154", [0, -1, 7, -5, 8, 2, 5, 3, 7, 7, 3, 6, 0, 1], ink);
        g.line("#ffbf7e", [2, 0, 6, -3, 6, 0]);
        g.box("#b63253", 3, 1, 3);
      });
      g.oval(ink, 0, 0, 3);
      g.oval(yellow, 0, 0, 2);
      g.box(shine, -1, -1, 2, 2);
      break;
    case "Star":
      g.poly("#ee8541", [0, -8, 3, -3, 8, -2, 4, 2, 5, 7, 0, 4, -5, 7, -4, 2, -8, -2, -3, -3], ink);
      g.poly(yellow, [0, -6, 2, -2, 6, -2, 3, 1, 3, 4, 0, 3, -3, 5, -3, 1, -6, -2, -2, -2]);
      g.line("#fffce1", [0, -4, 0, 0]);
      g.box("#fff", -2, -2, 5);
      g.box(shine, 2, 1);
  }
}
