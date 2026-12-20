import { useEffect, useRef, useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { folderOpen, search } from "../../icons/index.js";
import { textContrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { CynosureTheme } from "../../theme/CynosureTheme.js";
import { Button } from "../Button/Button.js";
import { EmptyState } from "./EmptyState.js";

const create = fn();
const meta = preview.meta({
  title: "Components/Feedback and display/EmptyState",
  component: EmptyState,
  args: {
    icon: folderOpen,
    title: "No projects yet",
    description: "Projects group your captures, notes and exports.",
    size: "md",
    headingLevel: 3,
    actions: (
      <Button variant="solid" tone="accent" onClick={create}>
        Create a project
      </Button>
    ),
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
    title: { control: "text" },
    description: { control: "text" },
  },
});

export const HeadingAndNextStep = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    // The title is a real heading at the chosen level, so it shows up in the page outline.
    await expect(canvas.getByRole("heading", { level: 3, name: "No projects yet" })).toBeVisible();
    // The icon is decorative.
    await expect(canvasElement.querySelector(".cy-icon")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Create a project" }));
    await expect(create).toHaveBeenCalledTimes(1);
  },
});

export const NoResults = meta.story({
  args: {
    icon: search,
    title: "No matches for “invoice 2024”",
    description: "Try fewer words or clear the filters.",
    headingLevel: 2,
    size: "sm",
    actions: (
      <>
        <Button>Clear filters</Button>
        <Button variant="ghost">Search all folders</Button>
      </>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent("No matches");
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
});

export const TitleOnly = meta.story({
  args: { icon: undefined, description: undefined, actions: undefined, title: "Nothing selected" },
  play: async ({ canvasElement, canvas }) => {
    await expect(canvas.getByRole("heading", { name: "Nothing selected" })).toBeVisible();
    await expect(canvasElement.querySelector(".cy-empty-state-icon, .cy-empty-state-actions, p")).toBeNull();
  },
});

export const WrapsInANarrowPanel = meta.story({
  args: {
    title: "A deliberately long title that has to wrap inside a small extension popup",
    actions: (
      <>
        <Button>Import from a file</Button>
        <Button variant="solid" tone="accent">
          Create a project
        </Button>
      </>
    ),
  },
  render: (args) => (
    <div data-testid="panel" style={{ width: 220, border: "1px solid" }}>
      <EmptyState {...args} size="sm" />
    </div>
  ),
  play: async ({ canvas }) => {
    const panel = canvas.getByTestId("panel");
    const root = panel.querySelector(".cy-empty-state") as HTMLElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    // The two actions wrap onto separate lines rather than overflowing.
    const [a, b] = canvas.getAllByRole("button");
    await expect((b as HTMLElement).getBoundingClientRect().top).toBeGreaterThanOrEqual(
      (a as HTMLElement).getBoundingClientRect().bottom,
    );
  },
});

export const ReadableInBothModes = meta.story({
  render: (args) => (
    <>
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode}>
          {/* An EmptyState is transparent: it sits on the page background. */}
          <div style={{ background: "var(--cy-color-bg)" }}>
            <EmptyState {...args} />
          </div>
        </CynosureTheme>
      ))}
    </>
  ),
  play: async ({ canvasElement }) => {
    for (const part of canvasElement.querySelectorAll(".cy-empty-state-title, .cy-empty-state-description")) {
      await expect(textContrast(part)).toBeGreaterThanOrEqual(4.5);
    }
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    for (const selector of [".cy-empty-state", ".cy-empty-state-title", ".cy-empty-state-description"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, [
        "display",
        "padding-top",
        "margin-top",
        "font-size",
        "box-sizing",
        "color",
        "text-transform",
        "letter-spacing",
      ]);
      await expect(hostile).toEqual(clean);
    }
  },
});

export const Defaults = meta.story({
  render: () => <EmptyState title="Nothing here" className="host-empty" />,
  play: async ({ canvas, canvasElement }) => {
    // Level 3 heading and the md size unless told otherwise; className is for layout.
    await expect(canvas.getByRole("heading", { level: 3, name: "Nothing here" })).toBeVisible();
    await expect(canvasElement.querySelector(".cy-empty-state")).toHaveAttribute("data-size", "md");
    await expect(canvasElement.querySelector(".cy-empty-state")).toHaveClass("host-empty");
  },
});

export const AsThePageItself = meta.story({
  args: { headingLevel: 1, title: "Page not found", description: "The address may be mistyped." },
  render: (args) => (
    <>
      <EmptyState {...args} />
      <EmptyState {...args} headingLevel={2} title="Nothing here" />
    </>
  ),
  play: async ({ canvas }) => {
    // A not-found page: the empty state is the page's one h1, and looks the same as at any other level.
    const h1 = canvas.getByRole("heading", { level: 1, name: "Page not found" });
    const h3 = canvas.getByRole("heading", { level: 2, name: "Nothing here" });
    await expect(h1.tagName).toBe("H1");
    await expect(getComputedStyle(h1).fontSize).toBe(getComputedStyle(h3).fontSize);
    await expect(getComputedStyle(h1).fontWeight).toBe(getComputedStyle(h3).fontWeight);
  },
});

export const PassesIdDataAndRef = meta.story({
  render: (args) => {
    function WithRef() {
      const ref = useRef<HTMLDivElement>(null);
      const [seen, setSeen] = useState("");
      useEffect(() => setSeen(ref.current?.dataset.state ?? ""), []);
      return (
        <>
          <EmptyState {...args} ref={ref} id="tip" data-state="ready" data-row={3} />
          <output data-testid="ref">{seen}</output>
        </>
      );
    }
    return <WithRef />;
  },
  play: async ({ canvasElement, canvas }) => {
    const root = canvasElement.querySelector("#tip") as HTMLElement;
    // The id and any data-* attribute land on the component's root, and the ref is that element.
    await expect(root).toHaveClass("cy-empty-state");
    await expect(root).toHaveAttribute("data-state", "ready");
    await expect(root).toHaveAttribute("data-row", "3");
    await expect(canvas.getByTestId("ref")).toHaveTextContent("ready");
  },
});

export const SmallIsQuieterAndTheTitleSizeIsAToken = meta.story({
  args: {
    icon: undefined,
    actions: undefined,
    title: "Nothing pinned",
    description: "Select an element to hold it.",
  },
  render: (args) => (
    <div style={{ inlineSize: 320 }}>
      <EmptyState {...args} size="md" data-testid="md" />
      <EmptyState {...args} size="sm" data-testid="sm" />
      <div style={{ "--cy-empty-state-title-size": "11px" } as React.CSSProperties}>
        <EmptyState {...args} size="sm" data-testid="token" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const size = (id: string, part: string) =>
      Number.parseFloat(getComputedStyle(canvas.getByTestId(id).querySelector(part) as Element).fontSize);
    // A panel-sized empty state has a smaller title and description than a page-sized one.
    await expect(size("sm", ".cy-empty-state-title")).toBeLessThan(size("md", ".cy-empty-state-title"));
    await expect(size("sm", ".cy-empty-state-description")).toBeLessThan(
      size("md", ".cy-empty-state-description"),
    );
    // And a product can set the title's size.
    await expect(size("token", ".cy-empty-state-title")).toBe(11);
  },
});
