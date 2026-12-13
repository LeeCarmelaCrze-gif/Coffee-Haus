/* =========================================================
   Coffee Haus — checkout (demo)
   Builds the receipt from the saved cart, applies promo codes,
   checks the form, and "completes" the order.

   Nothing typed into this form is sent anywhere or saved:
   there is no payment system behind it.
   Needs cart.js to load first (window.CoffeeHausCart).
   ========================================================= */
(function () {
  "use strict";

  var Cart = window.CoffeeHausCart;
  if (!Cart) return;

  /* ---------- Settings you can change ---------- */
  var EXTRA_FEES = 5;
  var SHIPPING = 10;
  // Promo codes (not case-sensitive): CODE: percent off the whole total,
  // fees included
  var PROMO_CODES = {
    GODILOVECOFFEE: 40
  };

  var $ = function (id) { return document.getElementById(id); };
  var itemsEl = $("receipt-items");
  var emptyEl = $("receipt-empty");
  var form = $("checkout-form");
  var errorEl = $("checkout-error");
  var promoInput = $("promo-code");
  var promoMsg = $("promo-message");
  var promoPercent = 0;
  var promoCode = "";

  function compact(label) {
    return (label || "").replace(/\s+/g, ""); // "12 oz" -> "12oz", as in the design
  }

  function totals() {
    var items = Cart.read();
    var subtotal = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var fees = items.length ? EXTRA_FEES + SHIPPING : 0;
    var beforePromo = subtotal + fees;
    var discount = Math.round(beforePromo * promoPercent) / 100;
    return { items: items, subtotal: subtotal, discount: discount, total: beforePromo - discount };
  }

  function render() {
    var t = totals();
    itemsEl.innerHTML = "";
    t.items.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "receipt-item";
      li.innerHTML =
        '<span class="receipt-qty"></span><span class="receipt-name"></span><span class="receipt-price"></span>';
      li.children[0].textContent = "x " + item.qty;
      li.children[1].textContent = item.name + "  (" + compact(item.sizeLabel) + ")";
      li.children[2].textContent = (item.price * item.qty).toFixed(2);
      itemsEl.appendChild(li);
    });

    var empty = t.items.length === 0;
    emptyEl.hidden = !empty;
    $("receipt-extra").textContent = Cart.money(empty ? 0 : EXTRA_FEES);
    $("receipt-shipping").textContent = Cart.money(empty ? 0 : SHIPPING);
    $("receipt-promo-line").hidden = !promoPercent || empty;
    $("receipt-promo-label").textContent = "Promo (" + promoPercent + "% off):";
    $("receipt-promo").textContent = "-" + Cart.money(t.discount);
    $("receipt-total").textContent = Cart.money(t.total);
    $("purchase-button").disabled = empty;
  }

  /* ---------- Promo code ---------- */
  $("promo-apply").addEventListener("click", applyPromo);
  promoInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); applyPromo(); }
  });

  function applyPromo() {
    var code = promoInput.value.trim().toUpperCase();
    if (!code) {
      promoMsg.textContent = "Type a promo code first.";
      promoMsg.className = "promo-message bad";
      return;
    }
    if (PROMO_CODES[code]) {
      promoPercent = PROMO_CODES[code];
      promoCode = code;
      promoMsg.textContent = "Code applied: " + promoPercent + "% off your total.";
      promoMsg.className = "promo-message good";
    } else {
      promoPercent = 0;
      promoCode = "";
      promoMsg.textContent = "Sorry, that code didn’t work.";
      promoMsg.className = "promo-message bad";
    }
    render();
  }

  /* ---------- Light formatting while typing ---------- */
  $("card-number").addEventListener("input", function (e) {
    var digits = e.target.value.replace(/\D/g, "").slice(0, 19);
    e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
  });
  $("security-pin").addEventListener("input", function (e) {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
  });
  $("expiry").addEventListener("input", function (e) {
    var d = e.target.value.replace(/\D/g, "").slice(0, 4);
    e.target.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
  });

  /* ---------- Purchase ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault(); // never sent anywhere
    errorEl.textContent = "";
    form.querySelectorAll(".invalid").forEach(function (el) { el.classList.remove("invalid"); });

    var missing = [];
    form.querySelectorAll("input[required]").forEach(function (input) {
      var ok = input.type === "checkbox" ? input.checked : input.value.trim() !== "";
      if (!ok) {
        input.closest(".field, .agree").classList.add("invalid");
        missing.push(input);
      }
    });

    if (missing.length) {
      var boxes = missing.some(function (i) { return i.type === "checkbox"; });
      var fields = missing.some(function (i) { return i.type !== "checkbox"; });
      errorEl.textContent = fields && boxes
        ? "Please fill in every field and tick both boxes."
        : fields ? "Please fill in every field." : "Please tick both boxes to continue.";
      missing[0].focus();
      return;
    }

    var t = totals();
    var count = t.items.reduce(function (s, i) { return s + i.qty; }, 0);

    // Clear the cart and wipe what was typed, then show the thank-you
    Cart.save([]);
    form.reset();
    $("order-done-text").textContent =
      "Your (pretend) order of " + count + " bag" + (count === 1 ? "" : "s") +
      " for " + Cart.money(t.total) + " is on its way. Nothing was charged.";
    document.querySelector(".checkout-panel").classList.add("done");
    $("order-done").hidden = false;
    $("order-done").querySelector("a").focus();
  });

  // Clear the red state as soon as a field is fixed, and the
  // message once nothing is left to fix
  function clearFixed(e) {
    var wrap = e.target.closest(".field, .agree");
    if (wrap) wrap.classList.remove("invalid");
    if (!form.querySelector(".invalid")) errorEl.textContent = "";
  }
  form.addEventListener("input", clearFixed);
  form.addEventListener("change", clearFixed);

  // The Terms link has no page yet
  document.querySelector(".terms-link").addEventListener("click", function (e) {
    e.preventDefault();
    Cart.toast("The Terms and Conditions page is coming soon");
  });

  render();
  window.addEventListener("storage", function (e) {
    if (e.key === "coffeeHausCart") render();
  });
})();
