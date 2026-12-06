/* Live background: layered marble scene with scroll parallax, depth tilt, idle motion,
   an opening reveal, drifting light motes, a marble sheen and a soft glow over the valley.
   All settings live in config.js → scene. */
(() => {
  const C = window.WEDDING || {};
  const S = C.scene;
  const bg = document.querySelector(".bg");
  const pages = document.getElementById("pages");
  if (!bg) return;
  if (C.background) bg.style.backgroundImage = `url("${C.background}")`;
  if (!S || !Array.isArray(S.layers) || !S.layers.length) return;

  const live = Object.assign({ intro: true, particles: true, sheen: true, glow: true, tilt: true }, S.live || {});
  const [AW, AH] = S.art || [941, 1672];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rng = (v, d) => (Array.isArray(v) ? v : v == null ? [d, d] : [d, v]);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const smooth = (t) => t * t * (3 - 2 * t);

  /* ---------- build ---------- */
  bg.classList.add("live");
  const make = (cls, parent = bg) => parent.appendChild(Object.assign(document.createElement("div"), { className: cls }));
  if (live.sheen && !still) make("sheen");
  // the plain marble is drawn at the same scale as the decorations, once per group, cross-faded in the middle
  const baseB = make("base base-bottom"), baseT = make("base base-top");
  [baseB, baseT].forEach((b) => { b.style.aspectRatio = `${AW} / ${AH}`; if (C.background) b.style.backgroundImage = `url("${C.background}")`; });
  const groups = { bottom: make("scene scene-bottom"), top: make("scene scene-top") };
  [groups.bottom, groups.top].forEach((g) => (g.style.aspectRatio = `${AW} / ${AH}`));
  const glow = live.glow ? make("glow", groups.bottom) : null;

  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const loads = [];
  const layers = S.layers.filter((L) => L && L.src).map((L, i) => {
    const el = make("sl", groups[L.g === "bottom" ? "bottom" : "top"]);
    el.style.left = (L.left || 0) + "%";
    el.style.top = (L.top || 0) + "%";
    el.style.width = (L.width || 100) + "%";
    el.style.transformOrigin = L.origin || "50% 50%";
    const img = new Image();
    img.alt = ""; img.decoding = "async"; img.draggable = false;
    loads.push(new Promise((ok) => { img.onload = img.onerror = ok; }));
    img.src = L.src;
    el.appendChild(img);
    const land = (L.src || "").includes("land");
    return {
      el, land, depth: L.depth == null ? 0.5 : L.depth, idle: L.idle || "",
      x: rng(L.x, 0), y: rng(L.y, 0), r: rng(L.r, 0), s: rng(L.s, 1), o: rng(L.o, 1),
      phase: rand() * Math.PI * 2, dur: 7 + rand() * 5, amp: 1.1 + rand() * 0.9,
      delay: land ? 0.15 + i * 0.12 : 0.35 + rand() * 0.6,
    };
  });

  /* ---------- light motes ---------- */
  let motes = null;
  if (live.particles && !still) {
    const cv = Object.assign(document.createElement("canvas"), { className: "motes" });
    bg.appendChild(cv);
    const ctx = cv.getContext("2d");
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sg = sprite.getContext("2d"), gr = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(206,170,108,.95)"); gr.addColorStop(0.35, "rgba(214,184,130,.45)"); gr.addColorStop(1, "rgba(214,184,130,0)");
    sg.fillStyle = gr; sg.fillRect(0, 0, 32, 32);
    const N = 34, list = [];
    let w = 0, h = 0, dpr = 1;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = bg.clientWidth; h = bg.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
    };
    const spawn = (m, fresh) => Object.assign(m, {
      x: Math.random() * w, y: fresh ? Math.random() * h : h + 10,
      r: 2 + Math.random() * 5, vy: 5 + Math.random() * 11, sway: 6 + Math.random() * 14,
      ph: Math.random() * 6.3, tw: 0.6 + Math.random() * 1.4, d: 0.3 + Math.random() * 0.7,
    });
    size(); for (let i = 0; i < N; i++) list.push(spawn({}, true));
    addEventListener("resize", size);
    motes = (t, dt, p, tx, ty) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const m of list) {
        m.y -= m.vy * dt;
        if (m.y < -20) spawn(m, false);
        const x = m.x + Math.sin(t * 0.4 + m.ph) * m.sway + tx * 14 * m.d;
        const y = m.y - p * 60 * m.d + ty * 10 * m.d;
        ctx.globalAlpha = (0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * m.tw + m.ph))) * Math.min(1, (h - m.y) / 120);
        ctx.drawImage(sprite, x - m.r, y - m.r, m.r * 2, m.r * 2);
      }
      ctx.globalAlpha = 1;
    };
  }

  /* ---------- inputs: scroll + tilt / pointer ---------- */
  let pT = 0, pC = 0;                         // scroll progress target / current
  const tilt = { x: 0, y: 0, tx: 0, ty: 0, src: "" };
  const readScroll = () => { pT = pages ? Math.min(1, Math.max(0, pages.scrollTop / (pages.clientHeight || 1))) : 0; };
  if (pages) pages.addEventListener("scroll", readScroll, { passive: true });
  if (live.tilt && !still) {
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      tilt.src = "mouse";
      tilt.tx = (e.clientX / innerWidth - 0.5) * 2;
      tilt.ty = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
    let base = null;
    addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (!base) base = { g: e.gamma, b: e.beta };
      tilt.src = "device";
      tilt.tx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 18));
      tilt.ty = Math.max(-1, Math.min(1, (e.beta - base.b) / 18));
      base.g += (e.gamma - base.g) * 0.004; base.b += (e.beta - base.b) * 0.004;   // slowly re-centre
    }, { passive: true });
  }

  /* ---------- frame ---------- */
  let W = 0, H = 0;
  const measure = () => { W = groups.top.clientWidth; H = groups.top.clientHeight; };
  measure(); addEventListener("resize", measure);

  let start = 0, last = 0;
  const frame = (now) => {
    const t = now / 1000;
    if (!start) start = t;
    const dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    const el = t - start;
    pC += (pT - pC) * Math.min(1, dt * 7);
    if (!tilt.src) { tilt.tx = Math.sin(t / 9) * 0.35; tilt.ty = Math.cos(t / 11) * 0.25; }   // gentle autonomous drift
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 3);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 3);
    const p = smooth(pC);
    for (const L of layers) {
      const q = live.intro ? ease(Math.min(1, Math.max(0, (el - L.delay) / 1.6))) : 1;
      let x = lerp(L.x[0], L.x[1], p) * W / 100;
      let y = lerp(L.y[0], L.y[1], p) * H / 100;
      let r = lerp(L.r[0], L.r[1], p);
      let s = lerp(L.s[0], L.s[1], p);
      x += tilt.x * L.depth * -10; y += tilt.y * L.depth * -6;
      const w = (t / L.dur) * Math.PI * 2 + L.phase;
      if (L.idle === "sway") { r += Math.sin(w) * L.amp; y += Math.sin(w * 0.5) * 1.5; }
      else if (L.idle === "palm") { r += Math.sin(w * 1.4) * 1.2 + Math.sin(w * 3.1) * 0.35; }
      else if (L.idle === "drift") { x += Math.sin(w) * 7; y += Math.sin(w * 1.3) * 5; r += Math.sin(w * 0.8) * 9; }
      // opening: leaves unfold from the edges, the valley rises into place
      if (q < 1) {
        const k = 1 - q;
        if (L.idle === "drift") { /* the loose leaf only fades in */ }
        else if (L.land) y += k * H * 0.02 * (0.5 + L.depth);
        else { x += k * (L.x[1] || 0) * 0.9 * W / 100; y += k * (L.y[1] || 0) * 0.5 * H / 100; r += k * (L.r[1] || 0) * 1.4; s *= 1 - k * 0.06; }
      }
      L.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
      L.el.style.opacity = (q * lerp(L.o[0], L.o[1], p)).toFixed(3);
    }
    if (glow) {
      const far = layers[0];
      glow.style.transform = far ? far.el.style.transform.replace(/rotate\([^)]*\)\s*/, "") : "";
      glow.style.opacity = far ? far.el.style.opacity : 1;
    }
    if (motes) motes(t, dt, p, tilt.x, tilt.y);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  };
  let raf = 0;
  const run = () => { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); };

  if (still) {                                   // reduced motion: static, fully composed scene
    layers.forEach((L) => (L.el.style.opacity = 1));
    return;
  }
  layers.forEach((L) => (L.el.style.opacity = 0));
  readScroll();
  Promise.race([Promise.all(loads), new Promise((ok) => setTimeout(ok, 2500))]).then(() => { measure(); run(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) run(); });
  window.__scene = { layers, get progress() { return pC; } };
})();
