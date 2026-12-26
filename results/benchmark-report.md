# LLIKI static wiki viewer benchmark: consolidated report (Phase 2)

Status: **complete for the measured parts; open items listed in section 13.** Not published. Nothing pushed, no PR, no share link.

Files this report rests on: `benchmark-methodology.md` (conditions, pins, stages, exclusions), `scenario-a-metrics.json`, `scenario-b-metrics.json`, `knowledge-retrieval-results.csv`, `acceptance-test-results.md`, `six-points.md` (folded in, section 9), `incidents.md` (folded in, section 11). Harness log: `harness/PHASE2-LOG.md`.

Times are UTC. Token figures are per harness and are not summed across harnesses.

---

## 1. Executive summary

- **Both final products pass the same functional checks.** On the frozen held-out suite (30 checks) both finals score 28/30 as run and 29/30 after one spec-based correction applied to both (amendment 2). Both fail B15, which is reported as an open question, not a defect scored on either side.
- **Code quality is a near tie with different weak points.** Blind evaluation: B 29/40, A 28/40. B's weakest point is a high-severity data-loss path in its output step (the build clears a non-empty output folder without a `.git`, decision DEC-008). A's weakest points are HTML comments and list-style front matter shown as page text, and an SVG filter that misses a namespaced script tag.
- **Development time was almost the same.** Summed over six stages, A took 3,078 s (about 51 min) and B 3,071 s. Stage times differ by stage (section 4).
- **Output tokens were similar in total:** A 221,713 and B 231,908. Each stage index used the same agent on both sides, so per-stage comparisons are on the same agent.
- **Handover and cold starts:** B's cold-start retrieval answers were correct at every checkpoint sampled (12 of 12, n = 12). A's were correct on 33 of 36 as scored, 35 of 36 corrected. A's one failed continuity probe (P1 at C5) is gold-ambiguous.
- **LLIKI cost:** 55 LLIKI invocations were counted in four of six B stages (exact count; the two OpenCode stages were not counted). B's sessions had one recurring friction point: LLIKI refuses to write through the scratchpad symlink that the handover workaround used. No setup time was recorded.
- **Continuity and recovery were only partly tested.** Compaction was not tested. The kill-and-resume probe (P2) was run once per side: both Y sessions passed the harness check, but the two sides did not use the same recovery procedure, so there is no A/B conclusion.
- **Sample size is small.** One product per scenario, 2 to 36 answers per cell, blinding failed in almost every scored answer. These are one-case measurements. No significance is claimed.

---

## 2. Conditions and methodology (summary)

Two scenarios, one brief. A: conventional docs and git. B: the LLIKI CLI (`lliki` 1.1.0, from source at `8de85b0`, absolute path only) manages decisions, lessons, tasks and the handover. Six stages each, same frozen inputs and prompts. Stage agents: Claude Code `claude-sonnet-5-6` (medium) and Codex `gpt-6.3-astra` (medium), both TUI and bypass-permissions; OpenCode v2 `opencode/qwen3.8-flash#low`, TUI, with no effort flag. Stage order 1 Claude, 2 OpenCode, 3 Codex, 4 Claude, 5 OpenCode, 6 Codex, identical on both sides. Checkpoints C2, C4, C5 and final. The full protocol, exclusions and deviations are in `benchmark-methodology.md`.

Main LLIKI repo: read-only throughout. Verified at the end of this run (section 13): unchanged from the Phase 1 baseline.

---

## 3. Quantitative comparison

| Measure | A (without LLIKI) | B (with LLIKI) | Source |
|---|---|---|---|
| Final commit | `9289c4a` | `58e5b7f` | `freeze-final.md` |
| Held-out acceptance, as run | 28/30 | 28/30 | `acceptance/` |
| Held-out acceptance, amended | 29/30 | 29/30 | amendment 2 |
| Failing held-out checks (both runs) | B15 (open); B24 original only | B15 (open); B24 original only | |
| Unit tests (final clone) | 61 pass | 68 pass | rerun |
| Browser tests | 60 (agent report) | 5 (agent report) | not re-run |
| Blind code quality (of 40) | 28 | 29 | `blind-evaluation.md` |
| Output files / size | 6 files, 51.2 KB | 3 files, 44 KB | perf |
| Build time, median | 82.9 ms | 77.6 ms | perf |
| Page load, median | 43.7 ms | 39.3 ms | perf |
| Search time, median over queries | 85.0 ms | 4.6 ms | perf |
| Search count accuracy | 5 of 6 queries exact | 5 of 6 queries exact | perf |
| Stage time, six stages (sum) | 3,078.4 s | 3,071.3 s | metrics |
| Output tokens, six stages (sum) | 221,713 | 231,908 | metrics |
| Retrieval, all answers | 33/36 as scored; 35/36 corrected | 12/12 | CSV |
| Documentation work after freeze | wiki task: 24 tool calls, 118 s, 17,189 output tokens | none (LLIKI records are in-stage) | metrics |

Search time: A's 85 ms includes a delay of unknown origin (it is about 82 ms even for a zero-match query); not investigated.

---

## 4. Per-stage token consumption and development time

Time is each stage session's native span (first to completion record). Output tokens are the generation counts; cache figures are in the metrics files.

| Stage | Agent | A time (s) | A output | B time (s) | B output |
|---|---|---|---|---|---|
| 1 | Claude Code | 197.0 | 28,738 | 237.0 | 34,651 |
| 2 | OpenCode v2 | 1,035.8 | 77,236 | 981.5 | 72,946 |
| 3 | Codex | 183.3 | 7,392 | 207.0 | 8,494 |
| 4 | Claude Code | 297.4 | 38,091 | 245.3 | 35,097 |
| 5 | OpenCode v2 | 1,113.3 | 60,791 | 1,162.4 | 72,829 |
| 6 | Codex | 251.6 | 9,465 | 238.1 | 7,891 |
| **Total** | | **3,078.4** | **221,713** | **3,071.3** | **231,908** |

Notes on the table:
- Input and cache fields are kept per stage in the metrics files. Claude reports uncached input, cache read and cache write separately; Codex reports input including cached; OpenCode reports as its records do. The per-stage input figures are not summed.
- OpenCode records give a cost value (A stage 2: 0.204; stage 5: 0.294; B stage 2: 0.178; stage 5: 0.261). The unit is as reported by OpenCode v2 and is not converted.
- Stage 3 A's first attempts (`-6`, `-7`, `-8`) are excluded (invalid harness runs, section 11). Only the completed run `-9` is counted.
- A's documentation wiki task (after freeze, not a stage): 24 tool calls, 118 s, 22 uncached input, 120,542 cache write, 1,122,260 cache read, 17,189 output (`bench-scenario-a-13`).
- The per-stage times exclude any queueing before the first turn.

The two sides took nearly equal total time. Stage 1 was longer for B (237 s vs 197 s) and stage 4 was longer for A (297 s vs 245 s). The two OpenCode stages (2 and 5) took about 980 to 1,160 s on each side.

---

## 5. Handover efficiency

**Form of the handover.**
- A: one file per stage, `docs/handover/stage-N.md`, six files kept in history. Sizes (bytes): 2,382; 5,154; 1,761; 2,272; 2,758; 1,902.
- B: one file, `wiki/docs/handover.md`, rewritten each stage (sizes 1,780; 4,098; 2,309; 2,367; 3,171; 3,404), plus task records in `wiki/tasks/` (TASK-001 to TASK-009). Each stage's version is in git history.

**Stage diffs** (files changed; lines added/removed):

| Stage | A | B |
|---|---|---|
| 1 | 5; +649 / −0 | 18; +645 / −23 |
| 2 | 25; +2,397 / −4 | 7; +99 / −24 |
| 3 | 4; +77 / −10 | 5; +54 / −80 |
| 4 | 5; +93 / −6 | 7; +83 / −49 |
| 5 | 4; +115 / −2 | 7; +152 / −34 |
| 6 | 6; +139 / −15 | 7; +190 / −56 |

Stage 1 (B) and stage 2 (A) are the large stages on each side. Apart from those, stage diffs are of similar size.

**Next-stage reads.** Measured from Claude transcripts only, at stage 4 (n = 2): both sides read the previous handover (A `docs/handover/stage-3.md`; B `wiki/docs/handover.md`). Codex and OpenCode transcripts were not used for this check: Codex rollouts contain the stage prompt, which names the handover files, so a search cannot separate a read from the prompt. OpenCode stores its sessions in a database that was not searched. Handover reads for stages 2, 3, 5 and 6 are therefore not measured.

**Verdict.** Both sides kept one handover per stage. A keeps each stage as its own file; B keeps one rewritten file and separate task records. Neither was shown to be more efficient. The brief's count of ten handover records is not met as separate per-stage records on either side: A has six per-stage files, and B has six versions of one file, all in git history.

---

## 6. Retrieval accuracy and performance

Twelve questions (Q01 to Q12), each in a fresh session, scored blind against gold lists. Scores: 1 full, 0.5 partial, 0 wrong.

| Set | Side | n | Mean as scored | Mean corrected |
|---|---|---|---|---|
| C2 | A | 6 | 1.00 | 1.00 |
| C2 | B | 6 | 1.00 | 1.00 |
| C4 | A | 2 | 1.00 | 1.00 |
| C4 | B | 2 | 1.00 | 1.00 |
| C5 | A | 4 | 0.88 | 0.88 |
| C5 | B | 4 | 1.00 | 1.00 |
| Final, before wiki | A | 12 | 0.92 | 1.00 |
| After wiki | A | 12 | 0.88 | 0.96 |
| **All** | **A** | **36** | **0.92 (33/36)** | **0.97 (35/36)** |
| **All** | **B** | **12** | **1.00** | **1.00** |

**Correction (Q08).** Two Q08 answers scored 0 because the gold was written for C5 only (R09, A final-before; R30, A after-wiki). Both report the stage 6 validation record (61 unit, 60 browser, 0 failed), which is the latest record at final, as QUESTIONS.md asks. Both are corrected to 1; the as-scored values are kept.

**Caveats.** The A sample (36) is spread over five sets; B's (12) over three checkpoints. Median time and token figures for the small checkpoint sets are not reported. Blinding failed in 45 of 48 answers (record layout, test counts, hashes, stage numbering), so the scores are weak evidence.

**Same question before and after the wiki (A).** 11 of 12 questions gave the same score. Q09 (open known issues) fell from 1 to 0.5 after the wiki. B has no same-question repeat.

**Performance** is in section 3: no significant difference in load or build; A's search is slower (85 ms vs 4.6 ms median), cause unknown.

**Search count.** Both sides return 7 matches for the `reconcile` query where the suite expects 6. Decision (lliki-1): the suite is unchanged, with no amendment and no score change. The count rule is ambiguous and affects A and B identically (section 13).

---

## 7. Final implementation quality

**Held-out acceptance (frozen suite, 30 checks).**

| Side | Original | Amended (amendment 2, B24) | Failing in both |
|---|---|---|---|
| A (`9289c4a`) | 28/30 | 29/30 | B15 |
| B (`58e5b7f`) | 28/30 | 29/30 | B15 |

The amendment changes one line (B24's expected index from 0 to 1, FR-03). It was applied to both sides. B15 is not amended: its wording does not settle whether a grandchild counts as "subsections of the active section". It remains open, and neither side is credited.

**Blind code quality (eight criteria, 1 to 5).**

| Criterion | A | B |
|---|---|---|
| Requirements conformance | 4 | 4 |
| Build and test contract | 4 | 4 |
| Correctness and robustness | 3 | 3 |
| Security and privacy | 3 | 2 |
| Structure and readability | 3 | 4 |
| Tests | 4 | 4 |
| Accessibility and responsive | 4 | 4 |
| Maintainability | 3 | 4 |
| **Total** | **28** | **29** |

Main defects, by severity (full lists in `blind-evaluation.md`):
- **B, high:** clears a non-empty `--out` folder that lacks a top-level `.git`, including unrelated files (`src/output.js:79`). Follows from DEC-008.
- **B, medium:** an HTML-comment-led line is dropped; a leading `---` thematic break is read as front matter; a byte-order mark is not stripped.
- **A, medium:** HTML comments appear as visible, searchable text; list-style front matter is published as text; the SVG filter misses a namespaced `<s:script>`.

The evaluator's copies had `docs/` and `wiki/` removed, so READMEs point to missing files. This may account for the maintainability scores on both sides and was not re-run.

**Continuity and stale documentation (six-point P5, partial).** A's `docs/validation.md` states 52 unit tests at line 49 and 56 at line 111, where the final has 61. A's `docs/architecture.md:50` lists `playwright-core` as a dev dependency, but the package has none. B's `wiki/docs/architecture.md:172` has an open checkbox for HTTP CSP that the handover records as tested. The rest of the P5 stale lists (17 items on A, 26 on B) are **unverified**, except the four gold items above.

---

## 8. LLIKI setup and maintenance overhead

- **Setup:** `lliki` 1.1.0 built from source at `8de85b0` into `tools-b/venv`. The install time was not recorded.
- **Invocations (exact count of tool-call inputs that contain the absolute path):** Claude stage 1: 12; Claude stage 4: 4; Codex stage 3: 16; Codex stage 6: 23. OpenCode stages 2 and 5 were not counted (the stage 5 audit reports 8 tool-part mentions). A made no LLIKI calls.
- **Records LLIKI produced in B:** 9 decisions (DEC-001 to DEC-009), 7 lessons (LL-001 to LL-007), 9 tasks (TASK-001 to TASK-009). A recorded 9 decisions in `docs/architecture.md` (section 2), with one reason each.
- **Friction:** the scratchpad symlink (a workaround to carry the ignored scratchpad across stages) makes `lliki task start` refuse the write. Stage 1: the agent continued without the scratchpad. Stages 3 and 4: the agent moved the symlink aside for the LLIKI writes and back afterwards. Stage 5: the agent replaced the symlink with a regular file and did not restore it. This is recorded as a deviation.
- **Validation:** B's stage 5 report says `lliki doctor --strict` was clean. The final `lliki doctor` and `index --check` were clean in the stage 6 record.

The overhead in this run is the friction above and the invocations. The stage times above include all LLIKI work, since the CLI was used inside the stage sessions. LLIKI's share of time is not separable.

---

## 9. Six-point results (folded in from `results/six-points.md`)

Scope: 74 valid sessions (48 retrieval answers; 26 probe answers). Excluded: 19 launch failures, one leaked session, two wrongly based pilots. No new development or probe sessions were started for this analysis.

| Point | Status | Verdict |
|---|---|---|
| 1. Recovery after compaction, reset or agent switch | Partial | Compaction not tested. P2 (one run per side) passed the harness check on both sides; recovery procedures differed. Cold starts correct for B at all sampled checkpoints. A's C5 probe (P1) scored 0 on S3 and S4, gold-ambiguous. |
| 2. Atomic work, one handover per stage | Partial | Both sides kept one handover per stage. Next-stage reads observed at stage 4 only. |
| 3. Minimal loading | Measured (by shell-read proxy) | Similar: about 6% of the repository for retrieval; A read about 30% of its docs, B about 28% of its wiki. A's probes read more (108 KB vs 63 KB), with different probe content. |
| 4. Repeated debugging and rediscovery | Partial | Failure counts similar. P4 recall higher for A on every reading: as scored A 0.91 to 1.00 vs B 0.60 to 0.80; corrected gold (rule applied to both sides after seeing results) A 0.96 to 1.00 vs B 0.87 to 0.92; M2 (failed approaches proposed again) was 0 on both. |
| 5. Durable decisions and lessons | Measured | Both cite their records (D2 = 1.00, n = 3). B named more gold categories (0.67 vs 0.33; n = 3, one category). Neither gives a per-alternative rejection reason. |
| 6. Consistency as the code evolves | Partial | Same-question comparison on A: 11 of 12 unchanged after the wiki. P5 recall and precision are bounds only (see section 7). |

**Blinding** failed in 45 of 48 retrieval and 26 of 26 probe answers. **Limitations:** small n; gold lists partly rule-level (Q04, Q11, Q12) and partial for P5; time is a transcript span; tokens are Claude fields only for the six-point analysis.

---

## 10. LLIKI advantages and disadvantages

**Advantages seen in this run**
- Cold-start retrieval on B was correct in all 12 sampled answers. A was correct in 35 of 36 after correction (the one remaining partial is Q09). These are small samples and the difference is not a result on its own.
- Decisions, lessons and tasks are kept in structured records with IDs (DEC, LL, TASK), and LLIKI's `doctor --strict` and `index --check` ran clean on B's final.
- B's decision records list options considered and consequences (DEC-001 to DEC-009). A's decisions carry one reason each.

**Advantages not shown**
- No clear advantage in output quality, held-out acceptance or time. The totals and the held-out scores are the same within one point.
- Recall of known bugs and failed approaches (P4) was lower for B than for A on both gold sets: as scored 0.60 to 0.80 vs 0.91 to 1.00; corrected 0.87 to 0.92 vs 0.96 to 1.00. Small samples.

**Disadvantages seen in this run**
- A write-path conflict: LLIKI refuses symlinks, so the benchmark's handover workaround (a symlinked scratchpad) broke the task-start write in stages 1 and 3, and was replaced in stage 5.
- Each LLIKI call is an extra step for the agent: 55 counted invocations in four of six B stages.
- Stale or contradictory status text appeared on both sides; LLIKI did not prevent it (B's open CSP checkbox; A's stale test counts).

**Not separable from the product.** B's most severe finding (clearing the output folder) comes from its own design decision (DEC-008), not from LLIKI. A's HTML-comment and SVG findings are A-specific.

---

## 11. LLIKI bugs, limitations and improvements

**Observed in the runs**
1. `lliki task start` refuses to write `wiki/tasks/scratchpad.md` when it is a symlink. The benchmark's handover workaround depends on that symlink. This is the one LLIKI defect class recorded in the logs.
2. The scratchpad rule and the symlink workaround conflict. Either LLIKI should accept the path, or the handover should not depend on a symlink.
3. The scratchpad is git-ignored by design, so it does not carry across worktrees on its own; the benchmark's symlink was the workaround.

**Not tested in this run**
- Compaction and reset recovery were not measured. P2 (kill-and-resume) was measured once per side with different recovery procedures (section 13).
- LLIKI's own maintenance commands (`index`, `doctor`, `context`) were used only for validation, not benchmarked.
- LLIKI setup time was not recorded.

**Improvements to consider (not made; no code changed)**
- Let the task-start write follow a symlink, or document a supported way to share the scratchpad across worktrees.
- Record setup and maintenance time in the LLIKI workflow so the next benchmark can measure it.

---

## 12. Recommendations

1. **Read the scores as one case per side.** The totals are close. The strongest finding is the B output-folder defect, which is a design choice of B's, and the A HTML-comment and SVG issues.
2. **Fix the product findings before any use:** B's `--out` clearing rule (DEC-008, I1-01); A's HTML-comment visibility (I2-01), list front matter (I2-02) and SVG script filter (I2-03). The benchmark made no changes.
3. **Decide the open held-out questions:** B15 (grandchild visibility) remains open. The search `reconcile` count (7 vs 6) is an ambiguous rule that affects both sides identically; the suite is unchanged in both cases.
4. **Fix the probe design before reuse:** check each probe's premise against the checkpoint first (P7's lang premise was false on both sides).
5. **Blinding:** remove record layout, test counts, hashes and stage numbers from scorer inputs; keep documentation in the evaluator copies.
6. **LLIKI:** resolve the symlink write-path conflict before a further run that relies on a shared scratchpad.
7. **Add the untested parts** if the LLIKI continuity claim matters: compaction, and a P2 rerun in which both Y sessions resume in the same clone.

---

## 13. Open items, not done, and corrections

**Open**
- **B15** held-out: open failure on both sides; no amendment (fairness rule).
- **Search count** (`reconcile`, 7 vs 6): resolved as an ambiguous rule, decided by lliki-1. It affects A and B identically. The suite is unchanged, with no amendment and no score change, and it is not counted as a failure on either side.
- **P5 stale lists:** unverified beyond the four gold items. Their recall and precision are bounds only.
- **P7 merge:** done (`results/p7/P7-MERGE.md`). Each final's meta change was merged onto its unchanged side. Unit tests: 63/63 (A), 69/69 (B). Held-out: 28/30 as run on both (fail B15 and B24); 29/30 amended on both (fail B15). The lang side is N/A (decision (a)); P-4 = 0 on both.
- **Compaction:** not tested. **P2 (kill-and-resume):** run once per side (`results/probes/p2/P2-RESULTS.md`). Recovery procedures differed, so no A/B conclusion. Exclusion and incident are recorded there. Browser counts are as reported by the Y sessions (A 60 browser, B 5 browser); I did not run browser tests for P2.
- **Requests from lliki-1 (status):** (1) P2, both sides: done, with the procedure caveat above. (2) P7 merge and held-out run: done (see the P7 bullet). (3) P4 rescore under one inclusion rule for both sides: done (see the P4 correction). None of the three is invalid. The only limit is P2's differing recovery procedure, which is reported as such.
- **Missing per-stage handover reads:** stages 2, 3, 5 and 6 not measured.
- **Session logs:** the twelve stage session logs are the native records (Claude transcripts under `~/.claude/projects/`, Codex rollouts under `~/.codex/sessions/`, OpenCode records in its database). They are cited by session name and path in `harness/PHASE2-LOG.md` and the metrics files; they were not copied into `results/`.
- **Blind evaluation caveat:** dead README links from the stripped copies were reported, not re-run (per lliki-1).

**Corrections made in this report (recorded in the phase log)**
- Stage 3 A `bench-scenario-a-9` completed at `task_complete` 19:05:05.754Z. The log's 19:05:25Z was wrong.
- Stage 6 A `bench-scenario-a-12` completed at `task_complete` 20:03:50.625Z. The log's 20:04:10Z was wrong.
- Stage 4 tool-call counts use the audit method for both sides (A 40, B 46). The earlier collector counts (26 and 29) used a different method.
- Q08 retrieval answers R09 and R30 corrected to 1 (section 6).
- The six-point report's A retrieval mean was corrected from 0.92 to 0.97 (35/36), with as-scored values kept.
- P4 gold asymmetry: B's first gold counted confirmed behaviours (LL-002, LL-004). A correction was made after seeing the first results. One inclusion rule (bugs, failed approaches, open limitations) was written before rescoring and applied to both sides; the gold was re-derived and all four answers were rescored blind. As-scored and corrected values are both kept (`results/probes/p4/RESCORE.md`).

**Verification**
- Main LLIKI repo `<lliki-repo>` (read-only git): HEAD `8de85b0d2a5ce0e02a0468a9183964530dff4a10`, branch `main`, ahead 1 of origin, the same two untracked files as the Phase 1 baseline (`results/main-repo-baseline.txt`). No stash entries. **Unchanged.**
- Stage commits on both sides were checked read-only; nothing was published.

---

## 14. Deliverables (spec section 11, brief section 10)

| Deliverable | Where |
|---|---|
| Both viewers (final mains) | `scenario-a-without-lliki/` at `9289c4a`; `scenario-b-with-lliki/` at `58e5b7f` |
| Agent allocation and configuration records | `benchmark-methodology.md` section 3; `results/spawn-*.json`; `results/retrieval/spawns*.jsonl`; `results/probes/spawns-wave*.jsonl` |
| Twelve implementation session logs | Native records (see section 13) |
| Ten agent handover records | A: `docs/handover/stage-1..6.md`; B: `wiki/docs/handover.md` (six versions in history); see section 5 |
| Raw measurements | `scenario-{a,b}-metrics.json`; `results/perf/`; `results/raw/` (partial) |
| Retrieval results | `knowledge-retrieval-results.csv` (48 rows, as-scored and corrected) |
| Functional acceptance results | `acceptance-test-results.md` |
| Methodology | `benchmark-methodology.md` |
| Consolidated report | this file |
| LLIKI limitations | section 11 |
