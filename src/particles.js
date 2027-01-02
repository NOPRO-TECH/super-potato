import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { terrainHeight, ISLANDS } from './terrain.js';

export function createPetals(count, timeUniform) {
  const rand = mulberry32(31415);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  const AREA = 150;
  const HEIGHT = 30;
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * AREA;
    positions[i * 3 + 1] = rand() * HEIGHT;
    positions[i * 3 + 2] = (rand() - 0.5) * AREA;
    speeds[i] = 0.7 + rand() * 1.1;
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = 2 + rand() * 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uColorA: { value: new THREE.Color('#ffd1dc') },
      uColorB: { value: new THREE.Color('#fff4f6') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aSize;
      varying float vAlpha;
      varying float vRot;
      varying float vMix;
      const float HEIGHT = 30.0;
      void main() {
        vec3 p = position;
        float fall = mod(p.y - uTime * aSpeed, HEIGHT);
        p.y = fall;
        p.x += sin(uTime * 0.6 + aPhase) * 1.8 + sin(uTime * 0.23 + aPhase * 2.0) * 3.0;
        p.z += cos(uTime * 0.5 + aPhase * 1.3) * 1.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(22.0, aSize * uPixelRatio * (40.0 / max(1.0, -mv.z)));
        vRot = uTime * 1.6 + aPhase * 6.28;
        vAlpha = smoothstep(0.0, 2.0, fall) * (1.0 - smoothstep(24.0, 30.0, fall));
        vMix = fract(aPhase * 3.7);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vAlpha;
      varying float vRot;
      varying float vMix;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vRot);
        float s = sin(vRot);
        uv = mat2(c, -s, s, c) * uv;
        float d = length(vec2(uv.x * 1.7, uv.y));
        float alpha = smoothstep(0.42, 0.18, d) * vAlpha * 0.95;
        if (alpha < 0.02) discard;
        vec3 col = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function createFireflies(count, nightUniform, timeUniform) {
  const rand = mulberry32(2718);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const island = ISLANDS[Math.floor(rand() * 4)];
    const angle = rand() * Math.PI * 2;
    const dist = rand() * island.r * 0.85;
    const x = island.x + Math.cos(angle) * dist;
    const z = island.z + Math.sin(angle) * dist;
    positions[i * 3] = x;
    positions[i * 3 + 1] = terrainHeight(x, z) + 0.4 + rand() * 2.2;
    positions[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = 3 + rand() * 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uNight: nightUniform,
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform float uPixelRatio;
      attribute float aPhase;
      attribute float aSize;
      varying float vBlink;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.4 + aPhase) * 1.6;
        p.y += sin(uTime * 0.7 + aPhase * 2.0) * 0.5;
        p.z += cos(uTime * 0.35 + aPhase * 1.4) * 1.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(16.0, aSize * uPixelRatio * (40.0 / max(1.0, -mv.z)));
        float blink = pow(max(0.0, sin(uTime * 1.7 + aPhase * 5.0)), 6.0);
        vBlink = blink * uNight;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vBlink;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = smoothstep(0.5, 0.0, d) * vBlink;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(0.85, 1.0, 0.45, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function createStars(count, nightUniform, timeUniform) {
  const rand = mulberry32(16180);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.95 + 0.05);
    const r = 4000;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = 1 + rand() * 2.2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uNight: nightUniform,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      attribute float aPhase;
      attribute float aSize;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize;
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + aPhase * 7.0);
        vAlpha = uNight * twinkle;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = smoothstep(0.5, 0.05, d) * vAlpha;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(0.9, 0.95, 1.0, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function createPetalBursts(max = 320) {
  const positions = new Float32Array(max * 3);
  const velocities = new Float32Array(max * 3);
  const life = new Float32Array(max);
  const phase = new Float32Array(max);
  for (let i = 0; i < max; i++) positions[i * 3 + 1] = -1000;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color('#ffc9d4'),
    size: 0.16,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  let cursor = 0;
  const rand = mulberry32(5150);

  return {
    points,
    spawn(origin, count = 40) {
      for (let i = 0; i < count; i++) {
        const idx = cursor;
        cursor = (cursor + 1) % max;
        positions[idx * 3] = origin.x + (rand() - 0.5) * 0.6;
        positions[idx * 3 + 1] = origin.y + (rand() - 0.5) * 0.6;
        positions[idx * 3 + 2] = origin.z + (rand() - 0.5) * 0.6;
        const angle = rand() * Math.PI * 2;
        const speed = 0.6 + rand() * 1.8;
        velocities[idx * 3] = Math.cos(angle) * speed;
        velocities[idx * 3 + 1] = 1 + rand() * 2.2;
        velocities[idx * 3 + 2] = Math.sin(angle) * speed;
        life[idx] = 2.2 + rand() * 2;
        phase[idx] = rand() * Math.PI * 2;
      }
      geo.attributes.position.needsUpdate = true;
    },
    update(dt, time) {
      let dirty = false;
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        dirty = true;
        life[i] -= dt;
        velocities[i * 3 + 1] -= 1.6 * dt;
        velocities[i * 3] *= 1 - dt * 0.8;
        velocities[i * 3 + 2] *= 1 - dt * 0.8;
        positions[i * 3] += (velocities[i * 3] + Math.sin(time * 2 + phase[i]) * 0.4) * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += (velocities[i * 3 + 2] + Math.cos(time * 1.7 + phase[i]) * 0.4) * dt;
        if (life[i] <= 0) positions[i * 3 + 1] = -1000;
      }
      if (dirty) geo.attributes.position.needsUpdate = true;
    },
  };
}
