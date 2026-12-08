/* The options page: the port and the one-time token, plus the one line that
 * says whether the relay is up. Nothing here talks to a page; it only writes
 * chrome.storage.local and asks the service worker for its state.
 */

const portInput = /** @type {HTMLInputElement} */ (
  document.getElementById("port")
);
const tokenInput = /** @type {HTMLInputElement} */ (
  document.getElementById("token")
);
const form = /** @type {HTMLFormElement} */ (
  document.getElementById("settings")
);
const statusLine = /** @type {HTMLElement} */ (
  document.getElementById("status")
);
const resetButton = /** @type {HTMLButtonElement} */ (
  document.getElementById("reset")
);
const disconnectButton = /** @type {HTMLButtonElement} */ (
  document.getElementById("disconnect")
);

function showStatus(text, state) {
  statusLine.textContent = text;
  statusLine.dataset.state = state;
}

async function askWorker(message) {
  try {
    const answer = await chrome.runtime.sendMessage(message);
    return answer === null || typeof answer !== "object" ? null : answer;
  } catch {
    return null;
  }
}

function render(state) {
  resetButton.hidden = true;
  disconnectButton.hidden = true;
  if (state === null) {
    showStatus("Not connected — reload this page, then press Save.", "bad");
    return;
  }
  if (state.connected === true) {
    showStatus("Connected", "ok");
    disconnectButton.hidden = false;
    return;
  }
  /* A relay this page stopped is not a fault and not a stale pair: the port and
     token are still the right ones, so Save is the whole way back. Saying
     "start Oxrail" here would send the person to a program that is already
     running. */
  if (state.stopped === true) {
    /* The person hung up on purpose; nothing here is wrong. It reads as the
       quiet state it is, not as the red one a fault gets. */
    showStatus("Disconnected — press Save to connect.", "idle");
    return;
  }
  if (typeof state.rejection === "string" && state.rejection.length > 0) {
    /* The bridge starts with the token it used last time, so a rejection means
       the pair stored here is stale -- not that the person typed it wrong. The
       bridge will hand over the current one to anyone it answers, so the fix is
       to forget this pair rather than to ask for a value nobody can read. */
    showStatus("Not connected — press Reset to use this browser again.", "bad");
    resetButton.hidden = false;
    return;
  }
  if (!Number.isInteger(state.port) || state.port <= 0) {
    showStatus(
      "Not connected — paste the port and token, then press Save.",
      "bad",
    );
    return;
  }
  showStatus("Not connected — start Oxrail, then press Save.", "bad");
}

async function refresh() {
  render(await askWorker({ type: "getState" }));
}

async function load() {
  const stored = await chrome.storage.local.get(["port", "token"]);
  const port = Number(stored.port);
  portInput.value = Number.isInteger(port) && port > 0 ? String(port) : "";
  tokenInput.value = typeof stored.token === "string" ? stored.token : "";
  await refresh();
}

resetButton.addEventListener("click", async () => {
  resetButton.hidden = true;
  await chrome.storage.local.remove(["port", "token"]);
  portInput.value = "";
  tokenInput.value = "";
  render(await askWorker({ type: "reconnect" }));
});

disconnectButton.addEventListener("click", async () => {
  disconnectButton.hidden = true;
  render(await askWorker({ type: "disconnect" }));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const port = Number(portInput.value.trim());
  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    showStatus("Port must be a whole number between 1 and 65535.", "bad");
    portInput.focus();
    return;
  }
  await chrome.storage.local.set({
    port,
    token: tokenInput.value.trim(),
  });
  render(await askWorker({ type: "reconnect" }));
});

void load();
