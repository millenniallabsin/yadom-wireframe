/* Reset and Relax section: scrolling past the middle flips the 3D product, the scene and the card. It always settles on one side. */
(function () {
  "use strict";
  var el = document.getElementById("every-mood"); if (!el) return;
  var $ = function (q) { return el.querySelector(q); }, pin = $(".fl-pin"), canvas = $("canvas"), card = $(".fl-card"), tabs = [].slice.call(el.querySelectorAll(".fl-switch button")), faces = [].slice.call(el.querySelectorAll(".fl-face"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = matchMedia("(max-width: 960px)");
  var side = 0, t = 0, raf = 0, last = 0, on = false, stage = null, asked = false, spin = 0, vel = 0, hold = null, prog = 0;
  var SPEED = 1 / 1.15; /* one flip, in seconds */

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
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
  function paint(now) {
    var e = ease(t), m = narrow.matches, w = pin.clientWidth, h = pin.clientHeight, top = card.offsetTop, ch = card.offsetHeight;
    pin.style.setProperty("--e", e.toFixed(4)); pin.style.setProperty("--p", prog.toFixed(4));
    if (!m) pin.style.setProperty("--go", ((w - card.offsetWidth - card.offsetLeft * 2) * e).toFixed(1) + "px");
    if (!stage) return;
    var artTop = $(".fl-art").offsetTop, room, x, y, tall;
    if (m) { room = top - artTop - 60; x = w / 2; y = top + 8; tall = [Math.min(room * .5, w * .52), Math.min(room * .92, 420)]; }
    else {
      room = h - artTop; var gap = card.offsetLeft * 2 + card.offsetWidth, mid = gap + (w - gap) / 2;
      x = mid + (w - 2 * mid) * e; y = h - Math.max(40, room * .08); tall = [Math.min(room * .62, 440), Math.min(room * .84, 640)];
    }
    stage.draw({ t: e, x: x, y: y, tall: tall, r: m ? w * .42 : w * .2, lean: spin + (reduce ? 0 : (prog - (side ? .76 : .24)) * -1.1), bob: reduce ? 0 : Math.sin(now / 900) });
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
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
      window.scrollTo({ top: window.scrollY + r.top + run * (i ? .8 : .16), behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* drag sideways to turn the product; up and down still scrolls the page */
  var grab = $(".fl-grab");
  grab.addEventListener("pointerdown", function (e) { hold = e.clientX; vel = 0; grab.setPointerCapture(e.pointerId); run(); });
  grab.addEventListener("pointermove", function (e) { if (hold === null) return; var d = (e.clientX - hold) * .011; hold = e.clientX; spin += d; vel = d; });
  ["pointerup", "pointercancel"].forEach(function (n) { grab.addEventListener(n, function () { hold = null; }); });

  /* Add to cart, same cart as the product pages */
  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]"); if (!b || b.getAttribute("aria-busy")) return;
    var label = b.textContent, msg = b.parentNode.querySelector(".fl-msg");
    b.setAttribute("aria-busy", "true"); b.textContent = "Adding..."; msg.textContent = "";
    fetch("/cart/add.js", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items: [{ id: +b.dataset.add, quantity: 1 }] }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message); }); })
      .then(function () { Yadom.toast("Added to your bag", "/cart"); return Yadom.refreshBadge(); })
      .catch(function (err) { msg.textContent = err.message || "That didn't work. Please try again."; })
      .then(function () { b.removeAttribute("aria-busy"); b.textContent = label; });
  });

  face(0); read(); t = side; paint(0);
  if (!("IntersectionObserver" in window)) { on = true; bring(); run(); return; }
  new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on) { read(); run(); } }).observe(el);
  /* the floating Shop button steps aside while this section's own button is on screen */
  new IntersectionObserver(function (es) { document.body.classList.toggle("flip-on", es[0].isIntersecting); }, { threshold: .4 }).observe(card);
  /* the 3D files wait for the page itself, then load a couple of screens ahead */
  var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { near.disconnect(); bring(); } }, { rootMargin: "150% 0px" });
  function arm() { near.observe(el); }
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
})();
