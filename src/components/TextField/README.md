# TextField

Single-line input with label, description, error, icons and an optional clear button (an `IconButton`).

```tsx
<TextField label="Email" type="email" name="email" required iconStart={mail} clearable />
<TextField label="Name" value={name} onChange={setName} error={nameError} />
```

| Prop                                                                                    | Default     | Notes                                                                                                                                                          |
| --------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label` / `description` / `error`                                                       | –           | Through `Field` (linked and announced)                                                                                                                         |
| `labelHidden`                                                                           | `false`     | Visually hides the label; it still names the control. Prefer visible labels                                                                                    |
| `aria-labelledby` / `aria-describedby`                                                  | –           | Named by other elements instead of the label (pair with `labelHidden`); your describing ids are read before the field's description and error, never replaced  |
| `layout` / `width`                                                                      | `stack` / – | `split` settings row and the control width, as on `Field`                                                                                                      |
| `value` / `defaultValue` / `onChange(value)`                                            | –           | Controlled or uncontrolled                                                                                                                                     |
| `commit`                                                                                | `input`     | `blur`: `onChange` fires on Enter or on leaving the field, only if the text changed; Escape puts the last value back (a value you apply, such as a CSS length) |
| `type`                                                                                  | `text`      | `text`, `email`, `url`, `tel`, `password`, `number`, `search`                                                                                                  |
| `size`                                                                                  | `md`        | `xs` · `sm` · `md` · `lg` (`xs`: 20px, dense chrome, still 24px to press)                                                                                      |
| `variant`                                                                               | `outline`   | `outline` · `soft`                                                                                                                                             |
| `iconStart` / `iconEnd`                                                                 | –           | Facet icons (RTL aware)                                                                                                                                        |
| `addonStart`                                                                            | –           | Controls inside the field's start, before the input (ColorField's swatch)                                                                                      |
| `addonEnd`                                                                              | –           | Controls inside the field's end, after the input (NumberField's steppers)                                                                                      |
| `boxRef`                                                                                | –           | The field's box, to anchor a list to the whole field (Combobox, TagInput)                                                                                      |
| `clearable`                                                                             | `false`     | Clear button while filled (not when disabled or read-only); `labels.clear` overrides "Clear"                                                                   |
| `monospace`                                                                             | `false`     | Types in the mono font (`--cy-font-mono`): keys, ids, hashes, tokens                                                                                           |
| `revealable`                                                                            | `false`     | With `type="password"`: a Show/Hide button for API keys, tokens and passwords (`labels.show`, `labels.hide`)                                                   |
| `required`, `disabled`, `readOnly`, `name`, `maxLength`, `autoComplete`, `inputMode`, … | –           | Native input attributes                                                                                                                                        |
| `className` / `style`                                                                   | –           | Layout only                                                                                                                                                    |

Works in native forms: `FormData`, `form.reset()` and `required` validation. `aria-required` without `required` draws the required marker and tells assistive technology, without the native check (for a field whose value is checked elsewhere, as Combobox's hidden value). With `type="search"` the browser's own search decorations are hidden (use `clearable`).

## Tokens

- `--cy-text-field-mono-font`: the font of a `monospace` field. Default `--cy-font-mono`.
- `--cy-text-field-padding-inline-xs`: Inline padding of an `xs` field. Default `--cy-space-4`.
- `--cy-text-field-height-xs`: Height of an `xs` field. Default `--cy-control-height-xs` (20px at comfortable scale).

- `--cy-text-field-{height-sm,height-md,height-lg,radius,padding-inline,bg,border,soft-bg,readonly-bg}` (`readonly-bg` is the fill of a read-only field)
- Border, background, radius and the read-only fill fall back to the shared field skin, `--cy-field-control-{border,bg,radius,sunken-bg}` (Field), which HotkeyField reads too.
- `--cy-text-field-numeric`: `font-variant-numeric` of the typed text (default `normal`); DateField, NumberField and TimeField set `tabular-nums` so digits line up.
