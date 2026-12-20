import * as THREE from "three";

type EyeUniforms = {
  eyeGaze: { value: THREE.Vector2 };
  eyeBlink: { value: number };
  closedEyeMap: { value: THREE.Texture };
  eyeReady: { value: number };
};

const materialEyes = new WeakMap<THREE.Material, EyeUniforms>();

export function prepareEyeMaterial(material: THREE.Material) {
  if (!materialEyes.has(material)) {
    const ready = { value: 0 };
    const texture = new THREE.TextureLoader().load("/images/closed-eyelids.png", () => { ready.value = 1; });
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    materialEyes.set(material, {
      eyeGaze: { value: new THREE.Vector2() },
      eyeBlink: { value: 0 },
      closedEyeMap: { value: texture },
      eyeReady: ready,
    });
  }
}

export function disposeEyeMaterial(material: THREE.Material) {
  materialEyes.get(material)?.closedEyeMap.value.dispose();
  materialEyes.delete(material);
}

// The portrait has its eyes painted on the head atlas. Animate the eye
// openings in atlas space so the lids and irises stay on the moving head.
export function addEyeShader(
  shader: Parameters<THREE.Material["onBeforeCompile"]>[0],
  material: THREE.Material
) {
  const eyes = materialEyes.get(material);
  if (!eyes) return;
  shader.uniforms.eyeGaze = eyes.eyeGaze;
  shader.uniforms.eyeBlink = eyes.eyeBlink;
  shader.uniforms.closedEyeMap = eyes.closedEyeMap;
  shader.uniforms.eyeReady = eyes.eyeReady;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>
      uniform float eyeBlink;
      uniform float eyeReady;
    `)
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      #ifdef USE_MAP
        vec2 eyePixel = uv * 2048.0 - vec2(780.0, 810.0);
        float leftLid = length((eyePixel - vec2(156.0, 98.0)) / vec2(47.0, 28.0));
        float rightLid = length((eyePixel - vec2(330.0, 98.0)) / vec2(47.0, 28.0));
        float lidWeight = (1.0 - smoothstep(0.65, 1.2, min(leftLid, rightLid))) * eyeBlink * eyeReady;
        vec3 softNormal = normalize(vec3(position.x * 0.45, (position.y - 13.05) * 0.45, 1.0));
        objectNormal = normalize(mix(objectNormal, softNormal, lidWeight * 0.95));
      #endif
    `);
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
    #include <common>
    #ifdef USE_MAP
    uniform vec2 eyeGaze;
    uniform float eyeBlink;
    uniform sampler2D closedEyeMap;
    uniform float eyeReady;

    vec2 eyeOpening(float t, bool rightEye) {
      float baseline = rightEye ? mix(108.0, 95.0, t) : mix(95.0, 108.0, t);
      float curve = pow(max(sin(3.14159265 * clamp(t, 0.0, 1.0)), 0.0), 0.8);
      return vec2(baseline - 20.0 * curve, baseline + 11.0 * curve);
    }

    vec2 portraitGazeOffset(vec2 uv, bool rightEye) {
      vec2 p = uv * 2048.0 - vec2(780.0, 810.0);
      float start = rightEye ? 294.0 : 108.0;
      float end = rightEye ? 376.0 : 190.0;
      if (p.x <= start || p.x >= end || p.y < 65.0 || p.y > 135.0) return vec2(0.0);
      float t = clamp((p.x - start) / (end - start), 0.0, 1.0);
      vec2 opening = eyeOpening(t, rightEye);
      // Fade displacement to zero at the lids. Sampling the atlas after
      // combining both offsets keeps texture derivatives continuous.
      float vertical = clamp((p.y - opening.x) / max(opening.y - opening.x, 0.01), 0.0, 1.0);
      float falloff = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.82, 1.0, t))
        * smoothstep(0.0, 0.28, vertical) * (1.0 - smoothstep(0.72, 1.0, vertical));
      return vec2(-eyeGaze.x * 5.0, eyeGaze.y * 2.8) * falloff / 2048.0;
    }

    // Bring the lower lid up slightly over the bright strip at the edge of
    // the painted eye. Sample the adjacent lid skin to keep its color and
    // texture continuous as the gaze moves.
    vec2 portraitLowerLidOffset(vec2 uv, bool rightEye) {
      vec2 p = uv * 2048.0 - vec2(780.0, 810.0);
      float start = rightEye ? 294.0 : 108.0;
      float end = rightEye ? 376.0 : 190.0;
      if (p.x <= start || p.x >= end || p.y < 65.0 || p.y > 140.0) return vec2(0.0);
      float t = clamp((p.x - start) / (end - start), 0.0, 1.0);
      float bottom = eyeOpening(t, rightEye).y;
      float across = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.84, 1.0, t));
      float along = smoothstep(bottom - 13.0, bottom - 4.0, p.y)
        * (1.0 - smoothstep(bottom + 2.0, bottom + 13.0, p.y));
      return vec2(0.0, 3.4 * across * along / 2048.0);
    }

    float portraitWaterlineWeight(vec2 uv, bool rightEye) {
      vec2 p = uv * 2048.0 - vec2(780.0, 810.0);
      float start = rightEye ? 294.0 : 108.0;
      float end = rightEye ? 376.0 : 190.0;
      if (p.x <= start || p.x >= end || p.y < 65.0 || p.y > 140.0) return 0.0;
      float t = clamp((p.x - start) / (end - start), 0.0, 1.0);
      float bottom = eyeOpening(t, rightEye).y;
      float across = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.84, 1.0, t));
      return across * smoothstep(bottom - 6.0, bottom - 2.0, p.y)
        * (1.0 - smoothstep(bottom + 3.0, bottom + 8.0, p.y));
    }

    vec4 blinkPortraitEye(vec2 uv, vec4 moved, bool rightEye) {
      float blink = eyeBlink * eyeReady;
      if (blink <= 0.001) return moved;

      vec2 p = uv * 2048.0 - vec2(780.0, 810.0);
      float start = rightEye ? 294.0 : 108.0;
      float end = rightEye ? 376.0 : 190.0;
      // The blink border is zero outside this region. Skip the eyelid
      // texture samples there, especially on mobile GPUs.
      if (p.x <= start - 8.0 || p.x >= end + 8.0 || p.y <= 64.0 || p.y >= 132.0) return moved;
      float t = clamp((p.x - start) / (end - start), 0.0, 1.0);
      float edge = smoothstep(start - 8.0, start + 4.0, p.x)
        * (1.0 - smoothstep(end - 4.0, end + 8.0, p.x));
      vec2 opening = eyeOpening(t, rightEye);
      float top = opening.x;
      float bottom = opening.y;
      float closedLine = mix(rightEye ? mix(108.0, 95.0, t) : mix(95.0, 108.0, t),
        bottom, 0.32);
      float lidTop = mix(top, closedLine, blink);
      float lidBottom = mix(bottom, closedLine, blink);
      float openingMask = smoothstep(lidTop - 0.9, lidTop + 0.9, p.y)
        * (1.0 - smoothstep(lidBottom - 0.9, lidBottom + 0.9, p.y))
        * (1.0 - smoothstep(0.94, 1.0, blink));
      float upperY = clamp(p.y + closedLine - lidTop, 0.0, 209.0);
      float lowerY = clamp(p.y + closedLine - lidBottom + 2.5 * (1.0 - blink), 0.0, 209.0);
      vec4 upperSkin = texture2D(closedEyeMap, vec2(p.x, upperY) / vec2(500.0, 210.0));
      vec4 lowerSkin = texture2D(closedEyeMap, vec2(p.x, lowerY) / vec2(500.0, 210.0));
      vec4 skin = mix(upperSkin, lowerSkin, smoothstep(lidTop - 1.0, lidTop + 1.0, p.y));
      vec4 lid = mix(skin, moved, openingMask);
      float border = smoothstep(64.0, 76.0, p.y)
        * (1.0 - smoothstep(119.0, 132.0, p.y));
      return mix(moved, lid, border * edge * smoothstep(0.0, 0.12, blink));
    }
    #endif
  `);
}

export function createEyeMotion(character: THREE.Object3D) {
  const head = character.getObjectByName("KNagendar_FBHead");
  const materials = head instanceof THREE.Mesh
    ? (Array.isArray(head.material) ? head.material : [head.material]) : [];
  const eyes = materials.map((material) => materialEyes.get(material)).filter(
    (value): value is EyeUniforms => Boolean(value)
  );
  const gaze = new THREE.Vector2();
  const idle = new THREE.Vector2();
  const pose = { x: 0, y: 0, blink: 0 };
  let glanceIn = 0.7;
  let blinkIn = 2.5 + Math.random() * 2;
  let blinkTime = -1;
  let doubleBlink = false;
  let secondBlinkIn = -1;
  const setPose = (x: number, y: number, blink: number) => {
    pose.x = THREE.MathUtils.clamp(x, -1, 1);
    pose.y = THREE.MathUtils.clamp(y, -1, 1);
    pose.blink = THREE.MathUtils.clamp(blink, 0, 1);
    for (const eye of eyes) {
      eye.eyeGaze.value.set(pose.x, pose.y);
      eye.eyeBlink.value = pose.blink;
    }
  };

  return {
    setPose,
    getPose: () => pose,
    update(delta: number, x: number, y: number, enabled: boolean) {
      if (!enabled) {
        gaze.set(0, 0);
        idle.set(0, 0);
        blinkTime = secondBlinkIn = -1;
        setPose(0, 0, 0);
        return;
      }
      glanceIn -= delta;
      if (glanceIn <= 0) {
        idle.set((Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.13);
        glanceIn = 1.1 + Math.random() * 2.2;
      }
      gaze.x = THREE.MathUtils.damp(gaze.x, THREE.MathUtils.clamp(x * 0.82 + idle.x, -1, 1), 28, delta);
      gaze.y = THREE.MathUtils.damp(gaze.y, THREE.MathUtils.clamp(y * 0.82 + idle.y, -1, 1), 28, delta);
      blinkIn -= delta;
      if (secondBlinkIn >= 0) secondBlinkIn -= delta;
      if (blinkTime < 0 && (blinkIn <= 0 || (secondBlinkIn < 0 && doubleBlink))) {
        if (doubleBlink) doubleBlink = false;
        else { doubleBlink = Math.random() < 0.18; blinkIn = 2.6 + Math.random() * 3.2; }
        blinkTime = 0;
      }
      let blink = 0;
      if (blinkTime >= 0) {
        blinkTime += delta;
        const close = 0.075, open = 0.15;
        blink = blinkTime < close
          ? THREE.MathUtils.smoothstep(blinkTime, 0, close)
          : 1 - THREE.MathUtils.smoothstep(blinkTime, close, close + open);
        if (blinkTime >= close + open) {
          blinkTime = -1;
          if (doubleBlink) { secondBlinkIn = 0.18 + Math.random() * 0.12; }
        }
      }
      setPose(gaze.x, gaze.y, blink);
    },
  };
}
