# Cynosure: agent rules

Cynosure is **one** small, themeable, accessible UI package (`@arshad-shah/cynosure`) used by every Arshad Shah product: extensions, web apps and Astro sites. Products never build their own UI components; they import Cynosure and adjust tokens.

Read before working: `docs/PROGRESS.md` (where we are), `docs/architecture.md`, `docs/conventions.md`, and the `AGENTS.md` in the folder you are touching. The design and plans are in `docs/superpowers/`.

## Setup and commands

Node 24 (`.nvmrc`), pnpm via `packageManager` (installs refuse versions younger than 14 days).

| Command                                                                            | What it does                                                                       |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm install`                                                                     | Install; also sets the worktree's git hooks (`.githooks`)                          |
| `pnpm storybook`                                                                   | Workbench at http://localhost:6006 (theme, scale, accent and hostile-host toolbar) |
| `pnpm test`                                                                        | Unit tests (tokens, CLI, Preact compat)                                            |
| `pnpm test:stories`                                                                | Every story as a browser test on Chromium, Firefox, WebKit, plus the touch project |
| `pnpm check`                                                                       | `cy check`: every convention rule (must be clean)                                  |
| `pnpm lint` / `pnpm typecheck` / `pnpm build` / `pnpm size`                        | Gates                                                                              |
| `pnpm verify`                                                                      | All gates in order. Run before pushing.                                            |
| `pnpm cy new component <Name> --kind composite\|foundation --group <README group>` | Scaffold a component (never hand-create one); a composite needs `--group`          |
| `pnpm cy new icon <name> --from file.svg --category <category>`                    | Add a Facet icon                                                                   |
| `pnpm cy new token <component.token> --doc "…"`                                    | Add a component token                                                              |
| `pnpm cy progress`                                                                 | Print the current task and next step                                               |

## Agent setup (Claude Code)

Shared in `.claude/`, so every machine and agent works the same way:

- **Hooks** (`.claude/settings.json`):
  - At session start, `cy progress` prints the current task and next step.
  - After every Edit or Write, Biome formats the file (`.claude/hooks/format.mjs`).
- **Permissions:** the gates (`pnpm check`, `lint`, `test`…) and read-only git and `gh` commands run without prompting. `git stash`, `rm -rf`, `npm publish` and force-push are denied.
- **Skills** (`.claude/skills/`):
  - `cynosure-component`: adding components, icons, tokens and props.
  - `cynosure-bugfix`: failing test first, shared helper, changeset.
  - `cynosure-ship`: branch, commit, push, pull request.
- **Engineering framework** (`.claude/engineering-framework/`): the version-pinned Ardkin framework. Read its `OPERATING.md` and Cynosure's adapter, `CYNOSURE.md`, for audits, findings and multi-agent work; its `engineering-*` skills cover coordination, validation, review, release and handoff. GitHub issues and pull requests are the state of record; the Notion tracker only indexes them. Re-import from `arshad-shah/agent-skills` rather than editing the framework files.
- **Storybook MCP:** with `pnpm storybook` running, agents query components, props and stories, and run story tests, through the `storybook` MCP server at http://localhost:6006/mcp (registered in `.mcp.json`; its `test-run` tool runs story tests; `docs/coding-agents.md`).

## Non-negotiable rules

1. **Native interactive elements only in `src/foundations/`.** Composites use `Button`, `IconButton`, `TextField`… never `<button>`, `<a>`, `<input>`, `<select>`, `<details>`, `<dialog>`. Once a component exists, every other component reuses it. **No duplication:** before adding a component, check whether an existing one can take a prop instead; before writing behaviour (drag, slider keys, type-ahead, popover show/hide, clamp…), use the shared helper listed in `src/foundations/AGENTS.md`.
2. **No `title=`, no text or emoji glyphs as icons.** Icons are Facet SVGs via `<Icon>`.
3. **Every visual value is a token.** Component CSS reads `--cy-<component>-*` with a global `--cy-*` fallback. No hex or px literals outside `var()` fallbacks.
4. **Isolation.** Never write to `<html>`, `<head>` or `<body>` (except `CynosureTheme target="document"`). No inline `<script>`, no runtime style injection, no CSS imported from JS. Component roots never carry `.cy-reset`; they declare their own reset properties.
5. **Behavioural tests only.** Every story has play tests that fail when the behaviour breaks: pointer, keyboard, touch, focus, values, disabled, a11y, hostile host. No "renders" or snapshot-only tests. Write the failing test first.
6. **Touch and a11y.** Hit area ≥ 24px always, ≥ 44px on coarse pointers. WAI-ARIA APG patterns. Built-in strings are English and overridable through a typed `labels` prop.
7. **One runtime dependency: `@arshad-shah/detent`** (Arshad's own zero-dependency drag, reorder and resize library) for pointer dragging; use it (through `useDrag` in `src/foundations/drag.ts`) instead of hand-written drag code. Ask before adding any other.
8. **Docs move with code.** Every component has a README and a docs page; every folder rule lives in that folder's `AGENTS.md`.
9. **Own your styles, reuse components.** A component's one stylesheet (`<kebab-folder>.css`) styles only its own classes; to use another component's look, render it and set its tokens, never borrow or override its classes. Hidden text is `.cy-visually-hidden`. See "Ownership" in `docs/conventions.md` (`cy check` enforces it).

## Git, branches and publishing

- Work on a feature branch off `main` named for the change (`fix/…`, `feat/…`, `refactor/…`, `perf/…`, `docs/…`, `chore/…`) and open one pull request into `main` per branch. Commits are conventional (`feat(button): …`) and carry **no AI attribution** (no Co-Authored-By or "Generated with" lines).
- Push with the personal account: `gh auth switch -h github.com -u arshad-shah`, `git push`, then `gh auth switch -h github.com -u ShahA_hmh`.
- **Never** publish to npm, deprecate the old `cynosure-*` packages or merge to `main` without Arshad's explicit go-ahead.
- Storybook and the documentation site are published at https://docs.arshadshah.com/cynosure/ (Storybook under `/storybook/`). The `arshad-shah/docs` repository builds them with `pnpm build:site` from the Cynosure commit pinned in its `sources.json`; the release asks that repository to move the pin to the published commit (`tools/publish.sh`, a `docs-sync` dispatch; by hand with `node scripts/pin.mjs cynosure <sha>` there when the `DOCS_DISPATCH_TOKEN` secret is missing), so the site matches npm. Changes in the docs repository go through a pull request. The old address, cynosure.arshadshah.com, redirects there. `docs-live` fed the old site and is no longer moved.

## End of every session

Update `docs/PROGRESS.md` (status, current task, next step, decisions, verification), run `pnpm verify`, commit, push. Another machine or agent must be able to resume from `PROGRESS.md` alone.
