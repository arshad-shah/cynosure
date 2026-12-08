import type { EmulatedMedia } from "./media.js";

/** What the preview's `afterEach` hands the Vitest run about the story that just ran. */
export interface StoryRun {
  id: string;
  tags: string[];
  canvasElement: HTMLElement;
}

/**
 * What the Vitest run's setup file (.storybook/vitest.setup.ts) puts on `globalThis` for stories to act on the whole
 * page with: the real pointer (`realHover`), real keys (`pressKey`) and emulated media features (`emulateMedia`). The
 * run's own story hooks live there too (`cyBeforeEach`, `cyAfterEach`: focus the frame, park the pointer, take the
 * screenshots), and `.storybook/preview.tsx` calls them: Storybook 11 applies the project annotations itself, so the
 * setup file can no longer add hooks through `setProjectAnnotations`. None is there in the published Storybook, where
 * the helpers resolve false and the hooks do nothing.
 */
export interface Bridge {
  cyHover: (el: Element | null, over: boolean) => Promise<void>;
  cyPressKey: (key: string, shift?: boolean) => Promise<void>;
  cyEmulateMedia: (media: EmulatedMedia) => Promise<void>;
  cyBeforeEach: () => void;
  cyAfterEach: (story: StoryRun) => Promise<void>;
}

declare global {
  var cyHover: Bridge["cyHover"] | undefined;
  var cyPressKey: Bridge["cyPressKey"] | undefined;
  var cyEmulateMedia: Bridge["cyEmulateMedia"] | undefined;
  var cyBeforeEach: Bridge["cyBeforeEach"] | undefined;
  var cyAfterEach: Bridge["cyAfterEach"] | undefined;
}

/** The setup file's function of that name, or undefined where the run registers none (the published Storybook). */
export const bridge = <K extends keyof Bridge>(name: K): Bridge[K] | undefined =>
  globalThis[name] as Bridge[K] | undefined;
