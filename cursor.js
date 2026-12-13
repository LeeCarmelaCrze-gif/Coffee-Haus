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

/* =========================================================
   Coffee crumbs left behind along the mouse's path; they stay
   where they land (no falling) and fade out
   Drawn on one see-through canvas laid over the page, so it
   never blocks clicks. Off for touch screens and for visitors
   who turn on "reduce motion".
   ========================================================= */
(function () {
  "use strict";

  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || calm) return;

  // Roast shades: dark grounds plus lighter ones that show on brown
  var COLORS = ["#3a2a22", "#4a362b", "#6b4f3f", "#8a6a52", "#a9876a"];
  var MAX = 140;       // most crumbs on screen at once
  var LIFE = 500;      // how long a crumb lasts (ms)
  var SPACING = 7;     // px of mouse travel between sprinkles

  var canvas = document.createElement("canvas");
  canvas.className = "crumb-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  var crumbs = [];
  var running = false;
  var lastX = null, lastY = null, travelled = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeCrumb(x, y) {
    var bean = Math.random() < 0.12;
    var size = bean ? rand(3.2, 4.6) : rand(1.1, 2.8);
    // a lumpy outline so each crumb looks like a real ground
    var points = [];
    var n = 5 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      points.push([Math.cos(a) * size * rand(0.65, 1.15), Math.sin(a) * size * rand(0.65, 1.15)]);
    }
    return {
      // scattered a few px either side of the exact path
      x: x + rand(-3.5, 3.5),
      y: y + rand(-3.5, 3.5),
      rot: rand(0, Math.PI * 2),
      size: size,
      bean: bean,
      points: points,
      color: bean ? (Math.random() < 0.5 ? "#3a2a22" : "#5a4a42") : COLORS[Math.floor(Math.random() * COLORS.length)],
      born: performance.now()
    };
  }

  function drawCrumb(c, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    if (c.bean) {
      // tiny coffee bean: an oval with a cream crease
      ctx.beginPath();
      ctx.ellipse(0, 0, c.size * 0.72, c.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(241, 233, 212, 0.85)";
      ctx.lineWidth = Math.max(0.7, c.size * 0.2);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -c.size * 0.8);
      ctx.bezierCurveTo(c.size * 0.35, -c.size * 0.25, -c.size * 0.35, c.size * 0.25, 0, c.size * 0.8);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(c.points[0][0], c.points[0][1]);
      for (var i = 1; i < c.points.length; i++) ctx.lineTo(c.points[i][0], c.points[i][1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    for (var i = crumbs.length - 1; i >= 0; i--) {
      var c = crumbs[i];
      var age = (now - c.born) / LIFE;
      if (age >= 1) { crumbs.splice(i, 1); continue; }
      // crumbs stay put along the trail: full strength at first, then fade out
      drawCrumb(c, age < 0.35 ? 1 : 1 - (age - 0.35) / 0.65);
    }
    if (crumbs.length) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  document.addEventListener("mousemove", function (e) {
    var x = e.clientX, y = e.clientY;
    if (lastX === null) { lastX = x; lastY = y; return; }
    var dx = x - lastX, dy = y - lastY;
    travelled += Math.sqrt(dx * dx + dy * dy);
    lastX = x; lastY = y;
    if (travelled < SPACING) return;
    travelled = 0;

    var count = Math.random() < 0.5 ? 1 : 2;
    for (var i = 0; i < count; i++) {
      if (crumbs.length >= MAX) crumbs.shift();
      // drop the crumb a little way back along the path, behind the cursor tip
      var back = Math.random() * 6;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      crumbs.push(makeCrumb(x - (dx / len) * back, y - (dy / len) * back));
    }
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }, { passive: true });

  document.addEventListener("mouseleave", function () { lastX = null; });
})();
