#!/bin/sh
# Keep the old entry point on the same locked, validated deployment path.
set -eu
cd "$(dirname "$0")"
exec /usr/bin/python3 -I ./sync-from-github-pages.py
