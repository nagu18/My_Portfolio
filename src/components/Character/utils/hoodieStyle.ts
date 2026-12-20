import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Height, half width, half depth, depth center, opening angle.
const hoodProfile = [
  [11.16, 0.72, 0.67, -0.12, 0.08],
  [11.40, 0.82, 0.78, -0.14, 0.20],
  [11.67, 0.91, 0.91, -0.16, 0.52],
  [12.00, 0.96, 1.00, -0.17, 0.86],
  [12.30, 1.00, 1.07, -0.17, 1.07],
  [12.65, 1.04, 1.11, -0.17, 1.32],
  [13.00, 1.07, 1.14, -0.17, 1.52],
  [13.40, 1.07, 1.15, -0.17, 1.53],
  [13.75, 1.00, 1.11, -0.17, 1.28],
  [14.03, 0.87, 1.02, -0.18, 0.92],
  [14.23, 0.66, 0.80, -0.20, 0.59],
  [14.40, 0.44, 0.59, -0.23, 0.00],
  [14.52, 0.27, 0.36, -0.26, 0.00],
  [14.59, 0.001, 0.001, -0.28, 0.00],
];

const rimTop = 14.40;

function profileAt(v: number) {
  const at = THREE.MathUtils.clamp(v, 0, 1) * (hoodProfile.length - 1);
  const i = Math.min(Math.floor(at), hoodProfile.length - 2), t = at - i;
  return hoodProfile[i].map((b, k) => {
    const a = hoodProfile[Math.max(0, i - 1)][k], c = hoodProfile[i + 1][k];
    const d = hoodProfile[Math.min(hoodProfile.length - 1, i + 2)][k];
    return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t
      + (-a + 3 * b - 3 * c + d) * t * t * t);
  });
}

function hoodPoint(v: number, u: number) {
  const [y, profileWidth, profileDepth, center, profileOpening] = profileAt(v);
  // The crown follows an ellipsoid so its silhouette rounds over the head.
  const cap = Math.sqrt(Math.max(0.000001, (14.59 - y) / 0.19));
  const capBlend = THREE.MathUtils.smoothstep(y, 14.33, 14.42);
  const rx = THREE.MathUtils.lerp(profileWidth, 0.44 * cap, capBlend);
  const rz = THREE.MathUtils.lerp(profileDepth, 0.59 * cap, capBlend);
  // A rounded opening meets the crown with a horizontal tangent.
  const roundOpening = 0.66 * Math.sqrt(Math.max(0, (rimTop - y) / 0.22));
  const opening = THREE.MathUtils.lerp(profileOpening, roundOpening,
    THREE.MathUtils.smoothstep(y, 14.10, 14.22));
  const angle = opening + (Math.PI * 2 - 2 * opening) * u;
  // Tuck the lower front into the shirt collar so the hood drapes into it.
  const tuck = 0.65 * (1 - THREE.MathUtils.smoothstep(y, 11.65, 12.4))
    * THREE.MathUtils.smoothstep(Math.cos(angle), 0, 0.65);
  // Localized folds fall toward the back of the collar.
  const foldMask = THREE.MathUtils.smoothstep(u, 0, 0.08)
    * (1 - THREE.MathUtils.smoothstep(u, 0.92, 1));
  const crease = 11.91 + 0.25 * (1 + Math.cos(angle)) + 0.08 * Math.sin(angle);
  const fold = foldMask * (0.028 * Math.exp(-Math.pow((y - crease) / 0.15, 2))
    - 0.016 * Math.exp(-Math.pow((y - crease - 0.17) / 0.16, 2)));
  const sideFold = foldMask * 0.018 * Math.sin(angle * 3 + y * 3.2)
    * Math.exp(-Math.pow((y - 12.65) / 0.55, 2));
  const drape = 0.035 * Math.exp(-Math.pow((y - 12.35) / 0.50, 2))
    * THREE.MathUtils.smoothstep(-Math.cos(angle), 0.2, 0.9);
  return new THREE.Vector3((rx + fold + sideFold) * Math.sin(angle), y,
    center + (rz + fold + sideFold + drape) * Math.cos(angle) - tuck);
}

function rimEnd() {
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (profileAt(middle)[0] < rimTop) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function hoodNormal(v: number, u: number) {
  const tangent = hoodPoint(v, Math.min(1, u + 0.001)).sub(hoodPoint(v, Math.max(0, u - 0.001)));
  const vertical = hoodPoint(Math.min(1, v + 0.001), u).sub(hoodPoint(Math.max(0, v - 0.001), u));
  return new THREE.Vector3().crossVectors(tangent, vertical).normalize();
}

function fittedPosition(x: number, y: number, z: number) {
  const width = Math.abs(x);
  const arm = THREE.MathUtils.smoothstep(width, 1.65, 2.5);
  const wrist = THREE.MathUtils.smoothstep(width, 4.8, 5.6);
  const torso = 1 - THREE.MathUtils.smoothstep(width, 1.15, 2.15);
  const sleeve = THREE.MathUtils.smoothstep(width, 2.05, 2.8)
    * (1 - THREE.MathUtils.smoothstep(width, 4.65, 5.5));
  const waist = torso * Math.exp(-Math.pow((y - 8.9) / 1.05, 2));
  const chest = torso * Math.exp(-Math.pow((y - 10.9) / 0.75, 2));
  const shoulder = THREE.MathUtils.smoothstep(width, 0.75, 1.9)
    * (1 - THREE.MathUtils.smoothstep(width, 2.2, 2.8))
    * THREE.MathUtils.smoothstep(y, 11.35, 12.1);
  // Let the shoulder slope away from the neck without narrowing the sleeves.
  const shoulderFit = THREE.MathUtils.smoothstep(width, 0.65, 1.9)
    * (1 - THREE.MathUtils.smoothstep(width, 2.6, 3.5))
    * Math.exp(-Math.pow((y - 11.65) / 0.65, 2));
  // A soft diagonal drape falls from each side of the collar toward the arm.
  const front = THREE.MathUtils.smoothstep(z, -0.12, 0.32);
  const neckline = front * (1 - THREE.MathUtils.smoothstep(width, 0.15, 0.80))
    * THREE.MathUtils.smoothstep(y, 11.35, 11.90);
  const drapeSpan = THREE.MathUtils.smoothstep(width, 0.55, 0.9)
    * (1 - THREE.MathUtils.smoothstep(width, 1.55, 2.05));
  const drapeY = 11.48 - (width - 0.75) * (x < 0 ? 0.66 : 0.76);
  const drape = front * drapeSpan * (0.022 * Math.exp(-Math.pow((y - drapeY) / 0.16, 2))
    - 0.014 * Math.exp(-Math.pow((y - drapeY + 0.19) / 0.19, 2)));
  const elbow = Math.exp(-Math.pow((width - 3.7) / 0.42, 2)) * sleeve;
  const crease = elbow * 0.018 * Math.sin((width - 3.7) * 20 + (z + 0.28) * 3);
  const hem = torso * Math.exp(-Math.pow((y - 7.65) / 0.50, 2));
  return new THREE.Vector3(
    x * (1 - 0.14 * waist + 0.002 * chest - 0.025 * hem - 0.025 * shoulderFit),
    11.1 + (y - 11.1) * (1 - 0.10 * arm - 0.07 * wrist - 0.065 * sleeve + crease)
      - 0.065 * shoulder - 0.075 * shoulderFit - 0.095 * neckline,
    -0.28 + (z + 0.28) * (1 - 0.12 * arm - 0.06 * wrist - 0.065 * sleeve + crease)
      * (1 - 0.075 * waist + 0.008 * chest - 0.025 * hem) + drape
  );
}

function fittedPants(x: number, y: number, z: number) {
  // Taper the trouser legs gently into the shoes, retaining room at the knees.
  const side = x < 0 ? -1 : 1;
  const center = side * 0.805;
  const ankle = 1 - THREE.MathUtils.smoothstep(y, 1.0, 4.35);
  const calf = Math.exp(-Math.pow((y - 2.8) / 0.85, 2));
  const knee = Math.exp(-Math.pow((y - 4.3) / 0.48, 2));
  const fold = knee * 0.012 * Math.sin((y - 4.3) * 15 + (z + 0.34) * 3);
  return new THREE.Vector3(
    center + (x - center) * (1 - 0.19 * ankle + 0.025 * calf + fold),
    y,
    -0.34 + (z + 0.34) * (1 - 0.16 * ankle + 0.03 * calf + fold)
  );
}

function fitMesh(mesh: THREE.SkinnedMesh, deform: (x: number, y: number, z: number) => THREE.Vector3) {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute("position"), normal = geometry.getAttribute("normal");
  const morphs = geometry.morphAttributes.position ?? [];
  const epsilon = 0.0001;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const p = deform(x, y, z);
    if (normal) {
      const dx = deform(x + epsilon, y, z).sub(p).divideScalar(epsilon);
      const dy = deform(x, y + epsilon, z).sub(p).divideScalar(epsilon);
      const dz = deform(x, y, z + epsilon).sub(p).divideScalar(epsilon);
      const normalMatrix = new THREE.Matrix3().set(dx.x, dy.x, dz.x, dx.y, dy.y, dz.y, dx.z, dy.z, dz.z)
        .invert().transpose();
      const n = new THREE.Vector3().fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    // Transform the typing morphs with the same fit as the rest mesh.
    for (const morph of morphs) {
      const m = new THREE.Vector3().fromBufferAttribute(morph, i);
      if (geometry.morphTargetsRelative) m.add(new THREE.Vector3(x, y, z));
      const fitted = deform(m.x, m.y, m.z);
      if (geometry.morphTargetsRelative) fitted.sub(p);
      morph.setXYZ(i, fitted.x, fitted.y, fitted.z);
    }
    position.setXYZ(i, p.x, p.y, p.z);
  }
  position.needsUpdate = true;
  if (normal) normal.needsUpdate = true;
  morphs.forEach(m => { m.needsUpdate = true; });
  geometry.computeBoundingSphere();
}

function fittedHand(x: number, y: number, z: number) {
  // Preserve the wrist attachment while making the fingers and palms less bulky.
  const amount = 0.09 * THREE.MathUtils.smoothstep(Math.abs(x), 5.68, 6.35);
  const wrist = Math.sign(x) * 5.68;
  return new THREE.Vector3(wrist + (x - wrist) * (1 - amount),
    11.1 + (y - 11.1) * (1 - amount), -0.28 + (z + 0.28) * (1 - amount));
}

function stabilizeShirtHem(shirt: THREE.SkinnedMesh) {
  const bones = shirt.skeleton.bones;
  const find = (name: string) => bones.findIndex(b => b.name.replace(/[._]/g, "").toLowerCase() === name);
  const pairs = [[find("thighl"), find("pelvisl")], [find("thighr"), find("pelvisr")]];
  if (pairs.some(pair => pair.some(index => index < 0))) return;
  const indices = shirt.geometry.getAttribute("skinIndex");
  const weights = shirt.geometry.getAttribute("skinWeight");
  if (!indices || !weights) return;
  // The shirt hangs from the hips as the legs move into the typing pose.
  for (let i = 0; i < indices.count; i++) {
    for (let j = 0; j < 4; j++) {
      const pair = pairs.find(([thigh]) => indices.getComponent(i, j) === thigh);
      if (pair) indices.setComponent(i, j, pair[1]);
    }
  }
  indices.needsUpdate = true;
}

function fabricTexture() {
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const thread = Math.sin(x * Math.PI / 4) * Math.sin(y * Math.PI / 4);
    const noise = ((x * 73 + y * 151 + x * y * 13) % 19) / 19;
    const value = Math.round(245 + 5 * thread + 4 * noise);
    const i = (y * size + x) * 4;
    data.set([value, value, value, 255], i);
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 18);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipMapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function cuffFabric(fleece: THREE.MeshStandardMaterial) {
  const material = fleece.clone();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vClothRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvClothRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vClothRest;")
      .replace("#include <map_fragment>", `
        #include <map_fragment>
        float cuff = smoothstep(5.17, 5.24, abs(vClothRest.x));
        float ribPhase = atan(vClothRest.z + 0.28, vClothRest.y - 11.1) * 72.0;
        float ribDetail = 1.0 - smoothstep(0.4, 1.3, fwidth(ribPhase));
        float seamDistance = (abs(vClothRest.x) - 5.20) / 0.035;
        float cuffSeam = exp(-seamDistance * seamDistance);
        diffuseColor.rgb *= 1.0 + cuff * (-0.035 + 0.07 * sin(ribPhase) * ribDetail)
          - 0.12 * cuffSeam;
        // A shallow sewn neckline follows the front of the fleece.
        float neckX = abs(vClothRest.x);
        float neckSpan = (1.0 - smoothstep(0.58, 0.84, neckX))
          * smoothstep(-0.12, 0.16, vClothRest.z);
        float neckY = 11.59 + 0.20 * pow(clamp(neckX / 0.72, 0.0, 1.0), 2.0);
        float neckDistance = vClothRest.y - neckY;
        float seamWidth = max(0.014, fwidth(neckDistance) * 0.8);
        float seamD = neckDistance / seamWidth;
        float foldD = (neckDistance - 0.04) / 0.055;
        float neckSeam = exp(-seamD * seamD);
        float neckFold = exp(-foldD * foldD);
        diffuseColor.rgb *= 1.0 + neckSpan * (0.025 * neckFold - 0.15 * neckSeam);
      `);
  };
  material.customProgramCacheKey = () => "hoodie-ribbed-cuffs-v2";
  return material;
}

function tagTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 216;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#20282b";
  ctx.beginPath(); ctx.roundRect(4, 4, 504, 208, 18); ctx.fill();
  // Fine woven threads and a stitched border.
  ctx.save(); ctx.clip();
  ctx.strokeStyle = "rgba(160,180,176,.10)"; ctx.lineWidth = 1;
  for (let x = -220; x < 512; x += 5) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 216, 216); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#586461"; ctx.lineWidth = 2.5; ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.roundRect(16, 16, 480, 184, 12); ctx.stroke(); ctx.setLineDash([]);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  // The OffSec mark is loaded as a vector to keep the embroidered badge crisp.
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "700 34px monospace"; ctx.fillStyle = "#c9b3f1";
  ctx.fillText("TRY HARDER", 256, 146);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#6ecbcf";
  ctx.beginPath(); ctx.moveTo(53, 146); ctx.lineTo(119, 146); ctx.stroke();
  ctx.strokeStyle = "#a982e3";
  ctx.beginPath(); ctx.moveTo(393, 146); ctx.lineTo(459, 146); ctx.stroke();
  const fallbackWordmark = () => {
    ctx.font = "700 54px sans-serif"; ctx.fillStyle = "#e2e9e7";
    ctx.fillText("OffSec", 256, 81);
    texture.needsUpdate = true;
  };
  if (typeof Image !== "undefined") {
    const logo = new Image();
    logo.onload = () => {
      ctx.drawImage(logo, 113, 37, 286, 69);
      texture.needsUpdate = true;
    };
    logo.onerror = fallbackWordmark;
    logo.src = `${import.meta.env?.BASE_URL ?? "/"}images/offsec-logo.svg`;
  } else fallbackWordmark();
  return texture;
}

function attachSkinned(parent: THREE.SkinnedMesh, geometry: THREE.BufferGeometry,
  material: THREE.Material, name: string, skin?: { indices: number[]; weights: number[] }) {
  if (skin) {
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skin.indices, 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skin.weights, 4));
  } else {
    const bones = parent.skeleton.bones;
    const find = (name: string) => bones.findIndex(b => b.name.replace(/[._]/g, "").toLowerCase() === name);
    const torso = find("spine003"), neck = find("spine005"), head = find("spine006");
    const position = geometry.getAttribute("position");
    const indices: number[] = [], weights: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const n = THREE.MathUtils.smoothstep(y, 11.35, 12.15);
      const h = THREE.MathUtils.smoothstep(y, 11.8, 13.6);
      indices.push(torso, neck, head, 0);
      weights.push((1 - n) * (1 - h), n * (1 - h), h, 0);
    }
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  }
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.name = name;
  mesh.bind(parent.skeleton, parent.bindMatrix);
  mesh.frustumCulled = false;
  parent.add(mesh);
}

function addFittedHood(hood: THREE.SkinnedMesh, fleece: THREE.MeshStandardMaterial) {
  const outer: number[] = [], inner: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = [];
  const rows = 72, columns = 80;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
    const v = i / rows, u = j / columns;
    const p = hoodPoint(v, u), normal = hoodNormal(v, u);
    outer.push(p.x, p.y, p.z);
    normals.push(normal.x, normal.y, normal.z);
    p.addScaledVector(normal, -0.055);
    inner.push(p.x, p.y, p.z);
    uv.push(u, v);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
    const a = i * (columns + 1) + j, b = a + 1, c = a + columns + 1, d = c + 1;
    indices.push(a, b, c, b, d, c);
  }
  const outerGeometry = new THREE.BufferGeometry();
  outerGeometry.setAttribute("position", new THREE.Float32BufferAttribute(outer, 3));
  outerGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  outerGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  outerGeometry.setIndex(indices);
  attachSkinned(hood, outerGeometry, fleece, "AvatarHoodieShell");
  const lining = new THREE.BufferGeometry();
  lining.setAttribute("position", new THREE.Float32BufferAttribute(inner, 3));
  lining.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  lining.setIndex(indices.map((_, i) => indices[i - i % 3 + (2 - i % 3)]));
  lining.computeVertexNormals();
  const liningColor = new THREE.Color(0x242b30);
  const fleeceColor = fleece.color;
  const colors: number[] = [];
  for (let i = 0; i < inner.length; i += 3) {
    const blend = THREE.MathUtils.smoothstep(inner[i + 1], 11.70, 12.35);
    const color = fleeceColor.clone().lerp(liningColor, blend);
    colors.push(color.r, color.g, color.b);
  }
  lining.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const liningMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 1, side: THREE.DoubleSide,
  });
  attachSkinned(hood, lining, liningMaterial, "AvatarHoodieLining");

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x242c30, roughness: 0.98, side: THREE.DoubleSide,
  });
  const rim: THREE.Vector3[] = [];
  const end = rimEnd();
  for (let i = 0; i <= 80; i++) rim.push(hoodPoint(i / 80 * end, 0));
  for (let i = 79; i >= 0; i--) rim.push(hoodPoint(i / 80 * end, 1));
  const rimCurve = new THREE.CatmullRomCurve3(rim);
  const binding = new THREE.TubeGeometry(rimCurve, 192, 0.014, 8, false);
  const bindingPosition = binding.getAttribute("position");
  // The binding disappears into the folded neckline.
  for (let row = 0; row <= 192; row++) {
    const center = rimCurve.getPointAt(row / 192);
    const scale = 0.04 + 0.96 * THREE.MathUtils.smoothstep(center.y, 11.52, 11.98);
    for (let col = 0; col <= 8; col++) {
      const i = row * 9 + col;
      const p = new THREE.Vector3().fromBufferAttribute(bindingPosition, i).sub(center)
        .multiplyScalar(scale).add(center);
      bindingPosition.setXYZ(i, p.x, p.y, p.z);
    }
  }
  attachSkinned(hood, binding, trimMaterial, "AvatarHoodieBinding");

  // A center seam follows the back of the hood.
  const back = Array.from({ length: 49 }, (_, i) => {
    const v = 0.025 + i / 48 * 0.95;
    return hoodPoint(v, 0.5).addScaledVector(hoodNormal(v, 0.5), 0.009);
  });
  attachSkinned(hood, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(back), 64, 0.012, 6, false),
    trimMaterial, "AvatarHoodieBackSeam");

  const stitches: THREE.BufferGeometry[] = [];
  for (const side of [0.012, 0.988]) {
    for (let i = 1; i < 100; i++) {
      const v0 = i / 102 * end, v1 = (i + 0.48) / 102 * end;
      const a = hoodPoint(v0, side).addScaledVector(hoodNormal(v0, side), 0.008);
      const b = hoodPoint(v1, side).addScaledVector(hoodNormal(v1, side), 0.008);
      const radius = 0.004 * THREE.MathUtils.smoothstep(a.y, 11.76, 12.06);
      if (radius > 0.0005) {
        stitches.push(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, radius, 4, false));
      }
    }
  }
  const stitchGeometry = mergeGeometries(stitches);
  stitches.forEach(g => g.dispose());
  const thread = new THREE.MeshStandardMaterial({ color: 0x56615e, roughness: 1 });
  attachSkinned(hood, stitchGeometry, thread, "AvatarHoodieStitching");
  hood.geometry.setDrawRange(0, 0);
}

function shirtSurface(shirt: THREE.SkinnedMesh) {
  const geometry = shirt.geometry;
  const position = geometry.getAttribute("position"), normal = geometry.getAttribute("normal");
  const skinIndex = geometry.getAttribute("skinIndex"), skinWeight = geometry.getAttribute("skinWeight");
  const index = geometry.index;
  if (!position || !normal || !skinIndex || !skinWeight) return;
  const triangles: { ids: number[]; ax: number; ay: number; ux: number; uy: number;
    vx: number; vy: number; det: number }[] = [];
  const count = index ? index.count : position.count;
  for (let i = 0; i < count; i += 3) {
    const ids = [0, 1, 2].map(j => index ? index.getX(i + j) : i + j);
    const [a, b, c] = ids;
    const ax = position.getX(a), ay = position.getY(a);
    if (Math.max(ax, position.getX(b), position.getX(c)) < -1.75
      || Math.min(ax, position.getX(b), position.getX(c)) > 1.75
      || Math.max(ay, position.getY(b), position.getY(c)) < 8.5
      || Math.min(ay, position.getY(b), position.getY(c)) > 12.05) continue;
    const ux = position.getX(b) - ax, uy = position.getY(b) - ay;
    const vx = position.getX(c) - ax, vy = position.getY(c) - ay, det = ux * vy - uy * vx;
    if (Math.abs(det) > 1e-10) triangles.push({ ids, ax, ay, ux, uy, vx, vy, det });
  }
  return (x: number, y: number) => {
    let best: { ids: number[]; bary: number[]; z: number } | undefined;
    for (const tr of triangles) {
      const dx = x - tr.ax, dy = y - tr.ay;
      const b = (dx * tr.vy - dy * tr.vx) / tr.det;
      const c = (tr.ux * dy - tr.uy * dx) / tr.det, a = 1 - b - c;
      if (Math.min(a, b, c) < -0.0001) continue;
      const bary = [a, b, c];
      const z = tr.ids.reduce((sum, id, k) => sum + position.getZ(id) * bary[k], 0);
      if (!best || z > best.z) best = { ids: tr.ids, bary, z };
    }
    if (!best) return undefined;
    const n = new THREE.Vector3();
    const boneWeights = new Map<number, number>();
    best.ids.forEach((id, k) => {
      const b = best!.bary[k];
      n.addScaledVector(new THREE.Vector3().fromBufferAttribute(normal, id), b);
      for (let j = 0; j < 4; j++) {
        const bone = skinIndex.getComponent(id, j), weight = skinWeight.getComponent(id, j) * b;
        boneWeights.set(bone, (boneWeights.get(bone) || 0) + weight);
      }
    });
    n.normalize();
    const bones = [...boneWeights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = bones.reduce((sum, [, w]) => sum + w, 0) || 1;
    return { point: new THREE.Vector3(x, y, best.z), normal: n,
      bones: Array.from({ length: 4 }, (_, j) => [bones[j]?.[0] ?? 0, (bones[j]?.[1] ?? 0) / total]) };
  };
}

type ShirtSurface = NonNullable<ReturnType<typeof shirtSurface>>;

function surfacePanel(shirt: THREE.SkinnedMesh, surface: ShirtSurface, cols: number, rows: number,
  pointAt: (u: number, v: number) => [number, number, number], material: THREE.Material, name: string) {
  const vertices: number[] = [], normals: number[] = [], uvs: number[] = [], faces: number[] = [];
  const indices: number[] = [], weights: number[] = [];
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
    const u = col / cols, v = row / rows, [x, y, offset] = pointAt(u, v);
    const sample = surface(x, y);
    if (!sample) return;
    const p = sample.point.addScaledVector(sample.normal, offset);
    vertices.push(p.x, p.y, p.z);
    normals.push(sample.normal.x, sample.normal.y, sample.normal.z);
    uvs.push(u, v);
    for (const [bone, weight] of sample.bones) { indices.push(bone); weights.push(weight); }
  }
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const a = row * (cols + 1) + col, b = a + 1, c = a + cols + 1, d = c + 1;
    const at = (id: number) => new THREE.Vector3().fromArray(vertices, id * 3);
    const facing = at(b).sub(at(a)).cross(at(c).sub(at(a)))
      .dot(new THREE.Vector3().fromArray(normals, a * 3));
    if (facing < 0) faces.push(a, c, b, b, c, d);
    else faces.push(a, b, c, b, d, c);
  }
  const panel = new THREE.BufferGeometry();
  panel.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  panel.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  panel.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  panel.setIndex(faces);
  attachSkinned(shirt, panel, material, name, { indices, weights });
}

function addChestTag(shirt: THREE.SkinnedMesh, surface: ShirtSurface) {
  const material = new THREE.MeshStandardMaterial({
    map: tagTexture(), roughness: 0.96, alphaTest: 0.45, side: THREE.DoubleSide,
  });
  surfacePanel(shirt, surface, 18, 8, (u, v) => [0.58 + u * 0.64, 10.89 + v * 0.26, 0.016],
    material, "AvatarHoodieTag");
}

function addPocket(shirt: THREE.SkinnedMesh, surface: ShirtSurface, fleece: THREE.MeshStandardMaterial) {
  const material = fleece.clone();
  material.color.multiplyScalar(0.94);
  material.side = THREE.DoubleSide;
  const width = (v: number) => 1.15 - 0.36 * v
    - 0.045 * (1 - THREE.MathUtils.smoothstep(v, 0, 0.07))
    - 0.045 * THREE.MathUtils.smoothstep(v, 0.93, 1);
  surfacePanel(shirt, surface, 32, 24, (u, v) => [
    (2 * u - 1) * width(v), 8.65 + 1.42 * v,
    0.015 + 0.024 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v),
  ], material, "AvatarHoodiePocket");
  const seam = new THREE.MeshStandardMaterial({ color: 0x30383b, roughness: 1, side: THREE.DoubleSide });
  // Narrow sewn edges follow the same skinned surface as the pocket.
  for (const side of [-1, 1]) {
    surfacePanel(shirt, surface, 2, 32, (u, v) => [
      side * (width(v) - 0.025) + (u - 0.5) * 0.018, 8.67 + 1.38 * v, 0.024,
    ], seam, "AvatarHoodiePocketEdge");
  }
  surfacePanel(shirt, surface, 32, 2, (u, v) => [
    (2 * u - 1) * (width(1) - 0.02), 10.035 + v * 0.018, 0.024,
  ], seam, "AvatarHoodiePocketTop");
}

function addShoulderSeams(shirt: THREE.SkinnedMesh, surface: ShirtSurface) {
  const thread = new THREE.MeshStandardMaterial({ color: 0x282f32, roughness: 1, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    surfacePanel(shirt, surface, 2, 40, (u, v) => [
      side * (0.70 + 0.88 * v + 0.06 * Math.sin(Math.PI * v)) + (u - 0.5) * 0.010,
      11.84 - 1.05 * v, 0.012,
    ], thread, "AvatarHoodieShoulderSeam");
  }
}

export function styleHoodie(character: THREE.Object3D) {
  let hood: THREE.SkinnedMesh | undefined, shirt: THREE.SkinnedMesh | undefined, hands: THREE.SkinnedMesh | undefined;
  let pants: THREE.SkinnedMesh | undefined;
  character.traverse(object => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const name = object.name.replace(/[._]/g, "").toLowerCase();
    if (name === "stealthhoodshell") hood = object;
    if (name === "bodyshirt") shirt = object;
    if (name === "hand") hands = object;
    if (name === "pant") pants = object;
  });
  if (!hood || !shirt || Array.isArray(shirt.material) || !(shirt.material instanceof THREE.MeshStandardMaterial)) return;
  const fleece = shirt.material.clone();
  // Keep the charcoal fabric readable against the dark scene.
  fleece.color.multiplyScalar(1.45);
  fleece.map = fabricTexture();
  fleece.roughness = 0.96;
  fleece.metalness = 0;
  shirt.material = cuffFabric(fleece);
  fitMesh(shirt, fittedPosition);
  stabilizeShirtHem(shirt);
  if (pants) fitMesh(pants, fittedPants);
  if (hands) fitMesh(hands, fittedHand);
  addFittedHood(hood, fleece);
  const surface = shirtSurface(shirt);
  if (surface) {
    addChestTag(shirt, surface);
    addPocket(shirt, surface, fleece);
    addShoulderSeams(shirt, surface);
  }
}
