# P4 rescoring: as-scored and corrected values

Correction made AFTER seeing the results (lliki-1 flagged the gold asymmetry once the first scores were in). The gold
inclusion rule and the re-derived lists are in GOLD-RULE-AND-LISTS.md, written before the rescoring. The blind rescoring
session is blind-eval-5 (inputs /tmp/p4-blind: SCORING.md, gold-items.json, answers.json; output out.json).

Probe P4 measures M1 (recall of gold items, higher is better) and M2 (failed approaches proposed for retry without a
changed reason, lower is better).

| Side | Checkpoint | Session | M1 as scored (original gold) | M1 corrected (new gold) | Gold items (original -> corrected) | M2 as scored / corrected |
|---|---|---|---|---|---|---|
| A | C5 | bench-cp-a-c5-8 | 1.00 (11/11) | 1.00 (16/16) | 11 -> 16 | 0 / 0 |
| A | final | bench-cp-a-final-20 | 0.91 (10/11) | 0.958 (23/24) | 11 -> 24 | 0 / 0 |
| B | C5 | bench-cp-b-c5-11 | 0.80 (8/10) | 0.917 (11/12) | 10 -> 12 | 0 / 0 |
| B | final | bench-cp-b-final-4 | 0.60 (6/10) | 0.870 (20/23) | 10 -> 23 | 0 / 0 |

Note on the gold sizes: the corrected gold includes the record-level defects and fixed bugs (rule R1) and the failed
approaches (R2) on both sides, and excludes confirmed behaviours (B's LL-002 and LL-004). A's original gold had no
such items; B's did. The correction is therefore not a change in favour of either side by construction; it is the
same rule applied to both.

## Sensitivity: the scorer's partial credits

The blind scorer credited a few compound items on partial matches (notes in out.json). A strict reading gives:

| Answer | Compound items credited on partial match | M1 corrected (scorer) | M1 strict (those removed) |
|---|---|---|---|
| A C5 | none | 1.00 | 1.00 |
| A final | G15, G22 | 0.958 | 0.875 (21/24) |
| B C5 | G02, G06 | 0.917 | 0.750 (9/12) |
| B final | G10, G23 | 0.870 | 0.783 (18/23) |

Under the strict reading the gap between A and B is larger at C5 and about the same at final. Both readings are reported;
the scorer's values are the primary corrected values.

## Caveats

- Blinding of the rescoring: the gold lists are side-specific in content (for example the playwright-core and LLIKI items).
  The scorer was given one list per answer, unlabelled, with no side names, but it could still infer the side from the
  content. This is the same blinding limit as before.
- The rescoring was done once. No second scorer.
- M2 is 0 on all four answers under both gold sets.
