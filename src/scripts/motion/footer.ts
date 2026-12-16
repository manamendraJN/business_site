/**
 * FOOTER HANDOVER — at the end of every page, the last section (and any above
 * it that are still on screen) holds still and the footer rises over it
 * (scroll-driven); what it covers darkens beneath it.
 * Home marks its own pin ([data-footer-pin], with a [data-footer-sheet] that
 * sinks a little); on other pages the last section in <main> is used.
 * (No scaling: shrinking would show the sheet's straight side edges.)
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION, layersWhileActive } from "./common";

export function initFooterHandover(mm: gsap.MatchMedia) {
  const footer = document.querySelector<HTMLElement>("[data-site-footer]");
  const pin =
    document.querySelector<HTMLElement>("[data-footer-pin]") ??
    document.querySelector<HTMLElement>("#main")?.lastElementChild as HTMLElement | null;
  if (!pin || !footer) return;
  const sheet = pin.querySelector<HTMLElement>("[data-footer-sheet]") ?? (pin.matches("[data-footer-sheet]") ? pin : null);

  mm.add(MOTION, () => {
    // Everything on screen must hold still while the footer rises: when the
    // last section is shorter than the screen, the sections above it hold too
    // (otherwise they would scroll away and leave a gap above it).
    const held: HTMLElement[] = [pin];
    let total = pin.offsetHeight;
    const tallest = Math.max(window.innerHeight, window.screen?.height ?? 0);
    for (let el = pin.previousElementSibling as HTMLElement | null; el && total < tallest; el = el.previousElementSibling as HTMLElement | null) {
      held.push(el);
      total += el.offsetHeight;
    }

    // each held part darkens; parts without their own shade get one added here
    const shades: HTMLElement[] = [];
    const added: HTMLElement[] = [];
    const madeRelative: HTMLElement[] = [];
    held.forEach((el) => {
      const own = Array.from(el.querySelectorAll<HTMLElement>("[data-footer-shade]"));
      if (own.length) { shades.push(...own); return; }
      if (getComputedStyle(el).position === "static") { el.style.position = "relative"; madeRelative.push(el); }
      const shade = document.createElement("div");
      shade.setAttribute("aria-hidden", "true");
      Object.assign(shade.style, {
        position: "absolute", inset: "0", zIndex: "5", background: "#000",
        opacity: "0", pointerEvents: "none",
      });
      el.appendChild(shade);
      added.push(shade);
      shades.push(shade);
    });

    const covering = {
      trigger: pin,
      start: "bottom bottom",
      end: () => `+=${footer.offsetHeight}`,
    };
    // anticipatePin: start the hold a moment early, so a fast scroll never shows a jump
    held.forEach((el) => ScrollTrigger.create({ ...covering, pin: el, pinSpacing: false, anticipatePin: 1 }));
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { ...covering, scrub: true, onToggle: layersWhileActive([...shades, sheet]) },
    })
      .fromTo(shades, { opacity: 0 }, { opacity: 0.55 }, 0);
    if (sheet) tl.fromTo(sheet, { y: 0 }, { y: 60 }, 0);

    // opening or closing an answer changes the section's height: measure again
    const details = Array.from(pin.querySelectorAll("details"));
    const remeasure = () => ScrollTrigger.refresh();
    details.forEach((d) => d.addEventListener("toggle", remeasure));
    return () => {
      details.forEach((d) => d.removeEventListener("toggle", remeasure));
      added.forEach((a) => a.remove());
      madeRelative.forEach((el) => (el.style.position = ""));
    };
  });
}
