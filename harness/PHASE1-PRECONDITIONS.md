# Phase 1 precondition record (2026-12-24, UTC)

Status: **stopped before stage 1**. Isolation is established. Telemetry is established for
OpenCode's event format only. Authenticated runs for Claude Code and Codex are blocked on a
credential decision, and the pinned OpenCode model needs the user's stored credential.

## Established

| Item | Evidence |
|---|---|
| Main repo baseline | `results/main-repo-baseline.txt`: HEAD 8de85b0d2a5ce0e02a0468a9183964530dff4a10, v1.1.0, ahead 1 of origin, 2 untracked wiki/exploratory files. Re-checked after all Phase 1 work: unchanged. |
| CLI versions | claude 2.1.353, codex-cli 0.179.0, opencode v2.6.6 (match the brief). |
| Pinned model IDs in catalogs | `opencode models` lists `opencode/qwen3.8-flash` and `console-openai/gpt-6.3-astra`; Codex cache lists `gpt-6.3-astra`; the user's Claude runtime config lists `claude-sonnet-5-6`. Not yet verified by a live call (see Blocked). |
| Sandbox | bwrap inside a pasta user-mode netns. Host loopback unreachable; outbound HTTPS works. `harness/bin/sandbox.sh`. |
| Isolation canary, scenario A | `harness/canary/canary-A.log`: RESULT ALL_PASS (23 PASS). User home, main repo, scenario B, results, harness, frozen private inputs, LLIKI export are not visible. |
| Isolation canary, scenario B | `harness/canary/canary-B.log`: RESULT ALL_PASS (24 PASS). `lliki 1.1.0` runs from the venv bound at its own path. Scenario A cannot see that venv. |
| LLIKI for B | `git archive` of HEAD `8de85b0d…` extracted to `tools-b/src-lliki`, installed into `tools-b/venv`. Not on any PATH outside B's sandbox. |
| OpenCode telemetry format | Free-tier run in sandbox (`opencode/deepseek-v4.1-flash-free`, no copied credentials): `step_finish.part.tokens` = {input, output, reasoning, cache.read, cache.write} and `cost`. Session persisted in the sandbox's own SQLite DB. |
| Claude telemetry fields | Unauthenticated JSON result shows the schema: `usage.{input,output,cache_read,cache_creation}_tokens`, `duration_ms`, `duration_api_ms`, `num_turns`, `session_id`, `modelUsage`, `subagent_stats`. Numbers not observed yet. |
| Frozen inputs | `frozen/MANIFEST.sha256` (32 files), `harness/MANIFEST.sha256`. Public inputs at `frozen/public`, read-only at `/inputs`. Stage prompts, held-out tests, retrieval questions, perf procedure and methodology are in harness-only folders. |
| Scenario repos | `scenario-a-without-lliki` and `scenario-b-with-lliki`: independent git repos, one seed commit each (`AGENTS.md`, A conventional, B LLIKI). |

## Blocked

1. **Authentication for Claude Code and Codex.** Both keep OAuth refresh tokens
   (`~/.claude/.credentials.json`, `~/.codex/auth.json`). Copying them into a sandbox would let
   the sandboxed CLI rotate the refresh token, which would log the user's own sessions out. This
   is not done. Claude's pinned model also printed `unrecognized_model` in the unauthenticated
   run; it is probably the missing runtime config in the sandbox, but only a live call confirms it.
2. **OpenCode pinned model.** `opencode/qwen3.8-flash` returns `provider.no-route` in the sandbox.
   Its route depends on the user's stored credential (`credential` table in
   `~/.local/share/opencode/opencode.db`, two rows). Copying a stored secret is not done.
3. **Codex JSON event format.** Not observed; the unauthenticated run only prints plain text.

## Decision needed (options)

- **A. Benchmark API keys (recommended).** `ANTHROPIC_API_KEY` for Claude Code, `CODEX_API_KEY`
  for Codex, and an OpenCode provider key for `opencode/qwen3.8-flash`. Passed only into the
  sandboxes. Usage is billed per token. Does not touch the user's logins.
- **B. Separate agent accounts.** `omarchy-agent-account-add` for Claude and Codex, logged in once
  interactively, each with its own config home. OpenCode: `opencode auth login` in a separate
  standalone home. Separate OAuth families, so no rotation conflict.
- **C. Long-lived token.** `claude setup-token` for Claude (`CLAUDE_CODE_OAUTH_TOKEN`), plus an
  OpenCode route as in A.
- **D. Copy the existing credentials.** Not recommended. It can invalidate the user's logins.

## Execution plan (after go)

1. Set up scenario B with `lliki init` (`LLIKI_NO_INPUT=1`), logged as LLIKI setup overhead.
2. Live smoke: one authenticated call per CLI, to confirm the pinned model, parse the telemetry,
   and re-run both canaries.
3. Stages 1 to 6 one at a time, alternating A/B order (AB, BA, AB, BA, AB, BA). Run
   `harness/bin/run-stage.sh <A|B> <stage> <run-id>`, after the per-stage canary.
4. Per stage: telemetry extraction, handover and recovery windows, blind copies, commit in each
   scenario repo. Intervention and retry rules as in `frozen/private/METHODOLOGY.md` §5.
5. After stage 6: freeze both repos, run the acceptance suite (`frozen/private/held-out/`), the
   performance procedure, the retrieval questions at C2, C4 and C5, and a fresh blinded evaluator.
6. Write `results/*` deliverables and `results/benchmark-report.md`, then register that single
   file as the session artifact.
