---
name: cynosure-component
description: Use when adding a Cynosure component, icon or token, or adding a prop, slot or behaviour to an existing component. Covers reuse checks, scaffolding, tokens, stories with play tests, docs, size budget and changeset.
---

# Adding to Cynosure

The rules live in `AGENTS.md` (root), `docs/conventions.md`, and the `AGENTS.md` of the folder you touch. This is the order to apply them in.

## 1. Check that it does not exist already

- Read the README's `## Components` list and `src/foundations/AGENTS.md` (shared helpers).
- If a component can take a prop instead of a new component existing, add the prop.
- With `pnpm storybook` running, the Storybook MCP tools (`docs/coding-agents.md`) list every component and its props. Ask them before reading folders by hand.
- Behaviour (drag, roving focus, type-ahead, dismiss, clamp, controllable state, reorder, sort, live announcements) comes from the helper that already does it. A second copy fails review.

## 2. Scaffold, never hand-create

| Adding | Command |
| --- | --- |
| Component | `pnpm cy new component <Name> --kind composite --group "<README group>"` (or `--kind foundation`) |
| Icon | `pnpm cy new icon <name> --from file.svg --category <category>` |
| Token | `pnpm cy new token <component.token> --doc "…"` |

## 3. Write the failing story first

- Stories are CSF Next (`preview.meta(…)`, `meta.story(…)`; see `docs/testing.md`). Play tests drive real behaviour: pointer, keyboard (APG pattern), touch, focus, values, disabled and read-only, form reset, RTL, a11y, the hostile host. No "renders" or snapshot-only stories.
- Stories that emulate media or move the real pointer are tagged `serial`. Touch stories are tagged `touch` and `!dev`.
- Run the one file: `pnpm css && CY_BROWSERS=chromium pnpm exec vitest run --project stories src/components/<Name>`. Watch it fail.

## 4. Build it

- Only foundations render native interactive elements. A composite renders `Button`, `IconButton`, `TextField`…
- Every visual value is a `--cy-<component>-*` token with a global `--cy-*` fallback. The stylesheet styles only this folder's classes.
- Strings are English defaults behind a typed `labels` prop. Icons are Facet icons through `<Icon>`. No `title=`, no glyphs.
- Hit area is at least 24px, and at least 44px on coarse pointers.

## 5. Finish

- README props table and the `<Name>.mdx` docs page match the types.
- Add a changeset: `pnpm changeset` (patch for fixes, minor for features).
- `pnpm size`: if the entry grew on purpose, set its budget to the measured size in the same change.
- Gates: `pnpm check && pnpm lint && pnpm typecheck && pnpm test`, plus the story projects you touched. Then use the `cynosure-ship` skill.
