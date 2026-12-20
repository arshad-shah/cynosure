import { describe, expect, it } from "vitest";
import { computePosition } from "../../src/overlay/position";

const rect = (left: number, top: number, width = 40, height = 20) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});
const viewport = { width: 800, height: 600 };
const tip = { width: 100, height: 30 };

describe("computePosition", () => {
  it("places below and centred when it fits", () => {
    expect(computePosition(rect(380, 100), tip, viewport, "bottom", 6, "ltr")).toEqual({
      x: 350,
      y: 126,
      placement: "bottom",
    });
  });
  it("places above when asked", () => {
    expect(computePosition(rect(380, 100), tip, viewport, "top", 6, "ltr")).toEqual({
      x: 350,
      y: 64,
      placement: "top",
    });
  });
  it("flips bottom to top near the bottom edge", () => {
    const r = computePosition(rect(380, 570), tip, viewport, "bottom", 6, "ltr");
    expect(r.placement).toBe("top");
    expect(r.y).toBe(570 - 6 - 30);
  });
  it("flips top to bottom near the top edge", () => {
    expect(computePosition(rect(380, 5), tip, viewport, "top", 6, "ltr").placement).toBe("bottom");
  });
  it("shifts inside the viewport on the cross axis", () => {
    expect(computePosition(rect(0, 100), tip, viewport, "bottom", 6, "ltr").x).toBe(8);
    expect(computePosition(rect(780, 100, 20), tip, viewport, "bottom", 6, "ltr").x).toBe(800 - 100 - 8);
  });
  it("maps start and end to physical sides by direction", () => {
    expect(computePosition(rect(400, 300), tip, viewport, "start", 6, "ltr")).toMatchObject({
      x: 400 - 6 - 100,
      placement: "start",
    });
    expect(computePosition(rect(400, 300), tip, viewport, "start", 6, "rtl")).toMatchObject({
      x: 440 + 6,
      placement: "start",
    });
  });
  it("flips end to start when there is no room", () => {
    expect(computePosition(rect(740, 300), tip, viewport, "end", 6, "ltr").placement).toBe("start");
  });
  it("keeps the y inside the viewport for side placements", () => {
    expect(computePosition(rect(400, 590, 40, 8), tip, viewport, "end", 6, "ltr").y).toBe(600 - 30 - 8);
  });
});

describe("computePosition alignment", () => {
  it("aligns bottom placements to the anchor's start edge when asked", () => {
    expect(
      computePosition(rect(200, 100, 220), { width: 320, height: 200 }, viewport, "bottom", 4, "ltr", "start")
        .x,
    ).toBe(200);
  });
  it("aligns to the end edge in RTL", () => {
    expect(
      computePosition(rect(200, 100, 220), { width: 320, height: 200 }, viewport, "bottom", 4, "rtl", "start")
        .x,
    ).toBe(420 - 320);
  });
  it("lines side placements up with the anchor's top edge when flush (submenus)", () => {
    const sub = { width: 200, height: 120 };
    expect(computePosition(rect(200, 100, 180, 32), sub, viewport, "end", 4, "ltr", "flush")).toEqual({
      x: 384,
      y: 100,
      placement: "end",
    });
    // Flush top/bottom placements align like "start".
    expect(computePosition(rect(200, 100, 220), sub, viewport, "bottom", 4, "rtl", "flush").x).toBe(
      420 - 200,
    );
    // Still kept inside the viewport.
    expect(computePosition(rect(200, 560, 180, 32), sub, viewport, "end", 4, "ltr", "flush").y).toBe(
      600 - 120 - 8,
    );
  });
  it("aligns to the anchor's end edge with end (the inline end in RTL, the bottom edge beside it)", () => {
    const box = { width: 320, height: 200 };
    expect(computePosition(rect(200, 100, 220), box, viewport, "bottom", 4, "ltr", "end").x).toBe(420 - 320);
    expect(computePosition(rect(200, 100, 220), box, viewport, "bottom", 4, "rtl", "end").x).toBe(200);
    expect(computePosition(rect(200, 300, 100, 240), box, viewport, "end", 4, "ltr", "end").y).toBe(
      540 - 200,
    );
  });
  it("keeps inside a boundary smaller than the viewport, flipping and shifting against its edges", () => {
    const bounds = { left: 100, top: 100, right: 400, bottom: 300 };
    // Below would cross the boundary's bottom (300), though the viewport has room: it flips above.
    const pos = computePosition(rect(340, 250), tip, viewport, "bottom", 6, "ltr", "center", bounds);
    expect(pos.placement).toBe("top");
    // Centred it would end at 410; shifted, it ends 8 px inside the boundary's right edge.
    expect(pos.x + tip.width).toBe(392);
    expect(pos.y).toBe(250 - 6 - tip.height);
  });
  it("without a boundary, keeps to the viewport as before", () => {
    expect(computePosition(rect(340, 250), tip, viewport, "bottom", 6, "ltr")).toMatchObject({
      placement: "bottom",
    });
  });
});
