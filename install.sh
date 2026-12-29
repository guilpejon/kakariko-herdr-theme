#!/bin/sh
# Installs (or updates) the Larkwater theme for Herdr. Safe to run again after a `git pull`.
#   ./install.sh                  the theme
#   ./install.sh --with-activity  also tells the village what Claude Code is doing (adds hooks to ~/.claude/settings.json)
set -eu
here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-"$HOME/.config/herdr-app"}
[ -d "$home" ] || { echo "Herdr's folder is not there: $home. Open Herdr once, then run this again." >&2; exit 1; }
command -v python3 >/dev/null || { echo "python3 is needed." >&2; exit 1; }

keep="$home/backup-larkwater"
save() { # the version being replaced; only the latest one is kept
  [ -e "$home/$1" ] || return 0
  mkdir -p "$keep/$(dirname "$1")"
  rm -rf "${keep:?}/$1"
  mv "$home/$1" "$keep/$1"
}
mkdir -p "$home/mods" "$home/layouts" "$home/themes"
cp -R "$here/mods/larkwater" "$home/mods/.larkwater-new"
save mods/larkwater
mv "$home/mods/.larkwater-new" "$home/mods/larkwater"
for f in layouts/Larkwater.json layouts/Larkwater.png themes/Larkwater.json; do save "$f"; cp "$here/$f" "$home/$f"; done

python3 - "$here" "$home" "${1:-}" <<'PY'
import json, os, shutil, sys
here, home, option = sys.argv[1:4]

def write(path, data):
    path = os.path.realpath(path)
    if os.path.exists(path):
        shutil.copy(path, path + ".bak-larkwater")
    with open(path + ".tmp", "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(path + ".tmp", path)

# shortcuts: only Larkwater's own section, and never over keys already chosen
path = os.path.join(home, "keys.json")
if os.path.exists(path):
    keys = json.load(open(path))
    mine = keys.setdefault("layout:Larkwater", {})
    new = {k: v for k, v in json.load(open(os.path.join(here, "keys.json")))["layout:Larkwater"].items() if k not in mine}
    if new:
        mine.update(new)
        write(path, keys)

if option == "--with-activity":
    claude = os.path.expanduser("~/.claude")
    os.makedirs(os.path.join(claude, "hooks"), exist_ok=True)
    shutil.copy(os.path.join(here, "hooks", "larkwater-activity.py"), os.path.join(claude, "hooks"))
    path = os.path.join(claude, "settings.json")
    conf = json.load(open(path)) if os.path.exists(path) else {}
    hooks, command = conf.setdefault("hooks", {}), 'python3 "$HOME/.claude/hooks/larkwater-activity.py" 2>/dev/null || true'
    added = 0
    for event in ("UserPromptSubmit", "PreToolUse", "PostToolUse", "PostToolUseFailure", "PreCompact",
                  "SessionStart", "SessionEnd", "Stop", "SubagentStart", "SubagentStop"):
        groups = hooks.setdefault(event, [])
        if not any("larkwater-activity.py" in h.get("command", "") for g in groups for h in g.get("hooks", [])):
            groups.append({"hooks": [{"type": "command", "command": command, "timeout": 5}]})
            added += 1
    if added:
        write(path, conf)
    print("Claude Code activity: on for new sessions.")
PY
echo "Larkwater is installed. Switch to it with:"
echo "  herdr-app do layout.switch '{\"name\":\"Larkwater\"}'"
