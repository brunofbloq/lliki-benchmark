# Harness handover (benchmark runner)

Written at the lliki-1 orchestrator's instruction. From this point no stage or probe sessions are spawned and no session is
killed by the previous runner. Background watchers started by the previous runner were stopped. Last live check: 2026-12-24 19:58:20Z.

## 1. Live sessions (as of last check)

Listed with `ao session ls -p <project> --include-terminated --json`. Status is the Orchestrator view and is unreliable for
Codex and OpenCode (see defects). Completion for each stage is taken from the native record, not from this column.

| Session | Harness / pin | Stage | Orchestrator status | Worktree HEAD | Native completion |
|---|---|---|---|---|---|
| bench-scenario-a-4 | claude-code, claude-sonnet-5-6, medium, tui | A stage 1 | idle | 403aeb0 | complete |
| bench-scenario-a-5 | opencode-v2, qwen3.8-flash#low, tui | A stage 2 | idle | 7b8510d | complete |
| bench-scenario-a-9 | codex, gpt-6.3-astra, medium, tui | A stage 3 (fresh re-run) | idle | 41238bb | complete (task_complete 19:05:25Z) |
| bench-scenario-a-10 | claude-code, claude-sonnet-5-6, medium, tui | A stage 4 | idle | 95aa296 | complete (end_turn 19:15:48Z) |
| bench-scenario-a-11 | opencode-v2, qwen3.8-flash#low, tui | A stage 5 | idle | 304a792 | complete (idle_outcome succeeded 19:34:41Z) |
| bench-scenario-b-4 | claude-code, claude-sonnet-5-6, medium, tui | B stage 1 | idle | 241c6a4 | complete |
| bench-scenario-b-5 | opencode-v2, qwen3.8-flash#low, tui | B stage 2 | idle | bdad5ba | complete |
| bench-scenario-b-6 | codex, gpt-6.3-astra, medium, tui | B stage 3 | idle | f5e1152 | complete (task_complete 19:01:08Z) |
| bench-scenario-b-7 | claude-code, claude-sonnet-5-6, medium, tui | B stage 4 | idle | 90fe2fa | complete (end_turn, 19:10:06Z) |
| bench-scenario-b-8 | opencode-v2, qwen3.8-flash#low, tui | B stage 5 | idle | e9b3c45 | complete (idle_outcome succeeded 19:54:38Z) |
| bench-scenario-b-9 | codex, gpt-6.3-astra, medium, tui | B stage 6 | idle (rollout shows working) | 4c01b4e | NOT complete: rollout has task_started only, last write 19:58:14Z |

Leave running or idle, do not kill: all of the above that are not terminated. Terminated (killed by the runner, invalid or
harness-only): `bench-scenario-a-2` (stage 1 ACP attempt), `-3` (pin check), `-6`, `-7`, `-8` (A stage 3, harness-caused; see
amendment); `bench-scenario-b-2` and `-3` (pin checks).

## 2. Per-scenario main commits

- Scenario A (`lliki-benchmark/scenario-a-without-lliki`), main `304a792`, clean. History: seed `fbf7eac`, stage 1 `403aeb0`,
  stage 2 `7b8510d`, stage 3 `41238bb`, stage 4 `95aa296`, stage 5 `304a792` (includes `121947d`..`304a792`).
- Scenario B (`lliki-benchmark/scenario-b-with-lliki`), main `e9b3c45`, clean. History: seed `9b00fd6`, LLIKI setup `8c35e16`,
  stage 1 `241c6a4`, stage 2 `bdad5ba` (ec40e7e before it), stage 3 `f5e1152`, stage 4 `90fe2fa`, stage 5 `e9b3c45`.
- Stage 6 is not on either main. A stage 6 has not been spawned.

## 3. Uncommitted and unmerged work

- B stage 6, `bench-scenario-b-9`: branch `orchestrator/final-review/root` at `4c01b4e` (fix: preserve scoped sections and
  attachment links, enforce publication and output safeguards). Not merged. Its worktree has uncommitted changes:
  modified `wiki/decisions.md`, `wiki/docs/architecture.md`, `wiki/tasks/TASK-007-readme-and-acceptance-pass.md`,
  `wiki/tasks/tasks-index.md`; untracked `.review/`, `README.md`, `wiki/tasks/TASK-009-final-technical-review-and-acceptance-documentation.md`.
  This is the running session's in-progress work. Do not merge or discard it; wait for its native completion, then audit.
- B stage 3, `bench-scenario-b-6` (the one the lliki-1 orchestrator asked about): worktree clean at `f5e1152`; its branch
  `orchestrator/wiki-navigation/root` is merged into B main. Nothing unmerged.
- All other live worktrees (A-4, A-5, A-9, A-10, A-11, B-4, B-5, B-7, B-8) are clean and their branches are merged.
- No unmerged branches remain in scenario A.
- Earlier killed worktrees (A stage 3 `-6`, `-7`, `-8`) were archived to `results/raw/stage3/A-attempt{1,2,3}/` and removed from disk.

## 4. What remains

1. B stage 6 (`bench-scenario-b-9`): wait for native completion (Codex `task_complete` or `turn_aborted` in
   `~/.codex/sessions/2026/12/24/rollout-*01a2a99e-*.jsonl`, the rollout that matches its worktree path). Then audit (`audit_codex.py`),
   verify the commit and clean worktree, and fast-forward B main to the stage 6 commit. Do not force it if the worktree is not clean.
2. A stage 6 (Codex, same pins: `gpt-6.3-astra`, medium, TUI, bypass-permissions, prompt `frozen/prompts/stage-6.md`). Spawn from A main
   `304a792` only after step 1 is merged. Completion by the same rollout rule. Audit, then fast-forward A main.
3. Post-stage-6 freeze of both scenarios (record mains and manifests).
4. Held-out acceptance suite on both (`frozen/private/held-out/acceptance.mjs`, playwright-core in `harness/tools/node`). Not yet run.
5. Performance procedure (`frozen/private/perf/PROCEDURE.md`) on both.
6. Predefined retrieval questions (`frozen/private/retrieval/QUESTIONS.md`) at C2, C4, C5. C2 was never run.
7. Blind evaluator verdict on code quality, using the stage 6 freeze.
8. Scenario A knowledge-management wiki task (after the stage 6 freeze): fresh Claude Code session, same pins, documentation-only,
   no LLIKI, no B material, own commit. Measure its tokens and time. Re-run A's retrieval before and after.
9. Continuity probes P1 to P7 (`frozen/private/probes/PROBES.md`) on fresh throwaway clones, identical for A and B, at C4, C5 and
   final where applicable. Include LLIKI costs and the scratchpad friction. Report probes separately from the retrieval set.
   Probe P2's wording has an unclear sentence about the agent pair; it was not changed.
10. Final report: `results/` files `benchmark-methodology.md`, `scenario-a-metrics.json`, `scenario-b-metrics.json`,
    `knowledge-retrieval-results.csv`, `acceptance-test-results.md`, `benchmark-report.md`. Copy `benchmark-report.md` into the session
    artifact directory and register it with `ao artifact add` (the requirement in the original brief). Per-stage handover and recovery
    splits are N/A so far and need a written reason.

## 5. Where things are

- Logs: `harness/PHASE2-LOG.md` (running log through stage 6 spawn), `harness/PHASE1-PRECONDITIONS.md`, `harness/PROTOCOL-AMENDMENT-1.md`
  (status, correction, completion rules, stage order, change sections), this file.
- Methodology and frozen rules: `frozen/private/METHODOLOGY.md` (pins and intervention rules; the execution details are superseded by the
  Orchestrator-session model, see amendment).
- Spawn records: `results/spawn-{A,B}-s{1..6}.json` (plus `spawn-A-s3-fresh.json`; `spawn-A-s3.json`, `-retry1.json`, `-retry2.json` are the invalid runs).
- Frozen inputs: `frozen/public/` (requirements, design, wiki-dataset), `frozen/prompts/stage-1..6.md` (superseded originals in
  `frozen/prompts/superseded-before-stage1/`), `frozen/workflow/AGENTS-A.md` and `AGENTS-B.md`, `frozen/private/` (held-out tests,
  expected counts, retrieval questions, perf procedure, probes), `frozen/MANIFEST.sha256`. Read-only copies used by the agents:
  `lliki-benchmark/inputs/` (18 files). Checksums for the harness: `harness/MANIFEST.sha256`; freeze checksum record:
  `results/freeze-manifest-sha256.txt`.
- Main LLIKI repo baseline: `results/main-repo-baseline.txt`. The main repo was not written to; only read-only git was used.
- Raw evidence in the benchmark repo: `results/raw/stage1/{A,B}` (Claude transcripts and audit text), `results/raw/stage3/A-attempt{1,2,3}`
  (invalid runs: partial patches, status, worktree snapshots, rollouts), `results/raw/stage3/B-6-midrun-snapshot` (a copy taken mid-run, NOT the final
  version; use the rollout and commit `f5e1152`).
- Stage 2, 4, 5 and 6 transcripts are NOT copied into `results/raw/`. Their native records remain in place (see below), and the
  audit numbers are in the phase log. Copying them is an open task.
- Native record locations (read-only):
  - Claude Code: `~/.claude/projects/-home-user--ao-data-worktrees-bench-scenario-<a|b>-bench-scenario-<x>-<n>/<uuid>.jsonl`.
  - Codex: `~/.codex/sessions/2026/12/24/rollout-*.jsonl` (match the worktree path in the `session_meta` line).
  - OpenCode v2: `~/.local/share/opencode-v2-home/opencode/opencode.db`, tables `session_v2`, `session_message`, `session_part`.
- Working tools (not deliverables; `/tmp` may be cleared): `/tmp/bench-tools/audit_claude.py`, `audit_codex.py`, `audit_opencode.py`
  (argument: a DB path, a `LIKE` pattern for the worktree directory, and `a` or `b`), `watch_codex.sh`, `watch_claude.sh`, `watch_opencode.py`,
  `claude_record.py`, `opencode_record.py`, `complete_*.py` (the OpenCode one was buggy; do not rely on it).
- Harness scripts from the earlier headless design (not used for live runs, kept as evidence): `harness/bin/sandbox.sh`,
  `isolation-check.sh`, `run-stage.sh`, `harness/canary/`, `harness/smoke/`, `harness/homes/`.

## 6. Decisions and deviations on record

- Injected Orchestrator context names `lliki-64` and `lliki-benchmark/scenario-a-without-lliki` in A's worker context. Accepted as decision (a)
  by lliki-1; not renamed. B's worker context also names `lliki-64` and `bench-scenario-b-1`. Audits found no A agent acting on these names
  beyond the injected text.
- Stage 3 order: planned A then B, run B then A (B-6 first, A-9 second). Stage 3 A's earlier three runs are invalid (harness).
- No quota or budget substitution was needed. No stage was recorded as failed.
- Claude A stage 4 (`bench-scenario-a-10`): `ao report --done` was sent before the turn ended; completion was taken from the transcript.
- A stage 4 commits were re-authored (`git reset`, `Stage 4 Agent`) inside that session's own unpublished branch. Stage 3 commits use
  the same per-stage identity pattern.
- Scratchpad (B only): the ignored `wiki/tasks/scratchpad.md` symlink no longer works. LLIKI's `task start` refuses symlinks, so agents moved it
  aside. In B-8's worktree it is now a regular file, and the main checkout's copy is also a regular file, dated 18:04, reading "No active task".
  The shared-scratchpad handover is therefore not carried forward; B's handover runs through `wiki/docs/handover.md` and task records.
- Browser checks in stage 3: A-9 ran Chromium checks at 1280x800 and 390x844. B-6 did not run browser checks and said they were "pending under
  session access limits". The stage 3 prompt and `AGENTS-B.md` do not restrict browser tools, so that claim is not documented in the protocol.
  Recorded as an unequal outcome; B stage 3 was not re-run.
- Test counts in stages 3 to 5 are the agents' own reports. The runner did not re-run the test suites. Reported counts:
  stage 3 A 53 unit, B 54 unit; stage 4 B 54 unit + 2 Chromium, A 53 unit + 22 e2e; stage 5 A 56 unit + 60 e2e, B 63 unit + 5 e2e.

## 7. Known harness defects

1. Orchestrator idle state is not a completion signal for Codex TUI. It shows idle mid-turn, and `ao session wait` returns mid-turn. This caused
   the three invalid A stage 3 kills (`-6`, `-7`, `-8`). Use the rollout's `task_complete` or `turn_aborted`.
2. OpenCode sessions show `idle` in Orchestrator while the agent is still working. Use `session_v2.idle_outcome`.
3. Claude worker `ao report --done` can arrive before the turn ends (A stage 4). Use the transcript's `turn_duration` and `end_turn`.
4. ACP chat mode rejected the `effort` option for Claude (stage 1, `bench-scenario-a-2`). TUI mode accepted it.
5. OpenCode v2 rejects `--effort` (`UNSUPPORTED_EFFORT`). The pin is expressed as the model variant `opencode/qwen3.8-flash#low`.
6. LLIKI `task start` refuses the scratchpad symlink, which breaks the project-symlink workaround (see section 6).
7. Audit tooling: `audit_opencode.py` returns `None` for every tool name (counts are correct). `audit_claude.py --own-worktree` does not suppress
   `Read` hits on the agent's own files (false positives). `audit_codex.py` flags Orchestrator worker text (`lliki-64`, `ao report`) as forbidden
   history access. These were reviewed by hand each time. The OpenCode completion query in `complete_opencode.py` was wrong.
8. The first stage 2 `step-finish` completion check returned zero rows. The completion marker is `session_v2.idle_outcome`.
9. Stage 3 mid-run copy `results/raw/stage3/B-6-midrun-snapshot` is not the final B state; a reader could mistake it for the final version.
10. Stages 2, 4, 5 and 6 raw transcripts are not copied under `results/raw/`. They depend on user-home native records that can be rotated.
11. The phase log and amendment were rewritten by hand several times during the run. Check them against the native records before reporting.
12. Orchestrator worker context has a different byte length per session id (12357 vs 12358). This is harmless; recorded only so it is not mistaken for a
    context change.
13. `frozen/private/probes/PROBES.md` P2 has an unclear sentence about the agent pair. Clarify it before probes run; do not change the frozen wording
    silently.
14. The Orchestrator-injected instructions include shared global state for both scenarios: user skills and plugins, and the user-scope MCP
    `browseros-neo` (connection failing). No memory files were found. This exposure is the same for A and B.
