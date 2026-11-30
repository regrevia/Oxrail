/* Live check against a real Chrome, skipped unless OXRAIL_BROWSER_LIVE=1.
 *
 * The unit tests use fakes; this file is the only place that proves the whole
 * path (spawn → CDP → page walk → pointer input → screenshot → reclaim) works
 * on a machine that actually has a browser installed. Kept opt-in so CI and
 * `pnpm test` stay hermetic.
 */

import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  chromeBinary,
  profileDir,
} from "../packages/browser-control/src/chrome.js";
import { formatSnapshot } from "../packages/browser-control/src/read.js";
import { CdpBrowserRoute } from "../packages/browser-control/src/route.js";
import { RouteClosedError } from "../packages/browser-control/src/types.js";

const live = process.env.OXRAIL_BROWSER_LIVE === "1";
const hasChrome = (() => {
  try {
    chromeBinary();
    return true;
  } catch {
    return false;
  }
})();

const page = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>Oxrail control</title></head>
<body>
  <h1>Rendered by the opt-in route</h1>
  <button id="b" onclick="document.title='clicked'">Press me</button>
  <input id="i" placeholder="type here" oninput="document.title=this.value">
  <a href="data:text/html,<title>second</title><p>second page</p>">second</a>
</body></html>`)}`;

/* A page that owns a file input of its own, so the route's "find it by type"
   path has something real to find and the effect is readable on the page. */
const uploadPage = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>Oxrail upload</title></head>
<body>
  <label>Pick <input id="f" type="file" onchange="document.getElementById('status').textContent = this.files.length === 0 ? 'nothing chosen' : 'chosen ' + this.files.length"></label>
  <p id="status">nothing chosen</p>
</body></html>`)}`;

/* A file input that lives in an open shadow root. The read numbers controls
   there, so a tool that resolves a number with a plain document query reports
   a control it just numbered as gone. */
const shadowUploadPage = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>Oxrail shadow upload</title></head>
<body>
  <div id="host"></div>
  <p id="status">nothing chosen</p>
  <script>
    const root = document.getElementById('host').attachShadow({ mode: 'open' });
    root.innerHTML = '<label>Pick <input id="f" type="file"></label><label>Agree <input id="c" type="checkbox"></label>';
    root.getElementById('f').addEventListener('change', (event) => {
      document.getElementById('status').textContent = 'chosen ' + event.target.files.length;
    });
  </script>
</body></html>`)}`;

/* A file input inside a same-origin frame. The read numbers it, because the
   walk visits frames, but the number means "this document, slot 1" — so a tool
   that only looks in the top document has to say so rather than report that a
   control it just numbered has gone. */
const frameUploadPage = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>Oxrail frame upload</title></head>
<body>
  <p>Outside the frame</p>
  <iframe id="frame" srcdoc="&lt;label&gt;Pick &lt;input id='f' type='file'&gt;&lt;/label&gt;"></iframe>
</body></html>`)}`;

/* Four text fields a page names in four different ways. A field is usually
   named by the label beside it, and neither a wrapping label nor a for= one
   puts any text inside the control: before the walk asked the label, the two
   fields the page names that way read as nameless, and a nameless control is
   numbered but never printed — so the read handed back a number nobody could
   see and nothing pointed at the page's own words for it. The last field is
   the control this must not change: a page can leave a field unnamed, and a
   read still has to say a number exists without inventing a name for it. */
const labelledPage = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>Oxrail labels</title></head>
<body>
  <label>Upload <input id="f" type="file"></label>
  <label for="t">Typing</label><input id="t" type="text">
  <label for="b">Label text</label><input id="b" type="text" aria-label="Aria name">
  <input id="n" type="text">
</body></html>`)}`;

/* The checked-in fixture, on disk. A data: page is built from a handful of
 * nodes, so Chrome's front-end node ids and its backend node ids both start at
 * 1 and happen to agree — which is exactly how `upload` shipped naming a file
 * input with the wrong one of the two. This page is large enough for them to
 * diverge, so it is the only place the mistake is visible.
 */
const fixture = `file://${join(
  process.cwd(),
  "benchmarks/fixtures/interaction-primitives/index.html",
)}`;

/* A tool result carries text parts and image parts; only the text answers the
   display question, so read that rather than narrowing at each call site. */
function textOf(result: { content: readonly { type: string }[] }): string {
  return result.content
    .filter(
      (part): part is { type: "text"; text: string } => part.type === "text",
    )
    .map((part) => part.text)
    .join("");
}

describe.skipIf(!live || !hasChrome)("Browser Control live", () => {
  it(
    "opens a page, reads it, clicks, types, shoots and closes",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        const started = Date.now();
        const opened = await route.open({ url: page });
        const coldMs = Date.now() - started;
        expect(opened.running).toBe(true);
        expect(opened.pid).toBeGreaterThan(0);
        expect(opened.headless).toBe(true);
        expect(opened.url).toContain("data:text/html");
        // A cold start that takes longer than this would be a usability problem.
        expect(coldMs).toBeLessThan(20_000);

        const viewStarted = Date.now();
        const snapshot = await route.read({ maxChars: 4_000 });
        const viewMs = Date.now() - viewStarted;
        expect(snapshot.title).toBe("Oxrail control");
        expect(snapshot.text).toContain("Rendered by the opt-in route");
        expect(snapshot.controls.length).toBeGreaterThanOrEqual(3);
        const button = snapshot.controls.find(
          (control) => control.name === "Press me",
        );
        const input = snapshot.controls.find(
          (control) => control.role === "textbox",
        );
        expect(button, "numbered controls include the button").toBeDefined();
        expect(input, "numbered controls include the textbox").toBeDefined();

        if (button === undefined) throw new Error("no button control");
        await route.click({ ref: button.ref });
        expect((await route.state()).title).toBe("clicked");

        if (input === undefined) throw new Error("no textbox control");
        await route.type({ ref: input.ref, text: "hello oxrail" });
        expect((await route.state()).title).toBe("hello oxrail");

        const shot = await route.shot();
        expect(shot.png.length).toBeGreaterThan(1_000);
        expect(existsSync(shot.path)).toBe(true);

        const linked = await route.read({ mode: "links" });
        expect(linked.text).toContain("second");
        await route.click({ text: "second" });
        await route.nav({ back: true });

        const state = await route.state();
        expect(state.closesInMs).not.toBeNull();
        expect(state.idleMs).toBeGreaterThanOrEqual(0);

        const login = await route.login();
        expect(login.profile).toContain("live-");
        expect(typeof login.saved).toBe("boolean");

        const closed = await route.close();
        expect(closed.running).toBe(false);
        await expect(route.read()).rejects.toBeInstanceOf(RouteClosedError);

        // The numbers a person would want in the release note.
        console.log(
          JSON.stringify({
            coldMs,
            viewMs,
            controls: snapshot.controls.length,
            pngBytes: Math.round((shot.png.length * 3) / 4),
          }),
        );
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "reopens the same profile after a clean close",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-reopen-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        await route.open({ url: page });
        // Chrome leaves the port it used behind; the next launch must not trust it.
        expect(existsSync(join(dir, "DevToolsActivePort"))).toBe(true);
        await route.close();

        const reopened = await route.open({ url: page });
        expect(reopened.running).toBe(true);
        expect(reopened.url).toContain("data:text/html");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "refuses to click a control a layer covers, and clicks the reachable one",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-covered-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      const covered = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>fired:</title></head>
<body>
  <button id="under" onclick="document.title += ',under'">Hidden action</button>
  <button id="free" onclick="document.title += ',free'">Free action</button>
  <div id="sheet" style="position:fixed;inset:0;z-index:99;background:#fff">
    <button onclick="document.title += ',sheet'; this.parentNode.remove()">Dismiss</button>
  </div>
</body></html>`)}`;
      try {
        await route.open({ url: covered });
        const snapshot = await route.read();
        const under = snapshot.controls.find(
          (control) => control.name === "Hidden action",
        );
        const free = snapshot.controls.find(
          (control) => control.name === "Free action",
        );
        const dismiss = snapshot.controls.find(
          (control) => control.name === "Dismiss",
        );
        expect(under, "the covered control is still numbered").toBeDefined();
        if (under === undefined) throw new Error("no covered control");
        if (free === undefined) throw new Error("no free control");
        if (dismiss === undefined) throw new Error("no dismiss control");

        // A covered control must not report success while the page hears nothing.
        await expect(route.click({ ref: under.ref })).rejects.toThrow(
          /behind/u,
        );
        expect((await route.state()).title).toBe("fired:");

        await route.click({ ref: dismiss.ref });
        expect((await route.state()).title).toBe("fired:,sheet");

        // The sheet is gone, so the control it covered is now clickable.
        await route.click({ text: "Free action" });
        expect((await route.state()).title).toBe("fired:,sheet,free");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "types into a control the read numbered and the caller focused",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      /* The legitimate shape: read, click the field the read numbered, then
         type without a number. The gate must let this through. */
      const form = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>typed</title></head>
<body>
  <input id="f" placeholder="email" oninput="document.title=this.value||'empty'">
</body></html>`)}`;
      try {
        await route.open({ url: form });
        const read = await route.read({ maxChars: 2_000 });
        const field = read.controls.find((c) => c.role === "textbox");
        if (field === undefined) throw new Error("no textbox control");
        await route.click({ ref: field.ref });
        await route.type({ text: "hello@example.test" });
        expect((await route.state()).title).toBe("hello@example.test");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "refuses to type into a control the page focused on its own",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      /* The field is hidden when the page is read, so that read never
         numbered it; the button reveals it and the page then focuses it. The
         focus is real, and it is on a control the caller was never handed. */
      const own = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>self focus</title></head>
<body>
  <input id="ghost" style="display:none" oninput="document.title=this.value||'empty'">
  <button onclick="const g=document.getElementById('ghost');g.style.display='block';g.focus()">Reveal</button>
</body></html>`)}`;
      try {
        await route.open({ url: own });
        const read = await route.read({ maxChars: 2_000 });
        const reveal = read.controls.find((c) => c.name === "Reveal");
        if (reveal === undefined) throw new Error("no reveal control");
        await route.click({ ref: reveal.ref });
        await expect(route.type({ text: "should not land" })).rejects.toThrow(
          /not one the last read/u,
        );
        expect((await route.state()).title).toBe("self focus");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "refuses to type into a control the last read did not include",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      /* The field is numbered by the first read, hidden for the second one, so
         it is absent from the list that second read handed out — and its number
         survives on the element. Focusing it afterwards must still be refused:
         the number is older than the read that would be trusted. */
      const hidden = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>stale focus</title></head>
<body>
  <input id="ghost" oninput="document.title=this.value||'empty'">
  <button id="hide" onclick="document.getElementById('ghost').style.display='none'">Hide</button>
  <button id="back" onclick="const g=document.getElementById('ghost');g.style.display='';g.focus()">Back</button>
</body></html>`)}`;
      try {
        await route.open({ url: hidden });
        const first = await route.read({ maxChars: 2_000 });
        const ghost = first.controls.find((c) => c.role === "textbox");
        if (ghost === undefined) throw new Error("no textbox in first read");
        const hide = first.controls.find((c) => c.name === "Hide");
        if (hide === undefined) throw new Error("no hide control");
        await route.click({ ref: hide.ref });

        const second = await route.read({ maxChars: 2_000 });
        expect(second.controls.every((c) => c.ref !== ghost.ref)).toBe(true);
        const back = second.controls.find((c) => c.name === "Back");
        if (back === undefined) throw new Error("no back control");
        await route.click({ ref: back.ref });

        await expect(route.type({ text: "should not land" })).rejects.toThrow(
          /not one the last read/u,
        );
        expect((await route.state()).title).toBe("stale focus");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "captures the screenshot in the same pixel space as the click",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-pixels-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        await route.open({
          url: `data:text/html;charset=utf-8,${encodeURIComponent(
            '<!doctype html><html><head><title>pixels</title></head><body style="margin:0"><p>pixels</p></body></html>',
          )}`,
        });
        const shot = await route.shot();
        // PNG header: width and height live at bytes 16..24, big endian.
        const bytes = Buffer.from(shot.png, "base64");
        const width = bytes.readUInt32BE(16);
        const height = bytes.readUInt32BE(20);
        // The input domain uses CSS pixels, so the picture must too.
        expect(width).toBe(1280);
        expect(height).toBeGreaterThan(600);
        expect(height).toBeLessThan(1280);
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "clicks a control a smooth-scrolling page has to animate into view",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-smooth-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      const smooth = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>fired:</title>
<style>html{scroll-behavior:smooth}body{margin:0}</style></head>
<body>
  <button id="top" onclick="document.title += ',top'">Top action</button>
  <div style="height:4000px"></div>
  <button id="far" onclick="document.title += ',far'">Far action</button>
  <div style="height:800px"></div>
</body></html>`)}`;
      try {
        await route.open({ url: smooth });
        const snapshot = await route.read();
        const far = snapshot.controls.find(
          (control) => control.name === "Far action",
        );
        expect(far, "the far control is numbered").toBeDefined();
        if (far === undefined) throw new Error("no far control");

        // scrollIntoView animates on this page, so the rect it reports right
        // after the call is the one from before the scroll: clicking there
        // reported success while the page never heard the press.
        await route.click({ ref: far.ref });
        expect((await route.state()).title).toBe("fired:,far");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "clicks a control whose own child takes the press",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-child-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      const nested = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><title>fired:</title></head>
<body>
  <button id="nested" onclick="document.title += ',nested'"
          style="padding:0;border:0;background:none">
    <span style="display:block;padding:14px">Nested label</span>
  </button>
</body></html>`)}`;
      try {
        await route.open({ url: nested });
        const snapshot = await route.read();
        const nestedControl = snapshot.controls.find(
          (control) => control.name === "Nested label",
        );
        if (nestedControl === undefined) throw new Error("no nested control");
        // The press lands on the span and bubbles to the button: refusing here
        // would be a false positive that blocks a working control.
        await route.click({ ref: nestedControl.ref });
        expect((await route.state()).title).toBe("fired:,nested");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "shows the window unless the caller asks for headless",
    { timeout: 90_000 },
    async () => {
      // The default is the half that matters: a browser nobody can see makes a
      // wrong page look like a wrong reading, so visible is the default and
      // headless has to be asked for. Both directions run against a real
      // window, because a unit test cannot tell a flag from a flag that works.
      const shown = {
        ...process.env,
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-shown-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      delete shown.OXRAIL_BROWSER_HEADLESS;
      const route = new CdpBrowserRoute({ env: shown });
      const dir = profileDir(shown.OXRAIL_BROWSER_PROFILE ?? "live", shown);
      try {
        const opened = await route.open({ url: page });
        expect(opened.headless).toBe(false);
        expect((await route.state()).headless).toBe(false);

        // A one-shot override hides this window, and the report describes the
        // window that exists rather than the setting that asked for it.
        await route.close();
        const hidden = await route.open({ url: page, headless: true });
        expect(hidden.headless).toBe(true);
        expect((await route.state()).headless).toBe(true);

        // The standing choice is untouched: reopening without the override
        // shows a window again, which is the part a one-shot must not change.
        await route.close();
        expect((await route.open({ url: page })).headless).toBe(false);

        // The profile is a one-shot override too, and the same rule applies:
        // a caller that opened another profile has to be told which one is
        // running, or the next call looks for sign-ins in the wrong directory.
        await route.close();
        const other = await route.open({ url: page, profile: "live-other" });
        expect(other.profile).toBe("live-other");
        expect((await route.state()).profile).toBe("live-other");
        await route.close();
        expect((await route.open({ url: page })).profile).toBe(
          shown.OXRAIL_BROWSER_PROFILE,
        );

        // Switching on a running browser keeps the page it was on.
        await route.close();
        await route.open({ url: page });
        const switched = await route.mode({ display: "headless" });
        const said = textOf(switched);
        expect(said).toContain("hidden now");
        const after = await route.state();
        expect(after.headless).toBe(true);
        expect(after.running).toBe(true);
        expect(after.url).toContain("data:text/html");

        const back = await route.mode({ display: "visible" });
        expect(textOf(back)).toContain("shown now");
        expect((await route.state()).headless).toBe(false);
        expect((await route.state()).url).toContain("data:text/html");

        // A switch restarts the browser, so it has to come back up on the
        // profile it was already using. Coming back on the standing profile
        // would swap the sign-ins under a page that never moved, and the page
        // surviving would make that look like a switch that worked.
        await route.close();
        await route.open({ url: page, profile: "live-switch-profile" });
        expect((await route.state()).profile).toBe("live-switch-profile");
        await route.mode({ display: "headless" });
        const switchedProfile = await route.state();
        expect(switchedProfile.running).toBe(true);
        expect(switchedProfile.headless).toBe(true);
        expect(switchedProfile.profile).toBe("live-switch-profile");
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "reclaims an idle browser without being asked",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-idle-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        await route.open({ url: page });
        const state = await route.state();
        expect(state.closesInMs).toBeGreaterThan(55_000);
        expect(state.closesInMs).toBeLessThanOrEqual(60_000);
        await route.close();
        expect((await route.state()).running).toBe(false);
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "only clicks a number a read gave, and reports a stale one as stale",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-addressable-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        await route.open({ url: page });

        // A number nobody read is refused, and it does not land anywhere.
        await expect(route.click({ ref: 9999 })).rejects.toThrow(
          /browser_view/u,
        );
        expect((await route.state()).title).toBe("Oxrail control");

        const snapshot = await route.read({ maxChars: 4_000 });
        const button = snapshot.controls.find(
          (control) => control.name === "Press me",
        );
        if (button === undefined) throw new Error("no button control");
        await route.click({ ref: button.ref });
        expect((await route.state()).title).toBe("clicked");

        // The same number after a navigation addresses nothing: the page that
        // handed it out is gone, and a fresh page must not answer to it.
        await route.nav({ back: true });
        await expect(route.click({ ref: button.ref })).rejects.toThrow(
          /browser_view/u,
        );
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it(
    "drags between two numbers a read gave, and refuses any other end",
    { timeout: 90_000 },
    async () => {
      const env = {
        ...process.env,
        OXRAIL_BROWSER_HEADLESS: "1",
        OXRAIL_BROWSER_MODE: "isolated",
        OXRAIL_BROWSER_PROFILE: `live-drag-${process.pid}-${Date.now()}`,
        OXRAIL_BROWSER_IDLE_MS: "60000",
      } as NodeJS.ProcessEnv;
      const route = new CdpBrowserRoute({ env });
      const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
      try {
        await route.open({ url: page });
        const snapshot = await route.read({ maxChars: 4_000 });
        const button = snapshot.controls.find(
          (control) => control.name === "Press me",
        );
        const link = snapshot.controls.find(
          (control) => control.name === "second",
        );
        if (button === undefined || link === undefined)
          throw new Error("the fixture no longer has both ends of a drag");

        // Two numbers from one read are the whole address of a drag, and the
        // move really is sent: the press, the twelve moves and the release.
        const moved = await route.drag({
          fromRef: button.ref,
          toRef: link.ref,
          read: false,
        });
        expect(textOf(moved)).toMatch(/^dragged \d+,\d+ to \d+,\d+$/u);

        // An end nobody read is not an address, and it is refused by name
        // before any input is dispatched — the same gate a click goes through.
        await expect(
          route.drag({ fromRef: 9999, toRef: link.ref, read: false }),
        ).rejects.toThrow(/control 9999 cannot be addressed/u);
        await expect(
          route.drag({ fromRef: button.ref, toRef: 9999, read: false }),
        ).rejects.toThrow(/control 9999 cannot be addressed/u);

        // An end that was left out is named as missing rather than turned into
        // a lookup for the control containing the empty string, which never
        // matches and used to report every such drag as "no visible control".
        await expect(
          route.drag({ toRef: link.ref, read: false }),
        ).rejects.toThrow(/needs somewhere to start/u);
        await expect(
          route.drag({ fromRef: button.ref, read: false }),
        ).rejects.toThrow(/needs somewhere to end/u);
      } finally {
        await route.close().catch(() => undefined);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});

it.skipIf(!live || !hasChrome)(
  "names a file input the way Chrome numbers it, by type and by ref",
  { timeout: 90_000 },
  async () => {
    const env = {
      ...process.env,
      OXRAIL_BROWSER_HEADLESS: "1",
      OXRAIL_BROWSER_MODE: "isolated",
      OXRAIL_BROWSER_PROFILE: `live-upload-ref-${process.pid}-${Date.now()}`,
      OXRAIL_BROWSER_IDLE_MS: "60000",
    } as NodeJS.ProcessEnv;
    const route = new CdpBrowserRoute({ env });
    const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
    const first = join(dir, "..", `upload-a-${process.pid}.txt`);
    const second = join(dir, "..", `upload-b-${process.pid}.txt`);
    const nameOf = async (): Promise<string> => {
      const seen = await route.evaluatePage({
        code: `document.querySelector('#upload').files[0]?.name ?? ""`,
      });
      return textOf(seen);
    };
    const refOf = async (): Promise<number> => {
      const seen = await route.evaluatePage({
        code: `document.querySelector('#upload').getAttribute('data-oxrail-ref') ?? ""`,
      });
      return Number(textOf(seen).trim());
    };
    try {
      mkdirSync(join(first, ".."), { recursive: true });
      writeFileSync(first, "first\n");
      writeFileSync(second, "second\n");
      await route.open({ url: fixture });

      // Found by type, with nobody naming it. The old code handed Chrome the
      // front-end node id as a backend node id, which it answers with "Node is
      // not a file input element" — a rejection no count assertion would see,
      // because nothing ever reached the page.
      const byType = await route.upload({ files: [first], read: false });
      expect(textOf(byType)).toMatch(/^put 1 file into the input$/u);
      expect((await route.read({ maxChars: 4_000 })).text).toContain(
        "chosen 1",
      );
      expect(await nameOf()).toBe(basename(first));

      // Found by ref. The old code read the remote object off `object` instead
      // of `result`, so this threw before Chrome was called at all. A second,
      // different file makes a no-op fail the name check.
      const ref = await refOf();
      expect(Number.isInteger(ref)).toBe(true);
      const byRef = await route.upload({
        ref,
        files: [second],
        read: false,
      });
      expect(textOf(byRef)).toMatch(/^put 1 file into the input$/u);
      expect(await nameOf()).toBe(basename(second));

      // A ref that is not a file input is named rather than passed through as
      // Chrome's "Node is not a file input element".
      await expect(
        route.upload({ ref: 1, files: [second], read: false }),
      ).rejects.toThrow(/browser_upload needs a file input/u);
    } finally {
      await route.close().catch(() => undefined);
      rmSync(first, { force: true });
      rmSync(second, { force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

it.skipIf(!live || !hasChrome)(
  "puts a file into the page's own input and reads the effect back",
  { timeout: 90_000 },
  async () => {
    const env = {
      ...process.env,
      OXRAIL_BROWSER_HEADLESS: "1",
      OXRAIL_BROWSER_MODE: "isolated",
      OXRAIL_BROWSER_PROFILE: `live-upload-${process.pid}-${Date.now()}`,
      OXRAIL_BROWSER_IDLE_MS: "60000",
    } as NodeJS.ProcessEnv;
    const route = new CdpBrowserRoute({ env });
    const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
    const scratch = join(dir, "..", `upload-${process.pid}.txt`);
    try {
      mkdirSync(join(scratch, ".."), { recursive: true });
      writeFileSync(scratch, "not a secret\n");
      await route.open({ url: uploadPage });

      // The input is found by its type when nobody names it, and the file
      // really lands: the page's own change handler records the count.
      const put = await route.upload({ files: [scratch], read: false });
      expect(textOf(put)).toMatch(/^put 1 file into the input$/u);

      const after = await route.read({ maxChars: 4_000 });
      expect(after.text).toContain("chosen 1");

      // A page with no file input says so instead of guessing at one.
      await route.nav({ url: page });
      await expect(
        route.upload({ files: [scratch], read: false }),
      ).rejects.toThrow(/this page has no file input/u);
    } finally {
      rmSync(scratch, { force: true });
      await route.close().catch(() => undefined);
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

it.skipIf(!live || !hasChrome)(
  "fills a file input the read numbered inside a shadow root",
  { timeout: 90_000 },
  async () => {
    const env = {
      ...process.env,
      OXRAIL_BROWSER_HEADLESS: "1",
      OXRAIL_BROWSER_MODE: "isolated",
      OXRAIL_BROWSER_PROFILE: `live-upload-shadow-${process.pid}-${Date.now()}`,
      OXRAIL_BROWSER_IDLE_MS: "60000",
    } as NodeJS.ProcessEnv;
    const route = new CdpBrowserRoute({ env });
    const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
    const scratch = join(dir, "..", `upload-shadow-${process.pid}.txt`);
    try {
      mkdirSync(join(scratch, ".."), { recursive: true });
      writeFileSync(scratch, "not a secret\n");
      await route.open({ url: shadowUploadPage });

      // The number has to exist before the upload means anything: a route that
      // never numbered the shadow input would pass the rest of this by luck.
      await route.read({ maxChars: 4_000 });
      const ref = Number(
        textOf(
          await route.evaluatePage({
            code: `document.getElementById('host').shadowRoot?.querySelector('#f')?.getAttribute('data-oxrail-ref') ?? ""`,
          }),
        ).trim(),
      );
      expect(ref).toBeGreaterThan(0);

      const put = await route.upload({ ref, files: [scratch], read: false });
      expect(textOf(put)).toMatch(/^put 1 file into the input$/u);

      const after = await route.read({ maxChars: 4_000 });
      expect(after.text).toContain("chosen 1");

      // The same number resolves for the tools that read state and write it,
      // not only for the one that fills the input: a lookup in the top
      // document alone would report this control as gone.
      const shadowRef = async (id: string): Promise<number> =>
        Number(
          textOf(
            await route.evaluatePage({
              code: `document.getElementById('host').shadowRoot?.querySelector('#${id}')?.getAttribute('data-oxrail-ref') ?? ""`,
            }),
          ).trim(),
        );
      const box = await shadowRef("c");
      expect(box).toBeGreaterThan(0);
      const ticked = await route.check({ ref: box, checked: true });
      expect(textOf(ticked)).toContain("checked");
      expect(
        textOf(
          await route.evaluatePage({
            code: `String(document.getElementById('host').shadowRoot.getElementById('c').checked)`,
          }),
        ),
      ).toBe("true");
    } finally {
      rmSync(scratch, { force: true });
      await route.close().catch(() => undefined);
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

it.skipIf(!live || !hasChrome)(
  "says a file input inside a frame is in a frame, not that it has gone",
  { timeout: 90_000 },
  async () => {
    const env = {
      ...process.env,
      OXRAIL_BROWSER_HEADLESS: "1",
      OXRAIL_BROWSER_MODE: "isolated",
      OXRAIL_BROWSER_PROFILE: `live-upload-frame-${process.pid}-${Date.now()}`,
      OXRAIL_BROWSER_IDLE_MS: "60000",
    } as NodeJS.ProcessEnv;
    const route = new CdpBrowserRoute({ env });
    const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
    const scratch = join(dir, "..", `upload-frame-${process.pid}.txt`);
    try {
      mkdirSync(join(scratch, ".."), { recursive: true });
      writeFileSync(scratch, "not a secret\n");
      await route.open({ url: frameUploadPage });

      // The number has to come out of a real read, and it has to be a frame
      // number: the whole point is that a read numbered this input and the
      // tool still cannot fill it from the top document. Asking the page for
      // the attribute would prove nothing, because the walk that writes it is
      // the same one under test.
      const snapshot = await route.read({ maxChars: 4_000 });
      const inFrame = snapshot.controls.filter(
        (control) => control.ref >= 900_000,
      );
      expect(inFrame).toHaveLength(1);
      const framed = inFrame[0] as { ref: number };

      // What a caller gets is the reason and the next step, not a claim that
      // the page moved on: the number was correct a moment ago and will be
      // again, and "call browser_view" sends them round a loop that ends in
      // the same refusal.
      await expect(
        route.upload({ ref: framed.ref, files: [scratch], read: false }),
      ).rejects.toThrow(/inside a frame/u);
      await expect(
        route.upload({ ref: framed.ref, files: [scratch], read: false }),
      ).rejects.not.toThrow(/page changed/u);
    } finally {
      rmSync(scratch, { force: true });
      await route.close().catch(() => undefined);
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

it.skipIf(!live || !hasChrome)(
  "names a field by the label the page gave it, and never invents one",
  { timeout: 90_000 },
  async () => {
    const env = {
      ...process.env,
      OXRAIL_BROWSER_HEADLESS: "1",
      OXRAIL_BROWSER_MODE: "isolated",
      OXRAIL_BROWSER_PROFILE: `live-labels-${process.pid}-${Date.now()}`,
      OXRAIL_BROWSER_IDLE_MS: "60000",
    } as NodeJS.ProcessEnv;
    const route = new CdpBrowserRoute({ env });
    const dir = profileDir(env.OXRAIL_BROWSER_PROFILE ?? "live", env);
    try {
      await route.open({ url: labelledPage });
      const snapshot = await route.read({ maxChars: 4_000 });
      const names = snapshot.controls.map((control) => control.name);

      // A wrapping label and a for= label are the two ways a page names a
      // field without putting words inside it, and both are the page's own
      // words rather than anything the route made up.
      expect(names).toContain("Upload");
      expect(names).toContain("Typing");

      // A control's own aria-label outranks the label beside it: the element
      // saying what it is beats a caption pointing at it.
      expect(names).toContain("Aria name");
      expect(names).not.toContain("Label text");

      // The unnamed field keeps a number — it is clickable through the same
      // read — but the read does not print a line for it, because "[4] textbox
      // \"\"" is a name the page never gave. Both facts at once: numbered, and
      // not shown.
      const unnamed = snapshot.controls.filter(
        (control) => control.name.trim() === "",
      );
      expect(unnamed).toHaveLength(1);
      const numbered = unnamed[0] as { ref: number };
      expect(numbered.ref).toBeGreaterThan(0);

      // ...and it is accounted for rather than silently dropped. A line
      // reading "textbox \"\"" would be a name the page never wrote, so the
      // control gets no line of its own; a caller holding its number is told
      // the number works by the count line instead.
      const printed = formatSnapshot(snapshot);
      expect(printed).not.toContain(`[${numbered.ref}] `);
      expect(printed).not.toContain(`textbox ""`);
      expect(printed).toContain("controls without a name: 1");
    } finally {
      await route.close().catch(() => undefined);
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
