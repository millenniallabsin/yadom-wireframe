/* Reset and Relax section: the page stops on Reset, the next scroll slides the inhaler out to the left and the lotion in while day turns into night, the page stops on Relax, and one more scroll moves on.
   Upwards it is the same the other way round. See "the two stops" below. */
(function () {
  "use strict";
  var el = document.getElementById("every-mood"); if (!el) return;
  var $ = function (q) { return el.querySelector(q); }, pin = $(".fl-pin"), canvas = $("canvas"), card = $(".fl-card"), scene = $(".fl-art"), mound = $(".fl-mound"), ground2 = $(".fl-mound.b"), box2 = $(".fl-face.b"), faces = [].slice.call(el.querySelectorAll(".fl-face"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = matchMedia("(max-width: 960px)");
  var side = 0, t = 0, raf = 0, last = 0, on = false, stage = null, asked = false, spin = 0, vel = 0, hold = null, prog = 0, odd = false, lean = 0;
  var SPEED = 1 / 1.25; /* one flip, in seconds */

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  /* the text box: winds up the wrong way, rushes across, runs past and springs back */
  function gel(x) { var k = 1.9; return x < .5 ? Math.pow(2 * x, 2) * ((k + 1) * 2 * x - k) / 2 : (Math.pow(2 * x - 2, 2) * ((k + 1) * (2 * x - 2) + k) + 2) / 2; }
  function face(n) {
    side = n; el.dataset.side = n ? "relax" : "reset";
  }
  function read() {
    if (lock) return;
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    prog = Math.min(1, Math.max(0, (box.stop - r.top) / Math.max(1, run)));
    /* a small dead zone, so resting on the middle doesn't flutter */
    if (!side && prog > .52) face(1); else if (side && prog < .46) face(0);
  }
  /* everything that only changes with the window is measured here, once, and kept in box */
  var box = { stop: 0 }, painted = -1;
  function place() {
    var w = scene.clientWidth, h = scene.offsetHeight, top = scene.offsetTop, m = narrow.matches, a = mound.clientHeight;
    var ground = h - a * .42, y = ground - h * .05, room = y - (m ? 20 : 16);
    var tall = [Math.min(room * (m ? .9 : .78), w * (m ? .72 : .3)), room * .97]; if (m && w < window.innerHeight) tall[0] = Math.min(tall[0], y - 10 - w * .25); /* leaves sky above the jar for the sun */
    var lid = y - tall[0]; if (m) tall[0] *= .8; /* phones: the sun keeps its place, and a smaller jar leaves the buildings in view */
    box = { stop: parseFloat(getComputedStyle(pin).top) || 0, w: w, m: m, a: a, over: top + h - card.offsetTop, all: 0, x: w / 2, y: top + y, ground: top + ground, tall: tall, go: w / 2 + room * .75 };
    box.top = a - 1 - box.over; box.all = box.top + card.offsetHeight;
    var put = function (k, v) { pin.style.setProperty(k, v.toFixed(1) + "px"); };
    put("--ya", y - tall[0] * .5); put("--yb", y - tall[1] * .46); put("--go", box.go);
    /* the sun and the moon: as big as the free sky allows, one on each side of the product. They sit low, so hills, houses and a cloud cover a little of them, but never the middle of the face.
       d = the face, size = full width with the rays, against the face. edge, roof: how far the monument comes in and how high it goes; hug: on laptops, how close to the monument; half, head: half the product's width and its top */
    var hill = $(".fl-hill"), sky = hill.offsetTop + hill.offsetHeight * .14, air = m ? 10 : 12, trim = m ? 1 : .8; /* laptops: a little smaller than the sky would allow */
    var spot = function (edge, roof, half, head, size, big, hug) {
      var R = w / 2 - half, span = R - edge;
      var d = Math.min(big, span / .8, (sky - air) / (size / 2 + .36)) * trim, least = air + d * size / 2, most = sky - d * .36;
      var beside = { d: d, x: Math.min(R - d * .56, m ? edge + span / 2 : edge + d * hug), y: least + Math.max(0, most - least) * (m ? .6 : .8) };
      d = Math.min(big, (roof - air) / (size / 2 + .26));
      /* over the product's shoulder if the sky above it is tall enough, or else next to it */
      var over = Math.min(d, (head - air) / (size / 2 + .36)), next = Math.min(d, R / (size / 2 + .44)), up = over > next; d = Math.max(over, next) * trim;
      least = air + d * size / 2; most = Math.min(roof - d * .26, up ? head - d * .36 : 1e4);
      var above = { d: d, x: Math.max(d * size / 2 + 4, Math.min(R - d * .5, edge * .5)), y: least + Math.max(0, most - least) * .7 };
      return beside.d >= above.d * .9 ? beside : above;
    };
    var fort = $(".fl-far.l"), tomb = $(".fl-far.r"), gate = $(".fl-far.gate"), inner = Math.min(tomb.offsetLeft, gate.offsetLeft), kw = tomb.offsetWidth / 370, most = m ? Math.min(150, w * .3) : Math.min(250, window.innerHeight * .29);
    var s = spot(fort.offsetLeft + fort.offsetWidth * .94, fort.offsetTop + fort.offsetHeight * .05, tall[0] * .46, lid, 1.6, most, .6);
    var n = spot(w - inner, Math.min(tomb.offsetTop + 28 * kw, gate.offsetTop), tall[1] * .16, 0, 1.34, most * 1.1, .95);
    put("--sx", s.x); put("--st", s.y); put("--sd", s.d); put("--mx", w - n.x); put("--mt", n.y); put("--md", n.d);
    box.fits = !reduce && pin.offsetHeight + box.stop <= window.innerHeight + 2;
    painted = -1;
  }
  /* one curved edge from the grass down to the bottom of the text box. Both parts are cut along the same line, so they never come apart */
  function sweep() {
    var w = box.w, x = (1 - gel(t)) * w, near = Math.min(1, Math.max(0, Math.min(x, w - x) / (w * .25))), bulge = Math.sin(t * Math.PI) * near * (box.m ? 44 : 90);
    var cut = function (el, from, to, zero, x0, more) {
      var p = [], n = 12, up = from ? -2 : -300, x1 = (x0 - bulge * Math.sin(Math.PI * to / box.all)).toFixed(1), y, i; /* up, and 4px down: no hairline where the two parts meet */
      for (i = 0; i <= n; i++) { y = from + (to - from) * i / n; p.push((x0 - bulge * Math.sin(Math.PI * y / box.all)).toFixed(1) + "px " + (y - zero).toFixed(1) + "px"); }
      more = to - zero + (more || 4); el.style.clipPath = "polygon(" + x0.toFixed(1) + "px " + up + "px, " + p.join(",") + ", " + x1 + "px " + more + "px, " + w * 1.5 + "px " + more + "px, " + w * 1.5 + "px " + up + "px)";
    };
    cut(ground2, 0, box.a, 0, x); cut(box2, box.top, box.all, box.top, 0, 140);
  }
  function paint(now) {
    var e = ease(t);
    if (t !== painted) {
      painted = t; var put = function (k, v) { pin.style.setProperty(k, v.toFixed(4)); };
      put("--e", e); put("--c", gel(t)); put("--b", Math.sin(t * Math.PI)); sweep();
      el.dataset.rest = t === 0 || t === 1 ? String(t) : "";
    }
    if (stage) stage.draw({ t: e, x: box.x, y: box.y, ground: box.ground, tall: box.tall, go: box.go, now: now / 1000, still: reduce, lean: spin + lean });
  }
  function tick(now) {
    raf = 0; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (reduce) t = side; else if (t < side) t = Math.min(side, t + dt * SPEED); else if (t > side) t = Math.max(side, t - dt * SPEED);
    var want = reduce || box.fits ? 0 : (prog - (side ? .76 : .24)) * -1.1; lean += (want - lean) * Math.min(1, dt * 8);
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

  /* ---- the two stops ----
     Reset rests at the start of the section's road and Relax at its end, and at rest the page scrolls by itself as anywhere else: leaving never waits for this script.
     Only three moments are held, for as short as possible: arriving (so a hard swipe ends here), the slide itself, and the tail of a trackpad swipe.
     While held, the page is parked in the middle of the road, where leftover speed moves nothing anyone can see. A swipe made meanwhile is remembered and answered as soon as the hold ends.
     Not used with reduced motion, on screens too low for the whole picture, or when a link or the scrollbar moved the page. */
  var lock = false, gliding = false, began = 0, openAt = 0, queued = 0, rest = -1, kind = "", before = null, lastWheel = 0, start = NaN, lastDrift = 0, strength = 0, lastSize = 0, mine = false, tx = 0, ty = 0, glideEnd = 0;
  var HOLD_IN = 350, HOLD_FLIP = 1000 / SPEED * .85, GLIDE = 550, EDGE = 3, rolling = { wheel: 1, touch: 1, key: 1 };
  /* at: how far along the road; len: all of it; end: where Relax rests, a little earlier when the phone's address bar is hidden, so the next section does not peep in */
  function road() { var q = el.getBoundingClientRect(), len = q.height - pin.offsetHeight; return { at: box.stop - q.top, len: len, end: len - Math.max(0, Math.min(140, window.innerHeight - box.stop - pin.offsetHeight)) }; }
  function jump(at) { var q = road(); if (Math.abs(at - q.at) > .5) { window.scrollTo({ top: window.scrollY + at - q.at, behavior: "instant" }); return true; } }
  function canHold() { return box.fits && !document.body.classList.contains("lock") && !document.querySelector("dialog[open]"); }
  function take(i, time) {
    var root = document.documentElement, now = performance.now(); began = now; openAt = now + time; queued = 0; gliding = false; mine = false;
    if (!lock) {
      lock = true; if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable"; /* a visible scrollbar keeps its room, so nothing shifts */
      document.body.style.overflowY = "hidden"; /* ends the speed that is still in the swipe */
      window.addEventListener("wheel", eat, { passive: false }); window.addEventListener("touchmove", drag, { passive: false }); requestAnimationFrame(watch);
    }
    jump(road().len / 2); face(i); run();
  }
  function free(at) {
    if (!lock) return; lock = gliding = false; window.removeEventListener("wheel", eat, { passive: false }); window.removeEventListener("touchmove", drag, { passive: false });
    if (at !== undefined) { jump(at); rest = side; } document.body.style.overflowY = ""; document.documentElement.style.scrollbarGutter = ""; before = road().at;
  }
  /* ends the hold: at once if a new swipe is waiting, or else when the old one has died down */
  function watch(now) {
    if (!lock || gliding) return;
    if (now >= openAt) {
      if (queued) { step(queued); if (gliding) return; }
      else if (now > openAt + 1400 || now - Math.max(lastWheel, lastDrift) > 150) return free(side ? road().end : 0);
    }
    requestAnimationFrame(watch);
  }
  function step(dir) { queued = 0; if (dir > 0 ? !side : side) take(dir > 0 ? 1 : 0, HOLD_FLIP); else leave(dir); }
  function ask(dir) { if (performance.now() >= openAt) step(dir); else queued = dir; }
  /* out of the section while it is still held: one calm move to the next one, or back up */
  function leave(dir) {
    var q = road(), start = dir > 0 ? q.end : 0, way = dir > 0 ? q.len - q.end + pin.offsetHeight : -pin.offsetHeight * .85, t0 = performance.now(); gliding = true; glideEnd = t0 + GLIDE; jump(start); rest = -1;
    (function go(now) {
      if (!gliding) return; var k = Math.min(1, Math.max(0, (now - t0) / GLIDE)); jump(start + way * (1 - Math.pow(1 - k, 3)));
      if (k < 1 || (now - lastWheel < 100 && now < glideEnd + 900)) requestAnimationFrame(go); else free();
    })(t0);
  }
  function aside(e) { return e.target.closest && e.target.closest("dialog, [role=dialog], #menu"); }
  /* is this wheel event a new move? After a short silence, clearly stronger than the fading tail of the last one, or the even clicks of a mouse wheel */
  var fresh = false, rises = 0, lastPace = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || aside(e)) return; kind = "wheel"; var now = performance.now(), size = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), up = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (size < 2 || up) { fresh = false; return; }
    /* a busy device delivers late and lumps several events into one, so the tail is judged by its speed (travel per frame), not by its size */
    var gap = now - lastWheel, pace = size / Math.max(1, Math.min(gap, 450) / 16), quiet = gap > 450 || (gap > 160 && pace > lastPace * 1.2);
    rises = pace > strength * 1.6 + 10 ? rises + 1 : 0;
    fresh = quiet || (now - began > 400 && (rises === 2 || (size >= 50 && size === lastSize)));
    if (quiet) start = road().at; lastWheel = now; lastSize = size; lastPace = pace; strength = strength * .6 + pace * .4;
  }, { passive: true, capture: true });
  function eat(e) { if (e.ctrlKey || aside(e)) return; if (e.cancelable) e.preventDefault(); if (!fresh) return; if (!gliding) ask(e.deltaY > 0 ? 1 : -1); else if (performance.now() > glideEnd) free(); }
  /* touch. A swipe that starts while held is answered here; every other swipe is the browser's own */
  window.addEventListener("touchstart", function (e) { var o = e.touches[0]; tx = o.clientX; ty = o.clientY; if (gliding) free(); start = road().at; mine = lock && e.touches.length === 1; }, { passive: true, capture: true });
  window.addEventListener("touchmove", function () { kind = "touch"; }, { passive: true, capture: true });
  function drag(e) {
    if (!mine || e.touches.length > 1 || aside(e)) return; if (e.cancelable) e.preventDefault();
    var dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty; if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { mine = false; ask(dy < 0 ? 1 : -1); }
  }
  /* a clearly sideways swipe also changes sides */
  el.addEventListener("touchend", function (e) { var o = e.changedTouches[0], dx = o.clientX - tx, dy = o.clientY - ty; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2 && !gliding) show(dx < 0 ? 1 : 0); }, { passive: true });
  window.addEventListener("keydown", function (e) {
    if (e.key === "Home" || e.key === "End") { kind = "jump"; free(); return; }
    var dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key]; if (!dir || e.ctrlKey || e.metaKey || e.altKey || aside(e)) return;
    if (e.target.closest && e.target.closest("input, textarea, select" + (e.key === " " ? ", button" : ""))) return;
    kind = "key"; start = road().at; if (lock) { e.preventDefault(); if (!e.repeat && !gliding) ask(dir); }
  });
  window.addEventListener("click", function (e) { kind = "click"; if (!el.contains(e.target)) free(); }, true);
  document.addEventListener("focusin", function (e) { if (lock && !el.contains(e.target)) { kind = "focus"; free(); } });
  window.addEventListener("scroll", function () {
    if (gliding) return; var q = road(), was = before; before = q.at;
    if (lock) { if (rolling[kind]) { if (jump(q.len / 2)) lastDrift = performance.now(); } else free(); }
    else {
      if (q.at < -pin.offsetHeight * .4 || q.at > q.len + pin.offsetHeight * .4) rest = -1;
      if (was !== null && rolling[kind] && canHold()) {
        /* a move that starts right at the edge starts from a side already seen, so it slides */
        var end = q.end - EDGE, down = q.at > was; if (Math.abs(start) < 80) rest = 0; else if (Math.abs(start - q.end) < 80) rest = 1;
        if (down && was <= EDGE && q.at > EDGE) take(rest === 0 ? 1 : 0, rest === 0 ? HOLD_FLIP : HOLD_IN);
        else if (!down && was >= end && q.at < end) take(rest === 1 ? 0 : 1, rest === 1 ? HOLD_FLIP : HOLD_IN);
        else if (q.at > EDGE && q.at < end && (down ? !side : side)) take(down ? 1 : 0, HOLD_FLIP);
      }
    }
    if (on) { read(); run(); }
  }, { passive: true });
  function fit() { place(); if (lock && !gliding) { if (canHold()) jump(road().len / 2); else free(); } else if (!lock && rest === 1 && before !== null && Math.abs(road().at - before) > 1 && Math.abs(before - road().len) < 150) { jump(road().end); before = road().at; } read(); if (!raf) paint(performance.now()); run(); }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { var ro = new ResizeObserver(fit); ro.observe(scene); ro.observe(card); }
  function show(i) {
    if (i === side) return; if (canHold() && road().at > -EDGE && road().at < road().len + EDGE) return take(i, HOLD_FLIP); kind = "focus";
    var r = el.getBoundingClientRect(), run = r.height - pin.offsetHeight;
    window.scrollTo({ top: window.scrollY + r.top - box.stop + run * (i ? .8 : .16), behavior: reduce ? "auto" : "smooth" });
  }
  /* tabbing to the other side's button brings that side in */
  faces.forEach(function (f, i) { f.addEventListener("focusin", function () { if (i !== side && f.querySelector(":focus-visible")) show(i); }); });

  /* with a mouse, dragging turns the product and a long drag slides to the other one. Fingers are left to the browser, so a swipe that starts on the product scrolls like any other */
  var grab = $(".fl-grab"), from = 0;
  grab.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; hold = from = e.clientX; vel = 0; grab.setPointerCapture(e.pointerId); run(); });
  grab.addEventListener("pointermove", function (e) { if (hold === null) return; var d = (e.clientX - hold) * .011; hold = e.clientX; spin += d; vel = d; });
  grab.addEventListener("pointerup", function (e) { if (hold === null) return; hold = null; var d = e.clientX - from; if (d < -50 && !side) show(1); else if (d > 50 && side) show(0); });
  grab.addEventListener("pointercancel", function () { hold = null; });

  place(); face(0); read(); t = side; paint(0);
  if (!("IntersectionObserver" in window)) { on = true; el.classList.add("on"); bring(); run(); return; }
  new IntersectionObserver(function (es) { var was = on; on = es[0].isIntersecting; el.classList.toggle("on", on); if (!on && lock && !gliding) free();
    if (on) { read(); if (!was && !lock) { t = side; painted = -1; } run(); } /* comes into view already on the right side, never half way through a flip */ }).observe(el);
  /* the floating Shop button steps aside while this section's own button is on screen */
  new IntersectionObserver(function (es) { document.body.classList.toggle("flip-on", es[0].isIntersecting); }, { threshold: .4 }).observe(card);
  /* the 3D files wait for the page itself, then load a couple of screens ahead */
  var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { near.disconnect(); bring(); } }, { rootMargin: "150% 0px" });
  function arm() { near.observe(el); }
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
})();
