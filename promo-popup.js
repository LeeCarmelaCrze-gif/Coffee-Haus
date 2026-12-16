/* =========================================================
   Coffee Haus — welcome pop-up with the promo code
   Shows once per visit (first page opened), over a 50% olive
   green screen. Close with the ×, "Start shopping", Esc, or a
   click outside the message.
   ========================================================= */
(function () {
  "use strict";

  var CODE = "GODILOVECOFFEE";
  var SEEN_KEY = "coffeeHausPromoSeen";

  try {
    if (sessionStorage.getItem(SEEN_KEY)) return;
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch (e) { /* storage blocked: just show it */ }

  var overlay = document.createElement("div");
  overlay.className = "promo-popup";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "promo-popup-title");
  overlay.innerHTML =
    '<div class="promo-popup-card">' +
      '<img class="promo-popup-bg-bean" src="assets/images/green-bean.png" alt="" aria-hidden="true">' +
      '<button type="button" class="promo-popup-close" aria-label="Close">×</button>' +
      '<img class="promo-popup-bean" src="assets/images/receipt-bean.png" alt="" width="57" height="56">' +
      '<p class="promo-popup-kicker">Welcome to Coffee Haus</p>' +
      '<h2 id="promo-popup-title" class="promo-popup-title">40% off the whole store</h2>' +
      '<p class="promo-popup-text">Use this code at checkout:</p>' +
      '<button type="button" class="promo-popup-code" aria-label="Copy code ' + CODE + '">' +
        '<span>' + CODE + '</span><span class="promo-popup-copy">Copy</span>' +
      '</button>' +
      '<a class="promo-popup-shop" href="shop.html">Start shopping</a>' +
    '</div>';

  var lastFocus = document.activeElement;

  function close() {
    overlay.classList.remove("open");
    document.documentElement.classList.remove("promo-popup-lock");
    document.removeEventListener("keydown", onKey);
    setTimeout(function () { overlay.remove(); }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function onKey(e) {
    if (e.key === "Escape") close();
  }

  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) close(); // click on the green, outside the message
  });
  overlay.querySelector(".promo-popup-close").addEventListener("click", close);

  // "Start shopping": already on the shop? just close
  overlay.querySelector(".promo-popup-shop").addEventListener("click", function (e) {
    if (/shop\.html$/.test(location.pathname)) {
      e.preventDefault();
      close();
    }
  });

  var codeBtn = overlay.querySelector(".promo-popup-code");
  var copyLabel = overlay.querySelector(".promo-popup-copy");
  codeBtn.addEventListener("click", function () {
    function done() {
      copyLabel.textContent = "Copied!";
      setTimeout(function () { copyLabel.textContent = "Copy"; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(CODE).then(done, done);
    } else {
      done();
    }
  });

  function open() {
    document.body.appendChild(overlay);
    document.documentElement.classList.add("promo-popup-lock");
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(function () {
      overlay.classList.add("open");
      overlay.querySelector(".promo-popup-close").focus();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", open);
  } else {
    open();
  }
})();
