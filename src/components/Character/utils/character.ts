import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadCharacterData } from "./decrypt";
import { stabilizeNeck } from "./neckWeights";
import { addEarDiamond } from "./earDiamond";
import { addSpectacles } from "./spectacles";
import { styleHoodie } from "./hoodieStyle";
import { addEyeShader, disposeEyeMaterial, prepareEyeMaterial } from "./eyeMotion";

// Reduce baked highlights on the ears while retaining their surface detail.
function polishPortrait(material: THREE.MeshStandardMaterial) {
  prepareEyeMaterial(material);
  material.roughness = 0.98;
  material.metalness = 0;
  material.envMapIntensity = 0;
  material.emissive.set(0x000000);
  material.emissiveMap = null;
  material.onBeforeCompile = (shader) => {
    addEyeShader(shader, material);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPortraitRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPortraitRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPortraitRest;")
      .replace("#include <map_fragment>", `
        #ifdef USE_MAP
          vec2 portraitUv = vMapUv + portraitGazeOffset(vMapUv, false)
            + portraitGazeOffset(vMapUv, true)
            + portraitLowerLidOffset(vMapUv, false) + portraitLowerLidOffset(vMapUv, true);
          // Use the original UV gradients so the moving lids never select
          // discontinuous mip levels along the eye contour.
          vec2 portraitDx = dFdx(vMapUv);
          vec2 portraitDy = dFdy(vMapUv);
          vec4 portrait = textureGrad(map, portraitUv, portraitDx, portraitDy);
          float waterline = max(portraitWaterlineWeight(portraitUv, false),
            portraitWaterlineWeight(portraitUv, true));
          if (waterline > 0.0) {
            vec3 lidSkin = textureGrad(map, portraitUv + vec2(0.0, 8.0 / 2048.0),
              portraitDx, portraitDy).rgb;
            float pale = smoothstep(0.055, 0.22,
              dot(portrait.rgb, vec3(0.2126, 0.7152, 0.0722)));
            portrait.rgb = mix(portrait.rgb, lidSkin, waterline * pale * 0.95);
          }
          portrait = blinkPortraitEye(vMapUv, portrait, false);
          portrait = blinkPortraitEye(vMapUv, portrait, true);
          vec2 pixel = 1.0 / vec2(textureSize(map, 0));
          vec3 detail = portrait.rgb;
          float earSurface = smoothstep(0.62, 0.74, abs(vPortraitRest.x))
            * smoothstep(12.70, 12.88, vPortraitRest.y)
            * (1.0 - smoothstep(13.34, 13.50, vPortraitRest.y))
            * smoothstep(-0.56, -0.35, vPortraitRest.z)
            * (1.0 - smoothstep(0.11, 0.25, vPortraitRest.z));
          float leftEar = earSurface * (1.0 - step(0.0, vPortraitRest.x));
          vec2 rightUv = vec2(1.0 - vMapUv.x - 3.0 * pixel.x, vMapUv.y + 3.0 * pixel.y);
          detail = mix(detail, texture2D(map, rightUv).rgb, leftEar * 0.85);
          float temple = smoothstep(0.60, 0.72, abs(vPortraitRest.x))
            * smoothstep(12.85, 13.10, vPortraitRest.y)
            * (1.0 - smoothstep(13.55, 13.78, vPortraitRest.y))
            * smoothstep(-1.05, -0.75, vPortraitRest.z)
            * (1.0 - smoothstep(0.52, 0.72, vPortraitRest.z));
          float sideRegion = max(earSurface, temple);
          float light = dot(detail, vec3(0.2126, 0.7152, 0.0722));
          // Compress lighting baked into the ears and the hair beside them.
          detail *= 1.0 / (1.0 + 10.0 * max(light - 0.018, 0.0) * sideRegion);
          diffuseColor *= vec4(detail, portrait.a);
        #endif
      `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      #ifdef USE_MAP
        // Limit moving highlights on both ears while retaining their shading.
        float sideLight = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        outgoingLight *= 1.0 / (1.0 + 4.0 * max(sideLight - 0.025, 0.0) * sideRegion);
      #endif
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => "soft-portrait-eyes-v20";
  material.needsUpdate = true;
}

function createHackerScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#030b09";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(0, 255, 157, 0.04)";
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  ctx.fillStyle = "#07211a";
  ctx.fillRect(0, 0, canvas.width, 28);
  ctx.fillStyle = "#00e5ff";
  ctx.font = "bold 14px monospace";
  ctx.fillText("kali@nagu-sec:~ [WEB | AD | SERVICES | REV]", 12, 19);

  const lines = [
    { c: "#00ff9d", t: "$ nmap -sC -sV -p- 10.10.11.42" },
    { c: "#7ee7c3", t: "PORT   STATE SERVICE VERSION" },
    { c: "#7ee7c3", t: "88/tcp open  kerberos-sec" },
    { c: "#7ee7c3", t: "445/tcp open microsoft-ds" },
    { c: "#00e5ff", t: "$ nxc smb 10.10.11.42 --users" },
    { c: "#00ff9d", t: "[+] Burp Suite Pro / Caido proxy ACTIVE" },
    { c: "#00e5ff", t: "$ objdump -d -M intel ./vuln_bin | head" },
    { c: "#9efce0", t: "  401146: 55              push   rbp" },
    { c: "#9efce0", t: "  401147: 48 89 e5        mov    rbp,rsp" },
    { c: "#9efce0", t: "  40114a: 48 83 ec 40     sub    rsp,0x40" },
    { c: "#00ff9d", t: "$ kql> SecurityIncident | where Severity=='High'" },
    { c: "#00e5ff", t: "  | summarize count() by ProviderName" },
    { c: "#00ff9d", t: "[✓] KALI | SOC | SC-200 | SC-300 | SC-900" },
    { c: "#00e5ff", t: "$ _" },
  ];

  ctx.font = "15px monospace";
  lines.forEach((line, idx) => {
    ctx.fillStyle = line.c;
    ctx.fillText(line.t, 14, 56 + idx * 23);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function applyRuntimePolish(character: THREE.Object3D) {
  const screenTexture = createHackerScreenTexture();
  let keyIndex = 0;

  character.traverse((child) => {
    const rawName = child.name || "";
    const propName = rawName.replace(/[._]/g, "").toLowerCase();
    if (["plane004", "screenlight", "monitorkalilogo"].includes(propName) ||
        rawName.includes("MonitorKaliDecal")) {
      child.visible = false;
      return;
    }
    if (!(child instanceof THREE.Mesh)) return;
    const mesh = child;
    const normalized = rawName.replace(/\./g, "");
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (
      normalized.includes("KNagendarFBHead") ||
      normalized.includes("KNagendar_FBHead") ||
      rawName.includes("FBHead")
    ) {
      for (const portrait of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (portrait instanceof THREE.MeshStandardMaterial) polishPortrait(portrait);
      }
      return;
    }
    if (normalized.includes("StealthHoodShell") || rawName.includes("Stealth_Hood_Shell")) {
      return;
    }
    if (!mat) return;

    if (normalized.startsWith("KEYS")) {
      const isCyan = keyIndex % 5 === 0;
      keyIndex++;
      mat.emissive = new THREE.Color(isCyan ? "#00e5ff" : "#00ff9d");
      mat.emissiveIntensity = 0.55;
    } else if (mat.name === "Material.028") {
      mat.color.set("#030b09");
      mat.map = screenTexture;
      mat.emissive = new THREE.Color("#00ff9d");
      mat.emissiveMap = screenTexture;
      mat.emissiveIntensity = 1.05;
      mat.roughness = 0.2;
    } else if (normalized === "screenlight" || mat.name?.includes("screenlight")) {
      mat.color.set("#00e5ff");
      mat.emissive = new THREE.Color("#00e5ff");
      mat.emissiveIntensity = 0.8;
    }
  });
}

const setCharacter = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  compile = true
) => {
  const loadCharacter = async (signal: AbortSignal): Promise<GLTF> => {
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    loader.setDRACOLoader(dracoLoader);

    try {
      const data = await loadCharacterData(signal);
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const gltf = await loader.parseAsync(data, "");
      if (signal.aborted) {
        disposeCharacter(gltf.scene);
        throw new DOMException("Aborted", "AbortError");
      }
      applyRuntimePolish(gltf.scene);
      stabilizeNeck(gltf.scene);
      styleHoodie(gltf.scene);
      addSpectacles(gltf.scene);
      addEarDiamond(gltf.scene);
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
            if (material instanceof THREE.MeshStandardMaterial && material.map) {
              material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            }
          }
        }
      });
      if (compile) await renderer.compileAsync(gltf.scene, camera, scene);
      if (signal.aborted) {
        disposeCharacter(gltf.scene);
        throw new DOMException("Aborted", "AbortError");
      }
      const footR = gltf.scene.getObjectByName("footR");
      const footL = gltf.scene.getObjectByName("footL");
      if (footR) footR.position.y = 3.36;
      if (footL) footL.position.y = 3.36;
      return gltf;
    } finally {
      dracoLoader.dispose();
    }
  };
  return { loadCharacter };
};

export function disposeCharacter(character: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  character.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    geometries.add(child.geometry);
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => { disposeEyeMaterial(material); material.dispose(); });
  textures.forEach((texture) => texture.dispose());
}

export default setCharacter;
