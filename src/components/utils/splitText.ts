import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

// Each setup owns its splits and triggers. Rebuilding on every refresh used to
// accumulate refresh listeners and recreate text while scrolling.
export default function setSplitText() {
  if (window.innerWidth < 900) return () => {};

  const splits: SplitText[] = [];
  const start = window.innerWidth <= 1024 ? "top 60%" : "20% 60%";
  const context = gsap.context(() => {
    document.querySelectorAll<HTMLElement>(".para").forEach((para) => {
      para.classList.add("visible");
      const split = new SplitText(para, { type: "lines,words", linesClass: "split-line" });
      splits.push(split);
      gsap.fromTo(split.words, { autoAlpha: 0, y: 80 }, {
        autoAlpha: 1,
        scrollTrigger: { trigger: para.parentElement?.parentElement, toggleActions: "play pause resume reverse", start },
        duration: 1, ease: "power3.out", y: 0, stagger: 0.02,
      });
    });
    document.querySelectorAll<HTMLElement>(".title").forEach((title) => {
      const split = new SplitText(title, { type: "chars,lines", linesClass: "split-line" });
      splits.push(split);
      gsap.fromTo(split.chars, { autoAlpha: 0, y: 80, rotate: 10 }, {
        autoAlpha: 1,
        scrollTrigger: { trigger: title.parentElement?.parentElement, toggleActions: "play pause resume reverse", start },
        duration: 0.8, ease: "power2.inOut", y: 0, rotate: 0, stagger: 0.03,
      });
    });
  });

  return () => {
    context.revert();
    splits.forEach((split) => split.revert());
  };
}
