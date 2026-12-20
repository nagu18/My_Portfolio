import * as THREE from "three";
import paths from "./spectaclePaths.json";

type SurfacePoint = { position: THREE.Vector3; normal: THREE.Vector3 };

// Project the frame outlines onto the face atlas so the glasses follow the head rig.
export function addSpectacles(character: THREE.Object3D) {
  const head = character.getObjectByName("KNagendar_FBHead");
  if (!(head instanceof THREE.SkinnedMesh)) return;
  const headMesh = head;
  const { geometry, skeleton } = head;
  const uv = geometry.getAttribute("uv");
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const index = geometry.index;
  const headBone = skeleton.bones.findIndex(
    (bone) => bone.name.replace(/[._]/g, "").toLowerCase() === "spine006"
  );
  if (!uv || !position || !normal || headBone < 0) return;

  const triangles: { a: number; b: number; c: number; x: number; y: number;
    ux: number; uy: number; vx: number; vy: number; det: number;
    minX: number; maxX: number; minY: number; maxY: number }[] = [];
  const count = index ? index.count : uv.count;
  for (let i = 0; i < count; i += 3) {
    const a = index ? index.getX(i) : i;
    const b = index ? index.getX(i + 1) : i + 1;
    const c = index ? index.getX(i + 2) : i + 2;
    const x = uv.getX(a), y = uv.getY(a);
    const bx = uv.getX(b), by = uv.getY(b), cx = uv.getX(c), cy = uv.getY(c);
    const ux = bx - x, uy = by - y, vx = cx - x, vy = cy - y;
    const det = ux * vy - uy * vx;
    if (Math.abs(det) < 1e-12) continue;
    triangles.push({ a, b, c, x, y, ux, uy, vx, vy, det,
      minX: Math.min(x, bx, cx), maxX: Math.max(x, bx, cx),
      minY: Math.min(y, by, cy), maxY: Math.max(y, by, cy) });
  }
  function project(px: number, py: number): SurfacePoint {
    const u = (780 + px) / 2048, v = (810 + py) / 2048;
    for (const t of triangles) {
      if (u < t.minX || u > t.maxX || v < t.minY || v > t.maxY) continue;
      const dx = u - t.x, dy = v - t.y;
      const b = (dx * t.vy - dy * t.vx) / t.det;
      const c = (t.ux * dy - t.uy * dx) / t.det;
      const a = 1 - b - c;
      if (a < -1e-5 || b < -1e-5 || c < -1e-5) continue;
      const interpolate = (attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) =>
        new THREE.Vector3().fromBufferAttribute(attribute, t.a).multiplyScalar(a)
          .addScaledVector(new THREE.Vector3().fromBufferAttribute(attribute, t.b), b)
          .addScaledVector(new THREE.Vector3().fromBufferAttribute(attribute, t.c), c);
      return { position: interpolate(position), normal: interpolate(normal).normalize() };
    }
    // UV seams can leave a small gap at the temples. Use the nearest atlas vertex.
    let nearest = 0, distance = Infinity;
    for (let i = 0; i < uv.count; i++) {
      const d = (uv.getX(i) - u) ** 2 + (uv.getY(i) - v) ** 2;
      if (d < distance) { distance = d; nearest = i; }
    }
    return { position: new THREE.Vector3().fromBufferAttribute(position, nearest),
      normal: new THREE.Vector3().fromBufferAttribute(normal, nearest).normalize() };
  }
  function attach(shape: THREE.BufferGeometry, material: THREE.Material) {
    const size = shape.getAttribute("position").count;
    const indices = new Uint16Array(size * 4), weights = new Float32Array(size * 4);
    for (let i = 0; i < size; i++) {
      indices[4 * i] = headBone;
      weights[4 * i] = 1;
    }
    shape.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
    shape.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    const mesh = new THREE.SkinnedMesh(shape, material);
    mesh.name = "AvatarSpectacles";
    mesh.bind(skeleton, headMesh.bindMatrix);
    mesh.frustumCulled = false;
    headMesh.add(mesh);
  }
  const acetate = new THREE.MeshPhysicalMaterial({
    color: 0x1b1a1a, roughness: 0.38, metalness: 0.03,
    clearcoat: 0.28, clearcoatRoughness: 0.32, envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  // The front has a fixed wrap and stays clear of the cheeks.
  const frontDepth = (x: number) => 1.030 - 0.75 * x * x;
  const frontNormal = (x: number) => new THREE.Vector3(1.5 * x, 0, 1).normalize();
  function frame(points: number[][], closed: boolean, arm = false) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed, "catmullrom", 0.5
    );
    const segments = closed ? 120 : 48;
    const samples: SurfacePoint[] = Array.from({ length: closed ? segments : segments + 1 }, (_, i) => {
      const p = curve.getPoint(i / segments);
      const surface = project(p.x, p.y);
      if (arm) {
        // The arms leave the frame at the hinge and curve back toward the ears.
        const towardHinge = points === paths.leftArm ? i / segments : 1 - i / segments;
        const blend = towardHinge ** 2.5;
        surface.position.addScaledVector(surface.normal, 0.014 * (1 - blend));
        surface.position.z = THREE.MathUtils.lerp(surface.position.z, frontDepth(surface.position.x), blend);
        surface.normal.lerp(frontNormal(surface.position.x), blend).normalize();
      } else {
        surface.position.z = frontDepth(surface.position.x);
        surface.normal.copy(frontNormal(surface.position.x));
      }
      return surface;
    });
    if (arm) {
      const leftArm = points === paths.leftArm;
      const end = leftArm ? samples[0] : samples[samples.length - 1];
      const next = leftArm ? samples[1] : samples[samples.length - 2];
      const side = Math.sign(end.position.x);
      const start = end.position;
      const tangent = start.clone().sub(next.position).normalize();
      const tip = start.clone().add(new THREE.Vector3(-side * 0.025, -0.15, -0.16));
      const hook = new THREE.CubicBezierCurve3(
        start, start.clone().addScaledVector(tangent, 0.055),
        tip.clone().add(new THREE.Vector3(side * 0.008, 0.045, 0.045)), tip
      );
      const tail = Array.from({ length: 12 }, (_, i) => ({
        position: hook.getPoint((i + 1) / 12),
        normal: end.normal.clone().lerp(new THREE.Vector3(side, 0, 0), (i + 1) / 12).normalize(),
      }));
      if (leftArm) samples.unshift(...tail.reverse());
      else samples.push(...tail);
    }
    const vertices: number[] = [], indices: number[] = [];
    const sides = 12, length = samples.length;
    for (let i = 0; i < length; i++) {
      const prev = samples[closed ? (i + length - 1) % length : Math.max(0, i - 1)].position;
      const next = samples[closed ? (i + 1) % length : Math.min(length - 1, i + 1)].position;
      const tangent = next.clone().sub(prev).normalize();
      const across = new THREE.Vector3().crossVectors(tangent, samples[i].normal).normalize();
      const depth = new THREE.Vector3().crossVectors(across, tangent).normalize();
      const brow = THREE.MathUtils.smoothstep(samples[i].position.y, 13.12, 13.46);
      const tipDistance = arm ? Math.min(
        points === paths.leftArm ? i : length - 1 - i, 12
      ) / 12 : 1;
      const taper = arm ? 0.36 + 0.64 * THREE.MathUtils.smoothstep(tipDistance, 0, 1) : 1;
      const hingeDistance = arm ? Math.max(0, points === paths.leftArm ? length - 1 - i : i) / segments : 1;
      const armWidth = 0.017 + 0.009 * (1 - THREE.MathUtils.smoothstep(hingeDistance, 0, 0.35));
      const width = (arm ? armWidth : closed ? 0.0125 + 0.008 * brow : 0.018) * taper;
      for (let j = 0; j < sides; j++) {
        const angle = j * Math.PI * 2 / sides;
        const rounded = (value: number) => Math.sign(value) * Math.pow(Math.abs(value), 0.72);
        const p = samples[i].position.clone()
          .addScaledVector(across, rounded(Math.cos(angle)) * width)
          .addScaledVector(depth, rounded(Math.sin(angle)) * (arm ? 0.009 : 0.011) * taper);
        vertices.push(p.x, p.y, p.z);
        if (closed || i < length - 1) {
          const a = i * sides + j, b = i * sides + (j + 1) % sides;
          const c = ((i + 1) % length) * sides + j;
          const d = ((i + 1) % length) * sides + (j + 1) % sides;
          indices.push(a, c, b, b, c, d);
        }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    attach(shape, acetate);
  }
  frame(paths.left, true);
  frame(paths.right, true);
  frame(paths.bridge, false);
  frame(paths.leftArm, false, true);
  frame(paths.rightArm, false, true);

}
