import * as THREE from 'three';
import { createNoise2D, fbm, smoothstep, clamp } from './noise.js';

export const WATER_LEVEL = 0;

export const ISLANDS = [
  { x: 0, z: 0, r: 30, h: 3.2, name: 'main' },
  { x: -78, z: -46, r: 13, h: 2.4, name: 'torii' },
  { x: 66, z: -74, r: 12, h: 2.1, name: 'house2' },
  { x: 32, z: 94, r: 15, h: 2.8, name: 'grove' },
  { x: -98, z: 64, r: 9, h: 1.7, name: 'rocks' },
];

const noise = createNoise2D(20240501);
const detailNoise = createNoise2D(777);

export function terrainHeight(x, z) {
  let h = -2.6 + fbm(noise, x * 0.02, z * 0.02, 3) * 0.8;
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dz = z - island.z;
    const d = Math.hypot(dx, dz);
    const warp = fbm(detailNoise, x * 0.045 + island.x, z * 0.045 + island.z, 3) * 7;
    const t = clamp(1 - (d + warp) / island.r, 0, 1);
    const shaped = smoothstep(0, 1, t);
    const islandH = -2.6 + (island.h + 2.6) * shaped
      + fbm(detailNoise, x * 0.12, z * 0.12, 3) * 0.5 * shaped;
    h = Math.max(h, islandH);
  }
  return h;
}

export function createTerrain() {
  const size = 460;
  const seg = 240;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color('#c9b68a');
  const sandWet = new THREE.Color('#8f8266');
  const grass = new THREE.Color('#5f8a49');
  const grassDark = new THREE.Color('#47683a');
  const rock = new THREE.Color('#7d7468');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);

    const n = fbm(detailNoise, x * 0.2, z * 0.2, 2) * 0.5 + 0.5;
    if (y < 0.05) {
      tmp.copy(sandWet).lerp(sand, clamp((y + 2.6) / 2.6, 0, 1) * 0.6);
    } else if (y < 0.65) {
      tmp.copy(sand).lerp(grass, smoothstep(0.05, 0.65, y));
    } else {
      tmp.copy(grass).lerp(grassDark, n * 0.8);
    }
    const slopeX = terrainHeight(x + 0.6, z) - y;
    const slopeZ = terrainHeight(x, z + 0.6) - y;
    const slope = Math.hypot(slopeX, slopeZ);
    if (slope > 0.55 && y > 0.2) {
      tmp.lerp(rock, smoothstep(0.55, 1.1, slope));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

export function createMountains() {
  const ridgeNoise = createNoise2D(9091);
  const size = 2000;
  const seg = 220;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const mask = smoothstep(360, 580, d);
    const base = fbm(noise, x * 0.004, z * 0.004, 4) * 0.5 + 0.5;
    const ridge = 1 - Math.abs(fbm(ridgeNoise, x * 0.007, z * 0.007, 4));
    const h = -6 + mask * (18 + 105 * Math.pow(ridge, 2.2) * (0.45 + base * 0.75));
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#8fa3ad', roughness: 1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'mountains';
  return mesh;
}
