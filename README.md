![One village under eight skies: dawn, day, sunset, night, rain, a rainy night, snow and a snowy night, all moving](docs/skies.webp)

# Kakariko

**Your coding sessions live in a village.** A lakeside take on Kakariko Village for [Herdr](https://herdr.dev), where every Claude Code session and terminal is a villager, under the same sky as yours.

[Install](#install) · [Villagers](#ten-villagers) · [Buildings](#the-buildings-do-things) · [Skies](#your-sky-over-the-village)

## They work when your sessions work

![Zelda, Link and Guru-Guru walk between their work and their resting places around the fountain, among the animals](docs/village.webp)

A session starts working and its villager walks to work. It goes idle, and they find a bench, a patch of grass or a quiet corner. They wave when a session needs you and cheer when it is done.

## Ten villagers

**At work**

![All ten villagers at work](docs/villagers-working.webp)

**At rest**

![All ten villagers at rest](docs/villagers-resting.webp)

Each session is one person, who stays the same until it closes. To give a session someone else, click the name at the top of its terminal or the big portrait under the map, or right-click the villager.

<details>
<summary>Who does what, and how to change it</summary>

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

Nobody appears twice until all ten are taken. If the person you choose already has a session, the two trade places.

To change names or places, edit `PEOPLE` in `mods/kakariko/kit.js` and `HOMES` in `mods/kakariko/lieux.js`.

</details>

## Your sky over the village

The village follows the real sunrise, sunset and weather where you are.

<table>
  <tr>
    <td width="50%"><img src="docs/rain.webp" alt="The plaza on a rainy night, with lit windows and puddles" width="100%"><br><b>Rain, when it rains outside</b></td>
    <td width="50%"><img src="docs/snowy-night.webp" alt="Snow falling on the Violet Vial at night" width="100%"><br><b>Snow, on your coldest days</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/falls.webp" alt="The waterfall and the river at dawn" width="100%"><br><b>The river at dawn</b></td>
    <td width="50%"><img src="docs/frozen.webp" alt="The same waterfall, frozen in the snow" width="100%"><br><b>The same river, frozen</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/sunset.webp" alt="Ruto fishes in the lake at sunset, among the fireflies" width="100%"><br><b>Sunset by the lake</b></td>
    <td width="50%"><img src="docs/fairies.webp" alt="Fairies around the torches of the shrine at night" width="100%"><br><b>Fairies at the shrine, at night</b></td>
  </tr>
</table>

<details>
<summary>How it chooses the sky, and what goes online</summary>

- **Dawn, day, sunset, night** follow the real sunrise and sunset where you are.
- **Rain** falls when it is raining where you are. At night the village gets its own rainy look, with puddles and lit windows.
- **Snow** comes when the temperature is within the coldest 5% of hours of the past year where you are, and never above 18 °C, so warm cities get a winter too. Real snowfall counts as well.
- The sky, the temperature and the time are together at the top right of the window. They always show the real weather. Click them to choose another sky for the village: it stays, with a small button beside the weather, until you click that button or choose Automatic.

If the weather cannot be reached for two hours, the village keeps to the time of day.

**What goes online.** While the village is shown, it asks `ipwho.is` for your approximate position from your internet address, then `open-meteo.com` for the weather at that position, rounded to about 10 km. With a VPN, you get the VPN's weather. Nothing else is sent.

</details>

## The small life

![Epona, horses, sheep, a cucco and her chicks, a fox, a cat, a dog and a beetle, each in its own corner of the village](docs/animals.webp)

They graze, wander, peck and gallop on their own, and most of them sleep at night, with a little Zzz over their heads. Look up, too:

![Flocks of birds cross the sky and pass behind the mountains](docs/birds.webp)

<details>
<summary>Everything that lives here</summary>

- **Fairies** drift by the waterfall and in the shrine woods all day. More come out at dawn, at sunset and at night.
- **Fireflies** glow over the grass and the river at sunset and at night, when it is dry.
- **Birds** cross the sky over the mountains and pass behind the peaks, at dawn, by day and at sunset. At night, in the rain and in the snow there are none.
- **Beetles** in four colours wander the grass. They are gone when it snows.
- **Something golden** hides behind something new every night, with only its head out. Find it and click it: the header keeps count.
- **Three rupees** turn in the grass. Click one to put it in your bag, counted in the header: green is worth 1, blue 5, red 20. Each grows back later in another patch, and red takes hours.
- **A few things** lie about: bottled bugs, a cairn, gold ore, a broken pot, acorns and seeds.

To move or remove any of them, edit the lists at the top of `mods/kakariko/bestioles.js` (the beetles are in `betes.js`, the birds in `oiseaux.js`, the rupees in `rubis.js`, the golden thing in `skulltula.js`).

Epona lives in the meadow just south of the fountain. "Animations" under the map turns all movement off.

Click a villager, an animal, a building, a rupee or the golden thing and you hear it. The **♪** button beside "Animations" turns the sounds off. To change a sound, put an MP3 with the same name as one in `mods/kakariko/sons` into the `custom-sounds` folder next to `install.sh`, then run `./install.sh`.

</details>

## The whole map

[![A day over the whole map of Kakariko: day, sunset, night and dawn, with everyone at work](docs/world-day.webp)](docs/world-map.webp)

Click the map to see it larger, by day. In Herdr, drag to look around and use the mouse wheel to zoom.

## The buildings do things

Click a building and it bounces. Double-click it and it opens a new session, a project, a terminal or the list of skies.

<details>
<summary>Every building</summary>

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
| Old Windmill | Choose the sky |
| Cottages | Just bounce |

If an agent isn't installed, a note says how to get it. On a Mac, the forge can also use the Codex that comes with the ChatGPT app. To change what a building does, edit `DOORS` in `mods/kakariko/portes.js`.

</details>

## Install

You need Herdr (opened at least once) and Python 3.

```sh
git clone https://github.com/guilpejon/kakariko-herdr-theme.git
cd kakariko-herdr-theme
./install.sh
herdr-app do layout.switch '{"name":"Kakariko"}'
```

To update, run `git pull && ./install.sh`. The version it replaces is kept in `backup-kakariko` inside Herdr's folder.

`./install.sh --with-activity` also shows what each Claude Code session is doing (reading, editing, testing). It adds hooks to `~/.claude/settings.json` and keeps a copy of the old file next to it.

## Keys

| Keys | What it does |
| --- | --- |
| `ctrl-shift-j` | Hide the village, or bring it back |
| `ctrl-shift-i` | Immersion on or off |
| `ctrl-shift-b`, `cmd-b` | Show or hide the left column |

## Remove

Switch to another layout, then delete `mods/kakariko`, `layouts/Kakariko.*` and `themes/Kakariko.json` from Herdr's folder.

## License

The code is under the [MIT License](LICENSE). It does not cover:

- The artwork, the images in `docs` and the clips in `custom-sounds`, which are not licensed for reuse.
- The pop-ups in `mods/kakariko-toast`, adapted from Herdr ([Apache License 2.0](mods/kakariko-toast/LICENSE)).
- The fonts and the third-party sounds, which keep their own licenses, listed in [CREDITS](mods/kakariko/CREDITS.txt).

This is an unofficial fan project, not affiliated with or endorsed by Nintendo. The Legend of Zelda and its names and characters belong to Nintendo.

Kakariko began as a version of [World of Codecraft](https://github.com/kevinpardo/world-of-codecraft) by Kevin Pardo ([MIT License](mods/kakariko/LICENSE-world-of-codecraft.txt)) and was rewritten since. See [CREDITS](mods/kakariko/CREDITS.txt).
