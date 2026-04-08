#!/bin/bash
# claude-notify: PostToolUse hook
# Sends notification when Claude finishes significant operations

TOOL_NAME="$CLAUDE_TOOL_NAME"
EXIT_CODE="$CLAUDE_TOOL_EXIT_CODE"

# Only notify on completion of significant tools
case "$TOOL_NAME" in
  Bash|Write|Edit)
    if [ "$EXIT_CODE" != "0" ] 2>/dev/null; then
      osascript -e "display notification \"Tool $TOOL_NAME failed (exit $EXIT_CODE)\" with title \"Claude Code ⚠️\" sound name \"Basso\""
    fi
    ;;
esac
