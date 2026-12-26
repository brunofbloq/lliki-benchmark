# lliki-benchmark

Work folder for the LLIKI static-wiki-viewer benchmark. Two independent builds of the same small product are compared: **A** was built without LLIKI, and **B** was built with it. Both went through the same six stages, then the same tests and probes.

This folder is not a git repository. The two scenario folders are, each with its own history.

The consolidated report is `results/benchmark-report.md`. 

## 1. Context

**The question.** Does LLIKI change token use, development time, knowledge retrieval, context continuity or final quality, compared with the same work done without it?

**LLIKI** is a command-line tool (version 1.1.0, built from source at `8de85b0`). It keeps a repository's decisions, lessons, tasks and handover as ID-tagged Markdown records in `wiki/`.

**The product.** A static viewer that turns a folder of Markdown pages into one searchable, offline HTML page with a contents sidebar, search with match navigation, and no backend.

**The brief.** The full execution brief is `inputs/LLIKI_Static_Wiki_Viewer_Benchmark.md`, a copy of the spec kept in this folder. In short, it asks for:
- identical requirements, Markdown dataset and design reference for both builds;
- six stages, with an agent switch between each, and a handover each time;
- a fixed set of retrieval questions asked at equivalent points;
- time, token, accuracy and quality metrics, with all LLIKI setup and upkeep counted;
- no changes to the main LLIKI repository.

**The prompts actually used.** `frozen/prompts/stage-1.md` to `stage-6.md`. The versions in `frozen/prompts/superseded-before-stage1/` were not used.

**Folder tree**

```
lliki-benchmark/
├── frozen/                       inputs fixed before the runs
│   ├── public/                   requirements, design reference, Markdown dataset
│   ├── private/                  held-out acceptance suite, probe and retrieval specs, gold lists (not in the published copy)
│   ├── prompts/                  stage prompts used; superseded-before-stage1/ not used
│   └── workflow/                 AGENTS-A.md, AGENTS-B.md (working agreements per scenario)
├── inputs/                       copies of requirements, design and dataset given to both builds, plus the execution brief (spec) (read-only)
├── scenario-a-without-lliki/     build A, its own git repo (final commit 9289c4a)
├── scenario-b-with-lliki/        build B, its own git repo (final commit 58e5b7f)
├── tools-b/                      lliki 1.1.0 virtualenv, used only by B, called by absolute path
├── harness/                      run scripts (bin/), sandbox and canary logs, PROTOCOL-AMENDMENT-1..3,
│                                 PHASE2-LOG.md, HANDOVER.md
└── results/                      consolidated report, methodology, six-point analysis, probes/, retrieval/,
                                  perf/, acceptance/, scenario-{a,b}-metrics.json, incidents.md, blind-evaluation.md
```

## 2. Harness and delegation

- **Orchestration.** Every agent session ran through Orchestrator (`ao`). A lliki-1 orchestrator session coordinated the runs. Stage sessions are named `bench-scenario-{a,b}-N`. Checkpoint probe and retrieval sessions are named `bench-cp-{a,b}-…`.
- **Isolation.** Each agent ran in a sandbox (bubblewrap inside a pasta user-mode network namespace; `harness/bin/sandbox.sh`). A could not see B, the main LLIKI repo, the results or the private inputs. A canary check passed before the runs.
- **Fresh sessions.** Every stage is a new agent session with no conversation history. The handover files are the only carry-over.

| Stage | Agent (harness, model, effort) | Both builds |
|---|---|---|
| 1 | Claude Code, `claude-sonnet-5-6`, medium | Requirements, architecture, plan |
| 2 | OpenCode v2, `qwen3.8-flash`, low | Markdown processing and static generation |
| 3 | Codex, `gpt-6.3-astra`, medium | Rendering and navigation |
| 4 | Claude Code, `claude-sonnet-5-6`, medium | Search |
| 5 | OpenCode v2, `qwen3.8-flash`, low | Integration, bug fixes, tests |
| 6 | Codex, `gpt-6.3-astra`, medium | Final review, README, acceptance results |
| A wiki (after freeze, A only) | Claude Code, `claude-sonnet-5-6`, medium | Documentation task, for A's knowledge-management cost |

- **Checkpoints.** Throwaway clones at the commits after stage 2 (C2), stage 4 (C4), stage 5 (C5) and stage 6 (final). Probes and retrieval questions ran at these points.
- **Probes.** P1 cold handover; P2 kill-and-resume of an interrupted subtask; P3 decision rationale; P4 recall of known bugs and failed approaches; P5 stale documentation; P6 change impact; P7 two agents changing related code in parallel.
- **Retrieval.** 12 fixed questions, each asked in a fresh session and scored against a gold list.
- **Scoring.** Scorers saw answers with labels removed as far as possible. The code-quality review read copies with `docs/` and `wiki/` stripped (its impl-1 is B, impl-2 is A). Blinding failed in most answers; see section 5.
- **Deviations and corrections.** Stage 3 ran B first (recorded in `harness/PHASE2-LOG.md`). A's first stage-3 attempts were invalid after false stall readings. 19 sessions never started a turn and were replaced. The P7 "lang" premise was false on both sides and that side is N/A. P4 was rescored after the first results were seen, and both values are kept. Protocol amendments 1 to 3 are in `harness/`.

## 3. Results

**Table 1. Scenario A (no LLIKI) vs B (LLIKI)**

| Measure | A | B | Notes |
|---|---|---|---|
| Viewer search time, median over six queries | 85.0 ms | 4.6 ms | A difference in the built viewers |
| Output read in probe sessions, median per session | 108 KB | 63 KB | Shell-output proxy. Probe content differed. |
| Time to first code edit (interrupted task) | 64.4 s | 36.3 s | One run per side.  |
| Input tokens after interrupted task | 216,955 | 62,161 | Same caveat. |

The 64.4 s figure above comes from a kill-and-resume probe (P2)

**LLIKI token overhead for a live wiki?**

In development, essentially nothing. Time was the same, and the token differences are small and point in both directions.

"Cached input" below means cache-read tokens (Claude and OpenCode) plus the cached part of Codex input. Uncached input and cache-write tokens are excluded. LLIKI setup is not included.

| Stages 1–6 | A (no LLIKI) | B (LLIKI) | B compared with A |
|---|---|---|---|
| Agent working time | 51.3 min | 51.2 min | No difference (−0.2%) |
| Output tokens | 221,713 | 231,908 | 4.6% more |
| Cached input tokens | 26.11 million | 25.09 million | 3.9% less |

Counting A's extra wiki task (118 s, 17,189 output tokens, 1.12 million cache-read tokens):

| Stages 1–6 plus A's wiki | A | B | B compared with A |
|---|---|---|---|
| Agent working time | about 53.3 min | 51.2 min | about 2 min (4%) less |
| Output tokens | 238,902 | 231,908 | 2.9% less |
| Cached input tokens | 27.24 million | 25.09 million | 7.9% less |

The second table is the only one where B comes out ahead on time and output tokens. It assumes A would really need that wiki written as a separate step. The step was added to the test; it did not arise from development itself.

## 4. Where to look next

- `results/benchmark-report.md`: the consolidated report, with the full caveat list.
- `results/six-points.md`: the six-point analysis (recovery, atomic work, loading, rediscovery, decisions, consistency).
- `results/blind-evaluation.md`: the code-quality review and its defect lists.
- `results/incidents.md` and `harness/PHASE2-LOG.md`: incidents, exclusions and deviations.
- `harness/HANDOVER.md`: the runner's live-session record.

## 5. Limits

- **One build per side, one product, one run.** No statistical claim is made. Retrieval samples are 2 to 36 answers per cell.
- **Blinding failed.** Scorers flagged cues in 45 of 48 retrieval answers and in all 26 probe answers (record layout, test counts, hashes, stage numbers).
- **The rubric and some gold were written after the runs.** P4 was rescored after the results were seen. Both as-scored and corrected values are kept.
- **A is a strong baseline.** A wrote its own per-stage handover files and documented its decisions, so this compares two disciplined approaches.
- **Harness errors and exclusions.** Excluded: 19 launch failures, one leaked session, two wrongly based pilots, one watcher-bug run, and A's invalid stage-3 attempts.
- **Compaction was not tested.** P2 is a kill-and-resume test, not a context reset.
- **Time and tokens.** Time is each session's transcript span, not wall-clock. Token fields differ by harness and are not summed across harnesses. LLIKI's share of time cannot be separated from the agent's own work.
- **The held-out suite fails B15 on both sides.** It is left open, not amended.
- **Review copies had docs removed**, so some README links looked dead and maintainability scores may reflect that.

## 6. Security review

Checked before the files are pushed to the repository `brunofbloq/lliki-benchmark`.

- **E-mail address.** The user's address appeared in two raw stage-1 transcripts, in `results/` and in the canary logs. It is replaced with `[redacted-email]`.
- **Local paths.** Absolute paths were converted. Paths inside this folder are relative, paths into the main LLIKI repository are `../lliki/`, other home-folder paths are `~/`, and the account name is `user`. The published tree has no matches for the account name, `/home/`, or the e-mail address.
- **Hash manifests.** `frozen/MANIFEST.sha256` and `harness/MANIFEST.sha256` record the original hashes. Eight files they cover were edited to remove paths (`frozen/prompts/stage-1.md` to `stage-6.md`, `harness/bin/run-stage.sh`, `harness/bin/isolation-check.sh`), so those hashes no longer match. The published versions are the edited ones.
- **Scripts were changed, not re-run.** `isolation-check.sh` used to test for literal home-folder paths; it now tests relative and `~/` paths, so it is not the same check. `run-stage.sh` now sets `BENCH=.`.
- **Not published.** `harness/homes/` (Claude account state with a user identifier, and Codex and OpenCode session databases, not audited), `frozen/private/` (held-out suite and gold lists) and `results/raw/` (full session transcripts). Text that refers to these folders points to files that are not in the repository. The git histories of the two scenario repositories are also not published, so the commit hashes `9289c4a` and `58e5b7f` do not resolve in this repository.
- **Scope of the scan.** Only e-mail, local-path and account-name patterns were searched for. Other personal data in the published files was not reviewed line by line.
