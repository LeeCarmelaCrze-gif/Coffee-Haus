/* =========================================================
   Coffee Haus — cart basics
   - Adds the size picker, quantity and "Add to Cart" controls
     to every product card on the shop page
   - Saves the cart in the browser (localStorage) so it is
     still there on other pages and after a reload
   - Shows the item count on the cart icon on every page
   ========================================================= */
(function () {
  "use strict";

  var STORAGE_KEY = "coffeeHausCart";
  // priceChange is added to the 12 oz price shown on each card
  var SIZES = [
    { id: "12oz", label: "12 oz", priceChange: 0 },
    { id: "2lbs", label: "2 lbs", priceChange: -7 }
  ];

  function money(n) {
    return "$" + n.toFixed(2);
  }

  /* ---------- Saved cart ---------- */
  function readCart() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) { /* storage unavailable: cart lasts for this page only */ }
  }

  function addToCart(item) {
    var items = readCart();
    var existing = items.filter(function (i) {
      return i.id === item.id && i.size === item.size;
    })[0];
    if (existing) {
      existing.qty += item.qty;
    } else {
      items.push(item);
    }
    saveCart(items);
    updateCartCount();
  }

  /* ---------- Cart icon count ---------- */
  function updateCartCount() {
    var total = readCart().reduce(function (sum, i) { return sum + i.qty; }, 0);
    document.querySelectorAll(".cart-count").forEach(function (el) {
      el.textContent = total;
      el.hidden = total === 0;
    });
    document.querySelectorAll(".cart-link").forEach(function (el) {
      el.setAttribute("aria-label", total ? "Cart, " + total + " item" + (total === 1 ? "" : "s") : "Cart");
    });
  }

  /* ---------- Little "Added to cart" message ---------- */
  var toastTimer;
  function showToast(text) {
    var toast = document.querySelector(".toast");
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.hidden = true; }, 300);
    }, 2200);
  }

  /* ---------- Product card controls ---------- */
  function buildControls(card) {
    var name = card.getAttribute("data-name");
    var basePrice = Number(card.getAttribute("data-price"));
    var priceEl = card.querySelector(".shop-price");
    var qty = 1;
    var size = SIZES[0].id;

    function currentSize() {
      return SIZES.filter(function (s) { return s.id === size; })[0];
    }

    function currentPrice() {
      return basePrice + currentSize().priceChange;
    }

    // Price on the card = price for the chosen size × quantity
    function updatePrice() {
      if (priceEl) priceEl.textContent = money(currentPrice() * qty);
    }

    // Size picker: small bag = 12 oz, big bag = 2 lbs
    var sizes = document.createElement("div");
    sizes.className = "size-picker";
    sizes.setAttribute("role", "radiogroup");
    sizes.setAttribute("aria-label", "Size for " + name);

    SIZES.forEach(function (s, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "size-option size-" + s.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", index === 0 ? "true" : "false");
      btn.setAttribute("aria-label", s.label + ", " + money(basePrice + s.priceChange));
      btn.innerHTML = '<span class="size-bag"><span class="size-label">' + s.label + "</span></span>";
      btn.addEventListener("click", function () {
        size = s.id;
        sizes.querySelectorAll(".size-option").forEach(function (b) {
          b.setAttribute("aria-checked", b === btn ? "true" : "false");
        });
        updatePrice();
      });
      sizes.appendChild(btn);
    });

    // Quantity pill: -  1  +
    var actions = document.createElement("div");
    actions.className = "shop-actions";

    var qtyBox = document.createElement("div");
    qtyBox.className = "qty-pill";
    qtyBox.innerHTML =
      '<button type="button" class="qty-btn" aria-label="Fewer">-</button>' +
      '<span class="qty-value" aria-live="polite">1</span>' +
      '<button type="button" class="qty-btn" aria-label="More">+</button>';
    var minus = qtyBox.children[0];
    var value = qtyBox.children[1];
    var plus = qtyBox.children[2];

    function setQty(n) {
      qty = Math.max(1, Math.min(99, n));
      value.textContent = qty;
      updatePrice();
    }
    minus.addEventListener("click", function () { setQty(qty - 1); });
    plus.addEventListener("click", function () { setQty(qty + 1); });

    var addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "add-to-cart";
    addBtn.textContent = "Add to Cart";
    addBtn.addEventListener("click", function () {
      var sizeLabel = currentSize().label;
      addToCart({
        id: card.getAttribute("data-id"),
        name: name,
        price: currentPrice(),
        size: size,
        sizeLabel: sizeLabel,
        image: card.querySelector("img").getAttribute("src"),
        qty: qty
      });
      showToast("Added " + qty + " × " + name + " (" + sizeLabel + ") to your cart");
      setQty(1);
    });

    actions.appendChild(qtyBox);
    actions.appendChild(addBtn);
    card.appendChild(sizes);
    card.appendChild(actions);
  }

  document.querySelectorAll(".shop-card").forEach(buildControls);
  updateCartCount();

  // Shared with the cart page (cart-page.js)
  window.CoffeeHausCart = {
    read: readCart,
    save: function (items) { saveCart(items); updateCartCount(); },
    money: money,
    toast: showToast
  };

  // Keep the count in step if the cart changes in another tab
  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY) updateCartCount();
  });
})();
