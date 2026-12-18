# VirtualList

A long list (thousands of rows) that renders only the rows in view: logs, file lists, search results, history. An APG listbox with one tab stop, single or multiple selection, and an action on Enter or double-click.

```tsx
import { VirtualList } from "@arshad-shah/cynosure";

<VirtualList
  label="Files"
  items={files}
  getKey={(file) => file.id}
  renderItem={(file) => file.name}
  selectionMode="multiple"
  selected={chosen}
  onSelectionChange={setChosen}
  onAction={(file) => open(file)}
/>;
```

| Prop                                  | Default  | Notes                                                                                                                           |
| ------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `label`                               | –        | Accessible name                                                                                                                 |
| `items`, `getKey`, `renderItem`       | –        | `renderItem(item, { index, selected, disabled })`; `getKey` may be inline (rows are keyed again only when `items` changes)      |
| `wrap`                                | `false`  | Rows wrap and take the height they need; each is measured as it renders and again when it grows or shrinks (a row that expands) |
| `onRangeChange`                       | –        | `(start, end)`: the rows in view (end exclusive) when they change, to fetch rows by position                                    |
| `follow`                              | `false`  | Stays at the end as rows arrive, while scrolled there (logs, feeds)                                                             |
| `onAtBottomChange`                    | –        | `false` when the view leaves the end, `true` when it is back. Starts `true`                                                     |
| `overlay`                             | –        | Pinned at the bottom centre over the list, outside the listbox; does not scroll                                                 |
| `isHeader`                            | –        | Section headings: not focusable or selectable; the current one is pinned                                                        |
| `handle`                              | –        | A ref to `{ scrollToIndex(index, { align }?), scrollToEnd() }`                                                                  |
| `selectionMode`                       | `single` | `none` (a list to act on) · `single` · `multiple`                                                                               |
| `selected` / `onSelectionChange`      | –        | Controlled; `defaultSelected` when uncontrolled                                                                                 |
| `selectedKeys`, `defaultSelectedKeys` | –        | Deprecated aliases of `selected` and `defaultSelected`                                                                          |
| `onAction`                            | –        | Enter, a double-click, or a click when `selectionMode` is `none`                                                                |
| `onMove`                              | –        | `(keys, to)`: rows moved and where the first lands; `moveItems` applies it                                                      |
| `labels`                              | –        | `{ moved(count, position, total) }`: "Moved 3 rows to position 5 of 120"                                                        |
| `isDisabled`                          | –        | Disabled rows are skipped by the keys and cannot be chosen                                                                      |
| `getText`                             | –        | A row's text for type-ahead: typing letters focuses the next usable row starting with them (none without it)                    |
| `empty`                               | –        | Shown when there are no items                                                                                                   |
| `size`                                | `md`     | `sm` · `md`                                                                                                                     |
| `className` / `style`                 | –        | Layout only (`style={{ blockSize: … }}` sets the height)                                                                        |
- Keys: arrows move, Page Up/Down move a screenful, Home and End jump, letters jump to a row starting with them (with `getText`), Space chooses, Enter acts (or chooses). With `multiple`, Shift+arrows extend and Ctrl/Cmd+A chooses all.
- With `onMove`, Alt+Up/Down moves the selection (or the focused row) one place, and a mouse or pen drags it; a line shows where it will land, the list scrolls near its edges, and Escape cancels. Chosen rows move together and close up. A finger scrolls the list as usual. Moves are announced.
- The focused row is always rendered, so focus survives scrolling it far out of view; each row carries `aria-posinset` and `aria-setsize`.
- Row height comes from CSS (the `rowHeight` token, and 44px on touch screens) and is measured, never passed in. With `wrap`, every row is measured, and rows not yet seen are guessed at one line, so the scrollbar settles as you scroll.
- `follow` is for logs: while the list is scrolled to its end, new rows keep it there; scroll up to read and it stays put until you return (or call `scrollToEnd`). The list stays a listbox rather than `role="log"`, which would read every new line aloud; announce what matters with your own status message.
- `onRangeChange(start, end)` reports the rows in view whenever they change (mount, scroll, resize), never twice for the same rows: fetch rows held in a worker or on a server by position and render a placeholder until they arrive.
- A row that expands (details shown under its line) needs `wrap`: its height is measured again whenever it changes, and the rows after it move.
- `onAtBottomChange` and `overlay` make a "3 new" pill: count what arrives while `atBottom` is false, show it in `overlay`, and call `handle.scrollToEnd()` from it. Following is shared with ScrollArea (`useFollow` in `src/foundations/use-follow.ts`). The list always sits in an [OverlayFrame](../OverlayFrame/README.md) as wide as its parent, so the overlay can come and go without remounting the list.
- `isHeader` rows are not options: they are read as text between the options, in reading order, and leave the options' `aria-posinset` and `aria-setsize` (which count only the options); the keys step over them. A copy of the current heading is pinned at the top (hidden from screen readers, which already have the real one).

## Tokens

- `--cy-virtual-list-height`, `--cy-virtual-list-row-height`, `--cy-virtual-list-selected-background`
- The overlay is placed by OverlayFrame: `--cy-overlay-frame-offset` (space between the bottom edge and the overlay, default `--cy-space-4`) and `--cy-overlay-frame-layer`, set on an element around the list
