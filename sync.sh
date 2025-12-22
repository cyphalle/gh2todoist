#!/bin/bash

# gh2todoist daily sync script
# Runs the GitHub to Todoist synchronization

cd "$(dirname "$0")"

# Log file with date
LOG_FILE="logs/sync-$(date +%Y-%m-%d).log"
mkdir -p logs

echo "=== Sync started at $(date) ===" >> "$LOG_FILE"

# Run the sync
npm start >> "$LOG_FILE" 2>&1

echo "=== Sync completed at $(date) ===" >> "$LOG_FILE"
echo "" >> "$LOG_FILE"
