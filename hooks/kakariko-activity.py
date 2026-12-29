#!/usr/bin/env python3
"""Tells the Kakariko village what a Claude Code session is doing.

Claude Code runs this on its events. It keeps one small note per Herdr terminal, ~/.local/state/kakariko/<terminal>.json,
which mods/kakariko/deeds.js reads. Times are in ms.
  doing    think, read, edit, run, test, web, compact or over
  at       the last event                    helpers      subagents at work
  stumbledAt   the last tool that failed     testedAt, passed   the last test run
  committedAt, pushedAt                      the last git commit and push
Nothing from the session is kept but these words and times. Outside Herdr it does nothing.
"""
import fcntl, json, os, re, shlex, sys, time

FOLDER = os.path.expanduser("~/.local/state/kakariko")
DOING = {
    "Read": "read", "Grep": "read", "Glob": "read", "LS": "read", "LSP": "read", "NotebookRead": "read", "ToolSearch": "read",
    "Edit": "edit", "Write": "edit", "MultiEdit": "edit", "NotebookEdit": "edit",
    "WebSearch": "web", "WebFetch": "web", "Bash": "run",
}
LOOKING_UP = re.compile(r"^mcp__.*(search|fetch|docs|scrape|context7)", re.I)
RUNNERS = {"vitest", "jest", "pytest", "rspec", "phpunit"}
WITH_TEST = {"npm", "pnpm", "yarn", "bun", "npx", "bunx", "cargo", "go", "deno", "mix", "rails", "playwright"}

WRAPPERS = {("python", "-m"), ("python3", "-m"), ("bundle", "exec"), ("uv", "run"), ("poetry", "run")}


def commands(line):
    """The commands of a shell line, each as its words. Text in quotes and here-documents is not a command."""
    kept, end = [], None
    for row in line.splitlines():
        if end is not None:
            end = None if row.strip() == end else end
            continue
        kept.append(row)
        here = re.search(r"<<-?\s*[\"']?(\w+)", row)
        end = here and here.group(1)
    words = shlex.shlex(" ; ".join(kept), posix=True, punctuation_chars=True)
    words.whitespace_split, words.commenters = True, ""
    found = [[]]
    try:
        for word in words:
            if set(word) <= set(";&|()"):
                found.append([])
            elif found[-1] or not re.match(r"\w+=", word):  # VAR=value before the command
                found[-1].append(word)
    except ValueError:  # a quote left open: what came before it still counts
        pass
    return [c for c in found if c]


def meaning(line):
    """Which of test, commit and push a shell line does."""
    out = set()
    for words in commands(line):
        while len(words) > 2 and tuple(words[:2]) in WRAPPERS:
            words = words[2:]
        program, rest = os.path.basename(words[0]), words[1:]
        if program == "git":
            while len(rest) > 1 and rest[0] in ("-C", "-c"):
                rest = rest[2:]
            out |= {"commit", "push"} & set(rest[:1])
        plain = [w for w in rest if w not in ("run", "exec")][:1]
        if program in RUNNERS or (program in WITH_TEST and plain and (plain[0] in RUNNERS or plain[0].split(":")[0] == "test" or plain == ["playwright"] and "test" in rest)):
            out.add("test")
    return out


def tell(note, event, now):
    """Changes the note for one event."""
    name, tool = event.get("hook_event_name"), event.get("tool_name") or ""
    if name == "SubagentStart":
        note["helpers"] = note.get("helpers", 0) + 1
    elif name == "SubagentStop":
        note["helpers"] = max(0, note.get("helpers", 0) - 1)
    if event.get("agent_id"):
        return  # what a helper does is not what the villager does
    if name == "UserPromptSubmit":
        note["doing"] = "think"
    elif name == "PreCompact":
        note["doing"] = "compact"
    elif name in ("Stop", "SessionStart"):
        note["doing"] = "think" if event.get("source") == "compact" else "over"
        note["helpers"] = 0
    elif name in ("PreToolUse", "PostToolUse", "PostToolUseFailure"):
        does = meaning(str((event.get("tool_input") or {}).get("command") or "")) if tool == "Bash" else set()
        if name == "PreToolUse":
            doing = "test" if "test" in does else DOING.get(tool) or ("web" if LOOKING_UP.match(tool) else None)
            if doing:
                note["doing"] = doing  # other tools change nothing to see
            return
        worked = name == "PostToolUse"
        if not worked:
            note["stumbledAt"] = now
        if "test" in does:
            note.update(testedAt=now, passed=worked)
        if worked:
            note.update({key: now for deed, key in (("commit", "committedAt"), ("push", "pushedAt")) if deed in does})


def main():
    terminal = os.environ.get("HC_TERMINAL_ID")
    if not terminal:
        return
    event = json.load(sys.stdin)
    print(json.dumps({"async": True}), flush=True)  # Claude Code goes on without waiting
    os.makedirs(FOLDER, exist_ok=True)
    path = os.path.join(FOLDER, terminal + ".json")
    with open(os.path.join(FOLDER, ".lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)  # two events can come at once
        if event.get("hook_event_name") == "SessionEnd":
            if os.path.exists(path):
                os.remove(path)
            return
        try:
            with open(path) as f:
                note = json.load(f)
        except (OSError, ValueError):
            note = {}
        now = int(time.time() * 1000)
        tell(note, event, now)
        note["at"] = now
        with open(path + ".new", "w") as f:
            json.dump(note, f)
        os.replace(path + ".new", path)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        pass  # never in the way of the session
