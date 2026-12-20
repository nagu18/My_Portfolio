import * as THREE from "three";
import { isMobileOrTablet } from "./deviceInput";

export function createPointerLook(trackMouse = !isMobileOrTablet()) {
  const target = new THREE.Vector2();
  const gaze = new THREE.Vector2();
  const rotation = new THREE.Euler(0, 0, 0, "YXZ");
  const offset = new THREE.Quaternion();
  const inverse = new THREE.Quaternion();
  let yaw = 0;
  let pitch = 0;
  let active = false;

  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    active = true;
    target.x = THREE.MathUtils.clamp(event.clientX / window.innerWidth * 2 - 1, -1, 1);
    target.y = THREE.MathUtils.clamp(1 - event.clientY / window.innerHeight * 2, -1, 1);
  };
  const reset = () => {
    active = false;
    target.set(0, 0);
  };
  const getGaze = (focusX = 0, focusY = 0, tilt?: THREE.Vector2) => {
    if (tilt) return gaze.copy(tilt);
    return gaze.set(
      active ? THREE.MathUtils.clamp(target.x - focusX, -1, 1) : 0,
      active ? THREE.MathUtils.clamp(target.y - focusY, -1, 1) : 0
    );
  };
  if (trackMouse) {
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
  }

  return {
    getGaze,
    // Restore the animation pose before the mixer advances.
    restore(bone: THREE.Object3D) {
      bone.quaternion.multiply(inverse);
    },
    apply(bone: THREE.Object3D, delta: number, strength: number, focusX = 0, focusY = 0, tilt?: THREE.Vector2) {
      const { x, y } = getGaze(focusX, focusY, tilt);
      yaw = THREE.MathUtils.damp(yaw, x * (tilt ? 0.46 : 0.32) * strength, 8, delta);
      pitch = THREE.MathUtils.damp(pitch, -y * (tilt ? 0.23 : 0.14) * strength, 8, delta);
      rotation.set(pitch, yaw, 0, "YXZ");
      offset.setFromEuler(rotation);
      bone.quaternion.multiply(offset);
      inverse.copy(offset).invert();
    },
    dispose() {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
    },
  };
}
