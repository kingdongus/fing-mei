import { Pixels } from "./pixel.js";
import { day, stage, type Pet } from "./life.js";
import { heart } from "./icons.js";

type Print = { scene: string; caption: string; date: string };
const $ = (id: string) => document.getElementById(id)!;
const key = "fing.postcards.v1";
const album = $("album") as HTMLDialogElement;
const card = $("postcard") as HTMLCanvasElement;

function capture(p: Pet, time: Date): Print {
  const world = $("world") as HTMLCanvasElement;
  const h = Math.round((world.height * $("panel").offsetTop) / world.clientHeight);
  const raw = Pixels.make(world.width, h);
  raw.g.drawImage(world, 0, 0);
  const age = Math.floor((p.tick - p.born) / day) + 1;
  const caption =
    "Gen " + p.generation + "  ·  " + stage(p) + (stage(p) === "Egg" || p.end ? "" : "  ·  Day " + age);
  const date = time.toLocaleDateString("en-GB", { month: "short", day: "numeric", year: "numeric" });
  return { scene: raw.canvas.toDataURL(), caption, date };
}

// Store only the little raster. Compose a print at integer magnification so
// the inscription is crisp without adding large PNGs to the dragon save.
function print(photo: Print, image: HTMLImageElement) {
  const scale = Math.ceil(1080 / image.width);
  const w = image.width * scale,
    h = image.height * scale;
  const border = Math.round(w * 0.025);
  card.width = w + 2 * border;
  card.height = h + border * 2 + Math.round(w * 0.127);
  card.setAttribute("aria-label", "Fing Mei · " + photo.caption + " · " + photo.date);
  const g = new Pixels(card);
  g.box("#fff8e4", 0, 0, card.width, card.height);
  g.g.drawImage(image, border, border, w, h);
  g.g.fillStyle = "#233849";
  g.g.font = w * 0.078 + "px Jersey";
  g.g.fillText("Fing Mei", border, h + border + w * 0.073);
  g.g.font = w * 0.042 + "px Jersey";
  g.g.fillText(photo.caption, border, h + border + w * 0.119);
  g.g.textAlign = "right";
  g.g.fillStyle = "#b65247";
  g.g.fillText(photo.date, w + border - w * 0.14, h + border + w * 0.095);
  const seal = Pixels.make(25, 25);
  seal.box("#dd614e", 0, 0, 25, 25);
  seal.box("#fff0cf", 1, 1, 23, 23);
  seal.box("#dd614e", 2, 2, 21, 21);
  heart(seal, 12, 11);
  g.g.drawImage(seal.canvas, border + w * 0.89, h + border + w * 0.02, w * 0.105, w * 0.105);
}
export function setupAlbum(current: () => { pet: Pet; simulated: boolean; time: Date }) {
  let photos: Print[] = [],
    fresh: Print,
    selected: Print,
    simulated = false;
  const status = $("photoStatus"),
    prints = $("prints");
  const keep = $("keep") as HTMLButtonElement,
    remove = $("remove") as HTMLButtonElement;
  const download = $("download") as HTMLButtonElement;
  const limit = 18;
  function show(photo: Print) {
    selected = photo;
    const saved = photos.includes(photo);
    keep.hidden = saved || simulated;
    keep.disabled = photos.length >= limit;
    remove.hidden = !saved || simulated;
    remove.textContent = "Remove";
    status.textContent = simulated
      ? "Debug preview · Download only"
      : !saved && keep.disabled
        ? "Album full. Remove a postcard to keep this one."
        : saved
          ? "Kept on this browser."
          : "";
    prints.replaceChildren();
    if (photos.length)
      for (const item of [fresh, ...photos.filter((p) => p !== fresh)]) {
        const b = document.createElement("button"),
          img = new Image();
        img.alt = item === fresh ? "This shot" : item.caption + " · " + item.date;
        img.src = item.scene;
        b.append(img);
        b.setAttribute("aria-pressed", String(item === selected));
        b.onclick = () => {
          show(item);
          album.scrollTop = 0;
        };
        prints.append(b);
      }
    download.disabled = true;
    const image = new Image();
    image.src = photo.scene;
    void image.decode().then(() => {
      if (photo !== selected) return;
      print(photo, image);
      download.disabled = false;
    });
  }
  function save(next: Print[], chosen: Print) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      status.textContent = "No room in this browser. Save a PNG instead.";
      return;
    }
    photos = next;
    show(chosen);
  }
  $("camera").onclick = () => {
    const context = current();
    simulated = context.simulated;
    fresh = capture(context.pet, context.time);
    photos = simulated ? [] : JSON.parse(localStorage.getItem(key) ?? "[]");
    show(fresh);
    album.showModal();
    album.scrollTop = 0;
  };
  $("closeAlbum").onclick = () => album.close();
  keep.onclick = () => save([selected, ...photos], selected);
  remove.onclick = () => {
    if (remove.textContent === "Remove") {
      remove.textContent = "Remove now?";
      return;
    }
    save(
      photos.filter((p) => p !== selected),
      fresh,
    );
  };
  download.onclick = () => {
    const link = document.createElement("a");
    link.href = card.toDataURL();
    link.download = "Fing Mei - " + selected.caption + " - " + selected.date + ".png";
    link.click();
  };
}
