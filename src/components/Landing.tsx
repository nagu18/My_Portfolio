import { PropsWithChildren } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { smoother } from "./Navbar";
import "./styles/Landing.css";

const Landing = ({ children }: PropsWithChildren) => {
  return (
    <>
      <div className="landing-section" id="landingDiv">
        <div className="landing-container">
          <div className="landing-intro">
            <h2>Hello! I'm</h2>
            <h1>
              KONDA
              <br />
              <span>NAGENDAR</span>
            </h1>
          </div>
          <div className="landing-info">
            <h3>A</h3>
            <h2 className="landing-info-h2">
              <div className="landing-h2-1">Security Operations</div>
            </h2>
            <h2>
              <div className="landing-h2-info">Analyst</div>
            </h2>
            <div className="landing-skill-strip" aria-label="Core focus areas">
              <span className="skill-pill">SOC</span>
              <span className="skill-sep">//</span>
              <span className="skill-pill">IAM</span>
              <span className="skill-sep">//</span>
              <span className="skill-pill">VAPT</span>
              <span className="skill-sep">//</span>
              <span className="skill-pill skill-pill-accent">
                REVERSE ENGINEERING
              </span>
            </div>
          </div>
        </div>
        {children}
        <a className="landing-scroll-cue" href="#workstation" onClick={(event) => {
          const trigger = ScrollTrigger.getById("workstation-reveal");
          if (!trigger) return;
          event.preventDefault();
          window.history.replaceState(null, "", "#workstation");
          const destination = trigger.start + (trigger.end - trigger.start) * 0.9;
          window.scrollTo({
            top: Math.max(0, destination),
            behavior: smoother || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        }}>
          <span aria-hidden="true">↓</span> Explore workspace
        </a>
      </div>
    </>
  );
};

export default Landing;
