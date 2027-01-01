/* Reset and Relax section: scrolling past the middle, a swipe, or a tap on the dashed circle slides the inhaler out to the left and the lotion in, and day turns into night. It always settles on one side. */
(function () {
  "use strict";
  var el = document.getElementById("every-mood"); if (!el) return;
  var $ = function (q) { return el.querySelector(q); }, pin = $(".fl-pin"), canvas = $("canvas"), card = $(".fl-card"), scene = $(".fl-art"), title = $("h2"), mound = $(".fl-mound"), ground2 = $(".fl-mound.b"), box2 = $(".fl-face.b"), tabs = [].slice.call(el.querySelectorAll(".fl-end")), faces = [].slice.call(el.querySelectorAll(".fl-face"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = matchMedia("(max-width: 960px)");
  var side = 0, t = 0, raf = 0, last = 0, on = false, stage = null, asked = false, spin = 0, vel = 0, hold = null, prog = 0;
  var SPEED = 1 / 1.15; /* one flip, in seconds */

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  /* the text box: winds up the wrong way, rushes across, runs past and springs back */
  function gel(x) { var k = 1.9; return x < .5 ? Math.pow(2 * x, 2) * ((k + 1) * 2 * x - k) / 2 : (Math.pow(2 * x - 2, 2) * ((k + 1) * (2 * x - 2) + k) + 2) / 2; }
  function face(n) {
    side = n; el.dataset.side = n ? "relax" : "reset";
    tabs.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === n)); });
    faces.forEach(function (f, i) { f.inert = i !== n; });
  }
  function read() {
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    prog = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
    /* a small dead zone, so resting on the middle doesn't flutter */
    if (!side && prog > .52) face(1); else if (side && prog < .46) face(0);
  }
  /* one curved edge from the grass down to the bottom of the text box. Both parts are cut along the same line, so they never come apart */
  function sweep(w, m) {
    var a = mound.clientHeight, b = card.offsetHeight, all = a + b, x = (1 - gel(t)) * w, near = Math.min(1, Math.max(0, Math.min(x, w - x) / (w * .25))), bulge = Math.sin(t * Math.PI) * near * (m ? 44 : 90);
    var cut = function (el, from, to, zero, x0) {
      var p = [], n = 12, up = from ? -2 : -300, x1 = (x0 - bulge * Math.sin(Math.PI * to / all)).toFixed(1), y, i; /* up, and 4px down: no hairline where the two parts meet */
      for (i = 0; i <= n; i++) { y = from + (to - from) * i / n; p.push((x0 - bulge * Math.sin(Math.PI * y / all)).toFixed(1) + "px " + (y - zero).toFixed(1) + "px"); }
      el.style.clipPath = "polygon(" + x0.toFixed(1) + "px " + up + "px, " + p.join(",") + ", " + x1 + "px " + (to - zero + 4) + "px, " + w * 1.5 + "px " + (to - zero + 4) + "px, " + w * 1.5 + "px " + up + "px)";
    };
    cut(ground2, 0, a, 0, x); cut(box2, a, all, a, 0);
  }
  function paint(now) {
    var e = ease(t), w = pin.clientWidth, top = scene.offsetTop, h = scene.offsetHeight, m = narrow.matches;
    var put = function (k, v) { pin.style.setProperty(k, v); };
    put("--e", e.toFixed(4)); put("--c", gel(t).toFixed(4)); put("--b", Math.sin(t * Math.PI).toFixed(4)); sweep(w, m);
    /* the products float over the mound; the streaks start behind the middle of each one and travel with it */
    var ground = top + h - mound.clientHeight * .42, y = ground - h * .05, room = y - (top + title.offsetTop + title.offsetHeight) - (m ? 22 : 14);
    var tall = [Math.min(room * .84, w * (m ? .6 : .3)), room * (m ? .98 : 1)], go = w / 2 + room * .75;
    put("--ya", (y - top - tall[0] * .5).toFixed(1) + "px"); put("--yb", (y - top - tall[1] * .46).toFixed(1) + "px"); put("--go", go.toFixed(1) + "px");
    if (!stage) return;
    stage.draw({ t: e, x: w / 2, y: y, ground: ground, tall: tall, go: go, now: now / 1000, still: reduce, lean: spin + (reduce ? 0 : (prog - (side ? .76 : .24)) * -1.1) });
  }
  function tick(now) {
    raf = 0; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (reduce) t = side; else if (t < side) t = Math.min(side, t + dt * SPEED); else if (t > side) t = Math.max(side, t - dt * SPEED);
    if (!hold) { spin += vel; vel *= .93; spin *= 1 - Math.min(1, dt * 1.6); }
    paint(now);
    if (on && !(reduce && !hold && Math.abs(spin) < .01)) raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* the still pictures stay if 3D can't run */
  function bring() {
    if (asked) return; asked = true;
    var ok = false; try { ok = !!document.createElement("canvas").getContext("webgl2"); } catch (e) {}
    if (!ok) return;
    /* a module tag, because Shopify rewrites import() in this file into something browsers can't run */
    new Promise(function (res, rej) {
      if (window.YFlip3D) return res();
      window.addEventListener("yflip3d-ready", function () { res(); }, { once: true });
      var sc = document.createElement("script"); sc.type = "module"; sc.src = el.dataset.stage; sc.onerror = rej; document.head.appendChild(sc);
    }).then(function () { return window.YFlip3D.create(canvas); }).then(function (s) { stage = s; paint(performance.now()); el.classList.add("is-3d"); run(); }).catch(function (e) { console.warn("3D products did not load", e); });
  }

  window.addEventListener("scroll", function () { if (on) { read(); run(); } }, { passive: true });
  window.addEventListener("resize", function () { read(); run(); });
  function show(i) {
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    window.scrollTo({ top: window.scrollY + r.top + run * (i ? .8 : .16), behavior: reduce ? "auto" : "smooth" });
  }
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { show(i); }); });

  /* a sideways swipe slides to the other product; up and down still scrolls the page */
  var grab = $(".fl-grab"), from = 0;
  grab.addEventListener("pointerdown", function (e) { hold = from = e.clientX; vel = 0; grab.setPointerCapture(e.pointerId); run(); });
  grab.addEventListener("pointermove", function (e) { if (hold === null) return; var d = (e.clientX - hold) * .011; hold = e.clientX; spin += d; vel = d; });
  grab.addEventListener("pointerup", function (e) { hold = null; var d = e.clientX - from; if (d < -50 && !side) show(1); else if (d > 50 && side) show(0); });
  grab.addEventListener("pointercancel", function () { hold = null; });

  face(0); read(); t = side; paint(0);
  if (!("IntersectionObserver" in window)) { on = true; el.classList.add("on"); bring(); run(); return; }
  new IntersectionObserver(function (es) { on = es[0].isIntersecting; el.classList.toggle("on", on); if (on) { read(); run(); } }).observe(el);
  /* the floating Shop button steps aside while this section's own button is on screen */
  new IntersectionObserver(function (es) { document.body.classList.toggle("flip-on", es[0].isIntersecting); }, { threshold: .4 }).observe(card);
  /* the 3D files wait for the page itself, then load a couple of screens ahead */
  var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { near.disconnect(); bring(); } }, { rootMargin: "150% 0px" });
  function arm() { near.observe(el); }
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
})();
