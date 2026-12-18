// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isTabStop, tabStops } from "../../src/foundations/focus";

// jsdom has no layout: every element reports no boxes. Treat everything as rendered.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const mount = (html: string) => {
  const root = document.createElement("div");
  root.innerHTML = html;
  document.body.append(root);
  return root;
};
const names = (els: HTMLElement[]) => els.map((el) => el.dataset.n);

describe("tabStops", () => {
  it("includes selects, editable regions, frames, summaries and media with controls, in order", () => {
    const root = mount(`
      <select data-n="select"><option>a</option></select>
      <div contenteditable="true" data-n="editable"></div>
      <div contenteditable data-n="editable-bare"></div>
      <div contenteditable="false" data-n="not-editable"></div>
      <iframe data-n="frame"></iframe>
      <details><summary data-n="summary">More</summary></details>
      <audio controls data-n="audio"></audio>
      <audio data-n="audio-bare"></audio>
      <video controls data-n="video"></video>
      <video data-n="video-bare"></video>
    `);
    expect(names(tabStops(root))).toEqual([
      "select",
      "editable",
      "editable-bare",
      "frame",
      "summary",
      "audio",
      "video",
    ]);
  });

  it("leaves out a negative tabindex, even on an editable region, and plain elements", () => {
    const root = mount(`
      <button tabindex="-1" data-n="roving">r</button>
      <div contenteditable tabindex="-1" data-n="editable"></div>
      <div data-n="plain"></div>
    `);
    expect(tabStops(root)).toEqual([]);
    expect(isTabStop(root.querySelector<HTMLElement>('[data-n="plain"]') as HTMLElement)).toBe(false);
  });

  it("leaves out disabled selects", () => {
    const root = mount(`<select disabled data-n="off"></select><button data-n="on">b</button>`);
    expect(names(tabStops(root))).toEqual(["on"]);
  });

  it("leaves out controls disabled by a disabled fieldset", () => {
    const root = mount(`
      <fieldset disabled>
        <input data-n="input" />
        <button data-n="button">b</button>
        <select data-n="select"></select>
        <textarea data-n="textarea"></textarea>
      </fieldset>
      <button data-n="outside">o</button>
    `);
    expect(names(tabStops(root))).toEqual(["outside"]);
    expect(isTabStop(root.querySelector<HTMLElement>('[data-n="input"]') as HTMLElement)).toBe(false);
  });

  it("keeps controls in the first legend of a disabled fieldset, which it does not disable", () => {
    const root = mount(
      `<fieldset disabled><legend><input data-n="legend" /></legend><input data-n="body" /></fieldset>`,
    );
    expect(names(tabStops(root))).toEqual(["legend"]);
  });
});
