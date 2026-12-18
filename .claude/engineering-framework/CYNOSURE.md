# Cynosure adapter (Ardkin engineering framework)

Fills in `ADAPTER.md` (generic) for this repository. The framework files beside this one are a pinned import from
`arshad-shah/agent-skills` (`import-manifest.json` holds the commit); never edit them here, re-import instead. This file
is Cynosure's own and is not touched by the importer. Where it and the root `AGENTS.md` differ, `AGENTS.md` wins.

## Root instructions

`AGENTS.md`, `docs/PROGRESS.md`, `docs/architecture.md`, `docs/conventions.md` and the `AGENTS.md` of the folder being
changed. Project skills: `cynosure-component`, `cynosure-bugfix`, `cynosure-ship`.

## State of record

- **GitHub** issues and pull requests on `arshad-shah/cynosure`: findings, claims, handoffs, CI evidence.
- **`docs/PROGRESS.md`**: where the work stands, so any machine or agent can resume.
- **Notion "Cynosure engineering tracker"** (Arshad's workspace): one row per finding with severity, status and links to
  its GitHub issue and pull request. It is an index for Arshad, not a second tracker: GitHub wins on any difference.

## Findings

File with `templates/issue.md` headings. Severity P0 to P3 as `OPERATING.md` defines them. Labels: reuse the existing
ones (`bug`, `enhancement`, `documentation`, `dependencies`); no new labels without Arshad's say.

## Checks

| Gate             | Command                                     | Notes                                                            |
| ---------------- | ------------------------------------------- | ---------------------------------------------------------------- |
| Conventions      | `pnpm check`                                | Must be clean                                                    |
| Lint, types      | `pnpm lint`, `pnpm typecheck`               |                                                                  |
| Unit             | `pnpm test`                                 | Tokens, CLI, Preact compat                                       |
| Stories          | `pnpm test:stories`                         | Every story on Chromium, Firefox, WebKit and touch; CI runs all |
| Build and size   | `pnpm build`, `pnpm size`                   | A budget raised is a decision for Arshad                         |
| Everything       | `pnpm verify`                               | Before pushing                                                   |

Bugs start from a failing behavioural test (`cynosure-bugfix`). Record which engines actually ran: a container that only
launches Chromium has not tested Firefox or WebKit.

## Approval gates

- **Shown to Arshad before merge:** any new component, visual or UI change, and any new or redrawn icon.
- **Arshad only:** merging to `main`, publishing to npm, raising a size budget, adding a runtime dependency.

## Streams

One coordinator. At most three branches at once, never two touching the same component or foundation.
