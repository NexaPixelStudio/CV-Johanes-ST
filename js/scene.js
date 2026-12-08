// The 3D scene behind the hero: one object per discipline, drawn as wireframes in its colour,
// floating around the portrait in a field of dust. The objects follow the pointer, scatter as the
// hero scrolls away, light up with their zone on the portrait, and open their workspace when clicked.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const COLORS = { system: 0xe8b931, creative: 0x3d86ff, operations: 0x1fb57a };

function wire(geo, color, opacity = .9) {
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

// System: a chip, a die with pins on every side. Creative: a knot, the drawn line. Operations: a rack of boxes.
function chip() {
  const g = new THREE.Group();
  g.add(wire(new THREE.BoxGeometry(1.1, 1.1, .22), COLORS.system));
  g.add(wire(new THREE.BoxGeometry(.5, .5, .3), COLORS.system));
  const pin = new THREE.BoxGeometry(.06, .22, .06);
  for (let i = 0; i < 4; i++) for (let s = 0; s < 4; s++) {
    const p = wire(pin, COLORS.system, .7), o = -.36 + i * .24;
    const side = [[o, .66, 0, 0], [o, -.66, 0, 0], [.66, o, 0, 1], [-.66, o, 0, 1]][s];
    p.position.set(side[0], side[1], 0); p.rotation.z = side[3] * Math.PI / 2;
    g.add(p);
  }
  return g;
}
function knot() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusKnotGeometry(.55, .16, 160, 18), new THREE.MeshBasicMaterial({ color: COLORS.creative, wireframe: true, transparent: true, opacity: .32 })));
  return g;
}
function rack() {
  const g = new THREE.Group();
  g.add(wire(new THREE.BoxGeometry(1.5, 1.3, .55), COLORS.operations, .8));
  for (let s = 0; s < 3; s++) {
    const shelf = wire(new THREE.BoxGeometry(1.5, .02, .55), COLORS.operations, .6);
    shelf.position.y = -.65 + s * .43 + .43; if (s < 2) g.add(shelf);
    for (let b = 0; b < 3; b++) if ((s + b) % 3 !== 2) {
      const box = wire(new THREE.BoxGeometry(.34, .28, .34), COLORS.operations, .9);
      box.position.set(-.48 + b * .48, -.5 + s * .43, 0);
      g.add(box);
    }
  }
  return g;
}

export function start(hero) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero-scene";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 720 ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 60);
  camera.position.z = 7;

  const objs = { system: chip(), creative: knot(), operations: rack() };
  Object.entries(objs).forEach(([id, o]) => { o.userData.id = id; o.userData.k = 1; scene.add(o); });

  // Dust: a few hundred points in a slab, drifting slowly.
  const N = 700, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 18; pos[i * 3 + 1] = (Math.random() - .5) * 10; pos[i * 3 + 2] = (Math.random() - .5) * 8 - 2; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xc4b5fd, size: .028, transparent: true, opacity: .6 }));
  scene.add(dust);

  // Where each object sits, as fractions of the visible width/height, so they frame the portrait at any size.
  let home = {};
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 7, vw = vh * camera.aspect;
    const wide = camera.aspect > 1.1;
    const at = (fx, fy) => new THREE.Vector3(fx * vw / 2, fy * vh / 2, 0);
    home = wide
      ? { system: at(.12, .36), creative: at(.1, -.42), operations: at(.8, -.66) }
      : { system: at(-.68, -.42), creative: at(.7, -.3), operations: at(.66, -.82) };
    const s = wide ? .72 : .42;
    Object.values(objs).forEach(o => o.scale.setScalar(s));
  }
  layout();
  const ro = new ResizeObserver(layout); ro.observe(hero);

  // Pointer: the camera leans, and the object under the pointer is found by ray.
  const mouse = new THREE.Vector2(), aim = new THREE.Vector2(), ray = new THREE.Raycaster();
  ray.params.Line.threshold = .08;
  let under = null;
  const move = e => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(Object.values(objs), true)[0];
    let o = hit && hit.object; while (o && !o.userData.id) o = o.parent;
    under = o ? o.userData.id : null;
    hero.dataset.cursor = under ? "Open" : "";
    if (!under) delete hero.dataset.cursor;
    hero.classList.toggle("on-object", !!under);
  };
  const click = e => { if (under && !e.target.closest("a, button")) location.hash = "#/" + under; };
  hero.addEventListener("pointermove", move);
  hero.addEventListener("click", click);

  // Only draw while the hero is on screen.
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); });
  io.observe(hero);

  const clock = new THREE.Clock();
  let raf = 0, alive = true;
  function loop() {
    cancelAnimationFrame(raf);
    if (!alive || !visible) return;
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const r = hero.getBoundingClientRect();
    const away = Math.min(1, Math.max(0, -r.top / r.height)); // 0 at rest, 1 once the hero has scrolled off
    aim.lerp(mouse, .05);
    camera.position.x = aim.x * .6; camera.position.y = aim.y * .4; camera.lookAt(0, 0, 0);
    const lit = document.body.dataset.hover || under;
    Object.entries(objs).forEach(([id, o], i) => {
      const base = home[id]; if (!base) return;
      const spread = 1 + away * 1.6;
      o.position.set(base.x * spread, base.y * spread + Math.sin(t * .8 + i * 2) * .12, base.z + away * 2);
      o.rotation.x = t * .25 + i + away * 2; o.rotation.y = t * .35 + i * 1.7 + away * 3;
      const k = o.userData.k += ((lit === id ? 1.35 : lit ? .8 : 1) - o.userData.k) * .1;
      o.scale.setScalar(k * (camera.aspect > 1.1 ? .72 : .42));
      o.traverse(m => { if (m.material) m.material.opacity = (lit === id ? .95 : lit ? .18 : .5) * (m.isMesh ? .55 : 1) * (1 - away * .6); });
    });
    dust.rotation.y = t * .02 + aim.x * .05; dust.position.y = away * 1.5;
    renderer.render(scene, camera);
  }
  loop();

  return {
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      hero.removeEventListener("pointermove", move); hero.removeEventListener("click", click);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
      renderer.dispose(); canvas.remove();
    }
  };
}
