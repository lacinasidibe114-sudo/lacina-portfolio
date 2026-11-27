// Démo du projet phare : une phrase en langage naturel traverse la chaîne
// voix → LLM → (vision) → sûreté → ROS 2 → réponse, puis le robot agit.
// Scénarios scénarisés ; les appels d'outils reprennent le format du prototype.

const SCENARIOS = {
  head: {
    status: "prototype réel", ext: false,
    user: "Regarde à droite et dis-moi ce que tu vois.",
    tools: [
      { name: "look_at", args: { direction: "right" } },
      { name: "describe_scene", args: {} },
    ],
    vlm: 'SceneDescription { people_count: 1, objects: ["chaise", "bureau"], is_indoor: true, latency_sec: 1.3 }',
    safety: "angle de tête 35° ≤ limite 60° · validé",
    reply: "Je vois une personne assise à un bureau, à côté d'une chaise.",
  },
  arm: {
    status: "prototype · MoveIt 2", ext: false,
    user: "Avance ta main droite devant toi.",
    tools: [{ name: "move_arm_to_position", args: { arm: "right", x: 0.3, y: 0.0, z: 0.1 } }],
    safety: "cible dans l'espace de travail · trajectoire MoveIt 2 sans collision",
    reply: "C'est fait, ma main droite est devant moi.",
  },
  vehicle: {
    status: "extension · navigation autonome", ext: true,
    user: "Va dans la cuisine en évitant les obstacles.",
    tools: [{ name: "navigate_to", args: { place: "cuisine" } }],
    safety: "zone autorisée · Nav2 : chemin planifié de 6,4 m",
    reply: "Je suis arrivé dans la cuisine.",
  },
  legged: {
    status: "extension · politique apprise par RL", ext: true,
    user: "Avance doucement jusqu'à la porte.",
    tools: [{ name: "walk_to", args: { target: "porte", speed: 0.3 } }],
    safety: "vitesse 0,3 m/s ≤ 0,5 m/s · politique de marche PPO",
    reply: "J'avance vers la porte.",
  },
};
const ORDER = ["head", "arm", "vehicle", "legged"];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function toolJson(t) {
  const args = Object.entries(t.args).map(([k, v]) => `<span class="k">"${k}"</span>: ${typeof v === "string" ? `"${esc(v)}"` : v}`).join(", ");
  return `{ <span class="k">"name"</span>: "${t.name}", <span class="k">"arguments"</span>: { ${args} } }`;
}

export function initFlagship() {
  const root = document.querySelector("[data-demo]");
  if (!root) return;
  const gsap = window.gsap;
  const reduced = document.documentElement.classList.contains("reduced-motion") || !gsap;
  const consoleEl = root.querySelector("[data-console]");
  const statusEl = root.querySelector("[data-demo-status]");
  const tabs = [...root.querySelectorAll("[data-scenario]")];
  const nodes = Object.fromEntries([...root.querySelectorAll("[data-node]")].map((n) => [n.dataset.node, n]));
  const groups = Object.fromEntries([...root.querySelectorAll("[data-rb]")].map((g) => [g.dataset.rb, g]));
  const svg = root.querySelector("[data-robot]");
  const $ = (sel) => svg.querySelector(sel);

  /* ---------- robots ---------- */
  const pathEl = $("[data-path]");
  const pts = pathEl.getAttribute("points").trim().split(/\s+/).map((p) => p.split(",").map(Number));
  const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); total += l; }
  const car = $(".rb__car");
  function placeCar(k) {
    let d = k * total, i = 0;
    while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const a = pts[i], b = pts[i + 1], f = Math.min(1, d / segs[i]);
    const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    car.setAttribute("transform", `translate(${x} ${y}) rotate(${ang})`);
  }

  const biped = $(".rb__biped");
  const limbs = Object.fromEntries([...svg.querySelectorAll("[data-limb]")].map((l) => [l.dataset.limb, l]));
  function poseBiped(x, phase) {
    const rad = Math.PI / 180, HIP = -56, SH = -94;
    const leg = (ph) => {
      const th = 22 * Math.sin(ph) * rad, kn = 38 * Math.max(0, -Math.cos(ph)) * rad;
      const kx = Math.sin(th) * 28, ky = Math.cos(th) * 28;
      return [kx, ky, kx + Math.sin(th - kn) * 28, ky + Math.cos(th - kn) * 28];
    };
    const L = leg(phase), R = leg(phase + Math.PI);
    const lift = Math.max(L[3], R[3]); // le pied le plus bas reste au sol
    const d = (l) => `M0 ${HIP} L${l[0].toFixed(1)} ${(HIP + l[1]).toFixed(1)} L${l[2].toFixed(1)} ${(HIP + l[3]).toFixed(1)}`;
    const arm = (ph) => {
      const a = -20 * Math.sin(ph) * rad, ex = Math.sin(a) * 18, ey = SH + Math.cos(a) * 18;
      return `M0 ${SH} L${ex.toFixed(1)} ${ey.toFixed(1)} L${(ex + Math.sin(a + 0.35) * 17).toFixed(1)} ${(ey + Math.cos(a + 0.35) * 17).toFixed(1)}`;
    };
    limbs.legL.setAttribute("d", d(L));
    limbs.legR.setAttribute("d", d(R));
    limbs.armL.setAttribute("d", arm(phase));
    limbs.armR.setAttribute("d", arm(phase + Math.PI));
    biped.setAttribute("transform", `translate(${x.toFixed(1)} ${(226 + 56 - lift).toFixed(1)})`);
  }

  const running = []; // tweens sur objets simples (déplacements), à couper au changement de scénario
  const set = (t, v) => (gsap ? gsap.set(t, v) : null);
  function resetRobot(key) {
    Object.entries(groups).forEach(([k, g]) => g.classList.toggle("is-on", k === key));
    running.splice(0).forEach((tw) => tw.kill());
    if (gsap) {
      gsap.killTweensOf(svg.querySelectorAll("*"));
      set($(".rb__head"), { rotation: 0, x: 0, svgOrigin: "180 166" });
      set($(".rb__pupils"), { x: 0 });
      set([$(".rb__cone"), $(".rb__bbox"), $(".rb__scene .rb__label"), $(".rb__target"), pathEl], { opacity: 0 });
      set($(".rb__j1"), { rotation: 0, svgOrigin: "90 200" });
      set($(".rb__j2"), { rotation: 0, svgOrigin: "90 120" });
      set($(".rb__j3"), { rotation: 0, svgOrigin: "170 120" });
    }
    placeCar(0);
    poseBiped(70, 0);
  }

  const tween = (t, v) => new Promise((res) => (gsap && !reduced ? gsap.to(t, { ...v, onComplete: res }) : (set(t, v), res())));
  const ACTIONS = {
    head: {
      look: () => Promise.all([
        tween($(".rb__head"), { rotation: 8, x: 14, duration: 0.8, ease: "power3.inOut", svgOrigin: "180 166" }),
        tween($(".rb__pupils"), { x: 7, duration: 0.6, ease: "power3.out" }),
      ]),
      see: () => Promise.all([
        tween($(".rb__cone"), { opacity: 1, duration: 0.5 }),
        tween([$(".rb__bbox"), $(".rb__scene .rb__label")], { opacity: 1, duration: 0.4, delay: 0.3 }),
      ]),
    },
    arm: {
      plan: () => tween($(".rb__target"), { opacity: 1, duration: 0.4 }),
      act: () => Promise.all([
        tween($(".rb__j1"), { rotation: 35, duration: 1.5, ease: "power2.inOut", svgOrigin: "90 200" }),
        tween($(".rb__j2"), { rotation: -10, duration: 1.5, ease: "power2.inOut", svgOrigin: "90 120" }),
        tween($(".rb__j3"), { rotation: 8, duration: 1.5, ease: "power2.inOut", svgOrigin: "170 120" }),
      ]),
    },
    vehicle: {
      plan: () => tween(pathEl, { opacity: 1, duration: 0.5 }),
      act: () => new Promise((res) => {
        if (reduced) { placeCar(1); return res(); }
        const o = { k: 0 };
        running.push(gsap.to(o, { k: 1, duration: 3.2, ease: "power1.inOut", onUpdate: () => placeCar(o.k), onComplete: res }));
      }),
    },
    legged: {
      act: () => new Promise((res) => {
        if (reduced) { poseBiped(262, 0); return res(); }
        const o = { x: 70 };
        running.push(gsap.to(o, { x: 262, duration: 3.8, ease: "none", onUpdate: () => poseBiped(o.x, (o.x - 70) / 15), onComplete: () => { poseBiped(262, 0); res(); } }));
      }),
    },
  };

  /* ---------- console et pipeline ---------- */
  let token = 0;
  const CANCEL = Symbol("cancel");
  let visible = false, wake = null;
  const alive = (t) => { if (t !== token) throw CANCEL; };
  const sleep = (ms, t) => new Promise((res) => setTimeout(res, reduced ? 0 : ms)).then(() => alive(t));
  const whenVisible = (t) => (visible || reduced ? Promise.resolve() : new Promise((res) => (wake = res))).then(() => alive(t));

  function line(cls, tag, html) {
    const el = document.createElement("div");
    el.className = `cl cl--${cls}`;
    el.innerHTML = `<span class="cl__tag">${tag}</span><span class="cl__txt">${html}</span>`;
    consoleEl.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-on"));
    return el;
  }
  function node(name, state) {
    Object.values(nodes).forEach((n) => n.classList.remove("is-active"));
    if (!name) return;
    if (state === "skip") { nodes[name].classList.add("is-skip"); return; }
    nodes[name].classList.add("is-active", "is-done");
  }

  async function play(key, t) {
    const sc = SCENARIOS[key];
    tabs.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.scenario === key)));
    const tab = tabs.find((b) => b.dataset.scenario === key);
    consoleEl.innerHTML = "";
    Object.values(nodes).forEach((n) => n.classList.remove("is-active", "is-done", "is-skip"));
    statusEl.textContent = sc.status;
    statusEl.classList.toggle("is-ext", sc.ext);
    resetRobot(key);
    const progress = (p) => tab.style.setProperty("--p", p);
    progress(0);
    await whenVisible(t);

    // 1. voix → texte
    node("stt");
    const u = line("user", "vous", "");
    const txt = u.querySelector(".cl__txt");
    if (reduced) txt.textContent = sc.user;
    else for (let i = 1; i <= sc.user.length; i++) { txt.textContent = sc.user.slice(0, i); await sleep(26, t); }
    u.classList.add("is-done");
    await sleep(250, t);
    line("sys", "stt", `/llm_prompt ← « ${esc(sc.user.toLowerCase().replace(/\.$/, ""))} »`);
    progress(0.2);
    await sleep(600, t);

    // 2. le LLM choisit les outils
    node("llm");
    line("sys", "llm", "qwen2.5:3b-instruct · appel d'outil");
    await sleep(450, t);
    for (const tool of sc.tools) {
      line("tool", "outil", toolJson(tool));
      if (key === "head" && tool.name === "look_at") await ACTIONS.head.look();
      await sleep(500, t);
    }
    progress(0.45);

    // 3. vision (si demandée)
    if (sc.vlm) {
      node("vlm");
      await ACTIONS.head.see();
      line("vlm", "vlm", esc(sc.vlm));
      await sleep(900, t);
    } else node("vlm", "skip");

    // 4. sûreté
    node("safety");
    if (ACTIONS[key].plan) await ACTIONS[key].plan();
    line("safe", "sûreté", esc(sc.safety));
    progress(0.65);
    await sleep(700, t);

    // 5. ROS 2 : le corps agit
    node("ros");
    if (ACTIONS[key].act) await ACTIONS[key].act();
    alive(t);
    progress(0.85);
    await sleep(250, t);

    // 6. réponse vocale
    node("tts");
    line("tts", "robot", `🔊 ${esc(sc.reply)}`);
    progress(1);
    await sleep(2800, t);
    node(null);
  }

  async function loop(startKey) {
    const t = ++token;
    let i = ORDER.indexOf(startKey);
    try {
      for (;;) {
        await play(ORDER[i], t);
        if (reduced) return;
        i = (i + 1) % ORDER.length;
      }
    } catch (e) { if (e !== CANCEL) throw e; }
  }

  tabs.forEach((b) => b.addEventListener("click", () => loop(b.dataset.scenario)));
  root.querySelector('[role="tablist"]').addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); n.click();
  });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && wake) { const w = wake; wake = null; w(); }
  }, { threshold: 0.25 }).observe(root);

  loop("head");
}
