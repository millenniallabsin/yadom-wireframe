/* Yadom product page: pictures, packs, add to cart, floating video */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var Y = window.Yadom, form = $("#product-form"); if (!form) return;
  var variants = JSON.parse($("#v5-variants").textContent);

  /* pictures */
  var thumbs = $$("#thumbs button"), main = $("#gimg");
  var slide = Math.max(0, thumbs.findIndex(function (b) { return b.getAttribute("aria-current") === "true"; }));
  /* the product's video sits over the main picture while its thumbnail is picked */
  var reel;
  function film(src) {
    if (!src) { if (reel) { reel.hidden = true; $("video", reel).pause(); } return; }
    if (!reel) {
      reel = document.createElement("div"); reel.className = "reel";
      reel.innerHTML = '<video muted loop playsinline aria-label="Product video"></video><button type="button" class="snd" aria-pressed="false">Sound on</button>';
      main.parentNode.insertBefore(reel, main.nextSibling);
      $("video", reel).src = src; $("video", reel).poster = main.src;
      $("button", reel).addEventListener("click", function () { var v = $("video", reel); v.muted = !v.muted; this.textContent = v.muted ? "Sound on" : "Sound off"; this.setAttribute("aria-pressed", String(!v.muted)); v.play().catch(function () {}); });
    }
    reel.hidden = false; $("video", reel).play().catch(function () { $("video", reel).controls = true; });
  }
  function show(i) {
    slide = (i + thumbs.length) % thumbs.length;
    var b = thumbs[slide];
    thumbs.forEach(function (o, k) { o.setAttribute("aria-current", String(k === slide)); });
    main.removeAttribute("srcset"); main.src = b.dataset.src; main.parentNode.style.background = b.dataset.bg || ""; main.alt = b.dataset.alt;
    film(b.dataset.video);
    /* keep the picked thumbnail in view, in a row on phones and a column on laptops */
    var t = $("#thumbs"); t.scrollLeft = b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2; t.scrollTop = b.offsetTop - t.offsetTop - (t.clientHeight - b.offsetHeight) / 2;
  }
  thumbs.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
  function step(d) { var i = slide; do { i = (i + d + thumbs.length) % thumbs.length; } while (thumbs[i].hidden && i !== slide); show(i); }
  if ($("#gp")) { $("#gp").addEventListener("click", function () { step(-1); }); $("#gn").addEventListener("click", function () { step(1); }); }

  /* packs */
  var idEl = $("#variant-id"), add = $("#add"), box = $("#product-price"), now = $("[data-price]", box), mrp = $("[data-compare]", box), save = $("[data-save]", box);
  function current() { return variants.filter(function (v) { return String(v.id) === idEl.value; })[0]; }
  function paint() {
    var v = current(), off = v.compare - v.price;
    now.textContent = Y.inr(v.price); mrp.textContent = Y.inr(v.compare); mrp.hidden = off <= 0; save.textContent = "Save " + Y.inr(off); save.hidden = off <= 0;
    if ($("#pname")) $("#pname").textContent = v.title;
    $$("[data-pack-name]").forEach(function (el) { el.textContent = v.title; });
    add.disabled = !v.available; add.textContent = v.available ? "Add to cart" : "Sold out"; ["#sbuy", "#vpa"].forEach(function (q) { var b = $(q); if (b) { b.disabled = !v.available; b.textContent = v.available ? "Buy now" : "Sold out"; } });
  }
  var packPics = $$(".variant-options input").map(function (r) { return r.dataset.image; }).filter(Boolean);
  $$(".variant-options input").forEach(function (r) {
    r.addEventListener("change", function () {
      idEl.value = r.dataset.id; paint();
      if (thumbs.length) {
        /* only the picked pack's own photo stays in the row; photos that are not about a pack always stay */
        thumbs.forEach(function (b) { if (packPics.indexOf(b.dataset.image) > -1) b.hidden = b.dataset.image !== r.dataset.image; });
        var pic = r.dataset.image ? thumbs.findIndex(function (b) { return b.dataset.image === r.dataset.image; }) : -1;
        if (pic > -1) { show(pic); } else if (thumbs[slide].hidden) step(1);
      }
      var u = new URL(location.href); u.searchParams.set("variant", r.dataset.id); history.replaceState(history.state, "", u);
    });
  });
  /* the phone bar and the video card always repeat the price shown above, including special link prices */
  function copyPrice() { $$("[data-price-copy]").forEach(function (el) { el.textContent = now.textContent; }); }
  new MutationObserver(copyPrice).observe(now, { childList: true, characterData: true, subtree: true }); copyPrice();
  $$("[data-pack]").forEach(function (b) {
    b.addEventListener("click", function () {
      var r = $$(".variant-options input").filter(function (x) { return x.value.indexOf(b.dataset.pack) > -1; })[0];
      if (r) { r.click(); $("#buy .info").scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
  });

  /* quantity */
  var qty = $("#qv");
  function setQty(n) { qty.value = Math.max(1, Math.min(9, n || 1)); }
  $("#qm").addEventListener("click", function () { setQty(+qty.value - 1); });
  $("#qp").addEventListener("click", function () { setQty(+qty.value + 1); });
  qty.addEventListener("change", function () { setQty(+qty.value); });

  /* add to cart. Buy now is taken over by GoKwik; if that is not there, it goes to the bag */
  var msg = $("#form-msg"), busy = false;
  /* GoKwik's cart hooks every button in a form that posts to exactly "/cart/add", adds the item itself and does not open the drawer. The "?" keeps our buttons ours. */
  form.setAttribute("action", form.getAttribute("action").split("?")[0] + "?");
  form.addEventListener("submit", function (e) {
    var buy = e.submitter && e.submitter.hasAttribute("data-buy");
    e.preventDefault(); if (busy) return; busy = true; msg.textContent = "";
    var label = add.textContent; add.setAttribute("aria-busy", "true"); add.textContent = "Adding...";
    var data = new FormData(form); data.delete("pack");
    fetch("/cart/add.js", { method: "POST", headers: { Accept: "application/json" }, body: data })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message); return j; }); })
      .then(function () {
        if (buy) { location.href = "/cart"; return; }
        closePop(); Y.toast("Added to your bag", "/cart"); return Y.refreshBadge();
      })
      .catch(function (err) { msg.textContent = err.message || "That didn't work. Please try again."; closePop(); msg.scrollIntoView({ block: "center" }); })
      .then(function () { busy = false; add.removeAttribute("aria-busy"); add.textContent = label; });
  });

  /* the floating bar and the floating video: same as pressing the main Buy now */
  ["#sbuy", "#vpa"].forEach(function (q) { if ($(q)) $(q).addEventListener("click", function () { closePop(); $("#buynow").click(); }); });

  /* floating video */
  var fv = $("#fvid"), pop = $("#vpop");
  function closePop() { if (!pop || pop.hidden) return; pop.hidden = true; $("#vpv").pause(); if (fv && !fv.hidden) { $("#fvo").focus(); if ($("#fvp").dataset.on !== "0") $("video", fv).play().catch(function () {}); } }
  if (fv) {
    var v = $("video", fv), pb = $("#fvp"), big = $("#vpv");
    var play = function (on) { pb.dataset.on = on ? "1" : "0"; pb.textContent = on ? "❚❚" : "▶"; pb.setAttribute("aria-label", on ? "Pause video" : "Play video"); if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(function () { fv.classList.add("on"); }); } else v.pause(); };
    ["loadeddata", "error"].forEach(function (n) { v.addEventListener(n, function () { fv.classList.add("on"); }); });
    /* the small video waits until the page itself has arrived */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.preload = "metadata"; v.src = v.dataset.src; play(false); }
    else { var begin = function () { if (!fv.hidden && pop.hidden && pb.dataset.on !== "0") play(true); }; if (document.readyState === "complete") begin(); else { window.addEventListener("load", begin); setTimeout(begin, 6000); } }
    $("#fvx").addEventListener("click", function () { v.pause(); fv.hidden = true; });
    pb.addEventListener("click", function () { play(v.paused); });
    $("#fvo").addEventListener("click", function () { pop.hidden = false; v.pause(); big.currentTime = v.currentTime || 0; big.muted = false; big.play().catch(function () { big.muted = true; big.play().catch(function () {}); }); $("#vpx").focus(); });
    $("#vpx").addEventListener("click", closePop);
    pop.addEventListener("click", function (e) { if (e.target === pop) closePop(); });
    document.addEventListener("keydown", function (e) {
      if (pop.hidden) return;
      if (e.key === "Escape") closePop();
      if (e.key === "Tab") { var a = $("#vpx"), z = $("#vpa"); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
  }

  /* phone bar once the main button has scrolled away */
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { $("#sbar").classList.toggle("show", !es[0].isIntersecting); }).observe(add);
})();
