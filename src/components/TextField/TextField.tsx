import {
  type CSSProperties,
  forwardRef,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "../../foundations/Icon/Icon.js";
import { InputBase } from "../../foundations/InputBase/InputBase.js";
import { iconSizeFor } from "../../foundations/icon-size.js";
import { mergeRefs } from "../../foundations/refs.js";
import { close } from "../../icons/close.js";
import { eye } from "../../icons/eye.js";
import { eyeOff } from "../../icons/eye-off.js";
import type { IconData } from "../../icons/types.js";
import type { DenseSize } from "../../tokens/schema.js";
import { Field, type FieldLayoutProps } from "../Field/Field.js";
import { IconButton } from "../IconButton/IconButton.js";

export interface TextFieldTokens {
  /** The font of a `monospace` field. Default `--cy-font-mono`. */
  monoFont: string;
  readonlyBg: string;
  paddingInlineXs: string;
  heightXs: string;
  heightSm: string;
  heightMd: string;
  heightLg: string;
  radius: string;
  paddingInline: string;
  bg: string;
  border: string;
  softBg: string;
  /** `font-variant-numeric` of the typed text: `tabular-nums` lines digits up (DateField, NumberField, TimeField). */
  numeric: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    textField: TextFieldTokens;
  }
}

type NativeInput = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | "size"
  | "value"
  | "defaultValue"
  | "onChange"
  | "onSubmit"
  | "type"
  | "className"
  | "style"
  | "children"
  | "width"
>;

export interface TextFieldProps extends NativeInput, FieldLayoutProps {
  /** The field's label and accessible name. */
  label: ReactNode;
  /** Visually hide the label (it still names the control). Prefer visible labels. */
  labelHidden?: boolean | undefined;
  /** Help text shown below the field. */
  description?: ReactNode;
  /** Error message shown below the field; it is announced and marks the field invalid. */
  error?: ReactNode;
  /** The text (controlled). */
  value?: string;
  /** Starting text when uncontrolled. */
  defaultValue?: string;
  /** Called with the new text on every edit, or with `commit="blur"` when an edit is committed. */
  onChange?: (value: string) => void;
  /**
   * When `onChange` runs. `"input"` (default): on every edit. `"blur"`: typing is a draft, committed by Enter or by
   * leaving the field, and only when it differs from the value; Escape drops the draft (and is kept from closing an
   * overlay around the field while there is one to drop). A new `value` from outside shows at once when no draft is
   * open. For a property editor, where each committed value does work (a CSS inspector applying a style). As
   * NumberField's `commit`.
   */
  commit?: "input" | "blur" | undefined;
  /** The native input type. Default "text". */
  type?: "text" | "email" | "url" | "tel" | "password" | "number" | "search";
  /**
   * Field height and text size. Default "md". `xs` (about 20px) is for dense desktop chrome: the input still reaches
   * 24px to press (44px on coarse pointers), and the clear and reveal buttons shrink with it. Its label is set as for
   * `sm`. Addons keep their own size.
   */
  size?: DenseSize;
  /** `outline` (default) or `soft` (tinted, borderless until focus). */
  variant?: "outline" | "soft";
  /** Icon shown before the input. */
  iconStart?: IconData | undefined;
  /** Icon shown at the end of the field, after the input and its clear or reveal button. */
  iconEnd?: IconData | undefined;
  /** Shows a clear button while the field has a value. */
  clearable?: boolean;
  /** Types in the mono font (`--cy-font-mono`): keys, ids, hashes and tokens. Default false. */
  monospace?: boolean | undefined;
  /** Controls inside the field's start, before the input (ColorField's swatch button). */
  addonStart?: ReactNode;
  /** Controls inside the field's end, after the input (NumberField's steppers). */
  addonEnd?: ReactNode;
  /** Replace the built-in English text: the names of the clear, show and hide buttons. */
  labels?: { clear?: string; show?: string; hide?: string };
  /** With `type="password"`: a button to show and hide the value (API keys, tokens, passwords). */
  revealable?: boolean;
  /** Added to the root element, for layout. */
  className?: string;
  /** Layout only. */
  style?: CSSProperties;
  /**
   * The field's box (the input with its icons, addons and buttons), for a list or popover that drops from the whole
   * field (Combobox, TagInput). Use it to measure or anchor; restyle through tokens, not its class.
   */
  boxRef?: Ref<HTMLDivElement> | undefined;
  /** Test id, set on the native input. */
  "data-testid"?: string;
}

const setNativeValue = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

/** Single-line text input with label, description, error, icons and an optional clear button. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    label,
    labelHidden,
    description,
    layout,
    width,
    error,
    value,
    defaultValue,
    onChange,
    commit: commitOn = "input",
    type = "text",
    size = "md",
    variant = "outline",
    iconStart,
    iconEnd,
    clearable = false,
    monospace = false,
    revealable = false,
    addonStart,
    addonEnd,
    boxRef,
    labels,
    required,
    disabled,
    id,
    className,
    style,
    onKeyDown,
    onBlur,
    "aria-describedby": describedBy,
    ...rest
  },
  forwarded,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  const dense = size === "xs";
  const iconSize = iconSizeFor(size);
  const [shown, setShown] = useState(false);
  const secret = type === "password" && revealable;
  const [filled, setFilled] = useState(Boolean(value ?? defaultValue));
  const controlled = value !== undefined;
  const drafting = commitOn === "blur";
  // commit="blur": the committed text (uncontrolled) and the open draft, if any.
  const [own, setOwn] = useState(defaultValue ?? "");
  const [draft, setDraft] = useState<string | null>(null);
  const committed = controlled ? value : own;
  const commitDraft = () => {
    if (draft === null) return;
    setDraft(null);
    if (draft === committed) return;
    if (!controlled) setOwn(draft);
    onChange?.(draft);
  };
  useEffect(() => {
    if (controlled) setFilled(Boolean(value));
  }, [controlled, value]);
  useEffect(() => {
    const form = inner.current?.form;
    if (!form) return;
    // After the browser restores the default value on reset, sync the clear button.
    const onReset = () => {
      setDraft(null);
      setOwn(defaultValue ?? "");
      requestAnimationFrame(() => setFilled(Boolean(inner.current?.value)));
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);
  const ref = useMemo(() => mergeRefs(inner, forwarded), [forwarded]);
  const clear = () => {
    if (!inner.current) return;
    if (drafting) {
      // Clearing is a deliberate edit, not typing: it commits at once.
      setDraft(null);
      setFilled(false);
      if (committed !== "") {
        if (!controlled) setOwn("");
        onChange?.("");
      }
    } else setNativeValue(inner.current, "");
    inner.current.focus();
  };

  return (
    <Field
      label={label}
      labelHidden={labelHidden}
      layout={layout}
      width={width}
      description={description}
      error={error}
      // `aria-required` alone draws the marker too: a field whose value is checked elsewhere (a hidden form value).
      required={required || rest["aria-required"] === true || rest["aria-required"] === "true"}
      size={size}
      describedBy={describedBy}
      id={id}
      className={className}
      style={style}
    >
      {(field) => (
        <div
          ref={boxRef}
          className="cy-text-field"
          data-size={size}
          data-variant={variant}
          data-monospace={monospace ? "" : undefined}
          data-invalid={field.invalid ? "" : undefined}
          data-disabled={disabled ? "" : undefined}
        >
          {addonStart}
          {iconStart && <Icon icon={iconStart} size={iconSize} className="cy-text-field-icon" />}
          <InputBase
            ref={ref}
            {...rest}
            id={field.id}
            type={secret && shown ? "text" : type}
            className="cy-text-field-input"
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            required={required}
            disabled={disabled}
            {...(drafting ? { value: draft ?? committed } : controlled ? { value } : { defaultValue })}
            onChange={(e) => {
              setFilled(Boolean(e.currentTarget.value));
              if (drafting) setDraft(e.currentTarget.value);
              else onChange?.(e.currentTarget.value);
            }}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (drafting && e.key === "Enter") commitDraft();
              if (drafting && e.key === "Escape" && draft !== null) {
                e.preventDefault();
                e.stopPropagation();
                setDraft(null);
                setFilled(Boolean(committed));
              }
              onKeyDown?.(e);
            }}
            onBlur={(e) => {
              if (drafting) commitDraft();
              onBlur?.(e);
            }}
          />
          {clearable && filled && !disabled && !rest.readOnly && (
            <IconButton
              icon={close}
              label={labels?.clear ?? "Clear"}
              variant="ghost"
              size={dense ? "xs" : "sm"}
              onClick={clear}
              className="cy-text-field-clear"
            />
          )}
          {secret && !disabled && (
            <IconButton
              icon={shown ? eyeOff : eye}
              label={shown ? (labels?.hide ?? "Hide") : (labels?.show ?? "Show")}
              aria-pressed={shown}
              variant="ghost"
              size={dense ? "xs" : "sm"}
              onClick={() => setShown(!shown)}
              className="cy-text-field-clear"
            />
          )}
          {iconEnd && <Icon icon={iconEnd} size={iconSize} className="cy-text-field-icon" />}
          {addonEnd}
        </div>
      )}
    </Field>
  );
});
