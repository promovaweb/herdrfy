/**
 * Read-only layout sources for where.mjs. Window IDs and terminal addresses
 * occupy different namespaces. Keep full machine-qualified addresses intact.
 */

/** Walk shared row, column and stack nodes, including floating panes. */
function mirrorPanes(node) {
  if (!node) return [];
  const panes = [];
  if (node.content && node.id) panes.push({ id: node.id, terminal: node.content.terminal ?? null });
  for (const child of [...(node.children ?? []), ...(node.floating ?? [])]) panes.push(...mirrorPanes(child));
  return panes;
}

/** The app exposes terminal panes; the machine document also contains mod panes. */
export function desktopLayout(run, hasApp) {
  if (hasApp) {
    try {
      const { spaces } = JSON.parse(run("herdr-app", ["ls"]));
      return { source: "herdr-app", spaces: spaces.map((s) => ({
        id: s.id, name: s.name, folder: s.folder, machine: s.machine ?? null,
        tabs: s.tabs.map((t) => ({ id: t.id, name: t.name, panes: t.terminals.map((p) => ({ id: p.pane, terminal: p.terminal })) })),
      })) };
    } catch { /* The executable may be installed while the window is closed. */ }
  }
  try {
    const request = { jsonrpc: "2.0", id: 1, method: "doc.get", params: { name: "herdr-app" } };
    const reply = JSON.parse(run("hc", ["connect"], JSON.stringify(request) + "\n"));
    const { spaces } = reply.result.value;
    return { source: "core-document", spaces: spaces.map((s) => ({
      id: s.id, name: s.name || null, folder: s.folder, machine: null,
      tabs: s.tabs.map((t) => ({ id: t.id, name: t.name || null, panes: mirrorPanes(t.root) })),
    })) };
  } catch { return null; } // Older cores and cores without a saved layout.
}

/** A terminal address can occur in multiple panes. Never choose by window focus. */
export function positions(layout, address) {
  const matches = [];
  for (const space of layout?.spaces ?? []) {
    for (const tab of space.tabs) {
      for (const pane of tab.panes) {
        if (pane.terminal === address) matches.push({ space: space.id, tab: tab.id, pane: pane.id });
      }
    }
  }
  return matches;
}

/** Reconstruct only the groups supported by live labels when no layout exists. */
export function labelLayout(terminals) {
  const spaces = [];
  for (const t of terminals) {
    if (!t.space || !t.tab) continue;
    const machine = t.id.includes("/") ? t.id.slice(0, t.id.lastIndexOf("/")) : null;
    const qualify = (id) => machine ? machine + "/" + id : id;
    const spaceId = qualify(t.space);
    let space = spaces.find((item) => item.id === spaceId);
    if (!space) {
      space = { id: spaceId, name: null, machine, tabs: [] };
      spaces.push(space);
    }
    const tabId = qualify(t.tab);
    let tab = space.tabs.find((item) => item.id === tabId);
    if (!tab) {
      tab = { id: tabId, name: null, panes: [] };
      space.tabs.push(tab);
    }
    tab.panes.push({ id: null, terminal: t.id, where: t.where });
  }
  return { source: "core-labels", spaces };
}
