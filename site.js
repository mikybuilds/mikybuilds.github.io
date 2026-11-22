/* Site script for every page: IT / EN, theme, section marker, reveals, intro headline, count-up, project preview, viewer tabs, copy buttons. No libraries. */
"use strict";

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: fine */ } }
};
const root = document.documentElement;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasIO = "IntersectionObserver" in window;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- language: Italian is the text of the page, English comes from window.PAGE_EN ---------- */
const EN = Object.assign({ _themeToDark: "Dark", _themeToLight: "Light" }, window.PAGE_EN || {});
const IT = { _themeToDark: "Scuro", _themeToLight: "Chiaro" };
document.querySelectorAll("[data-i18n]").forEach((el) => { IT[el.dataset.i18n] = el.textContent; });
document.querySelectorAll("[data-i18n-label]").forEach((el) => {
  IT[el.dataset.i18nLabel] = el.getAttribute(el.tagName === "IMG" ? "alt" : "aria-label");
});
const metaDesc = document.querySelector('meta[name="description"]');
IT._title = document.title; IT._desc = metaDesc ? metaDesc.content : "";

let lang = "it";
const dict = () => (lang === "en" ? EN : IT);
let afterLang = () => {};

function setLang(code) {
  lang = code === "en" ? "en" : "it";
  const d = dict();
  root.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { if (d[el.dataset.i18n] != null) el.textContent = d[el.dataset.i18n]; });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => {
    if (d[el.dataset.i18nLabel] != null) el.setAttribute(el.tagName === "IMG" ? "alt" : "aria-label", d[el.dataset.i18nLabel]);
  });
  if (d._title) document.title = d._title;
  if (metaDesc && d._desc) metaDesc.content = d._desc;
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  store.set("lang", lang);
  paintTheme();
  afterLang();
}

/* ---------- theme ---------- */
const themeBtn = document.getElementById("theme");
function isDark() {
  const t = root.dataset.theme;
  return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}
function paintTheme() {
  const dark = isDark(), d = dict();
  const next = dark ? d._themeToLight : d._themeToDark;
  themeBtn.setAttribute("aria-label", next);
  const l = themeBtn.querySelector(".t-label");
  if (l) l.textContent = next;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = dark ? "#111317" : "#F3F4F6";
}
function setTheme(t) {
  if (t === "light" || t === "dark") root.dataset.theme = t; else delete root.dataset.theme;
  store.set("theme", t || "");
  paintTheme();
}
themeBtn.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  if (!calm && document.startViewTransition) document.startViewTransition(() => setTheme(next));   // a 200 ms crossfade, see base.css
  else setTheme(next);
});
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintTheme);

/* ---------- start ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
setTheme(store.get("theme") || "");
setLang(store.get("lang") || ((navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en"));
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

/* ---------- intro headline: every word rises from behind a mask, once, under 600 ms ---------- */
document.querySelectorAll(".display").forEach((h) => {
  if (!calm && h.hasAttribute("data-split")) {
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap((w, i) => {
      const m = document.createElement("span"), s = document.createElement("span");
      m.className = "wm"; s.className = "w"; s.style.setProperty("--i", i); s.textContent = w; m.append(s);
      return i < words.length - 1 ? [m, document.createTextNode(" ")] : [m];
    }));
  }
  h.classList.add("ready");
});

/* ---------- numbers count up once when they appear ---------- */
const cnts = [...document.querySelectorAll(".cnt")];
const fmtNum = (n) => n >= 1000 ? (lang === "en" ? n.toLocaleString("en-US") : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")) : String(n);
const paintCnt = (el) => { el.textContent = fmtNum(Math.round(el._v)); };
cnts.forEach((el) => { el._v = Number(el.dataset.count); });
if (cnts.length && !calm && hasIO) {
  cnts.forEach((el) => { el._v = 0; paintCnt(el); });
  const co = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    co.disconnect();
    const t0 = performance.now();
    const tick = (now) => {
      const t = clamp((now - t0) / 900, 0, 1), e = 1 - Math.pow(2, -10 * t);
      cnts.forEach((el) => { el._v = Number(el.dataset.count) * (t === 1 ? 1 : e); paintCnt(el); });
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
  co.observe(cnts[0].closest("dl, ul, div"));
}
let afterLangStage = () => {};
afterLang = () => { cnts.forEach(paintCnt); afterLangStage(); };
afterLang();

/* ---------- reveals: each block arrives once, 8 px and 360 ms ---------- */
const revealEls = [...document.querySelectorAll("[data-r]")];
if (calm || !hasIO) {
  revealEls.forEach((el) => el.classList.add("in"));
} else {
  const ro = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    ro.unobserve(e.target);
    e.target.classList.add("in");
  }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealEls.forEach((el) => ro.observe(el));
}

/* ---------- home: the nav marks the section you are in ---------- */
const navLinks = [...document.querySelectorAll(".site-nav a[data-sec]")];
if (navLinks.length && document.body.dataset.page === "home") {
  const secs = navLinks.map((a) => document.getElementById(a.dataset.sec));
  const mark = () => {
    let idx = -1;
    for (let k = secs.length - 1; k >= 0; k--) { if (secs[k] && secs[k].getBoundingClientRect().top < window.innerHeight * 0.4) { idx = k; break; } }
    navLinks.forEach((a, k) => { if (k === idx) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  };
  let ticking = false;
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; mark(); }); } }, { passive: true });
  mark();
}

/* ---------- home: "a typical day" with Ferrara's clock and a "now" line (DESIGN_RULES 6.9) ---------- */
const logList = document.querySelector(".log-list");
if (logList) {
  const items = [...logList.querySelectorAll("li[data-t]")];
  const clockEl = document.getElementById("log-now");
  const states = [...document.querySelectorAll("[data-state]")];
  const nowLi = document.createElement("li");
  nowLi.className = "now";
  nowLi.setAttribute("aria-hidden", "true");
  const nowT = document.createElement("span");
  nowT.className = "now-t";
  nowLi.append(nowT);
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" });
  const romeNow = () => {
    const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { hm: parts.hour + ":" + parts.minute, min: Number(parts.hour) * 60 + Number(parts.minute), day: parts.weekday };
  };
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const paintLog = () => {
    const n = romeNow();
    clockEl.textContent = n.hm;
    clockEl.dateTime = n.hm;
    nowT.textContent = (lang === "en" ? "now " : "ora ") + n.hm;
    let next = items.findIndex((li) => toMin(li.dataset.t) > n.min);
    if (next === -1) next = items.length;
    const from = clamp(next - 2, 0, items.length - 4);   // below 1100px only four lines around "now" are shown
    items.forEach((li, k) => {
      li.classList.toggle("later", k >= next);
      li.classList.toggle("far", k < from || k >= from + 4);
    });
    // moving a node restarts its CSS animation, so the line moves only when "now" really passes an entry
    const at = next === items.length ? null : items[next];
    if (nowLi.parentNode !== logList || nowLi.nextElementSibling !== at) logList.insertBefore(nowLi, at);
    const school = !["Sat", "Sun"].includes(n.day) && n.min >= 480 && n.min < 840;
    const sleep = n.min >= 1410 || n.min < 420;
    const st = school ? "school" : sleep ? "sleep" : "home";
    states.forEach((s) => { s.hidden = s.dataset.state !== st; });
  };
  document.querySelector(".log-clock").hidden = false;
  document.querySelector(".log-foot").hidden = false;
  paintLog();
  if (!calm) {
    // play-in order counts only the lines on screen (narrow screens hide the far ones); the "now" line comes last
    const phone = window.matchMedia("(max-width: 1099px)").matches;
    let k = 0;
    items.forEach((li) => { if (!(phone && li.classList.contains("far"))) li.style.setProperty("--i", k++); });
    nowLi.style.setProperty("--i", k);
    nowLi.addEventListener("animationend", () => logList.classList.remove("play"), { once: true });
    logList.classList.add("play");
  }
  setInterval(paintLog, 20000);
  const prevAfterLang = afterLang;
  afterLang = () => { prevAfterLang(); paintLog(); };
}

/* ---------- project index: one fixed plate beside the table shows the project you point at ---------- */
const plate = document.querySelector(".plate-frame");
if (plate && window.matchMedia("(min-width: 1100px)").matches) {
  const imgs = [...plate.querySelectorAll("img")];
  const rows = [...document.querySelectorAll(".index-layout .index-row")];
  const noEl = document.getElementById("plate-no"), nameEl = document.getElementById("plate-name");
  const ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";
  let cur = 0;
  const caption = (i) => {
    noEl.textContent = String(i + 1).padStart(2, "0") + " / " + String(rows.length).padStart(2, "0");
    nameEl.textContent = rows[i].querySelector(".row-title").textContent;
  };
  const activate = (i) => {
    if (i === cur) return;
    const from = imgs[cur], to = imgs[i], forward = i > cur;
    imgs.forEach((im) => { im.getAnimations().forEach((a) => a.cancel()); im.classList.remove("leaving"); if (im !== from && im !== to) im.classList.remove("cur"); });
    rows.forEach((r, k) => r.classList.toggle("active", k === i));
    from.classList.remove("cur"); to.classList.add("cur"); cur = i;
    caption(i);
    if (calm || !to.animate) return;
    // the new screenshot is revealed like a shutter: from the bottom when going down the list, from the top when going up
    from.classList.add("leaving");
    from.animate([{ clipPath: "inset(0)" }, { clipPath: forward ? "inset(0 0 100% 0)" : "inset(100% 0 0 0)" }], { duration: 360, easing: ease, fill: "forwards" })
      .onfinish = () => { from.classList.remove("leaving"); from.getAnimations().forEach((a) => a.cancel()); };
    to.animate([{ clipPath: forward ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 360, easing: ease });
    nameEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: ease });
  };
  rows.forEach((row, i) => {
    row.addEventListener("pointerenter", () => activate(i));
    row.addEventListener("focus", () => activate(i));
  });
  rows[0].classList.add("active");
  caption(0);
  afterLangStage = () => caption(cur);
}

/* ---------- screenshot viewer (tabs) ---------- */
document.querySelectorAll(".viewer").forEach((v) => {
  const tabs = [...v.querySelectorAll('[role="tab"]')], shots = [...v.querySelectorAll(".stack .pane")], caps = [...v.querySelectorAll(".v-cap")];
  const stack = v.querySelector(".stack"), panel = v.querySelector('[role="tabpanel"]');
  const show = (i, focus) => {
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    shots.forEach((s, k) => s.classList.toggle("on", k === i));
    if (stack) stack.style.aspectRatio = shots[i].dataset.w + " / " + shots[i].dataset.h;   // never crop a screenshot
    if (panel) panel.setAttribute("aria-labelledby", tabs[i].id);
    caps.forEach((c, k) => { c.hidden = k !== i; });
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show((i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length, true);
      }
    });
  });
  show(0);
});

/* ---------- copy buttons ---------- */
document.querySelectorAll("[data-copy]").forEach((b) => {
  b.addEventListener("click", async () => {
    const text = b.closest(".code").querySelector("code").textContent;
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); } catch (e2) { /* nothing more to try */ }
      ta.remove();
    }
    b.classList.add("ok");
    setTimeout(() => b.classList.remove("ok"), 1600);
  });
});

/* ---------- CV: print or save as PDF ---------- */
document.querySelectorAll("[data-print]").forEach((b) => b.addEventListener("click", () => window.print()));

/* ---------- contact form: sent without leaving the page; Telegram stays as the fallback ---------- */
const form = document.getElementById("contact-form");
if (form) {
  const note = form.querySelector(".form-note"), btn = form.querySelector('button[type="submit"]');
  const say = (key, cls) => { note.textContent = (lang === "en" ? EN["fm." + key] : note.dataset[key]) || ""; note.className = "form-note small" + (cls ? " " + cls : ""); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let first = null;
    form.querySelectorAll(".field").forEach((f) => {
      const el = f.querySelector("input, textarea"), msg = f.querySelector(".field-err");
      const no = !el.value.trim() || !el.checkValidity();
      f.classList.toggle("bad", no);
      el.setAttribute("aria-invalid", no ? "true" : "false");
      msg.textContent = no ? ((lang === "en" ? EN[msg.dataset.key] : msg.dataset.msg) || "") : "";
      msg.hidden = !no;
      if (no && !first) first = el;
    });
    say("", "");
    if (first) { first.focus(); return; }
    btn.disabled = true; say("sending");
    try {
      const r = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.success) { form.reset(); say("ok", "ok"); } else say("err", "err");
    } catch (err) { say("err", "err"); }
    btn.disabled = false;
  });
}

/* ---------- Lanterna: a demo of the window you can click (DESIGN_RULES 6.10). The answers are written in advance; nothing is sent ---------- */
const ld = document.getElementById("ld"), ldJson = document.getElementById("ld-data");
if (ld && ldJson) {
  const DATA = JSON.parse(ldJson.textContent), M = DATA.models;
  const L = () => DATA[lang] || DATA.it;
  const q = (s) => ld.querySelector(s);
  const msgs = q(".ld-msgs"), title = q(".ld-title"), chip = q(".ld-chip"), chipText = q(".ld-model"), sugg = q(".ld-sugg");
  const form = q(".ld-box"), input = form.querySelector("input"), send = form.querySelector("button");
  const menu = q(".ld-menu"), side = q("#ld-side"), set = q("#ld-set"), toastEl = q(".ld-toast"), memList = q(".ld-mem");
  const lampSrc = q(".ld-brand .lamp-s");
  const newRow = q('.ld-th[data-chat="new"] span');
  const ph = { it: input.placeholder, en: EN["l.ld.ph"] || input.placeholder };
  const paintPh = () => { input.placeholder = ph[lang] || ph.it; input.setAttribute("aria-label", input.placeholder); };
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const lamp = () => { const s = lampSrc.cloneNode(true); s.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id")); return s; };
  // one chat started here ("new") plus three finished ones; memory entries are indexes into DATA.memory, or the question that added one
  const S = { mode: "cloud", hard: true, chat: "new", fresh: [], titleFrom: null, mem: DATA.it.memory.map((_, i) => ({ i })), rest: 0, run: 0, busy: false, opener: null };

  // the router of the demo: what the real one would do with this mode and question
  const route = (qid) => {
    const kind = L().q[qid].kind;
    if (S.mode === "local" || (S.mode === "auto" && !(kind === "hard" && S.hard))) return { model: "local" };
    // the first online answer of a visit finds Groq out of its limit: Groq rests a minute and Gemini answers, before the answer starts
    if (Date.now() > S.rest) { S.rest = Date.now() + 60000; return { model: "gemini", from: "groq" }; }
    return { model: "gemini" };
  };
  const swNote = (model) => { const p = make("p", "ld-sw meta"), a = make("span", "", "⇄ "); a.setAttribute("aria-hidden", "true"); p.append(a, L().t.sw.replace("{m}", M[model])); return p; };
  const parts = (m) => (m.free ? [["p", L().t.free]] : m.chat ? L().chats[m.chat].a : L().q[m.b].a);
  const partNode = ([kind, text]) => { if (kind !== "code") return make("p", "", text); const pre = make("pre", "ld-code"); pre.append(make("code", "", text)); return pre; };
  const metaLine = (model) => make("p", "ld-meta meta", M[model] + " · " + L().t.sent);
  const userBubble = (text) => { const d = make("div", "ld-u"); d.append(make("p", "", text)); return d; };
  const botBubble = (m) => {
    const d = make("div", "ld-b"), t = make("div", "ld-text");
    if (m.from) d.append(swNote(m.model));
    t.append(...parts(m).map(partNode)); d.append(t);
    if (m.model) d.append(metaLine(m.model));
    return d;
  };
  const scroll = () => { msgs.scrollTop = msgs.scrollHeight; };
  const setChip = (model) => { chip.hidden = !model; if (model) chipText.textContent = M[model]; };
  const setBusy = (b) => { S.busy = b; send.disabled = b; msgs.setAttribute("aria-busy", String(b)); sugg.querySelectorAll("button").forEach((x) => { x.disabled = b; }); };

  function render() {
    const d = L();
    msgs.replaceChildren();
    let last = null;
    if (S.chat === "new") {
      S.fresh.forEach((m) => { if ("u" in m) msgs.append(userBubble(m.u ? d.q[m.u].q : m.text)); else { msgs.append(botBubble(m)); last = m.model || last; } });
      if (!S.fresh.length) { const e = make("div", "ld-empty"); e.append(lamp(), make("p", "", d.t.new)); msgs.append(e); }
      title.textContent = S.titleFrom ? (S.titleFrom.q ? d.q[S.titleFrom.q].q : S.titleFrom.text) : d.t.new;
      newRow.textContent = title.textContent;
    } else {
      newRow.textContent = S.titleFrom ? (S.titleFrom.q ? d.q[S.titleFrom.q].q : S.titleFrom.text) : d.t.new;
      const c = d.chats[S.chat];
      msgs.append(userBubble(c.q), botBubble({ chat: S.chat, model: c.model }));
      title.textContent = c.title; last = c.model;
    }
    sugg.hidden = S.chat !== "new";
    setChip(last);
    scroll();
  }
  const stop = () => { S.run++; setBusy(false); };

  async function ask(qid, text) {
    if (S.busy) return;
    if (S.chat !== "new") openChat("new");
    const id = ++S.run, live = () => id === S.run;
    setBusy(true);
    S.fresh.push(qid ? { u: qid } : { u: null, text });
    if (!S.titleFrom) S.titleFrom = qid ? { q: qid } : { text };
    const r = qid ? route(qid) : {};
    const m = { b: qid, free: !qid, model: r.model, from: r.from };
    S.fresh.push(m);   // the state is the end state at once; the bubble below only plays it (a language switch or another chat just redraws)
    render();
    msgs.lastElementChild.remove();
    const box = make("div", "ld-b"), think = make("p", "ld-think meta"), label = make("span", "", L().t.think);
    think.append(lamp(), label); box.append(think); msgs.append(box); scroll();
    setChip(r.from || r.model);
    await wait(650); if (!live()) return;
    if (r.from) { setChip(r.model); box.prepend(swNote(r.model)); await wait(650); if (!live()) return; }
    const qd = qid && L().q[qid];
    if (qd && qd.tool) { label.textContent = qd.tool; await wait(800); if (!live()) return; remember(qid); }
    think.remove();
    const t = make("div", "ld-text"); box.append(t);
    for (const pt of parts(m)) {
      if (pt[0] === "code" || calm) { t.append(partNode(pt)); scroll(); await wait(120); if (!live()) return; continue; }
      const p = make("p"); t.append(p);
      const words = pt[1].split(" ");
      for (let i = 0; i < words.length; i++) { p.append((i ? " " : "") + words[i]); if (i % 2) { scroll(); await wait(36); if (!live()) return; } }
    }
    if (m.model) box.append(metaLine(m.model));
    scroll();
    setBusy(false);
  }

  function openChat(id) {
    stop();
    S.chat = id;
    ld.querySelectorAll(".ld-th").forEach((b) => { const on = b.dataset.chat === id; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    render();
    nav(false);
  }

  // memory
  function remember(qid) { if (!S.mem.some((x) => x.q === qid)) S.mem.push({ q: qid, fresh: true }); paintMemory(); }
  function paintMemory() {
    const d = L();
    memList.replaceChildren();
    if (!S.mem.length) { memList.append(make("li", "ld-dim", d.t.empty)); return; }
    S.mem.forEach((x, n) => {
      const text = x.q ? d.q[x.q].mem : d.memory[x.i];
      const li = make("li", x.fresh ? "new" : ""), del = make("button");
      del.type = "button"; del.setAttribute("aria-label", d.t.del + ": " + text); del.title = d.t.del;
      del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      del.addEventListener("click", () => { S.mem.splice(n, 1); paintMemory(); (memList.querySelector("button") || q("#ld-tab-mem")).focus(); });
      li.append(make("span", "", text), del); memList.append(li);
    });
  }

  // settings dialog
  const tabs = [...ld.querySelectorAll('.ld-tabs [role="tab"]')];
  function showTab(k, focus) {
    tabs.forEach((t) => { const on = t.id === "ld-tab-" + k; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    ld.querySelectorAll(".ld-pane").forEach((p) => { p.hidden = p.id !== "ld-pane-" + k; });
    if (k === "mem") paintMemory();
  }
  function openSettings(k, from) {
    S.opener = from || document.activeElement;
    nav(false);
    set.hidden = false; ld.classList.add("dim");
    showTab(k || "gen", true);
  }
  function closeSettings() {
    set.hidden = true; ld.classList.remove("dim");
    if (S.opener && document.contains(S.opener)) S.opener.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => showTab(t.id.slice(7)));
    t.addEventListener("keydown", (e) => {
      const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
      if (j == null) return;
      e.preventDefault(); showTab(tabs[(j + tabs.length) % tabs.length].id.slice(7), true);
    });
  });
  ld.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    S.mode = b.dataset.mode; ld.dataset.mode = S.mode;
    ld.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    ld.querySelectorAll("[data-note]").forEach((n) => { n.hidden = n.dataset.note !== S.mode; });
  }));
  q("[data-hard]").addEventListener("change", (e) => { S.hard = e.target.checked; });
  ld.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!set.hidden) closeSettings(); else if (ld.classList.contains("nav")) { nav(false); menu.focus(); } } });
  // while the dialog or the drawer is open, Tab stays inside it (the rest of the window is under the shade)
  ld.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const box = !set.hidden ? set : ld.classList.contains("nav") ? side : null;
    if (!box) return;
    const f = [...box.querySelectorAll("button, input")].filter((x) => !x.disabled && x.tabIndex >= 0 && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (!box.contains(at)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  });

  // side panel (a drawer on phones)
  function nav(open) { ld.classList.toggle("nav", open); menu.setAttribute("aria-expanded", String(open)); ld.classList.toggle("dim", open || !set.hidden); }
  menu.addEventListener("click", () => { const open = !ld.classList.contains("nav"); nav(open); if (open) side.querySelector(".ld-new").focus(); });
  ld.addEventListener("click", (e) => {
    if (ld.classList.contains("nav") && !e.target.closest(".ld-side, .ld-menu")) nav(false);
    if (!set.hidden && !e.target.closest(".ld-set, [data-act], [data-ld-mode]")) closeSettings();
  });

  let toastT = 0;
  function toast(text) { toastEl.textContent = text; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 2600); }

  ld.querySelectorAll(".ld-th").forEach((b) => b.addEventListener("click", () => openChat(b.dataset.chat)));
  ld.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", (e) => {
    const a = b.dataset.act;
    if (a === "new") { stop(); S.fresh = []; S.titleFrom = null; openChat("new"); input.focus(); }
    else if (a === "settings") openSettings("gen", b);
    else if (a === "close") closeSettings();
    else if (a === "soon") { e.stopPropagation(); toast(L().t.soon); }
  }));
  document.querySelectorAll("[data-ld-mode]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openSettings("gen", b); }));
  sugg.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => ask(b.dataset.q)));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || S.busy) return;
    input.value = "";
    const d = L(), hit = Object.keys(d.q).find((k) => d.q[k].q.toLowerCase() === text.toLowerCase());
    ask(hit || null, hit ? null : text);
  });

  paintPh();
  // first the window answers one question on its own, then it is yours
  if (calm || !hasIO) {
    S.fresh = [{ u: "api" }, { b: "api", model: "gemini", from: "groq" }]; S.titleFrom = { q: "api" }; S.rest = Date.now() + 60000;
    render();
  } else {
    render();
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); if (!S.fresh.length && S.chat === "new") ask("api"); } }, { threshold: 0.45 });
    io.observe(ld);
  }
  const prevAfterLangLd = afterLang;
  afterLang = () => {
    prevAfterLangLd();
    stop(); render(); paintMemory();
    paintPh();
  };
}

/* ---------- Lanterna: "Perché Lanterna" is pinned while the light runs over its words, tied to the scroll ---------- */
const scrub = document.querySelector(".scrub");
if (scrub && !calm) {
  const para = scrub.querySelector("[data-scrub]");
  let words = [];
  const paint = () => {
    const r = scrub.getBoundingClientRect(), vh = window.innerHeight;
    // 0 when the block's top reaches 60% of the screen, 1 just before the pin lets go
    const p = clamp((vh * 0.6 - r.top) / Math.max(r.height - vh * 0.75, 1), 0, 1);
    const n = p * (words.length + 1);
    words.forEach((w, i) => { w.classList.toggle("lit", i < n - 1); w.classList.toggle("edge", i >= n - 1 && i < n); });
  };
  const split = () => {
    const t = para.textContent.trim().split(/\s+/);
    para.replaceChildren(...t.flatMap((w, i) => {
      const s = document.createElement("span"); s.className = "w2"; s.textContent = w;
      return i < t.length - 1 ? [s, document.createTextNode(" ")] : [s];
    }));
    words = [...para.querySelectorAll(".w2")];
    paint();
  };
  scrub.classList.add("on");
  split();
  let ticking = false;
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; paint(); }); } }, { passive: true });
  window.addEventListener("resize", paint, { passive: true });
  const prevAfterLangScrub = afterLang;
  afterLang = () => { prevAfterLangScrub(); split(); };
}

/* ---------- Lanterna: the map of the app. A board you drag and zoom, cards you can move, one message followed step by step ---------- */
const mapEl = document.querySelector(".map");
if (mapEl) {
  const world = mapEl.querySelector(".map-world"), svg = world.querySelector(".map-edges"), NS = "http://www.w3.org/2000/svg";
  const cards = new Map([...world.querySelectorAll(".map-card")].map((c) => [c.dataset.id, c]));
  const pos = new Map(), home = new Map();
  cards.forEach((c, id) => { const p = [parseFloat(c.style.left), parseFloat(c.style.top)]; pos.set(id, p.slice()); home.set(id, p); });
  const frames = [...world.querySelectorAll(".map-grp")].map((g) => [parseFloat(g.style.left), parseFloat(g.style.top), parseFloat(g.style.width), parseFloat(g.style.height)]);
  const labelText = (k) => { const s = world.querySelector(`[data-edge-label="${k}"]`); return s ? s.textContent : ""; };
  const edges = world.dataset.edges.split(" ").map((s) => {
    const [ab, d, label, way] = s.split("|"), [a, b] = ab.split(">");
    const e = { a, b, key: ab, label, way, path: document.createElementNS(NS, "path") };
    e.path.setAttribute("class", "map-e" + (d ? " dash" : ""));
    svg.append(e.path);
    if (label) { e.text = document.createElementNS(NS, "text"); e.text.setAttribute("class", "map-el"); svg.append(e.text); }
    return e;
  });
  const boxOf = (id) => { const [x, y] = pos.get(id), c = cards.get(id); return { x, y, w: c.offsetWidth, h: c.offsetHeight }; };
  // one cubic curve per arrow, from the side of a card that faces the other one; the two long ones go round the board
  function curve(e) {
    const A = boxOf(e.a), B = boxOf(e.b);
    if (e.way === "top") { const sx = A.x, sy = A.y + A.h / 2, ex = B.x + B.w / 2, ey = B.y; return [sx, sy, ex, sy, ex, sy, ex, ey]; }
    if (e.way === "bottom") { const y = Math.max(A.y + A.h, B.y + B.h) + 64, sx = A.x + A.w / 2, ex = B.x + B.w / 2; return [sx, A.y + A.h, sx, y, ex, y, ex, B.y + B.h]; }
    const ax = A.x + A.w / 2, ay = A.y + A.h / 2, bx = B.x + B.w / 2, by = B.y + B.h / 2, dx = bx - ax, dy = by - ay;
    if (Math.abs(dx) > (A.w + B.w) / 2 + 24) {
      const s = Math.sign(dx), sx = ax + s * A.w / 2, ex = bx - s * B.w / 2, k = Math.max(28, Math.abs(ex - sx) / 2);
      return [sx, ay, sx + s * k, ay, ex - s * k, by, ex, by];
    }
    const s = Math.sign(dy) || 1, sy = ay + s * A.h / 2, ey = by - s * B.h / 2, k = Math.max(28, Math.abs(ey - sy) / 2);
    return [ax, sy, ax, sy + s * k, bx, ey - s * k, bx, ey];
  }
  function draw() {
    edges.forEach((e) => {
      const c = curve(e);
      e.path.setAttribute("d", `M${c[0]} ${c[1]}C${c[2]} ${c[3]} ${c[4]} ${c[5]} ${c[6]} ${c[7]}`);
      if (e.text) {   // the label sits on the middle of the curve
        const t = 0.5, u = 1 - t, x = u * u * u * c[0] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6], y = u * u * u * c[1] + 3 * u * u * t * c[3] + 3 * u * t * t * c[5] + t * t * t * c[7];
        e.text.setAttribute("x", x); e.text.setAttribute("y", y + 4); e.text.textContent = labelText(e.label);
      }
    });
  }
  const place = (id) => { const c = cards.get(id), [x, y] = pos.get(id); c.style.left = x + "px"; c.style.top = y + "px"; };

  // the view: translate + scale of the whole board
  const V = { x: 0, y: 0, k: 1 }, KMIN = 0.2, KMAX = 1.6;
  let touched = false;
  const apply = () => { world.style.transform = `translate(${V.x}px, ${V.y}px) scale(${V.k})`; };
  const glide = () => { if (calm) return; world.classList.add("glide"); clearTimeout(glide.t); glide.t = setTimeout(() => world.classList.remove("glide"), 380); };
  function bounds(ids) {
    const r = [];
    (ids || [...cards.keys()]).forEach((id) => { const b = boxOf(id); r.push([b.x, b.y, b.x + b.w, b.y + b.h]); });
    if (!ids) frames.forEach(([x, y, w, h]) => r.push([x, y, x + w, y + h + 40]));
    const x0 = Math.min(...r.map((v) => v[0])), y0 = Math.min(...r.map((v) => v[1])), x1 = Math.max(...r.map((v) => v[2])), y1 = Math.max(...r.map((v) => v[3]));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function fit() {
    const b = bounds(), W = mapEl.clientWidth, H = mapEl.clientHeight, pad = 24;
    V.k = clamp(Math.min((W - 2 * pad) / b.w, (H - 2 * pad) / b.h), KMIN, 1);
    V.x = (W - b.w * V.k) / 2 - b.x * V.k; V.y = (H - b.h * V.k) / 2 - b.y * V.k;
    apply();
  }
  // it starts readable at the interfaces, the left edge of the board, and invites a drag; "show all" is one tap away
  function start() {
    const b = bounds(), H = mapEl.clientHeight;
    V.k = mapEl.clientWidth >= 640 ? 0.8 : 0.7;
    V.x = 20 - b.x * V.k; V.y = (H - b.h * V.k) / 2 - b.y * V.k; apply();
  }
  function zoomAt(f, cx, cy) {
    const k = clamp(V.k * f, KMIN, KMAX), r = k / V.k;
    V.x = cx - (cx - V.x) * r; V.y = cy - (cy - V.y) * r; V.k = k; apply(); touched = true;
  }
  // brings these cards into view (keeps the zoom unless they don't fit)
  function show(ids) {
    const b = bounds(ids), W = mapEl.clientWidth, H = mapEl.clientHeight, m = 32;
    const k = Math.min(V.k, (W - 2 * m) / b.w, (H - 2 * m) / b.h);
    const x0 = b.x * V.k + V.x, y0 = b.y * V.k + V.y;
    if (k === V.k && x0 >= m && y0 >= m && x0 + b.w * V.k <= W - m && y0 + b.h * V.k <= H - m) return;
    V.k = clamp(k, KMIN, KMAX);
    V.x = W / 2 - (b.x + b.w / 2) * V.k; V.y = H / 2 - (b.y + b.h / 2) * V.k;
    glide(); apply();
  }

  // pointers: drag the board, drag a card (mouse and pen), pinch with two fingers
  const pts = new Map();
  let drag = null, pinch = null, moved = false;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
  mapEl.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(".map-tools") || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
    try { mapEl.setPointerCapture(ev.pointerId); } catch (e) { /* the pointer is already gone */ }
    if (pts.size === 2) { pinch = two(); drag = null; moved = true; return; }
    const card = ev.target.closest(".map-card");
    drag = { x: ev.clientX, y: ev.clientY, vx: V.x, vy: V.y, card: card && ev.pointerType !== "touch" ? card : null };
    if (drag.card) drag.start = pos.get(card.dataset.id).slice();
    moved = false;
  });
  mapEl.addEventListener("pointermove", (ev) => {
    if (!pts.has(ev.pointerId)) return;
    pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pinch && pts.size === 2) {
      const n = two(), r = mapEl.getBoundingClientRect();
      zoomAt(n.d / pinch.d, n.m[0] - r.left, n.m[1] - r.top);
      V.x += n.m[0] - pinch.m[0]; V.y += n.m[1] - pinch.m[1]; apply(); pinch = n; return;
    }
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; touched = true; mapEl.classList.add("grabbing");
    if (drag.card) {
      const id = drag.card.dataset.id;
      drag.card.classList.add("lift");
      pos.set(id, [drag.start[0] + dx / V.k, drag.start[1] + dy / V.k]); place(id); draw();
    } else { V.x = drag.vx + dx; V.y = drag.vy + dy; apply(); }
  });
  const up = (ev) => {
    pts.delete(ev.pointerId);
    if (pts.size < 2) pinch = null;
    if (!pts.size) { if (drag && drag.card) drag.card.classList.remove("lift"); drag = null; mapEl.classList.remove("grabbing"); }
  };
  mapEl.addEventListener("pointerup", up);
  mapEl.addEventListener("pointercancel", up);
  // the wheel keeps scrolling the page; Ctrl + wheel (and a trackpad pinch) zooms, a sideways swipe or Shift + wheel moves the board
  mapEl.addEventListener("wheel", (ev) => {
    const r = mapEl.getBoundingClientRect();
    if (ev.ctrlKey || ev.metaKey) { ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * 0.008), ev.clientX - r.left, ev.clientY - r.top); }
    else if (ev.shiftKey) { ev.preventDefault(); V.x -= ev.deltaY || ev.deltaX; apply(); touched = true; }
    else if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { ev.preventDefault(); V.x -= ev.deltaX; apply(); touched = true; }
  }, { passive: false });
  mapEl.addEventListener("keydown", (ev) => {
    const W = mapEl.clientWidth / 2, H = mapEl.clientHeight / 2, k = ev.key;
    if (k === "+" || k === "=") zoomAt(1.25, W, H);
    else if (k === "-" || k === "_") zoomAt(0.8, W, H);
    else if (k === "0") fit();
    else if (ev.target === mapEl && k.startsWith("Arrow")) { V.x += k === "ArrowLeft" ? 60 : k === "ArrowRight" ? -60 : 0; V.y += k === "ArrowUp" ? 60 : k === "ArrowDown" ? -60 : 0; apply(); }
    else return;
    ev.preventDefault();
  });
  // Tab to a card: the browser would scroll the clipped board to it and the view would drift; the camera brings it in instead
  mapEl.addEventListener("scroll", () => { mapEl.scrollLeft = 0; mapEl.scrollTop = 0; });
  mapEl.addEventListener("focusin", (ev) => { const c = ev.target.closest(".map-card"); if (c && !drag) { mapEl.scrollLeft = 0; mapEl.scrollTop = 0; show([c.dataset.id]); } });
  mapEl.querySelectorAll("[data-z]").forEach((b) => b.addEventListener("click", () => {
    const z = b.dataset.z;
    glide();
    if (z === "fit") { pos.forEach((_, id) => { pos.set(id, home.get(id).slice()); place(id); }); draw(); fit(); touched = false; }
    else zoomAt(z === "in" ? 1.25 : 0.8, mapEl.clientWidth / 2, mapEl.clientHeight / 2);
  }));

  // the panel beside the board: the card you picked, or the step of the message you are on
  const sel = document.querySelector(".map-sel"), blank = [...sel.childNodes].map((n) => n.cloneNode(true));
  const tx = (k) => { const s = document.querySelector(`.map-t [data-t="${k}"]`); return s ? s.textContent : ""; };
  const lis = [...document.querySelectorAll(".map-steps li")];
  const play = document.querySelector(".map-play"), navEl = document.querySelector(".map-nav"), count = document.querySelector(".map-count");
  const prev = document.querySelector(".map-prev"), next = document.querySelector(".map-next");
  let picked = null, step = -1;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function light(nodes, keys) {
    cards.forEach((c, id) => { c.classList.toggle("on", step >= 0 && nodes.includes(id)); c.classList.toggle("sel", step < 0 && nodes.includes(id)); });
    edges.forEach((e) => { const hit = keys.includes(e.key); e.path.classList.toggle("on", hit && step >= 0); e.path.classList.toggle("pick", hit && step < 0); });
    mapEl.classList.toggle("stepping", step >= 0);
  }
  function paint() {
    if (step >= 0) {
      const li = lis[step];
      sel.replaceChildren(mk("p", "label", `${tx("step")} ${step + 1} / ${lis.length}`), mk("h3", "h3", li.querySelector("b").textContent), mk("p", "body", li.querySelector("span").textContent));
      count.textContent = `${step + 1} / ${lis.length}`;
      prev.disabled = step === 0; next.disabled = step === lis.length - 1;
    } else if (picked) {
      const c = cards.get(picked), a = mk("a", "more");
      a.href = c.dataset.src; a.target = "_blank"; a.rel = "noopener";
      const arr = mk("span", "arr", "↗"); arr.setAttribute("aria-hidden", "true"); a.append(mk("span", "", tx("src")), arr);
      sel.replaceChildren(mk("p", "label", c.querySelector(".map-g").textContent), mk("h3", "h3", c.querySelector("b").textContent),
        mk("p", "map-f", c.querySelector(".map-f").textContent), mk("p", "body", c.querySelector(".map-d").textContent), a);
    } else {
      sel.replaceChildren(...blank.map((n) => n.cloneNode(true)));
      const d = lang === "en" ? EN : IT;   // the copy was taken in one language; put the current one in
      sel.querySelectorAll("[data-i18n]").forEach((el) => { if (d[el.dataset.i18n] != null) el.textContent = d[el.dataset.i18n]; });
    }
    navEl.hidden = step < 0;
  }
  function pick(id) {
    step = -1; picked = id;
    light([id], edges.filter((e) => e.a === id || e.b === id).map((e) => e.key));
    paint();
  }
  function go(i) {
    step = i; picked = null;
    const li = lis[i], nodes = li.dataset.nodes.split(" "), keys = li.dataset.edges ? li.dataset.edges.split(" ") : [];
    light(nodes, keys); paint(); show(nodes);
  }
  cards.forEach((c, id) => c.addEventListener("click", () => { if (moved) { moved = false; return; } pick(id); }));
  play.addEventListener("click", () => { go(0); next.focus(); });
  prev.addEventListener("click", () => { if (step > 0) go(step - 1); });
  next.addEventListener("click", () => { if (step < lis.length - 1) go(step + 1); });

  draw(); start();
  let rz = 0;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!touched) start(); }, 120); }, { passive: true });
  window.addEventListener("load", () => { draw(); if (!touched) start(); });   // the fonts change the heights of the cards
  const prevAfterLangMap = afterLang;
  afterLang = () => { prevAfterLangMap(); draw(); paint(); };
}
