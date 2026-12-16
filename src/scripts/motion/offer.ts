/**
 * OFFER — the services as stacking sheets.
 *
 * Home ("The offer"): each sheet sticks near the top (CSS sticky) and the
 * next one rises over it; the covered sheet shrinks and darkens. Each
 * emblem lifts off its sheet as the sheet arrives.
 *
 * Services and Work pages ([data-card-sheet]): each card is held still once
 * its bottom reaches the bottom of the screen (or at the top if it is
 * shorter), and the next card slides over it. The sections are see-through,
 * so only the cards overlap; the covered card sinks back, darkens and fades.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION, layersWhileActive } from "./common";

export function initOffer(mm: gsap.MatchMedia) {
  initHomeSheets(mm);
  initCardSheets(mm);
}

function initHomeSheets(mm: gsap.MatchMedia) {
  const sheets = Array.from(document.querySelectorAll<HTMLElement>("[data-offer-sheet]"));
  if (!sheets.length) return;

  // stack on portrait phones and on tablets/computers with enough height
  const STACK = "(max-width: 767px) and (min-height: 560px), (min-width: 768px) and (min-height: 640px)";
  mm.add({ motion: MOTION, stack: STACK }, (ctx) => {
    const { motion, stack } = ctx.conditions as { motion: boolean; stack: boolean };
    if (!motion) return;

    sheets.forEach((sheet, i) => {
      const emblem = sheet.querySelector(".sheet-emblem");
      if (emblem) {
        gsap.from(emblem, {
          y: 50,
          rotate: -12,
          scale: 0.7,
          opacity: 0,
          duration: 0.9,
          delay: stack ? 0 : i * 0.08,
          ease: "back.out(1.6)",
          scrollTrigger: { trigger: sheet, start: "top 85%", once: true },
        });
      }

      const next = sheets[i + 1];
      if (!stack || !next) return;
      const shade = sheet.querySelector("[data-sheet-shade]");
      const stickyTop = () => parseFloat(getComputedStyle(next).top) || 0;
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: next,
          start: "top bottom",
          end: () => `top ${stickyTop()}px`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
        .fromTo(sheet, { scale: 1 }, { scale: 0.92 }, 0)
        .fromTo(shade, { opacity: 0 }, { opacity: 0.5 }, 0);
    });
  });
}

// Services and Work: each card holds while the next card slides over it
function initCardSheets(mm: gsap.MatchMedia) {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-card-sheet]"));
  if (sections.length < 2) return;

  mm.add(MOTION, () => {
    sections.forEach((section, i) => {
      const next = sections[i + 1];
      if (!next) return;
      // Hold the section once all of it has been read (its bottom reaches the
      // bottom of the screen) — or at the top if it is shorter than the screen.
      const start = () => (section.offsetHeight > window.innerHeight ? "bottom bottom" : "top top");
      const covering = {
        trigger: section,
        start,
        endTrigger: next,
        end: "top top",
        invalidateOnRefresh: true,
      };
      // anticipatePin: start the hold a moment early, so a fast scroll never shows a jump
      ScrollTrigger.create({ ...covering, pin: true, pinSpacing: false, anticipatePin: 1 });
      // The sections are see-through (only the cards overlap), so once the
      // next card has nearly covered this one, fade it out: after the hold
      // ends it would otherwise peek out above the next card and slide up.
      const body = section.querySelector("[data-card-body]");
      const shades = section.querySelectorAll(".card-shade");
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { ...covering, scrub: true, onToggle: layersWhileActive([body, ...shades]) },
      })
        .fromTo(body, { y: 0 }, { y: 60, duration: 1 }, 0)
        .fromTo(shades, { opacity: 0 }, { opacity: 0.6, duration: 0.8 }, 0)
        .fromTo(body, { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.8);
    });
  });
}
