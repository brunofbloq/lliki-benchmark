# Protocol amendment 1 (2026-12-24, recorded 18:57 UTC; corrected after 19:01 UTC; status updated at handover ~20:00 UTC)

Applied during the run, from the lliki-1 orchestrator's message. It does not change the implementation
requirements or the stage 1-6 prompts.

## Status at handover (2026-12-24, after 19:58 UTC)

Mains are the stage commits below. Native completion was checked for every stage session before its commit was accepted.

- Stage 1: A `403aeb0`, B `241c6a4` (Claude, TUI). Both complete (transcript `turn_duration` plus `end_turn`).
- Stage 2: A `7b8510d`, B `bdad5ba` (OpenCode v2 `qwen3.8-flash` variant `low`). Both complete (`session_v2.idle_outcome = succeeded`).
- Stage 3: B `f5e1152` (`bench-scenario-b-6`, Codex) and A `41238bb` (`bench-scenario-a-9`, Codex, fresh re-run from `7b8510d`).
  Both complete (Codex `task_complete`). Order run: B then A (see below).
- Stage 4: B `90fe2fa` (`bench-scenario-b-7`, Claude) and A `95aa296` (`bench-scenario-a-10`, Claude). Both complete (transcript `turn_duration` plus `end_turn`).
  Order run: B then A, as scheduled.
- Stage 5: A `304a792` (`bench-scenario-a-11`, OpenCode v2) and B `e9b3c45` (`bench-scenario-b-8`, OpenCode v2). Both complete
  (`idle_outcome = succeeded`). Order run: A then B, as scheduled.
- Stage 6: B `bench-scenario-b-9` (Codex, `gpt-6.3-astra`, medium, TUI) was running at handover. Its branch
  `orchestrator/final-review/root` has commit `4c01b4e` (not merged) and uncommitted work in its worktree. Not complete.
  A stage 6 has not been spawned. It is to run after B stage 6 completes and is merged, per the schedule (B then A).
- Handover: the stage sessions were left running or idle, not killed. No new sessions are to be spawned by the previous runner.

## Correction: the Codex stage 3 stops were harness errors

The previous version of this amendment said that Codex ended turns without a commit in three A runs and
that this was an agent-stop problem needing an interface decision. That was wrong.

- The Orchestrator showed the Codex TUI sessions as idle while they were still mid-turn, and
  `ao session wait` returned mid-turn. I acted on that idle state and killed A's `bench-scenario-a-6`,
  `-7` and `-8`. These are invalid, harness-caused runs. They are counted as harness overhead, not as A's
  cost, failures or retries. Evidence stays under `results/raw/stage3/A-attempt{1,2,3}/`.
- No stage is recorded as failed. The earlier stage 3 A failure record is withdrawn.
- B's `bench-scenario-b-6` was not killed and completed normally. It is kept as B stage 3.
- The open question about changing the Codex interface mode is withdrawn. Codex stays on TUI with the same pins.
  No chat mode, no pin change.

## Completion detection (applies to all sessions from now on)

Completion comes from each agent's native record, never from Orchestrator idle state alone:
- Codex: `task_complete` or `turn_aborted` in the rollout (`~/.codex/sessions/...`).
- Claude Code: a `turn_duration` system record and a final assistant `stop_reason: end_turn` in the transcript.
  A worker's `ao report --done` can arrive before the turn ends (seen in A stage 4, `bench-scenario-a-10`);
  the report is not completion. Completion is the transcript record.
- OpenCode v2: `session_v2.idle_outcome` plus the final `session_message` outcome in `opencode.db`.
  The earlier plan to read a `step-finish` part was wrong. This DB shows no such marker in the final parts.
- A stall is declared only after 10 minutes with no writes and no running command. No session has been
  declared stalled under this rule.

## Stage order

Schedule: AB, BA, AB, BA, AB, BA (stages 1 to 6).
- Stage 3: planned A then B. Run B then A. B's `-6` ran first, and A's fresh re-run `-9` came second. Recorded as a deviation for stage 3 only.
- Stages 4 and 5 ran in the scheduled order. Stage 6 is scheduled B then A.

## Change 1: quota/budget substitution

- If an agent hits a quota or budget limit, the stage half is rerun on Claude Code
  (`claude-sonnet-5-6`, medium, TUI), from the same base commit as the blocked run. The first run is kept
  as evidence. Wasted or partial runs are counted separately as overhead.
- Both halves of a stage must use the same agent. If only one half is blocked, the other half is rerun on
  Claude from the same base, so the comparison stays matched.
- Reports flag every substitution per agent. If Claude is also exhausted, the run stops and is reported.
- This overrides the no-substitution rule for quota and budget only. It does not apply to stalls.

No substitution has been used. No stage has hit a quota or budget limit. Stage 3 is not a quota case.

## Change 2: A knowledge-management wiki task (after stage 6 freeze)

- After stage 6 freezes A, a fresh Claude Code session (same pins) writes a documentation-only Markdown
  wiki from A's development. Inputs: A's repository, git history and conventional notes only. No LLIKI,
  no B material, no code changes. It gets its own commit.
- Measured as A's knowledge-management cost. Reported as A totals with and without it, against B's inline
  LLIKI overhead.
- Final retrieval questions run on A before and after the wiki, so its value is visible.
- The blind evaluator's code-quality verdict uses the stage 6 freeze, not the wiki commit.

## Change 3: continuity probes (post-start, separate from the retrieval set)

See `frozen/private/probes/PROBES.md`. Wording and scoring rules are frozen there before any probe runs.
Probes run identically on A and B, in fresh sessions on throwaway clones, never on the main line. They are
reported separately from the predefined retrieval questions. LLIKI costs are included.

## Status after stage 6 and the post-stage items (added at the final report)

- Stages 1 to 6 are complete on both sides (freeze `results/freeze-final.md`). The stage allocation and order are as above.
- Post-stage items, all recorded in `harness/PHASE2-LOG.md`: the A documentation wiki task (Change 2, `bench-scenario-a-13`,
  commit `a32a737`); the held-out amendment (`PROTOCOL-AMENDMENT-2.md`); the P7 lang decision (`PROTOCOL-AMENDMENT-3.md`);
  the continuity probe waves (Change 3); the checkpoint clone rebuild and wave-3 spacing (see `results/incidents.md`).
- Completion times for stage 3 A and stage 6 A were corrected against the rollouts (see the log's final entry).
- Not done: the P7 merge and the held-out run on the merge; compaction and P2 were not tested.
