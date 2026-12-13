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
  // priceChange is added to the card's data-price
  // data-price on each card is the 2 lbs price; 12 oz is $7 less
  var SIZES = [
    { id: "12oz", label: "12 oz", priceChange: -7 },
    { id: "2lbs", label: "2 lbs", priceChange: 0 }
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

  /* ---------- Fly-to-cart animation ----------
     A small bag outline lifts off the Add to Cart button, arcs up
     to the cart icon, and the cart flashes full white when it lands. */
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Floating cart ----------
     Once the header scrolls out of view, a round cart button slides
     into the top-right corner so the cart is always in sight. */
  var floatingCart = null;

  function setupFloatingCart() {
    var original = document.querySelector(".site-header .cart-link");
    if (!original || !("IntersectionObserver" in window)) return;
    floatingCart = original.cloneNode(true);
    floatingCart.classList.add("floating-cart");
    floatingCart.removeAttribute("aria-current");
    floatingCart.setAttribute("tabindex", "-1"); // the header cart is the one for keyboards
    // "Check cart" label that slides out to the left on hover
    var label = document.createElement("span");
    label.className = "floating-cart-label";
    label.textContent = "Check cart";
    floatingCart.insertBefore(label, floatingCart.firstChild);
    document.body.appendChild(floatingCart);

    var header = document.querySelector(".site-header");
    new IntersectionObserver(function (entries) {
      floatingCart.classList.toggle("show", !entries[0].isIntersecting);
    }).observe(header);
  }

  // The cart icon the visitor can currently see
  function headerCart() {
    var original = document.querySelector(".site-header .cart-link");
    if (floatingCart && floatingCart.classList.contains("show")) return floatingCart;
    return original;
  }

  function isOnScreen(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function flashCart() {
    var cart = headerCart();
    if (!cart) return;
    cart.classList.remove("cart-flash");
    void cart.offsetWidth; // restart the animation if it is already running
    cart.classList.add("cart-flash");
  }

  function flyToCart(fromEl, sizeId, done) {
    var cart = headerCart();
    if (!cart || reduceMotion || !fromEl.animate) {
      flashCart();
      done();
      return;
    }

    var start = fromEl.getBoundingClientRect();
    var end = cart.getBoundingClientRect();

    var bag = document.createElement("span");
    bag.className = "fly-bag fly-bag-" + sizeId;
    bag.setAttribute("aria-hidden", "true");
    document.body.appendChild(bag);

    var bagW = bag.offsetWidth, bagH = bag.offsetHeight;
    var x0 = start.left + start.width / 2 - bagW / 2;
    var y0 = start.top + start.height / 2 - bagH / 2;
    var x1 = end.left + end.width / 2 - bagW / 2;
    var y1 = end.top + end.height / 2 - bagH / 2;
    // the arc: rise quickly first, then glide sideways into the cart,
    // staying inside the window the whole way
    var midX = x0 + (x1 - x0) * 0.3;
    var midY = Math.max(8, y1 + (y0 - y1) * 0.3);

    var flight = bag.animate([
      { transform: "translate(" + x0 + "px," + y0 + "px) scale(1)", opacity: 0 },
      { transform: "translate(" + x0 + "px," + (y0 - 30) + "px) scale(1.25)", opacity: 1, offset: 0.15 },
      { transform: "translate(" + midX + "px," + midY + "px) scale(1)", opacity: 1, offset: 0.55 },
      { transform: "translate(" + x1 + "px," + y1 + "px) scale(0.45)", opacity: 0.9 }
    ], { duration: 850, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "forwards" });

    // Finish exactly once: when the flight ends, or after a safety
    // timeout in case the browser pauses animations (e.g. hidden tab)
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      bag.remove();
      flashCart();
      done();
    }
    flight.onfinish = finish;
    setTimeout(finish, 1300);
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
      var message = "Added " + qty + " × " + name + " (" + sizeLabel + ") to your cart";
      var cart = headerCart();
      // If the cart icon is scrolled out of view, the flash can't be seen,
      // so the written message is shown as well.
      var cartVisible = cart && isOnScreen(cart);
      addBtn.disabled = true;
      flyToCart(addBtn, size, function () {
        updateCartCount();
        addBtn.disabled = false;
      });
      if (!cartVisible) showToast(message);
      setQty(1);
    });

    actions.appendChild(qtyBox);
    actions.appendChild(addBtn);
    card.appendChild(sizes);
    card.appendChild(actions);
    updatePrice(); // show the price for the size that starts selected (12 oz)
  }

  setupFloatingCart();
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
