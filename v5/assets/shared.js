/* Shared Yadom bits for the product and cart pages: menu, ticker, cart store, badge, toast */
(function () {
  "use strict";
  var KEY = "ydm_cart_v1";
  var Cart = {
    read: function () { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return Cart._mem || []; } },
    write: function (items) { Cart._mem = items; try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} Cart.badge(); },
    add: function (item) {
      var items = Cart.read(), hit = items.filter(function (i) { return i.id === item.id; })[0];
      if (hit) hit.qty += item.qty; else items.push(item);
      Cart.write(items);
    },
    count: function () { return Cart.read().reduce(function (n, i) { return n + i.qty; }, 0); },
    badge: function () { var n = Cart.count(); Array.prototype.forEach.call(document.querySelectorAll(".cart-n"), function (el) { el.textContent = n; }); }
  };
  window.YCart = Cart;
  window.inr = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
  document.addEventListener("DOMContentLoaded", function () {
    Cart.badge();
    Array.prototype.forEach.call(document.querySelectorAll("[data-tick]"), function (el) {
      var h = el.getAttribute("data-tick").split("|").map(function (t) { return "<span>" + t + "</span><span>✦</span>"; }).join(""); el.innerHTML = h + h;
    });
    var btn = document.getElementById("menu-btn"), menu = document.getElementById("menu");
    if (btn && menu) {
      btn.addEventListener("click", function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute("aria-expanded", String(!menu.hidden)); });
      document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    }
    var su = document.getElementById("signup");
    if (su) su.addEventListener("submit", function (e) { e.preventDefault(); var m = document.getElementById("signup-msg"); if (m) m.textContent = "You're in. (Preview only: this goes to Shopify Email in the live build.)"; });
  });
  window.toast = function (msg, link) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = "<span>" + msg + "</span>" + (link ? '<a class="chunk" href="' + link + '">View cart →</a>' : "");
    t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3200);
  };
})();

document.addEventListener("DOMContentLoaded", function () {
/* mobile footer: link groups open on tap */
document.querySelectorAll(".fcols h4").forEach(function (h) {
  h.setAttribute("role", "button"); h.setAttribute("tabindex", "0");
  function t() { if (window.matchMedia("(max-width: 960px)").matches) h.parentNode.classList.toggle("open"); }
  h.addEventListener("click", t); h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } });
});
});
