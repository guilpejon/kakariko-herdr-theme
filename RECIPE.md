# Kakariko

A pixel-art village where every session is a villager. They walk to their trade
when they work, wave when they need you and rest when they are idle, under the
real sky of where you are.

![Kakariko](preview.png)

This file is the brief: enough to build a village like this one from an empty
folder, with your own pictures. The files next to it are one build of it. If they
don't work on your Herdr, or you want it different, build it again from here.

## Install this build

Needs Herdr (opened at least once) and Python 3.

```sh
git clone https://github.com/guilpejon/kakariko-herdr-theme.git
cd kakariko-herdr-theme
./install.sh
herdr-app do layout.switch '{"name":"Kakariko"}'
```

The installer copies two mods, the layout and the theme into Herdr's folder, and
adds the shortcuts to `keys.json` without replacing keys already chosen there.

## What you see

The picture shows sample sessions in the Immersion mode. No title bar.

1. **The header**, 48px, green with a 2px gold line under it. A windmill crest
   and the name; a heart with "3 / 7 working"; in the middle the project, session
   and branch; on the right who is waiting, the mode button, what you have
   collected, and the sky, temperature and time.
2. **Projects**, the left column (262px, 200 to 420). One card per project with
   its number, counts by status, and a line per session with a heart and a
   portrait. Below: + Claude, + Codex, + Terminal, + Project.
3. **The map panel**, 400px, under the projects. A small map with a dot per
   villager and a frame around what is in view; switches for animations and
   sounds; the card of the focused villager with Go and Next.
4. **The village**, a 4344 x 1448 map seen through the block. Drag to look
   around, scroll to zoom.
5. **The terminals**, in a gold border. Each has a 30px header with the
   villager's portrait and name, the agent, its status, session, folder and
   branch, and buttons to split, zoom and close.

Colors: background `#111a15`, window `#0c120f`, header `#16271e`, gold `#f0be4c`,
text `#f4f1dc`, muted `#b3c4a4`, working `#7be08a`, needs you `#ff7a62`, finished
`#ffd257`, idle `#cfd6c4`. Titles in Cinzel, text in Alegreya Sans, terminals in
JetBrains Mono.

## How it behaves

| Status | In the village | Heart |
| --- | --- | --- |
| working | walks to their own place and works there | green |
| blocked | waves and calls "Help!"; a notice and a red header button appear | red |
| done | cheers, with a gold tick | gold |
| idle | goes to rest, most of them around the fountain | pale |

- **Three modes.** Workshop: terminal on top, a 356px village strip below.
  Focus: no village. Immersion: the village on top, a 400px terminal below.
  The mode button goes through them; `ctrl-shift-i` toggles Immersion and
  `ctrl-shift-j` Focus. `ctrl-shift-b` or `cmd-b` hides the left column.
- **The cast.** Ten villagers. A session keeps its villager while it lives, and
  nobody appears twice until all ten are taken. You can pick another one; two
  sessions then swap. Up to four plain terminals stand guard.
- **Clicks.** A villager opens their session. A building bounces on a click and
  opens on a double-click: a new Claude, Codex, Grok, Gemini or OpenCode session,
  a terminal, a project, the command palette, the next session or the sky picker.
- **The sky.** Dawn, day, sunset and night follow the real sun; rain and snow
  follow the real weather. Eight painted versions of the map. You can pick one.
- **Small life.** Animals, birds, fairies, fireflies, rupees to collect and one
  golden thing hidden somewhere new every night.

## Built from

- **The layout** (`layouts/Kakariko.json`): a root `column` with the header, a
  `row` (left column, then village and terminals) and the village strip. The
  village is two blocks, `place` and `place-immersion`; a mode shows one or
  neither. Panes come from `content: { tab: "active", pane: { ... } }`.
- **One mod** (`mods/kakariko/`), whose `props().role` says which part a block
  draws: `fronton` header, `tableau` projects, `commande` map panel, `place`
  village, `pane` terminal header, `choix` and `cieux` the two pickers.
- **Pop-ups** (`mods/kakariko-toast/`): Herdr's own, slightly changed.
- **Data:** `agents()`, `spaces()`, `panes()`, `focused()` and `layout()`;
  `shared()` for the cast, the camera and the chosen sky.
- **Commands:** `agent.focus`, `pane.focus`, `tab.new`, `space.new`,
  `layout.show`, `layout.hide` and `layout.resize`.
- **Walking:** the paths are lines that share points (`lieux.js`); a shortest
  route over them takes a villager from place to place. The village looks ten
  times a second while someone moves, and draws only when a picture changes.
- **Depth:** the land is painted; trees, roofs and bridges that someone can
  pass behind are drawn again over them.
- **Art:** eight versions of the map in tiles, and work, walk and rest poses for
  each villager.
- **Optional hook** (`hooks/kakariko-activity.py`): with
  `./install.sh --with-activity`, Claude Code hooks write what each session is
  doing to `~/.local/state/kakariko/`, and the village plays it: thinking,
  reading, tests, commits, pushes. This edits `~/.claude/settings.json` and keeps
  a copy of the old file.

## Watch out

- **It goes online for the weather** while the village is shown: `ipwho.is` for
  an approximate position, then `open-meteo.com` with that position rounded to
  about 10 km. To stop it, remove the requests in `ciel.js`; the sky then
  follows the clock alone.
- The mod is over 100 MB, nearly all of it pictures.
- An unofficial fan theme, not affiliated with or endorsed by Nintendo. The code
  began as a version of World of Codecraft (MIT). See
  [CREDITS](mods/kakariko/CREDITS.txt) before you reuse anything.
- Block ids matter: the modes, the shortcuts and the pop-ups look for `gauche`,
  `arene`, `commande`, `place` and `place-immersion`.
- The colors are fixed and dark. The header needs a wide window.

## Done when

- Each session has its own villager, and the right heart in the project list.
- A session that needs you waves, and the red header button goes to it.
- The three modes switch by button and by key, and the terminal stays usable.
- Double-clicking a building opens what it promises.
- `herdr-app check mods/kakariko` passes, and switching away and back works.
