#!/usr/bin/env bash
# Third-party agent skills, vendored into .claude/skills and pinned in skills-lock.json.
# (Skills that Argent installs are recorded in the same lock and move with `update`.)
#   scripts/agent-skills.sh install   add the curated set (first run, or after editing SOURCES)
#   scripts/agent-skills.sh update    move every pinned skill to its latest upstream commit
#   scripts/agent-skills.sh check     report which are behind or locally modified; writes nothing
#   scripts/agent-skills.sh list      show what each source offers, to pick new ones
# Never copy skill files in by hand: the lock would keep the old commit and hash.
set -euo pipefail

CLI="npx --yes skills@latest"
AGENT="claude-code"

# "<source> <skill> [<skill> ...]". One line per upstream repository.
# Expo's skills are not here: create-expo-app enables the official Expo plugin in
# .claude/settings.json, which ships them and updates itself.
SOURCES=(
  "callstackincubator/agent-skills react-native-best-practices upgrading-react-native github-actions"
  "storybookjs/react-native writing-react-native-storybook-stories"
  "vercel-labs/agent-skills vercel-react-native-skills"
)

verb="${1:-check}"

case "$verb" in
  install)
    for entry in "${SOURCES[@]}"; do
      read -r source names <<<"$entry"
      flags=()
      for name in $names; do
        flags+=(--skill "$name")
      done
      $CLI add "$source" --project --agent "$AGENT" "${flags[@]}" --yes
    done
    ;;
  update)
    $CLI update --project --yes
    ;;
  check)
    $CLI check
    ;;
  list)
    for entry in "${SOURCES[@]}"; do
      read -r source _ <<<"$entry"
      $CLI add "$source" --list
    done
    ;;
  *)
    echo "usage: $0 install|update|check|list" >&2
    exit 2
    ;;
esac
