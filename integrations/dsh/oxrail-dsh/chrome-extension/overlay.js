/* The virtual cursor, injected into an Oxrail-owned tab with
 * chrome.scripting.executeScript({ func: installOxrailOverlay }).
 *
 * Chrome serializes this function into the page, so it may not reference
 * anything outside its own body. The position it draws is the real x/y of the
 * route's own Input.* dispatch, never a guess (ADR-BROWSERCTL-003, decision 7);
 * this file only paints.
 *
 * The overlay never takes a click and never takes a scroll: the root and every
 * child are pointer-events:none, so wheel and pointer input keep going to the
 * page underneath. It is injected only into tabs in the extension's owned set,
 * so it cannot appear on a tab the person opened.
 */
function installOxrailOverlay() {
  const BADGE = "Oxrail";
  const ROOT_ID = "oxrail-cursor-overlay";
  const STYLE_ID = "oxrail-cursor-overlay-style";
  const CURSOR_MESSAGE = "oxrail:cursor";
  const REMOVE_MESSAGE = "oxrail:cursor-remove";

  if (document.getElementById(ROOT_ID) !== null) return false;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = [
    "#" + ROOT_ID + " {",
    "  position: fixed;",
    "  left: 0;",
    "  top: 0;",
    "  z-index: 2147483647;",
    "  margin: 0;",
    "  padding: 0;",
    "  pointer-events: none !important;",
    "  opacity: 0;",
    "  transform: translate3d(-200px, -200px, 0);",
    "  transition: transform 90ms linear, opacity 90ms linear;",
    "  contain: layout style;",
    "  will-change: transform;",
    "}",
    "#" + ROOT_ID + " * {",
    "  pointer-events: none !important;",
    "  box-sizing: border-box;",
    "}",
    "#" + ROOT_ID + " .oxrail-cursor-arrow {",
    "  display: block;",
    "  width: 20px;",
    "  height: 26px;",
    "  overflow: visible;",
    "  transform-origin: 2px 2px;",
    "  transition: transform 120ms ease-out;",
    "  filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.35));",
    "}",
    "#" + ROOT_ID + ".oxrail-cursor-pressed .oxrail-cursor-arrow {",
    "  transform: scale(0.92);",
    "}",
    "#" + ROOT_ID + " .oxrail-cursor-label {",
    "  position: absolute;",
    "  left: 18px;",
    "  top: 17px;",
    "  padding: 3px 7px;",
    "  border-radius: 999px;",
    "  background: #10131a;",
    "  color: #f7f8fa;",
    "  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);",
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
    "  font-size: 11px;",
    "  font-weight: 500;",
    "  line-height: 1.2;",
    "  letter-spacing: 0.01em;",
    "  white-space: nowrap;",
    "}",
    "#" + ROOT_ID + " .oxrail-cursor-ring {",
    "  position: absolute;",
    "  left: -13px;",
    "  top: -13px;",
    "  width: 26px;",
    "  height: 26px;",
    "  border: 2px solid #4f7cff;",
    "  border-radius: 50%;",
    "  animation: oxrail-cursor-ring 460ms ease-out forwards;",
    "}",
    "#" + ROOT_ID + " .oxrail-cursor-ring--still {",
    "  animation: none;",
    "  opacity: 0.55;",
    "}",
    "@keyframes oxrail-cursor-ring {",
    "  from {",
    "    opacity: 0.85;",
    "    transform: scale(0.35);",
    "  }",
    "  to {",
    "    opacity: 0;",
    "    transform: scale(1.5);",
    "  }",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  #" + ROOT_ID + " {",
    "    transition: none;",
    "  }",
    "  #" + ROOT_ID + " .oxrail-cursor-arrow {",
    "    transition: none;",
    "  }",
    "}",
  ].join("\n");
  (document.head || document.documentElement).appendChild(style);

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.setAttribute("aria-hidden", "true");

  const svgNs = "http://www.w3.org/2000/svg";
  const arrow = document.createElementNS(svgNs, "svg");
  arrow.setAttribute("class", "oxrail-cursor-arrow");
  arrow.setAttribute("viewBox", "0 0 20 26");
  arrow.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNs, "path");
  path.setAttribute(
    "d",
    "M2 1.2 L2 21.6 L7.3 16.7 L10.9 24.6 L14.1 23.1 L10.5 15.4 L17.2 15.2 Z",
  );
  path.setAttribute("fill", "#ffffff");
  path.setAttribute("stroke", "#111318");
  path.setAttribute("stroke-width", "1.3");
  path.setAttribute("stroke-linejoin", "round");
  arrow.appendChild(path);

  const label = document.createElement("div");
  label.className = "oxrail-cursor-label";
  label.textContent = BADGE;

  root.append(arrow, label);
  (document.body || document.documentElement).appendChild(root);

  let reduceMotion = false;
  try {
    reduceMotion =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    reduceMotion = false;
  }

  function teardown() {
    try {
      chrome.runtime.onMessage.removeListener(onMessage);
    } catch {
      // The extension context can be gone after a reload; the removal below is
      // what the page sees either way.
    }
    root.remove();
    style.remove();
  }

  function pulse() {
    const ring = document.createElement("div");
    ring.className = reduceMotion
      ? "oxrail-cursor-ring oxrail-cursor-ring--still"
      : "oxrail-cursor-ring";
    root.appendChild(ring);
    let dropped = false;
    const drop = () => {
      if (dropped) return;
      dropped = true;
      ring.remove();
    };
    ring.addEventListener("animationend", drop, { once: true });
    // The timer is the guarantee: a reduced-motion ring has no animationend,
    // and a hidden tab may never fire one.
    setTimeout(drop, reduceMotion ? 180 : 520);
  }

  function onMessage(message) {
    if (message === null || typeof message !== "object") return;
    if (message.type === REMOVE_MESSAGE) {
      teardown();
      return;
    }
    if (message.type !== CURSOR_MESSAGE) return;
    const x = Number(message.x);
    const y = Number(message.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    root.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
    root.style.opacity = "1";
    if (message.phase === "down") {
      root.classList.add("oxrail-cursor-pressed");
      pulse();
    } else if (message.phase === "up") {
      root.classList.remove("oxrail-cursor-pressed");
    }
  }

  chrome.runtime.onMessage.addListener(onMessage);
  return true;
}
