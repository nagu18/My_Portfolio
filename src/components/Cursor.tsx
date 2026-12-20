import { useEffect, useRef } from "react";
import "./styles/Cursor.css";

const Cursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cursor = cursorRef.current;
    const finePointer = window.matchMedia("(any-pointer: fine)");
    if (!cursor) return;

    let frame = 0;
    let lastFrame = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let initialized = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const draw = (now: number) => {
      const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 1 / 60;
      lastFrame = now;
      const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-25.85 * delta);
      x += (targetX - x) * blend;
      y += (targetY - y) * blend;
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.2) {
        frame = requestAnimationFrame(draw);
      } else {
        frame = 0;
        lastFrame = 0;
      }
    };
    const move = (event: PointerEvent) => {
      // Touch gestures never use the custom cursor. Avoid a style write on
      // every touch move, including on hybrid devices with a mouse attached.
      if (event.pointerType === "touch" || !finePointer.matches) {
        if (initialized) hide();
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;
      if (!initialized) {
        x = targetX;
        y = targetY;
        initialized = true;
      }
      cursor.style.opacity = "1";
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const hide = () => {
      if (initialized) cursor.style.opacity = "0";
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      initialized = false;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    finePointer.addEventListener("change", hide);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      finePointer.removeEventListener("change", hide);
    };
  }, []);

  return <div className="cursor-main" ref={cursorRef} style={{ opacity: 0 }} aria-hidden="true" />;
};

export default Cursor;
