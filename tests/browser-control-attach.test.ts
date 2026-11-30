/* Attach mode: choosing it, finding the person's running Chrome, and saying
 * clearly what to do when there is none. No Chrome is launched here.
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  ATTACH_HELP,
  browserModeFromEnv,
  defaultChromeUserDataDirs,
  discoverRunningChrome,
} from "../packages/browser-control/src/chrome.js";
import { CdpBrowserRoute } from "../packages/browser-control/src/route.js";

const directories: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) server.close();
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), "oxrail-attach-"));
  directories.push(directory);
  return directory;
}

async function listenOnFreePort(): Promise<number> {
  const server = createServer((socket) => socket.destroy());
  servers.push(server);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("expected a TCP address");
  }
  return address.port;
}

async function closedPort(): Promise<number> {
  const port = await listenOnFreePort();
  const server = servers.pop();
  await new Promise<void>((resolve) => {
    server?.close(() => resolve());
  });
  return port;
}

describe("browser mode", () => {
  it("defaults to attach", () => {
    expect(browserModeFromEnv({} as NodeJS.ProcessEnv)).toBe("attach");
    expect(
      browserModeFromEnv({ OXRAIL_BROWSER_MODE: "" } as NodeJS.ProcessEnv),
    ).toBe("attach");
    expect(
      browserModeFromEnv({ OXRAIL_BROWSER_MODE: "nope" } as NodeJS.ProcessEnv),
    ).toBe("attach");
  });

  it("switches to isolated only on request", () => {
    expect(
      browserModeFromEnv({
        OXRAIL_BROWSER_MODE: " Isolated ",
      } as NodeJS.ProcessEnv),
    ).toBe("isolated");
  });

  it("lets the Chrome profile directory be overridden", () => {
    expect(
      defaultChromeUserDataDirs({
        OXRAIL_CHROME_USER_DATA_DIR: "/tmp/somewhere",
      } as NodeJS.ProcessEnv),
    ).toEqual(["/tmp/somewhere"]);
  });
});

describe("discoverRunningChrome", () => {
  it("returns an explicit ws endpoint untouched", async () => {
    const found = await discoverRunningChrome({
      OXRAIL_BROWSER_CDP_URL: "ws://127.0.0.1:1/devtools/browser/abc",
    } as NodeJS.ProcessEnv);
    expect(found).toBe("ws://127.0.0.1:1/devtools/browser/abc");
  });

  it("reads the port file of the everyday profile when the port answers", async () => {
    const dir = await temporaryDirectory();
    const port = await listenOnFreePort();
    await writeFile(
      path.join(dir, "DevToolsActivePort"),
      `${port}\n/devtools/browser/xyz\n`,
    );
    const found = await discoverRunningChrome({
      OXRAIL_CHROME_USER_DATA_DIR: dir,
    } as NodeJS.ProcessEnv);
    expect(found).toBe(`ws://127.0.0.1:${port}/devtools/browser/xyz`);
  });

  it("returns null for an explicit endpoint nothing listens on", async () => {
    const port = await closedPort();
    const found = await discoverRunningChrome({
      OXRAIL_BROWSER_CDP_URL: `http://127.0.0.1:${port}`,
    } as NodeJS.ProcessEnv);
    expect(found).toBeNull();
  });
});

describe("attach without a reachable Chrome", () => {
  it("tells the person how to enable it and how to fall back to isolated", async () => {
    const port = await closedPort();
    const route = new CdpBrowserRoute({
      env: {
        ...process.env,
        OXRAIL_BROWSER_MODE: "attach",
        OXRAIL_BROWSER_CDP_URL: `http://127.0.0.1:${port}`,
      } as NodeJS.ProcessEnv,
    });
    const error = await route.open().then(
      () => null,
      (reason: unknown) => reason as Error,
    );
    expect(error).not.toBeNull();
    expect(error?.message).toBe(ATTACH_HELP);
    expect(error?.message).toContain("chrome://inspect/#remote-debugging");
    expect(error?.message).toContain("OXRAIL_BROWSER_MODE=isolated");
    expect((await route.state()).running).toBe(false);
  });
});
