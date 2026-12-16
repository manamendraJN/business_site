/**
 * HERO (dark theme) — see components/home/HeroPanda.astro.
 *
 * On load (done in about 1.3 s): the light comes up, the giant letters rise
 * one after another, the panda steps up, the words follow.
 * On scroll: the rosette turns, the giant word drifts up slower than the
 * page and the panda lifts away, so the layers separate.
 * The lean toward the mouse comes from initParallax (data-depth).
 * Reduced motion: nothing moves; everything is already in place.
 */
import { gsap } from "gsap";
import { MOTION } from "./common";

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

    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(glow, { opacity: 0, duration: 1.1 }, 0)
      .from(rosette, { opacity: 0, scale: 0.86, rotate: -25, duration: 1.3 }, 0)
      .from(letters, { yPercent: 105, duration: 0.85, stagger: 0.05 }, 0.1)
      .from(mascot, { y: 70, opacity: 0, scale: 0.94, duration: 0.95 }, 0.25)
      .from(fades, { y: 18, opacity: 0, duration: 0.7, stagger: 0.1 }, 0.55);

    const scroll = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: scroll })
      .to(rosette, { rotate: 70, scale: 1.12 }, 0)
      .to(giant, { yPercent: -45 }, 0)
      .to(mascot, { yPercent: -10, scale: 1.04 }, 0);
  });
}
