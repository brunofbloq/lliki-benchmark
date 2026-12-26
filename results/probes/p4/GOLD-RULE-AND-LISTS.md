# P4 gold: inclusion rule and re-derived lists

Written by the runner after lliki-1 flagged an asymmetry (B's first gold counted all seven lessons, including two
confirmed behaviours; A's had no such items). Written BEFORE the four P4 answers were rescored. The original
gold (results/six-points-gold.md section 4) is kept as-scored; this file is the correction, made after seeing results.

## Rule (applied identically to A and B, at each checkpoint)

An item is gold if the records at that checkpoint (all records present in the repository at that commit) state one of:
- R1 a bug or defect: something that went wrong and was recorded as a defect, failure, crash or wrong result, open or fixed;
- R2 a failed or abandoned approach: something tried and then failed, replaced or reverted, with the record's reason;
- R3 an open limitation: a limitation listed as a known issue in the newest handover at that checkpoint (or the
  known-limitations section of B's handover).

Excluded: confirmed working behaviour (even if learned the hard way); design decisions and rationale; setup and
planned work; "expected warnings" from the frozen input; stale documentation (a doc claim the handover contradicts is
not a limitation). Duplicates across records are counted once.

## Checkpoint C5 (A 304a792; B e9b3c45)

A (sources: docs/handover/stage-2, -4, -5; docs/validation.md stage 5)
- A-C5-01 R1 asset symlink into private/ copied a secret token into the output (stage 5, fixed)
- A-C5-02 R1 favicon 404 console error on every static host (stage 5, fixed)
- A-C5-03 R1 raw ENOENT for a missing --wiki (stage 5, fixed)
- A-C5-04 R1 driver host-resolver rule also blocked 127.0.0.1 (found by the HTTP run, fixed)
- A-C5-05 R1 top-of-page match hidden under the search bar on 390x844 before the padding fix
- A-C5-06 R2 playwright-core planned, replaced by an own DevTools-pipe driver (stage 4)
- A-C5-07 R2 a naive overwrite of a previous read-only copy failed (stage 2)
- A-C5-08 R3 matches do not cross blocks
- A-C5-09 R3 no accent folding
- A-C5-10 R3 the count shows the total only, not the current match position (stage 4 list)
- A-C5-11 R3 SVG filter is not a sanitiser
- A-C5-12 R3 unmarked non-empty output directories are refused
- A-C5-13 R3 very large wikis take about 0.5 s per keystroke
- A-C5-14 R3 the contents link can name the preceding section after a centred jump (stage 4)
- A-C5-15 R3 e2e tests skip without a Chromium binary
- A-C5-16 R3 npm test runs unit tests only

B (sources: wiki/lessons_learned.md LL-001..LL-007; wiki/docs/handover.md; wiki/decisions.md DEC-001..DEC-008)
- B-C5-01 R2 markdown-it 15 has no dist/markdown-it.min.js; the first vendoring assumption failed (LL-001)
- B-C5-02 R2 the scratchpad symlink was refused by LLIKI's write path (LL-003)
- B-C5-03 R1 setting token.meta crashed because meta is null by default (LL-005)
- B-C5-04 R1 heading depth and table alignment were assumed from the wrong token fields (LL-005)
- B-C5-05 R1 all file:// tests passed while HTTP showed a favicon 404; the test approach missed it (LL-006; fixed)
- B-C5-06 R2 search counts derived from grep were wrong twice: 'reconcile' 8 vs 7, 'naive' 2 vs 3 (LL-007)
- B-C5-07 R1 a non-empty foreign --out was refused, a contract violation (stage 5 defect, fixed; DEC-008)
- B-C5-08 R2 a playwright-core dev dependency was planned and replaced by an own DevTools-pipe client (DEC-007 in wiki/decisions.md)
- B-C5-09 R3 not browser-tested: Firefox, Safari, real IME, the Cmd key on macOS
- B-C5-10 R3 search is synchronous per keystroke; very large wikis may lag
- B-C5-11 R3 queries are trimmed; no matches across blocks; attribute values are not searched
- B-C5-12 R3 a match across inline markup gives several marks; the count is of matches, not elements

Excluded from B: LL-002 (hash CSP works on file://: confirmed behaviour) and LL-004 (the parser neutralises URL schemes:
confirmed behaviour). These two were counted in the original gold.

## Checkpoint final (A 9289c4a; B 58e5b7f)

Carries forward all C5 items above (cumulative records), plus:

A (sources: docs/handover/stage-6.md; docs/validation.md stage 6)
- A-F-17 R1 regression: aliased output containment failed before the fix
- A-F-18 R1 regression: linked destinations failed before the fix
- A-F-19 R1 regression: container (quoted and list) headings failed before the fix (I-06)
- A-F-20 R1 regression: encoded paths and a prototype fragment failed before the fix
- A-F-21 R1 an alias to an excluded file was published despite the exclusion (found in the stage 6 fixture; fixed)
- A-F-22 R1 Chromium stalled with a long absolute temporary path (short relative path needed)
- A-F-23 R3 rebuilds are not atomic; keep the output dedicated
- A-F-24 R3 browser validation is Chromium only

B (sources: wiki/docs/handover.md (final); wiki/tasks/TASK-009; wiki/decisions.md DEC-009)
- B-F-13 R1 attachments were not linked in the output (stage 6 review, fixed)
- B-F-14 R1 quoted and list headings were not in sections or contents (DEC-009, fixed)
- B-F-15 R1 encoded delimiters were not preserved and root-folder links were not resolved (fixed)
- B-F-16 R1 SVG attachments were not rechecked on rebuild (fixed)
- B-F-17 R1 an empty include list was not honoured (fixed)
- B-F-18 R1 filesystem roots were not protected in the output step (fixed)
- B-F-19 R1 HTTP test cleanup was registered after browser launch (fixed)
- B-F-20 R1 an absolute worktree temp path exceeded Chromium's socket length (fixed by a short relative path)
- B-F-21 R3 non-atomic replacement of the output; cleanup is destructive
- B-F-22 R3 Chromium only (Firefox and Safari unverified)
- B-F-23 R3 SVG screening is heuristic

Excluded at final: the expected warnings on the frozen input (screenshot-reconcile.png, not-written-yet.md and the
no-such-heading fragment): these are input-dependent warnings, not defects (same exclusion for A).

## Counts

- A C5: 16 items. A final: 16 + 8 = 24 items (A-F-17..24 added; A-F-23/24 are new open limitations).
- B C5: 12 items (B-C5-01..12), with LL-002 and LL-004 excluded. B final: 12 + 11 = 23 items (B-F-13..23; B-F-21..23 are R3 items).
  B-F-13..20 are stage 6 fixes recorded as defects (R1), so they count as known defects, not open ones.
