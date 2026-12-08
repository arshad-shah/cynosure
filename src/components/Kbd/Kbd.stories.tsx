import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { ROOT_ATTRIBUTES, rootAttributesStory } from "../../test/root-attributes.js";
import { Kbd } from "./Kbd.js";

const meta = preview.meta({
  title: "Components/Feedback and display/Kbd",
  component: Kbd,
  args: { keys: ["Ctrl", "K"], size: "md" },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md", "lg"] }, keys: { control: "object" } },
});

export const ReadsAsAKeyCombination = meta.story({
  tags: ["visual"],
  play: async ({ canvasElement }) => {
    const kbd = canvasElement.querySelector(".cy-kbd") as HTMLElement;
    await expect(kbd.querySelectorAll(".cy-kbd-key")).toHaveLength(2);
    await expect(kbd.querySelector(".cy-visually-hidden")).toHaveTextContent("Control plus K");
    await expect(kbd.textContent).not.toContain("+");
  },
});

export const SpeaksSymbolNames = meta.story({
  args: { keys: ["Cmd", "Shift", "Enter"] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".cy-visually-hidden")).toHaveTextContent(
      "Command plus Shift plus Enter",
    );
  },
});

export const AShortcutForThisPlatform = meta.story({
  args: { keys: "mod+shift+k" },
  play: async ({ canvasElement }) => {
    const kbd = canvasElement.querySelector(".cy-kbd") as HTMLElement;
    const caps = [...kbd.querySelectorAll(".cy-kbd-key")].map((k) => k.textContent);
    // Cmd on Apple platforms, Ctrl elsewhere.
    await expect(caps.join(" ")).toMatch(/^(Cmd|Ctrl) Shift K$/);
    await expect(kbd.querySelector(".cy-visually-hidden")?.textContent).toMatch(
      /^(Command|Control) plus Shift plus K$/,
    );
    await expect(kbd).toBeVisible();
  },
});

export const ShortcutsHideOnTouchScreens = meta.story({
  tags: ["touch", "!dev"],
  args: { keys: "mod+k" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".cy-kbd")).not.toBeVisible();
  },
});

export const KeyListsStayOnTouchScreens = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvasElement }) => {
    // Keys given as a list are content (a help page), not a hint: they stay.
    await expect(canvasElement.querySelector(".cy-kbd")).toBeVisible();
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, ".cy-kbd-key", [
      "font-size",
      "font-family",
      "padding-top",
      "border-radius",
      "min-width",
    ]);
    await expect(hostile).toEqual(clean);
  },
});

export const PassesIdDataAndRef = meta.story(
  rootAttributesStory<HTMLElement>(
    (ref) => <Kbd ref={ref} {...ROOT_ATTRIBUTES} keys={["Ctrl", "K"]} />,
    "cy-kbd",
  ),
);
