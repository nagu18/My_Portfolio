import * as THREE from "three";
import { gsap } from "gsap";

function createCyberEnvironment(
  renderer?: THREE.WebGLRenderer
): THREE.Texture | null {
  if (!renderer) return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#03080a");

  // Top cool cyan studio strip (replaces the old magenta/pink HDRI glare on hair!)
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.95, 1.0) })
  );
  topPanel.position.set(0, 10, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Left neon emerald rim softbox
  const leftPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.0, 1.35, 0.85) })
  );
  leftPanel.position.set(-10, 3, -2);
  leftPanel.lookAt(0, 0, 0);
  envScene.add(leftPanel);

  // Right electric cyan rim softbox
  const rightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.0, 1.05, 1.4) })
  );
  rightPanel.position.set(10, 3, -2);
  rightPanel.lookAt(0, 0, 0);
  envScene.add(rightPanel);

  // Subtle neutral front fill so skin & visor read crisply
  const frontFill = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.95, 0.95) })
  );
  frontFill.position.set(0, 4, 12);
  frontFill.lookAt(0, 0, 0);
  envScene.add(frontFill);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

const setLighting = (scene: THREE.Scene, renderer?: THREE.WebGLRenderer) => {
  const directionalLight = new THREE.DirectionalLight(0x00e5ff, 0);
  directionalLight.intensity = 0;
  directionalLight.position.set(-0.47, 1.2, -1);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 1024;
  directionalLight.shadow.mapSize.height = 1024;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 50;
  scene.add(directionalLight);

  // Crisp emerald rim key light for dark cyber hoodie, visor, and headset
  const rimLight = new THREE.DirectionalLight(0x00ff9d, 0);
  rimLight.position.set(2.5, 4.5, 2.2);
  scene.add(rimLight);

  // Subtle cool front fill light so face, eyes & AR visor stay sharp
  const fillLight = new THREE.DirectionalLight(0xd8fff4, 0);
  fillLight.position.set(0, 2.5, 4);
  scene.add(fillLight);

  const pointLight = new THREE.PointLight(0xb8ffe8, 0, 100, 2);
  pointLight.position.set(2.5, 11.8, 3.8);
  pointLight.castShadow = true;
  scene.add(pointLight);

  // Procedural dark-cyber studio reflections (eliminates pink glare on hair!)
  const cyberEnv = createCyberEnvironment(renderer);
  if (cyberEnv) {
    scene.environment = cyberEnv;
    scene.environmentIntensity = 0;
  }

  function setPointLight(screenLight: any) {
    // Keep face natural & warm (avoid blinding radioactive green wash!)
    if (screenLight && screenLight.material?.opacity > 0.9) {
      pointLight.intensity = Math.min(7.5, screenLight.material.emissiveIntensity * 1.4 + 2.0);
    } else {
      pointLight.intensity = 1.6;
    }
  }

  const duration = 1.1;
  const ease = "power2.inOut";
  function turnOnLights() {
    gsap.to(scene, {
      environmentIntensity: 0.68,
      duration,
      ease,
    });
    gsap.to(directionalLight, {
      intensity: 1.0,
      duration,
      ease,
    });
    gsap.to(rimLight, {
      intensity: 0.8,
      duration,
      ease,
    });
    gsap.to(fillLight, {
      intensity: 1.15,
      duration,
      ease,
    });
    gsap.to(".character-rim", {
      y: "55%",
      opacity: 1,
      delay: 0.1,
      duration: 1.2,
    });
  }

  return { setPointLight, turnOnLights };
};

export default setLighting;
