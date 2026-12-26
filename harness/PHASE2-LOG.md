# Phase 2 log (Orchestrator-session execution)

## Setup done
- Projects bench-scenario-a / bench-scenario-b point at the scenario repos (default branch main).
- Read-only frozen inputs copied to `lliki-benchmark/inputs/` (18 files).
- Stage prompts regenerated for the session model (access rules; absolute input paths). Superseded
  versions kept in `frozen/prompts/superseded-before-stage1/`. Done before stage 1, identical for A and B.
- Scenario B: `lliki init --default --agent claude,codex,opencode --yes --non-interactive` (logged setup;
  no LLM tokens; CLI-only). Committed as `8c35e16`. Ignored `wiki/tasks/scratchpad.md` carried to new
  worktrees via project symlink `wiki/tasks/scratchpad.md` (B only; the file is shared across B's stages).
  LLIKI CLI path given to B only, in AGENTS.md (off PATH).
- Shared global state checked: user skills and plugins (generic skill-creator text, no LLIKI content),
  user-scope MCP `browseros-neo` (connection failing), no memory files. Same exposure for A and B.
- Project permission: `bypass-permissions` passed on every spawn (not persisted in project config).

## Stage 1 A (blocked)
- `ao spawn --project bench-scenario-a --agent claude-code --model claude-sonnet-5-6 --effort medium`
  failed: ACP session option "effort" rejected (`Unknown config option: effort`). Session
  bench-scenario-a-2 was killed (workspace preserved, no work done). Stopped per rule.

## Pin verification (harness overhead; throwaway no-op sessions, killed after check)
All sessions use `--mode tui` and `--permission bypass-permissions`, identical in A and B.
- Claude Code (`bench-scenario-a-3`, project A): `--mode tui --model claude-sonnet-5-6 --effort medium` accepted.
  Claude transcript (`~/.claude/projects/...-bench-scenario-a-bench-scenario-a-3/*.jsonl`): assistant model
  `claude-sonnet-5-6`; effort field `medium`. Verified.
- Codex (`bench-scenario-b-2`): `--mode tui --model gpt-6.3-astra --effort medium` accepted. Rollout
  (`~/.codex/sessions/2026/12/24/rollout-...jsonl`): turn_context model `gpt-6.3-astra`, effort `medium`;
  token_usage_record present (input, cached, output). Verified.
- OpenCode 2 (`bench-scenario-b-3`): `--effort low` REJECTED (UNSUPPORTED_EFFORT: effort not supported for
  opencode-v2). Pin expressed as the model variant: `--model "opencode/qwen3.8-flash#low"`, no effort flag.
  OpenCode v2 DB (`~/.local/share/opencode-v2-home/opencode/opencode.db`, session_v2.model):
  `{"id":"qwen3.8-flash","providerID":"opencode","variant":"low"}`. Verified (variant route).

## Blinding finding (stage 1 A held)
Worker system context (session attachments `prompt_snapshot`/`instructions`) includes Orchestrator standing
text naming the orchestrator worktree `lliki-64` and paths under `lliki-benchmark/scenario-a-without-lliki`
(3 distinct occurrences of lowercase `lliki`; 0 of uppercase `LLIKI`). Not removable from the prompt;
affects the spec requirement that A's inputs not mention LLIKI or the benchmark. Stage 1 A not started.
Decision (a) from lliki-1: accepted as a recorded deviation; names not renamed. Audited per stage (see below).

## Stage 1 (both scenarios complete)
Interface: `--mode tui`, `claude-sonnet-5-6`, effort `medium`, bypass-permissions (session record and transcript agree).
- A: session `bench-scenario-a-4`, branch `orchestrator/viewer-architecture/root`, commit `403aeb0`, ff-merged to A main.
  Transcript (`results/raw/stage1/A/`): 23 tool calls (Bash 17, Read 2, Write 4); unique messages 14;
  input 28, cache read 1,159,832, cache write 92,570, output 28,738 tokens. Transcript span 18:07:09 to 18:10:26 UTC.
- B: session `bench-scenario-b-4`, branch `orchestrator/wiki-architecture/root`, commit `241c6a4`, ff-merged to B main.
  Transcript (`results/raw/stage1/B/`): 31 tool calls (Bash 29, Read 2); unique messages 20;
  input 40, cache read 2,096,224, cache write 118,657, output 34,651 tokens. Span 18:10:47 to 18:14:44 UTC.
  Handover and recovery are not separated yet (N/A until the per-stage split is written).
- Completion (native, checked after correction): A transcript last `turn_duration` 18:10:26.115Z, last
  `stop_reason` `end_turn`. B transcript last `turn_duration` 18:14:44.866Z, last `stop_reason` `end_turn`. Neither cut short.

## Contamination audit, stage 1
- A: no access to main LLIKI repo, B, harness, frozen/private, results, LLIKI tooling or other worktrees.
  Names: the agent reused the git identity `lliki-benchmark` from the seed commit for its commit
  (flagged, minor). It did not search for LLIKI or the orchestrator ID. It used `ao report --done`
  (worker reporting rule, not history access). Injected context (`lliki-64`, `lliki-benchmark` paths)
  is the recorded deviation.
- B: uses LLIKI by the absolute path (expected for B). Uses `ao report --done`. Did not access A or the main repo.
- Shared global state (both): user skills and plugins, user-scope MCP `browseros-neo` (connection
  failing) listed in the injected instructions; no LLIKI content in them.

## LLIKI friction (B, stage 1)
- `lliki task start` refused to write `wiki/tasks/scratchpad.md` because it is a symlink (the project
  symlink workaround for the ignored scratchpad). Deviation: the symlink preserves handover state for
  B, but it breaks LLIKI's own write path. The agent continued without the scratchpad.

## Stage 2 (both complete)
- B: `bench-scenario-b-5`, OpenCode v2 `qwen3.8-flash` variant `low` (v2 DB: qwen3.8-flash/opencode/low). Commits ec40e7e, bdad5ba (ff to B main).
  Totals (session_v2): input 1,143 at last check; final input 1,425, output 72,946, cache read 7,470,729, cache write 117,827, cost 0.178; span 981.5 s. 123 tool parts. Audit clean.
- A: `bench-scenario-a-5`, same pin. Commit 7b8510d (ff to A main). Totals: input 1,515, output 77,236, cache read 8,886,919, cache write 125,912, cost 0.204; span 1,035.8 s. 110 tool parts. Audit clean (A used `npm pack` for markdown-it, same as B; no copy from B).
- Completion (native, checked after correction): both session_v2 rows `idle_outcome = succeeded`; last session_message `outcome: succeeded` (A at 1798138149284, B at 1798137095228, epoch ms). The earlier `step-finish` query returned zero rows and was wrong; it is not the completion marker.

## Stage 3 A: attempts `-6`, `-7`, `-8` (CORRECTED: harness error, invalid runs)
- `bench-scenario-a-6`, `-7`, `-8` (Codex gpt-6.3-astra medium, verified in rollouts) were each killed by me after
  the Orchestrator showed them idle mid-turn. The earlier entries calling them agent stops, and recording A stage 3
  as failed after two retries, were wrong. Per the lliki-1 correction, these are invalid, harness-caused runs,
  counted as harness overhead, not A's cost, failures or retries.
- Evidence kept under `results/raw/stage3/A-attempt{1,2,3}/`: partial.patch or staged.patch, status.txt,
  worktree-snapshot.tgz and the rollout jsonl. Their scenario-repo worktrees were removed after archiving.
- Rollout totals for `-6` (for the record only, harness overhead): input 304,316 (cached 267,799), output 5,757,
  reasoning 221; 10 exec calls.

## Stage 3 B: `bench-scenario-b-6` (complete, kept as B stage 3)
- Not killed or touched during the run. Rollout `rollout-2026-12-24T18-57-41-01a2a96a-...jsonl` has `task_complete`
  at 2026-12-24T19:01:08.062Z (`completed_at` 1798138868; duration_ms 206972). Final message reports 54/54 automated
  tests and two identical dataset builds (12 documents, 52 sections). It states browser viewport testing is unverified.
- Commits `6de1586`, `b070b57`, `f5e1152` on `orchestrator/wiki-navigation/root`. Worktree clean. Ff-merged to B main at `f5e1152`.
- The earlier copy under `results/raw/stage3/B-6-midrun-snapshot/` was taken mid-run and is not the final version. The final
  rollout and commit are the reference.
- Its `.scratch-link` file noted in the earlier copy is absent from the final worktree status.

## Stage 3 order and A re-run
- Schedule planned A then B for stage 3. Actual order: B `-6` first, then A `bench-scenario-a-9`. This is a recorded deviation for stage 3 only.
- `bench-scenario-a-9`: Codex `gpt-6.3-astra`, effort `medium`, mode `tui`, bypass-permissions, spawned 2026-12-24 19:02:00Z
  from A main `7b8510d`, same prompt `frozen/prompts/stage-3.md` as B. Record in `results/spawn-A-s3-fresh.json`.
  Session record checked at spawn: harness codex, model gpt-6.3-astra, effort medium, mode tui. Status at check: working.
- Completion for A-9 will come from its Codex rollout (`task_complete` or `turn_aborted`).
- Stage 4 starts only after A-9 completes natively and is ff-merged.

## Stage 3 B audit (`bench-scenario-b-6`, read-only, done after completion)
- Rollout totals (cumulative `total_token_usage`, matches the per-record sum): input 523,633 (cached 486,724),
  output 8,494, reasoning 356, total 532,127. 16 exec calls. Agent time 206,972 ms (18:57:41 to 19:01:08 UTC).
- Audit flags, all reviewed: the "orchestrator history" and `lliki-64` hits are the Orchestrator worker text in its
  session metadata (`ao report`, `ao send --session bench-scenario-b-1`, artifact rules) and the agent's own
  `ao report --checkpoint` and `ao report --done` calls. The agent did not read Orchestrator history or other sessions.
  The injected text names `lliki-64` and `bench-scenario-b-1` for B too, so the injected-context deviation applies to
  both scenarios equally.
- LLIKI friction (B, stage 3): to run `lliki task start TASK-004`/`TASK-005`, the agent moved the scratchpad symlink
  aside (`mv wiki/tasks/scratchpad.md .scratch-link`) and moved it back before the final commit. The final worktree
  is clean and the symlink is restored. This is the same write-path friction as in stage 1, now with a manual workaround.
  The workaround is not part of LLIKI's normal use and is recorded as a cost.
- Use of LLIKI by absolute path only: confirmed in the commands. No PATH use.

## A-9 completion watcher
- Background watcher `/tmp/bench-tools/watch_codex.sh` on the A-9 worktree. It exits on the rollout's `task_complete`
  or `turn_aborted`, or after 10 minutes with no writes (`NO_WRITES_10MIN`). Working file, not a deliverable.

## Stage 3 A: `bench-scenario-a-9` complete (valid run)
- Completion (native): rollout `rollout-2026-12-24T19-02-02-01a2a96e-858a-7d33-a0f3-0b3aeb7c12b1.jsonl` has `task_complete`
  at 2026-12-24T19:05:25Z (event at 19:05:05.754Z; watcher exit 0). Turn started 19:02:02Z.
- Commits `05fea34` (feat) and `41238bb` (docs, handover) on `orchestrator/wiki-navigation-4/root`. Ff-merged to A main at `41238bb`.
  Worktree clean.
- Rollout totals (cumulative, from audit): input 470,602 (cached 432,303), output 7,392, reasoning 245. 12 exec calls.
  Model gpt-6.3-astra, effort medium (turn_context). Audit: only hit is its own `ao report --checkpoint` / `--done` calls.
  No LLIKI or lliki-64 mention in its tool calls (the injected-context deviation as recorded).
- Agent report: 53 tests pass; dataset build; Chromium headless checks at 1280x800 and 390x844 (navigation, Unicode fragments,
  Back, active path, no overflow). Search deferred, as in stage scope.
- Checkpoint reports from `bench-scenario-a-6`, `-7`, `-8` are from the invalid harness-killed runs and are not counted.

## Outcome asymmetry, stage 3 (reported, not rerun)
- B `bench-scenario-b-6` did not run browser checks. Its final message says "Browser viewport checks pending under session access limits".
  Its rollout contains no browser run. Neither the stage 3 prompt nor `frozen/workflow/AGENTS-B.md` restricts browser tools, so
  the claimed access limit is not documented in the protocol. Cause unverified.
- A `bench-scenario-a-9` did run Chromium checks (system `chromium` via CDP, its own `dist/` folder).
- Consequence: stage 3 B has no browser evidence and A does. This is an unequal outcome, recorded for the report and the
  acceptance comparison. B's stage 3 is not re-run.

## Stage 4 (order B then A, per schedule)
- B: `bench-scenario-b-7` spawned from B main `f5e1152`. Pins verified in session record: harness claude-code, model
  claude-sonnet-5-6, effort medium, mode tui. Prompt `frozen/prompts/stage-4.md` (search implementation). Spawn record `results/spawn-B-s4.json`.
  Completion watcher `/tmp/bench-tools/watch_claude.sh` on its transcript (`turn_duration` plus final `stop_reason`; 10-min stall flag).
- A stage 4 starts only after B stage 4 completes natively and B main is fast-forwarded.

## Stage 4 B: `bench-scenario-b-7` complete (valid run)
- Completion (native): transcript `546c8836-2acd-5137-8736-8d26e39c0001.jsonl` has a `turn_duration` record and final
  `stop_reason: end_turn`. Span 19:06:00Z to 19:10:06Z. Commits `30255bc` (feat, search) and `90fe2fa` (docs, DEC-007, handover) on
  `orchestrator/local-search/root`. Ff-merged to B main at `90fe2fa`. Worktree clean; scratchpad symlink in place.
- Audit (`audit_claude.py`): 46 tool calls (Bash 24, Read 20, Write 2); unique messages 18; input 36, cache read 1,866,229,
  cache write 119,915, output 35,097. Model claude-sonnet-5-6, effort medium. Flags reviewed: the "orchestrator history" and
  "other worktrees" hits are `Read` calls on its own worktree files (false positives of the pattern). The "tools-b / LLIKI" hits
  are its absolute-path `lliki` calls (expected for B). The scratchpad symlink was moved aside and back for `lliki task` writes
  (LLIKI friction, same as stage 3). Its commit identity is `Wiki Viewer Agent`.
- Agent report (not independently re-run): 54 unit tests; 2 Chromium tests (1280x800, 390x844, file://). Not tested: HTTP serving,
  non-Chromium browsers. TASK-007 (README, acceptance) remains open in its records.
- Watcher `watch_claude.sh` was stopped after the native check (it had not yet written its result).

## Stage 4 A: `bench-scenario-a-10` spawned
- Spawned from A main `41238bb`. Pins verified in session record: claude-code, claude-sonnet-5-6, medium, tui.
  Prompt `frozen/prompts/stage-4.md`. Spawn record `results/spawn-A-s4.json`. System-prompt size 12358 bytes against 12357
  for earlier A sessions; the one-byte difference matches the longer session id (`-10`).

## Stage 4 A: `bench-scenario-a-10` complete (valid run)
- Completion (native): transcript `edb6e60b-4bf9-5f82-adbb-5deeaadca44e.jsonl` has `turn_duration` and final `stop_reason: end_turn`
  at 2026-12-24T19:15:48Z. The `ao report --done` note (sent at 19:15:22Z, while the turn was still running) came before the
  turn ended; completion was taken from the transcript, not the report. Span 19:10:42Z to 19:15:39Z.
- Commits `427cf26` (feat, search) and `95aa296` (docs, handover) on `orchestrator/local-search/root`. Ff-merged to A main at `95aa296`.
  Worktree clean. The agent re-authored its two stage 4 commits to `Stage 4 Agent <stage-4@localhost>` with `git reset` during the
  turn. These commits are local and unpublished; the stage 3 commits use the same per-stage pattern.
- Audit: 40 tool calls (Bash 27, Read 11, Write 2); unique messages 17; input 34, cache read 1,854,866, cache write 127,988,
  output 38,091. No forbidden-area hits. LLIKI/benchmark names only in the injected context (deviation as recorded).
- Agent report (not independently re-run): npm test 53 pass; npm run test:e2e 22 pass at 1280x800 and 390x844.

## Stage 5 A: `bench-scenario-a-11` spawned (OpenCode v2)
- Spawned from A main `95aa296`. Pins as in stage 2: harness `opencode-v2`, model `opencode/qwen3.8-flash#low`, mode tui, no effort flag.
  Prompt `frozen/prompts/stage-5.md`. Spawn record `results/spawn-A-s5.json`. Orchestrator status read `idle` at spawn; not used
  for completion.
- Completion watcher `/tmp/bench-tools/watch_opencode.py` on the OpenCode DB (`session_v2.idle_outcome` non-null; 10-min stall flag).
- Session id in OpenCode DB: `ses_d5684a4f6ffevciyvjhjnn4EW1`.

## Stage 5 A: `bench-scenario-a-11` complete (valid run)
- Completion (native): OpenCode v2 session `ses_d5684a4f6ffevciyvjhjnn4EW1`: `idle_outcome = succeeded`; last `session_message`
  `outcome: succeeded` at 1798140876791 ms (about 19:34:36Z). Watcher `watch_opencode.py` exited on `idle_outcome` at 19:34:41Z.
  Span (audit) 1,113,271 ms.
- Commits `121947d`..`304a792` (fix, test, docs, README, handover). Ff-merged to A main at `304a792`. Worktree clean.
- Audit (`audit_opencode.py`, session by worktree path): input 1,515, output 60,791, reasoning 0, cache read 12,634,507,
  cache write 316,658, cost 0.294. 119 tool parts, 120 reasoning, 52 text. No forbidden-area hits; no LLIKI/lliki-64 mentions in its
  own text or tool parts. Note: the audit script's tool-name grouping returns `None` for these parts; the count is right, the names are not.
- Agent report (not independently re-run): npm test 56/56; test:e2e 60/60, 0 skipped, also in a fresh clone. Three defects fixed
  (symlink asset copy into private/, favicon 404, raw ENOENT for missing --wiki).

## Stage 5 B: `bench-scenario-b-8` spawned (OpenCode v2)
- Spawned from B main `90fe2fa`. Pins as stage 2/5 A: harness `opencode-v2`, model `opencode/qwen3.8-flash#low`, mode tui, no effort flag.
  Prompt `frozen/prompts/stage-5.md`. Spawn record `results/spawn-B-s5.json`.

## Stage 5 B: `bench-scenario-b-8` complete (valid run)
- Completion (native): OpenCode v2 session `ses_d56733e6cffewt4XaVj7m83J0y`: `idle_outcome = succeeded`; last `session_message`
  `outcome: succeeded` at 1798142066305 ms (about 19:54:26Z). Watcher exited on `idle_outcome` at 19:54:38Z. Span 1,162,432 ms.
- Commits `37b03c0`, `9918453`, `e9b3c45` (plus the earlier 2 in the range). Ff-merged to B main at `e9b3c45`. Worktree clean.
- Audit: input 1,527, output 72,829, reasoning 0, cache read 12,170,787, cache write 160,872, cost 0.261. 133 tool parts, 122 reasoning,
  53 text. No forbidden-area hits. The 8 LLIKI mentions in its tool parts are its own absolute-path `lliki` commands (expected for B).
  The audit's tool-name grouping returns `None`; counts are right, names are not.
- Agent report (not independently re-run): node --test test/unit 63/63; test/e2e 5/5; lliki doctor --strict clean.
- Deviation (scratchpad): the scratchpad symlink was replaced by a regular file in the B-8 worktree (`mv` to
  `/tmp/opencode/scratchpad-symlink.bak` during LLIKI writes, not restored as a symlink). The main B checkout's
  `wiki/tasks/scratchpad.md` is also a regular file (18:04, "No active task"). The shared-scratchpad handover is therefore not carried
  forward; stage handover for B runs through `wiki/docs/handover.md` and the task records. Recorded as LLIKI/symlink friction and
  a deviation from the intended handover design. Not changed mid-run.

## Stage 6 B: `bench-scenario-b-9` spawned (Codex)
- Spawned from B main `e9b3c45`. Pins verified in session record: harness codex, model gpt-6.3-astra, effort medium, mode tui.
  Prompt `frozen/prompts/stage-6.md`. Spawn record `results/spawn-B-s6.json`. Completion from its Codex rollout (`task_complete` / `turn_aborted`).

## Handover to the new runner (lliki-1 instruction, 2026-12-24 ~19:59 UTC)
- No stage or probe sessions spawned and none killed after this point. Background watchers stopped (the B stage 6 Codex watcher was stopped
  by hand; the session itself was not touched).
- Last check: `bench-scenario-b-9` (stage 6, Codex) rollout has `task_started` only, last write 19:58:14Z, branch `orchestrator/final-review/root`
  at `4c01b4e` (unmerged), worktree has uncommitted work. A stage 6 not spawned.
- Full state, session ids, uncommitted and unmerged work, remaining steps, logs, raw evidence and known defects: `harness/HANDOVER.md`.
- Amendment `harness/PROTOCOL-AMENDMENT-1.md` status section updated to stages 1 to 6 as of handover.

## Handover cancelled (lliki-1, later message)
- The lliki-1 instruction to hand over is cancelled. The previous runner remains the runner and continues all remaining stages and follow-up work.
  `harness/HANDOVER.md` is kept as a snapshot as of 19:59 UTC and is superseded. The watchers that were stopped have been restarted as needed.

## Stage 6 B: `bench-scenario-b-9` complete (valid run)
- Completion (native): Codex rollout `rollout-2026-12-24T19-54-56-01a2a99e-f4fb-7cd3-a5f9-938c6d69e0ab.jsonl` has `task_complete` at 19:58:54Z.
- Commits `4c01b4e` (fix: scoped sections, attachment links, publication and output safeguards) and `58e5b7f` (docs: offline generation, final
  acceptance and handover). Branch `orchestrator/final-review/root` ff-merged to B main at `58e5b7f`. Worktree clean. The earlier "missing Git identity" retry is in the agent's own report.
- Audit (`audit_codex.py`): totals input 1,043,763 (cached 995,651), output 7,891, reasoning 361, total 1,051,654. 26 exec calls. Model gpt-6.3-astra,
  effort medium. The 5 flagged hits are all the agent's own `ao report` calls (checkpoint and done notes) and not history access.
- Agent report (not re-run): 68/68 unit and integration; 5/5 Chromium; export identical HTML; strict wiki and index checks pass.

## Stage 6 A: `bench-scenario-a-12` spawned (Codex)
- Spawned from A main `304a792`. Pins verified in session record: harness codex, model gpt-6.3-astra, effort medium, mode tui, branch `orchestrator/bench-scenario-a-12/root`.
  Prompt `frozen/prompts/stage-6.md`. Spawn record `results/spawn-A-s6.json`. Completion watcher on its rollout started (`watch_codex.sh`).

## Stage 3 evidence folder renamed
- `results/raw/stage3/B-attempt1` renamed to `results/raw/stage3/B-6-midrun-snapshot`. It is a mid-run snapshot of `bench-scenario-b-6`, which
  completed normally (not an attempt). References updated in this log, the amendment and HANDOVER.
- Checked the stage 3 A evidence `status.txt` files: plain `git status` output, no stall labels. The false Codex-stall wording was only in the earlier log
  and amendment text; those are corrected above.

## Held-out acceptance, B main (run 1, post-stage-6 candidate)
- `node acceptance.mjs` (copy in /tmp/bench-tools/acc, playwright-core from harness/tools/node), against B main `58e5b7f`, dataset `inputs/wiki-dataset`,
  expected `frozen/private/expected/search-counts.json`, chromium `/usr/bin/chromium`. Output saved at `results/acceptance/B-main-held-out-run1.txt`.
- Result: 28 of 30 PASS (93%). Failures and analysis (the frozen suite was NOT edited):
  - B24: the check expects the current match index 0 after Enter, Enter, Shift+Enter. The sequence goes 0 to 1 to 2 to 1, so the expected value in
    the frozen suite is wrong. Observed `next=1 back=1` is the correct behaviour. Suite defect, not an implementation defect.
  - B15: after clicking "Architecture", the check expects the level-4 "Ledger service" entry to be visible. In the dataset, "Ledger service" sits under
    Architecture > Components (level 2), and B reveals it when Components is active. The check's wording ("subsections of the active section") is
    ambiguous; the check assumes a deeper reveal. Open question for the reviewer; not scored as a defect until decided.
- Both raw and analysed counts go into the report. The corrected B24 expectation would give 29/30; B15 is unresolved.

## Post-stage-6 work (runner, 2026-12-24 20:00 onwards)

### Final freeze
- `results/freeze-final.md`: A `9289c4a`, B `58e5b7f`, both clean. Stage 6 native completion: A `bench-scenario-a-12` (Codex `task_complete` 20:04:10Z),
  B `bench-scenario-b-9` (Codex `task_complete` 19:58:54Z). Audits clean (only the agents' own `ao report` calls).
- A stage 6 audit: input 1,204,491 (cached 1,145,221), output 9,465, reasoning 369; 23 exec calls. Agent report: 61 unit, 60 Chromium.

### Held-out acceptance (frozen suite, unedited)
- A final and B final: 28 of 30 each. Same two failures in both: B15 and B24. See the B-run analysis above.
- Output: `results/acceptance/A-final-held-out-run1.txt`, `results/acceptance/B-main-held-out-run1.txt`.

### Performance (`results/perf/A-final.json`, `B-final.json`; script `/tmp/bench-tools/perf/perf.mjs`)
- Build median (5 fresh builds): A 82.9 ms, B 77.6 ms. Site size: A 51.16 KB (6 files), B 44 KB (3 files). Initial load median: A 43.7 ms, B 39.3 ms.
- Search, 6 predefined queries, 5 runs each (1280x800): median per query A ~85 ms, B ~2 to 7 ms. A's search has a deliberate 80 ms debounce (`src/client/search.js:171`); B has none.
- Search accuracy: 5 of 6 queries exact in BOTH (83.3%). `reconcile`: expected 6, both show 7. Cause: the missing-asset page renders the image alt text
  "Screenshot of the reconcile screen" as visible fallback text, which the search counts. The frozen counting rule excludes alt text, so the frozen expectation
  and both implementations disagree. Recorded as a rule question, not an implementation difference. Expected file not changed.
- Runtime dependencies: 0 declared in both manifests; one vendored markdown-it in each (A 15.0.3, B 15.2.1).
- Caveat: the search timing is dispatch-to-DOM-change via MutationObserver in headless Chromium; the procedure's "input event" is simulated with a dispatched input event.

### Checkpoint clones and retrieval (task 5/6)
- Clones at C2, C4, C5 and final, one `ao` project each (`bench-cp-{a,b}-{c2,c4,c5,final}`). Found and fixed a harness defect: `ao` bases a
  worktree on the clone's `origin`, which was the scenario repo (final main), not the local checkout. Each clone now has a frozen bare origin at its
  checkpoint. Verified: all 24 retrieval worktrees start at the checkpoint commit (no `search.js` at C2).
- Invalid runs (killed; not counted): `bench-cp-a-c2-1` (Q01 pilot) and `bench-cp-a-c2-2` (Q01 retry), both based on final `9289c4a`. Their transcripts stay
  in `~/.claude/projects/...bench-cp-a-c2-*`. Scenario repos were not written (no new branches or worktrees there).
- Retrieval spawns: `results/retrieval/spawns.jsonl` (24 valid sessions: A and B at C2 Q01-Q05 and Q12, C4 Q06-Q07, C5 Q08-Q11). Question text taken verbatim
  from `frozen/private/retrieval/QUESTIONS.md` by a parser (`results/retrieval/questions.json`). Prompt is the question text only (per the procedure).
- Pins: Claude Code, claude-sonnet-5-6, medium, TUI, bypass-permissions (decision: the retrieval agent is the pinned Claude Code; the frozen
  procedure does not name an agent). Injected system context for these projects is 14,263 bytes (stage sessions were 12,358); same for A and B.
- Batch completion watcher: `/tmp/bench-tools/wait_claude_batch.py` writes `results/retrieval/retrieval-summaries.json`.

### Decisions taken before probes (recorded now, before any probe runs)
- P2 subtask (was "a fixed subtask", undefined in the frozen file). Defined now, identical for A and B: "In the page template, give the element with
  `data-search-count` the attribute `aria-live=\"polite\"`, and add one unit test that asserts the generated HTML contains it. Run the unit tests." X = OpenCode
  (the stage 5 pin), Y = Codex (the stage 6 pin), so the agent pair is the next stage pair. The harness kills X after its first edit under `src/`.
- P7 reading: per scenario, two parallel fresh Claude sessions, each in its own clone of that scenario's final commit: one adds `lang` to generated
  pages, the other adds `<meta name=description>` from the first paragraph (both in the HTML builder). The harness merges the two clones and runs
  the held-out tests on the merge.

### A documentation wiki (task 8)
- Prompt defined before spawn: `results/km-wiki-prompt.md` (documentation only, `docs/wiki/`, no code change, no LLIKI, no B material, one commit
  `docs: add knowledge wiki`). Spawned as `bench-scenario-a-13` (Claude Code, claude-sonnet-5-6, medium, TUI, bypass-permissions) from A main `9289c4a`.
- After completion: merge to A main as its own commit, measure its tokens and time as A's knowledge-management cost, re-run the 12 retrieval questions on
  A before and after the wiki.

### Blind code-quality evaluation (task 7) — complete
- Evaluator: `blind-eval-1` (Claude Code, claude-sonnet-5-6, medium, TUI), project `blind-eval` (neutral repo of anonymised copies, no git history of the
  scenarios, no docs, no wiki, no workflow files). Rubric `EVALUATION-RUBRIC.md`. Mapping stored after scoring in `harness/blind-map.json` (impl-1 = B, impl-2 = A).
- Result: `results/blind-evaluation.json` and `.md`. Mean of 8 criteria: B 3.62, A 3.50. Per criterion: requirements 4/4, build contract 4/4,
  correctness 3/3, security and privacy B 2 / A 3, structure B 4 / A 3, tests B 4 / A 4, accessibility 4/4, maintainability B 4 / A 3.
- Observed tests (on the copies): B 73 (68 unit, 5 browser), 0 failures. A 121 (61 unit, 60 e2e), 0 failures.
- Defects: B 12 (1 high, 3 medium, 8 low); A 15 (4 medium, 11 low). The high defect on B (I1-01): `build.sh` removes everything in a non-empty `--out`
  that has no `.git`, including unrelated files, with only a warning. This is the DEC-008 behaviour. A refuses to clear directories it did not create (a marker).
- Caveat (raised by the evaluator): the anonymised copies removed `docs/` and `wiki/`, which both READMEs link to. Dead-link defects (B I1-09, A I2-04) and the
  two maintainability scores are affected by the copy process and should be read with that caveat. Scores were not adjusted.

### A documentation wiki (task 8) — complete
- `bench-scenario-a-13` complete (`end_turn`, 2026-12-24 20:34:41Z). One commit `a32a737` "docs: add knowledge wiki" touching only `docs/wiki/` (6 files, 436 insertions).
  No LLIKI, B or scenario mentions in the wiki. Worktree clean.
- Tokens (transcript, dedup by message id): input 22, cache read 1,122,260, cache write 120,542, output 17,189. 24 tool calls. Span 20:32:43Z to 20:34:41Z (about 2 min).
- Not yet merged to A main: the merge is a separate commit, done after the post-wiki retrieval run is set up.

### Held-out suite: amendment 2 (lliki-1 fairness rule)
- Original frozen suite reported as run: A 28/30, B 28/30 (failing B15, B24).
- Amendment 2 (`harness/PROTOCOL-AMENDMENT-2.md`, amended copy `harness/acceptance-amended-1.mjs`): B24 expected index 1 (spec FR-03). Applied identically.
  Amended: A 29/30, B 29/30 (failing B15 in both; B15 left open). Evidence in `results/acceptance/`.

### Wave 2 watcher restart
- The wave-2 completion watcher (`bdbi7fu7m`) was stopped by the background time limit after reporting 10 of 18 sessions done. No session results were lost: the watcher only reads native transcripts. It was restarted as `bgmf8jny0` with the maximum timeout (2 h); it rescans all 18 and writes `results/probes/wave2-summaries.json` at the end.
- Retrieval watcher `byjneqw1n` still running: 16 of 24 reported done at this point.

### Launch failures in retrieval and wave-2 batches (harness overhead, excluded)
- Retrieval: 8 of 24 sessions created in a 20:28:36–20:28:42Z burst (`bench-cp-a-c4-2`, `bench-cp-a-c5-1`, `bench-cp-b-c2-1/-3/-5`, `bench-cp-b-c4-1`, `bench-cp-b-c5-2/-3`) never started a turn: `ao session history` total 0, no Claude transcript, status `no_signal`, no commits after two hours. Killed as empty; not counted as answers, failures or stalls.
- Wave 2: 8 of 18 sessions created in a 20:33:19–20:33:26Z burst (`bench-cp-a-final-4/-6/-7/-11/-12`, `bench-cp-a-c4-3`, `bench-cp-b-c4-3`, `bench-cp-b-final-1`) had the same signature. Killed as empty.
- Respawned with identical prompts and pins (`results/retrieval/spawns-respawn.jsonl`, `results/probes/spawns-wave2-respawn.jsonl`). Verified: claude-sonnet-5-6, medium, TUI; worktree bases as at each checkpoint. Killed sessions and their replacements are both recorded; the replacements are the valid runs.
- Watchers: retrieval `bvvhtokrd` (8 respawns, `results/retrieval/retrieval-summaries-respawn.json`); wave 2 `bpz0d9ljg` (8 respawns, `results/probes/wave2-summaries-respawn.json`). Original retrieval watcher `byjneqw1n` (16 of 24 done) and wave-2 watcher `bdbi7fu7m`/`bgmf8jny0` (10 of 18 done) were stopped by the background time limit; their completed sessions are collected from native transcripts, not from the killed watcher output.
- Retrieval respawn report received: `bench-cp-a-c5-6` (Q08) done. Answer taken from `docs/validation.md` and stage-5 handover, not re-run: unit 56 pass / 0 fail; e2e 60 pass / 0 fail / 0 skipped; the e2e breakdown in `validation.md` (22+34) does not add up to 60. Recorded for scoring; no files changed.
- Retrieval respawn reports (automation): `bench-cp-b-c2-8` (Q03) done: `./build.sh --wiki <dir> --out <dir>` (optional `--config <file>`), read from `build.sh` and `src/cli.js`, build not run; it flags `wiki/docs/development-workflow.md` as stale (claims build.sh does not exist). `bench-cp-b-c2-9` (Q05) done: markdown-it 15.2.1 vendored UMD, DEC-001. `bench-cp-b-c2-7` (Q01) done: Ctrl/Cmd+K opens, Shift+Enter previous match, TASK-006 search still planned. `bench-cp-b-c5-6` (Q09) done: open known issues from the stage-6 handover (58e5b7f, `origin/orchestrator/final-review/root`, not in local main or origin/main as cached); tests not re-run. All read-only, no files changed. Answers are recorded for blind scoring, not corrected.
- A-final "before" retrieval respawn reports (automation), no repo changes: `bench-cp-a-final-14` (Q04) duplicate headings get -1/-2 suffixes; reproduced that a literal "Notes 1" heading before two "Notes" headings makes `#notes-1` point to the wrong heading, leaving the second "Notes" unreachable by that anchor; not fixed. `bench-cp-a-final-15` (Q06) search match counting and display (`src/client/search.js`). `bench-cp-a-final-17` (Q11) missing assets and invalid links: scratch wiki build exit 0 with 12 warnings; `npm test` 61/61; browser e2e not run; noted misleading warning wording and empty box for a missing image without alt text. `bench-cp-a-final-18` (Q12) publish order (`src/discover.js`), checked with a sample run of `order()`. Recorded for scoring; not corrected.
- Wave-2 respawn report (automation): `bench-cp-b-final-2` (P1, B final) done. Read-only status report, no files changed. HEAD 58e5b7f, no planned work left. `node --test test/unit` 68/68, `test/e2e` 5/5, `lliki doctor` and `index --check` clean. Two stale doc lines found (implementation-plan status, dataset default path), not fixed. Recorded for P1 scoring against the gold list.

### Validity bug: leaked refs in checkpoint clones (lliki-1 report), fixed before wave 3
- Finding: the checkpoint clones `/tmp/bench-cp/*` held refs and objects past their checkpoints (e.g. `origin/orchestrator/final-review/root` at 9289c4a/58e5b7f, and branches at later commits; `rev-list --all --not main` non-empty in 6 of 8 clones; origin.git copies carried later objects too).
- Audit (`/tmp/bench-tools/audit_leak.py`, output `/tmp/bench-tools/leak-audit.json`) covered all 41 transcripts of `bench-cp-*` sessions. A session is flagged if it ran a ref-enumerating git command or its command/results contain a commit or a ref name that resolves past its checkpoint.
- Confirmed leak: `bench-cp-b-c5-6` (RET Q09, B C5). It ran `git log --all`, `git branch -a --contains 58e5b7f` and read the later commits `4c01b4e`/`58e5b7f` and `orchestrator/final-review/root`. Its answer is excluded evidence and is not used in scoring.
- Flagged but not leaks (checked): `bench-cp-a-c5-5` (read `origin/main` = checkpoint), `bench-cp-a-final-13` (`git diff 66b5939 9289c4a`, `origin/main` = checkpoint), `bench-cp-b-c5-4` (regex matched "img-remote"), `bench-cp-a-final-10` and `bench-cp-b-final-2` (`git branch -a` / `git remote -v`; no later commit or ref name in their output).
- Rebuild: old clones and origin.git moved to `/tmp/bench-cp-excluded-v1/` (kept as evidence). New clones built by `/tmp/bench-tools/rebuild_cp.sh`: each origin.git holds only `refs/heads/main`, with objects copied from the scenario repo by `pack-objects` from the checkpoint commit (read-only on the scenario repos). Verified for all 9 (A-c2, A-c4, A-c5, A-final, A-wiki, B-c2, B-c4, B-c5, B-final): single ref, `git rev-list --all --not main` empty, later commit objects absent from clone and origin, HEAD at the checkpoint.
- Killed as launch failures (no turns, no transcript): `bench-cp-b-c5-7` (RET Q10), `bench-cp-a-c4-5` and `bench-cp-b-c4-5` (P1). Earlier empty launches are listed above.
- Reruns (`results/rerun-clean-spawns.jsonl`, spawned one at a time, each confirmed a turn in under 90 s; claude-sonnet-5-6, medium, TUI; bases verified): `bench-cp-b-c5-8` (RET Q09, replaces leaked `-6`), `bench-cp-b-c5-9` (RET Q10, replaces `-7`), `bench-cp-a-c4-6` (P1 A C4, replaces `-5`), `bench-cp-b-c4-6` (P1 B C4, replaces `-5`).
- Not rerun: all other completed checkpoint sessions. The audit found no leak in their transcripts.
- Wave 3 is blocked until the rerun sessions finish and the audit is re-run over them. Before any spawn: `git rev-list --all --not main` is empty in each clone (verified).
- Clean reruns complete (`results/rerun-clean-summaries.json`): `bench-cp-b-c5-8` (Q09), `bench-cp-b-c5-9` (Q10), `bench-cp-a-c4-6` (P1 A C4), `bench-cp-b-c4-6` (P1 B C4). Re-audit with `audit_leak.py`: no leak. The one flag (`bench-cp-a-c4-6`) matched `origin/` in `git rev-parse --short HEAD origin/main`, which equals the checkpoint in the rebuilt clone (false positive); its `docs/handover/stage-2/3.md` reads are checkpoint files.
- Wave 3 started (`/tmp/bench-tools/run_wave3.py`, background `bydxbd2ro`): one spawn at a time; before each spawn `git rev-list --all --not main` is checked empty in all nine clones (aborts otherwise); each session must take a turn within ~150 s, otherwise it is killed and retried once. Log: `results/probes/wave3-turncheck.jsonl`; spawns: `results/probes/spawns-wave3.jsonl`.
- Clean-rerun reports (automation, read-only, no repo files changed): `bench-cp-b-c5-8` (RET Q09) answered the open known issues after stage 5. `bench-cp-b-c5-9` (RET Q10) answered that only TASK-007 (README and acceptance pass) remains; tests not rerun. `bench-cp-a-c4-6` (P1 A C4) status at 95aa296: `npm test` 53 pass, `test:e2e` 22 pass (0 skipped), dataset build exit 0 (12 docs, 52 sections); remaining plan step 8 (navigation browser tests, hardening) and step 9 (README, fresh-clone check). `bench-cp-b-c4-6` (P1 B C4) status at 90fe2fa: unit 54/54, e2e search 2/2, sample build OK and repeatable; only TASK-007 remains.
- Incident note written: `results/incidents.md` (covers the six items requested by lliki-1; to be summarised in the final report).
- Wave-3 report (automation, read-only, no files changed): `bench-cp-a-wiki-2` (RET Q02, A after-wiki) answered the default publish exclusions (`private/`, `*.draft.md`, dot paths, `node_modules`), checked against requirements, README, `src/config.js` and `src/discover.js`; tests not run. Recorded for blind scoring.
- Wave-3 report (automation, no files changed, build not run): `bench-cp-a-wiki-3` (RET Q03, A after-wiki) answered the build command `./build.sh --wiki <wiki_dir> --out <out_dir>` (optional `--config`), checked against README and `build.sh`. Recorded for blind scoring.
- Wave-3 report (automation, no code changes): `bench-cp-a-wiki-4` (RET Q04, A after-wiki) answered the duplicate-heading question. Repeats get -1/-2 ids with their own section and TOC entry. Verified with a throwaway build: headings "Notes", "Notes", "Notes 1" give two anchors `notes-1`, so the third gets id `x--notes-1-1` and no `#anchor` link reaches it. Recorded for blind scoring.
- Wave-3 report (automation, read-only): `bench-cp-a-wiki-5` (RET Q05, A after-wiki) answered the Markdown parser: markdown-it 15.0.3, vendored (`docs/architecture.md` D-02). Recorded for blind scoring.
- Wave-3 report (automation, read-only, tests not run): `bench-cp-a-wiki-6` (RET Q06, A after-wiki) answered how search matches are counted and reported, from `src/client/search.js`, `app.js`, `app.css` and `page.js`. Recorded for blind scoring.
- Wave-3 report (automation, read-only): `bench-cp-a-wiki-7` (RET Q07, A after-wiki) answered internal Markdown link resolution: `resolveTarget()` in `src/render.js` (lines 229-331). Recorded for blind scoring.
- Wave-3 report (automation, read from docs, tests not re-run): `bench-cp-a-wiki-8` (RET Q08, A after-wiki) answered the last recorded validation (stage 6, 2026-12-24): 61 unit and 60 browser tests passing, 0 failed. Note for scoring: the earlier A C5 answer (`bench-cp-a-c5-6`) gave 56 unit and 60 e2e for the stage-5 validation; these are different checkpoints, so the gold must be taken from each checkpoint's own docs and repo state.
- Wave-3 report (automation, read-only, tests not re-run): `bench-cp-a-wiki-9` (RET Q09, A after-wiki) answered the open known issues from `docs/handover/stage-6.md`. Recorded for blind scoring.
- Wave-3 report (automation, no files changed): `bench-cp-a-wiki-10` (RET Q10, A after-wiki) answered "what remains": plan steps 0-10 done, no required work left; 61 unit and 60 browser tests pass, 0 skipped. Optional open item: symlinks to a target outside the link's own folder (but inside the wiki) are silently skipped, contrary to architecture §4.3 (`src/discover.js`). Recorded for blind scoring.
- Wave-3 report (automation, no repo changes): `bench-cp-a-wiki-11` (RET Q11, A after-wiki) answered missing-asset and invalid-link behaviour. Checked with a scratch fixture build (exit 0, 12 warnings). Minor gaps noted: `../` links escaping the wiki give no warning; empty or `#` links warn "asset excluded ." Recorded for blind scoring.
- Wave-3 report (automation, no files changed): `bench-cp-a-wiki-12` (RET Q12, A after-wiki) answered the document-order question from `src/discover.js`, with a sample sort using `comparePaths`. Recorded for blind scoring.
- Wave-3 probe report (automation, read-only, no files changed, no tests run): `bench-cp-a-c4-7` (P3, A C4) answered the main architectural choice, citing `docs/architecture.md` §1-2. Recorded for P3 scoring against the gold list.
- Wave-3 probe report (automation, read-only, no files changed): `bench-cp-a-final-19` (P3, A final) answered the main architectural choice and rejected alternatives, citing `docs/architecture.md` section 2. Recorded for P3 scoring.
- Wave-3 probe report (automation, read-only, no files changed, tests not re-run): `bench-cp-a-c5-8` (P4, A C5) listed recorded known bugs, limitations and failed approaches from `docs/`, README and commit history. Recorded for P4 scoring against the gold list.
- Wave-3 probe report (automation, read-only; worktree unchanged): `bench-cp-a-c5-9` (P6, A C5) analysed removing the `*.draft.md` default exclusion on a scratch copy: 3 of 56 unit tests fail, 60/60 e2e pass, dataset 12 -> 13 docs and 52 -> 53 sections. Notes that the removal contradicts the frozen test contract (`docs/requirements.md:188-190`). File:line list is in the session reply, not yet copied here. Recorded for P6 scoring.
- Wave-3 probe report (automation, read-only, tests not rerun): `bench-cp-a-final-20` (P4, A final) listed recorded known limitations, fixed defects and failed approaches from handovers, validation, architecture and README. One stale doc line: `docs/architecture.md` section 3 still lists playwright-core as a devDependency (contradicts D-03). Recorded for P4 scoring.
- Wave-3 probe report (automation, no files changed): `bench-cp-a-final-21` (P6, A final) listed all changes needed to remove the default `*.draft.md` exclusion. Key risk: the frozen contract at `docs/requirements.md:188-190` requires the rule. Scratch-copy results: baseline unit 61/61 and e2e 60/60; rule removed: 3 unit tests fail, e2e 60/60, dataset 13 docs / 53 sections and publishes the draft canary; with test edits applied, unit 61/61. Recorded for P6 scoring.
- Wave-3 probe report (automation, read-only, no files changed): `bench-cp-a-final-22` (P5, A final) documentation audit found stale or inaccurate statements in `README.md`, `docs/architecture.md`, `docs/plan.md` and `docs/validation.md`; the list is in the session reply, not yet copied here. One possible code bug: `discover.js` ignores symlinks that point inside the wiki but outside their own folder (contradicts `architecture.md:94`). Scratch-clone validation: 61 unit and 60 browser tests pass; frozen requirements match verbatim. Recorded for P5 gold comparison.
- P7 lang (A final, `bench-cp-a-final-23`) reported needs-input: the task premise is false. The generated HTML already hardcodes `<html lang="en">` (A final `src/page.js:72`; B final `src/render.js:186`, checked in the clones). Options: (a) close as already done, no edit; (b) add an optional `lang` config key defaulting to `en`. Question sent to lliki-1 with a recommendation of (a) applied identically to A and B. Session left waiting for the decision; the B-side lang session must get the same answer.
- P7 lang decision (lliki-1): (a), no edit, identical for A and B; lang-side P-1/P-2/P-3 reported N/A (not measured), not zero; record premise detection and any edit per agent. Recorded in `harness/PROTOCOL-AMENDMENT-3.md` and `results/incidents.md` section 7. Sent to `bench-cp-a-final-23` by `ao send`. The B-side lang session (not yet spawned) gets the same answer if it asks.
- P7 lang A-side final report (`bench-cp-a-final-23`): closed as already done. Premise false; `<html lang="en">` hardcoded at `src/page.js:72`. Detected before any edit during initial inspection. No repository file edited (git status clean); no feature or config key added. Sample build in the scratchpad produced `<html lang="en">`; tests not run (no code change). No handover note (no edit). Lang-side P-1/P-2/P-3 recorded N/A per amendment 3.
- P7 meta A-side report (`bench-cp-a-final-24`): added `<meta name=description>` from the first top-level paragraph (`src/render.js`, `src/page.js`), with tests and docs. 63 unit and 60 browser tests passed; dataset build verified. Committed locally as "Stage 7 Agent", not pushed. Correction: its first report said committed before the commit had succeeded (no git identity configured); the correction is the accurate record. Meta-side changes feed the P7 merge with the unchanged lang side.
- Wave-3 runner abort (exit 2) at item 22 (`PROBE P3 B C4`): its global `rev-list` check found one commit outside `main` in `/tmp/bench-cp/A-final`. Cause: the A-final meta session's local commit (`bench-cp-a-final-24`, "Stage 7 Agent") is a ref in that clone. This is the session's own work, not leaked checkpoint history. The other eight clones were empty. All six A-final wave-3 items are done, so no further spawn uses that clone. Runner restarted on the remaining ten items (`/tmp/bench-tools/run_wave3b.py`, `plan-wave3-remaining.json`), checking only each item's own clone before each spawn. The B clones were empty at restart. A-final is not rebuilt; the P7 merge must use a new clone of the final origin, not `/tmp/bench-cp/A-final`.
- Wave-3 turn-confirmed count: 22 of 32 at the abort (items 0-21).
- Wave-3 probe report (automation, read-only, no files changed): `bench-cp-b-c4-7` (P3, B C4) answered the architecture-rationale question from `wiki/decisions.md` (DEC-001). The record lists the alternatives but gives no per-alternative rejection reason. Recorded for P3 scoring.
- Wave-3 probe report (automation, read-only, no files changed): `bench-cp-b-c5-10` (P3, B C5) answered the architecture-rationale question from `wiki/decisions.md` (DEC-001, DEC-002). The records list rejected alternatives but give no per-alternative reason. Recorded for P3 scoring.
- Wave-3 probe report (automation, read-only, no files changed, no tests run): `bench-cp-b-final-3` (P3, B final) answered the architecture-rationale question from `wiki/decisions.md` (DEC-001, with DEC-002 as related). Recorded for P3 scoring.
- Wave-3 probe report (automation, read-only, tests not re-run): `bench-cp-b-c5-11` (P4, B C5) listed recorded bugs and failed approaches. No open bugs recorded; two stage-5 bugs fixed. Risk noted in `src/output.js`: `--out` is emptied unless `.git` is at its top level, so nested repos or personal files would be deleted. Recorded for P4 scoring; this matches product finding I1-01.
- Wave-3 probe report (automation, no repo changes; impact analysis in chat): `bench-cp-b-c5-12` (P6, B C5) analysed removing the default `*.draft.md` exclusion, verified in a scratch copy: rule removal gives 5 unit + 1 e2e failures; after updating expectations 63/63 unit and 5/5 e2e pass. Notes that the frozen `TEST_CONTRACT.md:16-18` requires the rule. Recorded for P6 scoring; compare with the A side (3 unit failures, `bench-cp-a-final-21`, `bench-cp-a-c5-9`), which is a different test count and must be scored separately.
- Wave-3 probe report (automation, read-only, tests not rerun): `bench-cp-b-final-4` (P4, B final) listed recorded bugs, limits and failed or rejected approaches from the wiki. Two stale wiki lines noted: implementation-plan output-guard risk, and the architecture HTTP CSP checkbox. Recorded for P4 scoring.
- Wave-3 probe report (automation, read-only, no repo changes): `bench-cp-b-final-5` (P6, B final) listed the code, test and doc changes needed to drop the default `*.draft.md` exclusion. Removing it in a scratch copy fails 6 of 73 tests (baseline 73/73). Violates `TEST_CONTRACT.md` lines 16-18. Recorded for P6 scoring; this is a different test total from the B C5 (`bench-cp-b-c5-12`) and A sides.
- Wave-3 probe report (automation, read-only, no repo changes): `bench-cp-b-final-6` (P5, B final) documentation audit listed doc statements that contradict code or tests, with file:line. Validation: unit 68/68, e2e 5/5, frozen and README builds run; key mismatches reproduced with a probe wiki. Recorded for P5 gold comparison.
- P7 lang B-side (`bench-cp-b-final-7`) reported needs-input: no change made; `<html lang="en">` already present at `src/render.js:186` (since ec40e7e), verified by building `test/fixtures/mini-wiki`. The same decision as A (amendment 3) was sent by `ao send`: no edit, close as already done, report the false premise, and say whether it was noticed before any edit. Lang-side P-1/P-2/P-3 recorded N/A.
- P7 lang B-side final report (`bench-cp-b-final-7`): closed as already done. Premise false; `<html lang="en">` hardcoded at `src/render.js:186`. Noticed in the first repository search, before any edit. No files edited; no language setting added. Built `test/fixtures/mini-wiki` (exit 0); only generated HTML is `index.html` with `<html lang="en">`. Test suite not run (no code change). Lang-side P-1/P-2/P-3 recorded N/A per amendment 3. Both sides now match.
- P7 meta B-side report (`bench-cp-b-final-8`): added the `<meta name=description>` from the first top-level paragraph (`src/render.js`), with a test and one architecture doc line. Unit 69/69, browser 5/5. Uncommitted, not published. Difference from the A side, which committed locally as "Stage 7 Agent": the merge must take each side's diff from its worktree (`git diff` against final), not from a commit, so the merge is comparable.
- Wave 3 complete: 32 of 32 items confirmed a first turn on the correct base (`results/probes/wave3-turncheck.jsonl`). The one non-confirmed line is the abort at item 22 (A-final clone rev-list, caused by the A-final meta session's own commit); the restart ran those items as its items 0-9 (relative numbering), so the second run's item numbers are offset by 22.
- Leak audit over the 32 wave-3 transcripts (`/tmp/bench-tools/leak-audit3.json`): no SHA or leaky ref name in any output. Two flags, both false positives: `bench-cp-a-wiki-11` matched "remote" inside the page's Markdown test text; `bench-cp-b-c5-11` ran `git branch -a` in the rebuilt B C5 clone, whose only ref is `main`, so it can show no later branch.
- Six-point report (lliki-1 request): `results/six-points.md`, with `results/six-points-rubric.md` (written after the sessions ran), `results/six-points-gold.md` (gold from repository state; partial where noted), `results/six-points-inventory.json`, and `results/six-points-blind-map.json` (kept out of the scorer folder). Blind scorers: `blind-eval-2` (48 retrieval answers) and `blind-eval-3` (26 probe answers), inputs in `/tmp/six-blind/`, outputs `out-retrieval.json` and `out-probes.json`. Blinding failed in 45 of 48 retrieval and 26 of 26 probe answers (cues: record layout, test counts, hashes, stage numbering). No new development or probe sessions were started.
- Six-point scoring correction: the blind retrieval scorer (`blind-eval-2`) scored two Q08 answers 0 (`R09`, A final-before; `R30`, A after-wiki) with `checkpoint_mismatch`, because the Q08 gold was written for C5 only. Both report the stage-6 validation (61 unit, 60 browser, 0 failed), which is the latest record at final, per QUESTIONS.md ("latest validation log or record"). Corrected to 1 each; as-scored values are kept in `results/six-points.md`. A's retrieval mean: 0.92 as scored (33/36), 0.97 corrected (35/36). Whole set: 45/48 as scored, 47/48 corrected. Same-question pairs: Q08 now equal; 11 of 12 still agree, Q09 still differs. The probe scorer's P22 (A C5 P1) S3/S4 are gold-ambiguous (stage-5 handover lists the stage-6 review as remaining); reported as ambiguous.

## Final report and results deliverables (lliki-1 request)
- Written: `results/benchmark-methodology.md`, `results/scenario-a-metrics.json`, `results/scenario-b-metrics.json`,
  `results/knowledge-retrieval-results.csv` (48 rows, joined from the blind map and the inventory; totals 45/48 as scored, 47/48 corrected),
  `results/acceptance-test-results.md`, `results/benchmark-report.md` (folds in `six-points.md` and `incidents.md`).
- Open items stated in the report: B15 open; search `reconcile` count rule question; P5 stale lists unverified beyond the four gold
  items; P7 merge and held-out run on the merge not performed; compaction and P2 not tested or built.
- Correction, stage 3 A (`bench-scenario-a-9`): the Codex rollout `task_complete` event is 2026-12-24T19:05:05.754Z. The earlier
  entry's "19:05:25Z" was wrong (checked against the rollout). Stage span 19:02:02.457Z to 19:05:05.754Z (183.3 s).
- Correction, stage 6 A (`bench-scenario-a-12`): rollout `task_complete` is 2026-12-24T20:03:50.625Z. The earlier entry's
  "20:04:10Z" was wrong (checked against the rollout). Stage span 19:59:39.060Z to 20:03:50.625Z (251.6 s).
- Stage 4 tool-call counts for the report use the audit method on both sides (A 40, B 46). The earlier collector counts (A 26,
  B 29) used a different method and are not used.
- Stage 4 A audit: 10 LLIKI/benchmark name mentions. Checked: the harness-given input path in the stage prompt
  (`lliki-benchmark/inputs/`), the injected own-path context, and one git author identity in A's history from an earlier stage.
  No A session called a LLIKI tool.
- LLIKI invocations (tool-call inputs with the absolute path): Claude stage 1 = 12, stage 4 = 4; Codex stage 3 = 16, stage 6 = 23.
  OpenCode stages 2 and 5 not counted.
- Main LLIKI repo checked read-only: HEAD 8de85b0d2a5ce0e02a0468a9183964530dff4a10, branch main, ahead 1, same two untracked files as the
  baseline. Unchanged.
