# tests/extension

Cynosure in a real MV3 content script (#214). The built package (`dist/`) is bundled into an unpacked extension that
renders into an open shadow root on a page it does not own:

- **The page** (`page/`) is served with a strict CSP (`style-src 'self'; script-src 'self'`, nothing inline), the
  hostile CSS of `src/test/hostile.ts` (written into `page/hostile.css` by `build.mjs`, so it has one source) plus
  `page/extra.css` (10px root font, transformed body, `!important` globals, a layer on z-index 2147483647), and a
  script that counts its own `j` key presses and records CSP violations.
- **The extension** (`extension/`, `content.tsx`) adopts `createStyleSheet()` and renders Popover, Tooltip, Select,
  Combobox, Menu, Dialog, Sheet, Toast, Slider, CommandPalette and a `useHotkey` combo. What the test cannot read by
  role it reads from `data-*` attributes on the shadow host.
- **The test** (`extension.test.ts`) runs in Node and drives Chromium through Playwright: extensions need a persistent
  context, which Vitest's browser mode does not give. Touch and pen drags go through the DevTools protocol, so
  `pointerType` is real.

`pnpm test:extension` needs `pnpm build` first (it bundles `dist/`). CI runs it in the `extension` job.
`content.tsx` is left out of `pnpm typecheck` (root `tsconfig.json`), which runs before the build; the bundle step
fails on a wrong import instead.

## Manual checklist (Firefox and Edge)

Chrome and Edge removed the flags Playwright uses to side-load extensions, and Playwright cannot load one into
Firefox, so these engines are checked by hand. Build once (`pnpm build && node tests/extension/build.mjs`), serve
`page/` with the CSP header (any static server that sets
`Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'`), and load `extension/`:

- **Edge:** `edge://extensions`, Developer mode, "Load unpacked", pick `tests/extension/extension`.
- **Firefox:** `about:debugging#/runtime/this-firefox`, "Load Temporary Add-on", pick `extension/manifest.json`.
  Firefox MV3 content scripts need host permission for the page: grant it from the extensions menu.

Then, on `http://127.0.0.1:<port>/`:

1. The fixture row is styled (sans font, normal buttons) under the page's red serif text; the console shows no CSP
   violation.
2. Filters opens its popover over the grey page layer; Escape closes it and focus is back on Filters.
3. Tab to Export: the tooltip shows. Fruit picks Pear. Fruit search filters to Plum on "plu".
4. Actions, then Delete: the menu closes and focus is back on Actions.
5. Edit profile opens a modal above the page layer; Tab cycles inside it (and through the browser's own UI);
   Escape closes it and focus is back on Edit profile. Settings opens the sheet from the end.
6. Save shows the "Saved" toast above the page layer, bottom end.
7. Ctrl+Shift+Y (Command on macOS) with focus on the page and with focus in the fixture: `data-hotkey` on
   `<cynosure-fixture>` counts both. Ctrl+K opens the palette; "prev" and Enter runs Toggle preview.
8. With focus on the page, `j` still reaches it: `data-page-keys` on `<html>` counts it.
9. On a touch screen or with a pen, drag the Opacity thumb: it follows.

Record the date, browser version and result in `docs/PROGRESS.md` under Verification.
