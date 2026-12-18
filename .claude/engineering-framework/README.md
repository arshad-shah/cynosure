# Ardkin Engineering System
Version 1.0.0. GitHub is the durable source of engineering state. This is a lightweight operating model, not an always-running orchestrator.
## Start
1. Read OPERATING.md and the relevant project adapter under projects/.
2. Run an import dry-run from this repository: `python3 scripts/import-engineering.py --project-root /path/to/project --adapter nacre`.
3. Review the paths; repeat with `--apply`. The project receives .claude/skills and .claude/engineering-framework. Existing files are never silently overwritten.
4. Add the short bootstrap from IMPORT.md to the project's CLAUDE.md (once, after reviewing existing instructions); commit through a project PR.
5. Run the initial read-only audit, then agree on a single coordinator and start the next eligible work.
## Source of truth
- Framework repository: versioned reusable skills, policy, templates, adapters.
- Product repository: code, project-specific architecture decisions, issue/PR state, verified handoffs, release evidence summaries. A PR links its issue and exact head/base SHA.
- CI runner: transient full logs/artifacts and caches; GitHub holds links, hashes and redacted summaries, not secrets or large binaries.
- GitHub Issues/PRs are the queue, not a second database. No Notion dependency, paid workflow, external service, or new public endpoint.
## Files
- OPERATING.md: coordination, lifecycle and guards.
- EVIDENCE.md: outcome and acceptance contract.
- IMPORT.md: Claude project bootstrap/import directions.
- templates/: issue, claim, PR, handoff and release evidence.
- projects/nacre/: Nacre-specific conventions and safeguards.
- ../skills/engineering-*/SKILL.md: focused skills; reuse existing code-check and pr-review where applicable.
- ../scripts/engineering-status.py: read-only Markdown view of GitHub state (requires authenticated gh CLI).
## Verification
`python3 -m unittest discover -s tests -p 'test_engineering*.py'`.
No framework script modifies issues, merges PRs, changes billing or starts CI. Agents use existing authorized repository operations and obey project-specific restrictions.
