// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ariaKeyShortcuts,
  matchesHotkey,
  shortcutKeys,
  useApple,
  useHotkey,
} from "../../src/foundations/hotkey";

afterEach(cleanup);

function Listen({ combo, onHit }: { combo: string | false; onHit: () => void }) {
  useHotkey(combo, onHit);
  return (
    <div>
      <input aria-label="field" />
      <div data-cy-hotkeys="off">
        <input aria-label="editor" />
      </div>
      <button type="button">elsewhere</button>
    </div>
  );
}

describe("useHotkey", () => {
  it("matches modifiers exactly, with mod meaning Control off Apple platforms", () => {
    const at = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);
    expect(matchesHotkey("mod+k", at({ key: "k", ctrlKey: true }))).toBe(true);
    expect(matchesHotkey("mod+k", at({ key: "K", ctrlKey: true }))).toBe(true);
    expect(matchesHotkey("mod+k", at({ key: "k", ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(matchesHotkey("mod+k", at({ key: "k" }))).toBe(false);
    expect(matchesHotkey("shift+?", at({ key: "?", shiftKey: true }))).toBe(true);
  });

  it("matches by physical key when the layout or a modifier changes the character", () => {
    const at = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);
    // Option+K on macOS types "˚"; Shift+1 types "!".
    expect(matchesHotkey("alt+k", at({ key: "˚", code: "KeyK", altKey: true }))).toBe(true);
    expect(matchesHotkey("shift+1", at({ key: "!", code: "Digit1", shiftKey: true }))).toBe(true);
    expect(matchesHotkey("alt+k", at({ key: "˚", code: "KeyJ", altKey: true }))).toBe(false);
    // A letter the layout really types wins over its position: Ctrl+A on AZERTY (code KeyQ) is not mod+q.
    expect(matchesHotkey("mod+q", at({ key: "a", code: "KeyQ", ctrlKey: true }))).toBe(false);
    expect(matchesHotkey("mod+a", at({ key: "a", code: "KeyQ", ctrlKey: true }))).toBe(true);
  });

  it("accepts + as the key", () => {
    const at = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);
    expect(matchesHotkey("mod++", at({ key: "+", code: "Equal", ctrlKey: true }))).toBe(true);
    expect(matchesHotkey("+", at({ key: "+" }))).toBe(true);
    expect(matchesHotkey("mod++", at({ key: "-", ctrlKey: true }))).toBe(false);
  });

  it("fires from anywhere, including text fields when the combo has a modifier", () => {
    const hit = vi.fn();
    const { getByLabelText, getByText } = render(<Listen combo="mod+k" onHit={hit} />);
    fireEvent.keyDown(getByText("elsewhere"), { key: "k", ctrlKey: true });
    fireEvent.keyDown(getByLabelText("field"), { key: "k", ctrlKey: true });
    expect(hit).toHaveBeenCalledTimes(2);
  });

  it("leaves plain keys to text fields, and respects data-cy-hotkeys=off", () => {
    const hit = vi.fn();
    const { getByLabelText, getByText, rerender } = render(<Listen combo="/" onHit={hit} />);
    fireEvent.keyDown(getByLabelText("field"), { key: "/" });
    expect(hit).not.toHaveBeenCalled();
    fireEvent.keyDown(getByText("elsewhere"), { key: "/" });
    expect(hit).toHaveBeenCalledTimes(1);
    rerender(<Listen combo="mod+k" onHit={hit} />);
    fireEvent.keyDown(getByLabelText("editor"), { key: "k", ctrlKey: true });
    expect(hit).toHaveBeenCalledTimes(1);
  });

  it("ignores keys that belong to an input method's composition, Safari's keyCode 229 included", () => {
    const hit = vi.fn();
    const { getByText } = render(<Listen combo="mod+k" onHit={hit} />);
    fireEvent.keyDown(getByText("elsewhere"), { key: "k", ctrlKey: true, isComposing: true });
    fireEvent.keyDown(getByText("elsewhere"), { key: "k", ctrlKey: true, keyCode: 229 });
    expect(hit).not.toHaveBeenCalled();
    fireEvent.keyDown(getByText("elsewhere"), { key: "k", ctrlKey: true });
    expect(hit).toHaveBeenCalledTimes(1);
  });

  it("ignores events already handled, and can be switched off", () => {
    const hit = vi.fn();
    const { getByText, rerender } = render(<Listen combo="mod+k" onHit={hit} />);
    const target = getByText("elsewhere");
    target.addEventListener("keydown", (e) => e.preventDefault(), {
      once: true,
    });
    fireEvent.keyDown(target, { key: "k", ctrlKey: true });
    expect(hit).not.toHaveBeenCalled();
    rerender(<Listen combo={false} onHit={hit} />);
    fireEvent.keyDown(target, { key: "k", ctrlKey: true });
    expect(hit).not.toHaveBeenCalled();
  });
});

describe("shortcut key caps", () => {
  it("names the keys for the platform", () => {
    expect(shortcutKeys("mod+shift+k", true)).toEqual(["Cmd", "Shift", "K"]);
    expect(shortcutKeys("mod+shift+k", false)).toEqual(["Ctrl", "Shift", "K"]);
    expect(shortcutKeys("alt+f10", true)).toEqual(["Option", "F10"]);
    expect(shortcutKeys("meta+arrowup", false)).toEqual(["Win", "Up"]);
    expect(shortcutKeys("shift+?", false)).toEqual(["Shift", "?"]);
    expect(shortcutKeys("mod++", false)).toEqual(["Ctrl", "+"]);
    expect(shortcutKeys("escape", false)).toEqual(["Esc"]);
    expect(shortcutKeys("pageDown", false)).toEqual(["PageDown"]);
    // Without a platform given, it asks this one (jsdom is not Apple).
    expect(shortcutKeys("mod+k")).toEqual(["Ctrl", "K"]);
  });
  it("writes caps as aria-keyshortcuts", () => {
    expect(ariaKeyShortcuts(["Cmd", "Shift", "K"])).toBe("Meta+Shift+K");
    expect(ariaKeyShortcuts(["Option", "Up"])).toBe("Alt+ArrowUp");
  });
});

describe("useApple", () => {
  it("knows the platform on a client render's first commit, without a second render", () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const seen: boolean[] = [];
    const Probe = () => {
      const apple = useApple();
      seen.push(apple);
      return <span>{apple ? "apple" : "other"}</span>;
    };
    const commits: string[] = [];
    render(
      <Profiler id="probe" onRender={(_, phase) => commits.push(phase)}>
        <Probe />
      </Profiler>,
    );
    expect(commits).toEqual(["mount"]);
    expect(seen).toEqual([true]);
    vi.restoreAllMocks();
  });
});
