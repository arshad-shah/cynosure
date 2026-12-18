# Testing

- **Stories are tests.** `pnpm test:stories` runs every story's play function in Vitest browser mode on Chromium, Firefox and WebKit (`stories` project), plus touch-tagged stories on a touch + mobile Chromium (`touch` project), one engine at a time: `test:stories:chromium` (with `touch`), `test:stories:firefox`, `test:stories:webkit`. Every story is also axe-checked (`a11y.test: "error"`).
- **Each story runs once per engine.** `pnpm coverage` is the Chromium pass: unit, Preact, `stories`, `touch` and `serial` with the 95% floor. `pnpm verify` runs it, then `test:stories:firefox` and `test:stories:webkit`. CI does the same in parallel jobs (`coverage`, and `stories` for Firefox and WebKit); its `visual` job runs Chromium again only for the screenshots, since `VITE_CY_VISUAL=1` renders stories differently. Browser builds are cached per Playwright version; every browser job installs the system packages of all three engines, so fonts match the baselines.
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
- **Visual:** stories tagged `visual` get screenshot comparison in CI (`VITE_CY_VISUAL=1`, Chromium on Linux, baselines in `__screenshots__/`): light, dark, and dark with more contrast. Baselines are refreshed by the `visual-baselines` workflow, run by hand on the branch (Actions, or `gh workflow run visual-baselines.yml --ref <branch>`): it commits new Chromium baselines there. Do this whenever a change moves pixels in a `visual` story.
- **Media features:** `emulateMedia({ reducedMotion, contrast })` (`src/test/media.ts`) emulates `prefers-reduced-motion` and `prefers-contrast` through a Playwright command of the Vitest run; tag such stories `"!dev"` (it resolves false in the published Storybook) and put the features back with `null` in a `finally`.
- **Serial stories:** emulated media features, the real pointer and real keys act on the whole browser page, and test files run in parallel frames of one page, so one file's "reduce motion" reached every file beside it (WebKit, 2026-11-13). A story file that calls `emulateMedia`, `realHover` or `pressKey` is tagged `"serial"` in its meta (`cy check` rule `serial-stories`) and runs in the `serial` project, one file at a time; `test:stories`, `test:visual` and `coverage` include it.
- **Scrollbar stories:** Playwright hides scrollbars in headless Chromium, so a layout that shifts when a classic scrollbar takes its space passes there. A story tagged `"scrollbars"` runs again in the `scrollbars` project, Chromium with scrollbars shown; `test:stories:chromium` and `coverage` include it.
- **Real hover:** Testing Library's `userEvent.hover` only dispatches events, so CSS `:hover` never applies. `realHover(el, over?)` (`src/test/hover.ts`) moves the real pointer through the Vitest run's provider; it resolves false in the published Storybook, so tag such stories `"!dev"`.
- **Real keys:** `userEvent.keyboard` sends synthetic events, which never start the browser's own behaviour (scrolling a focused region with Page Down). `pressKey("PageDown")` (`src/test/keys.ts`) presses a real key through Playwright in the Vitest run; it resolves false in the published Storybook, where the story stops checking what only a real key does (ScrollArea's keyboard story).
- **The bridge:** those three helpers reach the functions `.storybook/vitest.setup.ts` puts on `globalThis` (`cyHover`, `cyPressKey`, `cyEmulateMedia`) through `bridge(name)` in `src/test/bridge.ts`, which declares their types once. A new whole-page helper adds its function there, not another cast. The run's story hooks travel the same way (`cyBeforeEach`, `cyAfterEach`, called by the `vitestRun` addon in the preview): Storybook 11 applies the project annotations itself, so the setup file never calls `setProjectAnnotations`. That addon is listed before the a11y addon because Storybook runs `afterEach` hooks last-registered first: the a11y check must read the story before the screenshots flip its theme to dark. On macOS WebKit `pressKey("Tab")` holds Option, as Safari needs to Tab onto buttons.
- **From Storybook:** the sidebar's test button and the MCP `test-run` tool (`docs/coding-agents.md`) run Vitest's `storybook` project: Chromium, one file at a time, touch stories left out. Quick checks; `pnpm test:stories` is the gate.
- **Overlays:** after opening, call `shownFully(el)` (`src/test/settle.ts`): open is not the same as visible. Entrances use `@keyframes`, never `@starting-style`.
- **Transitions:** never read a colour, opacity or position mid-transition. Wait for it to settle (`waitFor`, up to 3 seconds on CI), and compare colours as painted RGBA with alpha, since engines serialise colours differently.
- **Unit:** `pnpm test` for pure logic (tokens, CLI, Preact compat).
- **React 18:** `pnpm test:react18` runs a few core components on React 18 (`tests/react18`, its own install), the oldest supported peer.
- **Preact 10:** `pnpm test:preact10` runs the core components a Preact product uses on Preact 10 through `preact/compat` (`tests/preact10`, its own install). The `preact` project covers Preact 11.
- **MV3 extension:** `pnpm test:extension` (after `pnpm build`) bundles the built package into an unpacked extension (`tests/extension`) and drives it in Chromium: a content-script shadow root on a page with a strict CSP and hostile CSS, with the top-layer overlays, focus return and trapping, `useHotkey`, CommandPalette's shortcut, the page's own keys, and touch and pen drags. Firefox and Edge have a manual checklist in `tests/extension/AGENTS.md`.
- **Published Storybook:** before telling Arshad the site is fine, build it (`pnpm build-storybook`) and load every story under `/storybook/` (published at `/cynosure/storybook/`); play functions run there too and show as errors when they fail.
- Never weaken a test to pass. Write the failing test first.
- **Size budgets:** `pnpm size` (after `pnpm build`) checks `.size-limit.json` with size-limit's esbuild plugin, so each budget is the real cost of an import: `"Tabs"` imports `{ Tab, TabList, TabPanel, Tabs }` from `dist/index.js`, and the bundler follows every module it reaches, `@arshad-shah/detent` included (apps pay for it); React and React DOM are left out (the app's own). Each component has a second budget, `"<Name> CSS"`: the stylesheets `dist/styles/manifest.json` lists for it (its own, `base.css`, and those of the components it renders), gzipped. `tools/size-css.ts` runs first and fails when a CSS budget's files differ from the manifest's, printing the list to use. Limits are the measured size plus about 3%; when a change grows a component, raise its limit to what `pnpm size` prints plus 3% in the same change. `pnpm cy new component` adds both budgets.

**Storybook's test panel** (the Vitest addon in `pnpm storybook`) runs one story project: Chromium, every story but the `touch` ones. The addon renames each project that uses its plugin to `storybook:<configDir>`, so `vitest.config.ts` drops the split `serial`, `touch` and `scrollbars` projects when `VITEST_STORYBOOK=true`. Run those from the command line (`--project serial`, `--project touch`, `--project scrollbars`).
