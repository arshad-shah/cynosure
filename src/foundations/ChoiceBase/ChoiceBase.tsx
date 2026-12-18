import { type ChangeEvent, forwardRef, type InputHTMLAttributes, useMemo, useRef } from "react";
import { useClientLayoutEffect } from "../client-layout-effect.js";
import { mergeRefs } from "../refs.js";

export interface ChoiceBaseProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Which native control to render. */
  type: "checkbox" | "radio";
  /** Checkbox only: the mixed state (aria-checked="mixed"). */
  indeterminate?: boolean;
  /**
   * The control cannot be changed (a click, a press on its label and Space do nothing) but stays focusable, is
   * announced as read-only (`aria-readonly`) and is still submitted. Native checkboxes and radios ignore `readonly`.
   */
  readOnly?: boolean | undefined;
}

/**
 * Foundation: a native checkbox or radio, visually hidden under a Cynosure skin but still focusable, clickable and
 * form-associated (FormData, reset, required) for free.
 */
export const ChoiceBase = forwardRef<HTMLInputElement, ChoiceBaseProps>(function ChoiceBase(
  { indeterminate = false, readOnly = false, className, onChange, onClick, ...rest },
  forwarded,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  const ref = useMemo(() => mergeRefs(inner, forwarded), [forwarded]);
  useClientLayoutEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      className={`cy-choice-base${className ? ` ${className}` : ""}`}
      {...rest}
      aria-readonly={readOnly || undefined}
      onClick={(event) => {
        // The click is what toggles the box (Space and a press on the label arrive as clicks): cancelled, it stays.
        if (readOnly) event.preventDefault();
        onClick?.(event);
      }}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        // React reports a checkbox's change from its click, even a cancelled one.
        if (!readOnly) onChange?.(event);
        // A click clears the browser's mixed state; while the prop still says mixed, put it back.
        event.currentTarget.indeterminate = indeterminate;
      }}
    />
  );
});
