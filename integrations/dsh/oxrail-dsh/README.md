# Oxrail-dsh

Drive the Chrome you are already signed in to, from the agent.

```bash
dsh plugin --profile desktop add oxrail-dsh   # desktop app
dsh plugin --profile web add oxrail-dsh       # dsh web
npx oxrail-mcp                                # same server, no plugin
```

No second browser, no copied profile, no cookie export: it asks Google Chrome for
one tab in a visible `Oxrail` group, reads the page under a character budget, and
clicks by the number the read printed. Forty tools, nothing to configure.

## What it does to your Chrome

Nothing until a tool is called. On the first call it opens one tab in a visible tab
group named `Oxrail`, and every later call reuses it. It never touches a tab it did
not open: navigating, reading, clicking, typing and closing are all confined to its
own tabs, and a request for anything else is refused rather than redirected.

The tab is opened through the Oxrail extension. If the extension is not connected, the
tool says so and names the fix instead of opening a second, empty browser.

## Tools

Forty tools over MCP, mounted as the `oxrail` server. The ones you will reach for:

| Tool              | What it does                                                  |
| ----------------- | ------------------------------------------------------------- |
| `browser_open`    | Asks Chrome for a tab on a URL and returns its reading        |
| `browser_view`    | Reads the current tab as text with numbered controls          |
| `browser_read`    | Reads an article, a structural map or an answer to a question |
| `browser_find`    | Finds a control or a phrase without reading the whole page    |
| `browser_extract` | Pulls the rows one CSS selector describes                     |
| `browser_click`   | Clicks a control by its number                                |
| `browser_type`    | Types into a field, optionally submitting                     |
| `browser_hover`   | Opens a menu that only opens on hover                         |
| `browser_select`  | Chooses an option in a dropdown                               |
| `browser_drag`    | Drags one thing onto another                                  |
| `browser_upload`  | Hands files to a file input; no chooser opens                 |
| `browser_check`   | Sets a checkbox or switch to a wanted state                   |
| `browser_do`      | Runs a whole sequence in one call                             |
| `browser_wait`    | Waits for text, a URL, or the page to settle                  |
| `browser_scroll`  | Scrolls by pixels, which makes a lazy list exist              |
| `browser_look`    | Reads a canvas or chart as a colour grid, not pixels          |
| `browser_grab`    | Saves the picture on the page                                 |
| `browser_shot`    | Saves a screenshot and returns its path                       |
| `browser_pdf`     | Prints the page to a PDF                                      |
| `browser_console` | What the page logged                                          |
| `browser_network` | The requests the page made, with their status                 |
| `browser_eval`    | Runs an expression for a fact no reading exposes              |
| `browser_cookie`  | Reads, sets or clears cookies                                 |
| `browser_tabs`    | Lists, switches or closes tabs                                |
| `browser_state`   | Reports the route, the tab and the idle clock                 |
| `browser_close`   | Lets go of the tab; your Chrome keeps running                 |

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

## The rest of it

Oxrail-dsh sits in a set of four that are meant to be used together:

| package                                                                        | what it does                                                                                                             |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| [`envoy-dsh`](https://www.npmjs.com/package/envoy-dsh)                         | Reads what a plain fetch cannot: video and audio transcripts, PDFs, Office documents, image posts, pages behind a login. |
| [`oxrail-dsh`](https://www.npmjs.com/package/oxrail-dsh)                       | Drives the Chrome you are already signed in to, forty tools over MCP.                                                    |
| [`dsh-unlag`](https://www.npmjs.com/package/dsh-unlag)                         | Hot-reloads plugin code without restarting the session.                                                                  |
| [`dsh-inner-browser-use`](https://www.npmjs.com/package/dsh-inner-browser-use) | One tab inside the app instead of a separate browser window.                                                             |

One command installs all four:

```bash
dsh plugin --profile desktop add dsh-regrevia
```

Every plugin published here, each with its install line: <https://regrevia.com/plugins/>

## License

Apache-2.0. See [LICENSE](LICENSE).
