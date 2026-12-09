import { CATEGORIES, SHORT, REPOS, GITHUB } from "./data.js";
import { initSlam } from "./slam.js";
import { initVisuals } from "./visuals.js";
import { initFlagship } from "./flagship.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
if (!hasGsap) root.classList.add("reduced-motion"); // repli : tout afficher sans animation
const reduced = root.classList.contains("reduced-motion");
const finePointer = matchMedia("(pointer: fine)").matches;

/* ---------------------------------------------------------------
   Contenu généré : dépôts, filtres, marquee
   --------------------------------------------------------------- */
const STATUS = { wip: ["en cours", "repo__status--wip"], team: ["équipe", "repo__status--team"] };

function renderRepos() {
  const wrap = $("[data-repos]");
  wrap.innerHTML = REPOS.map((r) => {
    const st = r.status ? STATUS[r.status] : null;
    return `<a class="repo" href="${GITHUB}/${r.slug}" target="_blank" rel="noopener" data-cat="${r.cat}" data-card>
      <div class="repo__top"><span class="repo__name">${r.slug}</span>${st ? `<span class="repo__status ${st[1]}">${st[0]}</span>` : `<span class="repo__status">${CATEGORIES[r.cat]}</span>`}</div>
      <h3>${r.title}</h3>
      <p>${r.desc}</p>
      <ul class="tags">${r.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
      <span class="repo__go" aria-hidden="true">↗</span>
    </a>`;
  }).join("");

  const counts = REPOS.reduce((m, r) => ((m[r.cat] = (m[r.cat] || 0) + 1), m), {});
  const bar = $("[data-filters]");
  bar.innerHTML = Object.entries(CATEGORIES).map(([k, v]) =>
    `<button class="filter" type="button" data-filter="${k}" aria-pressed="${k === "all"}" title="${v}">${SHORT[k]}<sup>${k === "all" ? REPOS.length : counts[k] || 0}</sup></button>`
  ).join("");

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn || btn.getAttribute("aria-pressed") === "true") return;
    $$(".filter", bar).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    const cat = btn.dataset.filter;
    const cards = $$(".repo", wrap);
    const state = hasGsap && window.Flip && !reduced ? window.Flip.getState(cards) : null;
    cards.forEach((c) => { c.style.display = cat === "all" || c.dataset.cat === cat ? "" : "none"; });
    if (state) {
      window.Flip.from(state, {
        duration: 0.6, ease: "power3.inOut", absolute: true, stagger: 0.015, scale: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.15 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.3 }),
      });
    }
    window.ScrollTrigger?.refresh();
  });
}

function duplicateMarquee() {
  const track = $(".marquee__track");
  if (track) track.innerHTML += track.innerHTML;
}

/* ---------------------------------------------------------------
   Navigation, menu mobile, copie d'adresse
   --------------------------------------------------------------- */
let lenis = null;

function scrollToHash(hash) {
  const target = hash === "#accueil" ? 0 : $(hash);
  if (target === null) return;
  if (lenis) { lenis.scrollTo(target, { offset: hash === "#accueil" ? 0 : -72, duration: 1.3 }); return; }
  const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

function initNav() {
  const nav = $("[data-nav]");
  const toggle = $("[data-menu-toggle]");
  const menu = $("[data-menu]");
  const closeMenu = () => { toggle.setAttribute("aria-expanded", "false"); menu.hidden = true; nav.classList.remove("menu-open"); };
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open)); menu.hidden = !open; nav.classList.toggle("menu-open", open);
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute("href");
    if (hash.length < 2) return;
    e.preventDefault();
    closeMenu();
    scrollToHash(hash);
    history.replaceState(null, "", hash);
  });

  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 30);
    if (!nav.classList.contains("menu-open")) nav.classList.toggle("is-hidden", y > 500 && y > lastY + 2);
    if (y < lastY - 2 || y < 500) nav.classList.remove("is-hidden");
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // lien actif
  const links = $$("[data-link]");
  const sections = links.map((l) => $(l.getAttribute("href"))).filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => io.observe(s));

  // copier l'adresse
  const toast = $("[data-toast]");
  $$("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy); toast.textContent = "Adresse copiée"; }
    catch { toast.textContent = btn.dataset.copy; }
    toast.hidden = false;
    if (hasGsap) gsap.fromTo(toast, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" });
    clearTimeout(btn._t); btn._t = setTimeout(() => (toast.hidden = true), 2200);
  }));
}

/* ---------------------------------------------------------------
   Effets de pointeur : halo des cartes, boutons magnétiques
   --------------------------------------------------------------- */
function initPointerFx() {
  if (!finePointer) return;
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest("[data-card]");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  if (reduced) return;
  $$("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.22);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* ---------------------------------------------------------------
   Animations GSAP
   --------------------------------------------------------------- */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const outer = document.createElement("span"); outer.className = "split-word";
          const inner = document.createElement("span"); inner.textContent = part;
          outer.appendChild(inner); frag.appendChild(outer);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    });
  };
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  walk(el);
  $$(".split-word", el).forEach((w) => w.setAttribute("aria-hidden", "true"));
}

function heroIntro() {
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.to("[data-hero-line]", { y: 0, duration: 1.4, stagger: 0.12 }, 0.15)
    .fromTo("[data-hero-item]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.45)
    .from("[data-hud]", { opacity: 0, x: 30, duration: 1.2 }, 0.9)
    .from(".scroll-cue", { opacity: 0, duration: 1 }, 1.2)
    .from(".nav__inner", { opacity: 0, y: -16, duration: 1 }, 0.3);

  // parallaxe du contenu du hero, sur grand écran seulement
  gsap.matchMedia().add("(min-width: 861px)", () => {
    gsap.to(".hero__content", {
      yPercent: -14, opacity: 0.15, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });
  });
}

function rotator() {
  const items = $$("[data-rotator] > span");
  if (items.length < 2) return;
  items[0].classList.add("is-current");
  if (reduced) return;
  let i = 0;
  // y: 0 neutralise la translation CSS initiale (sinon GSAP la cumule avec yPercent)
  gsap.set(items, { y: 0, yPercent: 110, opacity: 0 });
  gsap.set(items[0], { yPercent: 0, opacity: 1 });
  setInterval(() => {
    const cur = items[i], next = items[(i + 1) % items.length];
    gsap.to(cur, { yPercent: -110, opacity: 0, duration: 0.7, ease: "power3.inOut" });
    gsap.fromTo(next, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.inOut" });
    cur.classList.remove("is-current"); next.classList.add("is-current");
    i = (i + 1) % items.length;
  }, 2600);
}

function counters() {
  $$("[data-count]").forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    const fmt = (v) => pre + v.toFixed(dec).replace(".", ",") + suf;
    if (reduced) { el.textContent = fmt(end); return; }
    el.textContent = fmt(0);
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.to(obj, { v: end, duration: 1.8, ease: "power2.out", onUpdate: () => (el.textContent = fmt(obj.v)) }),
    });
  });
}

function reveals() {
  $$("[data-split]").forEach((el) => {
    splitWords(el);
    gsap.from($$(".split-word > span", el), {
      yPercent: 105, duration: 1.1, ease: "expo.out", stagger: 0.045,
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });

  ScrollTrigger.batch("[data-reveal]", {
    start: "top 90%",
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.08, overwrite: true }),
  });

  // cartes projets : apparition décalée
  ScrollTrigger.batch(".bento .card", {
    start: "top 88%",
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 60, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: "expo.out", stagger: 0.1 }),
  });
  gsap.set(".bento .card", { opacity: 0 });

  ScrollTrigger.batch(".repo", {
    start: "top 92%",
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 }),
  });
  gsap.set(".repo", { opacity: 0 });

  // barres de résultats
  gsap.from(".bar__fill", {
    scaleX: 0, duration: 1.6, ease: "expo.out", stagger: 0.15,
    scrollTrigger: { trigger: "[data-results]", start: "top 80%" },
  });

  // frise : trait qui se dessine au défilement
  const tl = $("[data-timeline]");
  if (tl) {
    gsap.fromTo(tl, { "--progress": 0 }, {
      "--progress": 1, ease: "none",
      scrollTrigger: { trigger: tl, start: "top 75%", end: "bottom 60%", scrub: 0.6 },
    });
  }

  // barre de progression globale
  gsap.to(".scroll-progress span", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  // marquee : accélère légèrement selon la vitesse de défilement
  const track = $(".marquee__track");
  if (track) {
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: (self) => {
        const v = Math.min(4, 1 + Math.abs(self.getVelocity()) / 800);
        track.getAnimations().forEach((a) => (a.playbackRate = v));
      },
    });
  }
}

/* Partitions floues : réglage manuel (valeurs réelles du contrôleur)
   puis partition de Ruspini illustrative après optimisation. */
function membership() {
  const svg = $("[data-mf]");
  if (!svg) return;
  const X = (m) => 20 + ((m - 0.5) / 4.5) * 370, Y0 = 120, Y1 = 20;
  const manual = [[0.5, 0.5, 0.8, 1.2], [0.8, 1.2, 1.2, 2.0], [1.5, 2.5, 2.5, 3.5], [3.0, 3.5, 5, 5]];
  const optimised = [[0.5, 0.5, 0.75, 1.15], [0.75, 1.15, 1.15, 1.9], [1.15, 1.9, 1.9, 3.1], [1.9, 3.1, 5, 5]];
  const paths = $$(".mf__set", svg);
  const state = $("[data-mf-state]");
  const draw = (k) => paths.forEach((p, i) => {
    const v = manual[i].map((a, j) => a + (optimised[i][j] - a) * k);
    p.setAttribute("d", `M${X(v[0])} ${Y0} L${X(v[1])} ${Y1} L${X(v[2])} ${Y1} L${X(v[3])} ${Y0} Z`);
  });
  draw(0);
  if (reduced) return;
  const o = { k: 0 };
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.4, yoyo: true, paused: true });
  tl.to(o, {
    k: 1, duration: 2.2, ease: "power2.inOut", onUpdate: () => {
      draw(o.k);
      const opt = o.k > 0.5;
      state.textContent = opt ? "après PSO" : "réglage manuel";
      state.classList.toggle("is-opt", opt);
    },
  });
  ScrollTrigger.create({ trigger: svg, start: "top 85%", end: "bottom top", onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
}

function initSmoothScroll() {
  if (reduced || typeof window.Lenis === "undefined") return;
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------------------------------------------------------------
   Démarrage
   --------------------------------------------------------------- */
renderRepos();
duplicateMarquee();
initNav();

initSlam($("[data-slam]"), {
  pose: $("[data-hud-pose]"), map: $("[data-hud-map]"), safety: $("[data-hud-safety]"), title: $(".hud__title"),
});
initVisuals();
initFlagship();
cardVideos();

/* Vidéos des cartes : muettes, en boucle et lancées par l'attribut autoplay (elles bougent même si ce script
   arrive en retard). Ici : badge synchronisé avec la partie montrée, pause hors de l'écran, reprise à l'écran.
   Si le navigateur refuse la lecture (économie d'énergie), les commandes s'affichent. Moins d'animations demandé :
   aucune lecture automatique (déjà retirée dans la page), commandes visibles. */
function cardVideos() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$("video[data-video]").forEach((video) => {
    const label = video.parentElement.querySelector("[data-video-label]");
    const chapters = JSON.parse(video.dataset.chapters || "[]");
    if (label && chapters.length) {
      video.addEventListener("timeupdate", () => {
        let current = chapters[0][1];
        for (const [t, text] of chapters) if (video.currentTime >= t) current = text;
        if (label.textContent !== current) label.textContent = current;
      });
    }
    if (still) { video.autoplay = false; video.pause(); video.controls = true; return; }
    const play = () => video.play().catch(() => { video.controls = true; });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) play();
      else video.pause();
    }, { threshold: 0.25 }).observe(video);
  });
}

if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger);
  if (window.Flip) gsap.registerPlugin(window.Flip);
  initSmoothScroll();
  if (!reduced) { heroIntro(); reveals(); }
  rotator();
  counters();
  membership();
  initPointerFx();
  window.addEventListener("load", () => ScrollTrigger.refresh());
} else {
  $$("[data-count]").forEach((el) => {
    const dec = parseInt(el.dataset.decimals || "0", 10);
    el.textContent = (el.dataset.prefix || "") + parseFloat(el.dataset.count).toFixed(dec).replace(".", ",") + (el.dataset.suffix || "");
  });
  $("[data-rotator] > span")?.classList.add("is-current");
}

if (location.hash.length > 1) setTimeout(() => scrollToHash(location.hash), 300);
