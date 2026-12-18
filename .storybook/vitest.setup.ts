import { expect } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";
import type { EmulatedMedia } from "../src/test/media";

/* The Playwright command vitest.config.ts registers. */
declare module "vitest/browser" {
  interface BrowserCommands {
    emulateMedia: (media: EmulatedMedia) => Promise<void>;
  }
}

/* Stories emulate media features through `emulateMedia` (src/test/media.ts), which finds the Playwright command here. */
globalThis.cyEmulateMedia = (media) => commands.emulateMedia(media);
/* Stories that check CSS :hover move the real pointer through `realHover` (src/test/hover.ts). */
const parkPointer = () =>
  page.elementLocator(document.documentElement).hover({ position: { x: 1, y: 1 } } as never);
/*
 * The real pointer stays where a story left it, across stories and test files. Left over a later story's content, it
 * hovers it mid-test (a Calendar day caught mid-transition failed the contrast check), so it is parked after each
 * story that moved it.
 */
let pointerMoved = false;
globalThis.cyHover = (el, over) => {
  pointerMoved = el !== null;
  return el === null
    ? parkPointer()
    : over
      ? userEvent.hover(page.elementLocator(el))
      : userEvent.unhover(page.elementLocator(el));
};

/* Stories press real keys (the browser's own scrolling, which synthetic events never start) through `pressKey`. */
/*
 * WebKit on macOS follows Safari's default: Tab reaches only text fields and lists, never a button, unless Option is
 * held. Tab there holds Option, so it moves through every control as on the other engines and platforms.
 */
const macWebKit = server.browser === "webkit" && server.platform === "darwin";
globalThis.cyPressKey = (key, shift) => {
  const held = [...(shift ? ["Shift"] : []), ...(macWebKit && key === "Tab" ? ["Alt"] : [])];
  return userEvent.keyboard(
    `${held.map((k) => `{${k}>}`).join("")}{${key}}${held
      .reverse()
      .map((k) => `{/${k}}`)
      .join("")}`,
  );
};

/** Visual regression, Vitest-only: stories tagged "visual" are screenshotted when VITE_CY_VISUAL=1 (CI, Linux baselines). */
const visual = import.meta.env.VITE_CY_VISUAL === "1";

/*
 * The theme's monospace stack (ui-monospace, SF Mono, Menlo, Consolas, monospace) names no font a Linux runner has, so
 * each run's fontconfig picked among the installed monospace faces, and medium and bold mono text (Kbd, Badge) drew
 * differently from run to run. Screenshot runs name one font that Chromium's own system packages always install, in CI
 * and in the baselines workflow alike. Visual runs only: other tests and the published Storybook keep the theme's stack.
 */
if (visual) {
  const fonts = document.createElement("style");
  fonts.textContent = ':root, .cy-theme { --cy-font-mono: "Liberation Mono", monospace !important; }';
  document.head.append(fonts);
}

/*
 * The story hooks of the Vitest run. @storybook/addon-vitest applies the project annotations itself (the preview and
 * the addons in main.ts), so the preview's beforeEach and afterEach call these through the bridge (src/test/bridge.ts).
 */
// Firefox: element.focus() inside a test iframe does not make that frame the focused frame once a previous test's
// frame (which held focus) is gone, so keystrokes go elsewhere. Focus this frame before every story.
globalThis.cyBeforeEach = () => window.focus();

globalThis.cyAfterEach = async ({ tags, canvasElement, id }) => {
  // A screenshot never shows hover: a story's click can leave the real pointer over its control, and the hover colour
  // and the icon's hover motion would be caught at whatever frame the hooks that ran first left them in.
  const screenshot = visual && tags.includes("visual");
  if (pointerMoved || screenshot) {
    pointerMoved = false;
    await parkPointer();
  }
  if (!screenshot) return;
  await expect.element(page.elementLocator(canvasElement)).toMatchScreenshot(id);
  // Dark mode: flip the decorator's theme wrapper (light-dark() tokens follow color-scheme), then restore.
  const theme = canvasElement.querySelector(".cy-theme");
  if (!theme) return;
  // Then dark with more contrast (the contrast global's override block), the combination most likely to regress.
  const previous = {
    mode: theme.getAttribute("data-cy-mode"),
    contrast: theme.getAttribute("data-cy-contrast"),
  };
  const restore = (attr: string, value: string | null) =>
    value === null ? theme.removeAttribute(attr) : theme.setAttribute(attr, value);
  theme.setAttribute("data-cy-mode", "dark");
  await new Promise((r) => setTimeout(r, 400));
  await expect.element(page.elementLocator(canvasElement)).toMatchScreenshot(`${id}-dark`);
  theme.setAttribute("data-cy-contrast", "more");
  await new Promise((r) => setTimeout(r, 400));
  await expect.element(page.elementLocator(canvasElement)).toMatchScreenshot(`${id}-dark-contrast`);
  restore("data-cy-mode", previous.mode);
  restore("data-cy-contrast", previous.contrast);
};
