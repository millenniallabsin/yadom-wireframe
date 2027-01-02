/* Yadom: menu, bag count, message bar, footer groups, videos. Used on every page. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var Yadom = window.Yadom = {
    inr: function (cents) { var r = cents / 100; return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }); },
    badge: function (n) { $$(".cart-n").forEach(function (el) { el.textContent = n; el.hidden = !n; }); },
    refreshBadge: function () { return fetch("/cart.js", { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (c) { Yadom.badge(c.item_count); return c; }).catch(function () {}); },
    toast: function (msg, link) {
      var t = $("#toast");
      if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
      t.textContent = "";
      var s = document.createElement("span"); s.textContent = msg; t.appendChild(s);
      if (link) { var a = document.createElement("a"); a.className = "chunk"; a.href = link; a.textContent = "View bag →"; t.appendChild(a); }
      requestAnimationFrame(function () { t.classList.add("show"); });
      clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3600);
    }
  };

  /* menu */
  var btn = $("#menu-btn"), menu = $("#menu");
  if (btn && menu) {
    var setMenu = function (open) { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(menu.hidden); });
    document.addEventListener("click", function (e) { if (!menu.hidden && (!menu.contains(e.target) || e.target.closest("a"))) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); btn.focus(); } });
  }

  /* phone footer: link groups open on tap */
  var narrow = window.matchMedia("(max-width: 960px)");
  $$(".fcols h4").forEach(function (h) {
    function sync() {
      if (narrow.matches) { h.setAttribute("role", "button"); h.setAttribute("tabindex", "0"); h.setAttribute("aria-expanded", String(h.parentNode.classList.contains("open"))); }
      else { h.removeAttribute("role"); h.removeAttribute("tabindex"); h.removeAttribute("aria-expanded"); }
    }
    function toggle() { if (narrow.matches) { h.parentNode.classList.toggle("open"); sync(); } }
    h.addEventListener("click", toggle);
    h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    narrow.addEventListener("change", sync); sync();
  });

  /* one answer open at a time (browsers that know <details name> do this by themselves) */
  $$(".acc").forEach(function (acc) {
    acc.addEventListener("toggle", function (e) { if (e.target.open) $$("details[open]", acc).forEach(function (d) { if (d !== e.target) d.open = false; }); }, true);
  });

  /* reviews: Judge.me fills the row, these arrows move it one card at a time */
  $$(".rnav").forEach(function (nav) {
    var box = nav.previousElementSibling;
    var row = function () { return $(".jdgm-carousel__item-container, .jdgm-masonry-grid__container", box); };
    var sync = function () { var r = row(); nav.hidden = !r || r.scrollWidth <= r.clientWidth + 4; };
    nav.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-rev]"), r = row(); if (!b || !r) return;
      var card = $(".jdgm-carousel-item, .jdgm-masonry-grid__masonry-item", r);
      r.scrollBy({ left: Number(b.getAttribute("data-rev")) * (card.offsetWidth + 16), behavior: "smooth" });
    });
    /* Judge.me gives 15 reviews at a time: ask for the next ones when the end of the row is near */
    box.addEventListener("scroll", function (e) {
      var r = e.target; if (!r.classList || !r.classList.contains("jdgm-masonry-grid__container")) return;
      var more = $(".jdgm-masonry-grid__btn, .jdgm-paginate__load-more, .jm-load-more button", box);
      if (more && r.scrollLeft + r.clientWidth * 2 > r.scrollWidth && r._n !== r.children.length) { r._n = r.children.length; more.click(); }
    }, true);
    /* home page: the row moves by itself. It waits while someone touches, hovers or tabs into it, and never starts for people who asked for less motion */
    var stop = $("[data-pause]", nav);
    if (stop && window.matchMedia("(prefers-reduced-motion: reduce)").matches) stop.hidden = true;
    else if (stop) {
      var off = false, seen = false, over = false, held = 0;
      var hold = function () { held = Date.now(); };
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }, { threshold: .4 }).observe(box); else seen = true;
      box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") over = true; });
      box.addEventListener("pointerleave", function () { over = false; });
      ["pointerdown", "touchstart", "touchmove", "touchend", "wheel"].forEach(function (n) { box.addEventListener(n, hold, { passive: true }); });
      nav.addEventListener("click", hold);
      stop.addEventListener("click", function () { off = !off; stop.setAttribute("aria-pressed", off); stop.setAttribute("aria-label", off ? "Play reviews" : "Pause reviews"); });
      setInterval(function () {
        var r = row(); if (!r || off || over || !seen || document.hidden || Date.now() - held < 6000 || box.contains(document.activeElement)) return;
        var card = $(".jdgm-carousel-item", r); if (!card) return;
        if (r.scrollLeft + r.clientWidth >= r.scrollWidth - 8) r.scrollTo({ left: 0, behavior: "smooth" });
        else r.scrollBy({ left: card.offsetWidth + 16, behavior: "smooth" });
      }, 3200);
    }
    sync();
    if (window.ResizeObserver) new ResizeObserver(sync).observe(box);
    if (window.MutationObserver) new MutationObserver(sync).observe(box, { childList: true, subtree: true });
  });

  /* the first picture gets the line to itself: our other pictures wait for it, then load as someone gets near */
  var first = $("#gimg") || $("#hero picture img"), waiting = [], free = false;
  function release() { if (free) return; free = true; waiting.forEach(function (fn) { fn(); }); }
  function afterFirst(fn) { if (free) fn(); else waiting.push(fn); }
  if (!first || first.complete) release(); else { first.addEventListener("load", release); first.addEventListener("error", release); setTimeout(release, 6000); }
  function bring(el) {
    if (el.hasAttribute("data-near")) { el.classList.add("near"); return; }
    if (el.dataset.srcset) el.srcset = el.dataset.srcset;
    el.src = el.dataset.src;
  }
  afterFirst(function () {
    var late = $$("img[data-src], [data-near]").filter(function (el) { return !el.closest("[class*=jdgm]"); });
    if (!("IntersectionObserver" in window)) { late.forEach(bring); return; }
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); bring(e.target); } }); }, { rootMargin: "1200px 600px" });
    /* gallery thumbnails come right after the first picture, also the ones scrolled out of the row */
    late.forEach(function (el) { if (el.closest("[hidden], #thumbs")) bring(el); else near.observe(el); });
  });

  /* small product cards (home page, "Goes well with"): one tap adds it and opens the cart */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-duo]"); if (!b || b.getAttribute("aria-busy")) return;
    var label = b.textContent, msg = b.closest(".duo-card, .pair").querySelector(".duo-msg");
    b.setAttribute("aria-busy", "true"); b.textContent = "Adding..."; msg.textContent = "";
    fetch("/cart/add.js", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items: [{ id: +b.dataset.duo, quantity: 1 }] }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message); }); })
      .then(function () { Yadom.toast("Added to your bag", "/cart"); return Yadom.refreshBadge(); })
      .catch(function (err) { msg.textContent = err.message || "That didn't work. Please try again."; })
      .then(function () { b.removeAttribute("aria-busy"); b.textContent = label; });
  });
  /* customer videos: start loading well before they are on screen, play only while on screen */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function wireVideos(root) {
    var tiles = $$(".vtile video", root);
    if (!tiles.length) return;
    var load = function (v) { if (!v.src) { v.preload = "auto"; v.src = v.getAttribute("data-src"); } };
    var look = function (v) { var p = v.getAttribute("data-poster"); if (p && !v.poster) v.poster = p; };
    if ("IntersectionObserver" in window) {
      var stills = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { stills.unobserve(e.target); look(e.target); } }); }, { rootMargin: "2000px 600px" });
      /* they start just before they are on screen and loop for as long as any part shows */
      var near = [], go = function () { if (!reduce) near.forEach(function (v) { if (v.paused) v.play().catch(function () {}); }); };
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target, i = near.indexOf(v); if (e.isIntersecting) { load(v); if (i < 0) near.push(v); } else { if (i > -1) near.splice(i, 1); v.pause(); } }); go(); }, { rootMargin: "300px 0px" });
      /* phones can stop videos on their own (low battery, switching apps): any touch or coming back starts them again */
      document.addEventListener("visibilitychange", function () { if (!document.hidden) go(); });
      ["touchend", "click"].forEach(function (n) { document.addEventListener(n, go, { passive: true }); });
      var ahead = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { ahead.unobserve(e.target); load(e.target); } }); }, { rootMargin: window.innerWidth <= 960 ? "700px 0px" : "1600px 600px" });
      tiles.forEach(function (v) { afterFirst(function () { stills.observe(v); }); io.observe(v); ahead.observe(v); });
    } else tiles.forEach(function (v) { look(v); load(v); });
    $$(".vtile .snd", root).forEach(function (b) {
      var v = $("video", b.parentNode);
      b.addEventListener("click", function () {
        var on = v.muted;
        tiles.forEach(function (o) { o.muted = true; var ob = $(".snd", o.parentNode); ob.textContent = "Sound on"; ob.setAttribute("aria-pressed", "false"); });
        if (on) { v.muted = false; b.textContent = "Sound off"; b.setAttribute("aria-pressed", "true"); load(v); v.play().catch(function () {}); }
      });
    });
  }
  /* Instagram: the latest 4 posts, photos or videos, in our own tiles (Instafeed's free Feed API). If the feed can't be reached, the tiles already in the page stay */
  function instagram(row, done) {
    var left = ["v6", "v5"], over = false, end = function () { if (!over) { over = true; done(); } };
    setTimeout(end, 6000);
    var ask = function () {
      var v = left.shift(); if (!v) return end();
      fetch("https://instafeed.nfcube.com/feed/" + v + "?account=" + encodeURIComponent(row.dataset.account) + "&limit=12&fid=0&fu=0", { headers: { "X-API-Key": row.dataset.instafeed } })
        .then(function (r) { if (r.status !== 200) throw 0; return r.json(); })
        .then(function (d) {
          var ok = function (u) { return /^https:\/\//.test(u || ""); }, src = function (o) { return o && o.standard_resolution && o.standard_resolution.url; };
          var when = function (p) { var t = p.created_time; return +t ? +t * (+t < 1e11 ? 1000 : 1) : Date.parse(t) || 0; };
          var posts = (d.data || []).filter(function (p) { return ok(src(p.images)) || ok(src(p.videos)); }).sort(function (x, y) { return when(y) - when(x); }).slice(0, 4);
          if (!posts.length) throw 0; if (over) return;
          var box = document.createDocumentFragment();
          posts.forEach(function (p, i) {
            var t = document.createElement("div"), still = src(p.images), film = src(p.videos), m, words = (p.alt_text || (p.caption && p.caption.text) || "").replace(/\s+/g, " ").trim().slice(0, 120); t.className = "vtile";
            if (ok(film)) { m = document.createElement("video"); m.muted = m.loop = m.playsInline = true; m.setAttribute("muted", ""); m.setAttribute("playsinline", ""); m.preload = "none"; m.setAttribute("data-src", film); if (ok(still)) m.setAttribute("data-poster", still); }
            else { m = document.createElement("img"); m.src = still; m.alt = ""; m.decoding = "async"; }
            t.appendChild(m);
            if (ok(p.link)) { var l = document.createElement("a"); l.className = "igl"; l.href = p.link; l.target = "_blank"; l.rel = "noopener"; l.setAttribute("aria-label", "Instagram post " + (i + 1) + (words ? ": " + words : "")); t.appendChild(l); }
            if (ok(film)) { var s = document.createElement("button"); s.type = "button"; s.className = "snd"; s.setAttribute("aria-pressed", "false"); s.textContent = "Sound on"; t.appendChild(s); }
            box.appendChild(t);
          });
          row.textContent = ""; row.classList.add("ig"); row.appendChild(box); end();
        }).catch(function () { if (!over) ask(); });
    };
    ask();
  }
  $$(".vrow").forEach(function (row) {
    var wire = function () { wireVideos(row); };
    if (!row.dataset.instafeed) return wire();
    if (!("IntersectionObserver" in window)) return instagram(row, wire);
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); instagram(row, wire); } }, { rootMargin: "1800px 0px" }); o.observe(row);
  });

  /* coming back with the browser's back button: the count may be old */
  window.addEventListener("pageshow", function (e) { if (e.persisted) Yadom.refreshBadge(); });
})();
