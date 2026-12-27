import { showGrowth, growthProgress } from "./growth.js";
import { setupAlbum } from "./album.js";
import { charms, paintCharm, type Charm } from "./charms.js";
import {
  advance,
  create,
  nextGeneration,
  minute,
  hour,
  day,
  meters,
  sleeping,
  stage,
  stages,
  type Stage,
} from "./life.js";
import { drawDragon, type Weather } from "./art.js";
import { Pixels } from "./pixel.js";
import { Garden } from "./garden.js";
import { icon } from "./icons.js";
const $ = (id: string) => document.getElementById(id)!;
const group = (id: string) => Array.from($(id).querySelectorAll("button"));
const dialog = document.querySelector("dialog")!;
let saved = localStorage.getItem("fing.v1");
let real: ReturnType<typeof create> = saved ? JSON.parse(saved) : create(Date.now());
let p = real,
  offset = 0,
  preview: Weather | undefined,
  live: Weather = "Clear",
  temperature = "";
const now = () => Date.now() + offset;
const sound = $("sound") as HTMLInputElement;
sound.checked = localStorage.sound !== "off";
sound.onchange = () => (localStorage.sound = sound.checked ? "on" : "off");
const garden = new Garden(now, render);
const logo = new Pixels($("logo") as HTMLCanvasElement);
logo.at(28, 53, () =>
  drawDragon(logo, {
    stage: "Hatchling",
    weather: "Clear",
    time: 0,
    gaze: { x: 0, y: 0 },
    sick: false,
    blink: false,
    expression: "calm",
    stride: 0,
    tilt: 0,
    reach: 0,
    spots: [],
  }),
);
const favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
favicon.href = logo.canvas.toDataURL();
$("settings").innerHTML = icon("Settings");
$("camera").innerHTML = icon("Camera");
setupAlbum(() => ({ pet: p, simulated: p !== real, time: new Date(now()) }));
$("meters").innerHTML = meters
  .map((m) => `<div>${icon(m)}${m}<progress max="100" aria-label="${m}"></progress></div>`)
  .join("");
const remarks = {
  Clear: "A perfect day for flying!",
  Rain: "Splash with me?",
  Storm: "Thunder! Stay close?",
  Snow: "Scarf weather!",
  Cloudy: "Those clouds look like buns!",
};
function remark(w: Weather) {
  if (stage(p) === "Egg") {
    if (w === "Rain") return "Raindrops on my shell!";
    if (w === "Snow") return "My first snow!";
  }
  return remarks[w];
}
const pad = (n: number) => String(n).padStart(2, "0");
function update(id: string, value: string) {
  const el = $(id);
  if (el.dataset.value !== value) {
    el.innerHTML = value;
    el.dataset.value = value;
  }
}
function act(i: number, keyboard: boolean) {
  const before = stage(p);
  render();
  if (stage(p) !== before) return;
  if (p.end) {
    Object.assign(p, nextGeneration(p, now()));
    render();
    garden.say("A new adventure!", "wink");
  } else garden.action(i, keyboard);
}
function render(reset = false) {
  const t = now(),
    date = new Date(t),
    h = date.getHours(),
    night = h < 6 || h >= 20;
  advance(p, t);
  if (p === real) {
    const value = JSON.stringify(p);
    if (saved !== value) {
      localStorage.setItem("fing.v1", value);
      saved = value;
    }
  }
  const s = stage(p),
    egg = s === "Egg",
    sleep = sleeping(p),
    w = preview ?? live;
  $("sim").textContent = p === real ? "" : s + " · " + pad(h) + ":" + pad(date.getMinutes()) + " · " + w;
  document.body.className = w + (night ? " night" : "") + (p !== real ? " debug" : "");

  update(
    "weather",
    `${icon(night && w === "Clear" ? "Nap" : w)}<span>${w}${preview ? "" : temperature}</span><b>${pad(h)}:${pad(date.getMinutes())}</b>`,
  );
  $("weather").setAttribute(
    "aria-label",
    `Weather · ${w}${preview ? "" : temperature} · ${pad(h)}:${pad(date.getMinutes())}`,
  );
  const sec = Math.max(0, Math.ceil((p.born + stages.Hatchling - t) / 1000));
  const detail = egg
    ? "Hatches in " + Math.floor(sec / 60) + ":" + pad(sec % 60)
    : p.end
      ? p.end === "age"
        ? "A life well lived"
        : "Lost to illness"
      : "Day " + (Math.floor((t - p.born) / day) + 1) + (p.sick ? " · Sick" : sleep ? " · Asleep" : "");
  update("name", p === real ? "Fing Mei" : "End preview ×");
  $("age").title = p === real ? "Life and charms" : "Back to your dragon";
  update("detail", "<strong>" + s + "</strong> <i>·</i> " + detail);
  $("bio").textContent = "Generation " + p.generation + " · " + detail;
  $("next").textContent = growthProgress(p);
  $("meters").hidden = !!p.end;
  $("meters")
    .querySelectorAll("progress")
    .forEach((el, i) => {
      el.value = Math.round(p[meters[i]]);
      el.parentElement!.classList.toggle("low", el.value < 20);
    });
  const labels = egg
    ? ["Warm", "Sing", "Polish", "Rock", "Check"]
    : ["Feed", "Play", "Clean", p.nap > p.tick ? "Wake" : "Nap", "Heal"];
  const names = egg ? ["Warm", "Sing", "Clean", "Nap", "Joy"] : ["Food", "Play", "Clean", "Nap", "Heal"];
  update(
    "actions",
    p.end
      ? "<button>Welcome a new egg</button>"
      : labels.map((l, i) => `<button>${icon(names[i])}${l}</button>`).join(""),
  );
  group("actions").forEach((btn, i) => {
    btn.onclick = (e) => act(i, e.detail === 0);
    if (!p.end) {
      btn.title = egg
        ? [
            "Warm the shell",
            "Sing to Fing Mei",
            "Drag the sponge over the shell",
            "Rock the egg",
            "Listen for a heartbeat",
          ][i]
        : [
            "Offer a dumpling or drag it to her",
            "Throw or catch the ball",
            "Rub away mud with the sponge",
            p.nap > p.tick ? "End her nap" : "Rest for 90 minutes",
            "Tap or drag medicine to her mouth",
          ][i];
    }
  });
  garden.sync(p, w, h, reset);
  $("exit").hidden = p === real;
}
function wardrobe() {
  $("charmHint").textContent =
    p === real
      ? "Tap a charm to wear it or take it off. Your collection stays with the next generation."
      : "Try on a charm. Discoveries made in this preview won’t change your collection.";
  $("rally").textContent = p.bestRally
    ? "Best rally · " + p.bestRally + (p.bestRally === 1 ? " catch" : " catches")
    : "Catch the ball on its way back to start a rally.";
  $("charms").replaceChildren();
  for (const item of Object.keys(charms) as Charm[]) {
    const found = p.charms?.includes(item);
    const b = document.createElement("button");
    b.disabled = !found;
    b.setAttribute("aria-pressed", String(p.wearing === item));
    const tile = Pixels.make(21, 21);
    tile.at(10, 10, () => paintCharm(tile, item));
    const name = document.createElement("span");
    name.textContent = item;
    b.append(tile.canvas, name);
    if (!found) {
      const clue = document.createElement("small");
      clue.textContent = charms[item];
      name.append(clue);
    } else if (p.wearing === item) b.append("On");
    b.onclick = () => {
      p.wearing = p.wearing === item ? undefined : item;
      render();
      wardrobe();
      group("charms")[Object.keys(charms).indexOf(item)].focus();
    };
    $("charms").append(b);
  }
}
function openTab(i: number) {
  dialog.scrollTop = 0;
  if (i === 0) showGrowth(p);
  if (i === 1) wardrobe();
  dialog.querySelectorAll("section").forEach((el, j) => (el.hidden = j !== i));
  group("tabs").forEach((b, j) => {
    b.className = i === j ? "active" : "";
    b.setAttribute("aria-pressed", String(i === j));
  });
  if (!dialog.open) dialog.showModal();
}
group("tabs").forEach((b, i) => (b.onclick = () => openTab(i)));
$("settings").onclick = () => openTab(p === real ? 0 : 3);
$("weather").onclick = () => openTab(2);
$("prize").onclick = () => {
  garden.dismissPrize();
  $("settings").focus();
  openTab(1);
};
$("age").onclick = () => (p === real ? openTab(0) : endPreview());
$("close").onclick = () => dialog.close();
let previewChanged = false;
function debug(fn: () => void) {
  previewChanged = true;
  if (p === real) p = { ...real };
  fn();
  render(true);
}
function select(id: string, options: string[], fn: (v: string) => void) {
  const el = $(id) as HTMLSelectElement;
  el.innerHTML = ["Choose…", ...options].map((v) => "<option>" + v + "</option>").join("");
  el.onchange = () => {
    if (el.selectedIndex) debug(() => fn(el.value));
    el.selectedIndex = 0;
  };
}
function setStage(v: Stage) {
  p = { ...create(now(), p.generation), charms: p.charms, wearing: p.wearing, bestRally: p.bestRally };
  p.born -= stages[v];
  if (v === "Spirit") p.end = "age";
}
select("stage", Object.keys(stages), (v) => setStage(v as Stage));
function tryForm(form: Stage, messy = false) {
  offset = new Date().setHours(13, 0, 0, 0) - Date.now();
  setStage(form);
  if (messy && !p.end && form !== "Egg") {
    p.mess = true;
    p.Hygiene = 5;
  }
  render(true);
  dialog.close();
  welcome();
}
$("tryForm").onclick = () => tryForm($("tryForm").dataset.form as Stage);
select("climate", Object.keys(remarks), (v) => {
  preview = v as Weather;
});
select("clock", ["08:00", "13:00", "19:00", "23:00"], (v) => {
  const dt = new Date(now()),
    delta = dt.setHours(parseInt(v), 0, 0, 0) - now();
  offset += delta;
  p.tick += delta;
  p.born += delta;
  p.nextMess += delta;
  if (p.nap) p.nap += delta;
});
group("skip").forEach((b, i) => (b.onclick = () => debug(() => (offset += [5 * minute, hour, day][i]))));
group("cases").forEach(
  (b, i) =>
    (b.onclick = () =>
      debug(() => {
        if (stage(p) === "Egg" || p.end) {
          p = create(now());
          p.born -= day;
        }
        if (i === 0) p.Food = 5;
        if (i === 1) {
          p.Hygiene = 5;
          p.mess = true;
        }
        if (i === 2) {
          p.sick = true;
          p.stress = 120;
        }
      })),
);
// A preview link can be opened beside the real garden. Pick up any care
// given in the other tab without swapping out the preview in progress.
function syncSave() {
  const value = localStorage.getItem("fing.v1");
  if (!value || value === saved) return;
  const playing = p === real;
  saved = value;
  real = JSON.parse(value);
  if (playing) {
    p = real;
    render(true);
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === "fing.v1") syncSave();
});
function endPreview() {
  syncSave();
  p = real;
  offset = 0;
  preview = undefined;
  render(true);
  dialog.close();
  welcome();
}
$("exit").onclick = endPreview;
let request = 0;
const report = $("report");
function weather() {
  const id = ++request;
  report.textContent = "Checking weather…";
  const fail = () => {
    if (id !== request) return;
    report.textContent = "Weather unavailable. Check location access or your connection. Using clear skies.";
    live = "Clear";
    temperature = "";
    render();
  };
  if (!navigator.geolocation) return fail();
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      if (id !== request) return;
      try {
        const url =
          "https://api.open-meteo.com/v1/forecast?latitude=" +
          coords.latitude.toFixed(1) +
          "&longitude=" +
          coords.longitude.toFixed(1) +
          "&current=weather_code,temperature_2m";
        const { current } = await (await fetch(url, { signal: AbortSignal.timeout(10000) })).json();
        if (id !== request) return;
        const code = current.weather_code;
        live =
          code >= 95
            ? "Storm"
            : (code >= 71 && code <= 77) || code === 85 || code === 86
              ? "Snow"
              : code >= 51
                ? "Rain"
                : code >= 2
                  ? "Cloudy"
                  : "Clear";
        temperature = " " + Math.round(current.temperature_2m) + "°C";
        localStorage.weather = "on";
        report.textContent = "Local weather on · " + live + temperature;
        render();
      } catch {
        fail();
      }
    },
    fail,
    { timeout: 10000, maximumAge: 1800000 },
  );
}
$("locate").onclick = weather;
$("forget").onclick = () => {
  request++;
  localStorage.removeItem("weather");
  live = "Clear";
  temperature = "";
  report.textContent = "Local weather off";
  render();
};
function refresh() {
  if (localStorage.weather === "on") weather();
}
refresh();
setInterval(refresh, 30 * minute);
function welcome() {
  const h = new Date(now()).getHours();
  if (p.end) return garden.say("I’ll watch over you.");
  if (sleeping(p)) return garden.say("Zzz…", "sleep");
  if (p.sick) return garden.say("Medicine, please…", "sad");
  if (p.Food < 20) return garden.say("My tummy is rumbling!", "sad");
  if (p.mess || p.Hygiene < 25) return garden.say("Bath time?");
  if (p.Energy < 20) return garden.say("Time for a nap?", "sad");
  if (preview && preview !== "Clear") return garden.say(remark(preview));
  garden.say(h < 12 ? "Good morning!" : h < 18 ? "Good afternoon!" : "Good evening!", "calm", 4);
}
// Consume the preview link once. A reload always returns to the saved pet.
function linkedPreview() {
  const [route, form, condition] = location.hash.split("/");
  if (route !== "#preview" || !Object.hasOwn(stages, form)) return false;
  history.replaceState(null, "", location.pathname + location.search);
  tryForm(form as Stage, condition === "messy");
  return true;
}
if (!linkedPreview()) {
  render();
  welcome();
}
window.addEventListener("hashchange", linkedPreview);
dialog.onclose = () => {
  if (previewChanged && p !== real) welcome();
  previewChanged = false;
};
setInterval(render, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    syncSave();
    render();
  }
});
