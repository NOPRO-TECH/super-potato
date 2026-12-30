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
- **Mobile friendly** — compact glass UI, touch controls, reduced quality tier on mobile.

## Controls

| Input | Action |
| --- | --- |
| Drag / one finger | Orbit |
| Scroll / pinch | Zoom |
| `1`–`4` | Camera presets |
| `N` | Toggle day / night |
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
vendor/three/       Three.js r188 + needed addons (MIT)
```

Three.js is © three.js authors, MIT licensed (see `vendor/three/LICENSE`).
