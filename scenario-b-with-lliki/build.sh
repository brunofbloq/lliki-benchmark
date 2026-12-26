#!/bin/sh
# Build command from the test contract: ./build.sh --wiki <dir> --out <dir> [--config <file>]
exec node "$(dirname "$0")/src/cli.js" "$@"
