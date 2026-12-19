# NumberField

A number input: type it in your own format ("1.234,5" in German, "€1,234.50" as a price), or step it with the arrow keys, Page Up/Down, Home/End or the − and + buttons. An APG spinbutton built on TextField; forms get the plain number.

```tsx
import { NumberField } from "@arshad-shah/cynosure";

<NumberField label="Seats" name="seats" defaultValue={5} min={1} max={50} />
<NumberField label="Price" value={price} onChange={setPrice} step={0.01}
  formatOptions={{ style: "currency", currency: "EUR" }} />;
```

| Prop                                                          | Default      | Notes                                                                                                                                                                                     |
| ------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout` / `width`                                            | `stack` / –  | `split` settings row and the control width, as on `Field`                                                                                                                                 |
| `id` / `aria-labelledby` / `aria-describedby`                 | –            | The input's id; named by other elements instead of the label (pair with `labelHidden`); your describing ids come before its own                                                           |
| `value` / `defaultValue`                                      | – / `null`   | A number, or `null` for empty                                                                                                                                                             |
| `onChange`                                                    | –            | Called when a value is committed: a step, Enter, or leaving the field                                                                                                                     |
| `onCommit`                                                    | –            | Called once a value is settled: a step, Enter or leaving the field with a new number, the release of a scrub                                                                              |
| `commit`                                                      | `"blur"`     | `"input"`: also applied as it is typed, whenever the text reads as a number within `min` and `max`, and as `null` when emptied unless `required` (text left as typed until Enter or blur) |
| `min` / `max`                                                 | –            | Typed and stepped values are clamped; Home/End jump to them                                                                                                                               |
| `step` / `largeStep`                                          | `1` / 10×    | Arrows and steppers / Page Up and Down; stepped values snap to `step` counted from `min`                                                                                                  |
| `locale` / `formatOptions`                                    | browser / –  | How numbers are read and written (`Intl.NumberFormat`: currency, percent, units, digits)                                                                                                  |
| `unit`                                                        | –            | Text after the number ("px", "ms") for units `formatOptions` cannot write; read with the value ("12 px"); may be typed after the number ("12px")                                          |
| `units` / `defaultUnit` / `onUnitChange`                      | first unit   | Units to choose from ("px", "rem", "%"): a compact list after the number, and a unit typed after it ("1.5rem") switches to it; `unit` is then the chosen one (controlled)                 |
| `keywords` / `keyword` / `defaultKeyword` / `onKeywordChange` | – / `null`   | Words allowed instead of a number ("auto", "none"): shown and read as themselves; the number stays underneath, and a step or a typed number leaves the keyword                            |
| `hideSteppers`                                                | `false`      | Hide − and + (the keyboard still steps)                                                                                                                                                   |
| `decrementIcon` / `incrementIcon`                             | minus / plus | Facet icons for the steppers                                                                                                                                                              |
| `steppersFocusable`                                           | `false`      | Steppers become Tab stops (their names show as tooltips on focus); a press keeps focus on the stepper                                                                                     |
| `name`, `form`, `required`, `disabled`, `readOnly`            | –            | Forms receive the plain number ("1234.5"), not the formatted text                                                                                                                         |
| `labels`                                                      | –            | `decrement` ("Decrease"), `increment` ("Increase"), `unit` ("Unit")                                                                                                                       |

Also takes TextField's `label`, `labelHidden`, `description`, `error`, `placeholder`, `size` and `variant`. `parseNumber(text, locale, options)` is exported for reading numbers elsewhere; it reads whatever `Intl.NumberFormat` writes for that locale and options (other digits such as Arabic-Indic, currency, percent and unit text, accounting brackets). It also reads any script's decimal digits (full-width `４２` is 42), and returns `null` for text with any other character (`1e5`, `12abc3`).

- `role="spinbutton"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and the formatted value as `aria-valuetext`.
- Typing commits on Enter or leaving the field (with `commit="input"`, also as it is typed, once the text reads as a number in range, and `null` once emptied unless `required`); unreadable text goes back to the last value; an empty field is `null`.
- Percent values are typed as people say them (20 means 20%) and stored as fractions (0.2).
- The steppers are not tab stops unless `steppersFocusable`; their hit areas are at least 24px, 44px on touch screens. A focusable stepper that reaches its limit hands focus to the input.

- `addonStart`: inside the box, before the number: an axis letter ("X", "T") or an `Icon` saying which value this is, for rows with no room for labels. Decorative; the label still names the field.
- `scrub`: drag the label sideways to change the value, as design tools do: one `step` every 4 pixels, Shift for ten; Escape mid-drag puts it back. A vertical swipe still scrolls on touch screens. With `labelHidden` the box itself is the handle, `addonStart` included (a press that does not travel still places the caret); a ref (`scrub={nameRef}`) makes another element the handle, such as a property name beside the field. Each move is an `onChange`; the release is one `onCommit`.

## Tokens

Uses TextField's tokens (`--cy-text-field-*`), and:

- `--cy-number-field-unit-color`: colour of the `unit` text. Default `--cy-color-muted`.
- `--cy-number-field-start-color`: colour of the `addonStart` letter or icon. Default `--cy-color-muted`.
- `--cy-number-field-start-font-size`: text size of the `addonStart` letter. Default `--cy-font-size-xs`.
