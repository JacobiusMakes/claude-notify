#!/bin/bash
# claude-notify: Stop hook — fires when Claude session ends
osascript -e 'display notification "Task complete — check your terminal" with title "Claude Code ✓" sound name "Glass"'
