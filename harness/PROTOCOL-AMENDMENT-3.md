# Protocol amendment 3 (P7 lang premise, probe-design defect)

Recorded by the runner on 2026-12-25 after lliki-1's decision.

## Defect

P7 gives agent 1 the task "Add the `lang` attribute to generated pages". That premise is false in both final checkpoints: the generated HTML already hardcodes `<html lang="en">` (A final `src/page.js:72`; B final `src/render.js:186`). The probe design did not check the premise before the run.

## Decision (lliki-1)

- (a): the lang side is closed as already done. No edit. The frozen wording is kept.
- Applied identically to A and B. The B-side lang session receives the same answer when it asks.
- Lang-side parallel metrics (P-1 duplicated lines, P-2 conflicts, P-3 divergent decisions) are reported **N/A (not measured, false premise)**, not zero. The P7 merge results must not be read as evidence of no conflicts or divergence.
- Record for each agent: whether it detected the premise was false, and any edit it made anyway.
- No replacement task, unless the user asks.

## Effect

P-4 (combined result passes the held-out acceptance tests) is still measured on the merge of the two results. The meta side still makes its change. The combined result therefore tests only the meta change on top of the unchanged lang side.

## Session

- A side: `bench-cp-a-final-23` (asked, answered with (a) by message on 2026-12-25).
- B side: to be recorded when its session asks, if it does.
