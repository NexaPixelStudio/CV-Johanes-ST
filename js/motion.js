// Motion layer on top of app.js: page curtain, custom cursor and magnetic buttons, the scroll-pinned
// manifesto, and the 3D scene behind the hero. Everything here is optional: with reduced motion, or if a
// piece fails to load, the site works exactly as app.js renders it.
(() => {
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const M = window.MOTION = {};
  if (REDUCED) return;

  // ---------- Page curtain: three discipline bands sweep up, the page swaps underneath, they leave ----------
  const curtain = document.createElement("div");
  curtain.className = "curtain";
  curtain.setAttribute("aria-hidden", "true");
  curtain.innerHTML = '<i></i><i></i><i></i><span class="curtain-label"></span>';
  document.body.append(curtain);
  const label = curtain.querySelector(".curtain-label");
  let busy = null;
  M.curtain = (text, swap) => {
    clearTimeout(busy);
    label.textContent = text || "";
    curtain.classList.remove("out");
    curtain.classList.add("on");
    busy = setTimeout(() => {
      swap();
      curtain.classList.add("out");
      busy = setTimeout(() => curtain.classList.remove("on", "out"), 900);
    }, 620);
  };

  // ---------- Cursor: a dot that follows exactly and a ring that trails; the ring grows over links ----------
  if (FINE) {
    const dot = document.createElement("div"), ring = document.createElement("div");
    dot.className = "cur-dot"; ring.className = "cur-ring";
    ring.innerHTML = "<span></span>";
    dot.setAttribute("aria-hidden", "true"); ring.setAttribute("aria-hidden", "true");
    document.body.append(dot, ring);
    document.documentElement.classList.add("has-cursor");
    const ringText = ring.firstChild;
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, seen = false;
    addEventListener("pointermove", e => {
      x = e.clientX; y = e.clientY;
      if (!seen) { seen = true; rx = x; ry = y; document.documentElement.classList.add("cur-on"); }
      const t = e.target.closest ? e.target.closest("a, button, [data-cursor]") : null;
      const word = t && (t.dataset.cursor || (t.matches(".pj-card") ? "Open" : t.matches(".trio-item") ? "Enter" : t.closest(".hit") ? "Explore" : ""));
      ring.classList.toggle("is-link", !!t);
      ring.classList.toggle("has-word", !!word);
      if (word) ringText.textContent = word;
    }, { passive: true });
    document.addEventListener("pointerleave", () => document.documentElement.classList.remove("cur-on"));
    document.addEventListener("pointerdown", () => ring.classList.add("is-down"));
    document.addEventListener("pointerup", () => ring.classList.remove("is-down"));
    (function tick() {
      rx += (x - rx) * .18; ry += (y - ry) * .18;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(tick);
    })();

    // Magnetic buttons: they lean toward the pointer, then spring back.
    document.addEventListener("pointermove", e => {
      const b = e.target.closest && e.target.closest(".neu-btn, .nav-cta, .trio-btn, .link");
      document.querySelectorAll(".is-magnet").forEach(m => { if (m !== b) { m.classList.remove("is-magnet"); m.style.transform = ""; } });
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.classList.add("is-magnet");
      b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 12}px, ${((e.clientY - r.top) / r.height - .5) * 10}px)`;
    }, { passive: true });
  }

  // ---------- After each render: scroll-pinned pieces and the hero scene ----------
  let scene = null, scrollers = [];
  const onScroll = () => scrollers.forEach(f => f());
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  addEventListener("view:render", () => {
    scene?.dispose(); scene = null;
    scrollers = [];
    const view = document.getElementById("view");

    // Manifesto: the section is tall, its text sticks, and each word lights up as the page scrolls past.
    view.querySelectorAll(".manifesto").forEach(sec => {
      const words = [...sec.querySelectorAll(".mw")];
      scrollers.push(() => {
        const r = sec.getBoundingClientRect(), run = r.height - innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / (run || 1)));
        sec.style.setProperty("--p", p.toFixed(3));
        const lit = p * (words.length + 2) - 1;
        words.forEach((w, i) => w.classList.toggle("lit", i < lit));
      });
    });
    // Process path: the glowing line draws itself as the section scrolls into view.
    view.querySelectorAll(".path").forEach(pth => {
      scrollers.push(() => {
        const r = pth.getBoundingClientRect();
        pth.style.setProperty("--draw", Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .8 + r.height * .5))).toFixed(3));
      });
    });
    // Ticker of the three mottos: slides sideways with the scroll, rows in opposite directions.
    view.querySelectorAll(".scroll-ticker").forEach(t => {
      scrollers.push(() => {
        const r = t.getBoundingClientRect();
        t.style.setProperty("--s", ((innerHeight - r.top) / (innerHeight + r.height)).toFixed(3));
      });
    });
    onScroll();

    const hero = view.querySelector(".hero");
    if (hero) {
      import("./scene.js").then(m => { if (hero.isConnected) scene = m.start(hero); }).catch(() => {});
      if (FINE) spotlight(hero);
    }
    const stage = view.querySelector(".constellation");
    if (stage) constellation(stage, view);
    const sparks = view.querySelector(".sparks");
    if (sparks) particles(sparks);
  });

  // ---------- Hero spotlight: the colour portrait shows only inside a soft circle around the pointer ----------
  function spotlight(hero) {
    const fig = hero.querySelector(".hero-figure .figure");
    if (!fig) return;
    let tx = 0, ty = 0, x = 0, y = 0, r = 0, tr = 0, raf = 0;
    const step = () => {
      x += (tx - x) * .14; y += (ty - y) * .14; r += (tr - r) * .12;
      fig.style.setProperty("--sx", x.toFixed(1) + "px");
      fig.style.setProperty("--sy", y.toFixed(1) + "px");
      fig.style.setProperty("--sr", r.toFixed(1) + "px");
      raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tr - r) > .5 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    hero.addEventListener("pointermove", e => {
      const b = fig.getBoundingClientRect();
      tx = e.clientX - b.left; ty = e.clientY - b.top;
      if (!tr) { x = tx; y = ty; }
      tr = 260; kick();
    });
    hero.addEventListener("pointerleave", () => { tr = 0; kick(); });
  }

  // ---------- Three dimensions: a constellation that rearranges into each discipline's shape ----------
  // System: a circuit grid. Creative: one drawn curve. Operations: racking, rows of bins.
  const COL = { system: "232,185,49", creative: "120,150,255", operations: "31,181,122" };
  const SHAPES = {
    system: i => { const c = i % 6, r = Math.floor(i / 6); return [.14 + c * .144 + (r % 2) * .03, .18 + r * .16]; },
    creative: i => { const t = i / 29; return [.08 + t * .84, .5 + Math.sin(t * Math.PI * 2.2) * .28 + Math.cos(t * 9) * .04]; },
    operations: i => { const c = i % 6, r = Math.floor(i / 6); return [.14 + c * .144, .16 + r * .17]; }
  };
  function constellation(cv, view) {
    const ctx = cv.getContext("2d"), N = 30, dpr = Math.min(devicePixelRatio, 2);
    const pts = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), tx: 0, ty: 0, i }));
    let cur = "system", w = 0, h = 0, mx = -1, my = -1, raf = 0, on = false;
    const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const set = d => {
      cur = d;
      pts.forEach(p => { [p.tx, p.ty] = SHAPES[d](p.i); });
      view.querySelectorAll("[data-d]").forEach(el => el.classList.toggle("on", el.dataset.d === d));
      const stage = cv.parentElement;
      stage.querySelector(".stage-l").textContent = window.SITE.disciplines[d].short;
      stage.querySelector(".stage-r").textContent = window.SITE.projects.filter(p => p.disciplines.includes(d)).length + " projects";
    };
    set("system");
    view.querySelectorAll(".dims [data-d]").forEach(el => {
      el.addEventListener("mouseenter", () => set(el.dataset.d));
      el.addEventListener("focus", () => set(el.dataset.d));
    });
    cv.parentElement.addEventListener("pointermove", e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; });
    cv.parentElement.addEventListener("pointerleave", () => { mx = my = -1; });
    const draw = () => {
      if (!cv.isConnected) return;
      raf = on ? requestAnimationFrame(draw) : 0;
      const t = performance.now() / 1000, c = COL[cur];
      ctx.clearRect(0, 0, w, h);
      const P = pts.map(p => {
        p.x += (p.tx - p.x) * .06; p.y += (p.ty - p.y) * .06;
        let x = p.x * w + Math.sin(t + p.i) * 3, y = p.y * h + Math.cos(t * .8 + p.i) * 3;
        if (mx >= 0) { const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy); if (d < 120) { x += dx / d * (120 - d) * .35; y += dy / d * (120 - d) * .35; } }
        return [x, y];
      });
      ctx.lineWidth = 1;
      for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
        const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
        if (d < w * .17) { ctx.strokeStyle = `rgba(${c},${(1 - d / (w * .17)) * .45})`; ctx.beginPath(); ctx.moveTo(...P[a]); ctx.lineTo(...P[b]); ctx.stroke(); }
      }
      P.forEach(([x, y], i) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 12);
        g.addColorStop(0, `rgba(${c},.55)`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, i % 5 ? 1.6 : 2.6, 0, 7); ctx.fill();
      });
    };
    view.querySelectorAll(".dt").forEach(el => el.addEventListener("click", () => set(el.dataset.d)));
    // Touch screens have no hover: the shapes take turns on their own.
    if (!FINE) { const ids = Object.keys(SHAPES); let k = 0; const iv = setInterval(() => cv.isConnected ? set(ids[++k % 3]) : clearInterval(iv), 3500); }
    size(); new ResizeObserver(size).observe(cv);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) draw(); }).observe(cv);
  }

  // ---------- Closing scene: slow lavender sparks rising through the dark ----------
  function particles(cv) {
    const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio, 2);
    let w = 0, h = 0, raf = 0, on = false;
    const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const P = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.6 + .4, v: Math.random() * .0006 + .0002, p: Math.random() * 6 }));
    const draw = () => {
      if (!cv.isConnected) return;
      raf = on ? requestAnimationFrame(draw) : 0;
      ctx.clearRect(0, 0, w, h);
      const t = performance.now() / 1000;
      P.forEach(p => {
        p.y -= p.v; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const a = .25 + Math.sin(t * 1.5 + p.p) * .2;
        ctx.fillStyle = `rgba(196,181,253,${a})`;
        ctx.beginPath(); ctx.arc(p.x * w + Math.sin(t * .5 + p.p) * 8, p.y * h, p.s, 0, 7); ctx.fill();
      });
    };
    size(); new ResizeObserver(size).observe(cv);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) draw(); }).observe(cv);
  }
})();
