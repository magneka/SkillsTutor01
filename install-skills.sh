#!/usr/bin/env bash
# Replace local Claude Code skills with the versions in this repo's .claude/skills/.
#
# Usage:
#   ./install-skills.sh                       # all skills -> ~/.claude/skills
#   ./install-skills.sh react-from-design vue-from-design
#   ./install-skills.sh --target /path/to/project/.claude/skills
#   ./install-skills.sh --dry-run
#
# Each named skill folder in the target is deleted and copied fresh, so files
# removed from the repo disappear locally too. Skills in the target that are not
# in this repo are left alone. Build output and caches are not copied.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$REPO_DIR/.claude/skills"
TARGET="${HOME}/.claude/skills"
DRY_RUN=0
SKILLS=()

usage() { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    -t|--target) TARGET="${2:?--target needs a directory}"; shift 2 ;;
    -n|--dry-run) DRY_RUN=1; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Unknown option: $1" >&2; usage >&2; exit 1 ;;
    *) SKILLS+=("${1%/}"); shift ;;
  esac
done

[[ -d "$SRC" ]] || { echo "No skills folder at $SRC" >&2; exit 1; }

if [[ ${#SKILLS[@]} -eq 0 ]]; then
  for d in "$SRC"/*/; do
    [[ -f "$d/SKILL.md" ]] && SKILLS+=("$(basename "$d")")
  done
fi

TARGET="${TARGET%/}"
case "$TARGET" in ""|"/"|"$HOME") echo "Refusing to use target '$TARGET'" >&2; exit 1 ;; esac
if [[ "$(cd "$TARGET" 2>/dev/null && pwd -P)" == "$(cd "$SRC" && pwd -P)" ]]; then
  echo "Target is the repo's own skills folder; nothing to do." >&2; exit 1
fi

echo "Source: $SRC"
echo "Target: $TARGET"
[[ $DRY_RUN -eq 1 ]] && echo "(dry run - nothing is changed)"
[[ $DRY_RUN -eq 1 ]] || mkdir -p "$TARGET"

failed=0
for name in "${SKILLS[@]}"; do
  if [[ ! -f "$SRC/$name/SKILL.md" ]]; then
    echo "  skip     $name (not a skill in $SRC)" >&2; failed=1; continue
  fi
  dest="$TARGET/$name"
  action="install"; [[ -e "$dest" ]] && action="replace"
  printf '  %-8s %s\n' "$action" "$name"
  [[ $DRY_RUN -eq 1 ]] && continue

  rm -rf "$dest"
  cp -R "$SRC/$name" "$dest"
  # Drop build output, caches and test artefacts that may exist in a working copy.
  find "$dest" -type d \( -name node_modules -o -name bin -o -name obj -o -name dist \
       -o -name target -o -name elm-stuff -o -name .angular -o -name .svelte-kit \) \
       -prune -exec rm -rf {} +
  find "$dest" -type f \( -name package-lock.json -o -name '_check-*.png' -o -name .DS_Store \) \
       -delete
done

echo "Done. Restart Claude Code (or start a new session) to load the updated skills."
exit $failed
