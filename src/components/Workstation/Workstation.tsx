import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiSmartphone } from "react-icons/fi";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import setCharacter, { disposeCharacter } from "../Character/utils/character";
import setAnimations from "../Character/utils/animationUtils";
import { createPointerLook } from "../Character/utils/pointerLook";
import { createTiltLook, type TiltStatus } from "../Character/utils/tiltLook";
import { isMobileOrTablet } from "../Character/utils/deviceInput";
import { createEyeMotion } from "../Character/utils/eyeMotion";
import AvatarUnavailable from "../Character/AvatarUnavailable";
import { setAllTimeline } from "../utils/GsapScroll";
import { useLoading } from "../../context/LoadingProvider";
import { setProgress } from "../Loading";
import Landing from "../Landing";
import { createWorkstation } from "./workstationScene";
import { createTouchFramePacer } from "./touchFramePacer";
import "./Workstation.css";

gsap.registerPlugin(ScrollTrigger);

export default function Workstation() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<ReturnType<typeof createTiltLook> | null>(null);
  const tiltPaused = useRef(false);
  const { setLoading } = useLoading();
  const [unavailable, setUnavailable] = useState(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const [gyroDevice] = useState(isMobileOrTablet);
  const [gyroSlot, setGyroSlot] = useState<HTMLElement | null>(null);
  const [showGyroControl, setShowGyroControl] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [tiltStatus, setTiltStatus] = useState<TiltStatus>("idle");

  useEffect(() => {
    if (gyroDevice) setGyroSlot(document.getElementById("header-gyro-slot"));
  }, [gyroDevice]);

  const toggleTilt = () => {
    const tilt = tiltRef.current;
    if (!tilt) return;
    if (tiltStatus === "active") {
      tiltPaused.current = true;
      tilt.disable();
    } else {
      tiltPaused.current = false;
      void tilt.enable(true);
    }
  };

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const host = canvasRef.current;
    if (!section || !pin || !host) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const loadingProgress = setProgress(setLoading);
    const pageTimeline = gsap.context(setAllTimeline);
    let progress = 0;
    let renderer: THREE.WebGLRenderer | undefined;
    let world: ReturnType<typeof createWorkstation> | undefined;
    let avatar: GLTF | undefined;
    let animation: ReturnType<typeof setAnimations> | undefined;
    let eyeMotion: ReturnType<typeof createEyeMotion> | undefined;
    let stopHover: (() => void) | undefined;
    const controller = new AbortController();
    const pointerLook = createPointerLook(!gyroDevice);
    const framePacer = gyroDevice ? createTouchFramePacer() : null;
    const tiltLook = gyroDevice ? createTiltLook(setTiltStatus) : null;
    tiltRef.current = tiltLook;
    const motionChanged = () => {
      setReducedMotion(motion.matches);
      forceRender = true;
      if (motion.matches) tiltLook?.disable();
      else if (ready && !tiltPaused.current) void tiltLook?.enable();
      lastTime = 0;
      schedule();
    };
    motion.addEventListener("change", motionChanged);
    const headPosition = new THREE.Vector3();
    let stageBounds = host.getBoundingClientRect();
    let boundsDirty = true;
    const markBoundsDirty = () => { boundsDirty = true; };
    const updateBounds = () => {
      stageBounds = host.getBoundingClientRect();
      boundsDirty = false;
    };
    let headBone: THREE.Object3D | undefined;
    let frame = 0;
    let visible = false;
    let failed = false;
    let ready = false;
    let gyroControlVisible = true;
    let lastTime = 0;
    let aspect = 1.65;
    let forceRender = true;
    let lastRenderedProgress = NaN;
    let lastWorldProgress = NaN;
    let lastWorldAspect = NaN;
    let lastWorldReduced = false;
    let lastFade = NaN;
    let pendingAnimationTime = 0;
    let renderWidth = 0;
    let renderHeight = 0;
    let trigger: ScrollTrigger | undefined;
    const renderedHead = new THREE.Quaternion();
    const renderedEyes = { x: 0, y: 0, blink: 0 };
    const portraitMask = window.matchMedia("(max-width: 767.98px) and (orientation: portrait)");
    const start = performance.now();

    const showUnavailable = () => {
      failed = true;
      cancelAnimationFrame(frame);
      frame = 0;
      controller.abort();
      if (renderer) renderer.domElement.style.display = "none";
      trigger?.kill();
      trigger = undefined;
      pin.style.setProperty("--intro-fade", "0");
      section.style.setProperty("--intro-fade", "0");
      if (introRef.current) {
        introRef.current.style.setProperty("--intro-fade", "0");
        introRef.current.inert = false;
      }
      setAvatarReady(false);
      setUnavailable(true);
      loadingProgress.clear();
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      showUnavailable();
    };

    const draw = (now: number) => {
      frame = 0;
      if (!renderer || !world || !visible || failed || !ready) return;
      if (!motion.matches && framePacer && !framePacer.shouldUpdate(now)) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const updateStarted = framePacer ? performance.now() : 0;
      if (boundsDirty && !gyroDevice) updateBounds();
      const frameMs = lastTime ? now - lastTime : 0;
      const delta = Math.min(frameMs / 1000, 0.05);
      lastTime = now;
      const deskVisible = motion.matches ? progress >= 0.5 : progress > 0.035;
      if (headBone) pointerLook.restore(headBone);
      // Typing affects the hands and legs, which are outside the portrait view.
      // Advance it in one step when the desk comes into view.
      if (!motion.matches) {
        if (gyroDevice && !deskVisible) pendingAnimationTime += delta;
        else {
          animation?.mixer.update(delta + pendingAnimationTime);
          pendingAnimationTime = 0;
        }
      }
      if (!gyroDevice || deskVisible || progress !== lastWorldProgress ||
          aspect !== lastWorldAspect || motion.matches !== lastWorldReduced) {
        world.animate((now - start) / 1000, motion.matches ? Number(progress >= 0.5) : progress, aspect, motion.matches);
        lastWorldProgress = progress;
        lastWorldAspect = aspect;
        lastWorldReduced = motion.matches;
      }
      if (headBone) {
        let focusX = 0, focusY = 0;
        if (!gyroDevice) {
          headBone.getWorldPosition(headPosition);
          headPosition.y += 0.8;
          const distance = world.camera.position.distanceTo(headPosition);
          headPosition.project(world.camera);
          if (hoverRef.current) {
            const hover = hoverRef.current;
            const size = stageBounds.height * 1.3 / (2 * Math.tan(THREE.MathUtils.degToRad(world.camera.fov / 2)) * distance);
            hover.style.left = `${(headPosition.x + 1) * 50}%`;
            hover.style.top = `${(1 - headPosition.y) * 50}%`;
            hover.style.width = `${size * 0.8}px`;
            hover.style.height = `${size}px`;
          }
          const x = stageBounds.left + (headPosition.x + 1) * stageBounds.width / 2;
          const y = stageBounds.top + (1 - headPosition.y) * stageBounds.height / 2;
          focusX = x / window.innerWidth * 2 - 1;
          focusY = 1 - y / window.innerHeight * 2;
        }
        const tilt = tiltLook?.getGaze();
        pointerLook.apply(headBone, delta, motion.matches ? 0 : 1, focusX, focusY, tilt);
        const gaze = pointerLook.getGaze(focusX, focusY, tilt);
        eyeMotion?.update(delta, gaze.x, gaze.y, !motion.matches);
      }
      const eyes = eyeMotion?.getPose();
      const poseChanged = !!headBone && (1 - Math.abs(renderedHead.dot(headBone.quaternion)) > 0.00000001 ||
        !!eyes && (Math.abs(eyes.x - renderedEyes.x) > 0.001 ||
          Math.abs(eyes.y - renderedEyes.y) > 0.001 || Math.abs(eyes.blink - renderedEyes.blink) > 0.001));
      // Avoid a full-screen WebGL draw for an unchanged portrait on touch devices.
      if (!gyroDevice || deskVisible || forceRender || progress !== lastRenderedProgress || poseChanged) {
        renderer.render(world.scene, world.camera);
        if (headBone) renderedHead.copy(headBone.quaternion);
        if (eyes) Object.assign(renderedEyes, eyes);
        lastRenderedProgress = progress;
        forceRender = false;
      }
      if (framePacer) framePacer.updated(now, performance.now() - updateStarted);
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (visible && !frame && renderer && ready && !failed) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      if (!renderer || !world) return;
      updateBounds();
      const { width, height } = stageBounds;
      if (!width || !height || (width === renderWidth && height === renderHeight)) return;
      // Resizing a WebGL canvas clears its backing store. Safari can send
      // repeated resize notifications while its browser bars move.
      renderWidth = width;
      renderHeight = height;
      aspect = width / height;
      forceRender = true;
      if (portraitMask.matches) renderer.domElement.style.setProperty("--intro-fade", String(lastFade || 0));
      renderer.setSize(width, height, false);
      world.camera.aspect = aspect;
      world.camera.updateProjectionMatrix();
      schedule();
    };
    const initialize = () => {
      if (renderer || failed) return;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
        const touchDevice = window.matchMedia("(pointer: coarse)").matches;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, touchDevice ? 1.5 : 2);
        renderer.setPixelRatio(pixelRatio);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.setClearColor(0x071210, 0);
        world = createWorkstation();
        renderer.domElement.addEventListener("webglcontextlost", contextLost);
        host.appendChild(renderer.domElement);
        renderer.domElement.style.setProperty("--intro-fade", String(lastFade || 0));
        resize();
        const activeRenderer = renderer;
        const activeWorld = world;
        const { loadCharacter } = setCharacter(activeRenderer, activeWorld.scene, activeWorld.camera, false);
        loadCharacter(controller.signal).then(async (model) => {
          if (controller.signal.aborted) { disposeCharacter(model.scene); return; }
          avatar = model;
          activeWorld.addAvatar(model.scene);
          headBone = model.scene.getObjectByName("spine006");
          eyeMotion = createEyeMotion(model.scene);
          animation = setAnimations(model);
          animation.mixer.update(0);
          if (hoverRef.current) stopHover = animation.hover(model, hoverRef.current);
          // Upload geometry and textures and compile both material variants
          // while the canvas is still hidden. The first scroll can then use
          // the existing GPU resources, including on Safari.
          try {
            for (const warmProgress of [1, 0.2]) {
              activeWorld.animate(0, warmProgress, aspect, false);
              await activeRenderer.compileAsync(activeWorld.scene, activeWorld.camera);
              if (controller.signal.aborted) return;
              activeRenderer.render(activeWorld.scene, activeWorld.camera);
            }
          } finally {
            if (!controller.signal.aborted) {
              activeWorld.animate(0, progress, aspect, motion.matches);
            }
          }
          if (controller.signal.aborted) return;
          activeRenderer.render(activeWorld.scene, activeWorld.camera);
          ready = true;
          setAvatarReady(true);
          if (!motion.matches && !tiltPaused.current) void tiltLook?.enable();
          void loadingProgress.loaded();
          schedule();
        }).catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.warn("Could not prepare the seated avatar", error);
          showUnavailable();
        });
      } catch (error) {
        console.warn("Workstation WebGL is unavailable", error);
        showUnavailable();
        renderer?.dispose();
      }
    };
    const updateProgress = (value: number) => {
      if (value !== progress) framePacer?.noteScroll(performance.now());
      progress = value;
      markBoundsDirty();
      const showControl = value < 0.20;
      if (gyroDevice && showControl !== gyroControlVisible) {
        gyroControlVisible = showControl;
        setShowGyroControl(showControl);
      }
      const fade = motion.matches ? Number(progress >= 0.5) : THREE.MathUtils.smoothstep(progress, 0.015, 0.25);
      if (fade !== lastFade) {
        lastFade = fade;
        introRef.current?.style.setProperty("--intro-fade", String(fade));
        if (portraitMask.matches) renderer?.domElement.style.setProperty("--intro-fade", String(fade));
      }
      if (introRef.current && introRef.current.inert !== (fade >= 0.95)) introRef.current.inert = fade >= 0.95;
      schedule();
    };
    trigger = ScrollTrigger.create({
      id: "workstation-reveal",
      trigger: section,
      start: "top top",
      end: () => `+=${Math.round((pin.clientHeight || window.innerHeight) * (motion.matches ? 1 : 1.7))}`,
      pin: gyroDevice ? false : pin,
      anticipatePin: gyroDevice ? 0 : 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => updateProgress(self.progress),
    });
    updateProgress(trigger.progress);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      tiltLook?.setSuspended(!visible);
      if (visible) {
        initialize();
        schedule();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
        framePacer?.reset();
      }
    }, { rootMargin: "160px" });
    observer.observe(host);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(host);
    const visibilityChanged = () => {
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; lastTime = 0; framePacer?.reset(); }
      else schedule();
    };
    if (!gyroDevice) window.addEventListener("scroll", markBoundsDirty, { passive: true });
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      trigger?.kill();
      pageTimeline.revert();
      loadingProgress.cancel();
      controller.abort();
      motion.removeEventListener("change", motionChanged);
      tiltLook?.dispose();
      tiltRef.current = null;
      pointerLook.dispose();
      observer.disconnect();
      sizeObserver.disconnect();
      if (!gyroDevice) window.removeEventListener("scroll", markBoundsDirty);
      document.removeEventListener("visibilitychange", visibilityChanged);
      cancelAnimationFrame(frame);
      if (headBone) pointerLook.restore(headBone);
      stopHover?.();
      animation?.dispose();
      if (avatar) {
        world?.removeAvatar(avatar.scene);
        disposeCharacter(avatar.scene);
      }
      world?.dispose();
      renderer?.domElement.removeEventListener("webglcontextlost", contextLost);
      renderer?.dispose();
      renderer?.domElement.remove();
    };
  }, [setLoading, gyroDevice]);

  return (
    <section className={`workstation-section${gyroDevice ? " workstation-section--native-pin" : ""}${unavailable ? " workstation-section--unavailable" : ""}`}
      id="workstation" ref={sectionRef} aria-label="Interactive portfolio introduction">
      <div className="workstation-pin" ref={pinRef}>
        <div className={`workstation-stage${avatarReady ? " is-ready" : ""}`} ref={canvasRef} aria-hidden={!unavailable}>
          {unavailable && <AvatarUnavailable />}
          <div className="workstation-head-hover" ref={hoverRef} />
        </div>
        <div className="workstation-intro" ref={introRef}>
          <Landing />
        </div>
      </div>
      {gyroSlot && gyroDevice && showGyroControl && !reducedMotion && avatarReady && !unavailable &&
        createPortal(
          <div className="tilt-control">
            {tiltStatus === "insecure" ? (
              <span className="tilt-indicator"><FiSmartphone aria-hidden="true" /> HTTPS required</span>
            ) : (
              <button type="button" onClick={toggleTilt} aria-pressed={tiltStatus === "active"}
                aria-describedby="gyro-status"
                disabled={tiltStatus === "requesting" || tiltStatus === "waiting"}
                title="Tilt your device to move the avatar’s head. Tap to toggle gyro tracking.">
                <FiSmartphone aria-hidden="true" />
                {tiltStatus === "active" ? "Gyro on" :
                  tiltStatus === "requesting" || tiltStatus === "waiting" ? "Starting…" :
                    tiltStatus === "unavailable" || tiltStatus === "denied" ? "Retry gyro" : "Enable gyro"}
              </button>
            )}
            <span className={`tilt-message${tiltStatus === "denied" || tiltStatus === "unavailable" ? " is-visible" : ""}`}
              id="gyro-status" role="status">
              {tiltStatus === "permission" ? "Tap to allow motion access." :
                tiltStatus === "insecure" ? "Gyro requires HTTPS." :
                  tiltStatus === "denied" ? "Motion access was denied. Check browser settings." :
                    tiltStatus === "unavailable" ? "Motion sensors unavailable." : ""}
            </span>
          </div>,
          gyroSlot
        )}
    </section>
  );
}
