import { clamp } from "../foundations/math.js";
/** Pure overlay positioning: preferred side, flip when it does not fit, shift to stay inside the viewport or a boundary. */

export type Placement = "top" | "bottom" | "start" | "end";

/** Which edges of a floating surface line up with its anchor's, across the side it opens on. */
export type Align = "start" | "center" | "end";

/**
 * A public `align` as `computePosition`'s alignment. Unset keeps the default: flush with the start edge above or below,
 * centred beside. `start` is flush with the start edge, or the top edge beside it.
 */
export const crossAlign = (align: Align | undefined) =>
  align === undefined ? "start" : align === "start" ? "flush" : align;

/** The edges an overlay stays inside, in viewport pixels. */
export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/** How far an overlay keeps from the edge of what it must fit in. */
export const MARGIN = 8;
const OPPOSITE: Record<Placement, Placement> = { top: "bottom", bottom: "top", start: "end", end: "start" };

export function computePosition(
  anchor: Box,
  floating: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: Placement,
  offset: number,
  dir: "ltr" | "rtl",
  /**
   * Cross-axis alignment: centred on the anchor; `start`, flush with its start edge for top/bottom (lists, menus);
   * `flush`, that and also flush with its top edge for start/end (submenus beside their item); `end`, flush with its
   * end edge for top/bottom and its bottom edge for start/end.
   */
  align: "center" | "start" | "flush" | "end" = "center",
  /** Where it must fit: the viewport (default), or a boundary inside it. */
  bounds: Bounds = { left: 0, top: 0, right: viewport.width, bottom: viewport.height },
): { x: number; y: number; placement: Placement } {
  const startX = dir === "rtl" ? anchor.right - floating.width : anchor.left;
  const endX = dir === "rtl" ? anchor.left : anchor.right - floating.width;
  const crossX =
    align === "center"
      ? anchor.left + anchor.width / 2 - floating.width / 2
      : align === "end"
        ? endX
        : startX;
  const crossY =
    align === "flush"
      ? anchor.top
      : align === "end"
        ? anchor.bottom - floating.height
        : anchor.top + anchor.height / 2 - floating.height / 2;
  const place = (p: Placement) => {
    const physical =
      p === "start"
        ? dir === "rtl"
          ? "right"
          : "left"
        : p === "end"
          ? dir === "rtl"
            ? "left"
            : "right"
          : p;
    if (physical === "top") return { x: crossX, y: anchor.top - offset - floating.height };
    if (physical === "bottom") return { x: crossX, y: anchor.bottom + offset };
    if (physical === "left") return { x: anchor.left - offset - floating.width, y: crossY };
    return { x: anchor.right + offset, y: crossY };
  };
  const fits = (p: Placement) => {
    const { x, y } = place(p);
    return p === "top" || p === "bottom"
      ? y >= bounds.top + MARGIN && y + floating.height <= bounds.bottom - MARGIN
      : x >= bounds.left + MARGIN && x + floating.width <= bounds.right - MARGIN;
  };
  const chosen = fits(placement) || !fits(OPPOSITE[placement]) ? placement : OPPOSITE[placement];
  const { x, y } = place(chosen);
  return {
    x: clamp(x, bounds.left + MARGIN, bounds.right - floating.width - MARGIN),
    y: clamp(y, bounds.top + MARGIN, bounds.bottom - floating.height - MARGIN),
    placement: chosen,
  };
}
