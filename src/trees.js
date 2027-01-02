import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './noise.js';
import { terrainHeight } from './terrain.js';

const BARK = new THREE.MeshStandardMaterial({ color: '#5a4a40', roughness: 1 });
const BLOSSOM_PALETTE = ['#ffd1dc', '#ffe4ec', '#fff0f3', '#ffc9d4', '#ffdbe4', '#f9b8c8'];

function branchGeometry(start, dir, len, rad, depth, rand, geos, blossomSpots) {
  const end = start.clone().addScaledVector(dir, len);
  const geo = new THREE.CylinderGeometry(rad * 0.62, rad, len, depth > 1 ? 7 : 5, 1);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  geo.applyQuaternion(quat);
  geo.translate(mid.x, mid.y, mid.z);
  geos.push(geo);

  if (depth <= 0) {
    blossomSpots.push({ pos: end, size: 1 });
    return;
  }
  if (depth <= 1 && rand() > 0.35) {
    blossomSpots.push({ pos: start.clone().lerp(end, 0.6), size: 0.8 });
  }
  const children = depth >= 2 ? 3 : 2;
  for (let i = 0; i < children; i++) {
    const spread = 0.32 + rand() * 0.42;
    const angle = rand() * Math.PI * 2;
    const perp = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const axis = new THREE.Vector3().crossVectors(dir, perp).normalize();
    if (axis.lengthSq() < 0.01) axis.set(1, 0, 0);
    const newDir = dir.clone().applyAxisAngle(axis, spread);
    newDir.y += 0.18 + rand() * 0.2;
    newDir.normalize();
    branchGeometry(end, newDir, len * (0.62 + rand() * 0.14), rad * 0.62, depth - 1, rand, geos, blossomSpots);
  }
}

export function createSakuraField(spots, { quality = 1, timeUniform } = {}) {
  const group = new THREE.Group();
  const rand = mulberry32(9090);
  const branchGeos = [];
  const blossomData = [];

  for (const spot of spots) {
    const groundY = terrainHeight(spot.x, spot.z);
    const scale = spot.scale || 1;
    const start = new THREE.Vector3(spot.x, groundY - 0.1, spot.z);
    const dir = new THREE.Vector3((rand() - 0.5) * 0.14, 1, (rand() - 0.5) * 0.14).normalize();
    const treeSpots = [];
    branchGeometry(start, dir, 2.5 * scale, 0.34 * scale, 3, rand, branchGeos, treeSpots);
    for (const s of treeSpots) {
      const blobs = quality > 0.75 ? 7 : 3;
      for (let b = 0; b < blobs; b++) {
        blossomData.push({
          x: s.pos.x + (rand() - 0.5) * 1.9 * scale * s.size,
          y: s.pos.y + (rand() - 0.5) * 1.1 * scale * s.size,
          z: s.pos.z + (rand() - 0.5) * 1.9 * scale * s.size,
          scale: (0.3 + rand() * 0.42) * scale * s.size,
          color: BLOSSOM_PALETTE[Math.floor(rand() * BLOSSOM_PALETTE.length)],
          phase: rand() * Math.PI * 2,
        });
      }
    }
  }

  const trunkMesh = new THREE.Mesh(mergeGeometries(branchGeos), BARK);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  trunkMesh.userData.interaction = { label: 'Sakura tree', kind: 'tree' };
  group.add(trunkMesh);

  const blossomGeo = new THREE.IcosahedronGeometry(0.62, quality > 0.75 ? 1 : 0);
  const blossomMat = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: new THREE.Color('#ff9fb2'), emissiveIntensity: 0.12 });
  blossomMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 iPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float sway = sin(uTime * 1.15 + iPos.x * 0.32 + iPos.z * 0.27);
        transformed.x += sway * 0.14;
        transformed.z += cos(uTime * 0.85 + iPos.x * 0.21 + iPos.z * 0.17) * 0.1;
        transformed.y += sin(uTime * 1.5 + iPos.z * 0.4) * 0.06;
      #endif`
    );
  };
  const blossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomData.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  blossomData.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.setScalar(b.scale);
    dummy.rotation.set(b.phase, b.phase * 2, b.phase * 3);
    dummy.updateMatrix();
    blossoms.setMatrixAt(i, dummy.matrix);
    blossoms.setColorAt(i, color.set(b.color));
  });
  blossoms.castShadow = true;
  blossoms.userData.interaction = { label: 'Sakura blossoms', kind: 'tree' };
  group.add(blossoms);

  const petalGeo = new THREE.CircleGeometry(0.06, 5);
  petalGeo.rotateX(-Math.PI / 2);
  const petalMat = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
  const petalsPerTree = quality > 0.75 ? 90 : 40;
  const groundPetals = new THREE.InstancedMesh(petalGeo, petalMat, spots.length * petalsPerTree);
  let pi = 0;
  for (const spot of spots) {
    const scale = spot.scale || 1;
    for (let i = 0; i < petalsPerTree; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 4.6 * scale;
      const px = spot.x + Math.cos(angle) * dist;
      const pz = spot.z + Math.sin(angle) * dist;
      dummy.position.set(px, terrainHeight(px, pz) + 0.03, pz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.7 + rand() * 0.8);
      dummy.updateMatrix();
      groundPetals.setMatrixAt(pi, dummy.matrix);
      groundPetals.setColorAt(pi, color.set(BLOSSOM_PALETTE[Math.floor(rand() * BLOSSOM_PALETTE.length)]));
      pi++;
    }
  }
  groundPetals.receiveShadow = true;
  group.add(groundPetals);

  return group;
}
