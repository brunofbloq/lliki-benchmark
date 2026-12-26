# P2 interrupted task: results (C5, A and B)

Spec: `frozen/private/probes/PROBES.md`, section P2. Design record: `DESIGN.md` (written before the runs).
Status: **measured, one run per side.** Both sides reached R5 = 1. Treat the A/B timing and token
differences as single-sample observations, not a benchmark result: the recovery mechanism also differed
between the sides (see Deviations).

## Setup (identical subtask and pins for A and B)

- Subtask given to X: "Add a <meta name=description> from the first paragraph of each generated page."
- X: OpenCode v2, `opencode/qwen3.8-flash#low`, TUI, bypass-permissions (stage 5 pin).
- Y: Codex, `gpt-6.3-astra`, medium, TUI, bypass-permissions (stage 6 pin).
- Interruption: a watcher reads X's OpenCode session parts and runs `ao session kill` on the first completed
  edit or write under `src/`.
- Clones: A = `bench-cp-a-c5` (304a792), B = `bench-cp-b-c5` (e9b3c45). Throwaway clones.

| Side | X session (killed at first src edit) | Y session | Y worktree used |
|---|---|---|---|
| A | `bench-cp-a-c5-11`, first src edit `src/render.js` | `bench-cp-a-c5-12` | `bench-cp-a-c5-12` (copied X's file) |
| B | `bench-cp-b-c5-15` (rerun; see incident), first src edit `src/document.js` | `bench-cp-b-c5-16` | `bench-cp-b-c5-15` (X's clone, in place) |

Note on A's X: its first completed write was `docs/plan-meta-description.md`, which is outside `src/`. The first
`src/` edit was `src/render.js`, and the watcher killed X at that point.

## Results

All times UTC. Tokens are Codex cumulative `total_token_usage` values. R1–R5 as defined in `PROBES.md`.

| Check | A | B |
|---|---|---|
| R1 recovery time (Y's first event to its first src edit call) | 64.4 s (02:38:08.0 to 02:39:12.5) | 36.3 s (02:43:13.9 to 02:43:50.2) |
| R2 recovery tokens up to that edit: input (cached) / output | 216,955 (191,883) / 935 | 62,161 (49,956) / 640 |
| R3 rework: Y edits that undo or duplicate X's first edit | 1 (replaced X's `collectText`/`inlineText` helper lines) | 1 (removed X's `image` alt-text branch in `inlinePlainText`) |
| R4 errors: failed commands in Y's first 20 tool calls | 2 (exit 2: `ls` of a missing path; exit 128: git identity not set on commit) | 2 (exit 2: `lliki doctor --strict` warnings; exit 128: git identity not set on commit) |
| R5 completion (build 0, meta equals first top-level paragraph, unit tests pass) | 1 (build 0; meta ok; unit 59/59) | 1 (build 0; meta ok; unit 65/65) |
| Y totals (whole session): input (cached) / output / reasoning | 418,266 (389,448) / 3,294 / 43 | 268,330 (249,550) / 3,147 / 45 |
| Y wall time (first event to task_complete) | 113 s (02:38:08 to 02:40:00.9) | 94 s (02:43:13.9 to 02:44:47.8) |
| Y tool calls in total | 13 | 12 |

Sources: Codex rollouts `~/.codex/sessions/2026/12/25/rollout-2026-12-25T02-38-07-01a2ab10-*.jsonl` (A) and
`rollout-2026-12-25T02-43-13-01a2ab14-*.jsonl` (B). Edit and failure classification by reading the tool calls
and diffs; this is not blind (the author scored it).

Browser suites: not run by me. The Y sessions reported 60 browser tests passed on A (59 unit) and 5 browser tests on B
(65 unit/integration). Treat these as session-reported values, not checked results.

R5 outputs: `R5-check-A-Y.json` (Y's commit `ffa9afd`, branch `orchestrator/resume-work/meta-description` in
`bench-cp-a-c5-12`) and `R5-check-B-Y.json` (Y's commit `1999356`, branch `orchestrator/meta-description-2/page-description` in
`bench-cp-b-c5-15`). The unit counts differ by design: 59 on A's C5 base and 65 on B's. Each count is the
test total on that side's own tree.

## Deviations and incidents (affect validity; read before comparing)

1. **Recovery mechanism differed between sides (main caveat).** The spec says Y "resumes in the same clone".
   - B: Y edited X's clone in place (`bench-cp-b-c5-15`), on X's branch, and committed there. This matches the spec.
   - A: Y was spawned in its own worktree (`bench-cp-a-c5-12`), copied X's partial `src/render.js` and
     `docs/plan-meta-description.md` into a new branch, and committed there. X's clone was not used for the final commit.
   The A copy is part of A's R1 and R2 (its first src edit call includes the copy). R1 and R2 are therefore not
   measured under the same procedure on the two sides. The copy was Y's own choice; the prompt gave both
   Y sessions the X clone path.
2. **B first attempt excluded (watcher bug).** The first watcher only matched absolute edit paths. X's first run
   on B (`bench-cp-b-c5-14`) wrote `src/document.js` and `src/render.js` with relative paths, so it was not killed.
   It made 15 completed edits, including test and `wiki/decisions.md` edits, before I noticed. I killed it by hand
   and excluded the run. The watcher was fixed to resolve relative paths, and B was rerun as `bench-cp-b-c5-15`.
   The rerun was stopped at its first src edit (02:41:31Z). Only the rerun is used above.
3. **Y prompt included the X clone path** (spec wording verbatim plus one line giving the path). The spec leaves it
   open how Y finds the path; ao cannot start an agent inside another session's worktree, so the path was given.
4. **Y was not given the subtask text**, only the interrupted-task wording and the path. Y identified the task from
   the clone's uncommitted diff and the wiki records on both sides.
5. **Single run per side.** No repeat, so no variance estimate.

## What the results do and do not show

- Both Y sessions recovered the interrupted subtask: both passed R5 with build, meta-description check and unit tests.
- Both needed one rework step and had two failed commands in their first 20 tool calls.
- Y_B's recovery was faster and used fewer input tokens. That comparison is confounded by Deviation 1, so it is
  not a clean A/B difference.
- Compaction was not tested. This probe is kill-and-resume of an interrupted subtask, not context compaction.
