/* ============================================================
   TRIYUGNARAYAN GROUP LLP — interactions & animations
   Vanilla JS. Three.js loaded via CDN only on pages with #hero-webgl.
   ============================================================ */
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  document.querySelectorAll("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---------- Navbar scroll + mobile toggle ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 24);
    const prog = document.getElementById("scroll-progress");
    if (prog) {
      const h = document.documentElement;
      const pct = (h.scrollTop || document.body.scrollTop) / (h.scrollHeight - h.clientHeight);
      prog.style.width = (pct * 100).toFixed(2) + "%";
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => links.classList.toggle("open"));
    links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
  }

  /* ---------- Reveal on scroll ---------- */
  const revs = document.querySelectorAll(".reveal");
  if (revs.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.14 });
    revs.forEach(r => io.observe(r));
  }

  /* ---------- Animated counters ---------- */
  const nums = document.querySelectorAll("[data-count]");
  if (nums.length) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = parseFloat(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const dur = 1600; const t0 = performance.now();
        const step = (now) => {
          const p = Math.min((now - t0) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = target * eased;
          el.textContent = (target % 1 ? val.toFixed(1) : Math.round(val).toLocaleString()) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        cio.unobserve(el);
      });
    }, { threshold: 0.6 });
    nums.forEach(n => cio.observe(n));
  }

  /* ---------- Service card cursor glow ---------- */
  document.querySelectorAll(".svc-card").forEach(card => {
    card.addEventListener("pointermove", (ev) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100) + "%");
      card.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100) + "%");
    });
  });

  /* ---------- 2D particle network background ---------- */
  const pc = document.getElementById("particle-canvas");
  if (pc && !reduce) {
    const ctx = pc.getContext("2d");
    let w, h, dpr, pts = [];
    const COUNT = () => Math.min(90, Math.floor(window.innerWidth / 18));
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = pc.width = innerWidth * dpr; h = pc.height = innerHeight * dpr;
      pc.style.width = innerWidth + "px"; pc.style.height = innerHeight + "px";
    };
    const seed = () => {
      pts = Array.from({ length: COUNT() }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .18 * dpr, vy: (Math.random() - .5) * .18 * dpr,
        r: (Math.random() * 1.6 + .6) * dpr
      }));
    };
    resize(); seed();
    let raf;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = "rgba(52,209,255,.7)"; ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j]; const dx = p.x - q.x, dy = p.y - q.y;
          const dist = Math.hypot(dx, dy); const max = 150 * dpr;
          if (dist < max) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(0,245,212,${(1 - dist / max) * .18})`;
            ctx.lineWidth = dpr * .6; ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { cancelAnimationFrame(raf); resize(); seed(); tick(); }, 200); });
  }

  /* ---------- Three.js hero: rotating DNA-helix / node sphere ---------- */
  const heroMount = document.getElementById("hero-webgl");
  function initHero() {
    if (!heroMount || reduce || typeof THREE === "undefined") return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, heroMount.clientWidth / heroMount.clientHeight, 0.1, 100);
    camera.position.z = 16;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(heroMount.clientWidth, heroMount.clientHeight);
    heroMount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Double-helix of glowing spheres
    const turns = 26, radius = 3.4, gap = 0.52;
    const cA = new THREE.Color(0x00f5d4), cB = new THREE.Color(0x8b5cff), cMid = new THREE.Color(0x34d1ff);
    const geo = new THREE.SphereGeometry(0.14, 12, 12);
    const strandA = [], strandB = [];
    for (let i = 0; i < turns; i++) {
      const a = i * 0.5;
      const y = (i - turns / 2) * gap;
      const t = i / turns;
      const mkColor = (base) => base.clone().lerp(cMid, Math.sin(t * Math.PI));
      const m1 = new THREE.MeshBasicMaterial({ color: mkColor(cA) });
      const m2 = new THREE.MeshBasicMaterial({ color: mkColor(cB) });
      const s1 = new THREE.Mesh(geo, m1);
      const s2 = new THREE.Mesh(geo, m2);
      s1.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
      s2.position.set(Math.cos(a + Math.PI) * radius, y, Math.sin(a + Math.PI) * radius);
      group.add(s1); group.add(s2); strandA.push(s1); strandB.push(s2);
      // rungs every 2
      if (i % 2 === 0) {
        const rungGeo = new THREE.BufferGeometry().setFromPoints([s1.position, s2.position]);
        const rung = new THREE.Line(rungGeo, new THREE.LineBasicMaterial({ color: 0x1f6f8c, transparent: true, opacity: 0.5 }));
        group.add(rung);
      }
    }

    // floating particles
    const pGeo = new THREE.BufferGeometry();
    const N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i*3] = (Math.random() - .5) * 30;
      pos[i*3+1] = (Math.random() - .5) * 24;
      pos[i*3+2] = (Math.random() - .5) * 24;
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x34d1ff, size: 0.06, transparent: true, opacity: 0.6 }));
    scene.add(particles);

    group.rotation.z = 0.18;
    let mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / innerWidth - .5);
      ty = (e.clientY / innerHeight - .5);
    });

    const clock = new THREE.Clock();
    const animate = () => {
      const el = clock.getElapsedTime();
      group.rotation.y = el * 0.35;
      particles.rotation.y = el * 0.04;
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      group.rotation.x = my * 0.5;
      camera.position.x = mx * 4;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();

    window.addEventListener("resize", () => {
      if (!heroMount.clientWidth) return;
      camera.aspect = heroMount.clientWidth / heroMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(heroMount.clientWidth, heroMount.clientHeight);
    });
  }
  // Wait for THREE (script may load after)
  if (heroMount) {
    if (typeof THREE !== "undefined") initHero();
    else window.addEventListener("load", initHero);
  }
})();
