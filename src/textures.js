import * as THREE from 'three';
import { mulberry32 } from './noise.js';

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function toTexture(c, { srgb = true, repeat = 1 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function woodTexture(seed = 7, base = '#5b4130') {
  const rand = mulberry32(seed);
  const c = canvas(256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const y = rand() * 256;
    const shade = rand() > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,235,200,0.06)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = rand() * 1.6 + 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y + rand() * 6 - 3, 192, y + rand() * 6 - 3, 256, y + rand() * 4 - 2);
    ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, 0, 1.5, 256);
  }
  return toTexture(c);
}

export function plasterTexture() {
  const rand = mulberry32(21);
  const c = canvas(256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e9e2d2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(120,110,90,0.05)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(rand() * 256, rand() * 256, 1.4, 1.4);
  }
  return toTexture(c);
}

export function shojiTexture() {
  const c = canvas(256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f1e4';
  ctx.fillRect(0, 0, 256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(210,195,165,0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#4a3628';
  ctx.lineWidth = 6;
  for (let i = 0; i <= 4; i++) {
    const p = (i / 4) * 256;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
  }
  ctx.lineWidth = 12;
  ctx.strokeRect(0, 0, 256, 256);
  return toTexture(c);
}

export function roofTexture() {
  const rand = mulberry32(99);
  const c = canvas(256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6b7180';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, y + 3, 256, 2);
    for (let x = (y / 32) % 2 === 0 ? 0 : 16; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, 2, 32);
    }
  }
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  return toTexture(c);
}

export function stoneTexture() {
  const rand = mulberry32(55);
  const c = canvas(256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8d8578';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
    const s = rand() * 3 + 0.5;
    ctx.fillRect(rand() * 256, rand() * 256, s, s);
  }
  return toTexture(c);
}

export function waterNormalTexture() {
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(1234);
  const waves = [];
  for (let i = 0; i < 16; i++) {
    const dx = Math.round((rand() - 0.5) * 12);
    const dy = Math.round((rand() - 0.5) * 12);
    if (dx === 0 && dy === 0) continue;
    const freq = Math.hypot(dx, dy);
    waves.push({ dx, dy, amp: 1 / (1 + freq * 0.5), phase: rand() * Math.PI * 2 });
  }
  const height = (x, y) => {
    let h = 0;
    for (const w of waves) {
      h += w.amp * Math.sin((2 * Math.PI * (w.dx * x + w.dy * y)) / size + w.phase);
    }
    return h;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = height((x - 1 + size) % size, y);
      const hR = height((x + 1) % size, y);
      const hD = height(x, (y - 1 + size) % size);
      const hU = height(x, (y + 1) % size);
      const nx = hL - hR;
      const ny = hD - hU;
      const nz = 3.4;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = toTexture(c, { srgb: false, repeat: 2 });
  return t;
}

export function glowTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}
