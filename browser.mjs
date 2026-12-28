import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";

const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].find(existsSync);

test("the garden in Chromium", { timeout: 90000 }, async (t) => {
  const server = spawn("python3", ["-u", "-m", "http.server", "0", "--bind", "127.0.0.1"]);
  t.after(() => server.kill());
  const [line] = await once(server.stdout, "data");
  const port = line.toString().match(/port (\d+)/)[1];
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const url = "http://127.0.0.1:" + port;
  const errors = [];
  async function visit(t, mobile = false) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1190, height: 800 },
      timezoneId: "UTC",
      hasTouch: mobile,
      isMobile: mobile,
    });
    t.after(() => context.close());
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.install({ time: new Date("2026-03-01T10:00:00Z") });
    await page.clock.pauseAt(new Date("2026-03-01T10:00:02Z"));
    await page.goto(url);
    await page.waitForSelector("#age strong");
    await page.clock.runFor(90);
    return page;
  }
  const save = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("fing.v1")));
  const action = (page, name) => page.locator("#actions").getByRole("button", { name, exact: true }).click();
  const meter = (page, label) => page.getByRole("progressbar", { name: label }).evaluate((el) => el.value);
  const point = async (page, selector) => {
    const box = await page.locator(selector).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, unit: box.width / 48 };
  };
  const debug = async (page, stage, condition) => {
    await page.click("#settings");
    await page.getByText("Debug", { exact: true }).click();
    if (stage) await page.selectOption("#stage", stage);
    if (condition) await page.locator("#cases").getByText(condition).click();
    await page.click("#close");
    await page.clock.runFor(100);
  };
  await t.test(
    "gallery and linked previews allow play without aging or overwriting the real pet",
    async (t) => {
      const page = await visit(t, true);
      const original = await save(page);
      await page.click("#age");
      for (let i = 0; i < 4; i++) await page.click("#older");
      await page.click("#tryForm");
      assert.equal(await page.innerText("#detail strong"), "Adult");
      await action(page, "Play");
      await page.clock.runFor(760);
      assert.ok((await meter(page, "Energy")) < original.Energy);
      await page.click("#age");
      assert.equal(await page.innerText("#detail strong"), "Egg");
      await page.goto(url + "/#preview/Adult/messy");
      await page.waitForFunction(
        () => document.querySelector("#detail strong").textContent === "Adult",
        null,
        { polling: 100 },
      );
      assert.ok((await meter(page, "Hygiene")) < original.Hygiene);
      await page.reload();
      assert.equal(await page.innerText("#detail strong"), "Egg");
      assert.deepEqual(await save(page), original);
    },
  );
  await t.test("leaving a second-tab preview keeps care given in the original garden", async (t) => {
    const page = await visit(t);
    const preview = await page.context().newPage();
    await preview.goto(url + "/#preview/Adult/messy");
    const before = await save(page);
    await action(page, "Warm");
    const warmed = await save(page);
    assert.ok(warmed.born < before.born);
    assert.equal(await preview.innerText("#detail strong"), "Adult");
    await preview.click("#age");
    assert.equal(await preview.innerText("#detail strong"), "Egg");
    assert.deepEqual(await save(page), warmed);
  });
  await t.test("the egg can play catch without changing the hatch time", async (t) => {
    const page = await visit(t, true);
    const before = await save(page);
    const egg = await point(page, "#pet");
    const ball = await point(page, "#ball");
    await page.touchscreen.tap(ball.x, ball.y);
    await page.touchscreen.tap(ball.x, ball.y);
    await page.clock.runFor(670);
    assert.ok(Math.abs((await point(page, "#ball")).x - egg.x) < 3 * egg.unit);
    await page.clock.runFor(800);
    const returning = await point(page, "#ball");
    await page.touchscreen.tap(returning.x, returning.y);
    await page.clock.runFor(300);
    const after = await save(page);
    assert.deepEqual(await point(page, "#ball"), returning);
    assert.equal(after.born, before.born);
    assert.ok(after.bestRally > (before.bestRally ?? 0));
    await page.reload();
    await page.click("#settings");
    await page.getByText("Charms", { exact: true }).click();
    assert.match(await page.innerText("#rally"), /Best rally/);
  });
  await t.test("egg care, a hand-fed meal, nap and reload through the real save", async (t) => {
    const page = await visit(t);
    for (const name of ["Warm", "Sing", "Rock", "Warm", "Sing"]) await action(page, name);
    await page.clock.runFor(1000);
    const before = await save(page);
    const q = await point(page, "#pet"),
      feed = await point(page, "#actions button:first-child");
    await page.mouse.move(feed.x, feed.y);
    await page.mouse.down();
    await page.mouse.move(q.x, q.y + 10 * q.unit, { steps: 10 });
    await page.mouse.up();
    await page.clock.runFor(800);
    assert.ok((await save(page)).Food > before.Food);
    await action(page, "Nap");
    await page.reload();
    await action(page, "Wake");
    assert.equal((await save(page)).nap, 0);
    assert.ok((await save(page)).Food > before.Food);
  });
  await t.test("flick, return, click to hold, then serve again without a second care award", async (t) => {
    const page = await visit(t);
    await debug(page, "Adult");
    const q = await point(page, "#pet"),
      b = await point(page, "#ball");
    const energy = await meter(page, "Energy");
    await page.mouse.move(b.x, b.y);
    await page.mouse.down();
    await page.mouse.move(q.x + 49 * q.unit, q.y + 12 * q.unit, { steps: 10 });
    await page.mouse.up();
    await page.clock.runFor(300);
    assert.ok((await meter(page, "Energy")) < energy);
    const caught = await point(page, "#ball");
    assert.ok(Math.abs(caught.x - q.x) < 3 * q.unit);
    await page.clock.runFor(850);
    const returning = await point(page, "#ball");
    assert.ok(Math.abs(returning.x - q.x) > 10 * q.unit);
    const after = await meter(page, "Energy");
    await page.mouse.click(returning.x, returning.y);
    await page.clock.runFor(1000);
    assert.deepEqual(await point(page, "#ball"), returning);
    assert.equal(await meter(page, "Energy"), after);
    await action(page, "Play");
    await page.clock.runFor(790);
    assert.ok((await meter(page, "Energy")) < after);
  });
  await t.test(
    "touch washing needs contact, removes actual spots and leaves the real dragon alone",
    async (t) => {
      const page = await visit(t, true);
      const actual = await save(page);
      await debug(page, "Adult", "Messy");
      const before = await meter(page, "Hygiene");
      const q = await point(page, "#pet");
      const client = await page.context().newCDPSession(page);
      const touch = async (type, x = 0, y = 0) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: q.x + x * q.unit, y: q.y + y * q.unit }],
        });
      await action(page, "Clean");
      await touch("touchStart", -16, -90);
      await touch("touchMove", 60, -90);
      await touch("touchEnd");
      assert.equal(await meter(page, "Hygiene"), before);
      assert.equal(await page.locator("#wash").evaluate((el) => el.value), 0);
      await touch("touchStart", -20, -9);
      for (const [x, y] of [
        [17, -9],
        [17, 9],
        [-18, 9],
        [0, 30],
        [48, 25],
        [78, 46],
        [36, 48],
        [-10, 38],
      ])
        await touch("touchMove", x, y);
      await touch("touchEnd");
      assert.ok((await meter(page, "Hygiene")) > before);
      assert.ok(await page.isHidden("#hint"));
      await page.click("#settings");
      await page.click("#exit");
      assert.deepEqual(await save(page), actual);
    },
  );
  await t.test("a koi leap starts a three-pearl chase that rewards only the last catch", async (t) => {
    const page = await visit(t, true);
    await debug(page, "Young");
    const joy = await meter(page, "Joy");
    await page.locator("#koi").press("Enter");
    await page.clock.runFor(1300);
    for (let i = 0; i < 3; i++) {
      assert.equal(await meter(page, "Joy"), joy);
      const pearl = await point(page, "#pearl");
      await page.touchscreen.tap(pearl.x, pearl.y);
      await page.clock.runFor(140);
    }
    assert.ok(await page.isHidden("#pearl"));
    assert.ok((await meter(page, "Joy")) > joy);
    await page.locator("#koi").press("Enter");
    await page.clock.runFor(1300);
    await action(page, "Clean");
    assert.ok(await page.isHidden("#pearl"));
  });
  await t.test("a bath interrupts a throw without a delayed catch or energy cost", async (t) => {
    const page = await visit(t);
    await debug(page, "Adult");
    const before = await meter(page, "Energy");
    await action(page, "Play");
    await page.clock.runFor(90);
    await action(page, "Clean");
    await page.clock.runFor(800);
    await page.click("#cancel");
    await page.clock.runFor(1100);
    assert.equal(await meter(page, "Energy"), before);
    assert.ok(await page.isHidden("#hint"));
  });
  await t.test("a medicine drag has to reach her face", async (t) => {
    const page = await visit(t);
    await debug(page, "Young", "Sick");
    const heal = await point(page, "#actions button:last-child");
    const face = await point(page, "#pet");
    async function drag(x, y) {
      await page.mouse.move(heal.x, heal.y);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 8 });
      await page.mouse.up();
      await page.clock.runFor(90);
    }
    await drag(face.x + 60 * face.unit, face.y);
    assert.match(await page.innerText("#detail"), /Sick/);
    await drag(face.x, face.y + 10 * face.unit);
    assert.doesNotMatch(await page.innerText("#detail"), /Sick/);
  });
  await t.test(
    "reduced motion keeps the garden still until called and preserves assisted play",
    async (t) => {
      const page = await visit(t);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await debug(page, "Young");
      const start = await point(page, "#pet");
      const wheel = await point(page, "#wheel");
      await page.mouse.move(wheel.x, wheel.y - 56 * start.unit);
      await page.clock.runFor(10500);
      assert.equal((await point(page, "#pet")).x, start.x);
      const before = await meter(page, "Energy");
      await action(page, "Play");
      await page.clock.runFor(770);
      assert.ok((await meter(page, "Energy")) < before);
    },
  );
  await t.test("a live dragon visits the pinwheel while an egg stays put", async (t) => {
    const page = await visit(t);
    const egg = await point(page, "#pet");
    await page.clock.runFor(8500);
    assert.equal((await point(page, "#pet")).x, egg.x);
    await debug(page, "Young");
    const first = await point(page, "#pet");
    const wheel = await point(page, "#wheel");
    await page.clock.runFor(9000);
    const near = await point(page, "#pet");
    assert.ok(Math.abs(near.x - wheel.x) < Math.abs(first.x - wheel.x) / 2);
    await page.clock.runFor(5500);
    assert.ok((await point(page, "#pet")).x > near.x);
  });
  await t.test("cancelled touch over the face drops a ball without awarding a catch", async (t) => {
    const page = await visit(t, true);
    await debug(page, "Young");
    const q = await point(page, "#pet"),
      b = await point(page, "#ball");
    const energy = await meter(page, "Energy");
    const client = await page.context().newCDPSession(page);
    const touch = async (type, point) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: point ? [{ x: point.x, y: point.y }] : [],
      });
    await touch("touchStart", b);
    await touch("touchMove", q);
    await page.clock.runFor(90);
    assert.ok((await point(page, "#ball")).y < b.y);
    await touch("touchCancel");
    await page.clock.runFor(2400);
    assert.equal(await meter(page, "Energy"), energy);
    assert.ok(Math.abs((await point(page, "#ball")).y - b.y) < q.unit);
  });
  await t.test("keyboard care can finish a bath, earn a pearl and wear it", async (t) => {
    const page = await visit(t);
    await debug(page, "Elder", "Messy");
    const old = await meter(page, "Hygiene");
    await page.locator("#actions").getByRole("button", { name: "Clean" }).press("Enter");
    assert.ok(await page.locator("#pet").evaluate((el) => el === document.activeElement));
    for (let n = 0; n < 12 && (await page.isVisible("#hint")); n++) await page.keyboard.press("Enter");
    assert.ok((await meter(page, "Hygiene")) > old);
    await page.clock.runFor(150);
    await page.locator("#prize").press("Enter");
    const pearl = page.locator("#charms").getByRole("button", { name: /Pearl/ });
    await pearl.press("Enter");
    assert.equal(await pearl.getAttribute("aria-pressed"), "true");
    await page.keyboard.press("Escape");
    assert.ok(await page.isHidden("dialog[open]"));
  });
  await t.test("a postcard can be kept and downloaded after reloading", async (t) => {
    const page = await visit(t);
    await page.click("#camera");
    await page.click("#keep");
    await page.reload();
    await page.click("#camera");
    await page.click("#prints button:last-child");
    const download = page.waitForEvent("download");
    await page.click("#download");
    const stream = await (await download).createReadStream();
    const data = [];
    for await (const part of stream) data.push(part);
    const size = await page.evaluate(
      async (png) => {
        const decoded = await createImageBitmap(new Blob([new Uint8Array(png)], { type: "image/png" }));
        return [decoded.width, decoded.height];
      },
      Array.from(Buffer.concat(data)),
    );
    assert.ok(size[0] > 1000 && size[1] > 500);
    await page.click("#remove");
    await page.click("#remove");
    assert.ok(await page.isVisible("#keep"));
  });
  assert.deepEqual(errors, []);
});

test("desktop meters count actual nap time across minute boundaries", async (t) => {
  const html = execFileSync(process.execPath, ["desktop/pack.mjs"], { encoding: "utf8", maxBuffer: 8 << 20 });
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  async function simulate(transitions, nap = 0, energy = 40) {
    const page = await browser.newPage();
    await page.evaluate(() => {
      window.webkit = { messageHandlers: { pet: { postMessage(data) {
        if (data.stats) window.saved = structuredClone(data.stats);
      } } } };
    });
    await page.setContent(html);
    const result = await page.evaluate(({ transitions, nap, energy }) => {
      let seconds = 0, tick;
      Date.now = () => (10000 + seconds) * 1000;
      window.setInterval = (callback, ms) => { if (ms === 60000) tick = callback; };
      window.startPet({ stats: [80, 75, 90, energy], nap, roam: false });
      for (seconds = 1; seconds <= 120; seconds++) {
        if (transitions.includes(seconds)) window.choose("nap");
        if (seconds % 60 === 0) tick();
      }
      return window.saved.map(value => Number(value.toFixed(6)));
    }, { transitions, nap, energy });
    await page.close();
    return result;
  }
  const expected = [79.55, 74.7, 89.775, 41.7];
  assert.deepEqual(await simulate([10, 40]), expected);
  assert.deepEqual(await simulate([50, 80]), expected);
  // A restored nap ends 30 seconds after launch. Excess recovery is lost at 100.
  assert.deepEqual(await simulate([], 10030, 99), [...expected.slice(0, 3), 99.7]);
});

test("roaming uses recovered energy when a restored nap ends", async (t) => {
  const html = execFileSync(process.execPath, ["desktop/pack.mjs"], { encoding: "utf8", maxBuffer: 8 << 20 });
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.evaluate(() => {
    window.webkit = { messageHandlers: { pet: { postMessage(data) {
      if (data.stats) window.saved = structuredClone(data);
    } } } };
  });
  await page.setContent(html);
  await page.evaluate(() => {
    Math.random = () => 0.5; // Choose running so play doesn't consume energy.
    window.startPet({ stats: [80, 75, 90, 14], nap: Date.now() / 1000 + 30, roam: true });
  });
  // Let the frame timer cross wake-up before the first minute tick.
  await page.clock.runFor(30100);
  const saved = await page.evaluate(() => {
    window.showRing(true);
    return window.saved;
  });
  assert.equal(Math.round(saved.stats[3] * 100), 1600);
  assert.ok(saved.nap <= await page.evaluate(() => Date.now() / 1000));
  assert.equal(await page.locator("#actions button:enabled").count(), 6);
});
