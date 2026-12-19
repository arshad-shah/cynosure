# FloatingPanel

A floating, non-modal window over a page: an inspector, a layers list, an extension's panel on someone else's site. Drag it by its title bar (mouse, pen or touch), resize it from any edge or corner, dock it to a side or the bottom, or do all of it from the keyboard. It never traps focus, sits in the browser's top layer (above every z-index, outside transformed ancestors), works from an extension's shadow root and writes nothing to the page. Where it is and where it is docked are yours to keep.

```tsx
import { FloatingPanel, IconButton } from "@arshad-shah/cynosure";

const [rect, setRect] = useState({ x: 24, y: 24, width: 360, height: 480 });
const [dock, setDock] = useState<FloatingPanelDock | null>(null);

<FloatingPanel
  title="Inspector"
  actions={<IconButton icon={close} label="Close" variant="ghost" size="sm" onClick={hide} />}
  rect={rect}
  onRectChange={setRect}
  onRectCommit={save}
  dockEdges={["left", "right", "bottom"]}
  dock={dock}
  onDockChange={setDock}
>
  …
</FloatingPanel>;
```

| Prop                                    | Default                   | Notes                                                                                                                                                             |
| --------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`                                 | –                         | The title bar's heading and the panel's accessible name                                                                                                           |
| `actions`                               | –                         | Buttons at the end of the title bar; a press on them never drags                                                                                                  |
| `open`                                  | `true`                    | Hidden, it keeps its place for next time                                                                                                                          |
| `rect` / `defaultRect`                  | 360 × 420, top end corner | `{ x, y, width, height }` in viewport pixels (`x` is the left side, in any direction)                                                                             |
| `onRectChange`                          | –                         | Every change while dragging or holding a key (a preview); docked, the size it keeps for floating again                                                            |
| `onRectCommit`                          | –                         | The end of one move or resize (pointer up, key up, or the window shrinking around it): save it here                                                               |
| `minSize` / `maxSize`                   | 240 × 160 / –             | `{ width, height }`                                                                                                                                               |
| `resizable`                             | `true`                    | The resize edges and the corner button                                                                                                                            |
| `fitContent`                            | `false`                   | Floating, as tall as the content up to the rect's height (the body scrolls past it, and is a column so content can keep its own footer); resizing sets that limit |
| `dockEdges`                             | `[]`                      | `left` · `right` · `bottom`: edges a dragged panel snaps to within 24px of                                                                                        |
| `dock` / `defaultDock` / `onDockChange` | `null`                    | The edge it is docked to, or `null` to float                                                                                                                      |
| `layer`                                 | `top`                     | `top`: the browser's top layer. `page`: a fixed element ordered by `--cy-floating-panel-z-index`                                                                  |
| `step` / `largeStep`                    | 10 / 50                   | Pixels an arrow moves or resizes by; Shift for `largeStep`                                                                                                        |
| `labels`                                | –                         | `move`, `resize`, `moved(rect)`, `resized(rect)`, `docked(edge)`, `undocked`                                                                                      |
| `className` / `style`                   | –                         | Layout only                                                                                                                                                       |

## Behaviour

- **Pointer, pen and touch** (through detent): the title bar moves it after 3px of travel, so its buttons still click. Each edge and corner resizes it from the first pixel; the opposite side stays put. Escape during a drag puts it back.
- **Keyboard:** the grip at the start of the title bar is a button: arrows move the panel by `step` (Shift: `largeStep`). The corner button resizes it (its bottom end corner: Left grows it in right-to-left pages). A held key previews; letting go commits once and announces "Moved to x, y" or "Resized to w by h"; Escape before letting go puts it back.
- **Docking:** dragged within 24px of a dockable edge, the panel marks the side that will dock and docks on release; pushing against a dockable edge with the arrows docks it too. Docked, it fills that side's height (or the bottom's width), keeps its own width (or height), and resizes only from its inner edge. Dragging the title bar, or an arrow away from the edge, floats it again at its floating size. Each change is announced.
- **Kept inside:** never outside the viewport or smaller than `minSize`; when the window shrinks around it, it is brought back and `onRectCommit` reports where.
- **Non-modal:** a `dialog` named by its title, without `aria-modal`; opening it takes no focus and the page stays usable. Escape is yours (to close it, wire it to `open`).

## Tokens

- `--cy-floating-panel-background`: panel fill (`--cy-color-surface-raised`)
- `--cy-floating-panel-radius`: corner radius when floating (`--cy-radius-lg`)
- `--cy-floating-panel-shadow`: shadow when floating (`--cy-shadow-lg`)
- `--cy-floating-panel-snap-color`: the mark on the side about to dock (`--cy-color-accent`)
- `--cy-floating-panel-z-index`: stacking with `layer="page"` (`--cy-z-dropdown`)

## Touch

Every resize strip and corner is at least 24px across (44px on coarse pointers), mostly outside the border so it never covers the title bar's buttons. The title bar has `touch-action: none`, so a finger drags it at once.
