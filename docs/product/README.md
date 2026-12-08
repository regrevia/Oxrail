# Oxrail

Oxrail is a native-preserving control layer for browser work in Codex. Native
Computer Use remains the only browser writer. The installed product contains no
experiment recorder, benchmark runner, report generator, or credential demo.

After installation, review the bundled Hook definitions in the host `/hooks`
UI and trust the current hash manually. Then start a new thread and ask Oxrail
to run setup verification. Installation and a successful `doctor` process do
not by themselves prove that Guard, Handoff, Safety, or Credential protection
is active.

When Oxrail cannot verify its current Host Profile and browser route, Native
Computer Use remains available and Oxrail reports `BYPASSED`; unavailable
Safety, Handoff, and Credential capabilities report `INACTIVE`.

Project documentation and the authoritative specification are maintained at
https://github.com/regrevia/Oxrail.

## Before installing: reuse what is already on the machine

Oxrail ships one full build; there are no tiers. Several agents (Codex, Claude
Code, others) should share one copy instead of each installing their own. Before
installing anything, run the read-only check:

```bash
node skills/oxrail/scripts/detect-install.mjs
```

It lists every Oxrail it finds (`~/.oxrail/repo`, Codex and Claude Code plugin
caches), says whether each contains Browser Control, and recommends `REUSE`,
`UPDATE` or `INSTALL`. The agent must show that result and ask the person
whether to reuse, update, or install fresh, and only then act. It never edits a
host config or Hook trust on its own.

## Alpha.6 trial check

This product-only tree is bound to the immutable ref
`product-v0.1.0-alpha.11`. From the installed plugin root, run:

```bash
node skills/oxrail/scripts/trial-check.mjs
```

The command first verifies the exact product file allowlist and SHA-256 hashes,
then runs the read-only doctor. `artifactIntegrity: PASS` proves only that the
installed files match this preview. The first expected readiness result is
`HOST_SETUP_REQUIRED` until the current Hook definition is reviewed and trusted
by the user in `/hooks` and a current host inventory is bootstrapped.

After trust and bootstrap, start a new session and use one naturally required,
public-page Chrome action. Rerun the command immediately afterwards. A passive
route observation may advance the lifecycle, but this preview still reports
Optimization `BYPASSED` and Safety, Handoff, and Credential protection
`INACTIVE`. It does not yet provide retrieval filtering or a secure credential
window. Do not use real secrets for this trial.

`hostDiagnostics.hookTrustQuery` and `toolInventoryExport` are
`UNAVAILABLE_PUBLIC_API` because the current public Host documentation exposes
neither interface. `/hooks` is authoritative for trust. Runtime delivery is a
separate fact and becomes `OBSERVED_CURRENT_DEFINITION` only after a recent
current-hash Hook event. Select Chrome explicitly with `@Chrome` in a new Codex
chat; a specialized Chrome path may still bypass lifecycle Hooks and must then
remain `BLOCKED`.

## Browser Control (opt-in)

This preview also ships `dist/browser-control/mcp.mjs`, a stdio MCP server that
attaches to an authorized local Chrome by default and works in route-owned tabs.
`OXRAIL_BROWSER_MODE=isolated` starts Chrome with a separate profile under
`~/.oxrail/browser-control/`. It starts nothing until a host launches it, and it
does not replace Native Computer Use: the route is not Hook-visible, not
Guard-mediated, and its observations do not advance the passive Chrome-route
lifecycle. Server owners keep the write path; review
[the Browser Control reference](docs/browser-control.md) before enabling it in a
host configuration.

## License

Apache-2.0. See `LICENSE`.
