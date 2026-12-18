# Evidence and acceptance
## Status vocabulary
- Planned: accepted requirement; no claim of implementation.
- Implemented: code present at a named commit.
- Integrated: working component connections demonstrated on named build.
- Tested: actual executed checks and outcomes (pass/fail/skip/not run).
- Hardware-verified: physical machine, hardware class, firmware, image SHA and observation recorded; QEMU is not hardware evidence.
- Release-ready: all applicable explicit project gates pass on a named immutable release candidate; missing evidence remains a blocker.
## Evidence schema
For every check: command or workflow/job URL, candidate SHA, base SHA if PR, environment/runner class (no private hostnames), OS/arch/toolchain, start UTC, duration, exit result, test count if known, output location/hash when available, limitations and reviewer. Redact secrets and personal information. No fabricated counts. Evidence from a different SHA is historical unless dependency/input equivalence is demonstrated.
## Merge/release gate
- Linked issue, acceptance criteria and review of diff.
- Required checks actually passed, not cancelled/skipped/missing.
- Relevant hostile inputs/failure conditions tested; failures remain visible until fixed.
- Latest merge candidate validated; post-merge check on main.
- Risk, known limitations, rollback/recovery path documented.
- Explicitly state independent review availability and results. Self-review is not independent.
- Release gate: immutable SHA, repeatable artifact digest, real hardware matrix if applicable, recovery/upgrade/rollback evidence, performance budgets measured, and owner release approval.
## Reporting
Use templates/release.md and the existing PR template; add concise evidence links rather than copy long logs. For local checks attach redacted summaries or durable links; record unavailable evidence honestly. No artifact retention changes without approval. Use GitHub's existing issue/PR status instead of maintaining duplicate records.
