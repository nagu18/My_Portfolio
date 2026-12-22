import { useEffect, useState } from "react";
import {
  FaGithub,
  FaLinkedinIn,
} from "react-icons/fa6";
import PrintCvButton from "./PrintCvButton";
import "./styles/SocialIcons.css";

const SocialIcons = () => {
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById("workstation");
    if (!hero || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="icons-section" data-hero-visible={heroVisible}>
      <div className="social-icons" id="social">
        <span>
          <a href="https://github.com/nagu18" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
            <FaGithub />
          </a>
        </span>
        <span>
          <a
            href="https://www.linkedin.com/in/konda-nagendar-82a57b26a"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
          >
            <FaLinkedinIn />
          </a>
        </span>
      </div>
      <PrintCvButton className="resume-button" />
    </div>
  );
};

export default SocialIcons;
