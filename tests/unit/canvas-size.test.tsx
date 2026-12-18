// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCanvasSize } from "../../src/foundations/canvas-size";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  // jsdom has neither; matchMedia is left out unless a test adds it.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", undefined);
});

function Measured({ attach }: { attach: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height, dpr } = useCanvasSize(ref);
  return (
    <>
      {attach && <div ref={ref} />}
      <output>{`${width}x${height}@${dpr}`}</output>
    </>
  );
}

describe("useCanvasSize", () => {
  it("stays 0 by 0 at density 1 when the ref holds no element", () => {
    const { getByText } = render(<Measured attach={false} />);
    expect(getByText("0x0@1")).toBeTruthy();
  });

  it("measures without matchMedia (no density watch, no error)", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(80);
    const { getByText, unmount } = render(<Measured attach />);
    expect(getByText("120x80@1")).toBeTruthy();
    expect(() => unmount()).not.toThrow();
    vi.restoreAllMocks();
  });

  it("watches the density through matchMedia when there is one", () => {
    const added = vi.fn();
    const removed = vi.fn();
    vi.stubGlobal("matchMedia", (query: string) => ({
      media: query,
      addEventListener: added,
      removeEventListener: removed,
    }));
    const { unmount } = render(<Measured attach />);
    expect(added).toHaveBeenCalledWith("change", expect.any(Function));
    unmount();
    expect(removed).toHaveBeenCalledWith("change", added.mock.calls[0]?.[1]);
  });
});
