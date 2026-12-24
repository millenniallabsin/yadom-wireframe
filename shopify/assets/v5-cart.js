/* Yadom bag: change quantities without leaving the page */
(function () {
  "use strict";
  var wrap = document.getElementById("bag"); if (!wrap) return;
  var id = wrap.dataset.section, host = wrap.parentNode;
  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message); return j; }); });
  }
  function redraw() {
    return fetch("/cart?section_id=" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw new Error(); return r.text(); }).then(function (h) {
      var fresh = new DOMParser().parseFromString(h, "text/html").getElementById("bag");
      host.replaceChild(fresh, document.getElementById("bag")); return window.Yadom.refreshBadge();
    }).catch(function () { location.reload(); });
  }
  function run(job) {
    var bag = document.getElementById("bag"); if (bag.classList.contains("busy")) return; bag.classList.add("busy");
    job().then(redraw).catch(function (e) { bag.classList.remove("busy"); var m = document.getElementById("bag-msg"); if (m) m.textContent = e.message || "That didn't work. Please try again."; });
  }
  host.addEventListener("click", function (e) {
    var b = e.target.closest("[data-qty]"), up = e.target.closest("#up-b");
    if (b) run(function () { return post("/cart/change.js", { id: b.closest(".item").dataset.key, quantity: +b.dataset.qty }); });
    if (up) run(function () { return post("/cart/add.js", { items: [{ id: +up.dataset.to, quantity: +up.dataset.q }] }).then(function () { return post("/cart/change.js", { id: up.dataset.key, quantity: 0 }); }); });
  });
})();
