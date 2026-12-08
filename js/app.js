(() => {
  const S = window.SITE;
  const D = S.disciplines;
  const ORDER = ["system", "creative", "operations"];
  const MOTTO = { system: "Think in systems.", creative: "Create with vision.", operations: "Execute with precision." };
  const view = document.getElementById("view");
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
  const FINE = matchMedia("(hover: hover) and (pointer: fine)");
  // Weighted wheel scrolling (Lenis); off for touch, reduced motion, or if the CDN is unreachable.
  const lenis = window.Lenis && !REDUCED.matches && FINE.matches
    ? new Lenis({ lerp: 0.1, smoothWheel: true, anchors: false, autoRaf: true }) : null;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>`;
  const count = id => S.projects.filter(p => p.disciplines.includes(id)).length;
  const discNames = p => p.disciplines.map(d => `<i class="c-${d}">${esc(D[d].short)}</i>`).join(" · ");

  // ---------- The figure: one photo, three clickable zones (SVG coordinates match the 1254x1159 portrait) ----------
  // The head splits at the centre of the face (x 650); the body starts at the chin line (y 585).
  const ZONES = {
    system:     { x: 0,   y: 0,   w: 650,  h: 585, lx: 40,   ly: 70,   anchor: "start" },
    creative:   { x: 650, y: 0,   w: 604,  h: 585, lx: 1214, ly: 70,   anchor: "end" },
    operations: { x: 0,   y: 585, w: 1254, h: 574, lx: 40,   ly: 900,  anchor: "start" }
  };
  // The zone tints and lamp lights are pre-rendered images (recipe: tools/fx-recipe.js). Hover and selection
  // only fade them in and out, so the light is instant.
  function figure(active, small) {
    const src = "assets/portrait.webp?v=8";
    const zones = ORDER.map((id, i) => {
      const z = ZONES[id], d = D[id];
      return `<a href="#/${id}" class="zone zone-${id}${active === id ? " is-active" : ""}" data-zone="${id}" style="--i:${i}" aria-label="Open ${esc(d.name)} — ${esc(d.zone)}">
        <rect class="zone-hit" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/>
        <text class="zone-label" aria-hidden="true" x="${z.lx}" y="${z.ly}" text-anchor="${z.anchor}">${esc(d.name)}</text>
      </a>`;
    }).join("");
    // Selected figure: its one lamp. Home figure: all three, but only where a pointer can hover to show them.
    const lampIds = active ? [active] : (FINE.matches ? ORDER : []);
    const fx = (cls, file, i = 0) => `<img class="photo ${cls}" style="--i:${i}" src="assets/fx/${file}.webp?v=7" alt="" width="1254" height="1159" decoding="async">`;
    return `<div class="figure${small ? " figure-small" : ""}${active ? " has-active" : ""}" data-active="${active || ""}">
      <img class="photo photo-grey" src="${src}" alt="" width="1254" height="1159">
      <img class="photo photo-color" src="${src}" alt="" width="1254" height="1159">
      ${ORDER.map((id, i) => fx(`tint tint-${id}`, `tint-${id}`, i)).join("")}
      ${lampIds.map(id => fx(`lamp lamp-${id}`, `lamp-${id}`) + fx(`lamp lamp-${id} lamp-light`, `lamp-${id}-light`)).join("")}
      ${ORDER.map(id => `<div class="wash wash-${id}"></div>`).join("")}
      <svg class="hit" viewBox="0 0 1254 1159" role="group" aria-label="Portrait of ${esc(S.owner.name)}: three capability zones">${zones}</svg>
    </div>`;
  }

  // ---------- Shared pieces ----------
  // A project's picture: its own image on a mat, or a plate with its title and tools when it has none.
  function pic(p) {
    const src = p.cover || p.gallery[0];
    const strips = `<span class="strips" aria-hidden="true">${p.disciplines.map(d => `<i class="s-${d}"></i>`).join("")}</span>`;
    return src
      ? `<span class="pic mat-light"><img src="${esc(src)}" alt="" loading="lazy" decoding="async">${strips}</span>`
      : `<span class="pic plate" aria-hidden="true"><span class="plate-tools">${esc(p.tools.join(" · "))}</span><span class="plate-title">${esc(p.title)}</span>${strips}</span>`;
  }
  const meta = p => [p.status && `<b>${esc(p.status)}</b>`, p.year && esc(p.year), discNames(p)].filter(Boolean).join(" · ");
  const work = p => `<a class="work reveal" href="#/project/${esc(p.id)}">${pic(p)}
    <span class="work-text"><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="work-meta">${meta(p)}</span></span></a>`;
  const featured = () => S.featured.map(id => S.projects.find(p => p.id === id)).filter(Boolean);
  const workGrid = list => `<div class="work-grid">${list.map(work).join("")}</div>`;
  const rows = list => list.length
    ? `<ul class="rows">${list.map((p, i) => `<li style="--i:${Math.min(i, 12)}" data-q="${esc([p.title, p.description, p.tools.join(" "), p.tags.join(" ")].join(" ").toLowerCase())}">
        <a class="row c-${p.disciplines[0]}" href="#/project/${esc(p.id)}"><div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></div>
        <span class="row-d">${discNames(p)}</span><span class="row-s">${[p.status, p.year].filter(Boolean).map(esc).join(" · ")}</span>${ARROW}</a></li>`).join("")}</ul>`
    : `<p class="empty">No published project is tagged with this yet.</p>`;
  const figures = () => `<dl class="figures">${S.owner.stats.map(x => `<div><dt>${esc(x.value)}</dt><dd>${esc(x.label)}</dd></div>`).join("")}</dl>
    <p class="source">From my CV. The 45-person team, the facility, the >98% and the −20% are from my time as warehouse supervisor at Shipper, 2021–2023.</p>`;
  const crumbs = trail => `<nav class="crumbs" aria-label="Breadcrumb">${trail.map(([t, h], i) => i < trail.length - 1
    ? `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(t)}</span>`).join("")}</nav>`;
  const nameLines = () => { const w = S.owner.name.split(" "); return [w.slice(0, -1).join(" "), w.at(-1)]; };

  // ---------- Views ----------
  function home() {
    const o = S.owner, now = o.experience[0], flow = S.connections[0];
    return `
    <section class="dark"><div class="hero wrap">
      <div class="hero-copy">
        <h1 class="lines">${nameLines().map((t, i) => `<span class="line"><span data-line style="--i:${i}">${esc(t)}</span></span>`).join("")}</h1>
        <p class="hero-role" data-load style="--d:420ms"><strong>${esc(now.role)}</strong> at ${esc(now.company)}. Based in ${esc(o.location)}.</p>
        <p class="lead" data-load style="--d:500ms">I run warehouses, build the systems they run on, and design those systems so the floor team actually uses them.</p>
        <div class="hero-cta" data-load style="--d:600ms">
          <a class="btn" data-magnetic href="#/projects">See the work ${ARROW}</a>
          <a class="arrow" href="#/about"><span>Professional profile</span> ${ARROW}</a>
        </div>
        <p class="motto" data-load style="--d:720ms">${ORDER.map(id => `<span>${MOTTO[id]}</span>`).join("")}</p>
        <p class="hero-hint" data-load style="--d:780ms">Each part of the portrait opens one dimension of the work.</p>
      </div>
      <div class="hero-figure">${figure()}</div>
    </div></section>

    <section class="light sec"><div class="wrap">
      <div class="sec-head reveal"><h2>Three dimensions, one way of working</h2>
        <p>Most of my projects sit in more than one. The warehouse names the problem, the system answers it, design makes the answer usable, and the floor measures whether it worked.</p></div>
      <div class="reveal"><ul class="dims">${ORDER.map((id, i) => `<li style="--i:${i}"><a class="dim c-${id}" href="#/${id}" data-zone="${id}">
        <span class="dim-motto">${MOTTO[id]}</span>
        <span><span class="dim-name">${esc(D[id].name)}</span><span class="dim-line">${esc(D[id].line)}</span>
        <span class="dim-count">${count(id)} projects · ${D[id].groups.flatMap(g => g.items).length} capabilities</span></span>
        <span class="go">${ARROW}</span></a></li>`).join("")}</ul></div>
    </div></section>

    <section class="dark sec" id="connect"><div class="wrap">
      <div class="sec-head reveal"><h2>Where they meet</h2>
        <p>One real case, step by step: ${esc(flow.title.toLowerCase())}.</p></div>
      <div class="flow reveal" role="tablist" aria-label="${esc(flow.title)} flow">
        ${flow.steps.map((s, i) => `<button class="flow-node c-${s.d}" role="tab" id="fl-${i}" aria-controls="flow-panel" aria-selected="${i === 0}" data-i="${i}">
          <span class="flow-dot"></span><span class="flow-label">${esc(s.label)}</span><span class="flow-d">${esc(D[s.d].short)}</span>
        </button>`).join("")}
      </div>
      <div class="flow-panel reveal" id="flow-panel" role="tabpanel" aria-live="polite"></div>
    </div></section>

    <section class="light sec"><div class="wrap">
      <div class="sec-head reveal"><h2>Selected work</h2>
        <div><p>Six projects that show the three dimensions working together. The archive holds all ${S.projects.length}.</p>
        <p style="margin-top:12px"><a class="arrow" href="#/projects"><span>Complete archive</span> ${ARROW}</a></p></div></div>
      ${workGrid(featured())}
    </div></section>

    <section class="dark sec"><div class="wrap">
      <div class="sec-head reveal"><h2>Figures from the floor</h2></div>
      <div class="reveal">${figures()}</div>
    </div></section>`;
  }

  // Each workspace leads with its own kind of evidence.
  function evidence(id, mine) {
    if (id === "system") {
      const n = {};
      mine.forEach(p => p.tools.forEach(t => { n[t] = (n[t] || 0) + 1; }));
      const top = Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 18);
      return top.length ? `<section class="ws-block reveal"><h2>The stack behind the work</h2>
        <dl class="stack">${top.map(([t, k]) => `<div><dt>${esc(t)}</dt><dd>${k} project${k === 1 ? "" : "s"}</dd></div>`).join("")}</dl></section>` : "";
    }
    if (id === "creative") {
      const pics = mine.flatMap(p => p.gallery.map(src => ({ src, p })));
      return pics.length ? `<section class="ws-block reveal"><h2>From the drawing board</h2>
        <div class="drawings">${pics.map(x => `<figure><a href="#/project/${esc(x.p.id)}" class="pic mat-light"><img src="${esc(x.src)}" alt="${esc(alt(x.p, x.src))}" loading="lazy" decoding="async"></a>
        <figcaption>${esc(x.p.title)}</figcaption></figure>`).join("")}</div></section>` : "";
    }
    return `<section class="ws-block reveal"><h2>Figures from the floor</h2>${figures()}</section>`;
  }
  const alt = (p, src) => `${p.title}: ${src.split("/").pop().replace(/\.\w+$/, "").replace(/[-_]/g, " ")}`;

  function workspace(id, filter) {
    const d = D[id];
    const mine = S.projects.filter(p => p.disciplines.includes(id));
    const shown = filter ? mine.filter(p => p.tags.includes(filter)) : mine;
    const docs = mine.flatMap(p => p.docs.map(doc => ({ ...doc, p })));
    const items = d.groups.flatMap(g => g.items);
    const has = items.filter(it => mine.some(p => p.tags.includes(it)));
    const also = d.groups.map(g => ({ t: g.title, items: g.items.filter(it => !has.includes(it)) })).filter(g => g.items.length);
    const projectsBlock = `<section class="ws-block reveal" id="ws-projects" aria-labelledby="proj-h">
      <div class="row-head"><h2 id="proj-h">${filter ? esc(filter) : "The work"}</h2>
      ${filter ? `<a class="arrow" href="#/${id}"><span>All ${esc(d.short.toLowerCase())} projects</span> ${ARROW}</a>` : ""}</div>${rows(shown)}</section>`;
    const ev = evidence(id, mine);
    return `
    <section class="dark c-${id}"><div class="ws ws-${id} wrap">
      <aside class="ws-figure">${figure(id, true)}</aside>
      <div class="ws-main">
        <header class="ws-head reveal">${crumbs([["Home", "#/"], [d.name]])}
          <h1>${esc(d.name)}</h1><p class="lead">${esc(d.intro)}</p></header>
        ${id === "system" ? projectsBlock + ev : ev + projectsBlock}
        <section class="ws-block reveal" aria-labelledby="cap-h"><h2 id="cap-h">Capabilities</h2>
          <ul class="caps-with">${has.map(it => { const n = mine.filter(p => p.tags.includes(it)).length;
            return `<li><a href="#/${id}/${encodeURIComponent(it)}" aria-current="${filter === it}">${esc(it)}<sup>${n}</sup></a></li>`; }).join("")}</ul>
          ${also.length ? `<div class="caps-also"><h3>Also part of the job</h3><p>${also.flatMap(g => g.items).map(esc).join(", ")}.</p></div>` : ""}
        </section>
        ${docs.length ? `<section class="ws-block reveal" aria-labelledby="doc-h"><h2 id="doc-h">Documentation</h2>
          <ul class="docs">${docs.map(x => `<li><span class="doc-type">${esc(x.type)}</span><span>${esc(x.title)}</span><a href="#/project/${esc(x.p.id)}">${esc(x.p.title)}</a></li>`).join("")}</ul></section>` : ""}
      </div>
    </div></section>`;
  }

  function projects(filter) {
    const list = filter ? S.projects.filter(p => p.disciplines.includes(filter)) : S.projects;
    return `
    <section class="light"><div class="wrap">
      <header class="page-head reveal"><h1>Work</h1>
        <p class="lead">Projects from the warehouse floor, the code editor and the drawing board. Six are shown in depth; the archive lists every one.</p></header>
      ${filter ? "" : `<div style="padding-bottom:var(--sec)">${workGrid(featured())}</div>`}
      <section id="archive" aria-labelledby="arc-h" style="padding-bottom:var(--sec)">
        <div class="row-head"><h2 id="arc-h">Complete archive</h2></div>
        <div class="archive-controls">
          <nav class="filters" aria-label="Filter by discipline">
            <a href="#/projects" class="filter" aria-current="${!filter}">All<b>${S.projects.length}</b></a>
            ${ORDER.map(id => `<a href="#/projects/${id}" class="filter c-${id}" aria-current="${filter === id}">${esc(D[id].name)}<b>${count(id)}</b></a>`).join("")}
          </nav>
          <div class="search"><label for="q">Search the archive</label><input id="q" type="search" placeholder="Project, tool or capability" autocomplete="off"></div>
        </div>
        ${rows(list)}
        <p class="count" aria-live="polite">${list.length} project${list.length === 1 ? "" : "s"}</p>
      </section>
    </div></section>`;
  }

  function project(pid) {
    const i = S.projects.findIndex(x => x.id === pid), p = S.projects[i];
    if (!p) return notFound();
    // Only sections with real content are shown; empty fields are listed in docs/redesign/content-gaps.md.
    const secs = [["Business need", p.objectives], ["Problem", p.challenges], ["Approach", p.solutions], ["Results", p.results]]
      .filter(([, t]) => t).map(([h, t]) => `<section class="cs-sec reveal"><h2>${h}</h2><div><p>${esc(t)}</p></div></section>`);
    const [lead, ...more] = p.gallery;
    if (more.length) secs.push(`<section class="cs-sec reveal"><h2>Visual documentation</h2><div class="gallery">${more.map(src =>
      `<figure><span class="pic mat-light"><img src="${esc(src)}" alt="${esc(alt(p, src))}" loading="lazy" decoding="async"></span></figure>`).join("")}</div></section>`);
    if (p.docs.length) secs.push(`<section class="cs-sec reveal"><h2>Documents</h2><div><ul class="docs">${p.docs.map(x =>
      `<li><span class="doc-type">${esc(x.type)}</span><span>${esc(x.title)}</span></li>`).join("")}</ul></div></section>`);
    secs.push(`<section class="cs-sec reveal"><h2>Capabilities involved</h2><div><p class="tags">${p.tags.map(esc).join(" · ")}</p></div></section>`);
    const related = S.projects.filter(x => x !== p && x.disciplines[0] === p.disciplines[0]).slice(0, 3);
    const prev = S.projects[(i - 1 + S.projects.length) % S.projects.length], next = S.projects[(i + 1) % S.projects.length];
    return `
    <article>
      <header class="dark"><div class="wrap cs-head reveal">
        ${crumbs([["Home", "#/"], ["Work", "#/projects"], [p.title]])}
        <div class="cs-disc">${p.disciplines.map(d => `<a class="c-${d}" href="#/${d}">${esc(D[d].name)}</a>`).join("")}</div>
        <h1>${esc(p.title)}</h1>
        <p class="lead">${esc(p.description)}</p>
        <dl class="facts">${p.status ? `<div><dt>Status</dt><dd>${esc(p.status)}</dd></div>` : ""}
          ${p.year ? `<div><dt>Year</dt><dd>${esc(p.year)}</dd></div>` : ""}
          ${p.tools.length ? `<div><dt>Built with</dt><dd>${p.tools.map(esc).join(", ")}</dd></div>` : ""}</dl>
      </div></header>
      <div class="light">
        ${lead ? `<div class="wrap cs-pic reveal"><span class="pic mat-light"><img src="${esc(lead)}" alt="${esc(alt(p, lead))}" decoding="async"></span></div>` : ""}
        <div class="wrap" style="padding-block:clamp(40px,6vw,96px)">${secs.join("")}</div>
        ${related.length ? `<section class="wrap reveal" style="padding-bottom:clamp(64px,8vw,120px)"><div class="row-head"><h2>More in ${esc(D[p.disciplines[0]].name)}</h2></div>${rows(related)}</section>` : ""}
        <nav class="wrap" aria-label="Previous and next project"><div class="pager">
          <a href="#/project/${esc(prev.id)}"><span>Previous</span><strong>${esc(prev.title)}</strong></a>
          <a href="#/project/${esc(next.id)}"><span>Next</span><strong>${esc(next.title)}</strong></a>
        </div></nav>
      </div>
    </article>`;
  }

  function about() {
    const o = S.owner;
    return `
    <section class="dark"><div class="ws wrap">
      <aside class="ws-figure">${figure("", true)}</aside>
      <div class="ws-main">
        <header class="reveal"><h1>About</h1>
          <p class="about-role"><strong>${esc(o.name)}</strong> · ${esc(o.role)}<br>${esc(o.headline)}</p></header>
        <div class="reveal" style="margin-top:40px">
          <p class="lead">${esc(o.about[0])}</p>
          ${o.about.slice(1, -1).map(t => `<p class="about-body">${esc(t)}</p>`).join("")}
          <blockquote class="quote">${esc(o.about.at(-1))}</blockquote>
        </div>
        <section class="ws-block reveal"><h2>In numbers</h2>${figures()}</section>
      </div>
    </div></section>

    <section class="light sec"><div class="wrap">
      <div class="sec-head reveal"><h2>Career</h2><p>From warehouse admin to running the warehouse and the systems behind it.</p></div>
      <div style="position:relative"><span class="career-line" aria-hidden="true"></span><ol class="career">${o.experience.map(x => `<li class="reveal">
        <span class="when">${esc(x.period)}</span>
        <div><h3>${esc(x.role)}</h3><p class="at">${esc(x.company)}${x.place ? " · " + esc(x.place) : ""}</p>
        <ul>${x.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
      </li>`).join("")}</ol></div>
    </div></section>

    <section class="dark sec"><div class="wrap">
      <div class="sec-head reveal"><h2>Tools and systems</h2></div>
      <dl class="tools reveal">${o.skills.map(g => `<div><dt>${esc(g.title)}</dt><dd>${g.items.map(esc).join(", ")}</dd></div>`).join("")}</dl>
      <div class="misc reveal" style="margin-top:clamp(64px,8vw,112px)">
        <div><h2>Education</h2><p>${esc(o.education)}</p></div>
        <div><h2>Languages</h2>${o.languages.map(t => `<p>${esc(t)}</p>`).join("")}</div>
      </div>
      <p style="margin-top:56px"><a class="btn" data-magnetic href="#/contact">Get in touch ${ARROW}</a></p>
    </div></section>`;
  }

  function contact() {
    const o = S.owner;
    const mail = s => `mailto:${o.email}?subject=${encodeURIComponent(s)}`;
    const intents = [
      ["Hiring", "A warehouse, operations or WMS role.", "Role opportunity"],
      ["A project", "A system to build, a layout to design or an operation to put right.", "Project enquiry"],
      ["Connecting", "Comparing notes on warehousing, systems or design.", "Hello from your portfolio"]
    ];
    return `
    <section class="dark"><div class="wrap" style="padding-bottom:var(--sec)">
      <header class="contact-head reveal"><h1>Let's work on the whole problem.</h1>
        <p class="lead">Write to me about a role, a project, or just to compare notes. I read everything that comes in.</p></header>
      ${o.email ? `<ul class="intents reveal">${intents.map(([h, t, s], i) => `<li style="--i:${i}"><a class="intent" href="${esc(mail(s))}">
        <h2>${h}</h2><p>${t}</p><span class="go">${ARROW}</span></a></li>`).join("")}</ul>` : ""}
      <dl class="details reveal">
        ${o.email ? `<div><dt>Email</dt><dd><a href="mailto:${esc(o.email)}">${esc(o.email)}</a></dd></div>` : ""}
        ${o.linkedin ? `<div><dt>LinkedIn</dt><dd><a href="${esc(o.linkedin)}" rel="noopener">${esc(o.linkedin.replace(/^https?:\/\/(www\.)?/, ""))}</a></dd></div>` : ""}
        ${o.location ? `<div><dt>Based in</dt><dd>${esc(o.location)}</dd></div>` : ""}
      </dl>
    </div></section>`;
  }

  function notFound() {
    return `<section class="dark"><div class="wrap page-head" style="min-height:60vh"><h1>Page not found</h1>
      <p class="lead" style="margin-top:24px"><a class="arrow" href="#/"><span>Go to the home page</span> ${ARROW}</a></p></div></section>`;
  }

  function footer() {
    const o = S.owner;
    document.getElementById("foot").innerHTML = `<div class="wrap foot">
      <a class="foot-name" href="#/">${esc(o.name)}</a>
      <div class="foot-row">
        <p class="foot-line">One body. Two minds. Three dimensions of expertise.</p>
        <nav class="foot-links" aria-label="Footer">
          ${ORDER.map(id => `<a href="#/${id}">${esc(D[id].short)}</a>`).join("")}
          <a href="#/projects">Work</a><a href="#/about">About</a><a href="#/contact">Contact</a>
          ${o.email ? `<a href="mailto:${esc(o.email)}">Email</a>` : ""}${o.linkedin ? `<a href="${esc(o.linkedin)}" rel="noopener">LinkedIn</a>` : ""}
        </nav>
      </div>
      <p class="foot-small">© ${new Date().getFullYear()} ${esc(o.name)}</p>
    </div>`;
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

    const first = !view.dataset.ready;
    const swap = () => {
      view.innerHTML = html;
      document.body.dataset.page = key;
      delete document.body.dataset.hover;
      document.querySelectorAll("#nav a").forEach(l => l.toggleAttribute("aria-current", l.dataset.route === key || (key === "project" && l.dataset.route === "projects")));
      document.getElementById("nav").classList.remove("open");
      document.querySelector(".menu-btn").setAttribute("aria-expanded", "false");
      const target = (D[a] && b && document.getElementById("ws-projects")) || (a === "projects" && b && document.getElementById("archive")) || 0;
      if (lenis) lenis.scrollTo(target || 0, { immediate: true, offset: -90 });
      else if (target) target.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
      const h1 = view.querySelector("h1");
      document.title = key === "home" ? `${S.owner.name} — One Body. Two Minds. Three Dimensions of Expertise.` : `${h1?.textContent} — ${S.owner.name}`;
      // After a page change, move focus to the new title so keyboard and screen-reader users land on it.
      if (!first && h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
      wire();
      placeIndicator();
    };
    // First paint: the hero plays its opening. Later: views cross-fade and the portrait glides between pages.
    view.dataset.ready = 1;
    document.documentElement.classList.toggle("intro", first);
    if (first || REDUCED.matches) swap();
    else if (document.startViewTransition) document.startViewTransition(swap).ready.catch(() => {});
    else { view.classList.add("leaving"); setTimeout(() => { swap(); view.classList.remove("leaving"); }, 200); }
  }

  // One indicator slides to the current link in the bar.
  const ind = document.querySelector(".nav-ind");
  function placeIndicator() {
    const cur = document.querySelector("#nav a[aria-current]:not(.nav-cta)");
    if (!ind || !cur || !cur.offsetWidth) { if (ind) ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.width = (cur.offsetWidth - 24) + "px";
    ind.style.transform = `translateX(${cur.offsetLeft + 12}px)`;
    ind.style.background = D[cur.dataset.route] ? `var(--${cur.dataset.route})` : "var(--ink-l)";
  }

  // ---------- Behaviour after each render ----------
  function wire() {
    fitZoom();
    // Hovering a zone, or the row that describes it, lights both.
    view.querySelectorAll("[data-zone]").forEach(el => {
      const on = () => document.body.dataset.hover = el.dataset.zone;
      const off = () => delete document.body.dataset.hover;
      el.addEventListener("mouseenter", on); el.addEventListener("focus", on);
      el.addEventListener("mouseleave", off); el.addEventListener("blur", off);
    });

    // Connection flow (tabs).
    const panel = view.querySelector(".flow-panel");
    if (panel) {
      const steps = S.connections[0].steps, nodes = [...view.querySelectorAll(".flow-node")];
      const pick = i => {
        nodes.forEach((n, j) => { n.setAttribute("aria-selected", j === i); n.tabIndex = j === i ? 0 : -1; n.classList.toggle("passed", j < i); });
        const s = steps[i];
        panel.className = `flow-panel is-in c-${s.d}`;
        panel.setAttribute("aria-labelledby", `fl-${i}`);
        panel.innerHTML = `<h3>${esc(s.label)}</h3><p>${esc(s.text)}</p>
          ${i < steps.length - 1 ? `<button class="btn" data-next="${i + 1}">Next: ${esc(steps[i + 1].label)}</button>` : `<a class="btn" href="#/projects">See the work ${ARROW}</a>`}`;
        panel.querySelector("[data-next]")?.addEventListener("click", () => { pick(i + 1); nodes[i + 1].focus(); });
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

    // Archive search: every word must match the project's title, description, tools or capabilities.
    const q = view.querySelector("#q");
    if (q) {
      const items = [...view.querySelectorAll("#archive .rows > li")], out = view.querySelector("#archive .count");
      q.addEventListener("input", () => {
        const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
        let n = 0;
        items.forEach(li => { const hit = words.every(w => li.dataset.q.includes(w)); li.hidden = !hit; n += hit; });
        out.textContent = `${n} project${n === 1 ? "" : "s"}${words.length ? ` for “${q.value.trim()}”` : ""}`;
      });
    }

    // Entrances: each block rises once as it enters. Content stays visible if this never runs.
    const items = view.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("in"); io.unobserve(e.target);
          setTimeout(() => e.target.classList.remove("pre"), 2400);
        }
      }), { rootMargin: "0px 0px -10% 0px", threshold: 0.04 });
      items.forEach(el => { el.classList.add("pre"); io.observe(el); });
      view.querySelectorAll(".work-grid, .drawings").forEach(g => [...g.children].forEach((c, i) => c.style.setProperty("--d", (i % 3) * 90 + "ms")));
    }
  }

  document.querySelector(".menu-btn").addEventListener("click", e => {
    const open = document.getElementById("nav").classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", open);
  });
  // Workspace portrait: how far it zooms so that head and shoulders fill the full-height frame (see .ws-figure).
  function fitZoom() {
    const f = view.querySelector(".ws-figure"), fig = f && f.querySelector(".figure");
    if (fig && fig.offsetHeight) f.style.setProperty("--zoom", Math.max(1.5, f.clientHeight * .92 / fig.offsetHeight).toFixed(3));
  }
  window.addEventListener("resize", () => { fitZoom(); placeIndicator(); });
  // Magnetic primary buttons: they lean a few pixels toward the pointer (pointer devices only).
  if (FINE.matches && !REDUCED.matches) {
    let raf = 0;
    document.addEventListener("pointermove", e => {
      const b = e.target.closest && e.target.closest("[data-magnetic]");
      if (!b) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 10}px, ${((e.clientY - r.top) / r.height - .5) * 8}px)`;
      });
    });
    document.addEventListener("pointerout", e => {
      const b = e.target.closest && e.target.closest("[data-magnetic]");
      if (b && !b.contains(e.relatedTarget)) { cancelAnimationFrame(raf); b.style.transform = ""; }
    });
  }
  footer();
  window.addEventListener("hashchange", route);
  route();
})();
