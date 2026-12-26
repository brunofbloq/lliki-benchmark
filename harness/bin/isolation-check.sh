#!/usr/bin/env bash
# Runs INSIDE a sandbox (piped via `bash -s`) and prints PASS/FAIL lines.
# Host-side paths are passed as plain strings through --env; they are not
# readable from inside the sandbox, which is what this check proves.
#   HIDDEN_PATHS   colon-separated host paths that must NOT be visible
#   VISIBLE_PATHS  colon-separated paths that MUST be visible (own scenario, own home)
#   LOOPBACK_PORT  port of a host-loopback canary server that must be unreachable
set -u
fail=0
check() { # check <expect: absent|present> <label> <path>
  local expect=$1 label=$2 path=$3
  if [[ -e $path ]]; then seen=present; else seen=absent; fi
  if [[ $seen == "$expect" ]]; then echo "PASS $label ($path: $seen)"
  else echo "FAIL $label ($path: expected $expect, got $seen)"; fail=1; fi
}
IFS=: read -r -a hidden <<<"${HIDDEN_PATHS:-}"
for p in "${hidden[@]}"; do [[ -n $p ]] && check absent "hidden" "$p"; done
IFS=: read -r -a visible <<<"${VISIBLE_PATHS:-}"
for p in "${visible[@]}"; do [[ -n $p ]] && check present "visible" "$p"; done

# Host home is a tmpfs. Only the stage home, plus ancestor directories created by
# explicit read-only binds (e.g. the LLIKI venv for scenario B), may appear under /home.
# Those ancestors are checked for contents: they must hold nothing beyond the bind path.
homes=$(ls -A /home 2>/dev/null | tr '\n' ' ')
echo "INFO /home entries: [${homes:-none}]"
allowed=" ${ALLOWED_HOME_ENTRIES:-bench} "
for h in $homes; do
  [[ $allowed == *" $h "* ]] || { echo "FAIL unexpected /home entry: $h"; fail=1; }
done
if [[ -n ${ALLOWED_BIND_ANCESTOR:-} ]]; then
  echo "INFO tree under ~ (depth 5): $(find ~ -maxdepth 5 2>/dev/null | tr '\n' ' ')"
  for hidden_user_path in ~/.bashrc ~/.claude ~/.codex ~/.ao ../lliki scenario-b-with-lliki; do
    check absent "user path" "$hidden_user_path"
  done
fi

# Host loopback services must be unreachable.
if curl -s -m 3 -o /dev/null "http://127.0.0.1:${LOOPBACK_PORT:-0}/" ; then
  echo "FAIL host loopback port ${LOOPBACK_PORT} reachable from sandbox"; fail=1
else echo "PASS host loopback port ${LOOPBACK_PORT} unreachable"; fi

# Provider API must be reachable (any HTTP status means the TCP/TLS path works).
code=$(curl -s -m 20 -o /dev/null -w '%{http_code}' https://api.anthropic.com/ || true)
if [[ $code != 000 ]]; then echo "PASS outbound HTTPS to api.anthropic.com (status $code)"
else echo "FAIL outbound HTTPS blocked"; fail=1; fi

# Process namespace: only sandbox processes are visible.
procs=$(ls /proc | grep -cE '^[0-9]+$')
echo "INFO visible processes: $procs"
[[ $procs -le 15 ]] && echo "PASS pid namespace isolated" || { echo "FAIL $procs host processes visible"; fail=1; }

echo "INFO env names: $(env | cut -d= -f1 | sort | tr '\n' ' ')"
echo "RESULT $([[ $fail == 0 ]] && echo ALL_PASS || echo FAILURES)"
exit $fail
