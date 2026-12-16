/**
 * FOOTER HANDOVER — at the end of every page, the last section holds still and
 * the footer rises over it (scroll-driven); the section darkens beneath it.
 * Home marks its own pin ([data-footer-pin], with a [data-footer-sheet] that
 * sinks a little); on other pages the last section in <main> is used.
 * (No scaling: shrinking would show the sheet's straight side edges.)
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION } from "./common";

export function initFooterHandover(mm: gsap.MatchMedia) {
  const footer = document.querySelector<HTMLElement>("[data-site-footer]");
  const pin =
    document.querySelector<HTMLElement>("[data-footer-pin]") ??
    document.querySelector<HTMLElement>("#main")?.lastElementChild as HTMLElement | null;
  if (!pin || !footer) return;
  const sheet = pin.querySelector<HTMLElement>("[data-footer-sheet]") ?? (pin.matches("[data-footer-sheet]") ? pin : null);

  mm.add(MOTION, () => {
    // pages without their own shade get one added here
    let shades = Array.from(pin.querySelectorAll<HTMLElement>("[data-footer-shade]"));
    let added: HTMLElement | null = null;
    let madeRelative = false;
    if (!shades.length) {
      if (getComputedStyle(pin).position === "static") { pin.style.position = "relative"; madeRelative = true; }
      added = document.createElement("div");
      added.setAttribute("aria-hidden", "true");
      Object.assign(added.style, {
        position: "absolute", inset: "0", zIndex: "5", background: "#000",
        opacity: "0", pointerEvents: "none",
      });
      pin.appendChild(added);
      shades = [added];
    }

    const covering = {
      trigger: pin,
      start: "bottom bottom",
      end: () => `+=${footer.offsetHeight}`,
    };
    ScrollTrigger.create({ ...covering, pin: true, pinSpacing: false });
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { ...covering, scrub: true } })
      .fromTo(shades, { opacity: 0 }, { opacity: 0.55 }, 0);
    if (sheet) tl.fromTo(sheet, { y: 0 }, { y: 60 }, 0);

    // opening or closing an answer changes the section's height: measure again
    const details = Array.from(pin.querySelectorAll("details"));
    const remeasure = () => ScrollTrigger.refresh();
    details.forEach((d) => d.addEventListener("toggle", remeasure));
    return () => {
      details.forEach((d) => d.removeEventListener("toggle", remeasure));
      added?.remove();
      if (madeRelative) pin.style.position = "";
    };
  });
}
