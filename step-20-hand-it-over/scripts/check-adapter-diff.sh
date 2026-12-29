#!/usr/bin/env bash
# Step 13: a second runtime may change its own folder and a short, declared list, and nothing else. This compares the step with
# step 12, ignoring what the copy renames (step and resource names, the compatibility date), and fails on any other file that was
# changed, added or taken away. The list is scripts/adapter-changes.txt: one path or folder on a line, then ` # ` and the reason.
set -u
cd "$(dirname "$0")/.."
HERE=$(basename "$PWD"); BEFORE=${1:-$(cd .. && ls -d step-12-*)}; LIST=${2:-scripts/adapter-changes.txt}
[ -d "../$BEFORE" ] || { echo "there is no ../$BEFORE to compare with"; exit 2; }
OLD=$(echo "$BEFORE" | sed -E 's/^step-([0-9]+)-.*/\1/'); NEW=$(echo "$HERE" | sed -E 's/^step-([0-9]+)-.*/\1/')
# The step's own papers, and what a run writes, say nothing about the code.
PAPERS='^(README|NOTES|PROMPTS)\.md$|^evals/reports/|^node_modules/|^dist/|^\.(wrangler|cloudflare)/|^traces/'
files() { (cd "../$1" && git ls-files --cached --others --exclude-standard . | sort -u | grep -vE "$PAPERS"); }
sum() { [ -f "$1" ] || { echo none; return; }; sed -E "s/$BEFORE/STEP/g; s/$HERE/STEP/g; s/step-($OLD|$NEW)([^0-9]|$)/step-N\2/g; s/compatibilityDate: \"[0-9-]+\"/compatibilityDate/" "$1" | sha256sum | cut -d' ' -f1; }

changed=$( { files "$BEFORE"; files "$HERE"; } | sort -u | while IFS= read -r f; do [ "$(sum "../$BEFORE/$f")" = "$(sum "$f")" ] || echo "$f"; done)
declared=$(sed -E 's/[[:space:]]+#.*$//; /^#/d; /^[[:space:]]*$/d' "$LIST")
noreason=$(grep -vE '^#|^[[:space:]]*$' "$LIST" | grep -vE '[[:space:]]# .+' || true)
fail=0; undeclared=""; unused=""
while IFS= read -r f; do
  [ -z "$f" ] && continue
  ok=0
  while IFS= read -r d; do case "$d" in */) [ "${f#"$d"}" != "$f" ] && ok=1 ;; *) [ "$f" = "$d" ] && ok=1 ;; esac; done <<< "$declared"
  [ $ok = 1 ] || undeclared+="  $f"$'\n'
done <<< "$changed"
while IFS= read -r d; do
  [ -z "$d" ] && continue
  case "$d" in */) grep -qF "$d" <<< "$changed" || unused+="  $d"$'\n' ;; *) grep -qxF "$d" <<< "$changed" || unused+="  $d"$'\n' ;; esac
done <<< "$declared"
[ -z "$undeclared" ] || { echo "Changed outside the adapter and not declared:"; printf '%s' "$undeclared"; fail=1; }
[ -z "$noreason" ] || { echo "Declared without a reason:"; echo "$noreason"; fail=1; }
# A line nobody needs is an open door: take it off the list.
[ -z "$unused" ] || { echo "Declared but not changed:"; printf '%s' "$unused"; fail=1; }
[ $fail = 0 ] && echo "Adapter diff: $(grep -c . <<< "$changed") files differ from $BEFORE, all of them declared"
exit $fail
