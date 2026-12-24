/* Yadom home page: video that grows, welcome scene, photos, story words, header */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.matchMedia("(max-width: 960px)").matches;
  var hero = $("#hero"), stage = $("#stage"), vbox = $("#vbox"), cue = $("#hero-cue"), nav = $("#nav"), menu = $("#menu");
  if (!hero || !nav) return;

  /* first video */
  (function () {
    var v = $("#hero-video");
    v.poster = $("#hero-poster").currentSrc || $("#hero-poster").src;
    if (reduce) { v.remove(); return; }
    v.src = narrow ? v.dataset.mobile : v.dataset.desktop;
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    play(); document.addEventListener("touchstart", play, { once: true, passive: true });
  })();

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function heroFrame() {
    var vw = stage.clientWidth, vh = stage.clientHeight, range = hero.offsetHeight - vh;
    var p = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / range)), e = ease(Math.min(1, p / .8));
    var h0 = narrow ? vh * .74 : Math.min(vh * .64, vw * .62 * 4 / 3), w0 = narrow ? Math.min(vw - 32, h0 * .75) : h0 * .75;
    var bw = Math.round(w0 + (vw - w0) * e), bh = Math.round(h0 + (vh - h0) * e);
    vbox.style.width = bw + "px"; vbox.style.height = bh + "px";
    vbox.style.left = Math.round((vw - bw) / 2) + "px"; vbox.style.top = Math.round((vh - bh) / 2) + "px";
    vbox.style.borderRadius = (22 * (1 - e)) + "px";
    cue.style.opacity = Math.max(0, 1 - p * 6); cue.style.visibility = p > .16 ? "hidden" : "";
  }

  /* welcome scene. Safari and iOS cannot show a see-through video, so they get the animated picture */
  (function () {
    var box = $("#nani"); if (!box) return;
    var ua = navigator.userAgent, webkitOnly = /iPad|iPhone|iPod/.test(ua) || /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
    function fill() {
      if (!narrow && webkitOnly) { box.innerHTML = '<img src="' + box.dataset.webp + '" alt="">'; return; }
      if (narrow) box.classList.add("mp4");
      var v = document.createElement("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.preload = reduce ? "metadata" : "auto";
      v.src = narrow ? box.dataset.mp4 : box.dataset.webm; box.appendChild(v);
      if (!reduce) { var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); }; play(); document.addEventListener("touchstart", play, { once: true, passive: true }); }
    }
    if (narrow) box.classList.add("mp4");
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fill(); } }, { rootMargin: "600px 0px" }); io.observe(box); } else fill();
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
  function loudFrame() {
    if (!flies.length) return;
    var r = loud.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    if (r.bottom < 0 || r.top > vh) return;
    var p = Math.min(1, Math.max(0, -r.top / (loud.offsetHeight - vh)));
    flies.forEach(function (el, i) { var f = PATH[i]; el.style.transform = "translate3d(" + (f[0] + (f[1] - f[0]) * p) / 100 * vw + "px," + f[2] / 100 * vh + "px,0) rotate(" + (f[3] + (f[4] - f[3]) * p) + "deg)"; });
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
  var crew = $("#crew"), crewOff = false, foot = $("#footer"), game = $("#game");
  if (crew) {
    $("#crew-x").addEventListener("click", function () { crewOff = true; crew.classList.remove("show"); });
    $("#crew-go").addEventListener("click", function () { $("#em").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); setTimeout(function () { $("#em").focus({ preventScroll: true }); }, 700); });
  }

  var lastY = window.scrollY, queued = false;
  function frame() {
    queued = false;
    var y = window.scrollY, vh = window.innerHeight, heroEnd = hero.getBoundingClientRect().bottom + y - vh;
    heroFrame(); loudFrame();
    if (y < heroEnd) { if (menu.hidden) nav.classList.add("hide"); lastY = y; }
    else if (Math.abs(y - lastY) > 6) { nav.classList.toggle("hide", y > lastY && menu.hidden); lastY = y; }
    nav.classList.toggle("solid", y >= heroEnd);
    if (words.length) {
      var n = Math.round(Math.min(1, Math.max(0, (vh * .85 - story.getBoundingClientRect().top) / (vh * .7))) * words.length);
      words.forEach(function (w, i) { w.classList.toggle("on", reduce || i < n); });
    }
    if (crew && !crewOff) crew.classList.toggle("show", y > hero.offsetHeight && foot.getBoundingClientRect().top > vh * .8 && !(game && game.getBoundingClientRect().top < vh * .5 && game.getBoundingClientRect().bottom > vh * .5) && (window.innerWidth > 960 || !nav.classList.contains("hide")));
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  /* keyboard users can always reach the menu, even while the header is tucked away */
  nav.addEventListener("focusin", function () { nav.classList.remove("hide"); nav.classList.add("solid"); });
  frame();
})();
