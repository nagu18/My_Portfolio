import * as THREE from "three";

const smoothstep = (low: number, high: number, value: number) => {
  const t = THREE.MathUtils.clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

// Keep the collar and the bottom of the hood attached to the torso as the
// head turns. The exported meshes were originally rigidly weighted to the head.
export function stabilizeNeck(character: THREE.Object3D) {
  character.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const name = object.name.replace(/[._]/g, "").toLowerCase();
    const isHead = name.includes("fbhead");
    const isHood = name.includes("stealthhoodshell");
    if (!isHead && !isHood) return;

    const boneIndex = (name: string) => object.skeleton.bones.findIndex(
      (bone) => bone.name.replace(/[._]/g, "").toLowerCase() === name
    );
    const torso = boneIndex("spine003");
    const neck = boneIndex("spine005");
    const head = boneIndex("spine006");
    const position = object.geometry.getAttribute("position");
    const indices = object.geometry.getAttribute("skinIndex");
    const weights = object.geometry.getAttribute("skinWeight");
    if (torso < 0 || neck < 0 || head < 0 || !position || !indices || !weights) return;
    const edgeColors = isHead ? new Float32Array(position.count * 4) : undefined;

    for (let i = 0; i < position.count; i++) {
      // These meshes use the exported model coordinates, with Y as height.
      const height = position.getY(i);
      if (isHead) {
        // Tuck the wide rear edge of the neck inside the shirt collar.
        const lowerNeck = 1 - smoothstep(11.7, 12.3, height);
        const depth = position.getZ(i);
        if (edgeColors) {
          const rear = 1 - smoothstep(-0.65, -0.20, depth);
          const alpha = 1 - rear * lowerNeck;
          edgeColors.set([1, 1, 1, alpha], i * 4);
        }
        position.setX(i, position.getX(i) * (1 - 0.12 * lowerNeck));
        if (depth < 0) position.setZ(i, depth * (1 - 0.40 * lowerNeck));
      }
      const neckWeight = smoothstep(11.35, 12.15, height);
      const headWeight = isHead
        ? smoothstep(12.0, 12.65, height)
        : smoothstep(11.8, 13.6, height);
      indices.setXYZW(i, torso, neck, head, 0);
      weights.setXYZW(i, (1 - neckWeight) * (1 - headWeight),
        neckWeight * (1 - headWeight), headWeight, 0);
    }
    indices.needsUpdate = true;
    weights.needsUpdate = true;
    if (isHead) {
      position.needsUpdate = true;
      object.geometry.computeBoundingSphere();
      // Feather the rear neck edge into the shirt when viewed in profile.
      if (edgeColors) {
        object.geometry.setAttribute("color", new THREE.BufferAttribute(edgeColors, 4));
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          material.vertexColors = true;
          material.transparent = true;
          material.alphaTest = 0.02;
          material.needsUpdate = true;
        }
      }
    }
    object.frustumCulled = false;
  });
}
