/**
 * The fixture's content script: Cynosure as an extension would ship it, from the built package (`dist/`), in an open
 * shadow root on a page it does not own. The page's CSP forbids inline styles and scripts, so the styles arrive only
 * as an adopted, constructed sheet; that is the path Aperture and Prism take.
 *
 * Results the test cannot read through the DOM's roles (a hotkey heard, a slider value, a palette command) are
 * written to `data-*` attributes on the host, which the page's main world can read.
 */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Combobox,
  CommandPalette,
  Dialog,
  Menu,
  Popover,
  Select,
  Sheet,
  Slider,
  Toaster,
  Tooltip,
  useHotkey,
  useToast,
} from "../../dist/index.js";
import { createStyleSheet } from "../../dist/styles/inline.js";

const host = document.createElement("cynosure-fixture");
document.body.append(host);
const shadow = host.attachShadow({ mode: "open" });
shadow.adoptedStyleSheets = [createStyleSheet()];
const mount = document.createElement("div");
shadow.append(mount);

const mark = (key: string, value: string | number) => {
  host.dataset[key] = String(value);
};

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "plum", label: "Plum" },
];

function Fixture() {
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [hotkeys, setHotkeys] = useState(0);
  const { toast } = useToast();
  useHotkey("mod+shift+y", () => {
    setHotkeys((n) => n + 1);
    mark("hotkey", hotkeys + 1);
  });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 8 }}>
      <Popover label="Filters" trigger={(p) => <Button {...p}>Filters</Button>}>
        <Button>Inside popover</Button>
      </Popover>
      <Tooltip content="Download as JSON" delay={0}>
        <Button>Export</Button>
      </Tooltip>
      <Select label="Fruit" options={fruits} onChange={(v) => mark("select", v)} />
      <Combobox label="Fruit search" options={fruits} onChange={(v) => mark("combobox", v)} />
      <Menu
        label="File actions"
        trigger={(p) => <Button {...p}>Actions</Button>}
        items={[
          { value: "edit", label: "Edit" },
          { value: "delete", label: "Delete" },
        ]}
        onSelect={(v) => mark("menu", v)}
      />
      <Button onClick={() => setDialog(true)}>Edit profile</Button>
      <Dialog
        open={dialog}
        onOpenChange={setDialog}
        title="Edit profile"
        actions={<Button onClick={() => setDialog(false)}>Done</Button>}
      >
        <Button>First in dialog</Button>
      </Dialog>
      <Button onClick={() => setSheet(true)}>Settings</Button>
      <Sheet open={sheet} onOpenChange={setSheet} side="end" title="Settings">
        <Button>In sheet</Button>
      </Sheet>
      <Button onClick={() => toast({ title: "Saved", tone: "success" })}>Save</Button>
      <Slider label="Opacity" onChange={(v) => mark("slider", Array.isArray(v) ? v.join(",") : v)} />
      <CommandPalette
        commands={[
          { id: "save", label: "Save file", group: "File" },
          { id: "preview", label: "Toggle preview", group: "View" },
        ]}
        onRun={(id) => mark("palette", id)}
      />
    </div>
  );
}

createRoot(mount).render(
  <Toaster>
    <Fixture />
  </Toaster>,
);
mark("ready", "true");
