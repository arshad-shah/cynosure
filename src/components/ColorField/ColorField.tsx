import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useDraft } from "../../foundations/draft.js";
import { useDrag } from "../../foundations/drag.js";
import { HiddenValue } from "../../foundations/HiddenValue/HiddenValue.js";
import { isComposing, stepKey } from "../../foundations/keys.js";
import { clamp } from "../../foundations/math.js";
import { readColor } from "../../foundations/read-color.js";
import { droplet } from "../../icons/droplet.js";
import { type Rgb, rgbToOklch, toHex } from "../../tokens/color.js";
import { type ColorSwatch, ColorSwatches } from "../ColorSwatches/ColorSwatches.js";

export { readColor };

import type { Size } from "../../tokens/schema.js";
import { Button } from "../Button/Button.js";
import type { FieldLayoutProps } from "../Field/Field.js";
import { IconButton } from "../IconButton/IconButton.js";
import { Popover } from "../Popover/Popover.js";
import { Slider } from "../Slider/Slider.js";
import { TextField } from "../TextField/TextField.js";

export interface ColorFieldTokens {
  pickerWidth: string;
  swatchSize: string;
  areaHeight: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    colorField: ColorFieldTokens;
  }
}

export interface ColorFieldLabels {
  /** Name of the swatch button and the picker panel. */
  pick: string;
  area: string;
  hue: string;
  alpha: string;
  eyedropper: string;
  /** Name of the swatch group in the picker. Default: "Swatches". */
  swatches: string;
  /** Error when the typed text is not a colour. */
  invalid: string;
}

export interface ColorFieldProps extends FieldLayoutProps {
  /** The field's label. */
  label: ReactNode;
  /** Visually hide the label (it still names the control). Prefer visible labels. */
  labelHidden?: boolean;
  /** Help text shown below the control and read with it. */
  description?: ReactNode;
  /** Your own error; it replaces the field's own messages. */
  error?: ReactNode;
  /** Any CSS colour; reported back in `format`. */
  value?: string;
  /** The starting colour when uncontrolled, any CSS colour. Default "black". */
  defaultValue?: string;
  /** Called when the colour changes (typed, picked or chosen from a swatch), with the colour written in `format`. */
  onChange?: (value: string) => void;
  /**
   * Called once a change settles, with the colour in `format`: when a drag in the area or on a slider is let go, on a
   * key in the area, a swatch, the eyedropper, or typed text on Enter or blur. `onChange` still reports every step of a
   * drag, so it can preview while this one keeps the history (an undo step, a save).
   */
  onCommit?: (value: string) => void;
  /** How values are written: six-digit hex, `rgb(51 102 255)`, `hsl(225 100% 60%)` or `oklch(55% 0.21 264)`. */
  format?: "hex" | "rgb" | "hsl" | "oklch";
  /**
   * Show a controlled `value` exactly as it is written (`rgb(255,0,0)`, `#F00`) instead of rewriting it in `format`,
   * until the colour changes: for an editor of someone else's CSS, where the author's text is theirs. Default false.
   */
  verbatim?: boolean;
  /** Let people set opacity (adds an opacity slider and alpha to the value). */
  alpha?: boolean;
  /** Colours offered in the picker: brand colours, presets, or recent colours you keep. */
  swatches?: (ColorSwatch | string)[] | undefined;
  /** Name the colour is submitted under in a form, written in `format`. */
  name?: string;
  /** Marks the field as required and makes its input required in a form. */
  required?: boolean;
  /** Turns off the input and the picker; the colour is not submitted with a form. */
  disabled?: boolean;
  /** Size of the field. Default "md". */
  size?: Size;
  /**
   * Show the picker (area, hue, opacity, swatches) on the page above the text, not behind the swatch button: for a
   * page whose job is picking a colour. It fills the field's width. Default false.
   */
  inline?: boolean;
  /**
   * More of the picker, after the swatches: a second swatch group, a note. It drives the field through `value`, so
   * the field must be controlled for a control here to change the colour.
   */
  children?: ReactNode;
  /** Replace the built-in English text: the picker's controls and the error for text that is not a colour. */
  labels?: Partial<ColorFieldLabels>;
  /** Added to the root element, for layout. */
  className?: string;
  /** Layout only. */
  style?: CSSProperties;
}

const DEFAULT_LABELS: ColorFieldLabels = {
  pick: "Choose colour",
  area: "Saturation and brightness",
  hue: "Hue",
  alpha: "Opacity",
  eyedropper: "Pick a colour from the screen",
  swatches: "Swatches",
  invalid: "Enter a colour such as rgb(51 102 255), a hex code or a colour name.",
};

interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

const round = (n: number, digits = 0) => Number(n.toFixed(digits));

function rgbToHsv([r, g, b]: Rgb, hue = 0): Omit<Hsva, "a"> {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = hue;
  if (d) {
    if (max === r) h = 60 * (((g - b) / d + 6) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h, s: max ? d / max : 0, v: max };
}
function hsvToRgb({ h, s, v }: Hsva): Rgb {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}

function write(c: Hsva, format: ColorFieldProps["format"], withAlpha: boolean): string {
  const rgb = hsvToRgb(c);
  const a = withAlpha ? round(c.a, 2) : 1;
  if (format === "rgb") {
    const [r, g, b] = rgb.map((n) => Math.round(n * 255));
    return a < 1 ? `rgb(${r} ${g} ${b} / ${a})` : `rgb(${r} ${g} ${b})`;
  }
  if (format === "hsl") {
    const [r, g, b] = rgb;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const body = `${round(d === 0 ? 0 : c.h % 360)} ${round(sat * 100)}% ${round(l * 100)}%`;
    return a < 1 ? `hsl(${body} / ${a})` : `hsl(${body})`;
  }
  if (format === "oklch") {
    const [L, C, H] = rgbToOklch(rgb);
    const body = `${round(L * 100, 1)}% ${round(C, 3)} ${round(C < 0.0005 ? 0 : H, 1)}`;
    return a < 1 ? `oklch(${body} / ${a})` : `oklch(${body})`;
  }
  const hex = toHex(rgb);
  return a < 1
    ? `${hex}${Math.round(a * 255)
        .toString(16)
        .padStart(2, "0")}`
    : hex;
}

const fromText = (text: string, hue = 0): Hsva | null => {
  const read = readColor(text);
  return read ? { ...rgbToHsv(read.rgb, hue), a: read.a } : null;
};

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

/** A colour input: type any CSS colour, or pick one with a saturation area, hue and opacity sliders, or the screen. */
export function ColorField({
  label,
  labelHidden,
  layout,
  width,
  description,
  error,
  value,
  defaultValue = "black",
  onChange,
  onCommit,
  format = "hex",
  verbatim = false,
  alpha = false,
  swatches,
  name,
  required,
  disabled,
  size = "md",
  inline = false,
  children,
  labels,
  className,
  style,
}: ColorFieldProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  // The full HSV colour is kept even when controlled: black or grey written as text has no saturation or hue, so the
  // picker would lose them. `value` is read afresh only when it is a different colour from the one kept here.
  const [inner, setInner] = useState(() => fromText(value ?? defaultValue) ?? { h: 0, s: 0, v: 0, a: 1 });
  const external = value === undefined ? null : fromText(value, inner.h);
  const color = external && write(external, "rgb", true) !== write(inner, "rgb", true) ? external : inner;
  const written = write(color, format, alpha);
  // With `verbatim`, the controlled text stands for as long as it is the colour shown.
  const current =
    verbatim && value !== undefined && external && write(external, "rgb", true) === write(color, "rgb", true)
      ? value
      : written;
  const input = useRef<HTMLInputElement>(null);
  // A form will not submit while the text is not a colour (the value it would submit is the last good one).
  const { draft, setDraft, problem, setProblem, settle } = useDraft(input, (typed) =>
    fromText(typed, color.h) ? null : text.invalid,
  );
  const area = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<Hsva | null>(null);
  const [dropper, setDropper] = useState(false);
  useEffect(() => setDropper(typeof window !== "undefined" && "EyeDropper" in window), []);

  // The colour last committed: a gesture (a drag in the area or on a slider) previews through onChange and commits
  // once, when it ends, and only if it ended somewhere new. Outside a gesture it follows the value.
  const committed = useRef(written);
  const gesture = useRef(false);
  if (!gesture.current) committed.current = written;
  const finish = (out: string) => {
    gesture.current = false;
    if (out !== committed.current) onCommit?.(out);
    committed.current = out;
  };
  const set = (next: Hsva, final = true) => {
    const out = write(next, format, alpha);
    setInner(next);
    settle();
    if (out !== written) onChange?.(out);
    if (final) finish(out);
    else gesture.current = true;
  };
  const commit = () => {
    if (draft === null) return;
    const next = fromText(draft, color.h);
    if (next) set(alpha ? next : { ...next, a: 1 });
    else setProblem(text.invalid);
  };

  const fromPoint = (point: { x: number; y: number }) => {
    const box = (area.current as HTMLDivElement).getBoundingClientRect();
    const next = {
      ...color,
      s: clamp((point.x - box.left) / box.width),
      v: 1 - clamp((point.y - box.top) / box.height),
    };
    set(next, false);
    return next;
  };
  const last = useRef<Hsva | null>(null);
  // Dragging in the area through detent; Escape puts the colour back.
  useDrag(area, {
    onStart: ({ point }) => {
      if (disabled) return false;
      dragFrom.current = color;
      area.current?.focus();
      last.current = fromPoint(point);
    },
    onMove: ({ point }) => {
      last.current = fromPoint(point);
    },
    onEnd: (_, cancelled) => {
      if (cancelled) set(dragFrom.current as Hsva);
      else finish(write(last.current ?? color, format, alpha));
    },
  });
  const onAreaKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    // Saturation along x, brightness along y; Shift for bigger steps.
    const axis = { min: 0, max: 1, step: 0.01, arrowsOnly: true };
    const s = stepKey(event, { ...axis, value: color.s, axis: "x" });
    const v = stepKey(event, { ...axis, value: color.v, axis: "y" });
    if (s === undefined && v === undefined) return;
    event.preventDefault();
    set({ ...color, s: s ?? color.s, v: v ?? color.v });
  };
  const pickFromScreen = async () => {
    try {
      const picked = await new (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper().open();
      const next = fromText(picked.sRGBHex, color.h);
      if (next) set({ ...next, a: color.a });
    } catch {
      // Cancelled (Escape) or refused: nothing to do.
    }
  };

  const swatch = `rgb(${hsvToRgb(color)
    .map((n) => Math.round(n * 255))
    .join(" ")} / ${alpha ? color.a : 1})`;
  const pct = (n: number) => Math.round(n * 100);

  const sample = (
    <span className="cy-color-field-swatch cy-reset" style={{ "--_c": swatch } as CSSProperties} />
  );
  const picker = (
    <div
      className="cy-color-field-picker cy-reset"
      data-inline={inline ? "" : undefined}
      {...(inline && { role: "group", "aria-label": text.pick })}
    >
      <div
        ref={area}
        role="slider"
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        aria-label={text.area}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct(color.s)}
        aria-valuetext={`${text.area}: ${pct(color.s)}%, ${pct(color.v)}%`}
        className="cy-color-field-area cy-reset"
        style={
          {
            "--_hue": `hsl(${round(color.h)} 100% 50%)`,
            "--_x": `${color.s * 100}%`,
            "--_y": `${(1 - color.v) * 100}%`,
          } as CSSProperties
        }
        onKeyDown={onAreaKey}
      >
        <span className="cy-color-field-area-thumb cy-reset" />
      </div>
      {/* Hue and opacity tracks are drawn with the colours they choose (Slider's trackContent: no fill). */}
      <Slider
        label={text.hue}
        labelHidden
        min={0}
        max={360}
        value={round(color.h)}
        disabled={disabled === true}
        onChange={(h) => set({ ...color, h: h as number }, false)}
        onCommit={(h) => finish(write({ ...color, h: h as number }, format, alpha))}
        className="cy-color-field-hue"
        trackContent={<span className="cy-color-field-strip cy-reset" data-strip="hue" />}
      />
      {alpha && (
        <Slider
          label={text.alpha}
          labelHidden
          min={0}
          max={100}
          value={pct(color.a)}
          disabled={disabled === true}
          labels={{ value: (v) => `${v}%` }}
          onChange={(a) => set({ ...color, a: (a as number) / 100 }, false)}
          onCommit={(a) => finish(write({ ...color, a: (a as number) / 100 }, format, alpha))}
          className="cy-color-field-alpha"
          trackContent={
            <span
              className="cy-color-field-strip cy-reset"
              data-strip="alpha"
              style={
                {
                  "--_c": `rgb(${hsvToRgb(color)
                    .map((n) => Math.round(n * 255))
                    .join(" ")})`,
                } as CSSProperties
              }
            />
          }
        />
      )}
      {swatches && swatches.length > 0 && (
        <ColorSwatches
          label={text.swatches}
          swatches={swatches}
          size="sm"
          value={current}
          disabled={disabled === true}
          onChange={(v) => {
            const next = fromText(v);
            if (next) set(next);
          }}
        />
      )}
      {children}
    </div>
  );
  const trigger = inline ? (
    sample
  ) : (
    <Popover
      label={text.pick}
      size="sm"
      placement="bottom"
      trigger={(props) => (
        <Button
          {...props}
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={text.pick}
          className="cy-color-field-trigger"
        >
          {sample}
        </Button>
      )}
    >
      {picker}
    </Popover>
  );

  const field = (
    <TextField
      ref={input}
      label={label}
      labelHidden={labelHidden}
      layout={layout}
      width={width}
      description={description}
      error={error ?? problem ?? undefined}
      required={required}
      disabled={disabled}
      size={size}
      {...(!inline && {
        className: className ? `cy-color-field ${className}` : "cy-color-field",
        ...(style ? { style } : {}),
      })}
      autoComplete="off"
      spellCheck={false}
      value={draft ?? current}
      onChange={(next) => {
        setDraft(next);
        setProblem(null);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        // An input method's Enter is its own.
        if (e.key === "Enter" && !isComposing(e)) commit();
      }}
      addonStart={trigger}
      addonEnd={
        <>
          {dropper && !disabled && (
            <IconButton
              icon={droplet}
              label={text.eyedropper}
              variant="ghost"
              size="sm"
              onClick={pickFromScreen}
            />
          )}
          <HiddenValue
            name={name}
            value={current}
            disabled={disabled}
            onReset={() => {
              setInner(fromText(defaultValue) ?? inner);
              settle();
            }}
          />
        </>
      }
    />
  );
  if (!inline) return field;
  return (
    <div
      className={className ? `cy-color-field ${className}` : "cy-color-field"}
      data-inline=""
      {...(style ? { style } : {})}
    >
      {picker}
      {field}
    </div>
  );
}
