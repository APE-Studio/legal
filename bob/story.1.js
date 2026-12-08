/* Bob story page (APE-Studio/ape-brain#124).
 * Strikes each chapter's postmark as its card arrives, and turns the loop
 * dial from 20 to 30 minutes as the walk chapter scrolls past, the way the
 * dial in the app is set. Without JS, or under prefers-reduced-motion, the
 * page shows everything and the dial rests at 30. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  // Arc from (30,120) to (210,120), centre (120,120), radius 90: 20 min at the left, 60 at the right.
  function point(min, r) {
    var a = Math.PI * (1 - (min - 20) / 40);
    return [120 + r * Math.cos(a), 120 - r * Math.sin(a)];
  }

  function drawTicks(dial) {
    var g = dial.querySelector(".dial-ticks");
    if (!g || g.childNodes.length) return;
    for (var m = 20; m <= 60; m += 5) {
      var a = point(m, 104), b = point(m, m % 10 ? 109 : 114);
      var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
      l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]);
      l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
      g.appendChild(l);
    }
  }

  function setDial(dial, min) {
    var k = dial.querySelector(".dial-knob");
    var f = dial.querySelector(".dial-fill");
    var p = point(min, 90);
    k.setAttribute("cx", p[0].toFixed(1));
    k.setAttribute("cy", p[1].toFixed(1));
    f.style.strokeDasharray = ((min - 20) / 40 * 100).toFixed(1) + " 100";
  }

  function start() {
    var dial = document.querySelector(".dial");
    var target = 30;
    if (dial) {
      drawTicks(dial);
      target = parseInt(dial.querySelector(".dial-num").getAttribute("data-dial-to"), 10) || 30;
      setDial(dial, target);
    }

    if (reduce || !("IntersectionObserver" in window)) {
      document.querySelectorAll(".back").forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    root.classList.add("bb-motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0.1 });
    document.querySelectorAll(".back").forEach(function (el) { io.observe(el); });

    if (!dial) return;
    var num = dial.querySelector(".dial-num");
    var last = -1, queued = false;
    function update() {
      queued = false;
      var r = dial.getBoundingClientRect();
      var vh = window.innerHeight || root.clientHeight;
      // 20 min when the dial enters at the bottom, the target when it reaches 45% from the top.
      var p = (vh - r.top) / (vh * 0.55);
      p = Math.max(0, Math.min(1, p));
      var min = 20 + Math.round(p * (target - 20) / 5) * 5;
      if (min === last) return;
      last = min;
      num.textContent = min;
      setDial(dial, min);
    }
    function onScroll() {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
