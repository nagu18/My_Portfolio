import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Material = THREE.Material;

RectAreaLightUniformsLib.init();

function rounded(parent: THREE.Object3D, size: number[], at: number[], material: Material, radius = 0.04) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), material);
  mesh.position.set(at[0], at[1], at[2]);
  parent.add(mesh);
  return mesh;
}

function tube(parent: THREE.Object3D, points: number[][], radius: number, material: Material) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 5, false), material);
  parent.add(mesh);
  return curve;
}

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  paint(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function terminalTexture(variant: number) {
  return canvasTexture(1024, 640, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 1024, 640);
    bg.addColorStop(0, "#102824");
    bg.addColorStop(1, "#050d15");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 640);
    ctx.fillStyle = "#192d30";
    ctx.fillRect(0, 0, 1024, 39);
    ["#f07873", "#e2b65e", "#4bdd9e"].forEach((color, i) => {
      ctx.beginPath(); ctx.arc(23 + 21 * i, 20, 5, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
    });
    ctx.font = "15px monospace";
    ctx.fillStyle = "#9ebfb8";
    ctx.fillText(variant ? "network monitor  /  lab" : "terminal  /  kali linux", 100, 25);
    ctx.strokeStyle = "#23443e";
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 32) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, 640); ctx.stroke(); }
    for (let y = 40; y < 640; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke(); }
    ctx.font = "20px monospace";
    const lines = variant
      ? ["NETWORK TELEMETRY", "interface: eth0", "status: connected", "traffic throughput", "monitoring local lab..."]
      : ["kali@workstation:~$", "[+] session initialized", "[+] lab environment ready", "[+] tools loaded", "kali@workstation:~$ _"];
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? "#53f4ae" : "#a5d2c6";
      ctx.fillText(line, 34, 86 + i * 38);
    });
    ctx.strokeStyle = "#48e9c3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = 35 + i * 9.4;
      const y = 490 + Math.sin(i * 0.22) * 23 + Math.sin(i * 0.77) * 12;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#5e9d8e";
    ctx.font = "15px monospace";
    ctx.fillText("LOCAL WORKSPACE     /     LIVE VIEW", 34, 610);
  });
}

function panelShape() {
  const shape = new THREE.Shape();
  const points = [[-1.04, -0.35], [-0.78, -0.58], [0.78, -0.58], [1.04, -0.35],
    [1.04, 0.32], [0.76, 0.57], [-0.76, 0.57], [-1.04, 0.32]];
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSegments: 2,
    steps: 1, bevelSize: 0.025, bevelThickness: 0.025 });
}

export function createWorkstation() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 80);
  const standard = (color: number, roughness = 0.55, metalness = 0.25) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const frame = standard(0x17252c, 0.38, 0.7);
  const edge = standard(0x35474d, 0.34, 0.75);
  const panel = standard(0x101b21, 0.63, 0.45);
  const black = standard(0x080e13, 0.72, 0.15);
  const rubber = standard(0x101416, 0.92, 0.05);
  const green = new THREE.MeshStandardMaterial({ color: 0x36dca5, emissive: 0x0ea878, emissiveIntensity: 1.5 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x55d9ef, emissive: 0x0898c2, emissiveIntensity: 1.4 });
  const fans: THREE.Group[] = [];
  const textures: THREE.Texture[] = [];

  scene.add(new THREE.HemisphereLight(0xe8ece9, 0x252932, 1.15));
  // Large softboxes give the face broad, gentle reflections as the view pulls back.
  const key = new THREE.RectAreaLight(0xffefdd, 2.6, 5, 5);
  const keyStart = new THREE.Vector3(-1.85, 4.8, 1.8);
  const keyEnd = new THREE.Vector3(-1.45, 4.4, 1.1);
  const lightTarget = new THREE.Vector3(-1.65, 2.3, -3.48);
  key.position.copy(keyStart);
  key.lookAt(lightTarget);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ecbd8, 0.42);
  rim.position.set(0, 4, -6); scene.add(rim);
  const glow = new THREE.PointLight(0x35e5af, 8, 8, 2);
  glow.position.set(3.5, 1.4, 0.3); scene.add(glow);
  const portraitFill = new THREE.RectAreaLight(0xe3eafa, 1.35, 6, 6);
  portraitFill.position.set(-1.5, 3.8, 1.2);
  portraitFill.lookAt(lightTarget);
  scene.add(portraitFill);

  const desk = new THREE.Group();
  scene.add(desk);
  const surface = standard(0x202e35, 0.52, 0.42);
  const grain = canvasTexture(256, 256, (ctx) => {
    const data = ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const n = 135 + ((x * 17 + y * 29 + (x ^ y) * 7) % 24) + ((x + y) % 4 < 2 ? 6 : 0);
      data.data.set([n, n + 2, n + 4, 255], i);
    }
    ctx.putImageData(data, 0, 0);
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(12, 5);
  surface.map = grain; textures.push(grain);
  rounded(desk, [9.6, 0.22, 3.25], [0, -0.12, -0.5], surface, 0.09);
  rounded(desk, [9.45, 0.08, 3.1], [0, -0.26, -0.5], black, 0.04);
  rounded(desk, [9.05, 0.018, 0.022], [0, -0.18, 1.125], green, 0.008);
  for (const x of [-4.15, 4.15]) {
    for (const z of [-1.7, 0.75]) {
      rounded(desk, [0.18, 3.56, 0.18], [x, -2.05, z], frame);
      rounded(desk, [0.28, 0.1, 0.28], [x, -3.85, z], rubber);
    }
    rounded(desk, [0.14, 0.14, 2.7], [x, -0.55, -0.5], edge);
  }
  rounded(desk, [8.3, 0.15, 0.15], [0, -0.55, -1.7], frame);

  const logo = new THREE.TextureLoader().load("/images/kali-dragon.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  textures.push(logo);
  const logoMaterial = new THREE.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false,
    color: 0x9dffe8, toneMapped: false });
  const backGeometry = panelShape();
  for (let i = 0; i < 2; i++) {
    const monitor = new THREE.Group();
    monitor.position.set(i ? 0.75 : -1.75, 1.32, -0.2);
    monitor.rotation.y = i ? -0.12 : 0.12;
    desk.add(monitor);
    rounded(monitor, [2.4, 1.5, 0.15], [0, 0, 0], frame, 0.06);
    const back = new THREE.Mesh(backGeometry, panel);
    back.position.z = 0.075; monitor.add(back);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.715), logoMaterial);
    mark.position.set(0, 0.13, 0.158); monitor.add(mark);
    for (const x of [-0.84, 0.84]) {
      for (let j = 0; j < 6; j++) {
        rounded(monitor, [0.19, 0.018, 0.012], [x, 0.27 - j * 0.08, 0.15], black, 0.006);
      }
    }
    rounded(monitor, [0.36, 0.24, 0.09], [0, -0.46, 0.16], edge);
    rounded(monitor, [0.10, 0.025, 0.015], [0.88, -0.66, 0.083], green, 0.006);
    const screen = terminalTexture(i); textures.push(screen);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.35),
      new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }));
    display.rotation.y = Math.PI; display.position.z = -0.081; monitor.add(display);

    const standX = monitor.position.x;
    rounded(desk, [0.88, 0.07, 0.61], [standX, 0.02, 0.32], frame, 0.07);
    const arm = rounded(desk, [0.13, 0.88, 0.13], [standX, 0.54, 0.11], edge);
    arm.rotation.x = -0.28;
    rounded(desk, [0.19, 0.18, 0.18], [standX, 0.95, 0.04], frame);
    tube(desk, [[standX, 0.93, 0.04], [standX + 0.14, 0.48, 0.08],
      [standX + 0.19, 0.05, 0.2], [standX + 0.25, -0.12, 0.7]], 0.018, rubber);
  }

  // Desk mat, keyboard and mouse sit on the operator's side of the displays.
  rounded(desk, [4.3, 0.025, 1.35], [-1.2, 0.015, -1.27], rubber, 0.06);
  rounded(desk, [2.7, 0.085, 0.72], [-1.65, 0.07, -1.35], frame, 0.04);
  const keyGeometry = new RoundedBoxGeometry(0.15, 0.035, 0.11, 1, 0.018);
  const keycaps = new THREE.InstancedMesh(keyGeometry, edge, 75);
  const keyLights = new THREE.InstancedMesh(keyGeometry, green, 15);
  const matrix = new THREE.Matrix4();
  let darkIndex = 0, lightIndex = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 18; col++) {
    if (row === 4 && col > 3 && col < 12) continue;
    matrix.makeTranslation(-2.93 + col * 0.15, 0.13, -1.63 + row * 0.135);
    if ((col + row * 3) % 6 === 0 && lightIndex < 15) keyLights.setMatrixAt(lightIndex++, matrix);
    else if (darkIndex < 75) keycaps.setMatrixAt(darkIndex++, matrix);
  }
  keycaps.count = darkIndex; keyLights.count = lightIndex;
  desk.add(keycaps, keyLights);
  rounded(desk, [0.28, 0.10, 0.48], [0.49, 0.08, -1.34], frame, 0.07);
  rounded(desk, [0.025, 0.012, 0.12], [0.49, 0.135, -1.44], green, 0.006);

  const tower = new THREE.Group();
  tower.position.set(3.4, 0.01, 0.05); tower.rotation.y = 0.22; desk.add(tower);
  rounded(tower, [1.12, 0.12, 1.72], [0, 0.08, 0], frame);
  rounded(tower, [1.12, 0.12, 1.72], [0, 2.02, 0], frame);
  rounded(tower, [0.075, 1.85, 1.57], [0.52, 1.05, 0], panel);
  rounded(tower, [1.04, 1.8, 0.06], [0, 1.05, -0.83], panel);
  for (const x of [-0.52, 0.52]) for (const z of [-0.82, 0.82]) {
    rounded(tower, [0.075, 1.9, 0.075], [x, 1.05, z], edge, 0.02);
  }
  for (const x of [-0.38, 0.38]) for (const z of [-0.59, 0.59]) {
    rounded(tower, [0.18, 0.09, 0.22], [x, 0.015, z], rubber);
  }
  // Motherboard and cooler are visible through the side panel.
  rounded(tower, [0.045, 1.57, 1.39], [0.45, 1.08, -0.03], standard(0x18372e));
  rounded(tower, [0.31, 0.57, 0.57], [0.23, 1.37, -0.13], edge);
  for (let i = 0; i < 9; i++) {
    rounded(tower, [0.31, 0.018, 0.54], [0.22, 1.12 + i * 0.061, -0.13], black, 0.006);
  }
  for (const z of [0.34, 0.48]) {
    rounded(tower, [0.13, 0.66, 0.075], [0.33, 1.39, z], black);
    rounded(tower, [0.025, 0.56, 0.045], [0.25, 1.39, z], cyan, 0.01);
  }
  rounded(tower, [0.73, 0.18, 1.18], [0.04, 0.70, -0.03], frame);
  rounded(tower, [0.025, 0.035, 0.9], [-0.335, 0.71, -0.03], cyan, 0.008);

  function fan(parent: THREE.Object3D, radius: number, at: number[], turn: number) {
    const housing = new THREE.Group();
    housing.position.set(at[0], at[1], at[2]); housing.rotation.y = turn; parent.add(housing);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 6, 40), green);
    housing.add(ring);
    const rotor = new THREE.Group(); housing.add(rotor); fans.push(rotor);
    const blade = new THREE.Shape();
    blade.moveTo(radius * 0.19, 0);
    blade.quadraticCurveTo(radius * 0.48, -radius * 0.26, radius * 0.87, -radius * 0.08);
    blade.quadraticCurveTo(radius * 0.93, radius * 0.19, radius * 0.72, radius * 0.36);
    blade.quadraticCurveTo(radius * 0.45, radius * 0.13, radius * 0.19, radius * 0.08);
    const geometry = new THREE.ShapeGeometry(blade, 8);
    const blades = Array.from({ length: 7 }, (_, i) => geometry.clone().rotateZ(i * Math.PI * 2 / 7));
    rotor.add(new THREE.Mesh(mergeGeometries(blades)!, edge));
    geometry.dispose(); blades.forEach((part) => part.dispose());
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.035, 20), frame);
    hub.rotation.x = Math.PI / 2; rotor.add(hub);
  }
  for (const y of [0.46, 1.05, 1.64]) fan(tower, 0.235, [0, y, 0.87], 0);
  fan(tower, 0.25, [-0.06, 1.37, -0.13], -Math.PI / 2);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.82),
    new THREE.MeshPhysicalMaterial({ color: 0x83c8bd, transparent: true, opacity: 0.075,
      roughness: 0.18, metalness: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  glass.rotation.y = -Math.PI / 2; glass.position.set(-0.56, 1.06, 0); tower.add(glass);

  // The airflow overlay follows the intake, CPU cooler and rear exhaust.
  const airLine = new THREE.MeshBasicMaterial({ color: 0x35dfff, transparent: true,
    opacity: 0.5, depthWrite: false, toneMapped: false });
  const curves: THREE.CatmullRomCurve3[] = [];
  for (let i = 0; i < 4; i++) {
    const y = 0.43 + i * 0.37;
    curves.push(tube(tower, [[-0.61, y, 0.88], [-0.64, y + 0.02, 0.50],
      [-0.67, y + 0.13, -0.10], [-0.64, y + 0.08, -0.55], [-0.61, y + 0.10, -0.91]], 0.008, airLine));
  }
  const airArrow = new THREE.MeshBasicMaterial({ color: 0x55eaff, transparent: true,
    opacity: 0.85, depthWrite: false, toneMapped: false });
  const particles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.13, 6),
    airArrow, curves.length * 3);
  particles.frustumCulled = false; tower.add(particles);

  const floorGrid = new THREE.GridHelper(32, 32, 0x2a7868, 0x173c38);
  floorGrid.position.y = -3.9;
  const gridMaterial = floorGrid.material as THREE.Material;
  gridMaterial.transparent = true; gridMaterial.opacity = 0.32;
  gridMaterial.depthWrite = false;
  // Fade the perspective grid into the page grid at the viewport edges.
  gridMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vGridClip;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvGridClip = gl_Position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vGridClip;")
      .replace("#include <opaque_fragment>", `
        vec2 gridNdc = vGridClip.xy / vGridClip.w;
        diffuseColor.a *= smoothstep(-1.0, -0.58, gridNdc.y)
          * (1.0 - smoothstep(0.82, 1.0, abs(gridNdc.x)));
        #include <opaque_fragment>
      `);
  };
  gridMaterial.customProgramCacheKey = () => "workstation-grid-edge-fade";
  scene.add(floorGrid);
  scene.fog = new THREE.Fog(0x071210, 25, 50);
  const shadowTexture = canvasTexture(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 5, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.65)"); gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
  });
  textures.push(shadowTexture);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(12, 6),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -3.89; scene.add(shadow);
  const chairShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 5.5), shadow.material);
  chairShadow.rotation.x = -Math.PI / 2;
  chairShadow.position.set(-1.65, -3.885, -2.8); scene.add(chairShadow);

  // Batch the stationary hardware by material to keep the scroll scene responsive.
  scene.updateMatrixWorld(true);
  const batches = new Map<THREE.Material, THREE.Mesh[]>();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh ||
        Array.isArray(object.material) || object.material.transparent) return;
    let parent: THREE.Object3D | null = object;
    while (parent) {
      if (fans.includes(parent as THREE.Group)) return;
      parent = parent.parent;
    }
    const batch = batches.get(object.material) ?? [];
    batch.push(object); batches.set(object.material, batch);
  });
  batches.forEach((meshes, material) => {
    if (meshes.length < 2) return;
    const parts = meshes.map((mesh) => {
      const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      source.applyMatrix4(mesh.matrixWorld);
      return source;
    });
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) return;
    meshes.forEach((mesh) => mesh.removeFromParent());
    desk.add(new THREE.Mesh(geometry, material));
  });

  // Reveal the desk as the camera pulls back, keeping the opening portrait clear.
  const deskMaterials = new Map<THREE.Material, { opacity: number; transparent: boolean; depthWrite: boolean }>();
  desk.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!deskMaterials.has(material)) deskMaterials.set(material, {
        opacity: material.opacity, transparent: material.transparent, depthWrite: material.depthWrite,
      });
    }
  });
  let lastDeskFade = -1;

  const dummy = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 1, 0);
  const target = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const closeCamera = new THREE.Vector3(-2.4, 3.25, 3.0);
  const closeTarget = new THREE.Vector3(-1.65, 2.3, -3.48);
  const wideCamera = new THREE.Vector3();
  const wideTarget = new THREE.Vector3();
  let hasAvatar = false;
  let lastLightProgress = -1;
  let lastCameraProgress = NaN;
  let lastCameraAspect = NaN;
  let lastCameraHasAvatar = false;
  let lastPhase = NaN;
  let lastAirProgress = NaN;
  // Compile both fade variants before the first touch scroll reaches the desk.
  function prepareOpaqueMaterials() {
    const changed: THREE.Material[] = [];
    deskMaterials.forEach((original, material) => {
      if (material.transparent && !original.transparent) {
        material.transparent = false;
        material.needsUpdate = true;
        changed.push(material);
      }
    });
    return () => changed.forEach((material) => {
      material.transparent = true;
      material.needsUpdate = true;
    });
  }
  function addAvatar(avatar: THREE.Object3D) {
    const visibleMeshes = new Set(["bodyshirt", "hand", "knagendarfbhead", "pant", "shoe", "sole",
      "stealthhoodshell", "plane", "cube002", "avatareardiamond", "avatarspectacles"]);
    avatar.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const name = object.name.replace(/[._]/g, "").toLowerCase();
      object.visible = name.startsWith("avatarhoodie") || visibleMeshes.has(name);
      if (name === "pant") {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (material instanceof THREE.MeshStandardMaterial) material.color.multiplyScalar(0.55);
        }
      }
    });
    avatar.scale.setScalar(0.6);
    avatar.position.set(-1.65, -5.52, -3.48);
    scene.add(avatar);
    hasAvatar = true;
  }
  function removeAvatar(avatar: THREE.Object3D) {
    scene.remove(avatar);
    hasAvatar = false;
  }
  const framingPoints = [
    ...[-4.8, 4.8].flatMap((x) => [-2.125, 1.125].map((z) => new THREE.Vector3(x, -0.12, z))),
    ...[-4.29, 4.29].flatMap((x) => [-1.84, 0.89].map((z) => new THREE.Vector3(x, -3.9, z))),
    new THREE.Vector3(-2.97, 2.1, -0.2), new THREE.Vector3(1.97, 2.1, -0.2),
    new THREE.Vector3(2.55, 2.1, -0.9), new THREE.Vector3(4.25, 2.1, 1),
    new THREE.Vector3(-2.42, 3.3, -3.48), new THREE.Vector3(-0.88, 3.3, -3.48),
    new THREE.Vector3(-2.81, -3.9, -4.5), new THREE.Vector3(-0.49, -3.9, -0.51),
  ];
  function animate(time: number, progress: number, aspect: number, reduced: boolean) {
    const deskFade = reduced ? Number(progress >= 0.5) : THREE.MathUtils.smoothstep(progress, 0.035, 0.42);
    if (deskFade !== lastDeskFade) {
      desk.visible = deskFade > 0;
      deskMaterials.forEach((original, material) => {
        const transparent = original.transparent || deskFade < 1;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = original.opacity * deskFade;
        material.depthWrite = original.depthWrite && deskFade >= 1;
      });
      lastDeskFade = deskFade;
    }
    const lightProgress = THREE.MathUtils.smoothstep(progress, 0, 0.9);
    if (lightProgress !== lastLightProgress) {
      key.position.lerpVectors(keyStart, keyEnd, lightProgress);
      key.lookAt(lightTarget);
      key.intensity = THREE.MathUtils.lerp(2.6, 2.15, lightProgress);
      portraitFill.intensity = THREE.MathUtils.lerp(1.35, 1.5, lightProgress);
      lastLightProgress = lightProgress;
    }
    // Camera framing depends on scroll and viewport size, not animation time.
    if (progress !== lastCameraProgress || aspect !== lastCameraAspect || hasAvatar !== lastCameraHasAvatar) {
      const p = THREE.MathUtils.smoothstep(progress, 0, 0.85);
      const narrow = 1 - THREE.MathUtils.smoothstep(aspect, 0.8, 1.4);
      wideCamera.set(THREE.MathUtils.lerp(-8.5, -11.5, p) - 5 * narrow, 3.3, 11.2 - 2 * narrow);
      wideTarget.set(-0.3, -0.35, -0.6);
      const reveal = hasAvatar ? THREE.MathUtils.smoothstep(progress, 0, 0.65) : 1;
      // Keep the portrait between the headings on tall screens, then restore the
      // desktop lens as the camera pulls back to show the whole workstation.
      const portraitFov = 31 + 23 * (1 - THREE.MathUtils.smoothstep(aspect, 0.55, 1.05));
      const fov = THREE.MathUtils.lerp(portraitFov, 31, reveal);
      if (Math.abs(camera.fov - fov) > 0.0001) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.position.lerpVectors(closeCamera, wideCamera, reveal);
      target.lerpVectors(closeTarget, wideTarget, reveal);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const fit = THREE.MathUtils.smoothstep(reveal, 0.55, 1);
      if (fit > 0) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const point of framingPoints) {
          projected.copy(point).project(camera);
          minX = Math.min(minX, projected.x); maxX = Math.max(maxX, projected.x);
          minY = Math.min(minY, projected.y); maxY = Math.max(maxY, projected.y);
        }
        const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(target);
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        up.setFromMatrixColumn(camera.matrixWorld, 1);
        target.addScaledVector(right, (minX + maxX) * 0.5 * halfHeight * aspect * fit);
        target.addScaledVector(up, (minY + maxY) * 0.5 * halfHeight * fit);
        camera.lookAt(target);
        camera.updateMatrixWorld();
      }
      // Center and fit the complete pose, desk and feet during the pullback.
      for (let pass = 0; pass < 3; pass++) {
        let extent = 0;
        for (const point of framingPoints) {
          projected.copy(point).project(camera);
          extent = Math.max(extent, Math.abs(projected.x), Math.abs(projected.y));
        }
        if (fit === 0 || Math.abs(extent - 0.84) < 0.005) break;
        camera.position.sub(target).multiplyScalar(1 + (extent / 0.84 - 1) * fit).add(target);
        camera.updateMatrixWorld();
      }
      lastCameraProgress = progress;
      lastCameraAspect = aspect;
      lastCameraHasAvatar = hasAvatar;
    }
    // The desk's moving parts are invisible until the reveal begins.
    if (!desk.visible) return;
    const phase = reduced ? 0 : time;
    if (phase === lastPhase && progress === lastAirProgress) return;
    lastPhase = phase;
    lastAirProgress = progress;
    fans.forEach((fanRotor, i) => { fanRotor.rotation.z = phase * (10 + i * 0.4) + progress * 9; });
    let index = 0;
    for (let c = 0; c < curves.length; c++) for (let j = 0; j < 3; j++) {
      const t = (j / 3 + phase * 0.20 + c * 0.037 + progress * 0.22) % 1;
      dummy.position.copy(curves[c].getPointAt(t));
      dummy.quaternion.setFromUnitVectors(axis, curves[c].getTangentAt(t));
      const fade = 0.2 + Math.sin(t * Math.PI) * 0.8;
      dummy.scale.setScalar(fade);
      dummy.updateMatrix(); particles.setMatrixAt(index++, dummy.matrix);
    }
    const airflow = THREE.MathUtils.smoothstep(progress, 0, 0.45);
    airLine.opacity = 0.20 + airflow * 0.42;
    airArrow.opacity = 0.40 + airflow * 0.55;
    particles.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) && !(obj instanceof THREE.LineSegments)) return;
      geometries.add(obj.geometry);
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat);
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
  }
  return { scene, camera, animate, addAvatar, removeAvatar, prepareOpaqueMaterials, dispose };
}
