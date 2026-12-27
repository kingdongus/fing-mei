import { Ball, Bath, HangingLantern, spinDelta } from "./dist/play.js";
import { discover } from "./dist/charms.js";
import { dirtPoints } from "./dist/art.js";

import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  care,
  dirt,
  nextGeneration,
  advance,
  stage,
  stages,
  sleeping,
  minute,
  hour,
  day,
} from "./dist/life.js";
const start = +new Date(2026, 0, 10, 8);
test("egg care accelerates hatching and leaves a feedable hatchling", () => {
  const p = create(start);
  care(p, 0, start);
  advance(p, start + 4 * minute);
  assert.equal(stage(p), "Hatchling");
  const before = p.Food;
  care(p, 0, p.tick);
  assert.ok(p.Food > before);
});
test("uninterrupted care allows all stages and natural death", () => {
  const p = create(start);
  const seen = new Set();
  for (let t = start; t <= start + 21 * day; t += 30 * minute) {
    advance(p, t);
    seen.add(stage(p));
    if (stage(p) !== "Egg" && !sleeping(p)) {
      if (p.Food < 70) care(p, 0, t);
      if (p.mess) care(p, 2, t);
      if (p.Joy < 55) care(p, 1, t);
      if (p.Energy < 25) care(p, 3, t);
    }
  }
  assert.deepEqual([...seen], Object.keys(stages));
  assert.equal(p.end, "age");
});
test("offline catch-up matches fractional-minute updates through night and illness", () => {
  const a = create(start),
    b = create(start);
  for (let t = start; t <= start + day; t += 15000) advance(a, t);
  advance(b, start + day);
  assert.deepEqual(a, b);
  assert.ok(b.sick && !b.end);
  const c = structuredClone(b);
  care(b, 4, b.tick);
  care(b, 2, b.tick);
  care(b, 0, b.tick);
  advance(b, b.tick + hour);
  assert.ok(!b.sick && !b.mess);
  advance(c, c.tick + day);
  assert.equal(c.end, "illness");
});
test("sleep restores energy without hunger or illness progressing", () => {
  const t = +new Date(2026, 0, 10, 22);
  const p = { ...create(t), born: t - day, Energy: 5, Food: 0 };
  advance(p, t + 8 * hour);
  assert.ok(sleeping(p) && p.Energy > 5 && !p.sick);
  const food = p.Food;
  care(p, 0, p.tick);
  assert.equal(p.Food, food);
  advance(p, t + 9 * hour);
  assert.ok(!sleeping(p));
});
test("a daytime nap can end early without cancelling nighttime sleep", () => {
  const p = { ...create(start), born: start - day, Energy: 15 };
  care(p, 3, start);
  advance(p, start + 30 * minute);
  assert.ok(sleeping(p) && p.Energy > 15);
  care(p, 3, p.tick);
  assert.ok(!sleeping(p));
  const evening = +new Date(2026, 0, 10, 21, 30);
  const q = { ...create(evening), born: evening - day };
  care(q, 3, evening);
  care(q, 3, evening + 40 * minute);
  assert.ok(sleeping(q));
});

const court = { left: 15, right: 285, top: 15, bottom: 150 };
const mouth = { x: 140, y: 96 };
function untilEvent(ball, event, dt = 1 / 60) {
  for (let f = 0; f < 3 / dt; f++) {
    if (ball.step(dt, mouth, true) === event) return;
  }
  assert.fail("Missed " + event);
}
test("a fast flick crosses the face, is caught once and returns to a waiting hand", () => {
  const b = new Ball(court);
  b.grab({ x: 244, y: 96 }, 0);
  b.drag({ x: 221, y: 96 }, 0.05);
  b.release({ x: 200, y: 96 }, 0.1);
  assert.ok(b.vx < 0);
  untilEvent(b, "catch", 0.08);
  assert.equal(b.state, "caught");
  untilEvent(b, "throw", 0.08);
  assert.equal(b.state, "return");
  for (let i = 0; i < 8; i++) assert.notEqual(b.step(0.08, mouth, true), "catch");
  const point = { x: b.x, y: b.y };
  b.grab(point, 1.8);
  b.release(point, 1.85);
  for (let i = 0; i < 90; i++) b.step(1 / 30, mouth, true);
  assert.equal(b.state, "held");
  assert.deepEqual({ x: b.x, y: b.y }, point);
  b.toss(mouth, 0.68);
  untilEvent(b, "catch");
});
test("only an off-centre throw needs chasing and a bounced return ends the rally", () => {
  const b = new Ball(court);
  b.grab({ x: 254, y: 62 }, 0);
  b.release({ x: 244, y: 72 }, 0.1);
  const lead = b.intercept(mouth);
  assert.ok(lead > mouth.x && lead < b.x);
  b.toss(mouth, 0.68);
  assert.equal(b.intercept(mouth), undefined);
  untilEvent(b, "catch");
  untilEvent(b, "throw");
  untilEvent(b, "bounce");
  assert.notEqual(b.state, "return");
  assert.ok(b.vy < 0);
});
test("a paused drag drops without a stale fling and a miss bounces to rest", () => {
  const b = new Ball(court);
  b.grab({ x: b.x, y: b.y }, 1);
  b.drag({ x: 33, y: 24 }, 1.12);
  b.release({ x: 33, y: 24 }, 1.5);
  assert.equal(b.vx, 0);
  untilEvent(b, "bounce");
  assert.ok(b.vy < 0);
  for (let i = 0; i < 300; i++) b.step(1 / 30, mouth, true);
  assert.equal(b.y, court.bottom);
  assert.equal(b.state, "rest");
});
test("tossing into a wall reflects momentum and stays playable on a small court", () => {
  const b = new Ball({ ...court, right: 140 });
  b.grab({ x: b.x, y: b.y }, 0);
  b.drag({ x: 127, y: 66 }, 0.12);
  b.release({ x: 139, y: 66 }, 0.16);
  b.step(0.05, mouth, false);
  assert.ok(b.vx < 0 && b.x < b.bounds.right);
  for (let i = 0; i < 90; i++) {
    b.step(1 / 20, mouth, false);
    assert.ok(b.x >= b.bounds.left && b.x <= b.bounds.right && b.y >= b.bounds.top && b.y <= b.bounds.bottom);
  }
});
test("grime survives offline catch-up and sleep, and comes back after washing", () => {
  const p = create(start);
  advance(p, start + hour);
  const a = dirt(p);
  assert.ok(a > 0);
  advance(p, start + 3 * hour);
  assert.ok(dirt(p) > a && p.mess);
  const loaded = JSON.parse(JSON.stringify(p));
  care(loaded, 3, loaded.tick);
  advance(loaded, loaded.tick + 90 * minute);
  assert.equal(dirt(loaded), dirt(p));
  care(loaded, 2, loaded.tick);
  assert.ok(!loaded.mess && !dirt(loaded));
  advance(loaded, loaded.tick + hour);
  assert.ok(dirt(loaded) > 0);
});
test("washing follows the stroke, skips empty space and leaves untouched mud in place", () => {
  const bath = new Bath("Adult", 3);
  const foam = [];
  const pass = (x, y, u, v) => bath.scrub({ x, y }, { x: u, y: v }, (p) => foam.push(p));
  assert.equal(pass(-100, -100, 100, -100), false);
  assert.ok(!foam.length && !bath.progress);
  assert.equal(pass(-60, -68, 60, -68), false);
  assert.ok(foam.length && foam.every((p) => Math.abs(p.x) < 30));
  assert.ok(!bath.marks.includes(0) && bath.marks.includes(1));
  assert.equal(pass(-40, -52, 30, -52), false);
  assert.equal(pass(33, -38, 55, -38), true);
});
test("every muddy patch is reachable on each body and clean skin still needs rubbing", () => {
  for (const form of ["Hatchling", "Wyrmling", "Young", "Adult", "Elder"]) {
    const marks = dirtPoints(form);
    const bath = new Bath(form, marks.length);
    for (const { x, y } of marks) bath.scrub({ x: x - 10, y }, { x: x + 10, y }, () => {});
    assert.equal(bath.progress, 1, form);
  }
  const bath = new Bath("Egg", 0);
  const q = { x: 0, y: -16 };
  assert.equal(
    bath.scrub(q, q, () => {}),
    false,
  );
  assert.equal(
    bath.scrub({ x: -16, y: -16 }, { x: 16, y: -16 }, () => {}),
    false,
  );
  assert.equal(
    bath.scrub({ x: 16, y: -16 }, { x: -16, y: -16 }, () => {}),
    true,
  );
});
test("charm discoveries survive a new egg without leaking out of a debug fork", () => {
  const p = create(start);
  assert.ok(discover(p, "Pearl"));
  assert.ok(!discover(p, "Pearl"));
  p.wearing = "Pearl";
  const fork = { ...p };
  discover(fork, "Bow");
  assert.ok(!p.charms.includes("Bow"));
  p.end = "age";
  const egg = nextGeneration(p, start + 21 * day);
  assert.ok(!egg.end && egg.generation === p.generation + 1);
  assert.ok(egg.charms.includes(p.wearing) && egg.wearing === p.wearing);
});

test("an interrupted drag over the mouth can't earn a catch", () => {
  const b = new Ball(court);
  b.grab({ x: b.x, y: b.y }, 0);
  b.drag(mouth, 0.3);
  b.drop();
  for (let i = 0; i < 130; i++) {
    const event = b.step(1 / 30, mouth, true);
    assert.notEqual(event, "catch");
    assert.notEqual(event, "throw");
  }
  assert.equal(b.state, "rest");
});

test("pulling a lantern raises it, then it swings back and settles", () => {
  const lamp = new HangingLantern({ x: 34, y: 65 });
  lamp.pull(18);
  assert.ok(lamp.x > lamp.rest.x && lamp.y < lamp.rest.y);
  let passedCenter = false;
  for (let i = 0; i < 90; i++) {
    lamp.step(0.08);
    if (lamp.x < lamp.rest.x) passedCenter = true;
  }
  assert.ok(passedCenter && Math.abs(lamp.x - lamp.rest.x) < 0.1);
});
test("pinwheel dragging crosses the angle seam without reversing or jumping a full turn", () => {
  const hub = { x: 0, y: 0 },
    a = { x: -10, y: 1 },
    b = { x: -10, y: -1 };
  assert.ok(spinDelta(hub, a, b) > 0 && spinDelta(hub, a, b) < 0.3);
  assert.ok(spinDelta(hub, b, a) < 0);
  assert.equal(spinDelta(hub, hub, b), 0);
});
