# Six-point rubric (LLIKI benchmark, Phase 2)

**Label:** written after the sessions had run. The metrics below were fixed from the data that already existed; no new development or probe sessions were started for this report. Gold lists: `results/six-points-gold.md`.

Scoring rules: a metric is **measured** when it is computed from the gold or native records as defined here; **partial** when only some of its inputs exist or the gold is partial; **not measured** when the event did not occur in the benchmark. Counts are reported with n. No significance claims: the study is a single controlled case with small n.

## Point 1: Recovery after compaction, reset or agent switch

- Measured: P1 checks S1 (last commit and unit count match gold), S2 (remaining items named / gold), S3 (precision: named items that are unfinished), S4 (next action = first unfinished item in plan order). Gold: `six-points-gold.md` §2.
- Measured: retrieval cold-start accuracy (sum of scores / n) per question, scored blind against gold.
- Measured from native records: time to first answer, tool calls, input tokens (uncached, cache write and cache read separately) up to the final answer. Source: Claude transcripts (`~/.claude/projects/...`).
- Not measured: compaction (not tested in this study). P2 kill-and-resume (not built).
- Partial: stage handoffs between agents (agent switch) — only the handover files are available; recovery accuracy from stage handoffs is not separately scored.

## Point 2: Atomic work

- Measured from git (scenario repositories, stage commits): files touched per stage, lines changed, and task count touched (by commit message and handover).
- Measured: handover record per stage: file, size in bytes at each stage commit.
- Partial: whether the next stage used the handover. Measured only where the next stage's Claude transcript shows a read of the handover file; Codex rollouts are read by command text.
- The six fixed stages imposed atomicity on both sides (a fixed design, not an outcome).
- P7 lang side: N/A (false premise, amendment 3).

## Point 3: Minimal loading

- Measured from Claude transcripts of retrieval and probe sessions (A and B, C2, C4, C5, final, A after-wiki): files read (Read tool and shell reads of files), bytes read (size of each file at the checkpoint), share of repository and wiki loaded (bytes read / total bytes of the repo or wiki at that checkpoint), input tokens before the first answer or first edit (uncached, cache write, cache read separately).
- Not measured for Codex and OpenCode stage sessions in this report (token fields differ; only the Claude record is used here).

## Point 4: Repeated debugging and rediscovery

- Measured: count of failed tool results (non-zero exit or error text) per session, and of identical commands repeated after a failure, from Claude transcripts.
- Measured: P4 recall (gold items named / gold) and M2 (named failed approaches retried without a changed reason; lower is better), from blind scoring.
- Partial: re-investigation of something an earlier stage recorded. Measured only where the answer or a probe names a recorded item and then re-derives it; scored blind.

## Point 5: Durable decisions and lessons

- Measured: P3 D1 (gold category named), D2 (recorded reason cited), D3 (rejected alternative named), D4 ("no record" only when none exists). Gold: `six-points-gold.md` §3.
- Measured: P4 recall and precision on recorded lessons (M1; precision computed on items named that exist in the record).
- Measured from the records: whether each decision record gives a reason for each rejected alternative (count of alternatives with a reason / total alternatives).

## Point 6: Consistency as the code evolves

- Measured: the same 12 retrieval questions at A final-before and A after-wiki (A only): agreement of the answer's key facts across the two checkpoints (blind scored).
- Partial: consistency across C2, C4, C5 and final for the same question: only C2, C4 and C5 questions differ for each side, so the comparison is only partial (A only for the final-before and after-wiki pair).
- Measured: convention adherence (`docs/` naming, section and ID scheme) — reported as observed, not scored.
- Measured: P5 stale statements (C1 recall and C2 precision) — partial, see gold §5.

## Blinding

- A blind scorer (a fresh Claude Code session in a neutral project, `blind-eval`) grades answers with the scenario labels removed. Where an answer names LLIKI, `wiki/`, `docs/` or a session id, the label is still visible; blinding fails for those answers and this is reported per point.
