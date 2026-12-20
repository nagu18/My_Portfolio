import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import About from "./About";
import Career from "./Career";
import Contact from "./Contact";
import ProfileHistory from "./ProfileHistory";
import GitHubProjects from "./GitHubProjects";
import Cursor from "./Cursor";
import Navbar from "./Navbar";
import SocialIcons from "./SocialIcons";
import WhatIDo from "./WhatIDo";
import Work from "./Work";
import Workstation from "./Workstation/Workstation";
import setSplitText from "./utils/splitText";

import TechStack from "./TechStack";

const MainContainer = () => {
  useEffect(() => {
    let width = window.innerWidth;
    let timer = 0;
    let mounted = true;
    let revert = setSplitText();
    const rebuild = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        revert();
        revert = setSplitText();
        ScrollTrigger.refresh(true);
      }, 160);
    };
    const resizeHandler = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      rebuild();
    };
    // Line wrapping can change when the web font finishes loading.
    void document.fonts?.ready.then(() => { if (mounted) rebuild(); });
    window.addEventListener("resize", resizeHandler);
    return () => {
      mounted = false;
      window.clearTimeout(timer);
      revert();
      window.removeEventListener("resize", resizeHandler);
    };
  }, []);

  return (
    <div className="container-main">
      <Cursor />
      <Navbar />
      <SocialIcons />
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <div className="container-main">
            <Workstation />
            <About />
            <WhatIDo />
            <ProfileHistory />
            <Career />
            <Work />
            <GitHubProjects />
            <TechStack />
            <Contact />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainContainer;
