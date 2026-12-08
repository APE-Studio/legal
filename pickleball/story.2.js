/* Pickleball Score Watch story page (APE-Studio/ape-brain#126).
 * Plays one real doubles game on the court as you scroll: the rallies the
 * Watch screenshots come from, 0-0-2 → 9-4-2 (8:14) → 5-9-1 (9:35) → 11-7 (12:01), one call per
 * rally, with doubles side-out rules. Each chapter's data-call is the rally
 * count its screen shows; between chapters the court steps through the calls
 * in between. Under prefers-reduced-motion the court jumps, nothing animates. */
(function () {
  // u = we won the rally, t = they did. Same string as the store-shot game.
  var RALLIES = "uuuuttttt" + "uuuuuuut" + "tt" + "ttuuuu";
  // Game clock (seconds) at the rally counts the Watch screens show.
  var CLOCK = [[0, 0], [17, 494], [19, 575], [25, 721]];

  function play() {
    var s = { us: 0, them: 0, serving: "us", server: 2, over: false };
    var out = [copy(s)];
    for (var i = 0; i < RALLIES.length; i++) {
      var won = RALLIES[i] === "u" ? "us" : "them";
      if (won === s.serving) {
        s[won] += 1;
        if (s[won] >= 11 && s[won] - s[other(won)] >= 2) s.over = true;
      } else if (s.server === 1) {
        s.server = 2;
      } else {
        s.serving = other(s.serving);
        s.server = 1;
      }
      out.push(copy(s));
    }
    return out;
  }
  function other(t) { return t === "us" ? "them" : "us"; }
  function copy(s) { return { us: s.us, them: s.them, serving: s.serving, server: s.server, over: s.over }; }

  function clockAt(n) {
    for (var i = 1; i < CLOCK.length; i++) {
      var a = CLOCK[i - 1], b = CLOCK[i];
      if (n <= b[0]) return Math.round(a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]));
    }
    return CLOCK[CLOCK.length - 1][1];
  }
  function fmt(sec) { var m = Math.floor(sec / 60), r = sec % 60; return m + ":" + (r < 10 ? "0" : "") + r; }

  var states = play();

  function start() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement;
    var panel = document.querySelector(".court-panel");
    var steps = Array.prototype.slice.call(document.querySelectorAll(".game .step"));
    if (!panel || !steps.length) return;
    if (!reduce) root.classList.add("pb-motion");

    var callNum = panel.querySelector(".call-num");
    var callText = panel.querySelector(".call-text");
    var callSide = panel.querySelector(".call-side");
    var callClock = panel.querySelector(".call-clock");
    var halfUs = panel.querySelector(".half-us");
    var halfThem = panel.querySelector(".half-them");
    var labels = panel.querySelectorAll(".side-label");
    var ball = panel.querySelector(".ball");
    var path = panel.querySelector(".serve-path");
    var last = -1;

    function show(n) {
      if (n === last) return;
      last = n;
      var s = states[n];
      var usServe = s.serving === "us";
      var text;
      if (s.over) text = s.us + "-" + s.them;
      else text = usServe ? s.us + "-" + s.them + "-" + s.server : s.them + "-" + s.us + "-" + s.server;
      callText.textContent = text;
      callSide.textContent = s.over ? (s.us > s.them ? "We won" : "They won")
        : (usServe ? "You & Maya serve" : "Priya & Marcus serve");
      callClock.textContent = fmt(clockAt(n));
      halfUs.classList.toggle("is-serving", usServe && !s.over);
      halfThem.classList.toggle("is-serving", !usServe && !s.over);
      labels[0].classList.toggle("on-lime", !usServe && !s.over);
      labels[1].classList.toggle("on-lime", usServe && !s.over);

      // The server stands in the right court on an even score, the left on odd.
      var score = usServe ? s.us : s.them;
      var right = score % 2 === 0;
      var x, y, tx, ty;
      if (usServe) { x = right ? 150 : 50; y = 452; tx = right ? 50 : 150; ty = 75; }
      else { x = right ? 50 : 150; y = -12; tx = right ? 150 : 50; ty = 365; }
      ball.setAttribute("cx", x);
      ball.setAttribute("cy", y);
      path.setAttribute("d", "M" + x + " " + y + " L" + tx + " " + ty);
      path.style.display = s.over ? "none" : "";
      ball.style.display = s.over ? "none" : "";
      if (!reduce) {
        callNum.classList.remove("is-tick");
        void callNum.offsetWidth;
        callNum.classList.add("is-tick");
      }
    }

    // Which call belongs to this scroll position: between two chapters, step
    // through the rallies between their calls as the next one comes up.
    var marks = steps.map(function (el) { return parseInt(el.getAttribute("data-call"), 10) || 0; });
    var queued = false;
    function update() {
      queued = false;
      var vh = window.innerHeight || root.clientHeight;
      var focus = vh * 0.55;
      var n = marks[0];
      for (var i = 0; i < steps.length; i++) {
        var r = steps[i].getBoundingClientRect();
        if (r.top <= focus) {
          n = marks[i];
          var next = steps[i + 1];
          if (next && marks[i + 1] !== marks[i]) {
            // The rallies in between play as the next chapter comes up the screen:
            // 0 when its top enters at the bottom, 1 when it reaches the focus line.
            var p = (vh - next.getBoundingClientRect().top) / (vh - focus);
            if (p > 0) n = Math.round(marks[i] + (marks[i + 1] - marks[i]) * Math.min(1, p));
          }
        }
      }
      show(Math.max(0, Math.min(states.length - 1, n)));
    }
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    // Screens arrive with their chapter.
    var shots = document.querySelectorAll(".watch, .lock, .phone");
    if (reduce || !("IntersectionObserver" in window)) {
      shots.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    shots.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
