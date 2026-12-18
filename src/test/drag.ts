/**
 * Synthetic pointer drags for stories of components that drag through detent (SelectionFrame, FloatingPanel): one
 * pointer, pressed, moved in four steps and released, so a play test reads the outcome without the real mouse.
 */
/**
 * Drags `target` by (dx, dy) CSS pixels with detent's pointer path, from its centre or from `at` (viewport pixels).
 * Moves carry `button: -1`, as browsers send them (no button changed).
 */
export async function drag(
  target: Element,
  dx: number,
  dy: number,
  pointerType = "mouse",
  hold = 0,
  end = true,
  at?: { x: number; y: number },
) {
  const r = target.getBoundingClientRect();
  const x = at?.x ?? r.left + r.width / 2;
  const y = at?.y ?? r.top + r.height / 2;
  const init = {
    bubbles: true,
    cancelable: true,
    // As real pointer events are: out of a shadow root to the window, where detent follows the pointer.
    composed: true,
    pointerId: 7,
    pointerType,
    isPrimary: true,
    button: 0,
    buttons: 1,
  };
  target.dispatchEvent(new PointerEvent("pointerdown", { ...init, clientX: x, clientY: y }));
  if (hold) await new Promise((res) => setTimeout(res, hold));
  for (let i = 1; i <= 4; i++)
    target.dispatchEvent(
      new PointerEvent("pointermove", {
        ...init,
        button: -1,
        clientX: x + (dx * i) / 4,
        clientY: y + (dy * i) / 4,
      }),
    );
  await new Promise((res) => requestAnimationFrame(() => res(null)));
  if (end)
    target.dispatchEvent(
      new PointerEvent("pointerup", { ...init, buttons: 0, clientX: x + dx, clientY: y + dy }),
    );
}
