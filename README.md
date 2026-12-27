<div align="center">

# 🎆 PELCHEY · పేల్చేయ్

### 🎮 Play on Vercel · [pelchey.vercel.app](https://pelchey.vercel.app/)

**Tension enduku mama? Pelchey!**

Take a break and light up the SRM AP skyline. No timers, no scores, just fireworks.

[**💜 About the game**](https://pelchey.vercel.app/about.html)

[![Pink and turquoise fireworks above the SRM AP courtyard](preview.jpg)](https://pelchey.vercel.app/)

</div>

### ✨ How to play

- **Tap** a firecracker to light it or **drag** it to a new spot.
- **Pick** a firework from the tray and tap the courtyard to place it.
- **Scroll to the end** of the tray for Lotus, Helix, Meteors, Sky Fan, Candle and Star Wheel.
- **Sound** starts automatically where supported. If the speaker is crossed out at launch, tap once to enable it.

## 🎨 How we built PELCHEY

We wanted a quick break between classes that felt like a festival night at SRM AP. Here’s what happens when you tap a firework.

> [!NOTE]
> **🌃 Drawing the campus**
> We drew the canopy, academic blocks and hostel windows in JavaScript with HTML Canvas. [The courtyard renderer](courtyard.js) saves the skyline on a second canvas and reuses it until the screen size changes.

> [!TIP]
> **🌸 Making Lotus bloom**
> A tap lights the fuse. The shell climbs under gravity, then releases three layers of sparks. We vary the launch speed around each circle to form eight petals. [Helix and Meteors](courtyard.js) use the same spark physics with different flight paths.

> [!IMPORTANT]
> **🔊 Giving each burst a sound**
> We use the Web Audio API to make the fuse hiss and the shell boom. The boom arrives just after the flash, so the burst feels farther away. You can mute the courtyard with the speaker button.

> [!NOTE]
> **⚡ Keeping the sky smooth**
> The [animation loop](index.html) advances physics in fixed steps. It reuses expired sparks, draws soft glows at a lower resolution and reduces tiny embers when several fireworks overlap.

### 🛠️ Run locally

Run `python3 -m http.server 8080` in this folder and open [localhost:8080](http://localhost:8080).

Made by [Shanmukh Reddy](https://github.com/shanmukhreddy-7) · [MIT License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
