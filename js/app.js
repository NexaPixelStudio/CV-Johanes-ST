(() => {
  const S = window.SITE;
  const D = S.disciplines;
  const ORDER = ["system", "creative", "operations"];
  const view = document.getElementById("view");
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
  // Weighted wheel scrolling (Lenis, from the skill's motion stack); off for touch, reduced motion, or if the CDN is unreachable.
  const lenis = window.Lenis && !REDUCED.matches && matchMedia("(hover: hover) and (pointer: fine)").matches
    ? new Lenis({ lerp: 0.1, smoothWheel: true, anchors: false, autoRaf: true }) : null;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- The figure: one photo, three clickable zones (SVG coordinates match the 1254x1159 portrait) ----------
  // The head splits at the centre of the face (x 650); the body starts at the chin line (y 585).
  // No outlines: each zone is the same photo recoloured in its discipline colour, cut on those two lines.
  // Line icons for the three zone cards on Home: a chip, a pen nib, a warehouse with racking.
  const TRIO_ICON = {
    system: '<rect x="6" y="6" width="12" height="12" rx="2.2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9.5 2.5v3.5M14.5 2.5v3.5M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/>',
    creative: '<path d="M12 21.5 7.5 14 12 2.5 16.5 14z"/><path d="M12 2.5v9"/><circle cx="12" cy="13" r="1.5"/><path d="M8.5 21.5h7"/>',
    operations: '<path d="M2.5 21.5V8.5L12 3l9.5 5.5v13"/><path d="M6.5 21.5v-9h11v9M6.5 15.5h11M6.5 18.5h11"/><path d="M10 12.5v3M14 15.5v3"/>'
  };
  const ZONES = {
    system:     { x: 0,   y: 0,   w: 650,  h: 585, lx: 40,   ly: 70,   anchor: "start" },
    creative:   { x: 650, y: 0,   w: 604,  h: 585, lx: 1214, ly: 70,   anchor: "end" },
    operations: { x: 0,   y: 585, w: 1254, h: 574, lx: 40,   ly: 900,  anchor: "start" }
  };
  // The zone tints and lamp lights are pre-rendered images (recipe: tools/fx-recipe.js). Hover and selection
  // only fade them in and out, which the browser does without recomputing anything, so the light is instant.
  function figure(active, small) {
    const src = "assets/portrait.png?v=7";
    const zones = ORDER.map((id, i) => {
      const z = ZONES[id], d = D[id];
      return `<a href="#/${id}" class="zone zone-${id}${active === id ? " is-active" : ""}" data-zone="${id}" style="--i:${i}" aria-label="Open ${esc(d.name)} — ${esc(d.zone)}">
        <rect class="zone-hit" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/>
        <text class="zone-label" aria-hidden="true" x="${z.lx}" y="${z.ly}" text-anchor="${z.anchor}">${esc(d.name)}</text>
      </a>`;
    }).join("");
    // Selected figure: its one lamp. Home figure: all three, each shown while its zone is hovered.
    const lampIds = active ? [active] : ORDER;
    const fx = (cls, file, i = 0) => `<img class="photo ${cls}" style="--i:${i}" src="assets/fx/${file}.webp?v=7" alt="" width="1254" height="1159" decoding="async">`;
    return `<div class="figure${small ? " figure-small" : ""}${active ? " has-active" : ""}" data-active="${active || ""}">
      <img class="photo photo-grey" src="${src}" alt="" width="1254" height="1159">
      <img class="photo photo-color" src="${src}" alt="" width="1254" height="1159">
      ${ORDER.map((id, i) => fx(`tint tint-${id}`, `tint-${id}`, i)).join("")}
      ${lampIds.map(id => fx(`lamp lamp-${id}`, `lamp-${id}`) + fx(`lamp lamp-${id} lamp-light`, `lamp-${id}-light`)).join("")}
      ${ORDER.map(id => `<div class="wash wash-${id}"></div>`).join("")}
      ${!active && !small ? `<img class="photo photo-reveal" src="${src}" alt="" width="1254" height="1159">` : ""}
      <svg class="hit" viewBox="0 0 1254 1159" role="group" aria-label="Portrait of ${esc(S.owner.name)}: three capability zones">${zones}</svg>
    </div>`;
  }

  // ---------- Shared pieces ----------
  // Project card in the zone-card language: monogram in a metal ring, status, title, description, and the
  // disciplines as coloured tags; a hairline in the project's discipline colours runs along the top.
  function card(p) {
    const mark = p.title.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    const col = p.disciplines.map(d => `var(--c-${d})`), line = (col.length > 1 ? col : [col[0], col[0]]).join(",");
    return `<a class="pj-card pj-${p.disciplines[0]} reveal" style="--line:linear-gradient(90deg,${line})" href="#/project/${esc(p.id)}">
      <span class="pj-glow" aria-hidden="true"></span>
      <span class="pj-top"><span class="pj-mono" aria-hidden="true">${esc(mark)}</span></span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.description)}</p>
      ${p.tools && p.tools.length ? `<span class="pj-tools"><span class="pj-label">Built with</span><span>${p.tools.map(esc).join(", ")}</span></span>` : ""}
      <span class="pj-foot"><span class="pj-tags">${p.disciplines.map(d => esc(D[d].short)).join(" / ")}</span><span class="pj-go" aria-hidden="true">Open <svg viewBox="0 0 24 24"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg></span></span>
    </a>`;
  }
  // Drawn cover when a project has no image yet: the discipline colours as fields, the title set large.
  function cover(p) {
    if (p.cover) return `<span class="cover"><img src="${esc(p.cover)}" alt="" loading="lazy"></span>`;
    const bands = p.disciplines.map(d => `<i class="band-${d}"></i>`).join("");
    return `<span class="cover cover-drawn" aria-hidden="true"><span class="bands">${bands}</span><span class="cover-word">${esc(p.title)}</span></span>`;
  }
  const grid = list => list.length
    ? `<div class="cards">${list.map(card).join("")}</div>`
    : `<p class="empty">No published projects here yet.</p>`;

  // ---------- Views ----------
  // Home, five scenes: the hero, the process path, selected work, the three dimensions, and the closing call.
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>';
  const FEATURED = ["equipment-design", "we-count", "unifyra-app", "warehouse-layout", "kpi-scorecard"];
  const pad = n => String(n).padStart(2, "0");
  function shot(p) {
    const img = p.cover || p.gallery[0];
    if (img) return `<span class="shot"><img src="${esc(img)}" alt="" loading="lazy"></span>`;
    // No picture yet: a drafting plate. Grid, the project's initials in outline, its tools along the foot.
    const mono = p.title.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    return `<span class="shot shot-drawn" aria-hidden="true">${p.disciplines.map((d, i) => `<i class="orb orb-${d}" style="--i:${i}"></i>`).join("")}
      <span class="shot-mono">${esc(mono)}</span>${p.tools.length ? `<span class="shot-tools">${p.tools.slice(0, 4).map(esc).join("  ·  ")}</span>` : ""}</span>`;
  }
  function home() {
    const flow = S.connections[0];
    const works = FEATURED.map(id => S.projects.find(p => p.id === id)).filter(Boolean);
    const tagline = ["One Body.", "Two Minds.", "Three Dimensions."];
    return `
    <section class="hero">
      <div class="hero-shade" aria-hidden="true"></div>
      <div class="hero-copy wrap">
        <p class="eyebrow" data-load style="--d:200ms"><span></span>${esc(S.owner.role)}</p>
        <h1 class="lines">${tagline.map((t, i) => `<span class="line${i === 2 ? " accent" : ""}"><span data-line style="--i:${i}">${t}</span></span>`).join(" ")}</h1>
        <p class="lead" data-load style="--d:620ms">An integrated approach to technology, creative design and warehouse operations.</p>
        <a class="cta-round" href="#/projects" data-load style="--d:760ms"><span class="ring">${ARROW}</span>View my work</a>
      </div>
      <div class="hero-figure">${figure()}</div>
      <ul class="hero-index" aria-hidden="true">${ORDER.map(id => `<li class="t-${id}">${esc(D[id].short)}</li>`).join("")}</ul>
      <p class="hero-scroll" aria-hidden="true"><span></span>Scroll to explore</p>
    </section>

    <section class="process wrap" id="process">
      <header class="sec-head reveal"><p class="eyebrow"><span></span>01 — Process</p>
        <h2>From the floor <span class="accent">to a result</span></h2></header>
      <div class="path reveal" role="tablist" aria-label="${esc(flow.title)}: how one problem moves through the three disciplines">
        <svg class="path-line" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">
          <path class="path-base" d="M0 120 C 120 20, 200 20, 250 110 S 380 210, 500 110 S 630 10, 750 110 S 880 210, 1000 90"/>
          <path class="path-glow" pathLength="1" d="M0 120 C 120 20, 200 20, 250 110 S 380 210, 500 110 S 630 10, 750 110 S 880 210, 1000 90"/>
        </svg>
        ${flow.steps.map((s, i) => `<button class="pill pill-${s.d}" role="tab" id="fl-${i}" aria-controls="flow-panel" aria-selected="${i === 0}" data-i="${i}" style="--i:${i}">
          <span class="pill-card"><span class="pill-n">${pad(i + 1)}</span></span>
          <span class="pill-label">${esc(s.label)}</span><span class="pill-d">${esc(D[s.d].short)}</span>
        </button>`).join("")}
      </div>
      <div class="flow-panel reveal" id="flow-panel" role="tabpanel" aria-live="polite"></div>
    </section>

    <section class="works wrap" id="works">
      <header class="sec-head sec-split reveal"><div><p class="eyebrow"><span></span>02 — Selected work</p>
        <h2>Things I've <span class="accent">put to work</span></h2></div>
        <p>Systems, drawings and workbooks built for warehouses I ran. <a class="link" href="#/projects">All ${S.projects.length} projects</a></p></header>
      <div class="works-grid">${works.map((p, i) => `<a class="work work-${i} reveal" href="#/project/${esc(p.id)}" data-cursor="View">
        <span class="work-media">${shot(p)}<span class="work-top"><span>${pad(i + 1)}</span><span>${esc(p.year || "")}</span></span></span>
        <span class="work-meta"><span class="work-title">${esc(p.title)}</span><span class="work-cat">${p.disciplines.map(d => esc(D[d].short)).join(" / ")}</span></span>
        <span class="work-go">View project ${ARROW}</span>
      </a>`).join("")}</div>
    </section>

    <section class="dims wrap" id="dims">
      <header class="sec-head reveal"><p class="eyebrow"><span></span>03 — Three dimensions</p>
        <h2 class="dims-title">${ORDER.map((id, i) => `<span class="dt dt-${id}${i ? "" : " on"}" data-d="${id}">${esc(D[id].short)}</span>`).join('<span class="slash">/</span>')}</h2></header>
      <div class="dims-body reveal">
        <div class="dims-stage"><canvas class="constellation" aria-hidden="true"></canvas>
          <span class="stage-l">${esc(D.system.short)}</span><span class="stage-r">${S.projects.filter(p => p.disciplines.includes("system")).length} projects</span></div>
        <ol class="dims-list">${ORDER.map((id, i) => {
          const work = S.projects.filter(p => p.disciplines.includes(id)).length, caps = D[id].groups.flatMap(g => g.items).length;
          return `<li><a class="dim dim-${id}${i ? "" : " on"}" href="#/${id}" data-zone="${id}" data-d="${id}">
            <span class="dim-n">${pad(i + 1)}</span><span class="dim-text"><strong>${esc(D[id].name)}</strong><span>${esc(D[id].line)}</span></span>
            <span class="dim-count">${caps} capabilities · ${work} projects</span></a></li>`;
        }).join("")}</ol>
      </div>
    </section>

    <section class="finale wrap">
      <canvas class="sparks" aria-hidden="true"></canvas>
      <p class="eyebrow reveal"><span></span>04 — Contact</p>
      <h2 class="reveal">Let's work on <span class="accent">the whole problem.</span></h2>
      <p class="finale-lead reveal">A system to build, a space or interface to design, or an operation to run better: often all three at once.</p>
      <div class="finale-row reveal"><a class="cta-big" href="mailto:${esc(S.owner.email)}" data-cursor="Write">Let's talk <span class="ring">${ARROW}</span></a>
        <a class="finale-mail" href="mailto:${esc(S.owner.email)}">${esc(S.owner.email)}</a></div>
    </section>`;
  }

  function workspace(id, filter) {
    const d = D[id];
    const mine = S.projects.filter(p => p.disciplines.includes(id));
    const shown = filter ? mine.filter(p => p.tags.includes(filter)) : mine;
    const docs = mine.flatMap(p => p.docs.map(doc => ({ ...doc, p })));
    return `
    <section class="ws ws-${id} wrap">
      <aside class="ws-figure">${figure(id, true)}</aside>
      <div class="ws-main">
        <header class="ws-head reveal">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${esc(d.name)}</span></nav>
          <h1>${esc(d.name)}</h1>
          <p class="lead">${esc(d.intro)}</p>
        </header>

        <section class="ws-block reveal" aria-labelledby="cap-h">
          <h2 id="cap-h">Capabilities</h2>
          ${d.groups.map(g => `<div class="cap-group">
            ${d.groups.length > 1 ? `<h3>${esc(g.title)}</h3>` : ""}
            <ul class="caps">${g.items.map((it, i) => {
              const n = mine.filter(p => p.tags.includes(it)).length;
              return `<li style="--i:${i}"><a class="cap${filter === it ? " is-on" : ""}${n ? " has" : ""}" href="#/${id}/${encodeURIComponent(it)}" aria-current="${filter === it}">${esc(it)}${n ? ` <b>${n}</b>` : ""}</a></li>`;
            }).join("")}</ul></div>`).join("")}
        </section>

        <section class="ws-block reveal" id="ws-projects" aria-labelledby="proj-h">
          <div class="row-head"><h2 id="proj-h">${filter ? esc(filter) : "Projects"}</h2>
            ${filter ? `<a class="link" href="#/${id}">Show all ${esc(d.short.toLowerCase())} projects</a>` : ""}</div>
          ${grid(shown)}
        </section>

        <section class="ws-block reveal" aria-labelledby="doc-h">
          <h2 id="doc-h">Documentation</h2>
          ${docs.length ? `<ul class="docs">${docs.map(x => `<li><span class="doc-type">${esc(x.type)}</span><span>${esc(x.title)}</span><a href="#/project/${esc(x.p.id)}">${esc(x.p.title)}</a></li>`).join("")}</ul>`
            : `<p class="empty">Documentation will be added with the first case study.</p>`}
        </section>
      </div>
    </section>`;
  }

  function projects(filter) {
    const list = filter ? S.projects.filter(p => p.disciplines.includes(filter)) : S.projects;
    return `
    <section class="wrap page">
      <header class="page-head reveal"><h1>Projects</h1>
        <p class="lead">Every project across the three disciplines. Most belong to more than one.</p></header>
      <div class="filters" role="group" aria-label="Filter by discipline">
        <a href="#/projects" class="filter${!filter ? " is-on" : ""}" aria-current="${!filter}">All <b>${S.projects.length}</b></a>
        ${ORDER.map(id => `<a href="#/projects/${id}" class="filter filter-${id}${filter === id ? " is-on" : ""}" aria-current="${filter === id}">${esc(D[id].name)} <b>${S.projects.filter(p => p.disciplines.includes(id)).length}</b></a>`).join("")}
      </div>
      ${grid(list)}
    </section>`;
  }

  function project(pid) {
    const p = S.projects.find(x => x.id === pid);
    if (!p) return notFound();
    const field = (h, t) => `<div class="field reveal"><h2>${h}</h2>${t ? `<p>${esc(t)}</p>` : `<p class="empty">Not documented yet.</p>`}</div>`;
    return `
    <article class="wrap page proj">
      <header class="proj-head reveal">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span aria-hidden="true">/</span><a href="#/projects">Projects</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
        <div class="card-chips">${p.disciplines.map(d => `<a href="#/${d}" class="chip chip-${d}">${esc(D[d].name)}</a>`).join("")}</div>
        <h1>${esc(p.title)}</h1>
        <p class="lead">${esc(p.description)}</p>
        <dl class="facts">${p.status ? `<div><dt>Status</dt><dd>${esc(p.status)}</dd></div>` : ""}
          ${p.year ? `<div><dt>Year</dt><dd>${esc(p.year)}</dd></div>` : ""}
          ${p.tools.length ? `<div><dt>Tools</dt><dd>${p.tools.map(esc).join(", ")}</dd></div>` : ""}</dl>
      </header>
      <div class="proj-cover reveal">${cover(p)}</div>
      <div class="fields">
        ${field("Objectives", p.objectives)}${field("Challenges", p.challenges)}
        ${field("Solutions", p.solutions)}${field("Results", p.results)}
      </div>
      ${p.gallery.length ? `<section class="gallery reveal"><h2>Gallery</h2><div>${p.gallery.map(g => `<img src="${esc(g)}" alt="${esc(p.title)}" loading="lazy">`).join("")}</div></section>` : ""}
      ${p.docs.length ? `<section class="reveal"><h2>Documentation</h2><ul class="docs">${p.docs.map(x => `<li><span class="doc-type">${esc(x.type)}</span><span>${esc(x.title)}</span></li>`).join("")}</ul></section>` : ""}
      <p class="tags">${p.tags.map(esc).join(" · ")}</p>
    </article>`;
  }

  function about() {
    return `
    <section class="wrap page about">
      <div class="about-fig ws-figure">${figure("", true)}</div>
      <div>
        <h1>About me</h1>
        <p class="about-role"><strong>${esc(S.owner.name)}</strong> · ${esc(S.owner.role)}<br>${esc(S.owner.headline)}</p>
        ${S.owner.about.map((t, i) => `<p class="${i ? "about-body" : "lead"}">${esc(t)}</p>`).join("")}
        <dl class="about-stats">${S.owner.stats.map(x => `<div><dt>${esc(x.value)}</dt><dd>${esc(x.label)}</dd></div>`).join("")}</dl>
        <ul class="about-list">${ORDER.map(id => {
          const work = S.projects.filter(p => p.disciplines.includes(id)).length;
          return `<li class="trio-${id}"><a href="#/${id}"><span class="about-name"><strong>${esc(D[id].name)}</strong><span>${esc(D[id].line)}</span></span><span class="about-count">${work} project${work === 1 ? "" : "s"}</span><svg class="about-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg></a></li>`;
        }).join("")}</ul>
        <section class="about-sec">
          <h2>Experience</h2>
          <ol class="xp">${S.owner.experience.map(x => `<li class="reveal">
            <span class="xp-when">${esc(x.period)}</span>
            <div><h3>${esc(x.role)}</h3><p class="xp-at">${esc(x.company)}${x.place ? " · " + esc(x.place) : ""}</p>
            <ul>${x.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
          </li>`).join("")}</ol>
        </section>
        <section class="about-sec">
          <h2>Tools</h2>
          <dl class="skills">${S.owner.skills.map(g => `<div class="reveal"><dt>${esc(g.title)}</dt><dd>${g.items.map(esc).join(", ")}</dd></div>`).join("")}</dl>
        </section>
        <section class="about-sec about-misc">
          <div><h2>Education</h2><p>${esc(S.owner.education)}</p></div>
          <div><h2>Languages</h2>${S.owner.languages.map(t => `<p>${esc(t)}</p>`).join("")}</div>
        </section>
        <p class="about-cta"><a class="link" href="#/contact">Get in touch</a></p>
      </div>
    </section>`;
  }

  function contact() {
    const o = S.owner;
    const rows = [
      o.email && `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>`,
      o.phone && `<a href="tel:${esc(o.phone.replace(/\s/g, ""))}">${esc(o.phone)}</a>`,
      o.linkedin && `<a href="${esc(o.linkedin)}" rel="noopener">LinkedIn</a>`,
      o.location && `<span>${esc(o.location)}</span>`
    ].filter(Boolean);
    return `
    <section class="wrap page contact">
      <h1>Let's work on the whole problem.</h1>
      <p class="lead">A system to build, a space or interface to design, or an operation to run better: often all three at once.</p>
      ${rows.length ? `<div class="contact-rows">${rows.join("")}</div>` : `<p class="empty">Contact details are not published yet. Add them in <code>js/data.js</code> (owner.email, phone, linkedin, location).</p>`}
    </section>`;
  }

  function notFound() {
    return `<section class="wrap page"><h1>Page not found</h1><p class="lead"><a class="link" href="#/">Go to the home page</a></p></section>`;
  }

  // ---------- Router ----------
  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    const [a, b] = parts;
    let html, key = a || "home";
    if (!a) html = home();
    else if (D[a]) html = workspace(a, b);
    else if (a === "projects") html = projects(D[b] ? b : "");
    else if (a === "project") html = project(b);
    else if (a === "about") html = about();
    else if (a === "contact") html = contact();
    else html = notFound();

    const swap = () => {
      view.innerHTML = html;
      document.body.dataset.page = key;
      document.querySelectorAll("#nav a").forEach(l => l.toggleAttribute("aria-current", l.dataset.route === key || (key === "project" && l.dataset.route === "projects")));
      document.getElementById("nav").classList.remove("open");
      document.querySelector(".menu-btn").setAttribute("aria-expanded", "false");
      const target = D[a] && b ? document.getElementById("ws-projects") : 0;
      if (lenis) lenis.scrollTo(target || 0, { immediate: true, offset: -90 });
      else if (target) target.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
      document.title = (key === "home" ? `${S.owner.name} — One Body. Two Minds. Three Dimensions of Expertise.` : `${view.querySelector("h1")?.textContent} — ${S.owner.name}`);
      wire();
      window.dispatchEvent(new CustomEvent("view:render", { detail: key }));
    };
    const label = D[a] ? D[a].name : a === "project" ? (S.projects.find(p => p.id === b) || {}).title : ({ home: "Home", projects: "Projects", about: "About me", contact: "Contact" })[key];
    // First paint: the hero plays its load sequence. Later: the views cross-fade, and the portrait
    // glides between pages (same view-transition-name), e.g. from the hero into the workspace sidebar.
    const first = !view.dataset.ready;
    view.dataset.ready = 1;
    document.documentElement.classList.toggle("intro", first);
    if (first || REDUCED.matches) swap();
    else if (window.MOTION && window.MOTION.curtain) window.MOTION.curtain(label, swap);
    else if (document.startViewTransition) document.startViewTransition(swap).ready.catch(() => {}); // skipped transitions (hidden tab) still run swap
    else { view.classList.add("leaving"); setTimeout(() => { swap(); view.classList.remove("leaving"); }, 200); }
  }

  // ---------- Behaviour after each render ----------
  function wire() {
    fitZoom();
    // Hovering a zone or its description lights both.
    view.querySelectorAll("[data-zone]").forEach(el => {
      const on = () => document.body.dataset.hover = el.dataset.zone;
      const off = () => delete document.body.dataset.hover;
      el.addEventListener("mouseenter", on); el.addEventListener("focus", on);
      el.addEventListener("mouseleave", off); el.addEventListener("blur", off);
    });

    // Connection flow.
    const panel = view.querySelector(".flow-panel");
    if (panel) {
      const steps = S.connections[0].steps, nodes = [...view.querySelectorAll(".pill")];
      const pick = i => {
        nodes.forEach((n, j) => { n.setAttribute("aria-selected", j === i); n.tabIndex = j === i ? 0 : -1; n.classList.toggle("passed", j <= i); });
        view.querySelector(".path")?.style.setProperty("--step", i / (steps.length - 1));
        const s = steps[i];
        panel.className = `flow-panel is-in flow-${s.d}`;
        panel.setAttribute("aria-labelledby", `fl-${i}`);
        panel.innerHTML = `<p class="step-of">Step ${i + 1} / ${steps.length}</p><h3>${esc(s.label)} <span>${esc(D[s.d].name)}</span></h3><p>${esc(s.text)}</p>
          <div class="step-btns">${i < steps.length - 1 ? `<button class="next neu-btn" data-next="${i + 1}">Next step →</button>` : `<a class="next neu-btn" href="#/projects">See the projects →</a>`}
          <button class="next ghost" data-next="0">Replay the path</button></div>`;
        panel.querySelectorAll("[data-next]").forEach(b => b.addEventListener("click", () => { const j = +b.dataset.next; pick(j); nodes[j].focus(); }));
      };
      nodes.forEach((n, i) => {
        n.addEventListener("click", () => pick(i));
        n.addEventListener("keydown", e => {
          const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (k) { e.preventDefault(); const j = (i + k + nodes.length) % nodes.length; pick(j); nodes[j].focus(); }
        });
      });
      pick(0);
    }

    // Entrance: each block rises once as it enters. Content stays visible if this never runs.
    const items = view.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("in"); io.unobserve(e.target);
          // Once arrived, drop the entrance timing so hover and press answer at their own speed.
          setTimeout(() => e.target.classList.remove("pre"), 1800);
        }
      }), { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
      items.forEach(el => { el.classList.add("pre"); io.observe(el); });
      // A fast scroll or a jump can carry a block past the viewport without it ever intersecting: show anything already passed.
      const sweep = () => view.querySelectorAll(".reveal.pre:not(.in)").forEach(el => { if (el.getBoundingClientRect().top < innerHeight) { el.classList.add("in"); io.unobserve(el); } });
      removeEventListener("scroll", window.__sweep || sweep); window.__sweep = sweep;
      addEventListener("scroll", sweep, { passive: true });
      // Siblings arriving together are staggered in reading order (cards, trio, fields).
      view.querySelectorAll(".cards, .trio, .fields, .works-grid").forEach(g => [...g.children].forEach((c, i) => c.style.setProperty("--d", (i % 4) * 80 + "ms")));
    }
  }

  document.querySelector(".menu-btn").addEventListener("click", e => {
    const open = document.getElementById("nav").classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", open);
  });
  // Workspace portrait: how far it zooms so that head and body fill the full-height frame (see .ws-figure).
  function fitZoom() {
    const f = view.querySelector(".ws-figure"), fig = f && f.querySelector(".figure");
    if (fig && fig.offsetHeight) f.style.setProperty("--zoom", Math.max(1.5, f.clientHeight * .92 / fig.offsetHeight).toFixed(3));
  }
  window.addEventListener("resize", fitZoom);
  // Zone cards on Home: tilt toward the pointer and light the spot under it (CSS reads --mx, --my, --rx, --ry).
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !REDUCED.matches) {
    let raf = 0;
    document.addEventListener("pointermove", e => {
      const c = e.target.closest && e.target.closest(".trio-item, .pj-card, .work, .pill-card, .cta-big");
      if (!c) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        c.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg");
        c.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg");
      });
    });
    document.addEventListener("pointerout", e => {
      const c = e.target.closest && e.target.closest(".trio-item, .pj-card, .work, .pill-card, .cta-big");
      if (c && !c.contains(e.relatedTarget)) { cancelAnimationFrame(raf); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); }
    });
  }
  window.addEventListener("hashchange", route);
  route();
})();
