# XYPad

Moves one or more points in two dimensions at once: an offset, a position, a curve's control points. Each point is a focusable `role="slider"` (`aria-roledescription` "2D slider") moved by dragging or the arrow keys; a press on the pad takes the nearest point there, a drag follows, Escape puts it back.

```tsx
import { XYPad } from "@arshad-shah/cynosure";

<XYPad
  label="Shadow offset"
  value={[offset]}
  onChange={([next]) => preview(next)}
  onCommit={([next]) => save(next)}
  xMin={-50}
  xMax={50}
  yMin={-50}
  yMax={50}
  step={1}
  yDirection="down"
  crosshair={{ x: 0, y: 0 }}
/>;
```

| Prop                              | Default                 | Notes                                                                          |
| --------------------------------- | ----------------------- | ------------------------------------------------------------------------------ |
| `label`                           | –                       | Required; the group's accessible name                                          |
| `value` / `defaultValue`          | one point at the middle | `{ x, y }[]`, in the pad's units                                               |
| `onChange`                        | –                       | Every drag frame and arrow key                                                 |
| `onCommit`                        | –                       | When a drag is let go or a key released; not after Escape                      |
| `xMin` / `xMax` / `yMin` / `yMax` | `0` / `1` / `0` / `1`   | The edges' values                                                              |
| `step` / `bigStep`                | 1% of x / ten steps     | Arrow and Shift+arrow                                                          |
| `yDirection`                      | `up`                    | `up`: larger y higher (charts, curves); `down`: screen axes (offsets)          |
| `crosshair`                       | –                       | Hairlines through one value                                                    |
| `pointIcon`                       | –                       | A Facet icon in each point                                                     |
| `pointLabel` / `valueText`        | "Point n" / "x, y"      | Accessible name and value of each point                                        |
| `disabled`                        | `false`                 | No focus, no press                                                             |
| `labels`                          | English                 | `point`, `roleDescription`                                                     |
| `children`                        | –                       | Drawn across the pad under the points (an `svg` fills it); never takes a press |
| `className` / `style`             | –                       | Layout only                                                                    |

Touch: the pad owns the gesture (`touch-action: none`); hit areas are 24px, 44px on coarse pointers. x runs left to right in every writing direction, as a colour area does.

## Tokens

- `--cy-xy-pad-height`: The pad's height; its width is the width it is given
- `--cy-xy-pad-background`: The ground under the points
- `--cy-xy-pad-border`: The pad's edge colour
- `--cy-xy-pad-radius`: The pad's corner radius
- `--cy-xy-pad-crosshair`: The hairlines crosshair draws
- `--cy-xy-pad-point-size`: A point's diameter
- `--cy-xy-pad-point-background`: A point's fill
- `--cy-xy-pad-point-border`: A point's ring
- `--cy-xy-pad-point-ink`: The icon in a point (pointIcon)
