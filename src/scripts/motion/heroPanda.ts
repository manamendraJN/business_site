/**
 * HERO (dark theme) — see components/home/HeroPanda.astro.
 *
 * On load (done in about 1.3 s): the light comes up, the giant letters rise
 * one after another, the panda steps up, the words follow.
 * On scroll (like the footer rising over the questions): the hero holds
 * still and the next section rises over it as a new sheet. While it is
 * covered, its layers separate (the words lift and fade, the giant word
 * drifts up, the panda lifts, the rosette turns) and it sinks into shade.
 * All the time: the Sinhala rosette turns slowly on its own (a CSS
 * animation in HeroPanda.astro), on top of the turn that scrolling adds.
 * The drift toward the mouse comes from initParallax (data-depth); on top of
 * that the panda tilts a little toward the pointer, as if he is watching it.
 * Breathing and blinking live in components/ui/AlivePanda.astro.
 * Reduced motion: nothing moves; everything is already in place.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION, layersWhileActive } from "./common";

export function initHeroPanda(mm: gsap.MatchMedia) {
  const hero = document.querySelector<HTMLElement>('[data-scene="hero-panda"]');
  if (!hero) return;

  mm.add(MOTION, () => {
    const letters = hero.querySelectorAll("[data-hp-letter]");
    const mascot = hero.querySelector("[data-hp-mascot]");
    const rosette = hero.querySelector("[data-hp-rosette]");
    const giant = hero.querySelector("[data-hp-giant]");
    const glow = hero.querySelector(".hp-glow");
    const fades = hero.querySelectorAll("[data-hp-fade]");
    const copy = hero.querySelector(".hp-copy");
    const shade = hero.querySelector("[data-hp-shade]");

    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(glow, { opacity: 0, duration: 1.1 }, 0)
      .from(rosette, { opacity: 0, scale: 0.86, rotate: -25, duration: 1.3 }, 0)
      .from(letters, { yPercent: 105, duration: 0.85, stagger: 0.05 }, 0.1)
      .from(mascot, { y: 70, opacity: 0, scale: 0.94, duration: 0.95 }, 0.25)
      .from(fades, { y: 18, opacity: 0, duration: 0.7, stagger: 0.1 }, 0.55);

    // hold the hero (from its top, or once all of it is seen if it is taller
    // than the screen) while the next section rises over it
    const covering = {
      trigger: hero,
      start: () => (hero.offsetHeight > window.innerHeight ? "bottom bottom" : "top top"),
      end: () => `+=${Math.min(hero.offsetHeight, window.innerHeight)}`,
      invalidateOnRefresh: true,
    };
    // one trigger holds the hero and drives the layers (a second trigger on
    // a held element would only start measuring after the hold)
    const layers = gsap.timeline({ defaults: { ease: "none" } })
      .to(copy, { y: -90, opacity: 0 }, 0)
      .to(giant, { yPercent: -45 }, 0)
      .to(mascot, { yPercent: -10, scale: 1.04 }, 0)
      .to(rosette, { rotate: 70, scale: 1.12 }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 0.6 }, 0);
    ScrollTrigger.create({
      ...covering,
      pin: true,
      pinSpacing: false,
      anticipatePin: 1, // start the hold a moment early, so a fast scroll never shows a jump
      scrub: true,
      animation: layers,
      onToggle: layersWhileActive([copy, giant, mascot, rosette, shade]),
    });

    // he watches the pointer: a small tilt from the feet (mouse only)
    if (mascot && window.matchMedia("(pointer: fine)").matches) {
      const tilt = gsap.quickTo(mascot, "rotation", { duration: 0.9, ease: "power3.out" });
      // measured when the pointer comes in, not on every move (no layout work per move)
      let centre = 0;
      const onEnter = () => {
        const box = (mascot as HTMLElement).getBoundingClientRect();
        centre = box.left + box.width / 2;
      };
      const onMove = (e: PointerEvent) => {
        tilt(gsap.utils.clamp(-4, 4, ((e.clientX - centre) / window.innerWidth) * 8));
      };
      const onLeave = () => tilt(0);
      onEnter();
      hero.addEventListener("pointerenter", onEnter);
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
      return () => {
        hero.removeEventListener("pointerenter", onEnter);
        hero.removeEventListener("pointermove", onMove);
        hero.removeEventListener("pointerleave", onLeave);
      };
    }
  });
}
