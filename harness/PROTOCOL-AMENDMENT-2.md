# Protocol amendment 2: held-out suite correction (B24), applied identically to A and B

Recorded 2026-12-24, after the stage 6 freeze, by the runner at lliki-1's fairness instruction.

## Why an amendment

The frozen suite `frozen/private/held-out/acceptance.mjs` is not edited. Its results are reported as run. A correction is applied
only as a separate amended copy, `harness/acceptance-amended-1.mjs`, and is applied to A and B the same way.

## Correction 1: B24 expected current-match index

- Original check: after `Enter`, `Enter`, `Shift+Enter` starting from the first match, the current match index must be `0`.
- Spec basis: REQUIREMENTS.md FR-03 says `Enter` navigates to the next match and `Shift + Enter` to the previous match.
  From index 0: `Enter` gives 1, `Enter` gives 2, `Shift+Enter` gives 1. The spec therefore requires index `1`.
- Change: `backIdx === 0` becomes `backIdx === 1`. Nothing else in the file changes (`diff` shows one line).
- Both implementations already return index 1 (`next=1 back=1`), so the change alters only the verdict. The behaviour is not changed.

## Not corrected: B15 (open)

- B15 expects a level-4 TOC entry ("Ledger service", under Architecture > Components) to be visible after clicking the level-1
  "Architecture" entry. The spec's "subsections of the active section" wording does not say whether a grandchild counts.
  Both implementations behave the same way here (the entry is revealed when its parent is active). No spec-based correction is
  clear, so B15 stays as it is. It is an open question for the report, not a scored defect in either implementation.

## Results (both scores reported)

| Scenario | Original frozen suite | Amended copy (Correction 1) | Failing checks in both |
|---|---|---|---|
| A (final freeze `9289c4a`; the later wiki commit does not change the product code) | 28/30 (93%) | 29/30 (97%) | B15 |
| B (final `58e5b7f`) | 28/30 (93%) | 29/30 (97%) | B15 |

Evidence: `results/acceptance/A-final-held-out-run1.txt`, `results/acceptance/B-main-held-out-run1.txt` (original), and
`results/acceptance/A-final-amended1.txt`, `results/acceptance/B-final-amended1.txt` (amended). The B main run was made at `58e5b7f`,
the same commit as the final freeze.

## Scope

Applies to the held-out suite only. The retrieval questions, probes and performance procedure are not changed.
