---
name: engineering-security
description: Adversarially review security and correctness at trust boundaries; use for permissions, storage, crypto, concurrency and isolation.
---
# engineering security
Use project threat model and architecture. Trace untrusted data and authority from entry to effect: capabilities, lifetime, revocation, IPC, parser bounds, memory safety, locking, resource exhaustion, failures and recovery. Verify cryptographic library use, key lifecycle and fail-closed paths rather than inventing algorithms. For OS work include DMA, page tables, guest boundaries and filesystem crash consistency. Report reproducible defects with safe evidence; do not exploit live or unauthorized systems. Use negative tests and failure injection in isolated approved environments. Separate verified finding from hypothesis, and require independent review on critical changes.
