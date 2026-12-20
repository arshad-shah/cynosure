import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useId,
  useRef,
} from "react";
import { useControllableState } from "../../foundations/controllable.js";
import { deepActiveElement, tabStops } from "../../foundations/focus.js";
import type { OverlayBoundaryTarget } from "../../overlay/boundary.js";
import { useDismiss } from "../../overlay/dismiss.js";
import { usePopover } from "../../overlay/floating.js";
import { type Align, crossAlign, type Placement } from "../../overlay/position.js";
import { useAnchoredPosition, type VirtualAnchor } from "../../overlay/use-anchored-position.js";
import type { Size } from "../../tokens/schema.js";

export interface PopoverTokens {
  padding: string;
  radius: string;
  widthSm: string;
  widthMd: string;
  widthLg: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    popover: PopoverTokens;
  }
}

/** Spread onto the trigger (a Button or IconButton). */
export interface PopoverTriggerProps {
  /** Spread onto the trigger: the panel is placed against it and focus returns to it on close. */
  ref: Ref<HTMLButtonElement>;
  /** Spread onto the trigger: opens the panel, or closes it when open. */
  onClick: () => void;
  /** Spread onto the trigger: whether the panel is open. */
  "aria-expanded": boolean;
  /** Spread onto the trigger: the id of the panel. */
  "aria-controls": string;
  /** Spread onto the trigger: tells assistive technology it opens a dialog. */
  "aria-haspopup": "dialog";
}

export interface PopoverProps {
  /**
   * Render the trigger: `(props) => <Button {...props}>Filters</Button>`. Optional with `anchor`: a popover opened
   * at a point (a canvas click) has no trigger, and is controlled with `open`.
   */
  trigger?: ((props: PopoverTriggerProps) => ReactNode) | undefined;
  /**
   * Place it at a point (`{ x, y }` in viewport pixels, such as where a canvas was clicked) or beside any element or
   * virtual anchor, instead of the trigger. Focus goes back to where it was when it closes.
   */
  anchor?: { x: number; y: number } | VirtualAnchor | undefined;
  /** Accessible name of the panel (a non-modal dialog). */
  label: string;
  /** Controlled open state. */
  open?: boolean;
  /** Open at first, when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the new state when the trigger, Escape or an outside click opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Preferred side; flips when it does not fit. `start`/`end` follow the reading direction. */
  placement?: Placement;
  /**
   * Which edges line up with the trigger's across the side it opens on: `start`, `center` or `end` (the start and end
   * edges follow the reading direction; beside the trigger, `start` is the top edge and `end` the bottom). Default:
   * the start edge above or below, centred beside.
   */
  align?: Align | undefined;
  /**
   * A box the panel keeps inside as well as the viewport: an element or a ref to one. It flips, shifts and caps its
   * height to fit (a floating window's picker that should not spill onto the page beside it). Default: the nearest
   * `OverlayBoundary`'s, or the viewport alone.
   */
  boundary?: OverlayBoundaryTarget | undefined;
  /** Gap between the trigger (or anchor) and the panel, in pixels. Default 6. */
  offset?: number | undefined;
  /** Panel width preset: the most it grows to (or, with `width="fixed"`, its width). */
  size?: Size;
  /**
   * How wide the panel is. `content` (default): as wide as its content, up to the `size` preset. `trigger`: at least
   * as wide as the trigger or anchor element, lined up with it (a list under a wide button). `fixed`: exactly the
   * `size` preset (`--cy-popover-width-{sm,md,lg}`), however short the content.
   */
  width?: "content" | "trigger" | "fixed";
  /**
   * Where focus goes on open. `first` (default): the first control inside, or the panel when it has none. `panel`:
   * the panel itself, so a screen reader starts at its top. `none`: focus stays where it is (a field the person is
   * typing in); Escape and outside presses still close it, and Tab from the trigger, or from an anchor the panel
   * follows in the document, moves into it.
   */
  initialFocus?: "first" | "panel" | "none";
  /** Keep Tab inside the panel until it closes. */
  modal?: boolean;
  /**
   * Close a non-modal panel when focus moves out of it to somewhere other than the trigger or anchor (Tab past its
   * last control, a click into another field), so it never hangs open over what has focus. Default true; false keeps
   * it open until Escape, an outside press or the trigger closes it.
   */
  closeOnFocusOut?: boolean;
  /** Added to the panel, for layout. */
  className?: string;
  /** Layout only, applied to the panel. */
  style?: CSSProperties;
  /** The panel's content. Focus moves to its first Tab stop on open (see `initialFocus`). */
  children?: ReactNode;
}

/** Floating panel in the top layer, anchored to its trigger. Escape, outside clicks and focus return are shared. */
export function Popover({
  trigger,
  anchor,
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  placement = "bottom",
  align,
  boundary,
  offset = 6,
  size = "md",
  width = "content",
  initialFocus = "first",
  modal = false,
  closeOnFocusOut = true,
  className,
  style,
  children,
}: PopoverProps) {
  const id = useId();
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // An `anchor` replaces the trigger as what the panel is placed against.
  const placed = useRef<HTMLElement | VirtualAnchor | null>(null);
  placed.current = !anchor
    ? triggerRef.current
    : "getBoundingClientRect" in anchor
      ? anchor
      : { getBoundingClientRect: () => new DOMRect(anchor.x, anchor.y, 0, 0) };
  // Without a trigger, focus returns to whatever had it when the panel opened.
  const before = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (isOpen && !wasOpen.current) before.current = deepActiveElement();
  wasOpen.current = isOpen;
  const returnTo = useRef<HTMLElement | null>(null);
  returnTo.current = trigger ? triggerRef.current : before.current;

  // An anchor element counts as inside, as the trigger does: pressing it (back into a field) is not an outside press.
  const anchorEl = useRef<HTMLElement | null>(null);
  anchorEl.current = anchor && "nodeType" in anchor ? (anchor as HTMLElement) : null;

  // Show before positioning (the panel must be laid out to be measured), size it, then move focus inside.
  usePopover(panel, isOpen, (el) => {
    const against = anchor ? placed.current : triggerRef.current;
    if (width === "trigger" && against)
      el.style.setProperty("--_anchor-w", `${against.getBoundingClientRect().width}px`);
    if (initialFocus === "none") return;
    const first = initialFocus === "first" ? tabStops(el)[0] : undefined;
    (first ?? el).focus({ preventScroll: true });
  });
  useAnchoredPosition(
    anchor ? placed : triggerRef,
    panel,
    isOpen,
    placement,
    offset,
    crossAlign(align),
    undefined,
    boundary,
  );
  useDismiss({
    open: isOpen,
    onClose: () => setOpen(false),
    inside: [triggerRef, panel, anchorEl],
    returnFocus: returnTo,
  });

  const trap = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!modal || event.key !== "Tab") return;
    const items = tabStops(event.currentTarget);
    if (!items.length) return;
    const first = items[0] as HTMLElement;
    const last = items[items.length - 1] as HTMLElement;
    const active = deepActiveElement(event.currentTarget.ownerDocument);
    if (event.shiftKey && (active === first || active === event.currentTarget)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // Focus leaving for an element outside the panel, trigger and anchor closes a non-modal panel. Focus going nowhere
  // (a click on plain page, another window) is left to the outside press, or keeps it open.
  const leave = (event: FocusEvent<HTMLDivElement>) => {
    if (modal || !closeOnFocusOut) return;
    const to = event.relatedTarget as Node | null;
    if (!to || [panel, triggerRef, anchorEl].some((r) => r.current?.contains(to))) return;
    setOpen(false);
  };

  return (
    <>
      {trigger?.({
        ref: triggerRef,
        onClick: () => setOpen(!isOpen),
        "aria-expanded": isOpen,
        "aria-controls": `${id}-panel`,
        "aria-haspopup": "dialog",
      })}
      <div
        ref={panel}
        id={`${id}-panel`}
        role="dialog"
        aria-label={label}
        aria-modal={modal || undefined}
        tabIndex={-1}
        {...{ popover: "manual" }}
        className={className ? `cy-popover ${className}` : "cy-popover"}
        data-size={size}
        data-width={width === "content" ? undefined : width}
        style={style}
        onKeyDown={trap}
        onBlur={leave}
      >
        {children}
      </div>
    </>
  );
}
