import { useEffect, useRef, useState } from "react";
import { createCinematicBlackHole } from "./cinematicBlackHole";
import { isMobileOrTablet } from "./Character/utils/deviceInput";

type Star = { x: number; y: number; size: number; phase: number };
type GlyphParticle = {
  angle: number;
  outer: number;
  phase: number;
  rate: number;
  turn: number;
  size: number;
  opacity: number;
  glyph: number;
  color: number;
  tilt: number;
};

// A repeatable field keeps the scene stable across resizes and React remounts.
function makeRandom(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const random = makeRandom(81273);
const stars: Star[] = Array.from({ length: 70 }, () => ({
  x: random(),
  y: random(),
  size: 0.5 + random() * 0.8,
  phase: random() * Math.PI * 2,
}));

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const holeRadius = (width: number, height: number) =>
  Math.min(width * (width < 700 ? 0.30 : 0.22), height * 0.255, 320);

// Shuffle every printable ASCII character once, so the streams contain
// letters, numbers and punctuation without forming a title.
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
for (let i = ascii.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [ascii[i], ascii[j]] = [ascii[j], ascii[i]];
}

function smoothstep(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

// Once the field has fallen inward, the last rim collapses into the center
// while the profile underneath is revealed.
function visibleRadius(width: number, height: number, exit: number) {
  return Math.max(2, holeRadius(width, height) * (1 - 0.96 * smoothstep(0.48, 1, exit)));
}

const atlasCell = 32;
const atlasColumns = 16;
const atlasRows = 6;
const glyphColors = ["#00ff9d", "#69d6ae", "#00c5d6", "#b7ffdf"];

// Cache glyphs once so the moving field can draw particles
// without rasterizing text or computing shadows on every frame.
function createGlyphAtlas(lowPower: boolean) {
  const atlas = document.createElement("canvas");
  atlas.width = atlasCell * atlasColumns;
  atlas.height = atlasCell * atlasRows * glyphColors.length;
  const context = atlas.getContext("2d");
  if (!context) return atlas;
  context.font = "500 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  glyphColors.forEach((color, colorIndex) => {
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = lowPower ? 0 : 2;
    for (let i = 1; i < ascii.length; i++) {
      const x = (i % atlasColumns + 0.5) * atlasCell;
      const y = (colorIndex * atlasRows + Math.floor(i / atlasColumns) + 0.5) * atlasCell;
      context.fillText(ascii[i], x, y);
    }
  });
  return atlas;
}

function createGlyphField(width: number, height: number, lowPower: boolean, radius = holeRadius(width, height)): GlyphParticle[] {
  const rng = makeRandom(39187);
  // Jittered cells cover the entire viewport, including its corners. Limit
  // the field on large displays to keep the shader and canvas responsive.
  const cell = Math.max(width < 700 ? 29 : 38, Math.sqrt(width * height / (lowPower ? 360 : 850)));
  const columns = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const particles: GlyphParticle[] = [];
  const rowMargin = Math.ceil(rows * 0.3);
  const colMargin = Math.ceil(columns * 0.3);
  for (let row = -rowMargin; row < rows + rowMargin; row++) {
    for (let col = -colMargin; col < columns + colMargin; col++) {
      const x = ((col + rng()) / columns - 0.5) * width;
      const y = ((row + rng()) / rows - 0.5) * height;
      const distance = Math.hypot(x, y);
      if (distance < radius * 1.04) continue;
      const direction = Math.atan2(y, x);
      const edge = Math.min(
        width * 0.5 / Math.max(0.001, Math.abs(Math.cos(direction))),
        height * 0.5 / Math.max(0.001, Math.abs(Math.sin(direction))),
      );
      // Start each new orbit well outside the screen so arrivals are smooth.
      const outer = edge * 1.95;
      const inner = radius * 0.72;
      const phase = 1 - Math.pow(clamp((distance - inner) / (outer - inner), 0, 1), 0.8);
      const turn = 1.5 + rng() * 1.5;
      particles.push({
        angle: direction - turn * Math.pow(phase, 3), outer, phase, turn,
        rate: 0.07 + rng() * 0.045,
        size: (width < 700 ? 8 : 9) + rng() * (width < 700 ? 4 : 6),
        opacity: 0.16 + rng() * 0.35,
        glyph: 1 + Math.floor(rng() * (ascii.length - 1)),
        color: Math.floor(rng() * 3),
        tilt: (rng() - 0.5) * 0.35,
      });
    }
  }
  return particles;
}

function drawAsciiField(
  ctx: CanvasRenderingContext2D, atlas: HTMLCanvasElement, particles: GlyphParticle[],
  radius: number, time: number, exit: number, width: number, height: number,
) {
  const inner = radius * 0.72;
  for (const particle of particles) {
    const age = particle.phase + time * particle.rate;
    const cycle = Math.floor(age);
    const p = (age - cycle) + (1 - (age - cycle)) * exit;
    const spin = particle.turn * p * p * p;
    const angle = particle.angle + spin;
    const distance = inner + (particle.outer - inner) * Math.pow(1 - p, 1.25);
    if (distance < radius * 0.99) continue;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = cos * distance;
    const y = sin * distance;
    if (Math.abs(x) > width / 2 + 25 || Math.abs(y) > height / 2 + 25) continue;
    const alpha = particle.opacity * smoothstep(0, 0.055, p)
      * (1 - smoothstep(0.92, 1, p));
    if (alpha < 0.015) continue;
    const stretch = smoothstep(0.48, 0.94, p);
    const radialSpeed = -(particle.outer - inner) * 1.25 * Math.pow(1 - p, 0.25);
    const angularSpeed = 3 * particle.turn * p * p;
    const tangent = Math.atan2(
      radialSpeed * sin + distance * angularSpeed * cos,
      radialSpeed * cos - distance * angularSpeed * sin,
    );
    const glyph = 1 + ((particle.glyph - 1 + cycle * 31) % (ascii.length - 1));
    const color = stretch > 0.85 ? 3 : particle.color;
    const sx = (glyph % atlasColumns) * atlasCell;
    const sy = (color * atlasRows + Math.floor(glyph / atlasColumns)) * atlasCell;
    const size = particle.size * (atlasCell / 22) * (1 - stretch * 0.27);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tangent);
    ctx.scale(1 + stretch * (0.65 + exit * 0.6), 1 - stretch * 0.2);
    ctx.rotate(particle.tilt + spin * 0.5 - tangent);
    ctx.globalAlpha = alpha;
    ctx.drawImage(atlas, sx, sy, atlasCell, atlasCell, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

function drawFallbackHole(ctx: CanvasRenderingContext2D, radius: number, time: number) {
  ctx.save();
  const glow = ctx.createRadialGradient(0, 0, radius * 0.85, 0, 0, radius * 2.4);
  glow.addColorStop(0, "rgba(0, 255, 157, 0.12)");
  glow.addColorStop(0.2, "rgba(0, 255, 157, 0.08)");
  glow.addColorStop(0.55, "rgba(0, 229, 255, 0.025)");
  glow.addColorStop(1, "rgba(0, 255, 157, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 2.4, -radius * 2.4, radius * 4.8, radius * 4.8);

  const disk = (strength: number) => {
    ctx.save();
    ctx.rotate(-0.155);
    const light = ctx.createLinearGradient(-radius * 4, 0, radius * 4, 0);
    light.addColorStop(0, "rgba(0, 255, 157, 0)");
    light.addColorStop(0.28, "rgba(0, 255, 157, 0.24)");
    light.addColorStop(0.65, "rgba(0, 229, 255, 0.24)");
    light.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.strokeStyle = light;
    for (let i = -3; i <= 3; i++) {
      const offset = radius * (0.22 + i * 0.027);
      ctx.lineWidth = Math.max(0.7, radius * 0.008);
      ctx.globalAlpha = strength * (0.55 + 0.15 * Math.sin(time * 0.5 + i));
      ctx.beginPath();
      ctx.moveTo(-radius * 4, offset - radius * 0.12);
      ctx.quadraticCurveTo(0, offset + radius * 0.12, radius * 4, offset - radius * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  };
  disk(1);

  // The faint lensed arc gives the cached touch-device rendering depth.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-radius * 2, -radius * 2, radius * 4, radius * 2.15);
  ctx.clip();
  ctx.strokeStyle = "rgba(0, 229, 255, 0.12)";
  ctx.lineWidth = Math.max(1, radius * 0.012);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.4, radius * 1.2, -0.155, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#010504";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  const rim = ctx.createLinearGradient(-radius, -radius, radius, radius);
  rim.addColorStop(0, "#087c58");
  rim.addColorStop(0.45, "#00ff9d");
  rim.addColorStop(0.8, "#00aaba");
  rim.addColorStop(1, "#07563e");
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, radius * 0.012);
  ctx.shadowColor = "#00ff9d";
  ctx.shadowBlur = radius * 0.07;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  disk(0.28);
  ctx.restore();
}

type HoleTexture = { canvas: HTMLCanvasElement; width: number; height: number; radius: number };

// Cache the rim and disk once. Touch devices can then animate the glyphs
// without competing with the profile's WebGL scene for GPU time.
function createHoleTexture(width: number, height: number): HoleTexture | null {
  const radius = holeRadius(width, height);
  if (!radius) return null;
  const textureWidth = Math.min(width, radius * 8.5);
  const textureHeight = Math.min(height, radius * 5);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(textureWidth));
  canvas.height = Math.max(1, Math.ceil(textureHeight));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  drawFallbackHole(ctx, radius, 0);
  return { canvas, width: canvas.width, height: canvas.height, radius };
}

function paintScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  exit: number,
  cinematic: boolean,
  atlas: HTMLCanvasElement,
  particles: GlyphParticle[],
  holeTexture: HoleTexture | null,
) {
  ctx.clearRect(0, 0, width, height);
  const radius = visibleRadius(width, height, exit);
  for (const star of stars) {
    const dx = (star.x - 0.5) * width;
    const dy = (star.y - 0.5) * height;
    const outer = Math.max(radius * 1.35, Math.hypot(dx, dy) * 1.2);
    const p = (star.phase / (Math.PI * 2) + time * 0.095) % 1;
    const distance = (radius * 0.8 + (outer - radius * 0.8) * Math.pow(1 - p, 0.9))
      * (1 - exit * 0.3);
    if (distance < radius * 1.01) continue;
    const bend = smoothstep(0.25, 1, p);
    const angle = Math.atan2(dy, dx) + 1.8 * bend * bend;
    const brightness = Math.min(1, p / 0.06, (1 - p) / 0.12) * 0.22;
    const x = width / 2 + Math.cos(angle) * distance;
    const y = height * 0.5 + Math.sin(angle) * distance;
    ctx.fillStyle = `rgba(157, 255, 219, ${brightness})`;
    ctx.fillRect(x, y, star.size, star.size);
  }

  ctx.save();
  ctx.translate(width / 2, height * 0.5);
  if (!cinematic) {
    if (holeTexture) {
      const scale = radius / holeTexture.radius;
      const w = holeTexture.width * scale;
      const h = holeTexture.height * scale;
      ctx.drawImage(holeTexture.canvas, -w / 2, -h / 2, w, h);
    } else drawFallbackHole(ctx, radius, time);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-width / 2, -height * 0.5, width, height);
  ctx.arc(0, 0, radius * 0.995, 0, Math.PI * 2);
  ctx.clip("evenodd");
  drawAsciiField(ctx, atlas, particles, radius, time, exit, width, height);
  ctx.restore();
  ctx.restore();
}

// Paint a compact ring of glyphs once. Its layers rotate and shrink in CSS,
// so the inward spiral remains visible without a per-frame canvas redraw.
function paintTouchOrbit(canvas: HTMLCanvasElement, atlas: HTMLCanvasElement, radius: number, layer: number) {
  const side = radius * 5.2;
  const bitmapSide = Math.max(1, Math.round(Math.min(side, 850)));
  canvas.width = bitmapSide;
  canvas.height = bitmapSide;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rng = makeRandom(2171 + layer * 971);
  ctx.scale(bitmapSide / side, bitmapSide / side);
  ctx.translate(side / 2, side / 2);
  for (let i = 0; i < 112; i++) {
    const lane = i % 7;
    const p = rng();
    const distance = radius * (1.04 + p * 1.47);
    const angle = lane * Math.PI * 2 / 7 + p * 1.9 + (rng() - 0.5) * 0.35;
    const glyph = 1 + Math.floor(rng() * (ascii.length - 1));
    const color = Math.floor(rng() * 3);
    const sx = (glyph % atlasColumns) * atlasCell;
    const sy = (color * atlasRows + Math.floor(glyph / atlasColumns)) * atlasCell;
    const size = (8 + rng() * 5) * atlasCell / 22;
    ctx.save();
    ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
    ctx.rotate(angle + Math.PI / 2 + 0.3);
    ctx.scale(1.3 - p * 0.2, 0.88);
    ctx.globalAlpha = (0.32 + rng() * 0.4) * (1 - smoothstep(0.65, 1, p));
    ctx.drawImage(atlas, sx, sy, atlasCell, atlasCell, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  // Fade the edge into the surrounding field as the orbit scales inward.
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createRadialGradient(0, 0, radius * 1.9, 0, 0, side / 2);
  mask.addColorStop(0, "#000");
  mask.addColorStop(1, "transparent");
  ctx.fillStyle = mask;
  ctx.fillRect(-side / 2, -side / 2, side, side);
  ctx.globalCompositeOperation = "source-over";
}

// Touch devices use prepainted layers so the compositor can keep them moving
// while the main thread prepares the avatar and its materials.
function TouchBlackHole() {
  const hostRef = useRef<HTMLDivElement>(null);
  const holeRef = useRef<HTMLCanvasElement>(null);
  const firstRef = useRef<HTMLCanvasElement>(null);
  const secondRef = useRef<HTMLCanvasElement>(null);
  const orbitFirstRef = useRef<HTMLCanvasElement>(null);
  const orbitSecondRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const hole = holeRef.current;
    const layers = [firstRef.current, secondRef.current];
    if (!host || !hole) return;
    const atlas = createGlyphAtlas(true);
    let timer = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const paint = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height || (Math.abs(width - lastWidth) < 1 && Math.abs(height - lastHeight) < 1)) return;
      lastWidth = width;
      lastHeight = height;
      const radius = holeRadius(width, height);
      host.style.setProperty("--touch-radius", `${radius}px`);
      // One CSS pixel per bitmap pixel keeps the layers small on high-DPI screens.
      hole.width = Math.round(width);
      hole.height = Math.round(height);
      const holeCtx = hole.getContext("2d");
      if (holeCtx) {
        holeCtx.translate(width / 2, height / 2);
        drawFallbackHole(holeCtx, radius, 0);
      }
      const layerWidth = width * 1.3;
      const layerHeight = height * 1.3;
      const particles = createGlyphField(layerWidth, layerHeight, true, radius);
      layers.forEach((layer, index) => {
        if (!layer) return;
        layer.width = Math.round(layerWidth);
        layer.height = Math.round(layerHeight);
        const ctx = layer.getContext("2d");
        if (!ctx) return;
        ctx.translate(layerWidth / 2, layerHeight / 2);
        drawAsciiField(ctx, atlas, particles.filter((_, i) => i % 2 === index), radius, 0, 0, layerWidth, layerHeight);
      });
      if (orbitFirstRef.current) paintTouchOrbit(orbitFirstRef.current, atlas, radius, 0);
      if (orbitSecondRef.current) paintTouchOrbit(orbitSecondRef.current, atlas, radius, 1);
    };
    const resize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 180);
    };
    paint();
    window.addEventListener("resize", resize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="loading-visual loading-visual--touch" ref={hostRef} aria-hidden="true">
      <div className="loading-touch-field">
        <canvas className="loading-touch-glyphs loading-touch-glyphs--first" ref={firstRef} />
        <canvas className="loading-touch-glyphs loading-touch-glyphs--second" ref={secondRef} />
      </div>
      <div className="loading-touch-orbits">
        <canvas className="loading-touch-orbit loading-touch-orbit--first" ref={orbitFirstRef} />
        <canvas className="loading-touch-orbit loading-touch-orbit--second" ref={orbitSecondRef} />
      </div>
      <canvas className="loading-touch-hole" ref={holeRef} />
      <div className="loading-touch-rim" />
    </div>
  );
}

export default function BlackHoleCanvas({ finishing }: { finishing: boolean }) {
  const [touchDevice] = useState(isMobileOrTablet);
  return touchDevice ? <TouchBlackHole /> : <DesktopBlackHole finishing={finishing} />;
}

function DesktopBlackHole({ finishing }: { finishing: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const holeRef = useRef<HTMLCanvasElement>(null);
  const finishingRef = useRef(finishing);

  useEffect(() => { finishingRef.current = finishing; }, [finishing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.parentElement?.classList.add("loading-visual--fallback");
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const atlas = createGlyphAtlas(false);
    let particles: GlyphParticle[] = [];
    let holeTexture: HoleTexture | null = null;
    const holeCanvas = holeRef.current;
    let renderer: ReturnType<typeof createCinematicBlackHole> = null;
    try {
      renderer = holeCanvas ? createCinematicBlackHole(holeCanvas) : null;
    } catch {
      // The canvas simulation remains available when WebGL is blocked.
    }
    let cinematic = Boolean(renderer);
    let width = 0;
    let height = 0;
    let frame = 0;
    let finishStart = 0;
    let lastRender = -Infinity;
    let resizeTimer = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let quality = 1;
    const start = performance.now();

    const draw = (now: number) => {
      frame = 0;
      if (!width || !height) return;
      const frameTime = lastFrame ? now - lastFrame : 0;
      lastFrame = now;
      if (cinematic && !motion.matches && frameTime > 0 && frameTime < 1000) {
        slowFrames = frameTime > 60 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames >= 5 && quality > 0.55) {
          quality = Math.max(0.55, quality * 0.75);
          renderer?.resize(width, height, quality);
          lastRender = -Infinity;
          slowFrames = 0;
        }
      }
      if (finishingRef.current && !finishStart) finishStart = now;
      const progress = finishStart ? clamp((now - finishStart) / 850, 0, 1) : 0;
      const exit = progress * progress * (3 - 2 * progress);
      const time = motion.matches ? 0 : (now - start) / 1000;
      if (cinematic && renderer && now - lastRender >= 32) {
        cinematic = renderer.render(time, visibleRadius(width, height, exit), exit);
        lastRender = now;
        if (!cinematic && holeCanvas) holeCanvas.style.visibility = "hidden";
      }
      paintScene(ctx, width, height, time, exit, cinematic, atlas, particles, holeTexture);
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      if (Math.abs(width - bounds.width) < 1 && Math.abs(height - bounds.height) < 1) return;
      width = bounds.width;
      height = bounds.height;
      particles = createGlyphField(width, height, false);
      if (!cinematic) holeTexture = createHoleTexture(width, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderer?.resize(width, height, quality);
      lastRender = -Infinity;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const queueResize = () => {
      // Safari can emit several resizes as its browser bars settle.
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    };
    const resume = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastFrame = 0;
      } else if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    resize();
    window.addEventListener("resize", queueResize);
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", queueResize);
      document.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="loading-visual" aria-hidden="true">
      <canvas className="loading-hole-canvas" ref={holeRef} />
      <canvas className="loading-letter-canvas" ref={canvasRef} />
    </div>
  );
}
