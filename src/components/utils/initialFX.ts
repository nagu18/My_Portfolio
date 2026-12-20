import { SplitText } from "gsap/SplitText";
import gsap from "gsap";
import { smoother } from "../Navbar";
import { isMobileOrTablet } from "../Character/utils/deviceInput";

export function initialFX() {
  const touchDevice = isMobileOrTablet();
  document.body.style.overflowY = "auto";
  smoother?.paused(false);
  const main = document.getElementsByTagName("main")[0];
  main.classList.add("main-active");
  if (touchDevice) main.classList.add("main-active--touch");
  gsap.to("body", {
    backgroundColor: "#04080a",
    duration: 0.5,
    delay: 0.4,
  });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  // On touch devices, animate whole lines with compositor-friendly properties.
  // Splitting and blurring every character can stall the loader's fade on iOS.
  if (touchDevice) {
    gsap.fromTo(
      [".landing-intro h2", ".landing-intro h1", ".landing-info h3", ".landing-info h2"],
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.55, stagger: 0.035, ease: "power2.out", clearProps: "transform,opacity" },
    );
    gsap.fromTo(
      [".header", ".icons-section", ".nav-fade", ".landing-skill-strip"],
      { opacity: 0 },
      { opacity: 1, duration: 0.55, ease: "power2.out" },
    );
    return;
  }

  var landingText = new SplitText(
    [".landing-info h3", ".landing-intro h2", ".landing-intro h1"],
    {
      type: "chars,lines",
      linesClass: "split-line",
    }
  );
  gsap.fromTo(
    landingText.chars,
    { opacity: 0, y: 80, filter: "blur(5px)" },
    {
      opacity: 1,
      duration: 1.2,
      filter: "blur(0px)",
      ease: "power3.inOut",
      y: 0,
      stagger: 0.025,
      delay: 0.3,
    }
  );

  let TextProps = { type: "chars,lines", linesClass: "split-h2" };

  var landingText2 = new SplitText(".landing-h2-info", TextProps);
  gsap.fromTo(
    landingText2.chars,
    { opacity: 0, y: 80, filter: "blur(5px)" },
    {
      opacity: 1,
      duration: 1.2,
      filter: "blur(0px)",
      ease: "power3.inOut",
      y: 0,
      stagger: 0.025,
      delay: 0.3,
    }
  );

  gsap.fromTo(
    ".landing-info-h2",
    { opacity: 0, y: 30 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power1.inOut",
      y: 0,
      delay: 0.8,
    }
  );
  gsap.fromTo(
    [".header", ".icons-section", ".nav-fade", ".landing-skill-strip"],
    { opacity: 0 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power1.inOut",
      delay: 0.1,
    }
  );

  const hasInfoAlt = document.querySelector(".landing-h2-info-1");
  const hasH2Alt = document.querySelector(".landing-h2-2");

  if (hasInfoAlt) {
    const landingText3 = new SplitText(".landing-h2-info-1", TextProps);
    LoopText(landingText2, landingText3);
  }
  if (hasH2Alt) {
    const landingText4 = new SplitText(".landing-h2-1", TextProps);
    const landingText5 = new SplitText(".landing-h2-2", TextProps);
    LoopText(landingText4, landingText5);
  } else {
    const mainTitle = new SplitText(".landing-h2-1", TextProps);
    gsap.fromTo(
      mainTitle.chars,
      { opacity: 0, y: 60, filter: "blur(5px)" },
      {
        opacity: 1,
        duration: 1.0,
        filter: "blur(0px)",
        ease: "power3.inOut",
        y: 0,
        stagger: 0.025,
        delay: 0.35,
      }
    );
  }
}

function LoopText(Text1: SplitText, Text2: SplitText) {
  var tl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
  const delay = 4;
  const delay2 = delay * 2 + 1;

  tl.fromTo(
    Text2.chars,
    { opacity: 0, y: 80 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power3.inOut",
      y: 0,
      stagger: 0.1,
      delay: delay,
    },
    0
  )
    .fromTo(
      Text1.chars,
      { y: 80 },
      {
        duration: 1.2,
        ease: "power3.inOut",
        y: 0,
        stagger: 0.1,
        delay: delay2,
      },
      1
    )
    .fromTo(
      Text1.chars,
      { y: 0 },
      {
        y: -80,
        duration: 1.2,
        ease: "power3.inOut",
        stagger: 0.1,
        delay: delay,
      },
      0
    )
    .to(
      Text2.chars,
      {
        y: -80,
        duration: 1.2,
        ease: "power3.inOut",
        stagger: 0.1,
        delay: delay2,
      },
      1
    );
}
