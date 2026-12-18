import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { TextAreaBase } from "./TextAreaBase.js";

const meta = preview.meta({
  title: "Foundations/TextAreaBase",
  component: TextAreaBase,
  args: { "aria-label": "Notes" },
});

export const AcceptsTextAndInvalid = meta.story({
  args: { invalid: true },
  play: async ({ canvas, userEvent }) => {
    const area = canvas.getByRole("textbox", { name: "Notes" });
    await userEvent.type(area, "line one{enter}line two");
    await expect(area).toHaveValue("line one\nline two");
    await expect(area).toHaveAttribute("aria-invalid", "true");
  },
});
