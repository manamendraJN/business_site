/**
 * HERO (direct) — the visitor tears the grey website open.
 *
 * The tear is one number, `pos`: where the torn edge stands, in percent of
 * the picture's width (106 = the grey page covers everything, -6 = it is
 * gone). Dragging, tapping, the arrow keys and the button all move it.
 *
 * With motion: on load the page starts closed and the tear opens to
 * about 60% (under 1.5 s), showing the house and the van. Opening it
 * further drives the van up the road; fully open, the website goes into the
 * house and the windows light up.
 * Reduced motion: the tear still works, but jumps instead of gliding, and
 * the van is already parked with the website delivered.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION } from "./common";

const CLOSED = 106;
const OPEN = -6;
const START = 60; // where the load hint stops
const DRIVEN = 12; // the van reaches the house when the tear gets here

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** How much of the landscape shows, 0–100. */
const openness = (pos: number) => Math.round(clamp(((CLOSED - pos) / (CLOSED - OPEN)) * 100, 0, 100));

export function initHeroTear(mm: gsap.MatchMedia) {
  const hero = document.querySelector<HTMLElement>('[data-scene="hero-tear"]');
  if (!hero) return;

  // both conditions are listed: gsap only runs this when one of them matches,
  // and the tear must work with reduced motion too
  mm.add({ motion: MOTION, still: "(prefers-reduced-motion: reduce)" }, (ctx) => {
    const { motion } = ctx.conditions as { motion: boolean };
    const frame = hero.querySelector<HTMLElement>("[data-tear-frame]");
    const handle = hero.querySelector<HTMLElement>("[data-tear-handle]");
    const toggle = hero.querySelector<HTMLButtonElement>("[data-tear-toggle]");
    if (!frame || !handle || !toggle) return;
    const world = hero.querySelector<HTMLElement>("[data-tear-world]")!;
    const valueText = handle.dataset.valueText ?? "";

    /* ---- The van: placed along the road by how far the page is open ---- */
    const vanHome = world.querySelector<SVGGElement>("[data-van-home]");
    const body = world.querySelector<SVGGElement>("[data-van-body]");
    const parcel = world.querySelector<SVGGElement>("[data-parcel]");
    const glow = world.querySelectorAll<SVGElement>("[data-house-glow]");
    const label = hero.querySelector<HTMLElement>("[data-tear-delivered]");
    const tick = hero.querySelector<HTMLElement>("[data-tear-tick]");
    const mid = world.querySelector<SVGSVGElement>('[data-layer="mid"] svg');

    // how much bigger the house is drawn in this hero (see HeroTear.astro)
    const house = parseFloat(getComputedStyle(frame).getPropertyValue("--house")) || 1;
    // Put the label just above the house's roof (scene point 1332, 500), kept
    // inside the picture; its little arrow still points at the house.
    const aimLabel = () => {
      if (!label || !mid) return;
      const f = frame.getBoundingClientRect();
      const r = mid.getBoundingClientRect();
      // the scene fills its picture like "cover", anchored bottom-right
      const k = Math.max(r.width / 1600, r.height / 1000);
      const x = r.right - (1600 - 1332) * k - f.left;
      // the roof's peak, raised as the house grows up from its door (y 595)
      const roof = 595 - (595 - 500) * house;
      const y = r.bottom - (1000 - roof) * k - f.top;
      const half = label.offsetWidth / 2;
      const left = clamp(x, half + 8, f.width - half - 8);
      label.style.left = `${left}px`;
      label.style.top = `${y}px`;
      label.style.setProperty("--arrow", `${half + x - left}px`);
    };
    aimLabel();
    document.fonts?.ready.then(aimLabel);
    const ro = new ResizeObserver(aimLabel);
    ro.observe(frame);
    const parked = vanHome?.getAttribute("transform") ?? "";

    let place = (_t: number) => {};
    let delivery: gsap.core.Timeline | null = null;
    if (vanHome?.dataset.drive) {
      const { horizon, start, stop, k, road }: { horizon: number; start: number; stop: number; k: number; road: [number, number][] } =
        JSON.parse(vanHome.dataset.drive);
      // the centre of the road at a given height
      const xAt = (y: number) => {
        for (let i = 1; i < road.length; i++) {
          const [x0, y0] = road[i - 1];
          const [x1, y1] = road[i];
          if (y >= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
        }
        return road[road.length - 1][0];
      };
      // a steady speed along the ground: in perspective the van slows down
      // on screen and shrinks as it drives away (as in scripts/motion/hero.ts)
      const near = 1 / (start - horizon);
      const far = 1 / (stop - horizon);
      place = (t: number) => {
        const y = horizon + 1 / (near + (far - near) * t);
        // near the house the van grows with it, so it still looks the right
        // size beside the bigger house
        const grow = 1 + (house - 1) * t * t;
        vanHome.setAttribute("transform", `translate(${xAt(y).toFixed(2)} ${y.toFixed(2)}) scale(${(k * (y - horizon) * grow).toFixed(4)})`);
        // a gentle bounce on the road while it moves
        if (body && motion) gsap.set(body, { y: t > 0 && t < 1 ? -3 * Math.abs(Math.sin(t * 44)) : 0 });
      };
    }
    // without motion the van is simply parked at the house (at its bigger size)
    if (!motion) place(1);
    if (motion) {
      // the website lifts off the roof into the house, the windows light up
      gsap.set(glow, { opacity: 0 });
      if (label) gsap.set(label, { opacity: 0, scale: 0.6, rotation: -2, transformOrigin: "50% 100%", xPercent: -50, yPercent: -100, y: -12 });
      delivery = gsap.timeline({ paused: true });
      if (parcel) delivery.to(parcel, { y: -90, scale: 0.4, opacity: 0, transformOrigin: "50% 50%", duration: 0.45, ease: "power2.in" }, 0);
      if (glow.length) delivery.to(glow, { opacity: (_i: number, el: Element) => (el.tagName === "circle" ? 0.5 : 1), duration: 0.4 }, 0.3);
      if (label) delivery.to(label, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, 0.4);
      if (tick) {
        gsap.set(tick, { scale: 0, rotation: -90 });
        delivery.to(tick, { scale: 1, rotation: 0, duration: 0.35, ease: "back.out(3)" }, 0.6);
      }
    }

    /* ---- The tear ------------------------------------------------------ */
    const state = { pos: motion ? CLOSED : START };
    let delivered = false;

    const render = () => {
      const pos = state.pos;
      frame.style.setProperty("--tear", `${pos.toFixed(2)}%`);
      const open = openness(pos);
      // the slider's value is the handle's place (0 = left), read out as how open it is
      handle.setAttribute("aria-valuenow", String(Math.round(clamp(pos, 0, 100))));
      handle.setAttribute("aria-valuetext", `${open}% ${valueText}`);
      toggle.textContent = open >= 90 ? toggle.dataset.close ?? "" : toggle.dataset.open ?? "";
      // reduced motion: no drive, the label simply shows once fully open
      if (!delivery) {
        if (label) label.style.opacity = open >= 90 ? "1" : "0";
        return;
      }
      const t = clamp((START - pos) / (START - DRIVEN), 0, 1);
      place(t);
      if (t >= 1 && !delivered) {
        delivered = true;
        delivery.play();
      } else if (t < 0.97 && delivered) {
        delivered = false;
        delivery.reverse();
      }
    };

    // move the tear: glide with motion, jump without
    const go = (to: number, duration = 0.35, ease = "power2.out") => {
      gsap.killTweensOf(state);
      const pos = clamp(to, OPEN, CLOSED);
      if (motion && duration > 0) gsap.to(state, { pos, duration, ease, onUpdate: render });
      else {
        state.pos = pos;
        render();
      }
    };
    // near either end, go all the way (so no thin strip is left behind)
    const snap = (p: number) => (p < 3 ? OPEN : p > 97 ? CLOSED : p);
    const toPos = (clientX: number) => {
      const r = frame.getBoundingClientRect();
      return snap(((clientX - r.left) / r.width) * 100);
    };

    render();
    toggle.hidden = false;
    // the hint: the page tears part-way open as it loads
    if (motion) go(START, 1.1, "power3.out");

    /* Drag (mouse, pen or a sideways swipe), or tap/click to move the tear
       there. A vertical swipe is left to the browser, so the page scrolls. */
    let downX = 0;
    let downY = 0;
    let id: number | null = null;
    let dragging = false;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("button, a")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      // grabbing the handle itself starts the drag straight away
      dragging = !!(e.target as Element).closest("[data-tear-handle]");
      if (dragging) frame.setPointerCapture(id);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (!dragging) {
        const dx = Math.abs(e.clientX - downX);
        if (dx < 6 || dx < Math.abs(e.clientY - downY)) return;
        dragging = true;
        frame.setPointerCapture(e.pointerId);
      }
      e.preventDefault();
      go(toPos(e.clientX), 0.12, "power1.out");
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // a tap or a click: the tear goes to that spot
      if (!dragging && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) go(toPos(e.clientX));
      id = null;
      dragging = false;
    };
    const onCancel = () => {
      id = null;
      dragging = false;
    };
    // the keyboard: the handle is a slider (left opens, right closes)
    const onKey = (e: KeyboardEvent) => {
      const step = e.key.startsWith("Page") ? 25 : 8;
      const to: Record<string, number> = {
        ArrowLeft: state.pos - step,
        ArrowDown: state.pos - step,
        PageDown: state.pos - step,
        ArrowRight: state.pos + step,
        ArrowUp: state.pos + step,
        PageUp: state.pos + step,
        Home: OPEN,
        End: CLOSED,
      };
      if (!(e.key in to)) return;
      e.preventDefault();
      go(snap(to[e.key]), 0.25);
    };
    const onToggle = () => {
      go(openness(state.pos) >= 90 ? START : OPEN, 1, "power2.inOut");
    };

    /* ---- Handover: "Our work" rises over the hero (as in the first design) ---- */
    // The hero sticks once its bottom reaches the bottom of the screen; while
    // the next section slides up over it, it sinks back a little and darkens.
    const stage = hero.querySelector<HTMLElement>("[data-hero-stage]");
    const shade = hero.querySelector<HTMLElement>("[data-hero-shade]");
    const next = document.querySelector<HTMLElement>('[data-scene="proof"]');
    const stick = () => {
      if (stage) stage.style.setProperty("--stick", `${Math.min(0, window.innerHeight - stage.offsetHeight)}px`);
    };
    let handover: gsap.core.Timeline | null = null;
    if (motion && stage && next) {
      stick();
      ScrollTrigger.addEventListener("refreshInit", stick);
      handover = gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: true },
        })
        // no scaling: shrinking would show the hero's straight edges as a box
        .fromTo(stage, { y: 0 }, { y: 60 }, 0);
      if (shade) handover.fromTo(shade, { opacity: 0 }, { opacity: 0.6 }, 0);
    }

    frame.addEventListener("pointerdown", onDown);
    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("pointerup", onUp);
    frame.addEventListener("pointercancel", onCancel);
    handle.addEventListener("keydown", onKey);
    toggle.addEventListener("click", onToggle);

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", stick);
      handover?.scrollTrigger?.kill();
      handover?.kill();
      stage?.style.removeProperty("--stick");
      ro.disconnect();
      frame.removeEventListener("pointerdown", onDown);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerup", onUp);
      frame.removeEventListener("pointercancel", onCancel);
      handle.removeEventListener("keydown", onKey);
      toggle.removeEventListener("click", onToggle);
      gsap.killTweensOf(state);
      delivery?.kill();
      frame.style.removeProperty("--tear");
      if (vanHome) vanHome.setAttribute("transform", parked);
      toggle.hidden = true;
    };
  });
}
