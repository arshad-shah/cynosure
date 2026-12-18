import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ButtonBase } from "./ButtonBase.js";

const meta = preview.meta({
  title: "Foundations/ButtonBase",
  component: ButtonBase,
  args: { children: "Base", onClick: fn() },
});

export const DefaultsToTypeButton = meta.story({
  play: async ({ canvas, args, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Base" });
    await expect(button).toHaveAttribute("type", "button");
    await expect(button).not.toHaveAttribute("aria-pressed");
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
});

export const MirrorsPressed = meta.story({
  args: { pressed: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Base" });
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(button).toHaveAttribute("data-pressed", "");
  },
});
