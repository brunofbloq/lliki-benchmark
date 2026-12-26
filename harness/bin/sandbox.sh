#!/usr/bin/env bash
# Launch one stage process inside a bubblewrap sandbox.
#
# The sandbox sees only:
#   /usr, /etc (read-only, system tools and CA certificates)
#   /home/bench       <- the per-session HOME given by --home (read-write)
#   /work             <- the scenario directory given by --scenario (read-write)
#   /ro/<name>        <- optional read-only extras given by --ro SRC:DST
# Everything else under /home (the user's real home, the main LLIKI repo,
# the other scenario, results, held-out tests) is hidden behind a tmpfs.
# The environment is cleared; only the variables passed with --env are set.
#
# Network: bwrap runs inside a pasta user-mode network namespace, which gives
# outbound access to the provider APIs and DNS but NOT the host's loopback
# services (verified in harness/canary/). Only the systemd-resolved stub
# directory is bound so /etc/resolv.conf resolves inside the sandbox.
#
# Usage:
#   sandbox.sh --scenario DIR --home DIR [--ro SRC:DST]... [--env K=V]... -- CMD [ARGS...]
set -euo pipefail

scenario=""; home=""; ro=(); envs=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --scenario) scenario=$2; shift 2 ;;
    --home)     home=$2; shift 2 ;;
    --ro)       ro+=("$2"); shift 2 ;;
    --env)      envs+=("$2"); shift 2 ;;
    --)         shift; break ;;
    *)          echo "sandbox.sh: unknown option $1" >&2; exit 2 ;;
  esac
done
[[ -n $scenario && -n $home && $# -gt 0 ]] || { echo "sandbox.sh: need --scenario, --home and a command" >&2; exit 2; }
[[ -d $scenario && -d $home ]] || { echo "sandbox.sh: scenario or home directory missing" >&2; exit 2; }

args=(
  --unshare-user --unshare-pid --unshare-ipc --unshare-uts --unshare-cgroup
  --die-with-parent --new-session --clearenv
  --ro-bind /usr /usr
  --symlink usr/bin /bin --symlink usr/sbin /sbin --symlink usr/lib /lib --symlink usr/lib64 /lib64
  --ro-bind /etc /etc
  --ro-bind /run/systemd/resolve /run/systemd/resolve
  --proc /proc --dev /dev
  --tmpfs /tmp
  --tmpfs /home
  --dir /home/bench
  --bind "$home" /home/bench
  --dir /work
  --bind "$scenario" /work
  --chdir /work
  --setenv HOME /home/bench
  --setenv PATH /usr/local/bin:/usr/bin:/bin
  --setenv LANG C.UTF-8
  --setenv TERM xterm-256color
  --setenv XDG_CONFIG_HOME /home/bench/.config
  --setenv XDG_DATA_HOME /home/bench/.local/share
  --setenv XDG_STATE_HOME /home/bench/.local/state
  --setenv XDG_CACHE_HOME /home/bench/.cache
  --setenv CLAUDE_CONFIG_DIR /home/bench/.claude
  --setenv CODEX_HOME /home/bench/.codex
  --setenv OPENCODE_DISABLE_AUTOUPDATE 1
)
for r in "${ro[@]}"; do
  src=${r%%:*}; dst=${r#*:}
  [[ -e $src ]] || { echo "sandbox.sh: ro source missing: $src" >&2; exit 2; }
  args+=(--dir "$dst" --ro-bind "$src" "$dst")
done
for e in "${envs[@]}"; do
  args+=(--setenv "${e%%=*}" "${e#*=}")
done

exec pasta --config-net -- bwrap "${args[@]}" -- "$@"
