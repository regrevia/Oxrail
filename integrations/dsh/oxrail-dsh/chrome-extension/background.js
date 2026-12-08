/* Oxrail Chrome relay.
 *
 * The bridge listens on loopback and the extension dials out, because an
 * extension cannot listen (ADR-BROWSERCTL-003, decision 3). Every CDP command
 * the bridge sends is handed to chrome.debugger.sendCommand unchanged, and
 * every chrome.debugger.onEvent travels back unchanged: this file relays, it
 * does not implement a second action language (decision 2).
 *
 * Ownership is the whole safety story. The extension attaches to, reads, and
 * closes only tabs in `owned`, the set it added through Target.createTarget.
 * A tab the person opened is never attached to, never injected into, and never
 * closed: every entry point below checks `owned` before it touches a tab.
 */

importScripts("overlay.js");

const BRIDGE_PATH = "/ext";
const PROTOCOL_VERSION = 1;
const OWNED_KEY = "ownedTabs";
/* Every tab this extension opens lands in one named group, so the person can
   see at a glance which tabs are the agent's and close all of them at once.
   `GROUP_TITLE` is what shows on the tab strip; `GROUP_COLOR` is one of
   Chrome's fixed eight. The title is deliberately the product name and not a
   sentence: the tab strip is the person's space, not a place for status text. */
const GROUP_TITLE = "Oxrail";
const GROUP_COLOR = "blue";
const GROUP_KEY = "ownedGroup";
/* A rejection has to outlive this worker to mean anything. Chrome reaps an
   idle worker and the reconnect alarm wakes a new one with nothing in memory;
   if the rejection lived only in a variable, that worker would dial, get
   rejected again, and repeat every minute for as long as the token stays
   wrong. `storage.session` is the right place: it survives the reap and is
   cleared by a browser restart, which is when dialing again is correct.
   A flag rather than the token: the credential does not need a second home. */
const REJECTED_KEY = "rejected";
/* The person pressed Disconnect. Remembered for the same reason as the refusal
   and in the same place: a worker that is reaped while the relay is down must
   not come back up dialing the bridge the person just hung up on. Session
   storage clears on a browser restart, which is the one moment dialing again is
   what they asked for. */
const STOPPED_KEY = "stopped";
const CURSOR_MESSAGE = "oxrail:cursor";
/* Test scaffolding only: a packaged build never contains this file, so the
   branch is dead wherever nobody dropped one in next to the manifest. It
   exists because the end-to-end check may not open a debugging port, which is
   the only other way to seed chrome.storage.local from outside. */
const DEV_CONFIG_FILE = "dev-config.json";
/* Where a copy installed through the CRX learns the port and token. Such a copy
   has no file beside it and nobody typed anything, so the bridge it belongs to
   answers on a fixed loopback port instead. One fetch per worker start: the
   bridge is the authority on both facts, and a worker that wakes after the
   bridge moved a port has to ask again rather than dial where it used to be. */
const DISCOVER_PORT = 47_821;
const DISCOVER_PATH = "/discover";
const BACKOFF_START_MS = 500;
const BACKOFF_MAX_MS = 20_000;
const MAX_BACKOFF_EXPONENT = 6;
/* One minute is the shortest period Chrome honours reliably; anything shorter is
   clamped and, on a battery, deferred. This is a wake-up, not a heartbeat. */
const RECONNECT_ALARM = "oxrail-reconnect";
const RECONNECT_ALARM_MINUTES = 1;

/** @type {WebSocket | null} */
let socket = null;
/** @type {ReturnType<typeof setTimeout> | null} */
let reconnectTimer = null;
let reconnectAttempt = 0;
/** The bridge answered hello with a reject; do not dial it again on a timer. */
let rejected = false;
/** The person pressed Disconnect; stay down until they ask to reconnect. */
let stopped = false;
let welcomed = false;
let lastRejection = "";
/** @type {{port: number, token: string}} */
let config = { port: 0, token: "" };
/** @type {Set<number> | null} */
let owned = null;
const attached = new Set();
const selfDetaching = new Set();
/** @type {Map<number, {id: number, tabId: number}>} */
const pending = new Map();
/** One overlay writer per tab. A cursor frame that is still waiting to draw is
 * already stale when a newer one arrives, so only the newest one is retained. */
/** @type {Map<number, {latest: Record<string, unknown> | null, done: Promise<void>}>} */
const cursorQueues = new Map();

class RelayError extends Error {
  /**
   * @param {string} message
   * @param {"not-owned" | "tab-closed" | "no-permission" | "busy" | "detached" | "other"} kind
   */
  constructor(message, kind) {
    super(message);
    this.kind = kind;
  }
}

async function loadState() {
  const [local, session] = await Promise.all([
    chrome.storage.local.get(["port", "token"]),
    chrome.storage.session.get([OWNED_KEY, REJECTED_KEY, STOPPED_KEY]),
  ]);
  const port = Number(local.port);
  config = {
    port: Number.isInteger(port) && port > 0 && port < 65_536 ? port : 0,
    token: typeof local.token === "string" ? local.token : "",
  };
  if (config.port === 0 || config.token.length === 0) {
    /* The live bridge outranks both other sources: it is the only one that can
       never be stale, and a token it hands over is the one it will accept. */
    const found = await discoverBridge();
    if (found !== null) config = found;
    else {
      const seeded = await readDevConfig();
      if (seeded !== null) config = seeded;
    }
  }
  const stored = session[OWNED_KEY];
  owned = new Set(Array.isArray(stored) ? stored : []);
  rejected = session[REJECTED_KEY] === true;
  stopped = session[STOPPED_KEY] === true;
}

/**
 * Port and token from a `dev-config.json` sitting next to the manifest.
 *
 * Only reached when storage holds no usable pair, so a real install (which has
 * no such file) is unaffected. Returns null on any problem: a broken scaffold
 * file must not keep the relay from starting against storage that does work.
 *
 * @returns {Promise<{port: number, token: string} | null>}
 */
async function readDevConfig() {
  let body;
  try {
    const response = await fetch(chrome.runtime.getURL(DEV_CONFIG_FILE));
    if (!response.ok) return null;
    body = await response.json();
  } catch {
    return null;
  }
  const port = Number(body?.port);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!Number.isInteger(port) || port <= 0 || port >= 65_536) return null;
  if (token.length === 0) return null;
  console.log(`Oxrail: ${DEV_CONFIG_FILE} in use`);
  return { port, token };
}

/**
 * Port and token from the bridge listening on the fixed discovery port.
 *
 * The reply is only readable by this extension's own origin, so a page open in
 * the browser cannot ask the same question. Returns null on any problem: no
 * bridge, a foreign listener, or a body that is not the shape expected -- all of
 * which mean "ask the stored pair instead".
 *
 * @returns {Promise<{port: number, token: string} | null>}
 */
async function discoverBridge() {
  let body;
  try {
    const response = await fetch(
      `http://127.0.0.1:${DISCOVER_PORT}${DISCOVER_PATH}`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    body = await response.json();
  } catch {
    return null;
  }
  const port = Number(body?.port);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!Number.isInteger(port) || port <= 0 || port >= 65_536) return null;
  if (token.length === 0) return null;
  console.log(`Oxrail: bridge found on 127.0.0.1:${port}`);
  return { port, token };
}

async function ownedTabs() {
  if (owned === null) await loadState();
  return /** @type {Set<number>} */ (owned);
}

async function persistOwned() {
  await chrome.storage.session.set({ [OWNED_KEY]: [...(owned ?? [])] });
}

function browserLabel() {
  const match = /Chrome\/(\d+)\.(\d+)/.exec(navigator.userAgent);
  return match === null ? "Chrome" : `Chrome/${match[1]}.${match[2]}`;
}

function send(frame) {
  if (socket === null || socket.readyState !== WebSocket.OPEN) return false;
  try {
    socket.send(JSON.stringify(frame));
    return true;
  } catch {
    return false;
  }
}

function reply(id, payload) {
  send({ ox: "result", id, ...payload });
}

function replyError(id, message) {
  reply(id, { error: { message, code: -32000 } });
}

function connect() {
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket !== null) {
    const old = socket;
    socket = null;
    try {
      old.close();
    } catch {
      // The socket is already gone; the new one below is what matters.
    }
  }
  welcomed = false;
  if (config.port <= 0 || config.token.length === 0) return;
  if (stopped) return;
  /* A refusal that survived a reap has to stop the dial here, at the one place
     every dial passes through. The alarm handler checks it too, but the
     bootstrap below runs first on every worker start and would already have
     dialed by the time the alarm listener fired. Every path that means "try
     again" -- reconnect from the popup, a fresh credential, a browser restart
     -- clears the flag before it gets here, so this only stops the dials that
     have already been told no. */
  if (rejected) return;
  ensureReconnectAlarm();

  const url = `ws://127.0.0.1:${config.port}${BRIDGE_PATH}`;
  /** @type {WebSocket} */
  let next;
  try {
    next = new WebSocket(url);
  } catch {
    scheduleReconnect();
    return;
  }
  socket = next;

  next.addEventListener("open", () => {
    if (socket !== next) return;
    reconnectAttempt = 0;
    send({
      ox: "hello",
      token: config.token,
      version: PROTOCOL_VERSION,
      browser: browserLabel(),
    });
  });
  next.addEventListener("message", (event) => {
    if (socket !== next) return;
    void onFrame(String(event.data));
  });
  next.addEventListener("error", () => {
    // Chrome reports a failed dial as an error followed by a close; the close
    // listener below is the one that schedules the retry.
  });
  next.addEventListener("close", () => {
    if (socket !== next) return;
    socket = null;
    welcomed = false;
    flushPending("The bridge connection closed before this call finished.");
    if (!stopped && !rejected) scheduleReconnect();
  });
}

function scheduleReconnect() {
  if (reconnectTimer !== null || stopped || rejected) return;
  /* The setTimeout below is the fast path while this worker lives; the alarm is
     the one that outlives it. Both are kept: the timer redials in milliseconds
     during a brief bridge restart, and the alarm redials within a minute of a
     service worker that Chrome has already terminated. */
  ensureReconnectAlarm();
  const exponent = Math.min(reconnectAttempt, MAX_BACKOFF_EXPONENT);
  const delay = Math.min(BACKOFF_START_MS * 2 ** exponent, BACKOFF_MAX_MS);
  reconnectAttempt += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delay);
}

/**
 * Keep a dial pending across service-worker restarts.
 *
 * MV3 stops an idle worker, and a pending `setTimeout` does not survive that. A
 * person who installed the extension before anything was listening would then
 * be left with a timer whose host had been killed: the socket never redialled
 * and the extension looked broken while the only thing that had failed was the
 * timer. Alarms are the timer Chrome keeps for the extension.
 *
 * This is deliberately not a keepalive: the alarm wakes the worker, one dial
 * happens, and the worker is free to sleep again.
 */
function ensureReconnectAlarm() {
  if (stopped) return;
  void (async () => {
    const existing = await chrome.alarms.get(RECONNECT_ALARM);
    if (existing !== undefined) return;
    chrome.alarms.create(RECONNECT_ALARM, {
      periodInMinutes: RECONNECT_ALARM_MINUTES,
    });
  })();
}

/** The person pressed Disconnect: stay down, alarm included, until they ask. */
function clearReconnectAlarm() {
  void chrome.alarms.clear(RECONNECT_ALARM);
}

function closeSocket() {
  if (socket !== null) {
    const old = socket;
    socket = null;
    try {
      old.close();
    } catch {
      // Nothing to clean up if it is already closed.
    }
  }
  welcomed = false;
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

async function onFrame(text) {
  /** @type {unknown} */
  let frame;
  try {
    frame = JSON.parse(text);
  } catch {
    return;
  }
  if (frame === null || typeof frame !== "object") return;
  const message = /** @type {Record<string, unknown>} */ (frame);
  switch (message.ox) {
    case "welcome":
      welcomed = true;
      lastRejection = "";
      rejected = false;
      void chrome.storage.session.remove(REJECTED_KEY);
      console.log("Oxrail: welcome");
      return;
    case "reject":
      rejected = true;
      void chrome.storage.session.set({ [REJECTED_KEY]: true });
      lastRejection =
        typeof message.reason === "string" && message.reason.length > 0
          ? message.reason
          : "The bridge rejected this extension.";
      closeSocket();
      return;
    case "call":
      await handleCall(message);
      return;
    case "ping":
      /* Chrome stops an idle worker after 30 s and this socket with it. Answering
         keeps the worker awake and tells the bridge the worker is still here; a
         pong is also the only frame this side sends without being asked for work. */
      send({ ox: "pong" });
      return;
    case "cursor":
      await queueCursor(message);
      return;
    case "detach":
      await handleDetach(message);
      return;
    default:
      return;
  }
}

async function handleCall(message) {
  const id = Number(message.id);
  if (!Number.isInteger(id)) return;
  const tabId = Number(message.tabId);
  const method = typeof message.method === "string" ? message.method : "";
  const params =
    message.params !== null && typeof message.params === "object"
      ? message.params
      : {};
  pending.set(id, { id, tabId });
  try {
    const result = await dispatch(method, tabId, params);
    reply(id, { result: result ?? {} });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    replyError(id, failure.message);
  } finally {
    pending.delete(id);
  }
}

async function dispatch(method, tabId, params) {
  // Tab lifecycle is answered here rather than by Chrome so the extension can
  // guarantee that only tabs it created enter the owned set. A Target.* call on
  // a page target the person opened would otherwise create or expose a tab this
  // extension must not touch (ADR-BROWSERCTL-003, decision 6).
  switch (method) {
    case "Target.createTarget":
      return await createOwnedTab(params);
    case "Target.closeTarget":
      return await closeOwnedTab(params);
    case "Target.getTargets":
      return await listOwnedTabs();
    case "Target.activateTarget":
      return await activateOwnedTab(params);
    /* Browser-scoped discovery. A real browser would answer with every target
       it holds, the person's tabs included, and this extension has no business
       reporting those. The owned set is the whole answer it can honestly give,
       and `Target.getTargets` below is where it gives it. */
    case "Target.setDiscoverTargets":
      return {};
    /* A flattened session over the debugger is already what `attached` is, so
       this pair is answered from that bookkeeping instead of being relayed:
       Chrome would be handed a `t:<tabId>` it never issued. */
    case "Target.attachToTarget":
      return await attachOwnedTarget(params);
    case "Target.detachFromTarget":
      return await detachOwnedTarget(params);
    default:
      return await relay(tabId, method, params);
  }
}

async function relay(tabId, method, params) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    throw new RelayError(
      `Oxrail only drives tabs it opened itself; ${method} arrived without one of its tab ids.`,
      "not-owned",
    );
  }
  const tabs = await ownedTabs();
  if (!tabs.has(tabId)) {
    throw new RelayError(
      `Oxrail only drives tabs it opened itself; tab ${tabId} is not one of them.`,
      "not-owned",
    );
  }
  await ensureAttached(tabId);
  try {
    return await chrome.debugger.sendCommand({ tabId }, method, params);
  } catch (error) {
    const failure = classify(tabId, method, error);
    if (failure.kind === "detached") {
      // A detach that raced this call is retried once, so a harmless reattach
      // does not surface as a refusal.
      await ensureAttached(tabId);
      try {
        return await chrome.debugger.sendCommand({ tabId }, method, params);
      } catch (retryError) {
        throw classify(tabId, method, retryError);
      }
    }
    throw failure;
  }
}

async function ensureAttached(tabId) {
  if (attached.has(tabId)) return;
  const tabs = await ownedTabs();
  if (!tabs.has(tabId)) {
    throw new RelayError(
      `Oxrail only drives tabs it opened itself; tab ${tabId} is not one of them.`,
      "not-owned",
    );
  }
  try {
    await chrome.debugger.attach({ tabId }, "1.3");
    attached.add(tabId);
  } catch (error) {
    throw classify(tabId, "Target.attachToTarget", error);
  }
}

function classify(tabId, method, error) {
  const raw = error instanceof Error ? error.message : String(error);
  if (/No tab with (given )?id|Invalid tab ID|No tab with id/i.test(raw)) {
    return new RelayError(
      `Tab ${tabId} was closed before ${method} could run: ${raw}`,
      "tab-closed",
    );
  }
  if (/Another debugger is already attached/i.test(raw)) {
    return new RelayError(
      `Another debugger is already attached to tab ${tabId}: ${raw}`,
      "busy",
    );
  }
  if (
    /Cannot access contents of the page|must request permission|not permitted|Permission denied|Access to the (specified )?tab is not allowed/i.test(
      raw,
    )
  ) {
    return new RelayError(
      `Chrome has not granted Oxrail debugger permission for tab ${tabId} yet: ${raw}`,
      "no-permission",
    );
  }
  if (/Debugger is not attached|Detached while handling/i.test(raw)) {
    return new RelayError(
      `Oxrail is no longer attached to tab ${tabId}: ${raw}`,
      "detached",
    );
  }
  if (/target closed|Target closed|Target is closing/i.test(raw)) {
    return new RelayError(
      `Tab ${tabId} was closed before ${method} could run: ${raw}`,
      "tab-closed",
    );
  }
  // Unknown methods land here with Chrome's own text ("'Foo.bar' wasn't
  // found"), which the bridge and the route surface unchanged.
  return new RelayError(raw, "other");
}

function targetIdFor(tabId) {
  return `t:${tabId}`;
}

function tabIdFromTarget(target) {
  if (typeof target === "number" && Number.isInteger(target) && target > 0) {
    return target;
  }
  if (typeof target === "string") {
    const text = target.startsWith("t:") ? target.slice(2) : target;
    if (/^\d+$/.test(text)) return Number(text);
  }
  return null;
}

/** The group the agent's tabs live in, made once and reused after that. */
async function ownedGroupId() {
  const stored = await chrome.storage.local.get(GROUP_KEY);
  const known = stored[GROUP_KEY];
  if (typeof known === "number") {
    try {
      const group = await chrome.tabGroups.get(known);
      if (group !== undefined) return known;
    } catch {
      /* The person closed the group. Falling through makes a new one, which is
         the right answer -- a stale id must not leave tabs ungrouped. */
    }
  }
  return null;
}

/**
 * Put one tab in the agent's group, creating the group on first use.
 *
 * Grouping is cosmetic and every failure here is swallowed on purpose: a tab
 * that is open and controllable but ungrouped is a working transport with a
 * worse label, while a throw here would turn a successful open into a failed
 * one. The person's tab strip is not load-bearing.
 */
async function groupTab(tabId) {
  try {
    const existing = await ownedGroupId();
    const groupId = await chrome.tabs.group({
      tabIds: [tabId],
      ...(existing === null ? {} : { groupId: existing }),
    });
    if (existing === null) {
      await chrome.tabGroups.update(groupId, {
        title: GROUP_TITLE,
        color: GROUP_COLOR,
      });
      await chrome.storage.local.set({ [GROUP_KEY]: groupId });
    }
  } catch {
    /* No tabGroups permission, no window to group in, or a browser older than
       the group API: the tab stays ungrouped and everything else works. */
  }
}

async function createOwnedTab(params) {
  const url = typeof params.url === "string" ? params.url : "about:blank";
  const active = params.background !== true;
  const tab = await chrome.tabs.create({ url, active });
  if (tab.id === undefined) {
    throw new RelayError(
      "Chrome did not return a tab id for the new tab.",
      "other",
    );
  }
  const tabId = tab.id;
  /* Grouping is decoration, not part of acquiring control. Let it finish in
     parallel with the ownership write and debugger attach instead of putting
     its storage and tabGroups round trips in front of the first page command. */
  void groupTab(tabId);
  const tabs = await ownedTabs();
  tabs.add(tabId);
  await persistOwned();
  await ensureAttached(tabId);
  return { targetId: targetIdFor(tabId) };
}

async function closeOwnedTab(params) {
  const tabId = tabIdFromTarget(params.targetId);
  const tabs = await ownedTabs();
  if (tabId === null || !tabs.has(tabId)) {
    throw new RelayError(
      "Oxrail only closes tabs it opened itself; that target is not one of them.",
      "not-owned",
    );
  }
  await detachTab(tabId);
  // Guarded by the owned-set check two lines up: this removal can only ever run
  // for a tab this extension created, never for a tab the person opened.
  await chrome.tabs.remove(tabId);
  tabs.delete(tabId);
  await persistOwned();
  return { success: true };
}

async function listOwnedTabs() {
  const tabs = await ownedTabs();
  const targetInfos = [];
  for (const tabId of tabs) {
    try {
      const tab = await chrome.tabs.get(tabId);
      targetInfos.push({
        targetId: targetIdFor(tabId),
        type: "page",
        title: tab.title ?? "",
        url: tab.url ?? "",
        attached: attached.has(tabId),
      });
    } catch {
      // A tab that vanished is dropped by tabs.onRemoved; skipping it here is
      // enough for this answer.
    }
  }
  return { targetInfos };
}

async function activateOwnedTab(params) {
  const tabId = tabIdFromTarget(params.targetId);
  const tabs = await ownedTabs();
  if (tabId === null || !tabs.has(tabId)) {
    throw new RelayError(
      "Oxrail only activates tabs it opened itself; that target is not one of them.",
      "not-owned",
    );
  }
  await chrome.tabs.update(tabId, { active: true });
  return {};
}

async function attachOwnedTarget(params) {
  const tabId = tabIdFromTarget(params.targetId);
  const tabs = await ownedTabs();
  if (tabId === null || !tabs.has(tabId)) {
    throw new RelayError(
      "Oxrail only attaches to tabs it opened itself; that target is not one of them.",
      "not-owned",
    );
  }
  await ensureAttached(tabId);
  return { sessionId: targetIdFor(tabId) };
}

async function detachOwnedTarget(params) {
  const tabId = tabIdFromTarget(params.sessionId ?? params.targetId);
  if (tabId === null) return {};
  const tabs = await ownedTabs();
  // A tab the person opened is not ours to touch, so a stale session id for one
  // is answered with nothing rather than with a detach.
  if (!tabs.has(tabId)) return {};
  await detachTab(tabId);
  return {};
}

async function detachTab(tabId) {
  if (!attached.has(tabId)) return;
  selfDetaching.add(tabId);
  try {
    await chrome.debugger.detach({ tabId });
  } catch {
    // Already detached is the outcome this function wants anyway.
  } finally {
    attached.delete(tabId);
  }
}

/**
 * Serialize overlay writes without building an unbounded cursor backlog.
 * The CDP action itself is still acknowledged independently and in order; this
 * queue is only the decoration. The final frame always draws, so a click can
 * never leave a stale "down" marker after its "up" arrived while drawing.
 */
async function queueCursor(message) {
  const tabId = Number(message.tabId);
  if (!Number.isInteger(tabId) || tabId <= 0) return;
  const active = cursorQueues.get(tabId);
  if (active !== undefined) {
    active.latest = message;
    return await active.done;
  }
  const entry = {
    /** @type {Record<string, unknown> | null} */
    latest: null,
    done: Promise.resolve(),
  };
  entry.done = (async () => {
    let current = message;
    try {
      for (;;) {
        await handleCursor(current);
        if (entry.latest === null) return;
        current = entry.latest;
        entry.latest = null;
      }
    } finally {
      if (cursorQueues.get(tabId) === entry) cursorQueues.delete(tabId);
    }
  })();
  cursorQueues.set(tabId, entry);
  return await entry.done;
}

async function handleCursor(message) {
  const tabId = Number(message.tabId);
  if (!Number.isInteger(tabId) || tabId <= 0) return;
  const x = Number(message.x);
  const y = Number(message.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const tabs = await ownedTabs();
  if (!tabs.has(tabId)) return;
  const phase =
    message.phase === "down" || message.phase === "up" ? message.phase : "move";
  const cursor = { type: CURSOR_MESSAGE, x, y, phase };
  if (await tellOverlay(tabId, cursor)) return;
  await injectOverlay(tabId);
  await tellOverlay(tabId, cursor);
}

async function tellOverlay(tabId, cursor) {
  try {
    await chrome.tabs.sendMessage(tabId, cursor);
    return true;
  } catch {
    return false;
  }
}

async function injectOverlay(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: installOxrailOverlay,
      injectImmediately: true,
    });
    return true;
  } catch {
    // Pages Chrome forbids injecting into (chrome://, the Web Store) get no
    // cursor. That is a missing decoration, never a failed action.
    return false;
  }
}

async function handleDetach(message) {
  const tabId = Number(message.tabId);
  if (!Number.isInteger(tabId) || tabId <= 0) return;
  const tabs = await ownedTabs();
  if (!tabs.has(tabId)) return;
  await detachTab(tabId);
  // Only the debugger attachment stops here. The tab stays in the owned set so
  // a later Target.closeTarget can still close it; forgetting ownership would
  // leave a tab the person never asked for and we could no longer close.
}

function flushPending(reason) {
  for (const [id, call] of [...pending.entries()]) {
    pending.delete(id);
    replyError(id, reason);
  }
}

function flushPendingForTab(tabId, reason) {
  for (const [id, call] of [...pending.entries()]) {
    if (call.tabId !== tabId) continue;
    pending.delete(id);
    replyError(id, reason);
  }
}

async function forgetTab(tabId) {
  const tabs = await ownedTabs();
  if (!tabs.delete(tabId)) return;
  attached.delete(tabId);
  await persistOwned();
}

async function reportState() {
  const tabs = await ownedTabs();
  return {
    connected:
      welcomed && socket !== null && socket.readyState === WebSocket.OPEN,
    port: config.port,
    /* The options page has to tell "the relay is down because you stopped it"
       from "the relay is down because nothing is listening", because the way
       back is different: the first is one Save, the second is starting Oxrail. */
    stopped,
    rejection: lastRejection,
    tabs: [...tabs],
  };
}

chrome.debugger.onEvent.addListener((source, method, params) => {
  const targetId =
    typeof source.sessionId === "string" && source.sessionId.length > 0
      ? source.sessionId
      : String(source.tabId);
  const known = targetId.startsWith("t:") ? targetId : `t:${targetId}`;
  // One shape for target ids, everywhere: t:<tabId>. An event that carries its
  // own bare targetId would otherwise reach the route as a second spelling of
  // the same tab, and the route would fail to match it. sessionId is left
  // alone: both sides already key on t:<tabId>.
  const out = params ?? {};
  if (typeof out.targetId === "number" || /^\d+$/.test(out.targetId ?? "")) {
    out.targetId = targetIdFor(Number(out.targetId));
  }
  send({
    ox: "event",
    method,
    params: out,
    sessionId: known,
  });
});

chrome.debugger.onDetach.addListener((source, reason) => {
  const tabId = source.tabId;
  const wasOurs = selfDetaching.delete(tabId);
  attached.delete(tabId);
  if (reason === "target_closed") {
    void forgetTab(tabId);
    flushPendingForTab(
      tabId,
      `Tab ${tabId} was closed before this call finished.`,
    );
  } else {
    flushPendingForTab(
      tabId,
      `Oxrail lost its attachment to tab ${tabId} before this call finished (${reason}).`,
    );
  }
  // A detach we asked for is already known to the bridge; announcing it again
  // would read as the tab being gone when it is not.
  if (wasOurs) return;
  send({
    ox: "event",
    method: "Target.detachedFromTarget",
    params: {
      sessionId: `t:${tabId}`,
      targetId: targetIdFor(tabId),
    },
    sessionId: `t:${tabId}`,
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  attached.delete(tabId);
  flushPendingForTab(
    tabId,
    `Tab ${tabId} was closed before this call finished.`,
  );
  void forgetTab(tabId).then(() => {
    send({
      ox: "event",
      method: "Target.targetDestroyed",
      // The route stored targetIdFor(tabId) when it created this tab; a bare
      // number here would never match it and the route would keep a dead tab.
      params: { targetId: targetIdFor(tabId) },
      sessionId: `t:${tabId}`,
    });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Only this extension's own pages may drive the relay; content scripts are
  // never asked to, and a page's message must not be able to.
  if (sender.id !== chrome.runtime.id || sender.tab !== undefined) return false;
  if (message === null || typeof message !== "object") return false;
  if (message.type === "getState") {
    void reportState().then(sendResponse);
    return true;
  }
  if (message.type === "reconnect") {
    void (async () => {
      await loadState();
      rejected = false;
      stopped = false;
      lastRejection = "";
      reconnectAttempt = 0;
      void chrome.storage.session.remove([REJECTED_KEY, STOPPED_KEY]);
      connect();
      sendResponse(await reportState());
    })();
    return true;
  }
  if (message.type === "disconnect") {
    void (async () => {
      stopped = true;
      rejected = false;
      lastRejection = "";
      void chrome.storage.session.remove(REJECTED_KEY);
      void chrome.storage.session.set({ [STOPPED_KEY]: true });
      closeSocket();
      clearReconnectAlarm();
      flushPending("Oxrail was disconnected before this call finished.");
      sendResponse(await reportState());
    })();
    return true;
  }
  return false;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (!("port" in changes) && !("token" in changes)) return;
  void (async () => {
    await loadState();
    rejected = false;
    stopped = false;
    reconnectAttempt = 0;
    void chrome.storage.session.remove([REJECTED_KEY, STOPPED_KEY]);
    connect();
  })();
});

/* The wake-up that survives this worker. A worker started by the alarm has
   nothing in memory, so the stored port and token are read again before the
   dial: whatever the timer that died was going to do, this does. */
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== RECONNECT_ALARM) return;
  void (async () => {
    if (config.port <= 0 || config.token.length === 0) await loadState();
    if (socket !== null || stopped || rejected) return;
    if (config.port <= 0 || config.token.length === 0) return;
    console.log("Oxrail: alarm fired, dialing");
    connect();
  })();
});

chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    await loadState();
    connect();
  })();
});

void (async () => {
  console.log("Oxrail: worker up");
  await loadState();
  connect();
})();
