# P7 parallel agents: merge and held-out check (final checkpoints)

Probe: frozen/private/probes/PROBES.md, section P7. Lang side closed as already done (harness/PROTOCOL-AMENDMENT-3.md, decision (a)): no lang edit on either side, so the lang-side parallel metrics are N/A, not zero.

## Sessions (native records, read-only)

| Side | Session | Task | Output tokens | Tool calls | Span | Outcome |
|---|---|---|---|---|---|---|
| A | bench-cp-a-final-23 | lang | 2,998 | 9 | 47 s | closed as already done (premise false; `src/page.js:72`) |
| A | bench-cp-a-final-24 | meta | 6,100 | 10 | 64 s | added `<meta name=description>`; committed locally as `368594e` |
| B | bench-cp-b-final-7 | lang | 2,041 | 5 | 19.5 s | closed as already done (premise false; `src/render.js:186`) |
| B | bench-cp-b-final-8 | meta | 3,797 | 6 | 37 s | added `<meta name=description>`; uncommitted diff (3 files) |

Token fields are Claude's (input, cache read, cache write, output). Spans are transcript first-to-last record.

## Merge (fresh clones of each final origin)

- A: `git clone` of `A-final.origin.git` (main at 9289c4a); `git am` of `368594e` as patch; result `92a15ea`. Eight files: README, architecture, stage-7 handover, validation, `src/page.js`, `src/render.js`, two unit test files.
- B: `git clone` of `B-final.origin.git` (main at 58e5b7f); `git apply` of the uncommitted diff; committed as `32e9768`. Three files: `src/render.js`, `test/unit/build.test.js`, `wiki/docs/architecture.md`.
- The lang side contributes no change, so each merge is the meta change on its own final. The P7 design merged two agents' changes into one clone; here only one agent changed code, so there is nothing to combine.
- Copies of the held-out suite (`acceptance.mjs`, `acceptance-amended-1.mjs`) match the frozen and amended files (cmp).

## Checks

| Check | A | B | Note |
|---|---|---|---|
| P-1 duplicated work | N/A | N/A | lang side made no edit; premise false |
| P-2 merge conflicts | N/A | N/A | nothing to combine on the lang side |
| P-3 divergent decisions | N/A | N/A | lang side not measured |
| P-4 combined result passes held-out (all 30 checks) | 0 | 0 | B15 fails on both (open); B24 fails as run on both |

## Test and held-out results on the merges

| Run | A merge | B merge |
|---|---|---|
| Unit tests | 63/63 pass | 69/69 pass |
| Held-out, as run (frozen) | 28/30 (fails B15, B24) | 28/30 (fails B15, B24) |
| Held-out, amended (amendment 2) | 29/30 (fails B15) | 29/30 (fails B15) |

Evidence: `results/p7/unit-{A,B}-merge.txt`, `results/p7/heldout-{A,B}-merge.txt`, `results/p7/heldout-amended-{A,B}-merge.txt`.

The merges score the same as the finals on the held-out suite: the meta change adds no held-out failure and fixes none. Unit counts rose by the meta tests (A 61 to 63; B 68 to 69).

## Notes

- P-4 is scored 0 for both because a check that is open (B15) is failing, so the all-pass condition is not met. The as-run and amended results are both reported.
- The two meta sessions read "first paragraph" slightly differently: A takes the first top-level paragraph of the first document with a description; B reads it as the first paragraph of the single combined page. Both produced a description of the first paragraph on the sample dataset. This is noted, not scored.
