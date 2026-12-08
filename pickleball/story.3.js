/* Pickleball Score Watch story page (APE-Studio/ape-brain#126).
 * One real doubles game on a drawn court, You & Maya v Priya & Marcus to 11:
 * 0-0-2 → 9-4-2 (8:14) → 5-9-1 (9:35) → 11-7 (12:01), the rallies the Watch
 * screenshots come from, with doubles side-out rules.
 *
 * Scroll moves the game on: each chapter's data-call is the rally count its
 * screen shows, and between chapters the court steps through the calls in
 * between. While you read, the court plays the next rally: a diagonal serve,
 * one bounce on each side (the two-bounce rule), dinks at the kitchen, and a
 * shot that ends the point. Tap the court and that rally counts.
 *
 * Under prefers-reduced-motion nothing plays: the court shows each chapter's
 * call with the players in place. Without JS the page shows 0-0-2. */
(function () {
  // u = we won the rally, t = they did. Same string as the store-shot game.
  var RALLIES = "uuuuttttt" + "uuuuuuut" + "tt" + "ttuuuu";
  // Game clock (seconds) at the rally counts the Watch screens show.
  var CLOCK = [[0, 0], [17, 494], [19, 575], [25, 721]];
  var NAMES = { us: "You & Maya", them: "Priya & Marcus" };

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
  function callOf(s) {
    if (s.over) return s.us + "-" + s.them;
    return s.serving === "us" ? s.us + "-" + s.them + "-" + s.server : s.them + "-" + s.us + "-" + s.server;
  }

  var states = play();

  /* ---------- Court geometry (the SVG's court group: 200 x 440, net at y 220) ---------- */
  // Distance d from the net into a team's half. We play the bottom half.
  function Y(team, d) { return team === "us" ? 220 + d : 220 - d; }
  var KEYS = ["us50", "us150", "them50", "them150"];
  // The server stands in the right court on an even score, the left on odd.
  // Our right is x 150 (we face up the court); theirs is x 50.
  function serverCol(s) {
    var even = (s.serving === "us" ? s.us : s.them) % 2 === 0;
    return s.serving === "us" ? (even ? 150 : 50) : (even ? 50 : 150);
  }
  // Where everyone stands before a serve: serving pair on the baseline,
  // receiver crosscourt on theirs, the receiver's partner up at the kitchen.
  function setup(s) {
    var P = {};
    if (s.over) {
      // Game: everyone meets at the net.
      P.us50 = [70, 238]; P.us150 = [130, 238]; P.them50 = [70, 202]; P.them150 = [130, 202];
      return { P: P, ball: null };
    }
    var S = s.serving, R = other(S), sc = serverCol(s), rc = 200 - sc;
    P[S + sc] = [sc, Y(S, 244)];
    P[S + rc] = [rc, Y(S, 244)];
    P[R + rc] = [rc, Y(R, 244)];
    P[R + sc] = [sc, Y(R, 82)];
    return { P: P, ball: [sc, Y(S, 232)], target: [rc, Y(R, 145)] };
  }

  /* ---------- One rally, as a list of shots ---------- */
  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clampX(x) { return Math.max(18, Math.min(182, x)); }

  // Each shot: the ball leaves `from` at height h0, lands at `land` (arc h1),
  // then rises to `to` where the next player meets it (h2). `moves` are where
  // the players get to during the shot.
  function buildRally(s, winner, seed) {
    var r = rng(seed);
    var S = s.serving, R = other(S), sc = serverCol(s), rc = 200 - sc;
    var loser = other(winner);
    var P = clone(setup(s).P);
    var shots = [];
    var ball = setup(s).ball, h = 20;

    // How the point ends: the winner puts one away, or the loser misses.
    var x = r();
    var end = x < 0.45 ? "winner" : x < 0.75 ? "net" : "out";
    // Serve, return, third-shot drop, then dinks. The shot that ends the point
    // has to be hit by the right team, so the dink count follows the parity.
    var dinks = 1 + Math.floor(r() * 4);
    var e = 3 + dinks;
    var endTeam = e % 2 === 0 ? S : R;
    if (endTeam !== (end === "winner" ? winner : loser)) dinks += 1;

    function contact(land, team, depth) {
      // After the bounce the ball carries on away from the net to the player.
      var dir = team === "us" ? 1 : -1;
      return [clampX(land[0] + (land[0] - ball[0]) * 0.12), land[1] + dir * depth];
    }
    function nearest(team, px) { return team + (px < 100 ? 50 : 150); }
    function stand(team, key, at) {
      var col = +key.replace(team, "");
      return [at[0] + (col < 100 ? -10 : 10), at[1] + (team === "us" ? 7 : -7)];
    }
    function add(hitTeam, land, opts) {
      var opp = other(hitTeam);
      var to = opts.to || contact(land, opp, opts.carry);
      var moves = opts.moves || {};
      if (!opts.to && !opts.noReach) {
        var k = nearest(opp, to[0]);
        moves[k] = stand(opp, k, to);
      }
      shots.push({ from: ball, h0: h, land: land, h1: opts.h1, to: to, h2: opts.h2 === undefined ? 14 : opts.h2,
        dur: opts.dur, moves: moves, ring: opts.ring !== false, end: opts.end || null });
      ball = to; h = shots[shots.length - 1].h2;
      for (var m in moves) P[m] = moves[m];
    }
    function home(team, d) {
      var m = {};
      m[team + 50] = [50, Y(team, d)];
      m[team + 150] = [150, Y(team, d)];
      return m;
    }

    // 0. Serve, diagonal into the receiver's service court. Bounce one.
    add(S, [clampX(rc + (r() - 0.5) * 40), Y(R, 120 + r() * 60)], { h1: 46, carry: 34, dur: 1050 });
    // 1. Return, deep. The serving pair waits for it to bounce: bounce two.
    //    The receiver follows the return up to the kitchen line.
    var m1 = {}; m1[R + rc] = [rc, Y(R, 82)];
    add(R, [clampX(100 + (r() - 0.5) * 90), Y(S, 150 + r() * 45)], { h1: 40, carry: 30, dur: 980, moves: m1 });
    // 2. Third-shot drop into their kitchen; the serving pair moves up.
    add(S, [clampX(30 + r() * 140), Y(R, 25 + r() * 40)], { h1: 56, carry: 16, dur: 1050, moves: home(S, 84) });
    // 3… Dinks, kitchen to kitchen.
    var team = R;
    for (var i = 0; i < dinks; i++) {
      var mv = home(team, 84);
      add(team, [clampX(ball[0] + (r() - 0.5) * 100), Y(other(team), 18 + r() * 44)], { h1: 34, carry: 14, dur: 880, moves: mv });
      team = other(team);
    }
    // The point ends.
    var opp = other(team);
    if (end === "winner") {
      // A speed-up past the pair at the kitchen. Nobody gets to it.
      var wide = r();
      var lx = wide < 0.35 ? 14 : wide < 0.7 ? 186 : 100;
      var land = [lx, Y(opp, 120 + r() * 70)];
      var beyond = [lx + (lx - ball[0]) * 0.5, Y(opp, 330)];
      var lunge = {}; var k = nearest(opp, lx);
      lunge[k] = [P[k][0] + (lx - P[k][0]) * 0.45, P[k][1]];
      add(team, land, { h1: 16, h2: 6, to: beyond, dur: 760, moves: lunge, end: "winner" });
    } else if (end === "net") {
      // The dink catches the tape and drops back.
      var nx = clampX(ball[0] + (r() - 0.5) * 70);
      add(team, [nx, Y(team, 3)], { h1: 14, h2: 0, to: [nx, Y(team, 14)], dur: 700, ring: false, end: "net" });
    } else {
      // Long or wide: they let it go.
      var side = r() < 0.5;
      var land2 = side ? [r() < 0.5 ? -16 : 216, Y(opp, 70 + r() * 90)] : [clampX(100 + (r() - 0.5) * 120), Y(opp, 236 + r() * 10)];
      var past = [land2[0] + (land2[0] - ball[0]) * 0.25, land2[1] + (opp === "us" ? 40 : -40)];
      add(team, land2, { h1: 44, h2: 8, to: past, dur: 860, end: "out" });
    }
    return shots;
  }
  function clone(P) { var o = {}; for (var k in P) o[k] = P[k].slice(); return o; }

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
    var callNote = panel.querySelector(".call-note");
    var halfUs = panel.querySelector(".half-us");
    var halfThem = panel.querySelector(".half-them");
    var labels = panel.querySelectorAll(".side-label");
    var ballEl = panel.querySelector(".ball");
    var shadow = panel.querySelector(".ball-shadow");
    var ring = panel.querySelector(".bounce-ring");
    var path = panel.querySelector(".serve-path");
    var players = {};
    Array.prototype.forEach.call(panel.querySelectorAll(".player"), function (el) {
      players[el.getAttribute("data-key")] = el;
    });
    var pos = {};
    KEYS.forEach(function (k) {
      var el = players[k];
      pos[k] = el ? [+el.getAttribute("cx"), +el.getAttribute("cy")] : [0, 0];
    });

    var cur = -1;      // the call on the court (rally count)
    var base = -1;     // the call the scroll position asks for

    function placePlayers(P) {
      KEYS.forEach(function (k) {
        pos[k] = P[k].slice();
        if (players[k]) { players[k].setAttribute("cx", P[k][0].toFixed(1)); players[k].setAttribute("cy", P[k][1].toFixed(1)); }
      });
    }
    function placeBall(p, h, alpha) {
      if (!p) { ballEl.style.display = "none"; shadow.style.display = "none"; return; }
      ballEl.style.display = ""; shadow.style.display = "";
      ballEl.setAttribute("cx", p[0].toFixed(1));
      ballEl.setAttribute("cy", (p[1] - h * 0.85).toFixed(1));
      ballEl.setAttribute("r", (7.5 + h * 0.05).toFixed(2));
      shadow.setAttribute("cx", p[0].toFixed(1));
      shadow.setAttribute("cy", p[1].toFixed(1));
      shadow.style.opacity = ((0.4 - Math.min(h / 90, 0.3)) * alpha).toFixed(2);
      ballEl.style.opacity = alpha.toFixed(2);
    }
    function idle(s) {
      var st = setup(s);
      placePlayers(st.P);
      placeBall(st.ball, 14, 1);
      if (st.ball) path.setAttribute("d", "M" + st.ball[0] + " " + st.ball[1] + " L" + st.target[0] + " " + st.target[1]);
      path.style.display = st.ball ? "" : "none";
    }

    function show(n, tick) {
      if (n === cur) return;
      cur = n;
      var s = states[n];
      var usServe = s.serving === "us";
      callText.textContent = callOf(s);
      callSide.textContent = s.over ? (s.us > s.them ? "We won" : "They won")
        : (usServe ? "You & Maya serve" : "Priya & Marcus serve");
      callClock.textContent = fmt(clockAt(n));
      halfUs.classList.toggle("is-serving", usServe && !s.over);
      halfThem.classList.toggle("is-serving", !usServe && !s.over);
      labels[0].classList.toggle("on-lime", !usServe && !s.over);
      labels[1].classList.toggle("on-lime", usServe && !s.over);
      stopRally();
      idle(s);
      if (!reduce && tick !== false) {
        callNum.classList.remove("is-tick");
        void callNum.offsetWidth;
        callNum.classList.add("is-tick");
      }
    }

    /* ---------- Rally player ---------- */
    var rally = null, raf = 0, wait = 0, noteTimer = 0, loops = 0, visible = true;

    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

    function stopRally() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; rally = null;
      clearTimeout(wait);
      ring.style.opacity = "0";
      panel.classList.remove("is-rally");
    }
    // Plays the rally after call n. `count` = the tap: the rally is scored.
    function playRally(n, count) {
      stopRally();
      if (n >= RALLIES.length || states[n].over) return;
      var s = states[n];
      var winner = RALLIES[n] === "u" ? "us" : "them";
      idle(s);
      rally = { n: n, count: count, shots: buildRally(s, winner, n * 31 + (count ? 997 : loops++ * 7) + 1),
        i: 0, t0: performance.now(), start: clone(pos), ringAt: -1, ringPos: null, done: 0 };
      panel.classList.add("is-rally");
      path.style.display = "none";
      raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      var R = rally;
      if (!R) return;
      if (R.done) return finish(now);
      var shot = R.shots[R.i];
      var u = Math.min(1, (now - R.t0) / shot.dur);
      // Players move during the flight.
      var mt = ease(Math.min(1, u * 1.15));
      KEYS.forEach(function (k) {
        var to = shot.moves[k];
        if (!to) return;
        var p = lerp(R.start[k], to, mt);
        pos[k] = p;
        if (players[k]) { players[k].setAttribute("cx", p[0].toFixed(1)); players[k].setAttribute("cy", p[1].toFixed(1)); }
      });
      // The ball: out to the bounce, then up to the next paddle.
      var split = 0.72, p, h, alpha = 1;
      if (u < split) {
        var t = u / split;
        p = lerp(shot.from, shot.land, t);
        h = shot.h0 * (1 - t) + shot.h1 * 4 * t * (1 - t);
      } else {
        var t2 = (u - split) / (1 - split);
        if (R.ringAt < 0 && shot.ring) { R.ringAt = now; R.ringPos = shot.land; }
        p = lerp(shot.land, shot.to, t2);
        h = shot.h2 * Math.sin(t2 * Math.PI / 2);
        if (shot.end) alpha = 1 - t2 * 0.8;
      }
      placeBall(p, h, alpha);
      drawRing(now);
      if (u >= 1) {
        if (shot.end) { R.done = now; ballEl.style.opacity = "0.2"; }
        else { R.i += 1; R.t0 = now; R.start = clone(pos); R.ringAt = -1; }
      }
      raf = requestAnimationFrame(frame);
    }
    function drawRing(now) {
      var R = rally;
      if (!R || R.ringAt < 0) { ring.style.opacity = "0"; return; }
      var k = (now - R.ringAt) / 520;
      if (k >= 1) { ring.style.opacity = "0"; return; }
      ring.setAttribute("cx", R.ringPos[0].toFixed(1));
      ring.setAttribute("cy", R.ringPos[1].toFixed(1));
      ring.setAttribute("r", (4 + k * 12).toFixed(1));
      ring.style.opacity = (0.9 * (1 - k)).toFixed(2);
    }
    function finish(now) {
      var R = rally;
      drawRing(now);
      var since = now - R.done;
      ballEl.style.opacity = Math.max(0, 0.2 - since / 1500).toFixed(2);
      if (since < 650) { raf = requestAnimationFrame(frame); return; }
      rally = null;
      panel.classList.remove("is-rally");
      ring.style.opacity = "0";
      if (R.count) {
        var before = states[R.n], after = states[R.n + 1];
        note(after.over ? "Game, " + after.us + "-" + after.them
          : before.serving === after.serving && after[before.serving] > before[before.serving] ? "Point, " + NAMES[before.serving]
          : after.serving === before.serving ? "Second server" : "Side-out");
        show(R.n + 1);
      } else {
        // Back to the serve, and the same rally again in a while.
        idle(states[R.n]);
      }
      schedule(R.count ? 2600 : 3200);
    }
    function note(text) {
      callNote.textContent = text;
      callNote.classList.add("is-on");
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { callNote.classList.remove("is-on"); }, 1800);
    }
    function schedule(ms) {
      clearTimeout(wait);
      if (reduce) return;
      wait = setTimeout(function () {
        if (!visible || document.hidden || rally) return;
        playRally(cur, false);
      }, ms);
    }

    // Tap: the next rally, and it counts.
    if (!reduce) {
      panel.addEventListener("click", function () {
        if (rally && rally.count) return;
        if (states[cur].over) return;
        playRally(cur, true);
      });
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
      n = Math.max(0, Math.min(states.length - 1, n));
      // A tapped rally stays on the court until the scroll asks for another call.
      if (n !== base) {
        base = n;
        show(n);
        schedule(1100);
      }
    }
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    schedule(1800); // after the page-load toss

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stopRally(); idle(states[cur]); } else schedule(1200);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (!visible) { stopRally(); idle(states[cur]); } else if (!was) schedule(900);
      }).observe(panel);
    }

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
