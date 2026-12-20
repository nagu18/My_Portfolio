import { useEffect, useRef, useState } from "react";
import { useLoading } from "../context/LoadingProvider";
import BlackHoleCanvas from "./BlackHoleCanvas";
import "./styles/Loading.css";

const Loading = ({ percent }: { percent: number }) => {
  const { setIsLoading } = useLoading();
  const startedAt = useRef(performance.now());
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (percent < 100) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let active = true;
    let introTimer = 0;
    let finishTimer = 0;
    const delay = reduced ? 0 : Math.max(0, 1800 - (performance.now() - startedAt.current));
    const startExit = async () => {
      const effects = await import("./utils/initialFX").catch((error: unknown) => {
        console.warn("Could not prepare the intro effects", error);
        return undefined;
      });
      if (!active) return;
      setFinishing(true);
      introTimer = window.setTimeout(() => {
        try {
          effects?.initialFX();
        } catch (error) {
          console.warn("Could not start the intro effects", error);
        }
      }, reduced ? 0 : 420);
      finishTimer = window.setTimeout(() => setIsLoading(false), reduced ? 150 : 950);
    };
    const startTimer = window.setTimeout(() => { void startExit(); }, delay);
    return () => {
      active = false;
      clearTimeout(startTimer);
      clearTimeout(introTimer);
      clearTimeout(finishTimer);
    };
  }, [percent, setIsLoading]);

  return (
    <div className={`loading-screen${finishing ? " loading-screen--finishing" : ""}`}>
      <BlackHoleCanvas finishing={finishing} />
      <div className="loading-readout">
        <div className="loading-status" aria-hidden="true">
          <span className="loading-status-dot" />
          Loading
        </div>
        <div className="loading-percent" aria-hidden="true">{percent}%</div>
        <div
          className="loading-progress"
          role="progressbar"
          aria-label="Loading portfolio"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
      </div>
    </div>
  );
};

export default Loading;

export const setProgress = (setLoading: (value: number) => void) => {
  let percent = 0;
  let interval = window.setInterval(() => {
    if (percent < 50) {
      percent += Math.ceil(Math.random() * 5);
      setLoading(percent);
    } else {
      clearInterval(interval);
      interval = window.setInterval(() => {
        percent = Math.min(92, percent + 1);
        setLoading(percent);
        if (percent >= 92) clearInterval(interval);
      }, 2000);
    }
  }, 100);

  function clear() {
    clearInterval(interval);
    percent = 100;
    setLoading(100);
  }

  function loaded() {
    return new Promise<number>((resolve) => {
      clearInterval(interval);
      interval = window.setInterval(() => {
        percent = Math.min(100, percent + Math.max(1, Math.ceil((100 - percent) * 0.22)));
        setLoading(percent);
        if (percent === 100) {
          clearInterval(interval);
          resolve(percent);
        }
      }, 16);
    });
  }

  function cancel() {
    clearInterval(interval);
  }
  return { loaded, percent, clear, cancel };
};
