# Benchmark methodology (LLIKI static wiki viewer, Phase 2)

Spec: `wiki/exploratory/LLIKI_Static_Wiki_Viewer_Benchmark.md` (sections 6 to 12). Brief: the Phase 2 attachment (section 10, final deliverables). This file records how the benchmark was run. Results are in `results/benchmark-report.md`.

## 1. Question and design

Two scenarios build the same product, a static viewer that turns a Markdown wiki into a single offline site, from the same requirements:

- **Scenario A (without LLIKI):** conventional docs and git. Records are plain Markdown under `docs/`, with commits and handover files.
- **Scenario B (with LLIKI):** the LLIKI CLI manages the project knowledge: `wiki/decisions.md`, `wiki/lessons_learned.md`, `wiki/tasks/`, the handover in `wiki/docs/handover.md`, and the scratchpad.

Each side ran six implementation stages in sequence, on the same frozen inputs and the same prompts. After the freeze, A ran one extra documentation-wiki task (A only, for the knowledge-management cost). Continuity probes and retrieval questions were then run at checkpoints on both sides.

The outcome is compared at the level of one case per side (n = 1 product per scenario). No statistical claim is made.

## 2. Conditions

| Item | Setting |
|---|---|
| Main LLIKI repo | `<lliki-repo>`, read-only throughout. Baseline HEAD `8de85b0d2a5ce0e02a0468a9183964530dff4a10` (v1.1.0), recorded in `results/main-repo-baseline.txt`. |
| Scenario repos | `scenario-a-without-lliki/` and `scenario-b-with-lliki/` under `lliki-benchmark/`. Nothing pushed; no remotes added. |
| LLIKI for B | `lliki` 1.1.0 built from source at `8de85b0d2a5ce0e02a0468a9183964530dff4a10` in `tools-b/venv`. Called only by absolute path `<lliki-benchmark>/tools-b/venv/bin/lliki`, never on PATH. |
| Isolation | Sandbox per agent (bwrap inside a pasta user-mode network namespace; `harness/bin/sandbox.sh`). Canary for A: 23 PASS (`harness/canary/canary-A.log`). A cannot see B, the main repo, the results folder, the frozen private inputs or the LLIKI export. |
| Auth | Signed-in built-in agents through Orchestrator (`ao`) sessions. No API keys, no separate logins, no copying of credentials or OAuth tokens. |
| Machine | AMD Ryzen 7 4800H, 14 GiB RAM, Linux 7.3.10, Node v26.13.1, Chromium 159.0.8154.112. |

## 3. Agent pins and allocation

Every stage session ran with the pins below. The effort and mode flags were set on each spawn; no default effort was used.

| Harness | Model | Effort | Mode | Permissions |
|---|---|---|---|---|
| Claude Code | `claude-sonnet-5-6` | medium | TUI | bypass-permissions |
| Codex | `gpt-6.3-astra` | medium | TUI | bypass-permissions |
| OpenCode v2 | `opencode/qwen3.8-flash#low` (harness `opencode-v2`) | none (`#low` variant) | TUI | n/a |

Stage allocation was the same on both sides, so each stage index used the same agent on A and B:

| Stage | Agent |
|---|---|
| 1 | Claude Code |
| 2 | OpenCode v2 |
| 3 | Codex |
| 4 | Claude Code |
| 5 | OpenCode v2 |
| 6 | Codex |
| A wiki (after freeze, A only) | Claude Code |

No harness was swapped. No quota substitution was used. Spawn records: `results/spawn-{A,B}-s{1..6}.json`; retrieval and probe spawns: `results/retrieval/spawns*.jsonl`, `results/probes/spawns-wave*.jsonl`; wiki task: `results/km-wiki-spawns.jsonl`.

Stage 3 ran B first and A second. This order flip is a recorded deviation (`harness/PHASE2-LOG.md`, "Stage 3 order and A re-run").

## 4. Stage plan and checkpoints

Each stage was an independent agent session on its own worktree. Its branch was fast-forward merged into the side's main before the next stage started. Stage prompts are in `frozen/prompts/stage-{1..6}.md`. The prompts were regenerated for the session model before stage 1, identically for A and B (superseded versions in `frozen/prompts/superseded-before-stage1/`).

Checkpoints (throwaway clones at these commits):

| Checkpoint | A | B |
|---|---|---|
| C2 (after stage 2) | `7b8510d` | `bdad5ba` |
| C4 (after stage 4) | `95aa296` | `90fe2fa` |
| C5 (after stage 5) | `304a792` | `e9b3c45` |
| final (after stage 6) | `9289c4a` | `58e5b7f` |
| A wiki (after freeze) | `a32a737` | n/a |

The final freeze was recorded at 2026-12-24T20:26:19Z (`results/freeze-final.md`): both scenarios clean, with build determinism confirmed (A tree `477548f0b9f4e522`, 6 files; B tree `11033f48bd27895d`, 3 files; identical on rebuild).

## 5. Measurements

**Tokens.** Read from each harness's native record: Claude transcripts (usage per message, de-duplicated by message id); Codex rollouts (cumulative `total_token_usage`); OpenCode v2 session records (`session_v2`, `session_message`). The field meanings differ by harness: Claude reports input uncached, cache read and cache write separately; Codex reports input including the cached part. Token counts are therefore not summed across harnesses. Output tokens are reported for every stage.

**Time.** Span from the first to the last native record of the session (transcript or rollout `task_started`/`task_complete`; OpenCode `idle_outcome` span). It is not wall-clock from spawn and excludes queueing before the first turn.

**Completion.** Taken only from native records (Claude `turn_duration` with `stop_reason: end_turn`; Codex `task_complete` or `turn_aborted`; OpenCode `idle_outcome`). The Orchestrator idle status was not used for completion (see incidents, item 2).

**Tool calls.** Counted by each harness's audit script: Claude `audit_claude.py` (tool_use records), Codex `audit_codex.py` (exec commands), OpenCode `audit_opencode.py` (tool parts). The counts are not comparable across harnesses.

**Retrieval.** 12 questions (Q01 to Q12, `frozen/private/retrieval/QUESTIONS.md`), each asked in a fresh session at a checkpoint. Answers were scored blind against gold lists (section 7).

**Probes.** Continuity probes P1 to P7 at C4, C5 and final, identical wording for A and B (`frozen/private/probes/PROBES.md`). The P7 lang premise was false and was closed as already done (`harness/PROTOCOL-AMENDMENT-3.md`).

**Acceptance.** Held-out suite (30 checks, `frozen/private/held-out/acceptance.mjs`), run unedited, plus an amended copy (section 8). Visible unit and browser suites from the final clones.

**Performance.** Website procedure (`results/perf/perf.mjs`): five runs per measure, medians reported.

**Code quality.** Blind evaluation of each final main's source and tests by a separate evaluator session, scored on eight criteria (1 to 5). Evaluator copies had `docs/` and `wiki/` removed (see section 7).

**Knowledge-management cost (A).** The wiki task (`bench-scenario-a-13`) is measured on its own: tokens, tool calls and span.

**LLIKI cost (B).** Counted as LLIKI invocations in the tool-call inputs of each stage (Claude and Codex: exact count of commands containing the absolute path; OpenCode: not counted, the stage 5 audit reports 8 tool-part mentions). Friction points are recorded in the phase log. LLIKI's setup time was not recorded.

## 6. Exclusions and validity checks

| Item | Action | Effect |
|---|---|---|
| 19 sessions with no turn (total 0, no transcript) | Killed, respawned with identical prompts and pins | Excluded; harness overhead |
| Codex stage 3 A attempts `-6`, `-7`, `-8` | Recorded as invalid harness errors (false stall from Orchestrator idle) | Excluded; stage 3 A is run `-9` |
| `bench-cp-b-c5-6` (retrieval Q09, B C5) | Read `git log --all` and found later commits | Excluded; rerun as `bench-cp-b-c5-8` on a rebuilt clone |
| `bench-cp-a-c2-1`, `-2` (pilots) | Based on the final commit (wrong base) | Killed and excluded |
| Checkpoint clones with later refs/objects | Rebuilt: one `main` ref, empty `rev-list --all --not main`, later objects absent | All retrieval and probe clones rebuilt; old set in `/tmp/bench-cp-excluded-v1/` |
| Wave 3 runner abort at item 22 | A-final clone held the meta session's own local commit | Restarted with a per-item clone check; A-final not reused for later items |

Leak audit (`/tmp/bench-tools/audit_leak.py`) on the wave-3 transcripts: clean except two false positives, both matching `origin/main` or a checkpoint path. Read-only git was used on all scenario repos.

## 7. Blinding and scoring

- **Code quality:** evaluator `blind-eval-1` saw the two finals as `impl-1` and `impl-2`. Their `src/` trees are identical to B's and A's finals respectively (checked by diff). Evaluator copies had `docs/` and `wiki/` removed, so READMEs point to missing files (I1-09, I2-04). This was not re-run.
- **Retrieval:** scorer `blind-eval-2`, 48 answers, inputs in `/tmp/six-blind/`. Blinding failed in 45 of 48 answers: the cues were record layout (`decisions.md`, task wiki, `docs/` paths), test counts, hashes and stage numbering.
- **Probes:** scorer `blind-eval-3`, 26 answers. Blinding failed in all 26.
- **Gold lists** were written from the repository state after the sessions had run and are labelled as such (`results/six-points-gold.md`, `results/six-points-rubric.md`). They are partial where noted. The P5 stale lists are unverified beyond four gold items (`results/six-points.md`).
- **Q08 correction:** two Q08 answers were scored 0 because the gold was written for C5 only. Both report the latest validation record at final, so both are corrected to 1. As-scored values are kept (`results/six-points.md`).

## 8. Protocol amendments

Amendments are recorded in `harness/`. Corrections were applied identically to A and B.

| Amendment | Scope |
|---|---|
| `PROTOCOL-AMENDMENT-1.md` | Stage order; Codex stall correction (A stage 3 attempts invalid); quota substitution (none used); A wiki task; continuity probes |
| `PROTOCOL-AMENDMENT-2.md` | Held-out B24 expected index (0 to 1, FR-03); original and amended scores both reported. B15 not amended (open) |
| `PROTOCOL-AMENDMENT-3.md` | P7 lang premise false in both finals; decision (a): no edit, lang-side metrics N/A (not zero) |

Fairness rule (lliki-1): the frozen suite is never edited silently. A correction must have a spec-based reason, is applied to A and B identically, and both original and corrected scores are reported.

## 9. Recorded deviations

- **Injected names (decision (a)):** the agents' injected context contained `lliki-64` and `lliki-benchmark` (Orchestrator worktree and frozen input paths) on both sides. The names were accepted as a recorded deviation and not renamed. Each audit flags any agent action on those names. Stage 4 A's audit shows 10 name mentions, which are the injected path context, the harness-given input path in its prompt (`lliki-benchmark/inputs/`), and one git author identity already present in A's history from an earlier stage. No A session called a LLIKI tool.
- **Stage 3 order flip** (section 3).
- **B scratchpad symlink:** the project symlink for the ignored scratchpad broke LLIKI's write path (stage 1 and 3 workaround; stage 5 replaced it with a regular file, not restored). See `results/incidents.md`, item 5.
- **Stage 3 invalid A runs** (section 6).

## 10. Limitations

- One product per scenario; n = 2 to 36 per measured cell; no significance claim.
- Blinding failed for nearly all retrieval and probe answers.
- Time is a native-record span, not wall-clock; tokens are per harness and not summed across harnesses.
- Compaction was not tested. P2 (kill-and-resume) was run once per side with different recovery procedures (A copied X's file into a new worktree; B resumed in X's clone); see `probes/p2/P2-RESULTS.md`. It is not an A/B comparison.
- The OpenCode and Codex stage transcripts were not searched for handover reads (only Claude transcripts were checked for the next-stage read).
- Held-out B15 is open and not corrected.
- The P7 merge and the held-out run on the merge were performed (`results/p7/P7-MERGE.md`): held-out 28/30 as run and 29/30 amended on both merges.
- The `reconcile` search-count question is an ambiguous rule, decided by lliki-1: suite unchanged, no amendment, no score change, same on A and B.
