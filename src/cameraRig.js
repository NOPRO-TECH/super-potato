import * as THREE from 'three';

export const VIEWS = {
  aerial: { pos: [0, 82, 108], target: [0, 0, 8] },
  shore: { pos: [42, 3.4, 50], target: [0, 4, 0] },
  house: { pos: [7.5, 8.5, 20], target: [0, 4.2, 0] },
  torii: { pos: [-92, 12, -54], target: [0, 3, 0] },
};

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class CameraRig {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.tween = null;
    controls.addEventListener('start', () => { this.tween = null; });
  }

  goTo(name, immediate = false) {
    const view = VIEWS[name];
    if (!view) return;
    const endPos = new THREE.Vector3(...view.pos);
    const endTarget = new THREE.Vector3(...view.target);
    if (immediate) {
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      this.tween = null;
      return;
    }
    this.tween = {
      t: 0,
      duration: 1.7,
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      endPos,
      endTarget,
    };
  }

  update(dt) {
    if (!this.tween) return;
    this.tween.t += dt / this.tween.duration;
    const k = easeInOutCubic(Math.min(1, this.tween.t));
    this.camera.position.lerpVectors(this.tween.fromPos, this.tween.endPos, k);
    this.controls.target.lerpVectors(this.tween.fromTarget, this.tween.endTarget, k);
    if (this.tween.t >= 1) this.tween = null;
  }
}
