"use strict";

(() => {
  const sceneElement = document.getElementById("scene");
  const errorElement = document.getElementById("sceneError");
  const noticeElement = document.getElementById("sceneNotice");
  const infoCard = document.getElementById("infoCard");
  const infoBackdrop = document.getElementById("infoBackdrop");
  if (!window.THREE) {
    errorElement.hidden = false;
    errorElement.textContent = "The local 3D engine could not be loaded. Make sure vendor/three.min.js is beside this page.";
    console.error("Three.js failed to load; the solar system scene cannot be created.");
    return;
  }

  const THREE = window.THREE;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (error) {
    console.error("WebGL renderer initialization failed.", error);
    errorElement.hidden = false;
    errorElement.textContent = "This browser could not create a WebGL context. Try enabling hardware acceleration or using a browser with WebGL support.";
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(sceneElement.clientWidth, sceneElement.clientHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.addEventListener("contextmenu", event => event.preventDefault());
  sceneElement.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, sceneElement.clientWidth / sceneElement.clientHeight, 0.1, 600);
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const homeTarget = new THREE.Vector3();
  const target = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const followPan = new THREE.Vector3();
  const cameraOffset = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const movement = new THREE.Vector3();
  const pickTargets = [];
  const bodyMeshes = new Map();
  const orbitPivots = [];
  const moonPivots = [];
  const bodyLabels = new Map();
  const glowSprites = [];
  const textureLoader = new THREE.TextureLoader();
  const random = seededRandom(202406);

  const bodies = [
    { id: "sun", name: "The Sun", category: "G2V · MAIN SEQUENCE", type: "star", diameter: "1.39 million km", distance: "Centre", orbit: 0, radius: 2.8, speed: 0, color: "#ffbe5d", texture: "8k_sun.jpg", description: "The star at the heart of our system. Its gravity holds the planets in orbit, and its light and heat make life on Earth possible.", discovery: "Known since antiquity", moons: [] },
    { id: "mercury", name: "Mercury", category: "TERRESTRIAL PLANET", type: "planet", diameter: "4,879 km", distance: "0.39 AU", orbit: 8, radius: 0.55, speed: 0.56, color: "#a89b8b", texture: "mercury.jpg", description: "The smallest planet and closest to the Sun. Its heavily cratered surface experiences extreme temperature swings.", discovery: "Known since antiquity", moons: [] },
    { id: "venus", name: "Venus", category: "TERRESTRIAL PLANET", type: "planet", diameter: "12,104 km", distance: "0.72 AU", orbit: 12, radius: 0.86, speed: 0.38, color: "#d8a674", texture: "venus.jpg", description: "A rocky world wrapped in dense clouds. Its carbon-dioxide atmosphere traps heat, making Venus the hottest planet.", discovery: "Known since antiquity", moons: [] },
    { id: "earth", name: "Earth", category: "TERRESTRIAL PLANET", type: "planet", diameter: "12,742 km", distance: "1.00 AU", orbit: 16.5, radius: 0.92, speed: 0.3, color: "#4b9ed2", texture: "8k_earth.jpg", description: "Our home world: a rocky planet with liquid water on its surface and the only known place to support life.", discovery: "Known since antiquity", moons: ["Moon"] },
    { id: "moon", name: "The Moon", category: "EARTH'S NATURAL SATELLITE", type: "moon", diameter: "3,475 km", distance: "384,400 km from Earth", orbit: 2.15, radius: 0.27, speed: 1.35, color: "#c5c3bd", parent: "earth", description: "Earth's only natural satellite. Its cratered surface preserves a record of impacts stretching back billions of years.", discovery: "Known since antiquity", moons: [] },
    { id: "mars", name: "Mars", category: "TERRESTRIAL PLANET", type: "planet", diameter: "6,779 km", distance: "1.52 AU", orbit: 21, radius: 0.72, speed: 0.23, color: "#d26f55", texture: "mars.jpg", description: "A cold desert world with a thin atmosphere, ancient river features, and Olympus Mons, the tallest known volcano.", discovery: "Known since antiquity", moons: ["Phobos", "Deimos"] },
    { id: "jupiter", name: "Jupiter", category: "GAS GIANT", type: "planet", diameter: "139,820 km", distance: "5.20 AU", orbit: 29, radius: 2.05, speed: 0.14, color: "#c89c7a", texture: "jupiter.jpg", description: "The largest planet, formed mostly of hydrogen and helium. Its Great Red Spot is a giant storm that has persisted for centuries.", discovery: "Known since antiquity", moons: ["Io", "Europa", "Ganymede", "Callisto"] },
    { id: "saturn", name: "Saturn", category: "GAS GIANT", diameter: "116,460 km", distance: "9.58 AU", orbit: 38, radius: 1.7, speed: 0.105, color: "#d3bc8c", texture: "saturn.jpg", description: "A gas giant surrounded by a vast ring system made mostly of countless pieces of ice and rocky debris.", discovery: "Known since antiquity", moons: ["Titan", "Enceladus", "Rhea", "Iapetus"] },
    { id: "uranus", name: "Uranus", category: "ICE GIANT", diameter: "50,724 km", distance: "19.2 AU", orbit: 47, radius: 1.34, speed: 0.08, color: "#88c9cf", texture: "uranus.jpg", description: "A distant ice giant that rotates almost on its side. Methane in its atmosphere gives it a pale blue-green colour.", discovery: "1781", moons: ["Titania", "Oberon", "Ariel", "Miranda"] },
    { id: "neptune", name: "Neptune", category: "ICE GIANT", diameter: "49,244 km", distance: "30.1 AU", orbit: 56, radius: 1.3, speed: 0.065, color: "#547be1", texture: "neptune.jpg", description: "A cold, deep-blue world at the edge of the planetary system, swept by some of the fastest winds known.", discovery: "1846", moons: ["Triton", "Proteus"] },
    { id: "ceres", name: "Ceres", category: "DWARF PLANET · ASTEROID BELT", type: "dwarf", diameter: "About 940 km", distance: "2.77 AU", orbit: 24, radius: 0.42, speed: 0.17, color: "#a5a4a0", description: "The largest object in the asteroid belt and the only dwarf planet in the inner solar system. It contains water ice.", discovery: "1801", moons: [] },
    { id: "pluto", name: "Pluto", category: "DWARF PLANET · KUIPER BELT", type: "dwarf", diameter: "2,377 km", distance: "39.5 AU", orbit: 63, radius: 0.53, speed: 0.046, color: "#b99c80", description: "A distant icy dwarf planet with mountains, glaciers, and a bright nitrogen-ice region often called its heart.", discovery: "1930", moons: ["Charon"] }
  ];

  const moonColor = {
    "Phobos": "#8f735d", "Deimos": "#a28c78", "Io": "#e6c46e", "Europa": "#c7b9a4",
    "Ganymede": "#988a78", "Callisto": "#716b64", "Titan": "#dcae67", "Enceladus": "#d9e3e5",
    "Rhea": "#aaa9a4", "Iapetus": "#8a8177", "Titania": "#aab0b3", "Oberon": "#89837d",
    "Ariel": "#b2ada5", "Miranda": "#827d75", "Triton": "#bac5c7", "Proteus": "#777976", "Charon": "#a29b90"
  };
  const moonOrbit = {
    "Phobos": 1.65, "Deimos": 2.25, "Io": 3.2, "Europa": 4.1, "Ganymede": 5.2, "Callisto": 6.4,
    "Enceladus": 2.9, "Rhea": 4.5, "Titan": 5.8, "Iapetus": 7.4,
    "Miranda": 2.2, "Ariel": 2.9, "Titania": 3.8, "Oberon": 4.7, "Triton": 3.2, "Proteus": 4.4, "Charon": 1.9
  };
  let selectedId = "sun";
  let focusedId = null;
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let orbitSpeed = 1;
  let cameraDistance = 108;
  let targetDistance = 108;
  let theta = 0.53;
  let phi = 1.12;
  let drag = null;
  let isDragging = false;
  let showLabels = false;
  let labelLayer;
  let tour = null;
  let noticeTimer = 0;
  let textureLoadWarningShown = false;
  const pressedKeys = new Set();
  const toggles = { orbits: true, moons: true, belts: true, comets: true };

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function showNotice(message) {
    noticeElement.textContent = message;
    noticeElement.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { noticeElement.hidden = true; }, 3500);
  }

  function loadTexture(filename, onLoad) {
    textureLoader.load(
      `./public/textures/${filename}`,
      texture => {
        texture.encoding = THREE.sRGBEncoding;
        onLoad(texture);
      },
      undefined,
      error => {
        console.error(`Could not load local texture ./public/textures/${filename}.`, error);
        if (!textureLoadWarningShown) {
          textureLoadWarningShown = true;
          showNotice("This browser blocked a local texture. Run `npm start` in the project folder, then open http://127.0.0.1:5173.");
        }
      }
    );
  }

  function makeGlowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255,244,198,1)");
    gradient.addColorStop(.14, "rgba(255,194,91,.7)");
    gradient.addColorStop(.42, "rgba(245,111,42,.2)");
    gradient.addColorStop(1, "rgba(238,94,25,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }

  function createStars() {
    const positions = [];
    const colors = [];
    const color = new THREE.Color();
    for (let index = 0; index < 3900; index += 1) {
      const radius = 105 + random() * 240;
      const vertical = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const side = Math.sqrt(1 - vertical * vertical);
      positions.push(radius * side * Math.cos(angle), radius * vertical, radius * side * Math.sin(angle));
      color.setHSL(.56 + random() * .15, .12 + random() * .2, .62 + random() * .35);
      colors.push(color.r, color.g, color.b);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({ size: .38, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: .9 });
    scene.add(new THREE.Points(geometry, material));
  }

  function createSun() {
    const sun = bodies[0];
    const geometry = new THREE.SphereGeometry(sun.radius, 64, 48);
    const material = new THREE.MeshBasicMaterial({ color: sun.color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.bodyId = sun.id;
    scene.add(mesh);
    bodyMeshes.set(sun.id, mesh);
    pickTargets.push(mesh);
    loadTexture(sun.texture, texture => { material.map = texture; material.needsUpdate = true; });

    const glowTexture = makeGlowTexture();
    const glowMaterial = new THREE.SpriteMaterial({ map: glowTexture, color: 0xffc270, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(35, 35, 1);
    scene.add(glow);
    glowSprites.push(glow);
    const light = new THREE.PointLight(0xffdfae, 2.8, 320, 1.2);
    scene.add(light);
  }

  function createOrbit(distance, color) {
    const points = [];
    const segments = 180;
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * distance, 0, Math.sin(angle) * distance));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: .27 });
    const orbit = new THREE.LineLoop(geometry, material);
    scene.add(orbit);
    return orbit;
  }

  function createPlanet(body) {
    const parent = body.parent ? bodyMeshes.get(body.parent) : scene;
    if (!parent) {
      console.error(`Could not create ${body.name}: parent ${body.parent} is missing.`);
      return;
    }

    const pivot = new THREE.Group();
    if (body.parent) {
      parent.add(pivot);
      pivot.userData.orbitSpeed = body.speed;
      moonPivots.push(pivot);
    } else {
      scene.add(pivot);
      pivot.userData.orbitSpeed = body.speed;
      pivot.userData.bodyId = body.id;
      orbitPivots.push(pivot);
      createOrbit(body.orbit, body.color);
    }

    const geometry = new THREE.SphereGeometry(body.radius, 48, 36);
    const material = new THREE.MeshStandardMaterial({ color: body.color, roughness: .88, metalness: .02 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.x = body.orbit;
    mesh.rotation.z = body.id === "uranus" ? 1.65 : 0;
    mesh.userData.bodyId = body.id;
    pivot.add(mesh);
    bodyMeshes.set(body.id, mesh);
    pickTargets.push(mesh);
    if (body.texture) loadTexture(body.texture, texture => { material.map = texture; material.needsUpdate = true; });

    if (body.id === "saturn") createSaturnRings(mesh, body.radius);
    if (body.type === "planet" && body.moons.length) createMoons(body, mesh);
    if (body.id !== "moon") createLabel(body, mesh);
  }

  function createSaturnRings(saturn, radius) {
    const ringGeometry = new THREE.RingGeometry(radius * 1.32, radius * 2.45, 128);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: .92, depthWrite: false });
    const rings = new THREE.Mesh(ringGeometry, ringMaterial);
    rings.rotation.x = -Math.PI / 2.18;
    saturn.add(rings);
    loadTexture("saturn_ring.png", texture => { ringMaterial.map = texture; ringMaterial.needsUpdate = true; });
  }

  function createMoons(body, planetMesh) {
    body.moons.forEach((moonName, index) => {
      const radius = moonName === "Ganymede" ? .2 : moonName === "Titan" ? .17 : moonName === "Moon" ? .27 : .095 + (index % 2) * .025;
      const orbit = moonOrbit[moonName] || 2 + index * .7;
      const pivot = new THREE.Group();
      pivot.userData.orbitSpeed = .22 + (index + 1) * .07;
      planetMesh.add(pivot);
      moonPivots.push(pivot);
      const moonMaterial = new THREE.MeshStandardMaterial({ color: moonColor[moonName] || "#aaa9a4", roughness: .98 });
      const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 20), moonMaterial);
      moonMesh.position.x = orbit;
      moonMesh.userData.bodyId = moonName === "Moon" ? "moon" : `${body.id}-${moonName.toLowerCase()}`;
      pivot.add(moonMesh);
      if (moonName === "Moon") {
        bodyMeshes.set("moon", moonMesh);
        pickTargets.push(moonMesh);
      }
      if (showLabels) createLabel({ id: `moon-${body.id}-${index}`, name: moonName }, moonMesh);
    });
  }

  function createLabel(body, mesh) {
    if (!labelLayer) return;
    const label = document.createElement("span");
    label.className = "scene-label";
    label.textContent = body.name;
    label.hidden = !showLabels;
    labelLayer.appendChild(label);
    bodyLabels.set(body.id, { element: label, mesh });
  }

  function createBelts() {
    const regions = [
      { key: "main", inner: 20, outer: 25, count: 2100, color: 0xa5a09a, opacity: .78 },
      { key: "trojans", inner: 27, outer: 33, count: 680, color: 0xc49b70, opacity: .7, clusters: true },
      { key: "kuiper", inner: 52, outer: 62, count: 1300, color: 0x8c9db1, opacity: .7 },
      { key: "scattered", inner: 63, outer: 76, count: 750, color: 0xb9a68c, opacity: .55 }
    ];
    const group = new THREE.Group();
    group.name = "asteroid-belts";
    regions.forEach(region => {
      const positions = [];
      for (let index = 0; index < region.count; index += 1) {
        let angle = random() * Math.PI * 2;
        if (region.clusters) {
          const center = random() < .5 ? Math.PI / 3 : Math.PI * 5 / 3;
          angle = center + (random() - .5) * .85;
        }
        const distance = region.inner + random() * (region.outer - region.inner);
        const height = (random() - .5) * (region.key === "scattered" ? 4 : 1.6);
        positions.push(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({ color: region.color, size: .17, sizeAttenuation: true, transparent: true, opacity: region.opacity });
      const points = new THREE.Points(geometry, material);
      points.name = region.key;
      group.add(points);
    });
    scene.add(group);
    group.visible = true;
    return group;
  }

  function createComets() {
    const group = new THREE.Group();
    const definitions = [
      { name: "Halley", radius: 42, speed: .075, tilt: .18, color: 0x9be7ef },
      { name: "Encke", radius: 31, speed: .12, tilt: -.31, color: 0xffd6a1 },
      { name: "67P", radius: 49, speed: .055, tilt: .43, color: 0x9dd8ff }
    ];
    definitions.forEach((definition, index) => {
      const orbit = new THREE.Group();
      orbit.rotation.z = definition.tilt;
      orbit.rotation.y = index * 1.6;
      orbit.userData.orbitSpeed = definition.speed;
      const pathPoints = [];
      for (let step = 0; step < 160; step += 1) {
        const angle = (step / 160) * Math.PI * 2;
        pathPoints.push(new THREE.Vector3(Math.cos(angle) * definition.radius, 0, Math.sin(angle) * definition.radius * .57));
      }
      const path = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pathPoints),
        new THREE.LineBasicMaterial({ color: definition.color, transparent: true, opacity: .18 })
      );
      orbit.add(path);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), new THREE.MeshBasicMaterial({ color: definition.color }));
      head.position.set(definition.radius, 0, 0);
      orbit.add(head);
      const tailMaterial = new THREE.LineBasicMaterial({ color: definition.color, transparent: true, opacity: .36 });
      const tail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(definition.radius, 0, 0),
        new THREE.Vector3(definition.radius + 3.7, .05, 0)
      ]), tailMaterial);
      orbit.add(tail);
      group.add(orbit);
    });
    scene.add(group);
    return group;
  }

  function buildBodyList() {
    const list = document.getElementById("bodyList");
    const categories = [
      { name: "STAR & PLANETS", ids: ["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"] },
      { name: "MOONS & DWARF WORLDS", ids: ["moon", "ceres", "pluto"] }
    ];
    categories.forEach(category => {
      const heading = document.createElement("p");
      heading.className = "body-category";
      heading.textContent = category.name;
      list.appendChild(heading);
      category.ids.forEach(id => {
        const body = bodies.find(item => item.id === id);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "body-button";
        button.dataset.body = body.id;
        button.setAttribute("aria-pressed", "false");
        const swatch = document.createElement("i");
        swatch.className = "swatch";
        swatch.style.backgroundColor = body.color;
        const name = document.createElement("span");
        name.textContent = body.name.replace(/^The /, "");
        const index = document.createElement("span");
        index.className = "body-index";
        index.textContent = String(bodies.indexOf(body) + 1).padStart(2, "0");
        button.append(swatch, name, index);
        button.addEventListener("click", () => selectBody(body.id, true));
        list.appendChild(button);
      });
    });
  }

  function createSceneLabels() {
    labelLayer = document.createElement("div");
    labelLayer.className = "label-layer";
    sceneElement.appendChild(labelLayer);
    bodies.forEach(body => {
      const mesh = bodyMeshes.get(body.id);
      if (mesh && body.id !== "moon") createLabel(body, mesh);
    });
    const moon = bodyMeshes.get("moon");
    if (moon) createLabel({ id: "moon", name: "Moon" }, moon);
  }

  function selectBody(id, follow, showInfo = true) {
    const body = bodies.find(item => item.id === id);
    const mesh = bodyMeshes.get(id);
    if (!body || !mesh) return;
    selectedId = id;
    updateInfoCard(body);
    setInfoPopupVisible(showInfo);
    document.querySelectorAll(".body-button").forEach(button => {
      const active = button.dataset.body === id;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (follow) {
      focusedId = id;
      followPan.set(0, 0, 0);
      targetDistance = id === "sun" ? 65 : Math.max(8, Math.min(20, body.radius * 8));
      updateCameraMode();
    }
  }

  function setInfoPopupVisible(visible) {
    infoCard.hidden = !visible;
    infoBackdrop.hidden = !visible;
  }

  function updateInfoCard(body) {
    document.getElementById("bodyCategory").textContent = body.category;
    document.getElementById("bodyIndex").textContent = `${String(bodies.indexOf(body) + 1).padStart(2, "0")} / ${String(bodies.length).padStart(2, "0")}`;
    document.getElementById("bodyName").textContent = body.name;
    document.getElementById("bodyDescription").textContent = body.description;
    document.getElementById("bodyDiameter").textContent = body.diameter;
    document.getElementById("bodyDistance").textContent = body.distance;
    document.getElementById("moonsSummary").textContent = body.moons.length
      ? `Selected moons: ${body.moons.join(" · ")}`
      : body.type === "planet" ? "No known natural moons." : body.discovery;
  }

  function updateCameraMode() {
    const following = focusedId !== null;
    document.getElementById("cameraMode").textContent = following ? `FOLLOWING ${bodies.find(body => body.id === focusedId).name.toUpperCase()}` : "FREE CAMERA";
    document.getElementById("cameraMode").classList.toggle("is-following", following);
    document.getElementById("stopFollowBtn").disabled = !following;
    document.getElementById("followBodyBtn").textContent = following && focusedId === selectedId ? "STOP FOLLOWING BODY" : "FOLLOW SELECTED BODY";
  }

  function stopFollowing() {
    if (focusedId) {
      const mesh = bodyMeshes.get(focusedId);
      if (mesh) mesh.getWorldPosition(desiredTarget);
      desiredTarget.add(followPan);
      homeTarget.copy(desiredTarget);
    }
    focusedId = null;
    followPan.set(0, 0, 0);
    updateCameraMode();
  }

  function resetView() {
    focusedId = null;
    followPan.set(0, 0, 0);
    homeTarget.set(0, 0, 0);
    targetDistance = 108;
    theta = .53;
    phi = 1.12;
    updateCameraMode();
  }

  function updateFollowTarget() {
    if (focusedId) {
      const mesh = bodyMeshes.get(focusedId);
      if (mesh) {
        mesh.getWorldPosition(desiredTarget);
        desiredTarget.add(followPan);
      } else {
        desiredTarget.copy(homeTarget);
      }
    } else {
      desiredTarget.copy(homeTarget);
    }
  }

  function updateCamera(delta) {
    updateFollowTarget();
    target.lerp(desiredTarget, 1 - Math.pow(.001, delta));
    cameraDistance += (targetDistance - cameraDistance) * (1 - Math.pow(.001, delta));
    const sinPhi = Math.sin(phi);
    cameraOffset.set(
      Math.sin(theta) * sinPhi * cameraDistance,
      Math.cos(phi) * cameraDistance,
      Math.cos(theta) * sinPhi * cameraDistance
    );
    camera.position.copy(target).add(cameraOffset);
    camera.lookAt(target);
  }

  function updateKeyboard(delta) {
    if (!pressedKeys.size) return;
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0) forward.normalize();
    right.crossVectors(forward, worldUp).normalize();
    movement.set(0, 0, 0);
    if (pressedKeys.has("w")) movement.add(forward);
    if (pressedKeys.has("s")) movement.sub(forward);
    if (pressedKeys.has("d")) movement.add(right);
    if (pressedKeys.has("a")) movement.sub(right);
    if (movement.lengthSq() === 0) return;
    movement.normalize().multiplyScalar(Math.max(8, cameraDistance * .27) * delta);
    if (focusedId) followPan.add(movement);
    else homeTarget.add(movement);
  }

  function updateLabels() {
    if (!labelLayer) return;
    const width = sceneElement.clientWidth;
    const height = sceneElement.clientHeight;
    bodyLabels.forEach(({ element, mesh }) => {
      if (!showLabels) {
        element.hidden = true;
        return;
      }
      mesh.getWorldPosition(forward);
      forward.project(camera);
      const visible = forward.z > -1 && forward.z < 1 && Math.abs(forward.x) < 1 && Math.abs(forward.y) < 1;
      element.hidden = !visible;
      if (visible) element.style.transform = `translate(${(forward.x * .5 + .5) * width}px, ${(-forward.y * .5 + .5) * height}px) translate(-50%, -145%)`;
    });
  }

  function updateTour(delta) {
    if (!tour) return;
    tour.elapsed += delta;
    const phaseIndex = Math.min(3, Math.floor(tour.elapsed / 4));
    const phase = tour.phases[phaseIndex];
    document.getElementById("tourTitle").textContent = phase.title;
    document.getElementById("tourDescription").textContent = phase.description;
    document.getElementById("tourProgress").style.width = `${Math.min(100, tour.elapsed / 16 * 100)}%`;
    if (tour.elapsed >= 16) {
      document.getElementById("tourTitle").textContent = "Tour complete";
      document.getElementById("tourDescription").textContent = "The model exaggerates distances and sizes for visibility; real eclipse geometry is far more precise.";
      document.getElementById("tourProgress").style.width = "100%";
      tour = null;
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), .05);
    if (!paused) {
      orbitPivots.forEach(pivot => { pivot.rotation.y += pivot.userData.orbitSpeed * orbitSpeed * delta; });
      moonPivots.forEach(pivot => { pivot.rotation.y += pivot.userData.orbitSpeed * orbitSpeed * delta; });
      cometGroup.children.forEach(orbit => { orbit.rotation.y += orbit.userData.orbitSpeed * orbitSpeed * delta; });
      bodyMeshes.forEach((mesh, id) => {
        if (id !== "sun") mesh.rotation.y += .08 * orbitSpeed * delta;
      });
    }
    updateKeyboard(delta);
    updateCamera(delta);
    updateTour(delta);
    updateLabels();
    renderer.render(scene, camera);
  }

  function beginTour(kind) {
    const isSolar = kind === "solar";
    const phases = isSolar
      ? [
        { title: "1 · Set the scene", description: "A solar eclipse happens when the Moon passes between Earth and the Sun. Select Earth to follow the local view." },
        { title: "2 · The Moon crosses", description: "The Moon's shadow sweeps across a small part of Earth's surface. The alignment must be close to a new Moon." },
        { title: "3 · Totality", description: "From within the Moon's umbra, the bright solar disk is briefly covered. Never look at the real Sun without certified protection." },
        { title: "4 · The shadow moves on", description: "As the Moon continues along its orbit, the Sun becomes visible again. Most locations see only a partial eclipse." }
      ]
      : [
        { title: "1 · Set the scene", description: "A lunar eclipse occurs when Earth moves between the Sun and the Moon. The Moon must be near a full phase." },
        { title: "2 · Entering the penumbra", description: "The Moon first enters Earth's faint outer shadow. The dimming is subtle and can be hard to notice." },
        { title: "3 · Earth's umbra", description: "The Moon enters the darker central shadow. Sunlight filtered through Earth's atmosphere can tint it red." },
        { title: "4 · Leaving the shadow", description: "The Moon moves out of the umbra and penumbra. Unlike a solar eclipse, a lunar eclipse is safe to view." }
      ];
    document.getElementById("tourKind").textContent = isSolar ? "SOLAR ECLIPSE" : "LUNAR ECLIPSE";
    document.getElementById("tourCard").hidden = false;
    document.getElementById("tourProgress").style.width = "0%";
    tour = { elapsed: 0, phases };
    selectBody(isSolar ? "earth" : "moon", true, false);
  }

  function answerGuide(question) {
    const normalized = question.toLowerCase();
    const body = bodies.find(item => normalized.includes(item.name.toLowerCase().replace(/^the /, "")));
    if (body) {
      return `${body.name}: ${body.description} It is shown at ${body.distance} from the Sun in this simplified model.`;
    }
    if (normalized.includes("eclipse")) return "An eclipse occurs when the Sun, Earth, and Moon line up. Solar eclipses happen at new Moon; lunar eclipses happen at full Moon.";
    if (normalized.includes("belt") || normalized.includes("asteroid")) return "The asteroid belt lies mainly between Mars and Jupiter. The model also marks Jupiter's Trojan regions, the Kuiper Belt, and scattered icy objects.";
    if (normalized.includes("scale") || normalized.includes("distance")) return "The model uses compressed distances and enlarged worlds so the planets remain visible. It is an educational visualization, not a scale model.";
    if (normalized.includes("control") || normalized.includes("move")) return "Left-drag to orbit, right-drag to pan, scroll to zoom, and use WASD to move. Select a body to follow it; press R to reset the camera.";
    return "I work offline and can answer about the planets listed here, eclipses, asteroid regions, or the camera controls. Try asking about Earth, Saturn, or Pluto.";
  }

  function appendChatMessage(text, className) {
    const message = document.createElement("p");
    message.className = className;
    message.textContent = text;
    document.getElementById("chatMessages").appendChild(message);
    message.scrollIntoView({ block: "nearest" });
  }

  const beltGroup = createBelts();
  const cometGroup = createComets();
  createStars();
  scene.add(new THREE.AmbientLight(0x8996b0, .34));
  createSun();
  bodies.filter(body => body.id !== "sun" && body.id !== "moon").forEach(createPlanet);
  buildBodyList();
  selectBody("sun", false, false);
  updateCameraMode();

  document.querySelectorAll(".toggle-button").forEach(button => {
    button.addEventListener("click", () => {
      const key = button.dataset.toggle;
      toggles[key] = !toggles[key];
      button.classList.toggle("is-active", toggles[key]);
      button.setAttribute("aria-pressed", String(toggles[key]));
      if (key === "orbits") scene.children.forEach(child => {
        if (child.type === "LineLoop") child.visible = toggles.orbits;
      });
      if (key === "moons") moonPivots.forEach(pivot => { pivot.visible = toggles.moons; });
      if (key === "belts") beltGroup.visible = toggles.belts;
      if (key === "comets") cometGroup.visible = toggles.comets;
    });
  });

  document.getElementById("labelsToggle").addEventListener("click", event => {
    showLabels = !showLabels;
    event.currentTarget.textContent = showLabels ? "Labels on" : "Labels off";
    event.currentTarget.setAttribute("aria-pressed", String(showLabels));
    bodyLabels.forEach(({ element }) => { element.hidden = !showLabels; });
  });

  document.getElementById("speedControl").addEventListener("input", event => {
    orbitSpeed = Number(event.currentTarget.value);
    document.getElementById("speedValue").textContent = `${orbitSpeed.toFixed(1)}×`;
  });

  document.getElementById("glowControl").addEventListener("input", event => {
    const glow = Number(event.currentTarget.value);
    document.getElementById("glowValue").textContent = `${glow}%`;
    glowSprites.forEach(sprite => {
      sprite.material.opacity = glow / 100;
      sprite.scale.setScalar(22 + glow * .19);
    });
  });

  function syncPauseButtons() {
    document.getElementById("pauseBtn").setAttribute("aria-pressed", String(paused));
    document.getElementById("motionToggle").setAttribute("aria-pressed", String(paused));
    document.getElementById("pauseIcon").textContent = paused ? "▶" : "Ⅱ";
    document.getElementById("pauseLabel").textContent = paused ? "Resume" : "Pause";
    document.getElementById("motionIcon").textContent = paused ? "▶" : "Ⅱ";
    document.getElementById("motionLabel").textContent = paused ? "RESUME" : "PAUSE";
  }
  function togglePause() {
    paused = !paused;
    syncPauseButtons();
  }
  document.getElementById("pauseBtn").addEventListener("click", togglePause);
  document.getElementById("motionToggle").addEventListener("click", togglePause);
  document.getElementById("resetView").addEventListener("click", resetView);
  document.getElementById("closeInfoBtn").addEventListener("click", () => {
    setInfoPopupVisible(false);
  });
  document.getElementById("stopFollowBtn").addEventListener("click", stopFollowing);
  document.getElementById("followBodyBtn").addEventListener("click", () => {
    if (focusedId === selectedId) stopFollowing();
    else selectBody(selectedId, true);
  });
  document.getElementById("missionToggle").addEventListener("click", event => {
    const content = document.getElementById("missionContent");
    content.hidden = !content.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!content.hidden));
    event.currentTarget.textContent = content.hidden ? "Open" : "Close";
  });

  document.getElementById("solarTourBtn").addEventListener("click", () => beginTour("solar"));
  document.getElementById("lunarTourBtn").addEventListener("click", () => beginTour("lunar"));
  document.getElementById("closeTourBtn").addEventListener("click", () => {
    tour = null;
    document.getElementById("tourCard").hidden = true;
  });

  document.getElementById("hideUiBtn").addEventListener("click", () => {
    setInfoPopupVisible(false);
    document.querySelectorAll(".topbar, .intro, .control-rail, .bottom-bar, .chat-panel, .chat-toggle").forEach(element => { element.hidden = true; });
    document.getElementById("showUiBtn").hidden = false;
  });
  document.getElementById("showUiBtn").addEventListener("click", () => {
    document.querySelectorAll(".topbar, .intro, .control-rail, .bottom-bar, .chat-toggle").forEach(element => { element.hidden = false; });
    document.getElementById("chatPanel").hidden = true;
    document.getElementById("showUiBtn").hidden = true;
  });

  document.getElementById("chatToggle").addEventListener("click", () => {
    const panel = document.getElementById("chatPanel");
    panel.hidden = !panel.hidden;
    document.getElementById("chatToggle").setAttribute("aria-expanded", String(!panel.hidden));
    document.querySelector("#chatToggle span").textContent = panel.hidden ? "+" : "−";
  });
  document.getElementById("closeChatBtn").addEventListener("click", () => {
    document.getElementById("chatPanel").hidden = true;
    document.getElementById("chatToggle").setAttribute("aria-expanded", "false");
    document.querySelector("#chatToggle span").textContent = "+";
  });
  document.getElementById("chatForm").addEventListener("submit", event => {
    event.preventDefault();
    const input = document.getElementById("chatInput");
    const question = input.value.trim();
    if (!question) return;
    appendChatMessage(question, "user-message");
    appendChatMessage(answerGuide(question), "guide-message");
    input.value = "";
  });

  renderer.domElement.addEventListener("pointerdown", event => {
    if (event.button !== 0 && event.button !== 2) return;
    drag = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, button: event.button };
    isDragging = false;
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", event => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) isDragging = true;
    if (!isDragging) return;
    if (drag.button === 0) {
      theta -= dx * .005;
      phi = THREE.MathUtils.clamp(phi - dy * .005, .08, Math.PI - .08);
    } else {
      camera.getWorldDirection(forward);
      right.setFromMatrixColumn(camera.matrix, 0).normalize();
      const cameraUp = camera.up.clone().normalize();
      const scale = cameraDistance * .0017;
      movement.copy(right).multiplyScalar(-dx * scale).addScaledVector(cameraUp, dy * scale);
      if (focusedId) followPan.add(movement);
      else homeTarget.add(movement);
    }
  });
  renderer.domElement.addEventListener("pointerup", event => {
    if (!drag) return;
    if (drag.button === 0 && !isDragging) {
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(pickTargets, false)[0];
      if (hit && hit.object.userData.bodyId) selectBody(hit.object.userData.bodyId, true);
    }
    drag = null;
    isDragging = false;
  });
  renderer.domElement.addEventListener("pointercancel", () => { drag = null; isDragging = false; });
  renderer.domElement.addEventListener("wheel", event => {
    event.preventDefault();
    targetDistance = THREE.MathUtils.clamp(targetDistance * (1 + Math.sign(event.deltaY) * .12), 4, 240);
  }, { passive: false });

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && !infoCard.hidden) {
      setInfoPopupVisible(false);
      return;
    }
    if (event.key.toLowerCase() === "r" && !event.repeat && !isEditableTarget(event.target)) {
      resetView();
      return;
    }
    if (["w", "a", "s", "d"].includes(event.key.toLowerCase()) && !isEditableTarget(event.target)) {
      pressedKeys.add(event.key.toLowerCase());
      event.preventDefault();
    }
  });
  window.addEventListener("keyup", event => { pressedKeys.delete(event.key.toLowerCase()); });
  window.addEventListener("blur", () => pressedKeys.clear());
  window.addEventListener("resize", () => {
    const width = sceneElement.clientWidth;
    const height = sceneElement.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });

  function isEditableTarget(element) {
    return element instanceof HTMLElement && (element.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName));
  }

  function initialize() {
    if (!renderer.getContext()) {
      errorElement.hidden = false;
      errorElement.textContent = "This browser could not create a WebGL context. Try enabling hardware acceleration or using a browser with WebGL support.";
      return;
    }
    createSceneLabels();
    animate();
    syncPauseButtons();
    showNotice("Offline mode · local textures · no account or API key required");
  }

  initialize();
})();
