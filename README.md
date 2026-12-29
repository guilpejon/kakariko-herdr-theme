# Larkwater

A lakeside village for [Herdr](https://herdr.dev). Your Claude Code sessions and terminals are its villagers: they fish, forge and study while they work, and rest by the fountain when they are done.

![Larkwater under six skies](preview.png)

## Install on another computer

You need Herdr (opened at least once), Python 3 and access to this private repository.

```sh
gh repo clone guilpejon/larkwater
cd larkwater
./install.sh
herdr-app do layout.switch '{"name":"Larkwater"}'
```

To update, run `git pull && ./install.sh`. The version it replaces is kept in `backup-larkwater` inside Herdr's folder.

`./install.sh --with-activity` also shows what each Claude Code session is doing (reading, editing, testing). It adds hooks to `~/.claude/settings.json` and keeps a copy of the old file next to it.

## The sky

- **Dawn, day, sunset, night** follow the real sunrise and sunset where you are.
- **Rain** falls when it is raining where you are. At night, it falls on the night village.
- **Snow** comes when the temperature is within the coldest 5% of hours of the past year where you are, and never above 18 °C, so warm cities get a winter too. Real snowfall counts as well.
- The button at the top right of the village shows the temperature. Click it to preview each sky; the real one comes back after three minutes.

If the weather cannot be reached for two hours, the village keeps to the time of day.

### What goes online

While the village is shown, it asks `ipwho.is` for your approximate position from your internet address, then `open-meteo.com` for the weather at that position, rounded to about 10 km. With a VPN, you get the VPN's weather. Nothing else is sent.

## Keys

| Keys | What it does |
| --- | --- |
| `ctrl-shift-j` | Hide the village, or bring it back |
| `ctrl-shift-i` | Immersion on or off |
| `ctrl-shift-b`, `cmd-b` | Show or hide the left column |

## Remove

Switch to another layout, then delete `mods/larkwater`, `layouts/Larkwater.*` and `themes/Larkwater.json` from Herdr's folder.

Personal use only. See [CREDITS](mods/larkwater/CREDITS.txt).
