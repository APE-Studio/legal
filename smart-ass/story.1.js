/* Smart Ass story page (APE-Studio/ape-brain#125).
 * Reveals chapter copy and phones as they arrive, spins the decade records
 * while they are on screen, and runs a scoreboard that counts to each game
 * chapter's real score (data-board-label / data-board-score on the chapter).
 * Under prefers-reduced-motion everything shows at once and the board jumps. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function showAll() {
    document.querySelectorAll(".beat, .phone, .decades").forEach(function (el) { el.classList.add("is-in"); });
  }

  function board() {
    var el = document.querySelector(".board");
    var chapters = document.querySelectorAll("[data-board-score]");
    if (!el || !chapters.length || !("IntersectionObserver" in window)) return;
    var label = el.querySelector(".board-label");
    var num = el.querySelector(".board-num");
    var shown = 0, anim = 0;
    var fmt = function (n) { return n.toLocaleString("en-US"); };

    function countTo(to) {
      cancelAnimationFrame(anim);
      if (reduce || to === shown) { shown = to; num.textContent = fmt(to); return; }
      var from = shown, t0 = performance.now(), dur = 900;
      el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur);
        p = 1 - Math.pow(1 - p, 3);
        num.textContent = fmt(Math.round(from + (to - from) * p));
        if (p < 1) anim = requestAnimationFrame(step); else shown = to;
      })(t0);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var c = e.target;
        label.textContent = c.getAttribute("data-board-label");
        countTo(parseInt(c.getAttribute("data-board-score"), 10) || 0);
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    chapters.forEach(function (c) { io.observe(c); });

    // The board is on only while the game is on screen.
    var first = chapters[0], last = chapters[chapters.length - 1];
    var queued = false;
    function vis() {
      queued = false;
      var vh = window.innerHeight;
      var on = first.getBoundingClientRect().top < vh * 0.5 && last.getBoundingClientRect().bottom > vh * 0.5;
      el.classList.toggle("is-on", on);
    }
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(vis); } }, { passive: true });
    vis();
  }

  function start() {
    board();
    if (reduce || !("IntersectionObserver" in window)) { showAll(); return; }
    root.classList.add("sa-motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          if (!e.target.classList.contains("decades")) io.unobserve(e.target);
        } else if (e.target.classList.contains("decades")) {
          e.target.classList.remove("is-in");
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    document.querySelectorAll(".beat, .phone, .decades").forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
