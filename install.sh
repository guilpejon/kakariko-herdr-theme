#!/bin/sh
# Installs (or updates) the Kakariko theme for Herdr. Safe to run again after a `git pull`.
#   ./install.sh                  the theme
#   ./install.sh --with-activity  also tells the village what Claude Code is doing (adds hooks to ~/.claude/settings.json)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-"$HOME/.config/herdr-app"}
[ -d "$home" ] || { echo "Herdr's folder is not there: $home. Open Herdr once, then run this again." >&2; exit 1; }
command -v python3 >/dev/null || { echo "python3 is needed." >&2; exit 1; }

keep="$home/backup-kakariko"
save() { # the version being replaced; only the latest one is kept
  [ -e "$home/$1" ] || return 0
  mkdir -p "$keep/$(dirname "$1")"
  rm -rf "${keep:?}/$1"
  mv "$home/$1" "$keep/$1"
}
mkdir -p "$home/mods" "$home/layouts" "$home/themes"
for m in kakariko kakariko-toast; do
  rm -rf "$home/mods/.$m-new"
  cp -R "$here/mods/$m" "$home/mods/.$m-new"
  # your own sounds, never in git: they replace the ones of the same name
  if [ "$m" = kakariko ] && ls "$here"/sons-prives/*.mp3 >/dev/null 2>&1; then cp "$here"/sons-prives/*.mp3 "$home/mods/.$m-new/sons/"; fi
  save "mods/$m"
  mv "$home/mods/.$m-new" "$home/mods/$m"
done
for f in layouts/Kakariko.json layouts/Kakariko.png themes/Kakariko.json; do save "$f"; cp "$here/$f" "$home/$f"; done

python3 - "$here" "$home" "${1:-}" <<'PY'
import json, os, shutil, sys
here, home, option = sys.argv[1:4]

def write(path, data):
    path = os.path.realpath(path)
    if os.path.exists(path):
        shutil.copy(path, path + ".bak-kakariko")
    with open(path + ".tmp", "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(path + ".tmp", path)

# shortcuts: only Kakariko's own section, and never over keys already chosen
path = os.path.join(home, "keys.json")
if os.path.exists(path):
    keys = json.load(open(path))
    mine = keys.setdefault("layout:Kakariko", {})
    new = {k: v for k, v in json.load(open(os.path.join(here, "keys.json")))["layout:Kakariko"].items() if k not in mine}
    if new:
        mine.update(new)
        write(path, keys)

claude = os.path.expanduser("~/.claude")
hook = os.path.join(claude, "hooks", "kakariko-activity.py")
if os.path.exists(hook):  # installed before: the village and the hook must speak the same language
    shutil.copy(os.path.join(here, "hooks", "kakariko-activity.py"), hook)
if option == "--with-activity":
    os.makedirs(os.path.join(claude, "hooks"), exist_ok=True)
    shutil.copy(os.path.join(here, "hooks", "kakariko-activity.py"), os.path.join(claude, "hooks"))
    path = os.path.join(claude, "settings.json")
    conf = json.load(open(path)) if os.path.exists(path) else {}
    hooks, command = conf.setdefault("hooks", {}), 'python3 "$HOME/.claude/hooks/kakariko-activity.py" 2>/dev/null || true'
    added = 0
    for event in ("UserPromptSubmit", "PreToolUse", "PostToolUse", "PostToolUseFailure", "PreCompact",
                  "SessionStart", "SessionEnd", "Stop", "SubagentStart", "SubagentStop"):
        groups = hooks.setdefault(event, [])
        if not any("kakariko-activity.py" in h.get("command", "") for g in groups for h in g.get("hooks", [])):
            groups.append({"hooks": [{"type": "command", "command": command, "timeout": 5}]})
            added += 1
    if added:
        write(path, conf)
    print("Claude Code activity: on for new sessions.")
PY
echo "Kakariko is installed. Switch to it with:"
echo "  herdr-app do layout.switch '{\"name\":\"Kakariko\"}'"
