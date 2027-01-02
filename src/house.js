import * as THREE from 'three';
import { smoothstep } from './noise.js';
import { woodTexture, plasterTexture, shojiTexture, roofTexture, stoneTexture, glowTexture } from './textures.js';
import { terrainHeight } from './terrain.js';
import { makeGlowSprite } from './props.js';

let MATS = null;

function materials() {
  if (MATS) return MATS;
  const wood = woodTexture(7, '#5b4130');
  const darkWood = woodTexture(13, '#3e2c20');
  MATS = {
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.85 }),
    darkWood: new THREE.MeshStandardMaterial({ map: darkWood, roughness: 0.8 }),
    plaster: new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.95 }),
    roof: new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.82, side: THREE.DoubleSide }),
    stone: new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 1 }),
    shoji: new THREE.MeshStandardMaterial({
      map: shojiTexture(),
      emissive: new THREE.Color('#ffb45e'),
      emissiveMap: shojiTexture(),
      emissiveIntensity: 0,
      roughness: 0.9,
    }),
    lantern: new THREE.MeshStandardMaterial({
      color: '#f6e3c1',
      emissive: new THREE.Color('#ff8c42'),
      emissiveIntensity: 0.12,
      roughness: 0.7,
    }),
    bulb: new THREE.MeshStandardMaterial({
      color: '#ffe9c4',
      emissive: new THREE.Color('#ffb45e'),
      emissiveIntensity: 0.1,
      roughness: 0.6,
    }),
  };
  return MATS;
}

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function roofGeometry({ lx, lz, eaveY, ridgeY, hipStart = 0.42, curve = 0.62, upturn = 0.55, nx = 44, nz = 30 }) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let ix = 0; ix <= nx; ix++) {
    const x = (ix / nx - 0.5) * lx;
    const tx = Math.abs(x) / (lx / 2);
    const hip = smoothstep(hipStart, 1.0, tx);
    for (let iz = 0; iz <= nz; iz++) {
      const z = (iz / nz - 0.5) * lz;
      const tz = Math.abs(z) / (lz / 2);
      const base = ridgeY - (ridgeY - eaveY) * Math.pow(tz, curve);
      let y = eaveY + (base - eaveY) * (1 - 0.94 * hip);
      const edge = smoothstep(0.72, 1.0, tz);
      const corner = 0.35 + 0.65 * smoothstep(0.55, 1.0, tx);
      y += upturn * edge * edge * corner;
      positions.push(x, y, z);
      uvs.push((ix / nx) * 5, (iz / nz) * 2.5);
    }
  }
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const a = ix * (nz + 1) + iz;
      const b = a + nz + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createHouse({ x, z, rotY = 0, scale = 1, withLights = true }) {
  const base = materials();
  const M = {
    ...base,
    shoji: base.shoji.clone(),
    lantern: base.lantern.clone(),
    bulb: base.bulb.clone(),
  };
  const group = new THREE.Group();
  const W = 11;
  const D = 8;
  const wallH = 2.9;
  const floorY = 1.16;
  const wallTop = floorY + wallH;
  const interactives = [];

  box(W + 0.8, 1.0, D + 0.8, M.stone, 0, 0.5, 0, group);
  box(W + 2.6, 0.16, D + 2.6, M.wood, 0, floorY - 0.08, 0, group);

  const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.05, 7);
  for (let px = -W / 2 - 1; px <= W / 2 + 1; px += 2.6) {
    for (const pz of [-D / 2 - 1.1, D / 2 + 1.1]) {
      const p = new THREE.Mesh(postGeo, M.darkWood);
      p.position.set(px, 0.55, pz);
      p.castShadow = true;
      group.add(p);
    }
  }

  box(W, 1.15, D, M.wood, 0, floorY + 0.575, 0, group);
  box(W, wallH - 1.15, D, M.plaster, 0, floorY + 1.15 + (wallH - 1.15) / 2, 0, group);

  const pillarGeo = new THREE.BoxGeometry(0.24, wallH, 0.24);
  for (const px of [-W / 2, -W / 6, W / 6, W / 2]) {
    for (const pz of [-D / 2, D / 2]) {
      const p = new THREE.Mesh(pillarGeo, M.darkWood);
      p.position.set(px, floorY + wallH / 2, pz);
      p.castShadow = true;
      group.add(p);
    }
  }
  for (const pz of [-D / 4, D / 4]) {
    for (const px of [-W / 2, W / 2]) {
      const p = new THREE.Mesh(pillarGeo, M.darkWood);
      p.position.set(px, floorY + wallH / 2, pz);
      p.castShadow = true;
      group.add(p);
    }
  }

  const panelW = W / 4 - 0.14;
  for (let i = 0; i < 4; i++) {
    const px = -W / 2 + W / 8 + i * (W / 4);
    for (const side of [1, -1]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(panelW, 2.05), M.shoji);
      panel.position.set(px, floorY + 1.12, side * (D / 2 + 0.02));
      if (side < 0) panel.rotation.y = Math.PI;
      group.add(panel);
      interactives.push(panel);
    }
  }
  for (const side of [1, -1]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(D / 2 - 0.3, 1.7), M.shoji);
    panel.position.set(side * (W / 2 + 0.02), floorY + 1.25, 0);
    panel.rotation.y = side * Math.PI / 2;
    group.add(panel);
    interactives.push(panel);
  }

  const mainRoof = new THREE.Mesh(
    roofGeometry({ lx: W + 3.2, lz: D + 3.4, eaveY: wallTop + 0.15, ridgeY: wallTop + 2.5 }),
    M.roof
  );
  mainRoof.castShadow = true;
  mainRoof.receiveShadow = true;
  group.add(mainRoof);
  box(6.8, 0.26, 0.42, M.roof, 0, wallTop + 2.56, 0, group);

  const porch = new THREE.Mesh(
    roofGeometry({ lx: W + 1.4, lz: 3.1, eaveY: wallTop - 0.25, ridgeY: wallTop + 0.75, upturn: 0.3, nx: 32, nz: 14 }),
    M.roof
  );
  porch.position.z = D / 2 + 0.85;
  porch.castShadow = true;
  group.add(porch);

  const porchPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 2.6, 7);
  for (const px of [-W / 2 + 0.6, -W / 6, W / 6, W / 2 - 0.6]) {
    const p = new THREE.Mesh(porchPostGeo, M.darkWood);
    p.position.set(px, floorY + 1.3, D / 2 + 2.1);
    p.castShadow = true;
    group.add(p);
  }

  box(2.2, 0.32, 0.9, M.stone, 0, 0.16, D / 2 + 1.9, group);
  box(2.2, 0.32, 0.7, M.stone, 0, 0.48, D / 2 + 1.75, group);

  const glowTex = glowTexture();
  const sprites = [];
  const lanternGeo = new THREE.SphereGeometry(0.27, 18, 14);
  for (const px of [-3.4, 3.4]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5), M.darkWood);
    cord.position.set(px, wallTop - 0.05, D / 2 + 2.0);
    group.add(cord);
    const lantern = new THREE.Mesh(lanternGeo, M.lantern);
    lantern.position.set(px, wallTop - 0.55, D / 2 + 2.0);
    lantern.scale.y = 1.3;
    group.add(lantern);
    interactives.push(lantern);
    const sprite = makeGlowSprite('#ff9a4d', 1.9, glowTex);
    sprite.position.copy(lantern.position);
    group.add(sprite);
    sprites.push(sprite);
  }

  const stringGroup = new THREE.Group();
  const bulbGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const cordPoints = [];
  const bulbCount = 11;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const bx = -W / 2 + 0.6 + t * (W - 1.2);
    const sag = Math.sin(t * Math.PI) * 0.32;
    const by = wallTop - 0.12 - sag;
    const bz = D / 2 + 2.1;
    cordPoints.push(new THREE.Vector3(bx, by + 0.06, bz));
    const bulb = new THREE.Mesh(bulbGeo, M.bulb);
    bulb.position.set(bx, by, bz);
    stringGroup.add(bulb);
    const sprite = makeGlowSprite('#ffb45e', 0.5, glowTex);
    sprite.position.set(bx, by, bz);
    stringGroup.add(sprite);
    sprites.push(sprite);
  }
  const cordGeo = new THREE.BufferGeometry().setFromPoints(cordPoints);
  stringGroup.add(new THREE.Line(cordGeo, new THREE.LineBasicMaterial({ color: '#2a1f16' })));
  group.add(stringGroup);

  const lights = [];
  if (withLights) {
    const porchLight = new THREE.PointLight('#ff9a4d', 0, 16, 1.8);
    porchLight.position.set(0, wallTop - 0.4, D / 2 + 1.4);
    group.add(porchLight);
    lights.push({ light: porchLight, max: 18 });
    const interior = new THREE.PointLight('#ffb45e', 0, 20, 1.8);
    interior.position.set(0, floorY + 1.7, 0);
    group.add(interior);
    lights.push({ light: interior, max: 12 });
  }

  group.position.set(x, terrainHeight(x, z) - 0.05, z);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);

  const api = {
    group,
    lightsOn: true,
    setLightsOn(on) { api.lightsOn = on; },
    isLightsOn() { return api.lightsOn; },
    updateNight(n) {
      const eff = n * (api.lightsOn ? 1 : 0);
      M.shoji.emissiveIntensity = eff * 1.35;
      M.lantern.emissiveIntensity = 0.12 + eff * 2.4;
      M.bulb.emissiveIntensity = 0.1 + eff * 2.8;
      for (const { light, max } of lights) light.intensity = eff * max;
      for (const s of sprites) s.material.opacity = eff * 0.85;
    },
  };
  for (const mesh of interactives) {
    mesh.userData.interaction = { label: 'House lights', kind: 'house', ref: api };
  }

  return api;
}
