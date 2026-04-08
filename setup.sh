#!/bin/bash
# Run this once after cloning/installing to set executable bits
chmod +x bin/cli.js hooks/post-tool.sh hooks/session-end.sh hooks/needs-input.sh
echo "Permissions set. You can now run: npm link  (or: npm install -g .)"
