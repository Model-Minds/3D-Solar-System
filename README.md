# Solar Explorer

An offline-ready 3D solar system explorer with a NASA-style mission-control interface.

## Open the project

For the most reliable experience across browsers, use the local server:

```bash
npm install
npm start
```

This opens the explorer in your default browser at `http://127.0.0.1:5173`. If it does not open automatically, enter that address manually. The server and all textures run locally; no account, API key, or internet connection is required after dependencies are installed.

You can also open `index.html` directly. Some browsers restrict pages opened as `file://` from loading local textures; use `npm start` if the planets appear untextured.

## Explore

- Select planets, the Moon, Ceres, or Pluto from the celestial-body list to view facts and follow them.
- Left-drag to orbit, right-drag to pan, scroll to zoom, and use **WASD** to move.
- Press **R** or use the reset button to return to the default camera.
- Open Mission Control to adjust orbit speed and solar glow, pause motion, and toggle orbit paths, moons, asteroid regions, or comets.
- Use the eclipse tours for a short guided explanation, or open the offline Space Guide for local answers.

Distances and sizes are intentionally simplified so the whole system can be explored. The Space Guide uses built-in responses; live NASA data and streamed audio are not included so the project remains self-contained.

## Build

Node.js 20.19+ is required for the local server or production build:

```bash
npm run build
```

The generated `dist` folder contains the textures and can be deployed to any static web host. For local testing, serve `dist` over HTTP rather than opening its HTML file directly if the browser blocks local textures.

## Project layout

```text
index.html
main.js
style.css
public/textures/
vendor/three.min.js
package.json
vite.config.js
```
