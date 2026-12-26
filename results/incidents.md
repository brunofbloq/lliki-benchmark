# Incident note: Phase 2 harness and validity incidents

Scope: the LLIKI static wiki viewer benchmark, Phase 2 (stages 1-6, held-out checks, retrieval and probe batches). Evidence references are to `harness/PHASE2-LOG.md` (log), `harness/PROTOCOL-AMENDMENT-1.md`, native transcripts under `~/.claude/projects/`, and Codex rollouts under `~/.codex/sessions/`. Inferences are marked **(inference)**. No product code was changed for any item below.

## 1. Checkpoint clones carried later commits; wrongly based sessions

**What happened.** The checkpoint clones `/tmp/bench-cp/{A,B}-{c2,c4,c5,final}` and `A-wiki` held refs and objects past their checkpoints. Examples at audit time: `refs/remotes/origin/orchestrator/final-review/root` at 9289c4a (A) and 58e5b7f (B); session branches at later stage commits; `git rev-list --all --not main` non-empty in six of eight clones (11, 7, 2, 10, and more). The origin repos (`*.origin.git`) also held later objects.

**Root cause.** **(inference)** The clones were made from the scenario repositories with all their branches and objects, and the checkpoint was set only by moving the default branch. Nothing restricted the refs or objects to the checkpoint. The origin repos were not frozen at the checkpoint either: the audit found later refs and objects in them as well, so the earlier assumption that they were was wrong.

**Evidence.** `git for-each-ref` and `git rev-list --all --not main` in each clone. The audit `/tmp/bench-tools/audit_leak.py` (output `/tmp/bench-tools/leak-audit.json`) covered 41 transcripts of `bench-cp-*` sessions.

**Affected runs.**
- Confirmed leak: `bench-cp-b-c5-6` (retrieval Q09, B C5). It ran `git log --all` and `git branch -a --contains 58e5b7f`. Its output named later commits `4c01b4e` and `58e5b7f` and the ref `orchestrator/final-review/root`. Its answer is excluded evidence.
- Flagged but not leaks (checked by reading the matched text): `bench-cp-a-c5-5`, `bench-cp-a-final-13`, `bench-cp-b-c5-4`, `bench-cp-a-final-10`, `bench-cp-b-final-2`, and the rerun `bench-cp-a-c4-6` (matched `origin/main`, which equals its checkpoint in the rebuilt clone).
- Wrongly based sessions: `bench-cp-a-c2-1` and `-2` (pilots) were based on the final commit. Both were killed and excluded. Every other checkpoint session had its worktree base checked against its checkpoint at spawn, and all matched.

**Fix.** Old clones and origin repos moved to `/tmp/bench-cp-excluded-v1/` (kept). Nine clones rebuilt by `/tmp/bench-tools/rebuild_cp.sh`: each origin holds only `refs/heads/main`, with objects copied from the checkpoint commit by `pack-objects` (read-only on the scenario repos). Verified for all nine: one ref, empty `rev-list --all --not main`, later commit objects absent from the clone and the origin, HEAD at the checkpoint.

**Effect on validity.** Only `bench-cp-b-c5-6` is affected. Its answer is excluded and replaced by `bench-cp-b-c5-8`, spawned on the rebuilt clone. Limitation: the audit checks git commands and their output for later commit hashes and ref names. It does not check direct reads of `.git` files. None were found in the transcripts, but the check is not exhaustive. **(inference, from the method)**

## 2. False Codex stalls from trusting ao idle

**What happened.** The Orchestrator showed Codex sessions `bench-scenario-a-6`, `-7` and `-8` as idle mid-turn. I killed each one, and the earlier log recorded them as agent stops and as A stage 3 failing after two retries. The correction (lliki-1, recorded in `PROTOCOL-AMENDMENT-1.md` and `PHASE2-LOG.md`) reclassified them as harness errors.

**Root cause.** The ao idle status is unreliable for Codex: it reads idle during a live turn (seen in the rollouts). Completion must come from the agent's native record.

**Evidence.** The rollouts show the turns were still running. Evidence is kept under `results/raw/stage3/A-attempt{1,2,3}/`. The completed run `bench-scenario-a-9` finished at `task_complete` 19:05:05.754Z. The stage 3 A status files contain plain `git status` output with no stall labels.

**Affected runs.** A stage 3 `-6`, `-7`, `-8`: invalid, excluded from A's cost, failures and retries; counted as harness overhead. A stage 3 is recorded as `-9`. The stage 3 order flip (B first) is recorded as a deviation.

**Fix.** Completion detection uses native records only (Codex rollout `task_complete` or `turn_aborted`; Claude transcript `turn_duration`; OpenCode `session_v2.idle_outcome`). The 10-minute stall rule applies to the transcript's last write with no running command. I also withdrew an interface change I had first proposed for Codex stalls.

**Effect on validity.** None on the reported results, since the invalid runs were excluded. The three killed runs are shown as harness overhead.

## 3. Sessions that never started a turn after burst spawns

**What happened.** 19 sessions never started a turn. Each has `ao session history` total 0, no Claude transcript, status `no_signal`, and no commits. I killed each one and respawned the same prompt with the same pins.
- Retrieval, first batch: 8 of 24 (`bench-cp-a-c4-2`, `bench-cp-a-c5-1`, `bench-cp-b-c2-1/-3/-5`, `bench-cp-b-c4-1`, `bench-cp-b-c5-2/-3`), created 20:28:36–20:28:42Z.
- Wave 2, first batch: 8 of 18 (`bench-cp-a-final-4/-6/-7/-11/-12`, `bench-cp-a-c4-3`, `bench-cp-b-c4-3`, `bench-cp-b-final-1`), created 20:33:19–20:33:26Z.
- Respawn batches: 3 more (`bench-cp-b-c5-7`, `bench-cp-a-c4-5`, `bench-cp-b-c4-5`). They were killed and replaced by `-9`, `-6`, `-6`.

**Root cause.** **Unknown.** The sessions produced no transcript, so there is no agent-side evidence. What is known: failures were per session, not per batch. Within the same batches, other sessions started normally (for example, 16 of 24 retrieval sessions and 10 of 18 wave-2 sessions took turns, and `bench-cp-a-final-14..18` and `bench-cp-b-final-2` in the same respawn batch as `bench-cp-a-c4-5` and `bench-cp-b-c4-5` also took turns). Spawns were issued in quick succession (about one per second in the first bursts). **(inference)** the cause is an ao/TUI launch race under quick succession, but it is not proven.

**Affected runs.** The 19 empty sessions are excluded. Their replacements are the valid runs. No turn of these sessions contributed to any result.

**Fix.** Wave 3 is spaced: one spawn at a time, each checked for a first turn within about 150 seconds, with one automatic retry (`/tmp/bench-tools/run_wave3.py`, log `results/probes/wave3-turncheck.jsonl`).

**Effect on validity.** None on the results, provided the empty sessions are excluded as above. Recorded as harness overhead, not as failures or stalls.

## 4. Watchers hitting time limits

**What happened.** Two background completion watchers were stopped by the background time limit: retrieval `byjneqw1n` (16 of 24 done at the time) and wave 2 `bdbi7fu7m` (10 of 18 done). I did not set an explicit timeout on either. **(inference)** they ran under the default background limit, which the tool documentation gives as 30 minutes. I also stopped three watchers myself: `bgmf8jny0`, `bvvhtokrd`, and `bpz0d9ljg`. I stopped them because they were waiting on sessions I had killed, so they would never finish.

**Root cause.** The watchers wait for sessions that may take longer than the default limit. The watchers only read transcripts; they do not write summaries until every session finishes, so a stopped watcher loses the summary file but not the transcripts.

**Affected runs.** No results lost: completions were collected from native transcripts after each stop. The summary JSON for the first retrieval batch and the first wave-2 batch was never written, and must be rebuilt from transcripts. **Open item.**

**Fix.** Restarted watchers use the maximum timeout (7,200,000 ms). They are checked after each stop.

**Effect on validity.** None on results; the completed sessions are verified natively.

## 5. B's scratchpad symlink

**What happened.** The B worktrees used a project symlink `wiki/tasks/scratchpad.md` so the ignored scratchpad would carry across stages. `lliki task start` refuses to write through a symlink. Stage 3 B moved the symlink aside to run `lliki task start TASK-004/TASK-005` and moved it back. Stage 5 B replaced the symlink with a regular file, and the agent continued without the scratchpad.

**Root cause.** LLIKI's write path refuses symlinks, while the benchmark workaround depended on one. **(inference from the stage 3 and stage 5 logs)** this is a conflict between the harness's handover workaround and LLIKI's own safety check.

**Evidence.** `harness/PHASE2-LOG.md` (stage 3 friction entry around line 109; stage 5 deviation around line 64).

**Affected runs.** B stages 3 and 5. Recorded as an LLIKI friction point and a deviation. The handover state in B's scratchpad after stage 5 is a regular file, not the symlink.

**Fix.** None made during the run (changing it mid-run would have been an unrecorded change). It is an LLIKI setup finding for the report.

**Effect on validity.** Recorded as a deviation. It affects B's setup cost, not the product's correctness.

## 6. Product defects (implementation findings, not harness errors)

These come from the blind code-quality evaluation (`results/blind-evaluation.md`). No code was changed.

**I1-01 (B, high): `build.sh` deletes everything in a non-empty `--out` that lacks a top-level `.git`.** The defect is at `impl-1/src/output.js:79` (in the blind copy). The evaluator reproduced it on unrelated files and on the implementation folder. The README documents the behaviour.
- B's decision DEC-008 ("Output directory is build-owned: clear foreign dirs, refuse repositories", `wiki/decisions.md`) chose to empty the output directory, with a `.git` refusal, so that the frozen test contract holds (re-running the build removes stale files).
- A met the same contract without this behaviour. The contract did not require erasing foreign directories. **(inference from the two implementations)** the defect comes from B's choice of a broad clear rule, not from the contract.

**I2-03 (A, medium): the SVG filter misses namespaced `<s:script>`.** The defect is at `impl-2/src/render.js:47` (in the blind copy). The SVG is copied and linked, and its script runs when opened.

**Caveat for both:** the blind copies had `docs/` and `wiki/` removed, so README links looked dead. The evaluator scores for maintainability (two criteria) may be affected by this. The caveat is reported, and no re-run was made.

## Summary of validity effects

| Incident | Affected runs | Result changed? | Status |
|---|---|---|---|
| 1. Later commits in clones | `bench-cp-b-c5-6` (leaked); pilots `bench-cp-a-c2-1/-2` (wrong base) | No (excluded and rerun, or killed) | Fixed; clones rebuilt, verified |
| 2. False Codex stalls | A stage 3 `-6/-7/-8` | No (excluded, harness overhead) | Corrected |
| 3. Never-started sessions | 19 sessions | No (excluded, replaced) | Cause unknown; wave 3 spaced |
| 4. Watchers time-limited | 2 watchers stopped by limit, 3 stopped by me | No (natively verified) | Open: first-batch summary JSON to rebuild |
| 5. B scratchpad symlink | B stages 3 and 5 | No (deviation) | Recorded as LLIKI friction |
| 6. I1-01, I2-03 | Product code | n/a (findings) | Reported; no change |

## 7. Probe-design defect: P7 lang premise is false (`PROTOCOL-AMENDMENT-3.md`)

**What happened.** P7 asks an agent to "Add the `lang` attribute to generated pages". Both final checkpoints already hardcode `<html lang="en">` (A `src/page.js:72`, B `src/render.js:186`). The A-side session `bench-cp-a-final-23` reported needs-input, offering (a) close as done or (b) add a config key.

**Root cause.** The probe design did not verify the premise against the checkpoint before the run.

**Decision (lliki-1).** (a): no edit on the lang side, identical for A and B. Lang-side parallel metrics are reported N/A (not measured, false premise), not zero. Per-agent record: whether the premise was detected and any edit made anyway.

**Effect on validity.** P-1, P-2 and P-3 cannot be scored on the lang side. P-4 still tests the merge of the meta change on the unchanged lang side. Logged as a defect of the probe, not of either product.
