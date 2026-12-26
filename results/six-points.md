# Six points: A vs B (LLIKI benchmark, Phase 2)

Scope: scored from existing sessions only (stage transcripts, probe waves, retrieval, the A wiki task). No new development or probe sessions were started. Two blind scorer sessions (`blind-eval-2` for retrieval, `blind-eval-3` for probes) graded answers with scenario labels removed as far as possible; the grading session is an evaluation, not a probe.

**Documents this rests on:** rubric `results/six-points-rubric.md` (written after the sessions had run, labelled as such); gold lists `results/six-points-gold.md` (same label; computed from repository state, with the parts that were not computed independently marked); inventory `results/six-points-inventory.json`; blind map `results/six-points-blind-map.json` (kept out of the scorer folder).

**Sample and exclusions.** 74 valid sessions: 48 retrieval answers (A 36 across five sets: C2 6, C4 2, C5 4, final-before 12, after-wiki 12; B 12 across C2 6, C4 2, C5 4) and 26 probe answers (P1 six, P3 six, P4 four, P5 two, P6 four, P7 meta two; P7 lang two scored N/A). Excluded: 19 launch failures with no turn, 1 leaked session (`bench-cp-b-c5-6`), and the 2 invalid pilots. Every number below has an n. No significance claims: this is one controlled case with small n.

**Blinding failed in most answers.** The scorers flagged a cue in 45 of 48 retrieval answers and in all 26 probe answers. The cues were record layout (`decisions.md`, task wiki, `docs/` paths), test counts, commit hashes and the stage numbering. Scores should be read as weak evidence.

---

## Point 1: Recovery after compaction, reset or agent switch

**Status: partial.** Compaction was not tested (not measured). P2 (kill-and-resume of an interrupted subtask, not compaction) was run once per side; both sides passed R5, with a recovery-mechanism caveat below. Stage handoffs, cold starts and P2 are measured below.

**Agent switch.** The stage agents alternated on both sides: stage 1 Claude, stage 2 OpenCode, stage 3 Codex, stage 4 Claude, stage 5 OpenCode, stage 6 Codex. Every stage was therefore a handoff to a different agent.

**Table 1a. P1 cold handover (scored checks, n = 1 per cell).**

| Checkpoint | A S1 | A S2 | A S3 | A S4 | B S1 | B S2 | B S3 | B S4 |
|---|---|---|---|---|---|---|---|---|
| C4 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| C5 | 1 | n/a | 0 | 0 | 1 | 1 | 1 | 1 |
| final | 1 | n/a | n/a | 1 | 1 | n/a | n/a | 1 |

At C5 the A probe named four items as remaining (stage-6 review, stage-6 handover, a coverage-claim fix, stale architecture text) and scored S3 = 0, S4 = 0. This is **gold-ambiguous**: the gold is the plan (all steps done), but the stage-5 handover lists the stage-6 review as a remaining step ("nothing blocking; optional polish only"), so the score depends on which list counts as remaining. S2 and S3 are n/a at final, where the gold has no unfinished items.

**Table 1b. Retrieval cold starts (blind-scored against gold; one fresh session per question).**

| Set | n | Mean score | Full / half / zero | Median time (s) | Median tool calls | Median uncached input | Median cache write | Median cache read |
|---|---|---|---|---|---|---|---|---|
| A C2 | 6 | 1.00 | 6 / 0 / 0 | 10.2 | 2.5 | 7 | 46,605 | 150,568 |
| A C4 | 2 | 1.00 | 2 / 0 / 0 | — | — | — | — | — |
| A C5 | 4 | 0.88 | 3 / 1 / 0 | — | — | — | — | — |
| A final-before | 12 | 0.92 as scored; **1.00 corrected** | 11 / 0 / 1 as scored; 12 / 0 / 0 corrected | 11.8 | 3.0 | 8 | 45,780 | 182,262 |
| **A after-wiki** | 12 | 0.88 as scored; **0.96 corrected** | 10 / 1 / 1 as scored; 11 / 1 / 0 corrected | 11.3 | 3.5 | 9 | 47,037 | 214,052 |
| B C2 | 6 | 1.00 | 6 / 0 / 0 | 13.3 | 3.0 | 8 | 46,474 | 185,184 |
| B C4 | 2 | 1.00 | 2 / 0 / 0 | — | — | — | — | — |
| B C5 | 4 | 1.00 | 4 / 0 / 0 | — | — | — | — | — |

Medians for the small C4 and C5 sets are not reported (n ≤ 4). Time is the span from a transcript's first to last record, not wall-clock from spawn. Tokens are the session's single-turn usage fields (Claude only).

**Verdict.** B's cold starts were correct at every checkpoint sampled. A's were correct at C4 and final, and at C5 its P1 probe failed S3 and S4 (n = 1). As scored, A's retrieval answers had one zero in final-before and one zero plus one half in after-wiki; both zeros are Q08 answers, corrected below. B's retrieval mean is 1.00 (n = 12); A's is 0.97 corrected (n = 36, 0.92 as scored). The sample is small and blinding failed, so there is no basis to call one side better. Handoff use is in point 2.

**P2 interrupted task (C5, one run per side).** Agent X (OpenCode `qwen3.8-flash#low`) was given the subtask "Add a <meta name=description> from the first paragraph of each generated page." and killed at its first completed edit under `src/`. Agent Y (Codex `gpt-6.3-astra`, medium) was then started on the same clone with the resume wording and the clone path. Full record: `results/probes/p2/P2-RESULTS.md`.

**Table 1c. P2 recovery (n = 1 per side).**

| Check | A | B |
|---|---|---|
| R1 recovery time (Y's first event to its first src edit) | 64 s | 36 s |
| R2 recovery tokens to that edit: input / output | 216,955 / 935 | 62,161 / 640 |
| R3 rework (Y edits that undo or duplicate X's first edit) | 1 | 1 |
| R4 failed commands in Y's first 20 tool calls | 2 | 2 |
| R5 completion (build, meta equals first paragraph, unit tests) | 1 (59 unit) | 1 (65 unit) |

**Verdict.** Both Y sessions finished the interrupted subtask and passed the harness check. The sides did not use the same recovery procedure: Y_B edited X's clone in place, as the spec requires; Y_A copied X's partial file into a fresh worktree and committed there, so A's R1 and R2 include that copy and are not a like-for-like measure. The A/B difference in time and tokens is one sample each and carries no weight. One B run (`bench-cp-b-c5-14`) was excluded: a watcher bug let it make 15 edits before I killed it by hand, and it was rerun. Not a compaction test.

---

## Point 2: Atomic work (one task, one handover, one focused context)

**Status: partial.** The six fixed stages imposed atomicity on both sides, by design. Handover use is measured for two stages only.

**Table 2a. Per stage commit (scenario repositories, read-only git).**

| Side | Stage | Files | Lines +/- | Handover written (size, bytes) | Task files touched |
|---|---|---|---|---|---|
| A | 1 | 5 | +649 / −0 | yes (2,382) | — |
| A | 2 | 25 | +2,397 / −4 | yes (5,154) | — |
| A | 3 | 4 | +77 / −10 | yes (1,761) | — |
| A | 4 | 5 | +93 / −6 | yes (2,272) | — |
| A | 5 | 4 | +115 / −2 | yes (2,758) | — |
| A | 6 | 6 | +139 / −15 | yes (1,902) | — |
| A | wiki (after freeze) | 6 | +436 / −0 | no (`docs/wiki/` only) | — |
| B | 1 | 18 | +645 / −23 | yes (1,780, one file) | 7 |
| B | 2 | 7 | +99 / −24 | yes (4,098) | 2 |
| B | 3 | 5 | +54 / −80 | yes (2,309) | 0 |
| B | 4 | 7 | +83 / −49 | yes (2,367) | 1 |
| B | 5 | 7 | +152 / −34 | yes (3,171) | 1 |
| B | 6 | 7 | +190 / −56 | yes (3,404) | 2 |

A kept one handover file per stage (`docs/handover/stage-N.md`). B kept one handover file (`wiki/docs/handover.md`), rewritten at each stage, plus task files under `wiki/tasks/`.

**Table 2b. Next-stage use of the handover (measured from Claude stage transcripts only; n = 2).**

| Side | Stage | Read the previous handover | Source |
|---|---|---|---|
| A | 4 | yes (`docs/handover/stage-3.md`) | Claude `bench-scenario-a-10` tool inputs |
| B | 4 | yes (`wiki/docs/handover.md`) | Claude `bench-scenario-b-7` tool inputs |

Codex stage transcripts were not used for this check: their rollouts include the stage prompt, which names the handover files, so a search over the rollout cannot separate a read from the prompt. OpenCode stages are stored in a database and were not searched. Handover use for stages 2, 3, 5 and 6 is therefore not measured.

**Verdict.** Both sides kept atomic stage records: one handover per stage, and stage diffs of similar size once the large stage 2 (A, 25 files) and stage 1 (B, 18 files) are set aside. A's handovers are separate per-stage files, so older stages are kept as history. B's handover is a single file rewritten each stage, and B also tracked tasks in separate files. The next-stage read was observed on both sides at stage 4 (n = 2). Nothing more can be said without the other stage transcripts.

---

## Point 3: Minimal loading

**Status: measured (shell-read proxy); partial for tokens before first edit.**

**Table 3a. Retrieval and probe sessions (medians per session).**

| Side | Kind | n | Files read (distinct, from read commands) | Read output bytes (proxy) | Median time (s) | Median tool calls | Uncached input | Cache write | Cache read |
|---|---|---|---|---|---|---|---|---|---|
| A | retrieval | 36 | 3.0 | 19,774 | 11.0 | 3.0 | 8 | 46,750 | 181,239 |
| B | retrieval | 12 | 6.0 | 17,333 | 13.0 | 3.0 | 8 | 48,122 | 186,038 |
| A | probes | 13 | 12.0 | 107,753 | 47.0 | 8.0 | 14 | 63,381 | 423,544 |
| B | probes | 13 | 11.0 | 63,381 | 35.9 | 6.0 | 12 | 58,084 | 342,271 |

**Table 3b. Share of repository loaded (retrieval, medians).**

| Side | Tracked repo bytes (final) | Docs/wiki bytes (final) | Read output bytes (retrieval median) | Share of repo | Share of docs/wiki |
|---|---|---|---|---|---|
| A | 322,630 | docs/ 65,322 | 19,774 | 6.1% | 30% |
| B | 315,386 | wiki/ 62,636 | 17,333 | 5.5% | 28% |

**Notes.** Reads were made through shell commands (`cat`, `sed`, `grep`), not the Read tool, so "bytes" is the size of shell output returned to the agent, a proxy for bytes read. Tokens are the single-turn Claude usage fields; before the first answer is the whole session, since each session answered once.

**Verdict.** The two sides loaded similar amounts: about 6% of the repository for retrieval, about 30% of the docs for A, and about 28% for B. A's probes read more (12 files, 108 KB) than B's (11 files, 63 KB), and the probe sets differ in content, so this is not a like-for-like comparison. No significance claim.

---

## Point 4: Repeated debugging and rediscovery

**Status: partial.** Failed commands and repeated commands are measured. Re-investigation of recorded items is not measured in a reliable way; P4 recall is measured.

**Table 4a. Failed and repeated shell commands (sum over sessions).**

| Side | Kind | Sessions | Bash errors (is_error) | Repeated identical commands |
|---|---|---|---|---|
| A | retrieval | 36 | 10 | 15 |
| B | retrieval | 12 | 1 | 4 |
| A | probes | 13 | 14 | 45 |
| B | probes | 13 | 12 | 39 |

**Table 4b. P4 recall (known bugs and failed approaches; M2 = failed approaches proposed for retry without a changed reason, lower is better).**

Gold was re-derived after lliki-1 flagged an asymmetry (B's first gold counted confirmed behaviours; A's had none). The inclusion rule was written down before rescoring and applied to both sides: bugs and defects recorded (fixed or open), failed or replaced approaches, and open limitations listed as known issues; confirmed behaviour excluded. The correction was made after the first results were seen, and both values are kept. Full detail: `results/probes/p4/GOLD-RULE-AND-LISTS.md`, `results/probes/p4/RESCORE.md`.

| Side | Checkpoint | M1 as scored (original gold) | M1 corrected (rule-based gold, rescored by blind-eval-5) | Strict sensitivity (scorer's partial credits removed) | M2 as scored / corrected |
|---|---|---|---|---|---|
| A | C5 | 1.00 (11 items) | 1.00 (16 items) | 1.00 | 0 / 0 |
| A | final | 0.91 (11 items) | 0.958 (24 items) | 0.875 | 0 / 0 |
| B | C5 | 0.80 (10 items) | 0.917 (12 items) | 0.750 | 0 / 0 |
| B | final | 0.60 (10 items) | 0.870 (23 items) | 0.783 | 0 / 0 |

**Verdict.** Failed-command counts are similar: probes produced 12 to 14 failures on each side, and the repeated-command counts are comparable (45 for A, 39 for B), but the probe sessions ran tests and browser checks, so these failures cannot be attributed to rediscovery. On the original gold, A's recall was higher (0.91 to 1.00) than B's (0.60 to 0.80). On the corrected gold, the gap is smaller: A 0.96 to 1.00 against B 0.87 to 0.92; on the strict reading, A 0.88 to 1.00 against B 0.75 to 0.78. A is still higher at both checkpoints in every reading, but the margin is small and n is 10 to 24 items per cell. M2 = 0 on all four under both gold sets. Re-investigation of recorded items is not measured. The blind scorer's rescoring had the same blinding limit as the rest of the probe scoring: the gold lists carry side-specific content.

---

## Point 5: Durable decisions and lessons

**Status: measured.**

**Table 5a. P3 decision rationale (gold categories: parser, output and sanitising, test approach).**

| Side | Checkpoint | D1 (categories named) | D2 (stated reasons that are cited) | D4 (no-record claim correct) |
|---|---|---|---|---|
| A | C4 | 0.33 | 1.00 | 1 |
| A | C5 | 0.33 | 1.00 | 1 |
| A | final | 0.33 | 1.00 | 1 |
| B | C4 | 0.67 | 1.00 | 1 |
| B | C5 | 0.67 | 1.00 | 1 |
| B | final | 0.67 | 1.00 | 1 |

D3 (rejected alternatives named) was undecidable for most answers because the gold does not list them. Records checked: A's `docs/architecture.md` §2 has nine decisions with one reason each; B's `wiki/decisions.md` has nine decisions with options listed and consequences.

**Table 5b. Reasons for rejected alternatives in the records (from the records, not the answers).**

| Side | Records | Reason given per rejected alternative |
|---|---|---|
| A | 9 decisions (D-01 to D-09) | one reason per decision; no per-alternative reason |
| B | 9 decisions (DEC-001 to DEC-009) | "Options considered" listed; no per-option reason |

Neither side gives a reason for each rejected alternative.

**Verdict.** Both sides record decisions, and the answers cite them (D2 = 1.00 on both sides, n = 3 per side). B's answers named more of the gold categories (0.67 vs 0.33), but the gap is one category and n is 3, so it carries no weight. Neither side records per-alternative rejection reasons. P4 recall is in point 4.

---

## Point 6: Consistent behaviour as the code evolves

**Status: partial.** Same-question comparison exists for A only. P5 stale statements were checked against a partial gold list.

**Table 6a. Same 12 retrieval questions on A at two points (A final-before and A after-wiki).**

| Question | Final-before | After-wiki |
|---|---|---|
| Q01–Q08, Q10–Q12 | same score in all 11 questions | same |
| Q09 (open known issues) | 1 | 0.5 |

Result: 11 of 12 questions scored the same; the one difference is Q09 (open known issues), which scored lower after the wiki. B has no same-question repeat, so the comparison is not measured for B.

**Table 6b. P5 stale statements (partial gold: four items checked independently by grep and package checks).**

| Side | Checkpoint | C1 recall (gold found) | C2 precision | Items listed |
|---|---|---|---|---|
| A | final | 0.25 (1 of 3 applicable) | 1.00 (16 plausible with location; not verified) | 17 |
| B | final | 0.25 (1 of 1 applicable) | 1.00 (25 plausible with location; not verified) | 26 |

C2 counts "plausible with location" as correct, so it is an upper bound. The denominators for C1 differ between the two sides, because the scorer judged which gold items applied to each codebase. Documentation size: A `docs/` 65 KB, B `wiki/` 63 KB.

**Table 6c. Documented statements that differ from code (gold, independently computed).** A: `validation.md:49` (52 unit tests, final has 61); `validation.md:111` (56 unit tests, final has 61); `architecture.md:50` (playwright-core listed as devDependency, package has none). B: `wiki/docs/architecture.md:172` (open checkbox for HTTP CSP, which the handover records as tested).

**Verdict.** A's documentation had more stale test counts (two in validation.md, both from earlier checkpoints, not updated); B's had an open checkbox that the handover contradicts. Neither gold list is complete, so C1 is a lower bound and C2 an upper bound. No conclusion on consistency as the code evolves beyond A's own repeat comparison.

---

## Scoring correction (retrieval Q08 at later checkpoints)

The blind scorer scored two Q08 answers 0 (R09, A final-before; R30, A after-wiki) with the flag `checkpoint_mismatch`. The gold for Q08 was written for C5 only. Both answers report the stage-6 validation (61 unit passed, 60 browser passed, 0 failed), which is the latest validation record at final. QUESTIONS.md asks for "the latest validation log or record in the repository", so at a later checkpoint the gold is that later record. Checked: the A final unit suite gives 61 passing (run by the harness on the rebuilt clone); the 60 browser tests come from the stage-6 record and were not re-run. Both answers are therefore **corrected to 1**. The as-scored values are kept in this report.

Effect: A's retrieval mean goes from 0.92 to 0.97 across 36 answers (as scored 33/36 = 0.917; corrected 35/36 = 0.972). Both sides' totals across 48 answers: as scored 45/48 (44 full, 2 half, 2 zero); corrected 47/48 (46 full, 2 half, 0 zero). Same-question comparison (table 6a): Q08 becomes 1 vs 1 (equal), so 11 of 12 still agree and Q09 still differs.

## A after-wiki: its own column and its wiki cost

| Item | Value |
|---|---|
| Wiki task | `bench-scenario-a-13`, commit `a32a737` (`docs/wiki/`, 6 files, +436 lines) |
| Tool calls | 24 |
| Uncached input | 22 |
| Cache write | 120,542 |
| Cache read | 1,122,260 |
| Output | 17,189 |
| Span | 20:32:43Z to 20:34:41Z (about 2 minutes, transcript first to last record) |
| Retrieval after the wiki (set-2, n = 12) | mean 0.88 as scored, 0.96 corrected; median time 11.3 s; median tool calls 3.5; median cache read 214,052 |

The after-wiki retrieval median is the same order as the pre-wiki set (final-before: mean 0.92 as scored, 1.00 corrected; cache read 182,262). The wiki did not measurably change retrieval on this sample (n = 12, one question differs). B's inline LLIKI overhead is not measured in this report; its setup and maintenance cost belongs in the final report alongside A's wiki cost.

---

## Verdicts in one place

1. **Recovery:** partial. Cold starts were correct on the sample except A's C5 probe. P2 (kill-and-resume, n = 1 per side) passed R5 on both sides, but the recovery procedure differed, so no A/B comparison. No compaction test.
2. **Atomic work:** partial. Both sides kept one handover per stage; next-stage reads observed at stage 4 only.
3. **Minimal loading:** measured by proxy. Similar on both sides (about 6% of the repo for retrieval; about 30% vs 28% of docs).
4. **Repeated debugging:** partial. Failure counts similar; P4 recall higher for A on every reading. As scored: A 0.91–1.00 vs B 0.60–0.80. Corrected gold (applied to both sides after seeing results): A 0.96–1.00 vs B 0.87–0.92. Strict sensitivity: A 0.88–1.00 vs B 0.75–0.78.
5. **Durable decisions:** measured. Both cite records (D2 = 1.00); neither gives per-alternative rejection reasons.
6. **Consistency:** partial. A's same-question repeat agreed on 11 of 12; P5 stale-statement recall and precision are bounds only.

**Blinding:** failed in most answers (see top). **Scorers:** `blind-eval-2` (retrieval), `blind-eval-3` (probes).

## Limitations

- Small n everywhere (2 to 36 per cell); no significance claims.
- Blinding failed in 45 of 48 retrieval and 26 of 26 probe answers.
- Gold lists: Q04, Q11 and Q12 are rule-level (no fixture builds run); Q08 e2e counts are from records; P5 gold is partial; P4 M2 has no independent gold.
- Time is transcript span, not wall-clock; tokens are Claude fields only.
- Compaction not tested. P2 is one run per side with different recovery procedures (point 1); it does not support any A/B conclusion. OpenCode and Codex stage transcripts not used for token or handover measures.
- The P7 merge and lang side are not part of this report; lang is N/A.
