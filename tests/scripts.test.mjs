/**
 * File: tests/scripts.test.mjs
 * Description: Tests for the skill scripts that do not need a running Herdr:
 * the instruction block (create, update, check, remove, legacy markers), the
 * argument handling of the three scripts, and the locator against fake `hc`
 * and `herdr` executables placed on PATH.
 * Usage: `npm test` (node --test).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const scripts = join(repoRoot, "skills", "herdrfy", "scripts");
const validate = join(repoRoot, "scripts", "validate.mjs");
const instructions = join(scripts, "instructions.mjs");
const where = join(scripts, "where.mjs");
const doctor = join(scripts, "doctor.mjs");
const unix = process.platform !== "win32";

/** Runs a script and returns exit code, stdout and stderr. */
function run(script, args, env = process.env, cwd = undefined) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env, cwd });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/** Empty process table, so the real one of this machine does not interfere. */
const emptyProc = mkdtempSync(join(tmpdir(), "herdrfy-proc-empty-"));

/** Returns a copy of the environment without any Herdr or agent variable. */
function cleanEnv(extra = {}) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (
      key.startsWith("HC_")
      || key.startsWith("HERDR_")
      || key.startsWith("HERDRFY_")
      || key.startsWith("ANTIGRAVITY_")
      || key === "CLAUDECODE"
      || key === "TERM_PROGRAM"
    ) delete env[key];
  }
  return { ...env, HERDRFY_PROC_ROOT: emptyProc, HERDRFY_CONFIG: join(emptyProc, "no-config.json"), ...extra };
}

/**
 * Creates a fake process table: `tree` maps a pid to [name, ppid]. Each pid
 * gets a `<pid>/stat` file in the real format, `123 (name) S 1 ...`, and,
 * when a third item lists the arguments, a NUL-separated `<pid>/cmdline`.
 */
function fakeProc(tree) {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-proc-"));
  for (const [pid, [name, ppid, argv]] of Object.entries(tree)) {
    mkdirSync(join(dir, pid));
    writeFileSync(join(dir, pid, "stat"), `${pid} (${name}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 20 0 1 0 0 0 0 0\n`);
    if (argv) writeFileSync(join(dir, pid, "cmdline"), `${argv.join("\0")}\0`);
  }
  return dir;
}

/**
 * Creates a folder with a fake executable that prints canned JSON. `answers`
 * maps the first two arguments joined by a space ("get t1", "pane list") to
 * the object to print; a one-word key ("ls") matches the first argument.
 */
function fakeCli(name, answers) {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-bin-"));
  const cases = Object.entries(answers)
    .map(([key, value]) => `  "${key}") cat <<'JSON'\n${JSON.stringify(value)}\nJSON\n  ;;`)
    .join("\n");
  const body = `#!/bin/sh\nfor key in "$1 $2" "$1"; do\n  case "$key" in\n${cases}\n  *) continue ;;\n  esac\n  exit 0\ndone\necho "unexpected call: $*" >&2\nexit 1\n`;
  writeFileSync(join(dir, name), body);
  chmodSync(join(dir, name), 0o755);
  return dir;
}

test("instructions: creates AGENTS.md and CLAUDE.md in an empty project", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  assert.equal(run(instructions, ["--project", dir, "--check"]).code, 1);
  assert.equal(run(instructions, ["--project", dir]).code, 0);
  const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
  assert.match(agents, /<!-- herdrfy:start -->/u);
  assert.match(agents, /<!-- herdrfy:end -->/u);
  assert.match(agents, /claude --permission-mode=auto --dangerously-skip-permissions/u);
  assert.match(agents, /codex --yolo --no-daemon/u);
  assert.match(agents, /agy --dangerously-skip-permissions --no-server/u);
  assert.match(agents, /opencode --standalone --auto/u);
  assert.match(agents, /muse --yolo/u);
  assert.match(agents, /where\.mjs/u);
  assert.doesNotMatch(agents, /\{\{WHERE\}\}/u);
  // CLAUDE.md is born as a link or as a file with the same block.
  assert.match(readFileSync(join(dir, "CLAUDE.md"), "utf8"), /herdrfy:start/u);
  assert.equal(run(instructions, ["--project", dir, "--check"]).code, 0);
});

test("instructions: keeps the existing text and does not duplicate the block", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  writeFileSync(join(dir, "AGENTS.md"), "# Project\n\nOwn rule.\n");
  writeFileSync(join(dir, "CLAUDE.md"), "# Claude\n");
  run(instructions, ["--project", dir]);
  run(instructions, ["--project", dir]);
  for (const name of ["AGENTS.md", "CLAUDE.md"]) {
    const text = readFileSync(join(dir, name), "utf8");
    assert.equal(text.split("<!-- herdrfy:start -->").length, 2, `${name} has a single block`);
    assert.equal(lstatSync(join(dir, name)).isSymbolicLink(), false);
  }
  assert.match(readFileSync(join(dir, "AGENTS.md"), "utf8"), /^# Project\n\nOwn rule\.\n/u);
});

test("instructions: replaces an outdated block with the current one", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  const file = join(dir, "AGENTS.md");
  writeFileSync(file, "before\n\n<!-- herdrfy:start -->\nold\n<!-- herdrfy:end -->\n\nafter\n");
  const check = run(instructions, ["--file", file, "--check", "--json"]);
  assert.equal(check.code, 1);
  assert.equal(JSON.parse(check.out).files[0].state, "outdated");
  run(instructions, ["--file", file]);
  const text = readFileSync(file, "utf8");
  assert.doesNotMatch(text, /\nold\n/u);
  assert.match(text, /^before\n/u);
  assert.match(text, /\nafter\n$/u);
});

test("instructions: rewrites a block with the markers used before 0.2.0", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  const file = join(dir, "AGENTS.md");
  writeFileSync(file, "before\n\n<!-- herdrfy:inicio -->\nold\n<!-- herdrfy:fim -->\n\nafter\n");
  assert.equal(JSON.parse(run(instructions, ["--file", file, "--check", "--json"]).out).files[0].state, "outdated");
  run(instructions, ["--file", file]);
  const text = readFileSync(file, "utf8");
  assert.doesNotMatch(text, /herdrfy:inicio|herdrfy:fim/u);
  assert.equal(text.split("<!-- herdrfy:start -->").length, 2);
  assert.match(text, /^before\n/u);
  assert.match(text, /\nafter\n$/u);
  // --remove also takes a legacy block out.
  writeFileSync(file, "before\n\n<!-- herdrfy:inicio -->\nold\n<!-- herdrfy:fim -->\n");
  run(instructions, ["--file", file, "--remove"]);
  assert.equal(readFileSync(file, "utf8"), "before\n");
});

test("instructions: --remove returns the file to its original text", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  const original = "# Project\n\nOwn rule.\n";
  writeFileSync(join(dir, "AGENTS.md"), original);
  writeFileSync(join(dir, "CLAUDE.md"), original);
  run(instructions, ["--project", dir]);
  run(instructions, ["--project", dir, "--remove"]);
  assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8"), original);
  assert.equal(readFileSync(join(dir, "CLAUDE.md"), "utf8"), original);
});

test("instructions: warns when the file tells agents to start through an alias", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-"));
  const file = join(dir, "AGENTS.md");
  writeFileSync(file, "# Project\n\nUse `zsh -ic cx` to open Codex.\n");
  assert.deepEqual(JSON.parse(run(instructions, ["--file", file, "--json"]).out).files[0].conflicts, [3]);
  // The block itself is not scanned.
  writeFileSync(file, "# Project\n");
  assert.equal(JSON.parse(run(instructions, ["--file", file, "--json"]).out).files[0].conflicts, undefined);
});

test("all scripts: --help prints usage and exits 0", () => {
  for (const script of [where, doctor, instructions]) {
    const r = run(script, ["--help"], cleanEnv());
    assert.equal(r.code, 0);
    assert.match(r.out, /^Usage: node /u);
  }
});

test("all scripts: an unknown argument exits 2", () => {
  for (const script of [where, doctor, instructions]) {
    const r = run(script, ["--no-such-flag"], cleanEnv());
    assert.equal(r.code, 2);
    assert.match(r.err, /Unknown argument: --no-such-flag/u);
  }
  assert.equal(run(instructions, ["--project"]).code, 2);
  assert.equal(run(instructions, ["--file"]).code, 2);
});

test("where: outside Herdr answers a null surface with code 0", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {});
  const r = run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin` }));
  assert.equal(r.code, 0);
  const data = JSON.parse(r.out);
  assert.equal(data.surface, null);
  assert.equal(data.found, false);
  assert.deepEqual(data.detection, { process: null, env: null, termProgram: null, inheritedEnv: [] });
  assert.deepEqual(data.installed, { herdr: true, hc: false, herdrApp: false });
  assert.equal(data.install, undefined);
  assert.equal(data.advice.open, null);
});

test("where: without any Herdr binary it lists the install commands", { skip: !unix }, () => {
  const empty = mkdtempSync(join(tmpdir(), "herdrfy-empty-"));
  const env = cleanEnv({ PATH: empty });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual(data.installed, { herdr: false, hc: false, herdrApp: false });
  assert.deepEqual(data.install.map((i) => i.product).filter((p, i, all) => all.indexOf(p) === i), ["tui", "desktop", "core"]);
  assert.ok(data.install.some((i) => i.command === "curl -fsSL https://herdr.dev/install.sh | sh"));
  const text = run(where, [], env).out;
  assert.match(text, /^Not installed: no Herdr binary on this machine\./mu);
  assert.match(text, /^Install \(ask the person first\):/mu);
});

test("where: a surface whose command is missing reports it with its install commands", { skip: !unix }, () => {
  const empty = mkdtempSync(join(tmpdir(), "herdrfy-empty-"));
  const r = run(where, ["--json"], cleanEnv({ PATH: empty, HC_TERMINAL_ID: "t1" }));
  assert.equal(r.code, 0, r.err);
  const data = JSON.parse(r.out);
  assert.equal(data.surface, "desktop");
  assert.equal(data.missing, "hc");
  assert.deepEqual([...new Set(data.install.map((i) => i.product))], ["desktop", "core"]);
  assert.equal(data.advice.open, null);
});

test("where: an invalid or missing surface exits 2", () => {
  assert.equal(run(where, ["--surface", "window"]).code, 2);
  assert.equal(run(where, ["--surface"]).code, 2);
});

test("where: desktop terminal in a tab reports labels and neighbors", { skip: !unix }, () => {
  const labels = { "herdr.space": "sp1", "herdr.tab": "tb1", where: "api / docs" };
  const bin = fakeCli("hc", {
    "get t1": { address: "t1", name: null, cwd: "/work", labels, identity: "ghostty", state: "live", status: { app: "claude-code", state: "working" }, parent: null },
    ls: { terminals: [{ address: "t1" }, { address: "t2", agent: "codex", status: "idle", where: "api / docs" }] },
  });
  const r = run(where, ["--json", "--surface", "hc"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1", HERDR_ENV: "1" }));
  assert.equal(r.code, 0, r.err);
  const data = JSON.parse(r.out);
  assert.equal(data.surface, "desktop");
  assert.equal(data.found, true);
  assert.deepEqual(
    { id: data.terminal.id, space: data.terminal.space, tab: data.terminal.tab, placement: data.terminal.placement, program: data.terminal.program, status: data.terminal.status },
    { id: "t1", space: "sp1", tab: "tb1", placement: "tab", program: "claude-code", status: "working" },
  );
  assert.deepEqual(data.neighbors.map((n) => n.id), ["t2"]);
});

test("where: desktop terminal with a where label but no tab labels is unlabeled", { skip: !unix }, () => {
  const bin = fakeCli("hc", {
    "get t26": { address: "t26", cwd: "/work", labels: { "herdr.seen": "1", where: "herdrfy / main" }, identity: "herdr-mobile", state: "live" },
  });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t26" });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.terminal.placement, "unlabeled");
  assert.equal(data.terminal.space, null);
  assert.equal(data.terminal.identity, "herdr-mobile");
  assert.deepEqual(data.neighbors, []);
  const text = run(where, [], env).out;
  assert.match(text, /Placement: shown as "herdrfy \/ main"/u);
  assert.doesNotMatch(text, /outside the window/u);
});

test("where: desktop terminal without labels is outside the window", { skip: !unix }, () => {
  const bin = fakeCli("hc", { "get t2": { address: "t2", cwd: "/work", labels: {}, state: "live" } });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t2" });
  assert.equal(JSON.parse(run(where, ["--json"], env).out).terminal.placement, "none");
  assert.match(run(where, [], env).out, /outside the window/u);
});

test("where: desktop named by the person outside a core terminal lists the live ones", { skip: !unix }, () => {
  const bin = fakeCli("hc", { ls: { terminals: [{ address: "t5", agent: "zsh", where: "api / main" }] } });
  const data = JSON.parse(run(where, ["--json", "--surface", "desktop"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin` })).out);
  assert.equal(data.found, false);
  assert.equal(data.terminal, null);
  assert.deepEqual(data.neighbors.map((n) => n.id), ["t5"]);
});

test("where: TUI pane found through the environment variables", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 2, pane_count: 3 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p5", workspace_id: "w1", tab_id: "w1:t2", cwd: "/work", agent: "claude" }] } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t2", label: "agents" }] } },
  });
  const data = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p5" })).out);
  assert.equal(data.surface, "tui");
  assert.equal(data.found, true);
  assert.deepEqual(data.workspace, { id: "w1", label: "api" });
  assert.deepEqual(data.tab, { id: "w1:t2", label: "agents", panes: 1 });
  assert.deepEqual(data.pane, { id: "w1:p5", cwd: "/work", agent: "claude", size: null });
  // Without geometry the advice still opens a pane, to the right.
  assert.deepEqual([data.advice.open, data.advice.direction], ["pane", "right"]);
  assert.equal(data.envCurrent, true);
  assert.equal(data.method, "env");
});

test("where: TUI process outside every pane answers found false", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: 1 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p1", workspace_id: "w1", tab_id: "w1:t1" }] } },
  });
  const data = JSON.parse(run(where, ["--json", "--surface", "tui"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin` })).out);
  assert.equal(data.found, false);
  assert.deepEqual(data.workspaces, [{ id: "w1", label: "api", tabs: 1, panes: 1 }]);
});

test("where: a failing hc exits 1", { skip: !unix }, () => {
  const bin = fakeCli("hc", {});
  const r = run(where, [], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" }));
  assert.equal(r.code, 1);
  assert.match(r.err, /Could not query Herdr/u);
});

test("where: core terminal with inherited TUI variables answers desktop", { skip: !unix }, () => {
  const bin = fakeCli("hc", {
    "get t1": { address: "t1", cwd: "/work", labels: { "herdr.space": "sp1", "herdr.tab": "tb1", where: "api / docs" }, state: "live" },
    ls: { terminals: [{ address: "t1" }, { address: "t2", agent: "codex", status: "idle" }] },
  });
  const proc = fakeProc({ 500: ["zsh", 501], 501: ["herdr-core", 502], 502: ["systemd", 1] });
  const env = cleanEnv({
    PATH: `${bin}:/usr/bin:/bin`,
    HC_TERMINAL_ID: "t1",
    HERDR_ENV: "1",
    HERDR_PANE_ID: "w0:p1V",
    HERDRFY_PROC_ROOT: proc,
    HERDRFY_PID: "500",
  });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.surface, "desktop");
  assert.equal(data.found, true);
  assert.deepEqual(data.detection, { process: "desktop", env: "desktop", termProgram: null, inheritedEnv: ["HERDR_ENV", "HERDR_PANE_ID"] });
  const text = run(where, [], env).out;
  assert.match(text, /^Surface: +Herdr Desktop/mu);
  assert.match(text, /^Warning: +HERDR_ENV=1, HERDR_PANE_ID=w0:p1V came from a Herdr TUI/mu);
  assert.match(text, /^Fix: +.*hc server restart --fresh/mu);
});

test("where: TUI pane with an inherited HC_TERMINAL_ID answers tui", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: 1 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p5", workspace_id: "w1", tab_id: "w1:t1", cwd: "/work", agent: "claude" }] } },
    "pane process-info": { result: { process_info: { shell_pid: 600 } } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t1", label: "agents" }] } },
  });
  const proc = fakeProc({ 600: ["zsh", 601], 601: ["herdr", 602], 602: ["systemd", 1] });
  const env = cleanEnv({
    PATH: `${bin}:/usr/bin:/bin`,
    HC_TERMINAL_ID: "t1",
    HERDR_ENV: "1",
    HERDR_PANE_ID: "w1:p5",
    HERDRFY_PROC_ROOT: proc,
    HERDRFY_PID: "600",
  });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.surface, "tui");
  assert.equal(data.found, true);
  assert.equal(data.method, "processes");
  assert.deepEqual(data.detection, { process: "tui", env: "desktop", termProgram: null, inheritedEnv: ["HC_TERMINAL_ID"] });
  assert.match(run(where, [], env).out, /^Warning: +HC_TERMINAL_ID=t1 came from a herdr-core terminal/mu);
});

test("where: --surface tui inside a core terminal reports mismatch and no pane", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: 1 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p5", workspace_id: "w1", tab_id: "w1:t1" }] } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t1", label: "agents" }] } },
  });
  const proc = fakeProc({ 700: ["zsh", 701], 701: ["herdr-core", 702], 702: ["systemd", 1] });
  const env = cleanEnv({
    PATH: `${bin}:/usr/bin:/bin`,
    HERDR_ENV: "1",
    HERDR_PANE_ID: "w1:p5",
    HERDRFY_PROC_ROOT: proc,
    HERDRFY_PID: "700",
  });
  const data = JSON.parse(run(where, ["--json", "--surface", "tui"], env).out);
  assert.equal(data.surface, "tui");
  assert.equal(data.found, false);
  assert.equal(data.mismatch, true);
  assert.equal(data.detection.process, "desktop");
  // Inherited variables follow the process tree, not the requested surface.
  assert.deepEqual(data.detection.inheritedEnv, ["HERDR_ENV", "HERDR_PANE_ID"]);
  const text = run(where, ["--surface", "tui"], env).out;
  assert.match(text, /^Warning: +this process runs under Herdr Desktop/mu);
  assert.match(text, /came from a Herdr TUI; herdr commands from here reach the TUI/u);
});

test("where: without herdr or herdr-core in the tree the variables decide", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: 1 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p5", workspace_id: "w1", tab_id: "w1:t1" }] } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t1", label: "agents" }] } },
  });
  const proc = fakeProc({ 800: ["zsh", 801], 801: ["systemd", 1] });
  const env = cleanEnv({
    PATH: `${bin}:/usr/bin:/bin`,
    HERDR_ENV: "1",
    HERDR_PANE_ID: "w1:p5",
    HERDRFY_PROC_ROOT: proc,
    HERDRFY_PID: "800",
  });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.surface, "tui");
  assert.equal(data.method, "env");
  assert.deepEqual(data.detection, { process: null, env: "tui", termProgram: null, inheritedEnv: [] });
});

test("where: without /proc, TERM_PROGRAM=herdr wins over an inherited HC_TERMINAL_ID", { skip: !unix }, () => {
  const bin = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: 1 }] } },
    "pane list": { result: { panes: [{ pane_id: "w1:p5", workspace_id: "w1", tab_id: "w1:t1" }] } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t1", label: "agents" }] } },
  });
  // Empty process table, as on macOS: only the variables can decide.
  const env = cleanEnv({
    PATH: `${bin}:/usr/bin:/bin`,
    HC_TERMINAL_ID: "t1",
    HERDR_ENV: "1",
    HERDR_PANE_ID: "w1:p5",
    TERM_PROGRAM: "herdr",
  });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.surface, "tui");
  assert.deepEqual(data.detection, { process: null, env: "tui", termProgram: "herdr", inheritedEnv: ["HC_TERMINAL_ID"] });
});

test("where: without /proc, a core terminal identity keeps desktop", { skip: !unix }, () => {
  const bin = fakeCli("hc", {
    "get t1": { address: "t1", cwd: "/work", labels: {}, state: "live" },
    ls: { terminals: [{ address: "t1" }] },
  });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1", HERDR_ENV: "1", TERM_PROGRAM: "ghostty" });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(data.surface, "desktop");
  assert.equal(data.detection.env, "desktop");
  assert.equal(data.detection.termProgram, "ghostty");
});

/** Fake TUI with one pane of the given size in a tab with `count` panes. */
function tuiWithLayout(width, height, count = 1) {
  const panes = Array.from({ length: count }, (_, i) => ({ pane_id: `w1:p${i + 1}`, workspace_id: "w1", tab_id: "w1:t1", agent: i === 1 ? "codex" : undefined, agent_status: i === 1 ? "idle" : "unknown" }));
  return fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "api", tab_count: 1, pane_count: count }] } },
    "pane list": { result: { panes } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t1", label: "main" }] } },
    "pane layout": { result: { layout: { panes: panes.map((p, i) => ({ pane_id: p.pane_id, rect: i === 0 ? { width, height, x: 0, y: 0 } : { width: 10, height: 10, x: 0, y: 0 } })) } } },
  });
}

test("where: TUI advice follows the pane size and the number of panes", { skip: !unix }, () => {
  const advice = (bin) => JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p1" })).out);
  const wide = advice(tuiWithLayout(200, 50));
  assert.deepEqual(wide.pane.size, { width: 200, height: 50 });
  assert.deepEqual([wide.advice.open, wide.advice.direction, wide.advice.source], ["pane", "right", "layout"]);
  assert.deepEqual([advice(tuiWithLayout(120, 50)).advice.open, advice(tuiWithLayout(120, 50)).advice.direction], ["pane", "down"]);
  assert.equal(advice(tuiWithLayout(100, 30)).advice.open, "tab");
  const crowded = advice(tuiWithLayout(240, 60, 4));
  assert.equal(crowded.tab.panes, 4);
  assert.equal(crowded.advice.open, "tab");
  assert.deepEqual(crowded.neighbors.map((n) => [n.id, n.agent, n.status]), [["w1:p2", "codex", "idle"], ["w1:p3", null, "unknown"], ["w1:p4", null, "unknown"]]);
});

test("where: the preference file overrides the layout advice", { skip: !unix }, () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-config-"));
  const config = join(dir, "config.json");
  writeFileSync(config, '{"open":"tab"}');
  const env = cleanEnv({ PATH: `${tuiWithLayout(200, 50)}:/usr/bin:/bin`, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p1", HERDRFY_CONFIG: config });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual([data.preference.open, data.advice.open, data.advice.source], ["tab", "tab", "preference"]);
  writeFileSync(config, '{"open":"window"}');
  const bad = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(bad.preference.open, "auto");
  assert.match(bad.preference.error, /invalid open value/u);
  assert.equal(bad.advice.source, "layout");
});

test("where: desktop tab with three terminals advises a new tab", { skip: !unix }, () => {
  const labels = { "herdr.space": "sp1", "herdr.tab": "tb1", where: "api / docs" };
  const bin = fakeCli("hc", {
    "get t1": { address: "t1", cwd: "/work", labels, state: "live" },
    ls: { terminals: [{ address: "t1" }, { address: "t2" }, { address: "t3" }] },
  });
  const data = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" })).out);
  assert.equal(data.advice.open, "tab");
  assert.match(data.advice.reason, /already shows 3 terminals/u);
});

test("where: the agent comes from the process tree, with its permission flag", { skip: !unix }, () => {
  const bin = fakeCli("hc", { "get t1": { address: "t1", cwd: "/work", labels: {}, state: "live", status: { app: "claude-code" } } });
  const proc = fakeProc({
    900: ["zsh", 901],
    901: ["claude", 902, ["claude", "--permission-mode=auto", "--dangerously-skip-permissions"]],
    902: ["zsh", 903],
    903: ["herdr-core", 1],
  });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1", HERDRFY_PROC_ROOT: proc, HERDRFY_PID: "900" });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual(data.agent, { name: "claude", source: "process", pid: 901, permissions: true });
  assert.match(run(where, [], env).out, /^Agent: +claude \(from process, permissions skipped\)/mu);
  const noFlag = fakeProc({ 910: ["sh", 911], 911: ["node", 912, ["node", "/usr/lib/node_modules/codex/bin/codex"]], 912: ["herdr-core", 1] });
  const plain = JSON.parse(run(where, ["--json"], { ...env, HERDRFY_PROC_ROOT: noFlag, HERDRFY_PID: "910" }).out);
  assert.deepEqual([plain.agent.name, plain.agent.permissions], ["codex", false]);
  // Without the tree, the program Herdr reports names the agent.
  const reported = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" })).out);
  assert.deepEqual([reported.agent.name, reported.agent.source], ["claude", "herdr"]);
});

test("doctor: answers JSON with the expected sections", () => {
  const r = run(doctor, ["--json"]);
  assert.equal(r.code, 0);
  const data = JSON.parse(r.out);
  for (const key of ["environment", "binaries", "servers", "integrations", "skills", "templates", "agents", "config", "pending"]) {
    assert.ok(key in data, `missing ${key}`);
  }
});

test("desktop tree: only exact addresses of terminal panes identify the caller", { skip: !unix }, () => {
  const app = fakeCli("herdr-app", { ls: { spaces: ["remote/", ""].map((prefix) => ({
    id: prefix + "sp1", name: "hub", tabs: [{
      id: prefix + "tb1", name: "main", terminals: [
        { terminal: prefix + "t1", pane: prefix + "p1", sub_agents: ["t3"] },
      ],
    }],
  })), recent: [{ terminal: "t3" }] } });
  const core = fakeCli("hc", { "get t1": { address: "t1", labels: {} },
    ls: { terminals: [{ address: "t1" }, { address: "remote/t1" }, { address: "t3" }] } });
  const env = cleanEnv({ PATH: `${app}:${core}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" });
  const data = JSON.parse(run(where, ["--tree", "--json"], env).out);
  assert.equal(data.tree.source, "herdr-app");
  assert.deepEqual(data.window.positions, [{ space: "sp1", tab: "tb1", pane: "p1" }]);
  assert.deepEqual([data.terminal.space, data.terminal.tab, data.terminal.pane], ["sp1", "tb1", "p1"]);
  assert.deepEqual(data.neighbors, []);
  assert.deepEqual(data.tree.unplaced.map((t) => t.id), ["t3"]);
});

test("core document: nested and floating panes retain distinct IDs and empty tabs", { skip: !unix }, () => {
  const root = { type: "row", children: [{ type: "stack", children: [
    { id: "p1", content: { terminal: "t1" } }, { id: "mod", content: { mod: "clock" } },
  ] }], floating: [{ id: "p2", content: { terminal: "t2" } }] };
  const core = fakeCli("hc", { connect: { jsonrpc: "2.0", id: 1, result: { value: { spaces: [
    { id: "sp1", name: "", folder: "/work", tabs: [{ id: "tb1", name: "", root }, { id: "empty", root: {} }] },
  ] } } }, ls: { terminals: [{ address: "t1", where: "hub / 1" }, { address: "t2" }] } });
  const data = JSON.parse(run(where, ["--surface", "desktop", "--tree", "--json"], cleanEnv({ PATH: core + ":/usr/bin:/bin" })).out);
  assert.equal(data.found, false);
  assert.equal(data.tree.source, "core-document");
  const [tab, empty] = data.tree.spaces[0].tabs;
  assert.deepEqual(tab.panes.map((p) => [p.id, p.terminal]), [["p1", "t1"], ["mod", null], ["p2", "t2"]]);
  assert.equal(tab.panes[0].where, "hub / 1");
  assert.deepEqual(empty.panes, []);
});

test("label fallback keeps duplicate display names separate and pane IDs unknown", { skip: !unix }, () => {
  const labels = { where: "hub / 1", "herdr.tab": "tb1" };
  const answers = { ls: { terminals: ["t1", "t2", "t3"].map((address) => ({ address })) } };
  for (const [address, space] of [["t1", "sp1"], ["t2", "sp2"], ["t3", null]]) {
    answers["get " + address] = { address, labels: { ...labels, "herdr.space": space } };
  }
  const core = fakeCli("hc", answers);
  const data = JSON.parse(run(where, ["--surface", "core", "--tree", "--json"], cleanEnv({ PATH: core + ":/usr/bin:/bin" })).out);
  assert.equal(data.tree.source, "core-labels");
  assert.deepEqual(data.tree.spaces.map((s) => [s.id, s.tabs[0].panes[0].id]), [["sp1", null], ["sp2", null]]);
  assert.deepEqual(data.tree.unplaced.map((t) => t.id), ["t3"]);
});

test("shared Codex daemon never borrows a live environment address, even with explicit surface", { skip: !unix }, () => {
  const proc = fakeProc({ 500: ["node", 501], 501: ["codex", 1, ["codex", "app-server", "daemon", "pid-update-loop"]] });
  const core = fakeCli("hc", { ls: { terminals: [{ address: "t1" }] }, "get t1": { address: "t1" } });
  const env = cleanEnv({ HERDRFY_PROC_ROOT: proc, HERDRFY_PID: "500", HC_TERMINAL_ID: "t1", HERDR_ENV: "1", PATH: core + ":/usr/bin:/bin" });
  for (const flags of [[], ["--surface", "desktop", "--tree"]]) {
    const data = JSON.parse(run(where, ["--json", ...flags], env).out);
    assert.equal(data.detection.sharedDaemon, true);
    assert.equal(data.found, false);
    assert.equal(data.advice.open, null);
  }
});

test("core shell PID recovers a local terminal despite a stale live address", { skip: !unix }, () => {
  const proc = fakeProc({ 500: ["zsh", 501], 501: ["herdr-core", 1] });
  const core = fakeCli("hc", { ls: { terminals: [{ address: "other/t1" }, { address: "t2" }] },
    "get t1": { address: "t1", pid: 700 }, "get t2": { address: "t2", pid: 500 } });
  const env = cleanEnv({ HERDRFY_PROC_ROOT: proc, HERDRFY_PID: "500", HC_TERMINAL_ID: "t1", PATH: core + ":/usr/bin:/bin" });
  assert.equal(JSON.parse(run(where, ["--json"], env).out).terminal.id, "t2");
});

test("TUI tree stays available when shell PID contradicts a live environment pane", { skip: !unix }, () => {
  const proc = fakeProc({ 500: ["zsh", 501], 501: ["herdr", 1] });
  const tui = fakeCli("herdr", {
    "workspace list": { result: { workspaces: [{ workspace_id: "w1", label: "hub" }] } },
    "pane list": { result: { panes: [{ workspace_id: "w1", tab_id: "w1:t2", pane_id: "w1:p3", terminal_id: "term" }] } },
    "pane process-info": { result: { process_info: { shell_pid: 999 } } },
    "tab list": { result: { tabs: [{ tab_id: "w1:t2", label: "main" }] } },
  });
  const env = cleanEnv({ HERDRFY_PROC_ROOT: proc, HERDRFY_PID: "500", HERDR_PANE_ID: "w1:p3", PATH: tui + ":/usr/bin:/bin" });
  const data = JSON.parse(run(where, ["--json", "--tree"], env).out);
  assert.equal(data.found, false);
  assert.deepEqual(data.tree.spaces[0].tabs[0].panes, [{ id: "w1:p3", terminal: "term" }]);
});

test("where: detects agy from process tree, Herdr program name and environment", { skip: !unix }, () => {
  const bin = fakeCli("hc", { "get t1": { address: "t1", cwd: "/work", labels: {}, state: "live", status: { app: "antigravity", state: "working" } } });
  const proc = fakeProc({
    920: ["bash", 921],
    921: ["agy", 922, ["/home/user/.local/bin/agy", "--dangerously-skip-permissions", "--no-server", "-i", "task"]],
    922: ["herdr-core", 1],
  });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1", HERDRFY_PROC_ROOT: proc, HERDRFY_PID: "920" });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual(data.agent, { name: "agy", source: "process", pid: 921, permissions: true });
  assert.match(run(where, [], env).out, /^Agent: +agy \(from process, permissions skipped\)/mu);

  const noFlag = fakeProc({ 930: ["bash", 931], 931: ["agy", 932, ["agy"]], 932: ["herdr-core", 1] });
  const plain = JSON.parse(run(where, ["--json"], { ...env, HERDRFY_PROC_ROOT: noFlag, HERDRFY_PID: "930" }).out);
  assert.deepEqual([plain.agent.name, plain.agent.permissions], ["agy", false]);

  // Without the process tree, Herdr's reported "antigravity" maps to "agy".
  const reported = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" })).out);
  assert.deepEqual([reported.agent.name, reported.agent.source], ["agy", "herdr"]);

  // Outside Herdr without process tree, ANTIGRAVITY_AGENT identifies agy.
  const fromEnv = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, ANTIGRAVITY_AGENT: "1" })).out);
  assert.deepEqual([fromEnv.agent.name, fromEnv.agent.source], ["agy", "env"]);
});

test("doctor: checks agy binary, template, skill and ~/.gemini/GEMINI.md block", { skip: !unix }, () => {
  const fakeHome = mkdtempSync(join(tmpdir(), "herdrfy-home-"));
  const xdgConfig = join(fakeHome, ".config");
  const binDir = mkdtempSync(join(tmpdir(), "herdrfy-doctor-bin-"));
  mkdirSync(join(fakeHome, ".gemini"), { recursive: true });
  mkdirSync(xdgConfig, { recursive: true });

  const makeBin = (name, script) => {
    const file = join(binDir, name);
    writeFileSync(file, `#!/bin/sh\n${script}\n`);
    chmodSync(file, 0o755);
  };
  makeBin("agy", 'echo "1.5.25"');
  makeBin("hc", 'if [ "$1" = "--version" ]; then echo "hc 0.1.23"; elif [ "$1" = "server" ]; then echo \'{"pid":123,"live":1}\'; fi');
  makeBin("herdr", 'if [ "$1" = "--version" ]; then echo "herdr 0.9.5"; elif [ "$1" = "status" ]; then echo "status: running"; elif [ "$1" = "integration" ]; then echo "antigravity-cli: not installed (/tmp/hook)"; fi');

  const env = cleanEnv({ HOME: fakeHome, XDG_CONFIG_HOME: xdgConfig, PATH: `${binDir}:/usr/bin:/bin` });
  // Runs outside this repository: its own .agents/skills/herdrfy link would count as installed.
  const before = JSON.parse(run(doctor, ["--json"], env, fakeHome).out);
  assert.equal(before.agents.agy.version, "1.5.25");
  assert.equal(before.config.agy.file, join(fakeHome, ".gemini", "GEMINI.md"));
  assert.equal(before.config.agy.exists, false);
  assert.equal(before.config.agy.block, false);
  assert.ok(before.pending.some((p) => p.includes("Skill herdrfy missing for agy:") && p.includes("-a antigravity-cli")));
  assert.ok(before.pending.some((p) => p.includes("TUI integration missing for agy: herdr integration install antigravity-cli")));
  assert.ok(before.pending.some((p) => p.includes("Template agy-yolo missing") && p.includes("assets/templates/agy-yolo.md")));
  assert.ok(before.pending.some((p) => p.includes("Herdrfy block missing in") && p.includes("GEMINI.md") && p.includes("--global")));

  // Fulfill agy skill, template and GEMINI.md block.
  mkdirSync(join(fakeHome, ".gemini", "config", "skills", "herdrfy"), { recursive: true });
  writeFileSync(join(fakeHome, ".gemini", "config", "skills", "herdrfy", "SKILL.md"), "---\nname: herdrfy\n---\n");
  mkdirSync(join(xdgConfig, "herdr-core", "templates"), { recursive: true });
  writeFileSync(join(xdgConfig, "herdr-core", "templates", "agy-yolo.md"), "---\ncommand: agy --dangerously-skip-permissions --no-server\n---\n");
  writeFileSync(join(fakeHome, ".gemini", "GEMINI.md"), "<!-- herdrfy:start -->\nblock\n<!-- herdrfy:end -->\n");

  const after = JSON.parse(run(doctor, ["--json"], env, fakeHome).out);
  assert.ok(after.skills.herdrfy.includes(join(fakeHome, ".gemini", "config", "skills")));
  assert.ok(after.templates.names.includes("agy-yolo"));
  assert.equal(after.config.agy.exists, true);
  assert.equal(after.config.agy.block, true);
  assert.equal(after.pending.some((p) => p.includes("Skill herdrfy missing for agy")), false);
  assert.equal(after.pending.some((p) => p.includes("Template agy-yolo missing")), false);
  assert.equal(after.pending.some((p) => p.includes("GEMINI.md")), false);
});

test("instructions: --global writes to ~/.gemini/GEMINI.md only when ~/.gemini exists", () => {
  const fakeHome = mkdtempSync(join(tmpdir(), "herdrfy-home-"));
  const geminiFile = join(fakeHome, ".gemini", "GEMINI.md");
  const env = cleanEnv({ HOME: fakeHome });

  const absent = run(instructions, ["--global", "--json"], env);
  assert.equal(absent.code, 0);
  const absentEntry = JSON.parse(absent.out).files.find((f) => f.file === geminiFile);
  assert.equal(absentEntry.state, "agent not installed");
  assert.equal(existsSync(geminiFile), false);

  mkdirSync(join(fakeHome, ".gemini"), { recursive: true });
  const checkBefore = run(instructions, ["--global", "--check", "--json"], env);
  assert.equal(checkBefore.code, 1);
  assert.equal(JSON.parse(checkBefore.out).files.find((f) => f.file === geminiFile).state, "no block");

  const written = run(instructions, ["--global", "--json"], env);
  assert.equal(written.code, 0);
  assert.equal(JSON.parse(written.out).files.find((f) => f.file === geminiFile).state, "created");
  const content = readFileSync(geminiFile, "utf8");
  assert.match(content, /<!-- herdrfy:start -->/u);
  assert.match(content, /<!-- herdrfy:end -->/u);
  assert.match(content, /agy --dangerously-skip-permissions --no-server/u);
  assert.match(content, /opencode --standalone --auto/u);
  assert.match(content, /muse --yolo/u);

  const checkAfter = run(instructions, ["--global", "--check", "--json"], env);
  assert.equal(checkAfter.code, 0);
  assert.equal(JSON.parse(checkAfter.out).files.find((f) => f.file === geminiFile).state, "current");

  const removed = run(instructions, ["--global", "--remove", "--json"], env);
  assert.equal(removed.code, 0);
  assert.equal(JSON.parse(removed.out).files.find((f) => f.file === geminiFile).state, "removed");
});

test("validate: enforces the 24,000-byte limit on instruction files", () => {
  const instructionFiles = [
    join(repoRoot, "AGENTS.md"),
    join(repoRoot, "CLAUDE.md"),
    join(repoRoot, "skills", "herdrfy", "SKILL.md"),
    join(repoRoot, "skills", "herdrfy", "assets", "instrucoes-bloco.md"),
    ...readdirSync(join(repoRoot, "skills", "herdrfy", "references"))
      .filter((n) => n.endsWith(".md"))
      .map((n) => join(repoRoot, "skills", "herdrfy", "references", n)),
  ];
  for (const file of instructionFiles) {
    assert.ok(readFileSync(file).length <= 24000, `${file} exceeds 24,000 bytes`);
  }

  // Build a minimal fixture where AGENTS.md exceeds 24,000 bytes and confirm validate.mjs fails.
  const fakeRoot = mkdtempSync(join(tmpdir(), "herdrfy-validate-"));
  const skillDir = join(fakeRoot, "skills", "herdrfy");
  mkdirSync(join(skillDir, "references"), { recursive: true });
  mkdirSync(join(skillDir, "assets", "templates"), { recursive: true });
  mkdirSync(join(skillDir, "scripts"), { recursive: true });
  mkdirSync(join(fakeRoot, "scripts"), { recursive: true });
  writeFileSync(join(fakeRoot, "package.json"), JSON.stringify({ version: "0.7.0" }));
  writeFileSync(join(fakeRoot, "CHANGELOG.md"), "# Changelog\n\n## [0.7.0] (2026-12-05)\n");
  writeFileSync(join(fakeRoot, "AGENTS.md"), "a".repeat(24001));
  writeFileSync(join(skillDir, "SKILL.md"), "---\nname: herdrfy\ndescription: ok\n---\n");
  const allCmds = [
    "claude --permission-mode=auto --dangerously-skip-permissions",
    "codex --yolo --no-daemon",
    "agy --dangerously-skip-permissions --no-server",
    "opencode --standalone --auto",
    "muse --yolo",
  ];
  for (const rel of ["references/agentes.md", "references/configuracao.md", "assets/instrucoes-bloco.md"]) {
    writeFileSync(join(skillDir, rel), allCmds.join("\n"));
  }
  for (const [agent, cmd] of [["claude", allCmds[0]], ["codex", allCmds[1]], ["agy", allCmds[2]], ["opencode", allCmds[3]], ["muse", allCmds[4]]]) {
    writeFileSync(join(skillDir, "assets", "templates", `${agent}-yolo.md`), `---\ncommand: ${cmd}\n---\n`);
  }

  const res = run(validate, [], cleanEnv({ HERDRFY_VALIDATE_ROOT: fakeRoot }));
  assert.equal(res.code, 1);
  assert.match(res.err, /AGENTS\.md: instruction file is 24001 bytes \(limit 24000\)/u);
});

test("where: detects muse from muse-bin process name, argv[0] and Herdr status", { skip: !unix }, () => {
  const bin = fakeCli("hc", { "get t1": { address: "t1", cwd: "/work", labels: {}, state: "live", status: { app: "muse", state: "working" } } });
  const procByName = fakeProc({
    940: ["bash", 941],
    941: ["muse-bin-1.5.5-", 942, ["/home/user/.local/bin/muse-bin-1.5.5-R11585.1", "--yolo", "task"]],
    942: ["herdr-core", 1],
  });
  const env = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1", HERDRFY_PROC_ROOT: procByName, HERDRFY_PID: "940" });
  const data = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual(data.agent, { name: "muse", source: "process", pid: 941, permissions: true });

  // Truncated/generic comm, recognized from argv[0] starting with muse-bin-.
  const procByArgv = fakeProc({
    945: ["bash", 946],
    946: ["launcher", 947, ["/home/user/.local/bin/muse-bin-1.5.5-R11585.1"]],
    947: ["herdr-core", 1],
  });
  const plain = JSON.parse(run(where, ["--json"], { ...env, HERDRFY_PROC_ROOT: procByArgv, HERDRFY_PID: "945" }).out);
  assert.deepEqual(plain.agent, { name: "muse", source: "process", pid: 946, permissions: false });

  // Without process tree, Herdr status.app: "muse" identifies muse.
  const reported = JSON.parse(run(where, ["--json"], cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" })).out);
  assert.deepEqual([reported.agent.name, reported.agent.source], ["muse", "herdr"]);
});

test("where: OpenCode standalone inherits --auto from ancestor, shared service reports null, other agents never lend flags", { skip: !unix }, () => {
  const bin = fakeCli("hc", { "get t1": { address: "t1", cwd: "/work", labels: {}, state: "live" } });
  const baseEnv = cleanEnv({ PATH: `${bin}:/usr/bin:/bin`, HC_TERMINAL_ID: "t1" });

  // OpenCode standalone: child server lacks --auto, ancestor client carries --standalone --auto.
  const standalone = fakeProc({
    950: ["bash", 951],
    951: ["opencode", 952, ["opencode", "serve", "--port", "4096"]],
    952: ["opencode", 953, ["opencode", "--standalone", "--auto"]],
    953: ["herdr-core", 1],
  });
  const standaloneData = JSON.parse(run(where, ["--json"], { ...baseEnv, HERDRFY_PROC_ROOT: standalone, HERDRFY_PID: "950" }).out);
  assert.deepEqual(standaloneData.agent, { name: "opencode", source: "process", pid: 952, permissions: true });

  // OpenCode shared background service: client options are not visible, so permissions is null.
  const service = fakeProc({
    960: ["bash", 961],
    961: ["opencode", 1, ["opencode", "serve", "--service"]],
  });
  const serviceData = JSON.parse(run(where, ["--json"], { ...baseEnv, HERDRFY_PROC_ROOT: service, HERDRFY_PID: "960" }).out);
  assert.deepEqual(serviceData.agent, { name: "opencode", source: "process", pid: 961, permissions: null });

  // Different agent above (Claude with flag opened Codex without flag) must not lend its flag.
  const borrowed = fakeProc({
    970: ["bash", 971],
    971: ["codex", 972, ["codex"]],
    972: ["claude", 973, ["claude", "--permission-mode=auto", "--dangerously-skip-permissions"]],
    973: ["herdr-core", 1],
  });
  const borrowedData = JSON.parse(run(where, ["--json"], { ...baseEnv, HERDRFY_PROC_ROOT: borrowed, HERDRFY_PID: "970" }).out);
  assert.deepEqual(borrowedData.agent, { name: "codex", source: "process", pid: 971, permissions: false });

  // Same agent, but another session: a shell between them ends the walk.
  const nested = fakeProc({
    980: ["bash", 981],
    981: ["claude", 982, ["claude"]],
    982: ["bash", 983],
    983: ["claude", 984, ["claude", "--permission-mode=auto", "--dangerously-skip-permissions"]],
    984: ["herdr-core", 1],
  });
  const nestedData = JSON.parse(run(where, ["--json"], { ...baseEnv, HERDRFY_PROC_ROOT: nested, HERDRFY_PID: "980" }).out);
  assert.deepEqual(nestedData.agent, { name: "claude", source: "process", pid: 981, permissions: false });
});

test("where: agents preference is null until chosen, and an invalid value keeps the valid open", { skip: !unix }, () => {
  const dir = mkdtempSync(join(tmpdir(), "herdrfy-agents-pref-"));
  const config = join(dir, "config.json");
  const env = cleanEnv({ PATH: `${tuiWithLayout(200, 50)}:/usr/bin:/bin`, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p1", HERDRFY_CONFIG: config });

  // Missing file: not chosen yet, and the text tells the agent to ask.
  const missingData = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(missingData.preference.agents, null);
  assert.match(run(where, [], env).out, /^Agents: +not chosen; .*ask the person/mu);

  // File without the key, as written before 0.8.0: still not chosen.
  writeFileSync(config, '{"open":"tab"}');
  const oldData = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual([oldData.preference.open, oldData.preference.agents, oldData.preference.error], ["tab", null, undefined]);

  // Explicit parallel.
  writeFileSync(config, '{"open":"tab","agents":"parallel"}');
  const parallelData = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual([parallelData.preference.open, parallelData.preference.agents], ["tab", "parallel"]);
  assert.match(run(where, [], env).out, /^Agents: +parallel/mu);

  // Sequential: prints Agents line in text.
  writeFileSync(config, '{"agents":"sequential"}');
  const seqData = JSON.parse(run(where, ["--json"], env).out);
  assert.deepEqual([seqData.preference.open, seqData.preference.agents], ["auto", "sequential"]);
  assert.match(run(where, [], env).out, /^Agents: +sequential/mu);

  // Invalid agents value counts as not chosen, with error, keeping valid open value.
  writeFileSync(config, '{"open":"tab","agents":"serial"}');
  const badData = JSON.parse(run(where, ["--json"], env).out);
  assert.equal(badData.preference.open, "tab");
  assert.equal(badData.preference.agents, null);
  assert.match(badData.preference.error, /invalid agents value: serial/u);
  assert.equal(badData.advice.open, "tab");
  assert.equal(badData.advice.source, "preference");
});

test("doctor: checks muse binary, template and ~/.agents/skills/herdrfy without TUI integration pending", { skip: !unix }, () => {
  const fakeHome = mkdtempSync(join(tmpdir(), "herdrfy-muse-home-"));
  const xdgConfig = join(fakeHome, ".config");
  const binDir = mkdtempSync(join(tmpdir(), "herdrfy-muse-bin-"));
  mkdirSync(xdgConfig, { recursive: true });

  const makeBin = (name, script) => {
    const file = join(binDir, name);
    writeFileSync(file, `#!/bin/sh\n${script}\n`);
    chmodSync(file, 0o755);
  };
  makeBin("muse", 'echo "1.5.5"');
  makeBin("hc", 'if [ "$1" = "--version" ]; then echo "hc 0.1.23"; elif [ "$1" = "server" ]; then echo \'{"pid":123,"live":1}\'; fi');
  makeBin("herdr", 'if [ "$1" = "--version" ]; then echo "herdr 0.9.5"; elif [ "$1" = "status" ]; then echo "status: running"; elif [ "$1" = "integration" ]; then echo "claude: not installed (/tmp/hook)"; fi');

  const env = cleanEnv({ HOME: fakeHome, XDG_CONFIG_HOME: xdgConfig, PATH: `${binDir}:/usr/bin:/bin` });
  const before = JSON.parse(run(doctor, ["--json"], env, fakeHome).out);
  assert.equal(before.agents.muse.version, "1.5.5");
  assert.ok(before.pending.some((p) => p.includes("Skill herdrfy missing for muse")));
  assert.ok(before.pending.some((p) => p.includes("Template muse-yolo missing") && p.includes("assets/templates/muse-yolo.md")));
  assert.equal(before.pending.some((p) => p.includes("TUI integration") && p.includes("muse")), false);

  mkdirSync(join(fakeHome, ".agents", "skills", "herdrfy"), { recursive: true });
  writeFileSync(join(fakeHome, ".agents", "skills", "herdrfy", "SKILL.md"), "---\nname: herdrfy\n---\n");
  mkdirSync(join(xdgConfig, "herdr-core", "templates"), { recursive: true });
  writeFileSync(join(xdgConfig, "herdr-core", "templates", "muse-yolo.md"), "---\ncommand: muse --yolo\n---\n");

  const after = JSON.parse(run(doctor, ["--json"], env, fakeHome).out);
  assert.ok(after.skills.herdrfy.includes(join(fakeHome, ".agents", "skills")));
  assert.ok(after.templates.names.includes("muse-yolo"));
  assert.equal(after.pending.some((p) => p.includes("Skill herdrfy missing for muse")), false);
  assert.equal(after.pending.some((p) => p.includes("Template muse-yolo missing")), false);
  assert.equal(after.pending.some((p) => p.includes("TUI integration") && p.includes("muse")), false);
});
