// Run with Node 22.6+ and --experimental-strip-types.
// This samples the actual skinned mesh and camera projections without a GPU.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { styleHoodie } from "../src/components/Character/utils/hoodieStyle.ts";
import { typingBoneNames } from "../src/data/boneData.ts";

// Strip textures from an in-memory copy so GLTFLoader can run without a DOM.
function geometryOnlyGlb(file) {
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength));
  function removeTextureReferences(value) {
    if (!value || typeof value !== "object") return;
    for (const key of Object.keys(value)) {
      if (key.endsWith("Texture")) delete value[key];
      else removeTextureReferences(value[key]);
    }
  }
  removeTextureReferences(json);
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const key of ["extensionsUsed", "extensionsRequired"]) {
    if (json[key]) json[key] = json[key].filter(name => name !== "EXT_texture_webp");
  }
  const encoded = Buffer.from(JSON.stringify(json));
  const padding = Buffer.alloc((4 - encoded.length % 4) % 4, 0x20);
  const rest = file.subarray(20 + jsonLength);
  const header = Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + encoded.length + padding.length + rest.length, 8);
  header.writeUInt32LE(encoded.length + padding.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  const result = Buffer.concat([header, encoded, padding, rest]);
  return result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength);
}

// The hoodie creates a small canvas label. No pixels are needed for geometry checks.
const noop = () => {};
globalThis.document = {
  createElement: () => ({
    getContext: () => new Proxy({}, {
      get: (target, key) => target[key] ?? noop,
      set: (target, key, value) => (target[key] = value, true),
    }),
  }),
};

const file = readFileSync(new URL("../public/models/character.glb", import.meta.url));
const gltf = await new GLTFLoader().parseAsync(geometryOnlyGlb(file), "");
const root = gltf.scene;
const face = root.getObjectByName("KNagendar_FBHead");
if (!face) throw new Error("Face mesh not found");
function fingerprint(mesh) {
  const hash = createHash("sha256");
  for (const name of ["position", "normal", "skinIndex", "skinWeight"]) {
    const array = mesh.geometry.getAttribute(name).array;
    hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  }
  return hash.digest("hex");
}
const originalFace = fingerprint(face);
styleHoodie(root);
if (fingerprint(face) !== originalFace) throw new Error("Hoodie styling changed the face");

const shirt = root.getObjectByName("BODYSHIRT");
const hood = root.getObjectByName("AvatarHoodieShell");
const head = root.getObjectByName("spine006");
if (!shirt || !hood || !head) throw new Error("Hoodie or head bone not found");
const mixer = new THREE.AnimationMixer(root);
for (const name of ["key1", "key2", "key5", "key6", "typing"]) {
  const clip = gltf.animations.find(item => item.name === name);
  if (!clip) throw new Error("Missing animation " + name);
  const filtered = name === "typing"
    ? new THREE.AnimationClip("typing_filtered", clip.duration,
      clip.tracks.filter(track => typingBoneNames.some(bone => track.name.includes(bone))))
    : clip;
  mixer.clipAction(filtered).setEffectiveTimeScale(1.2).play();
}

root.updateMatrixWorld(true);
// Sample triangle edges across the garment, omitting nearly zero-length edges.
function sampleEdges(mesh, limit) {
  const geometry = mesh.geometry;
  const index = geometry.index;
  const count = index ? index.count : geometry.getAttribute("position").count;
  const candidates = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i + 2 < count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const first = index ? index.getX(i + j) : i + j;
      const second = index ? index.getX(i + (j + 1) % 3) : i + (j + 1) % 3;
      mesh.getVertexPosition(first, a);
      mesh.getVertexPosition(second, b);
      const length = a.distanceTo(b);
      if (length > 0.04) candidates.push({ first, second, length });
    }
  }
  const stride = Math.max(1, Math.floor(candidates.length / limit));
  return candidates.filter((_, i) => i % stride === 0).slice(0, limit);
}
const cloth = [shirt, hood].map(mesh => ({
  mesh, edges: sampleEdges(mesh, 450), maxStretch: 0, overDouble: 0,
}));
const position = shirt.geometry.getAttribute("position");
const shoulderIds = [];
for (let i = 0; i < position.count; i++) {
  const x = Math.abs(position.getX(i)), y = position.getY(i);
  if (x >= 0.55 && x <= 2.75 && y >= 10.9) shoulderIds.push(i);
}
if (!shoulderIds.length) throw new Error("No shoulder vertices found");

// Project the same posed geometry from front, side and elevated viewpoints.
const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 60);
const target = new THREE.Vector3(0, 11.55, 0);
const views = [];
for (const azimuth of [-90, -60, -45, -30, -15, 0, 15, 30, 45, 60, 90]) {
  for (const elevation of [-12, 0, 12]) {
    const a = THREE.MathUtils.degToRad(azimuth), e = THREE.MathUtils.degToRad(elevation);
    camera.position.set(Math.sin(a) * Math.cos(e) * 10,
      target.y + Math.sin(e) * 10, Math.cos(a) * Math.cos(e) * 10);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    views.push({
      name: `${azimuth}° / ${elevation}°`,
      matrix: new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      clipped: 0,
    });
  }
}
const headRest = head.quaternion.clone(), offset = new THREE.Quaternion(), rotation = new THREE.Euler(0, 0, 0, "YXZ");
const a = new THREE.Vector3(), b = new THREE.Vector3();
const stretches = [];
const shoulderDrops = [];
let poses = 0, projections = 0, invalid = 0, clipped = 0;
const started = performance.now();
for (let frame = 0; frame < 12; frame++) {
  for (const yaw of [-0.46, -0.23, 0, 0.23, 0.46]) {
    for (const pitch of [-0.23, -0.115, 0, 0.115, 0.23]) {
      for (const roll of [-0.06, 0, 0.06]) {
        mixer.setTime(frame * 2.125 / 12);
        rotation.set(pitch, yaw, roll, "YXZ");
        head.quaternion.copy(headRest).multiply(offset.setFromEuler(rotation));
        root.updateMatrixWorld(true);
        poses++;
        for (const garment of cloth) {
          const { mesh, edges } = garment;
          for (const edge of edges) {
            mesh.getVertexPosition(edge.first, a);
            mesh.getVertexPosition(edge.second, b);
            const ratio = a.distanceTo(b) / edge.length;
            if (!Number.isFinite(ratio)) invalid++;
            else {
              stretches.push(ratio);
              garment.maxStretch = Math.max(garment.maxStretch, ratio);
              if (ratio > 2) garment.overDouble++;
            }
          }
        }
        const points = shoulderIds.map(id => shirt.getVertexPosition(id, new THREE.Vector3())
          .applyMatrix4(shirt.matrixWorld));
        for (const side of [-1, 1]) {
          let inner = -Infinity, outer = -Infinity;
          for (const point of points) {
            const x = point.x * side;
            if (x >= 0.65 && x <= 0.95) inner = Math.max(inner, point.y);
            if (x >= 1.45 && x <= 1.75) outer = Math.max(outer, point.y);
          }
          if (Number.isFinite(inner) && Number.isFinite(outer)) shoulderDrops.push(inner - outer);
        }
        for (const view of views) {
          projections++;
          for (const point of points) {
            a.copy(point).applyMatrix4(view.matrix);
            if (![a.x, a.y, a.z].every(Number.isFinite)) invalid++;
            else if (Math.abs(a.x) > 1 || Math.abs(a.y) > 1 || Math.abs(a.z) > 1) {
              clipped++;
              view.clipped++;
            }
          }
        }
      }
    }
  }
}
stretches.sort((a, b) => a - b);
shoulderDrops.sort((a, b) => a - b);
const percentile = p => stretches[Math.floor((stretches.length - 1) * p)];
console.log(JSON.stringify({
  poses, cameraViews: views.length, poseViewCombinations: projections,
  edgeSamples: stretches.length, stretchP95: +percentile(0.95).toFixed(3),
  maxStretch: +percentile(1).toFixed(3), invalidValues: invalid,
  garments: cloth.map(({ mesh, maxStretch, overDouble }) => ({
    name: mesh.name, maxStretch: +maxStretch.toFixed(3), edgeSamplesOverDouble: overDouble,
  })),
  shoulderDropRange: [+shoulderDrops[0].toFixed(3), +shoulderDrops.at(-1).toFixed(3)],
  shoulderVerticesOutsideFrame: clipped, faceGeometryUnchanged: true,
  croppedViews: views.filter(view => view.clipped).map(({ name, clipped }) => ({ name, clipped })),
  seconds: +( (performance.now() - started) / 1000 ).toFixed(2),
}, null, 2));
if (invalid) process.exitCode = 1;
