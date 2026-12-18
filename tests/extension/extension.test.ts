/**
 * Cynosure in a real MV3 content script (#214): the built package, bundled into an unpacked extension, renders into
 * an open shadow root on a page whose CSP forbids inline styles and scripts and whose CSS is as hostile as real
 * hosts get (src/test/hostile.ts plus page/extra.css). Story tests cover shadow roots and hostile CSS in a normal
 * page; only a content script proves the isolated world, the page's CSP and the page's own key handlers together.
 *
 * Chromium only: Chrome and Edge removed the flags that side-load extensions, and Firefox cannot load one through
 * Playwright. Those are the manual checklist in AGENTS.md here.
 */
import { createReadStream, mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { type BrowserContext, chromium, type Locator, type Page } from "playwright";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";

const here = import.meta.dirname;
const extension = join(here, "extension");
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'";
const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

let server: Server;
let origin: string;
let context: BrowserContext;
let page: Page;

beforeAll(async () => {
  server = createServer((req, res) => {
    const name = req.url === "/" ? "index.html" : (req.url ?? "").slice(1).replace(/[^a-z.-]/g, "");
    res.setHeader("Content-Security-Policy", csp);
    res.setHeader("Content-Type", types[extname(name)] ?? "text/plain");
    createReadStream(join(here, "page", name))
      .on("error", () => res.writeHead(404).end())
      .pipe(res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "cy-mv3-")), {
    channel: "chromium",
    hasTouch: true,
    viewport: { width: 1000, height: 700 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  context.setDefaultTimeout(5_000);
});

afterAll(async () => {
  await context?.close();
  await new Promise((resolve) => server?.close(resolve));
});

beforeEach(async () => {
  page = context.pages()[0] ?? (await context.newPage());
  await page.goto(origin);
  await expect.poll(() => hostData("ready")).toBe("true");
});

/** A `data-*` value the content script wrote on its shadow host (it lives in the isolated world; the DOM is shared). */
const hostData = (key: string) =>
  page.evaluate((k) => document.querySelector<HTMLElement>("cynosure-fixture")?.dataset[k] ?? null, key);

/** The element focused inside the fixture's shadow root, by its accessible text. */
const shadowFocus = () =>
  page.evaluate(() => {
    const el = document.querySelector("cynosure-fixture")?.shadowRoot?.activeElement;
    return el ? (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim() : null;
  });

const shown = (locator: Locator) => locator.waitFor({ state: "visible" });
const gone = (locator: Locator) => locator.first().waitFor({ state: "detached" });

/** What the page hit-tests at the centre of `locator`: the fixture's host when the overlay is above the page's layer. */
const onTop = (locator: Locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.tagName.toLowerCase();
  });

const isOpen = (selector: string) =>
  page.evaluate((s) => {
    const el = document.querySelector("cynosure-fixture")?.shadowRoot?.querySelector(s);
    return Boolean(el && (el.matches(":popover-open") || el.matches("dialog[open]")));
  }, selector);

describe("styles under the page's CSP", () => {
  test("the constructed sheet is adopted and nothing breaks the policy", async () => {
    const sheets = await page.evaluate(
      () => document.querySelector("cynosure-fixture")?.shadowRoot?.adoptedStyleSheets.length,
    );
    expect(sheets).toBe(1);
    const button = page.getByRole("button", { name: "Filters" });
    const style = await button.evaluate((el) => {
      const s = getComputedStyle(el);
      return { font: s.fontSize, family: s.fontFamily, border: s.borderTopWidth, cursor: s.cursor };
    });
    // The page sets 19px on everything, serif and crosshair with !important, and lime 5px borders on buttons.
    expect(style.font).not.toBe("19px");
    expect(style.family).not.toMatch(/^serif$/);
    expect(style.border).not.toBe("5px");
    expect(style.cursor).not.toBe("crosshair");
    expect(await page.evaluate(() => document.documentElement.dataset.cspViolations ?? "")).toBe("");
  });
});

describe("top-layer pieces open above the page", () => {
  test("Popover opens, holds focus and closes on Escape back to its trigger", async () => {
    await page.getByRole("button", { name: "Filters" }).click();
    await expect.poll(() => isOpen("[popover]")).toBe(true);
    await expect.poll(() => shadowFocus()).toBe("Inside popover");
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen("[popover]")).toBe(false);
    expect(await shadowFocus()).toBe("Filters");
  });

  test("Tooltip shows on keyboard focus", async () => {
    await page.getByRole("button", { name: "Filters" }).focus();
    await page.keyboard.press("Tab");
    await shown(page.getByRole("tooltip"));
    expect(await page.getByRole("tooltip").textContent()).toBe("Download as JSON");
  });

  test("Select chooses with the keyboard", async () => {
    await page.getByRole("combobox", { name: "Fruit", exact: true }).click();
    await shown(page.getByRole("listbox"));
    await page.getByRole("option", { name: "Pear" }).click();
    await expect.poll(() => hostData("select")).toBe("pear");
  });

  test("Combobox filters as you type and picks with Enter", async () => {
    await page.getByRole("combobox", { name: "Fruit search" }).fill("plu");
    await expect.poll(() => page.getByRole("option").count()).toBe(1);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(() => hostData("combobox")).toBe("plum");
  });

  test("Menu opens from its trigger and runs an item", async () => {
    await page.getByRole("button", { name: "Actions" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect.poll(() => hostData("menu")).toBe("delete");
    expect(await shadowFocus()).toBe("Actions");
  });

  test("Dialog is modal: on top of the page, and Tab stays in it", async () => {
    await page.getByRole("button", { name: "Edit profile" }).click();
    await shown(page.getByRole("dialog", { name: "Edit profile" }));
    // Above the page's z-index 2147483647 layer, inside a transformed body: the top layer, not a stacking contest.
    expect(await onTop(page.getByRole("dialog"))).toBe("cynosure-fixture");
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .querySelector("cynosure-fixture")
            ?.shadowRoot?.querySelector("dialog[open]")
            ?.matches(":modal"),
        ),
      )
      .toBe(true);
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      seen.add(
        (await shadowFocus()) ??
          (await page.evaluate(() =>
            document.hasFocus() ? `page ${document.activeElement?.tagName}` : "browser",
          )),
      );
    }
    // Every stop is inside the dialog. A native modal lets Tab leave for the browser's own UI ("browser") and come
    // back, as on any page; the page's input and the fixture's other buttons are never reached.
    expect([...seen].sort()).toEqual(["Close", "Done", "First in dialog", "browser"]);
    await page.getByRole("button", { name: "Done" }).click();
    await gone(page.getByRole("dialog"));
    expect(await shadowFocus()).toBe("Edit profile");
  });

  // Its own test: in headless Chromium driven by the DevTools protocol, a modal that focus has left for the browser's
  // UI and come back to sometimes ignores the next Escape (about one run in three; likely the close watcher wanting a
  // fresh user activation). A fresh open is the case this proves; the manual checklist covers the round trip.
  test("Dialog closes on Escape and gives focus back to its opener", async () => {
    await page.getByRole("button", { name: "Edit profile" }).click();
    await shown(page.getByRole("dialog", { name: "Edit profile" }));
    await page.keyboard.press("Escape");
    await gone(page.getByRole("dialog"));
    expect(await shadowFocus()).toBe("Edit profile");
  });

  test("Sheet slides in and closes", async () => {
    await page.getByRole("button", { name: "Settings" }).click();
    await shown(page.getByRole("dialog", { name: "Settings" }));
    await page.keyboard.press("Escape");
    await gone(page.getByRole("dialog"));
  });

  test("Toast is announced and visible", async () => {
    await page.getByRole("button", { name: "Save" }).click();
    await shown(page.getByText("Saved"));
    expect(await onTop(page.getByText("Saved"))).toBe("cynosure-fixture");
  });
});

describe("keys across the shadow boundary", () => {
  test("useHotkey hears its combo from the page and from inside the shadow root", async () => {
    await page.getByRole("textbox", { name: "Page input" }).focus();
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("ControlOrMeta+Shift+Y");
    await expect.poll(() => hostData("hotkey")).toBe("1");
    await page.getByRole("button", { name: "Filters" }).focus();
    await page.keyboard.press("ControlOrMeta+Shift+Y");
    await expect.poll(() => hostData("hotkey")).toBe("2");
  });

  test("CommandPalette opens on its shortcut and runs a command", async () => {
    await page.getByRole("button", { name: "Export" }).focus();
    await page.keyboard.press("ControlOrMeta+K");
    await shown(page.getByRole("dialog"));
    await page.keyboard.type("prev");
    await page.keyboard.press("Enter");
    await expect.poll(() => hostData("palette")).toBe("preview");
    await gone(page.getByRole("dialog"));
  });

  test("the page's own keys still reach the page", async () => {
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("j");
    await page.keyboard.press("j");
    expect(await page.evaluate(() => document.documentElement.dataset.pageKeys)).toBe("2");
  });
});

describe("dragging (detent) with touch and pen", () => {
  /** Real input through the DevTools protocol, so pointerType is touch or pen as on a device. */
  async function drag(kind: "touch" | "pen", from: { x: number; y: number }, to: { x: number; y: number }) {
    const cdp = await context.newCDPSession(page);
    const steps = 8;
    const at = (i: number) => ({
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    });
    if (kind === "touch") {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
      for (let i = 1; i <= steps; i++)
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [at(i)] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      const base = { button: "left" as const, pointerType: "pen" as const, clickCount: 1 };
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...from, ...base, buttons: 1 });
      for (let i = 1; i <= steps; i++)
        await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at(i), ...base, buttons: 1 });
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...to, ...base, buttons: 0 });
    }
    await cdp.detach();
  }

  for (const kind of ["touch", "pen"] as const) {
    test(`Slider follows a ${kind} drag`, async () => {
      const thumb = page.getByRole("slider", { name: "Opacity" });
      const box = await thumb.boundingBox();
      if (!box) throw new Error("no slider thumb");
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await drag(kind, from, { x: from.x + 400, y: from.y });
      await expect.poll(() => hostData("slider").then(Number)).toBeGreaterThan(50);
    });
  }
});
