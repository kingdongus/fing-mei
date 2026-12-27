import { discover, paintCharm, type Charm } from "./charms.js";
import { care, dirt, sleeping, stage, type Pet, type Stage } from "./life.js";
import {
  DragonSprite,
  pillow,
  catchingPaws,
  longDragon,
  shape,
  dirtPoints,
  type Expression,
  type Weather,
} from "./art.js";
import { Pixels, clamp, distance, type Point } from "./pixel.js";
import { landscape, air, daylight, Koi, waterline, type Layout } from "./scene.js";
import {
  ball as paintBall,
  lantern,
  pinwheel,
  medicine,
  dumpling,
  sponge,
  heart,
  star,
  pearl,
} from "./icons.js";
import { Ball, Bath, HangingLantern, spinDelta, touchesDragon } from "./play.js";
import { Effects, Sounds } from "./effects.js";

const $ = (id: string) => document.getElementById(id)!;
type Toy = "wheel" | "lantern" | "ball" | "koi";
type Touch = "pet" | Toy | "bath" | "ground" | "pearl";
type Gesture = { id: number; kind: Touch; last: Point; start: Point; length: number; held: boolean };
const canvas = $("world") as HTMLCanvasElement;
const field = $("garden"),
  panel = $("panel"),
  bubble = $("bubble"),
  hint = $("hint"),
  wash = $("wash") as HTMLProgressElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const modal = () => document.querySelector("dialog[open]");

export class Garden {
  private pixels = new Pixels(canvas);
  private sprite = new DragonSprite();
  private effects = new Effects();
  private sounds = new Sounds($("sound") as HTMLInputElement);
  private pet!: Pet;
  private form!: Stage;
  private weather: Weather = "Clear";
  private light: ReturnType<typeof daylight> = "day";
  private asleep = false;
  private background!: HTMLCanvasElement;
  private layout!: Layout;
  private scale = 1;
  private header = 0;
  private x = 0;
  private turn = 1;
  private returnHome = 0;
  private breath?: { toy: "wheel" | "lantern"; start: number; from: Point; to: Point };
  private stride = 0;
  private jumping = 0;
  private lift = 0;
  private target = 0;
  private visit?: Toy;
  private nextVisit = 6;
  private visitIndex = 0;
  private wheel!: Point;
  private koi!: Koi;
  private koiPause = 0;
  private koiGift = false;
  private pearl?: Point & { caught: number; until: number };
  private lamp!: HangingLantern;
  private litUntil = 0;
  private spin = 0.35;
  private wind = 0;
  private ball!: Ball;
  private bath?: Bath;
  private food?: { from: Point; start: number; duration: number };
  private snack?: Point;
  private remedy?: Point;
  private dropped?: Point & { vy: number };
  private touch?: Gesture;
  private pointer?: Point;
  private lastInput = -10;
  private gaze = { x: 0, y: 0 };
  private blinkAt = 2;
  private mood: Expression = "calm";
  private moodUntil = 0;
  private effectUntil = 0;
  private effect = "";
  private messageUntil = 0;
  private time = 0;
  private lastFrame = 0;
  private lastZ = 0;
  private lastIdleLine = 0;
  private hintIndex = 0;
  private lastStroke = 0;
  private returns = 0;
  private trayPointer?: number;
  private prize?: { item: Charm; until: number };
  private keyboardScrub = 0;

  constructor(
    private now: () => number,
    private render: () => void,
  ) {
    const resize = new ResizeObserver(() => {
      if (this.form) this.resize();
    });
    resize.observe(canvas);
    resize.observe(panel);
    resize.observe($("age"));
    this.toolbar();
    field.onpointerdown = (e) => this.down(e);
    field.onpointermove = (e) => this.move(e);
    field.onpointerup = (e) => this.up(e);
    field.onpointercancel = field.onlostpointercapture = (e) => {
      if (this.touch?.id !== e.pointerId) return;
      if (this.touch.kind === "ball") this.ball.drop();
      this.touch = undefined;
    };
    field.onpointerleave = () => {
      if (!this.touch) this.pointer = undefined;
    };
    document.addEventListener("pointerdown", () => this.sounds.unlock(), { capture: true });
    window.addEventListener("blur", () => {
      if (this.touch?.kind === "ball" || (this.trayPointer !== undefined && this.ball.state === "held"))
        this.ball.drop();
      this.touch = this.trayPointer = this.snack = this.remedy = this.pointer = undefined;
    });
    document.addEventListener("keydown", (e) => {
      if (modal()) return;
      if (e.key === "Escape" && this.bath) {
        this.cancelBath();
        $("actions").querySelectorAll("button")[2].focus();
      }
      if (e.key === "Enter" || e.key === " ") this.sounds.unlock();
    });
    $("cancel").onclick = () => this.cancelBath();
    // Pointer events are handled spatially. Native button activation keeps
    // all of those targets available to keyboards and assistive devices.
    field.addEventListener(
      "click",
      (e) => {
        if (e.detail !== 0) e.stopImmediatePropagation();
      },
      true,
    );
    $("pet").onclick = () => {
      if (this.bath) return this.scrubKey();
      this.petMe();
      this.award("Blossom");
    };
    $("wheel").onclick = () => this.playToy("wheel");
    $("koi").onclick = () => this.callFish();
    $("pearl").onclick = () => this.catchPearl();
    $("lantern").onclick = () => this.playToy("lantern");
    $("ball").onclick = () => this.play();
    requestAnimationFrame((t) => this.frame(t));
  }
  private get big() {
    return longDragon(this.form);
  }
  private get free() {
    return !this.asleep && !this.pet.end && this.form !== "Egg";
  }
  private get facing() {
    return this.turn < 0 ? -1 : 1;
  }
  private get head() {
    const height = this.asleep ? (this.big ? shape[this.form].head - 26 : 28) : shape[this.form].head;
    return { x: this.x, y: this.layout.floor - height - this.lift };
  }
  private get mouth() {
    return { x: this.x, y: this.head.y + 13 };
  }
  private get center() {
    return this.layout.width / 2 - (this.big ? 24 : 0);
  }
  private get radius() {
    return Math.min(140, this.layout.width / 2 - 13);
  }
  private get catchable() {
    return this.form === "Egg" || (this.free && this.pet.Energy >= 10);
  }
  private get tilt() {
    return Math.round(this.gaze.x * 3);
  }
  private local(q: Point) {
    return { x: (q.x - this.x) * this.facing, y: q.y - this.layout.floor + this.lift };
  }
  private world(q: Point) {
    return { x: this.x + this.facing * q.x, y: q.y + this.layout.floor - this.lift };
  }
  private resetToys() {
    const { width: w, floor } = this.layout,
      c = w / 2,
      r = this.radius;
    this.wheel = { x: c - r + 6, y: floor - 18 };
    this.koi = new Koi(w, waterline(floor));
    this.endChase();
    this.koiPause = 0;
    this.lamp = new HangingLantern({
      x: Math.round(w * 0.104),
      y: Math.round(Math.max(this.header / this.scale + 22, floor * 0.34)),
    });
    this.ball = new Ball({
      left: c - r,
      right: c + r,
      top: Math.max(14, this.header / this.scale + 10),
      bottom: floor,
    });
    this.x = this.target = this.center;
    this.turn = 1;
    this.returnHome = 0;
    this.breath = undefined;
    this.prize = undefined;
    this.touch = this.trayPointer = this.pointer = this.visit = undefined;
    this.gaze = { x: 0, y: 0 };
    this.jumping = this.lift = this.stride = this.wind = this.litUntil = this.returns = 0;
    this.food = this.snack = this.dropped = this.remedy = undefined;
    this.effect = "";
    this.visitIndex = 0;
    this.nextVisit = this.time + 6;
    this.effects.clear();
  }
  private resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      bottom = panel.offsetTop;
    this.header = Math.ceil($("age").getBoundingClientRect().bottom + 6);
    // Reserve the actual badge height plus a line of speech. Leave 24
    // texels below her paws for the toys and another eight above her horns.
    const speech = h <= 520 ? 35 : h <= 700 || w <= 760 ? 45 : 59;
    const headroom = this.header + speech;
    const above = Math.max(shape[this.form].top, 91) + (this.pet.end ? 10 : 0);
    const scale = Math.min(6, w / (this.big ? 169 : 137), Math.max(1, (bottom - headroom) / (above + 32)));
    const width = Math.round(w / scale),
      height = Math.round(h / scale);
    this.scale = w / width;
    const floor = Math.round((bottom * height) / h) - 24;
    if (width === this.layout?.width && height === this.layout?.height && floor === this.layout.floor) return;
    this.layout = { width, height, floor };
    canvas.width = width;
    canvas.height = height;
    this.pixels.g.imageSmoothingEnabled = false;
    this.background = landscape(this.layout, this.weather, this.light);
    this.resetToys();
    this.draw(0);
  }
  sync(p: Pet, weather: Weather, hour: number, reset = false) {
    const s = stage(p),
      asleep = sleeping(p),
      light = daylight(hour);
    const changed = reset || p !== this.pet || s !== this.form;
    const grown = !reset && p === this.pet && s !== this.form && !p.end;
    const hatched = grown && this.form === "Egg";
    const repaint = weather !== this.weather || light !== this.light;
    const napChanged = asleep !== this.asleep;
    this.pet = p;
    this.weather = weather;
    this.light = light;
    this.form = s;
    this.asleep = asleep;
    if (changed || napChanged) {
      this.cancelBath();
      this.moodUntil = this.messageUntil = 0;
      bubble.textContent = "";
      this.resize();
      this.resetToys();
      if (grown) {
        this.effects.add(hatched ? "shell" : "star", this.mouth, 17);
        this.effects.add("petal", this.head, 14);
        this.jump();
        this.say(
          hatched
            ? "Hello, world!"
            : s === "Adult"
              ? "Look at these whiskers!"
              : s === "Elder"
                ? "My mane turned silver!"
                : "I grew a little!",
          "laugh",
          4,
        );
      }
      this.lastIdleLine = this.time;
    }
    if (repaint) this.background = landscape(this.layout, weather, light);
    if (this.bath) this.bathHUD();
    if (
      !this.bath &&
      !this.touch &&
      this.ball.state === "rest" &&
      this.time - this.lastInput > 5 &&
      this.time >= this.messageUntil &&
      this.time - this.lastIdleLine > 18
    ) {
      this.lastIdleLine = this.time;
      const need = this.pet.sick
        ? "Medicine, please…"
        : this.pet.Food < 20
          ? "My tummy is rumbling!"
          : this.pet.mess || this.pet.Hygiene < 25
            ? "Bath time?"
            : this.pet.Energy < 20
              ? "Time for a nap?"
              : this.pet.Joy < 25
                ? "Let’s play!"
                : "";
      if (this.free && need) this.say(need, "sad");
      else if (s === "Egg") {
        const tips = [
          "Toss me the ball?",
          "A little warmth?",
          "Sing to me?",
          "Polish my shell?",
          "I feel a wiggle!",
        ];
        this.say(tips[this.hintIndex++ % tips.length], "wink");
      }
    }
    if (changed || napChanged || repaint) this.draw(0);
  }
  say(text: string, mood: Expression = "calm", seconds = 2.8) {
    bubble.textContent = text;
    this.messageUntil = this.time + seconds;
    this.express(mood, Math.min(seconds, 1.3));
  }
  private express(mood: Expression, seconds: number) {
    this.mood = mood;
    this.moodUntil = this.time + seconds;
  }
  private jump() {
    this.jumping = this.time + 0.48;
  }
  private focus() {
    this.lastInput = this.time;
    this.nextVisit = this.time + 9;
    this.returnHome = this.time + 4;
    this.visit = undefined;
    this.target = this.x;
  }
  private joy(amount: number) {
    if (this.free) this.pet.Joy = Math.min(100, this.pet.Joy + amount);
  }
  dismissPrize() {
    this.prize = undefined;
    $("prize").hidden = true;
  }
  private award(item: Charm) {
    if (this.pet.end || this.asleep || !discover(this.pet, item)) return;
    this.prize = { item, until: this.time + 3.7 };
    this.effects.add("star", this.head, 6);
    this.sounds.play("chime");
    this.render();
  }
  private petMe() {
    this.focus();
    if (!this.free) {
      this.say(this.pet.end ? "Always in your heart." : this.asleep ? "Zzz…" : "Peep!", "love");
      if (this.asleep) this.effects.add("heart", this.head, 2);
    } else {
      this.joy(3);
      this.say(
        ["Love you too!", "Right behind the horns!", "Mmm… more?"][Math.floor(Math.random() * 3)],
        "love",
        2.1,
      );
      this.jump();
    }
    if (!this.asleep) this.effects.add("heart", { x: this.x + 13, y: this.head.y - 14 }, 3);
    this.sounds.play("pop");
    this.render();
  }
  private callFish(auto = false) {
    if (this.koi.jumping) {
      if (!auto) this.award("Bow");
      return;
    }
    if (!auto) this.focus();
    this.effects.add("soap", this.koi.position, 4);
    this.koi.jump();
    this.koiGift = !auto && this.catchable && this.ball.state === "rest";
    if (!auto) this.sounds.play("pop");
    if (this.free) {
      this.express("alert", 0.9);
      if (!auto) this.say("Hi, little fish!", "alert", 1.3);
      this.jump();
    }
  }
  private endChase() {
    this.koiGift = false;
    this.pearl = undefined;
    if (document.activeElement === $("pearl")) $("koi").focus();
    $("pearl").hidden = true;
  }
  private showPearl(caught: number) {
    const side = this.pearl
      ? this.pearl.x < this.layout.width / 2
        ? 1
        : -1
      : this.x <= this.layout.width / 2
        ? 1
        : -1;
    const x = this.layout.width / 2 + side * this.radius * (caught === 2 ? 0.54 : 0.78);
    const y = this.layout.floor - [49, 62, 78][caught];
    this.pearl = { x, y, caught, until: this.time + 18 };
    $("pearl").hidden = false;
    this.targetBox("pearl", this.pearl, 28, 28);
    this.effects.add("soap", this.pearl, 4);
    this.say(["Catch three pearls!", "Two more!", "One more!"][caught], "alert", 2);
  }
  private catchPearl() {
    if (!this.pearl) return;
    this.focus();
    this.effects.add("star", this.pearl, 9);
    this.sounds.play("chime");
    this.jump();
    if (this.pearl.caught < 2) return this.showPearl(this.pearl.caught + 1);
    this.endChase();
    this.effects.add("heart", this.head, 4);
    if (this.free) care(this.pet, 1, this.now());
    this.say("All three!", "laugh", 2);
    this.render();
  }
  private playToy(toy: "wheel" | "lantern", auto = false) {
    if (!auto) this.focus();
    const at = toy === "wheel" ? this.wheel : this.lamp;
    if (!this.asleep && !this.pet.end && !reduced.matches) {
      this.breath = { toy, start: this.time, from: this.mouth, to: at };
      if (toy === "wheel" && Math.abs(this.wind) < 3) this.wind = 5;
      this.express("alert", 0.62);
    } else this.activate(toy, at);
    if (!auto) this.sounds.play("chime");
    if (!this.asleep && !this.pet.end) {
      if (!auto) this.joy(2);
      if (!auto) this.say(toy === "wheel" ? "Whoosh!" : "A little sun!", "alert", 1.8);
      else this.effects.add(toy === "wheel" ? "heart" : "spark", this.head, 3);
    }
    this.render();
  }
  private activate(toy: "wheel" | "lantern", at: Point) {
    if (toy === "wheel") {
      this.wind = this.wind < 0 ? -16 : 16;
      this.effects.add("petal", at, 14);
    } else {
      this.litUntil = this.time + 9;
      this.effects.add("star", at, 11);
    }
    if (!this.asleep && !this.pet.end) {
      this.jump();
      this.express("laugh", 1);
    }
  }
  private catchBall(q: Point, when: number) {
    this.endChase();
    const returning = this.ball.state === "return";
    this.ball.grab(q, when);
    this.sounds.play("pop");
    if (returning) {
      this.returns++;
      this.pet.bestRally = Math.max(this.returns, this.pet.bestRally ?? 0);
      if (this.returns >= 3) this.award("Star");
      this.joy(4);
      this.effects.add("star", this.ball, 8);
      this.say(this.returns === 1 ? "Nice catch!" : this.returns + " in a row!", "laugh", 1.7);
      this.render();
    } else this.say("Flick it or tap again!", "alert", 2);
  }
  private serve() {
    this.ball.toss(this.mouth, 0.68);
    this.messageUntil = 0;
    this.express("focus", 0.65);
    this.sounds.play("throw");
  }
  private play() {
    this.endChase();
    this.focus();
    this.cancelBath();
    if (!this.catchable && this.ball.state !== "return") {
      this.say(this.pet.end ? "Always in your heart." : this.asleep ? "Zzz…" : "A little nap first?", "sad");
      return;
    }
    if (this.ball.state === "caught") return;
    if (this.ball.state === "return" || this.ball.state === "flying") this.catchBall(this.ball, this.time);
    else this.serve();
  }
  private cancelBath() {
    this.bath = undefined;
    if (this.touch?.kind === "bath") this.touch = undefined;
    hint.hidden = true;
    $("actions").querySelectorAll("button")[2]?.removeAttribute("aria-pressed");
    $("pet").setAttribute("aria-label", "Pet Fing Mei");
    for (const id of ["wheel", "ball", "koi", "lantern"]) $(id).removeAttribute("disabled");
    field.style.cursor = "";
  }
  private bathHUD() {
    const bath = this.bath!;
    hint.hidden = false;
    wash.value = bath.progress;
    $("actions").querySelectorAll("button")[2]?.setAttribute("aria-pressed", "true");
    $("tip").textContent = bath.marks.length
      ? "Scrub the muddy spots"
      : this.form === "Egg"
        ? "Rub the shell"
        : "Rub to make bubbles";
  }
  private scrub(a: Point, b: Point) {
    const bath = this.bath!;
    const done = bath.scrub(this.local(a), this.local(b), (q) => {
      this.effects.add("soap", this.world(q));
      this.sounds.play("pop");
      this.express("love", 0.42);
    });
    this.bathHUD();
    if (done) {
      this.cancelBath();
      this.effects.add("star", this.head, 12);
      const muddy = dirt(this.pet) > 0;
      this.perform(2);
      if (muddy) this.award("Pearl");
    }
  }
  private scrubKey() {
    const bath = this.bath!;
    const q = dirtPoints(this.form)[bath.marks[0]] ?? { x: 0, y: -16 };
    const dx = ++this.keyboardScrub % 2 ? 12 : -12;
    this.pointer = this.world({ x: q.x + dx, y: q.y });
    this.scrub(this.world({ x: q.x - dx, y: q.y }), this.pointer);
  }
  action(i: number, keyboard: boolean) {
    this.endChase();
    this.focus();
    if (i === 2 && !this.asleep && !this.pet.end) {
      if (this.bath) {
        this.cancelBath();
        return;
      }
      // Put away a live throw so it cannot resume or score after a bath.
      if (this.ball.state !== "rest") this.ball = new Ball(this.ball.bounds);
      this.returns = 0;
      this.bath = new Bath(this.form, dirt(this.pet));
      $("pet").setAttribute("aria-label", this.form === "Egg" ? "Polish the shell" : "Scrub Fing Mei");
      for (const id of ["wheel", "ball", "koi", "lantern"]) $(id).setAttribute("disabled", "");
      this.bathHUD();
      bubble.textContent = "";
      this.pointer = undefined;
      if (keyboard) {
        $("pet").focus();
        this.say("Press Enter to scrub.", "calm", 3);
      }
      return;
    }
    this.cancelBath();
    if (i === 1 && this.free) return this.play();
    if (i === 0 && this.free && this.pet.Food < 98) {
      if (!this.food) {
        this.feedFrom(this.position($("actions").querySelector("button")!), 0.65);
        this.sounds.play("throw");
      }
      return;
    }
    this.perform(i);
  }
  private perform(i: number) {
    const egg = this.form === "Egg",
      sick = this.pet.sick;
    const result = care(this.pet, i, this.now());
    this.render();
    if (egg && this.form !== "Egg") {
      this.sounds.play("chime");
      return;
    }
    if (this.asleep) {
      this.say(result, "sleep");
      return;
    }
    if (egg) {
      this.effect = ["warm", "sing", "clean", "rock", "check"][i];
      this.effectUntil = this.time + 1.9;
      if (i === 1) this.effects.add("note", { x: this.head.x + 16, y: this.head.y }, 6);
      if (i === 4) this.effects.add("heart", this.head, 2);
    }
    if (!egg && i === 4 && sick) {
      this.effects.add("heal", this.mouth, 10);
      this.effect = "heal";
      this.effectUntil = this.time + 1.15;
    }
    this.say(result, egg && i === 1 ? "sing" : i === 2 ? "laugh" : i === 0 && !egg ? "chew" : "wink");
    if (i === 2 || (i === 4 && sick)) this.jump();
    this.sounds.play("chime");
  }
  // A tap uses the assisted action. Dragging directly out of the tray
  // transfers the same item to the pointer without a second click.
  private toolbar() {
    const tray = $("actions");
    let suppress = false;
    tray.addEventListener(
      "click",
      (e) => {
        if (suppress && e.detail > 0) {
          e.stopImmediatePropagation();
          suppress = false;
        }
      },
      true,
    );
    tray.onpointerdown = (e) => {
      suppress = false;
      const button = (e.target as Element).closest("button");
      if (
        !button ||
        !e.isPrimary ||
        this.touch ||
        this.trayPointer !== undefined ||
        e.button !== 0 ||
        this.pet.end ||
        this.asleep
      )
        return;
      const i = Array.from(tray.children).indexOf(button);
      if (
        i === 3 ||
        (i !== 2 && !this.free) ||
        (i === 1 && !this.catchable) ||
        (i === 0 && (this.food || this.pet.Food >= 98))
      )
        return;
      const start = this.point(e.clientX, e.clientY);
      let last = start;
      this.trayPointer = e.pointerId;
      button.setPointerCapture(e.pointerId);
      const drag = (event: PointerEvent) => {
        if (event.pointerId !== e.pointerId || this.trayPointer !== e.pointerId) return;
        const q = this.point(event.clientX, event.clientY);
        if (!suppress) {
          if (distance(q, start) * this.scale < 7) return;
          suppress = true;
          this.endChase();
          this.focus();
          if (i !== 2) this.cancelBath();
          if (i === 2 && !this.bath) this.action(2, false);
          if (i === 1) this.catchBall(start, e.timeStamp / 1000);
        }
        this.pointer = q;
        if (i === 0) {
          this.snack = q;
          this.express("alert", 0.4);
        }
        if (i === 1) this.ball.drag(q, event.timeStamp / 1000);
        if (i === 2 && this.bath) this.scrub(last, q);
        if (i === 4) {
          this.remedy = q;
          if (distance(q, this.mouth) < 28) this.express("alert", 0.3);
        }
        last = q;
      };
      button.onpointermove = drag;
      button.onlostpointercapture =
        button.onpointercancel =
        button.onpointerup =
          (event) => {
            if (event.pointerId !== e.pointerId || this.trayPointer !== e.pointerId) return;
            button.onpointermove =
              button.onpointerup =
              button.onpointercancel =
              button.onlostpointercapture =
                null;
            if (event.type === "pointerup") drag(event);
            this.trayPointer = undefined;
            if (!suppress) return;
            if (i === 0 && this.snack) {
              this.snack = undefined;
              if (event.type === "pointerup" && last.y < this.layout.floor + 17) {
                if (touchesDragon(this.form, this.local(last), 9)) this.feedFrom(last, 0.19);
                else {
                  this.target = this.bound(last.x);
                  this.dropped = { x: this.target, y: Math.min(last.y, this.layout.floor - 6), vy: 0 };
                }
              }
            }
            if (i === 1) {
              if (event.type === "pointerup") this.ball.release(last, event.timeStamp / 1000);
              else this.ball.drop();
            }
            if (i === 4) {
              this.remedy = undefined;
              if (event.type === "pointerup") {
                if (distance(last, this.mouth) < 28) this.perform(4);
                else this.say("Over here!", "alert", 1.4);
              }
            }
            if (event.pointerType !== "mouse") this.pointer = undefined;
          };
    };
  }
  private feedFrom(from: Point, duration: number) {
    this.food = { from, start: this.time, duration };
    this.dropped = undefined;
    this.express("alert", duration);
  }
  private mealPosition() {
    const food = this.food!;
    const f = clamp((this.time - food.start) / food.duration, 0, 1),
      a = food.from,
      q = this.mouth;
    return {
      x: a.x + (q.x - a.x) * f,
      y: a.y + (q.y - a.y) * f - Math.sin(f * Math.PI) * food.duration * 72,
    };
  }
  private point(x: number, y: number) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((x - r.left) * this.layout.width) / r.width,
      y: ((y - r.top) * this.layout.height) / r.height,
    };
  }
  private position(el: Element) {
    const r = el.getBoundingClientRect();
    return this.point(r.left + r.width / 2, r.top + r.height / 2);
  }
  private hit(q: Point): Touch {
    if (this.bath) return "bath";
    const pad = Math.max(14, 24 / this.scale);
    if (this.pearl && distance(q, this.pearl) < pad) return "pearl";
    if (distance(q, this.ball) < pad && this.ball.state !== "caught") return "ball";
    if (distance(q, this.lamp) < pad + 4) return "lantern";
    if (distance(q, this.wheel) < pad + 2) return "wheel";
    if (this.koi.jumping && distance(q, this.koi.position) < pad) return "koi";
    if (touchesDragon(this.form, this.local(q), 4)) return "pet";
    if (distance(q, this.koi.position) < pad || Math.abs(q.y - this.koi.y) < 10) return "koi";
    return "ground";
  }
  private down(e: PointerEvent) {
    if (this.touch || !e.isPrimary || this.trayPointer !== undefined || e.button !== 0) return;
    const q = this.point(e.clientX, e.clientY);
    this.pointer = q;
    this.focus();
    const kind = this.hit(q);
    if (kind !== "pearl" && kind !== "koi") this.endChase();
    this.touch = { id: e.pointerId, kind, start: q, last: q, length: 0, held: this.ball.state === "held" };
    field.setPointerCapture(e.pointerId);
    if (kind === "ball") {
      if (!this.catchable && this.ball.state !== "return") {
        this.touch = undefined;
        this.play();
        return;
      }
      this.catchBall(q, e.timeStamp / 1000);
    }
    if (kind === "pet" && this.free) this.express("love", 0.4);
  }
  private move(e: PointerEvent) {
    const t = this.touch;
    if (t && t.id !== e.pointerId) return;
    const q = this.point(e.clientX, e.clientY);
    this.pointer = q;
    this.lastInput = this.time;
    const kind = t?.kind ?? this.hit(q);
    field.style.cursor =
      kind === "bath"
        ? "none"
        : kind === "ball"
          ? t
            ? "grabbing"
            : "grab"
          : kind === "ground"
            ? "default"
            : "pointer";
    if (!t && this.visit && kind === "pet") this.focus();
    if (!t && kind === "koi" && !reduced.matches) this.koi.swim(q.x);
    if (!t) return;
    t.length += distance(q, t.last);
    if (t.kind === "wheel") {
      const delta = spinDelta(this.wheel, t.last, q);
      this.spin += delta;
      if (Math.abs(delta) > 0.045) this.wind = clamp(delta * 38, -20, 20);
    }
    if (t.kind === "lantern") this.lamp.pull(q.x - t.start.x);
    if (t.kind === "ball") this.ball.drag(q, e.timeStamp / 1000);
    if (t.kind === "bath" && this.bath) this.scrub(t.last, q);
    if (
      t.kind === "pet" &&
      this.free &&
      touchesDragon(this.form, this.local(q), 3) &&
      this.time - this.lastStroke > 0.18
    ) {
      this.effects.add("heart", q);
      this.sounds.play("pop");
      this.express("love", 0.65);
      this.lastStroke = this.time;
    }
    t.last = q;
  }
  private up(e: PointerEvent) {
    const t = this.touch;
    if (t?.id !== e.pointerId) return;
    const q = this.point(e.clientX, e.clientY);
    this.touch = undefined;
    if (e.pointerType !== "mouse") this.pointer = undefined;
    if (t.kind === "bath") {
      if (this.bath) this.scrub(t.last, q);
      return;
    }
    if (t.kind === "ball") {
      this.ball.release(q, e.timeStamp / 1000);
      if (this.ball.dragged) {
        this.sounds.play("throw");
        this.messageUntil = 0;
      } else if (t.held) this.serve();
      field.style.cursor = "grab";
      return;
    }
    if (t.kind === "pearl") return this.catchPearl();
    if (t.kind === "pet") {
      this.petMe();
      if (t.length > 26 && distance(q, this.head) < 29) this.award("Blossom");
      return;
    }
    if (t.kind === "koi") {
      if (!this.koi.jumping && distance(q, this.koi.position) > 18 && !reduced.matches) {
        this.koi.call(q.x);
        this.effects.add("soap", { x: q.x, y: this.koi.y }, 3);
      } else if (!this.koi.jumping || distance(q, this.koi.position) < 22) this.callFish();
      return;
    }
    if (t.kind === "wheel" || t.kind === "lantern") {
      this.playToy(t.kind);
      return;
    }
    if (this.ball.state === "held") {
      this.serve();
      return;
    }
    if (this.free && q.y > this.layout.floor - 28) {
      this.pointer = undefined;
      this.target = this.bound(q.x);
      this.effects.add("star", { x: this.target, y: this.layout.floor }, 2);
    }
  }
  private bound(x: number) {
    const { width: w } = this.layout,
      c = w / 2;
    const span = Math.min(this.radius - 17, c - (this.big ? 51 : 31));
    return clamp(x, c - span, this.big ? c + span : Math.min(c + span, w - shape[this.form].right - 3));
  }
  private get roaming() {
    return (
      this.free &&
      !this.bath &&
      !this.pearl &&
      !this.touch &&
      !this.food &&
      !this.snack &&
      !this.dropped &&
      this.trayPointer === undefined &&
      this.ball.state === "rest" &&
      !reduced.matches
    );
  }
  private toyPosition(toy: Toy) {
    switch (toy) {
      case "wheel":
        return this.wheel;
      case "ball":
        return this.ball;
      case "lantern":
        return this.lamp;
      case "koi":
        return this.koi.position;
    }
  }
  private attention() {
    if (this.bath) return this.pointer;
    if (this.touch) return this.touch.last;
    if (this.remedy) return this.remedy;
    if (this.food) return this.mealPosition();
    if (this.snack || this.dropped) return this.snack ?? this.dropped;
    if (this.ball.state !== "rest") return this.ball;
    if (this.breath) return this.breath.to;
    if (this.koi.jumping) return this.koi.position;
    if (this.pearl) return this.pearl;
    if (this.visit) return this.toyPosition(this.visit);
    if (this.time - this.lastInput < 3) return this.pointer;
  }
  private idle() {
    if (this.pearl) {
      if (this.time > this.pearl.until && document.activeElement !== $("pearl")) this.endChase();
      else return;
    }
    if (
      this.form === "Egg" &&
      !reduced.matches &&
      !this.touch &&
      !this.bath &&
      this.ball.state === "rest" &&
      this.time > this.nextVisit &&
      this.time - this.lastInput > 4
    ) {
      this.playToy(this.visitIndex++ % 2 ? "lantern" : "wheel", true);
      this.nextVisit = this.time + 23;
    }
    if (!this.roaming) return;
    const b = this.ball;
    if (
      !this.visit &&
      !this.pet.sick &&
      this.pet.Energy >= 10 &&
      this.time >= this.nextVisit &&
      this.time - this.lastInput > 4
    ) {
      const toys = ["wheel", "ball", "lantern", "koi"] as const;
      // Show each toy once, then mix up her choices without repeating the last visit.
      this.visitIndex += this.visitIndex < toys.length ? 1 : 1 + Math.floor(Math.random() * 3);
      this.visit = toys[(this.visitIndex - 1) % toys.length];
      const q = this.toyPosition(this.visit);
      const gap = this.visit === "lantern" ? 55 : this.visit === "wheel" ? 40 : 23;
      this.target = this.bound(q.x + (q.x < this.layout.width / 2 ? gap : -gap));
    }
    if (this.visit && Math.abs(this.x - this.target) < 1) {
      if (this.visit === "ball" && this.catchable) {
        this.jump();
        b.toss({ x: this.layout.width - this.x, y: this.layout.floor }, 1, true);
        this.express("laugh", 1);
        this.effects.add("dust", b, 4);
      } else if (this.visit === "koi") this.callFish(true);
      else if (this.visit !== "ball") this.playToy(this.visit, true);
      this.visit = undefined;
      this.nextVisit = this.time + 9 + Math.random() * 5;
      this.returnHome = this.time + 2.6;
    } else if (
      !this.visit &&
      this.returnHome &&
      this.time >= this.returnHome &&
      this.time - this.lastInput > 2
    ) {
      this.target = this.center;
      this.returnHome = 0;
    }
  }
  private step(dt: number) {
    this.time += dt;
    const b = this.ball,
      h = this.head;
    if (
      b.state === "held" &&
      !this.touch &&
      this.trayPointer === undefined &&
      this.time - this.lastInput > 12
    )
      b.drop();
    if (this.messageUntil <= this.time && bubble.textContent) bubble.textContent = "";
    if (this.touch?.kind !== "lantern") {
      if (reduced.matches) this.lamp.pull(0);
      else this.lamp.step(dt);
    }
    if (this.touch?.kind !== "wheel") this.spin += dt * (this.wind + (reduced.matches ? 0 : 0.18));
    this.wind *= Math.exp(-1.22 * dt);
    if (this.asleep && !reduced.matches && this.time - this.lastZ > 1.3) {
      this.effects.add("sleep", { x: h.x + 22, y: h.y - 12 });
      this.lastZ = this.time;
    }
    if (this.dropped && !this.bath) {
      const snack = this.dropped;
      const floor = this.layout.floor - 6;
      snack.vy += 380 * dt;
      snack.y = Math.min(floor, snack.y + snack.vy * dt);
      this.target = snack.x;
      if (Math.abs(this.x - this.target) < 2 && snack.y === floor) this.feedFrom(snack, 0.37);
    }
    if (this.food && this.time - this.food.start >= this.food.duration) {
      this.food = undefined;
      this.perform(0);
      this.effects.add("crumb", this.mouth, 15);
      this.sounds.play("bite");
    }
    if (this.breath && this.time - this.breath.start > 0.62) {
      this.activate(this.breath.toy, this.breath.to);
      this.breath = undefined;
    }
    if (this.visit === "koi") this.koiPause = this.time + 0.2;
    if (this.koi.jumping || (!reduced.matches && this.time >= this.koiPause)) {
      const event = this.koi.step(dt);
      if (event === "splash") {
        this.effects.add("soap", this.koi.position, 5);
        if (this.koiGift && !this.pearl && !this.bath && this.ball.state === "rest") this.showPearl(0);
        this.koiGift = false;
      }
      if (event === "called") this.callFish();
    }
    this.idle();
    this.walk(dt);
    this.look(dt);
    if (!this.bath && !this.asleep) this.advanceBall(dt);
  }
  private walk(dt: number) {
    const pointer = this.pointer;
    const b = this.ball;
    const chasing =
      this.free && this.catchable && !this.bath && !reduced.matches && b.state === "flying" && b.dragged;
    if (chasing) {
      const aim = b.intercept(this.mouth);
      this.target = aim === undefined ? this.x : this.bound(aim);
      if (Math.abs(b.x - this.x) < 35 && b.y < this.head.y - 24 && b.vy > 0 && this.jumping < this.time)
        this.jump();
    }
    if (
      this.roaming &&
      !this.visit &&
      pointer &&
      this.time - this.lastInput < 1 &&
      pointer.y > this.header / this.scale &&
      this.hit(pointer) === "ground" &&
      Math.abs(pointer.x - this.x) > 39
    ) {
      this.target = this.bound(pointer.x - Math.sign(pointer.x - this.x) * 22);
      this.returnHome = this.time + 4;
    }
    const d = this.target - this.x;
    const walking = this.free && !this.bath && Math.abs(d) > 0.5;
    if (walking) {
      const step = dt * (chasing ? 62 : 37);
      this.x += clamp(d, -step, step);
      this.stride = Math.sin(this.time * 13) * 3;
    } else this.stride = 0;
    if (this.big) {
      const side = this.x > this.layout.width / 2 ? -1 : 1;
      const speed = dt * 3.1;
      this.turn = this.bath || reduced.matches ? side : this.turn + clamp(side - this.turn, -speed, speed);
    }
    this.lift = reduced.matches
      ? 0
      : this.jumping > this.time
        ? Math.sin(((this.jumping - this.time) * Math.PI) / 0.48) * 8
        : walking
          ? Math.abs(this.stride) * 0.6
          : 0;
  }
  private look(dt: number) {
    const h = this.head,
      watching = this.attention();
    const aim = watching
      ? { x: clamp((watching.x - h.x) / 36, -1, 1), y: clamp((watching.y - h.y) / 32, -1, 1) }
      : { x: 0, y: 0 };
    this.gaze.x += (aim.x - this.gaze.x) * Math.min(1, dt * 13);
    this.gaze.y += (aim.y - this.gaze.y) * Math.min(1, dt * 13);
    if (this.blinkAt + 0.12 < this.time) this.blinkAt = this.time + 2.4 + Math.random() * 3;
  }
  private advanceBall(dt: number) {
    const b = this.ball;
    const returning = b.state === "return";
    const event = b.step(dt, this.mouth, this.catchable);
    if (returning && b.state !== "return") this.returns = 0;
    if (event === "catch") {
      this.target = this.x;
      this.effects.add("star", this.mouth, 6);
      this.sounds.play("pop");
      if (this.form !== "Egg") care(this.pet, 1, this.now());
      this.say("Got it!", "laugh", 0.58);
      this.render();
    } else if (event === "throw") {
      this.say("Catch!", "alert", 1.3);
      this.sounds.play("throw");
      this.jump();
    } else if (event === "bounce") {
      this.effects.add("dust", b, 3);
      if (this.time - this.lastInput < 6) this.sounds.play("bounce");
      if (b.state === "flying") this.target = this.x;
    }
  }
  private targetBox(id: string, q: Point, w: number, h: number) {
    const el = $(id);
    const key = [Math.round(q.x), Math.round(q.y), w, h, this.layout.width, this.layout.height].join(",");
    if (el.dataset.at === key) return;
    el.dataset.at = key;
    el.style.left = (q.x * 100) / this.layout.width + "%";
    el.style.top = (q.y * 100) / this.layout.height + "%";
    el.style.width = (w * 100) / this.layout.width + "%";
    el.style.height = (h * 100) / this.layout.height + "%";
  }
  private draw(dt: number) {
    const g = this.pixels,
      t = this.time,
      s = this.form,
      b = this.ball;
    const l = this.layout,
      { floor, width: w } = l;
    g.g.drawImage(this.background, 0, 0);
    air(g, l, reduced.matches ? 0 : t, this.light === "night", this.weather);
    if (!this.koi.jumping) this.koi.draw(g);
    lantern(
      g,
      this.lamp.x,
      this.lamp.y,
      reduced.matches ? 0 : t,
      this.litUntil > t || this.light === "night",
      this.lamp.rest.x,
    );
    g.oval("#a0674859", this.wheel.x, floor + 5, 10, 2);
    g.at(this.wheel.x, this.wheel.y, () => pinwheel(g, this.spin));
    if (!this.pet.end)
      g.oval(
        "#97533355",
        this.x + (this.big ? 30 * this.turn : 3),
        floor + 1,
        this.big ? 22 + 33 * Math.abs(this.turn) : 23,
        5,
      );
    if (this.asleep) g.at(this.x, floor, () => pillow(g, this.big));
    const effect = this.effectUntil > t ? this.effect : "";
    if (effect === "warm") for (let i = 4; i > 0; i--) g.oval("#ff9d352e", this.x, this.head.y, 24 + i * 4);
    const mood: Expression = this.asleep
      ? "sleep"
      : this.moodUntil > t
        ? this.mood
        : this.pet.sick || this.pet.Food < 12
          ? "sad"
          : b.state === "flying"
            ? "focus"
            : "calm";
    const wave = reduced.matches ? 0 : t;
    const dx = effect === "rock" ? Math.sin(t * 9) * 6 : 0;
    if (this.pet.end) g.g.globalAlpha = 0.68;
    const hover = this.pet.end ? 6 + Math.sin(wave * 2) * 4 : 0;
    g.at(
      this.x + dx,
      floor - this.lift - hover,
      () =>
        this.sprite.paint(g, {
          stage: s,
          charm: this.pet.wearing,
          time: wave,
          turn: Math.abs(this.turn),
          weather: this.weather,
          expression: mood,
          blink: t > this.blinkAt,
          sick: this.pet.sick && !this.pet.end,
          gaze: { x: this.gaze.x * this.facing, y: this.gaze.y },
          tilt: this.tilt * this.facing,
          reach: b.state === "caught" ? 1 : 0,
          stride: this.stride,
          spots: this.bath?.marks ?? Array.from({ length: dirt(this.pet) }, (_, i) => i),
        }),
      this.facing < 0,
    );
    g.g.globalAlpha = 1;
    if (this.koi.jumping) this.koi.draw(g);
    if (this.pet.end) {
      const y = this.head.y - hover - 39;
      g.oval("#ffec9336", this.x, y, 17, 5);
      g.at(this.x, y, () =>
        g.pair(() => {
          g.line("#ffde6e", [0, -2, 9, -2, 15, 0, 11, 3, 0, 3], 2);
          g.line("#ffffe4", [0, -3, 10, -3, 15, -1, 11, 2, 0, 2]);
        }),
      );
      for (let i = 0; i < 8; i++) {
        const x = this.x + Math.sin(wave + i * 2.7) * 44;
        const a = this.head.y + 40 - ((i * 16 + wave * 11) % 96);
        star(g, "#fff5b4", x, a, 2);
      }
    }
    if (this.remedy) g.at(this.remedy.x, this.remedy.y, () => medicine(g));
    else if (effect === "heal") {
      const f = (this.effectUntil - t) / 1.15;
      const x = this.x + (this.x < l.width / 2 ? -1 : 1) * 27 * f;
      const y = this.mouth.y + Math.cos(f * Math.PI * 2) * 4;
      g.at(x, y, () => medicine(g));
    }
    if (effect === "check") heart(g, this.x, floor - 8);
    if (effect === "warm")
      for (let i = 0; i < 6; i++)
        star(g, "#fffaa5", this.x + Math.sin(t + i) * 28, this.head.y + Math.cos(t + i) * 24, 3);
    if (this.breath) {
      const { toy, start, from, to } = this.breath;
      const fire = toy === "lantern";
      for (let i = 8; i >= 0; i--) {
        const k = (t - start) / 0.62 - i * 0.046;
        if (k < 0) continue;
        const x = from.x + (to.x - from.x) * k + Math.sin(k * Math.PI) * (fire ? -16 : 0);
        const y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * (fire ? 0 : 9);
        const r = 4 - i * 0.38;
        if (fire) {
          g.oval("#ff7041", x, y, r);
          g.oval("#ffd344", x, y, r - 1);
          if (i < 3) star(g, "#fff9bf", x, y, 2);
        } else {
          g.box("#fffde6", x, y + Math.sin(k * 14) * 3, 2, 2);
          g.box("#9efffd", x + 3, y - Math.sin(k * 14) * 3, 2, 2);
        }
      }
    }
    const meal = this.food ? this.mealPosition() : (this.snack ?? this.dropped);
    if (meal) g.at(meal.x, meal.y, () => dumpling(g));
    if (!this.bath) {
      g.oval("#8d513858", b.x, floor + 9, b.y < floor - 18 ? 5 : 9, 2);
      const speed = Math.hypot(b.vx, b.vy);
      if (!reduced.matches && speed > 85 && (b.state === "return" || b.state === "flying")) {
        const dx = b.vx / speed,
          dy = b.vy / speed;
        for (const side of [-4, 0, 4]) {
          const x = b.x - dx * 11 - dy * side;
          const y = b.y - dy * 11 + dx * side;
          const length = Math.min(12, speed / 15) - Math.abs(side);
          g.line("#fffce1da", [x, y, x - dx * length, y - dy * length], side ? 1 : 2);
        }
      }
      if (b.state === "held") {
        g.oval("#fff8cf", b.x, b.y, 11);
        star(g, "#fffdf2", b.x + 10, b.y - 8, 3);
      }
      g.at(b.x, b.y, () => {
        paintBall(g, b.spin);
        if (b.state === "caught") catchingPaws(g, this.big);
      });
    }
    if (this.pearl) {
      const { x, y, caught } = this.pearl;
      g.at(x, y + Math.sin(wave * 3) * 2, () => pearl(g, wave, caught));
    }
    this.effects.draw(g, dt);
    if (this.bath) {
      const q = this.pointer ?? { x: this.x + 26, y: floor - 10 };
      g.at(clamp(q.x, 12, w - 12), clamp(q.y, 10, l.height - 10), () => sponge(g));
    }
    if (bubble.textContent) {
      const px = (this.x / this.layout.width) * canvas.clientWidth;
      const half = bubble.offsetWidth / 2 + 9;
      const y = this.asleep
        ? this.head.y - (this.big ? 49 : 37)
        : floor - shape[s].top - 8 - (this.pet.end ? 10 : 0);
      const top = Math.max(this.header + bubble.offsetHeight, (y * canvas.clientHeight) / l.height);
      const nearLamp =
        top > (this.lamp.y - 17) * this.scale && top - bubble.offsetHeight < (this.lamp.y + 22) * this.scale;
      const gap = nearLamp ? (this.lamp.x + 14) * this.scale : 0;
      const left = clamp(px, Math.min(gap + half, canvas.clientWidth - half), canvas.clientWidth - half);
      bubble.style.left = left + "px";
      const tail = clamp(px - left, 18 - half, half - 18);
      bubble.style.setProperty("--tail", "calc(50% + " + tail + "px)");
      bubble.style.top = top + "px";
    }
    const prize = $("prize");
    if (this.prize && (this.prize.until > t || document.activeElement === prize)) {
      if (prize.hidden || prize.dataset.item !== this.prize.item) {
        prize.dataset.item = this.prize.item;
        prize.hidden = false;
        const tile = Pixels.make(21, 21);
        tile.at(10, 10, () => paintCharm(tile, this.prize!.item));
        prize.replaceChildren(tile.canvas, "New charm · " + this.prize.item);
      }
    } else prize.hidden = true;
    this.targetBox("pet", this.head, 48, 38);
    this.targetBox("koi", this.koi.position, 24, 16);
    this.targetBox("wheel", this.wheel, 29, 30);
    this.targetBox("ball", b, 24, 24);
    this.targetBox("lantern", this.lamp, 22, 32);
  }
  private frame(ms: number) {
    const dt = Math.min(0.08, (ms - this.lastFrame) / 1000);
    const moving =
      this.touch ||
      this.trayPointer !== undefined ||
      (this.ball.state !== "rest" && this.ball.state !== "held");
    const lively =
      this.time - this.lastInput < 2 ||
      this.stride ||
      this.koi.jumping ||
      Math.abs(this.wind) > 1 ||
      this.breath;
    if (modal() || document.hidden) this.lastFrame = ms;
    else if (moving || dt >= (lively ? 1 / 32 : 1 / 18)) {
      this.lastFrame = ms;
      this.step(dt);
      this.draw(dt);
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}
