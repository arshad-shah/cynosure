// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDismiss } from "../../src/overlay/dismiss";

afterEach(cleanup);

function Layer({
  name,
  onClose,
  open = true,
  outside,
  children,
}: {
  name: string;
  onClose: (r: string) => void;
  open?: boolean;
  outside?: boolean | ((event: PointerEvent) => boolean);
  children?: React.ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDismiss({ open, onClose, inside: [trigger, panel], returnFocus: trigger, outside: outside ?? true });
  return (
    <div>
      <button type="button" ref={trigger}>
        {name} trigger
      </button>
      {open && (
        <div ref={panel} data-testid={`${name}-panel`}>
          <button type="button">{name} inner</button>
          {children}
        </div>
      )}
    </div>
  );
}

describe("useDismiss", () => {
  it("Escape closes only the topmost open layer", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <Layer name="outer" onClose={outer}>
        <Layer name="inner" onClose={inner} />
      </Layer>,
    );
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(inner).toHaveBeenCalledWith("escape");
    expect(outer).not.toHaveBeenCalled();
  });

  it("the next Escape reaches the layer underneath once the top one closes", () => {
    const outer = vi.fn();
    function Nested() {
      const [innerOpen, setInnerOpen] = useState(true);
      return (
        <Layer name="outer" onClose={outer}>
          <Layer name="inner" open={innerOpen} onClose={() => setInnerOpen(false)} />
        </Layer>
      );
    }
    render(<Nested />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(outer).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(outer).toHaveBeenCalledWith("escape");
  });

  it("ignores an Escape a component already handled", () => {
    const close = vi.fn();
    const { getByText } = render(<Layer name="one" onClose={close} />);
    const inner = getByText("one inner");
    inner.addEventListener("keydown", (e) => e.preventDefault());
    fireEvent.keyDown(inner, { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
  });

  it("leaves an Escape that ends an input method's composition alone, Safari's keyCode 229 included", () => {
    const close = vi.fn();
    const { getByText } = render(<Layer name="one" onClose={close} />);
    fireEvent.keyDown(getByText("one inner"), { key: "Escape", isComposing: true });
    fireEvent.keyDown(getByText("one inner"), { key: "Escape", keyCode: 229 });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(getByText("one inner"), { key: "Escape" });
    expect(close).toHaveBeenCalledWith("escape");
  });

  it("closes on a pointer down outside, not inside or on the trigger", () => {
    const close = vi.fn();
    const { getByText } = render(
      <>
        <Layer name="one" onClose={close} />
        <span>elsewhere</span>
      </>,
    );
    fireEvent.pointerDown(getByText("one inner"));
    fireEvent.pointerDown(getByText("one trigger"));
    expect(close).not.toHaveBeenCalled();
    fireEvent.pointerDown(getByText("elsewhere"));
    expect(close).toHaveBeenCalledWith("outside");
  });

  it("an outside rule closes only the topmost layer (a dialog backdrop with a menu open inside)", () => {
    const outer = vi.fn();
    const onBackdrop = (event: PointerEvent) => (event.target as HTMLElement).dataset.backdrop === "";
    function Nested({ inner }: { inner: boolean }) {
      return (
        <Layer name="outer" onClose={outer} outside={onBackdrop}>
          <span data-backdrop="">backdrop</span>
          <Layer name="inner" open={inner} onClose={() => {}} />
        </Layer>
      );
    }
    const { getByText, rerender } = render(<Nested inner />);
    fireEvent.pointerDown(getByText("backdrop"));
    expect(outer).not.toHaveBeenCalled();
    rerender(<Nested inner={false} />);
    fireEvent.pointerDown(getByText("outer inner"));
    expect(outer).not.toHaveBeenCalled();
    fireEvent.pointerDown(getByText("backdrop"));
    expect(outer).toHaveBeenCalledWith("outside");
  });

  it("a layer that ignores pointer downs (a tooltip) does not block the backdrop rule under it", () => {
    const outer = vi.fn();
    const onBackdrop = (event: PointerEvent) => (event.target as HTMLElement).dataset.backdrop === "";
    const { getByText } = render(
      <Layer name="outer" onClose={outer} outside={onBackdrop}>
        <span data-backdrop="">backdrop</span>
        <Layer name="tip" onClose={() => {}} outside={false} />
      </Layer>,
    );
    fireEvent.pointerDown(getByText("backdrop"));
    expect(outer).toHaveBeenCalledWith("outside");
  });

  describe.each(["closed", "open"] as const)("in a %s shadow root", (mode) => {
    /** A host with a shadow root of `mode` (and padding of its own to press), the layer rendered inside. */
    function inShadow(ui: React.ReactElement, nested = false) {
      const host = document.createElement("div");
      document.body.append(host);
      let root = host.attachShadow({ mode });
      if (nested) {
        const inner = document.createElement("div");
        root.append(inner);
        root = inner.attachShadow({ mode });
      }
      const container = document.createElement("div");
      const elsewhere = document.createElement("span");
      elsewhere.textContent = "shadow elsewhere";
      root.append(container, elsewhere);
      const view = render(ui, { container });
      const get = (text: string) =>
        [...root.querySelectorAll<HTMLElement>("*")].find((el) => el.textContent === text) as HTMLElement;
      const unmount = () => {
        view.unmount();
        host.remove();
      };
      return { host, get, unmount };
    }

    it.each([false, true])("a press inside the layer keeps it open (nested roots: %s)", (nested) => {
      const close = vi.fn();
      const { get, unmount } = inShadow(<Layer name="one" onClose={close} />, nested);
      fireEvent.pointerDown(get("one inner"));
      fireEvent.pointerDown(get("one trigger"));
      expect(close).not.toHaveBeenCalled();
      unmount();
    });

    it("a press elsewhere in the shadow root, on its host or in the page closes it", () => {
      for (const where of ["shadow", "host", "page"] as const) {
        const close = vi.fn();
        const { get, host, unmount } = inShadow(<Layer name="one" onClose={close} />);
        fireEvent.pointerDown(
          where === "shadow" ? get("shadow elsewhere") : where === "host" ? host : document.body,
        );
        expect(close, where).toHaveBeenCalledTimes(1);
        expect(close, where).toHaveBeenCalledWith("outside");
        unmount();
      }
    });

    it("an outside rule sees the real target inside the root (a dialog's backdrop)", () => {
      const close = vi.fn();
      const onBackdrop = (event: PointerEvent) =>
        (event.composedPath()[0] as HTMLElement).dataset?.backdrop === "";
      const { get, unmount } = inShadow(
        <Layer name="one" onClose={close} outside={onBackdrop}>
          <span data-backdrop="">backdrop</span>
        </Layer>,
      );
      fireEvent.pointerDown(get("one inner"));
      expect(close).not.toHaveBeenCalled();
      fireEvent.pointerDown(get("backdrop"));
      expect(close).toHaveBeenCalledWith("outside");
      unmount();
    });
  });

  it("outside={false} ignores pointer downs", () => {
    const close = vi.fn();
    render(<Layer name="one" onClose={close} outside={false} />);
    fireEvent.pointerDown(document.body);
    expect(close).not.toHaveBeenCalled();
  });

  it("returns focus to the trigger when closing with focus inside", async () => {
    function Toggle() {
      const [open, setOpen] = useState(true);
      return <Layer name="one" open={open} onClose={() => setOpen(false)} />;
    }
    const { getByText } = render(<Toggle />);
    act(() => getByText("one inner").focus());
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    await act(async () => {});
    expect(document.activeElement).toBe(getByText("one trigger"));
  });

  it("does not steal focus that moved elsewhere on purpose", async () => {
    function Toggle() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Layer name="one" open={open} onClose={() => setOpen(false)} />
          <button type="button">other</button>
        </>
      );
    }
    const { getByText } = render(<Toggle />);
    act(() => getByText("other").focus());
    fireEvent.pointerDown(getByText("other"));
    await act(async () => {});
    expect(document.activeElement).toBe(getByText("other"));
  });

  it("stops listening when closed", () => {
    const close = vi.fn();
    render(<Layer name="one" open={false} onClose={close} />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    fireEvent.pointerDown(document.body);
    expect(close).not.toHaveBeenCalled();
  });
});
