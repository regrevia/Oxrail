var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) =>
  function __init() {
    return (fn && (res = (0, fn[__getOwnPropNames(fn)[0]])((fn = 0))), res);
  };
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/browser-control/src/types.ts
var RouteClosedError, StaleRefError;
var init_types = __esm({
  "packages/browser-control/src/types.ts"() {
    "use strict";
    RouteClosedError = class extends Error {
      name = "RouteClosedError";
    };
    StaleRefError = class extends Error {
      name = "StaleRefError";
    };
  },
});

// packages/browser-control/src/read.ts
function blocksExpression(budget) {
  return `(() => {
  const root = document.querySelector('article, main, [role="main"]') || document.body
  if (!root) return JSON.stringify({ blocks: [] })
  const limit = ${Math.max(200, Math.trunc(budget) || 200)}
  const guard = limit * 6
  const BLOCK = new Set(['P', 'LI', 'BLOCKQUOTE', 'PRE', 'FIGCAPTION', 'DD', 'DT', 'SUMMARY'])
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'IFRAME', 'CANVAS', 'VIDEO', 'HEADER', 'FOOTER', 'NAV', 'ASIDE', 'FORM', 'BUTTON', 'SELECT', 'TEXTAREA'])
  const out = []
  const seen = new Set()
  const stack = []
  let chars = 0
  const flatten = (text) => String(text ?? '').replace(/\\s+/g, ' ').trim()
  const trail = () => stack.filter((one) => one !== '').join(' \\u203a ')
  const said = () => stack.filter((one) => one !== '').pop() ?? ''
  /* How much of a block reads like prose rather than a list of links: ends of
     sentences per word, plus a length floor. One number, no dictionary. */
  const written = (text) => {
    const words = text.toLowerCase().match(/[a-z0-9]+|[\\u3400-\\u9fff]/g) ?? []
    if (words.length === 0) return 0
    const ends = text.match(/[.!?\\u3002\\uff01\\uff1f;\\uff1b]/g) ?? []
    return Math.min(1, (ends.length / words.length) * 12)
  }
  const quality = (text, density) => Math.round((0.45 * (1 - density) + 0.35 * written(text) + 0.2 * Math.min(1, text.length / 180)) * 100) / 100
  const push = (el) => {
    if (chars >= guard) return
    const text = flatten(el.innerText ?? el.textContent ?? '')
    if (text === '' || text.length > 4000) return
    let linkChars = 0
    for (const link of el.querySelectorAll('a')) linkChars += flatten(link.innerText ?? '').length
    if (el.tagName === 'A') linkChars += text.length
    const density = Math.min(1, linkChars / text.length)
    /* A block that is almost all link and short is a menu item, not a sentence;
       carrying it only spends the budget. */
    if (density >= 0.8 && text.length < 80) return
    out.push({ h: said(), p: trail(), t: text, d: Math.round(density * 100) / 100, q: quality(text, density) })
    chars += text.length
  }
  const row = (tr) => {
    if (chars >= guard) return
    const cells = Array.from(tr.children).filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH')
    const words = cells.map((cell) => flatten(cell.innerText ?? ''))
    if (words.filter((one) => one !== '').length < 2) return
    const table = tr.closest('table')
    const first = table === null ? null : table.querySelector('tr')
    const head = first === null || first === tr ? [] : Array.from(first.children).map((cell) => flatten(cell.innerText ?? ''))
    const line = words.map((one, at) => (head[at] === undefined || head[at] === '' || head[at] === one ? one : head[at] + ': ' + one)).join(' | ')
    out.push({ h: said(), p: trail(), t: line, d: 0, q: 0.95, r: 1 })
    chars += line.length
  }
  const walk = (el) => {
    if (el === null || chars >= guard) return
    const tag = el.tagName
    if (SKIP.has(tag) || el.hidden === true || el.getAttribute?.('aria-hidden') === 'true') return
    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return
    if (/^H[1-6]$/.test(tag)) {
      const level = Number(tag.slice(1))
      stack.length = level
      stack[level - 1] = flatten(el.innerText ?? '')
      return
    }
    if (tag === 'TR') {
      if (!seen.has(el)) { seen.add(el); row(el) }
      return
    }
    if (BLOCK.has(tag)) {
      if (!seen.has(el)) { seen.add(el); push(el) }
      return
    }
    for (const child of el.children) walk(child)
  }
  walk(root)
  const title = document.title
  /* The page arrives in document order, so a menu at the top would spend the
     whole budget before the article starts. Keep the blocks that read like
     content, still in page order, until the budget is spent. */
  let kept = out
  const total = out.reduce((sum, block) => sum + block.t.length, 0)
  if (total > limit) {
    const byQuality = out.map((block, at) => ({ block, at })).sort((a, b) => b.block.q - a.block.q || a.at - b.at)
    const keep = new Set()
    let used = 0
    for (const one of byQuality) {
      if (used + one.block.t.length > limit) continue
      keep.add(one.at)
      used += one.block.t.length
    }
    kept = out.filter((block, at) => keep.has(at))
  }
  return JSON.stringify({ title, blocks: kept })
})()`;
}
function articleExpression(budget) {
  const limit = Math.max(400, Math.trunc(budget) || 400);
  return `(() => {
  const limit = ${limit}
  const pick = document.querySelector('article, main, [role="main"]') || document.body
  if (!pick) return JSON.stringify({ text: '', chars: 0, linkCount: 0, truncated: false, url: location.href, title: (document.title || '').slice(0, 200) })
  const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'IFRAME', 'CANVAS', 'VIDEO', 'HEADER', 'FOOTER', 'NAV', 'ASIDE'])
  const lines = []
  let length = 0
  let truncated = false
  let linkCount = 0
  const walk = (node) => {
    if (truncated || node === null || node === undefined) return
    if (node.nodeType === 3) {
      const text = String(node.textContent ?? '').replace(/\\s+/g, ' ').trim()
      if (text !== '') { lines.push(text); length += text.length + 1 }
      if (length >= limit) truncated = true
      return
    }
    if (node.nodeType !== 1) return
    const tag = node.tagName
    if (skip.has(tag) || node.hidden === true || node.getAttribute?.('aria-hidden') === 'true') return
    const style = getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return
    if (/^H[1-6]$/.test(tag)) {
      const text = String(node.innerText ?? '').replace(/\\s+/g, ' ').trim()
      if (text !== '') { lines.push('#'.repeat(Number(tag.slice(1))) + ' ' + text); length += text.length + Number(tag.slice(1)) + 2 }
      if (length >= limit) truncated = true
      return
    }
    if (tag === 'A') {
      linkCount += 1
      const text = String(node.innerText ?? '').replace(/\\s+/g, ' ').trim()
      const href = String(node.href ?? '')
      if (text !== '' && /^https?:/.test(href)) {
        const line = '[' + text.slice(0, 120) + '](' + href + ')'
        lines.push(line); length += line.length + 1
      } else if (text !== '') { lines.push(text); length += text.length + 1 }
      if (length >= limit) truncated = true
      return
    }
    if (tag === 'LI') {
      const text = String(node.innerText ?? '').replace(/\\s+/g, ' ').trim()
      if (text !== '') { lines.push('- ' + text); length += text.length + 3 }
      if (length >= limit) truncated = true
      return
    }
    if (tag === 'PRE' || tag === 'CODE') {
      const text = String(node.innerText ?? '').slice(0, 1200)
      if (text !== '') { lines.push('~~~'); lines.push(text); lines.push('~~~'); length += text.length + 8 }
      if (length >= limit) truncated = true
      return
    }
    for (const child of node.childNodes) walk(child)
  }
  walk(pick)
  let text = lines.filter((one) => one !== '').join(String.fromCharCode(10)).trim()
  if (text.length > limit) { text = text.slice(0, limit); truncated = true }
  const runs = text.match(/[a-z0-9]+|[\u3400-\u9FFF]/gi)
  const words = runs === null ? 0 : runs.length
  return JSON.stringify({ text, chars: text.length, linkCount: document.querySelectorAll('a[href]').length, truncated, url: location.href, title: (document.title || '').slice(0, 200), words })
})()`;
}
function undouble(word) {
  return /([b-dfglmnprst])\1$/.test(word) ? word.slice(0, -1) : word;
}
function fold(word) {
  if (word.length <= 3 || /[0-9]/.test(word) || /[^a-z]/.test(word))
    return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("sses")) return word.slice(0, -2);
  if (word.endsWith("ing") && word.length > 5)
    return undouble(word.slice(0, -3));
  if (word.endsWith("ed") && word.length > 4 && !word.endsWith("eed"))
    return undouble(word.slice(0, -2));
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (
    word.endsWith("s") &&
    !word.endsWith("ss") &&
    !word.endsWith("us") &&
    !word.endsWith("is")
  )
    return word.slice(0, -1);
  return word;
}
function terms(text) {
  const raw = String(text ?? "")
    .toLowerCase()
    .match(TOKEN);
  return (raw ?? []).map(fold);
}
function sentences(text) {
  const raw = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (raw === "") return [];
  const out = [];
  for (const piece of raw.split(SENTENCE_BREAK)) {
    const one = piece.trim();
    if (one === "") continue;
    const continues =
      /^[a-z(]/.test(one) || (out[out.length - 1]?.length ?? 0) < 4;
    if (out.length > 0 && continues)
      out[out.length - 1] = `${out[out.length - 1] ?? ""} ${one}`;
    else out.push(one);
  }
  return out;
}
function trailOf(block) {
  const path4 = String(block.p ?? "");
  const near = String(block.h ?? "");
  if (path4 === "" || path4 === near || path4.length > 90) return near;
  return path4;
}
function rank(blocks, query) {
  const asked = terms(query);
  if (asked.length === 0) return [];
  const docs = blocks.map((block) => ({
    block,
    terms: terms(`${block.p ?? ""} ${block.h ?? ""} ${block.t}`),
  }));
  const average =
    docs.reduce((sum, one) => sum + one.terms.length, 0) /
    Math.max(1, docs.length);
  const seen = /* @__PURE__ */ new Map();
  for (const one of docs)
    for (const term of new Set(one.terms))
      seen.set(term, (seen.get(term) ?? 0) + 1);
  const total = Math.max(1, docs.length);
  const scored = [];
  for (const one of docs) {
    const counts = /* @__PURE__ */ new Map();
    for (const term of one.terms) counts.set(term, (counts.get(term) ?? 0) + 1);
    let score = 0;
    for (const term of asked) {
      const seenIn = seen.get(term) ?? 0;
      if (seenIn === 0) continue;
      const idf = Math.log(1 + (total - seenIn + 0.5) / (seenIn + 0.5));
      const tf = counts.get(term) ?? 0;
      if (tf === 0) continue;
      const length = one.terms.length;
      score +=
        idf *
        ((tf * (SATURATION + 1)) /
          (tf + SATURATION * (1 - 0.75 + (0.75 * length) / average)));
    }
    score *= 1 - 0.8 * Number(one.block.d ?? 0);
    score *= 0.85 + 0.15 * Number(one.block.q ?? 0.5);
    if (score > 0) scored.push({ block: one.block, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
function evidence(blocks, query, options = {}) {
  const typed = terms(query);
  if (typed.length === 0) return { rows: [], total: blocks.length, matched: 0 };
  const near = rank(blocks, query).slice(
    0,
    Math.max(1, Math.min(60, Number(options.blocks ?? 40))),
  );
  const units = [];
  for (const row of near) {
    const heading = trailOf(row.block);
    const parts = sentences(String(row.block.t ?? ""));
    for (let step = 0; step < parts.length; step += 1) {
      const spoken = terms(parts[step] ?? "");
      if (spoken.length === 0) continue;
      units.push({
        text: parts[step] ?? "",
        terms: spoken,
        heading,
        at: blocks.indexOf(row.block),
        step,
        prior: row.score,
        block: row.block,
        score: 0,
      });
    }
  }
  if (units.length === 0) return { rows: [], total: blocks.length, matched: 0 };
  const total = Math.max(1, units.length);
  const seen = /* @__PURE__ */ new Map();
  for (const unit of units)
    for (const term of new Set(unit.terms))
      seen.set(term, (seen.get(term) ?? 0) + 1);
  const average =
    units.reduce((sum, unit) => sum + unit.terms.length, 0) / total;
  const weight = (term) => {
    const inHowMany = seen.get(term) ?? 0;
    return inHowMany === 0
      ? 0
      : Math.log(1 + (total - inHowMany + 0.5) / (inHowMany + 0.5));
  };
  const sharp = typed.filter((term) => weight(term) >= 0.5);
  const asked = sharp.length > 0 ? sharp : typed;
  const askedWeight = asked.reduce((sum, term) => sum + weight(term), 0);
  for (const unit of units) {
    const counts = /* @__PURE__ */ new Map();
    for (const term of unit.terms)
      counts.set(term, (counts.get(term) ?? 0) + 1);
    let score = 0;
    let covered = 0;
    for (const term of asked) {
      const tf = counts.get(term) ?? 0;
      if (tf === 0) continue;
      covered += weight(term);
      score +=
        weight(term) *
        ((tf * (SATURATION + 1)) /
          (tf +
            SATURATION * (1 - 0.75 + (0.75 * unit.terms.length) / average)));
    }
    score *= covered / Math.max(1e-6, askedWeight);
    const headingHit = asked.filter((term) =>
      terms(unit.heading).includes(term),
    ).length;
    const linkish =
      (1 - 0.8 * Number(unit.block.d ?? 0)) *
      (unit.block.r === 1 ? 1 : 0.9 + 0.1 * Number(unit.block.q ?? 0.5));
    unit.score =
      score *
      linkish *
      (1 + 0.25 * headingHit) *
      (1 + 0.5 * (unit.prior > 0 ? 1 : 0));
  }
  const best = units.reduce((top, unit) => Math.max(top, unit.score), 0);
  for (const unit of units) if (unit.score < best * 0.2) unit.score = 0;
  const lambda = Math.max(0, Math.min(0.9, Number(options.lambda ?? 0.35)));
  const ceiling = Math.max(
    200,
    Math.min(24e3, Number(options.maxChars ?? 4e3)),
  );
  const limit = Math.max(1, Math.min(60, Number(options.limit ?? 24)));
  const chosen = [];
  let left = units.filter((unit) => unit.score > 0);
  if (left.length === 0) {
    const labels = [];
    for (const row of near) {
      const label = trailOf(row.block);
      if (label === "" || label.length > 200) continue;
      const said = terms(label);
      if (!asked.some((term) => said.includes(term))) continue;
      if (labels.some((one) => one.text === label)) continue;
      labels.push({
        text: label,
        terms: said,
        heading: "",
        at: blocks.indexOf(row.block),
        step: -1,
        prior: row.score,
        block: row.block,
        score: row.score,
      });
    }
    left = labels;
  }
  const scored = left.length;
  let used = 0;
  let lastHeading = "";
  while (left.length > 0 && chosen.length < limit) {
    let at = -1;
    let bestValue = -Infinity;
    for (let i = 0; i < left.length; i += 1) {
      const candidate = left[i];
      const spoken = new Set(candidate.terms);
      let overlap = 0;
      for (const picked of chosen) {
        const other = new Set(picked.terms);
        let shared = 0;
        for (const term of spoken) if (other.has(term)) shared += 1;
        overlap = Math.max(
          overlap,
          shared / Math.max(1, spoken.size + other.size - shared),
        );
      }
      const value = candidate.score * (1 - lambda) - lambda * overlap;
      if (value > bestValue) {
        bestValue = value;
        at = i;
      }
    }
    if (at < 0 || bestValue <= 0) break;
    const pick = left.splice(at, 1)[0];
    const trail =
      pick.heading.length > TRAIL_CAP
        ? pick.heading.slice(0, TRAIL_CAP)
        : pick.heading;
    let heading = trail !== lastHeading && trail !== "" ? trail.length + 8 : 0;
    if (used + heading + PASSAGE_FLOOR > ceiling) {
      pick.heading = "";
      heading = 0;
    } else {
      pick.heading = trail;
    }
    const room = ceiling - used - heading;
    if (pick.text.length > room) {
      if (chosen.length > 0 || room < PASSAGE_FLOOR) break;
      pick.text = `${pick.text.slice(0, room - 1).trimEnd()}\u2026`;
    }
    lastHeading = pick.heading;
    used += pick.text.length + heading;
    chosen.push(pick);
  }
  chosen.sort((a, b) => a.at - b.at || a.step - b.step);
  return {
    rows: chosen.map((one) => ({
      text: one.text,
      heading: one.heading,
      at: one.at,
      step: one.step,
    })),
    total: blocks.length,
    matched: scored,
  };
}
function passagesToText(passages) {
  const lines = [];
  let heading = "";
  for (const row of passages.rows) {
    if (row.heading !== "" && row.heading !== heading) {
      heading = row.heading;
      lines.push(`## ${heading}`);
    }
    lines.push(row.text);
  }
  return lines.join("\n");
}
function controlLines(controls) {
  const plain = (control) =>
    `[${control.ref}] ${control.role} "${control.name}"`;
  const named = controls.filter((control) => control.name.trim() !== "");
  const out = [];
  const tail = /^(.*?)(\d+)$/;
  let at = 0;
  while (at < named.length) {
    const first = named[at];
    const head = tail.exec(first.name);
    let end = at;
    if (head !== null) {
      const base = (head[1] ?? "").trim();
      let last = Number(head[2]);
      while (end + 1 < named.length) {
        const next = named[end + 1];
        const step = tail.exec(next.name);
        if (step === null) break;
        if (next.role !== first.role) break;
        if (next.ref !== named[end].ref + 1) break;
        if ((step[1] ?? "").trim() !== base) break;
        if (Number(step[2]) !== last + 1) break;
        last = Number(step[2]);
        end += 1;
      }
    }
    const size = end - at + 1;
    if (size >= RUN_FLOOR) {
      const last = named[end];
      out.push(
        `[${first.ref}]-[${last.ref}] ${first.role} "${first.name}" .. "${last.name}" (${size} controls, one line)`,
      );
      at = end + 1;
      continue;
    }
    for (let step = at; step <= end; step += 1) out.push(plain(named[step]));
    at = end + 1;
  }
  return out;
}
function relevant(controls, query, options = {}) {
  const named = controls.filter((control) => control.name.trim() !== "");
  const typed = terms(query);
  if (typed.length === 0 || named.length === 0)
    return { controls: [...controls], omitted: 0 };
  const asked = new Set(typed);
  const candidates2 = named.map((control) => ({
    control,
    terms: new Set(terms(`${control.role} ${control.name}`)),
  }));
  const matched = candidates2.filter((one) =>
    [...asked].some((term) => one.terms.has(term)),
  );
  if (matched.length === 0) return { controls: [...controls], omitted: 0 };
  const frequency = /* @__PURE__ */ new Map();
  for (const one of candidates2)
    for (const term of asked)
      if (one.terms.has(term))
        frequency.set(term, (frequency.get(term) ?? 0) + 1);
  const discriminating = new Set(
    [...asked].filter((term) => {
      const seen = frequency.get(term) ?? 0;
      if (seen === 0) return false;
      const weight = Math.log(1 + (named.length - seen + 0.5) / (seen + 0.5));
      return weight >= 0.5;
    }),
  );
  let kept;
  if (discriminating.size > 0) {
    kept = matched
      .filter((one) => [...discriminating].some((term) => one.terms.has(term)))
      .map((one) => one.control);
  } else {
    const families = /* @__PURE__ */ new Map();
    for (const one of matched) {
      const shape = one.control.name.trim().replace(/\d+/g, "#");
      const key = `${one.control.role}\0${shape}`;
      const family = families.get(key) ?? [];
      family.push(one);
      families.set(key, family);
    }
    const representatives = /* @__PURE__ */ new Set();
    for (const family of families.values()) {
      if (family.length < RUN_FLOOR) {
        for (const one of family) representatives.add(one.control);
      } else {
        representatives.add(family[0].control);
        representatives.add(family[family.length - 1].control);
      }
    }
    kept = matched
      .filter((one) => representatives.has(one.control))
      .map((one) => one.control);
  }
  const ceiling = Math.max(
    200,
    Math.min(24e3, Number(options.maxChars ?? 4e3)),
  );
  let used = 0;
  const rows = [];
  for (const control of kept) {
    const cost = control.role.length + control.name.length + 8;
    if (rows.length > 0 && used + cost > ceiling) break;
    used += cost;
    rows.push(control);
  }
  const omitted = controls.length - rows.length;
  return { controls: omitted > 0 ? rows : [...controls], omitted };
}
function deltaOf(before, after) {
  const known = new Set(
    before.controls.map((control) => `${control.ref}\0${control.name}`),
  );
  const controls = after.controls.filter(
    (control) => !known.has(`${control.ref}\0${control.name}`),
  );
  const seen = new Set(
    before.text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== ""),
  );
  const lines = after.text
    .split("\n")
    .filter((line) => line.trim() !== "" && !seen.has(line.trim()));
  return { text: lines.join("\n"), controls };
}
function squashUrl(url) {
  return url.length <= 2048
    ? url
    : `${url.slice(0, 2048)}\u2026 (${url.length - 2048} more characters)`;
}
function formatSnapshot(snapshot) {
  const lines = [];
  if (snapshot.text !== "") lines.push(snapshot.text);
  for (const line of controlLines(snapshot.controls)) lines.push(line);
  if (lines.length === 0) lines.push("(blank page)");
  if (snapshot.url !== "") lines.push(`url: ${squashUrl(snapshot.url)}`);
  if (snapshot.title !== "") lines.push(`title: ${snapshot.title}`);
  if (snapshot.chars !== void 0) lines.push(`chars: ${snapshot.chars}`);
  if (snapshot.words !== void 0) lines.push(`words: ${snapshot.words}`);
  if (snapshot.matched !== void 0 && snapshot.total !== void 0)
    lines.push(`passages: ${snapshot.matched} of ${snapshot.total} blocks`);
  const nameless = snapshot.controls.filter(
    (control) => control.name.trim() === "",
  ).length;
  if (nameless > 0) {
    lines.push(
      `controls without a name: ${nameless} (numbered, not printed; a write still accepts them)`,
    );
  }
  if ((snapshot.omitted ?? 0) > 0) {
    lines.push(
      `controls not shown: ${snapshot.omitted} (left out of this reading; their numbers still work)`,
    );
  }
  if ((snapshot.blindFrames ?? 0) > 0) {
    lines.push(
      `frames not read: ${snapshot.blindFrames} (cross-origin, so the page cannot be read through here)`,
    );
  }
  if (snapshot.truncated) {
    lines.push(`controls: ${snapshot.controls.length}`);
    if (snapshot.limit !== void 0) lines.push(`limit: ${snapshot.limit}`);
    lines.push("truncated: true");
  }
  return lines.join("\n");
}
var TOKEN, SATURATION, SENTENCE_BREAK, TRAIL_CAP, RUN_FLOOR, PASSAGE_FLOOR;
var init_read = __esm({
  "packages/browser-control/src/read.ts"() {
    "use strict";
    TOKEN = /[a-z0-9]+|[\u3400-\u9fff]/g;
    SATURATION = 1.5;
    SENTENCE_BREAK = /(?<=[。！？；])|(?<=[.!?;])\s+/u;
    TRAIL_CAP = 200;
    RUN_FLOOR = 8;
    PASSAGE_FLOOR = 40;
  },
});

// packages/browser-control/src/ws.ts
import { createHash, randomBytes } from "node:crypto";
import { connect } from "node:net";
function acceptKey(key) {
  return createHash("sha1")
    .update(key + WEB_SOCKET_GUID)
    .digest("base64");
}
function encodeFrame(opcode, payload, mask) {
  const maskKey = mask ? randomBytes(4) : null;
  const length = payload.length;
  const headerLength = length < 126 ? 2 : length < 65536 ? 4 : 10;
  const frame = Buffer.allocUnsafe(headerLength + (maskKey ? 4 : 0) + length);
  frame.writeUInt8(128 | (opcode & 15), 0);
  let offset = 2;
  if (length < 126) {
    frame.writeUInt8((maskKey ? 128 : 0) | length, 1);
  } else if (length < 65536) {
    frame.writeUInt8((maskKey ? 128 : 0) | 126, 1);
    frame.writeUInt16BE(length, 2);
    offset = 4;
  } else {
    frame.writeUInt8((maskKey ? 128 : 0) | 127, 1);
    frame.writeBigUInt64BE(BigInt(length), 2);
    offset = 10;
  }
  if (!maskKey) {
    payload.copy(frame, offset);
    return frame;
  }
  maskKey.copy(frame, offset);
  offset += 4;
  for (let index = 0; index < length; index += 1) {
    const masked =
      payload.readUInt8(index) ^ maskKey.readUInt8(index % maskKey.length);
    frame.writeUInt8(masked, offset + index);
  }
  return frame;
}
function unmask(buffered, maskOffset, payloadOffset, length) {
  const payload = Buffer.allocUnsafe(length);
  for (let index = 0; index < length; index += 1) {
    payload.writeUInt8(
      buffered.readUInt8(payloadOffset + index) ^
        buffered.readUInt8(maskOffset + (index % 4)),
      index,
    );
  }
  return payload;
}
function describeClose(payload) {
  if (payload.length < 2) return "ws: closed by the peer";
  const code = payload.readUInt16BE(0);
  const text = payload.subarray(2).toString("utf8").trim();
  return text.length > 0
    ? `ws: closed by the peer (${code} ${text})`
    : `ws: closed by the peer (${code})`;
}
function parseLoopbackTarget(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`ws: not a valid URL: ${url}`);
  }
  if (parsed.protocol !== "ws:") {
    throw new Error(
      `ws: only ws:// URLs are supported, got ${parsed.protocol}`,
    );
  }
  if (!LOOPBACK_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `ws: refusing to connect to ${parsed.hostname}; only 127.0.0.1 and localhost are allowed`,
    );
  }
  const port = parsed.port.length > 0 ? Number.parseInt(parsed.port, 10) : 80;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`ws: invalid port in ${url}`);
  }
  return {
    host: parsed.hostname,
    port,
    path: `${parsed.pathname === "" ? "/" : parsed.pathname}${parsed.search}`,
  };
}
function findHeaderEnd(buffer) {
  const crlf = buffer.indexOf("\r\n\r\n");
  if (crlf >= 0) return { index: crlf, length: 4 };
  const lf = buffer.indexOf("\n\n");
  if (lf >= 0) return { index: lf, length: 2 };
  return null;
}
function parseHandshake(head) {
  const lines = head.split("\r\n").flatMap((line) => line.split("\n"));
  const statusLine = (lines.shift() ?? "").trim();
  const statusMatch = /^HTTP\/\d\.\d\s+(\d{3})/.exec(statusLine);
  if (statusMatch === null) {
    throw new Error("ws: malformed handshake status line");
  }
  const status = Number.parseInt(statusMatch[1] ?? "", 10);
  let accept = "";
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    if (name === "sec-websocket-accept") {
      accept = line.slice(colon + 1).trim();
    }
  }
  return { status, accept };
}
function upgradeHeader(headers, name) {
  const value = headers[name];
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return "";
}
function acceptUpgrade(request, socket, head) {
  const method = (request.method ?? "").toUpperCase();
  if (method !== "GET")
    throw new WsUpgradeError(405, "ws: upgrade must be a GET request");
  if (upgradeHeader(request.headers, "upgrade").toLowerCase() !== "websocket")
    throw new WsUpgradeError(400, "ws: missing Upgrade: websocket header");
  const version = upgradeHeader(request.headers, "sec-websocket-version");
  if (version !== "13")
    throw new WsUpgradeError(
      426,
      `ws: unsupported Sec-WebSocket-Version ${version === "" ? "(missing)" : version}`,
    );
  const key = upgradeHeader(request.headers, "sec-websocket-key");
  if (key === "" || Buffer.from(key, "base64").length !== 16)
    throw new WsUpgradeError(400, "ws: invalid Sec-WebSocket-Key");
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
  const wsSocket = new NetWsSocket(socket, "server");
  if (head !== void 0) wsSocket.pushData(head);
  return wsSocket;
}
async function connectWs(url, options = {}) {
  const target = parseLoopbackTarget(typeof url === "string" ? url : url.url);
  const timeoutMs =
    (typeof url === "string" ? options.timeoutMs : url.timeoutMs) ??
    DEFAULT_TIMEOUT_MS;
  const key = randomBytes(16).toString("base64");
  return await new Promise((resolve, reject) => {
    let settled = false;
    let buffer = Buffer.alloc(0);
    let timer;
    let socket;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    };
    const onHandshakeData = (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const end = findHeaderEnd(buffer);
      if (end === null) {
        if (buffer.length > MAX_HEADER_BYTES) {
          fail(new Error("ws: handshake response headers are too large"));
        }
        return;
      }
      socket.off("data", onHandshakeData);
      socket.off("error", onHandshakeError);
      socket.off("close", onHandshakeClose);
      let handshake;
      try {
        handshake = parseHandshake(
          buffer.subarray(0, end.index).toString("latin1"),
        );
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      if (handshake.status !== 101) {
        fail(new Error(`ws: handshake rejected with HTTP ${handshake.status}`));
        return;
      }
      const expected = acceptKey(key);
      if (handshake.accept !== expected) {
        fail(
          new Error(
            "ws: handshake returned an unexpected Sec-WebSocket-Accept",
          ),
        );
        return;
      }
      settled = true;
      clearTimeout(timer);
      const wsSocket = new NetWsSocket(socket);
      wsSocket.pushData(buffer.subarray(end.index + end.length));
      resolve(wsSocket);
    };
    const onHandshakeError = (error) => {
      fail(new Error(`ws: ${error.message}`));
    };
    const onHandshakeClose = () => {
      fail(new Error("ws: socket closed during the handshake"));
    };
    socket = connect({ host: target.host, port: target.port });
    socket.on("data", onHandshakeData);
    socket.on("error", onHandshakeError);
    socket.on("close", onHandshakeClose);
    timer = setTimeout(() => {
      fail(new Error(`ws: handshake timed out after ${timeoutMs} ms`));
    }, timeoutMs);
    socket.write(
      [
        `GET ${target.path} HTTP/1.1`,
        `Host: ${target.host}:${target.port}`,
        "Upgrade: websocket",
        "Connection: Upgrade",
        `Sec-WebSocket-Key: ${key}`,
        "Sec-WebSocket-Version: 13",
        "",
        "",
      ].join("\r\n"),
    );
  });
}
var WEB_SOCKET_GUID,
  DEFAULT_TIMEOUT_MS,
  MAX_FRAME_BYTES,
  MAX_HEADER_BYTES,
  MAX_BUFFERED_BYTES,
  LOOPBACK_HOSTS,
  CONTINUATION,
  TEXT,
  CLOSE,
  PING,
  PONG,
  WsProtocolError,
  FrameDecoder,
  NetWsSocket,
  WsUpgradeError;
var init_ws = __esm({
  "packages/browser-control/src/ws.ts"() {
    "use strict";
    WEB_SOCKET_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    DEFAULT_TIMEOUT_MS = 1e4;
    MAX_FRAME_BYTES = 64 * 1024 * 1024;
    MAX_HEADER_BYTES = 64 * 1024;
    MAX_BUFFERED_BYTES = MAX_FRAME_BYTES + 14;
    LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["127.0.0.1", "localhost"]);
    CONTINUATION = 0;
    TEXT = 1;
    CLOSE = 8;
    PING = 9;
    PONG = 10;
    WsProtocolError = class extends Error {};
    FrameDecoder = class {
      #mode;
      #buffered = Buffer.alloc(0);
      constructor(mode = "client") {
        this.#mode = mode;
      }
      push(chunk) {
        this.#buffered =
          this.#buffered.length === 0
            ? chunk
            : Buffer.concat([this.#buffered, chunk]);
        const frames = [];
        for (;;) {
          const next = this.#next();
          if (next === null) break;
          frames.push(next.frame);
          this.#buffered = next.rest;
        }
        if (this.#buffered.length > MAX_BUFFERED_BYTES) {
          throw new WsProtocolError("ws: unread frame bytes exceed the limit");
        }
        return frames;
      }
      #next() {
        const buffered = this.#buffered;
        if (buffered.length < 2) return null;
        const first = buffered.readUInt8(0);
        const second = buffered.readUInt8(1);
        const fin = (first & 128) !== 0;
        const opcode = first & 15;
        const masked = (second & 128) !== 0;
        let length = second & 127;
        let offset = 2;
        if (length === 126) {
          if (buffered.length < 4) return null;
          length = buffered.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffered.length < 10) return null;
          const declared = buffered.readBigUInt64BE(2);
          if (declared > BigInt(MAX_FRAME_BYTES)) {
            throw new WsProtocolError(
              `ws: frame of ${declared.toString()} bytes exceeds the 64 MiB limit`,
            );
          }
          length = Number(declared);
          offset = 10;
        }
        if (length > MAX_FRAME_BYTES) {
          throw new WsProtocolError(
            `ws: frame of ${length} bytes exceeds the 64 MiB limit`,
          );
        }
        if (this.#mode === "client") {
          if (masked)
            throw new WsProtocolError("ws: server frame must not be masked");
        } else if (!masked) {
          throw new WsProtocolError("ws: client frame must be masked");
        }
        const maskOffset = offset;
        if (masked) offset += 4;
        if (buffered.length < offset + length) return null;
        return {
          frame: {
            fin,
            opcode,
            payload: masked
              ? unmask(buffered, maskOffset, offset, length)
              : buffered.subarray(offset, offset + length),
          },
          rest: buffered.subarray(offset + length),
        };
      }
    };
    NetWsSocket = class {
      #socket;
      #decoder;
      #maskFrames;
      #messageHandler = null;
      #closeHandler = null;
      #queued = [];
      #closed = false;
      #closeNotified = false;
      #closeReason = null;
      #fragments = null;
      #fragmentOpcode = 0;
      constructor(socket, mode = "client") {
        this.#socket = socket;
        this.#decoder = new FrameDecoder(mode);
        this.#maskFrames = mode === "client";
        socket.setNoDelay(true);
        socket.on("data", (chunk) => {
          this.#receive(chunk);
        });
        socket.on("error", (error) => {
          this.#shutdown(`ws: ${error.message}`);
        });
        socket.on("close", () => {
          this.#closed = true;
          this.#notifyClose(this.#closeReason ?? "ws: socket closed");
        });
      }
      pushData(chunk) {
        if (chunk.length > 0) this.#receive(chunk);
      }
      send(text) {
        if (this.#closed)
          throw new Error("ws: cannot send after the socket closed");
        this.#writeFrame(TEXT, Buffer.from(text, "utf8"));
      }
      onMessage(handler) {
        this.#messageHandler = handler;
        const queued = this.#queued;
        this.#queued = [];
        for (const text of queued) handler(text);
      }
      onClose(handler) {
        this.#closeHandler = handler;
        if (this.#closeNotified)
          handler(this.#closeReason ?? "ws: socket closed");
      }
      close() {
        if (this.#closed) return;
        this.#closed = true;
        if (!this.#maskFrames) {
          try {
            this.#writeFrame(CLOSE, Buffer.alloc(0));
          } catch {}
          this.#socket.end();
          const timer = setTimeout(() => {
            this.#socket.destroy();
          }, 1e3);
          timer.unref?.();
          this.#socket.once("close", () => {
            clearTimeout(timer);
          });
          this.#notifyClose("ws: closed by the server");
          return;
        }
        try {
          this.#writeFrame(CLOSE, Buffer.alloc(0));
        } catch {}
        this.#socket.destroy();
        this.#notifyClose("ws: closed by the client");
      }
      #receive(chunk) {
        let frames;
        try {
          frames = this.#decoder.push(chunk);
        } catch (error) {
          this.#protocolFailure(error);
          return;
        }
        for (const frame of frames) this.#handleFrame(frame);
      }
      #handleFrame(frame) {
        if (frame.opcode >= CLOSE) {
          if (!frame.fin || frame.payload.length > 125) {
            this.#protocolFailure(new WsProtocolError("ws: bad control frame"));
            return;
          }
          if (frame.opcode === PING) {
            this.#writeFrame(PONG, frame.payload);
            return;
          }
          if (frame.opcode === PONG) return;
          if (frame.opcode !== CLOSE) {
            this.#protocolFailure(
              new WsProtocolError(`ws: unknown control opcode ${frame.opcode}`),
            );
            return;
          }
          const reason = describeClose(frame.payload);
          this.#closeReason = reason;
          try {
            this.#writeFrame(CLOSE, Buffer.alloc(0));
          } catch {}
          this.#shutdown(reason);
          return;
        }
        if (frame.opcode === CONTINUATION) {
          if (this.#fragments === null) {
            this.#protocolFailure(
              new WsProtocolError("ws: stray continuation"),
            );
            return;
          }
          this.#fragments.push(frame.payload);
          if (frame.fin) this.#deliverFragment();
          return;
        }
        if (frame.fin) {
          this.#deliver(frame.opcode, frame.payload);
          return;
        }
        if (this.#fragments !== null) {
          this.#protocolFailure(
            new WsProtocolError("ws: fragment started inside a fragment"),
          );
          return;
        }
        this.#fragments = [frame.payload];
        this.#fragmentOpcode = frame.opcode;
      }
      #deliverFragment() {
        const fragments = this.#fragments ?? [];
        const opcode = this.#fragmentOpcode;
        this.#fragments = null;
        this.#deliver(opcode, Buffer.concat(fragments));
      }
      #deliver(opcode, payload) {
        if (opcode !== TEXT) return;
        if (this.#closed) return;
        const text = payload.toString("utf8");
        if (this.#messageHandler !== null) this.#messageHandler(text);
        else this.#queued.push(text);
      }
      #writeFrame(opcode, payload) {
        this.#socket.write(encodeFrame(opcode, payload, this.#maskFrames));
      }
      #protocolFailure(error) {
        if (this.#closed) return;
        const payload = Buffer.alloc(2);
        payload.writeUInt16BE(1002, 0);
        try {
          this.#writeFrame(CLOSE, payload);
        } catch {}
        this.#shutdown(
          error instanceof Error ? error.message : "ws: protocol failure",
        );
      }
      #shutdown(reason) {
        if (!this.#closed) {
          this.#closed = true;
          this.#socket.destroy();
        }
        this.#notifyClose(reason);
      }
      #notifyClose(reason) {
        if (this.#closeNotified) return;
        this.#closeNotified = true;
        this.#closeReason = reason;
        this.#closeHandler?.(reason);
      }
    };
    WsUpgradeError = class extends Error {
      status;
      constructor(status, message) {
        super(message);
        this.status = status;
      }
    };
  },
});

// packages/browser-control/src/cdp.ts
function needsFrame(method, params) {
  if (method === "Page.captureScreenshot") return true;
  if (method === "Input.synthesizeScrollGesture") return true;
  if (method === "Input.dispatchMouseEvent")
    return params?.type === "mouseWheel";
  return false;
}
function stallHint(method, params) {
  return needsFrame(method, params) ? FRAME_STALL_HINT : "";
}
function stallMessage(method, timeoutMs, params) {
  return (
    `cdp: ${method} did not answer within ${timeoutMs}ms` +
    stallHint(method, params)
  );
}
function toCdpError(error) {
  const failure3 = new Error(error.message ?? "cdp: request failed");
  if (error.code !== void 0) failure3.code = error.code;
  if (error.data !== void 0) failure3.data = error.data;
  return failure3;
}
var CLOSED_BEFORE, DEFAULT_REQUEST_TIMEOUT_MS, FRAME_STALL_HINT, CdpConnection;
var init_cdp = __esm({
  "packages/browser-control/src/cdp.ts"() {
    "use strict";
    init_ws();
    CLOSED_BEFORE = "cdp: connection closed before ";
    DEFAULT_REQUEST_TIMEOUT_MS = 3e4;
    FRAME_STALL_HINT =
      " That call needs Chrome to draw a frame, and a locked or sleeping screen stops it drawing one: unlock the screen and try again, or run the browser headless (browser_mode headless), which needs no display.";
    CdpConnection = class _CdpConnection {
      #socket;
      #onError;
      #handlers = /* @__PURE__ */ new Map();
      #pending = /* @__PURE__ */ new Map();
      #requestTimeoutMs;
      #nextId = 1;
      #closed = false;
      /**
       * Wraps an already-open socket. `connect` is the usual entry point; this is
       * public so the transport can be replaced in tests.
       */
      constructor(socket, options = {}) {
        this.#socket = socket;
        this.#onError = options.onError ?? (() => void 0);
        this.#requestTimeoutMs =
          options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
        socket.onMessage((text) => {
          this.#receive(text);
        });
        socket.onClose(() => {
          this.#handleSocketClose();
        });
      }
      static async connect(wsUrl, options = {}) {
        const socket = await connectWs(
          wsUrl,
          options.timeoutMs === void 0 ? {} : { timeoutMs: options.timeoutMs },
        );
        return new _CdpConnection(socket, options);
      }
      get closed() {
        return this.#closed;
      }
      send(method, params, sessionId) {
        if (this.#closed)
          return Promise.reject(new Error("cdp: connection closed"));
        const id = this.#nextId;
        this.#nextId += 1;
        const message = { id, method };
        if (params !== void 0) message.params = params;
        if (sessionId !== void 0) message.sessionId = sessionId;
        return new Promise((resolve, reject) => {
          const pending = {
            method,
            resolve: (value) => {
              resolve(value);
            },
            reject,
          };
          if (this.#requestTimeoutMs > 0) {
            pending.timer = setTimeout(() => {
              const stillWaiting = this.#pending.get(id);
              if (stillWaiting === void 0) return;
              this.#pending.delete(id);
              reject(
                new Error(stallMessage(method, this.#requestTimeoutMs, params)),
              );
            }, this.#requestTimeoutMs);
            pending.timer.unref?.();
          }
          this.#pending.set(id, pending);
          try {
            this.#socket.send(JSON.stringify(message));
          } catch (error) {
            this.#pending.delete(id);
            reject(error instanceof Error ? error : new Error(String(error)));
          }
        });
      }
      on(method, handler) {
        const handlers = this.#handlers.get(method);
        if (handlers === void 0) this.#handlers.set(method, [handler]);
        else handlers.push(handler);
      }
      /**
       * Drops one handler. `on` had no counterpart, so every listener a caller
       * added lived as long as the connection -- and on a borrowed browser that
       * connection is the person's Chrome, which is open for hours. A route that
       * navigates a hundred times left a hundred `Page.loadEventFired` handlers
       * behind, each of them running on every later load.
       */
      off(method, handler) {
        const handlers = this.#handlers.get(method);
        if (handlers === void 0) return;
        const at = handlers.indexOf(handler);
        if (at === -1) return;
        handlers.splice(at, 1);
        if (handlers.length === 0) this.#handlers.delete(method);
      }
      close() {
        if (this.#closed) return;
        this.#closed = true;
        this.#rejectPending();
        this.#handlers.clear();
        try {
          this.#socket.close();
        } catch {}
      }
      #receive(text) {
        let message;
        try {
          message = JSON.parse(text);
        } catch (error) {
          this.#report(error);
          return;
        }
        if (typeof message.id === "number") {
          this.#settle(message.id, message);
          return;
        }
        if (typeof message.method === "string") {
          this.#dispatch(message.method, message.params ?? {});
        }
      }
      #settle(id, message) {
        const pending = this.#pending.get(id);
        if (pending === void 0) return;
        this.#pending.delete(id);
        this.#stopClock(pending);
        if (message.error !== void 0) {
          pending.reject(toCdpError(message.error));
          return;
        }
        pending.resolve(message.result);
      }
      #dispatch(method, params) {
        const handlers = this.#handlers.get(method);
        if (handlers === void 0) return;
        for (const handler of [...handlers]) {
          try {
            handler(params);
          } catch (error) {
            this.#report(error);
          }
        }
      }
      #handleSocketClose() {
        if (this.#closed) return;
        this.#closed = true;
        this.#rejectPending();
      }
      #rejectPending() {
        for (const [id, pending] of this.#pending) {
          this.#pending.delete(id);
          this.#stopClock(pending);
          pending.reject(
            new Error(`${CLOSED_BEFORE}${pending.method} answered`),
          );
        }
      }
      #stopClock(pending) {
        if (pending.timer === void 0) return;
        clearTimeout(pending.timer);
        delete pending.timer;
      }
      #report(error) {
        try {
          this.#onError(error);
        } catch {}
      }
    };
  },
});

// packages/browser-control/src/chrome.ts
import { execFileSync, spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
function endTrackedChildren() {
  let ended = 0;
  for (const tracked of TRACKED_CHILDREN) {
    try {
      tracked.kill("SIGKILL");
      ended += 1;
    } catch {}
  }
  TRACKED_CHILDREN.clear();
  return ended;
}
function trackChildForExit(child) {
  TRACKED_CHILDREN.add(child);
  if (exitHookInstalled) return;
  exitHookInstalled = true;
  process.once("exit", endTrackedChildren);
}
function untrackChildForExit(child) {
  TRACKED_CHILDREN.delete(child);
}
function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
function trimExcerpt(text) {
  return text.replace(/\s+/g, " ").trim().slice(-STDERR_EXCERPT_CHARS).trim();
}
function chromeBinary(env = process.env) {
  const override = env.OXRAIL_CHROME?.trim();
  if (override !== void 0 && override.length > 0) {
    if (!existsSync(override)) {
      throw new Error(
        `oxrail-browser: OXRAIL_CHROME points at ${override}, which does not exist`,
      );
    }
    return { path: override, args: [] };
  }
  for (const candidate of MAC_BINARIES) {
    if (existsSync(candidate)) return { path: candidate, args: [] };
  }
  const searchPath = env.PATH ?? "";
  for (const directory of searchPath.split(path.delimiter)) {
    if (directory.length === 0) continue;
    for (const name of PATH_BINARIES) {
      const candidate = path.join(directory, name);
      if (existsSync(candidate)) return { path: candidate, args: [] };
    }
  }
  throw new Error(
    "oxrail-browser: no Chrome or Chromium found; install one or set OXRAIL_CHROME",
  );
}
function chromeArgs(options) {
  const windowSize = options.windowSize ?? DEFAULT_WINDOW_SIZE;
  const args = [];
  if (options.headless) args.push("--headless=new");
  args.push(
    `--user-data-dir=${options.userDataDir}`,
    "--remote-debugging-port=0",
    "--remote-allow-origins=*",
    "--no-first-run",
    "--no-default-browser-check",
    "--use-mock-keychain",
    "--disable-blink-features=AutomationControlled",
    "--disable-sync",
    /* Without this Chrome keeps running after the last window is closed, so a
       person who dismisses the window with X leaves a Dock icon that no longer
       shows anything and that nothing here can reach. With it, closing the
       window ends the process and the next call starts one. */
    "--disable-background-mode",
    "--disable-popup-blocking",
    "--hide-crash-restore-bubble",
    "--disable-session-crashed-bubble",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--disable-features=Translate,MediaRouter,OptimizationHints",
    `--window-size=${windowSize.width},${windowSize.height}`,
  );
  if (options.extraFlags !== void 0) args.push(...options.extraFlags);
  return args;
}
function stateDir(env = process.env) {
  const override = env.OXRAIL_BROWSER_STATE_DIR?.trim();
  if (override !== void 0 && override.length > 0) return path.resolve(override);
  return path.join(homedir(), ".oxrail", "browser-control");
}
function profileName(profile) {
  const cleaned = profile
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^[.-]+/, "")
    .replace(/[.-]+$/, "");
  return cleaned.length > 0 ? cleaned.slice(0, 64) : "default";
}
function profileDir(profile, env = process.env) {
  const root = path.join(stateDir(env), "profiles");
  const directory = path.join(root, profileName(profile));
  const relative = path.relative(root, directory);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(
      `oxrail-browser: profile ${profile} escapes the profile root`,
    );
  }
  return directory;
}
function clearStaleDevToolsPort(userDataDir) {
  rmSync(path.join(userDataDir, DEVTOOLS_PORT_FILE), { force: true });
}
function readDevToolsPort(userDataDir) {
  let text;
  try {
    text = readFileSync(path.join(userDataDir, DEVTOOLS_PORT_FILE), "utf8");
  } catch {
    return null;
  }
  const lines = text.split(/\r?\n/);
  const port = Number.parseInt(lines[0]?.trim() ?? "", 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;
  const wsPath = lines[1]?.trim() ?? "";
  return { port, path: wsPath.length > 0 ? wsPath : "/devtools/browser" };
}
function pollDelayMs(attempt) {
  if (attempt < 10) return 5;
  if (attempt < 25) return 40;
  return 100;
}
function deathMessage(death) {
  const how =
    death.signal !== null
      ? `signal ${death.signal}`
      : `exit code ${death.code ?? "unknown"}`;
  const stderr = trimExcerpt(death.stderr);
  const detail = stderr.length > 0 ? ` \u2014 ${stderr}` : "";
  return `oxrail-browser: Chrome ended before it opened a debugging port (${how} after ${death.ms} ms${detail})`;
}
async function waitForDevToolsPort(userDataDir, options = {}) {
  const deadlineMs = options.deadlineMs ?? DEFAULT_DEADLINE_MS;
  const isDead = options.isDead ?? (() => null);
  const sleep = options.sleep ?? defaultSleep;
  let elapsed = 0;
  let attempt = 0;
  for (;;) {
    const death = isDead();
    if (death !== null) throw new Error(deathMessage(death));
    const found = readDevToolsPort(userDataDir);
    if (found !== null) return found;
    if (elapsed >= deadlineMs) {
      throw new Error("oxrail-browser: Chrome did not open a debugging port");
    }
    const delay = Math.min(
      pollDelayMs(attempt),
      Math.max(deadlineMs - elapsed, 1),
    );
    await sleep(delay);
    elapsed += delay;
    attempt += 1;
  }
}
function stderrOffset(logPath) {
  try {
    const size = statSync(logPath).size;
    if (size > STDERR_LOG_LIMIT_BYTES) {
      truncateSync(logPath, 0);
      return 0;
    }
    return size;
  } catch {
    return 0;
  }
}
function liveChromes(options = {}) {
  const list =
    options.list ??
    (() =>
      execFileSync("ps", ["-axo", "pid=,ppid=,command="], {
        encoding: "utf8",
        maxBuffer: 8 * 1024 * 1024,
      }));
  let table;
  try {
    table = list();
  } catch {
    return [];
  }
  const found = [];
  for (const line of table.split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    if (match === null) continue;
    const command = match[3] ?? "";
    if (!isBrowserRoot(command)) continue;
    const profile = /--user-data-dir=(\S+)/.exec(command);
    found.push({
      pid: Number.parseInt(match[1] ?? "", 10),
      ppid: Number.parseInt(match[2] ?? "", 10),
      userDataDir: profile === null ? null : (profile[1] ?? null),
    });
  }
  return found;
}
function isBrowserRoot(command) {
  if (command.includes("/Frameworks/") || command.includes(" --type="))
    return false;
  const mac = MAC_ROOT.exec(command);
  if (mac !== null && ROOT_NAMES.has(mac[1] ?? "")) return true;
  const posix = PATH_ROOT.exec(command);
  return posix !== null && ROOT_NAMES.has(posix[1] ?? "");
}
function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
async function acquireLaunchLock(profile, env = process.env, options = {}) {
  const root = path.join(stateDir(env), LOCK_DIR_NAME);
  mkdirSync(root, { recursive: true, mode: 448 });
  const owner = path.join(root, `${profileName(profile)}.lock`);
  const pid = options.pid ?? process.pid;
  const isAlive = options.isAlive ?? processAlive;
  const sleep = options.sleep ?? defaultSleep;
  const deadline = options.waitMs ?? LOCK_WAIT_MS;
  let waited = 0;
  for (;;) {
    try {
      mkdirSync(owner, { mode: 448 });
      writeFileSync(
        path.join(owner, "pid"),
        `${pid}
`,
        { mode: 384 },
      );
      return {
        profile,
        release: () => {
          rmSync(owner, { recursive: true, force: true });
        },
      };
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    let holder = 0;
    try {
      holder = Number.parseInt(
        readFileSync(path.join(owner, "pid"), "utf8").trim(),
        10,
      );
    } catch {
      holder = 0;
    }
    if (holder === pid) return { profile, release: () => void 0 };
    if (!Number.isInteger(holder) || holder <= 0 || !isAlive(holder)) {
      rmSync(owner, { recursive: true, force: true });
      continue;
    }
    if (waited >= deadline) {
      throw new Error(
        `oxrail-browser: process ${holder} is already starting a browser for profile ${profileName(profile)}`,
      );
    }
    const delay = Math.min(LOCK_POLL_MS, deadline - waited);
    await sleep(delay);
    waited += delay;
  }
}
function reapProfiles(options = {}) {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now();
  const keep = options.keep ?? /* @__PURE__ */ new Set();
  const live = /* @__PURE__ */ new Set();
  for (const chrome of (options.live ?? liveChromes)()) {
    if (chrome.userDataDir !== null) live.add(path.resolve(chrome.userDataDir));
  }
  const root = path.join(stateDir(env), "profiles");
  let names;
  try {
    names = readdirSync(root);
  } catch {
    return [];
  }
  const entries = [];
  for (const name of names) {
    if (keep.has(name)) continue;
    const directory = path.join(root, name);
    let at;
    try {
      at = statSync(directory).mtimeMs;
    } catch {
      continue;
    }
    entries.push({ name, at });
  }
  entries.sort((left, right) => right.at - left.at);
  const removed = [];
  for (const [index, entry2] of entries.entries()) {
    const directory = path.join(root, entry2.name);
    if (live.has(path.resolve(directory))) continue;
    const recent = index < PROFILE_KEEP_RECENT;
    if (recent && now - entry2.at < PROFILE_RETENTION_MS) continue;
    try {
      rmSync(directory, { recursive: true, force: true });
      removed.push(entry2.name);
    } catch {}
  }
  return removed;
}
function reapOrphans(options = {}) {
  const root = path.resolve(stateDir(options.env ?? process.env), "profiles");
  const killed = [];
  for (const chrome of (options.live ?? liveChromes)()) {
    if (chrome.userDataDir === null) continue;
    if (chrome.ppid > 1) continue;
    const directory = path.resolve(chrome.userDataDir);
    if (directory !== root && !directory.startsWith(`${root}${path.sep}`)) {
      continue;
    }
    try {
      process.kill(chrome.pid, "SIGTERM");
      killed.push(chrome.pid);
    } catch {}
  }
  return killed;
}
async function reclaimProfile(userDataDir, options = {}) {
  const target = path.resolve(userDataDir);
  const live = options.live ?? liveChromes;
  const isAlive = options.isAlive ?? processAlive;
  const sleep = options.sleep ?? defaultSleep;
  const waitMs = options.waitMs ?? TERMINATE_WAIT_MS;
  const mine = live().filter(
    (chrome) =>
      chrome.userDataDir !== null &&
      path.resolve(chrome.userDataDir) === target,
  );
  if (mine.length === 0) return [];
  for (const chrome of mine) {
    try {
      process.kill(chrome.pid, "SIGTERM");
    } catch {}
  }
  for (let waited = 0; waited < waitMs; waited += LOCK_POLL_MS) {
    if (!mine.some((chrome) => isAlive(chrome.pid))) break;
    await sleep(LOCK_POLL_MS);
  }
  for (const chrome of mine) {
    if (!isAlive(chrome.pid)) continue;
    try {
      process.kill(chrome.pid, "SIGKILL");
    } catch {}
  }
  return mine.map((chrome) => chrome.pid);
}
var DEVTOOLS_PORT_FILE,
  DEFAULT_DEADLINE_MS,
  DEFAULT_WINDOW_SIZE,
  STDERR_LOG_NAME,
  STDERR_LOG_LIMIT_BYTES,
  STDERR_EXCERPT_CHARS,
  GRACEFUL_EXIT_WAIT_MS,
  TERMINATE_WAIT_MS,
  KILL_WAIT_MS,
  LOCK_DIR_NAME,
  LOCK_WAIT_MS,
  LOCK_POLL_MS,
  PROFILE_RETENTION_MS,
  PROFILE_KEEP_RECENT,
  MAC_BINARIES,
  PATH_BINARIES,
  TRACKED_CHILDREN,
  exitHookInstalled,
  MAC_ROOT,
  PATH_ROOT,
  ROOT_NAMES,
  ChromeProcess;
var init_chrome = __esm({
  "packages/browser-control/src/chrome.ts"() {
    "use strict";
    init_cdp();
    DEVTOOLS_PORT_FILE = "DevToolsActivePort";
    DEFAULT_DEADLINE_MS = 15e3;
    DEFAULT_WINDOW_SIZE = { width: 1280, height: 900 };
    STDERR_LOG_NAME = "browser.err.log";
    STDERR_LOG_LIMIT_BYTES = 1024 * 1024;
    STDERR_EXCERPT_CHARS = 240;
    GRACEFUL_EXIT_WAIT_MS = 400;
    TERMINATE_WAIT_MS = 2e3;
    KILL_WAIT_MS = 1e3;
    LOCK_DIR_NAME = "locks";
    LOCK_WAIT_MS = 8e3;
    LOCK_POLL_MS = 100;
    PROFILE_RETENTION_MS = 3 * 24 * 60 * 60 * 1e3;
    PROFILE_KEEP_RECENT = 8;
    MAC_BINARIES = [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    ];
    PATH_BINARIES = [
      "google-chrome",
      "google-chrome-stable",
      "chromium",
      "chromium-browser",
      "chrome",
    ];
    TRACKED_CHILDREN = /* @__PURE__ */ new Set();
    exitHookInstalled = false;
    MAC_ROOT = /^\/\S.*?\/Contents\/MacOS\/([^/]+?)(?=\s+--|\s*$)/;
    PATH_ROOT = /^\/\S.*?\/([^/\s]+)(?=\s+--|\s*$)/;
    ROOT_NAMES = /* @__PURE__ */ new Set([
      "Google Chrome",
      "Google Chrome Beta",
      "Google Chrome Dev",
      "Google Chrome Canary",
      "Chromium",
      "chrome",
      "chromium",
      "chromium-browser",
      "google-chrome",
      "google-chrome-stable",
    ]);
    ChromeProcess = class _ChromeProcess {
      kind = "owned";
      pid;
      profile;
      headless;
      #child;
      #startedAt;
      #stderrLogPath;
      #stderrOffset;
      #wsUrl = null;
      #death = null;
      #exited = false;
      #exitWaiters = [];
      constructor(child, profile, headless, stderrLogPath, stderrOffsetBytes) {
        this.#child = child;
        this.pid = child.pid ?? null;
        this.profile = profile;
        this.headless = headless;
        this.#startedAt = Date.now();
        this.#stderrLogPath = stderrLogPath;
        this.#stderrOffset = stderrOffsetBytes;
        trackChildForExit(child);
        child.once("exit", (code, signal) => {
          untrackChildForExit(child);
          this.#recordDeath(code, signal);
        });
        child.once("error", () => {
          this.#recordDeath(null, null);
        });
      }
      static async launch(options) {
        const env = options.env ?? process.env;
        const binary =
          options.binaryPath === void 0
            ? chromeBinary(env)
            : { path: options.binaryPath, args: [] };
        if (!existsSync(binary.path)) {
          throw new Error(
            `oxrail-browser: Chrome binary not found at ${binary.path}`,
          );
        }
        const userDataDir = profileDir(options.profile, env);
        mkdirSync(userDataDir, { recursive: true, mode: 448 });
        const lock = await acquireLaunchLock(options.profile, env);
        try {
          await reclaimProfile(userDataDir, { sleep: defaultSleep });
          reapProfiles({
            env,
            keep: /* @__PURE__ */ new Set([profileName(options.profile)]),
          });
          return await _ChromeProcess.#launchLocked(
            options,
            env,
            binary,
            userDataDir,
          );
        } finally {
          lock.release();
        }
      }
      static async #launchLocked(options, env, binary, userDataDir) {
        clearStaleDevToolsPort(userDataDir);
        const logs = stateDir(env);
        mkdirSync(logs, { recursive: true, mode: 448 });
        const logPath = path.join(logs, STDERR_LOG_NAME);
        const offset = stderrOffset(logPath);
        const args = chromeArgs({
          userDataDir,
          headless: options.headless,
          ...(options.extraFlags === void 0
            ? {}
            : { extraFlags: options.extraFlags }),
          ...(options.windowSize === void 0
            ? {}
            : { windowSize: options.windowSize }),
        });
        const logFd = openSync(logPath, "a", 384);
        let child;
        try {
          child = spawn(binary.path, args, {
            stdio: ["ignore", logFd, logFd],
            env,
          });
        } finally {
          closeSync(logFd);
        }
        const chrome = new _ChromeProcess(
          child,
          options.profile,
          options.headless,
          logPath,
          offset,
        );
        try {
          const port = await waitForDevToolsPort(userDataDir, {
            isDead: () => chrome.lastDeath(),
          });
          chrome.#attachPort(port);
          return chrome;
        } catch (error) {
          await chrome.close();
          throw error;
        }
      }
      /** The browser-wide DevTools endpoint, known once the port file appeared. */
      get browserWsUrl() {
        if (this.#wsUrl === null) {
          throw new Error(
            "oxrail-browser: the debugging port was never discovered",
          );
        }
        return this.#wsUrl;
      }
      alive() {
        const child = this.#child;
        return (
          child !== null &&
          !this.#exited &&
          child.exitCode === null &&
          child.signalCode === null
        );
      }
      /** What the process reported when it ended, if it has ended. */
      lastDeath() {
        return this.#death;
      }
      /**
       * Releases the process. A protocol-level `Browser.close` lets Chrome flush
       * its profile; signals are only the fallback. This never throws and is safe
       * to call twice, because a leaked Chrome would outlive the route.
       */
      async close(options = {}) {
        const child = this.#child;
        if (child === null) return;
        try {
          if (this.#wsUrl !== null && this.alive()) {
            await this.#requestBrowserClose();
          }
          if (await this.#waitForExit(GRACEFUL_EXIT_WAIT_MS)) return;
          this.#signal(child, "SIGTERM");
          if (await this.#waitForExit(options.timeoutMs ?? TERMINATE_WAIT_MS)) {
            return;
          }
          this.#signal(child, "SIGKILL");
          await this.#waitForExit(KILL_WAIT_MS);
        } catch {
        } finally {
          if (this.#child !== null) untrackChildForExit(this.#child);
          this.#child = null;
        }
      }
      #attachPort(port) {
        const wsPath = port.path.startsWith("/")
          ? port.path
          : "/devtools/browser";
        this.#wsUrl = `ws://127.0.0.1:${port.port}${wsPath}`;
      }
      async #requestBrowserClose() {
        if (this.#wsUrl === null) return;
        let connection = null;
        try {
          connection = await CdpConnection.connect(this.#wsUrl, {
            timeoutMs: 2e3,
          });
          await connection.send("Browser.close");
        } catch {
        } finally {
          connection?.close();
        }
      }
      #signal(child, signal) {
        try {
          child.kill(signal);
        } catch {}
      }
      async #waitForExit(ms) {
        if (!this.alive()) return true;
        return await new Promise((resolve) => {
          let settled = false;
          const finish = (exited) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(exited);
          };
          const timer = setTimeout(() => {
            finish(false);
          }, ms);
          this.#exitWaiters.push(() => {
            finish(true);
          });
          if (!this.alive()) finish(true);
        });
      }
      #recordDeath(code, signal) {
        if (this.#death !== null) return;
        this.#death = {
          code,
          signal,
          ms: Date.now() - this.#startedAt,
          // Only this run's appended bytes, and only the tail the message shows, so
          // a chatty Chrome cannot hold a megabyte of log in memory per route.
          stderr: trimExcerpt(this.#readAppendedStderr()),
        };
        this.#exited = true;
        const waiters = this.#exitWaiters;
        this.#exitWaiters = [];
        for (const waiter of waiters) waiter();
      }
      #readAppendedStderr() {
        try {
          const contents = readFileSync(this.#stderrLogPath);
          if (this.#stderrOffset >= contents.length) return "";
          return contents.subarray(this.#stderrOffset).toString("utf8");
        } catch {
          return "";
        }
      }
    };
  },
});

// packages/browser-control/src/extension-setup.ts
var extension_setup_exports = {};
__export(extension_setup_exports, {
  EXTENSION_ID: () => EXTENSION_ID,
  SHIPPED: () => SHIPPED,
  extensionDir: () => extensionDir,
  extensionInstalled: () => extensionInstalled,
  extensionSeen: () => extensionSeen,
  extensionSource: () => extensionSource,
  installAdvice: () => installAdvice,
  needsExtensionsPage: () => needsExtensionsPage,
  openExtensionsPage: () => openExtensionsPage,
  prepareExtension: () => prepareExtension,
  readInstall: () => readInstall,
  recordInstall: () => recordInstall,
  setupLines: () => setupLines,
  watchForExtension: () => watchForExtension,
});
import { spawn as spawn2 } from "node:child_process";
import { createHash as createHash2 } from "node:crypto";
import { readFileSync as readFileSync2, statSync as statSync2 } from "node:fs";
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rename,
  writeFile,
} from "node:fs/promises";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
function userDataDirs(env) {
  const found = [];
  const named = env.OXRAIL_CHROME_USER_DATA_DIR?.trim();
  if (named !== void 0 && named.length > 0) found.push(path2.resolve(named));
  const home = env.HOME?.trim() ?? "";
  if (process.platform === "darwin" && home.length > 0) {
    found.push(
      path2.join(home, "Library", "Application Support", "Google", "Chrome"),
    );
  } else if (process.platform === "win32") {
    const local = env.LOCALAPPDATA?.trim() ?? "";
    if (local.length > 0) {
      found.push(path2.join(local, "Google", "Chrome", "User Data"));
    }
  } else if (home.length > 0) {
    found.push(path2.join(home, ".config", "google-chrome"));
  }
  return found;
}
function registerCommand(file, port) {
  const body = `{"external_update_url": "http://127.0.0.1:${port}/update.xml"}`;
  return `mkdir -p ${quote(path2.dirname(file))} && printf '%s
' '${body}' > ${quote(file)}`;
}
function quote(text) {
  return `'${text.replaceAll("'", `'\\''`)}'`;
}
async function registerExternalInstall(env, port) {
  const dirs = userDataDirs(env);
  if (dirs.length === 0) {
    return {
      kind: "unavailable",
      reason: "no Chrome user-data directory could be found",
    };
  }
  let refusal = null;
  for (const dir of dirs) {
    const file2 = path2.join(dir, EXTERNAL_DIR, `${EXTENSION_ID}.json`);
    const body = `${JSON.stringify({ external_update_url: `http://127.0.0.1:${port}/update.xml` }, null, 2)}
`;
    try {
      await mkdir(path2.dirname(file2), { recursive: true });
      await writeFile(file2, body, "utf8");
      return { kind: "registered", file: file2 };
    } catch (error) {
      if (refusal === null) {
        refusal = {
          file: file2,
          reason: error instanceof Error ? error.message : String(error),
        };
      }
    }
  }
  const { file, reason } = refusal ?? { file: "", reason: "unknown" };
  return {
    kind: "refused",
    file,
    reason,
    command: registerCommand(file, port),
  };
}
function candidates(env = process.env) {
  const named = env.OXRAIL_BROWSER_EXTENSION_DIR?.trim();
  const found = [];
  if (named !== void 0 && named.length > 0) found.push(path2.resolve(named));
  const here = path2.dirname(fileURLToPath(import.meta.url));
  found.push(
    path2.join(here, "..", "chrome-extension"),
    path2.join(here, "..", "..", "chrome-extension"),
    path2.join(here, "..", "..", "integrations", "chrome-extension"),
    path2.join(here, "..", "..", "..", "integrations", "chrome-extension"),
  );
  return found;
}
async function extensionSource(env = process.env) {
  for (const directory of candidates(env)) {
    try {
      await readFile(path2.join(directory, "manifest.json"), "utf8");
      return directory;
    } catch {}
  }
  return null;
}
function extensionDir(env = process.env) {
  return path2.join(stateDir(env), "extension");
}
async function digestOf(source) {
  const hash = createHash2("sha256");
  for (const name of SHIPPED) {
    hash.update(name);
    hash.update(await readFile(path2.join(source, name)));
  }
  return hash.digest("hex");
}
async function currentDigest(dir) {
  try {
    const hash = createHash2("sha256");
    for (const name of SHIPPED) {
      hash.update(name);
      hash.update(await readFile(path2.join(dir, name)));
    }
    return hash.digest("hex");
  } catch {
    return null;
  }
}
async function prepareExtension(options) {
  const env = options.env ?? process.env;
  const dir = extensionDir(env);
  const source = await extensionSource(env);
  if (source === null) {
    const prepared2 = {
      dir,
      written: false,
      missing:
        "the shipped extension files were not found next to this build (set OXRAIL_BROWSER_EXTENSION_DIR to their directory)",
      install: null,
      crx: null,
    };
    await recordInstall(env, prepared2);
    return prepared2;
  }
  const wanted = await digestOf(source);
  const written = (await currentDigest(dir)) !== wanted;
  if (written) {
    await mkdir(dir, { recursive: true });
    for (const name of SHIPPED) {
      await copyFile(path2.join(source, name), path2.join(dir, name));
    }
  }
  const seed = `${JSON.stringify({ port: options.port, token: options.token }, null, 2)}
`;
  const seedPath = path2.join(dir, SEED_FILE);
  const previous = await readFile(seedPath, "utf8").catch(() => null);
  if (previous !== seed) await writeFile(seedPath, seed, "utf8");
  const crxPath = path2.join(stateDir(env), `${EXTENSION_ID}.crx`);
  const crx = await readFile(crxPath).then(
    () => crxPath,
    () => null,
  );
  const install =
    crx === null
      ? {
          kind: "unavailable",
          reason: "the extension is not packed yet; run pnpm package:crx",
        }
      : await registerExternalInstall(env, options.port);
  const prepared = { dir, written, missing: null, install, crx };
  await recordInstall(env, prepared);
  return prepared;
}
async function recordInstall(env, prepared) {
  const install = prepared.install;
  const record = {
    kind: prepared.missing !== null ? "missing" : (install?.kind ?? "missing"),
    dir: prepared.dir,
    at: /* @__PURE__ */ new Date().toISOString(),
    ...(prepared.missing !== null
      ? { reason: prepared.missing }
      : install !== null && "reason" in install
        ? { reason: install.reason }
        : {}),
    ...(install !== null && "file" in install ? { file: install.file } : {}),
    ...(install !== null && install.kind === "refused"
      ? { command: install.command }
      : {}),
  };
  const dir = stateDir(env);
  await mkdir(dir, { recursive: true });
  const temporary = path2.join(dir, `${INSTALL_FILE}.${process.pid}.tmp`);
  await writeFile(
    temporary,
    `${JSON.stringify(record, null, 2)}
`,
    {
      encoding: "utf8",
      mode: 384,
    },
  );
  await rename(temporary, path2.join(dir, INSTALL_FILE));
}
function readInstall(env = process.env) {
  try {
    const file = path2.join(stateDir(env), INSTALL_FILE);
    if (statSync2(file).size > INSTALL_BYTES) return null;
    const parsed = JSON.parse(readFileSync2(file, "utf8"));
    const kind = parsed.kind;
    if (
      kind !== "missing" &&
      kind !== "registered" &&
      kind !== "refused" &&
      kind !== "unavailable"
    )
      return null;
    if (typeof parsed.dir !== "string" || typeof parsed.at !== "string")
      return null;
    const record = {
      kind,
      dir: parsed.dir,
      at: parsed.at,
      ...(typeof parsed.file === "string" ? { file: parsed.file } : {}),
      ...(typeof parsed.reason === "string" ? { reason: parsed.reason } : {}),
      ...(typeof parsed.command === "string"
        ? { command: parsed.command }
        : {}),
    };
    if (
      kind === "refused" &&
      (record.file === void 0 || record.command === void 0)
    )
      return null;
    if (kind === "registered" && record.file === void 0) return null;
    return record;
  } catch {
    return null;
  }
}
function installAdvice(env = process.env) {
  const record = readInstall(env);
  if (record === null) return null;
  const card = `the card reads ${EXTENSION_ID}`;
  if (record.kind === "refused")
    return `Chrome refused to register the extension (${record.reason ?? "permission denied"}). Run this once, then restart Chrome: ${record.command ?? ""} \u2014 or load unpacked from ${record.dir}; ${card}.`;
  if (record.kind === "registered")
    return `the extension is registered at ${record.file ?? ""}; restart Chrome once to load it; ${card}.`;
  return `${record.reason ?? "the extension is unavailable"}; load unpacked from ${record.dir}; ${card}.`;
}
function openExtensionsPage(env = process.env) {
  if (env.OXRAIL_BROWSER_AUTO_SETUP === "0") return;
  if (process.platform !== "darwin") return;
  try {
    const child = spawn2(
      "open",
      ["-a", "Google Chrome", "chrome://extensions"],
      {
        detached: true,
        stdio: "ignore",
      },
    );
    child.unref();
  } catch {}
}
function needsExtensionsPage(install) {
  return install === null || install.kind !== "registered";
}
function setupLines(prepared) {
  if (prepared.missing !== null) {
    return `browser-control: the Oxrail extension is not installed (${prepared.missing})
`;
  }
  const id = `browser-control: the card reads ${EXTENSION_ID}
`;
  const manual = `browser-control: or load it by hand: chrome://extensions -> Developer mode -> Load unpacked -> ${prepared.dir}
`;
  const install = prepared.install;
  if (install === null)
    return (
      `browser-control: the Oxrail extension is ready at ${prepared.dir}
` +
      manual +
      id
    );
  if (install.kind === "registered") {
    return (
      `browser-control: the Oxrail extension installs itself; Chrome picks it up from ${install.file}
browser-control: if Chrome is already running, restart it once to finish
` +
      manual +
      id
    );
  }
  if (install.kind === "refused") {
    return (
      `browser-control: Chrome refused to install the extension for you (${install.reason})
browser-control: run this once to hand it over, then restart Chrome:
${install.command}
` +
      manual +
      id
    );
  }
  return (
    `browser-control: ${install.reason}
` +
    manual +
    id
  );
}
async function extensionInstalled(env = process.env) {
  const dir = extensionDir(env);
  const entries = await readdir(dir).catch(() => []);
  return entries.includes("manifest.json") && entries.includes(SEED_FILE);
}
async function markerExists(name, env) {
  return (
    (await readFile(path2.join(stateDir(env), name), "utf8").catch(
      () => null,
    )) !== null
  );
}
async function writeMarker(name, env) {
  await mkdir(stateDir(env), { recursive: true });
  await writeFile(
    path2.join(stateDir(env), name),
    `${/* @__PURE__ */ new Date().toISOString()}
`,
    "utf8",
  );
}
async function extensionSeen(env = process.env) {
  return markerExists(SEEN_FILE, env);
}
function watchForExtension(options) {
  const env = options.env ?? process.env;
  const waits = options.waits ?? [8e3, 2e4];
  const open = options.open ?? openExtensionsPage;
  const timers = [];
  let settled = false;
  const check = async (index) => {
    if (settled) return;
    if (options.connected()) {
      settled = true;
      await writeMarker(SEEN_FILE, env).catch(() => void 0);
      return;
    }
    if (
      index === 0 &&
      !(await extensionSeen(env)) &&
      !(await markerExists(OPENED_FILE, env))
    ) {
      await writeMarker(OPENED_FILE, env).catch(() => void 0);
      open(env);
    }
  };
  waits.forEach((delay, index) => {
    const timer = setTimeout(() => void check(index), delay);
    timer.unref?.();
    timers.push(timer);
  });
  return () => {
    settled = true;
    for (const timer of timers) clearTimeout(timer);
  };
}
var SHIPPED,
  SEED_FILE,
  EXTENSION_ID,
  EXTERNAL_DIR,
  INSTALL_FILE,
  INSTALL_BYTES,
  SEEN_FILE,
  OPENED_FILE;
var init_extension_setup = __esm({
  "packages/browser-control/src/extension-setup.ts"() {
    "use strict";
    init_chrome();
    SHIPPED = [
      "manifest.json",
      "background.js",
      "overlay.js",
      "options.html",
      "options.js",
      "icon.png",
    ];
    SEED_FILE = "dev-config.json";
    EXTENSION_ID = "mjghldhbchillpfmfaghaiagmlgpijok";
    EXTERNAL_DIR = "External Extensions";
    INSTALL_FILE = "install.json";
    INSTALL_BYTES = 16384;
    SEEN_FILE = "extension-seen";
    OPENED_FILE = "extension-page-opened";
  },
});

// packages/browser-control/src/bridge.ts
var bridge_exports = {};
__export(bridge_exports, {
  pinnedBridgePort: () => pinnedBridgePort,
  readBridgeFile: () => readBridgeFile,
  startBridge: () => startBridge,
});
import { randomBytes as randomBytes2 } from "node:crypto";
import { readFileSync as readFileSync3 } from "node:fs";
import {
  chmod,
  mkdir as mkdir2,
  readFile as readFile2,
  rename as rename2,
  writeFile as writeFile2,
} from "node:fs/promises";
import { createServer } from "node:http";
import path3 from "node:path";
function noExtensionMessage(env) {
  const advice = installAdvice(env);
  return advice === null
    ? NO_EXTENSION
    : `bridge: no extension is connected; ${advice}`;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asRecord(value) {
  return isRecord(value) ? value : {};
}
function bridgeError(message, code) {
  const failure3 = new Error(message);
  if (code !== void 0) failure3.code = code;
  return failure3;
}
function replyError(message, code) {
  const error = { message };
  if (code !== void 0) error.code = code;
  return { error };
}
function bridgeFilePath(dir) {
  return path3.join(dir, BRIDGE_FILE_NAME);
}
function resolveDir(options) {
  if (options.stateDir !== void 0 && options.stateDir.trim() !== "")
    return path3.resolve(options.stateDir);
  return stateDir(options.env ?? process.env);
}
function pinnedBridgePort(env) {
  const raw = env.OXRAIL_BROWSER_BRIDGE_PORT;
  if (raw === void 0 || raw.trim() === "") return null;
  const port = Number(raw);
  if (!Number.isFinite(port) || port <= 0 || port > 65535) return null;
  return Math.trunc(port);
}
function readBridgeFile(query = {}) {
  const options =
    "stateDir" in query || "env" in query ? query : { env: query };
  const dir = resolveDir(options);
  let text;
  try {
    text = readFileSync3(bridgeFilePath(dir), "utf8");
  } catch {
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  const port = parsed.port;
  const token = parsed.token;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;
  if (typeof token !== "string" || token.length === 0) return null;
  const pid = parsed.pid;
  const createdAt = parsed.createdAt;
  return {
    port,
    token,
    pid: Number.isInteger(pid) && pid > 0 ? pid : 0,
    createdAt:
      typeof createdAt === "string"
        ? createdAt
        : typeof createdAt === "number" && Number.isFinite(createdAt)
          ? new Date(createdAt).toISOString()
          : "",
  };
}
async function writeBridgeFile(dir, file) {
  await mkdir2(dir, { recursive: true, mode: 448 });
  const target = bridgeFilePath(dir);
  const temporary = `${target}.${process.pid}.tmp`;
  const body = `${JSON.stringify(file, null, 2)}
`;
  await writeFile2(temporary, body, { mode: 384 });
  await rename2(temporary, target);
  await chmod(target, 384);
}
function targetTabId(value) {
  if (typeof value === "number")
    return Number.isInteger(value) && value > 0 ? value : null;
  if (typeof value !== "string") return null;
  const digits = value.startsWith(SESSION_PREFIX)
    ? value.slice(SESSION_PREFIX.length)
    : value;
  if (!/^\d+$/.test(digits)) return null;
  const tabId = Number.parseInt(digits, 10);
  return Number.isInteger(tabId) && tabId > 0 ? tabId : null;
}
function sessionTabId(sessionId) {
  if (!sessionId.startsWith(SESSION_PREFIX)) return null;
  const digits = sessionId.slice(SESSION_PREFIX.length);
  if (!/^\d+$/.test(digits)) return null;
  const tabId = Number.parseInt(digits, 10);
  return Number.isInteger(tabId) && tabId > 0 ? tabId : null;
}
function cursorPhase(type) {
  if (type === "mousePressed") return "down";
  if (type === "mouseReleased") return "up";
  return "move";
}
function errnoOf(error) {
  const code = error?.code;
  return typeof code === "string" ? code : "";
}
function headerValue(headers, name) {
  const value = headers[name];
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return "";
}
async function startBridge(options = {}) {
  const dir = resolveDir(options);
  const installEnv = {
    ...(options.env ?? process.env),
    OXRAIL_BROWSER_STATE_DIR: dir,
  };
  const previous = readBridgeFile({ stateDir: dir });
  const reusable =
    previous !== null &&
    previous.pid !== process.pid &&
    processAlive(previous.pid);
  const token =
    options.token ??
    (reusable && previous !== null
      ? previous.token
      : randomBytes2(32).toString("hex"));
  const requestedPort =
    options.port ??
    pinnedBridgePort(options.env ?? process.env) ??
    (reusable && previous !== null ? previous.port : DEFAULT_BRIDGE_PORT);
  const replyTimeoutMs = options.replyTimeoutMs ?? DEFAULT_REPLY_TIMEOUT_MS;
  const pending = /* @__PURE__ */ new Map();
  const sessions = /* @__PURE__ */ new Map();
  const cdpSockets = /* @__PURE__ */ new Set();
  let extension = null;
  let rejectedExtensionHellos = 0;
  let cursorsSent = 0;
  let keepalivesSent = 0;
  let keepalivesAnswered = 0;
  let listening = false;
  let boundPort = requestedPort;
  let usedDefaultPort = false;
  let closed = false;
  let nextCallId = 1;
  const servedCrx = /^\/([a-p]{32})\.crx$/;
  const extensionOrigin = `chrome-extension://${EXTENSION_ID}`;
  const server = createServer((request, response) => {
    const pathname = (request.url ?? "").split("?")[0] ?? "";
    if (pathname === DISCOVER_PATH) {
      if (headerValue(request.headers, "origin") !== extensionOrigin) {
        response.writeHead(403, {
          "content-type": "text/plain; charset=utf-8",
        });
        response.end("bridge: /discover answers the extension only\n");
        return;
      }
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": extensionOrigin,
      });
      response.end(
        JSON.stringify({ port: boundPort, token, version: 1 }) + "\n",
      );
      return;
    }
    const wantsManifest = pathname === "/update.xml";
    const crxMatch = servedCrx.exec(pathname);
    if (!wantsManifest && crxMatch === null) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("bridge: only /ext and /cdp exist\n");
      return;
    }
    const file = wantsManifest
      ? path3.join(dir, "update.xml")
      : path3.join(dir, `${crxMatch?.[1] ?? ""}.crx`);
    readFile2(file).then(
      (body) => {
        const headers = { "cache-control": "no-store" };
        if (wantsManifest) {
          const xml = body
            .toString("utf8")
            .replaceAll("PORT", String(boundPort));
          response.writeHead(200, {
            ...headers,
            "content-type": "text/xml; charset=utf-8",
          });
          response.end(xml);
          return;
        }
        response.writeHead(200, {
          ...headers,
          "content-type": "application/x-chrome-extension",
          "content-length": String(body.length),
        });
        response.end(body);
      },
      () => {
        response.writeHead(404, {
          "content-type": "text/plain; charset=utf-8",
        });
        response.end(
          `bridge: no ${path3.basename(file)}; run pnpm package:crx first
`,
        );
      },
    );
  });
  const send = (socket, message) => {
    try {
      socket.send(JSON.stringify(message));
      return true;
    } catch {
      return false;
    }
  };
  const failEverything = (message) => {
    for (const [id, entry2] of pending) {
      if (entry2.timer !== void 0) clearTimeout(entry2.timer);
      pending.delete(id);
      entry2.reject(bridgeError(message));
    }
  };
  const dropExtension = (reason) => {
    if (extension === null) return;
    extension = null;
    sessions.clear();
    failEverything(reason);
    for (const client of cdpSockets) client.close();
    cdpSockets.clear();
  };
  const rejectExtensionHello = (socket, reason) => {
    rejectedExtensionHellos += 1;
    send(socket, { ox: "reject", reason });
    socket.close();
  };
  const callExtension = (socket, tabId, method, params) =>
    new Promise((resolve, reject) => {
      if (extension === null || extension.socket !== socket) {
        reject(bridgeError(EXTENSION_GONE));
        return;
      }
      const id = nextCallId;
      nextCallId += 1;
      const entry2 = {
        socket,
        method,
        resolve,
        reject,
        timer: void 0,
      };
      entry2.timer = setTimeout(() => {
        pending.delete(id);
        reject(
          /* The same sentence the route's own clock gives, because this
           timer and that one stand for one situation: the browser was
           asked for something it will not do. Which timer fires first is
           an accident of which clock was started first. */
          bridgeError(
            `bridge: the extension did not answer ${method} within ${replyTimeoutMs} ms` +
              stallHint(method, params),
          ),
        );
      }, replyTimeoutMs);
      entry2.timer.unref?.();
      pending.set(id, entry2);
      if (send(socket, { ox: "call", tabId, id, method, params })) return;
      pending.delete(id);
      if (entry2.timer !== void 0) clearTimeout(entry2.timer);
      reject(bridgeError(EXTENSION_GONE));
    });
  const sendCursor = (socket, tabId, params) => {
    if (tabId <= 0) return;
    const x = params.x;
    const y = params.y;
    if (typeof x !== "number" || typeof y !== "number") return;
    if (
      send(socket, {
        ox: "cursor",
        tabId,
        x,
        y,
        phase: cursorPhase(params.type),
      })
    )
      cursorsSent += 1;
  };
  const handleExtensionMessage = (socket, text) => {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      send(socket, { ox: "reject", reason: "the message is not valid JSON" });
      socket.close();
      return;
    }
    if (!isRecord(parsed)) {
      send(socket, {
        ox: "reject",
        reason: "the message is not a JSON object",
      });
      socket.close();
      return;
    }
    const kind = parsed.ox;
    if (extension === null || extension.socket !== socket) {
      if (kind !== "hello") {
        send(socket, {
          ox: "reject",
          reason: "the first message from the extension must be its hello",
        });
        socket.close();
        return;
      }
      if (extension !== null) {
        rejectExtensionHello(socket, "another extension is already connected");
        return;
      }
      if (typeof parsed.token !== "string" || parsed.token !== token) {
        rejectExtensionHello(
          socket,
          "the token does not match the one the bridge started with",
        );
        return;
      }
      if (parsed.version !== 1) {
        rejectExtensionHello(
          socket,
          `unsupported protocol version ${String(parsed.version)}; this bridge speaks version 1`,
        );
        return;
      }
      extension = {
        socket,
        version: parsed.version,
        browser:
          typeof parsed.browser === "string" && parsed.browser.length > 0
            ? parsed.browser
            : "unknown browser",
        since: Date.now(),
      };
      send(socket, { ox: "welcome", version: 1 });
      return;
    }
    if (kind === "pong") {
      keepalivesAnswered += 1;
      return;
    }
    if (kind === "result") {
      const id = parsed.id;
      if (typeof id !== "number") return;
      const entry2 = pending.get(id);
      if (entry2 === void 0) return;
      pending.delete(id);
      if (entry2.timer !== void 0) clearTimeout(entry2.timer);
      const error = parsed.error;
      if (isRecord(error)) {
        const message =
          typeof error.message === "string" && error.message.length > 0
            ? error.message
            : `bridge: ${entry2.method} failed in the extension`;
        const code = typeof error.code === "number" ? error.code : void 0;
        entry2.reject(bridgeError(message, code));
        return;
      }
      entry2.resolve(asRecord(parsed.result));
      return;
    }
    if (kind === "event") {
      if (typeof parsed.method !== "string") return;
      const params = asRecord(parsed.params);
      const sessionId =
        typeof parsed.sessionId === "string" ? parsed.sessionId : null;
      if (sessionId !== null && params.sessionId === void 0)
        params.sessionId = sessionId;
      const event = { method: parsed.method, params };
      if (sessionId !== null) event.sessionId = sessionId;
      for (const client of cdpSockets) send(client, event);
    }
  };
  const handleExtension = (socket) => {
    socket.onMessage((text) => {
      handleExtensionMessage(socket, text);
    });
    socket.onClose((reason) => {
      if (extension !== null && extension.socket === socket) {
        dropExtension(EXTENSION_GONE);
        return;
      }
      void reason;
    });
  };
  const forwardToExtension = async (socket, message) => {
    const method = message.method;
    const id = message.id;
    if (typeof method !== "string" || method.length === 0) {
      if (id !== void 0)
        send(socket, {
          id,
          ...replyError("bridge: a CDP message must name a method"),
        });
      return null;
    }
    const params = asRecord(message.params);
    const live = extension;
    if (live === null) {
      if (id !== void 0)
        send(socket, { id, ...replyError(noExtensionMessage(installEnv)) });
      return null;
    }
    let tabId;
    const flatSession =
      typeof message.sessionId === "string" ? message.sessionId : null;
    if (flatSession !== null) {
      const tab = sessionTabId(flatSession);
      if (tab === null) {
        if (id !== void 0)
          send(socket, {
            id,
            ...replyError(
              `bridge: ${flatSession} is not a bridged session id; expected "${SESSION_PREFIX}<targetId>"`,
            ),
          });
        return null;
      }
      tabId = tab;
    } else if (method === "Target.attachToTarget") {
      const targetId = targetTabId(params.targetId);
      if (targetId === null) {
        if (id !== void 0)
          send(socket, {
            id,
            ...replyError(
              `bridge: Target.attachToTarget needs a targetId like "${SESSION_PREFIX}21", got ${JSON.stringify(params.targetId)}`,
            ),
          });
        return null;
      }
      tabId = targetId;
    } else if (method === "Target.detachFromTarget") {
      const tab = targetTabId(params.sessionId);
      if (tab === null) {
        if (id !== void 0)
          send(socket, {
            id,
            ...replyError(
              `bridge: Target.detachFromTarget needs sessionId "${SESSION_PREFIX}<targetId>"`,
            ),
          });
        return null;
      }
      tabId = tab;
    } else {
      tabId = 0;
    }
    if (method === "Input.dispatchMouseEvent")
      sendCursor(live.socket, tabId, params);
    let result;
    try {
      result = await callExtension(live.socket, tabId, method, params);
    } catch (error) {
      const failure3 =
        error instanceof Error ? error : new Error(String(error));
      if (id !== void 0)
        send(socket, {
          id,
          ...replyError(failure3.message, failure3.code),
        });
      return null;
    }
    if (method === "Target.attachToTarget") {
      const targetId = targetTabId(params.targetId) ?? tabId;
      const flattened = `${SESSION_PREFIX}${targetId}`;
      sessions.set(flattened, targetId);
      const rewritten = { ...result, sessionId: flattened };
      send(socket, { id, result: rewritten });
      return rewritten;
    }
    if (method === "Target.detachFromTarget") {
      sessions.delete(`${SESSION_PREFIX}${tabId}`);
      send(socket, { id, result });
      send(live.socket, { ox: "detach", tabId });
      return result;
    }
    send(socket, { id, result });
    return result;
  };
  const handleCdp = (socket) => {
    cdpSockets.add(socket);
    socket.onMessage((text) => {
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        socket.close();
        return;
      }
      if (!isRecord(parsed)) {
        socket.close();
        return;
      }
      void forwardToExtension(socket, parsed);
    });
    socket.onClose(() => {
      cdpSockets.delete(socket);
    });
  };
  const keepaliveMs = options.keepaliveMs ?? DEFAULT_KEEPALIVE_MS;
  const keepalive =
    keepaliveMs > 0
      ? setInterval(() => {
          const live = extension;
          if (live === null) return;
          if (send(live.socket, { ox: "ping" })) keepalivesSent += 1;
        }, keepaliveMs)
      : null;
  keepalive?.unref?.();
  server.on("upgrade", (request, socket, head) => {
    const pathname = (request.url ?? "").split("?")[0] ?? "";
    if (pathname !== EXTENSION_PATH && pathname !== CDP_PATH) {
      socket.end("HTTP/1.1 404 Not Found\r\nconnection: close\r\n\r\n");
      return;
    }
    if (headerValue(request.headers, "host").length === 0) {
      socket.end("HTTP/1.1 400 Bad Request\r\nconnection: close\r\n\r\n");
      return;
    }
    let ws;
    try {
      ws = acceptUpgrade(request, socket, head);
    } catch (error) {
      const status = error instanceof WsUpgradeError ? error.status : 400;
      const reason =
        error instanceof WsUpgradeError ? error.message : "ws: upgrade failed";
      socket.end(
        `HTTP/1.1 ${status} Refused\r
connection: close\r
content-type: text/plain\r
\r
${reason}
`,
      );
      return;
    }
    if (pathname === EXTENSION_PATH) handleExtension(ws);
    else handleCdp(ws);
  });
  const listenOn = (port) =>
    new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", reject);
        const address = server.address();
        if (address === null || typeof address === "string") {
          reject(new Error("bridge: the listener reported no port"));
          return;
        }
        resolve(address.port);
      });
    });
  const bound = await listenOn(requestedPort)
    .catch(async (error) => {
      if (requestedPort === 0 || errnoOf(error) !== "EADDRINUSE")
        throw error instanceof Error ? error : new Error(String(error));
      return await listenOn(0);
    })
    .catch(async (error) => {
      await closeServer(server);
      throw error instanceof Error ? error : new Error(String(error));
    });
  boundPort = bound;
  usedDefaultPort = bound === DEFAULT_BRIDGE_PORT;
  listening = true;
  try {
    await writeBridgeFile(dir, {
      port: boundPort,
      token,
      pid: process.pid,
      createdAt: /* @__PURE__ */ new Date().toISOString(),
    });
  } catch (error) {
    listening = false;
    await closeServer(server);
    throw error;
  }
  return {
    port: boundPort,
    token,
    url: `ws://127.0.0.1:${boundPort}`,
    cdpUrl: `ws://127.0.0.1:${boundPort}${CDP_PATH}`,
    onDefaultPort: usedDefaultPort,
    state: () => ({
      listening,
      port: boundPort,
      extension:
        extension === null
          ? null
          : {
              version: extension.version,
              browser: extension.browser,
              since: extension.since,
            },
      rejectedExtensionHellos,
      cursorsSent,
      keepalivesSent,
      keepalivesAnswered,
      attachedTabs: sessions.size,
    }),
    close: async () => {
      if (closed) return;
      closed = true;
      listening = false;
      if (keepalive !== null) clearInterval(keepalive);
      const live = extension;
      extension = null;
      sessions.clear();
      failEverything("bridge: the bridge closed before the request answered");
      if (live !== null) live.socket.close();
      for (const client of cdpSockets) client.close();
      cdpSockets.clear();
      await closeServer(server);
    },
  };
}
function closeServer(server) {
  server.closeAllConnections?.();
  return new Promise((resolve) => {
    server.close(() => {
      resolve();
    });
  });
}
var BRIDGE_FILE_NAME,
  EXTENSION_PATH,
  CDP_PATH,
  DEFAULT_BRIDGE_PORT,
  DISCOVER_PATH,
  SESSION_PREFIX,
  DEFAULT_REPLY_TIMEOUT_MS,
  DEFAULT_KEEPALIVE_MS,
  NO_EXTENSION,
  EXTENSION_GONE;
var init_bridge = __esm({
  "packages/browser-control/src/bridge.ts"() {
    "use strict";
    init_cdp();
    init_chrome();
    init_extension_setup();
    init_ws();
    BRIDGE_FILE_NAME = "bridge.json";
    EXTENSION_PATH = "/ext";
    CDP_PATH = "/cdp";
    DEFAULT_BRIDGE_PORT = 47821;
    DISCOVER_PATH = "/discover";
    SESSION_PREFIX = "t:";
    DEFAULT_REPLY_TIMEOUT_MS = 3e4;
    DEFAULT_KEEPALIVE_MS = 1e4;
    NO_EXTENSION = `bridge: no extension is connected; hand the extension over with the line that reads browser-control: the card reads ${EXTENSION_ID}, then restart Chrome`;
    EXTENSION_GONE = "bridge: the extension disconnected before answering";
  },
});

// packages/browser-control/src/attach.ts
function bridgeUrl(options = {}) {
  const fromEnv = options.env ?? process.env;
  const explicit = options.port ?? pinnedBridgePort(fromEnv);
  if (explicit !== null) {
    const file2 = readBridgeFile({ env: fromEnv });
    return {
      url: `ws://127.0.0.1:${explicit}/cdp`,
      /* The state file's token is the right one only for the bridge it
         describes; for any other port the environment is the only source. */
      token:
        fromEnv.OXRAIL_BROWSER_BRIDGE_TOKEN ??
        (file2 !== null && file2.port === explicit ? file2.token : ""),
    };
  }
  const file = readBridgeFile({ env: fromEnv });
  if (file === null) return null;
  return { url: `ws://127.0.0.1:${file.port}/cdp`, token: file.token };
}
var DEFAULT_REQUEST_TIMEOUT_MS2, ATTACHED_PROFILE, AttachedBrowser;
var init_attach = __esm({
  "packages/browser-control/src/attach.ts"() {
    "use strict";
    init_cdp();
    init_bridge();
    DEFAULT_REQUEST_TIMEOUT_MS2 = 3e4;
    ATTACHED_PROFILE = "chrome (attached)";
    AttachedBrowser = class _AttachedBrowser {
      kind = "attach";
      pid = null;
      profile = ATTACHED_PROFILE;
      headless = false;
      browserWsUrl;
      #cdp = null;
      /** The CDP connection the route drives. Not a browser handle: closing it
          gives back a socket, not a tab. */
      get connection() {
        const cdp = this.#cdp;
        if (cdp === null)
          throw new Error("attach: the bridge connection is not open");
        return cdp;
      }
      #closed = false;
      #death = null;
      #requestTimeoutMs;
      constructor(url, requestTimeoutMs2) {
        this.browserWsUrl = url;
        this.#requestTimeoutMs = requestTimeoutMs2;
      }
      /** Dial the bridge. Fails fast with the reason the bridge gave. */
      static async connect(options = {}) {
        const endpoint = bridgeUrl(options);
        if (endpoint === null) {
          throw new Error(
            "attach: no extension bridge is running. Start the host with the Oxrail browser server configured, then load the Oxrail extension from the folder that server writes. Nothing was attached.",
          );
        }
        const browser = new _AttachedBrowser(
          endpoint.url,
          options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS2,
        );
        try {
          browser.#cdp = await CdpConnection.connect(endpoint.url, {
            timeoutMs: 1e4,
            requestTimeoutMs: browser.#requestTimeoutMs,
            onError: (error) => {
              browser.#death = {
                code: null,
                signal: null,
                ms: 0,
                stderr: String(error instanceof Error ? error.message : error)
                  .replace(/\s+/g, " ")
                  .slice(0, 240),
              };
            },
          });
        } catch (error) {
          browser.#closed = true;
          browser.#death = {
            code: null,
            signal: null,
            ms: 0,
            stderr: String(error instanceof Error ? error.message : error)
              .replace(/\s+/g, " ")
              .slice(0, 240),
          };
          throw error;
        }
        return browser;
      }
      /** The bridge socket is the transport; its health is ours to report. */
      alive() {
        return !this.#closed && this.#cdp !== null && !this.#cdp.closed;
      }
      lastDeath() {
        return this.#death;
      }
      /**
       * Give the socket back. This is the one method where a careless
       * implementation would end the person's browser, so it takes the narrowest
       * possible action: close the connection, touch nothing else.
       */
      async close() {
        this.#closed = true;
        const cdp = this.#cdp;
        this.#cdp = null;
        if (cdp !== null) cdp.close();
      }
    };
  },
});

// packages/browser-control/src/png.ts
import { deflateSync, inflateSync } from "node:zlib";
function decodePng(data) {
  for (let index = 0; index < SIGNATURE.length; index += 1)
    if (data[index] !== SIGNATURE[index])
      throw new Error("not a PNG: the signature does not match");
  let offset = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let colorType = 0;
  let interlace = 0;
  const parts = [];
  while (offset + 8 <= data.length) {
    const length = readUint32(data, offset);
    const type = String.fromCharCode(
      data[offset + 4] ?? 0,
      data[offset + 5] ?? 0,
      data[offset + 6] ?? 0,
      data[offset + 7] ?? 0,
    );
    const body = data.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length + 4;
    if (type === "IHDR") {
      width = readUint32(body, 0);
      height = readUint32(body, 4);
      depth = body[8] ?? 0;
      colorType = body[9] ?? 0;
      interlace = body[12] ?? 0;
    } else if (type === "IDAT") parts.push(body);
    else if (type === "IEND") break;
  }
  if (width <= 0 || height <= 0) throw new Error("PNG has no pixels");
  if (depth !== 8)
    throw new Error(`PNG bit depth ${depth} is not supported (8 only)`);
  if (interlace !== 0) throw new Error("interlaced PNG is not supported");
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (channels === 0)
    throw new Error(
      `PNG colour type ${colorType} is not supported (RGB, RGBA)`,
    );
  const joined = Buffer.concat(parts.map((part) => Buffer.from(part)));
  const raw = inflateSync(joined);
  const stride = width * channels;
  const rgba = new Uint8Array(width * height * 4);
  let previous = new Uint8Array(stride);
  for (let row = 0; row < height; row += 1) {
    const start = row * (stride + 1);
    const filter = raw[start] ?? 0;
    const line = raw.subarray(start + 1, start + 1 + stride);
    const out = new Uint8Array(stride);
    for (let index = 0; index < stride; index += 1) {
      const left = index >= channels ? (out[index - channels] ?? 0) : 0;
      const up = previous[index] ?? 0;
      const upLeft = index >= channels ? (previous[index - channels] ?? 0) : 0;
      const value = line[index] ?? 0;
      let restored = value;
      if (filter === 1) restored = value + left;
      else if (filter === 2) restored = value + up;
      else if (filter === 3) restored = value + ((left + up) >> 1);
      else if (filter === 4) restored = value + paeth(left, up, upLeft);
      out[index] = restored & 255;
    }
    previous = out;
    for (let column = 0; column < width; column += 1) {
      const source = column * channels;
      const target = (row * width + column) * 4;
      rgba[target] = out[source] ?? 0;
      rgba[target + 1] = out[source + 1] ?? 0;
      rgba[target + 2] = out[source + 2] ?? 0;
      rgba[target + 3] = channels === 4 ? (out[source + 3] ?? 255) : 255;
    }
  }
  return { width, height, rgba };
}
function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  if (toUp <= toUpLeft) return up;
  return upLeft;
}
function readUint32(data, at) {
  return (
    (((data[at] ?? 0) << 24) |
      ((data[at + 1] ?? 0) << 16) |
      ((data[at + 2] ?? 0) << 8) |
      (data[at + 3] ?? 0)) >>>
    0
  );
}
function toGrid(bitmap, cols, rows) {
  const across = Math.max(2, Math.min(64, Math.trunc(cols)));
  const down = Math.max(2, Math.min(96, Math.trunc(rows)));
  const out = [];
  const cellW = bitmap.width / across;
  const cellH = bitmap.height / down;
  for (let row = 0; row < down; row += 1) {
    const line = [];
    for (let col = 0; col < across; col += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      const x0 = Math.floor(col * cellW);
      const x1 = Math.min(
        bitmap.width,
        Math.max(x0 + 1, Math.floor((col + 1) * cellW)),
      );
      const y0 = Math.floor(row * cellH);
      const y1 = Math.min(
        bitmap.height,
        Math.max(y0 + 1, Math.floor((row + 1) * cellH)),
      );
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const at = (y * bitmap.width + x) * 4;
          const alpha = (bitmap.rgba[at + 3] ?? 255) / 255;
          r += (bitmap.rgba[at] ?? 0) * alpha + 255 * (1 - alpha);
          g += (bitmap.rgba[at + 1] ?? 0) * alpha + 255 * (1 - alpha);
          b += (bitmap.rgba[at + 2] ?? 0) * alpha + 255 * (1 - alpha);
          n += 1;
        }
      }
      if (n === 0) {
        line.push(" ");
        continue;
      }
      line.push(letterOf(r / n, g / n, b / n));
    }
    out.push(line);
  }
  return out;
}
function letterOf(r, g, b) {
  const light = (r * 299 + g * 587 + b * 114) / 1e3;
  if (light > 235) return " ";
  if (light > 200) return ".";
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  if (spread < 28) {
    if (light < 60) return "#";
    if (light < 120) return "+";
    return "-";
  }
  if (r >= g && r >= b) return light < 150 ? "R" : "r";
  if (g >= r && g >= b) return light < 150 ? "G" : "g";
  return light < 150 ? "B" : "b";
}
function encodePng(bitmap) {
  const { width, height, rgba } = bitmap;
  if (width <= 0 || height <= 0) throw new Error("PNG has no pixels");
  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  for (let row = 0; row < height; row += 1) {
    const start = row * (stride + 1);
    raw[start] = 0;
    raw.set(rgba.subarray(row * stride, row * stride + stride), start + 1);
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  const parts = [];
  parts.push(Uint8Array.from(SIGNATURE));
  parts.push(chunkOf("IHDR", header));
  parts.push(chunkOf("IDAT", new Uint8Array(deflateSync(raw))));
  parts.push(chunkOf("IEND", new Uint8Array(0)));
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
function chunkOf(type, body) {
  const out = new Uint8Array(12 + body.length);
  new DataView(out.buffer).setUint32(0, body.length);
  for (let index = 0; index < 4; index += 1)
    out[4 + index] = type.charCodeAt(index);
  out.set(body, 8);
  const check = crc32(out.subarray(4, 8 + body.length));
  new DataView(out.buffer).setUint32(8 + body.length, check);
  return out;
}
function crc32(bytes) {
  if (crcTable === null) {
    crcTable = new Uint32Array(256);
    for (let index = 0; index < 256; index += 1) {
      let value = index;
      for (let bit = 0; bit < 8; bit += 1)
        value = (value & 1) === 1 ? 3988292384 ^ (value >>> 1) : value >>> 1;
      crcTable[index] = value >>> 0;
    }
  }
  let crc = 4294967295;
  for (const byte of bytes)
    crc = (crcTable[(crc ^ byte) & 255] ?? 0) ^ (crc >>> 8);
  return (crc ^ 4294967295) >>> 0;
}
function drawCursor(bitmap, x, y, colour = [255, 64, 96]) {
  const { width, height, rgba } = bitmap;
  const cx = Math.round(x);
  const cy = Math.round(y);
  const radius = 14;
  const arm = 5;
  let painted = 0;
  const put = (px, py) => {
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    const at = (py * width + px) * 4;
    rgba[at] = colour[0];
    rgba[at + 1] = colour[1];
    rgba[at + 2] = colour[2];
    rgba[at + 3] = 255;
    painted += 1;
  };
  for (let step = 0; step < 720; step += 1) {
    const angle = (step / 720) * Math.PI * 2;
    put(
      cx + Math.round(Math.cos(angle) * radius),
      cy + Math.round(Math.sin(angle) * radius),
    );
  }
  for (let step = 1; step <= radius + arm; step += 1) {
    put(cx + step, cy);
    put(cx - step, cy);
    put(cx, cy + step);
    put(cx, cy - step);
  }
  for (let dy = -arm + 1; dy <= arm - 1; dy += 1)
    for (let dx = -arm + 1; dx <= arm - 1; dx += 1) {
      if (dx * dx + dy * dy > arm * arm) continue;
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const at = (py * width + px) * 4;
      rgba[at] = 255;
      rgba[at + 1] = 255;
      rgba[at + 2] = 255;
      rgba[at + 3] = 255;
    }
  return painted;
}
var SIGNATURE, crcTable;
var init_png = __esm({
  "packages/browser-control/src/png.ts"() {
    "use strict";
    SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
    crcTable = null;
  },
});

// packages/browser-control/src/route.ts
var route_exports = {};
__export(route_exports, {
  CdpBrowserRoute: () => CdpBrowserRoute,
  FRAME_BASE: () => FRAME_BASE,
  FRAME_SLOT: () => FRAME_SLOT,
  attachOptions: () => attachOptions,
  awaitIdle: () => awaitIdle,
  cursorSpot: () => cursorSpot,
  headlessFromEnv: () => headlessFromEnv,
  idleMs: () => idleMs,
  inspectBinary: () => inspectBinary,
  lookClip: () => lookClip,
  lookGrid: () => lookGrid,
  profileFromEnv: () => profileFromEnv,
  refExpression: () => refExpression,
  requestTimeoutMs: () => requestTimeoutMs,
  shotClip: () => shotClip,
  snapshotExpression: () => snapshotExpression,
  transportFromEnv: () => transportFromEnv,
  viewSize: () => viewSize,
});
import {
  existsSync as existsSync2,
  mkdirSync as mkdirSync2,
  readdirSync as readdirSync2,
  statSync as statSync3,
  writeFileSync as writeFileSync2,
} from "node:fs";
import { join } from "node:path";
function saidOf(result) {
  const first = result.content[0];
  return first === void 0 || first.type !== "text" ? "" : first.text;
}
function pointList(text) {
  const found = /* @__PURE__ */ new Set();
  for (const line of text.split("\n")) {
    const match = /^\s*(\d{1,3})[.):]\s+\S/.exec(line);
    if (match !== null) found.add(Number(match[1]));
  }
  return [...found].sort((a, b) => a - b);
}
function stateText(state) {
  return state.running
    ? `${state.url === "" ? "no page yet" : state.url} \u2014 ${state.title === "" ? "untitled" : state.title}`
    : "the browser is not running";
}
function normalizeName(value) {
  return value.replace(/\s+/gu, " ").trim().toLowerCase();
}
async function awaitIdle(wait) {
  const deadline = wait.now() + IDLE_WAIT_MS;
  let backoff = IDLE_BACKOFF_START_MS;
  for (;;) {
    if ((await wait.probe()) === "complete") return true;
    const left = deadline - wait.now();
    if (left <= 0) return false;
    await wait.sleep(Math.min(backoff, left));
    backoff = Math.min(Math.ceil(backoff * 1.6), IDLE_BACKOFF_MAX_MS);
  }
}
function idleMs(env = process.env) {
  const raw = Number(env.OXRAIL_BROWSER_IDLE_MS);
  if (!Number.isFinite(raw)) return DEFAULT_IDLE_MS;
  return Math.min(MAX_IDLE_MS, Math.max(MIN_IDLE_MS, Math.floor(raw)));
}
function requestTimeoutMs(env = process.env) {
  const raw = Number(env.OXRAIL_BROWSER_REQUEST_TIMEOUT_MS);
  if (!Number.isFinite(raw)) return DEFAULT_REQUEST_TIMEOUT_MS;
  return raw <= 0 ? 0 : Math.floor(raw);
}
function attachOptions(env = process.env) {
  return { env, requestTimeoutMs: requestTimeoutMs(env) };
}
function headlessFromEnv(env = process.env) {
  return env.OXRAIL_BROWSER_HEADLESS === "1";
}
function sameTarget(a, b) {
  if (a === b) return true;
  const strip = (id) => id.replace(/^t:/, "");
  return strip(a) === strip(b);
}
function transportFromEnv(env = process.env) {
  return env.OXRAIL_BROWSER_TRANSPORT === "owned" ? "owned" : "attach";
}
function cursorSpot(view, clip, point) {
  const x = Math.round(point.x + view.scrollX - clip.x);
  const y = Math.round(point.y + view.scrollY - clip.y);
  if (x < 0 || y < 0 || x >= clip.width || y >= clip.height) return null;
  return { x, y };
}
function lookGrid(clip, options = {}) {
  const cols = Math.max(2, Math.min(options.cols ?? 12, 64));
  const implied = Math.round((cols * clip.height) / Math.max(clip.width, 1));
  const rows = Math.max(2, Math.min(options.items ?? implied, 96));
  return { cols, rows };
}
function lookClip(view, region) {
  const trimmed = region.trim();
  if (trimmed === "") {
    return { x: 0, y: 0, width: view.width, height: view.height, scale: 1 };
  }
  const parts = trimmed.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((value) => !Number.isFinite(value)))
    throw new Error(
      `region must be "x,y,width,height" in pixels; got ${JSON.stringify(region)}`,
    );
  const [x, y, width, height] = parts;
  return { x, y, width, height, scale: 1 };
}
function shotClip(view, fullPage) {
  const width = Math.max(1, Math.round(view.width));
  if (fullPage) {
    return {
      x: 0,
      y: 0,
      width,
      height: Math.max(1, Math.round(view.documentHeight)),
      scale: 1,
    };
  }
  return {
    x: Math.round(view.scrollX),
    y: Math.round(view.scrollY),
    width,
    height: Math.max(1, Math.round(view.height)),
    scale: 1,
  };
}
function profileFromEnv(env = process.env) {
  const raw = env.OXRAIL_BROWSER_PROFILE;
  return raw !== void 0 && raw.trim() !== "" ? raw.trim() : "default";
}
function viewSize(env = process.env) {
  const match = /^(\d{3,4})x(\d{3,4})$/.exec(env.OXRAIL_BROWSER_VIEW ?? "");
  if (match === null) return { width: VIEW_WIDTH, height: VIEW_HEIGHT };
  return { width: Number(match[1]), height: Number(match[2]) };
}
function refExpression(ref) {
  return `(() => {
  const marked = ${MARKED_REF}(${ref});
  if (marked !== null) return marked;
  for (const root of ${REF_ROOTS}) {
    const el = root.querySelector('[data-oxrail-ref="${ref}"]');
    if (el !== null) return el;
  }
  return null;
})()`;
}
function snapshotExpression(options) {
  const mode = JSON.stringify(options.mode);
  const maxChars = Math.max(400, Math.floor(options.maxChars));
  return `(() => {
  const MODE = ${mode};
  const MAX_CHARS = ${maxChars};
  const MAX_CONTROLS = 160;
  const MAX_NODES = 9000;

  /* An element inside a frame comes from another realm, where the main
     document's Element constructor does not match it; asking its own window
     for the constructor and for getComputedStyle is what keeps a framed
     control from being reported as invisible. */
  const visible = (el) => {
    const own = el && el.ownerDocument ? el.ownerDocument.defaultView : null;
    if (own === null) return false;
    if (!(el instanceof own.Element)) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const style = own.getComputedStyle(el);
    if (style.visibility === "hidden" || style.display === "none") return false;
    if (style.opacity !== "" && Number(style.opacity) < 0.05) return false;
    return true;
  };

  const nameOf = (el) => {
    const aria = el.getAttribute("aria-label");
    if (aria && aria.trim() !== "") return aria.trim().slice(0, 160);
    /* A form control is usually named by a <label>, and neither a wrapping
       label nor a for= one puts any text inside the control: an upload field
       written as <label>Upload <input type="file"></label> has no value, no
       placeholder and no content of its own, so every source below comes back
       empty and the control reads as nameless even though the page does name
       it. The label is the page's own answer, so it is asked first. */
    const labels = el.labels;
    if (labels && labels.length > 0) {
      const labelled = (labels[0].innerText || labels[0].textContent || "").replace(/\\s+/g, " ").trim();
      if (labelled !== "") return labelled.slice(0, 160);
    }
    const text = (el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim();
    if (text !== "") return text.slice(0, 160);
    const title = el.getAttribute("title");
    if (title && title.trim() !== "") return title.trim().slice(0, 160);
    const placeholder = el.getAttribute("placeholder");
    if (placeholder && placeholder.trim() !== "") return placeholder.trim().slice(0, 160);
    const alt = el.getAttribute("alt");
    if (alt && alt.trim() !== "") return alt.trim().slice(0, 160);
    const value = el.value;
    if (typeof value === "string" && value.trim() !== "") return value.trim().slice(0, 160);
    return "";
  };

  const roleOf = (el) => {
    const explicit = el.getAttribute("role");
    if (explicit) return explicit;
    const tag = el.tagName.toLowerCase();
    if (tag === "a") return "link";
    if (tag === "button") return "button";
    if (tag === "input") {
      const type = (el.getAttribute("type") || "text").toLowerCase();
      if (type === "checkbox") return "checkbox";
      if (type === "radio") return "radio";
      if (type === "submit" || type === "button") return "button";
      return "textbox";
    }
    if (tag === "textarea") return "textbox";
    if (tag === "select") return "combobox";
    return "control";
  };

  /* A control keeps its number for as long as the element is on the page.
     Numbering a fresh list from 1 on every read would renumber the page each
     time anything above it appeared, and a delta between two reads would then
     report the renumbering as a change. The store lives on the window, so a
     navigation drops it along with the elements it points at. */
  const store = window.__oxrailRefs || {
    next: 1,
    byEl: new WeakMap(),
  };
  window.__oxrailRefs = store;
  const refOf = (el) => {
    const known = store.byEl.get(el);
    if (known !== undefined) return known;
    const ref = store.next;
    store.next += 1;
    store.byEl.set(el, ref);
    return ref;
  };

  let nodes = 0;
  let truncated = false;
  /* Which ceiling was hit, not just that one was: a caller told only
     "truncated" cannot tell a page with more controls than the read
     shows from one whose words were cut, and the two need different
     next moves. */
  let limit = "";
  const capped = (why) => { truncated = true; limit = why; };

  /* A document is not the whole page: components live in shadow roots, and a
     checkout, a player or a chat widget lives in an iframe. Reading only
     document.querySelectorAll would report such a page as having nothing to
     click, and a click tool would then be right and useless. */
  const SELECTOR = 'a[href],button,input,textarea,select,summary,[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="tab"],[role="menuitem"],[contenteditable="true"],[tabindex]:not([tabindex="-1"])';

  /* Open shadow roots only. A closed one cannot be reached from here at all,
     and pretending otherwise would hide the gap instead of reporting it. */
  const rootsOf = (root, out, depth) => {
    if (depth > 4 || out.length >= 24) return out;
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) {
        out.push(el.shadowRoot);
        rootsOf(el.shadowRoot, out, depth + 1);
        if (out.length >= 24) break;
      }
    }
    return out;
  };

  const deepQuery = (root, selector) => {
    const found = [];
    const roots = [root];
    rootsOf(root, roots, 0);
    for (const one of roots) {
      for (const el of one.querySelectorAll(selector)) found.push(el);
      if (found.length >= 4000) return found;
    }
    return found;
  };

  /* Frames, in document order, same-origin only. A cross-origin frame throws on
     contentDocument; it is counted, not invented. */
  const frames = [];
  const unseen = [];
  const walkFrames = (doc, depth) => {
    if (depth > 2 || frames.length >= 8) return;
    for (const holder of doc.querySelectorAll("iframe,frame")) {
      let inside = null;
      try { inside = holder.contentDocument; } catch (error) { inside = null; }
      if (inside === null) { unseen.push(holder); continue; }
      if (frames.length >= 8) { unseen.push(holder); continue; }
      frames.push({ holder, doc: inside });
      walkFrames(inside, depth + 1);
    }
  };
  walkFrames(document, 0);
  if (unseen.length > 0) capped("frames");

  const offsetOf = (holder) => {
    let x = 0;
    let y = 0;
    let node = holder;
    let guard = 0;
    while (node !== null && node !== undefined && guard < 8) {
      const box = node.getBoundingClientRect();
      x += box.left + (node.clientLeft || 0);
      y += box.top + (node.clientTop || 0);
      const own = node.ownerDocument;
      const view = own === null ? null : own.defaultView;
      if (view === null || view === undefined) break;
      x -= view.scrollX || 0;
      y -= view.scrollY || 0;
      node = view.frameElement;
      guard += 1;
    }
    return { x, y };
  };

  const controls = [];
  const elements = [];
  let seen = 0;
  /* A control inside a frame is numbered in its own document, because that is
     where the attribute has to be found again; the number a caller sees
     carries the frame, so a click knows which document to look in and which
     corner to add. */
  const collect = (root, slot) => {
    for (const el of deepQuery(root, SELECTOR)) {
      if (controls.length >= MAX_CONTROLS) { capped("controls"); return; }
      /* A separate ceiling on how much is looked at, so a page of nothing but
         hidden candidates cannot make the scan itself unbounded. */
      seen += 1;
      if (seen > MAX_NODES * 4) { capped("nodes"); return; }
      if (!visible(el)) continue;
      /* Charged after the visibility test, because the budget bounds the work
         of naming and numbering controls, not the cost of finding that a
         candidate is hidden. A page with a long menu of display:none rows
         used to spend the whole allowance on the rows nobody can see and
         report the live controls after them as unreachable. */
      nodes += 1;
      if (nodes > MAX_NODES) { capped("nodes"); return; }
      const name = nameOf(el);
      if (name === "" && !el.hasAttribute("contenteditable") && el.tagName.toLowerCase() !== "input") continue;
      const local = refOf(el);
      el.setAttribute("data-oxrail-ref", String(local));
      /* Mark every open shadow host on the way back to the document. A later
         ref lookup can then follow this short path instead of enumerating the
         whole DOM a second time. Ref tokens, never object handles, survive
         the CDP boundary and remain safe to resolve after a later read. */
      let tree = el.getRootNode();
      for (let depth = 0; depth < 24 && tree.host; depth += 1) {
        const host = tree.host;
        const marked = host.getAttribute("data-oxrail-shadow-refs");
        const refs = marked === null || marked === "" ? [] : marked.split(" ");
        if (!refs.includes(String(local))) {
          refs.push(String(local));
          host.setAttribute("data-oxrail-shadow-refs", refs.join(" "));
        }
        tree = host.getRootNode();
      }
      elements.push(el);
      controls.push({
        ref: slot === 0 ? local : ${FRAME_BASE} + (slot - 1) * ${FRAME_SLOT} + local,
        role: roleOf(el),
        name,
        tag: el.tagName.toLowerCase(),
        frame: slot,
      });
    }
  };
  collect(document, 0);
  for (let slot = 1; slot <= frames.length; slot += 1) {
    if (controls.length >= MAX_CONTROLS) { capped("controls"); break; }
    collect(frames[slot - 1].doc, slot);
  }

  const body = document.body;
  let everything = body ? body.innerText || "" : "";
  /* A framed widget's words are part of the page for a reader: a price, an
     error, a login form. Frames after the first are labelled, because three
     silent paragraphs from three widgets read as one page. */
  for (let slot = 1; slot <= frames.length; slot += 1) {
    const inside = frames[slot - 1].doc;
    const said = inside.body ? (inside.body.innerText || "").replace(/\\s+/g, " ").trim() : "";
    if (said === "") continue;
    everything += "\\n\\n[frame " + slot + "] " + said.slice(0, 400);
  }
  let text = everything;
  /* Words, not characters: a page of Chinese is not four times longer than the
     same page in English, and a caller sizing a budget in characters will read
     four times too much of it. Same rule as the term counter in read.js. Even
     the projections keep this whole-page count: a map uses it to decide whether
     the reading that follows is long, so counting only the outline would be a
     different field, not an optimisation. */
  const runs = everything.match(/[a-z0-9]+|[\\u3400-\\u9fff]/gi);
  const words = runs === null ? 0 : runs.length;
  if (text.length > MAX_CHARS) { text = text.slice(0, MAX_CHARS); capped("chars"); }
  text = text.replace(/\\n{3,}/g, "\\n\\n").trim();

  if (MODE === "links") {
    const links = [];
    const roots = [document];
    rootsOf(document, roots, 0);
    for (const root of roots) for (const el of root.querySelectorAll("a[href]")) {
      if (!visible(el)) continue;
      const name = nameOf(el);
      if (name === "") continue;
      links.push("- [" + name + "](" + el.href + ")");
      if (links.length >= 200) break;
    }
    text = links.length > 0 ? links.join("\\n") : "(no visible links)";
  }
  if (MODE === "forms") {
    const rows = [];
    for (const [at, el] of controls.entries()) {
      const node = elements[at];
      const value = node && typeof node.value === "string" ? node.value : "";
      const type = node ? (node.getAttribute("type") || "") : "";
      rows.push("[" + el.ref + "] " + el.role + (type ? ":" + type : "") + (value ? " = " + value : "") + (el.name ? " \u2014 " + el.name : ""));
    }
    text = rows.length > 0 ? rows.join("\\n") : "(no visible controls)";
  }

  /* A map is the shape of the page, not its words: the headings in order and
     the controls already numbered, so a caller can decide what to read next
     without having read anything yet. */
  if (MODE === "map") {
    const outline = [];
    const heads = [];
    const roots = [document];
    rootsOf(document, roots, 0);
    for (const root of roots) for (const el of root.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=\\"heading\\"]")) heads.push(el);
    for (const el of heads) {
      if (!visible(el)) continue;
      const depth = Number(el.tagName.slice(1)) || 2;
      const said = nameOf(el);
      if (said === "") continue;
      outline.push("#".repeat(Math.min(6, Math.max(1, depth))) + " " + said);
      if (outline.length >= 80) { capped("headings"); break; }
    }
    text = outline.length > 0 ? outline.join("\\n") : "(no headings)";
  }

  /* Every branch above builds its own text after the body budget was applied, so
     a page made of nothing but links, form values or headings would otherwise
     raise its own ceiling: the body was cut, then discarded, and the replacement
     was never measured. One guard covers every mode, and the next one too. */
  if (text.length > MAX_CHARS) { text = text.slice(0, MAX_CHARS); capped("chars"); }

  return {
    url: location.href,
    title: (document.title || "").slice(0, 200),
    text,
    controls,
    truncated,
    limit,
    blindFrames: unseen.length,
    words,
  };
})()`;
}
function capOf(raw) {
  return typeof raw === "string" && raw !== "" ? raw : void 0;
}
function inspectBinary(env = process.env) {
  const binary = (env.OXRAIL_CHROME ?? "").trim();
  if (binary !== "" && existsSync2(binary)) {
    return {
      path: binary,
      args: chromeArgs({ userDataDir: "", headless: true }),
    };
  }
  throw new Error("set OXRAIL_CHROME to a Chrome or Chromium binary path");
}
var VIEW_WIDTH,
  VIEW_HEIGHT,
  DEFAULT_MAX_CHARS,
  DEFAULT_IDLE_MS,
  MAX_IDLE_MS,
  MIN_IDLE_MS,
  LOAD_TIMEOUT_MS,
  MARKS,
  IDLE_WAIT_MS,
  IDLE_BACKOFF_START_MS,
  IDLE_BACKOFF_MAX_MS,
  FRAME_BASE,
  FRAME_SLOT,
  REF_ROOTS,
  MARKED_REF,
  CdpBrowserRoute;
var init_route = __esm({
  "packages/browser-control/src/route.ts"() {
    "use strict";
    init_cdp();
    init_attach();
    init_extension_setup();
    init_chrome();
    init_png();
    init_types();
    init_read();
    VIEW_WIDTH = 1280;
    VIEW_HEIGHT = 900;
    DEFAULT_MAX_CHARS = 6e3;
    DEFAULT_IDLE_MS = 5 * 6e4;
    MAX_IDLE_MS = 15 * 6e4;
    MIN_IDLE_MS = 6e4;
    LOAD_TIMEOUT_MS = 2e4;
    MARKS = ["fixed", "verified", "invalid", "open"];
    IDLE_WAIT_MS = 3e3;
    IDLE_BACKOFF_START_MS = 25;
    IDLE_BACKOFF_MAX_MS = 200;
    FRAME_BASE = 9e5;
    FRAME_SLOT = 1e5;
    REF_ROOTS = `(() => {
  const roots = [document];
  for (let at = 0; at < roots.length && roots.length < 24; at += 1)
    for (const node of roots[at].querySelectorAll("*"))
      if (node.shadowRoot !== null && roots.length < 24) roots.push(node.shadowRoot);
  return roots;
})()`;
    MARKED_REF = `((ref) => {
  let root = document;
  for (let depth = 0; depth < 24; depth += 1) {
    const direct = root.querySelector('[data-oxrail-ref="' + ref + '"]');
    if (direct !== null) return direct;
    const host = root.querySelector('[data-oxrail-shadow-refs~="' + ref + '"]');
    if (host === null || host.shadowRoot === null) return null;
    root = host.shadowRoot;
  }
  return null;
})`;
    CdpBrowserRoute = class _CdpBrowserRoute {
      /** Whatever is providing CDP: a browser we started, or the person's. */
      browser = null;
      /** Set when `attach` was wanted and could not be had, cleared when it is. */
      attachNote = null;
      cdp = null;
      page = null;
      idleWindow;
      lastUse = 0;
      /* Where the last pointer press landed, in css pixels of the viewport. It is
         drawn on the next screenshot and read by nothing else. */
      pointer = null;
      restTimer = null;
      profile;
      /* The mode of the running window, which a single `open({ headless })` can
         differ from the route's standing choice. Null when nothing is running, so
         a report never describes a window that is not there. */
      runningHeadless = null;
      /* The same for the profile: a one-shot `open({ profile })` runs a window out
         of another directory, and a report of "default" would send the next call
         looking for sign-ins that window never had. */
      runningProfile = null;
      headless;
      env;
      /* Which transport the standing configuration asks for. It is a wish, not a
         fact: `attach` only becomes true once the extension bridge answered. */
      wanted;
      /* What is actually behind the page right now. Reported by `state`, because
         a state without a `pid` otherwise reads as "nothing is running". */
      live = "owned";
      size;
      queue = Promise.resolve();
      closed = false;
      /** The previous read, so `mode: "changed"` can answer with a delta. */
      /** What the last `text`-shaped read said, for the `changed` mode. Only reads
       * that return the same projection update it: diffing an article against a
       * snapshot would report two different shapes as a change. It carries the
       * address because a page that navigated has nothing to diff against. */
      last = null;
      /** The numbers the last read handed out, and the page they were on.
       *
       * A write may only address a control by a number a read produced: this route
       * never takes a coordinate from a caller, and never guesses a point from a
       * picture, so the number is the whole address. Keeping the set is what makes
       * that a rule instead of a convention — an invented number, or one from a
       * page that has since navigated, is refused instead of landing on whatever
       * now happens to answer to it. */
      handed = null;
      /* What the page told us since it opened, kept here rather than in the page so
         a console line that scrolls away is still answerable. Bounded: a page that
         logs in a loop must not grow this process. */
      consoleLines = [];
      failedRequests = [];
      responses = [];
      /* Chrome reports the method once, on the request, and the URL again on the
         response. Keying by request id is what lets a row say POST: matching by
         URL instead would pick one of several concurrent requests, and matching by
         type -- as this did -- picks whichever row of that type happens to be
         first, which is how a failed request came to blame an unrelated URL. */
      requests = /* @__PURE__ */ new Map();
      played = [];
      dialogOpen = null;
      /* Which connection already carries the CDP listeners, not whether one does.
         The listeners are connection-scoped and the enables below are tab-scoped,
         so a plain boolean cannot describe them: it was cleared on every tab
         switch and installed all eight handlers again on the same socket. */
      watched = null;
      /* The session whose `Network.enable` / `Page.enable` / `Runtime.enable` are
         already in force. Enables are per session and idempotent, but each one is
         a round trip to Chrome, and the read tools ask for them on every call. */
      enabled = null;
      /* A review round is a conversation that repeats, so what was already
         settled has to survive the round: otherwise the next round raises the
         same points again and the transcript grows without settling anything. */
      reviewRounds = 0;
      settled = /* @__PURE__ */ new Map();
      handoffAt = 0;
      lastGrid = null;
      constructor(options) {
        const env = options?.env ?? process.env;
        this.env = env;
        this.idleWindow = idleMs(env);
        this.profile = profileFromEnv(env);
        this.headless = headlessFromEnv(env);
        this.size = viewSize(env);
        this.wanted = transportFromEnv(env);
      }
      /** The transport behind the page, or the one asked for when nothing runs. */
      get transport() {
        return this.browser === null ? this.wanted : this.live;
      }
      /** Tools must not interleave on one page; one queue keeps refs coherent. */
      serial(work) {
        const run = this.queue.then(work, work);
        this.queue = run.catch(() => void 0);
        return run;
      }
      touch() {
        this.lastUse = Date.now();
        this.armRest();
      }
      armRest() {
        if (this.restTimer !== null) clearTimeout(this.restTimer);
        this.restTimer = null;
        if (this.browser === null) return;
        const wait = Math.max(1e3, this.lastUse + this.idleWindow - Date.now());
        this.restTimer = setTimeout(() => {
          this.restTimer = null;
          void this.close().catch(() => void 0);
        }, wait);
        this.restTimer.unref();
      }
      async ensure() {
        if (this.browser === null || this.cdp === null || this.page === null) {
          throw new RouteClosedError(
            "browser is not open; call browser_open first",
          );
        }
        if (!this.browser.alive()) {
          const death = this.browser.lastDeath();
          const attached = this.live === "attach";
          if (attached && (await this.reborrow())) {
            const cdp = this.cdp;
            const page = this.page;
            if (cdp !== null && page !== null) return { cdp, page };
          }
          const what = attached
            ? "the extension bridge is no longer connected"
            : death === null
              ? "the browser is no longer running"
              : death.signal !== null
                ? `the browser was closed (${death.signal})`
                : `the browser exited (code ${death.code})`;
          await this.forget();
          this.closed = true;
          throw new RouteClosedError(
            attached
              ? `${what}; call browser_open to attach again`
              : `${what}; call browser_open to start one`,
          );
        }
        return { cdp: this.cdp, page: this.page };
      }
      /** Takes the handles a successful borrow produces, in one place. */
      async adopt(attached, restoreTargetId) {
        this.attachNote = null;
        this.browser = attached;
        this.live = "attach";
        this.runningHeadless = false;
        this.runningProfile = attached.profile;
        const cdp = attached.connection;
        this.cdp = cdp;
        let restored = null;
        if (restoreTargetId !== void 0) {
          const targets = await cdp.send("Target.getTargets");
          const exists = targets.targetInfos.some(
            (info) =>
              info.type === "page" &&
              sameTarget(info.targetId, restoreTargetId),
          );
          if (exists) {
            const session = await cdp.send("Target.attachToTarget", {
              targetId: restoreTargetId,
              flatten: true,
            });
            restored = {
              sessionId: session.sessionId,
              targetId: restoreTargetId,
            };
          }
        }
        this.page = restored ?? (await this.attachPage(cdp, false));
        await this.startWatching();
        this.watch(cdp);
        this.closed = false;
        this.touch();
      }
      /**
       * Takes the borrow again after the bridge ended under it.
       *
       * Returns false instead of throwing, because the caller already has the
       * better message: the reason the attach died. Nothing here reaches the
       * person's browser beyond opening one new control socket, and nothing
       * touches the extension's pairing -- a bridge that is still running answers
       * on the same port with the same token.
       */
      async reborrow() {
        const targetId = this.page?.targetId;
        await this.forget();
        const attached = await AttachedBrowser.connect(
          attachOptions(this.env),
        ).catch(() => null);
        if (attached === null) return false;
        try {
          await this.adopt(attached, targetId);
          return true;
        } catch {
          await this.forget();
          return false;
        }
      }
      /** Drops every handle to a browser that is gone, and releases what is left. */
      async forget() {
        if (this.restTimer !== null) clearTimeout(this.restTimer);
        this.restTimer = null;
        const browser = this.browser;
        const cdp = this.cdp;
        this.browser = null;
        this.cdp = null;
        this.page = null;
        this.watched = null;
        this.enabled = null;
        this.runningHeadless = null;
        this.runningProfile = null;
        this.handed = null;
        this.last = null;
        this.pointer = null;
        this.closed = true;
        this.attachNote = null;
        if (cdp !== null) cdp.close();
        if (browser !== null) await browser.close().catch(() => void 0);
      }
      async open(options = {}) {
        return this.serial(async () => {
          if (
            this.browser !== null &&
            this.cdp !== null &&
            this.page !== null
          ) {
            if (this.browser.alive()) {
              if (options.url !== void 0 && options.url !== "")
                await this.navigate(options.url);
              return this.state();
            }
            await this.forget();
          }
          const wanted = options.transport ?? this.wanted;
          let why = null;
          if (wanted === "attach") {
            const attached = await AttachedBrowser.connect(
              attachOptions(this.env),
            ).catch((error) => {
              why = String(error instanceof Error ? error.message : error)
                .replace(/\s+/g, " ")
                .trim();
              return null;
            });
            if (attached !== null) {
              await this.adopt(attached);
              if (options.url !== void 0 && options.url !== "")
                await this.navigate(options.url);
              return this.state();
            }
          }
          const profile = options.profile ?? this.profile;
          const headless = options.headless ?? this.headless;
          const dir = profileDir(profile, this.env);
          mkdirSync2(dir, { recursive: true });
          reapOrphans();
          let chrome;
          try {
            chrome = await ChromeProcess.launch({
              headless,
              profile,
              ...(process.env.OXRAIL_CHROME !== void 0
                ? { binaryPath: process.env.OXRAIL_CHROME }
                : {}),
              windowSize: this.size,
            });
          } catch (error) {
            if (why === null) throw error;
            const said = error instanceof Error ? error.message : String(error);
            throw new Error(`attach was unavailable: ${why}. ${said}`);
          }
          this.attachNote = why;
          this.browser = chrome;
          this.live = "owned";
          this.runningHeadless = headless;
          this.runningProfile = profile;
          const cdp = await CdpConnection.connect(chrome.browserWsUrl, {
            timeoutMs: 1e4,
            requestTimeoutMs: requestTimeoutMs(),
          });
          this.cdp = cdp;
          const page = await this.attachPage(cdp, true);
          this.page = page;
          this.watch(cdp);
          this.closed = false;
          this.touch();
          if (options.url !== void 0 && options.url !== "")
            await this.navigate(options.url);
          return this.state();
        });
      }
      /**
       * What the route does when a tab disappears, whoever closed it. A tab that
       * was not the one being read needs nothing. The one being read has to be
       * replaced by a tab that still exists, or the browser ended: with no tab
       * there is no window, and a windowless attached Chrome is the Dock icon that
       * no click dismisses.
       */
      async targetDestroyed(cdp, gone) {
        if (this.cdp !== cdp || this.browser === null) return;
        if (this.page === null || !sameTarget(this.page.targetId, gone)) return;
        if (this.live === "attach") {
          await this.forget();
          this.closed = true;
          return;
        }
        if (!this.browser.alive()) {
          await this.forget();
          return;
        }
        const rest = await cdp
          .send("Target.getTargets")
          .then((reply) =>
            reply.targetInfos.filter((info) => info.type === "page"),
          )
          .catch(() => []);
        const next = rest[0];
        if (next === void 0) {
          await this.close().catch(() => void 0);
          return;
        }
        await this.useTarget(cdp, next.targetId).catch(() => void 0);
      }
      /** Makes an existing tab the one every later call reads and drives. */
      async useTarget(cdp, targetId) {
        const attached = await cdp.send("Target.attachToTarget", {
          targetId,
          flatten: true,
        });
        const previous = this.page;
        const detaching =
          previous !== null && previous.sessionId !== attached.sessionId
            ? cdp
                .send("Target.detachFromTarget", {
                  sessionId: previous.sessionId,
                })
                .catch(() => void 0)
            : Promise.resolve();
        this.page = { sessionId: attached.sessionId, targetId };
        this.pointer = null;
        await this.startWatching();
        await detaching;
      }
      /**
       * Follow the tab this route reads. A tab can go away without the route being
       * the one that closed it: the X on the window, the tab strip, a plain Cmd-W.
       * Chrome reports that as a destroyed target, so the route listens -- otherwise
       * it keeps a handle to a target that no longer exists and the next call fails
       * on it. What to do about an empty window depends on who owns the browser, and
       * that decision lives in `targetDestroyed`, never here.
       */
      watch(cdp) {
        cdp.on("Target.targetDestroyed", (params) => {
          const gone = params.targetId;
          if (gone === void 0) return;
          void this.serial(() => this.targetDestroyed(cdp, gone)).catch(
            () => void 0,
          );
        });
      }
      /**
       * Give the route a tab of its own.
       *
       * `sweep` is the difference between a browser the route started and one it
       * borrowed, and it is the single most dangerous boolean in this package.
       * A browser we started came up with a blank page nobody asked for, so the
       * sweep closes everything that is not ours -- without it, three opens leave
       * three blanks behind. In the person's own Chrome those same "leftovers" are
       * their tabs, so `sweep: false` creates our tab and closes nothing at all.
       * There is deliberately no third mode and no caller-supplied list.
       */
      async attachPage(cdp, sweep) {
        await cdp.send("Target.setDiscoverTargets", { discover: true });
        const before = [];
        if (sweep) {
          const targets = await cdp.send("Target.getTargets").catch(() => null);
          for (const info of targets?.targetInfos ?? [])
            if (info.type === "page" && !before.includes(info.targetId))
              before.push(info.targetId);
        }
        const created = await cdp.send("Target.createTarget", {
          url: "about:blank",
        });
        const targetId = created.targetId;
        const attached = await cdp.send("Target.attachToTarget", {
          targetId,
          flatten: true,
        });
        const sessionId = attached.sessionId;
        await Promise.all([
          cdp.send("Network.enable", {}, sessionId),
          cdp.send("Page.enable", {}, sessionId),
          cdp.send("Runtime.enable", {}, sessionId),
        ]);
        this.enabled = sessionId;
        if (!sweep) return { sessionId, targetId };
        for (const stale of before) {
          if (stale === targetId) continue;
          await cdp
            .send("Target.closeTarget", { targetId: stale })
            .catch(() => void 0);
        }
        let pause = 0;
        for (let attempt = 0; attempt < 12; attempt += 1) {
          if (pause > 0)
            await new Promise((resolve) => setTimeout(resolve, pause));
          const targets = await cdp
            .send("Target.getTargets")
            .catch(() => ({ targetInfos: [] }));
          const stale = targets.targetInfos.filter(
            (info) => info.type === "page" && info.targetId !== targetId,
          );
          if (stale.length === 0) break;
          await Promise.all(
            stale.map((info) =>
              cdp
                .send("Target.closeTarget", { targetId: info.targetId })
                .catch(() => void 0),
            ),
          );
          pause = pause === 0 ? 25 : Math.min(pause * 2, 400);
        }
        return { sessionId, targetId };
      }
      async navigate(url) {
        this.pointer = null;
        const { cdp, page } = await this.ensure();
        const loaded = new Promise((resolve) => {
          const settle = () => {
            clearTimeout(timer);
            cdp.off("Page.loadEventFired", onLoaded);
            resolve();
          };
          const onLoaded = () => settle();
          const timer = setTimeout(settle, LOAD_TIMEOUT_MS);
          timer.unref();
          cdp.on("Page.loadEventFired", onLoaded);
        });
        await cdp.send("Page.navigate", { url }, page.sessionId);
        await loaded;
      }
      async evaluate(expression) {
        const { cdp, page } = await this.ensure();
        const reply = await cdp.send(
          "Runtime.evaluate",
          {
            expression,
            returnByValue: true,
            awaitPromise: true,
            userGesture: true,
          },
          page.sessionId,
        );
        if (reply.exceptionDetails !== void 0) {
          const message =
            reply.exceptionDetails.exception?.description ??
            reply.exceptionDetails.text ??
            "evaluation failed";
          throw new Error(message.split("\n")[0] ?? "evaluation failed");
        }
        return reply.result?.value;
      }
      async read(options = {}) {
        return this.serial(async () => this.readNow(options));
      }
      /**
       * The read itself, inside whatever ordering the caller already holds.
       *
       * A write tool hands out fresh refs after it acts, and it runs inside
       * `serial`, so it has to call this rather than `read`: `read` takes the
       * queue again and would wait for the turn it is already holding, which is a
       * deadlock that also strands every call queued behind it.
       */
      async readNow(options = {}) {
        await this.ensure();
        const mode = options.mode ?? "text";
        const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
        const snapshot = await this.evaluate(
          snapshotExpression({ mode, maxChars }),
        );
        this.touch();
        this.last = {
          url: snapshot.url,
          text: snapshot.text,
          controls: snapshot.controls,
        };
        this.hand(snapshot.url, snapshot.controls);
        return {
          url: snapshot.url,
          title: snapshot.title,
          text: snapshot.text,
          controls: snapshot.controls,
          truncated: snapshot.truncated === true,
          limit: capOf(snapshot.limit),
          /* Carried out of the page expression, or a caller counting only what it
             received would call a page with an unreadable frame complete. */
          blindFrames: snapshot.blindFrames ?? 0,
          words: snapshot.words ?? 0,
          chars: snapshot.text.length,
        };
      }
      /**
       * Read the page for a few hundred words instead of a whole DOM.
       *
       * `article` renders the reading column as Markdown. `map` gives the shape of
       * the page — headings, controls, how many words there are — without the words.
       * `query` returns only the passages that answer a question, ranked in this
       * process. `changed` returns only what the last read did not already say.
       *
       * The snapshot is still the same shape, so a caller that only knows how to
       * read `text` and `controls` keeps working.
       */
      async digest(options) {
        return this.serial(async () => {
          await this.ensure();
          const maxChars = options.maxChars ?? 2e3;
          if (options.mode === "article") {
            const raw = await this.evaluate(articleExpression(maxChars));
            const page2 = _CdpBrowserRoute.parseArticle(raw);
            const seen = {
              url: page2.url,
              title: page2.title,
              words: page2.words,
            };
            this.touch();
            return {
              url: seen.url,
              title: seen.title,
              text: page2.text,
              controls: [],
              truncated: page2.truncated === true,
              limit: page2.truncated === true ? "chars" : void 0,
              mode: "article",
              words: seen.words,
              chars: page2.text.length,
            };
          }
          if (options.mode === "map") {
            const page2 = await this.evaluate(
              snapshotExpression({ mode: "map", maxChars }),
            );
            this.touch();
            this.hand(page2.url, page2.controls);
            return {
              url: page2.url,
              title: page2.title,
              text: page2.text,
              controls: page2.controls,
              truncated: page2.truncated === true,
              limit: capOf(page2.limit),
              mode: "map",
              words: page2.words ?? 0,
              chars: page2.text.length,
            };
          }
          if (options.mode === "query") {
            const asked = (options.query ?? "").trim();
            if (asked === "")
              throw new Error(
                "mode query needs a query: what are you looking for?",
              );
            const { blocks, page: page2 } = await this.blocksFor(maxChars);
            const found = evidence(blocks, asked, { maxChars, limit: 24 });
            this.touch();
            this.hand(page2.url, page2.controls);
            const shown = relevant(page2.controls, asked, { maxChars });
            const text = passagesToText(found);
            return {
              url: page2.url,
              title: page2.title,
              text:
                text === ""
                  ? `(nothing on this page answers ${JSON.stringify(asked)})`
                  : text,
              controls: shown.controls,
              ...(shown.omitted === 0 ? {} : { omitted: shown.omitted }),
              truncated: found.rows.length < found.matched,
              limit: found.rows.length < found.matched ? "passages" : void 0,
              mode: "query",
              words: page2.words ?? 0,
              chars: text.length,
              matched: found.matched,
              total: found.total,
            };
          }
          const page = await this.evaluate(
            snapshotExpression({ mode: "text", maxChars }),
          );
          this.touch();
          const before =
            this.last !== null && this.last.url === page.url ? this.last : null;
          this.last = {
            url: page.url,
            text: page.text,
            controls: page.controls,
          };
          this.hand(page.url, page.controls);
          if (before === null)
            return {
              url: page.url,
              title: page.title,
              text: page.text,
              controls: page.controls,
              truncated: page.truncated === true,
              limit: capOf(page.limit),
              mode: "changed",
              words: page.words ?? 0,
              chars: page.text.length,
            };
          const delta = deltaOf(before, {
            text: page.text,
            controls: page.controls,
          });
          return {
            url: page.url,
            title: page.title,
            text:
              delta.text === ""
                ? "(no change since the last read)"
                : delta.text,
            controls: delta.controls,
            truncated: page.truncated === true,
            limit: capOf(page.limit),
            mode: "changed",
            words: page.words ?? 0,
            chars: delta.text.length,
          };
        });
      }
      /** The page's blocks, collected at six times the budget so ranking has room. */
      /** The reading column comes back as JSON text; a malformed one is empty,
       * not an exception, so a page that cannot be read does not kill the route. */
      static parseArticle(raw) {
        try {
          const parsed = JSON.parse(String(raw ?? ""));
          return {
            text: String(parsed.text ?? ""),
            chars: Number(parsed.chars ?? 0),
            linkCount: Number(parsed.linkCount ?? 0),
            truncated: parsed.truncated === true,
            url: String(parsed.url ?? ""),
            title: String(parsed.title ?? ""),
            words: Number(parsed.words ?? 0),
          };
        } catch {
          return {
            text: "",
            chars: 0,
            linkCount: 0,
            truncated: false,
            url: "",
            title: "",
            words: 0,
          };
        }
      }
      async blocksFor(maxChars) {
        const raw = await this.evaluate(
          `(() => {
  const blocks = JSON.parse(${blocksExpression(maxChars * 6)}).blocks;
  const page = ${snapshotExpression({ mode: "map", maxChars })};
  return JSON.stringify({ blocks, page });
})()`,
        );
        try {
          const parsed = JSON.parse(raw);
          return {
            blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
            page: parsed.page ?? {},
          };
        } catch {
          return { blocks: [], page: {} };
        }
      }
      /** Resolve a numbered control or a text match to a point that will hit it. */
      async locate(target) {
        if (target.ref !== void 0 && target.text !== void 0) {
          throw new Error("give either ref or text, not both");
        }
        if (target.ref !== void 0 && target.ref >= FRAME_BASE) {
          return this.locateInFrame(target.ref);
        }
        const candidates2 =
          target.ref === void 0 && target.text !== void 0
            ? (
                this.handed?.byName.get(normalizeName(target.text)) ?? []
              ).filter((ref) => ref < FRAME_BASE)
            : [];
        const expression = `(() => {
  /* A numbered control is already marked, so the common case is one selector
     in the main document. Walking every element to discover shadow roots
     before that lookup made a flat page pay for a tree it did not have. Grow
     the roots only when a ref misses, or when a text search needs every tree. */
  const roots = [document];
  let walked = false;
  const growRoots = () => {
    if (walked) return;
    walked = true;
    for (let at = 0; at < roots.length && roots.length < 24; at += 1)
      for (const node of roots[at].querySelectorAll("*"))
        if (node.shadowRoot !== null && roots.length < 24) roots.push(node.shadowRoot);
  };
  const deepAll = (selector) => {
    growRoots();
    const out = [];
    for (const root of roots) for (const node of root.querySelectorAll(selector)) out.push(node);
    return out;
  };
  const markedOne = ${MARKED_REF};
  const deepOne = (selector, ref) => {
    const direct = document.querySelector(selector);
    if (direct !== null) return direct;
    if (ref !== undefined) {
      const marked = markedOne(ref);
      if (marked !== null) return marked;
    }
    growRoots();
    for (let at = 1; at < roots.length; at += 1) {
      const node = roots[at].querySelector(selector);
      if (node !== null) return node;
    }
    return null;
  };
  const el = ${
    target.ref !== void 0
      ? `deepOne('[data-oxrail-ref="${target.ref}"]', ${target.ref})`
      : `(() => {
    const needle = ${JSON.stringify(target.text ?? "")}.replace(/\\s+/g, " ").trim().toLowerCase();
    if (needle === "") return null;
    const candidates = ${JSON.stringify(candidates2)};
    const all = [];
    /* A text address came from the read's own name column. Reuse its refs:
       the page walk has already happened, and repeating it on every press
       costs the whole DOM again. Internal lookups such as a newly opened
       listbox option have no prior ref and keep the full-search fallback. */
    if (candidates.length > 0) {
      for (const ref of candidates) {
        const node = deepOne('[data-oxrail-ref="' + ref + '"]', ref);
        if (node !== null) all.push(node);
      }
    } else {
      for (const node of deepAll('a[href],button,input,textarea,select,summary,[role="button"],[role="link"],[role="checkbox"],[role="tab"],[role="menuitem"]')) all.push(node);
    }
    let best = null, bestArea = Infinity;
    for (const node of all) {
      const text = (node.innerText || node.value || node.getAttribute("aria-label") || node.getAttribute("title") || "").replace(/\\s+/g, " ").trim().toLowerCase();
      if (text === "" || !text.includes(needle)) continue;
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      const area = box.width * box.height;
      if (area < bestArea) { best = node; bestArea = area; }
    }
    return best;
  })()`
  };
  if (!el) return { found: false };
  /* Instant, not smooth: a page with scroll-behavior:smooth animates this call,
     and the rect read one line later is the one it had before the scroll, so
     every point below would be computed against where the control used to be. */
  el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
  const label = (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\\s+/g, " ").trim().slice(0, 80);
  const box = el.getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return { found: true, label, blocked: "it has no area on screen to click" };
  /* Only the part of the control the viewport shows can be pressed. Clamping a
     point that lies outside it invents a place the control is not, and the
     press then lands wherever the clamp put it. */
  const seenLeft = Math.max(box.left, 0);
  const seenTop = Math.max(box.top, 0);
  const seenRight = Math.min(box.right, innerWidth);
  const seenBottom = Math.min(box.bottom, innerHeight);
  if (seenRight - seenLeft < 2 || seenBottom - seenTop < 2)
    return { found: true, label, blocked: "it is outside the visible area even after scrolling it into view" };
  /* The point must be one where a real press would reach this control: an
     overlay, a sticky header or a modal owns that pixel otherwise, and clicking
     it anyway would report success while the page never heard the press. Five
     samples, centre first, so a control covered only in the middle still gets
     clicked where it is reachable.
     A descendant counts, because the press bubbles up to the control. An
     ancestor does not: body contains every control, and an element with
     pointer-events:none is painted under the thing that really takes the
     press, so a click there is heard by the page and by nobody the caller
     asked for. */
  const within = (value, limit) => Math.min(Math.max(value, 1), Math.max(limit - 2, 1));
  /* The tree the control is in answers for its own points: an element inside a
     shadow root is not returned by document.elementFromPoint at all, so asking
     the document would report every shadow control as covered. */
  const root = el.getRootNode();
  const own = root !== null && typeof root.elementFromPoint === "function" ? root : document;
  const spread = [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7]];
  for (const [fx, fy] of spread) {
    const x = within(seenLeft + (seenRight - seenLeft) * fx, innerWidth);
    const y = within(seenTop + (seenBottom - seenTop) * fy, innerHeight);
    const hit = own.elementFromPoint(x, y);
    if (hit !== null && (hit === el || el.contains(hit))) return { found: true, x, y, label };
  }
  const top = own.elementFromPoint(
    within(seenLeft + (seenRight - seenLeft) / 2, innerWidth),
    within(seenTop + (seenBottom - seenTop) / 2, innerHeight),
  );
  const owner = top === null
    ? "the page has nothing at that point"
    : "it is behind " + top.tagName.toLowerCase() + (top.id ? "#" + top.id : "") + (typeof top.className === "string" && top.className.trim() !== "" ? "." + top.className.trim().split(/\\s+/).slice(0, 2).join(".") : "") + " \\"" + (top.innerText || top.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim().slice(0, 60) + "\\"";
  return { found: true, label, blocked: owner };
})()`;
        const found = await this.evaluate(expression);
        if (found.found !== true) {
          if (target.ref !== void 0)
            throw new StaleRefError(
              `the page changed; control ${target.ref} is gone \u2014 call browser_view again`,
            );
          throw new Error(
            `no visible control contains ${JSON.stringify(target.text ?? "")}`,
          );
        }
        const label = found.label ?? "";
        if (found.blocked !== void 0) {
          const named = label === "" ? "control" : JSON.stringify(label);
          throw new Error(
            found.blocked.startsWith("it has no area")
              ? `${named} cannot be clicked: ${found.blocked}.`
              : `${named} cannot be clicked because ${found.blocked}. Close or dismiss what covers it, then call browser_view and retry.`,
          );
        }
        if (found.x === void 0 || found.y === void 0) {
          throw new Error(
            `${label === "" ? "control" : JSON.stringify(label)} has no reachable point on screen.`,
          );
        }
        return { x: found.x, y: found.y, label };
      }
      /** A ref inside a frame is found in that frame's document, and its point is
       * the frame's corner plus its own rect; the press is dispatched to the page
       * as a whole, so only the total matters. */
      async locateInFrame(ref) {
        const slot = Math.floor((ref - FRAME_BASE) / FRAME_SLOT) + 1;
        const local = ref - FRAME_BASE - (slot - 1) * FRAME_SLOT;
        const found = await this.evaluate(`(() => {
  /* The same walk the snapshot did, in the same order, or the frame number
     means a different document here than it meant there. */
  const holders = [];
  const walk = (doc, depth) => {
    if (depth > 2 || holders.length >= 8) return;
    for (const one of doc.querySelectorAll("iframe,frame")) {
      let inside = null;
      try { inside = one.contentDocument; } catch (error) { inside = null; }
      if (inside === null) continue;
      holders.push(one);
      walk(inside, depth + 1);
    }
  };
  walk(document, 0);
  const holder = holders[${slot} - 1];
  if (!holder) return { found: false, frames: holders.length };
  let inside = null;
  try { inside = holder.contentDocument; } catch (error) { inside = null; }
  if (inside === null) return { found: true, frames: holders.length, blocked: "the frame is cross-origin, so its contents cannot be read or clicked through this route" };
  const el = inside.querySelector('[data-oxrail-ref="${local}"]');
  if (!el) return { found: false, frames: holders.length };
  const label = (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\\s+/g, " ").trim().slice(0, 80);
  /* Named for what it is, because 'own' already means the tree the control is
     in over in locate(); one name for two things is how the occlusion path
     came to reference a binding that had gone out of scope. */
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return { found: true, frames: holders.length, label, blocked: "it has no area on screen to click" };
  let x = 0, y = 0, node = holder, guard = 0, top = holder;
  while (node && guard < 8) {
    const box = node.getBoundingClientRect();
    x += box.left + (node.clientLeft || 0);
    y += box.top + (node.clientTop || 0);
    const view = node.ownerDocument === null ? null : node.ownerDocument.defaultView;
    if (view === null) break;
    x -= view.scrollX || 0;
    y -= view.scrollY || 0;
    node = view.frameElement;
    /* The hit test runs in this document, where the only frame element that
       exists is the outermost one: a nested frame's holder belongs to another
       document, and comparing a point with it can never match. */
    if (node) top = node;
    guard += 1;
  }
  const at = { x: x + rect.left + rect.width / 2, y: y + rect.top + rect.height / 2 };
  /* The point has to be inside the frame's own visible box, and the frame's
     box has to be on screen, or the press lands on whatever is above it. */
  const box = holder.getBoundingClientRect();
  if (at.x < box.left || at.x > box.right || at.y < box.top || at.y > box.bottom)
    return { found: true, frames: holders.length, label, blocked: "it is scrolled out of the part of the frame that is shown" };
  if (at.x < 0 || at.y < 0 || at.x > innerWidth - 1 || at.y > innerHeight - 1)
    return { found: true, frames: holders.length, label, blocked: "the frame is outside the visible area" };
  const hit = document.elementFromPoint(at.x, at.y);
  if (hit === null || !(hit === top || top.contains(hit)))
    return { found: true, frames: holders.length, label, blocked: "something is on top of the frame" };
  return { found: true, frames: holders.length, label, x: at.x, y: at.y };
})()`);
        if (found.found !== true) {
          if (found.frames < slot)
            throw new StaleRefError(
              `the page changed; control ${ref} was in frame ${slot}, and the page no longer has that frame \u2014 call browser_view again`,
            );
          throw new StaleRefError(
            `the page changed; control ${ref} is gone \u2014 call browser_view again`,
          );
        }
        const label = found.label ?? "";
        if (found.blocked !== void 0)
          throw new Error(
            `${label === "" ? "control" : JSON.stringify(label)} cannot be clicked: ${found.blocked}.`,
          );
        if (found.x === void 0 || found.y === void 0)
          throw new Error(
            `${label === "" ? "control" : JSON.stringify(label)} has no reachable point on screen.`,
          );
        return { x: found.x, y: found.y, label };
      }
      async mouseClick(x, y) {
        this.pointer = { x: Math.round(x), y: Math.round(y) };
        const { cdp, page } = await this.ensure();
        const base = {
          x: Math.round(x),
          y: Math.round(y),
          button: "left",
          clickCount: 1,
          modifiers: 0,
        };
        await cdp.send(
          "Input.dispatchMouseEvent",
          { type: "mouseMoved", ...base, buttons: 0 },
          page.sessionId,
        );
        await cdp.send(
          "Input.dispatchMouseEvent",
          { type: "mousePressed", ...base, buttons: 1 },
          page.sessionId,
        );
        await cdp.send(
          "Input.dispatchMouseEvent",
          { type: "mouseReleased", ...base, buttons: 0 },
          page.sessionId,
        );
      }
      /** Record what a read numbered, so a later write can be held to it. */
      hand(url, controls) {
        const byName = /* @__PURE__ */ new Map();
        for (const control of controls) {
          const name = normalizeName(control.name);
          const matches = byName.get(name);
          if (matches === void 0) byName.set(name, [control.ref]);
          else matches.push(control.ref);
        }
        this.handed = {
          url,
          refs: new Set(controls.map((control) => control.ref)),
          /* The names this read handed out, normalised the same way a lookup is,
             so a click by text can be held to what the read actually said. */
          names: controls.map((control) => normalizeName(control.name)),
          byName,
        };
      }
      /** Refuse a write that does not come from a read.
       *
       * The two failures this names are different, and both are honest: nothing
       * has been read yet, or the last read of this page did not contain that
       * number. Neither is answered by trying harder — the answer is to read
       * again, which is also the only way to get a number that will work. */
      addressable(ref) {
        if (this.handed === null)
          throw new StaleRefError(
            `control ${ref} cannot be addressed: nothing has been read, so no read produced that number \u2014 call browser_view first`,
          );
        if (!this.handed.refs.has(ref))
          throw new StaleRefError(
            `control ${ref} cannot be addressed: the last read of ${this.handed.url} did not contain it \u2014 call browser_view again and use a number it returns`,
          );
      }
      async click(target) {
        return this.serial(async () => {
          if (target.ref !== void 0) this.addressable(target.ref);
          else {
            const needle = normalizeName(target.text ?? "");
            if (needle === "")
              throw new StaleRefError(
                `a click needs a number or some text to find the control by, and ${JSON.stringify(target.text ?? "")} has neither`,
              );
            const said = this.handed?.names.some((name) =>
              name.includes(needle),
            );
            if (this.handed === null)
              throw new StaleRefError(
                `nothing has been read, so ${JSON.stringify(target.text ?? "")} is not known to be on this page \u2014 call browser_view first`,
              );
            if (said !== true)
              throw new StaleRefError(
                `control ${JSON.stringify(target.text ?? "")} cannot be addressed: the last read of ${this.handed.url} did not name it \u2014 call browser_view again and use a number it returns`,
              );
          }
          await this.ensure();
          const box = await this.locate(target);
          await this.mouseClick(box.x, box.y);
          this.touch();
          return {
            content: [
              {
                type: "text",
                text: `clicked ${box.label === "" ? "control" : JSON.stringify(box.label)}`,
              },
            ],
          };
        });
      }
      keyEvent(key) {
        const table = {
          Enter: { key: "Enter", code: "Enter", keyCode: 13, text: "\r" },
          Tab: { key: "Tab", code: "Tab", keyCode: 9 },
          Escape: { key: "Escape", code: "Escape", keyCode: 27 },
          Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
          Delete: { key: "Delete", code: "Delete", keyCode: 46 },
          ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
          ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
          ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
          ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
          PageUp: { key: "PageUp", code: "PageUp", keyCode: 33 },
          PageDown: { key: "PageDown", code: "PageDown", keyCode: 34 },
          Home: { key: "Home", code: "Home", keyCode: 36 },
          End: { key: "End", code: "End", keyCode: 35 },
        };
        const named = table[key];
        if (named !== void 0) return named;
        if (key.length === 1) {
          const upper = key.toUpperCase();
          return { key, code: `Key${upper}`, keyCode: upper.charCodeAt(0) };
        }
        throw new Error(`unknown key ${JSON.stringify(key)}`);
      }
      async key(key) {
        return this.serial(async () => {
          const event = this.keyEvent(key);
          const { cdp, page } = await this.ensure();
          await cdp.send(
            "Input.dispatchKeyEvent",
            {
              type: "rawKeyDown",
              key: event.key,
              code: event.code,
              windowsVirtualKeyCode: event.keyCode,
              nativeVirtualKeyCode: event.keyCode,
            },
            page.sessionId,
          );
          if (event.text !== void 0) {
            await cdp.send(
              "Input.dispatchKeyEvent",
              {
                type: "char",
                text: event.text,
                key: event.key,
                code: event.code,
                windowsVirtualKeyCode: event.keyCode,
              },
              page.sessionId,
            );
          }
          await cdp.send(
            "Input.dispatchKeyEvent",
            {
              type: "keyUp",
              key: event.key,
              code: event.code,
              windowsVirtualKeyCode: event.keyCode,
              nativeVirtualKeyCode: event.keyCode,
            },
            page.sessionId,
          );
          this.touch();
          return { content: [{ type: "text", text: `pressed ${key}` }] };
        });
      }
      async type(target) {
        return this.serial(async () => {
          if (target.ref !== void 0) this.addressable(target.ref);
          else if (this.handed === null)
            throw new StaleRefError(
              `nothing has been read, so there is no control to type into \u2014 call browser_view first`,
            );
          await this.ensure();
          if (target.ref !== void 0) {
            const ok = await this.focus(target.ref);
            if (!ok)
              throw new StaleRefError(
                `the page changed; control ${target.ref} is gone \u2014 call browser_view again`,
              );
          } else {
            const focus = await this.evaluate(`(() => {
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement)
    el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el === document.documentElement)
    return { anywhere: false, ref: null };
  for (let node = el; node; node = node.parentElement || (node.getRootNode && node.getRootNode().host) || null) {
    const own = node.getAttribute && node.getAttribute("data-oxrail-ref");
    if (own !== null && own !== undefined) return { anywhere: true, ref: Number(own) };
  }
  return { anywhere: true, ref: null };
})()`);
            if (!focus.anywhere)
              throw new StaleRefError(
                `nothing on this page has focus, so there is no control to type into \u2014 read the page, then click the control you mean`,
              );
            if (
              this.handed === null ||
              focus.ref === null ||
              !this.handed.refs.has(focus.ref)
            )
              throw new StaleRefError(
                `the focused control is not one the last read of ${this.handed?.url ?? "this page"} numbered \u2014 read the page again and click the control you mean`,
              );
          }
          if (target.clear === true) {
            await this.evaluate(`(() => {
  const el = document.activeElement;
  if (!el) return false;
  if (typeof el.select === "function") el.select();
  else if (el.isContentEditable) document.execCommand("selectAll");
  if ("value" in el) {
    el.value = "";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  } else if (el.isContentEditable) {
    document.execCommand("delete");
  }
  return true;
})()`);
          }
          const { cdp, page } = await this.ensure();
          await cdp.send(
            "Input.insertText",
            { text: target.text },
            page.sessionId,
          );
          if (target.submit === true) {
            const event = this.keyEvent("Enter");
            await cdp.send(
              "Input.dispatchKeyEvent",
              {
                type: "rawKeyDown",
                key: event.key,
                code: event.code,
                windowsVirtualKeyCode: event.keyCode,
                nativeVirtualKeyCode: event.keyCode,
              },
              page.sessionId,
            );
            await cdp.send(
              "Input.dispatchKeyEvent",
              {
                type: "char",
                text: "\r",
                key: "Enter",
                code: "Enter",
                windowsVirtualKeyCode: 13,
              },
              page.sessionId,
            );
            await cdp.send(
              "Input.dispatchKeyEvent",
              {
                type: "keyUp",
                key: event.key,
                code: event.code,
                windowsVirtualKeyCode: event.keyCode,
              },
              page.sessionId,
            );
          }
          this.touch();
          return {
            content: [
              {
                type: "text",
                text: `typed ${target.text.length} characters${target.submit === true ? " and pressed Enter" : ""}`,
              },
            ],
          };
        });
      }
      async focus(ref) {
        return this.evaluate(`(() => {
  const el = ${refExpression(ref)};
  if (!el) return false;
  el.scrollIntoView({ block: "center", inline: "center" });
  el.focus();
  return document.activeElement === el;
})()`);
      }
      async nav(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.url !== void 0 && options.url !== "") {
            await this.navigate(options.url);
          } else if (options.back === true) {
            const { cdp, page } = await this.ensure();
            const history = await cdp.send(
              "Page.getNavigationHistory",
              {},
              page.sessionId,
            );
            const earlier = history.entries[history.currentIndex - 1];
            if (earlier === void 0)
              throw new Error(
                "this page is the first one the tab visited; pass a url to go somewhere else",
              );
            await cdp.send(
              "Page.navigateToHistoryEntry",
              { entryId: earlier.id },
              page.sessionId,
            );
            await this.waitIdle();
          } else if (options.reload === true) {
            const { cdp, page } = await this.ensure();
            await cdp.send("Page.reload", {}, page.sessionId);
            await this.waitIdle();
          }
          if (
            options.url !== void 0 ||
            options.back === true ||
            options.reload === true
          )
            this.handed = null;
          this.touch();
          return this.state();
        });
      }
      /* Wait for a page that is still loading to finish, and stop trying by the
         clock rather than by a count of attempts. A count mixes two costs: on a
         local socket one attempt is a millisecond, and over a relayed tab each one
         is a round trip through a browser someone else is using. Ten seconds of
         polling on every hover is a tax on the fast path to pay for the slow one,
         and the caller learns nothing from the eleventh attempt that the fourth
         did not already say. Backing off keeps a page that finishes late, and the
         deadline keeps a page that never finishes from owning the queue. */
      async waitIdle() {
        await awaitIdle({
          probe: () =>
            /* A navigation destroys the context that would answer this question, so
               running into that is not a failure: the page the poll asked about is
               gone, which is exactly why it has to be asked again once the next one
               is up. */
            this.evaluate("document.readyState").catch(() => null),
          sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
          now: () => Date.now(),
        });
      }
      async shot(options = {}) {
        return this.serial(async () => {
          const { cdp, page } = await this.ensure();
          const view = await this.evaluate(`({
  width: innerWidth,
  height: innerHeight,
  scrollX: pageXOffset,
  scrollY: pageYOffset,
  documentHeight: Math.max(document.documentElement.scrollHeight, innerHeight)
})`);
          const clip = shotClip(view, options.fullPage === true);
          const reply = await cdp.send(
            "Page.captureScreenshot",
            {
              format: "png",
              clip,
              captureBeyondViewport: true,
            },
            page.sessionId,
          );
          let png = reply.data;
          if (options.cursor !== false && this.pointer !== null) {
            const spot = cursorSpot(view, clip, this.pointer);
            if (spot !== null) {
              const bitmap = decodePng(Buffer.from(png, "base64"));
              drawCursor(bitmap, spot.x, spot.y);
              png = Buffer.from(encodePng(bitmap)).toString("base64");
            }
          }
          const dir = join(stateDir(), "shots");
          mkdirSync2(dir, { recursive: true });
          const path4 = join(dir, `shot-${Date.now()}.png`);
          writeFileSync2(path4, Buffer.from(png, "base64"));
          this.touch();
          return { png, path: path4 };
        });
      }
      stateSync() {
        const running =
          this.browser !== null && this.cdp !== null && this.page !== null;
        return {
          running,
          transport: this.transport,
          pid: this.browser?.pid ?? null,
          profile: running
            ? (this.runningProfile ?? this.profile)
            : this.profile,
          url: null,
          title: null,
          headless: running
            ? (this.runningHeadless ?? this.headless)
            : this.headless,
          note: this.attachNote,
          idleMs: running ? Math.max(0, Date.now() - this.lastUse) : 0,
          closesInMs: running
            ? Math.max(0, this.lastUse + this.idleWindow - Date.now())
            : null,
        };
      }
      async state() {
        const base = this.stateSync();
        if (base.running !== true) {
          if (base.note !== null || this.transport !== "attach") return base;
          const note2 = installAdvice(this.env);
          return note2 === null ? base : { ...base, note: note2 };
        }
        try {
          const page = await this.evaluate(
            `({ url: location.href, title: document.title || "" })`,
          );
          return { ...base, url: page.url, title: page.title };
        } catch {
          return base;
        }
      }
      /* --- the display switch -------------------------------------------
       *
       * Whether the window is drawn cannot be changed on a browser that is
       * already running: the flag is read once, when it is launched. So a
       * change is carried out by putting the browser down and bringing it back
       * up in the other mode, on the page it was showing. Reporting the new
       * mode without doing that would leave the words and the screen
       * disagreeing, which is worse than the wait.
       */
      async mode(options = {}) {
        const wanted = options.display;
        if (this.live === "attach") {
          if (wanted !== void 0) {
            return {
              content: [
                {
                  type: "text",
                  text: "this route is attached to your own Chrome; its window is yours to show or hide. Switch to the owned transport to control the window.",
                },
              ],
            };
          }
          return {
            content: [
              {
                type: "text",
                text: "this route is attached to your own Chrome (attached transport): the window on your screen is yours to show, hide or close.",
              },
            ],
          };
        }
        const now = this.runningHeadless ?? this.headless;
        if (wanted === void 0) {
          const shown = !now;
          return {
            content: [
              {
                type: "text",
                text: `the window is ${shown ? "shown" : "hidden"} (${now ? "headless" : "visible"})${this.browser === null ? ", and no browser is running" : ""}
change it with display: "visible" or "headless"`,
              },
            ],
          };
        }
        const next = wanted === "headless";
        const changed = next !== now;
        this.headless = next;
        let where = "";
        const profile = this.runningProfile ?? this.profile;
        if (changed && this.browser !== null) {
          try {
            where = await this.evaluate("location.href");
          } catch {
            where = "";
          }
          await this.close();
          if (where !== "" && where !== "about:blank") {
            await this.open({ url: where, profile });
            where = ` on ${where}`;
          } else {
            where = "";
          }
        }
        return {
          content: [
            {
              type: "text",
              text: next
                ? `the window is hidden now${where}`
                : `the window is shown now${where}` +
                  (changed ? "" : " (it already was)"),
            },
          ],
        };
      }
      /* --- the conversation tools ---------------------------------------
       *
       * A chat that is open in the page keeps the answer behind a "send" that
       * is a click and a wait, and the wait has no fixed length: the reply
       * grows while it is produced. These two do that sequence here so the
       * caller does not have to guess how long to wait between steps.
       */
      async ask(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.text === void 0 && options.ref === void 0) {
            throw new Error("browser_ask needs a ref or the name of the box");
          }
          const said = options.said ?? "";
          if (options.ref === void 0) {
            await this.click({ text: options.text });
          } else {
            await this.focus(options.ref);
          }
          await this.type({
            text: said,
            clear: true,
            ...(options.submit === false ? {} : { submit: true }),
          });
          const limit = options.timeoutMs ?? 45e3;
          const started = Date.now();
          let previous = "";
          let steadyFor = 0;
          let answer = "";
          for (let attempt = 0; Date.now() - started < limit; attempt += 1) {
            await new Promise((resolve) =>
              setTimeout(resolve, attempt === 0 ? 40 : 400),
            );
            answer = await this.evaluate(
              "document.body ? document.body.innerText : ''",
            );
            if (answer === previous) {
              steadyFor += attempt === 0 ? 40 : 400;
              if (steadyFor >= 1600 && answer.trim() !== "") break;
            } else {
              steadyFor = 0;
            }
            previous = answer;
          }
          const waited = Date.now() - started;
          const body = answer.trim();
          return {
            content: [
              {
                type: "text",
                text: `${body === "" ? "the page stayed empty" : body}

(reply settled after ${waited} ms; ${limit - waited > 0 ? "it stopped growing" : "it was still growing when the wait ran out"})`,
              },
            ],
          };
        });
      }
      /* A review round is the same send-and-wait, with the shapes of a review
         on top: the message is built from the repository, and what was said is
         kept so the next round can leave settled points out. */
      async review(options = {}) {
        return this.serial(async () => {
          await this.ensure();
          const round = this.reviewRounds + 1;
          const open = this.settled;
          const body =
            `Review this repository. Round ${round}.` +
            (open.size === 0
              ? " Nothing has been settled yet, so raise every point you see."
              : ` Points already settled and to be left out: ${[...open.keys()].sort((a, b) => a - b).join(", ")}.`);
          const answer = await this.ask({
            ...(options.ref === void 0 ? {} : { ref: options.ref }),
            ...(options.text === void 0 ? {} : { text: options.text }),
            said: options.said ?? body,
            submit: true,
            ...(options.timeoutMs === void 0
              ? {}
              : { timeoutMs: options.timeoutMs }),
          });
          this.reviewRounds = round;
          const said = saidOf(answer);
          const points = pointList(said);
          return {
            content: [
              {
                type: "text",
                text: `round ${round}: ${points.length === 0 ? "no numbered points came back" : points.map((point) => `${point}.`).join(" ")}

${said}`,
              },
            ],
          };
        });
      }
      reviewVerdict(options = {}) {
        const marks = options.marks ?? [];
        if (marks.length === 0) {
          const known = [...this.settled.entries()].sort((a, b) => a[0] - b[0]);
          return Promise.resolve({
            content: [
              {
                type: "text",
                text:
                  known.length === 0
                    ? "no point has been settled yet"
                    : known
                        .map(([point, mark]) => `${point}: ${mark}`)
                        .join("\n"),
              },
            ],
          });
        }
        for (const mark of marks) {
          if (!MARKS.includes(mark.verdict)) {
            throw new Error(
              `mark ${mark.point}: "${mark.verdict}" is not one of ${MARKS.join(", ")}`,
            );
          }
          this.settled.set(mark.point, mark.verdict);
        }
        return Promise.resolve({
          content: [
            {
              type: "text",
              text:
                marks
                  .map((mark) => `${mark.point}: ${mark.verdict}`)
                  .join("\n") +
                `

${this.settled.size} point${this.settled.size === 1 ? "" : "s"} settled, and left out of the next round`,
            },
          ],
        });
      }
      async resume() {
        return this.serial(async () => {
          await this.ensure();
          const held = this.handoffAt;
          this.handoffAt = 0;
          const state = await this.state();
          return {
            content: [
              {
                type: "text",
                text: `${held === 0 ? "nothing was holding the page" : "the page is back in hand"}
${stateText(state)}`,
              },
            ],
          };
        });
      }
      async login() {
        if (this.transport === "attach") {
          const profile = this.runningProfile ?? this.profile;
          return {
            profile,
            saved: null,
            text: `profile ${profile}: the sign-ins in that browser are the ones it already had; they are not read from disk here`,
          };
        }
        const dir = profileDir(this.profile, this.env);
        const cookies = join(dir, "Default", "Cookies");
        let saved = false;
        try {
          saved = existsSync2(cookies) && statSync3(cookies).size > 1024;
        } catch {
          saved = false;
        }
        return {
          profile: this.profile,
          saved,
          text: `profile ${this.profile}: ${saved ? "saved sign-ins present" : "no saved sign-ins yet"} (${dir})`,
        };
      }
      /* ---------------------------------------------------------------------
       * The tools beyond the first eleven.
       *
       * Each one exists because a page cannot answer the question through the
       * numbered controls alone: a grid for what draws itself, a wait instead of a
       * read loop, the console for a click that seemed to do nothing. None of them
       * invents a coordinate — a point still has to come from a read, and the
       * screenshot tools are the only place pixels are interpreted.
       * ------------------------------------------------------------------- */
      /** Watch for the things that are not on the page any more once it redraws. */
      async startWatching() {
        if (this.cdp === null) return;
        const cdp = this.cdp;
        const fresh = this.watched !== cdp;
        this.watched = cdp;
        const { page } = await this.ensure();
        if (fresh) this.installListeners(cdp);
        if (this.enabled !== page.sessionId) {
          await Promise.all([
            cdp.send("Network.enable", {}, page.sessionId),
            cdp.send("Page.enable", {}, page.sessionId),
            cdp.send("Runtime.enable", {}, page.sessionId),
          ]);
          this.enabled = page.sessionId;
        }
      }
      /**
       * The four listeners that make `browser_console`, `browser_network` and
       * `browser_failed` able to answer at all. Installed once per connection.
       */
      installListeners(cdp) {
        cdp.on("Runtime.consoleAPICalled", (params) => {
          const typed = params;
          const text = (typed.args ?? [])
            .map((arg) =>
              arg.value !== void 0
                ? typeof arg.value === "string"
                  ? arg.value
                  : JSON.stringify(arg.value)
                : (arg.description ?? ""),
            )
            .join(" ");
          this.remember(`[${typed.type ?? "log"}] ${text}`);
        });
        cdp.on("Runtime.exceptionThrown", (params) => {
          const typed = params;
          const detail = typed.exceptionDetails;
          this.remember(
            `[error] ${detail?.exception?.description ?? detail?.text ?? "exception"}`,
          );
        });
        cdp.on("Network.requestWillBeSent", (params) => {
          const typed = params;
          const id = typed.requestId;
          if (id === void 0 || id === "") return;
          this.requests.set(id, {
            method: typed.request?.method ?? "GET",
            url: typed.request?.url ?? "",
          });
          if (this.requests.size > 400) {
            const oldest = this.requests.keys().next().value;
            if (oldest !== void 0) this.requests.delete(oldest);
          }
        });
        cdp.on("Network.responseReceived", (params) => {
          const typed = params;
          const url = typed.response?.url ?? "";
          const kind = typed.type ?? "";
          const status = typed.response?.status ?? 0;
          const id = typed.requestId ?? "";
          const method = this.requests.get(id)?.method ?? "GET";
          if (url !== "")
            this.responses.unshift({ url, method, status, type: kind });
          if (this.responses.length > 400) this.responses.length = 400;
          if (
            (kind === "Media" || kind === "XHR" || kind === "Fetch") &&
            url !== ""
          ) {
            const played = this.played.find((item) => item.url === url);
            if (played === void 0) this.played.unshift({ url, kind, bytes: 0 });
            if (this.played.length > 200) this.played.length = 200;
          }
        });
        cdp.on("Network.loadingFailed", (params) => {
          const typed = params;
          const id = typed.requestId ?? "";
          const asked = this.requests.get(id);
          this.failedRequests.unshift({
            url: asked?.url ?? "",
            method: asked?.method ?? "GET",
            status: 0,
            type: typed.type ?? "",
            error: typed.blockedReason ?? typed.errorText ?? "failed",
          });
          if (this.failedRequests.length > 200)
            this.failedRequests.length = 200;
        });
        cdp.on("Page.javascriptDialogOpening", (params) => {
          const typed = params;
          this.dialogOpen = {
            type: typed.type ?? "alert",
            message: typed.message ?? "",
            defaultValue: typed.defaultPrompt ?? "",
          };
        });
        cdp.on("Page.javascriptDialogClosed", () => {
          this.dialogOpen = null;
        });
        cdp.on("Page.downloadWillBegin", (params) => {
          const typed = params;
          this.remember(
            `downloaded ${typed.suggestedFilename ?? typed.url ?? "a file"}`,
          );
        });
      }
      remember(line) {
        this.consoleLines.push(line);
        if (this.consoleLines.length > 400)
          this.consoleLines.splice(0, this.consoleLines.length - 400);
      }
      async find(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const asked = options.query.trim();
          if (asked === "")
            throw new Error(
              "browser_find needs a query: what should it look for?",
            );
          const limit = Math.max(1, Math.min(options.limit ?? 40, 200));
          const raw = await this.evaluate(`(() => {
  const pattern = ${options.regex === true ? "true" : "false"}
    ? new RegExp(${JSON.stringify(asked)}, "i")
    : null;
  const needle = ${JSON.stringify(asked)}.toLowerCase();
  const hits = (text) => pattern ? pattern.test(text) : text.toLowerCase().includes(needle);
  const controls = [];
  const seen = new Set();
  for (const el of document.querySelectorAll("a[href],button,input,textarea,select,summary,[role=button],[role=link],[role=tab],[role=checkbox]")) {
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const label = (el.innerText || el.value || el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\\s+/g, " ");
    if (label === "" || !hits(label)) continue;
    const ref = Number(el.getAttribute("data-oxrail-ref"));
    if (!Number.isFinite(ref)) continue;
    const onScreen = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    controls.push({ ref, role: el.getAttribute("role") || el.tagName.toLowerCase(), name: label.slice(0, 160), onScreen });
    if (controls.length >= ${limit}) break;
  }
  const lines = [];
  const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node && lines.length < ${limit}; node = walker.nextNode()) {
    const text = (node.nodeValue || "").trim().replace(/\\s+/g, " ");
    if (text.length < 3 || !hits(text)) continue;
    const holder = node.parentElement;
    if (!holder) continue;
    const box = holder.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const key = Math.round(box.left) + ":" + Math.round(box.top);
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({
      text: text.slice(0, 200),
      x: Math.round(box.left + box.width / 2),
      y: Math.round(box.top + box.height / 2),
      onScreen: box.bottom > 0 && box.top < innerHeight,
    });
  }
  return JSON.stringify({ controls, lines });
})()`);
          const found = JSON.parse(raw);
          this.touch();
          const rows = [];
          for (const control of found.controls)
            rows.push(
              `[${control.ref}] ${control.role} ${JSON.stringify(control.name)}${control.onScreen ? "" : " (off screen)"}`,
            );
          for (const line of found.lines)
            rows.push(
              `${JSON.stringify(line.text)} at ${line.x},${line.y}${line.onScreen ? "" : " (off screen)"}`,
            );
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0
                    ? `(nothing on this page matches ${JSON.stringify(asked)})`
                    : rows.join("\n"),
              },
            ],
          };
        });
      }
      async extract(options) {
        return this.serial(async () => {
          await this.ensure();
          const select = options.select.trim();
          if (select === "")
            throw new Error(
              "browser_extract needs a selector: what should each row be?",
            );
          const limit = Math.max(1, Math.min(options.limit ?? 60, 400));
          const raw = await this.evaluate(`(() => {
  const scope = ${options.ref === void 0 ? "document" : `(${refExpression(options.ref)} || document)`};
  let nodes;
  try { nodes = Array.from(scope.querySelectorAll(${JSON.stringify(select)})); }
  catch (error) { return JSON.stringify({ error: String(error && error.message ? error.message : error) }); }
  const rows = [];
  for (const node of nodes.slice(0, ${limit})) {
    const text = (node.innerText || node.textContent || "").trim().replace(/\\s+/g, " ");
    const link = node.querySelector ? node.querySelector("a[href]") : null;
    const own = node.tagName === "A" && node.getAttribute("href") ? node.href : null;
    rows.push({ text: text.slice(0, 300), href: (link ? link.href : own) || null });
  }
  return JSON.stringify({ rows, total: nodes.length });
})()`);
          const page = JSON.parse(raw);
          this.touch();
          if (page.error !== void 0)
            throw new Error(`that selector is not valid: ${page.error}`);
          const rows = page.rows ?? [];
          const total = page.total ?? 0;
          const body =
            rows.length === 0
              ? `(nothing on this page matches ${JSON.stringify(select)})`
              : rows
                  .map((row) =>
                    row.href === null || row.href === ""
                      ? row.text
                      : `${row.text} -> ${row.href}`,
                  )
                  .join("\n");
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length < total
                    ? `${body}
\u2026 ${total - rows.length} more not shown`
                    : body,
              },
            ],
          };
        });
      }
      async look(options) {
        return this.serial(async () => {
          const { cdp, page } = await this.ensure();
          const view = await this.evaluate(
            "({ width: innerWidth, height: innerHeight })",
          );
          const clip = lookClip(view, options.region ?? "");
          const { cols, rows } = lookGrid(clip, options);
          const shot = await cdp.send(
            "Page.captureScreenshot",
            { format: "png", clip, captureBeyondViewport: false },
            page.sessionId,
          );
          this.touch();
          const bitmap = decodePng(Buffer.from(shot.data, "base64"));
          const grid = toGrid(bitmap, cols, rows);
          const key = `${clip.x},${clip.y},${clip.width},${clip.height}`;
          const previous = this.lastGrid?.key === key ? this.lastGrid : null;
          this.lastGrid = { key, rows: grid };
          if (options.diff === false || previous === null) {
            const glyphs = grid.map((row) => row.join("")).join("\n");
            return {
              content: [
                {
                  type: "text",
                  text: `grid ${cols}x${rows} of ${clip.width}x${clip.height} at ${clip.x},${clip.y}
${glyphs}`,
                },
              ],
            };
          }
          const changed = [];
          for (let row = 0; row < grid.length; row += 1) {
            const now = grid[row] ?? [];
            const before = previous.rows[row] ?? [];
            for (let column = 0; column < now.length; column += 1)
              if (now[column] !== before[column])
                changed.push(
                  `${row},${column}: ${before[column] ?? "."} -> ${now[column] ?? "."}`,
                );
          }
          return {
            content: [
              {
                type: "text",
                text:
                  changed.length === 0
                    ? "no change since the last look"
                    : `${changed.length} cells changed
${changed.join("\n")}`,
              },
            ],
          };
        });
      }
      async wait(options) {
        return this.serial(async () => {
          await this.ensure();
          const budget = Math.max(50, Math.min(options.timeoutMs ?? 8e3, 12e4));
          const started = Date.now();
          const expression = `(() => {
  const text = document.body ? document.body.innerText : "";
  return { text, url: location.href };
})()`;
          const wanted = (options.text ?? "").trim();
          const gone = (options.gone ?? "").trim();
          const url = (options.url ?? "").trim();
          if (
            wanted === "" &&
            gone === "" &&
            url === "" &&
            options.quiet !== true
          )
            throw new Error(
              "browser_wait needs something to wait for: text, gone, url, or quiet",
            );
          let last = "";
          while (Date.now() - started < budget) {
            const now = await this.evaluate(expression);
            const hitText =
              wanted === ""
                ? true
                : now.text.toLowerCase().includes(wanted.toLowerCase());
            const hitGone =
              gone === ""
                ? true
                : !now.text.toLowerCase().includes(gone.toLowerCase());
            const hitUrl = url === "" ? true : now.url.includes(url);
            if (hitText && hitGone && hitUrl) {
              this.touch();
              const waited = Date.now() - started;
              return {
                content: [
                  {
                    type: "text",
                    text:
                      options.quiet === true &&
                      wanted === "" &&
                      gone === "" &&
                      url === ""
                        ? `the page is quiet (${waited} ms)`
                        : `reached after ${waited} ms`,
                  },
                ],
              };
            }
            if (
              options.quiet === true &&
              now.text === last &&
              Date.now() - started > 500
            ) {
              const still = await this.evaluate(expression);
              if (still.text === now.text) {
                this.touch();
                return {
                  content: [
                    {
                      type: "text",
                      text: `the page stopped changing after ${Date.now() - started} ms`,
                    },
                  ],
                };
              }
            }
            last = now.text;
            await new Promise((resolve) => setTimeout(resolve, 150));
          }
          const current = await this.evaluate(expression);
          const said =
            wanted !== ""
              ? `${JSON.stringify(wanted)} had not appeared`
              : gone !== ""
                ? `${JSON.stringify(gone)} was still showing`
                : url !== ""
                  ? `the address did not reach ${url}`
                  : "the page did not go quiet";
          throw new Error(
            `waited ${budget} ms and ${said}; the page is at ${current.url} and says ${JSON.stringify(current.text.slice(0, 200))}`,
          );
        });
      }
      async scroll(options) {
        return this.serial(async () => {
          const dy = options.dy ?? 0;
          const dx = options.dx ?? 0;
          if (dy === 0 && dx === 0)
            throw new Error("browser_scroll needs a dy (negative goes up)");
          const { cdp, page } = await this.ensure();
          const view = await this.evaluate(
            "({ x: innerWidth / 2, y: innerHeight / 2 })",
          );
          await cdp.send(
            "Input.dispatchMouseEvent",
            {
              type: "mouseWheel",
              x: Math.round(view.x),
              y: Math.round(view.y),
              deltaX: dx,
              deltaY: dy,
              button: "none",
              modifiers: 0,
            },
            page.sessionId,
          );
          this.touch();
          await this.waitIdle();
          if (options.read === false)
            return {
              content: [
                {
                  type: "text",
                  text: `scrolled ${dy === 0 ? "" : `${dy > 0 ? "down" : "up"} ${Math.abs(dy)}`}${dx === 0 ? "" : `${dx > 0 ? " right" : " left"} ${Math.abs(dx)}`}`.trim(),
                },
              ],
            };
          const snapshot = await this.readNow({ maxChars: 2e3 });
          return {
            content: [{ type: "text", text: formatSnapshot(snapshot) }],
          };
        });
      }
      async hover(options) {
        return this.serial(async () => {
          if (options.ref !== void 0) this.addressable(options.ref);
          const point = await this.locate({
            ...(options.ref !== void 0 ? { ref: options.ref } : {}),
            ...(options.text !== void 0 ? { text: options.text } : {}),
          });
          this.pointer = { x: Math.round(point.x), y: Math.round(point.y) };
          const { cdp, page } = await this.ensure();
          await cdp.send(
            "Input.dispatchMouseEvent",
            {
              type: "mouseMoved",
              x: Math.round(point.x),
              y: Math.round(point.y),
              buttons: 0,
              modifiers: 0,
            },
            page.sessionId,
          );
          this.touch();
          await this.waitIdle();
          if (options.read === false)
            return {
              content: [
                {
                  type: "text",
                  text: `pointed at ${point.label === "" ? `${point.x},${point.y}` : JSON.stringify(point.label)}`,
                },
              ],
            };
          const snapshot = await this.readNow({ maxChars: 2e3 });
          return {
            content: [{ type: "text", text: formatSnapshot(snapshot) }],
          };
        });
      }
      async check(options) {
        return this.serial(async () => {
          await this.ensure();
          this.addressable(options.ref);
          const state = await this.evaluate(`(() => {
  const el = ${refExpression(options.ref)};
  if (!el) return { found: false, checked: false, kind: "gone" };
  const kind = el.tagName === "INPUT" ? (el.type || "checkbox") : (el.getAttribute("role") || el.tagName.toLowerCase());
  return { found: true, checked: el.checked === true || el.getAttribute("aria-checked") === "true", kind };
})()`);
          if (!state.found)
            throw new StaleRefError(
              `the page changed; control ${options.ref} is gone \u2014 call browser_view again`,
            );
          if (options.checked === void 0) {
            this.touch();
            return {
              content: [
                {
                  type: "text",
                  text: `control ${options.ref} (${state.kind}) is ${state.checked ? "checked" : "not checked"}`,
                },
              ],
            };
          }
          if (state.checked !== options.checked) {
            const point = await this.locate({ ref: options.ref });
            await this.mouseClick(point.x, point.y);
          }
          const after = await this.evaluate(`(() => {
  const el = ${refExpression(options.ref)};
  return { checked: el ? el.checked === true || el.getAttribute("aria-checked") === "true" : false };
})()`);
          this.touch();
          await this.waitIdle();
          const took = after.checked === options.checked;
          const said = took
            ? `control ${options.ref} is now ${options.checked ? "checked" : "not checked"}`
            : `control ${options.ref} did not take the change: it is ${after.checked ? "checked" : "not checked"}`;
          if (options.read === false)
            return {
              content: [{ type: "text", text: said }],
              ...(took ? {} : { isError: true }),
            };
          const snapshot = await this.readNow({ maxChars: 1500 });
          return {
            content: [
              { type: "text", text: said },
              { type: "text", text: formatSnapshot(snapshot) },
            ],
            ...(took ? {} : { isError: true }),
          };
        });
      }
      async select(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.ref !== void 0) this.addressable(options.ref);
          const value = options.value;
          const outcome = await this.evaluate(`(() => {
  let el = ${options.ref === void 0 ? "null" : refExpression(options.ref)};
  if (!el && ${JSON.stringify(options.field ?? "")} !== "") {
    const needle = ${JSON.stringify(options.field ?? "")}.toLowerCase();
    for (const node of document.querySelectorAll("select,[role=combobox],[role=listbox]")) {
      const label = (node.getAttribute("aria-label") || node.name || node.id || "").toLowerCase();
      if (label.includes(needle)) { el = node; break; }
    }
  }
  if (!el) return JSON.stringify({ error: "no dropdown matched" });
  if (el.tagName === "SELECT") {
    const wanted = ${JSON.stringify(value)};
    const option = Array.from(el.options).find((o) => o.value === wanted || (o.textContent || "").trim() === wanted);
    if (!option) return JSON.stringify({ error: "no option matched", options: Array.from(el.options).map((o) => (o.textContent || "").trim()).slice(0, 20) });
    el.value = option.value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return JSON.stringify({ ok: true, value: option.value });
  }
  el.setAttribute("data-oxrail-select", "1");
  return JSON.stringify({ ok: true, custom: true });
})()`);
          const parsed = JSON.parse(outcome);
          this.touch();
          if (parsed.error !== void 0) {
            const known =
              parsed.options === void 0 || parsed.options.length === 0
                ? ""
                : `; it offers ${parsed.options.map((item) => JSON.stringify(item)).join(", ")}`;
            throw new Error(`${parsed.error}${known}`);
          }
          if (parsed.custom === true) {
            const point = await this.locate({
              ...(options.ref !== void 0 ? { ref: options.ref } : {}),
              ...(options.field !== void 0 ? { text: options.field } : {}),
            });
            await this.mouseClick(point.x, point.y);
            await this.waitIdle();
            const picked = await this.locate({ text: value });
            await this.mouseClick(picked.x, picked.y);
            this.touch();
            await this.waitIdle();
          } else await this.waitIdle();
          if (options.read === false)
            return {
              content: [
                {
                  type: "text",
                  text: `chose ${JSON.stringify(value)}${parsed.value === void 0 ? "" : ` (value ${JSON.stringify(parsed.value)})`}`,
                },
              ],
            };
          const snapshot = await this.readNow({ maxChars: 1500 });
          return {
            content: [{ type: "text", text: formatSnapshot(snapshot) }],
          };
        });
      }
      async drag(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.fromRef === void 0)
            throw new Error(
              "a drag needs somewhere to start: give fromRef, a number the last read returned",
            );
          if (options.toRef === void 0)
            throw new Error(
              "a drag needs somewhere to end: give toRef, a number the last read returned",
            );
          this.addressable(options.fromRef);
          this.addressable(options.toRef);
          const from = await this.locate({ ref: options.fromRef });
          const start = { x: from.x, y: from.y };
          const to = await this.locate({ ref: options.toRef });
          const end = { x: to.x, y: to.y };
          const { cdp, page } = await this.ensure();
          const base = { button: "left", clickCount: 1, modifiers: 0 };
          await cdp.send(
            "Input.dispatchMouseEvent",
            {
              type: "mouseMoved",
              x: Math.round(start.x),
              y: Math.round(start.y),
              buttons: 0,
              modifiers: 0,
            },
            page.sessionId,
          );
          await cdp.send(
            "Input.dispatchMouseEvent",
            {
              type: "mousePressed",
              x: Math.round(start.x),
              y: Math.round(start.y),
              ...base,
              buttons: 1,
            },
            page.sessionId,
          );
          const steps = 12;
          for (let step = 1; step <= steps; step += 1) {
            const x = start.x + ((end.x - start.x) * step) / steps;
            const y = start.y + ((end.y - start.y) * step) / steps;
            await cdp.send(
              "Input.dispatchMouseEvent",
              {
                type: "mouseMoved",
                x: Math.round(x),
                y: Math.round(y),
                ...base,
                buttons: 1,
              },
              page.sessionId,
            );
            await new Promise((resolve) => setTimeout(resolve, 16));
          }
          await cdp.send(
            "Input.dispatchMouseEvent",
            {
              type: "mouseReleased",
              x: Math.round(end.x),
              y: Math.round(end.y),
              ...base,
              buttons: 0,
            },
            page.sessionId,
          );
          this.pointer = { x: Math.round(end.x), y: Math.round(end.y) };
          this.touch();
          await this.waitIdle();
          if (options.read === false)
            return {
              content: [
                {
                  type: "text",
                  text: `dragged ${Math.round(start.x)},${Math.round(start.y)} to ${Math.round(end.x)},${Math.round(end.y)}`,
                },
              ],
            };
          const snapshot = await this.readNow({ maxChars: 1500 });
          return {
            content: [{ type: "text", text: formatSnapshot(snapshot) }],
          };
        });
      }
      async upload(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.ref !== void 0) this.addressable(options.ref);
          if (options.ref !== void 0 && options.ref >= FRAME_BASE)
            throw new StaleRefError(
              `control ${options.ref} is inside a frame, so its input cannot be filled by number \u2014 pass a ref from a read that saw the top document`,
            );
          if (options.files.length === 0)
            throw new Error(
              "browser_upload needs at least one absolute file path",
            );
          for (const file of options.files)
            if (!file.startsWith("/"))
              throw new Error(
                `browser_upload takes absolute paths; ${JSON.stringify(file)} is not one`,
              );
          const { cdp, page } = await this.ensure();
          let where;
          if (options.ref !== void 0) {
            const handle = await cdp.send(
              "Runtime.evaluate",
              {
                expression: `(() => {
  /* A ref can name a control in a shadow root, which is why the lookup walks
     the trees the read walked rather than the top document alone. */
  const el = ${refExpression(options.ref)};
  if (el === null) throw new Error("gone");
  if (el.tagName !== "INPUT" || el.type !== "file") throw new Error("not-a-file-input");
  return el;
})()`,
              },
              page.sessionId,
            );
            const note2 = handle.exceptionDetails?.exception?.description ?? "";
            if (note2.includes("not-a-file-input"))
              throw new Error(
                `browser_upload needs a file input; control ${options.ref} is not one`,
              );
            if (note2 !== "" || handle.result.objectId === void 0)
              throw new StaleRefError(
                `control ${options.ref} cannot be addressed: it is no longer on the page`,
              );
            where = { objectId: handle.result.objectId };
          } else {
            const doc = await cdp.send(
              "DOM.getDocument",
              { depth: -1 },
              page.sessionId,
            );
            const queried = await cdp.send(
              "DOM.querySelector",
              { nodeId: doc.root.nodeId, selector: 'input[type="file"]' },
              page.sessionId,
            );
            if (queried.nodeId === 0)
              throw new Error(
                "this page has no file input; pass a ref if the input is inside a frame",
              );
            where = { nodeId: queried.nodeId };
          }
          await cdp.send(
            "DOM.setFileInputFiles",
            { files: [...options.files], ...where },
            page.sessionId,
          );
          this.touch();
          await this.waitIdle();
          if (options.read === false)
            return {
              content: [
                {
                  type: "text",
                  text: `put ${options.files.length} file${options.files.length === 1 ? "" : "s"} into the input`,
                },
              ],
            };
          const snapshot = await this.readNow({ maxChars: 1500 });
          return {
            content: [{ type: "text", text: formatSnapshot(snapshot) }],
          };
        });
      }
      async grab(options) {
        return this.serial(async () => {
          await this.ensure();
          const found = await this.evaluate(`(() => {
  const scope = ${options.ref === void 0 ? "document" : `(${refExpression(options.ref)} || document)`};
  const images = [];
  for (const node of scope.querySelectorAll("img,canvas,svg,video")) {
    const box = node.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) continue;
    const src = node.currentSrc || node.src || (node.tagName === "CANVAS" ? "canvas" : "");
    images.push({ tag: node.tagName.toLowerCase(), src: src || "", width: Math.round(box.width), height: Math.round(box.height), area: Math.round(box.width * box.height) });
  }
  if (images.length === 0 && scope !== document) {
    const box = scope.getBoundingClientRect();
    images.push({ tag: "element", src: "", width: Math.round(box.width), height: Math.round(box.height), area: Math.round(box.width * box.height) });
  }
  images.sort((a, b) => b.area - a.area);
  return JSON.stringify(images.slice(0, Math.max(1, ${Math.max(1, Math.min(options.count ?? 1, 20))})));
})()`);
          const candidates2 = JSON.parse(found);
          this.touch();
          if (candidates2.length === 0)
            throw new Error("this page is not showing a picture to save");
          const dir = join(stateDir(), "images");
          mkdirSync2(dir, { recursive: true });
          const saved = [];
          let index = 0;
          for (const candidate of candidates2) {
            index += 1;
            const stamp = `${options.name ?? "image"}-${Date.now()}-${index}`;
            if (candidate.src === "" || candidate.src === "canvas") {
              const { cdp, page } = await this.ensure();
              const shot = await cdp.send(
                "Page.captureScreenshot",
                { format: "png", captureBeyondViewport: false },
                page.sessionId,
              );
              const path5 = join(dir, `${stamp}.png`);
              writeFileSync2(path5, Buffer.from(shot.data, "base64"));
              saved.push(
                `${path5} (from the screen, ${candidate.width}x${candidate.height})`,
              );
              continue;
            }
            if (candidate.src.startsWith("data:")) {
              const comma = candidate.src.indexOf(",");
              const header = candidate.src.slice(5, comma);
              const body = candidate.src.slice(comma + 1);
              const binary = header.includes("base64")
                ? body
                : Buffer.from(decodeURIComponent(body)).toString("base64");
              const path5 = join(dir, `${stamp}.png`);
              writeFileSync2(path5, Buffer.from(binary, "base64"));
              saved.push(
                `${path5} (inline, ${candidate.width}x${candidate.height})`,
              );
              continue;
            }
            const fetched = await this.evaluate(`(async () => {
  try {
    const reply = await fetch(${JSON.stringify(candidate.src)});
    const buffer = await reply.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
    return btoa(binary);
  } catch (error) { return "ERROR " + String(error && error.message ? error.message : error); }
})()`);
            if (fetched.startsWith("ERROR ")) {
              saved.push(
                `${candidate.src} \u2014 could not be read: ${fetched.slice(6)}`,
              );
              continue;
            }
            const path4 = join(dir, `${stamp}.png`);
            writeFileSync2(path4, Buffer.from(fetched, "base64"));
            saved.push(`${path4} (${candidate.width}x${candidate.height})`);
          }
          return { content: [{ type: "text", text: saved.join("\n") }] };
        });
      }
      async evaluatePage(options) {
        return this.serial(async () => {
          const code = options.code.trim();
          if (code === "") throw new Error("browser_eval needs code to run");
          const { cdp, page } = await this.ensure();
          const reply = await cdp.send(
            "Runtime.evaluate",
            {
              expression:
                options.awaitPromise === false
                  ? code
                  : `(async () => (${code}))()`,
              returnByValue: true,
              awaitPromise: options.awaitPromise !== false,
              userGesture: true,
            },
            page.sessionId,
          );
          this.touch();
          if (reply.exceptionDetails !== void 0) {
            const detail = reply.exceptionDetails;
            throw new Error(
              detail.exception?.description ?? detail.text ?? "the page threw",
            );
          }
          const value = reply.result?.value;
          const text =
            value === void 0
              ? (reply.result?.description ?? "undefined")
              : typeof value === "string"
                ? value
                : JSON.stringify(value, null, 2);
          return { content: [{ type: "text", text }] };
        });
      }
      async run(steps) {
        return this.serial(async () => {
          await this.ensure();
          if (steps.length === 0)
            throw new Error("browser_do needs at least one step");
          const done = [];
          for (let index = 0; index < steps.length; index += 1) {
            const step = steps[index];
            const at = `step ${index + 1}`;
            try {
              if (step.waitText !== void 0) {
                await this.awaitText(step.waitText, true);
                done.push(`${at}: saw ${JSON.stringify(step.waitText)}`);
                continue;
              }
              if (step.waitGone !== void 0) {
                await this.awaitText(step.waitGone, false);
                done.push(`${at}: ${JSON.stringify(step.waitGone)} went away`);
                continue;
              }
              if (step.waitUrl !== void 0) {
                await this.awaitUrl(step.waitUrl);
                done.push(`${at}: reached ${step.waitUrl}`);
                continue;
              }
              if (step.scroll !== void 0) {
                await this.scroll({ dy: step.scroll, read: false });
                done.push(`${at}: scrolled ${step.scroll}`);
                continue;
              }
              if (step.key !== void 0) {
                await this.key(step.key);
                done.push(`${at}: pressed ${step.key}`);
                continue;
              }
              if (step.field !== void 0 && step.text !== void 0) {
                const point = await this.locate({ text: step.field });
                await this.mouseClick(point.x, point.y);
                await this.type({
                  text: step.text,
                  clear: true,
                  ...(step.submit === true ? { submit: true } : {}),
                });
                done.push(`${at}: typed into ${JSON.stringify(step.field)}`);
                continue;
              }
              if (step.tap !== void 0) {
                const split = step.tap.split(",");
                if (
                  split.length === 2 &&
                  split.every((part) => Number.isFinite(Number(part)))
                ) {
                  await this.mouseClick(Number(split[0]), Number(split[1]));
                  done.push(`${at}: tapped ${step.tap}`);
                } else {
                  const point = await this.locate({ text: step.tap });
                  await this.mouseClick(point.x, point.y);
                  done.push(`${at}: tapped ${JSON.stringify(step.tap)}`);
                }
                continue;
              }
              if (step.ref !== void 0) {
                this.addressable(step.ref);
                const point = await this.locate({ ref: step.ref });
                await this.mouseClick(point.x, point.y);
                done.push(`${at}: tapped control ${step.ref}`);
                continue;
              }
              if (step.text !== void 0) {
                await this.type({
                  text: step.text,
                  ...(step.submit === true ? { submit: true } : {}),
                });
                done.push(`${at}: typed ${step.text.length} characters`);
                continue;
              }
              throw new Error(
                "a step needs one of: ref, tap, field+text, text, key, scroll, wait_text, wait_gone, wait_url",
              );
            } catch (error) {
              const reason =
                error instanceof Error ? error.message : String(error);
              throw new Error(
                `${at} could not proceed: ${reason}${done.length === 0 ? "" : ` (after ${done.join("; ")})`}`,
              );
            }
          }
          this.touch();
          return {
            content: [
              {
                type: "text",
                text: `${done.length} step${done.length === 1 ? "" : "s"} done
${done.join("\n")}`,
              },
            ],
          };
        });
      }
      /**
       * How long to wait before the next look at a page that has not got there yet.
       *
       * The loop this feeds starts by looking again almost immediately, because the
       * usual case is a nav or a click that lands in a few milliseconds and a fixed
       * 150 ms pause made every one of those waits pay 150 ms for an answer the
       * page had ready. The pause then grows, so a wait that really is slow keeps
       * costing about the same as it used to instead of turning into a spin.
       */
      static settle(attempt) {
        return Math.min(5 * 2 ** Math.min(attempt, 5), 150);
      }
      async awaitText(needle, present) {
        const started = Date.now();
        for (let attempt = 0; Date.now() - started < 8e3; attempt += 1) {
          const text = await this.evaluate(
            "document.body ? document.body.innerText : ''",
          );
          const there = text.toLowerCase().includes(needle.toLowerCase());
          if (there === present) return;
          await new Promise((resolve) =>
            setTimeout(resolve, _CdpBrowserRoute.settle(attempt)),
          );
        }
        throw new Error(
          `${JSON.stringify(needle)} ${present ? "never appeared" : "never went away"} within 8000 ms`,
        );
      }
      async awaitUrl(part) {
        const started = Date.now();
        for (let attempt = 0; Date.now() - started < 8e3; attempt += 1) {
          const url = await this.evaluate("location.href");
          if (url.includes(part)) return;
          await new Promise((resolve) =>
            setTimeout(resolve, _CdpBrowserRoute.settle(attempt)),
          );
        }
        throw new Error(`the address never reached ${part} within 8000 ms`);
      }
      async dialog(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const open = this.dialogOpen;
          if (open === null) {
            this.touch();
            return {
              content: [{ type: "text", text: "no dialog is open" }],
            };
          }
          if (options.accept === void 0 && options.text === void 0) {
            this.touch();
            return {
              content: [
                {
                  type: "text",
                  text: `${open.type}: ${JSON.stringify(open.message)}${open.defaultValue === "" ? "" : ` (default ${JSON.stringify(open.defaultValue)})`}`,
                },
              ],
            };
          }
          const { cdp, page } = await this.ensure();
          await cdp.send(
            "Page.handleJavaScriptDialog",
            {
              accept: options.accept !== false,
              ...(options.text === void 0 ? {} : { promptText: options.text }),
            },
            page.sessionId,
          );
          this.dialogOpen = null;
          this.touch();
          return {
            content: [
              {
                type: "text",
                text:
                  options.accept === false
                    ? "dismissed the dialog"
                    : "accepted the dialog",
              },
            ],
          };
        });
      }
      async cookie(options) {
        return this.serial(async () => {
          const { cdp, page } = await this.ensure();
          if (options.clear === true) {
            await cdp.send("Network.clearBrowserCookies", {}, page.sessionId);
            this.touch();
            return {
              content: [
                { type: "text", text: "cleared the browser's cookies" },
              ],
            };
          }
          if (options.set !== void 0 && options.set !== "") {
            const url2 = options.url ?? (await this.evaluate("location.href"));
            for (const pair of options.set.split(";")) {
              const cut = pair.indexOf("=");
              if (cut <= 0) continue;
              const name = pair.slice(0, cut).trim();
              const value = pair.slice(cut + 1).trim();
              if (name === "") continue;
              const sent = await cdp.send(
                "Network.setCookie",
                {
                  name,
                  value,
                  ...(options.domain === void 0
                    ? { url: url2 }
                    : { domain: options.domain }),
                },
                page.sessionId,
              );
              if (sent.success === false)
                throw new Error(`the browser refused the cookie ${name}`);
            }
            this.touch();
            return {
              content: [{ type: "text", text: `set ${options.set}` }],
            };
          }
          const url = options.url;
          const listed = await cdp.send(
            "Network.getCookies",
            url === void 0 || url === "" ? {} : { urls: [url] },
            page.sessionId,
          );
          this.touch();
          if (listed.cookies.length === 0)
            return {
              content: {
                type: "text",
                text: "(this browser is keeping no cookies for that address)",
              },
            };
          const rows = listed.cookies.map(
            (item) =>
              `${item.name}=${item.value} \u2014 ${item.domain}${item.path}${item.httpOnly ? " httpOnly" : ""}${item.secure ? " secure" : ""}${item.expires > 0 ? ` until ${new Date(item.expires * 1e3).toISOString()}` : ""}`,
          );
          return { content: [{ type: "text", text: rows.join("\n") }] };
        });
      }
      async clipboard(options) {
        return this.serial(async () => {
          await this.ensure();
          if (options.set !== void 0) {
            const wrote = await this.evaluate(`(async () => {
  try { await navigator.clipboard.writeText(${JSON.stringify(options.set)}); return true; }
  catch (error) { return false; }
})()`);
            this.touch();
            if (!wrote) throw new Error("the page refused the clipboard write");
            return {
              content: [
                {
                  type: "text",
                  text: `put ${options.set.length} characters on the clipboard; send a key to paste`,
                },
              ],
            };
          }
          const read = await this.evaluate(`(async () => {
  try { return await navigator.clipboard.readText(); }
  catch (error) { return "ERROR " + String(error && error.message ? error.message : error); }
})()`);
          this.touch();
          if (read.startsWith("ERROR "))
            throw new Error(
              `the page would not hand over the clipboard: ${read.slice(6)}`,
            );
          return { content: [{ type: "text", text: read }] };
        });
      }
      async console(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const limit = Math.max(1, Math.min(options.limit ?? 50, 400));
          this.touch();
          const lines = this.consoleLines.slice(-limit);
          return {
            content: [
              {
                type: "text",
                text:
                  lines.length === 0
                    ? "(this page has produced no console output since it opened)"
                    : lines.join("\n"),
              },
            ],
          };
        });
      }
      async network(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const limit = Math.max(1, Math.min(options.limit ?? 40, 200));
          const filter = (options.filter ?? "").toLowerCase();
          this.touch();
          const rows = this.responses
            .filter(
              (item) =>
                filter === "" || item.url.toLowerCase().includes(filter),
            )
            .slice(0, limit);
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0
                    ? filter === ""
                      ? "(this page has received no responses since it opened)"
                      : `(no response matches ${JSON.stringify(filter)})`
                    : rows
                        .map(
                          (item) =>
                            `${item.method} ${item.status === 0 ? "\u2014" : String(item.status)} ${item.type} ${squashUrl(item.url)}`,
                        )
                        .join("\n"),
              },
            ],
          };
        });
      }
      async failed(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const limit = Math.max(1, Math.min(options.limit ?? 40, 200));
          this.touch();
          const rows = this.failedRequests.slice(0, limit);
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0
                    ? "(nothing this page asked for has failed since it opened)"
                    : rows
                        .map(
                          (item) =>
                            `${item.method} ${item.type} ${item.error} ${item.url === "" ? "(address unknown)" : squashUrl(item.url)}`,
                        )
                        .join("\n"),
              },
            ],
          };
        });
      }
      async tabs(options) {
        return this.serial(async () => {
          const { cdp, page } = await this.ensure();
          const listed = await cdp.send("Target.getTargets");
          const all = listed.targetInfos.filter((info) => info.type === "page");
          const pages =
            this.live === "attach"
              ? all.filter((info) => sameTarget(info.targetId, page.targetId))
              : all;
          const action = options.action ?? "list";
          if (action === "switch" || action === "close") {
            const index = options.index ?? 0;
            const target = pages[index];
            if (target === void 0)
              throw new Error(
                `there ${pages.length === 1 ? "is" : "are"} ${pages.length} page${pages.length === 1 ? "" : "s"}; ${index} is not one of them`,
              );
            if (action === "close") {
              await cdp.send("Target.closeTarget", {
                targetId: target.targetId,
              });
              await this.targetDestroyed(cdp, target.targetId);
              this.touch();
              return {
                content: [
                  {
                    type: "text",
                    text: `closed ${target.title || target.url}`,
                  },
                ],
              };
            }
            await this.useTarget(cdp, target.targetId);
            this.touch();
            return {
              content: [
                {
                  type: "text",
                  text: `switched to ${target.title || target.url}`,
                },
              ],
            };
          }
          this.touch();
          const rows = pages.map(
            (info, index) =>
              `${index === 0 ? "" : " "}[${index}] ${info.title === "" ? "(untitled)" : info.title} \u2014 ${squashUrl(info.url)}${sameTarget(info.targetId, page.targetId) ? " (this one)" : ""}`,
          );
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0 ? "(no pages are open)" : rows.join("\n"),
              },
            ],
          };
        });
      }
      async downloads() {
        return this.serial(async () => {
          await this.ensure();
          const dir = profileDir(this.profile, this.env);
          const rows = [];
          const candidates2 = [
            join(dir, "Downloads"),
            join(stateDir(), "downloads"),
          ];
          for (const where of candidates2) {
            if (!existsSync2(where)) continue;
            for (const entry2 of readdirSync2(where)) {
              const path4 = join(where, entry2);
              const stat = statSync3(path4);
              if (!stat.isFile()) continue;
              rows.push(
                `${entry2} \u2014 ${stat.size} bytes, ${new Date(stat.mtimeMs).toISOString()}`,
              );
            }
          }
          this.touch();
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0
                    ? "(this profile has downloaded nothing)"
                    : rows.join("\n"),
              },
            ],
          };
        });
      }
      async media(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const items = this.played.filter(
            (item) => options.all === true || item.kind === "Media",
          );
          this.touch();
          if (options.save !== void 0 && options.save !== "") {
            const wanted = options.save;
            const picked =
              wanted === "main"
                ? items[0]
                : /^\d+$/.test(wanted)
                  ? items[Number(wanted)]
                  : items.find((item) => item.url.includes(wanted));
            if (picked === void 0)
              throw new Error(
                `nothing this page played matches ${JSON.stringify(wanted)}`,
              );
            const dir = join(stateDir(), "media");
            mkdirSync2(dir, { recursive: true });
            const name = picked.url.split("/").pop() ?? "media";
            const path4 = join(
              dir,
              `${Date.now()}-${name.replace(/[^\w.-]/g, "_")}`,
            );
            const fetched = await this.evaluate(`(async () => {
  const reply = await fetch(${JSON.stringify(picked.url)});
  const buffer = await reply.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary);
})()`);
            writeFileSync2(path4, Buffer.from(fetched, "base64"));
            return {
              content: [{ type: "text", text: `${path4} (${picked.url})` }],
            };
          }
          const rows = items.map(
            (item, index) => `${index}. ${item.kind} ${squashUrl(item.url)}`,
          );
          return {
            content: [
              {
                type: "text",
                text:
                  rows.length === 0
                    ? "(this page has not asked for any media since it opened)"
                    : rows.join("\n"),
              },
            ],
          };
        });
      }
      async pdf() {
        return this.serial(async () => {
          const { cdp, page } = await this.ensure();
          const printed = await cdp.send(
            "Page.printToPDF",
            { printBackground: true },
            page.sessionId,
          );
          const dir = join(stateDir(), "pdf");
          mkdirSync2(dir, { recursive: true });
          const path4 = join(dir, `page-${Date.now()}.pdf`);
          writeFileSync2(path4, Buffer.from(printed.data, "base64"));
          this.touch();
          return { content: [{ type: "text", text: path4 }] };
        });
      }
      async prepare(options) {
        return this.serial(async () => {
          await this.ensure();
          await this.startWatching();
          const seconds = Math.max(1, Math.min(options.seconds ?? 2, 30));
          if (options.focus !== false) {
            await this.evaluate(`(() => {
  const el = document.querySelector("canvas,video,embed,object,[tabindex]") || document.body;
  if (el && typeof el.focus === "function") el.focus();
  if (el) el.click && el.click();
  return true;
})()`);
          }
          const sampled = await this.evaluate(`(async () => {
  let count = 0;
  const until = performance.now() + ${seconds * 1e3};
  await new Promise((resolve) => {
    const tick = () => { count += 1; if (performance.now() >= until) resolve(null); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    setTimeout(resolve, ${seconds * 1e3 + 500});
  });
  const found = [];
  for (const node of document.querySelectorAll("canvas,embed,object,video,[tabindex]")) {
    const box = node.getBoundingClientRect();
    if (box.width < 40 || box.height < 40) continue;
    found.push({ tag: node.tagName.toLowerCase(), width: Math.round(box.width), height: Math.round(box.height) });
  }
  const flash = document.querySelector("object[type*='flash'],embed[type*='flash']");
  return JSON.stringify({ frames: count, surfaces: found.slice(0, 6), flash: flash !== null });
})()`);
          const state = JSON.parse(sampled);
          const frames = state.frames;
          const fps = Math.round((frames / seconds) * 10) / 10;
          this.touch();
          const lines = [
            `frame rate ${fps}/s over ${seconds}s`,
            state.surfaces.length === 0
              ? "no input surface larger than 40px was found"
              : `input surfaces: ${state.surfaces.map((item) => `${item.tag} ${item.width}x${item.height}`).join(", ")}`,
            state.flash
              ? "this page embeds a Flash player, which this browser cannot render"
              : "no Flash player is embedded",
          ];
          return { content: [{ type: "text", text: lines.join("\n") }] };
        });
      }
      async close() {
        const page = this.page;
        const cdp = this.cdp;
        if (this.live === "attach" && cdp !== null && page !== null) {
          await cdp
            .send("Target.closeTarget", { targetId: page.targetId })
            .catch(() => void 0);
        }
        await this.forget();
        return this.stateSync();
      }
    };
  },
});

// packages/browser-control/src/main.ts
import { realpathSync } from "node:fs";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// packages/browser-control/src/tools.ts
init_types();
init_read();
var ArgumentError = class extends Error {
  name = "ArgumentError";
};
var TOOLS = [
  {
    name: "browser_open",
    title: "Open the browser",
    description: `Open a page and return the browser's state. By default this asks the person's own Chrome for a tab through the Oxrail extension, so their sign-ins are already there and the tab appears in a group named Oxrail they can see; that needs the extension installed once, and without it the call names what is missing. transport "owned" starts a separate browser instead, with its own profile, windows and sign-ins, for work that must not share a profile with theirs. Either way the page opens on a tab this route made, not on the empty one Chrome starts with, so browser_tabs counts only pages opened deliberately. Call it before any other browser tool and after browser_close.`,
    properties: {
      url: {
        kind: "string",
        description: "Page to open. Defaults to a blank page.",
      },
      headless: {
        kind: "boolean",
        description:
          "Hide the window. Defaults to false: the browser is visible unless this call says otherwise.",
        extras: { default: false },
      },
      profile: {
        kind: "string",
        description:
          'Named profile to use. Defaults to "default"; sign-ins are kept per profile directory.',
        extras: { default: "default" },
      },
      transport: {
        kind: "enum",
        values: ["owned", "attach"],
        description:
          'Where the page comes from. "attach" (default) asks your own Chrome for a tab, through the Oxrail extension, so your sign-ins are already there; it opens the tab in a visible group named Oxrail and needs the extension installed once. "owned" starts a separate Chrome instead, so nothing touches the browser you are using -- use it when the two must not share a profile. Without the extension "attach" says what is missing rather than quietly switching to "owned".',
      },
    },
    async run(route, args) {
      const url = stringValue(args, "url");
      const headless = booleanValue(args, "headless");
      const profile = stringValue(args, "profile");
      const transport = stringValue(args, "transport");
      const options = {
        ...(url === void 0 ? {} : { url }),
        ...(headless === void 0 ? {} : { headless }),
        ...(profile === void 0 ? {} : { profile }),
        ...(transport === "attach" || transport === "owned"
          ? { transport }
          : {}),
      };
      return textResult(formatState(await route.open(options)));
    },
  },
  {
    name: "browser_view",
    title: "Read the page",
    description:
      'Read the current page as text. This is the cheap way to see the words and the controls: each control sits on its own line as [12] button "Sign in", and 12 is the ref that browser_click and browser_type take. A run of near-identical controls is folded onto one line as [0]-[39] button "Item 0" .. "Item 39" (40 controls, one line), and every number in that range still works. Use browser_shot only when layout or appearance matters. mode narrows the read to links or form controls; maxChars stops it early.',
    properties: {
      mode: {
        kind: "enum",
        values: ["text", "links", "forms"],
        description:
          "What to read: page text (default), links only, or form controls only.",
      },
      maxChars: {
        kind: "integer",
        description: "Stop reading after this many characters.",
        extras: { minimum: 1 },
      },
    },
    async run(route, args) {
      const mode = stringValue(args, "mode");
      const maxChars = integerValue(args, "maxChars");
      const options = {
        ...(mode === void 0 ? {} : { mode }),
        ...(maxChars === void 0 ? {} : { maxChars }),
      };
      return textResult(formatSnapshot(await route.read(options)));
    },
  },
  {
    name: "browser_read",
    title: "Read only what you need",
    description:
      'Read the page without taking the whole DOM. mode:"article" gives the reading column as Markdown; mode:"map" gives the headings and the numbered controls with no body text, to decide what to read next; mode:"query" plus a query gives only the passages that answer it, ranked locally, so a long page costs a few hundred words; mode:"changed" gives only what appeared since the last read. Prefer this over browser_view on any page longer than a few screens.',
    properties: {
      mode: {
        kind: "enum",
        values: ["article", "map", "query", "changed"],
        description:
          "article: the text. map: the shape. query: the passages that answer a query. changed: only what is new.",
      },
      query: {
        kind: "string",
        description: "What you are looking for, for mode query.",
      },
      maxChars: {
        kind: "integer",
        description: "Stop after this many characters. Default 2000.",
        extras: { minimum: 200 },
      },
    },
    async run(route, args) {
      const mode = stringValue(args, "mode") ?? "article";
      if (
        mode !== "article" &&
        mode !== "map" &&
        mode !== "query" &&
        mode !== "changed"
      )
        return failure(
          `unknown mode ${JSON.stringify(mode)}: use article, map, query or changed`,
        );
      const query = stringValue(args, "query");
      if (mode === "query" && (query ?? "").trim() === "")
        return failure("mode query needs a query: what are you looking for?");
      const maxChars = integerValue(args, "maxChars");
      const options = {
        mode,
        ...(query === void 0 ? {} : { query }),
        ...(maxChars === void 0 ? {} : { maxChars }),
      };
      return textResult(formatSnapshot(await route.digest(options)));
    },
  },
  {
    name: "browser_click",
    title: "Click a control",
    description:
      "Activate one control: give its ref from the last browser_view, or its visible text. Pass exactly one of the two. There is no way to click a coordinate: the ref a read returned is the whole address, so a number no read produced is refused. A click usually changes the page, so read again before the next ref-based call.",
    properties: {
      ref: {
        kind: "integer",
        description: "Number of a control from the last browser_view.",
      },
      text: {
        kind: "string",
        description: "Visible text of the control to click.",
      },
    },
    async run(route, args) {
      const ref = integerValue(args, "ref");
      const text = stringValue(args, "text");
      if (ref !== void 0 && text !== void 0) {
        return failure('pass either "ref" or "text", not both.');
      }
      if (ref !== void 0) return route.click({ ref });
      if (text !== void 0) return route.click({ text });
      return failure('pass "ref" from the last browser_view, or "text".');
    },
  },
  {
    name: "browser_type",
    title: "Type into a control",
    description:
      "Type text into a control: give the text and, when known, the ref of the field from the last browser_view. A ref comes from a read; a number no read produced is refused. clear empties the field first; submit presses Enter afterwards. For a bare key press use browser_key.",
    properties: {
      ref: {
        kind: "integer",
        description: "Number of the field from the last browser_view.",
      },
      text: {
        kind: "string",
        description: "Text to type.",
      },
      clear: {
        kind: "boolean",
        description: "Empty the field before typing.",
        extras: { default: false },
      },
      submit: {
        kind: "boolean",
        description: "Press Enter after typing.",
        extras: { default: false },
      },
    },
    required: ["text"],
    async run(route, args) {
      const text = stringValue(args, "text");
      if (text === void 0) return failure('"text" is required.');
      const ref = integerValue(args, "ref");
      const clear = booleanValue(args, "clear");
      const submit = booleanValue(args, "submit");
      return route.type({
        text,
        ...(ref === void 0 ? {} : { ref }),
        ...(clear === void 0 ? {} : { clear }),
        ...(submit === void 0 ? {} : { submit }),
      });
    },
  },
  {
    name: "browser_key",
    title: "Press a key",
    description:
      "Press a single key on the page, such as Enter, Tab, Escape or ArrowDown. Use it when the key matters and no control needs a ref; type text with browser_type instead.",
    properties: {
      key: {
        kind: "string",
        description: "Key name, for example Enter or Tab.",
      },
    },
    required: ["key"],
    async run(route, args) {
      const key = stringValue(args, "key");
      if (key === void 0) return failure('"key" is required.');
      return route.key(key);
    },
  },
  {
    name: "browser_nav",
    title: "Navigate",
    description:
      "Move the browser to a url, back one page, or reload. Use browser_click for a link already on the page; use this when the destination is known.",
    properties: {
      url: {
        kind: "string",
        description: "Page to open.",
      },
      back: {
        kind: "boolean",
        description: "Go back one history entry.",
        extras: { default: false },
      },
      reload: {
        kind: "boolean",
        description: "Reload the current page.",
        extras: { default: false },
      },
    },
    async run(route, args) {
      const url = stringValue(args, "url");
      const back = booleanValue(args, "back");
      const reload = booleanValue(args, "reload");
      if (url === void 0 && back !== true && reload !== true) {
        return failure("pass url, back or reload.");
      }
      return textResult(
        formatState(
          await route.nav({
            ...(url === void 0 ? {} : { url }),
            ...(back === void 0 ? {} : { back }),
            ...(reload === void 0 ? {} : { reload }),
          }),
        ),
      );
    },
  },
  {
    name: "browser_shot",
    title: "Take a screenshot",
    description:
      "Capture the page as a PNG: the viewport by default, or the full page with fullPage. After a click, hover or drag the last pointer position is drawn on the picture as a ring, so the place the route acted on can be seen rather than inferred; pass cursor:false for the bare page. Use it when layout, color or an image matters; browser_view is cheaper for text. Returns the image plus the saved file path.",
    properties: {
      fullPage: {
        kind: "boolean",
        description: "Capture the whole page instead of the viewport.",
        extras: { default: false },
      },
      cursor: {
        kind: "boolean",
        description:
          "Draw where the last click, hover or drag landed. Defaults to true.",
        extras: { default: true },
      },
    },
    async run(route, args) {
      const fullPage = booleanValue(args, "fullPage");
      const cursor = booleanValue(args, "cursor");
      const options = {
        ...(fullPage === void 0 ? {} : { fullPage }),
        ...(cursor === void 0 ? {} : { cursor }),
      };
      const shot = await route.shot(options);
      return {
        content: [
          {
            type: "image",
            data: shot.png,
            mimeType: "image/png",
          },
          { type: "text", text: `saved ${shot.path}` },
        ],
      };
    },
  },
  {
    name: "browser_state",
    title: "Browser state",
    description:
      "Report the browser: running or closed, profile, current url and title, headless, and the idle clock (idleMs, closesInMs). Cheap; use it to decide whether browser_open is needed and how long the browser will stay.",
    properties: {},
    async run(route) {
      return textResult(formatState(await route.state()));
    },
  },
  {
    name: "browser_login",
    title: "Saved sign-in",
    description:
      "Report the saved sign-in for the current profile. Sign-ins persist per profile directory, so this says whether a sign-in already exists; it does not read, fill or submit login forms. A browser borrowed from the person reports `saved: not read`, because those cookies are theirs.",
    properties: {},
    async run(route) {
      return textResult(formatLogin(await route.login()));
    },
  },
  {
    name: "browser_find",
    title: "Search the page",
    description:
      'Search the controls and the words on the page and get back only the hits, each with the number a click takes. Use it when the page is too long to read: browser_view answers "what is here", this answers "where is this". Matches a lowercased substring unless regex is true; limit caps the rows.',
    properties: {
      query: {
        kind: "string",
        description: "What to look for, in a control name or in the page text.",
      },
      regex: {
        kind: "boolean",
        description: "Treat query as a regular expression.",
        extras: { default: false },
      },
      limit: {
        kind: "integer",
        description: "Stop after this many hits. Defaults to 40.",
        extras: { minimum: 1, maximum: 200 },
      },
    },
    required: ["query"],
    async run(route, args) {
      const query = stringValue(args, "query");
      if (query === void 0)
        throw new ArgumentError('browser_find: "query" is required.');
      const regex = booleanValue(args, "regex");
      const limit = integerValue(args, "limit");
      return route.find({
        query,
        ...(regex === void 0 ? {} : { regex }),
        ...(limit === void 0 ? {} : { limit }),
      });
    },
  },
  {
    name: "browser_extract",
    title: "Extract by selector",
    description:
      "Pull the rows that one CSS selector describes \u2014 every link in a list, every price in a grid \u2014 without reading the rest of the page. Scope it to one control with ref, which is the number browser_view printed; any element on the page is only reachable that way.",
    properties: {
      select: { kind: "string", description: "CSS selector to read." },
      ref: {
        kind: "integer",
        description:
          "Read only inside this control, by the number browser_view printed.",
      },
      limit: {
        kind: "integer",
        description: "Stop after this many rows. Defaults to 50.",
        extras: { minimum: 1, maximum: 500 },
      },
    },
    required: ["select"],
    async run(route, args) {
      const select = stringValue(args, "select");
      if (select === void 0)
        throw new ArgumentError('browser_extract: "select" is required.');
      const ref = integerValue(args, "ref");
      const limit = integerValue(args, "limit");
      return route.extract({
        select,
        ...(ref === void 0 ? {} : { ref }),
        ...(limit === void 0 ? {} : { limit }),
      });
    },
  },
  {
    name: "browser_look",
    title: "Look at the page as a grid",
    description:
      'See the page without image tokens: it comes back as a grid of letters, one letter per cell, so a colour or a layout can be read as text. Use it for a canvas, a chart, a game or a page that draws itself, where there are no words to read. region crops to "x,y,width,height"; items adds more cells; diff reports only the cells that changed since the last look.',
    properties: {
      cols: {
        kind: "integer",
        description: "Cells across. Defaults to 12.",
        extras: { minimum: 2, maximum: 64 },
      },
      region: {
        kind: "string",
        description: 'Crop to this box in pixels: "x,y,width,height".',
      },
      items: {
        kind: "integer",
        description: "Cells down. Defaults to the height the grid implies.",
        extras: { minimum: 2, maximum: 96 },
      },
      diff: {
        kind: "boolean",
        description: "Report only the cells that changed since the last look.",
        extras: { default: true },
      },
    },
    async run(route, args) {
      const cols = integerValue(args, "cols");
      const region = stringValue(args, "region");
      const items = integerValue(args, "items");
      const diff = booleanValue(args, "diff");
      return route.look({
        ...(cols === void 0 ? {} : { cols }),
        ...(region === void 0 ? {} : { region }),
        ...(items === void 0 ? {} : { items }),
        ...(diff === void 0 ? {} : { diff }),
      });
    },
  },
  {
    name: "browser_wait",
    title: "Wait for the page",
    description:
      "Block until the page settles instead of reading it over and over: wait for text to appear, for text to go away, for the address to reach something, or for the page to stop changing. Returns as soon as the condition holds, and says what the page looks like when it does not. Every wait is bounded, so a page that never gets there reports that rather than hanging.",
    properties: {
      text: {
        kind: "string",
        description: "Wait until this text is on the page.",
      },
      gone: {
        kind: "string",
        description: "Wait until this text is off the page.",
      },
      url: {
        kind: "string",
        description: "Wait until the address contains this.",
      },
      quiet: {
        kind: "boolean",
        description: "Wait until the page stops changing.",
        extras: { default: false },
      },
      timeoutMs: {
        kind: "integer",
        description: "Give up after this many milliseconds. Defaults to 8000.",
        extras: { minimum: 50, maximum: 12e4 },
      },
    },
    async run(route, args) {
      const timeoutMs = integerValue(args, "timeoutMs");
      const text = stringValue(args, "text");
      const gone = stringValue(args, "gone");
      const url = stringValue(args, "url");
      const quiet = booleanValue(args, "quiet");
      return route.wait({
        ...(text === void 0 ? {} : { text }),
        ...(gone === void 0 ? {} : { gone }),
        ...(url === void 0 ? {} : { url }),
        ...(quiet === void 0 ? {} : { quiet }),
        ...(timeoutMs === void 0 ? {} : { timeoutMs }),
      });
    },
  },
  {
    name: "browser_scroll",
    title: "Scroll",
    description:
      "Scroll the page by a number of pixels. Negative goes up. This is what brings a lazy-loaded list into being; read after scrolling rather than reading the whole page first.",
    properties: {
      dy: {
        kind: "integer",
        description: "Pixels down. Negative goes up.",
      },
      dx: {
        kind: "integer",
        description: "Pixels right. Negative goes left.",
      },
      read: {
        kind: "boolean",
        description: "Read the page after scrolling. Defaults to true.",
        extras: { default: true },
      },
    },
    async run(route, args) {
      const dy = integerValue(args, "dy");
      const dx = integerValue(args, "dx");
      const read = booleanValue(args, "read");
      return route.scroll({
        ...(dy === void 0 ? {} : { dy }),
        ...(dx === void 0 ? {} : { dx }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_hover",
    title: "Hover",
    description:
      "Move the mouse onto a control and hold it there, which is how a menu that only opens on hover opens. Address it by ref, or by its name. Read after hovering when the menu is what you came for.",
    properties: {
      ref: {
        kind: "integer",
        description: "Control to hover, by the number browser_view printed.",
      },
      text: { kind: "string", description: "Control to hover, by its name." },
      read: {
        kind: "boolean",
        description: "Read the page after hovering. Defaults to true.",
        extras: { default: true },
      },
    },
    async run(route, args) {
      const ref = integerValue(args, "ref");
      const text = stringValue(args, "text");
      const read = booleanValue(args, "read");
      return route.hover({
        ...(ref === void 0 ? {} : { ref }),
        ...(text === void 0 ? {} : { text }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_check",
    title: "Check or uncheck",
    description:
      "Clicking blindly flips a control that is already right. This one reads the control first: checked true asks for checked and false asks for unchecked, and a call with neither only reports what it is. It says so when the box did not take the change.",
    properties: {
      ref: {
        kind: "integer",
        description: "The box or switch, by the number browser_view printed.",
      },
      checked: {
        kind: "boolean",
        description: "The state wanted. Leave it out to only report.",
      },
      read: {
        kind: "boolean",
        description: "Read the page afterwards. Defaults to true.",
        extras: { default: true },
      },
    },
    required: ["ref"],
    async run(route, args) {
      const ref = integerValue(args, "ref");
      if (ref === void 0)
        throw new ArgumentError('browser_check: "ref" is required.');
      const checked = booleanValue(args, "checked");
      const read = booleanValue(args, "read");
      return route.check({
        ref,
        ...(checked === void 0 ? {} : { checked }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_select",
    title: "Pick from a dropdown",
    description:
      "Choose an option in a dropdown by its value or by the words it shows. A native select is set directly; a custom listbox is opened and the option picked, which is why a plain click on the closed control was not enough.",
    properties: {
      ref: {
        kind: "integer",
        description: "The dropdown, by the number browser_view printed.",
      },
      field: {
        kind: "string",
        description: "The dropdown, by the label or name next to it.",
      },
      value: {
        kind: "string",
        description: "Option to choose, by value or by its visible text.",
      },
      read: {
        kind: "boolean",
        description: "Read the page afterwards. Defaults to true.",
        extras: { default: true },
      },
    },
    required: ["value"],
    async run(route, args) {
      const value = stringValue(args, "value");
      if (value === void 0)
        throw new ArgumentError('browser_select: "value" is required.');
      const ref = integerValue(args, "ref");
      const field = stringValue(args, "field");
      const read = booleanValue(args, "read");
      return route.select({
        value,
        ...(ref === void 0 ? {} : { ref }),
        ...(field === void 0 ? {} : { field }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_drag",
    title: "Drag",
    description:
      "Drag one thing onto another: a slider handle, a card into a column, a file onto a drop zone. Give each end by number, from the last read, and the move is sent as a real press, a series of moves and a release, which is what the page listens for.",
    properties: {
      fromRef: {
        kind: "integer",
        description: "Where the drag starts, by number.",
      },
      toRef: {
        kind: "integer",
        description: "Where the drag ends, by number.",
      },
      read: {
        kind: "boolean",
        description: "Read the page afterwards. Defaults to true.",
        extras: { default: true },
      },
    },
    required: ["fromRef", "toRef"],
    async run(route, args) {
      const fromRef = integerValue(args, "fromRef");
      const toRef = integerValue(args, "toRef");
      const read = booleanValue(args, "read");
      return route.drag({
        ...(fromRef === void 0 ? {} : { fromRef }),
        ...(toRef === void 0 ? {} : { toRef }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_upload",
    title: "Upload files",
    description:
      "Give files to a file input. The file chooser never opens: the files are handed to the input directly, so this is the only way an upload can be driven from here. Paths must be absolute.",
    properties: {
      ref: {
        kind: "integer",
        description: "The file input, by the number browser_view printed.",
      },
      files: { kind: "strings", description: "Absolute paths to upload." },
      read: {
        kind: "boolean",
        description: "Read the page afterwards. Defaults to true.",
        extras: { default: true },
      },
    },
    required: ["files"],
    async run(route, args) {
      const files = coerce(
        "browser_upload",
        "files",
        { kind: "strings", description: "" },
        args.files,
      );
      const ref = integerValue(args, "ref");
      const read = booleanValue(args, "read");
      return route.upload({
        files,
        ...(ref === void 0 ? {} : { ref }),
        ...(read === void 0 ? {} : { read }),
      });
    },
  },
  {
    name: "browser_grab",
    title: "Save an image",
    description:
      "Save the picture on the page \u2014 the largest image, a canvas, or the one a ref names \u2014 as a file, so it can be opened rather than described. Reach for it when the thing you want is pixels.",
    properties: {
      ref: { kind: "integer", description: "The image or canvas, by number." },
      name: { kind: "string", description: "File name to save it under." },
      count: {
        kind: "integer",
        description: "Save this many of the largest pictures. Defaults to 1.",
        extras: { minimum: 1, maximum: 20 },
      },
    },
    async run(route, args) {
      const ref = integerValue(args, "ref");
      const name = stringValue(args, "name");
      const count = integerValue(args, "count");
      return route.grab({
        ...(ref === void 0 ? {} : { ref }),
        ...(name === void 0 ? {} : { name }),
        ...(count === void 0 ? {} : { count }),
      });
    },
  },
  {
    name: "browser_eval",
    title: "Run JavaScript in the page",
    description:
      "Run an expression in the page and get its value back, for a fact no reading exposes: a computed style, a scroll height, a property on a global. Nothing is clicked and nothing is typed, and the page is not navigated. Prefer a reading when a reading answers it.",
    properties: {
      code: {
        kind: "string",
        description: "The expression to run. Its value is returned.",
      },
      awaitPromise: {
        kind: "boolean",
        description:
          "Wait for a promise the expression returns. Defaults to true.",
        extras: { default: true },
      },
    },
    required: ["code"],
    async run(route, args) {
      const code = stringValue(args, "code");
      if (code === void 0)
        throw new ArgumentError('browser_eval: "code" is required.');
      const awaitPromise = booleanValue(args, "awaitPromise");
      return route.evaluatePage({
        code,
        ...(awaitPromise === void 0 ? {} : { awaitPromise }),
      });
    },
  },
  {
    name: "browser_do",
    title: "Run a batch of steps",
    description:
      "Do a whole sequence in one call \u2014 open a menu, type into a field, press Enter, wait for the result \u2014 instead of one round trip per action. Each step names one thing: ref, tap, field with text, text, key, scroll, wait_text, wait_gone, wait_url. The batch stops at the first step that cannot proceed and says which one, so a half-done sequence is never reported as done.",
    properties: {
      steps: { kind: "steps", description: "The steps, in order." },
    },
    required: ["steps"],
    async run(route, args) {
      const steps = coerce(
        "browser_do",
        "steps",
        { kind: "steps", description: "" },
        args.steps,
      );
      return route.run(steps);
    },
  },
  {
    name: "browser_dialog",
    title: "Answer a dialog",
    description:
      "A confirm, an alert or a prompt stops the page until it is answered. With accept it is accepted and with text a prompt is filled in; with neither it only reports what is open. Use it when a click seemed to do nothing \u2014 an unhandled dialog is the usual reason.",
    properties: {
      accept: {
        kind: "boolean",
        description: "Accept the dialog. Leave it out to only report.",
      },
      text: { kind: "string", description: "Text for a prompt." },
    },
    async run(route, args) {
      const accept = booleanValue(args, "accept");
      const text = stringValue(args, "text");
      return route.dialog({
        ...(accept === void 0 ? {} : { accept }),
        ...(text === void 0 ? {} : { text }),
      });
    },
  },
  {
    name: "browser_cookie",
    title: "Cookies",
    description:
      "Read the cookies for the page, set one, or clear them all. Use it to keep a sign-in that a page stores in a cookie, or to see what the page was told to remember.",
    properties: {
      url: {
        kind: "string",
        description: "Read only the cookies this address sends.",
      },
      set: {
        kind: "string",
        description: 'Set one cookie as "name=value; path=/".',
      },
      domain: {
        kind: "string",
        description: "Domain for the cookie being set.",
      },
      clear: {
        kind: "boolean",
        description: "Clear every cookie first.",
        extras: { default: false },
      },
    },
    async run(route, args) {
      const url = stringValue(args, "url");
      const set = stringValue(args, "set");
      const domain = stringValue(args, "domain");
      const clear = booleanValue(args, "clear");
      return route.cookie({
        ...(url === void 0 ? {} : { url }),
        ...(set === void 0 ? {} : { set }),
        ...(domain === void 0 ? {} : { domain }),
        ...(clear === void 0 ? {} : { clear }),
      });
    },
  },
  {
    name: "browser_clipboard",
    title: "Clipboard",
    description:
      "Read what the page put on the clipboard, or put text there for a page that pastes. With set it writes; with nothing it reads.",
    properties: {
      set: { kind: "string", description: "Text to put on the clipboard." },
    },
    async run(route, args) {
      const set = stringValue(args, "set");
      return route.clipboard({ ...(set === void 0 ? {} : { set }) });
    },
  },
  {
    name: "browser_console",
    title: "Console",
    description:
      "What the page logged, newest last. A click that seemed to do nothing usually left a reason here, and so does a page that half-loaded.",
    properties: {
      limit: {
        kind: "integer",
        description: "Return this many of the newest lines. Defaults to 50.",
        extras: { minimum: 1, maximum: 400 },
      },
    },
    async run(route, args) {
      const limit = integerValue(args, "limit");
      return route.console({ ...(limit === void 0 ? {} : { limit }) });
    },
  },
  {
    name: "browser_network",
    title: "Network",
    description:
      "The requests the page made, with their status. Use it when a page is empty or a submission seemed to vanish: a failed request and a request that was never made look the same on the page and different here.",
    properties: {
      filter: {
        kind: "string",
        description: "Only rows whose address contains this.",
      },
      limit: {
        kind: "integer",
        description: "Return this many of the newest rows. Defaults to 50.",
        extras: { minimum: 1, maximum: 400 },
      },
    },
    async run(route, args) {
      const filter = stringValue(args, "filter");
      const limit = integerValue(args, "limit");
      return route.network({
        ...(filter === void 0 ? {} : { filter }),
        ...(limit === void 0 ? {} : { limit }),
      });
    },
  },
  {
    name: "browser_failed",
    title: "Failed requests",
    description:
      "Only the requests that never finished, with the reason. This is the short list behind a page that looks broken.",
    properties: {
      limit: {
        kind: "integer",
        description: "Return this many of the newest. Defaults to 50.",
        extras: { minimum: 1, maximum: 200 },
      },
    },
    async run(route, args) {
      const limit = integerValue(args, "limit");
      return route.failed({ ...(limit === void 0 ? {} : { limit }) });
    },
  },
  {
    name: "browser_tabs",
    title: "Tabs",
    description:
      "List the open tabs, switch to one by index, or close one. A page that opened a second window to sign in or to show a document is reachable only through here.",
    properties: {
      action: {
        kind: "enum",
        values: ["list", "switch", "close"],
        description: "What to do. Defaults to list.",
      },
      index: {
        kind: "integer",
        description:
          "Which tab, as the list printed it. Needed by switch and close.",
        extras: { minimum: 0 },
      },
    },
    async run(route, args) {
      const action = stringValue(args, "action");
      const index = integerValue(args, "index");
      return route.tabs({
        ...(action === void 0 ? {} : { action }),
        ...(index === void 0 ? {} : { index }),
      });
    },
  },
  {
    name: "browser_downloads",
    title: "Downloads",
    description:
      "The files this profile has downloaded, newest last, with their size and where they landed. A download that never appeared is a click that never started one.",
    properties: {},
    async run(route) {
      return route.downloads();
    },
  },
  {
    name: "browser_media",
    title: "Media",
    description:
      'The streams the page played, and a way to save one: save "main" takes the one the page was really playing, an index takes that row, and a piece of its address matches. Use it for a video or audio file the page will not hand over as a link.',
    properties: {
      all: {
        kind: "boolean",
        description:
          "Include request streams, not only media. Defaults to false.",
        extras: { default: false },
      },
      save: {
        kind: "string",
        description:
          'Save this stream: "main", an index, or part of its address.',
      },
      watch: {
        kind: "boolean",
        description: "Only report, without saving.",
        extras: { default: false },
      },
    },
    async run(route, args) {
      const all = booleanValue(args, "all");
      const save = stringValue(args, "save");
      const watch = booleanValue(args, "watch");
      return route.media({
        ...(all === void 0 ? {} : { all }),
        ...(save === void 0 ? {} : { save }),
        ...(watch === void 0 ? {} : { watch }),
      });
    },
  },
  {
    name: "browser_pdf",
    title: "Print to PDF",
    description:
      "Print the page to a PDF file and say where it landed. Use it for a receipt, an invoice or a document the page renders but does not offer to download.",
    properties: {},
    async run(route) {
      return route.pdf();
    },
  },
  {
    name: "browser_prepare",
    title: "Prepare for animation",
    description:
      "Get a canvas, a game or a video ready and measure it: it takes the focus, counts the frames the page actually draws over a few seconds, and reports the input surfaces it found. Use it before reading a page that draws itself, so a still frame is not mistaken for a page that is running.",
    properties: {
      seconds: {
        kind: "integer",
        description: "How long to count frames. Defaults to 2.",
        extras: { minimum: 1, maximum: 30 },
      },
      focus: {
        kind: "boolean",
        description: "Take the focus first. Defaults to true.",
        extras: { default: true },
      },
    },
    async run(route, args) {
      const seconds = integerValue(args, "seconds");
      const focus = booleanValue(args, "focus");
      return route.prepare({
        ...(seconds === void 0 ? {} : { seconds }),
        ...(focus === void 0 ? {} : { focus }),
      });
    },
  },
  {
    name: "browser_mode",
    title: "Show or hide the window",
    description:
      "Say whether the browser draws a window you can watch, and get the mode it is in now. Visible is the default: a page nobody can see makes a wrong reading look like a right one. Changing it means the browser is put down and brought back up in the other mode on the same page, so it takes a moment. This does not change how clicks are delivered; leave the display out to ask.",
    properties: {
      display: {
        kind: "enum",
        description:
          "visible to show the window, headless to hide it. Leave it out to ask which is in force.",
        values: ["visible", "headless"],
      },
    },
    async run(route, args) {
      const display = args.display;
      if (display !== void 0 && display !== "visible" && display !== "headless")
        throw new ArgumentError(
          'browser_mode: display has to be "visible" or "headless"',
        );
      return route.mode(display === void 0 ? {} : { display });
    },
  },
  {
    name: "browser_ask",
    title: "Ask the chat in the page",
    description:
      "Say something to a chat that is open in the page \u2014 a model, a support window, a search box \u2014 and read its answer back in the same call. Types into the box, presses Enter, then waits until the answer stops growing. Use it to get an answer without a read between every step.",
    properties: {
      text: {
        kind: "string",
        description: "The name of the box, when no ref names it.",
      },
      ref: {
        kind: "integer",
        description: "The number of the box, from browser_view.",
        extras: { minimum: 0 },
      },
      said: {
        kind: "string",
        description: "What to say. Defaults to nothing sent.",
      },
      submit: {
        kind: "boolean",
        description: "Press Enter after typing. Defaults to true.",
        extras: { default: true },
      },
      timeoutMs: {
        kind: "integer",
        description:
          "How long to wait for the reply to settle. Defaults to 45000.",
        extras: { minimum: 1, maximum: 6e5 },
      },
    },
    async run(route, args) {
      const text = stringValue(args, "text");
      const ref = integerValue(args, "ref");
      const said = stringValue(args, "said");
      const submit = booleanValue(args, "submit");
      const timeoutMs = integerValue(args, "timeoutMs");
      return route.ask({
        ...(text === void 0 ? {} : { text }),
        ...(ref === void 0 ? {} : { ref }),
        ...(said === void 0 ? {} : { said }),
        ...(submit === void 0 ? {} : { submit }),
        ...(timeoutMs === void 0 ? {} : { timeoutMs }),
      });
    },
  },
  {
    name: "browser_review",
    title: "Ask for a review round",
    description:
      "Ask the chat in the page to review a repository and take its review back as a list: builds the message, sends it, waits for the answer, and writes the round down so the next round knows what was already said. Use it for a review round, not for a one-off question (that is browser_ask).",
    properties: {
      text: {
        kind: "string",
        description: "The name of the box, when no ref names it.",
      },
      ref: {
        kind: "integer",
        description: "The number of the box, from browser_view.",
        extras: { minimum: 0 },
      },
      said: {
        kind: "string",
        description: "What to send instead of the built message.",
      },
      timeoutMs: {
        kind: "integer",
        description:
          "How long to wait for the reply to settle. Defaults to 45000.",
        extras: { minimum: 1, maximum: 6e5 },
      },
    },
    async run(route, args) {
      const text = stringValue(args, "text");
      const ref = integerValue(args, "ref");
      const said = stringValue(args, "said");
      const timeoutMs = integerValue(args, "timeoutMs");
      return route.review({
        ...(text === void 0 ? {} : { text }),
        ...(ref === void 0 ? {} : { ref }),
        ...(said === void 0 ? {} : { said }),
        ...(timeoutMs === void 0 ? {} : { timeoutMs }),
      });
    },
  },
  {
    name: "browser_review_verdict",
    title: "Record a review verdict",
    description:
      "Record what happened to each point of the last review round, so the next round leaves settled points out: point numbers are the ones browser_review printed, and each mark is fixed, verified (checked in the code and the point does not apply), invalid, or open. With no marks, lists what is settled.",
    properties: {
      marks: {
        kind: "marks",
        description:
          "One {point, verdict} per point. verdict is fixed, verified, invalid or open.",
      },
    },
    async run(route, args) {
      const raw = args.marks;
      const marks =
        raw === void 0
          ? []
          : raw.map((mark) => {
              if (typeof mark !== "object" || mark === null)
                throw new ArgumentError(
                  "browser_review_verdict: each mark is {point, verdict}",
                );
              const point = mark.point;
              const verdict = mark.verdict;
              if (typeof point !== "number" || !Number.isInteger(point))
                throw new ArgumentError(
                  "browser_review_verdict: point has to be a whole number",
                );
              if (!VERDICTS.includes(verdict))
                throw new ArgumentError(
                  "browser_review_verdict: verdict has to be fixed, verified, invalid or open",
                );
              return { point, verdict };
            });
      return route.reviewVerdict({ marks });
    },
  },
  {
    name: "browser_resume",
    title: "Take the page back",
    description:
      "Take the page back: clears the hold so the next action is sent at once instead of waiting it out, and ends a takeover. Reports the page it is now holding.",
    properties: {},
    async run(route) {
      return route.resume();
    },
  },
  {
    name: "browser_close",
    title: "Close the browser",
    description:
      'Let go of what this route was using. By default that is the tab it borrowed from your own Chrome: the tab closes and your browser keeps running, so nothing you were doing is interrupted. Under transport: "owned" it closes the separate browser it started and releases that process; the next browser_open cold-starts one again. Either way this happens by itself after the idle window, so calling it early only saves the wait.',
    properties: {},
    async run(route) {
      return textResult(formatState(await route.close()));
    },
  },
];
var TOOL_DEFINITIONS = TOOLS.map(toDefinition);
var VERDICTS = ["fixed", "verified", "invalid", "open"];
var TOOL_BY_NAME = new Map(TOOLS.map((tool) => [tool.name, tool]));
async function dispatch(route, name, args) {
  const tool = TOOL_BY_NAME.get(name);
  if (tool === void 0) return unknownTool(name);
  try {
    const validated = validate(tool, args);
    return await tool.run(route, validated);
  } catch (error) {
    return failure(describeError(error));
  }
}
function unknownTool(name) {
  return failure(`unknown tool: ${name}`);
}
function validate(tool, raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ArgumentError(`${tool.name}: arguments must be an object.`);
  }
  const input = raw;
  for (const key of Object.keys(input)) {
    if (!Object.prototype.hasOwnProperty.call(tool.properties, key)) {
      throw new ArgumentError(`${tool.name}: unexpected argument "${key}".`);
    }
  }
  const output = {};
  for (const [key, property] of Object.entries(tool.properties)) {
    const value = input[key];
    if (value === void 0 || value === null) continue;
    output[key] = coerce(tool.name, key, property, value);
  }
  for (const key of tool.required ?? []) {
    if (!Object.prototype.hasOwnProperty.call(output, key)) {
      throw new ArgumentError(`${tool.name}: "${key}" is required.`);
    }
  }
  return output;
}
function coerce(tool, key, property, value) {
  switch (property.kind) {
    case "string":
      if (typeof value !== "string") {
        throw new ArgumentError(`${tool}: "${key}" must be a string.`);
      }
      return value;
    case "boolean":
      if (typeof value !== "boolean") {
        throw new ArgumentError(`${tool}: "${key}" must be a boolean.`);
      }
      return value;
    case "integer": {
      if (typeof value === "number" && Number.isSafeInteger(value)) {
        return value;
      }
      if (typeof value === "string" && /^-?\d+$/.test(value)) {
        const parsed = Number(value);
        if (Number.isSafeInteger(parsed)) return parsed;
      }
      throw new ArgumentError(`${tool}: "${key}" must be an integer.`);
    }
    case "enum": {
      const values = property.values ?? [];
      if (typeof value !== "string" || !values.includes(value)) {
        throw new ArgumentError(
          `${tool}: "${key}" must be one of ${values.join(", ")}.`,
        );
      }
      return value;
    }
    case "strings": {
      if (!Array.isArray(value)) {
        throw new ArgumentError(`${tool}: "${key}" must be a list of strings.`);
      }
      const out = [];
      for (const item of value) {
        if (typeof item !== "string") {
          throw new ArgumentError(
            `${tool}: "${key}" must be a list of strings.`,
          );
        }
        out.push(item);
      }
      return out;
    }
    case "marks": {
      if (!Array.isArray(value)) {
        throw new ArgumentError(`${tool}: "${key}" must be a list of marks.`);
      }
      return value;
    }
    case "steps": {
      if (!Array.isArray(value)) {
        throw new ArgumentError(`${tool}: "${key}" must be a list of steps.`);
      }
      return value.map((item) => stepOf(tool, key, item));
    }
  }
}
function stepOf(tool, key, value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ArgumentError(`${tool}: every "${key}" entry must be an object.`);
  }
  const from = value;
  const take = (name, check) => {
    const raw = from[name];
    if (raw === void 0) return void 0;
    const done = check(raw);
    if (done === void 0) {
      throw new ArgumentError(`${tool}: step "${name}" has the wrong type.`);
    }
    return done;
  };
  const asText = (input) => (typeof input === "string" ? input : void 0);
  const asInt = (input) =>
    typeof input === "number" && Number.isSafeInteger(input) ? input : void 0;
  const asBool = (input) => (typeof input === "boolean" ? input : void 0);
  const step = {
    ...(take("ref", asInt) === void 0 ? {} : { ref: take("ref", asInt) }),
    ...(take("tap", asText) === void 0 ? {} : { tap: take("tap", asText) }),
    ...(take("text", asText) === void 0 ? {} : { text: take("text", asText) }),
    ...(take("field", asText) === void 0
      ? {}
      : { field: take("field", asText) }),
    ...(take("key", asText) === void 0 ? {} : { key: take("key", asText) }),
    ...(take("scroll", asInt) === void 0
      ? {}
      : { scroll: take("scroll", asInt) }),
    ...(take("submit", asBool) === void 0
      ? {}
      : { submit: take("submit", asBool) }),
    ...(take("wait_text", asText) === void 0
      ? {}
      : { waitText: take("wait_text", asText) }),
    ...(take("wait_gone", asText) === void 0
      ? {}
      : { waitGone: take("wait_gone", asText) }),
    ...(take("wait_url", asText) === void 0
      ? {}
      : { waitUrl: take("wait_url", asText) }),
  };
  return step;
}
function describeError(error) {
  if (error instanceof RouteClosedError) {
    return "no browser is running. Call browser_open first.";
  }
  if (error instanceof StaleRefError) {
    return error.message === ""
      ? "the page changed since the last read. Call browser_view and use the new refs."
      : error.message;
  }
  if (error instanceof Error) {
    return error.message === "" ? "browser tool failed." : error.message;
  }
  return "browser tool failed.";
}
function stringValue(args, key) {
  const value = args[key];
  return typeof value === "string" ? value : void 0;
}
function integerValue(args, key) {
  const value = args[key];
  return typeof value === "number" ? value : void 0;
}
function booleanValue(args, key) {
  const value = args[key];
  return typeof value === "boolean" ? value : void 0;
}
function textResult(text) {
  return { content: [{ type: "text", text }] };
}
function failure(text) {
  return { content: [{ type: "text", text }], isError: true };
}
function formatState(state) {
  if (!state.running) {
    return [
      `running: false`,
      `transport: none`,
      `wanted: ${state.transport}`,
      `profile: ${state.profile}`,
    ].join("\n");
  }
  return [
    `running: ${state.running}`,
    `transport: ${state.transport}`,
    /* Printed with the transport because it explains it. A person who asked
       for their own Chrome and got a new window needs the sentence that says
       which of the three things is missing. */
    ...(state.note === null ? [] : [`note: ${state.note}`]),
    `pid: ${state.pid === null ? "null" : state.pid}`,
    `profile: ${state.profile}`,
    `url: ${state.url === null ? "null" : state.url}`,
    `title: ${state.title === null ? "null" : state.title}`,
    `headless: ${state.headless}`,
    `idleMs: ${state.idleMs}`,
    `closesInMs: ${state.closesInMs === null ? "null" : state.closesInMs}`,
  ].join("\n");
}
function formatLogin(state) {
  const lines = [
    `profile: ${state.profile}`,
    `saved: ${state.saved === null ? "not read" : String(state.saved)}`,
  ];
  if (state.text !== "") lines.push(state.text);
  return lines.join("\n");
}
function toDefinition(tool) {
  const properties = {};
  for (const [key, property] of Object.entries(tool.properties)) {
    properties[key] = toPropertySchema(property);
  }
  const inputSchema = {
    type: "object",
    properties,
    additionalProperties: false,
  };
  if (tool.required !== void 0 && tool.required.length > 0) {
    inputSchema.required = [...tool.required];
  }
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema,
  };
}
function toPropertySchema(property) {
  const type =
    property.kind === "enum"
      ? "string"
      : property.kind === "strings" ||
          property.kind === "steps" ||
          property.kind === "marks"
        ? "array"
        : property.kind;
  const schema = {
    type,
    description: property.description,
  };
  if (property.kind === "strings") {
    schema.items = { type: "string" };
  }
  if (property.kind === "steps") {
    schema.items = {
      type: "object",
      properties: {
        ref: { type: "integer" },
        tap: { type: "string" },
        text: { type: "string" },
        field: { type: "string" },
        key: { type: "string" },
        scroll: { type: "integer" },
        submit: { type: "boolean" },
        wait_text: { type: "string" },
        wait_gone: { type: "string" },
        wait_url: { type: "string" },
      },
      additionalProperties: false,
    };
  }
  if (property.kind === "marks") {
    schema.items = {
      type: "object",
      properties: {
        point: { type: "integer" },
        verdict: {
          type: "string",
          enum: ["fixed", "verified", "invalid", "open"],
        },
      },
      required: ["point", "verdict"],
      additionalProperties: false,
    };
  }
  if (property.values !== void 0) schema.enum = [...property.values];
  if (property.extras !== void 0) Object.assign(schema, property.extras);
  return schema;
}

// packages/browser-control/src/mcp.ts
var SERVER_NAME = "oxrail-browser-control";
var MODERN_VERSION = "2026-07-28";
var LEGACY_VERSION = "2025-11-25";
var SUPPORTED_VERSIONS = [MODERN_VERSION];
var LEGACY_VERSIONS = [MODERN_VERSION, LEGACY_VERSION];
var RESULT_TYPE = "complete";
var TOOLS_TTL_MS = 0;
var TOOLS_CACHE_SCOPE = "private";
var PROTOCOL_META_KEY = "io.modelcontextprotocol/protocolVersion";
var SERVER_INFO_META_KEY = "io.modelcontextprotocol/serverInfo";
var PARSE_ERROR = -32700;
var INVALID_REQUEST = -32600;
var METHOD_NOT_FOUND = -32601;
var INVALID_PARAMS = -32602;
var UNSUPPORTED_PROTOCOL_VERSION = -32022;
function serveMcp(options) {
  const { stdin, stdout, stderr, route, version } = options;
  const instructions = options.instructions;
  let closed = false;
  let finishing = false;
  let buffer = "";
  let writeQueue = Promise.resolve();
  let resolveClosed = () => {};
  const closedPromise = new Promise((resolve) => {
    resolveClosed = resolve;
  });
  const inFlight = /* @__PURE__ */ new Set();
  const cancelled = /* @__PURE__ */ new Set();
  function write(payload) {
    if (closed) return;
    let line;
    try {
      line = `${JSON.stringify(payload)}
`;
    } catch (error) {
      note(stderr, "could not serialise a reply", error);
      return;
    }
    writeQueue = writeQueue
      .then(
        () =>
          new Promise((resolve) => {
            if (closed) {
              resolve();
              return;
            }
            try {
              stdout.write(line, () => resolve());
            } catch (error) {
              note(stderr, "could not write a reply", error);
              resolve();
            }
          }),
      )
      .catch((error) => {
        note(stderr, "the reply queue failed", error);
      });
  }
  function sendError(id, code, message, data) {
    const error = { code, message };
    if (data !== void 0) error.data = data;
    write({ jsonrpc: "2.0", id, error });
  }
  function handleLine(line) {
    if (line.trim() === "") return;
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      sendError(null, PARSE_ERROR, "parse error");
      return;
    }
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      sendError(null, INVALID_REQUEST, "invalid request");
      return;
    }
    handleMessage(parsed);
  }
  function handleMessage(message) {
    const method = message.method;
    const id = message.id;
    const params = message.params;
    const hasId = id !== void 0;
    if (typeof method !== "string") {
      if (hasId) sendError(id, INVALID_REQUEST, "invalid request");
      return;
    }
    if (!hasId) {
      handleNotification(method, params);
      return;
    }
    switch (method) {
      case "server/discover":
        sendDiscover(id, params);
        return;
      case "initialize":
        sendInitialize(id, params);
        return;
      case "tools/list":
        write({
          jsonrpc: "2.0",
          id,
          result: {
            resultType: RESULT_TYPE,
            ttlMs: TOOLS_TTL_MS,
            cacheScope: TOOLS_CACHE_SCOPE,
            tools: TOOL_DEFINITIONS,
          },
        });
        return;
      case "tools/call":
        startToolCall(id, params);
        return;
      case "ping":
        write({ jsonrpc: "2.0", id, result: { resultType: RESULT_TYPE } });
        return;
      default:
        sendError(id, METHOD_NOT_FOUND, `method not found: ${method}`);
    }
  }
  function handleNotification(method, params) {
    if (method === "notifications/cancelled") {
      const requestId = readCancelledId(params);
      if (requestId !== void 0) {
        const key = idKey(requestId);
        if (key !== null && inFlight.has(key)) cancelled.add(key);
      }
    }
  }
  function sendDiscover(id, params) {
    const requested = readRequestedVersion(params);
    if (requested !== void 0 && !SUPPORTED_VERSIONS.includes(requested)) {
      sendError(
        id,
        UNSUPPORTED_PROTOCOL_VERSION,
        "Unsupported protocol version",
        {
          supported: [...SUPPORTED_VERSIONS],
        },
      );
      return;
    }
    const result = {
      resultType: RESULT_TYPE,
      supportedVersions: [...SUPPORTED_VERSIONS],
      capabilities: { tools: {} },
      _meta: {
        [SERVER_INFO_META_KEY]: { name: SERVER_NAME, version },
      },
    };
    if (instructions !== void 0) result.instructions = instructions;
    write({ jsonrpc: "2.0", id, result });
  }
  function sendInitialize(id, params) {
    const requested = readProtocolVersion(params);
    const protocolVersion =
      requested !== void 0 && LEGACY_VERSIONS.includes(requested)
        ? requested
        : LEGACY_VERSION;
    write({
      jsonrpc: "2.0",
      id,
      result: {
        resultType: RESULT_TYPE,
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version },
      },
    });
  }
  function startToolCall(id, params) {
    const name = readToolName(params);
    if (name === null) {
      sendError(id, INVALID_PARAMS, "invalid params: tool name is required");
      return;
    }
    const key = idKey(id);
    if (key !== null) inFlight.add(key);
    const args = readToolArguments(params);
    void (async () => {
      let result;
      try {
        result = await dispatch(route, name, args);
      } catch (error) {
        result = failure2(error);
      }
      const wasCancelled = key !== null && cancelled.delete(key);
      if (key !== null) inFlight.delete(key);
      if (wasCancelled) return;
      write({ jsonrpc: "2.0", id, result: toCallResult(result) });
    })();
  }
  function handleData(chunk) {
    if (closed) return;
    buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
    let index = buffer.indexOf("\n");
    while (index !== -1) {
      const line = buffer.slice(0, index).replace(/\r$/, "");
      buffer = buffer.slice(index + 1);
      handleLine(line);
      index = buffer.indexOf("\n");
    }
  }
  async function finish() {
    if (finishing) return;
    finishing = true;
    try {
      await route.close();
    } catch (error) {
      note(stderr, "closing the browser route failed", error);
    }
    const drained = writeQueue;
    await drained.catch(() => void 0);
    if (!closed) {
      closed = true;
      resolveClosed();
    }
  }
  function close() {
    if (closed) return;
    closed = true;
    stdin.removeListener("data", handleData);
    resolveClosed();
  }
  stdin.setEncoding?.("utf8");
  stdin.on("data", handleData);
  stdin.on("error", (error) => {
    note(stderr, "stdin failed", error);
  });
  stdin.on("end", () => {
    void finish();
  });
  return { closed: closedPromise, close };
}
function idKey(id) {
  if (typeof id === "number") return `n:${id}`;
  if (typeof id === "string") return `s:${id}`;
  return null;
}
function readObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value;
}
function readProtocolVersion(params) {
  const object = readObject(params);
  if (object === null) return void 0;
  const value = object.protocolVersion;
  return typeof value === "string" ? value : void 0;
}
function readRequestedVersion(params) {
  const object = readObject(params);
  if (object === null) return void 0;
  const meta = readObject(object._meta);
  if (meta !== null && typeof meta[PROTOCOL_META_KEY] === "string") {
    return meta[PROTOCOL_META_KEY];
  }
  return readProtocolVersion(object);
}
function readCancelledId(params) {
  const object = readObject(params);
  if (object === null) return void 0;
  return object.requestId;
}
function readToolName(params) {
  const object = readObject(params);
  if (object === null) return null;
  return typeof object.name === "string" ? object.name : null;
}
function readToolArguments(params) {
  const object = readObject(params);
  if (object === null) return {};
  return object.arguments ?? {};
}
function toCallResult(result) {
  const content = result.content.map((block) =>
    block.type === "text"
      ? { type: "text", text: block.text }
      : { type: "image", data: block.data, mimeType: block.mimeType },
  );
  const payload = {
    resultType: RESULT_TYPE,
    content,
  };
  if (result.isError === true) payload.isError = true;
  return payload;
}
function failure2(error) {
  const message =
    error instanceof Error && error.message !== ""
      ? error.message
      : "browser tool failed.";
  return { content: [{ type: "text", text: message }], isError: true };
}
function note(stderr, message, error) {
  const detail =
    error === void 0
      ? ""
      : error instanceof Error
        ? error.message
        : String(error);
  const line =
    detail === ""
      ? `browser-control: ${message}
`
      : `browser-control: ${message}: ${detail}
`;
  try {
    stderr.write(line);
  } catch {}
}

// packages/browser-control/src/main.ts
var VERSION = "0.1.0-alpha.8";
var USAGE =
  "usage: oxrail-browser-control [--version|--help]  (stdio MCP server for the Browser Control route)";
var INSTRUCTIONS =
  "This server asks the person's own Chrome for a tab through the Oxrail extension, reads the page under a character budget, and clicks by the number the read printed. It only drives tabs it opened itself. Call browser_open before any other browser tool, and browser_close when the work is done.";
async function main(argv = process.argv.slice(2)) {
  if (argv.includes("--version")) {
    process.stdout.write(`oxrail-browser-control ${VERSION}
`);
    return 0;
  }
  if (argv.includes("--help")) {
    process.stdout.write(`${USAGE}
`);
    return 0;
  }
  for (const argument of argv) {
    if (!argument.startsWith("-")) continue;
    process.stderr.write(
      `browser-control: ignoring unknown argument ${argument}
`,
    );
  }
  const env = process.env;
  const {
    CdpBrowserRoute: CdpBrowserRoute2,
    transportFromEnv: transportFromEnv2,
  } = await Promise.resolve().then(() => (init_route(), route_exports));
  let bridge = null;
  let stopWatching = null;
  if (transportFromEnv2(env) === "attach") {
    const { startBridge: startBridge2 } = await Promise.resolve().then(
      () => (init_bridge(), bridge_exports),
    );
    try {
      bridge = await startBridge2({ env });
      process.stderr.write(
        `browser-control: extension bridge listening on 127.0.0.1:${bridge.port}
`,
      );
      const setup = await Promise.resolve().then(
        () => (init_extension_setup(), extension_setup_exports),
      );
      const prepared = await setup
        .prepareExtension({ env, port: bridge.port, token: bridge.token })
        .catch(async (error) => {
          const fallback = {
            dir: setup.extensionDir(env),
            written: false,
            missing: error instanceof Error ? error.message : String(error),
            install: null,
            crx: null,
          };
          await setup.recordInstall(env, fallback).catch(() => void 0);
          return fallback;
        });
      process.stderr.write(setup.setupLines(prepared));
      if (!bridge.onDefaultPort) {
        process.stderr.write(
          "browser-control: that port was taken, so a self-installed copy cannot find this bridge; load the folder above instead, or free 47821 and restart\n",
        );
      }
      const listening = bridge;
      stopWatching = setup.watchForExtension({
        env,
        connected: () => listening.state().extension !== null,
        ...(setup.needsExtensionsPage(prepared.install)
          ? {}
          : { open: () => void 0 }),
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      process.stderr.write(
        `browser-control: could not listen for the extension (${detail}); staying on an isolated browser
`,
      );
    }
  }
  const route = new CdpBrowserRoute2();
  const server = serveMcp({
    stdin: process.stdin,
    stdout: process.stdout,
    stderr: process.stderr,
    route,
    version: VERSION,
    instructions: INSTRUCTIONS,
  });
  let shutdown = null;
  const stop = () => {
    shutdown ??= (async () => {
      stopWatching?.();
      try {
        await bridge?.close();
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        process.stderr.write(
          `browser-control: closing the extension bridge failed: ${detail}
`,
        );
      }
      try {
        await route.close();
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        process.stderr.write(
          `browser-control: closing the browser route failed: ${detail}
`,
        );
      }
      server.close();
    })();
    return shutdown;
  };
  const onSignal = () => {
    void stop();
  };
  process.once("SIGTERM", onSignal);
  process.once("SIGINT", onSignal);
  await server.closed;
  await stop();
  process.exit(0);
}
function samePath(left, right) {
  try {
    return realpathSync(left) === realpathSync(right);
  } catch {
    return left === right;
  }
}
var entry = process.argv[1];
if (entry !== void 0 && samePath(entry, fileURLToPath2(import.meta.url))) {
  process.exitCode = await main();
}
export { VERSION, main };
