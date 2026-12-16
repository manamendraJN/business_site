/**
 * STATEMENT — the words light up in reading order as the section scrolls
 * past (scrubbed: scrolling back dims them again). Reduced motion: all
 * words stay bright.
 */
import { gsap } from "gsap";
import { MOTION } from "./common";

export function initStatement(mm: gsap.MatchMedia) {
  const block = document.querySelector<HTMLElement>("[data-statement]");
  if (!block) return;

  mm.add(MOTION, () => {
    const words = block.querySelectorAll(".st-word");
    gsap.fromTo(
      words,
      { opacity: 0.16 },
      {
        opacity: 1,
        ease: "none",
        stagger: 0.12,
        scrollTrigger: { trigger: block, start: "top 78%", end: "bottom 45%", scrub: true },
      },
    );
    const panda = block.parentElement?.querySelector(".st-mascot");
    if (panda) {
      gsap.from(panda, {
        y: 60,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: panda, start: "top 85%", once: true },
      });
    }
  });
}
