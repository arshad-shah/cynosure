import { createContext, type ReactNode, type RefObject, useContext } from "react";

/**
 * A box an overlay keeps inside, besides the viewport: an element, a ref to one, or nothing (the viewport alone).
 * A floating window on someone else's page (an extension's panel) wants its menus and pickers to stay over the
 * window, not spill onto the page beside it.
 */
export type OverlayBoundaryTarget = Element | RefObject<Element | null> | null;

const BoundaryContext = createContext<OverlayBoundaryTarget>(null);

export interface OverlayBoundaryProps {
  /** The element every overlay opened inside keeps within. `null` lifts an outer boundary. */
  boundary: OverlayBoundaryTarget;
  /** The region whose overlays stay inside the boundary. */
  children?: ReactNode;
}

/**
 * Every overlay opened inside (Popover, Menu, Tooltip, the lists of Select and Combobox, the picker of ColorField)
 * flips, shifts and caps its height to stay within `boundary` as well as the viewport. An explicit `boundary` prop
 * on a Popover wins over this.
 */
export function OverlayBoundary({ boundary, children }: OverlayBoundaryProps) {
  return <BoundaryContext.Provider value={boundary}>{children}</BoundaryContext.Provider>;
}

/** The boundary in effect: the explicit one, or the nearest `OverlayBoundary`'s. */
export function useOverlayBoundary(explicit?: OverlayBoundaryTarget): OverlayBoundaryTarget {
  const inherited = useContext(BoundaryContext);
  return explicit === undefined ? inherited : explicit;
}

/** The element behind a boundary target, if it is mounted. */
export function boundaryElement(target: OverlayBoundaryTarget): Element | null {
  if (!target) return null;
  return "current" in target ? target.current : target;
}
