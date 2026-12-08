// Animated illustrations for projects that have no picture yet. Each project gets the scene for its kind
// of work (picked from its tags), filled with its own name, discipline colour and a layout seeded by its id,
// so no two cards are the same. Scenes are SVG animated by CSS; the rack is real CSS 3D. Nothing here
// shows numbers or results: the scenes picture the kind of work, not claims about it.
// Animations run only while a card is on screen (see the observer at the bottom).
(() => {
  const TONE = { system: "var(--sys)", creative: "var(--cre)", operations: "var(--ops)" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function seeded(id) {
    let h = 2166136261;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  const has = (p, ...words) => words.some(w => (p.tags || []).some(t => t.includes(w)));

  function kind(p) {
    if (/barcode|instant/.test(p.id)) return "label";
    if (/email/.test(p.id)) return "server";
    if (/pdf/.test(p.id)) return "doc";
    if (has(p, "Logo Design")) return "brand";
    if (has(p, "Mobile Application")) return "phone";
    if (has(p, "Visual Presentation")) return "slides";
    if (has(p, "SOP", "Documentation")) return "doc";
    if (has(p, "Layout & Zoning", "Spatial Design")) return "layout";
    if (has(p, "Rack & Bin", "Stock Adjustment")) return "rack";
    if (has(p, "KPI", "Data Analytics", "Inventory Management", "ERP")) return "chart";
    if (has(p, "API Integration", "Automation")) return "flow";
    return "browser";
  }
  const short = t => { const w = t.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean); let s = w[0]; for (const x of w.slice(1)) { if ((s + " " + x).length > 13) break; s += " " + x; } return s; };
  const svg = (k, body) => `<svg class="il il-${k}" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${body}</svg>`;
  const bars = (r, x, y, w, h, n = 22) => { let o = "", cx = x; while (cx < x + w - 2) { const bw = 1 + Math.floor(r() * 3); o += `<rect x="${cx}" y="${y}" width="${bw}" height="${h}"/>`; cx += bw + 1 + Math.floor(r() * 2); } return o; };

  const SCENES = {
    // A phone scanning a carton: the list fills, a laser sweeps the screen and the barcode.
    phone: (p, r, img) => svg("phone", `
      <g class="il-box"><path class="s fk" d="M38 118l44-14 44 14-44 14z"/><path class="s fk2" d="M38 118v40l44 14v-40z"/><path class="s fk3" d="M126 118v40l-44 14v-40z"/>
        <g class="tf" transform="translate(44 134) skewY(18)">${bars(r, 0, 0, 30, 14)}</g></g>
      <path class="beam" d="M170 86L70 140l14 8z"/>
      <g class="il-float">
        <rect class="s fk" x="168" y="20" width="88" height="164" rx="14"/>
        <rect class="scr" x="175" y="32" width="74" height="140" rx="7"/>
        ${img ? `<clipPath id="sc-${esc(p.id)}"><rect x="175" y="32" width="74" height="140" rx="7"/></clipPath><image href="${esc(img)}" x="175" y="32" width="74" height="140" preserveAspectRatio="xMidYMin slice" clip-path="url(#sc-${esc(p.id)})"/>` : `
        <rect class="tf" x="175" y="32" width="74" height="22" rx="7"/><rect class="tf" x="175" y="44" width="74" height="10"/>
        <text class="tx-d" x="182" y="47">${esc(short(p.title))}</text>
        ${[0, 1, 2, 3, 4].map(i => `<g class="row" style="--i:${i}"><rect class="fk2" x="182" y="${62 + i * 21}" width="60" height="15" rx="3"/><rect class="tf" x="186" y="${67 + i * 21}" width="${12 + Math.round(r() * 24)}" height="4" rx="2"/></g>`).join("")}`}
        <rect class="laser" x="175" y="56" width="74" height="2"/>
      </g>`),
    // A browser window that builds its page: header, a hero block, cards popping in, a cursor clicking.
    browser: (p, r) => svg("browser", `
      <rect class="s fk" x="34" y="22" width="252" height="158" rx="10"/><path class="s" d="M34 42h252"/>
      <circle class="tf" cx="46" cy="32" r="3"/><circle class="fk3" cx="56" cy="32" r="3"/><circle class="fk3" cx="66" cy="32" r="3"/>
      <rect class="fk2" x="84" y="27" width="150" height="10" rx="5"/><text class="tx" x="92" y="35">${esc(p.id)}</text>
      <g class="blk" style="--i:0"><rect class="tf" x="50" y="56" width="${90 + Math.round(r() * 50)}" height="12" rx="3"/><rect class="fk3" x="50" y="74" width="120" height="5" rx="2"/><rect class="fk3" x="50" y="83" width="96" height="5" rx="2"/></g>
      <g class="blk" style="--i:1"><rect class="fk2 s" x="214" y="56" width="56" height="34" rx="4"/></g>
      ${[0, 1, 2].map(i => `<g class="blk" style="--i:${i + 2}"><rect class="fk2 s" x="${50 + i * 76}" y="104" width="68" height="62" rx="5"/><rect class="tf" x="${58 + i * 76}" y="148" width="${20 + Math.round(r() * 26)}" height="5" rx="2"/></g>`).join("")}
      <path class="cursor" d="M0 0l0 14 4-4 3 7 3-1-3-7 6 0z"/>`),
    // A monitor with a live chart: bars grow from the floor, a line draws over them, a needle sweeps.
    chart: (p, r) => {
      const hs = Array.from({ length: 7 }, () => 18 + Math.round(r() * 52));
      const line = hs.map((h, i) => `${78 + i * 24},${128 - h - 8}`).join(" ");
      return svg("chart", `
      <rect class="s fk" x="46" y="16" width="228" height="140" rx="9"/><path class="s" d="M146 156v18M120 176h52"/>
      <text class="tx" x="60" y="34">${esc(short(p.title))}</text>
      <path class="s dim" d="M66 128h196M66 104h196M66 80h196"/>
      ${hs.map((h, i) => `<rect class="bar ${i % 3 ? "fk3" : "tf"}" style="--i:${i}" x="${70 + i * 24}" y="${128 - h}" width="14" height="${h}" rx="2"/>`).join("")}
      <polyline class="ln" points="${line}" pathLength="1"/>
      <g transform="translate(240 46)"><path class="s" d="M-16 0a16 16 0 0 1 32 0"/><path class="needle" d="M0 0l0-13"/></g>`);
    },
    // A stack of documents: lines type themselves in and the checklist ticks off.
    doc: (p, r) => svg("doc", `
      <rect class="s fk3" x="118" y="30" width="120" height="150" rx="6" transform="rotate(8 178 105)"/>
      <rect class="s fk2" x="104" y="26" width="120" height="150" rx="6" transform="rotate(-5 164 101)"/>
      <g class="il-float"><rect class="s fk" x="96" y="20" width="128" height="158" rx="6"/>
        <rect class="tf" x="110" y="34" width="${60 + Math.round(r() * 30)}" height="9" rx="2"/>
        <text class="tx" x="110" y="58">${esc(short(p.title))}</text>
        ${[0, 1, 2, 3].map(i => `<g class="chk" style="--i:${i}"><rect class="s" x="110" y="${72 + i * 24}" width="11" height="11" rx="2"/><path class="tick" d="M112 ${78 + i * 24}l3 3 5-6" pathLength="1"/><rect class="typ fk3" x="128" y="${75 + i * 24}" width="${50 + Math.round(r() * 30)}" height="5" rx="2"/></g>`).join("")}
      </g>
      <path class="s clip" d="M150 14v18a6 6 0 0 0 12 0V12"/>`),
    // A warehouse from above: racks in rows, and a picker's route from the dock to one bin, walked again and again.
    layout: (p, r) => {
      const row = 1 + Math.floor(r() * 3), bin = Math.floor(r() * 4);
      const yAisle = 52 + row * 34 - 9, xBin = 96 + bin * 46 + 18;
      const pts = [[40, 168], [64, 168], [64, yAisle], [xBin, yAisle]];
      return svg("layout", `
      <rect class="s fk" x="30" y="20" width="262" height="164" rx="6"/><path class="dock" d="M30 156v24"/>
      ${[0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => `<rect class="${i === row - 1 && j === bin ? "tf hot" : "fk3 s"}" x="${96 + j * 46}" y="${34 + i * 34}" width="36" height="16" rx="2"/>`).join("")).join("")}
      <polyline class="route" points="${pts.map(q => q.join(",")).join(" ")}" pathLength="1"/>
      <circle class="walker" r="5" style="--x0:${pts[0][0]}px;--y0:${pts[0][1]}px;--x1:${pts[1][0]}px;--y1:${pts[1][1]}px;--x2:${pts[2][0]}px;--y2:${pts[2][1]}px;--x3:${pts[3][0]}px;--y3:${pts[3][1]}px"/>
      <text class="tx" x="40" y="38">${esc(short(p.title))}</text>`);
    },
    // Systems talking to each other: an app, a hub and a server, with packets running both ways.
    flow: (p, r) => svg("flow", `
      <path class="s dim" d="M96 100h64M200 100h64"/>
      <rect class="s fk" x="40" y="72" width="56" height="56" rx="10"/><rect class="fk3" x="52" y="84" width="32" height="20" rx="3"/><rect class="tf" x="52" y="110" width="20" height="5" rx="2"/>
      <g class="hub"><circle class="s fk" cx="180" cy="100" r="22"/><circle class="tf" cx="180" cy="100" r="7"/></g>
      <circle class="s ring" cx="180" cy="100" r="34"/>
      <rect class="s fk" x="264" y="68" width="22" height="64" rx="4"/>${[0, 1, 2].map(i => `<circle class="led" style="--i:${i}" cx="275" cy="${82 + i * 18}" r="2.5"/>`).join("")}
      <rect class="pkt tf" x="96" y="97" width="12" height="6" rx="2"/><rect class="pkt pkt-b fk3" x="252" y="97" width="12" height="6" rx="2"/>
      <text class="tx" x="152" y="150">${esc(short(p.title))}</text>`),
    // A mark being drawn on its construction circle, then its colours dealt out beside it.
    brand: (p, r) => svg("brand", `
      <circle class="s dim spin" cx="160" cy="92" r="58" stroke-dasharray="4 6"/>
      <g class="mark"><path class="tl-f" d="M160 50l36 62h-72z"/><circle class="tl-f" cx="160" cy="96" r="22"/><path class="tl" d="M160 50l36 62h-72z" pathLength="1"/><circle class="tl" cx="160" cy="96" r="22" pathLength="1"/><rect class="tl" x="146" y="82" width="28" height="28" rx="4" pathLength="1"/></g>
      ${["var(--sys)", "var(--cre)", "var(--ops)", "var(--lav)"].map((c, i) => `<circle class="sw" style="--i:${i};fill:${c}" cx="${124 + i * 24}" cy="172" r="8"/>`).join("")}`),
    // A presentation: slides slide past on the screen, the progress bar runs, the play mark pulses.
    slides: (p, r) => svg("slides", `
      <rect class="s fk" x="40" y="18" width="240" height="140" rx="8"/><path class="s" d="M160 158v16M130 178h60"/>
      <svg x="48" y="26" width="224" height="114" viewBox="0 0 224 114"><g class="deck">${[0, 1, 2, 3].map(i => `<g transform="translate(${i * 224} 0)"><rect class="fk2" x="10" y="8" width="204" height="98" rx="4"/><rect class="${i % 2 ? "fk3" : "tf"}" x="24" y="22" width="${70 + Math.round(r() * 60)}" height="9" rx="2"/><rect class="fk3" x="24" y="40" width="120" height="5" rx="2"/><rect class="fk3" x="24" y="50" width="96" height="5" rx="2"/><circle class="s" cx="182" cy="74" r="18"/><path class="tf" d="M177 66l14 8-14 8z"/></g>`).join("")}</g></svg>
      <rect class="fk3" x="48" y="146" width="224" height="3" rx="1.5"/><rect class="prog tf" x="48" y="146" width="224" height="3" rx="1.5"/>`),
    // A server stack with blinking lights, sending mail out along a dashed line.
    server: (p, r) => svg("server", `
      ${[0, 1, 2].map(i => `<rect class="s fk" x="70" y="${40 + i * 40}" width="110" height="32" rx="5"/><rect class="fk3" x="82" y="${52 + i * 40}" width="50" height="6" rx="2"/>${[0, 1].map(j => `<circle class="led" style="--i:${i * 2 + j}" cx="${158 + j * 10}" cy="${56 + i * 40}" r="3"/>`).join("")}`).join("")}
      <path class="s dim" d="M180 96C220 96 220 60 262 60" stroke-dasharray="3 5"/>
      <g class="mail"><rect class="s fk" x="-14" y="-10" width="28" height="20" rx="3"/><path class="s" d="M-14-8l14 10 14-10"/></g>
      <text class="tx" x="70" y="172">${esc(short(p.title))}</text>`),
    // A label printer feeding out a barcode label, stamped when it is done.
    label: (p, r) => svg("label", `
      <rect class="s fk" x="96" y="26" width="128" height="62" rx="10"/><rect class="fk3" x="112" y="76" width="96" height="6" rx="3"/><circle class="led" style="--i:0" cx="206" cy="42" r="3"/>
      <svg x="110" y="80" width="100" height="110" viewBox="0 0 100 110"><g class="feed"><rect fill="#f3f1fa" x="2" y="0" width="96" height="96" rx="4"/>
        <g fill="#14132a">${bars(r, 12, 14, 76, 34)}</g><rect fill="#14132a" x="12" y="56" width="${40 + Math.round(r() * 30)}" height="5" rx="2"/><rect fill="#8f8bab" x="12" y="66" width="44" height="4" rx="2"/>
        <circle class="stamp" cx="78" cy="78" r="10"/><path class="stamp-t" d="M73 78l4 4 7-8"/></g></svg>`),
  };

  // The rack is CSS 3D: uprights, shelves and cartons as real boxes, turning slowly; one carton moves bins.
  function cube(x, y, z, w, h, d, cls, style = "") {
    const f = (fw, fh, t, c) => `<i class="${c}" style="width:${fw}px;height:${fh}px;margin:${-fh / 2}px 0 0 ${-fw / 2}px;transform:${t}"></i>`;
    return `<b class="cb ${cls}" style="transform:translate3d(${x}px,${y}px,${z}px);${style}">${
      f(w, h, `translateZ(${d / 2}px)`, "fr") + f(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, "bk") +
      f(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, "sd") + f(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, "sd") +
      f(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, "tp") + f(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, "bt")}</b>`;
  }
  function rack(p, r) {
    const W = 168, H = 120, D = 52, lv = [-40, 0, 40], cols = [-54, 0, 54];
    let o = [[-W / 2, -1], [W / 2, -1], [-W / 2, 1], [W / 2, 1]].map(([x, s]) => cube(x, 0, s * D / 2, 4, H, 4, "rk-m")).join("");
    o += [-60, -20, 20, 60].map(y => cube(0, y, 0, W, 3, D, "rk-m")).join("");
    const bins = []; lv.forEach(y => cols.forEach(x => bins.push([x, y + 4])));
    const filled = bins.filter(() => r() > .4).slice(0, 6), from = bins[Math.floor(r() * 3)], to = bins[6 + Math.floor(r() * 3)];
    filled.filter(b => b !== from && b !== to).forEach(([x, y]) => o += cube(x, y, 0, 38, 28, 34, "rk-b"));
    o += cube(to[0], to[1], 0, 38, 28, 34, "rk-b rk-go", `--fx:${from[0]}px;--fy:${from[1]}px;--tx:${to[0]}px;--ty:${to[1]}px`);
    return `<span class="il il-rack" aria-hidden="true"><span class="rk">${o}</span><span class="rk-tag">${esc(short(p.title))}</span></span>`;
  }

  // img: a project's own screenshot, shown inside the phone for app projects.
  window.ILLUS = (p, img) => {
    const k = kind(p), r = seeded(p.id);
    const html = k === "rack" ? rack(p, r) : SCENES[k](p, r, img);
    return `<span class="ill" style="--t:${TONE[p.disciplines[0]] || "var(--lav)"}">${html}</span>`;
  };

  // Run each scene only while it is on screen.
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("on", e.isIntersecting)), { rootMargin: "80px" }) : null;
  window.ILLUS.kind = kind;
  const watch = root => root.querySelectorAll(".ill").forEach(el => io ? io.observe(el) : el.classList.add("on"));
  window.ILLUS.watch = watch; // for parts drawn after the page renders (the process panel)
  addEventListener("view:render", () => { io?.disconnect(); watch(document.getElementById("view")); });
})();
