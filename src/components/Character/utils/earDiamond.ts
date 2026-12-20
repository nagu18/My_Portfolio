import * as THREE from "three";

// A round-cut stone with a small silver setting, attached to the earlobe.
export function addEarDiamond(character: THREE.Object3D) {
  const head = character.getObjectByName("KNagendar_FBHead");
  if (!(head instanceof THREE.SkinnedMesh)) return;
  const uv = head.geometry.getAttribute("uv");
  const position = head.geometry.getAttribute("position");
  const normal = head.geometry.getAttribute("normal");
  const headBone = head.skeleton.bones.findIndex(
    (bone) => bone.name.replace(/[._]/g, "").toLowerCase() === "spine006"
  );
  if (!uv || !position || !normal || headBone < 0) return;

  let anchor = 0;
  let nearest = Infinity;
  for (let i = 0; i < uv.count; i++) {
    const distance = (uv.getX(i) - 650 / 2048) ** 2 + (uv.getY(i) - 998 / 2048) ** 2;
    if (distance < nearest) { nearest = distance; anchor = i; }
  }
  const outward = new THREE.Vector3().fromBufferAttribute(normal, anchor).normalize();
  const center = new THREE.Vector3().fromBufferAttribute(position, anchor).addScaledVector(outward, 0.0054);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), outward);
  const headMesh = head;

  function attach(geometry: THREE.BufferGeometry, material: THREE.Material) {
    geometry.scale(0.6, 0.6, 0.6);
    geometry.applyQuaternion(rotation);
    geometry.translate(center.x, center.y, center.z);
    const count = geometry.getAttribute("position").count;
    const indices = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      indices[i * 4] = headBone;
      weights[i * 4] = 1;
    }
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.name = "AvatarEarDiamond";
    mesh.bind(headMesh.skeleton, headMesh.bindMatrix);
    mesh.frustumCulled = false;
    headMesh.add(mesh);
  }

  const radius = 0.038;
  const vertices: number[] = [];
  const colors: number[] = [];
  const table = (i: number) => {
    const angle = i * Math.PI / 4;
    return [Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52, 0.023];
  };
  const girdle = (i: number) => {
    const angle = i * Math.PI / 8;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  };
  const facet = (a: number[], b: number[], c: number[], shade: number) => {
    vertices.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++) colors.push(shade * 0.91, shade * 0.96, shade);
  };
  for (let i = 0; i < 8; i++) {
    const shade = [0.92, 0.74, 1, 0.82, 0.96, 0.78, 0.98, 0.86][i];
    facet([0, 0, 0.023], table(i), table(i + 1), 1);
    facet(table(i), girdle(i * 2), girdle(i * 2 + 1), shade);
    facet(table(i), girdle(i * 2 + 1), table(i + 1), 1.05 - shade * 0.12);
    facet(table(i + 1), girdle(i * 2 + 1), girdle(i * 2 + 2), shade * 0.92);
    facet(girdle(i * 2), [0, 0, -0.026], girdle(i * 2 + 1), shade);
    facet(girdle(i * 2 + 1), [0, 0, -0.026], girdle(i * 2 + 2), shade);
  }
  const stone = new THREE.BufferGeometry();
  stone.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  stone.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  stone.computeVertexNormals();
  attach(stone, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, metalness: 0.12, roughness: 0.16,
    clearcoat: 1, clearcoatRoughness: 0.08, flatShading: true,
  }));
  attach(new THREE.TorusGeometry(radius, 0.0045, 8, 32), new THREE.MeshStandardMaterial({
    color: 0xc6cbd0, metalness: 0.65, roughness: 0.27,
  }));
}
