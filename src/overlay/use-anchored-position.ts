import type { RefObject } from "react";
import { useClientLayoutEffect } from "../foundations/client-layout-effect.js";
import { isRtl } from "../foundations/dir.js";
import { clamp } from "../foundations/math.js";
import { computePosition, type Placement } from "./position.js";

/** Anything with a viewport rectangle: an element, or a point such as a right-click position. */
export interface VirtualAnchor {
  getBoundingClientRect(): DOMRect;
}

/** Keeps a fixed-position floating element anchored to `anchor` while `open` (follows scrolls, resizes and anchor moves). */
export function useAnchoredPosition(
  anchor: RefObject<HTMLElement | VirtualAnchor | null>,
  floating: RefObject<HTMLElement | null>,
  open: boolean,
  placement: Placement,
  offset = 6,
  align: "center" | "start" | "flush" | "end" = "center",
  onPlace?: (placement: Placement) => void,
) {
  useClientLayoutEffect(() => {
    if (!open) return;
    let frame = 0;
    let last = "";
    // What the placement depends on besides the viewport: where the anchor is, and how big the floating element is.
    const measure = (r: DOMRect, f: HTMLElement) =>
      `${r.x},${r.y},${r.width},${r.height},${f.offsetWidth},${f.offsetHeight}`;
    const update = () => {
      const a = anchor.current;
      const f = floating.current;
      if (!a || !f) return;
      const r = a.getBoundingClientRect();
      last = measure(r, f);
      // A virtual anchor has no direction of its own: use the floating element's.
      const dir = isRtl(a instanceof Element ? a : f) ? "rtl" : "ltr";
      const pos = computePosition(
        r,
        { width: f.offsetWidth, height: f.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        placement,
        offset,
        dir,
        align,
      );
      f.style.left = `${pos.x}px`;
      f.style.top = `${pos.y}px`;
      f.dataset.placement = pos.placement;
      onPlace?.(pos.placement);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    // Anchors also move without a scroll or resize (a list row reordered, content above growing), and the floating
    // element grows or shrinks with its content (a list filling in): follow both, flipping when it no longer fits.
    // Observers tell us when either happens, so an open overlay that nothing moves reads no layout at all.
    const changed = () => {
      const r = anchor.current?.getBoundingClientRect();
      const f = floating.current;
      if (r && f && measure(r, f) !== last) schedule();
    };
    const a = anchor.current;
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(changed);
    if (floating.current) sized?.observe(floating.current);
    if (a instanceof Element) sized?.observe(a);
    const stopMoves = a instanceof Element ? watchMoves(a, changed) : () => {};
    update();
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      sized?.disconnect();
      stopMoves();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [anchor, floating, open, placement, offset, align, onPlace]);
}

/**
 * Calls `onMove` when `el` moves or changes size in the viewport for any reason, without polling. An
 * IntersectionObserver gets a root box exactly over the element's rectangle (the document as root: its own viewport,
 * also in an iframe): any move changes how much of the element lies inside it, which wakes the observer; it then
 * watches the new rectangle.
 */
function watchMoves(el: Element, onMove: () => void): () => void {
  let observer: IntersectionObserver | undefined;
  let timer = 0;
  const watch = (center?: number) => {
    observer?.disconnect();
    const doc = el.ownerDocument;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || typeof IntersectionObserver === "undefined") return;
    const { clientWidth: w, clientHeight: h } = doc.documentElement;
    const px = (n: number) => `${-Math.floor(n)}px`;
    // How much of the element is on screen now: all of it, unless it is partly scrolled away.
    const shown =
      (Math.max(0, Math.min(r.right, w) - Math.max(r.left, 0)) *
        Math.max(0, Math.min(r.bottom, h) - Math.max(r.top, 0))) /
      (r.width * r.height);
    // Two thresholds just either side of the share: a move that shows more or less of the element crosses one.
    const share = center ?? shown;
    const low = clamp(share - 1e-3);
    const high = clamp(share + 1e-3);
    let first = true;
    observer = new IntersectionObserver(
      ([entry]) => {
        const again = () => {
          onMove();
          watch();
        };
        if (!first) return again();
        first = false;
        // The first report only confirms the box; if the element already moved, the rectangle was stale.
        const now = el.getBoundingClientRect();
        if (Math.abs(now.left - r.left) > 0.5 || Math.abs(now.top - r.top) > 0.5) return again();
        const ratio = entry?.intersectionRatio ?? 0;
        if (ratio >= low && (ratio < high || ratio === 1)) return;
        // Engines round sub-pixel edges their own way, so the share they report can sit outside the band: centre it
        // on what this engine reports. If even that misses, the layout was still settling: look again soon.
        if (center === undefined) watch(ratio);
        else timer = window.setTimeout(again, 100);
      },
      {
        root: doc,
        rootMargin: `${px(r.top)} ${px(w - r.right)} ${px(h - r.bottom)} ${px(r.left)}`,
        threshold: [...new Set([low, high])],
      },
    );
    observer.observe(el);
  };
  watch();
  return () => {
    clearTimeout(timer);
    observer?.disconnect();
  };
}
