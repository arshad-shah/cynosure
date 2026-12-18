import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Component as PreactComponent, render } from "preact";
import { act } from "preact/test-utils";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/components/Button/Button";
import { Select } from "../../src/components/Select/Select";
import { Slider } from "../../src/components/Slider/Slider";
import { Switch } from "../../src/components/Switch/Switch";
import { Tab, TabList, TabPanel, Tabs } from "../../src/components/Tabs/Tabs";
import { TextField } from "../../src/components/TextField/TextField";
import { Tree } from "../../src/components/Tree/Tree";

// jsdom has no ResizeObserver; Tabs measures its list with one (behaviour that needs layout is tested in stories).
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLDivElement | undefined;
const mount = (ui: preact.ComponentChild) => {
  const el = document.createElement("div");
  document.body.append(el);
  host = el;
  act(() => render(ui, el));
  return el;
};
afterEach(() => {
  if (host) render(null, host);
  host?.remove();
});
const key = (el: Element, k: string) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  });

describe("Cynosure on Preact 10 (preact/compat)", () => {
  it("runs against this fixture's Preact 10, with React imports going to its compat", () => {
    const pkg = JSON.parse(
      readFileSync(join(import.meta.dirname, "node_modules/preact/package.json"), "utf8"),
    );
    expect(pkg.version.startsWith("10.")).toBe(true);
    expect(React.Component).toBe(PreactComponent);
  });

  it("Button fires onClick and mirrors pressed state", () => {
    const onClick = vi.fn();
    function Toggle() {
      const [on, setOn] = React.useState(false);
      return (
        <Button
          pressed={on}
          onClick={() => {
            onClick();
            setOn(!on);
          }}
        >
          Bold
        </Button>
      );
    }
    const el = mount(<Toggle />);
    const button = el.querySelector("button") as HTMLButtonElement;
    act(() => button.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it("TextField labels its input, reports typing and shows its error", () => {
    const onChange = vi.fn();
    const el = mount(<TextField label="Name" defaultValue="Ada" error="Too short" onChange={onChange} />);
    const input = el.querySelector("input") as HTMLInputElement;
    expect(el.querySelector(`label[for="${input.id}"]`)?.textContent).toContain("Name");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "Ada Lovelace");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(onChange).toHaveBeenCalled();
  });

  it("Select renders a combobox and takes part in a form", () => {
    const el = mount(
      <form>
        <Select
          label="Fruit"
          name="fruit"
          defaultValue="pear"
          options={[
            { value: "apple", label: "Apple" },
            { value: "pear", label: "Pear" },
          ]}
        />
      </form>,
    );
    expect(el.querySelector('[role="combobox"]')?.textContent).toContain("Pear");
    expect(new FormData(el.querySelector("form") as HTMLFormElement).get("fruit")).toBe("pear");
  });

  it("Slider moves with the keyboard and submits its value", () => {
    const onChange = vi.fn();
    const el = mount(
      <form>
        <Slider label="Opacity" name="opacity" defaultValue={40} onChange={onChange} />
      </form>,
    );
    const thumb = el.querySelector('[role="slider"]') as HTMLElement;
    key(thumb, "End");
    expect(onChange).toHaveBeenCalledWith(100);
    expect(new FormData(el.querySelector("form") as HTMLFormElement).get("opacity")).toBe("100");
  });

  it("Switch toggles on click and reports the new state", () => {
    const onChange = vi.fn();
    const el = mount(<Switch label="Pin" onChange={onChange} />);
    const input = el.querySelector('[role="switch"]') as HTMLInputElement;
    act(() => input.click());
    expect(onChange.mock.calls[0]?.[0]).toBe(true);
    expect(input.checked).toBe(true);
  });

  it("Tabs move with the arrow keys and show the selected panel", () => {
    const el = mount(
      <Tabs defaultValue="design">
        <TabList label="Panel">
          <Tab value="design">Design</Tab>
          <Tab value="cascade">Cascade</Tab>
        </TabList>
        <TabPanel value="design">Design panel</TabPanel>
        <TabPanel value="cascade">Cascade panel</TabPanel>
      </Tabs>,
    );
    const [design, cascade] = [...el.querySelectorAll('[role="tab"]')] as HTMLElement[];
    expect(design?.getAttribute("aria-selected")).toBe("true");
    act(() => design?.focus());
    key(design as HTMLElement, "ArrowRight");
    expect(cascade?.getAttribute("aria-selected")).toBe("true");
    expect(el.textContent).toContain("Cascade panel");
  });

  it("Tree expands a node with the keyboard", () => {
    const el = mount(
      <Tree
        label="Document"
        items={[
          {
            id: "body",
            label: "body",
            children: [{ id: "main", label: "main" }],
          },
        ]}
      />,
    );
    const row = el.querySelector('[role="treeitem"]') as HTMLElement;
    expect(row.getAttribute("aria-expanded")).toBe("false");
    act(() => row.focus());
    key(row, "ArrowRight");
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(el.textContent).toContain("main");
  });
});
