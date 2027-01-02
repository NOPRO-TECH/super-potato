# Sakura Lake — Interactive 3D Scene

A real-time 3D scene of a traditional Japanese house beside a lake, surrounded by blooming
sakura trees and small mythical islands. Built with Three.js (vendored, no build step, no network
needed at runtime).

## Run

ES modules require a local web server (opening `index.html` via `file://` will not work):

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

Or deploy the folder to any static host (GitHub Pages, Netlify, …).

## Features

- **Realistic water** — planar reflections, animated procedural normal maps, sun/moon specular.
- **Day & night cycle** — animated transition through sunset: Preetham sky shader, moving sun,
  moonlight, stars, fireflies, and warm house/lantern lights that fade in at night.
- **Preset cameras** — Aerial, Lakeside, House, Torii Isle, with smooth cinematic transitions.
  Free orbit + zoom anytime (drag, scroll, pinch).
- **Procedural world** — height-mapped islands, a curved hip-and-gable style roof, shoji screens,
  recursive sakura trees with wind-swayed blossom shaders, drifting petals, torii gate, stone
  lanterns, dock, boat, and floating lanterns.
- **First-person mode** — press `F` or the walking-person button: WASD/arrow keys to walk,
  mouse or drag to look, terrain following, water and house collision, on-screen joystick on mobile.
- **Interactive objects** — click lanterns to light/dim them, toggle the house lights, shake sakura
  trees for a petal burst, ring the torii bell (synthesized chime), and rock the rowboat.
  In first person, aim at the reticle and press `E`.
- **Warm lighting** — golden sunset tones, warm string lights along the veranda, glowing paper and
  stone lanterns, and a subtle warm ambient bounce at night.
- **Mobile friendly** — compact glass UI, touch controls, reduced quality tier on mobile.

## Controls

| Input | Action |
| --- | --- |
| Drag / one finger | Orbit |
| Scroll / pinch | Zoom |
| `1`–`4` | Camera presets |
| `N` | Toggle day / night |
| `F` | Toggle first-person mode |
| `W` `A` `S` `D` / arrows | Walk (first person) |
| `E` | Interact with aimed object (first person) |
| Click | Interact (orbit mode) |
| `H` | Hide / show UI |

URL parameters: `?view=aerial|shore|house|torii` and `?time=day|night`.

## Structure

```
index.html          import map + HUD markup
css/style.css       minimal mobile-first UI
src/main.js         scene assembly & render loop
src/sky.js          sun/moon, day-night controller, stars
src/water (addon)   Three.js Water (vendored)
src/terrain.js      islands, height field, mountains
src/house.js        procedural Japanese house
src/trees.js        sakura trees, blossom wind shader
src/props.js        torii, lanterns, rocks, dock, boat
src/particles.js    petals, fireflies, stars (custom shaders)
src/cameraRig.js    preset camera transitions
src/fp.js           first-person controller (walk, look, collision)
src/interaction.js  raycast interaction system
src/audio.js        synthesized shrine bell
vendor/three/       Three.js r188 + needed addons (MIT)
```

Three.js is © three.js authors, MIT licensed (see `vendor/three/LICENSE`).
