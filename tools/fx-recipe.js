// Recipe the images in assets/fx/ were rendered from (SVG filters over assets/portrait.png, 1254x1159).
// To change a colour or the light: put this back into figure() in js/app.js, render each layer to a 1254x1159
// canvas in a browser and save it as assets/fx/<layer>.webp (tint-<id>, lamp-<id>, lamp-<id>-light).
// Hover used to run these filters live, which made the lamp appear late; the site now only fades the images.

  const ZONES = {
    system:     { x: 0,   y: 0,   w: 650,  h: 585, lx: 300,  ly: 70,   anchor: "start", rgb: [232, 185, 49] },
    creative:   { x: 650, y: 0,   w: 604,  h: 585, lx: 1000, ly: 70,   anchor: "end",   rgb: [61, 134, 255] },
    operations: { x: 0,   y: 585, w: 1254, h: 574, lx: 40,   ly: 1120, anchor: "start", rgb: [31, 181, 122] }
  };
  // Colour matrix: keep `a` of the original photo, the rest is its luminance painted in the zone colour.
  function tint([r, g, b], a = 0.3, k = 1.35) {
    const L = [0.3, 0.59, 0.11];
    return [r, g, b].map((c, i) => {
      const row = L.map(l => ((1 - a) * k * (c / 255) * l).toFixed(3));
      row[i] = (+row[i] + a).toFixed(3);
      return row.join(" ") + " 0 0";
    }).join(" ") + " 0 0 0 1 0";
  }
  let figN = 0;
  function figure(active, small) {
    const n = ++figN, src = "assets/portrait.png";
    // Feathered masks: the colours melt into each other at the face centre and the chin instead of cutting.
    // Outer sides are pushed past the photo so only the inner seams get softened.
    const pad = r => ({ x: r.x === 0 ? -200 : r.x, y: r.y === 0 ? -200 : r.y,
      w: r.w + (r.x === 0 ? 200 : 0) + (r.x + r.w >= 1254 ? 200 : 0), h: r.h + (r.y === 0 ? 200 : 0) + (r.y + r.h >= 1159 ? 200 : 0) });
    const defs = `<filter id="feather-${n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>` + ORDER.map(id => {
      const z = pad(ZONES[id]);
      return `<mask id="m-${id}-${n}" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1854" height="1759"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="#fff" filter="url(#feather-${n})"/></mask>
        <filter id="f-${id}-${n}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${tint(ZONES[id].rgb)}"/></filter>`;
    }).join("");
    const zones = ORDER.map((id, i) => {
      const z = ZONES[id], d = D[id];
      return `<a href="#/${id}" class="zone zone-${id}${active === id ? " is-active" : ""}" data-zone="${id}" style="--i:${i}" aria-label="Open ${esc(d.name)} — ${esc(d.zone)}">
        <rect class="zone-hit" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/>
        <text class="zone-label" x="${z.lx}" y="${z.ly}" text-anchor="${z.anchor}">${esc(d.name)}</text>
      </a>`;
    }).join("");
    // Selected zone = the photo's own accent light (the red light from behind on its right side) takes the zone
    // colour, plus a faint rim along the top and far edge. Every highlight keeps the photo's own texture
    // (hair strands, fabric folds), so it reads as light, not an outline. The face is never touched.
    // Selected figure: its one lamp. Home figure: all three, each shown while its zone is hovered.
    const lampIds = active ? [active] : ORDER;
    const lampFilters = id => {
      const [r, g, b] = ZONES[id].rgb.map(c => c / 255);
      // Recolour: brightness mostly from the red channel, painted in the zone colour. Its strength is how much a
      // pixel is lit by the red lamp (red above green and blue), ramped gently and blurred so lit areas fade smoothly.
      const recolor = `<filter id="rc-${id}-${n}" color-interpolation-filters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.8 -2.4 -2.4 0 -0.01" result="amt"/>
        <feGaussianBlur in="amt" stdDeviation="12" result="blur"/><feComponentTransfer in="blur" result="soft"><feFuncA type="linear" slope="1.6"/></feComponentTransfer>
        <feColorMatrix in="SourceGraphic" type="matrix" values="${[r, g, b].map(c => `${(c * .85).toFixed(3)} ${(c * .18).toFixed(3)} ${(c * .05).toFixed(3)} 0 0`).join(" ")} 0 0 0 1 0" result="col"/>
        <feComposite in="col" in2="soft" operator="in" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in"/></filter>`;
      // Rim: a soft band inside the silhouette's top and side edges, filled with the photo's own luminance in the zone colour.
      const rim = (key, off, blur, gain) => `<filter id="${key}-${id}-${n}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        ${[[off, 0], [-off, 0], [0, off]].map(([dx, dy], i) => `<feOffset in="SourceAlpha" dx="${dx}" dy="${dy}" result="o${i}"/><feComposite in="SourceAlpha" in2="o${i}" operator="out" result="e${i}"/>`).join("")}
        <feMerge result="edge"><feMergeNode in="e0"/><feMergeNode in="e1"/><feMergeNode in="e2"/></feMerge>
        <feGaussianBlur in="edge" stdDeviation="${blur}" result="soft"/><feComposite in="soft" in2="SourceAlpha" operator="in" result="band"/>
        <feColorMatrix in="SourceGraphic" type="matrix" values="${[r, g, b].map(c => { const k = (c * gain).toFixed(3); return `${(k * .3).toFixed(3)} ${(k * .59).toFixed(3)} ${(k * .11).toFixed(3)} 0 ${(c * .06).toFixed(3)}`; }).join(" ")} 0 0 0 1 0" result="lit"/>
        <feComposite in="lit" in2="band" operator="in"/></filter>`;
      return `${recolor}${rim("rim", 16, 10, 2.6)}${rim("spill", 120, 60, 1.55)}`;
    };
    // Shared masks: keep light off the face, fade it out at the photo's cut bottom edge.
    const lights = `<linearGradient id="fg-${n}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1159"><stop offset=".7" stop-color="#fff"/><stop offset=".96" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <filter id="ff-${n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
        <mask id="fh-${n}" maskUnits="userSpaceOnUse" x="-500" y="-500" width="2254" height="2159"><rect x="-500" y="-500" width="2254" height="2159" fill="#fff"/>
          <ellipse cx="640" cy="400" rx="160" ry="230" fill="#000" filter="url(#ff-${n})"/></mask>
        <mask id="fm-${n}" maskUnits="userSpaceOnUse" x="-500" y="-500" width="2254" height="2159"><rect x="-500" y="-500" width="2254" height="2159" fill="url(#fg-${n})"/>
          <ellipse cx="640" cy="400" rx="160" ry="230" fill="#000" filter="url(#ff-${n})"/></mask>
        ${lampIds.map(lampFilters).join("")}`;
    // Each look is its own layer, painted once (the filters are costly). Hover and selection only change a
    // layer's opacity, which the browser does without repainting, so the response is immediate.
    const vb = `viewBox="0 0 1254 1159" aria-hidden="true" focusable="false"`;
    const img = attrs => `<image href="${src}" width="1254" height="1159" ${attrs}/>`;
    return `<div class="figure${small ? " figure-small" : ""}${active ? " has-active" : ""}" data-active="${active || ""}">
      <svg class="fx" ${vb}><defs>${defs}${lights}</defs></svg>
      <img class="photo photo-grey" src="${src}" alt="" width="1254" height="1159">
      <img class="photo photo-color" src="${src}" alt="" width="1254" height="1159">
      ${ORDER.map((id, i) => `<svg class="fx tint tint-${id}" style="--i:${i}" ${vb}>${img(`mask="url(#m-${id}-${n})" filter="url(#f-${id}-${n})"`)}</svg>`).join("")}
      ${lampIds.map(id => `<svg class="fx lamp lamp-${id}" ${vb}>${img(`filter="url(#rc-${id}-${n})" mask="url(#fh-${n})"`)}</svg>
      <svg class="fx lamp lamp-${id} lamp-light" ${vb}><g mask="url(#fm-${n})">${img(`filter="url(#spill-${id}-${n})" opacity=".7"`)}${img(`filter="url(#rim-${id}-${n})" opacity=".9"`)}</g></svg>`).join("")}
      <svg class="hit" viewBox="0 0 1254 1159" role="group" aria-label="Portrait of ${esc(S.owner.name)}: three capability zones">${zones}</svg>
    </div>`;
  }
