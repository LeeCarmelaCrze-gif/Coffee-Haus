/* =========================================================
   Coffee Haus — cart page
   Shows what was added on the shop page, lets you change
   quantities or remove items, and keeps the subtotal right.
   Needs cart.js to load first (window.CoffeeHausCart).
   ========================================================= */
(function () {
  "use strict";

  var Cart = window.CoffeeHausCart;
  var list = document.getElementById("cart-items");
  var summary = document.getElementById("cart-summary");
  var subtotalEl = document.getElementById("cart-subtotal");
  var empty = document.getElementById("cart-empty");
  var checkout = document.getElementById("checkout-button");
  if (!Cart || !list) return;

  function render() {
    var items = Cart.read();
    list.innerHTML = "";

    var isEmpty = items.length === 0;
    empty.hidden = !isEmpty;
    summary.hidden = isEmpty;
    checkout.hidden = isEmpty;

    var subtotal = 0;

    items.forEach(function (item, index) {
      subtotal += item.price * item.qty;

      var li = document.createElement("li");
      li.className = "cart-item";

      var img = document.createElement("img");
      img.className = "cart-thumb";
      img.src = item.image;
      img.alt = "";
      img.width = 49;
      img.height = 81;

      var info = document.createElement("div");
      info.className = "cart-info";
      var name = document.createElement("p");
      name.className = "cart-name";
      name.textContent = item.name;
      var meta = document.createElement("p");
      meta.className = "cart-meta";
      meta.textContent = (item.sizeLabel || "") + " · " + Cart.money(item.price) + " each";
      info.appendChild(name);
      info.appendChild(meta);

      // Round x button at the start of the row: removes the item
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "cart-remove";
      remove.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      remove.setAttribute("aria-label", "Remove " + item.name + " (" + item.sizeLabel + ") from cart");
      remove.title = "Remove from cart";
      remove.addEventListener("click", function () { changeQty(index, -item.qty); });

      var lineTotal = document.createElement("p");
      lineTotal.className = "cart-line-total";
      lineTotal.textContent = Cart.money(item.price * item.qty);

      // Quantity pill:  (-)  x1  (+)
      var pill = document.createElement("div");
      pill.className = "cart-qty";
      var minus = document.createElement("button");
      minus.type = "button";
      minus.className = "cart-qty-btn";
      minus.textContent = "-";
      minus.setAttribute("aria-label", item.qty === 1 ? "Remove " + item.name : "One fewer " + item.name);
      minus.addEventListener("click", function () { changeQty(index, -1); });
      var count = document.createElement("span");
      count.className = "cart-qty-value";
      count.textContent = "x" + item.qty;
      var plus = document.createElement("button");
      plus.type = "button";
      plus.className = "cart-qty-btn";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "One more " + item.name);
      plus.addEventListener("click", function () { changeQty(index, 1); });
      pill.appendChild(minus);
      pill.appendChild(count);
      pill.appendChild(plus);

      li.appendChild(remove);
      li.appendChild(img);
      li.appendChild(info);
      li.appendChild(lineTotal);
      li.appendChild(pill);
      list.appendChild(li);
    });

    subtotalEl.textContent = Cart.money(subtotal);
  }

  function changeQty(index, delta) {
    var items = Cart.read();
    var item = items[index];
    if (!item) return;
    item.qty = Math.min(99, item.qty + delta);
    if (item.qty <= 0) items.splice(index, 1);
    Cart.save(items);
    render();
  }

  checkout.addEventListener("click", function () {
    window.location.href = "checkout.html";
  });

  render();

  // Stay in step if the cart changes in another tab
  window.addEventListener("storage", function (e) {
    if (e.key === "coffeeHausCart") render();
  });
})();
