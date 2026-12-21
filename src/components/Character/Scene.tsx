import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import setCharacter, { disposeCharacter } from "./utils/character";
import setLighting from "./utils/lighting";
import { useLoading } from "../../context/LoadingProvider";
import setAnimations from "./utils/animationUtils";
import { setProgress } from "../Loading";
import { setCharTimeline, setAllTimeline } from "../utils/GsapScroll";
import { createPointerLook } from "./utils/pointerLook";
import { createEyeMotion } from "./utils/eyeMotion";
import AvatarUnavailable from "./AvatarUnavailable";

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const { setLoading } = useLoading();
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const timeline = gsap.context(setAllTimeline);
    return () => timeline.revert();
  }, []);

  useEffect(() => {
    const container = canvasDiv.current;
    if (!container) return;

    const controller = new AbortController();
    const scene = new THREE.Scene();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch (error) {
      console.warn("Character WebGL is unavailable", error);
      setFallback(true);
      setLoading(100);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(14.5, 1, 0.1, 1000);
    camera.position.set(0, 13.1, 24.7);
    camera.zoom = 1.1;
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const light = setLighting(scene, renderer);
    const progress = setProgress(setLoading);
    const { loadCharacter } = setCharacter(renderer, scene, camera);
    const clock = new THREE.Clock();
    const pointerLook = createPointerLook();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let headBone: THREE.Object3D | undefined;
    let screenLight: THREE.Object3D | undefined;
    let character: THREE.Object3D | undefined;
    let animations: ReturnType<typeof setAnimations> | undefined;
    let eyeMotion: ReturnType<typeof createEyeMotion> | undefined;
    let stopHover: (() => void) | undefined;
    let timeline: gsap.Context | undefined;
    let introTimer: number | undefined;
    let frame = 0;
    let heroVisible = true;
    let contextLost = false;
    let loadFailed = false;

    const landing = document.querySelector(".landing-section");
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      container.style.visibility = heroVisible ? "" : "hidden";
      if (!heroVisible) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        render();
      }
    });
    if (landing) heroObserver.observe(landing);

    loadCharacter(controller.signal).then((gltf) => {
      if (controller.signal.aborted) {
        disposeCharacter(gltf.scene);
        return;
      }
      character = gltf.scene;
      scene.add(character);
      headBone = character.getObjectByName("spine006");
      eyeMotion = createEyeMotion(character);
      screenLight = character.getObjectByName("screenlight");
      animations = setAnimations(gltf);
      if (hoverDivRef.current) stopHover = animations.hover(gltf, hoverDivRef.current);
      timeline = gsap.context(() => {
        setCharTimeline(character!, camera);
      });
      progress.loaded().then(() => {
        if (controller.signal.aborted) return;
        introTimer = window.setTimeout(() => {
          light.turnOnLights();
          animations?.startIntro();
        }, 250);
      });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      console.error("Could not load the character", error);
      loadFailed = true;
      renderer.domElement.style.visibility = "hidden";
      cancelAnimationFrame(frame);
      frame = 0;
      setFallback(true);
      progress.clear();
    });

    const render = () => {
      frame = 0;
      if (contextLost || loadFailed || !heroVisible || document.hidden) return;
      frame = requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);
      // Remove last frame's offset before applying the animation pose.
      if (headBone) pointerLook.restore(headBone);
      animations?.mixer.update(delta);
      if (headBone) {
        const tracking = reducedMotion.matches ? 0 : 1 - THREE.MathUtils.smoothstep(window.scrollY, 0, 250);
        pointerLook.apply(headBone, delta, tracking);
        const gaze = pointerLook.getGaze();
        eyeMotion?.update(delta, gaze.x * tracking, gaze.y * tracking, !reducedMotion.matches);
        light.setPointLight(screenLight);
      }
      if (!document.hidden) renderer.render(scene, camera);
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frame);
      frame = 0;
      renderer.domElement.style.visibility = "hidden";
      setFallback(true);
      progress.clear();
    };
    const onContextRestored = () => {
      contextLost = false;
      if (loadFailed) return;
      renderer.domElement.style.visibility = "";
      setFallback(false);
      if (!frame) render();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) render();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);
    document.addEventListener("visibilitychange", onVisibilityChange);
    render();

    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      clearTimeout(introTimer);
      progress.cancel();
      observer.disconnect();
      heroObserver.disconnect();
      pointerLook.dispose();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      stopHover?.();
      timeline?.revert();
      animations?.dispose();
      if (character) disposeCharacter(character);
      scene.environment?.dispose();
      scene.clear();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [setLoading]);

  return (
    <div className="character-container">
      <div className="character-model" ref={canvasDiv}>
        {fallback && <AvatarUnavailable />}
        <div className="character-rim" />
        <div className="character-hover" ref={hoverDivRef} />
      </div>
    </div>
  );
};

export default Scene;
