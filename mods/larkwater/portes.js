// What each building does. One click: it bounces. Double-click: it opens its door.
// An agent that isn't installed is never started: a note says how to get it instead.
import { run, knownAgents, notify, spaces, pickFolder, exec } from "herdr";

/** Codex also comes inside the ChatGPT app for Mac, where the shell doesn't find it. */
const CODEX_IN_CHATGPT = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex";
const AGENTS = {
  claude: { name: "Claude Code", get: "npm i -g @anthropic-ai/claude-code" },
  codex: { name: "Codex", get: "npm i -g @openai/codex", or: CODEX_IN_CHATGPT },
  grok: { name: "Grok", get: "see x.ai/cli" },
  gemini: { name: "Gemini", get: "npm i -g @google/gemini-cli" },
  opencode: { name: "OpenCode", get: "see opencode.ai" },
};

/** A new tab in the shown project with this agent. */
export async function startAgent(key) {
  const a = AGENTS[key], machine = spaces().find((s) => s.active)?.machine ?? null;
  let argv = [key];
  try {
    const known = (await knownAgents({ on: machine })).find((k) => k.run?.[0] === key);
    if (known && !known.installed) {
      argv = null;
      if (a.or && !machine) { try { if ((await exec("/bin/test", ["-x", a.or])).code === 0) argv = [a.or]; } catch {} }
    } else if (known) argv = known.run;
  } catch {} // the check itself failed: just try
  if (argv) run("tab.new", { argv });
  else notify({ title: `${a.name} isn't installed${machine ? ` on ${machine}` : " here"}`, body: `To get it: ${a.get}`, level: "info" });
}

async function openFolder() {
  const folder = await pickFolder({ prompt: "Open as a project" });
  if (folder) run("space.new", { folder });
}

/** building -> what a double-click does (`sky` is the village's own). The cottages only bounce. */
export const DOORS = {
  hall: { what: "new Claude session", go: () => startAgent("claude") },
  forge: { what: "new Codex session", go: () => startAgent("codex") },
  potions: { what: "new Grok session", go: () => startAgent("grok") },
  oldhall: { what: "new Gemini session", go: () => startAgent("gemini") },
  shrine: { what: "new OpenCode session", go: () => startAgent("opencode") },
  tower: { what: "new terminal", go: () => run("tab.new", {}) },
  farm: { what: "new project", go: () => run("space.new", {}) },
  ranch: { what: "open a folder as a project", go: openFolder },
  market: { what: "every command", go: () => run("app.palette", {}) },
  hut: { what: "go to the next session", go: () => run("agent.next", {}) },
  windmill: { what: "preview the next sky", sky: true },
};

/** The bounce: stretched from the ground up and never smaller than life, so the painted building stays covered.
 *  [width, height, ms to get there] */
export const HOP = [[1.02, 1.1, 110], [1.07, 1.02, 120], [1.01, 1.055, 110], [1.03, 1.01, 100], [1, 1, 110]];
