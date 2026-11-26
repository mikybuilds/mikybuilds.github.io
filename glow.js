/* The Lanterna lamp's light, drawn with WebGL2 (DESIGN_RULES 6.10). One small fragment shader, no library.
   The light breathes with the flame (one shared flicker value moves both), and with a mouse it leans a faint beam
   towards the pointer, as if the lamp were lifted to look there.
   Without WebGL2 the CSS glow of .lamp-head stays. With reduced motion one still frame is drawn. Paused off screen. */
(function () {
  "use strict";
  var head = document.querySelector(".pagehead.lit"), canvas = head && head.querySelector(".lamp-gl");
  var flame = head && head.querySelector(".lamp .flame");
  if (!canvas || !flame) return;
  var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement, darkMq = window.matchMedia("(prefers-color-scheme: dark)");

  var VS = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "#version 300 es",
    "precision highp float;",
    "uniform vec2 uLamp, uPtr; uniform float uPtrOn, uFlick, uIn, uA, uDpr, uR, uTop; uniform vec3 uCol;",
    "out vec4 o;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
    "void main(){",
    "  vec2 p = gl_FragCoord.xy;",
    "  vec2 c = uLamp + (uPtr - uLamp) * 0.04 * uPtrOn;",          // the light leans a little towards the pointer
    "  vec2 q = p - c; q.y *= q.y > 0.0 ? 2.2 : 1.0;",              // it falls down the page: shorter above the lamp, so the small labels there stay readable
    "  float d = length(q) / uDpr;",                                // in CSS pixels
    "  float R = uR * (1.0 + 0.035 * uFlick);",
    "  float I = 0.5 * exp(-pow(d / (R * 0.34), 2.0)) + 0.5 / (1.0 + pow(d / R, 2.6));",
    "  vec2 v = p - uLamp, dir = normalize(uPtr - uLamp + vec2(0.0001));",
    "  float along = dot(v, dir) / uDpr, across = length(v - dir * dot(v, dir)) / uDpr;",
    "  I += 0.22 * uPtrOn * smoothstep(20.0, 160.0, along) * exp(-pow(across / (50.0 + along * 0.3), 2.0)) * exp(-along / 700.0);",
    "  I *= (0.93 + 0.07 * uFlick) * uIn * smoothstep(R * 2.4, R * 0.8, d) * smoothstep(uTop, uTop - 48.0 * uDpr, p.y);",   // fades to nothing before any edge, and to zero at the top of the section (the nav bar)
    "  float al = clamp(I * uA + (hash(p) - 0.5) / 255.0, 0.0, 1.0);",          // dithered, so the soft falloff shows no bands
    "  o = vec4(uCol * al, al);",
    "}"
  ].join("\n");

  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one triangle covers the canvas
  var loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ["uLamp", "uPtr", "uPtrOn", "uFlick", "uIn", "uA", "uDpr", "uR", "uTop", "uCol"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  head.classList.add("gl");   // the CSS glow steps aside

  // theme: the accent of the site and how strong the light is on its background
  function theme() {
    var hex = getComputedStyle(root).getPropertyValue("--accent").trim().replace("#", "");
    if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    var n = parseInt(hex, 16) || 0xF2A93B;
    gl.uniform3f(U.uCol, (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : darkMq.matches;
    gl.uniform1f(U.uA, dark ? 0.26 : 0.22);
  }

  // the canvas covers only the box the light can reach (from the top of the section down), at 1 px per CSS px:
  // the light is a soft blur, more pixels would add cost and no detail
  var dpr = 1, W = 0, H = 0, lamp = [0, 0], box = [0, 0], narrow = window.matchMedia("(max-width: 759px)");   // a smaller light on phones, as the CSS one
  function size() {
    var h = head.getBoundingClientRect(), f = flame.getBoundingClientRect();
    var R = narrow.matches ? 160 : 220, reach = Math.ceil(R * 2.5 + 64);   // 2.4 R and the flicker, plus the lean towards the pointer
    var fx = f.left + f.width / 2 - h.left, fy = f.top + f.height * 0.55 - h.top;
    var x0 = Math.max(0, Math.floor(fx - reach)), x1 = Math.min(h.width, Math.ceil(fx + reach)), y1 = Math.ceil(fy + reach);
    box = [x0, 0];
    canvas.style.left = x0 + "px"; canvas.style.top = "0px"; canvas.style.width = (x1 - x0) + "px"; canvas.style.height = y1 + "px";
    W = Math.max(1, Math.round(x1 - x0)); H = Math.max(1, y1);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    lamp = [fx - x0, H - fy];   // WebGL counts y from the bottom
    gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uR, R); gl.uniform1f(U.uTop, H);
  }

  // smooth noise in one dimension: two octaves, about -1..1, shared by the light and the SVG flame
  var seed = [];
  for (var i = 0; i < 64; i++) seed.push(Math.random() * 2 - 1);
  function noise(x) { var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return seed[i & 63] * (1 - u) + seed[(i + 1) & 63] * u; }
  function flicker(t) { return 0.7 * noise(t * 2.1) + 0.3 * noise(t * 6.3 + 17); }

  var ptr = [0, 0], ptrT = [0, 0], on = 0, onT = 0, t0 = performance.now(), last = t0, running = false, raf = 0, visible = true, flameFree = calm;
  function frame(now) {
    // about 30 frames a second is enough for a slow flicker and halves the cost on 60/120 Hz screens
    if (running && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = (now - t0) / 1000, k = 1 - Math.exp(-dt * 6);
    ptr[0] += (ptrT[0] - ptr[0]) * k; ptr[1] += (ptrT[1] - ptr[1]) * k; on += (onT - on) * k;
    var fl = calm ? 0 : flicker(t);
    gl.uniform2f(U.uLamp, lamp[0], lamp[1]);
    gl.uniform2f(U.uPtr, ptr[0], ptr[1]);
    gl.uniform1f(U.uPtrOn, calm ? 0 : on);
    gl.uniform1f(U.uFlick, fl);
    gl.uniform1f(U.uIn, calm ? 1 : Math.min(1, Math.max(0, (t - 0.16) / 0.44)));   // the same 440 ms fade-in as the CSS glow had
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (flameFree && !calm) flame.style.transform = "scale(" + (1 + 0.025 * fl).toFixed(4) + "," + (1 + 0.06 * fl).toFixed(4) + ")";
    if (running) raf = requestAnimationFrame(frame);
  }
  function run(go) {
    go = go && visible && !document.hidden && !calm;
    if (go === running) return;
    running = go;
    cancelAnimationFrame(raf);
    if (go) { last = performance.now() - 30; raf = requestAnimationFrame(frame); }
  }
  // the CSS intro of the flame (scale from 0.35) ends first; then the flicker takes the flame over
  flame.addEventListener("animationend", function () { flame.style.animation = "none"; flameFree = true; }, { once: true });
  if (getComputedStyle(flame).animationName === "none") flameFree = true;

  // the beam follows the mouse while it is over the page head; the point is kept in page terms, so scrolling moves it too
  var mx = -1, my = -1;
  function aim() {
    if (mx < 0) { onT = 0; return; }
    var r = head.getBoundingClientRect(), x = mx - r.left, y = my - r.top;
    var inside = y > 0 && y < r.height && x > 0 && x < r.width;
    if (inside) { ptrT = [(x - box[0]) * dpr, H - (y - box[1]) * dpr]; if (!on && !onT) ptr = ptrT.slice(); }
    onT = inside ? 1 : 0;
  }
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY; aim();
  }, { passive: true });
  window.addEventListener("scroll", function () { if (mx >= 0) aim(); }, { passive: true });
  root.addEventListener("mouseleave", function () { mx = -1; onT = 0; });
  window.addEventListener("blur", function () { mx = -1; onT = 0; });

  theme(); size();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(true); }).observe(head);
  }
  document.addEventListener("visibilitychange", function () { run(true); });
  // the lamp moves when the window or the text changes (resize, the other language, fonts), so the light is placed again
  var rz = 0;
  function resized() { clearTimeout(rz); rz = setTimeout(function () { size(); if (calm) frame(performance.now()); }, 80); }
  if ("ResizeObserver" in window) new ResizeObserver(resized).observe(head); else window.addEventListener("resize", resized, { passive: true });
  narrow.addEventListener && narrow.addEventListener("change", resized);
  new MutationObserver(function () { theme(); if (calm) frame(performance.now()); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  darkMq.addEventListener && darkMq.addEventListener("change", function () { theme(); if (calm) frame(performance.now()); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); if (calm) frame(performance.now()); });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); running = false; cancelAnimationFrame(raf); head.classList.remove("gl"); canvas.hidden = true; });
  if (calm) frame(performance.now()); else run(true);
})();
