// Read-only: finds Oxrail installs already on this machine (any host) and says
// whether one can be reused, should be updated, or whether a fresh install is
// needed. It changes nothing; the agent asks the person before acting.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(here, "../../..");
const home = homedir();

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};

/** `0.1.0-alpha.8` -> comparable numbers; unknown shapes sort lowest. */
const rank = (version) => {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-alpha\.(\d+))?$/.exec(version ?? "");
  if (match === null) return [-1, 0, 0, 0];
  const pre =
    match[4] === undefined ? Number.MAX_SAFE_INTEGER : Number(match[4]);
  return [Number(match[1]), Number(match[2]), Number(match[3]), pre];
};
const compare = (a, b) => {
  const left = rank(a);
  const right = rank(b);
  for (let i = 0; i < 4; i += 1) {
    if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  }
  return 0;
};

const children = (directory) => {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(directory, entry.name));
  } catch {
    return [];
  }
};

const manifestVersion = (root) =>
  readJson(path.join(root, ".codex-plugin", "plugin.json"))?.version ??
  readJson(path.join(root, "plugin.json"))?.version ??
  readJson(path.join(root, "package.json"))?.version ??
  null;

const describe = (host, root) => {
  const mcp = path.join(root, "dist", "browser-control", "mcp.mjs");
  return {
    host,
    root,
    version: manifestVersion(root),
    hasBrowserControl: existsSync(mcp),
    browserControlPath: existsSync(mcp) ? mcp : null,
  };
};

const found = [];

// The shared checkout other hosts can point their MCP config at.
for (const root of [path.join(home, ".oxrail", "repo")]) {
  if (existsSync(path.join(root, "package.json"))) {
    found.push(describe("shared (~/.oxrail/repo)", root));
  }
}

// Codex plugin cache: <marketplace>/<plugin>/<version>/
const codexCache = path.join(home, ".codex", "plugins", "cache");
for (const marketplace of children(codexCache)) {
  for (const plugin of children(marketplace)) {
    if (!/oxrail/i.test(path.basename(plugin))) continue;
    for (const version of children(plugin)) {
      found.push(describe(`codex (${path.basename(marketplace)})`, version));
    }
  }
}

// Claude Code plugin cache and install registry.
const claudePlugins = path.join(home, ".claude", "plugins");
for (const marketplace of children(path.join(claudePlugins, "cache"))) {
  for (const plugin of children(marketplace)) {
    if (!/oxrail/i.test(path.basename(plugin))) continue;
    const versions = children(plugin);
    for (const version of versions.length > 0 ? versions : [plugin]) {
      found.push(
        describe(`claude-code (${path.basename(marketplace)})`, version),
      );
    }
  }
}

const current = manifestVersion(pluginRoot) ?? "unknown";
const withBrowser = found.filter((item) => item.hasBrowserControl);
const newest = [...found].sort((a, b) => compare(b.version, a.version))[0];
const newestFull = [...withBrowser].sort((a, b) =>
  compare(b.version, a.version),
)[0];

let recommendation;
if (found.length === 0) {
  recommendation = {
    action: "INSTALL",
    reason: "No Oxrail install was found on this machine.",
  };
} else if (newestFull === undefined) {
  recommendation = {
    action: "INSTALL",
    reason:
      "Oxrail is installed but no copy includes Browser Control (dist/browser-control/mcp.mjs). Install the full build.",
  };
} else if (compare(newestFull.version, current) < 0) {
  recommendation = {
    action: "ASK_UPDATE",
    reason: `The newest full install is ${newestFull.version}; this bundle is ${current}. Ask the person whether to update.`,
    reuseCandidate: newestFull.browserControlPath,
  };
} else {
  recommendation = {
    action: "REUSE",
    reason: `An existing full install (${newestFull.version}) is current. Point every host's MCP config at it instead of installing another copy.`,
    reuseCandidate: newestFull.browserControlPath,
  };
}

console.log(
  JSON.stringify(
    {
      schemaVersion: 1,
      product: "oxrail",
      thisBundleVersion: current,
      installs: found,
      newestVersionFound: newest?.version ?? null,
      recommendation,
      note: "Read-only. Ask the person before installing, updating, or editing any host config. Hook trust stays with the person in /hooks.",
    },
    null,
    2,
  ),
);
