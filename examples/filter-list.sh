#!/bin/sh
# Keep only the mints with no risk flags from a file with one mint per line.
# Waits between calls to stay inside the free limit of 10 a minute.
while read -r mint; do
  [ -z "$mint" ] && continue
  if npx --yes github:raphaelbgr/solana-token-check "$mint" --json > /dev/null; then echo "$mint"; fi
  sleep 7
done < "${1:?usage: filter-list.sh mints.txt}"
