# Testing

- **Stories are tests.** `pnpm test:stories` runs every story's play function in Vitest browser mode on Chromium, Firefox and WebKit (`stories` project), plus touch-tagged stories on a touch + mobile Chromium (`touch` project). Every story is also axe-checked (`a11y.test: "error"`).
- **Story format: CSF Next** (Storybook's CSF factories). A story file builds its meta from the preview and each story from the meta; nothing is exported by default, and `cy check` (rule `csf-next`) fails any other shape:

  ```tsx
  import { expect, fn } from "storybook/test";
  import preview from "../../../.storybook/preview";
  import { Button } from "./Button.js";

  const meta = preview.meta({
    title: "Components/Controls/Button",
    component: Button,
    tags: ["serial"], // file-wide tags live on the meta
    args: { children: "Save", onClick: fn() },
  });

  export const Primary = meta.story({
    tags: ["visual"],
    play: async ({ canvas, args, userEvent }) => {
      await userEvent.click(canvas.getByRole("button", { name: "Save" }));
      await expect(args.onClick).toHaveBeenCalledOnce();
    },
  });
  ```

  Stories are typed against the preview (its addons, globals and the component's props). Args are the component's prop types, so a spy from `fn()` passed to a wrapper with a narrower callback is cast at that call. A story built by a helper (`rootAttributesStory`, `blockingStory`) is `meta.story(helper(...))`. Docs pages (`<Name>.mdx`) still use `<Meta of={Stories} />` and `<Canvas of={Stories.Name} />`.
- **Behaviour only.** Each test names a behaviour and fails if it breaks. Typical set per component: pointer, keyboard, touch, focus, values, disabled, labels, RTL, hostile host, shadow root.
- **Hostile host:** `computeUnderHostileHost(root, selector, props)` compares computed styles with and without aggressive host CSS (Tailwind preflight + globals).
- **Touch stories** are tagged `["touch", "!dev"]`: they run in the `touch` project and stay off the published Storybook, where a desktop pointer would fail them (`cy check` rule `touch-hidden`). Hit areas are checked on the invisible `::before`, and the visible control must not move.
- **Visual:** stories tagged `visual` get screenshot comparison in CI (`VITE_CY_VISUAL=1`, Chromium on Linux, baselines in `__screenshots__/`): light, dark, and dark with more contrast. Baselines are refreshed by the `visual-baselines` workflow: run it manually, or push a commit to `next` whose message contains `[baselines]` (do this whenever a change moves pixels in a `visual` story).
- **Media features:** `emulateMedia({ reducedMotion, contrast })` (`src/test/media.ts`) emulates `prefers-reduced-motion` and `prefers-contrast` through a Playwright command of the Vitest run; tag such stories `"!dev"` (it resolves false in the published Storybook) and put the features back with `null` in a `finally`.
- **Serial stories:** emulated media features, the real pointer and real keys act on the whole browser page, and test files run in parallel frames of one page, so one file's "reduce motion" reached every file beside it (WebKit, 2026-11-13). A story file that calls `emulateMedia`, `realHover` or `pressKey` is tagged `"serial"` in its meta (`cy check` rule `serial-stories`) and runs in the `serial` project, one file at a time; `test:stories`, `test:visual` and `coverage` include it.
- **Real hover:** Testing Library's `userEvent.hover` only dispatches events, so CSS `:hover` never applies. `realHover(el, over?)` (`src/test/hover.ts`) moves the real pointer through the Vitest run's provider; it resolves false in the published Storybook, so tag such stories `"!dev"`.
- **Real keys:** `userEvent.keyboard` sends synthetic events, which never start the browser's own behaviour (scrolling a focused region with Page Down). `pressKey("PageDown")` (`src/test/keys.ts`) presses a real key through Playwright in the Vitest run; it resolves false in the published Storybook, where the story stops checking what only a real key does (ScrollArea's keyboard story).
- **The bridge:** those three helpers reach the functions `.storybook/vitest.setup.ts` puts on `globalThis` (`cyHover`, `cyPressKey`, `cyEmulateMedia`) through `bridge(name)` in `src/test/bridge.ts`, which declares their types once. A new whole-page helper adds its function there, not another cast. The run's story hooks travel the same way (`cyBeforeEach`, `cyAfterEach`, called by the preview's `beforeEach`/`afterEach`): Storybook 11 applies the project annotations itself, so the setup file never calls `setProjectAnnotations`.
- **From Storybook:** the sidebar's test button and the MCP `test-run` tool (`docs/coding-agents.md`) run Vitest's `storybook` project: Chromium, one file at a time, touch stories left out. Quick checks; `pnpm test:stories` is the gate.
- **Overlays:** after opening, call `shownFully(el)` (`src/test/settle.ts`): open is not the same as visible. Entrances use `@keyframes`, never `@starting-style`.
- **Transitions:** never read a colour, opacity or position mid-transition. Wait for it to settle (`waitFor`, up to 3 seconds on CI), and compare colours as painted RGBA with alpha, since engines serialise colours differently.
- **Unit:** `pnpm test` for pure logic (tokens, CLI, Preact compat).
- **React 18:** `pnpm test:react18` runs a few core components on React 18 (`tests/react18`, its own install), the oldest supported peer.
- **Published Storybook:** before telling Arshad the site is fine, build it (`pnpm build-storybook`) and load every story under `/storybook/`; play functions run there too and show as errors when they fail.
- Never weaken a test to pass. Write the failing test first.
