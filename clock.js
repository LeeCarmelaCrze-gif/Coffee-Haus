/* =========================================================
   Coffee Haus — live clock + greeting for the homepage
   Shows the visitor's own local time (from their device)
   in the 7-segment style from the Figma design, and swaps
   the greeting underneath to match the time of day.
   ========================================================= */
(function () {
  "use strict";

  var clock = document.getElementById("hero-clock");
  var greetingEl = document.getElementById("hero-greeting");
  var greetingText = document.getElementById("hero-greeting-text");
  var titleEl = document.getElementById("hero-title");

  // If a greeting image is missing, show the greeting as text instead
  if (greetingEl && titleEl) {
    greetingEl.addEventListener("error", function () {
      titleEl.classList.add("text-mode");
    });
    greetingEl.addEventListener("load", function () {
      titleEl.classList.remove("text-mode");
    });
  }
  if (!clock) return;

  /* ---------- Greeting by time of day ----------
     Morning   5:00 am – 11:59 am
     Afternoon 12:00 pm – 4:59 pm
     Evening   5:00 pm – 8:59 pm
     Night     9:00 pm – 4:59 am                      */
  var GREETINGS = {
    morning:   { text: "Good Morning",   img: "assets/images/good-morning.png" },
    afternoon: { text: "Good Afternoon", img: "assets/images/good-afternoon.png" },
    evening:   { text: "Good Evening",   img: "assets/images/good-evening.png" },
    night:     { text: "Good Night",     img: "assets/images/good-night.png" }
  };

  function partOfDay(hour) {
    if (hour >= 5 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 21) return "evening";
    return "night";
  }

  /* ---------- 7-segment digits ----------
     Geometry measured from the Figma clock (361 × 120).
     Segments:  a = top, b = top right, c = bottom right,
     d = bottom, e = bottom left, f = top left, g = middle */
  var W = 65, H = 110, T = 10, G = 1.5, H2 = H / 2;

  var SEGMENTS = {
    a: [[G, 0], [W - G, 0], [W - T - G, T], [T + G, T]],
    b: [[W, G], [W, H2 - G], [W - T, H2 - T / 2 - G], [W - T, T + G]],
    c: [[W, H2 + G], [W, H - G], [W - T, H - T - G], [W - T, H2 + T / 2 + G]],
    d: [[G, H], [T + G, H - T], [W - T - G, H - T], [W - G, H]],
    e: [[0, H2 + G], [T, H2 + T / 2 + G], [T, H - T - G], [0, H - G]],
    f: [[0, G], [T, T + G], [T, H2 - T / 2 - G], [0, H2 - G]],
    g: [[G, H2], [T + G, H2 - T / 2], [W - T - G, H2 - T / 2],
        [W - G, H2], [W - T - G, H2 + T / 2], [T + G, H2 + T / 2]]
  };

  var DIGITS = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
    "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
    " ": ""
  };

  // Left edge of each digit, and the colon squares, as in the design
  var DIGIT_X = [7, 89, 209, 291];
  var DIGIT_Y = 5;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var digitSegments = []; // digitSegments[i][segName] = <polygon>

  function build() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 361 120");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    DIGIT_X.forEach(function (x) {
      var group = document.createElementNS(SVG_NS, "g");
      group.setAttribute("transform", "translate(" + x + " " + DIGIT_Y + ")");
      var segs = {};
      Object.keys(SEGMENTS).forEach(function (name) {
        var poly = document.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", SEGMENTS[name].map(function (p) {
          return p[0] + "," + p[1];
        }).join(" "));
        poly.setAttribute("class", "seg");
        group.appendChild(poly);
        segs[name] = poly;
      });
      svg.appendChild(group);
      digitSegments.push(segs);
    });

    [23, 102].forEach(function (y) {
      var dot = document.createElementNS(SVG_NS, "rect");
      dot.setAttribute("x", 176);
      dot.setAttribute("y", y);
      dot.setAttribute("width", 12);
      dot.setAttribute("height", 12);
      dot.setAttribute("class", "colon");
      svg.appendChild(dot);
    });

    clock.innerHTML = "";
    clock.appendChild(svg);
  }

  function showDigit(index, ch) {
    var on = DIGITS[ch] || "";
    var segs = digitSegments[index];
    Object.keys(segs).forEach(function (name) {
      segs[name].classList.toggle("on", on.indexOf(name) !== -1);
    });
  }

  var lastPart = null;

  function tick() {
    var now = new Date();
    var hours24 = now.getHours();
    var hours12 = hours24 % 12 || 12;   // 12-hour clock, like "8:14"
    var minutes = now.getMinutes();

    var h = String(hours12);
    var m = (minutes < 10 ? "0" : "") + minutes;

    showDigit(0, h.length === 2 ? h[0] : " "); // blank (faint 8) before 1–9
    showDigit(1, h[h.length - 1]);
    showDigit(2, m[0]);
    showDigit(3, m[1]);

    var ampm = hours24 < 12 ? "AM" : "PM";
    clock.setAttribute("aria-label", "The time is " + hours12 + ":" + m + " " + ampm);

    var part = partOfDay(hours24);
    if (greetingEl && part !== lastPart) {
      var g = GREETINGS[part];
      if (greetingText) greetingText.textContent = g.text;
      greetingEl.alt = g.text;
      greetingEl.src = g.img;
      lastPart = part;
    }
  }

  build();
  tick();

  // Update right on each new minute, then every minute after that
  var now = new Date();
  var msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
  setTimeout(function () {
    tick();
    setInterval(tick, 60 * 1000);
  }, msToNextMinute + 50);

  // Catch up straight away when the tab comes back into view
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick();
  });
})();
