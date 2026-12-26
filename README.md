# Endless Roads

A browser-based 3D driving game. Weave through two-way traffic, stay on the road, and reach the finish distance to unlock faster, denser levels.

**[▶ Play Endless Roads](https://vinuthan01.github.io/endless-roads/)**

## Biomes

Each level picks one of six environments at random, without repeating the last one.

<table>
<tr><td align="center"><img src="screenshots/alpine.png" alt="Alpine Forest" width="420"><br><b>Alpine Forest</b></td><td align="center"><img src="screenshots/coast.png" alt="Tropical Coast" width="420"><br><b>Tropical Coast</b></td></tr>
<tr><td align="center"><img src="screenshots/sakura.png" alt="Cherry Blossom" width="420"><br><b>Cherry Blossom</b></td><td align="center"><img src="screenshots/autumn.png" alt="Autumn Canyon" width="420"><br><b>Autumn Canyon</b></td></tr>
<tr><td align="center"><img src="screenshots/desert.png" alt="Mojave Desert" width="420"><br><b>Mojave Desert</b></td><td align="center"><b>Nordic Snowy Tundra</b><br>Play to find it</td></tr>
</table>

## Features

- Endless levels with faster speeds and denser traffic
- Wide 4-lane highway with W-beam guardrails and road markings
- Six biomes with their own trees, sky, weather particles and minimap colors
- Two-way traffic with cars, vans, SUVs and trucks
- Two-player online multiplayer
- Keyboard, mouse and touch controls, with three touch steering modes
- Graphics quality settings, camera options, best times and a GPS minimap
- No installation or build step

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Accelerate | W or ↑ | ▲ |
| Brake | S, ↓, or Space | ■ |
| Steer | A / D or ← / → | ◀ / ▶, or slide on the left half of the screen |
| Look around | Move the mouse while driving | Drag on the screen |
| Pause / resume | Esc | Pause button |
| Change vehicle color | C | On screen button |
| Toggle sound | M | On screen button |

Choose the starting level and car color on the start screen. On phones, landscape works best.

## Run locally

Serve the folder with a local web server (for example VS Code Live Server), then open it in a modern browser. An internet connection is needed for the libraries, textures and some models.

## Tech and credits

The game uses HTML, CSS, JavaScript and [Three.js](https://threejs.org/) (MIT). Sound effects use the Web Audio API. The grass model and tree library come from [ez-tree](https://github.com/dgreenheck/ez-tree) (MIT), and some textures from [Poly Haven](https://polyhaven.com/) (CC0).

The player vehicle uses [Sport Sedan](https://vinish.dev/free-3d-models/realistic-cars) by vinish.dev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), recoloured for this game.

## License

The project is available under the MIT License. See [`LICENSE`](LICENSE).

---

Made by [vinuthan01](https://github.com/vinuthan01).
