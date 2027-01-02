import * as THREE from 'three';

export class InteractionManager {
  constructor({ camera, domElement, scene, handlers, isFP, onPrompt, onHover }) {
    this.camera = camera;
    this.dom = domElement;
    this.handlers = handlers;
    this.isFP = isFP;
    this.onPrompt = onPrompt;
    this.onHover = onHover;
    this.raycaster = new THREE.Raycaster();
    this.targets = [];
    this.hoverClock = 0;
    this.downPos = null;
    this.lastMouse = { x: innerWidth / 2, y: innerHeight / 2 };
    this.dragging = false;
    scene.traverse((o) => {
      if (o.userData.interaction) this.targets.push(o);
    });
    this._bind();
  }

  _bind() {
    this.dom.addEventListener('pointerdown', (e) => {
      this.downPos = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.dragging = true;
    });
    this.dom.addEventListener('pointermove', (e) => {
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
    });
    this.dom.addEventListener('pointerup', (e) => {
      const down = this.downPos;
      this.downPos = null;
      this.dragging = false;
      if (!down) return;
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (dist < 6 && performance.now() - down.t < 600) this._click(e.clientX, e.clientY);
    });
  }

  _raycastAt(x, y) {
    const ndc = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.targets, false);
    return hits[0] || null;
  }

  _click(x, y) {
    const hit = this.isFP() ? this._raycastAt(innerWidth / 2, innerHeight / 2) : this._raycastAt(x, y);
    if (hit) this._activate(hit);
  }

  interactCenter() {
    const hit = this._raycastAt(innerWidth / 2, innerHeight / 2);
    if (hit) this._activate(hit);
  }

  _activate(hit) {
    const data = hit.object.userData.interaction;
    const handler = this.handlers[data.kind];
    if (handler) handler(data, hit);
  }

  update(dt) {
    this.hoverClock += dt;
    if (this.hoverClock < 0.15) return;
    this.hoverClock = 0;
    if (this.isFP()) {
      const hit = this._raycastAt(innerWidth / 2, innerHeight / 2);
      this.onPrompt(hit ? hit.object.userData.interaction.label : null);
      this.onHover(null);
      return;
    }
    if (this.dragging) {
      this.onPrompt(null);
      this.onHover(null);
      return;
    }
    const hit = this._raycastAt(this.lastMouse.x, this.lastMouse.y);
    this.onHover(hit ? hit.object.userData.interaction.label : null);
  }
}
