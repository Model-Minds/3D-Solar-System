# Solar System Explorer

A responsive Three.js solar-system simulation with textured worlds, procedural moon and Pluto surfaces, animated asteroid belts and comets, bloom, and selectable celestial-body details.

## Open the explorer

Open `index.html` directly in a modern browser. No localhost server is required. The JavaScript bundle, textures, and soundtrack are loaded from local files. No NASA, analytics, or chatbot API access is used.

## Controls

- Drag to orbit; scroll or pinch to zoom. Select a planet to follow it and open its details.
- Use the Celestial Bodies panel to select a world. Planet detail cards offer moon-follow controls.
- Press **Space** to pause/resume. Press **↑ / →** to increase simulation speed and **↓ / ←** to decrease it.
- Use Mission Control to adjust bloom, reset/follow the camera, toggle orbits and moons, and manage asteroid belts and comets.
- Start the included soundtrack with the **Music** button. Keep `3d-Solar-System-ThreeJS-main/public/textures/interstellar.mp3` in place so Vite can include the supplied local asset in production builds.

The model uses deliberately simplified distances and sizes to keep the system explorable on desktop and mobile.

The reference implementation adapted for this app is distributed under the MIT License; see [LICENSE](./LICENSE).

## Build

Node.js 20.19+ is needed only to rebuild the bundled script or production site.

```bash
npm install
npm run build
```

The build refreshes `standalone.js` for direct-file use and writes the production site to `dist/`.
