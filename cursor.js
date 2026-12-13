/* =========================================================
   Coffee Haus — cursor flash
   The cursor is light brown; each mouse click flashes it
   olive green for a moment (see html.cursor-flash in styles.css).
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var timer;

  // Load the green cursors up front so the first flash shows instantly
  ["assets/cursors/arrow.svg?v=3", "assets/cursors/pointer.svg?v=1"].forEach(function (src) {
    var img = new Image();
    img.src = src;
  });

  document.addEventListener("mousedown", function (e) {
    if (e.button !== 0) return; // left clicks only
    clearTimeout(timer);
    root.classList.add("cursor-flash");
    timer = setTimeout(function () {
      root.classList.remove("cursor-flash");
    }, 220);
  });
})();
