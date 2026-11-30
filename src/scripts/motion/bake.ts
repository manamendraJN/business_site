/**
 * Flat pictures of the hero's still landscape layers.
 *
 * Each layer of the landscape is an SVG with hundreds of shapes. While the
 * layers move (the tear, the rise, the camera move), the browser would
 * otherwise re-process every one of those shapes on every frame, which
 * makes phones stutter. So each still layer is drawn once into a canvas,
 * a flat picture the browser can slide and scale cheaply. The SVG stays in
 * place but is hidden; only its moving parts ([data-live]) stay visible.
 *
 * The picture reaches MARGIN pixels past each edge of its SVG, so the
 * parallax and the camera move never show its edge.
 */
const MARGIN = 80;

type Baked = { svg: SVGSVGElement; canvas: HTMLCanvasElement; size: string };

export function bakeLayers(svgs: SVGSVGElement[], vbW: number, vbH: number) {
  const baked: Baked[] = [];
  let run = 0;

  const bakeOne = async (svg: SVGSVGElement, id: number) => {
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    if (!w || !h) return;
    // already drawn at this size (e.g. the phone's address bar only slid away):
    // nothing to redraw, so nothing interrupts the scrolling
    const size = `${w}x${h}`;
    const done = baked.find((b) => b.svg === svg);
    if (done && done.size === size) return;
    // the scene fills its SVG like "cover", anchored bottom-right (xMaxYMax slice)
    const k = Math.max(w / vbW, h / vbH);
    const ox = w - vbW * k;
    const oy = h - vbH * k;
    const d = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.round((w + 2 * MARGIN) * d);
    const ch = Math.round((h + 2 * MARGIN) * d);

    // a copy of the drawing, without its moving parts and without anything
    // the page's styles hide at this screen size
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const live = svg.querySelectorAll("*");
    const copy = clone.querySelectorAll("*");
    const drop: Element[] = [];
    live.forEach((el, i) => {
      if (el.hasAttribute("data-live") || getComputedStyle(el).display === "none") drop.push(copy[i]);
    });
    drop.forEach((el) => el.remove());
    clone.setAttribute("viewBox", `${(-ox - MARGIN) / k} ${(-oy - MARGIN) / k} ${(w + 2 * MARGIN) / k} ${(h + 2 * MARGIN) / k}`);
    clone.setAttribute("preserveAspectRatio", "none");
    clone.setAttribute("width", String(cw));
    clone.setAttribute("height", String(ch));
    clone.removeAttribute("class");
    clone.removeAttribute("style");
    // gradients this layer borrows from another layer's drawing: copy them in,
    // because a standalone picture can't see the rest of the page
    const borrowed = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const seen = new Set<string>();
    for (const [, ref] of clone.outerHTML.matchAll(/url\(#([\w-]+)\)/g)) {
      if (seen.has(ref)) continue;
      seen.add(ref);
      if (clone.querySelector(`[id="${ref}"]`)) continue;
      const source = document.getElementById(ref);
      if (source) borrowed.appendChild(source.cloneNode(true));
    }
    if (borrowed.childNodes.length) clone.prepend(borrowed);
    // a picture of an SVG can't see the page's colour variables: fill them in
    const vars = getComputedStyle(svg);
    const xml = new XMLSerializer()
      .serializeToString(clone)
      .replace(/var\((--[\w-]+)\)/g, (_m, name: string) => vars.getPropertyValue(name).trim() || "#000");

    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    try {
      await img.decode();
    } catch {
      return; // keep showing the SVG itself
    }
    if (id !== run) return; // a newer size arrived meanwhile

    let entry = baked.find((b) => b.svg === svg);
    if (!entry) {
      const canvas = document.createElement("canvas");
      canvas.className = "baked-layer";
      canvas.setAttribute("aria-hidden", "true");
      svg.before(canvas);
      entry = { svg, canvas, size };
      baked.push(entry);
    }
    entry.size = size;
    const { canvas } = entry;
    canvas.width = cw;
    canvas.height = ch;
    Object.assign(canvas.style, {
      position: "absolute",
      // the SVG sits at the bottom-left of its layer (see StoryPath's styles)
      left: `${-MARGIN}px`,
      top: `${(svg.parentElement?.clientHeight ?? h) - h - MARGIN}px`,
      width: `${w + 2 * MARGIN}px`,
      height: `${h + 2 * MARGIN}px`,
      pointerEvents: "none",
    });
    canvas.getContext("2d")?.drawImage(img, 0, 0, cw, ch);
    // hide the drawing, but keep its moving parts and its size (other code measures it)
    svg.style.visibility = "hidden";
  };

  return {
    /** Draw (or redraw, after a resize) every layer's picture. */
    bake() {
      const id = ++run;
      svgs.forEach((svg) => bakeOne(svg, id));
    },
    /** Put the drawings back as they were. */
    undo() {
      run++;
      baked.forEach(({ svg, canvas }) => {
        canvas.remove();
        svg.style.visibility = "";
      });
      baked.length = 0;
    },
  };
}
