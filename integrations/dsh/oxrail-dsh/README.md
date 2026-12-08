# Oxrail-dsh

Drive the Chrome you are already signed in to, from the agent.

```bash
dsh plugin --profile web add oxrail-dsh
```

No second browser, no copied profile, no cookie export: it asks Google Chrome for
one tab in a visible `Oxrail` group, reads the page under a character budget, and
clicks by the number the read printed. Eleven tools, nothing to configure.

It asks **your own Chrome** for a tab — the one you are already signed in to — reads
the page under a character budget, and clicks by the number the read printed. The
browser work is done by the Oxrail browser server over MCP stdio; this package is the
DSH-side mount.

## What it does to your Chrome

Nothing until a tool is called. On the first call it opens one tab in a visible tab
group named `Oxrail`, and every later call reuses it. It never touches a tab it did
not open: navigating, reading, clicking, typing and closing are all confined to its
own tabs, and a request for anything else is refused rather than redirected.

The tab is opened through the Oxrail extension. If the extension is not connected, the
tool says so and names the fix instead of opening a second, empty browser.

## Tools

Eleven tools over MCP, mounted as the `oxrail` server:

| Tool             | What it does                                                  |
| ---------------- | ------------------------------------------------------------- |
| `browser_open`   | Opens a URL in the Oxrail tab and returns its reading         |
| `browser_view`   | Reads the current tab as text with numbered controls          |
| `browser_read`   | Reads an article, a structural map or an answer to a question |
| `browser_click`  | Clicks a control by its number                                |
| `browser_type`   | Types into a field                                            |
| `browser_key`    | Presses one key                                               |
| `browser_nav`    | Navigates, goes back, reloads                                 |
| `browser_scroll` | Scrolls by pixels                                             |
| `browser_shot`   | Saves a screenshot                                            |
| `browser_state`  | Reports the route, the tab and the idle clock                 |
| `browser_close`  | Lets go of the tab                                            |

## The budget is the point

A page with 65 000 DOM nodes returns 112 characters rather than 65 022. The read
filters what the question touches, folds a run of near-identical controls onto one
line, and stops at a ceiling. Nothing in the read clicks, types, or navigates.

Controls print one per line as `[12] button "Sign in"`, and a run becomes
`[0]-[39] button "Item 0" .. "Item 39" (40 controls, one line)` — every number in that
range still works.

## Requirements

- The Oxrail checkout, built: `pnpm build`. The server entry point is
  `dist/browser-control/mcp.mjs` inside it.
- Google Chrome.
- Nothing else. On start the server hands the extension to Chrome on its own: it
  packs it, writes `External Extensions/mjghldhbchillpfmfaghaiagmlgpijok.json` into the
  Chrome profile and serves the archive from its loopback bridge, so Chrome installs it
  without a click. Chrome has to restart once to read that file. When the profile is not
  writable by the server — the usual case for a daily Chrome on macOS — it prints the one
  command that writes it, and only then is **Load unpacked** from
  `~/.oxrail/browser-control/extension` the fallback.

The patch finds that checkout by itself: it starts from this bundle's location inside
the profile, walks up until `dist/browser-control/mcp.mjs` appears, and falls back to
the Host's working directory. To point it at a checkout somewhere else entirely, set
`OXRAIL_ROOT` in the patch's `env` block.

## Settings

| Variable                   | Default  | Meaning                                                                            |
| -------------------------- | -------- | ---------------------------------------------------------------------------------- |
| `OXRAIL_BROWSER_IDLE_MS`   | `300000` | How long an idle tab survives before it is closed (60000–900000)                   |
| `OXRAIL_BROWSER_TRANSPORT` | `attach` | `attach` uses your Chrome through the extension; `owned` starts a separate browser |

## Not claimed

It is not a Computer Use provider, it is not a fallback for one, and it does not see
Hooks. It drives its own tabs; it never replays a native pointer or keyboard action.

## License

Apache-2.0. See [LICENSE](LICENSE).
