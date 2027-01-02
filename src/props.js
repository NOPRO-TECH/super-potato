import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTexture, woodTexture, stoneTexture } from './textures.js';
import { terrainHeight, WATER_LEVEL } from './terrain.js';
import { mulberry32 } from './noise.js';

let GLOW_TEX = null;
export function makeGlowSprite(color, scale, tex = null) {
  if (!GLOW_TEX) GLOW_TEX = glowTexture();
  const mat = new THREE.SpriteMaterial({
    map: tex || GLOW_TEX,
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(scale);
  return sprite;
}

const vermilion = new THREE.MeshStandardMaterial({ color: '#cf3f26', roughness: 0.55 });
const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 1, color: '#b5afa2' });
const darkStone = new THREE.MeshStandardMaterial({ color: '#7d7468', roughness: 1, flatShading: true });
const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(31, '#6b4f37'), roughness: 0.85 });

export function createTorii({ x, z, rotY = 0, scale = 1 }) {
  const group = new THREE.Group();
  const pillarGeo = new THREE.CylinderGeometry(0.2, 0.27, 5.6, 12);
  for (const px of [-1.7, 1.7]) {
    const p = new THREE.Mesh(pillarGeo, vermilion);
    p.position.set(px, 2.8, 0);
    p.castShadow = true;
    group.add(p);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.4, 12), darkStone);
    base.position.set(px, 0.2, 0);
    group.add(base);
  }
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.3, 0.55), vermilion);
  kasagi.position.y = 5.55;
  kasagi.castShadow = true;
  group.add(kasagi);
  const kasagiTop = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.16, 0.65), vermilion);
  kasagiTop.position.y = 5.78;
  group.add(kasagiTop);
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 0.36), vermilion);
  nuki.position.y = 4.35;
  nuki.castShadow = true;
  group.add(nuki);
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.14), darkStone);
  plaque.position.y = 4.95;
  group.add(plaque);

  group.position.set(x, terrainHeight(x, z) - 0.1, z);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);
  group.traverse((o) => {
    if (o.isMesh) o.userData.interaction = { label: 'Torii gate', kind: 'torii' };
  });
  return group;
}

export function createStoneLantern({ x, z, scale = 1, withLight = false }) {
  const group = new THREE.Group();
  const add = (geo, mat, y) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    group.add(m);
    return m;
  };
  add(new THREE.CylinderGeometry(0.36, 0.46, 0.28, 8), stoneMat, 0.14);
  add(new THREE.CylinderGeometry(0.12, 0.16, 0.95, 8), stoneMat, 0.75);
  add(new THREE.CylinderGeometry(0.34, 0.26, 0.16, 8), stoneMat, 1.3);
  const fireboxMat = new THREE.MeshStandardMaterial({
    color: '#e8dcc0',
    emissive: new THREE.Color('#ff9a4d'),
    emissiveIntensity: 0.1,
    roughness: 0.8,
  });
  const firebox = add(new THREE.BoxGeometry(0.38, 0.36, 0.38), fireboxMat, 1.56);
  const roof = add(new THREE.ConeGeometry(0.46, 0.3, 4), stoneMat, 1.9);
  roof.rotation.y = Math.PI / 4;
  add(new THREE.SphereGeometry(0.09, 8, 6), stoneMat, 2.12);

  const sprite = makeGlowSprite('#ff9a4d', 1.5);
  sprite.position.y = 1.56;
  group.add(sprite);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight('#ff9a4d', 0, 12, 1.8);
    light.position.y = 1.6;
    group.add(light);
  }

  group.position.set(x, terrainHeight(x, z), z);
  group.scale.setScalar(scale);

  const api = {
    group,
    on: true,
    setOn(on) { api.on = on; },
    isOn() { return api.on; },
    updateNight(n) {
      const eff = n * (api.on ? 1 : 0);
      fireboxMat.emissiveIntensity = 0.1 + eff * 2.6;
      sprite.material.opacity = eff * 0.8;
      if (light) light.intensity = eff * 9;
    },
  };
  firebox.userData.interaction = { label: 'Stone lantern', kind: 'lantern', ref: api };
  return api;
}

export function scatterRocks(count = 26, seed = 808) {
  const rand = mulberry32(seed);
  const geos = [];
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 60) {
    guard++;
    const angle = rand() * Math.PI * 2;
    const dist = 12 + rand() * 95;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = terrainHeight(x, z);
    if (y < -0.4 || y > 1.1) continue;
    const s = 0.25 + rand() * 0.75;
    const geo = new THREE.DodecahedronGeometry(s, 0);
    geo.scale(1, 0.55 + rand() * 0.4, 1);
    geo.rotateY(rand() * Math.PI);
    geo.rotateX(rand() * 0.4);
    geo.translate(x, y + s * 0.25, z);
    geos.push(geo);
    placed++;
  }
  const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  const mesh = new THREE.Mesh(merged, darkStone);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createDock({ x, z, rotY = 0 }) {
  const group = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.34), woodMat);
    plank.position.set(0, 0.42, i * 0.42);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }
  for (const px of [-0.75, 0.75]) {
    for (const pz of [0.4, 2.0, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.5, 7), woodMat);
      post.position.set(px, 0.05, pz);
      group.add(post);
    }
  }
  group.position.set(x, WATER_LEVEL, z);
  group.rotation.y = rotY;
  return group;
}

export function createBoat({ x, z, rotY = 0 }) {
  const group = new THREE.Group();
  const hullGeo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({
    map: woodTexture(41, '#7a5a3c'),
    roughness: 0.8,
    side: THREE.DoubleSide,
  }));
  hull.scale.set(0.75, 0.55, 2.3);
  hull.position.y = 0.42;
  group.add(hull);
  for (const pz of [-0.7, 0.7]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.3), woodMat);
    seat.position.set(0, 0.5, pz);
    group.add(seat);
  }
  group.position.set(x, WATER_LEVEL, z);
  group.rotation.y = rotY;

  const api = {
    group,
    rockT: 0,
    rock() { api.rockT = 1; },
    update(dt) {
      if (api.rockT > 0) {
        api.rockT = Math.max(0, api.rockT - dt * 0.45);
        group.rotation.z = Math.sin(api.rockT * 22) * 0.09 * api.rockT;
      } else {
        group.rotation.z = 0;
      }
    },
  };
  hull.userData.interaction = { label: 'Rowboat', kind: 'boat', ref: api };
  return api;
}

export function createFloatingLanterns(count = 14, seed = 1234) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const items = [];
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 36 + rand() * 55;
    const mat = new THREE.MeshStandardMaterial({
      color: '#f6e3c1',
      emissive: new THREE.Color('#ff8c42'),
      emissiveIntensity: 0.1,
      roughness: 0.7,
    });
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 10), mat);
    lantern.position.set(Math.cos(angle) * dist, WATER_LEVEL + 0.17, Math.sin(angle) * dist);
    group.add(lantern);
    const sprite = makeGlowSprite('#ff9a4d', 2.0);
    sprite.position.copy(lantern.position);
    sprite.position.y += 0.1;
    group.add(sprite);
    const item = {
      lantern,
      sprite,
      mat,
      on: true,
      phase: rand() * Math.PI * 2,
      speed: 0.02 + rand() * 0.03,
      radius: dist,
      angle,
      setOn(on) { item.on = on; },
      isOn() { return item.on; },
    };
    lantern.userData.interaction = { label: 'Floating lantern', kind: 'lantern', ref: item };
    items.push(item);
  }
  return {
    group,
    update(time, night, dt) {
      for (const it of items) {
        it.angle += it.speed * dt;
        it.lantern.position.x = Math.cos(it.angle) * it.radius;
        it.lantern.position.z = Math.sin(it.angle) * it.radius;
        it.lantern.position.y = WATER_LEVEL + 0.17 + Math.sin(time * 0.8 + it.phase) * 0.05;
        it.sprite.position.copy(it.lantern.position);
        it.sprite.position.y += 0.1;
        const eff = night * (it.on ? 1 : 0);
        it.mat.emissiveIntensity = 0.1 + eff * 2.4;
        it.sprite.material.opacity = eff * 0.75;
      }
    },
  };
}
