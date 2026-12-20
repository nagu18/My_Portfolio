import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HoverLinks from "./HoverLinks";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { isMobileOrTablet } from "./Character/utils/deviceInput";
import "./styles/Navbar.css";

gsap.registerPlugin(ScrollSmoother, ScrollTrigger);
export let smoother: ScrollSmoother | undefined;

const Navbar = () => {
  useEffect(() => {
    // Touch devices use native scrolling so pinned scenes follow the viewport.
    const desktop = window.matchMedia("(min-width: 1025px) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateScroller = () => {
      smoother?.kill();
      smoother = undefined;
      if (desktop.matches && !isMobileOrTablet() && !reducedMotion.matches) {
        smoother = ScrollSmoother.create({
          wrapper: "#smooth-wrapper",
          content: "#smooth-content",
          smooth: 0.8,
          speed: 1,
          effects: true,
          autoResize: true,
          ignoreMobileResize: true,
        });
      }
      ScrollTrigger.refresh();
    };
    updateScroller();
    desktop.addEventListener("change", updateScroller);
    reducedMotion.addEventListener("change", updateScroller);
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".header ul a"));
    const handleLink = (e: MouseEvent) => {
      const element = e.currentTarget as HTMLAnchorElement;
      const section = element.getAttribute("data-href");
      const target = section && document.querySelector(section);
      if (!target || !section) return;
      e.preventDefault();
      const headerHeight = smoother ? 0
        : document.querySelector(".header")?.getBoundingClientRect().height ?? 0;
      const top = target.getBoundingClientRect().top + (smoother?.scrollTop() ?? window.scrollY) - headerHeight - (headerHeight ? 8 : 0);
      window.history.replaceState(null, "", section);
      const destination = Math.max(0, top);
      if (smoother) smoother.scrollTo(destination, true);
      else window.scrollTo({ top: destination, behavior: reducedMotion.matches ? "auto" : "smooth" });
    };
    links.forEach((link) => link.addEventListener("click", handleLink));
    return () => {
      links.forEach((link) => link.removeEventListener("click", handleLink));
      desktop.removeEventListener("change", updateScroller);
      reducedMotion.removeEventListener("change", updateScroller);
      smoother?.kill();
      smoother = undefined;
    };
  }, []);
  return (
    <>
      <div className="header-shell">
        <div className="header">
          <div className="header-gyro-slot" id="header-gyro-slot" />
          <ul>
            <li>
              <a data-href="#about" href="#about">
                <HoverLinks text="ABOUT" />
              </a>
            </li>
            <li>
              <a data-href="#work" href="#work">
                <HoverLinks text="WORK" />
              </a>
            </li>
            <li>
              <a data-href="#contact" href="#contact">
                <HoverLinks text="CONTACT" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="landing-circle1"></div>
      <div className="landing-circle2"></div>
      <div className="nav-fade"></div>
    </>
  );
};

export default Navbar;
