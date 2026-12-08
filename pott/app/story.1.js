/* Pott story page (APE-Studio/ape-brain#127).
 * Keeps the kitty strip in step with the chapter on screen (amounts from the
 * section's data-pot / data-open, in cents), shows it only while a chapter is
 * on screen, and reveals chapter copy and phones as they arrive. Under
 * prefers-reduced-motion everything is shown at once and amounts change
 * without counting. Without JS the strip stays hidden (the copy says it all). */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function euro(cents) {
    return "€" + (cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function start() {
    var kitty = document.querySelector(".kitty");
    var parts = {};
    if (kitty) kitty.querySelectorAll("[data-k]").forEach(function (el) { parts[el.getAttribute("data-k")] = el; });
    var shown = { pot: null, open: null };

    function count(key, to) {
      var el = parts[key];
      var from = shown[key];
      shown[key] = to;
      if (from === null || from === to || reduce) { el.textContent = euro(to); return; }
      el.classList.remove("is-tick"); void el.offsetWidth; el.classList.add("is-tick");
      var t0 = null;
      function step(t) {
        if (shown[key] !== to) return; // a newer chapter took over
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / 600);
        p = 1 - Math.pow(1 - p, 3);
        el.textContent = euro(Math.round(from + (to - from) * p));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    function show(sec) {
      count("pot", parseInt(sec.getAttribute("data-pot"), 10));
      count("open", parseInt(sec.getAttribute("data-open"), 10));
      parts.line.textContent = sec.getAttribute("data-line") || "";
      kitty.classList.toggle("on-right", sec.classList.contains("ch-flip"));
      var delta = sec.getAttribute("data-delta") || "";
      parts.delta.textContent = delta;
      parts.delta.classList.toggle("is-plus", delta.charAt(0) === "+" && sec.id === "settled");
    }

    if (kitty && "IntersectionObserver" in window) {
      var chapters = Array.prototype.slice.call(document.querySelectorAll("[data-pot]"));
      // The chapter whose copy crosses the middle of the screen owns the strip.
      var active = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) show(e.target); });
      }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
      chapters.forEach(function (c) { active.observe(c); });
      show(chapters[0]);

      // Visible only between the first chapter and the rest of the page.
      var onStage = new Set();
      var stage = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) onStage.add(e.target); else onStage.delete(e.target); });
        kitty.classList.toggle("is-away", onStage.size === 0);
      }, { rootMargin: "-35% 0px -35% 0px", threshold: 0 });
      kitty.classList.add("is-away");
      document.querySelectorAll(".ch").forEach(function (c) { stage.observe(c); });
    }

    var reveal = document.querySelectorAll(".beat, .phone");
    if (reduce || !("IntersectionObserver" in window)) {
      reveal.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    root.classList.add("pt-motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    reveal.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
