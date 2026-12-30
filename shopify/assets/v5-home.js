/* Yadom home page: first video, welcome scene, photos, story words */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.matchMedia("(max-width: 960px)").matches;
  var hero = $("#hero");
  if (!hero) return;

  /* first video: plays by itself; this only covers phones that wait for a touch, and people who asked for less motion */
  (function () {
    var v = $("#hero-video"); if (!v) return;
    if (reduce) { v.remove(); return; }
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    play(); document.addEventListener("touchstart", play, { once: true, passive: true });
  })();

  /* welcome scene: upright film on phones, wide film elsewhere. Safari cannot show a see-through video, so there (and on phones) the paper colour is part of the film */
  (function () {
    var box = $("#nani"); if (!box) return;
    var ua = navigator.userAgent, d = box.dataset, phone = window.matchMedia("(max-width: 700px)").matches;
    var safari = /iPad|iPhone|iPod/.test(ua) || /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
    if (phone || safari) box.closest(".scene").classList.add("flat");
    function fill() {
      var v = document.createElement("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.preload = reduce ? "none" : "auto";
      v.poster = phone ? d.phonePoster : d.poster;
      box.appendChild(v);
      var src = function () { if (!v.src) v.src = phone ? d.phone : safari ? d.mp4 : d.webm; };
      if (reduce || !("IntersectionObserver" in window)) src();
      if (reduce) return;
      var play = function () { var p = v.src && v.play(); if (p && p.catch) p.catch(function () {}); };
      play(); document.addEventListener("touchstart", play, { once: true, passive: true });
      /* the still picture comes first; the film itself loads when the section is about to come into view */
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { src(); play(); } else v.pause(); }, { rootMargin: "60px 0px" }).observe(box);
    }
    var watching = false;
    function watch() {
      if (watching) return; watching = true;
      if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fill(); } }, { rootMargin: "600px 0px" }); io.observe(box); } else fill();
    }
    if (document.readyState === "complete") watch(); else { window.addEventListener("load", watch); document.addEventListener("scroll", watch, { once: true, passive: true }); }
  })();
  var roll = $("#roll");
  if (roll) {
    if ("IntersectionObserver" in window && !reduce) { var ro = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { roll.classList.add("in"); ro.disconnect(); } }, { rootMargin: "0px 0px -12% 0px" }); ro.observe(roll); }
    else roll.classList.add("in");
  }

  /* photos of people fly across as you scroll, once photos are added in the theme editor */
  var loud = $("#loud"), PATH = [[-30, 200, 6, -12, 10, 17], [-62, 168, 54, 10, -14, 15], [-94, 136, 12, -6, 12, 14], [-126, 104, 60, 8, -8, 15]];
  var flies = $$("#flies .fly");
  flies.forEach(function (el, i) { el.style.setProperty("--w", "clamp(130px," + PATH[i][5] + "vw,250px)"); });
  /* then the two product cards slide in the same way and stay, a little tilted. Laptops: beside the heading while the section is held. Phones: one under the other below it */
  var slots = $$("#loud .lslot"), stage = $("#loud .lstage"), TILT = narrow ? [-2.5, 2.5] : [-4, 3.5], brought = false;
  if (loud && reduce) loud.classList.add("calm");
  function bringCards() {
    if (brought) return; brought = true;
    $$("img[data-src]", loud).forEach(function (im) { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; });
  }
  function rest(t) { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 1.6 * t * t * t + .6 * t * t; }
  function slide(slot, i, t) {
    var e = rest(t), from = slot.offsetLeft + slot.offsetWidth + 80;
    slot.firstElementChild.style.transform = "translate3d(" + (-from * (1 - e)).toFixed(1) + "px,0,0) rotate(" + (TILT[i] - 12 * (1 - e)).toFixed(2) + "deg)";
  }
  function loudFrame() {
    if (!loud || (!flies.length && !slots.length)) return;
    var r = loud.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    if (r.top < vh * 2) bringCards();
    if (r.bottom < 0 || r.top > vh) return;
    var run = slots.length && !narrow ? vh * 1.25 : stage.offsetHeight - vh;
    var p = Math.min(1, Math.max(0, -r.top / run));
    flies.forEach(function (el, i) { var f = PATH[i]; el.style.transform = "translate3d(" + (f[0] + (f[1] - f[0]) * p) / 100 * vw + "px," + f[2] / 100 * vh + "px,0) rotate(" + (f[3] + (f[4] - f[3]) * p) + "deg)"; });
    slots.forEach(function (s, i) {
      if (reduce) return slide(s, i, 1);
      if (narrow) return slide(s, i, (vh * .95 - s.getBoundingClientRect().top) / (vh * .42));
      /* the right card leads and the left one follows, so they never cross */
      slide(s, i, (-r.top / vh - 1.12 - (slots.length - 1 - i) * .22) / .6);
    });
  }
  slots.forEach(function (s) {
    s.addEventListener("focusin", function () { if (!narrow && !reduce && -loud.getBoundingClientRect().top < window.innerHeight * 2) window.scrollTo(0, window.scrollY + loud.getBoundingClientRect().top + window.innerHeight * 2.05); });
  });

  /* product cards: Add to cart. The floating buttons step aside while a price or button is on screen */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-duo]"); if (!b || b.getAttribute("aria-busy")) return;
    var label = b.textContent, msg = b.parentNode.querySelector(".duo-msg");
    b.setAttribute("aria-busy", "true"); b.textContent = "Adding..."; msg.textContent = "";
    fetch("/cart/add.js", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items: [{ id: +b.dataset.duo, quantity: 1 }] }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message); }); })
      .then(function () { window.Yadom.toast("Added to your bag", "/cart"); return window.Yadom.refreshBadge(); })
      .catch(function (err) { msg.textContent = err.message || "That didn't work. Please try again."; })
      .then(function () { b.removeAttribute("aria-busy"); b.textContent = label; });
  });
  var buys = $$(".duo-price, .duo-card .chunk");
  if (buys.length && "IntersectionObserver" in window) {
    var seen = [], bio = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[buys.indexOf(e.target)] = e.isIntersecting; }); document.body.classList.toggle("duo-on", seen.some(Boolean)); });
    buys.forEach(function (el) { bio.observe(el); });
  }

  /* story heading: words light up as you scroll */
  var words = [], story = $("#story"), sh = $("[data-words]");
  if (sh) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w.trim()) { f.appendChild(document.createTextNode(w)); return; }
          var s = document.createElement("span"); s.className = "w"; s.textContent = w; words.push(s); f.appendChild(s);
        });
        node.replaceChild(f, n);
      });
    })(sh);
  }

  /* join the crew button */
  var crew = $("#crew"), crewOff = false, foot = $("#footer");
  if (crew && narrow) { crew.remove(); crew = null; } /* on phones it covered the page; the footer has the same form */
  if (crew) {
    $("#crew-x").addEventListener("click", function () { crewOff = true; crew.classList.remove("show"); });
    $("#crew-go").addEventListener("click", function () { $("#em").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); setTimeout(function () { $("#em").focus({ preventScroll: true }); }, 700); });
  }

  var queued = false;
  function frame() {
    queued = false;
    var y = window.scrollY, vh = window.innerHeight;
    document.body.classList.toggle("past-hero", y > hero.offsetHeight - 90);
    loudFrame();
    if (words.length) {
      var n = Math.round(Math.min(1, Math.max(0, (vh * .85 - story.getBoundingClientRect().top) / (vh * .7))) * words.length);
      words.forEach(function (w, i) { w.classList.toggle("on", reduce || i < n); });
    }
    if (crew && !crewOff) crew.classList.toggle("show", y > hero.offsetHeight && foot.getBoundingClientRect().top > vh * .8);
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();
})();
