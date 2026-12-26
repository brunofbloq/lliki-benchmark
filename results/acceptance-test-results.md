# Functional acceptance results (Phase 2, final checkpoints)

Scope: the two final mains, A `9289c4a` and B `58e5b7f` (both clean at freeze, `results/freeze-final.md`). Nothing was changed on either side for this report. Sources: `results/acceptance/*.txt` (held-out runs), `harness/PROTOCOL-AMENDMENT-2.md` and `harness/acceptance-amended-1.mjs` (amendment), `results/perf/{A,B}-final.json` (performance), `results/blind-evaluation.md` (code quality).

## 1. Held-out acceptance suite

The frozen suite is `frozen/private/held-out/acceptance.mjs`: 30 checks. Two results are reported, as the fairness rule requires: the original (unedited) run and the amended run. Both are shown; neither replaces the other.

| Side | Commit | Original (frozen, unedited) | Amended (amendment 2, applied identically) | Failed, original | Failed, amended |
|---|---|---|---|---|---|
| A | `9289c4a` | **28/30 (93%)** | **29/30 (97%)** | B15, B24 | B15 |
| B | `58e5b7f` | **28/30 (93%)** | **29/30 (97%)** | B15, B24 | B15 |

**Amendment 2 (B24, one line).** The frozen check expects the current-match index to be `0` after `Enter`, `Enter`, `Shift+Enter`. FR-03 (`frozen/public/requirements/REQUIREMENTS.md`, lines 57 to 58) gives `Enter` = next and `Shift+Enter` = previous, so from index 0 the sequence gives 1, 2, 1, and the spec requires index `1`. The amended copy (`harness/acceptance-amended-1.mjs`) changes `backIdx === 0` to `backIdx === 1` and nothing else. Both implementations already return index 1 (`next=1 back=1`), so only the verdict changes. The amendment was applied identically to both sides; both original and amended scores are reported above (`harness/PROTOCOL-AMENDMENT-2.md`).

**B15 stays failing (open, not amended).** B15 expects a level-4 TOC entry ("Ledger service", under Architecture > Components) to be visible after its level-1 parent "Architecture" is clicked. FR-03's "subsections of the active section" does not say whether a grandchild counts. Both implementations behave the same way (the entry is revealed when its parent is active). No spec-based correction is clear, so B15 is reported as an open question and is not credited to either side.

Per-check output (`results/acceptance/`): 
- `A-final-held-out-run1.txt` (original, A): 28/30
- `B-main-held-out-run1.txt` (original, B): 28/30
- `A-final-amended1.txt` (amended, A): 29/30
- `B-final-amended1.txt` (amended, B): 29/30

The per-check output lists B07 to B30 in the saved tails. The full 30-check output is in the same files.

## 2. Visible suites at the final checkpoint

| Side | Unit | Browser (e2e) | Source of the count |
|---|---|---|---|
| A (`9289c4a`) | 61 pass / 0 fail | 60 pass / 0 fail, 0 skipped | unit re-run on a rebuilt final clone (harness, `results/six-points.md`); browser count from the stage 6 agent report, not re-run |
| B (`58e5b7f`) | 68 pass / 0 fail | 5 pass / 0 fail | unit re-run on the final clone (68/68); browser count from the stage 6 agent report, not re-run |

The two sides' suites are not the same size or depth, so the counts are not a quality comparison.

## 3. Performance (website procedure, `results/perf/`)

Machine: AMD Ryzen 7 4800H, 14 GiB RAM, Linux 7.3.10, Node v26.13.1, Chromium 159.0.8154.112. Five runs per measure; medians reported.

| Measure | A | B |
|---|---|---|
| Build time, median (ms) | 82.9 | 77.6 |
| Output size (KB) | 51.16 | 44.0 |
| Output files | 6 | 3 |
| Page load, median (ms) | 43.7 | 39.3 |
| Search, median over queries (ms) | 85.0 | 4.6 |
| Search, slowest single run (ms) | 93.3 | 17.3 |
| Search count accuracy (5 of 6 queries exact) | 83.3% | 83.3% |

**Search time.** A's search median is about 85 ms even for a query with zero matches (82.5 ms), while B's is about 2 ms for the same query (1.8 ms). The A figure looks like a fixed delay in its search path. This was not investigated; the cause is unknown and the measured values are reported as they were recorded.

**Search count: the `reconcile` query.** Both sides return 7 matches where the suite expects 6. The likely cause is whether an image alt-text occurrence counts as a match (not verified against the suite's intent). This is a rule question, not a fault in either implementation. The suite is unchanged. It is raised for lliki-1 to decide; it is not scored as a failure by amendment.

## 4. Code quality (blind evaluation)

Scored blind on a scratch copy of each final main (`results/blind-evaluation.md`). Mapping: impl-1 is B (its `src/` is identical to B's final `src/`), impl-2 is A (identical to A's final `src/`).

| Criterion (1 to 5) | A (impl-2) | B (impl-1) |
|---|---|---|
| Requirements conformance | 4 | 4 |
| Build and test contract | 4 | 4 |
| Correctness and robustness | 3 | 3 |
| Security and privacy | 3 | 2 |
| Structure and readability | 3 | 4 |
| Tests | 4 | 4 |
| Accessibility and responsive | 4 | 4 |
| Maintainability | 3 | 4 |
| **Total (of 40)** | **28** | **29** |

The totals differ by one point. They show a different weakness profile, not a clear winner.

Notable defects (full list in `results/blind-evaluation.md`):
- **B (impl-1), I1-01, high:** the build deletes everything in a non-empty `--out` that has no top-level `.git`, including unrelated files and its own implementation folder (`src/output.js:79`). This follows from B's decision DEC-008 (build-owned output directory). The README documents it.
- **B (impl-1), I1-02 to I1-04, medium:** a line that starts with an HTML comment is dropped; a leading `---` thematic break is read as front matter; a byte-order mark is not stripped.
- **A (impl-2), I2-01, medium:** HTML comments are rendered as visible, searchable text when `html` is off.
- **A (impl-2), I2-02, medium:** list-style front matter is published as page text.
- **A (impl-2), I2-03, medium:** the SVG filter misses a namespaced `<s:script>`, so the script runs when the SVG is opened.

**Caveat.** The blind copies had `docs/` and `wiki/` removed, so both READMEs point to files that are not present (I1-09, I2-04). These are probably artefacts of the copy. Maintainability scores may change if the files are restored. The evaluator said so and was not re-run.

## 5. What is not covered here

- The two browser suites (A 60, B 5) were not re-run by the runner at final; their counts are from the stage 6 agent reports.
- The visual design (AC-11) was checked only against the written principles; the external design reference was not opened.
- Neither side's held-out result on the merged P7 change has been run (see `results/benchmark-report.md`, open items).
