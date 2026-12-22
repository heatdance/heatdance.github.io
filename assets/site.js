(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var each = function (sel, fn, root) { [].slice.call((root || document).querySelectorAll(sel)).forEach(fn); };

  /* stagger: children of one parent reveal one after another */
  each(".rv", function (el) {
    var sib = [].slice.call(el.parentNode.children).filter(function (c) { return c.classList.contains("rv"); });
    el.style.setProperty("--i", sib.indexOf(el));
  });

  function countUp(el) {
    var end = +el.dataset.count, t0 = null, dur = 1100;
    function tick(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(end * e).toLocaleString("en-US");
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  var seen = function (el) {
    el.classList.add("in");
    if (!reduce) each("[data-count]", countUp, el);
    if (el.matches("[data-count]") && !reduce) countUp(el);
    if (el._play) el._play();
  };
  if (!("IntersectionObserver" in window)) each(".rv, .bar, [data-levels], [data-loop]", seen);
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); seen(e.target); } });
    }, { threshold: 0.2 });
    setTimeout(function () { each(".rv, .bar, [data-levels], [data-loop]", function (el) { io.observe(el); }); }, 0);
  }

  /* ---------- levels: the same process by hand, with a code factory, with the QA factory ---------- */
  each("[data-levels]", function (root) {
    var steps = [].slice.call(root.querySelectorAll(".st")), tabs = [].slice.call(root.querySelectorAll(".tabs button"));
    var h3 = root.querySelector(".now h3"), p = root.querySelector(".now p"), box = root.querySelector(".txtbox"), btn = root.querySelector(".replay");
    var cap = [].slice.call(root.querySelectorAll("template")).map(function (t) { return t.content; });
    var timer = null, level = 0;
    function say(title, text) {
      h3.textContent = title; p.textContent = text;
      box.classList.remove("txt"); void box.offsetWidth; box.classList.add("txt");
    }
    function setLevel(l, k) {
      level = l;
      root.classList.remove("l1", "l2", "l3"); root.classList.add("l" + l);
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === l - 1 ? "true" : "false"); });
      steps.forEach(function (s, j) {
        var kind = s.dataset.k, auto = l === 3 ? kind !== "gate" : (l === 2 && kind === "code");
        s.classList.remove("manual", "auto", "gate3", "cur", "lit");
        s.classList.add(auto ? "auto" : (l === 3 ? "gate3" : "manual"));
        if (l === 2 && kind === "code") s.classList.add("lit");
        if (j === k) s.classList.add("cur");
        s.querySelector(".who").textContent = auto ? (kind === "code" ? "Code factory" : "Agent") : (l === 3 ? "Person · gate" : "Person");
      });
      if (k >= 0) say(steps[k].querySelector(".nm").textContent, steps[k].querySelector(".d").textContent);
      else say(cap[l - 1].querySelector("h3").textContent, cap[l - 1].querySelector("p").textContent);
    }
    function stop() { clearTimeout(timer); timer = null; btn.textContent = "Play"; }
    /* frames: level 1, level 2, level 3, then every step of level 3, then back to the level 3 summary */
    function play(f) {
      btn.textContent = "Pause";
      var n = steps.length;
      if (f < 3) setLevel(f + 1, -1); else if (f < 3 + n) setLevel(3, f - 3); else { setLevel(3, -1); return stop(); }
      timer = setTimeout(function () { play(f + 1); }, f < 3 ? 4200 : 2600);
    }
    tabs.forEach(function (t, j) { t.addEventListener("click", function () { stop(); setLevel(j + 1, -1); }); });
    steps.forEach(function (s, j) { s.addEventListener("click", function () { stop(); setLevel(3, j); }); });
    btn.addEventListener("click", function () { if (timer) stop(); else play(0); });
    setLevel(3, -1); btn.textContent = "Play";
    if (!reduce && !matchMedia("(max-width: 800px)").matches) root._play = function () { play(0); };
  });

  /* ---------- the story loop: harden, build, break, done; every third story fails break once ---------- */
  each("[data-loop]", function (root) {
    var st = [].slice.call(root.querySelectorAll(".st")), note = root.parentNode.querySelector(".loopnote");
    var seq = [[2, ""], [3, ""], [4, ""], [5, "ok"]], bad = [[2, ""], [3, ""], [4, "fail"], [3, ""], [4, ""], [5, "ok"]];
    var text = { fail: "Break found a defect. The story goes back to build.", ok: "The gate script checked the evidence and closed the story." };
    var n = 0;
    function set(i, cls) {
      st.forEach(function (s, j) { s.classList.remove("cur", "fail", "ok"); s.classList.toggle("on", j < 2); });
      st[i].classList.add(cls || "cur");
      note.textContent = text[cls] || "A story moves through the code factory.";
    }
    function run(list, k) {
      if (k >= list.length) { n++; return setTimeout(function () { run(n % 3 === 1 ? bad : seq, 0); }, 500); }
      set(list[k][0], list[k][1]);
      setTimeout(function () { run(list, k + 1); }, list[k][1] ? 1700 : 1000);
    }
    if (reduce) set(5, "ok"); else root._play = function () { run(seq, 0); };
  });
})();
