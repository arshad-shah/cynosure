# tests/preact10

Smoke tests of the library source on Preact 10 through `preact/compat`, the version Aperture CSS and Prism ship. The `preact` project in the root config covers Preact 11 (the repo's dev dependency); this fixture keeps the older major honest.

- Its own package and lockfile (`preact@10.29.8`), installed with `pnpm --dir tests/preact10 install`; `pnpm test:preact10` installs and runs it, and CI runs it beside the React 18 smoke tests.
- `vitest.config.ts` aliases every `react`/`react-dom` import, the library's included, to this folder's `preact/compat`. The first test asserts the version and that `react` is that compat, so a broken alias cannot pass silently.
- Keep it small: one behaviour per core component a Preact product uses (Button, TextField, Select, Slider, Switch, Tabs, Tree). Behaviour across browsers belongs in stories.
- jsdom has no `ResizeObserver`; the test stubs it, since layout is tested in stories.
