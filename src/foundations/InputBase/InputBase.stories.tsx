import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { InputBase } from "./InputBase.js";

const meta = preview.meta({
  title: "Foundations/InputBase",
  component: InputBase,
  args: { "aria-label": "Name" },
});

export const MapsInvalidToAria = meta.story({
  args: { invalid: true },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Name" });
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(input, "Ada");
    await expect(input).toHaveValue("Ada");
  },
});
