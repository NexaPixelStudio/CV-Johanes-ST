// The line work behind the hero: flow lines across the whole hero and a drawn orbit around the portrait,
// with one arc per discipline that lights up with its zone on the portrait. Plain SVG animated by CSS:
// no WebGL, no library, one pointer handler, and everything pauses while the hero is off screen.
const NS = 'xmlns="http://www.w3.org/2000/svg"';

const pt = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)].map(n => n.toFixed(1));
// An arc of radius r from angle a0 to a1 (degrees, 0 = right, clockwise), centred on 0,0.
function arc(r, a0, a1) {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

const ARCS = [["system", -160, -112], ["creative", -38, 8], ["operations", 62, 112]];

// They rise from below the copy and sweep up behind the portrait, never across the headline.
const FLOW = [
  "M-40 880C320 860 560 760 760 640S1160 360 1480 300",
  "M-40 940C360 900 620 820 820 700S1200 480 1480 440",
  "M120 960C420 900 640 760 820 600S1180 260 1480 170",
  "M-40 820C260 820 520 740 700 600S1060 220 1300 -40",
  "M520 960C700 880 860 820 1000 760S1300 620 1480 600",
];

export function start(hero) {
  const flow = document.createElement("div");
  flow.className = "hero-scene";
  flow.setAttribute("aria-hidden", "true");
  flow.innerHTML = `<svg ${NS} viewBox="0 0 1440 900" preserveAspectRatio="none">
    ${FLOW.map((d, i) => `<path class="fl fl-${i}" d="${d}" pathLength="1"/>`).join("")}
    ${[0, 2, 4].map(i => `<path class="pulse pulse-${i}" d="${FLOW[i]}" pathLength="1"/>`).join("")}
  </svg>`;

  const orbit = document.createElement("div");
  orbit.className = "hero-orbit";
  orbit.setAttribute("aria-hidden", "true");
  orbit.innerHTML = `<svg ${NS} viewBox="-500 -500 1000 1000">
    <g class="ob-spin ob-slow"><circle class="ob-dial" r="345"/></g>
    <circle class="ob-ring" r="300" pathLength="1"/>
    <g class="ob-spin ob-rev"><circle class="ob-dots" r="440"/></g>
    ${ARCS.map(([id, a0, a1]) => { const [x, y] = pt(388, a1); return `<g class="ob-arc" data-id="${id}"><path d="${arc(388, a0, a1)}" pathLength="1"/><circle cx="${x}" cy="${y}" r="5"/></g>`; }).join("")}
    <g class="ob-spin ob-mid"><circle class="ob-node" cx="300" cy="0" r="4"/></g>
  </svg>`;

  hero.prepend(flow);
  (hero.querySelector(".hero-figure") || hero).prepend(orbit);
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("lines-in")));

  // Pointer: the two layers lean a little in opposite directions. One write per frame at most.
  let raf = 0, x = 0, y = 0;
  const move = e => {
    x = e.clientX / innerWidth - .5; y = e.clientY / innerHeight - .5;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; hero.style.setProperty("--px", x.toFixed(3)); hero.style.setProperty("--py", y.toFixed(3)); });
  };
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) hero.addEventListener("pointermove", move, { passive: true });

  // Off screen, every animation in the line work stops.
  const io = new IntersectionObserver(([e]) => hero.classList.toggle("lines-off", !e.isIntersecting));
  io.observe(hero);

  return {
    dispose() {
      io.disconnect(); cancelAnimationFrame(raf);
      hero.removeEventListener("pointermove", move);
      flow.remove(); orbit.remove();
    }
  };
}
