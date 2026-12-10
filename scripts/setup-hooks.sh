#!/usr/bin/env sh
# Install the repository hooks. Safe to re-run; changes only this clone.
set -e
cd "$(dirname "$0")/.."
chmod +x .githooks/pre-commit
git config core.hooksPath .githooks
echo "hooks installed: core.hooksPath=.githooks"
echo "secrets are now scanned on every commit (gitleaks)"
