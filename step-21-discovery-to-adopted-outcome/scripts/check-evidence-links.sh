#!/usr/bin/env bash
# Step 20: every link in handover/ must point at something that is there: a file or folder in this repo, and a heading when the
# link names one. Web addresses are only counted. Usage: scripts/check-evidence-links.sh [folder]
set -u
cd "$(dirname "$0")/.."
DIR=${1:-handover}; bad=0; n=0; web=0
slugs() { grep -E '^#{1,6} ' "$1" | sed -E 's/^#+ +//' | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9 _-]//g; s/ /-/g'; }
while IFS= read -r file; do
  while IFS= read -r link; do
    case "$link" in http://*|https://*|mailto:*) web=$((web+1)); continue ;; esac
    n=$((n+1)); path=${link%%#*}; anchor=""; case "$link" in *#*) anchor=${link#*#} ;; esac
    if [ -z "$path" ]; then target=$file; else target="$(dirname "$file")/$path"; fi
    if [ ! -e "$target" ]; then echo "$file: nothing at $link"; bad=$((bad+1)); continue; fi
    if [ -n "$anchor" ] && [ -f "$target" ] && ! slugs "$target" | grep -qxF -- "$anchor"; then echo "$file: no heading for $link"; bad=$((bad+1)); fi
  done < <(grep -oE '\]\([^) ]+\)' "$file" | sed -E 's/^\]\(//; s/\)$//')
done < <(find "$DIR" -name '*.md' -not -path '*/evidence/evals/*' | sort)
[ $bad = 0 ] || { echo "$bad broken link(s) in $DIR"; exit 1; }
echo "$n links in $DIR lead somewhere; $web web addresses not opened."
