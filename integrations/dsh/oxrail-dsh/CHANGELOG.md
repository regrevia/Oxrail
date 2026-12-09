# Changelog

## 0.2.2

- 描述的包元数据补上实际工具数：`package.json` 的 description 从「Eleven」改成「Forty」，与 README 和工具表一致

## 0.2.1

- README 的工具数从「Eleven」改成实际的四十个，工具表按真实清单补齐
- `docs/DETAIL.md` 曾被截成一行图片，重写为当前行为；补 `docs/DETAIL.zh.md`
- 设置段改名成运行时真正读的两个变量：`OXRAIL_BROWSER_TRANSPORT`、`OXRAIL_BROWSER_IDLE_MS`

## 0.2.0

- The package now carries its own runtime: `runtime/mcp.mjs` and `chrome-extension/`
  are vendored from the Oxrail build, so `dsh plugin add oxrail-dsh` works on a machine
  with no Oxrail checkout. 0.1.0 located `dist/browser-control/mcp.mjs` by walking up
  from the linked package, which only resolved inside the repo — from npm it threw at
  startup.
- `cordis.patch.yml` resolves the packaged runtime first, then the checkout, and only
  then fails. Both layouts were exercised from an unpacked tarball: `initialize` and
  `tools/list` answered with fifteen tools.
- The first screen of both READMEs is now the one line that installs it, above the
  explanation.
- `repository`, `homepage`, `bugs` and `author` point at `regrevia/Oxrail`, where the
  source actually is; 0.1.0 pointed at an `oxrail/oxrail` that does not exist.
- Added `keywords` so the npm search page and the plugin directories can find it.

## 0.1.0

- First publishable shape: `oxrail-dsh` on npm, displayed as **Oxrail-dsh** in the DSH
  plugin market, with locale titles, an icon, a detail document and a license so the
  market can render it as a bundle rather than an unlabelled entry.
- `attach` is the default: the tools ask the person's own Chrome for a tab through the
  Oxrail extension, in a visible `Oxrail` tab group, instead of starting a separate
  browser. `OXRAIL_BROWSER_TRANSPORT=owned` keeps the isolated browser available.
- No transport is pinned in `cordis.patch.yml` any more; the previous `owned` pin was
  there because an unconfigured host had no extension to attach to.
- The idle window is raised to fifteen minutes so a long page does not get reaped
  between two calls.
- Each locale declares only its own detail document: English and Japanese ship one,
  the rest declare none and inherit through the host's language chain. Previously all
  eight pointed at the English file, so a Chinese reader saw an English page with an
  English caption.
- The extension is installed without a click on the machines where that is possible:
  the server writes Chrome's `External Extensions` entry and serves the archive itself,
  and only prints the command to write that entry when the profile refuses the write.
- The icon is 512 px and 83 KiB. The 1254 px original was 385 370 bytes, over the host's
  256 KiB limit, so the market replaced the whole listing with
  `包元信息错误：… icon exceeds 256 KiB`; `scripts/validate-bundle.mjs` now applies every rule
  the host's icon reader applies — declared, relative, inside the package, one of four
  media types, a regular file, at most 256 KiB — instead of letting a running host be the
  first to notice.
- The message a call gets with no extension connected now says what to do rather than
  what to install, and names the handover line by the words it starts with:
  `hand the extension over with the line that reads browser-control: the card reads
<id>, then restart Chrome`. The previous wording asked for a token to be pasted, which
  stopped being true once the bridge began seeding that token itself; "the line this
  bridge printed" then stopped being enough, because the start prints several.
- A bridge restarted against a token the extension does not hold is the one failure with
  no value to type: the token is generated, not chosen. The extension's own page now
  reports it and offers **Reset**, which forgets the stored port and token and dials
  again, so recovery is a button rather than an instruction to find a secret. The button
  appears only in that state; `tests/browser-control-options.test.ts` loads `options.js`
  against a stand-in DOM and pins all three sides of it — shown on rejection, hidden when
  connected, and gone with the pair cleared after the press.
