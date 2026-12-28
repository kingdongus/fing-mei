import { Pixels } from "./pixel.js";
import { drawDragon, pillow, type Expression } from "./art.js";
import { ball, dumpling, icon } from "./icons.js";

const g = new Pixels(document.querySelector("canvas")!);
const bridge = (window as any).webkit.messageHandlers.pet;
let action = "", until = 0, next = 0, left = true, last = 0;
let stats = [82, 75, 100, 88], nap = 0, roam = true;
let message = "", hide = 0;
const now = () => Date.now() / 1000;
const save = () => bridge.postMessage({ stats, nap, roam });
const ring = document.getElementById("actions")!;
const info = document.createElement("aside");
info.id = "tailInfo";
info.hidden = true;
const needs = ["Food", "Joy", "Hygiene", "Energy"];
info.innerHTML = `<strong></strong><div id="meters">${needs.map(name =>
  `<div>${icon(name)}<span>${name}</span><b></b><progress max="100" aria-label="${name}"></progress></div>`
).join("")}</div>`;
document.body.append(info);
function updateInfo() {
  const minutes = Math.ceil((nap - now()) / 60);
  info.querySelector("strong")!.textContent =
    "Fing Mei · Adult" + (minutes > 0 ? " · Napping · " + minutes + " min left" : "");
  info.querySelectorAll("progress").forEach((bar, i) => {
    bar.value = stats[i];
    bar.previousElementSibling!.textContent = Math.round(stats[i]) + "%";
    bar.parentElement!.classList.toggle("low", stats[i] < 20);
  });
}

const actions = [
  ["Feed", "Food"], ["Play", "Play"], ["Clean", "Clean"],
  ["Nap", "Nap"], ["Heal", "Heal"], ["Run", "Energy"],
];
let pressed: HTMLButtonElement | null = null;
function showRing(open: boolean) {
  pressed = null;
  info.hidden = true;
  ring.hidden = !open;
  ring.replaceChildren();
  if (!open) return;
  action = "";
  hide = 0;
  actions.forEach(([label, image], i) => {
    const angle = i * 2 * Math.PI / actions.length;
    const button = document.createElement("button");
    button.style.left = 50 + 37 * Math.sin(angle) + "%";
    button.style.top = 50 - 37 * Math.cos(angle) + "%";
    button.disabled = nap > now() && label !== "Nap";
    const name = label === "Nap" && nap > now() ? "Wake" : label;
    button.setAttribute("aria-label", name);
    button.innerHTML = icon(image);
    button.onclick = () => {
      choose(label.toLowerCase());
      bridge.postMessage({ closeRing: true });
    };
    ring.append(button);
  });
}

// The nonactivating panel owns mouse events so dragging never steals focus.
function petHover(x: number, y: number) {
  if (ring.hidden) {
    // Undo canvas scaling and mirroring to use the adult dragon's local pixels.
    const rect = g.canvas.getBoundingClientRect();
    const px = (x - rect.left) * g.canvas.width / rect.width;
    const dx = left ? px - 59 : 111 - px;
    const dy = (y - rect.top) * g.canvas.height / rect.height - 132;
    const onTail = dx >= 60 && dx <= 99 && dy >= -81 && dy <= 0 &&
      (dy > -29 ? dx <= 91 : dx >= 69 && (dy < -49 || dx <= 88));
    if (onTail && info.hidden) updateInfo();
    info.hidden = !onTail;
    return;
  }
  const button = document.elementFromPoint(x, y)?.closest("button");
  const previous = ring.querySelector(".hovered");
  if (previous === button) return;
  previous?.classList.remove("hovered");
  button?.classList.add("hovered");
}

function ringPointer(x: number, y: number, down: boolean) {
  const button = document.elementFromPoint(x, y)?.closest("button") ?? null;
  if (down) {
    pressed = button;
    pressed?.setAttribute("aria-pressed", "true");
  } else {
    pressed?.removeAttribute("aria-pressed");
    if (button && button === pressed) button.click();
    else bridge.postMessage({ closeRing: true });
    pressed = null;
  }
}
function say(text: string) {
  message = text;
  hide = now() + 2.4;
}

let lastUpdate = 0;
function advanceStats(t: number) {
  // A delayed tick can span the automatic wake. Cap recovery before applying decay.
  const wake = Math.max(lastUpdate, Math.min(nap, t));
  stats[3] = Math.min(100, stats[3] + 4 * (wake - lastUpdate) / 60);
  const awakeMinutes = Math.max(0, t - wake) / 60;
  const decay = [0.3, 0.2, 0.15, 0.2];
  stats = stats.map((value, i) => Math.max(0, value - decay[i] * awakeMinutes));
  lastUpdate = t;
}

function choose(item: string) {
  const t = now();
  advanceStats(t);
  if (item === "pet" && action === "play" && t < until) {
    until = t + 6;
    stats[1] = Math.min(100, stats[1] + 3);
    say("Again, again!");
    save();
    return;
  }
  if (item === "roam") {
    roam = !roam;
    if (!roam && action === "run") action = "";
    save();
    return;
  }
  if (item === "nap") {
    nap = nap > t ? 0 : t + 1800;
    say(nap ? "Sweet dreams…" : "Good morning!");
    action = "";
  } else {
    if (nap > t) return say("Zzz…");
    action = item;
    until = t + (item === "play" ? 6 : 3);
    switch (item) {
      case "heal": stats[3] += 15; say("Feeling better!"); break;
      case "feed": stats[0] += 35; say("Mmm, dumplings!"); break;
      case "clean": stats[2] = 100; say("Squeaky clean!"); break;
      case "play": stats[1] += 25; stats[3] -= 3; stats[2] -= 4; say("Catch!"); break;
      case "pet": stats[1] += 5; say("♥"); break;
    }
  }
  next = t + 18 + Math.random() * 30;
  stats = stats.map(v => Math.max(0, Math.min(100, v)));
  save();
}

function frame() {
  const t = now(), dt = Math.min(0.1, t - last);
  last = t;
  if (t >= until) action = "";
  const asleep = nap > t;
  if (!ring.hidden && !asleep && ring.querySelector(":disabled")) showRing(true);
  if (ring.hidden && info.hidden && !asleep && !action && roam && t >= next) {
    advanceStats(t);
    if (stats[3] < 15) choose("nap");
    else if (Math.random() < 0.75) choose("run");
    else choose("play");
  }
  const running = action === "run", playing = action === "play";
  if (running) bridge.postMessage({ dx: (left ? -1 : 1) * dt * 104 });
  const bounce = Math.abs(Math.sin(t * 4));
  const expression: Expression = asleep ? "sleep" : playing ? "laugh" :
    action === "feed" ? "chew" : action === "pet" ? "love" :
    action === "clean" ? "wink" : running ? "alert" : stats[0] < 20 ? "sad" : "calm";
  g.g.clearRect(0, 0, 170, 144);
  g.at(left ? 59 : 111, 132, () => {
    g.oval("#18203c33", 18, 2, 44, 5);
    if (asleep) pillow(g, true);
    g.at(0, playing ? -7 * bounce : 0, () => drawDragon(g, {
      stage: "Adult", time: t, expression, weather: "Clear", sick: false,
      stride: running ? 6 * Math.sin(t * 16) : 0, blink: t % 4 < 0.14,
      reach: playing && bounce > 0.7 ? 1 : 0, tilt: 0,
      gaze: { x: playing || running ? -1 : 0, y: playing ? 1 - bounce * 2 : 0 },
      spots: stats[2] < 65 ? [0, 1, 2] : [],
    }));
    if (playing) g.at(-47, -11 - bounce * 72, () => ball(g, t * 5));
    if (action === "feed") g.at(-10, -43 + Math.sin(t * 9) * 3, () => dumpling(g));
    if (action === "clean") for (let i = 0; i < 10; i++) {
      const x = -37 + i * 10, y = -((t * 40 + i * 29) % 105);
      g.oval("#67ceffad", x, y, 5);
      g.oval("#fff", x - 1, y - 2, 1);
    }
  }, !left);
  const text = t < hide ? message : asleep ? "z Z z" : "";
  if (text) {
    const c = g.g;
    c.font = "bold 11px system-ui";
    c.textAlign = "center";
    const w = Math.ceil(c.measureText(text).width / 2) + 8;
    const y = asleep ? 25 : 0;
    g.box("#203449", 85 - w, y, w * 2, 18);
    g.box("#fff8dc", 87 - w, y + 2, w * 2 - 4, 14);
    c.fillStyle = "#203449";
    c.fillText(text, 85, y + 13);
  }
}
Object.assign(window, {
  choose, showRing, ringPointer, petHover,
  turn: (faceLeft: boolean) => left = faceLeft,
  startPet(saved?: { stats: number[]; nap: number; roam: boolean }) {
    if (saved) ({ stats, nap, roam } = saved);
    lastUpdate = now();
    next = lastUpdate + 15;
    say("Right-click me!");
    frame();
    setInterval(frame, 1000 / 24);
    setInterval(() => { if (!info.hidden) updateInfo(); }, 1000);
    setInterval(() => {
      advanceStats(now());
      save();
    }, 60000);
    save();
  },
});
