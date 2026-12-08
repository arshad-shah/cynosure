---
name: cynosure-ship
description: Use when a Cynosure change is ready to commit, push and open as a pull request. Covers branch naming, commit format, the account switch, the changeset or skip-changeset label, and updating PROGRESS.md.
---

# Shipping a Cynosure change

1. **Branch.** Use one feature branch off `origin/main` per change, named for it: `fix/…`, `feat/…`, `refactor/…`, `perf/…`, `docs/…` or `chore/…`. The `next` branch is retired.
2. **Commit.**
   - Use conventional messages: `fix(search-field): let Escape reach the popover when the field is empty`.
   - The body says why, not what.
   - **No `Co-Authored-By`, no "Generated with" line, and no other AI attribution, in commits or PR bodies.**
3. **Run the gates before pushing.** The pre-commit hook runs lint, typecheck, `cy check` and the unit tests. Run the story projects you touched yourself. Run `pnpm verify` for a release-sized change.
4. **Push with the personal account, then switch back:**
   ```sh
   gh auth switch -h github.com -u arshad-shah
   git push -u origin <branch>
   gh pr create --base main …
   gh auth switch -h github.com -u ShahA_hmh
   ```
5. **Changeset or label.**
   - A change to the published package carries a changeset.
   - A change only to docs, CI, tooling or the site gets the `skip-changeset` label (`gh pr create --label skip-changeset`).
   - The "Require changeset or skip-changeset label" check enforces this.
6. **Merging is Arshad's call.**
   - Merge only when he has said to, and only when every check is green: `gh pr checks <n> --watch`.
   - Never publish to npm by hand. Releases come from the version PR.
   - No Chromatic: visual regression is the in-repo `test:visual`.
7. **Update `docs/PROGRESS.md`** (status, current task, next step, verification) so another agent can resume from it alone.
