# Fing Mei

Raise a pocket dragon in a pixel-art garden by the lake. Fing Mei can play catch before she even hatches. As she grows, she sprouts antlers, chases wayward throws and explores the garden on her own.

![Adult Fing Mei beside the lake, with a pinwheel on her left and a ball on her right](docs/garden.png)

## Run locally

Install Node.js 22 or newer and Python 3, then run these commands from the project directory.

```sh
npm ci
npm start
```

Open [the garden](http://127.0.0.1:5173) in your browser. Keep one tab for your dragon and use the same browser, address and port when you return.

To meet her all grown up, try [playing catch](http://127.0.0.1:5173/#preview/Adult) or [giving her a bath](http://127.0.0.1:5173/#preview/Adult/messy). These previews use a separate dragon. Choose **End preview** or reload to return to your save.

## Your first five minutes

The egg hatches in five minutes. **Warm**, **Sing**, **Polish** and **Rock** each take a minute off the wait. Choose **Check** to look for a tiny heartbeat.

Flick the ball toward Fing Mei’s face. When she throws it back, tap it **before the first bounce** to keep the rally going. Flick it back or tap it again to throw. After she hatches, the **Play** button can also throw and catch for you.

Once she’s on her feet, tap the clearing to call her over. Stroke her from ear to ear, spin the pinwheel or tug the lantern. Tap the lake to call the koi, then catch three pearls when it splashes down. Give her a moment to herself and see which toy she picks.

## Daily care

Time passes even when the garden is closed. Check in every three to four waking hours. Fing Mei sleeps from 22:00 to 07:00 local time.

| Action | How it works |
| --- | --- |
| **Feed** | Tap to offer a dumpling, drag one to her mouth or drop it in the garden for her to find. |
| **Clean** | Dirt builds up while she’s awake and playing. Drag the sponge over each muddy spot until the scrub bar fills. Tap **Clean** again to stop. |
| **Nap** | Let her rest for 90 minutes or choose **Wake** to end a nap early. |
| **Heal** | Tap to give medicine or drag the bottle to her mouth. Bring any low meters back up, too. |

A meter below 10 builds stress. Two hours of stress can make her sick. Give her medicine within the next 12 waking hours.

With care, Fing Mei lives for 21 days. Tap her name to browse her forms and choose **Play preview** to try one.

Open **Settings → Charms** to choose a charm, find clues for unlocking more or check your best rally. Your charms and record carry over when you welcome the next egg.

### Keyboard and motion

Use **Tab** to move between controls and **Enter** or **Space** to interact. Select **Clean** or **Polish**, then press **Enter** repeatedly to scrub. **Escape** puts the sponge away or closes a dialog. Your device’s reduced motion setting turns off wandering and pointer following.

## Saves and privacy

Your browser stores one dragon, your preferences and up to 18 postcards in local storage. There’s no account or cloud sync. Clearing site data erases your save. Use the camera’s **Save PNG** button to keep a postcard outside the game. Preview photos are download-only.

Local weather is optional and requires localhost or HTTPS. If you enable it, the game sends your coordinates rounded to one decimal place to [Open-Meteo](https://open-meteo.com/) every 30 minutes while open. It uses the current temperature and weather conditions without saving your coordinates. If the request fails, the garden defaults to clear skies.

## Development

- `npm run build` recompiles the TypeScript after you edit it. Reload the page to see changes.
- `npm test` compiles the game and runs the unit tests.
- `npm run test:browser` runs the game in an isolated Chromium profile on a temporary local port. It uses an installed browser. Set `CHROMIUM_PATH` to its executable if detection fails.
- **Settings → Debug** lets you change the weather, skip time and try different stages on a copy of your dragon.

Read [how the pixel garden works](docs/decisions/pixel-garden.md) for details on animation, timekeeping and saves.

## Credits

Fing Mei and her garden are drawn in TypeScript on a low-resolution canvas. The game synthesizes its sound effects in the browser with the Web Audio API.

Jersey 15 by the Soft Type Project Authors and Nunito by the Nunito Project Authors are licensed under the SIL Open Font License 1.1. Both fonts are distributed through Fontsource.
