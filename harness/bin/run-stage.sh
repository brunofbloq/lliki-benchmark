#!/usr/bin/env bash
# Run ONE stage session for one scenario inside its sandbox.
#
#   run-stage.sh <A|B> <stage 1-6> <run-id>
#
# Agent per stage (fixed by the brief): 1 claude, 2 opencode, 3 codex, 4 claude, 5 opencode, 6 codex.
# Every call creates a fresh HOME (harness/homes/<run-id>/<scenario>-s<stage>), so no session
# state from a previous stage or from the other scenario is ever visible.
# Raw output goes to results/raw/<run-id>/<scenario>-s<stage>/ for telemetry parsing.
set -euo pipefail

BENCH=.
SANDBOX=$BENCH/harness/bin/sandbox.sh
PATH_BASE=/usr/local/bin:/usr/bin:/bin

sc=${1:?scenario A|B}; st=${2:?stage 1-6}; run=${3:?run-id}
case $sc in
  A) scen=$BENCH/scenario-a-without-lliki ;;
  B) scen=$BENCH/scenario-b-with-lliki ;;
  *) echo "scenario must be A or B" >&2; exit 2 ;;
esac
case $st in
  1|4) agent=claude ;;
  2|5) agent=opencode ;;
  3|6) agent=codex ;;
  *) echo "stage must be 1-6" >&2; exit 2 ;;
esac

home=$BENCH/harness/homes/$run/$sc-s$st
out=$BENCH/results/raw/$run/$sc-s$st
prompt=$(cat "$BENCH/frozen/prompts/stage-$st.md")
rm -rf "$home" "$out"; mkdir -p "$home" "$out"

# Per-agent, per-session configuration (identical for A and B).
extra_ro=(); extra_env=(--env "PATH=$PATH_BASE")
case $agent in
  claude)
    mkdir -p "$home/.claude"
    cmd=(claude -p "$prompt" --output-format json --model claude-sonnet-5-6 --effort medium
         --permission-mode bypassPermissions --strict-mcp-config --disallowedTools Agent Task) ;;
  codex)
    mkdir -p "$home/.codex"
    cmd=(codex exec --json --ignore-user-config --skip-git-repo-check --dangerously-bypass-approvals-and-sandbox
         --no-subagents -m gpt-6.3-astra -c model_reasoning_effort=medium -C /work "$prompt") ;;
  opencode)
    mkdir -p "$home/.config/opencode"
    printf '%s\n' '{' '  "$schema": "https://opencode.ai/config.json",' '  "update": "disable",' '  "model": "opencode/qwen3.8-flash"' '}' > "$home/.config/opencode/opencode.json"
    cmd=(opencode run --standalone --format json -m opencode/qwen3.8-flash#low --auto "$prompt") ;;
esac

# Scenario B gets the LLIKI install, bound at the same path so its shebangs resolve. A never sees it.
if [[ $sc == B ]]; then
  extra_ro+=(--ro "$BENCH/tools-b/venv:$BENCH/tools-b/venv")
  extra_env=(--env "PATH=$BENCH/tools-b/venv/bin:$PATH_BASE")
fi

start=$(date +%s%N)
set +e
timeout 3600 "$SANDBOX" --scenario "$scen" --home "$home" --ro "$BENCH/frozen/public:/inputs" \
  "${extra_ro[@]}" "${extra_env[@]}" -- "${cmd[@]}" < /dev/null > "$out/stdout.log" 2> "$out/stderr.log"
rc=$?
set -e
end=$(date +%s%N)

# Keep the session records that the CLI wrote inside its own HOME (transcripts, rollouts, databases).
mkdir -p "$out/session-records"
for d in .claude/projects .codex/sessions .local/share/opencode; do
  [[ -e $home/$d ]] && cp -a "$home/$d" "$out/session-records/" 2>/dev/null || true
done

python3 -I - "$out/meta.json" "$sc" "$st" "$agent" "$run" "$rc" "$start" "$end" <<'EOF'
import json, sys
path, sc, st, agent, run, rc, start, end = sys.argv[1:]
json.dump({
    "scenario": sc, "stage": int(st), "agent": agent, "run_id": run,
    "exit_code": int(rc), "wall_ms": (int(end) - int(start)) // 1_000_000,
    "time_limit_s": 3600, "started_epoch_ns": int(start), "ended_epoch_ns": int(end),
}, open(path, "w"), indent=2)
print(f"{sc} stage {st} ({agent}) exit={rc} wall_ms={(int(end)-int(start))//1_000_000}")
EOF
