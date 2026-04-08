#!/bin/bash
# claude-notify: PreToolUse hook — Claude needs permission/approval
osascript -e 'display notification "Claude needs your approval" with title "Claude Code 🔔" sound name "Purr"'
