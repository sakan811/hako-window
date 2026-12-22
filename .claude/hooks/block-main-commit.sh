#!/usr/bin/env bash
# PreToolUse hook for Bash `git commit` / `git push`: CLAUDE.md says never commit to main.
branch=$(git branch --show-current 2>/dev/null)
if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
  echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"On main: create a feat/fix/docs branch first (CLAUDE.md git workflow)."}}'
fi
exit 0
