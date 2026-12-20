import * as THREE from "three";

export type TiltStatus = "idle" | "permission" | "requesting" | "waiting" | "active" | "denied" | "insecure" | "unavailable";

type OrientationConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

const deviceRotation = new THREE.Euler(0, 0, 0, "YXZ");
const screenRotation = new THREE.Quaternion();
const screenAxis = new THREE.Vector3(0, 0, 1);
const uprightRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

// Convert the browser's device axes into the current screen's viewing axes.
export function setScreenOrientation(
  result: THREE.Quaternion, beta: number, gamma: number, alpha: number, screenAngle: number
) {
  const radians = THREE.MathUtils.degToRad;
  deviceRotation.set(radians(beta), radians(alpha), -radians(gamma), "YXZ");
  screenRotation.setFromAxisAngle(screenAxis, -radians(screenAngle));
  return result.setFromEuler(deviceRotation).multiply(uprightRotation).multiply(screenRotation);
}

export function createTiltLook(onStatus: (status: TiltStatus) => void) {
  const current = new THREE.Quaternion();
  const baseline = new THREE.Quaternion();
  const relative = new THREE.Quaternion();
  const forward = new THREE.Vector3();
  const gaze = new THREE.Vector2();
  let hasBaseline = false;
  let hasAlpha = false;
  let listening = false;
  let suspended = false;
  let timeout = 0;
  let generation = 0;

  const reset = () => {
    hasBaseline = false;
    gaze.set(0, 0);
  };
  const screenAngle = () => window.screen.orientation?.angle
    ?? (window as Window & { orientation?: number }).orientation ?? 0;
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (suspended || document.hidden || event.beta == null || event.gamma == null ||
        !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
    const alphaAvailable = event.alpha != null && Number.isFinite(event.alpha);
    setScreenOrientation(current, event.beta, event.gamma, alphaAvailable ? event.alpha! : 0, screenAngle());
    if (!hasBaseline || alphaAvailable !== hasAlpha) {
      baseline.copy(current);
      hasBaseline = true;
      hasAlpha = alphaAvailable;
      gaze.set(0, 0);
      window.clearTimeout(timeout);
      onStatus("active");
      return;
    }
    relative.copy(baseline).invert().multiply(current);
    forward.set(0, 0, -1).applyQuaternion(relative);
    const x = -forward.x, y = forward.y;
    const magnitude = Math.hypot(x, y);
    // Ignore small sensor jitter and cap the response at a comfortable tilt.
    const strength = THREE.MathUtils.clamp((magnitude - 0.018) / (0.41 - 0.018), 0, 1);
    gaze.set(magnitude ? x / magnitude * strength : 0, magnitude ? y / magnitude * strength : 0);
  };
  const onVisibility = () => { reset(); };
  const stop = () => {
    generation++;
    window.clearTimeout(timeout);
    if (listening) {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("orientationchange", reset);
      window.screen.orientation?.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", onVisibility);
    }
    listening = false;
    reset();
  };

  return {
    getGaze: () => listening && hasBaseline ? gaze : undefined,
    setSuspended(value: boolean) {
      if (suspended !== value) { suspended = value; reset(); }
    },
    async enable(fromGesture = false) {
      stop();
      const attempt = generation;
      if (!window.isSecureContext) { onStatus("insecure"); return; }
      const Orientation = window.DeviceOrientationEvent as OrientationConstructor | undefined;
      if (!Orientation) { onStatus("unavailable"); return; }
      // Listen immediately if permission was already granted. Only request it
      // from a user gesture when the browser requires one.
      const needsGesture = Boolean(Orientation.requestPermission && !fromGesture);
      if (!needsGesture) {
        onStatus("requesting");
        try {
          const permission = Orientation.requestPermission?.();
          if (permission && await permission !== "granted") {
            if (attempt === generation) onStatus("denied");
            return;
          }
        } catch {
          if (attempt === generation) onStatus("denied");
          return;
        }
      }
      if (attempt !== generation) return;
      listening = true;
      window.addEventListener("deviceorientation", onOrientation, { passive: true });
      window.addEventListener("orientationchange", reset);
      window.screen.orientation?.addEventListener("change", reset);
      document.addEventListener("visibilitychange", onVisibility);
      onStatus(needsGesture ? "permission" : "waiting");
      timeout = window.setTimeout(() => {
        stop();
        onStatus(needsGesture ? "permission" : "unavailable");
      }, 5000);
    },
    disable() { stop(); onStatus("idle"); },
    dispose: stop,
  };
}
