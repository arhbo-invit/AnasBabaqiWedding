(function () {
  "use strict";
  const C = window.WEDDING || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------- helpers ---------------- */
  const AR = "٠١٢٣٤٥٦٧٨٩";
  const num = (v) => (C.arabicDigits ? String(v).replace(/\d/g, (d) => AR[d]) : String(v));
  const pctText = (v) => (C.arabicDigits ? num(v) + "٪" : v + "%");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (fn) => { try { return fn(); } catch (e) { return null; } };

  /* ---------------- guest from link: ?n=الاسم&g=رقم ---------------- */
  const params = new URLSearchParams(location.search);
  const guestName = (params.get("n") || params.get("name") || "").trim().slice(0, 60);
  const guestId = (params.get("g") || params.get("id") || "").trim().slice(0, 40);
  let currentName = guestName;           // may be replaced by the name stored in the Google Sheet
  const storeKey = "wedding-rsvp:" + (guestId || guestName || "anon");

  /* ---------------- date parts (fixed to the wedding's own timezone) ---------------- */
  const [y, m, d] = (C.dateISO || "").slice(0, 10).split("-").map(Number);
  const noonUTC = new Date(Date.UTC(y, m - 1, d, 12));
  const fmt = (opts, loc = "ar") => new Intl.DateTimeFormat(loc + (C.arabicDigits ? "" : "-u-nu-latn"), { timeZone: "UTC", ...opts }).format(noonUTC);
  const weekday = fmt({ weekday: "long" });
  const month = fmt({ month: "long" });
  const dateLong = `${num(d)} ${month} ${num(y)}`;
  const hijri = C.showHijri ? safe(() => new Intl.DateTimeFormat(C.arabicDigits ? "ar-SA-u-ca-islamic-umalqura" : "ar-SA-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(noonUTC)) : "";

  /* ---------------- fill text ---------------- */
  const pill = $("#guestPill");
  function setGuest(name) {
    currentName = String(name || "").trim();
    $$("[data-guest]").forEach((el) => (el.textContent = currentName));
    pill.firstChild.textContent = (C.guestTitle || "الفاضل") + " / ";
    pill.classList.remove("pending");
    pill.style.display = currentName ? "" : "none";
  }
  setGuest(guestName);
  if (!guestName && guestId && C.sheetApi) { pill.style.display = ""; pill.classList.add("pending"); } // name is on its way

  // schedule (reception, dinner, ...)
  const schedEl = $("#schedule");
  (C.schedule || []).forEach((it) => {
    const d = document.createElement("div");
    d.className = "sched";
    d.innerHTML = `<b>${esc(it.label)}</b><span>${esc(it.time)}</span>`;
    schedEl.appendChild(d);
  });
  if (!(C.schedule || []).length) schedEl.style.display = "none";
  $$("[data-bind]").forEach((el) => {
    const v = C[el.dataset.bind];
    if (v == null || v === "") el.style.display = "none";
    else el.textContent = v;
  });
  $("#dWeekday").textContent = `يوم ${weekday}`;
  $("#dGreg").textContent = dateLong;
  if (hijri) $("#dHijri").textContent = hijri.replace(/\s*هـ$/, "") + "هـ"; else $("#dHijri").style.display = "none";
  const mapLink = $("#mapLink");
  if (C.mapUrl) mapLink.href = C.mapUrl; else { mapLink.removeAttribute("href"); $(".map-hint").style.display = "none"; }
  if (C.background) $(".bg").style.backgroundImage = `url("${C.background}")`;
  document.title = `دعوة زفاف | ${C.groom}`;

  /* ---------------- image layers ---------------- */
  const POS = ["top", "right", "bottom", "left", "width", "height"];
  $$("[data-layers]").forEach((sec) => {
    const list = (C.layers || {})[sec.dataset.layers] || [];
    list.forEach((L) => {
      if (!L || !L.src) return;
      const host = sec.querySelector(L.z === "front" ? ".layers-front" : ".layers-back");
      if (!host) return;
      const w = document.createElement("div");
      w.className = "layer" + (L.full ? " full" : "") + (L.motion && L.motion !== "none" ? " m-" + L.motion : "");
      if (!L.full) POS.forEach((k) => L[k] != null && (w.style[k] = L[k]));
      const t = [];
      if (L.rotate) t.push(`rotate(${L.rotate}deg)`);
      if (L.flip) t.push("scaleX(-1)");
      if (t.length) w.style.transform = t.join(" ");
      w.style.setProperty("--o", L.opacity != null ? L.opacity : 1);
      const img = new Image();
      img.alt = ""; img.decoding = "async"; img.src = L.src;
      w.appendChild(img);
      host.appendChild(w);
    });
  });

  /* ---------------- music (optional) ---------------- */
  const music = $("#music"), musicBtn = $("#musicBtn");
  if (C.music) {
    music.src = C.music;
    musicBtn.hidden = false;
    musicBtn.addEventListener("click", () => {
      if (music.paused) { music.play().catch(() => {}); musicBtn.classList.remove("off"); }
      else { music.pause(); musicBtn.classList.add("off"); }
    });
  }

  /* ---------------- sections: reveal + dots + next ---------------- */
  const pagesEl = $("#pages"), dotsEl = $("#dots");
  const sections = $$(".page");
  dotsEl.innerHTML = sections.map(() => "<b></b>").join("");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in-view");
      const idx = sections.indexOf(e.target);
      $$("b", dotsEl).forEach((b, i) => b.classList.toggle("on", i === idx));
    });
  }, { root: pagesEl, threshold: 0.4 });
  sections.forEach((s) => io.observe(s));
  $$("[data-next]").forEach((btn) => btn.addEventListener("click", () => {
    const next = btn.closest(".page").nextElementSibling;
    if (next) next.scrollIntoView({ behavior: "smooth" });
  }));

  /* ---------------- Google Sheet API (Apps Script web app) ---------------- */
  const DEBUG = params.get("debug") === "1";
  const dbg = (msg) => {
    if (!DEBUG) return;
    let box = $("#dbg");
    if (!box) { box = document.createElement("pre"); box.id = "dbg"; box.dir = "ltr";
      box.style.cssText = "position:fixed;z-index:99;left:8px;right:8px;bottom:8px;max-height:40vh;overflow:auto;margin:0;padding:10px;font:12px/1.5 monospace;background:rgba(0,0,0,.8);color:#9f9;border-radius:10px;white-space:pre-wrap";
      document.body.appendChild(box); }
    box.textContent += msg + "\n";
  };
  dbg(`sheetApi: ${C.sheetApi ? "SET" : "EMPTY ← add it in config.js"}\ng (code): ${guestId || "(none in link)"}\nn (name): ${guestName || "(none in link)"}`);

  const apiUrl = (q) => C.sheetApi + (C.sheetApi.includes("?") ? "&" : "?") + new URLSearchParams({ g: guestId, ...q });
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]); }
  // JSONP fallback for in-app browsers / blockers that refuse cross-site fetch
  function jsonp(q) {
    return new Promise((resolve, reject) => {
      const cb = "__wed" + Date.now() + Math.floor(Math.random() * 1e4);
      const s = document.createElement("script");
      const done = (v, err) => { delete window[cb]; s.remove(); err ? reject(err) : resolve(v); };
      window[cb] = (data) => done(data);
      s.onerror = () => done(null, new Error("jsonp failed"));
      s.src = apiUrl({ ...q, callback: cb });
      document.head.appendChild(s);
      setTimeout(() => window[cb] && done(null, new Error("jsonp timeout")), 15000);
    });
  }
  async function api(q) {
    if (!C.sheetApi || !guestId) return null;
    try {
      const r = await withTimeout(fetch(apiUrl(q), { redirect: "follow", cache: "no-store" }), 12000);
      const j = await r.json(); dbg(`${q.action} (fetch) → ${JSON.stringify(j)}`); return j;
    } catch (e) {
      dbg(`${q.action} fetch failed: ${e.message} → trying JSONP`);
      try { const j = await jsonp(q); dbg(`${q.action} (jsonp) → ${JSON.stringify(j)}`); return j; }
      catch (e2) { dbg(`${q.action} jsonp failed: ${e2.message}`); return null; }
    }
  }

  /* ---------------- RSVP slider ---------------- */
  const PHRASES = {
    0: "للأسف… لن أتمكّن من الحضور",
    10: "احتمال ضعيف… لكن القلب حاضر",
    20: "صعبة… لكنّي لن أقول لا",
    30: "سأحاول قدر استطاعتي",
    40: "الظروف تحكم… وسأبذل جهدي",
    50: "بين بين… والخيرة فيما اختاره الله",
    60: "أميل إلى الحضور",
    70: "على الأغلب سأكون هناك",
    80: "شبه مؤكد… احجزوا لي مكاناً",
    90: "لن يمنعني إلا ظرفٌ قاهر",
    100: "بإذن الله، سأكون حاضراً",
  };
  const range = $("#chance"), pctEl = $("#pct"), phraseEl = $("#phrase"), gFill = $("#gFill");
  const CIRC = 2 * Math.PI * 52;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  let lastV = null;
  function updateMeter() {
    const v = +range.value;
    range.style.setProperty("--p", v + "%");
    pctEl.textContent = pctText(v);
    phraseEl.textContent = PHRASES[v] || "";
    gFill.style.strokeDashoffset = String(CIRC * (1 - Math.max(v, 1) / 100));
    // muted stone -> white -> soft green
    const c = v < 60 ? mix([200, 196, 186], [255, 255, 255], v / 60) : mix([255, 255, 255], [178, 232, 196], (v - 60) / 40);
    gFill.style.stroke = pctEl.style.color = `rgb(${c})`;
    if (lastV !== null && lastV !== v && navigator.vibrate) navigator.vibrate(6);
    lastV = v;
  }
  range.addEventListener("input", updateMeter);

  /* ---------------- letters ---------------- */
  function letterFor(v) {
    const n = currentName ? `<strong>${esc(currentName)}</strong>، ` : "";
    const when = `${weekday} ${dateLong}`;
    const first = (C.schedule || [])[0];
    const at = [first ? `${first.label} ${first.time}` : "", C.venue ? "في " + C.venue : "", C.city].filter(Boolean).join("، ");
    if (v === 0) return {
      eyebrow: "وصلنا ردّكم",
      title: "عذركم مقبول",
      body: [
        `${n}نتفهّم تماماً أن الظروف لا تسير دائماً كما نحب، ولا عتب على المحب.`,
        "سنفتقد وجودكم بيننا تلك الليلة، ودعواتكم الصادقة تصلنا أينما كنتم، وهي خير هدية.",
        "وإن تغيّرت الظروف، فمكانكم محفوظ والباب مفتوح حتى آخر لحظة.",
      ],
    };
    if (v <= 40) return {
      eyebrow: "رسالة خاصة",
      title: "نرجو أن نراكم",
      body: [
        `${n}شكراً لصراحتكم، فهي من المحبة.`,
        `نعلم أن الأمر غير مؤكّد بعد (${pctText(v)})، ويبقى الأمل كبيراً، فالمناسبة لا تكتمل إلا بأهلها.`,
        `مكانكم محفوظ، ونسأل الله أن ييسّر لكم الحضور ${when}.`,
      ],
    };
    if (v <= 60) return {
      eyebrow: "رسالة خاصة",
      title: "نصف الطريق",
      body: [
        `${n}يسعدنا أن احتمال حضوركم ${pctText(v)}… والنصف الآخر نتركه للدعاء.`,
        "تلك الليلة تعني لنا الكثير، ووجودكم فيها له قيمة لا تُقدّر.",
        `نترقّبكم ${when}${at ? "، " + at : ""}.`,
      ],
    };
    if (v < 100) return {
      eyebrow: "رسالة خاصة",
      title: "بانتظاركم",
      body: [
        `${n}خبرٌ يسرّنا، وحضوركم المرتقب يزيد المناسبة بهجةً وقدراً.`,
        "نسأل الله أن ييسّر أموركم ويجمعنا بكم على خيرٍ وفرح.",
        `موعدنا ${when}${at ? "، " + at : ""}.`,
      ],
    };
    return {
      eyebrow: "رسالة خاصة",
      title: "حيّاكم الله",
      body: [
        `${n}حضوركم شرفٌ لنا، وشكراً لأنكم اخترتم أن تكونوا معنا في هذه المناسبة.`,
        "المجلس مجلسكم، والليلة تكتمل بوجود أهل الطيب والوفاء.",
        `نراكم ${when}${at ? "، " + at : ""}.`,
      ],
    };
  }

  const form = $("#rsvpForm"), letter = $("#letter"), card = $("#rsvpCard");
  function showLetter(v, animate) {
    const L = letterFor(v);
    $("#lEyebrow").textContent = L.eyebrow;
    $("#lTitle").textContent = L.title;
    $("#lBody").innerHTML = L.body.map((p) => `<p>${p}</p>`).join("");
    $$(".letter-body p", letter).forEach((p, i) => (p.style.transitionDelay = 0.2 + i * 0.3 + "s"));
    $(".sign", letter).style.transitionDelay = 0.2 + L.body.length * 0.3 + "s";
    letter.classList.remove("show");
    form.hidden = true;
    letter.hidden = false;
    requestAnimationFrame(() => setTimeout(() => letter.classList.add("show"), animate ? 60 : 0));
    if (animate) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------------- submit ---------------- */
  const sendBtn = $("#sendBtn");
  sendBtn.addEventListener("click", async () => {
    const v = +range.value;
    sendBtn.disabled = true;
    sendBtn.textContent = "جارٍ الإرسال…";
    safe(() => localStorage.setItem(storeKey, JSON.stringify({ v, t: Date.now() })));
    await api({ action: "reply", chance: String(v) });
    sendBtn.disabled = false;
    sendBtn.textContent = "تحديث الرد";
    showLetter(v, true);
  });
  $("#editBtn").addEventListener("click", () => {
    letter.hidden = true;
    form.hidden = false;
  });

  /* restore previous answer */
  const saved = safe(() => JSON.parse(localStorage.getItem(storeKey) || "null"));
  if (saved && typeof saved.v === "number") {
    range.value = saved.v;
    sendBtn.textContent = "تحديث الرد";
    showLetter(saved.v, false);
  }
  updateMeter();

  /* ---------------- load guest from the sheet + count the open ---------------- */
  if (guestId && C.sheetApi) {
    const k = "wedding-opened:" + guestId;
    const first = !safe(() => sessionStorage.getItem(k));   // count once per visit, not on every refresh
    api({ action: first ? "open" : "guest" }).then((res) => {
      if (!res || !res.ok) {
        dbg(res ? "code not found in column A of the Guests sheet" : "could not reach the sheet");
        if (!guestName) setGuest("");
        return;
      }
      if (first) safe(() => sessionStorage.setItem(k, "1"));
      if (res.name) setGuest(res.name);          // the sheet is the source of truth for the name
      // answered before on another device? show their letter
      if (!saved && res.chance !== "" && res.chance != null && !isNaN(+res.chance)) {
        range.value = +res.chance; updateMeter();
        sendBtn.textContent = "تحديث الرد";
        showLetter(+res.chance, false);
      } else if (saved && !letter.hidden) {
        showLetter(saved.v, false);   // refresh letter with the real name
      }
    });
  }
})();
