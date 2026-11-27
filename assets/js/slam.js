// Simulation SLAM du hero : un robot parcourt un appartement, son LiDAR
// balaie l'environnement et construit une grille d'occupation en direct.
// La souris agit comme un obstacle dynamique (une personne).

const ACCENT = [53, 224, 192];
const AMBER = [255, 181, 71];
const W = 20, H = 12;          // monde en mètres
const CELL = 0.1;              // résolution de la grille d'occupation
const GW = Math.round(W / CELL), GH = Math.round(H / CELL);
const RAYS = 240, RANGE = 7;
const SPEED = 1.35;            // m/s

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------- monde ----------
const segments = [];
const wall = (x1, y1, x2, y2) => segments.push([x1, y1, x2, y2]);
const box = (x1, y1, x2, y2) => { wall(x1, y1, x2, y1); wall(x2, y1, x2, y2); wall(x2, y2, x1, y2); wall(x1, y2, x1, y1); };

box(0, 0, W, H);                       // murs extérieurs
wall(7, 0, 7, 4.2); wall(7, 7.0, 7, H); // cloison avec porte
wall(13, 7, 15.5, 7); wall(17.5, 7, W, 7);
wall(13, 7, 13, 9.5);
box(2, 1.5, 4, 3);                      // mobilier
box(2.5, 8.5, 4.5, 10);
box(9.5, 8, 11, 9.2);
box(16, 1, 19, 1.6);
box(15.5, 3.5, 17, 4.8);
box(0, 11.2, 1.6, 12);
const circles = [[10.5, 3.5, 0.35], [5, 6, 0.3], [17.8, 9.8, 0.4]];

const waypoints = [
  [8.2, 5.4], [11.6, 5.3], [14.2, 5.7], [16.5, 5.9], [16.5, 7.0], [16.6, 8.7], [15.2, 10.6],
  [13.0, 10.8], [10.8, 10.5], [8.6, 9.8], [8.0, 7.4], [6.2, 6.0], [4.6, 7.1], [2.6, 6.7],
  [1.6, 5.0], [3.0, 4.0], [5.0, 4.9],
];

// Catmull-Rom fermée échantillonnée puis paramétrée par abscisse curviligne.
function buildPath(pts, samplesPerSeg = 60) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= out.length; i++) {
    const a = out[i - 1], b = out[i % out.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { pts: out, cum, length: cum[cum.length - 1] };
}
const path = buildPath(waypoints);

function poseAt(s) {
  s = ((s % path.length) + path.length) % path.length;
  let lo = 0, hi = path.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (path.cum[mid] <= s) lo = mid; else hi = mid; }
  const a = path.pts[lo % path.pts.length], b = path.pts[(lo + 1) % path.pts.length];
  const segLen = path.cum[lo + 1] - path.cum[lo] || 1;
  const t = (s - path.cum[lo]) / segLen;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, th: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

// ---------- lancer de rayons ----------
function castRay(ox, oy, dx, dy, dyn) {
  let best = RANGE, kind = 0;
  for (let i = 0; i < segments.length; i++) {
    const [x1, y1, x2, y2] = segments[i];
    const ex = x2 - x1, ey = y2 - y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - ox) * ey - (y1 - oy) * ex) / den;
    const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
    if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
  }
  const hitCircle = (cx, cy, r) => {
    const fx = ox - cx, fy = oy - cy;
    const b = fx * dx + fy * dy, c = fx * fx + fy * fy - r * r;
    const disc = b * b - c;
    if (disc < 0) return Infinity;
    const t = -b - Math.sqrt(disc);
    return t > 0 ? t : Infinity;
  };
  for (const [cx, cy, r] of circles) { const t = hitCircle(cx, cy, r); if (t < best) best = t; }
  if (dyn) { const t = hitCircle(dyn.x, dyn.y, 0.28); if (t < best) { best = t; kind = 2; } }
  if (best >= RANGE) return { d: RANGE, kind: -1 };
  return { d: best, kind: kind || 1 };
}

export function initSlam(canvas, hud) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const mapCanvas = document.createElement("canvas");
  const mctx = mapCanvas.getContext("2d");
  const grid = new Uint8Array(GW * GH); // 0 inconnu · 1 libre · 2 occupé
  const reduced = document.documentElement.classList.contains("reduced-motion");

  let dpr = 1, cw = 0, ch = 0, scale = 1, offX = 0, offY = 0;
  let s = 0, lastT = 0, running = false, visible = true, raf = 0;
  let occupied = 0, loops = 0, flashUntil = 0;
  let dyn = null;
  let speedFactor = 1;
  const trail = [];
  let scan = [];
  let hudTimer = 0;

  const toPx = (x, y) => [offX + x * scale, offY + (H - y) * scale];

  function layout() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = rect.width; ch = rect.height;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    mapCanvas.width = canvas.width; mapCanvas.height = canvas.height;
    const mobile = cw < 860;
    const region = mobile
      ? { x: 0, y: 72, w: cw, h: 240 }
      : { x: cw * 0.38, y: 80, w: cw * 0.6, h: ch - 160 };
    scale = Math.min(region.w / W, region.h / H) * (mobile ? 0.94 : 0.96);
    offX = region.x + (region.w - W * scale) / 2;
    offY = region.y + (region.h - H * scale) / 2;
    redrawMap();
  }

  function paintCell(i, j, v) {
    const [px, py] = toPx(i * CELL, (j + 1) * CELL);
    const size = CELL * scale;
    mctx.fillStyle = v === 2 ? rgba(ACCENT, 0.9) : rgba(ACCENT, 0.055);
    mctx.fillRect(px * dpr, py * dpr, Math.ceil(size * dpr) - (v === 2 ? 0 : 0.5), Math.ceil(size * dpr) - (v === 2 ? 0 : 0.5));
  }

  function redrawMap() {
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const v = grid[j * GW + i];
      if (v) paintCell(i, j, v);
    }
  }

  function mark(x, y, v) {
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL);
    if (i < 0 || j < 0 || i >= GW || j >= GH) return;
    const k = j * GW + i;
    if (grid[k] === 2 || grid[k] === v) return;
    if (v === 2) occupied++;
    grid[k] = v;
    paintCell(i, j, v);
  }

  function sense(p) {
    scan = [];
    for (let r = 0; r < RAYS; r++) {
      const a = p.th + (r / RAYS) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const hit = castRay(p.x, p.y, dx, dy, dyn);
      const noisy = hit.kind > 0 ? hit.d + (Math.random() - 0.5) * 0.03 : hit.d;
      scan.push({ a, d: noisy, kind: hit.kind });
      // espace libre le long du rayon (pas de 0,1 m)
      const steps = Math.floor(Math.min(noisy, RANGE) / CELL) - 1;
      for (let k = 1; k < steps; k += 1) mark(p.x + dx * k * CELL, p.y + dy * k * CELL, 1);
      if (hit.kind === 1) mark(p.x + dx * noisy, p.y + dy * noisy, 2);
    }
    // sécurité : distance minimale dans un cône de ±35° devant le robot
    let front = Infinity;
    for (const ray of scan) {
      let rel = ray.a - p.th; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) < 0.61 && ray.kind > 0) front = Math.min(front, ray.d);
    }
    return front;
  }

  function step(dt) {
    const p = poseAt(s);
    const front = sense(p);
    const state = front < 0.55 ? "danger" : front < 0.9 ? "warn" : "ok";
    const target = state === "danger" ? 0 : state === "warn" ? 0.4 : 1;
    speedFactor += (target - speedFactor) * Math.min(1, dt * 6);
    const before = s;
    s += SPEED * speedFactor * dt;
    if (Math.floor(s / path.length) > Math.floor(before / path.length)) { loops++; flashUntil = performance.now() + 2600; }
    trail.push([p.x, p.y]); if (trail.length > 140) trail.shift();
    return { p, state };
  }

  function draw(p) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    // grille métrique
    ctx.strokeStyle = "rgba(148,163,184,0.06)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x++) { const [a, b] = toPx(x, 0), [, d] = toPx(x, H); ctx.moveTo(a + 0.5, b); ctx.lineTo(a + 0.5, d); }
    for (let y = 0; y <= H; y++) { const [a, b] = toPx(0, y), [c] = toPx(W, y); ctx.moveTo(a, b + 0.5); ctx.lineTo(c, b + 0.5); }
    ctx.stroke();

    // carte construite
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mapCanvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // trajectoire planifiée (pointillés)
    ctx.setLineDash([3, 7]); ctx.strokeStyle = "rgba(231,237,245,0.12)"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    path.pts.forEach((q, i) => { const [x, y] = toPx(q[0], q[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);

    // rayons
    const [rx, ry] = toPx(p.x, p.y);
    ctx.strokeStyle = rgba(ACCENT, 0.07); ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of scan) {
      if (r.kind < 0) continue;
      const [hx, hy] = toPx(p.x + Math.cos(r.a) * r.d, p.y + Math.sin(r.a) * r.d);
      ctx.moveTo(rx, ry); ctx.lineTo(hx, hy);
    }
    ctx.stroke();

    // impacts
    for (const r of scan) {
      if (r.kind < 0) continue;
      const [hx, hy] = toPx(p.x + Math.cos(r.a) * r.d, p.y + Math.sin(r.a) * r.d);
      ctx.fillStyle = r.kind === 2 ? rgba(AMBER, 1) : rgba(ACCENT, 1);
      ctx.fillRect(hx - 1.2, hy - 1.2, 2.4, 2.4);
    }

    // obstacle dynamique
    if (dyn) {
      const [dx, dy] = toPx(dyn.x, dyn.y);
      ctx.strokeStyle = rgba(AMBER, 0.85); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(dx, dy, 0.28 * scale, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba(AMBER, 0.25);
      ctx.beginPath(); ctx.arc(dx, dy, 0.28 * scale + 7, 0, Math.PI * 2); ctx.stroke();
      ctx.font = "500 11px 'Geist Mono', monospace"; ctx.fillStyle = rgba(AMBER, 0.95);
      ctx.fillText("personne", dx + 0.28 * scale + 10, dy - 6);
    }

    // traînée
    if (trail.length > 2) {
      for (let i = 1; i < trail.length; i++) {
        const [ax, ay] = toPx(trail[i - 1][0], trail[i - 1][1]), [bx, by] = toPx(trail[i][0], trail[i][1]);
        ctx.strokeStyle = rgba(AMBER, (i / trail.length) * 0.6); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }

    // robot
    const R = Math.max(0.24 * scale, 7);
    const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, R * 4);
    g.addColorStop(0, rgba(ACCENT, 0.28)); g.addColorStop(1, rgba(ACCENT, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(rx, ry, R * 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0c121c"; ctx.strokeStyle = rgba(ACCENT, 1); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rx, ry, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(-p.th) * R * 1.05, ry + Math.sin(-p.th) * R * 1.05); ctx.stroke();
  }

  function updateHud(p, state) {
    if (!hud) return;
    const now = performance.now();
    if (now - hudTimer < 160) return;
    hudTimer = now;
    const x0 = waypoints[0][0], y0 = waypoints[0][1];
    hud.pose.textContent = `x ${(p.x - x0).toFixed(2)} · y ${(p.y - y0).toFixed(2)} · θ ${Math.round(((p.th * 180) / Math.PI + 360) % 360)}°`;
    hud.map.textContent = `${occupied.toLocaleString("fr-FR")} cellules occupées`;
    const label = { ok: "LIBRE", warn: "ALERTE · ralentit", danger: "DANGER · arrêt" }[state];
    hud.safety.textContent = label;
    hud.safety.className = state;
    if (hud.title) hud.title.lastChild.textContent = now < flashUntil
      ? `fermeture de boucle ✓ (tour ${loops})`
      : "slam_toolbox · simulation en direct";
  }

  function frame(t) {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
    lastT = t;
    const { p, state } = step(dt);
    draw(p);
    updateHud(p, state);
    raf = requestAnimationFrame(frame);
  }

  function start() { if (running || reduced) return; running = true; lastT = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  // souris = personne
  const hero = canvas.parentElement;
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - offX) / scale;
    const y = H - (e.clientY - rect.top - offY) / scale;
    dyn = x > 0.3 && x < W - 0.3 && y > 0.3 && y < H - 0.3 ? { x, y } : null;
  });
  hero.addEventListener("pointerleave", () => { dyn = null; });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { layout(); if (!running) draw(poseAt(s)); }, 120);
  });

  layout();

  if (reduced) {
    // état figé : on pré-construit la carte sur un tour complet
    for (let i = 0; i < 520; i++) step(0.07);
    draw(poseAt(s));
    updateHud(poseAt(s), "ok");
    return;
  }

  // pré-remplissage léger pour que la carte ne parte pas de zéro
  for (let i = 0; i < 40; i++) step(0.05);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }, { threshold: 0.02 }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden || !visible ? stop() : start()));
  start();
}
