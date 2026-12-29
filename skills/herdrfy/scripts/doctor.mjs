#!/usr/bin/env node
/**
 * File: skills/herdrfy/scripts/doctor.mjs
 * Description: Shows the state of the Herdr installation on this machine
 * without changing anything: binaries and versions, servers, TUI
 * integrations, skills (including Antigravity CLI and Muse), herdr-core
 * templates, coding agents (`claude`, `codex`, `agy`, `opencode`, `muse`) and
 * configuration files (including the Herdrfy block in `~/.gemini/GEMINI.md`).
 * The skill reads the answer to know what is left to set up.
 *
 * Usage:
 *   node doctor.mjs          readable text
 *   node doctor.mjs --json   JSON object
 *   node doctor.mjs --help   this text
 *
 * JSON output: { environment, binaries, servers, integrations, skills,
 * templates, agents, config, pending }. `pending` lists, as text, each missing
 * item with the command that fixes it.
 *
 * Exit codes: 0 whenever the check ran (missing items show up in `pending`,
 * not in the exit code), 2 invalid argument.
 *
 * Requirements: Node.js 18 or newer.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `Usage: node doctor.mjs [--json]

Shows the state of the Herdr installation on this machine. Read-only.

  --json      print the answer as JSON
  -h, --help  show this text

Exit codes: 0 the check ran, 2 invalid argument.`;

let json = false;
for (const arg of process.argv.slice(2)) {
  if (arg === "--help" || arg === "-h") {
    console.log(USAGE);
    process.exit(0);
  } else if (arg === "--json") json = true;
  else {
    console.error(`Unknown argument: ${arg}\n${USAGE.split("\n")[0]}`);
    process.exit(2);
  }
}

const home = homedir();
const configHome = process.env.XDG_CONFIG_HOME || join(home, ".config");
const here = dirname(fileURLToPath(import.meta.url));

/** Writes a path with `~` when it sits inside the home folder. */
function withTilde(path) {
  return path === home || path.startsWith(home + sep) ? `~${path.slice(home.length)}`.split(sep).join("/") : path;
}

/** Reads extra global skill directories registered in `~/.gemini/config/skills.json`. */
function readAgySkillDirs(file) {
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    const entries = Array.isArray(parsed?.entries) ? parsed.entries : [];
    return entries
      .map((entry) => (typeof entry === "string" ? entry : entry?.path))
      .filter((p) => typeof p === "string" && p.length > 0)
      .map((p) => (p === "~" ? home : p.startsWith("~/") ? join(home, p.slice(2)) : p));
  } catch {
    return [];
  }
}

/** Tells whether a file contains a Herdrfy instruction block (current or legacy markers). */
function hasHerdrfyBlock(file) {
  if (!existsSync(file)) return false;
  try {
    const text = readFileSync(file, "utf8");
    const pairs = [
      ["<!-- herdrfy:start -->", "<!-- herdrfy:end -->"],
      ["<!-- herdrfy:inicio -->", "<!-- herdrfy:fim -->"],
    ];
    return pairs.some(([start, end]) => {
      const from = text.indexOf(start);
      return from >= 0 && text.indexOf(end) > from;
    });
  } catch {
    return false;
  }
}

/** Runs a command and returns its output, or `undefined` when it fails. */
function attempt(command, commandArgs) {
  try {
    return execFileSync(command, commandArgs, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15000 }).trim();
  } catch {
    return undefined;
  }
}

/** Returns the path of an executable on PATH, or `null`. */
function pathOf(command) {
  const extensions = process.platform === "win32" ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";") : [""];
  for (const dir of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
    for (const ext of extensions) {
      const candidate = join(dir, command + ext);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

/** Builds `{ path, version }` for an executable. */
function binary(command, versionArg = "--version") {
  const path = pathOf(command);
  if (!path) return { path: null, version: null };
  const version = attempt(command, [versionArg]);
  return { path, version: version ? version.split("\n")[0] : null };
}

/** Lists the entries of a folder, or nothing when it does not exist. */
function list(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

const binaries = {
  herdr: binary("herdr"),
  hc: binary("hc"),
  "herdr-app": binary("herdr-app"),
  node: binary("node"),
};

const servers = { tui: null, core: null };
if (binaries.herdr.path) {
  const status = attempt("herdr", ["status"]);
  servers.tui = status ? (/status:\s*running/u.test(status) ? "running" : "stopped") : "no answer";
}
if (binaries.hc.path) {
  // `hc server status` does not start a core; it only reports what runs.
  const status = attempt("hc", ["server", "status", "--json"]);
  try {
    const data = JSON.parse(status ?? "");
    servers.core = data.pid ? `running (${data.live ?? 0} live terminals)` : "stopped";
  } catch {
    servers.core = "no answer";
  }
}

// TUI integrations: lines shaped like "claude: current (v11) (/path)".
const integrations = {};
if (binaries.herdr.path) {
  const output = attempt("herdr", ["integration", "status"]) ?? "";
  for (const line of output.split("\n")) {
    const match = /^([a-z-]+)(?: \([a-z]+\))?: (current|outdated|not installed)/u.exec(line);
    if (match) integrations[match[1]] = match[2];
  }
}

// Skills: looks in the global folders (including Antigravity CLI) and in the current project.
const agyRegisteredDirs = readAgySkillDirs(join(home, ".gemini", "config", "skills.json"));
const agySkillDirs = [...new Set([
  join(home, ".gemini", "config", "skills"),
  ...agyRegisteredDirs,
  join(process.cwd(), ".agents", "skills"),
])];
const skillDirs = [...new Set([
  join(home, ".agents", "skills"),
  join(home, ".claude", "skills"),
  join(home, ".codex", "skills"),
  join(configHome, "opencode", "skills"),
  join(home, ".gemini", "config", "skills"),
  ...agyRegisteredDirs,
  join(process.cwd(), ".agents", "skills"),
  join(process.cwd(), ".claude", "skills"),
])];
const skills = {};
for (const name of ["herdrfy", "herdr", "herdr-core"]) {
  skills[name] = skillDirs.filter((dir) => existsSync(join(dir, name, "SKILL.md")));
}
const agyHasHerdrfy = agySkillDirs.some((dir) => existsSync(join(dir, "herdrfy", "SKILL.md")));
const museSkillDirs = [...new Set([
  join(home, ".agents", "skills"),
  join(process.cwd(), ".agents", "skills"),
  join(process.cwd(), ".claude", "skills"),
])];
const museHasHerdrfy = museSkillDirs.some((dir) => existsSync(join(dir, "herdrfy", "SKILL.md")));

const templateDir = join(configHome, "herdr-core", "templates");
const templates = list(templateDir).filter((n) => n.endsWith(".md")).map((n) => n.slice(0, -3));

const agents = {
  claude: binary("claude"),
  codex: binary("codex"),
  agy: binary("agy"),
  opencode: binary("opencode"),
  muse: binary("muse"),
};

/** Maps agent binary names to the target name used by `herdr integration` (null when none exists). */
const integrationTarget = {
  claude: "claude",
  codex: "codex",
  agy: "antigravity-cli",
  opencode: "opencode",
  muse: null,
};

/** Builds `{ file, exists }` for a configuration file. */
function configFile(file) {
  return { file, exists: existsSync(file) };
}

const geminiDir = join(home, ".gemini");
const geminiFile = join(geminiDir, "GEMINI.md");
const geminiExists = existsSync(geminiFile);
const geminiBlock = hasHerdrfyBlock(geminiFile);

const config = {
  tui: configFile(join(configHome, "herdr", "config.toml")),
  core: configFile(join(configHome, "herdr-core", "config.toml")),
  desktop: configFile(join(process.env.HERDR_APP_HOME || join(configHome, "herdr-app"), "AGENTS.md")),
  agy: { file: geminiFile, exists: geminiExists, block: geminiBlock },
};

const environment = {
  HC_TERMINAL_ID: process.env.HC_TERMINAL_ID ?? null,
  HERDR_ENV: process.env.HERDR_ENV ?? null,
  HERDR_PANE_ID: process.env.HERDR_PANE_ID ?? null,
};

const pending = [];
// Official installers per platform; the Desktop installer also brings herdr-core.
const INSTALLERS = {
  win32: { tui: 'powershell -ExecutionPolicy Bypass -c "irm https://herdr.dev/install.ps1 | iex"', desktop: "irm https://releases.herdr.dev/app/install.ps1 | iex" },
  darwin: { tui: "curl -fsSL https://herdr.dev/install.sh | sh (or brew install herdr)", desktop: "curl -fsSL https://releases.herdr.dev/app/install.sh | sh (or brew install --cask herdr-app)" },
  linux: { tui: "curl -fsSL https://herdr.dev/install.sh | sh", desktop: "curl -fsSL https://releases.herdr.dev/app/install.sh | sh" },
};
const installer = INSTALLERS[process.platform] ?? INSTALLERS.linux;
if (!binaries.herdr.path && !binaries.hc.path) pending.push(`No Herdr installed. TUI: ${installer.tui}. Desktop: ${installer.desktop}.`);
if (binaries.herdr.path && skills.herdr.length === 0) pending.push("Skill herdr missing: npx skills add herdrdev/herdr --skill herdr -g");
if (binaries.hc.path && skills["herdr-core"].length === 0) pending.push("Skill herdr-core missing: npx skills add herdrdev/herdr-core --skill herdr-core -g");
if (agents.agy.path && !agyHasHerdrfy) {
  pending.push("Skill herdrfy missing for agy: npx skills add promovaweb/herdrfy --skill herdrfy -g -a antigravity-cli -y");
}
if (agents.muse.path && !museHasHerdrfy) {
  pending.push("Skill herdrfy missing for muse (expected in ~/.agents/skills/herdrfy): npx skills add promovaweb/herdrfy --skill herdrfy -g");
}
if (binaries.herdr.path) {
  for (const agent of Object.keys(agents)) {
    if (!agents[agent].path) continue;
    const target = integrationTarget[agent];
    if (!target) continue;
    if (integrations[target] === "not installed") pending.push(`TUI integration missing for ${agent}: herdr integration install ${target}`);
    if (integrations[target] === "outdated") pending.push(`TUI integration outdated for ${agent}: herdr integration install ${target}`);
  }
}
if (binaries.hc.path) {
  for (const name of ["claude-yolo", "codex-yolo", "agy-yolo", "opencode-yolo", "muse-yolo"]) {
    const agent = name.split("-")[0];
    if (agents[agent].path && !templates.includes(name)) pending.push(`Template ${name} missing in ${templateDir}: copy it from assets/templates/${name}.md`);
  }
}
if ((agents.agy.path || existsSync(geminiDir)) && !geminiBlock) {
  const instructionsPath = withTilde(join(here, "instructions.mjs"));
  const fix = existsSync(geminiDir) ? `node ${instructionsPath} --global` : `node ${instructionsPath} --file ${withTilde(geminiFile)}`;
  pending.push(`Herdrfy block missing in ${geminiFile}: ${fix}`);
}
for (const agent of Object.keys(agents)) {
  if (!agents[agent].path) pending.push(`Agent ${agent} is not on this machine's PATH.`);
}

const data = { environment, binaries, servers, integrations, skills, templates: { dir: templateDir, names: templates }, agents, config, pending };

if (json) {
  console.log(JSON.stringify(data, null, 2));
} else {
  const row = (label, value) => console.log(`${label.padEnd(22)}${value}`);
  console.log("Binaries");
  for (const [name, b] of Object.entries(binaries)) row(`  ${name}`, b.path ? `${b.version ?? "unknown version"} (${b.path})` : "missing");
  console.log("Servers");
  row("  Herdr TUI", servers.tui ?? "no binary");
  row("  herdr-core", servers.core ?? "no binary");
  console.log("Environment of this process");
  for (const [name, value] of Object.entries(environment)) row(`  ${name}`, value ?? "empty");
  console.log("Coding agents");
  for (const [name, b] of Object.entries(agents)) {
    const target = integrationTarget[name];
    row(`  ${name}`, b.path ? `${b.version ?? "unknown version"}${target && integrations[target] ? `, TUI integration ${integrations[target]}` : ""}` : "missing");
  }
  console.log("Skills");
  for (const [name, dirs] of Object.entries(skills)) row(`  ${name}`, dirs.length > 0 ? dirs.join(", ") : "missing");
  console.log("herdr-core templates");
  row("  folder", templateDir);
  row("  names", templates.length > 0 ? templates.join(", ") : "none");
  console.log("Configuration");
  for (const [name, c] of Object.entries(config)) {
    const detail = "block" in c
      ? (!c.exists ? " (does not exist)" : c.block ? " (Herdrfy block present)" : " (missing Herdrfy block)")
      : (c.exists ? "" : " (does not exist)");
    row(`  ${name}`, `${c.file}${detail}`);
  }
  console.log(pending.length > 0 ? "Pending" : "Pending: none");
  for (const p of pending) console.log(`  - ${p}`);
}
