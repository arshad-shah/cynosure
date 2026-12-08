# tools/cli (`cy`)

Built on `@arshad-shah/clif`. Commands live in `index.ts`; logic lives in pure, tested functions in `lib/` (`check.ts`, `scaffold.ts`, `progress.ts`).

- Every new convention becomes a rule in `lib/check.ts` with a test in `tests/unit/cli/cli.test.ts` that fails on a violating fixture in a sandbox copy of the repo.
- Rules that read story files parse them as CSF Next (`csfNextRules` in `check.ts`): the meta is the object passed to `preview.meta(...)`, so file-wide tags (`serial`) are read from it, not from text between markers. The `cy new component` stories template is CSF Next too, and the scaffold test typechecks it.
- Generators are deterministic and refuse to overwrite. Generated code contains `TODO(cy)` markers that `cy check` reports until replaced.
- Never make `cy check` lenient to get a commit through; fix the code.
