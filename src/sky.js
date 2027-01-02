import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { createStars } from './particles.js';
import { makeGlowSprite } from './props.js';
import { lerp, smoothstep } from './noise.js';

const DAY_FOG = new THREE.Color('#c4d9e8');
const NIGHT_FOG = new THREE.Color('#0a1220');
const SUN_WARM = new THREE.Color('#ff7a2a');
const SUN_DAY = new THREE.Color('#fff0d8');
const MOON_COLOR = new THREE.Color('#8fb4ff');
const WATER_DAY = new THREE.Color('#0f4552');
const WATER_NIGHT = new THREE.Color('#0a1c28');
const HEMI_SKY_DAY = new THREE.Color('#cfe4ff');
const HEMI_SKY_NIGHT = new THREE.Color('#16243f');
const HEMI_GROUND_DAY = new THREE.Color('#5a5a38');
const HEMI_GROUND_NIGHT = new THREE.Color('#0a0f14');

export function createSkyRig(scene, renderer, { shadowSize = 2048, starCount = 1400 } = {}) {
  const timeUniform = { value: 0 };
  const nightUniform = { value: 0 };

  const sky = new Sky();
  sky.scale.setScalar(10000);
  scene.add(sky);
  const skyU = sky.material.uniforms;
  skyU.rayleigh.value = 1.4;
  skyU.mieCoefficient.value = 0.004;
  skyU.mieDirectionalG.value = 0.8;

  const sun = new THREE.DirectionalLight(SUN_DAY, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -52; sc.right = 52; sc.top = 52; sc.bottom = -52; sc.near = 1; sc.far = 260;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);

  const moon = new THREE.DirectionalLight(MOON_COLOR, 0);
  scene.add(moon);
  scene.add(moon.target);

  const hemi = new THREE.HemisphereLight(HEMI_SKY_DAY, HEMI_GROUND_DAY, 0.5);
  scene.add(hemi);

  const warmAmbient = new THREE.AmbientLight('#ff9a4d', 0);
  scene.add(warmAmbient);

  scene.add(createStars(starCount, nightUniform, timeUniform));

  const moonSprite = makeGlowSprite('#cfe0ff', 190);
  scene.add(moonSprite);

  scene.fog = new THREE.Fog(DAY_FOG.clone(), 90, 750);

  const state = { day: 1, target: 1 };
  const sunDir = new THREE.Vector3();
  const moonDir = new THREE.Vector3();
  const lightDir = new THREE.Vector3();
  const lightColor = new THREE.Color();
  const waterColor = new THREE.Color();

  const moonEl = THREE.MathUtils.degToRad(38);
  const moonAz = THREE.MathUtils.degToRad(-50);
  moonDir.set(
    Math.cos(moonEl) * Math.sin(moonAz),
    Math.sin(moonEl),
    Math.cos(moonEl) * Math.cos(moonAz)
  ).normalize();

  function apply() {
    const t = state.day;
    const night = 1 - t;
    nightUniform.value = night;

    const elevation = THREE.MathUtils.degToRad(lerp(-18, 52, t));
    const azimuth = THREE.MathUtils.degToRad(35);
    sunDir.set(
      Math.cos(elevation) * Math.sin(azimuth),
      Math.sin(elevation),
      Math.cos(elevation) * Math.cos(azimuth)
    ).normalize();
    skyU.sunPosition.value.copy(sunDir);
    skyU.rayleigh.value = lerp(0.08, 1.4, t);
    skyU.mieCoefficient.value = lerp(0.001, 0.004, t);

    const sunHeight = sunDir.y;
    const sunI = smoothstep(-0.02, 0.14, sunHeight);
    sun.intensity = 3.1 * sunI;
    sun.color.copy(SUN_WARM).lerp(SUN_DAY, smoothstep(0.04, 0.55, sunHeight));
    sun.position.copy(sunDir).multiplyScalar(120);
    sun.target.position.set(0, 0, 0);

    moon.position.copy(moonDir).multiplyScalar(120);
    moon.target.position.set(0, 0, 0);
    moon.intensity = night * 0.6;

    moonSprite.position.copy(moonDir).multiplyScalar(3500);
    moonSprite.material.opacity = night * 0.9;

    hemi.intensity = lerp(0.24, 0.65, t);
    hemi.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAY, t);
    hemi.groundColor.copy(HEMI_GROUND_NIGHT).lerp(HEMI_GROUND_DAY, t);
    warmAmbient.intensity = night * 0.09;

    scene.fog.color.copy(NIGHT_FOG).lerp(DAY_FOG, t);
    renderer.toneMappingExposure = lerp(1.18, 0.72, t);

    const useMoon = sunI < 0.05;
    lightDir.copy(useMoon ? moonDir : sunDir);
    lightColor.copy(useMoon ? MOON_COLOR : sun.color);
    waterColor.copy(WATER_NIGHT).lerp(WATER_DAY, t);

    return { night, day: t, lightDir, lightColor, waterColor };
  }

  apply();

  return {
    timeUniform,
    nightUniform,
    get day() { return state.day; },
    get isDay() { return state.target > 0.5; },
    setDay(isDay, immediate = false) {
      state.target = isDay ? 1 : 0;
      if (immediate) {
        state.day = state.target;
        return apply();
      }
      return null;
    },
    toggle() {
      state.target = state.target > 0.5 ? 0 : 1;
      return state.target > 0.5;
    },
    update(dt) {
      const speed = 0.32;
      if (state.day < state.target) state.day = Math.min(state.target, state.day + dt * speed);
      else if (state.day > state.target) state.day = Math.max(state.target, state.day - dt * speed);
      return apply();
    },
  };
}
