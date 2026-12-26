#!/usr/bin/env bash
# Build entry point (test contract §1). Usage:
#   ./build.sh --wiki <wiki_dir> --out <out_dir> [--config <file.json>]
set -euo pipefail

if ! command -v node >/dev/null 2>&1; then
  echo "build.sh: node is required but was not found on PATH." >&2
  echo "Install Node.js 20 or newer (see README) and try again." >&2
  exit 1
fi

exec node "$(dirname "$0")/src/cli.js" "$@"
