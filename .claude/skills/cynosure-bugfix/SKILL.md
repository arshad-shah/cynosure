---
name: cynosure-bugfix
description: Use when fixing a bug in a Cynosure component, foundation, token or tool. The fix starts from a failing test, reuses the shared helper, and ships with a changeset.
---

# Fixing a Cynosure bug

1. **Reproduce it as a test that fails.**
   - A component's behaviour gets a `play` test in its `.stories.tsx`. Pure logic (tokens, sort, colour, CLI) gets a unit test in `tests/unit`.
   - Name the story after the behaviour, e.g. `EscapeInAnEmptyFieldClosesThePopover`, not after the bug.
   - Run it and see it fail for the reason you expect:
     - `pnpm css && CY_BROWSERS=chromium pnpm exec vitest run --project stories src/components/<Name>`
     - Use `--project touch` or `--project serial` for those tags. WebKit and Firefox are `CY_BROWSERS=webkit` and `CY_BROWSERS=firefox`.
2. **Find the root cause before changing code.**
   - If the cause is a hand-written copy of something a shared helper does (`src/foundations/AGENTS.md`), switch to the helper. Don't patch the copy.
   - If the helper itself is wrong, fix it there. Every user of it gets the fix.
3. **Fix it, then look for the same mistake nearby.** Grep for the pattern, e.g. `event.isComposing` instead of `isComposing(event)`. Fix every instance, each with a test.
4. **Add a changeset:** `.changeset/<kebab>.md` with `"@arshad-shah/cynosure": patch`. Write one plain paragraph a product developer understands: what was wrong, and what happens now.
5. **Update docs if documented behaviour changed:** the component README, its `.mdx`, or a folder `AGENTS.md`.
6. **Run the gates:** `pnpm check && pnpm lint && pnpm typecheck && pnpm test`, plus the story projects you touched. If `pnpm size` fails because the fix legitimately grew an entry, set the budget to the measured size and say so in the PR.

Never `git stash`, never `rm -rf`. If something is in the way, move it aside.
