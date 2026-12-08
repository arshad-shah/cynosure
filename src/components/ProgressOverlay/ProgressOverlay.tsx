import { type CSSProperties, useEffect, useRef } from "react";
import { LiveRegion, useLiveMessage } from "../../foundations/LiveRegion/LiveRegion.js";
import { clamp } from "../../foundations/math.js";
import { Button } from "../Button/Button.js";
import { Dialog } from "../Dialog/Dialog.js";
import { ProgressBar } from "../ProgressBar/ProgressBar.js";

export interface ProgressOverlayLabels {
  /** The Cancel button. Default "Cancel". */
  cancel: string;
  /** Status while the amount is unknown. Default "Working…". */
  working: string;
  /** Status from the counts. Default "3 of 12". */
  count: (value: number, max: number) => string;
}

export interface ProgressOverlayProps {
  /** Show it. */
  open: boolean;
  /** What is happening ("Compressing the PDF"). Names the dialog and the progress bar. */
  title: string;
  /** How far it has got; leave undefined while the amount is unknown. */
  value?: number | undefined;
  /** The value that means complete. Default 100. */
  max?: number | undefined;
  /**
   * A line under the bar ("Page 3: images"). Default: the count, or "Working…". Read out politely at each quarter of
   * the way and at the end (once while the amount is unknown), not at every step.
   */
  status?: string | undefined;
  /** Cancels the work: the Cancel button and Escape. Without it the overlay cannot be closed. */
  onCancel?: (() => void) | undefined;
  /** Replace the built-in English text: the Cancel button and the status line. */
  labels?: Partial<ProgressOverlayLabels>;
  /** Added to the dialog's panel, for layout. */
  className?: string;
  /** Layout only. */
  style?: CSSProperties;
}

const DEFAULT_LABELS: ProgressOverlayLabels = {
  cancel: "Cancel",
  working: "Working…",
  count: (value, max) => `${value} of ${max}`,
};

/**
 * Modal progress for long work the page must wait for (exporting, compressing, converting): a Dialog with a
 * ProgressBar and a status line. Escape and Cancel call `onCancel`; with no `onCancel` it stays until the work ends.
 */
export function ProgressOverlay({
  open,
  title,
  value,
  max = 100,
  status,
  onCancel,
  labels,
  className,
  style,
}: ProgressOverlayProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const known = value !== undefined;
  const line = status ?? (known ? text.count(clamp(value, 0, max), max) : text.working);
  // Which quarter of the way it has reached (4 is done; -1 while the amount is unknown): the line is announced when
  // this changes, so a long job is heard at milestones and at its end, not at every step.
  const mark = !known ? -1 : value >= max ? 4 : Math.floor(clamp(value / max, 0, 1) * 4);
  const [message, say] = useLiveMessage();
  const said = useRef<number | null>(null);
  useEffect(() => {
    if (!open) {
      said.current = null;
      return;
    }
    if (said.current === mark) return;
    said.current = mark;
    say(line);
  }, [open, mark, line, say]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onCancel?.()}
      title={title}
      size="sm"
      dismissible={!!onCancel}
      actions={onCancel && <Button onClick={onCancel}>{text.cancel}</Button>}
      className={className ? `cy-progress-overlay ${className}` : "cy-progress-overlay"}
      {...(style ? { style } : {})}
    >
      <ProgressBar
        label={title}
        labelHidden
        value={value}
        max={max}
        indeterminate={!known}
        labels={{ value: text.count }}
      />
      <p className="cy-progress-overlay-status cy-reset">{line}</p>
      <LiveRegion {...message} />
    </Dialog>
  );
}
