import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Water } from 'three/addons/objects/Water.js';
import { createTerrain, createMountains, terrainHeight, ISLANDS } from './terrain.js';
import { createHouse } from './house.js';
import { createSakuraField } from './trees.js';
import { createTorii, createStoneLantern, scatterRocks, createDock, createBoat, createFloatingLanterns } from './props.js';
import { createPetals, createFireflies, createPetalBursts } from './particles.js';
import { createSkyRig } from './sky.js';
import { CameraRig, VIEWS } from './cameraRig.js';
import { createUI } from './ui.js';
import { waterNormalTexture } from './textures.js';
import { mulberry32 } from './noise.js';
import { FirstPersonController } from './fp.js';
import { InteractionManager } from './interaction.js';
import { playChime } from './audio.js';

async function init() {
  const params = new URLSearchParams(location.search);
  const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const quality = isMobile
    ? { waterRT: 256, shadowSize: 1024, petals: 500, stars: 700, fireflies: 70, blossom: 0.5, pixelRatio: 1.5 }
    : { waterRT: 1024, shadowSize: 2048, petals: 1400, stars: 1500, fireflies: 160, blossom: 1, pixelRatio: 2 };

  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality.pixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 20000);
  camera.position.set(...VIEWS.aerial.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3;
  controls.maxDistance = 240;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.target.set(...VIEWS.aerial.target);
  controls.screenSpacePanning = false;

  const rig = new CameraRig(camera, controls);

  scene.add(createTerrain());
  scene.add(createMountains());

  const water = new Water(new THREE.PlaneGeometry(1500, 1500), {
    textureWidth: quality.waterRT,
    textureHeight: quality.waterRT,
    waterNormals: waterNormalTexture(),
    sunDirection: new THREE.Vector3(0, 1, 0),
    sunColor: 0xffffff,
    waterColor: 0x0f4552,
    distortionScale: 1.6,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  scene.add(water);

  const skyRig = createSkyRig(scene, renderer, { shadowSize: quality.shadowSize, starCount: quality.stars });

  const nightUpdaters = [];
  const houses = [
    createHouse({ x: 0, z: 0, rotY: 0.35, scale: 1, withLights: true }),
    createHouse({ x: 66, z: -74, rotY: 2.4, scale: 0.72, withLights: false }),
    createHouse({ x: -78, z: -46, rotY: 0.6, scale: 0.32, withLights: false }),
  ];
  for (const h of houses) {
    scene.add(h.group);
    nightUpdaters.push(h.updateNight);
  }

  const toriiIsland = ISLANDS.find((i) => i.name === 'torii');
  const toMain = Math.atan2(0 - toriiIsland.x, 0 - toriiIsland.z);
  const toriiX = toriiIsland.x + Math.sin(toMain) * toriiIsland.r * 0.72;
  const toriiZ = toriiIsland.z + Math.cos(toMain) * toriiIsland.r * 0.72;
  scene.add(createTorii({ x: toriiX, z: toriiZ, rotY: toMain, scale: 1.15 }));

  const lanternSpots = [
    { x: 7.5, z: 6.5, withLight: false },
    { x: -8, z: 5, withLight: false },
    { x: toriiX + 2.5, z: toriiZ + 1.5, withLight: true },
    { x: 36, z: 90, withLight: true },
    { x: 60, z: -68, withLight: false },
  ];
  for (const spot of lanternSpots) {
    const lantern = createStoneLantern(spot);
    scene.add(lantern.group);
    nightUpdaters.push(lantern.updateNight);
  }

  scene.add(scatterRocks(26));
  scene.add(createDock({ x: 10, z: 23, rotY: 0.35 }));
  const boat = createBoat({ x: 13.5, z: 28.5, rotY: 0.9 });
  scene.add(boat.group);
  const floating = createFloatingLanterns(isMobile ? 8 : 14);
  scene.add(floating.group);

  const rand = mulberry32(600613);
  const treeSpots = [];
  let guard = 0;
  while (treeSpots.length < 16 && guard < 400) {
    guard++;
    const angle = rand() * Math.PI * 2;
    const dist = 12 + rand() * 15;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (Math.abs(x) < 10 && Math.abs(z) < 8) continue;
    if (Math.hypot(x - 10, z - 23) < 5) continue;
    const ang = Math.atan2(x, z);
    let diff = Math.abs(ang - 0.35) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.85 && dist > 9) continue;
    if (terrainHeight(x, z) < 0.7) continue;
    if (treeSpots.some((s) => Math.hypot(s.x - x, s.z - z) < 4.5)) continue;
    treeSpots.push({ x, z, scale: 0.85 + rand() * 0.5 });
  }
  const toriiTreeSpots = [
    { x: -74.5, z: -52.1, scale: 0.9 },
    { x: -81.5, z: -39.9, scale: 0.8 },
  ];
  for (const island of ISLANDS) {
    if (island.name === 'main') continue;
    if (island.name === 'torii') {
      treeSpots.push(...toriiTreeSpots);
      continue;
    }
    const n = island.name === 'grove' ? 5 : island.name === 'rocks' ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = rand() * island.r * 0.55;
      const x = island.x + Math.cos(angle) * dist;
      const z = island.z + Math.sin(angle) * dist;
      if (terrainHeight(x, z) < 0.7) continue;
      treeSpots.push({ x, z, scale: 0.7 + rand() * 0.45 });
    }
  }
  scene.add(createSakuraField(treeSpots, { quality: quality.blossom, timeUniform: skyRig.timeUniform }));

  scene.add(createPetals(quality.petals, skyRig.timeUniform));
  scene.add(createFireflies(quality.fireflies, skyRig.nightUniform, skyRig.timeUniform));
  const bursts = createPetalBursts();
  scene.add(bursts.points);

  const fp = new FirstPersonController(camera, renderer.domElement, {
    onExit: () => {
      controls.enabled = true;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      controls.target.copy(camera.position).addScaledVector(dir, 12);
      controls.update();
      ui.setFP(false);
    },
  });
  fp.obstacles.push(
    { x: 0, z: 0, rotY: 0.35, hx: 5.8, hz: 4.3 },
    { x: 66, z: -74, rotY: 2.4, hx: 4.2, hz: 3.1 }
  );

  const interaction = new InteractionManager({
    camera,
    domElement: renderer.domElement,
    scene,
    isFP: () => fp.active,
    onPrompt: (label) => ui.setPrompt(label),
    onHover: (label) => ui.setHover(label),
    handlers: {
      lantern: (data) => {
        const ref = data.ref;
        ref.setOn(!ref.isOn());
        ui.toast(ref.isOn() ? 'Lantern lit' : 'Lantern dimmed');
      },
      house: (data) => {
        const ref = data.ref;
        ref.setLightsOn(!ref.isLightsOn());
        ui.toast(ref.isLightsOn() ? 'House lights on' : 'House lights off');
      },
      tree: (data, hit) => bursts.spawn(hit.point, 46),
      torii: () => {
        playChime();
        ui.toast('A shrine bell rings…');
      },
      boat: (data) => {
        data.ref.rock();
        ui.toast('The boat rocks gently');
      },
    },
  });

  function enterFP() {
    if (fp.active) return;
    fp.enter();
    controls.enabled = false;
    ui.setFP(true);
    ui.toast('First person — WASD to walk, drag to look, E to interact');
  }
  function exitFP() {
    fp.exit();
  }

  const ui = createUI({
    onView: (v) => {
      if (fp.active) exitFP();
      rig.goTo(v);
    },
    onToggleTime: () => skyRig.toggle(),
    onToggleFP: () => (fp.active ? exitFP() : enterFP()),
  });
  ui.setJoystickHandler((x, y) => fp.setMoveInput(x, y));

  addEventListener('keydown', (e) => {
    if (fp.active && e.code === 'KeyE') interaction.interactCenter();
  });

  const initialView = VIEWS[params.get('view')] ? params.get('view') : 'aerial';
  rig.goTo(initialView, true);
  ui.setActiveView(initialView);
  if (params.get('time') === 'night') {
    skyRig.setDay(false, true);
    ui.setNightUI(true);
  }

  window.__setTime = (t) => {
    skyRig.setDay(t === 'day', true);
    ui.setNightUI(t !== 'day');
  };
  window.__setView = (v) => {
    if (!VIEWS[v]) return;
    if (fp.active) exitFP();
    rig.goTo(v, true);
    ui.setActiveView(v);
  };
  window.__setFP = (on) => (on ? enterFP() : exitFP());
  window.__app = { fp, interaction, skyRig, camera };
  window.__interactableScreenPos = (label) => {
    const target = interaction.targets.find((t) => t.userData.interaction.label === label);
    if (!target) return null;
    const pos = new THREE.Vector3();
    target.getWorldPosition(pos);
    pos.project(camera);
    return {
      x: (pos.x * 0.5 + 0.5) * innerWidth,
      y: (-pos.y * 0.5 + 0.5) * innerHeight,
      inFront: pos.z < 1,
    };
  };

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const clock = new THREE.Clock();
  let elapsed = 0;
  let ready = false;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    skyRig.timeUniform.value = elapsed;
    const env = skyRig.update(dt);

    if (fp.active) {
      fp.update(dt);
    } else {
      rig.update(dt);
      controls.update();
    }
    interaction.update(dt);
    bursts.update(dt, elapsed);
    boat.update(dt);

    water.material.uniforms.time.value += dt * 0.5;
    water.material.uniforms.sunDirection.value.copy(env.lightDir);
    water.material.uniforms.sunColor.value.copy(env.lightColor);
    water.material.uniforms.waterColor.value.copy(env.waterColor);

    for (const f of nightUpdaters) f(env.night);
    floating.update(elapsed, env.night, dt);

    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      window.__APP_READY__ = true;
      ui.ready();
    }
  });
}

init().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) {
    loading.classList.add('error');
    loading.querySelector('.spinner')?.remove();
    document.getElementById('loading-text').textContent =
      'Could not start the 3D scene: ' + (err.message || err);
  }
});
