# Kakariko

A lakeside take on Kakariko Village for [Herdr](https://herdr.dev). Your Claude Code sessions and terminals are its villagers: they fish, write, water the garden and practise with the sword while a session works, and find somewhere to rest when it is idle.

![Zelda leaves the notice board and Guru-Guru settles down by the fountain as their sessions go idle](docs/village.webp)

## The world

[![A day over the whole map of Kakariko: day, sunset, night and dawn, with everyone at work](docs/world-day.webp)](docs/world-map.webp)

Click the map to see it larger, by day. In Herdr, drag to look around and use the mouse wheel to zoom.

## Install on another computer

You need Herdr (opened at least once), Python 3 and access to this private repository.

```sh
gh repo clone guilpejon/kakariko-herdr-theme
cd kakariko-herdr-theme
./install.sh
herdr-app do layout.switch '{"name":"Kakariko"}'
```

To update, run `git pull && ./install.sh`. The version it replaces is kept in `backup-kakariko` inside Herdr's folder.

`./install.sh --with-activity` also shows what each Claude Code session is doing (reading, editing, testing). It adds hooks to `~/.claude/settings.json` and keeps a copy of the old file next to it.

## The villagers

Each session is one person, who stays the same until it closes. Nobody appears twice until all ten are taken.

To give a session someone else, click the name at the top of its terminal or the big portrait under the map, or right-click the villager. If that person already has a session, the two trade places.

**At work**

![All ten villagers at work](docs/villagers-working.webp)

**At rest**

![All ten villagers at rest](docs/villagers-resting.webp)

| Who | While working | While idle |
| --- | --- | --- |
| Link, with Navi | sword practice on the hay bale by the Watchtower | dozes in the meadow south of the fountain |
| Zelda | copies the notice board by the fountain | dreams on the left plaza bench |
| Malon | waters the kitchen garden | stands in Epona's meadow, eyes closed |
| Saria | picks flowers in the woods below the shrine | stands by the fountain, eyes closed |
| Darunia | lifts and stacks boulders beside the Hall of Echoes | sits before its steps |
| Ruto | fishes from the lake's beach | kneels at the water's edge |
| Anju | feeds a cucco at the ranch | sits on the right plaza bench |
| Cucco Lady | carries cuccos by the barn | kneels against the hay bales |
| Guru-Guru | plays his music box in front of the market | sits on the plaza |
| Impa | sword drill at the Watchtower (plain terminals get her first) | meditates at its door |

They wave when a session needs you and cheer when it is done. Epona lives in the meadow just south of the fountain. To change names or places, edit `PEOPLE` in `mods/kakariko/kit.js` and `HOMES` in `mods/kakariko/lieux.js`.

## The small life

- **Fairies** drift by the waterfall and in the shrine woods all day. More come out at dawn, at sunset and at night.
- **Fireflies** glow over the grass and the river at sunset and at night, when it is dry.
- **Beetles** in four colours wander the grass. They are gone when it snows.
- **Three rupees** turn in the grass, and a few things lie about: bottled bugs, a cairn, gold ore, a broken pot, acorns and seeds.

To move or remove any of them, edit the lists at the top of `mods/kakariko/bestioles.js` (the beetles are in `betes.js`).

## The buildings

Click a building and it bounces. Double-click it and it opens:

| Building | Double-click |
| --- | --- |
| Moot Hall | New Claude session |
| Cinderbed Forge | New Codex session |
| Violet Vial | New Grok session |
| Hall of Echoes | New Gemini session |
| Shrine of First Light | New OpenCode session |
| Bramble Watch | New terminal |
| Southfield Farm | New project |
| Fernhollow Ranch | Open a folder as a project |
| Market | Every Herdr command |
| Lakeside Hut | Go to the next session |
| Old Windmill | Preview the next sky |
| Cottages | Just bounce |

If an agent isn't installed, a note says how to get it. On a Mac, the forge can also use the Codex that comes with the ChatGPT app. To change what a building does, edit `DOORS` in `mods/kakariko/portes.js`.

## The sky

![The village at dawn, by day, at sunset, at night, in the rain, on a rainy night, in the snow and on a snowy night](docs/skies.webp)

- **Dawn, day, sunset, night** follow the real sunrise and sunset where you are.
- **Rain** falls when it is raining where you are. At night the village gets its own rainy look, with puddles and lit windows.
- **Snow** comes when the temperature is within the coldest 5% of hours of the past year where you are, and never above 18 °C, so warm cities get a winter too. Real snowfall counts as well.
- The button at the top right of the village shows the temperature. Click it to preview each sky; the real one comes back after three minutes.

If the weather cannot be reached for two hours, the village keeps to the time of day.

### What goes online

While the village is shown, it asks `ipwho.is` for your approximate position from your internet address, then `open-meteo.com` for the weather at that position, rounded to about 10 km. With a VPN, you get the VPN's weather. Nothing else is sent.

The river and the lake move too. "Animations" under the map turns all movement off.

## Keys

| Keys | What it does |
| --- | --- |
| `ctrl-shift-j` | Hide the village, or bring it back |
| `ctrl-shift-i` | Immersion on or off |
| `ctrl-shift-b`, `cmd-b` | Show or hide the left column |

## Remove

Switch to another layout, then delete `mods/kakariko`, `layouts/Kakariko.*` and `themes/Kakariko.json` from Herdr's folder.

Personal use only. See [CREDITS](mods/kakariko/CREDITS.txt).
