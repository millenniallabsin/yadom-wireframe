/* Reset and Relax section: scrolling past the middle or a swipe slides the inhaler out to the left and the lotion in, and day turns into night. It always settles on one side. */
(function () {
  "use strict";
  var el = document.getElementById("every-mood"); if (!el) return;
  var $ = function (q) { return el.querySelector(q); }, pin = $(".fl-pin"), canvas = $("canvas"), card = $(".fl-card"), scene = $(".fl-art"), title = $("h2"), mound = $(".fl-mound"), ground2 = $(".fl-mound.b"), box2 = $(".fl-face.b"), faces = [].slice.call(el.querySelectorAll(".fl-face"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = matchMedia("(max-width: 960px)");
  var side = 0, t = 0, raf = 0, last = 0, on = false, stage = null, asked = false, spin = 0, vel = 0, hold = null, prog = 0, odd = false;
  var SPEED = 1 / 1.15; /* one flip, in seconds */

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  /* the text box: winds up the wrong way, rushes across, runs past and springs back */
  function gel(x) { var k = 1.9; return x < .5 ? Math.pow(2 * x, 2) * ((k + 1) * 2 * x - k) / 2 : (Math.pow(2 * x - 2, 2) * ((k + 1) * (2 * x - 2) + k) + 2) / 2; }
  function face(n) {
    side = n; el.dataset.side = n ? "relax" : "reset";
  }
  function read() {
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    prog = Math.min(1, Math.max(0, (box.stop - r.top) / Math.max(1, run)));
    /* a small dead zone, so resting on the middle doesn't flutter */
    if (!side && prog > .52) face(1); else if (side && prog < .46) face(0);
  }
  /* everything that only changes with the window is measured here, once, and kept in box */
  var box = { stop: 0 }, painted = -1;
  function place() {
    var w = scene.clientWidth, h = scene.offsetHeight, top = scene.offsetTop, m = narrow.matches, a = mound.clientHeight, low = title.offsetTop + title.offsetHeight;
    var ground = h - a * .42, y = ground - h * .05, room = y - low - (m ? 22 : 14);
    var tall = [Math.min(room * .84, w * (m ? .6 : .3)), room * (m ? .98 : 1)];
    box = { stop: parseFloat(getComputedStyle(pin).top) || 0, w: w, m: m, a: a, over: top + h - card.offsetTop, all: 0, x: w / 2, y: top + y, ground: top + ground, tall: tall, go: w / 2 + room * .75 };
    box.top = a - 1 - box.over; box.all = box.top + card.offsetHeight;
    var put = function (k, v) { pin.style.setProperty(k, v.toFixed(1) + "px"); };
    put("--ya", y - tall[0] * .5); put("--yb", y - tall[1] * .46); put("--go", box.go);
    /* the sun and the moon: beside the monuments if there is room before the product, or else in the sky above them */
    var words = [].map.call(title.children, function (s) { var g = document.createRange(); g.selectNodeContents(s); return g.getBoundingClientRect(); }), zero = scene.getBoundingClientRect().left;
    var from = Math.min.apply(0, words.map(function (q) { return q.left - zero; })), to = Math.max.apply(0, words.map(function (q) { return q.right - zero; }));
    var hill = $(".fl-hill"), sky = hill.offsetTop + hill.offsetHeight * .14, big = m ? 78 : Math.min(160, Math.max(92, window.innerHeight * .17));
    var spot = function (edge, roof, half, size, mid, same) {
      /* edge, roof: how far the monument comes in and how high it goes; size: full width with the rays, against the face */
      var L = edge + 8, R = w / 2 - half - 10, clear = function (x, d) { return x + d * size / 2 > from - 6 && x - d * size / 2 < to + 6 ? low + 6 : 8; };
      var beside = Math.min(big, (R - L) / size), bx = Math.min(R - beside * size / 2, Math.max(L + beside * size / 2, same || (L + R) / 2)), bt = clear(bx, beside); beside = Math.min(beside, (sky - bt) / (size / 2 + .5));
      var above = big, ax = 0, at = 0; for (var i = 0; i < 6; i++) { ax = Math.max(above * size / 2 + 6, mid); at = clear(ax, above); above = Math.min(above, (roof - at - 4) / size); }
      return beside >= Math.min(big, above) * .8 ? { side: true, d: beside, x: bx, y: bt + beside * size / 2 + Math.max(0, sky - bt - beside * (size / 2 + .5)) * .3 } : { d: above, x: ax, y: at + above * size / 2 + Math.max(0, roof - at - above * size) * .4 };
    };
    var fort = $(".fl-far.l"), tomb = $(".fl-far.r"), gate = $(".fl-far.gate"), inner = Math.min(tomb.offsetLeft, gate.offsetLeft), kw = tomb.offsetWidth / 370;
    var s = spot(fort.offsetLeft + fort.offsetWidth * .94, fort.offsetTop + fort.offsetHeight * .05, tall[0] * .46, 1.6, fort.offsetLeft + fort.offsetWidth * .5);
    var n = spot(w - inner, Math.min(tomb.offsetTop + 28 * kw, gate.offsetTop), tall[1] * .2, 1.34, m ? 0 : w - tomb.offsetLeft - tomb.offsetWidth * .5, s.x); /* same: the moon mirrors the sun */
    put("--sx", s.x); put("--st", s.y); put("--sd", s.d); put("--mx", w - n.x); put("--mt", n.y); put("--md", n.d);
    painted = -1;
  }
  /* one curved edge from the grass down to the bottom of the text box. Both parts are cut along the same line, so they never come apart */
  function sweep() {
    var w = box.w, x = (1 - gel(t)) * w, near = Math.min(1, Math.max(0, Math.min(x, w - x) / (w * .25))), bulge = Math.sin(t * Math.PI) * near * (box.m ? 44 : 90);
    var cut = function (el, from, to, zero, x0) {
      var p = [], n = 12, up = from ? -2 : -300, x1 = (x0 - bulge * Math.sin(Math.PI * to / box.all)).toFixed(1), y, i; /* up, and 4px down: no hairline where the two parts meet */
      for (i = 0; i <= n; i++) { y = from + (to - from) * i / n; p.push((x0 - bulge * Math.sin(Math.PI * y / box.all)).toFixed(1) + "px " + (y - zero).toFixed(1) + "px"); }
      el.style.clipPath = "polygon(" + x0.toFixed(1) + "px " + up + "px, " + p.join(",") + ", " + x1 + "px " + (to - zero + 4) + "px, " + w * 1.5 + "px " + (to - zero + 4) + "px, " + w * 1.5 + "px " + up + "px)";
    };
    cut(ground2, 0, box.a, 0, x); cut(box2, box.top, box.all, box.top, 0);
  }
  function paint(now) {
    var e = ease(t);
    if (t !== painted) {
      painted = t; var put = function (k, v) { pin.style.setProperty(k, v.toFixed(4)); };
      put("--e", e); put("--c", gel(t)); put("--b", Math.sin(t * Math.PI)); sweep();
      el.dataset.rest = t === 0 || t === 1 ? String(t) : "";
    }
    if (stage) stage.draw({ t: e, x: box.x, y: box.y, ground: box.ground, tall: box.tall, go: box.go, now: now / 1000, still: reduce, lean: spin + (reduce ? 0 : (prog - (side ? .76 : .24)) * -1.1) });
  }
  function tick(now) {
    raf = 0; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (reduce) t = side; else if (t < side) t = Math.min(side, t + dt * SPEED); else if (t > side) t = Math.max(side, t - dt * SPEED);
    if (!hold) { spin += vel; vel *= .93; spin *= 1 - Math.min(1, dt * 1.6); }
    /* resting: the slow float needs only every second frame */
    odd = !odd; if (odd || t !== side || t !== painted || hold !== null || Math.abs(vel) > .002) paint(now);
    if (on && !(reduce && !hold && Math.abs(spin) < .01)) raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* the still pictures stay if 3D can't run */
  function bring() {
    if (asked) return; asked = true;
    var ok = false; try { ok = !!document.createElement("canvas").getContext("webgl2"); } catch (e) {}
    if (!ok) return;
    /* the product on screen downloads first, next to the script; the other one right after it */
    var url = [el.dataset.a, el.dataset.b], get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }); }, files = [], first = side;
    files[first] = get(url[first]); files[1 - first] = files[first].then(function () { return get(url[1 - first]); }); files.forEach(function (f) { f.catch(function () {}); });
    /* a module tag, because Shopify rewrites import() in this file into something browsers can't run */
    new Promise(function (res, rej) {
      if (window.YFlip3D) return res();
      window.addEventListener("yflip3d-ready", function () { res(); }, { once: true });
      var sc = document.createElement("script"); sc.type = "module"; sc.src = el.dataset.stage; sc.onerror = rej; document.head.appendChild(sc);
    }).then(function () { return window.YFlip3D.create(canvas, files, first, function (i) { el.classList.add(i ? "has-b" : "has-a"); }); }).then(function (s) { stage = s; painted = -1; paint(performance.now()); el.classList.add("is-3d"); run(); }).catch(function (e) { console.warn("3D products did not load", e); });
  }

  window.addEventListener("scroll", function () { if (on) { read(); run(); } }, { passive: true });
  function fit() { place(); read(); if (!raf) paint(performance.now()); run(); }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { var ro = new ResizeObserver(fit); ro.observe(scene); ro.observe(title); ro.observe(card); }
  function show(i) {
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    window.scrollTo({ top: window.scrollY + r.top - box.stop + run * (i ? .8 : .16), behavior: reduce ? "auto" : "smooth" });
  }
  /* tabbing to the other side's button brings that side in */
  faces.forEach(function (f, i) { f.addEventListener("focusin", function () { if (i !== side && f.querySelector(":focus-visible")) show(i); }); });

  /* a sideways swipe slides to the other product; up and down still scrolls the page */
  var grab = $(".fl-grab"), from = 0;
  grab.addEventListener("pointerdown", function (e) { hold = from = e.clientX; vel = 0; grab.setPointerCapture(e.pointerId); run(); });
  grab.addEventListener("pointermove", function (e) { if (hold === null) return; var d = (e.clientX - hold) * .011; hold = e.clientX; spin += d; vel = d; });
  grab.addEventListener("pointerup", function (e) { hold = null; var d = e.clientX - from; if (d < -50 && !side) show(1); else if (d > 50 && side) show(0); });
  grab.addEventListener("pointercancel", function () { hold = null; });

  place(); face(0); read(); t = side; paint(0);
  if (!("IntersectionObserver" in window)) { on = true; el.classList.add("on"); bring(); run(); return; }
  new IntersectionObserver(function (es) { on = es[0].isIntersecting; el.classList.toggle("on", on); if (on) { read(); run(); } }).observe(el);
  /* the floating Shop button steps aside while this section's own button is on screen */
  new IntersectionObserver(function (es) { document.body.classList.toggle("flip-on", es[0].isIntersecting); }, { threshold: .4 }).observe(card);
  /* the 3D files wait for the page itself, then load a couple of screens ahead */
  var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { near.disconnect(); bring(); } }, { rootMargin: "150% 0px" });
  function arm() { near.observe(el); }
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
})();
