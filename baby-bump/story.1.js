/* Bump story page (APE-Studio/ape-brain#123).
 * 1. The week rail: 40 ticks that fill as the pregnancy scrolls by. Each
 *    section names its week in data-week; between two sections the number
 *    counts up with the scroll.
 * 2. Reveals chapter copy and phones as they arrive (not under
 *    prefers-reduced-motion: everything then simply shows). */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function rail() {
    var el = document.querySelector(".rail");
    if (!el) return;
    var box = el.querySelector(".rail-ticks");
    var num = el.querySelector(".rail-num");
    var ticks = [];
    for (var i = 0; i < 40; i++) {
      var t = document.createElement("i");
      box.appendChild(t);
      ticks.push(t);
    }
    var marks = Array.prototype.slice.call(document.querySelectorAll("[data-week]"));
    var dark = document.querySelector(".ch-dark");
    var hero = document.querySelector(".hero");
    var after = document.querySelector(".after");
    var last = -1, queued = false;

    function update() {
      queued = false;
      var vh = window.innerHeight || root.clientHeight;
      var mid = vh * 0.5;
      // Where each section starts, relative to the middle of the screen.
      var week = 0;
      for (var k = 0; k < marks.length; k++) {
        var top = marks[k].getBoundingClientRect().top - mid;
        var w = parseInt(marks[k].getAttribute("data-week"), 10) || 0;
        if (top <= 0) {
          week = w;
          var next = marks[k + 1];
          if (next) {
            var nTop = next.getBoundingClientRect().top - mid;
            var nW = parseInt(next.getAttribute("data-week"), 10) || w;
            var span = nTop - top;
            // Count up over the last third before the next section.
            var p = span > 0 ? (-top - span * 0.66) / (span * 0.34) : 0;
            if (p > 0) week = Math.round(w + Math.min(1, p) * (nW - w));
          }
        }
      }
      if (after && after.getBoundingClientRect().top < mid) week = 29;
      if (week !== last) {
        last = week;
        num.textContent = week;
        for (var j = 0; j < 40; j++) {
          ticks[j].className = j < week ? (j === week - 1 ? "on now" : "on") : "";
        }
      }
      if (dark) {
        var r = dark.getBoundingClientRect();
        root.classList.toggle("on-dark", r.top < 40 && r.bottom > 40);
      }
      if (hero) el.classList.toggle("is-shown", hero.getBoundingClientRect().bottom < vh * 0.5);
    }
    function onScroll() {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  function reveal() {
    var items = document.querySelectorAll(".beat, .phone");
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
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
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  }

  function start() { rail(); reveal(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
