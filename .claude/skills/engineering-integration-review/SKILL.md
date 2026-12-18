---
name: engineering-integration-review
description: Independently review a PR before integration; use for merge/split/hold recommendations and post-merge checks.
---
# engineering integration review
Use existing pr-review and code-check when installed. Compare exact diff, issue acceptance, tests, architecture, concurrency/ownership and security boundaries. Check current base and required statuses; report independent versus self-review honestly. Recommend merge/split/hold based on evidence; no posting submitted review or merging without authorization. Revalidate candidate after base drift; coordinator serializes conflicts and verifies main. Output ranked findings, exact candidate SHA, gaps and verdict.
