import { useRef } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../.storybook/preview";
import { Button } from "../components/Button/Button.js";
import { CommandPalette } from "../components/CommandPalette/CommandPalette.js";
import { Dialog } from "../components/Dialog/Dialog.js";
import { FloatingPanel } from "../components/FloatingPanel/FloatingPanel.js";
import { Menu } from "../components/Menu/Menu.js";
import { Popover } from "../components/Popover/Popover.js";
import { Select } from "../components/Select/Select.js";
import { Sheet } from "../components/Sheet/Sheet.js";

/**
 * Surfaces drawn in the top layer, inside a host that does not take the pointer.
 *
 * A browser extension mounts its UI in a page-wide host marked `pointer-events: none`, so the page underneath stays
 * clickable. `pointer-events` is inherited through the DOM, not the layer: a dialog or popover opened from inside that
 * host inherits `none` and every click goes straight through it to the page. Each of these surfaces takes the pointer
 * back on its own root. (HoverCard and Tooltip are passive by design and stay click-through.)
 */
const meta = preview.meta({ title: "Contracts/Top layer in a click-through host" });

const clickThrough = { pointerEvents: "none" as const };
const takesPointer = (node: Element | null) =>
  expect(node && getComputedStyle(node).pointerEvents).toBe("auto");

export const DialogsTakeThePointerBack = meta.story({
  render: () => {
    const Demo = () => {
      const ran = useRef(0);
      return (
        <div style={clickThrough}>
          <Dialog open onOpenChange={() => {}} title="Settings">
            <Button
              onClick={(event) => {
                ran.current += 1;
                (event.currentTarget as HTMLElement).dataset.pressed = String(ran.current);
              }}
            >
              Press me
            </Button>
          </Dialog>
        </div>
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const dialog = await page.findByRole("dialog", { name: "Settings" });
    takesPointer(dialog);
    const button = within(dialog).getByRole("button", { name: "Press me" });
    await userEvent.click(button);
    await expect(button.dataset.pressed).toBe("1");
  },
});

export const SheetsAndPalettesTakeThePointerBack = meta.story({
  render: () => (
    <div style={clickThrough}>
      <Sheet open onOpenChange={() => {}} title="Filters">
        <p>Body</p>
      </Sheet>
      <CommandPalette
        open
        onOpenChange={() => {}}
        shortcut={false}
        commands={[{ id: "a", label: "Run" }]}
        onRun={() => {}}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const body = canvasElement.ownerDocument.body;
    await waitFor(() => expect(body.querySelector(".cy-sheet")).not.toBeNull());
    takesPointer(body.querySelector(".cy-sheet"));
    takesPointer(body.querySelector(".cy-command-palette"));
  },
});

export const PopoversMenusAndListsTakeThePointerBack = meta.story({
  render: () => (
    <div style={clickThrough}>
      <Popover label="Filters" defaultOpen trigger={(props) => <Button {...props}>Filters</Button>}>
        <p>Inside</p>
      </Popover>
      <Menu
        label="Actions"
        defaultOpen
        items={[{ value: "copy", label: "Copy" }]}
        onSelect={() => {}}
        trigger={(props) => <Button {...props}>Actions</Button>}
      />
      <Select label="Fruit" options={[{ value: "a", label: "Apple" }]} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const body = canvasElement.ownerDocument.body;
    await waitFor(() => expect(body.querySelector(".cy-popover")).not.toBeNull());
    takesPointer(body.querySelector(".cy-popover"));
    takesPointer(body.querySelector(".cy-menu"));
    takesPointer(body.querySelector(".cy-option-list[popover]"));
  },
});

export const FloatingPanelsTakeThePointerBack = meta.story({
  render: () => {
    const Demo = () => {
      return (
        <div style={clickThrough}>
          <FloatingPanel title="Inspector" layer="top">
            <p>Panel</p>
          </FloatingPanel>
        </div>
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const body = canvasElement.ownerDocument.body;
    await waitFor(() => expect(body.querySelector(".cy-floating-panel")).not.toBeNull());
    takesPointer(body.querySelector(".cy-floating-panel"));
  },
});
