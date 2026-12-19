# ColorField

A colour input. Type any CSS colour (a hex code, `rgb()`, `hsl()`, `oklch()` or a name), or pick one: a saturation and brightness area, a hue slider, an optional opacity slider, and the screen eyedropper where the browser has one.

```tsx
<ColorField label="Accent" defaultValue="rgb(51 102 255)" onChange={setAccent} />
<ColorField label="Overlay" alpha format="rgb" name="overlay" />
<ColorField label="Base colour" inline alpha value={base} onChange={setBase} />   // the picker on the page
```

| Prop                                           | Default     | Notes                                                                            |
| ---------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `layout` / `width`                             | `stack` / – | `split` settings row and the control width, as on `Field`                        |
| `label`, `labelHidden`, `description`, `error` | –           | As TextField                                                                     |
| `value` / `defaultValue` / `onChange`          | `black`     | Any CSS colour in; `onChange` reports it in `format`, every step of a drag too   |
| `onCommit`                                     | –           | Once a change settles: a drag let go, a key, a swatch, typed text on Enter       |
| `format`                                       | `hex`       | `hex` (six digits, eight with opacity) · `rgb` · `hsl` · `oklch`                 |
| `verbatim`                                     | `false`     | Show a controlled `value` as written (`rgb(255,0,0)`) until the colour changes   |
| `alpha`                                        | `false`     | Adds the opacity slider and keeps opacity in the value                           |
| `swatches`                                     | –           | Colours offered in the picker (CSS colours or `{ value, label }`); see below     |
| `size`                                         | `md`        | `sm` · `md` · `lg`                                                               |
| `inline`                                       | `false`     | The picker (area, hue, opacity, swatches) on the page above the text, full width |
| `children`                                     | –           | More of the picker after the swatches (another group, a note); see below         |
| `name`, `required`, `disabled`                 | –           | Native form behaviour through a hidden value                                     |
| `labels`                                       | –           | `pick`, `area`, `hue`, `alpha`, `eyedropper`, `swatches` ("Swatches"), `invalid` |
| `className` / `style`                          | –           | Layout only                                                                      |
- Typed text is read on Enter or when leaving the field (Enter while an input method is composing does not commit); text that is not a colour shows `labels.invalid` and changes nothing.
- While the text is not a colour, the input is invalid (its validity message is `labels.invalid`), so a form around it will not submit: it would send the last good colour. A form reset clears the text and the error.
- The area is a keyboard slider: Left/Right for saturation, Up/Down for brightness, Shift for steps of ten.
- `onChange` follows a drag in the area or on a slider step by step (a live preview); `onCommit` fires once when it is let go, and only if the colour ended somewhere new, so an editor can keep one undo step per change. Escape during a drag commits nothing.
- The eyedropper button appears only where `EyeDropper` exists (Chromium today).
- `inline` shows the picker on the page, above the text and as wide as the field, for a page whose job is picking a colour: no swatch button and no popover (the swatch stays as a sample). It is a group named by `labels.pick`; with `disabled` its area and sliders are disabled too.
- `readColor(text)` is exported: it reads any CSS colour (alpha included) into sRGB.

Pass `swatches` (any CSS colours, or `{ value, label }`) to offer brand, preset or recent colours in the picker as a [ColorSwatches](../ColorSwatches/README.md) group; keep recent colours yourself.

Anything more the picker should hold goes in `children`, after the swatches: a second swatch group with its own name (a tonal ramp, the colours on a page), or a note. It drives the field through `value`, so control the field.

## Tokens

- `--cy-color-field-picker-width`: width of the picker popover (default 216px)
- `--cy-color-field-swatch-size`: size of the swatch beside the text (default 18px)
- `--cy-color-field-area-height`: height of the saturation and brightness area (default 160px)

The field uses TextField's tokens.
