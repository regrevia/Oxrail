/* Attach mode: choosing it, finding the person's running Chrome, and saying
 * clearly what to do when there is none. No Chrome is launched here.
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { acceptKey, encodeFrame } from "../packages/browser-control/src/ws.js";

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

/* A stand-in for the person's Chrome: three tabs of their own, and the CDP
 * methods the route uses to open, list, switch and close tabs. */
interface FakeTab {
  targetId: string;
  type: string;
  url: string;
  title: string;
  openerId?: string;
}

interface FakeChrome {
  readonly url: string;
  readonly tabs: FakeTab[];
  readonly closed: string[];
}

function readClientText(
  buffer: Buffer,
): { text: string; opcode: number; rest: Buffer } | null {
  if (buffer.length < 2) return null;
  const second = buffer.readUInt8(1);
  const masked = (second & 0x80) !== 0;
  let length = second & 0x7f;
  let offset = 2;
  if (length === 126) {
    if (buffer.length < 4) return null;
    length = buffer.readUInt16BE(2);
    offset = 4;
  } else if (length === 127) {
    return null;
  }
  const maskBytes = masked ? 4 : 0;
  if (buffer.length < offset + maskBytes + length) return null;
  const key = buffer.subarray(offset, offset + maskBytes);
  offset += maskBytes;
  const payload = Buffer.from(buffer.subarray(offset, offset + length));
  if (masked) {
    for (let index = 0; index < payload.length; index += 1) {
      payload.writeUInt8(
        payload.readUInt8(index) ^ key.readUInt8(index % key.length),
        index,
      );
    }
  }
  return {
    text: payload.toString("utf8"),
    opcode: buffer.readUInt8(0) & 0x0f,
    rest: buffer.subarray(offset + length),
  };
}

async function fakeChrome(): Promise<FakeChrome> {
  const tabs: FakeTab[] = [
    {
      targetId: "mine-1",
      type: "page",
      url: "https://bank.example/",
      title: "Bank",
    },
    {
      targetId: "mine-2",
      type: "page",
      url: "https://mail.example/",
      title: "Mail",
    },
    {
      targetId: "mine-3",
      type: "page",
      url: "https://docs.example/",
      title: "Docs",
    },
  ];
  const closed: string[] = [];
  let created = 0;
  const sockets: Socket[] = [];
  const server = createServer((socket) => {
    sockets.push(socket);
    let buffered: Buffer = Buffer.alloc(0);
    let upgraded = false;
    const reply = (id: number, result: unknown): void => {
      socket.write(
        encodeFrame(
          1,
          Buffer.from(JSON.stringify({ id, result }), "utf8"),
          false,
        ),
      );
    };
    socket.on("data", (chunk: Buffer) => {
      buffered = Buffer.concat([buffered, chunk]);
      if (!upgraded) {
        const end = buffered.indexOf("\r\n\r\n");
        if (end < 0) return;
        const head = buffered.subarray(0, end).toString("latin1");
        const key = /sec-websocket-key:\s*(\S+)/i.exec(head)?.[1];
        if (key === undefined) {
          socket.destroy();
          return;
        }
        buffered = buffered.subarray(end + 4);
        upgraded = true;
        socket.write(
          [
            "HTTP/1.1 101 Switching Protocols",
            "Upgrade: websocket",
            "Connection: Upgrade",
            `Sec-WebSocket-Accept: ${acceptKey(key)}`,
            "",
            "",
          ].join("\r\n"),
        );
      }
      for (;;) {
        const parsed = readClientText(buffered);
        if (parsed === null) break;
        buffered = parsed.rest;
        // Only text frames carry requests; a close or ping frame does not.
        if (parsed.opcode !== 1) continue;
        const request = JSON.parse(parsed.text) as {
          id: number;
          method: string;
          params?: { targetId?: string; url?: string };
        };
        switch (request.method) {
          case "Target.createTarget": {
            created += 1;
            const tab: FakeTab = {
              targetId: `owned-${created}`,
              type: "page",
              url: request.params?.url ?? "about:blank",
              title: "",
            };
            tabs.push(tab);
            reply(request.id, { targetId: tab.targetId });
            break;
          }
          case "Target.getTargets":
            reply(request.id, { targetInfos: tabs });
            break;
          case "Target.attachToTarget":
            reply(request.id, {
              sessionId: `session-${request.params?.targetId}`,
            });
            break;
          case "Target.closeTarget": {
            const index = tabs.findIndex(
              (tab) => tab.targetId === request.params?.targetId,
            );
            if (index >= 0) tabs.splice(index, 1);
            closed.push(request.params?.targetId ?? "");
            reply(request.id, { success: index >= 0 });
            break;
          }
          default:
            reply(request.id, {});
        }
      }
    });
  });
  servers.push(server);
  const port = await new Promise<number>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(
        typeof address === "object" && address !== null ? address.port : 0,
      );
    });
  });
  return {
    url: `ws://127.0.0.1:${port}/devtools/browser/fake`,
    tabs,
    closed,
  };
}

function attachedRoute(url: string): CdpBrowserRoute {
  return new CdpBrowserRoute({
    env: {
      ...process.env,
      OXRAIL_BROWSER_MODE: "attach",
      OXRAIL_BROWSER_CDP_URL: url,
    } as NodeJS.ProcessEnv,
  });
}

function textOf(result: {
  readonly content: ReadonlyArray<{
    readonly type: string;
    readonly text?: string;
  }>;
}): string {
  return result.content.map((part) => part.text ?? "").join("\n");
}

describe("attach mode keeps the person's own tabs out of reach", () => {
  it("lists only the tab the route opened", async () => {
    const chrome = await fakeChrome();
    const route = attachedRoute(chrome.url);
    await route.open();
    const listing = textOf(await route.tabs({ action: "list" }));
    expect(listing).not.toContain("Bank");
    expect(listing).not.toContain("Mail");
    expect(listing).not.toContain("Docs");
    expect(listing.split("\n")).toHaveLength(1);
    expect(listing).toContain("(this one)");
    await route.close();
  });

  it("refuses to switch to or close a tab the person opened", async () => {
    const chrome = await fakeChrome();
    const route = attachedRoute(chrome.url);
    await route.open();
    // Index 1 does not exist in the scoped list, so the person's tabs at the
    // front of Chrome's own order cannot be reached by position.
    await expect(route.tabs({ action: "switch", index: 1 })).rejects.toThrow(
      /1 page; 1 is not one of them/,
    );
    await expect(route.tabs({ action: "close", index: 1 })).rejects.toThrow(
      /is not one of them/,
    );
    expect(chrome.closed).toEqual([]);
    expect(chrome.tabs.map((tab) => tab.targetId)).toEqual(
      expect.arrayContaining(["mine-1", "mine-2", "mine-3"]),
    );
    await route.close();
  });

  it("includes a window the route's own tab opened", async () => {
    const chrome = await fakeChrome();
    const route = attachedRoute(chrome.url);
    await route.open();
    chrome.tabs.push({
      targetId: "popup-1",
      type: "page",
      url: "https://login.example/",
      title: "Sign in",
      openerId: "owned-1",
    });
    const listing = textOf(await route.tabs({ action: "list" }));
    expect(listing).toContain("Sign in");
    expect(listing).not.toContain("Bank");
    await route.close();
  });

  it("queues close behind an in-flight open", async () => {
    const chrome = await fakeChrome();
    const route = attachedRoute(chrome.url);
    const opened = route.open();
    const closed = route.close();
    expect((await opened).running).toBe(true);
    expect((await closed).running).toBe(false);
    expect(chrome.closed).toEqual(["owned-1"]);
  });

  it("closes only its own tabs when it is done", async () => {
    const chrome = await fakeChrome();
    const route = attachedRoute(chrome.url);
    await route.open();
    chrome.tabs.push({
      targetId: "popup-1",
      type: "page",
      url: "https://login.example/",
      title: "Sign in",
      openerId: "owned-1",
    });
    await route.close();
    expect([...chrome.closed].sort()).toEqual(["owned-1", "popup-1"]);
    expect(chrome.tabs.map((tab) => tab.targetId).sort()).toEqual([
      "mine-1",
      "mine-2",
      "mine-3",
    ]);
  });
});
