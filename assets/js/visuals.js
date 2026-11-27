// Visuels animés des projets phares. Chaque visuel exécute réellement
// l'algorithme qu'il illustre (A*, cinématique inverse, etc.).

const C = {
  accent: "53,224,192",
  amber: "255,181,71",
  text: "231,237,245",
  muted: "148,161,179",
  line: "148,163,184",
  blue: "142,168,255",
};
const col = (c, a = 1) => `rgba(${c},${a})`;
const MONO = "'Geist Mono', ui-monospace, monospace";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - t, 3);

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------------------------------------------------------------
// 1. Détection de chute : squelette, boîte englobante et ratio
// ---------------------------------------------------------------
function poseVisual(ctx, el) {
  const label = el.closest(".card")?.querySelector("[data-pose-label]");
  const BASE = {
    head: [0.03, 1.6], neck: [0, 1.46], sh: [0, 1.4], hip: [0, 0.92],
    elF: [0.08, 1.14], wrF: [0.14, 0.9], elB: [-0.08, 1.14], wrB: [-0.12, 0.9],
    knF: [0.07, 0.5], anF: [0.06, 0.04], knB: [-0.05, 0.5], anB: [-0.1, 0.04],
  };
  const BONES = [["head", "neck"], ["neck", "sh"], ["sh", "hip"], ["sh", "elF"], ["elF", "wrF"], ["sh", "elB"], ["elB", "wrB"],
    ["hip", "knF"], ["knF", "anF"], ["hip", "knB"], ["knB", "anB"]];
  const history = [];
  const CYCLE = 8.2;
  let lastLabel = "";

  return (t, w, h) => {
    const tc = t % CYCLE;
    const floorY = h - 30;
    const S = (h - 70) / 1.72; // pixels par « mètre corporel »
    const walkEnd = 3.1, fallEnd = 3.95, lieEnd = 7.3;
    const narrow = w < 520;
    const startX = w * 0.1, stopX = narrow ? w * 0.2 : w * 0.3;
    let cx, phi = 0, swing = 0, alpha = 1;
    if (tc < walkEnd) {
      const k = tc / walkEnd;
      cx = lerp(startX, stopX, k);
      swing = Math.sin(tc * 7.5);
    } else if (tc < fallEnd) {
      cx = stopX;
      const k = (tc - walkEnd) / (fallEnd - walkEnd);
      phi = (k * k) * 1.53; // chute accélérée
      swing = Math.sin(k * 9) * (1 - k);
    } else {
      cx = stopX; phi = 1.53;
      if (tc > lieEnd) alpha = 1 - (tc - lieEnd) / (CYCLE - lieEnd);
    }

    // articulations
    const J = {};
    for (const [k, [x, y]] of Object.entries(BASE)) {
      let px = x, py = y;
      if (k === "elF" || k === "wrF") px += swing * (k === "wrF" ? 0.12 : 0.06);
      if (k === "elB" || k === "wrB") px -= swing * (k === "wrB" ? 0.12 : 0.06);
      if (k === "knF" || k === "anF") px += swing * (k === "anF" ? 0.16 : 0.08);
      if (k === "knB" || k === "anB") px -= swing * (k === "anB" ? 0.16 : 0.08);
      if (phi > 0 && (k === "elF" || k === "wrF")) { py += phi * 0.18; px += phi * 0.1; }
      // rotation autour des pieds
      const c = Math.cos(-phi), s = Math.sin(-phi);
      const rx = px * c - (py - 0.04) * s, ry = px * s + (py - 0.04) * c + 0.04;
      J[k] = [cx + rx * S, floorY - ry * S];
    }
    const headR = 0.095 * S;

    // boîte englobante
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const [x, y] of Object.values(J)) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
    x1 = Math.min(x1, J.head[0] - headR) - 8; x2 = Math.max(x2, J.head[0] + headR) + 8;
    y1 = Math.min(y1, J.head[1] - headR) - 8; y2 = Math.max(y2, J.head[1] + headR) + 4;
    const ratio = (x2 - x1) / (y2 - y1);
    history.push(ratio); if (history.length > 160) history.shift();
    const fallen = ratio > 0.9 && tc > fallEnd + 0.12;

    // sol
    ctx.strokeStyle = col(C.line, 0.18); ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(0, floorY + 1); ctx.lineTo(w, floorY + 1); ctx.stroke(); ctx.setLineDash([]);

    ctx.globalAlpha = alpha;
    const tone = fallen ? C.amber : C.accent;
    // alerte
    if (fallen) {
      const pr = ((t * 1.4) % 1);
      ctx.strokeStyle = col(C.amber, 0.5 * (1 - pr)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, (x2 - x1) / 2 + pr * 40, (y2 - y1) / 2 + pr * 28, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // boîte YOLO
    ctx.strokeStyle = col(tone, 0.9); ctx.lineWidth = 1.5;
    const L = 12;
    ctx.beginPath();
    [[x1, y1, 1, 1], [x2, y1, -1, 1], [x1, y2, 1, -1], [x2, y2, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L);
    });
    ctx.stroke();
    ctx.strokeStyle = col(tone, 0.22); ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    // étiquette
    const tag = fallen ? "CHUTE" : "personne 0.93";
    ctx.font = `500 11px ${MONO}`;
    const tw = ctx.measureText(tag).width + 12;
    ctx.fillStyle = col(tone, 0.95); ctx.fillRect(x1, y1 - 18, tw, 16);
    ctx.fillStyle = "#06090f"; ctx.fillText(tag, x1 + 6, y1 - 6);

    // squelette
    ctx.lineCap = "round"; ctx.lineWidth = 3;
    for (const [a, b] of BONES) {
      ctx.strokeStyle = col(C.text, 0.85);
      ctx.beginPath(); ctx.moveTo(...J[a]); ctx.lineTo(...J[b]); ctx.stroke();
    }
    ctx.fillStyle = "#0c121c"; ctx.strokeStyle = col(C.text, 0.9); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(J.head[0], J.head[1], headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const [k, [x, y]] of Object.entries(J)) {
      if (k === "head") continue;
      ctx.fillStyle = col(tone, 1);
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // courbe du ratio largeur / hauteur
    if (narrow) { updateLabel(fallen, ratio); return; }
    const gx = w * 0.62, gw = w * 0.34, gy = 34, gh = h - 92;
    ctx.fillStyle = col("12,18,28", 0.75); ctx.strokeStyle = col(C.line, 0.18); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(gx - 12, gy - 16, gw + 24, gh + 46, 10); ctx.fill(); ctx.stroke();
    ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = col(C.muted, 0.9);
    ctx.fillText("ratio largeur / hauteur", gx, gy);
    const maxR = 2.2;
    const yOf = (r) => gy + 10 + gh - (r / maxR) * gh;
    ctx.setLineDash([3, 4]); ctx.strokeStyle = col(C.amber, 0.6);
    ctx.beginPath(); ctx.moveTo(gx, yOf(0.9)); ctx.lineTo(gx + gw, yOf(0.9)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col(C.amber, 0.85); ctx.fillText("seuil 0,9", gx + gw - 52, yOf(0.9) - 5);
    ctx.strokeStyle = col(C.accent, 1); ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((r, i) => { const x = gx + (i / 159) * gw, y = yOf(Math.min(r, maxR)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.fillStyle = col(C.text, 0.95); ctx.font = `600 18px ${MONO}`;
    ctx.fillText(ratio.toFixed(2).replace(".", ","), gx, gy + gh + 22);
    ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = col(fallen ? C.amber : C.accent, 1);
    ctx.fillText(fallen ? "alerte publiée sur /method1/alert" : "méthode 1 · YOLO + MediaPipe", gx + 56, gy + gh + 20);

    updateLabel(fallen, ratio);
  };

  function updateLabel(fallen, ratio) {
    if (!label) return;
    const r = ratio.toFixed(2).replace(".", ",");
    const text = fallen ? `CHUTE DÉTECTÉE · ratio ${r}` : `DEBOUT · ratio ${r}`;
    if (text !== lastLabel) { label.textContent = text; label.classList.toggle("is-alert", fallen); lastLabel = text; }
  }
}

// ---------------------------------------------------------------
// 2. A* pas à pas sur une grille d'occupation
// ---------------------------------------------------------------
function astarVisual(ctx, el) {
  const label = el.closest(".card")?.querySelector("[data-astar-label]");
  let cols = 0, rows = 0, cell = 14, grid, start, goal, open, came, g, closed, path, phase, timer, seed = 7, expanded, robotK;

  function setup(w, h) {
    cell = Math.max(12, Math.round(Math.min(w, h * 1.7) / 26));
    cols = Math.floor((w - 20) / cell); rows = Math.floor((h - 56) / cell);
    const r = rng(seed++);
    grid = new Uint8Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) grid[i] = r() < 0.2 ? 1 : 0;
    for (let k = 0; k < 4; k++) { // quelques murs
      const vertical = r() < 0.6, len = 3 + Math.floor(r() * (vertical ? rows * 0.6 : cols * 0.4));
      let x = 2 + Math.floor(r() * (cols - 4)), y = Math.floor(r() * rows);
      for (let s = 0; s < len; s++) { if (x >= 0 && y >= 0 && x < cols && y < rows) grid[y * cols + x] = 1; vertical ? y++ : x++; }
    }
    start = [1, Math.floor(rows * (0.2 + r() * 0.6))];
    goal = [cols - 2, Math.floor(rows * (0.2 + r() * 0.6))];
    grid[start[1] * cols + start[0]] = 0; grid[goal[1] * cols + goal[0]] = 0;
    const key = (x, y) => y * cols + x;
    g = new Float32Array(cols * rows).fill(Infinity);
    came = new Int32Array(cols * rows).fill(-1);
    closed = new Uint8Array(cols * rows);
    g[key(...start)] = 0;
    open = [{ k: key(...start), f: h0(start) }];
    path = []; phase = "search"; timer = 0; expanded = 0; robotK = 0;
  }
  const h0 = ([x, y]) => { const dx = Math.abs(x - goal[0]), dy = Math.abs(y - goal[1]); return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy); };

  function expand() {
    if (!open.length) { phase = "fail"; return; }
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const { k } = open.splice(bi, 1)[0];
    if (closed[k]) return;
    closed[k] = 1; expanded++;
    const x = k % cols, y = (k / cols) | 0;
    if (x === goal[0] && y === goal[1]) {
      let c = k; while (c !== -1) { path.unshift(c); c = came[c]; }
      phase = "path"; timer = 0; return;
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nk = ny * cols + nx;
      if (grid[nk] || closed[nk]) continue;
      if (dx && dy && (grid[y * cols + nx] || grid[ny * cols + x])) continue; // pas de coin coupé
      const ng = g[k] + (dx && dy ? Math.SQRT2 : 1);
      if (ng < g[nk]) { g[nk] = ng; came[nk] = k; open.push({ k: nk, f: ng + h0([nx, ny]) * 1.0001 }); }
    }
  }

  let lastLabel = "";
  return (t, w, h, dt) => {
    if (!grid || el.__resized) { el.__resized = false; setup(w, h); }
    const ox = (w - cols * cell) / 2, oy = 46 + (h - 52 - rows * cell) / 2;
    timer += dt;
    if (phase === "search") for (let i = 0; i < 4; i++) { if (phase === "search") expand(); }
    else if (phase === "path") { if (timer > 0.8) { phase = "drive"; timer = 0; } }
    else if (phase === "drive") { robotK = Math.min(path.length - 1, robotK + dt * 9); if (robotK >= path.length - 1 && timer > path.length / 9 + 0.9) setup(w, h); }
    else if (phase === "fail") setup(w, h);

    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const k = y * cols + x, px = ox + x * cell, py = oy + y * cell;
      if (grid[k]) { ctx.fillStyle = col(C.line, 0.32); ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2); continue; }
      ctx.fillStyle = closed[k] ? col(C.accent, 0.13) : col(C.line, 0.04);
      ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
    }
    for (const o of open) {
      const x = o.k % cols, y = (o.k / cols) | 0;
      ctx.strokeStyle = col(C.accent, 0.45); ctx.lineWidth = 1;
      ctx.strokeRect(ox + x * cell + 1.5, oy + y * cell + 1.5, cell - 3, cell - 3);
    }
    const center = (k) => [ox + (k % cols) * cell + cell / 2, oy + ((k / cols) | 0) * cell + cell / 2];
    if (path.length) {
      const n = phase === "path" ? Math.ceil(path.length * ease(Math.min(1, timer / 0.6))) : path.length;
      ctx.strokeStyle = col(C.amber, 1); ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.shadowColor = col(C.amber, 0.8); ctx.shadowBlur = 10;
      ctx.beginPath(); path.slice(0, n).forEach((k, i) => { const [x, y] = center(k); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    const mark = ([x, y], c, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ox + x * cell + cell / 2, oy + y * cell + cell / 2, r, 0, Math.PI * 2); ctx.fill(); };
    mark(start, col(C.accent, 1), cell * 0.38);
    mark(goal, col(C.amber, 1), cell * 0.38);
    ctx.strokeStyle = col(C.amber, 0.5); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ox + goal[0] * cell + cell / 2, oy + goal[1] * cell + cell / 2, cell * (0.6 + 0.25 * Math.sin(t * 5)), 0, Math.PI * 2); ctx.stroke();
    if (phase === "drive") {
      const i = Math.floor(robotK), f = robotK - i;
      const [ax, ay] = center(path[i]), [bx, by] = center(path[Math.min(i + 1, path.length - 1)]);
      ctx.fillStyle = "#0c121c"; ctx.strokeStyle = col(C.accent, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lerp(ax, bx, f), lerp(ay, by, f), cell * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (label) {
      const text = phase === "search" ? `A* · ${expanded} nœuds explorés` : `chemin trouvé · ${path.length} cellules · ${expanded} nœuds`;
      if (text !== lastLabel) { label.textContent = text; lastLabel = text; }
    }
  };
}

// ---------------------------------------------------------------
// 3. Bras 3 segments : cinématique inverse CCD
// ---------------------------------------------------------------
function armVisual(ctx, el) {
  const angles = [-1.2, 0.9, 0.6];
  const trail = [];
  let pointer = null;
  const card = el.closest(".card");
  card?.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); if (e.clientY < r.bottom) pointer = [e.clientX - r.left, e.clientY - r.top]; });
  card?.addEventListener("pointerleave", () => { pointer = null; });

  function fk(base, L) {
    const pts = [base]; let a = 0, [x, y] = base;
    for (let i = 0; i < L.length; i++) { a += angles[i]; x += Math.cos(a) * L[i]; y += Math.sin(a) * L[i]; pts.push([x, y]); }
    return pts;
  }

  return (t, w, h) => {
    const base = [w / 2, h - 26];
    const reach = Math.min(h - 46, w * 0.42);
    const L = [reach * 0.44, reach * 0.36, reach * 0.2];
    let target = pointer && pointer[1] < base[1] - 8
      ? pointer
      : [base[0] + Math.sin(t * 0.9) * reach * 0.62, base[1] - reach * (0.55 + 0.25 * Math.sin(t * 1.7 + 1))];
    const dx = target[0] - base[0], dy = target[1] - base[1], dist = Math.hypot(dx, dy);
    if (dist > reach * 0.97) target = [base[0] + (dx / dist) * reach * 0.97, base[1] + (dy / dist) * reach * 0.97];

    for (let it = 0; it < 6; it++) {
      for (let i = L.length - 1; i >= 0; i--) {
        const pts = fk(base, L), j = pts[i], e = pts[pts.length - 1];
        const a1 = Math.atan2(e[1] - j[1], e[0] - j[0]), a2 = Math.atan2(target[1] - j[1], target[0] - j[0]);
        let d = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
        d = clamp(d, -0.12, 0.12);
        angles[i] += d;
        if (i === 0) angles[0] = clamp(angles[0], -Math.PI, 0);
        else angles[i] = clamp(angles[i], -2.4, 2.4);
      }
    }
    const pts = fk(base, L), end = pts[pts.length - 1];
    trail.push(end); if (trail.length > 50) trail.shift();

    // espace de travail
    ctx.strokeStyle = col(C.line, 0.12); ctx.setLineDash([3, 6]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(base[0], base[1], reach, Math.PI, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = col(C.line, 0.25); ctx.beginPath(); ctx.moveTo(20, base[1] + 10); ctx.lineTo(w - 20, base[1] + 10); ctx.stroke();

    // traînée
    for (let i = 1; i < trail.length; i++) {
      ctx.strokeStyle = col(C.amber, (i / trail.length) * 0.7); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(...trail[i - 1]); ctx.lineTo(...trail[i]); ctx.stroke();
    }
    // cible
    ctx.strokeStyle = col(C.amber, 0.95); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(target[0], target[1], 9, 0, Math.PI * 2);
    ctx.moveTo(target[0] - 15, target[1]); ctx.lineTo(target[0] - 5, target[1]); ctx.moveTo(target[0] + 5, target[1]); ctx.lineTo(target[0] + 15, target[1]);
    ctx.moveTo(target[0], target[1] - 15); ctx.lineTo(target[0], target[1] - 5); ctx.moveTo(target[0], target[1] + 5); ctx.lineTo(target[0], target[1] + 15);
    ctx.stroke();

    // socle
    ctx.fillStyle = "#132033"; ctx.strokeStyle = col(C.line, 0.4);
    ctx.beginPath(); ctx.roundRect(base[0] - 30, base[1] - 4, 60, 16, 5); ctx.fill(); ctx.stroke();
    // segments
    ctx.lineCap = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.strokeStyle = i === pts.length - 2 ? col(C.accent, 0.95) : col("200,214,230", 0.9);
      ctx.lineWidth = [14, 11, 7][i];
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke();
    }
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.fillStyle = "#0c121c"; ctx.strokeStyle = col(C.accent, 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], [8, 6.5, 5][i], 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // pince
    const a = angles.reduce((s, v) => s + v, 0), open = 0.35 + 0.2 * Math.sin(t * 3);
    ctx.strokeStyle = col(C.accent, 1); ctx.lineWidth = 3;
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(end[0], end[1]);
      ctx.lineTo(end[0] + Math.cos(a + sgn * open) * 12, end[1] + Math.sin(a + sgn * open) * 12); ctx.stroke();
    }
    // angles articulaires
    ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = col(C.muted, 0.95);
    let acc = 0;
    const txt = angles.map((v, i) => { acc = v; return `θ${i + 1} ${Math.round((acc * 180) / Math.PI)}°`; }).join("   ");
    ctx.fillText(txt, 16, h - 10);
    ctx.textAlign = "right"; ctx.fillText(pointer ? "suit la souris" : "trajectoire auto", w - 16, h - 10); ctx.textAlign = "left";
  };
}

// ---------------------------------------------------------------
// 4. Quadrupède : allure de trot et poids des récompenses
// ---------------------------------------------------------------
function quadrupedVisual(ctx) {
  function leg(hip, foot, l1, l2, back) {
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1];
    const d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.5);
    const a = Math.atan2(dy, dx), b = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const k = a + (back ? b : -b);
    return [hip, [hip[0] + Math.cos(k) * l1, hip[1] + Math.sin(k) * l1], foot];
  }
  return (t, w, h) => {
    const ground = h - 44, scale = Math.min(w / 380, h / 230);
    const bodyW = 150 * scale, bodyH = 30 * scale, l1 = 46 * scale, l2 = 46 * scale;
    const cx = w * 0.42, bob = Math.sin(t * 12.6) * 1.6 * scale;
    const bodyY = ground - 98 * scale + bob;
    const period = 0.5, stride = 52 * scale, lift = 16 * scale;

    // terrain qui défile
    const off = (t * 120 * scale) % 40;
    ctx.strokeStyle = col(C.line, 0.3); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(w, ground); ctx.stroke();
    ctx.strokeStyle = col(C.line, 0.14); ctx.lineWidth = 1;
    for (let x = -off; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, ground + 6); ctx.lineTo(x - 10, ground + 16); ctx.stroke(); }
    const bumpOff = (t * 120 * scale) % (w + 200);
    for (let i = 0; i < 3; i++) {
      const bx = w + 60 - bumpOff + i * 170 * scale;
      ctx.fillStyle = col(C.line, 0.12); ctx.fillRect(bx, ground - 6 * scale * (1 + (i % 2)), 26 * scale, 6 * scale * (1 + (i % 2)));
    }

    const legs = [
      { hx: cx + bodyW * 0.36, ph: 0, far: false }, { hx: cx - bodyW * 0.36, ph: 0.5, far: false },
      { hx: cx + bodyW * 0.36, ph: 0.5, far: true }, { hx: cx - bodyW * 0.36, ph: 0, far: true },
    ];
    const drawLeg = (L) => {
      const p = ((t / period) + L.ph) % 1;
      let fx, fy;
      if (p < 0.6) { const k = p / 0.6; fx = L.hx + stride * (0.5 - k); fy = ground; }
      else { const k = (p - 0.6) / 0.4; fx = L.hx + stride * (-0.5 + k); fy = ground - Math.sin(k * Math.PI) * lift; }
      const hip = [L.hx + (L.far ? 6 : 0), bodyY + bodyH * 0.6];
      const [a, b, c] = leg(hip, [fx + (L.far ? 6 : 0), fy], l1, l2, true);
      ctx.strokeStyle = L.far ? col("120,135,155", 0.55) : col("210,222,236", 0.95);
      ctx.lineWidth = (L.far ? 6 : 8) * scale; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.stroke();
      ctx.fillStyle = L.far ? col("120,135,155", 0.8) : col(C.accent, 1);
      ctx.beginPath(); ctx.arc(c[0], c[1], 4.5 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0c121c"; ctx.strokeStyle = L.far ? col("120,135,155", 0.6) : col(C.accent, 0.9); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b[0], b[1], 4 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    legs.filter((l) => l.far).forEach(drawLeg);
    // corps
    ctx.fillStyle = "#16212f"; ctx.strokeStyle = col(C.line, 0.5); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(cx - bodyW / 2, bodyY, bodyW, bodyH, 10 * scale); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col(C.accent, 0.9); ctx.fillRect(cx - bodyW * 0.3, bodyY + bodyH * 0.42, bodyW * 0.42, 2.5 * scale);
    ctx.fillStyle = "#1d2a3b"; ctx.beginPath(); ctx.roundRect(cx + bodyW / 2 - 6 * scale, bodyY - 4 * scale, 30 * scale, 22 * scale, 6 * scale); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col(C.accent, 1); ctx.beginPath(); ctx.arc(cx + bodyW / 2 + 16 * scale, bodyY + 6 * scale, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
    legs.filter((l) => !l.far).forEach(drawLeg);

    // consigne et récompenses
    ctx.font = `500 10.5px ${MONO}`;
    const lines = [["v_cmd", "1,0 m/s →"], ["track_lin_vel", "×1,5"], ["track_ang_vel", "×0,75"], ["feet_air_time", "×0,01"]];
    lines.forEach(([k, v], i) => {
      ctx.fillStyle = col(C.muted, 0.9); ctx.fillText(k, w - 150, 26 + i * 17);
      ctx.fillStyle = i ? col(C.text, 0.95) : col(C.amber, 1); ctx.textAlign = "right"; ctx.fillText(v, w - 16, 26 + i * 17); ctx.textAlign = "left";
    });
  };
}

// ---------------------------------------------------------------
// 5. HospiBot : guidage entre les 8 services de l'hôpital simulé
// ---------------------------------------------------------------
function hospitalVisual(ctx, el) {
  const label = el.closest(".card")?.querySelector("[data-hosp-label]");
  const SERVICES = [
    ["Réception", 0, -8, "REC"], ["Urgences", -8, -8, "URG"], ["Pharmacie", 8, -8, "PHA"], ["Laboratoire", -8, 8, "LAB"],
    ["Consultation 1", -8, 0, "C1"], ["Consultation 2", 8, 0, "C2"], ["Consultation 3", 0, 8, "C3"], ["Entrée", 8, 8, "ENT"],
  ];
  const r = rng(42);
  let pos = [0, -8], route = [], seg = 0, segT = 0, current = 0, wait = 1, visited = 0;
  const log = [];

  function plan(to) {
    const [, tx, ty] = SERVICES[to];
    const pts = [pos.slice()];
    // déplacement sur les couloirs : x d'abord si on est sur un couloir horizontal
    if (pos[0] !== tx && pos[1] !== ty) pts.push([tx, pos[1]]);
    pts.push([tx, ty]);
    route = pts; seg = 0; segT = 0; current = to;
    const len = pts.slice(1).reduce((s, p, i) => s + Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]), 0);
    log.unshift(`→ ${SERVICES[to][0]} · ${len.toFixed(0)} m`); if (log.length > 4) log.pop();
    if (label) label.textContent = `→ ${SERVICES[to][0]}`;
  }

  return (t, w, h, dt) => {
    const size = Math.min(h - 28, w * 0.6);
    const ox = Math.max(14, (w - size - 200) / 2), oy = (h - size) / 2;
    const toPx = (x, y) => [ox + ((x + 12) / 24) * size, oy + ((12 - y) / 24) * size];

    // déplacement
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) { let n; do { n = Math.floor(r() * SERVICES.length); } while (n === current); plan(n); }
    } else if (route.length > 1) {
      const a = route[seg], b = route[seg + 1];
      const L = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) || 1;
      segT += (dt * 6) / L;
      if (segT >= 1) { seg++; segT = 0; pos = b.slice(); if (seg >= route.length - 1) { wait = 0.9; visited++; route = []; } }
      else pos = [lerp(a[0], b[0], segT), lerp(a[1], b[1], segT)];
    }

    // plan
    const [x0, y0] = toPx(-12, 12);
    ctx.fillStyle = col("16,24,38", 0.9); ctx.strokeStyle = col(C.line, 0.35); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x0, y0, size, size, 6); ctx.fill(); ctx.stroke();
    // pièces (blocs entre les couloirs)
    ctx.fillStyle = col(C.line, 0.08);
    const rooms = [[-11, 11, -9, 9], [-7, 11, -1, 9], [1, 11, 7, 9], [9, 11, 11, 9], [-11, 7, -9, 1], [-7, 7, -1, 1], [1, 7, 7, 1], [9, 7, 11, 1],
      [-11, -1, -9, -7], [-7, -1, -1, -7], [1, -1, 7, -7], [9, -1, 11, -7], [-11, -9, -9, -11], [-7, -9, -1, -11], [1, -9, 7, -11], [9, -9, 11, -11]];
    for (const [ax, ay, bx, by] of rooms) { const [px, py] = toPx(ax, ay), [qx, qy] = toPx(bx, by); ctx.fillRect(px, py, qx - px, qy - py); }
    // couloirs
    ctx.strokeStyle = col(C.line, 0.1); ctx.lineWidth = size / 24 * 1.6;
    ctx.beginPath();
    for (const v of [-8, 0, 8]) { let [a, b] = toPx(v, 11), [c, d] = toPx(v, -11); ctx.moveTo(a, b); ctx.lineTo(c, d); [a, b] = toPx(-11, v); [c, d] = toPx(11, v); ctx.moveTo(a, b); ctx.lineTo(c, d); }
    ctx.stroke();
    // trajet prévu
    if (route.length > 1) {
      ctx.setLineDash([5, 5]); ctx.strokeStyle = col(C.amber, 0.9); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(...toPx(...pos)); for (let i = seg + 1; i < route.length; i++) ctx.lineTo(...toPx(...route[i])); ctx.stroke(); ctx.setLineDash([]);
    }
    // services
    ctx.font = `600 ${Math.max(9.5, size / 24)}px ${MONO}`;
    SERVICES.forEach(([, x, y, name], i) => {
      const [px, py] = toPx(x, y), active = i === current;
      ctx.fillStyle = active ? col(C.amber, 1) : col(C.accent, 0.75);
      ctx.beginPath(); ctx.arc(px, py, active ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
      if (active) { ctx.strokeStyle = col(C.amber, 0.5); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 9 + 3 * Math.sin(t * 5), 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = active ? col(C.text, 1) : col(C.muted, 0.8);
      ctx.textAlign = x > 0 ? "right" : x < 0 ? "left" : "center";
      ctx.fillText(name, px + (x > 0 ? -9 : x < 0 ? 9 : 0), py + (y > 0 ? 18 : -10));
    });
    ctx.textAlign = "left";
    // robot
    const [rx, ry] = toPx(...pos);
    const glow = ctx.createRadialGradient(rx, ry, 0, rx, ry, 26);
    glow.addColorStop(0, col(C.accent, 0.35)); glow.addColorStop(1, col(C.accent, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(rx, ry, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0c121c"; ctx.strokeStyle = col(C.accent, 1); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(rx, ry, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // légende des codes
    if (ox > 190) {
      const gx = ox - 170;
      ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = col(C.muted, 0.9);
      ctx.fillText("services · hôpital 24 × 24 m", gx, oy + 16);
      SERVICES.forEach(([name, , , code], i) => {
        const y = oy + 42 + i * ((size - 50) / 8);
        ctx.fillStyle = i === current ? col(C.amber, 1) : col(C.accent, 0.85); ctx.fillText(code, gx, y);
        ctx.fillStyle = i === current ? col(C.text, 1) : col(C.muted, 0.75); ctx.fillText(name, gx + 34, y);
      });
    }

    // journal de mission
    const lx = x0 + size + 26;
    if (lx + 150 < w) {
      ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = col(C.muted, 0.9);
      ctx.fillText("journal de mission · Nav2", lx, oy + 16);
      log.forEach((l, i) => { ctx.fillStyle = i ? col(C.muted, 0.7 - i * 0.12) : col(C.text, 1); ctx.fillText(l, lx, oy + 42 + i * 20); });
      ctx.fillStyle = col(C.muted, 0.9); ctx.fillText("services visités", lx, oy + size - 26);
      ctx.fillStyle = col(C.accent, 1); ctx.font = `600 20px ${MONO}`; ctx.fillText(String(visited), lx, oy + size - 2);
    }
  };
}

const FACTORIES = { pose: poseVisual, astar: astarVisual, arm: armVisual, quadruped: quadrupedVisual, hospital: hospitalVisual };

export function initVisuals() {
  const items = [];
  const reduced = document.documentElement.classList.contains("reduced-motion");
  document.querySelectorAll("[data-visual]").forEach((canvas) => {
    const make = FACTORIES[canvas.dataset.visual];
    if (!make) return;
    const ctx = canvas.getContext("2d");
    const item = { canvas, ctx, draw: make(ctx, canvas), w: 0, h: 0, dpr: 1, visible: false, t: Math.random() * 3 };
    const size = () => {
      const r = canvas.getBoundingClientRect();
      item.dpr = Math.min(window.devicePixelRatio || 1, 2);
      item.w = r.width; item.h = r.height;
      canvas.width = Math.round(r.width * item.dpr); canvas.height = Math.round(r.height * item.dpr);
      canvas.__resized = true;
      if (reduced || !item.visible) render(item, 0);
    };
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([e]) => { item.visible = e.isIntersecting; if (item.visible) loop(); }, { rootMargin: "80px" }).observe(canvas);
    items.push(item);
  });

  function render(item, dt) {
    if (!item.w) return;
    item.t += dt;
    const { ctx } = item;
    ctx.setTransform(item.dpr, 0, 0, item.dpr, 0, 0);
    ctx.clearRect(0, 0, item.w, item.h);
    item.draw(reduced ? 4.6 : item.t, item.w, item.h, dt);
  }

  let raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    let any = false;
    for (const it of items) if (it.visible) { render(it, dt); any = true; }
    if (any && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  }
  function loop() { if (!raf && !reduced) raf = requestAnimationFrame(frame); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });
}
