# Endless Roads 🛣️

A free, browser-based **endless 3D driving game**. Weave through two-way traffic, beat the clock, and survive crashes with real rigid-body physics. Plays on desktop and mobile, no install needed.

**Play:** https://vinuthan01.github.io/endless-roads/
**Dev:** Vinuthan01

## Features
- **Infinite levels.** Every level has its own procedural road, scenery, traffic density and time limit. Start at any level.
- **Crash physics.** Tumbling, flying wheels, sparks, smoke, debris, slow-motion, and real dents on your car.
- **Traffic.** Sedans, SUVs, vans and trucks in two-way lanes, with working glow lights.
- **Best times and stars** per level (saved in your browser).
- **Cars.** Original procedural designs (no brands): Sprint GT, City Hatch, Road Sedan, Trail SUV, Thunder V8, Rough Pickup, Apex One. Cars unlock as you finish levels. 6 paint colours.
- **Cameras:** Chase, Close, High, Hood.
- **Controls for everyone:** keyboard, mouse look, touch buttons, steering wheel, or slide steering.
- **Minimap** with real car colours, fullscreen, Add to Home Screen (PWA).

### Look (Phase 1)
Bloom, sun rays, colour grading, vignette, film grain, SMAA, sky-based reflections, cracked PBR asphalt with polished tyre lanes, wind-swayed grass and trees, moving cloud shadows, wet-road mode. Includes an **auto quality tier**: if your device is slow it turns effects off step by step. The **Low** graphics option skips all post-effects.

### Audio (Phase 3)
Original, procedurally generated driving music (relaxed, catchy, written in code, copyright-free). Separate **Music** and **Sound** volumes. Extra layers: tyre screech, wind, turbo whine and blow-off.

### Gameplay extras (Phase 4)
Speed lines, **near-miss combo score**, **ghost car** of your best run per level (race yourself), **rain** mode, and a **Daily Challenge** button.

## Controls
| Action | Keys |
|---|---|
| Gas / Brake | W or ↑ / S or ↓ or Space |
| Steer | A D or ← → |
| Look | Mouse drag |
| Pause | Esc |
| Paint colour | C |
| Mute | M |
| Wet road | R |
| Rain | T |
| Garage (menu) | G |
| Compare post-effects on/off | F2 |
| Exposure down / up | [ and ] |

## Files
| File | What it is |
|---|---|
| `index.html` | The main game (Three.js r160, loaded from jsdelivr) |
| `phase1.js` | Visual effects, PBR road, wind, wet road |
| `phases234.js` | Garage and cars, music and audio layers, near-miss, ghost, rain, daily challenge |
| `sw.js` | Service worker (offline, Add to Home Screen) |
| `apply-all.ps1` | One-time patcher that connects the modules to `index.html` |

If `phase1.js` or `phases234.js` fail to load, the game still runs with the original look and sound.

## Saved data (localStorage keys)
`er_lv` (level), `er_opts` (settings), `er_times` (best times), `er_fx` (wet road), `er_music` (music volume), `er_car` (chosen car), `er_ghost_<level>` (ghost runs).

## Performance
Target: 60 fps on a decent laptop, 30+ fps on a mid-range Android phone. Check your own numbers in the browser console: `__fx.ms` (frame time) and `__fx.tier` (3 = full effects).

## Not done yet (roadmap)
GLB/Draco car models, rotating showroom garage, cockpit camera and rear-view mirror, photo mode, crash replay camera, SSAO/GTAO, motion blur, skid marks and tyre smoke, gear-based engine sound.

## Run locally
Use any static server (for example `python -m http.server`) and open `http://localhost:8000`. Opening the file directly will not work because of ES modules.

## Credits and licence
Everything (music, cars, textures) is original and generated in code. Built with [Three.js](https://threejs.org). See `LICENSE`.
