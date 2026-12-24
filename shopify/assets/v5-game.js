/* Keep the Sun up. Tap to fly: dodge the city noise, collect inhalers and lotions.
   The tortoise slows everything down for a few seconds, yellow metal speeds it up. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var box = $("#game"); if (!box) return;
  var cv = $("#game-canvas"), ctx = cv.getContext("2d");
  var over = $("#g-over"), title = $("#g-title"), sub = $("#g-sub"), shop = $("#g-shop"), playBtn = $("#g-play"), scoreEl = $("#g-score"), tagEl = $("#g-slow"), bestEl = $("#g-best");
  var C = { yellow: "#FFD300", green: "#06911B", greenD: "#046312", red: "#BB1B1B", cream: "#FFE8A2", white: "#F7F5F5", ink: "#08000B", maroon: "#7B1E2B" };
  var FONT = '900 18px Shoulders, "Arial Narrow", Impact, sans-serif';
  var NOISE = ["PING", "DEADLINE", "HONK", "47 TABS", "EMAIL", "TRAFFIC", "MEETING", "NOTIFS", "REPLY ALL", "SURGE"];
  var M = { g: 1800, flap: -500, speed: 200, every: 1.5 }, GROUND = 34;

  function svg(w, h, body) { var i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w * 3 + '" height="' + h * 3 + '" viewBox="0 0 ' + w + " " + h + '"><g stroke="' + C.ink + '" stroke-linejoin="round" stroke-linecap="round">' + body + "</g></svg>"); i.onload = idle; return i; }
  function img(src) { var i = new Image(); i.onload = idle; i.src = src; return i; }
  var state = "ready", W = 0, H = 0, TOP = 84, sun, noise = [], items = [], t = 0, gx = 0, spawnT = 0, spawned = 0, score = 0, best = 0, slowT = 0, fastT = 0, visible = true, last = 0, raf = 0;
  var SUN = img(box.dataset.sun), JAR = img(box.dataset.jar);
  var ART = {
    lotion: svg(40, 72, '<g stroke-width="2.6"><path d="M17 4h15v5h-7v6h-8z" fill="' + C.white + '"/><rect x="13" y="14" width="14" height="8" rx="2" fill="' + C.white + '"/><rect x="5" y="22" width="30" height="46" rx="7" fill="' + C.white + '"/><rect x="5" y="34" width="30" height="21" fill="' + C.maroon + '"/><path d="M12 45h16M15 50h10" stroke="' + C.cream + '" fill="none"/></g>'),
    metal: svg(64, 40, '<g stroke-width="3"><path d="M14 12h36l10 22H4z" fill="' + C.yellow + '"/><path d="M14 12l6-7h36l-6 7z" fill="' + C.cream + '"/><path d="M50 12l6-7 5 21-1 8z" fill="' + C.yellow + '"/><path d="M20 23h22" stroke-width="3.5" fill="none"/></g>'),
    tort: svg(176, 104, '<g stroke-width="4"><path d="M24 70q-12 0-18 10" fill="none"/><rect x="40" y="64" width="16" height="30" rx="7" fill="' + C.cream + '"/><rect x="62" y="64" width="16" height="30" rx="7" fill="' + C.cream + '"/><rect x="98" y="64" width="16" height="30" rx="7" fill="' + C.cream + '"/><rect x="118" y="64" width="16" height="30" rx="7" fill="' + C.cream + '"/><path d="M134 62q10-16 24-12a13 12 0 0 1 2 22q-14 4-26-2z" fill="' + C.cream + '"/><circle cx="154" cy="58" r="2.6" fill="' + C.ink + '" stroke="none"/><path d="M20 72Q20 20 80 20Q140 20 140 72Z" fill="' + C.maroon + '"/><path d="M48 72Q50 42 80 38Q110 42 112 72M80 20V38M38 46L54 50M122 46L106 50" fill="none" stroke="' + C.cream + '" stroke-width="3"/><rect x="14" y="66" width="132" height="11" rx="5.5" fill="' + C.cream + '"/></g>')
  };
  try { best = +localStorage.getItem("ydm_sun_best") || 0; } catch (e) {}
  bestEl.textContent = best;

  function idle() { if (state !== "play") draw(); }
  function set(s) { state = s; box.setAttribute("data-state", s); }
  function size() { var r = box.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); idle(); }
  function home() { return { x: Math.max(80, Math.min(W * .22, 320)), y: H * .42, vy: 0, r: 26 }; }
  function setScore(n) { score = n; scoreEl.textContent = n; }
  function tag(text) { tagEl.textContent = text; tagEl.style.visibility = text ? "visible" : "hidden"; }
  function start() {
    sun = home(); noise = []; items = []; spawnT = .7; spawned = 0; slowT = fastT = 0; setScore(0); tag("");
    set("play"); over.hidden = true; box.focus({ preventScroll: true }); flap();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function flap() { if (state === "play") sun.vy = M.flap; }
  function end() {
    set("over"); tag(""); noise = []; items = [];
    if (score > best) { best = score; bestEl.textContent = best; try { localStorage.setItem("ydm_sun_best", best); } catch (e) {} }
    title.textContent = "Score " + score;
    sub.textContent = (score >= 10 ? "Calm under pressure. Treat yourself anyway?" : "The city got loud. Need a reset?") + " Your best: " + best + ".";
    shop.hidden = false; playBtn.textContent = "Play again"; over.hidden = false; sun = null; draw();
    playBtn.focus({ preventScroll: true });
  }

  /* noise drifts in from the right and always leaves a clear lane. The lane is wider at the start */
  function bubble(y, x) { var label = NOISE[(Math.random() * NOISE.length) | 0]; ctx.font = FONT; return { label: label, x: x, y: y, w: Math.ceil(ctx.measureText(label).width) + 40, h: 46, ph: Math.random() * 6.3, amp: 5 + Math.random() * 7, set: spawned }; }
  function spawn() {
    spawned++;
    var top = TOP + 10, bottom = H - GROUND - 84, lane = spawned <= 3 ? 250 : score < 12 ? 215 : 190, x = W + 20;
    var gy = top + Math.random() * Math.max(0, bottom - top - lane);
    if (gy - top > 60) noise.push(bubble(top + Math.random() * (gy - top - 60), x));
    if (bottom - gy - lane > 60) noise.push(bubble(gy + lane + 8 + Math.random() * (bottom - gy - lane - 60), x + 30 + Math.random() * 60));
    var r = Math.random(), k = r < .3 ? "jar" : r < .55 ? "lotion" : r < .67 ? "tort" : r < .79 ? "metal" : "";
    if (k) items.push({ k: k, x: x + 40, y: gy + lane / 2, r: 22 });
  }
  function by(c) { return c.y + Math.sin(t * 1.6 + c.ph) * c.amp; }
  function hit(c) { var y = by(c), cx = Math.max(c.x, Math.min(sun.x, c.x + c.w)), cy = Math.max(y, Math.min(sun.y, y + c.h)); return Math.hypot(cx - sun.x, cy - sun.y) < sun.r - 5; }
  function step(dt) {
    if (slowT > 0 && (slowT -= dt) <= 0) tag("");
    if (fastT > 0 && (fastT -= dt) <= 0) tag("");
    var slow = slowT > 0 ? .55 : 1, fast = fastT > 0 ? 1.5 : 1, spd = (M.speed + Math.min(100, score * 3)) * slow * fast;
    t += dt; gx += spd * dt; spawnT -= dt * slow * fast; if (spawnT <= 0) { spawn(); spawnT = M.every; }
    sun.vy += M.g * dt * slow; sun.y += sun.vy * dt * slow;
    if (sun.y - sun.r < TOP) { sun.y = TOP + sun.r; sun.vy = Math.max(0, sun.vy); }  /* the top is a soft ceiling, the sun never leaves the screen */
    var cleared = {};
    noise.forEach(function (c) { c.x -= spd * dt; if (!c.passed && c.x + c.w < sun.x - sun.r) { c.passed = true; if (!cleared[c.set]) { cleared[c.set] = 1; setScore(score + 1); } } });
    items.forEach(function (i) {
      i.x -= spd * dt;
      if (i.got || Math.hypot(i.x - sun.x, i.y - sun.y) >= i.r + sun.r - 4) return;
      i.got = true;
      if (i.k === "tort") { slowT = 4; fastT = 0; tag("Tortoise · slow-mo"); }
      else if (i.k === "metal") { fastT = 4; slowT = 0; tag("Yellow metal · speed up"); }
      else setScore(score + 2);
    });
    noise = noise.filter(function (c) { return c.x + c.w > -20; }); items = items.filter(function (i) { return i.x > -40 && !i.got; });
    if (sun.y + sun.r > H - GROUND || noise.some(hit)) end();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function pic(i, x, y, w, h) { if (i.complete && i.naturalWidth) ctx.drawImage(i, x - w / 2, y - h / 2, w, h); }
  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,232,162,.10)";
    for (var y = 12; y < H; y += 24) for (var x = 12 - ((t * 20) % 24); x < W; x += 24) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = C.cream; ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H);
    for (var hx = 0; hx <= W + 40; hx += 20) ctx.lineTo(hx, H - GROUND - 30 - Math.sin((hx + t * 40) / 90) * 20);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.stroke();
    noise.forEach(function (c) {
      var x = Math.round(c.x), y = Math.round(by(c));
      ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.fillStyle = C.red;
      ctx.beginPath(); ctx.moveTo(x + 20, y + c.h - 4); ctx.lineTo(x + 14, y + c.h + 12); ctx.lineTo(x + 36, y + c.h - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      rr(x, y, c.w, c.h, 23); ctx.fill(); ctx.stroke();
      ctx.fillRect(x + 22, y + c.h - 5, 11, 7);
      ctx.fillStyle = C.cream; ctx.font = FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.label, x + c.w / 2, y + c.h / 2 + 1);
    });
    items.forEach(function (i) {
      var x = Math.round(i.x), y = Math.round(i.y);
      if (i.k === "jar") pic(JAR, x, y, 34, 51); else if (i.k === "lotion") pic(ART.lotion, x, y, 32, 58); else if (i.k === "metal") pic(ART.metal, x, y, 54, 34); else pic(ART.tort, x, y, 61, 36);
    });
    ctx.fillStyle = C.greenD; ctx.fillRect(0, H - GROUND, W, GROUND); ctx.fillStyle = C.ink; ctx.fillRect(0, H - GROUND, W, 4);
    ctx.fillStyle = "rgba(247,245,245,.35)"; for (var g = -(gx % 30); g < W; g += 30) ctx.fillRect(g, H - GROUND + 14, 14, 4);
    if (state === "play") pic(SUN, Math.round(sun.x), Math.round(sun.y), sun.r * 3.6, sun.r * 3.6);
  }
  function loop(now) { if (state !== "play") return; var dt = Math.min(.033, (now - last) / 1000); last = now; if (visible) { step(dt); if (state === "play") draw(); } if (state === "play") raf = requestAnimationFrame(loop); }

  /* flying reacts on touch down; starting needs a real tap, so scrolling past on a phone never starts it */
  box.addEventListener("pointerdown", function (e) { if (state !== "play") return; e.preventDefault(); flap(); });
  box.addEventListener("click", function (e) { if (state === "ready" && !e.target.closest("a,button")) start(); });
  box.addEventListener("keydown", function (e) { if (e.target.closest("a,button")) return; if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); if (state === "play") { if (!e.repeat) flap(); } else start(); } });
  playBtn.addEventListener("click", function (e) { e.stopPropagation(); start(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; last = performance.now(); }).observe(box);
  window.addEventListener("resize", size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(idle);
  set("ready"); size();
})();
