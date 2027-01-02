import * as THREE from 'three';
import { terrainHeight } from './terrain.js';

export class FirstPersonController {
  constructor(camera, domElement, { onExit } = {}) {
    this.camera = camera;
    this.dom = domElement;
    this.onExit = onExit;
    this.active = false;
    this.yaw = 0;
    this.pitch = 0;
    this.keys = new Set();
    this.velocity = new THREE.Vector3();
    this.moveInput = { x: 0, y: 0 };
    this.eyeHeight = 1.7;
    this.speed = 4.5;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.position = new THREE.Vector3();
    this.obstacles = [];
    this._bind();
  }

  _bind() {
    addEventListener('keydown', (e) => {
      if (this.active) this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    this.dom.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    addEventListener('pointermove', (e) => {
      if (!this.active) return;
      if (document.pointerLockElement === this.dom) {
        this.look(e.movementX, e.movementY);
      } else if (this.dragging) {
        this.look(e.clientX - this.lastX, e.clientY - this.lastY);
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      }
    });
    addEventListener('pointerup', () => { this.dragging = false; });
  }

  look(dx, dy) {
    this.yaw -= dx * 0.0024;
    this.pitch -= dy * 0.0024;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
  }

  enter() {
    if (this.active) return;
    this.active = true;
    const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.yaw = e.y;
    this.pitch = Math.max(-0.25, Math.min(0.25, e.x));
    let x = this.camera.position.x;
    let z = this.camera.position.z;
    let guard = 0;
    while (terrainHeight(x, z) < 0.4 && guard < 240) {
      const d = Math.hypot(x, z) || 1;
      x -= (x / d) * 1.5;
      z -= (z / d) * 1.5;
      guard++;
    }
    this.position.set(x, terrainHeight(x, z) + this.eyeHeight, z);
    this.velocity.set(0, 0, 0);
    this.camera.position.copy(this.position);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    if (matchMedia('(pointer: fine)').matches) {
      try { this.dom.requestPointerLock(); } catch { /* drag-look fallback */ }
    }
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this.keys.clear();
    this.moveInput.x = 0;
    this.moveInput.y = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    this.onExit?.();
  }

  setMoveInput(x, y) {
    this.moveInput.x = x;
    this.moveInput.y = y;
  }

  _canStand(x, z) {
    if (terrainHeight(x, z) <= -0.25) return false;
    if (Math.abs(x) > 180 || Math.abs(z) > 180) return false;
    for (const o of this.obstacles) {
      const dx = x - o.x;
      const dz = z - o.z;
      const c = Math.cos(-o.rotY);
      const s = Math.sin(-o.rotY);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) < o.hx && Math.abs(lz) < o.hz) return false;
    }
    return true;
  }

  update(dt) {
    if (!this.active) return;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
    const wish = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) wish.add(forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) wish.sub(forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) wish.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) wish.sub(right);
    wish.addScaledVector(forward, this.moveInput.y);
    wish.addScaledVector(right, this.moveInput.x);
    if (wish.lengthSq() > 0) {
      wish.normalize().multiplyScalar(this.speed * (this.keys.has('ShiftLeft') ? 1.8 : 1));
    }
    this.velocity.lerp(wish, 1 - Math.exp(-dt * 10));
    const nx = this.position.x + this.velocity.x * dt;
    const nz = this.position.z + this.velocity.z * dt;
    if (this._canStand(nx, nz)) {
      this.position.x = nx;
      this.position.z = nz;
    } else if (this._canStand(nx, this.position.z)) {
      this.position.x = nx;
    } else if (this._canStand(this.position.x, nz)) {
      this.position.z = nz;
    }
    const groundY = terrainHeight(this.position.x, this.position.z) + this.eyeHeight;
    this.position.y += (groundY - this.position.y) * Math.min(1, dt * 8);
    this.camera.position.copy(this.position);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
