<div align="center">

# 🎆 PELCHEY · పేల్చేయ్

**Tension enduku mama? Pelchey!**

[**🎮 Play on Vercel**](https://pelchey.vercel.app/) · [**🪔 About**](https://pelchey.vercel.app/about.html) · [**💻 Source**](https://github.com/shanmukhreddy-7/pelcheay)

Diwali at SRM University–AP · Round 2 festival game challenge · Solo project by [Shanmukh Reddy](https://github.com/shanmukhreddy-7)

[![Fireworks above the SRM AP campus with the playable courtyard below](docs/preview.jpg)](https://pelchey.vercel.app/)

</div>

## 🪔 A Diwali break between classes

I built PELCHEY for the few minutes you have between a lecture and the next deadline. Open it on a phone or laptop, pick up a virtual sparkler and light up campus. There’s no timer or score.

The courtyard brings together two parts of Diwali I wanted players to experience — lighting rows of clay lamps and watching fireworks together. The order in which you light the lamps becomes the order of the fireworks.

> [!TIP]
> **Try the campus finale first**
> Tap the four diyas with coloured marks below them. Try pink, gold, purple, then blue. Watch the buildings light up in sequence. After the fourth lamp, the rooftops replay your choices as a fireworks show. Reset to try another of the 24 possible orders.

| Mark | Campus building | Firework |
| --- | --- | --- |
| 🟡 Gold | Ganga | Golden Willow |
| 🔵 Blue | SR Block | Helix |
| 🩷 Pink | CV Raman | Lotus |
| 🟣 Purple | Vedavathi | Saturn Ring |

<div align="center">
<img src="docs/finale.jpg" alt="The four illuminated diyas and coloured lights over the campus blocks during the finale" width="300">
</div>

## 🧨 Free play

[![Twin Helix rockets, Lotus flower and Meteors rack on the terrace](docs/launchers.jpg)](https://pelchey.vercel.app/)

Watch the two Helix rockets tilt apart, the Lotus petals open and the five Meteors tubes fire in sequence. Watch seven tubes fire across the Sky Fan, or try the striped Roman Candle. The objects in the tray match the ones on the terrace.

| Action | Mouse or touch |
| --- | --- |
| Light a fuse | Click or tap an unlit item, or sweep the sparkler across a row. |
| Place an item | Scroll the tray, select a tool and tap an empty patch of terrace. |
| Rearrange the scene | Drag an unlit item to move it. Drop it on the tray to remove it. The four marked lamps stay in play. |
| Mix effects | Start an Anaar fountain under a rocket, or pair the Star Wheel with a Sky Fan. |
| Save or restart | The camera saves a PNG. The circular arrow resets the courtyard and finale. |

**Sound starts switched on.** If your browser blocks autoplay, tap the courtyard or press a key to start audio. The speaker button mutes and unmutes it.

> [!NOTE]
> **What to look for**
> The tray has a sparkler and 22 placeable items. Scroll to the end for Lotus, Helix, Meteors, Sky Fan, Candle and Star Wheel. Some aerial shells spell out Diwali greetings in Telugu, Hindi or English.

## 🎨 How it works

> [!IMPORTANT]
> **From a tap to a burst**
> The input code finds the nearest wick or fuse. An item moves through unlit, fuse, active and finished states. A shell climbs under gravity, then releases sparks with their own velocity, drag and lifetime. For Lotus, the launch speed varies eight times around a circle to draw petals.

- **Campus art.** Canvas 2D draws the canopy, hostel balconies, rooflines and terrace once per viewport size. The game draws the lamp lights and fireworks over that cached background.
- **Choreography.** The four marked lamps record their IDs in order. The simulation launches one shell every 35 ticks from the corresponding roof. Extra diyas are decorative and leave the sequence intact.
- **Sound.** The Web Audio API shapes noise with filters and gain envelopes. A short delay between a flash and its boom suggests distance. No recorded soundtrack is needed.
- **Performance.** A fixed 60 Hz simulation allows one catch-up step. The renderer reuses spark objects, reduces tiny embers under load and renders soft lighting at a lower resolution.
- **Delivery.** Vercel serves static HTML, CSS and JavaScript. A service worker checks for fresh files online and keeps a local copy for offline play after a successful first load. No account, database or API keys are required.

## 🗂️ Architecture and files

The browser loads the scripts in the order listed in [index.html](index.html). They share one canvas, an audio engine and the active collections of items, shells and sparks.

| File | Responsibility |
| --- | --- |
| [index.html](index.html) · [about.html](about.html) | Game controls, inline SVG tray icons and project story |
| [src/controls.js](src/controls.js) | Pointer input, drag and drop, sound controls, screenshots and reset |
| [src/items.js](src/items.js) · [src/physics.js](src/physics.js) | Fuse timing, item behaviour, trajectories, shockwaves and sparks |
| [src/courtyard.js](src/courtyard.js) · [src/finale.js](src/finale.js) | Campus drawing, six custom launchers and the lamp sequence |
| [src/audio.js](src/audio.js) · [src/render.js](src/render.js) | Sound synthesis, lighting, frame scheduling and drawing |
| [styles/](styles/) · [vendor/](vendor/) | CSS, compiled Tailwind utilities, screenshot library and font license |
| [sw.js](sw.js) · [manifest.json](manifest.json) | Offline cache and install metadata |
| [tests/](tests/) · [docs/](docs/) | Playwright checks and gameplay screenshots |

## 🛠️ Local setup

Use a modern browser, Git and Python 3. The game runs directly from the repository with no build step.

```sh
git clone https://github.com/shanmukhreddy-7/pelcheay.git
cd pelcheay
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [127.0.0.1:8080](http://127.0.0.1:8080/) and tap a lamp. Stop the server with Ctrl+C.

### Browser tests

With the local server running, use a second terminal in the repository. Node.js and npm are needed only for these checks.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/game.cjs http://127.0.0.1:8080/
node tests/fireworks.cjs http://127.0.0.1:8080/
```

The suite checks desktop, portrait and landscape layouts, tool order, default sound, all 24 finale orders, mute, reset and offline reload. To test a deployment, replace the local URL with its HTTPS address.

## 💜 Credits and references

- **Shanmukh Reddy** — solo developer. OpenAI Codex assisted with programming, testing and documentation.
- **Starting project** — [Jwala](https://github.com/razeltech/diwali) supplied the original courtyard, base fireworks and audio engine. PELCHEY adds the SRM AP skyline, four-lamp choreography, six launchers, revised controls and rendering optimizations. See [third-party notices](THIRD_PARTY_NOTICES.md).
- **Campus references** — [SRM AP campus brochure, page 29](https://www.srmap.edu.in/wp-content/uploads/2026/02/Docket-Srmap.pdf#page=29) and [entrance photo from The Hans India](https://assets.thehansindia.com/h-upload/2026/01/21/1619174-srm.webp). The skyline is a stylized canvas drawing.
- **Tools and assets** — [Tailwind CSS](https://tailwindcss.com/), [html2canvas](https://html2canvas.hertzen.com/), [Google Fonts](https://fonts.google.com/) for Plus Jakarta Sans, Cinzel and Noto Sans Devanagari, and [Noto Sans Telugu](vendor/NotoSansTelugu-OFL.txt). Tested with [Playwright](https://playwright.dev/) and hosted on [Vercel](https://vercel.com/).

[Release and package plan](docs/RELEASES.md)

[MIT License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
