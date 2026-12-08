// The line work around the hero, drawn as a warehouse floor:
// - routes: right-angled lanes like aisles and conveyors run from under the copy into the orbit around
//   the portrait, with glowing packets travelling along them;
// - orbit: rings, a dial and one arc per discipline that lights up with its zone on the portrait;
// - lens: under a fine pointer, a hidden floor plan of rack rows and brighter lanes shows around it;
// - spine: one lane leaves the orbit and draws itself down into the process stations as the page scrolls.
// Plain SVG and CSS. Paths are computed once per resize, never per frame; animations pause off screen.
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const f = n => n.toFixed(1);
const pt = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];

function arc(r, a0, a1) {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}`;
}

// A right-angled polyline with rounded corners.
function lane(p, r = 18) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [px, py] = p[i - 1], [x, y] = p[i], [nx, ny] = p[i + 1];
    const k = Math.min(r, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
    d += `L${f(x - Math.sign(x - px) * k)} ${f(y - Math.sign(y - py) * k)}Q${f(x)} ${f(y)} ${f(x + Math.sign(nx - x) * k)} ${f(y + Math.sign(ny - y) * k)}`;
  }
  const [lx, ly] = p[p.length - 1];
  return d + `L${f(lx)} ${f(ly)}`;
}

// Text boxes a lane may not cross, relative to a box at ox, oy.
function blockers(els, ox, oy) {
  const out = [];
  els.forEach(el => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    [...r.getClientRects()].forEach(b => b.width && out.push([b.left - ox - 20, b.top - oy - 14, b.right - ox + 20, b.bottom - oy + 14]));
  });
  return out;
}
const hits = (seg, boxes) => boxes.some(([l, t, r, b]) => {
  const [x1, y1, x2, y2] = seg;
  return Math.max(x1, x2) > l && Math.min(x1, x2) < r && Math.max(y1, y2) > t && Math.min(y1, y2) < b;
});
const clear = (p, boxes) => p.slice(1).every((q, i) => !hits([...p[i], ...q], boxes));

const ARCS = [["system", -160, -112], ["creative", -38, 8], ["operations", 62, 112]];
const TONES = ["sys", "cre", "ops"];

export function start(hero) {
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const fig = hero.querySelector(".hero-figure");
  const proc = hero.parentElement.querySelector(".process");

  // ---------- Orbit around the portrait ----------
  const orbit = document.createElement("div");
  orbit.className = "hero-orbit";
  orbit.setAttribute("aria-hidden", "true");
  orbit.innerHTML = `<svg ${NS} viewBox="-500 -500 1000 1000">
    <g class="ob-spin ob-slow"><circle class="ob-dial" r="345"/></g>
    <circle class="ob-ring" r="300" pathLength="1"/>
    <g class="ob-spin ob-rev"><circle class="ob-dots" r="440"/></g>
    ${ARCS.map(([id, a0, a1]) => { const [x, y] = pt(388, a1); return `<g class="ob-arc" data-id="${id}"><path class="ob-halo" d="${arc(388, a0, a1)}"/><path class="ob-line" d="${arc(388, a0, a1)}" pathLength="1"/><circle cx="${f(x)}" cy="${f(y)}" r="5"/></g>`; }).join("")}
    <g class="ob-spin ob-mid"><circle class="ob-node" cx="300" cy="0" r="4"/></g>
  </svg>`;
  (fig || hero).prepend(orbit);

  // ---------- Routes, and the lens layer that shares them ----------
  const scene = document.createElement("div");
  scene.className = "hero-scene";
  scene.setAttribute("aria-hidden", "true");
  hero.prepend(scene);
  let lens = null;
  if (fine) {
    lens = document.createElement("div");
    lens.className = "hero-lens";
    lens.setAttribute("aria-hidden", "true");
    hero.prepend(lens);
  }

  // ---------- Spine into the process steps ----------
  let spine = null;
  if (proc) {
    spine = document.createElement("div");
    spine.className = "spine";
    spine.setAttribute("aria-hidden", "true");
    proc.prepend(spine);
  }

  let W = 0, H = 0, spineBox = null;
  function layout() {
    W = hero.clientWidth; H = hero.clientHeight;
    if (!W || !H || !fig) return;
    const hr = hero.getBoundingClientRect();
    const copy = hero.querySelector(".hero-copy");
    const boxes = blockers([copy.querySelector(".kicker"), copy.querySelector("h1"), copy.querySelector(".lead"), ...copy.querySelectorAll(".hero-ctas > *")], hr.left, hr.top);
    const copyBottom = Math.max(...boxes.map(b => b[3]));
    // Orbit centre and lane radius from layout offsets, so intro transforms do not skew them.
    const ow = fig.offsetWidth * 1.5, cx = fig.offsetLeft + fig.offsetWidth / 2, cy = fig.offsetTop + fig.offsetHeight * .42;
    const R = ow * .388, Rout = ow * .44;
    const on = a => { const [x, y] = pt(R, a); return [cx + x, cy + y]; };

    const routes = [];
    const add = p => { if (p.every(([x, y]) => y > -40 && y < H + 40 && x > -40 && x < W + 40) && clear(p, boxes)) routes.push(p); };
    // From the left, under the copy: along an aisle, up a cross aisle, into the orbit.
    [[152, .25], [136, .5], [118, .78]].forEach(([a, band], i) => {
      const [px, py] = on(a);
      const y0 = Math.min(H - 16, Math.max(copyBottom + 26, copyBottom + (H - copyBottom) * band));
      for (let xa = px - 40 - i * 26; xa < px - 20; xa += 14) {
        const p = py < y0 - 4 || py > y0 + 4 ? [[-30, y0], [xa, y0], [xa, py], [px, py]] : [[-30, y0], [px, py]];
        const n = routes.length; add(p); if (routes.length > n) break;
      }
    });
    // From the floor: up from the bottom edge, a jog, into the bottom of the orbit.
    [[100, -90], [72, 120]].forEach(([a, dx]) => {
      const [px, py] = on(a); if (py > H - 30) return;
      const ym = py + (H - py) * .55;
      add([[px + dx, H + 30], [px + dx, ym], [px, ym], [px, py]]);
    });
    // Out to the right edge, when the orbit leaves room for it.
    [[-24, .3], [24, .7]].forEach(([a, k]) => {
      const [px, py] = on(a); if (px > W - 60) return;
      const xm = px + (W - px) * k, ye = py + (a < 0 ? -60 : 60);
      add([[px, py], [xm, py], [xm, ye], [W + 30, ye]]);
    });

    const ds = routes.map(p => lane(p));
    const corners = routes.flatMap(p => p.slice(1, -1));
    const ends = routes.map(p => p[0][0] < 0 || p[0][1] > H ? p[p.length - 1] : p[0]);
    scene.innerHTML = `<svg ${NS} viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      ${ds.map((d, i) => `<path class="rt" d="${d}" pathLength="1" style="--i:${i}"/>`).join("")}
      ${corners.map(([x, y]) => `<rect class="rt-node" x="${f(x - 3)}" y="${f(y - 3)}" width="6" height="6"/>`).join("")}
      ${ends.map(([x, y], i) => `<circle class="rt-end pk-${TONES[i % 3]}" cx="${f(x)}" cy="${f(y)}" r="3.5" style="--i:${i}"/>`).join("")}
      ${ds.map((d, i) => `<path class="pk-h pk-${TONES[i % 3]}" d="${d}" pathLength="1" style="--i:${i}"/><path class="pk pk-${TONES[i % 3]}" d="${d}" pathLength="1" style="--i:${i}"/>`).join("")}
    </svg>`;
    if (lens) lens.innerHTML = `<svg ${NS} viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><pattern id="racks" width="132" height="72" patternUnits="userSpaceOnUse">
        <rect x="10" y="10" width="112" height="16" rx="2"/><rect x="10" y="44" width="112" height="16" rx="2"/>
        <path d="M38 10v16M66 10v16M94 10v16M38 44v16M66 44v16M94 44v16"/></pattern></defs>
      <rect class="lens-floor" width="${W}" height="${H}" fill="url(#racks)"/>
      ${ds.map(d => `<path class="lens-rt" d="${d}"/>`).join("")}
    </svg>`;

    // Spine: from the bottom of the orbit, straight down into the line of process stations.
    if (spine) {
      const pr = proc.getBoundingClientRect(), steps = proc.querySelector(".steps"), head = proc.querySelector(".sec-head");
      if (steps && head) {
        // Offsets, not rects: the steps may still be mid-reveal (translated) when this runs.
        const sx = hr.left + cx - pr.left, sy = Math.min(hr.top + cy + Rout, hr.bottom) - pr.top;
        const sl = steps.offsetLeft, yt = steps.offsetTop + 8, xr = sl + steps.offsetWidth - 2;
        const nodes = [...steps.querySelectorAll(".step-node")].map(n => sl + n.parentElement.offsetLeft + n.offsetLeft + 8);
        const hb = blockers([head.querySelector("h2")], pr.left, pr.top);
        // Straight down into the line of stations; beside a heading that is in the way, along the right edge.
        let p = [[sx, sy], [sx, yt]];
        const near = nodes.find(x => Math.abs(x - sx) < 70); // land on a station rather than just beside one
        if (near !== undefined) p = [[sx, sy], [sx, yt - 44], [near, yt - 44], [near, yt]];
        if (!clear(p, hb) || sx > xr) p = [[sx, sy], [sx, sy + 28], [xr, sy + 28], [xr, yt]];
        const [jx] = p[p.length - 1];
        const top = Math.min(sy, 0) - 10;
        spine.style.cssText = `top:${f(top)}px;height:${f(yt - top + 10)}px`;
        spine.innerHTML = `<svg ${NS} viewBox="0 ${f(top)} ${f(pr.width)} ${f(yt - top + 10)}" preserveAspectRatio="none">
          <path class="sp" d="${lane(p, 22)}" pathLength="1"/><path class="sp-pk" d="${lane(p, 22)}" pathLength="1"/>
          <circle class="sp-end" cx="${f(jx)}" cy="${f(yt)}" r="4"/></svg>`;
        spineBox = { a: sy, b: yt };
        onScroll();
      }
    }
  }

  // ---------- Spine drawing follows the scroll ----------
  let sraf = 0;
  function onScroll() {
    if (sraf || !spine || !spineBox) return;
    sraf = requestAnimationFrame(() => {
      sraf = 0;
      const top = proc.getBoundingClientRect().top;
      const a = top + spineBox.a, b = top + spineBox.b, line = innerHeight * .78;
      const p = Math.min(1, Math.max(0, (line - a) / ((b - a) || 1)));
      spine.style.setProperty("--p", p.toFixed(3));
      spine.classList.toggle("done", p >= 1);
    });
  }
  addEventListener("scroll", onScroll, { passive: true });

  // Lanes are laid out once the intro has set the copy and portrait in place, then only when the hero resizes.
  let rt = 0, size = "";
  const ro = new ResizeObserver(() => {
    const now = hero.clientWidth + "x" + hero.clientHeight;
    if (now === size) return;
    size = now; clearTimeout(rt); rt = setTimeout(layout, 120);
  });
  const settle = setTimeout(() => { size = hero.clientWidth + "x" + hero.clientHeight; layout(); ro.observe(hero); }, document.querySelector(".intro") ? 1250 : 250);
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("lines-in")));

  // ---------- Pointer: layers lean, the lens follows ----------
  let raf = 0, x = 0, y = 0, mx = 0, my = 0;
  const move = e => {
    const r = hero.getBoundingClientRect();
    x = e.clientX / innerWidth - .5; y = e.clientY / innerHeight - .5; mx = e.clientX - r.left; my = e.clientY - r.top;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      hero.style.setProperty("--px", x.toFixed(3)); hero.style.setProperty("--py", y.toFixed(3));
      if (lens) { lens.style.setProperty("--mx", mx.toFixed(0) + "px"); lens.style.setProperty("--my", my.toFixed(0) + "px"); lens.classList.add("on"); }
    });
  };
  const leave = () => lens?.classList.remove("on");
  if (fine) { hero.addEventListener("pointermove", move, { passive: true }); hero.addEventListener("pointerleave", leave); }

  const io = new IntersectionObserver(([e]) => hero.classList.toggle("lines-off", !e.isIntersecting));
  io.observe(hero);

  return {
    dispose() {
      io.disconnect(); ro.disconnect(); clearTimeout(settle); clearTimeout(rt);
      cancelAnimationFrame(raf); cancelAnimationFrame(sraf);
      removeEventListener("scroll", onScroll);
      hero.removeEventListener("pointermove", move); hero.removeEventListener("pointerleave", leave);
      orbit.remove(); scene.remove(); lens?.remove(); spine?.remove();
    }
  };
}
