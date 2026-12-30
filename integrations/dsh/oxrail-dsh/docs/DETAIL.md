![Your own Chrome lends one tab, and the page comes back with numbered controls](preview.svg)

# Oxrail Browser Control

Sixteen tools over MCP stdio. It does not start a browser: it asks the Chrome you are
already signed in to for one tab, reads the page under a character budget, and clicks by
the number the read printed.

The tab lives in a visible group named `Oxrail`. Every navigation, read, click and close
lands in a tab this plugin opened itself; a request aimed at any other tab is refused
rather than redirected, so your own windows are not touched.

## The budget is the point

A page with 65 000 DOM nodes returns 112 characters rather than 65 022. The read filters
what the question touches, folds a run of near-identical controls onto one line, and stops
at a ceiling. Nothing in the read clicks, types, or navigates.

Controls are printed one per line as `[12] button "Sign in"`, and a run becomes
`[0]-[39] button "Item 0" .. "Item 39" (40 controls, one line)` — every number in that
range still works.

## Tools

| Tool              | Does                                                                      |
| ----------------- | ------------------------------------------------------------------------- |
| `browser_open`    | Asks Chrome for a tab on a URL. `transport: owned` starts a separate one. |
| `browser_view`    | Reads the page; `mode` narrows to `links` or `forms`.                     |
| `browser_read`    | Reads only what is needed: `article`, `map`, `query`, or `changed`.       |
| `browser_find`    | Finds a control or a phrase without reading the whole page.               |
| `browser_extract` | Pulls the rows one CSS selector describes.                                |
| `browser_look`    | Reads a canvas or a chart as a colour grid instead of pixels.             |
| `browser_click`   | Clicks a control by `ref` or by its text.                                 |
| `browser_type`    | Types into a field, optionally submitting.                                |
| `browser_key`     | Presses a key.                                                            |
| `browser_scroll`  | Scrolls, which is what makes a lazy-loaded list exist.                    |
| `browser_wait`    | Waits for text, for text to go, for a URL, or for the page to settle.     |
| `browser_nav`     | Opens, goes back, goes forward, or reloads.                               |
| `browser_shot`    | Saves a screenshot and returns its path.                                  |
| `browser_state`   | Reports whether a tab is open, and how soon it is released.               |
| `browser_login`   | Reports the saved sign-in for the current profile.                        |
| `browser_close`   | Lets go of the tab; your Chrome keeps running.                            |

## Settings

`OXRAIL_BROWSER_TRANSPORT` — `attach` (default) borrows a tab from your Chrome;
`owned` starts a separate browser with its own profile.

`OXRAIL_BROWSER_IDLE_MS` — idle time before the tab is released, 60 000 to 900 000.
The bundle sets 900 000 so a long page is not reaped between two calls.

## Requirements

The MCP server and the Chrome extension are inside the package: `runtime/mcp.mjs` and
`chrome-extension/`. Nothing outside the tarball is needed, and no build step runs on
install. The first call prints the one command that hands the extension to Chrome if
Chrome refused to take it automatically.
