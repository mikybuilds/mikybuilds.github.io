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

/* ---------- Lanterna: a replay of one answer (DESIGN_RULES 6.10). Without JS, or with reduced motion, the end state shows ---------- */
const demo = document.querySelector(".demo");
if (demo) {
  const q = demo.querySelector(".demo-q"), think = demo.querySelector(".demo-think"), sw = demo.querySelector(".demo-sw");
  const text = demo.querySelector(".demo-text"), meta = demo.querySelector(".demo-meta"), typed = demo.querySelector(".demo-typed");
  const model = document.getElementById("demo-model"), again = document.querySelector(".demo-again");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // hidden by opacity, not removed or visibility: every line keeps its place (no jumps) and stays readable for screen readers
  const show = (el, on) => { el.style.opacity = on ? "" : "0"; };
  const fade = (el) => { if (el.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }); };
  const auto = !calm && hasIO;
  let run = 0, played = false;
  // the state before the replay: the answer is already laid out word by word, all words still dark
  const prep = () => {
    [q, sw, meta].forEach((el) => show(el, false));
    think.hidden = true; typed.textContent = "";
    model.textContent = model.dataset.m1;
    const words = (dict()["l.dm.a"] || "").split(" ");
    text.replaceChildren(...words.flatMap((w, i) => {
      const s = document.createElement("span"); s.className = "wd"; s.textContent = w;
      return i < words.length - 1 ? [s, document.createTextNode(" ")] : [s];
    }));
  };
  const end = () => {
    run++;
    [q, sw, meta].forEach((el) => show(el, true));
    think.hidden = true; typed.textContent = "";
    model.textContent = model.dataset.m2;
    text.textContent = dict()["l.dm.a"] || text.textContent;
  };
  const play = async () => {
    const id = ++run, live = () => id === run;
    played = true;
    if (document.activeElement !== again) again.hidden = true;   // pressed, it stays: hiding it would drop the keyboard focus to the page
    prep();
    for (const ch of dict()["l.dm.q"] || "") { typed.textContent += ch; await wait(26); if (!live()) return; }
    await wait(260); if (!live()) return;
    typed.textContent = ""; show(q, true); fade(q);
    think.hidden = false; fade(think);
    await wait(950); if (!live()) return;
    // the first free service is out of its limit: the router moves on before the answer starts
    model.textContent = model.dataset.m2; fade(model);
    show(sw, true); fade(sw);
    await wait(700); if (!live()) return;
    think.hidden = true;
    for (const s of text.querySelectorAll(".wd")) { s.classList.add("on"); await wait(42); if (!live()) return; }
    show(meta, true); fade(meta);
    again.hidden = false;
  };
  again.addEventListener("click", play);
  if (auto) {
    prep();   // so the finished answer never shows first and then vanishes when the replay starts
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: 0.45 });
    io.observe(demo);
  }
  const prevAfterLangDemo = afterLang;
  afterLang = () => { prevAfterLangDemo(); if (played) { end(); again.hidden = false; } else if (auto) prep(); };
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

/* ---------- Lanterna: the path of one message. A lantern dot walks the eight stops once ---------- */
const path = document.querySelector(".steps.path");
if (path) {
  const nodes = [...path.querySelectorAll(".nodes i")], again = document.querySelector(".path-again");
  const dot = document.createElement("span");
  dot.className = "path-dot"; dot.setAttribute("aria-hidden", "true");
  path.append(dot);
  let cur = nodes.length - 1, run = 0;
  const auto = !calm && hasIO;
  // layout offsets, not screen boxes: the steps arrive with an 8 px rise (data-r), and the dot must sit on their final line
  const off = (el) => { let x = 0, y = 0; for (let e = el; e && e !== path; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
  const pos = (i) => { const n = nodes[i]; return [off(n)[0] + n.offsetWidth / 2, off(n.closest("li"))[1]]; };
  const at = (x, y) => `translate(${x}px, ${y}px)`;
  const place = (i) => { const [x, y] = pos(i); dot.style.transform = at(x, y); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const light = (i) => {   // amber marks only where the dot is: one stop and the line of its step
    nodes.forEach((n, k) => n.classList.toggle("on", k === i));
    path.querySelectorAll("li").forEach((li) => li.classList.toggle("lit", li === nodes[i].closest("li")));
  };
  const ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";
  const play = async () => {
    const id = ++run;
    if (document.activeElement !== again) again.hidden = true;
    nodes.forEach((n) => { n.classList.remove("on"); n.closest("li").classList.remove("lit"); });
    cur = 0; place(0); light(0); dot.hidden = false;
    for (let i = 1; i < nodes.length; i++) {
      await wait(160); if (id !== run) return;
      const [x0, y0] = pos(i - 1), [x1, y1] = pos(i);
      cur = i; place(i);
      // along a line the dot slides; where the steps wrap to a new row it fades out and in, never crossing the text
      const frames = y0 === y1 ? [{ transform: at(x0, y0) }, { transform: at(x1, y1) }]
        : [{ transform: at(x0, y0), opacity: 1 }, { transform: at(x0, y0), opacity: 0, offset: 0.5 }, { transform: at(x1, y1), opacity: 0, offset: 0.5 }, { transform: at(x1, y1), opacity: 1 }];
      await dot.animate(frames, { duration: 320, easing: y0 === y1 ? ease : "linear" }).finished.catch(() => {});
      if (id !== run) return;
      light(i);
    }
    again.hidden = false;
  };
  if (auto) dot.hidden = true;   // dark and without the dot until the walk starts, so the lit end state never flashes first
  else light(nodes.length - 1);
  place(cur);
  again.addEventListener("click", play);
  if (auto) {
    // starts when the first line reaches the upper 60% of the screen (a ratio of the whole list can be out of reach on short screens)
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); play(); } }, { rootMargin: "0px 0px -40% 0px", threshold: 0 });
    io.observe(path);
  }
  window.addEventListener("resize", () => place(cur), { passive: true });
  window.addEventListener("load", () => place(cur));   // the fonts change the widths of the stops
  const prevAfterLangPath = afterLang;
  afterLang = () => { prevAfterLangPath(); place(cur); };
}
