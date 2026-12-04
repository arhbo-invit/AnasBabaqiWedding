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

  /* ---------------- guest from link: ?n=الاسم&g=رقم ---------------- */
  const params = new URLSearchParams(location.search);
  const guestName = (params.get("n") || params.get("name") || "").trim().slice(0, 60);
  const guestId = (params.get("g") || params.get("id") || "").trim().slice(0, 40);
  const displayName = guestName || C.defaultGuestName || "ضيفنا العزيز";
  const storeKey = "wedding-rsvp:" + (guestId || guestName || "anon");

  /* ---------------- date parts (fixed to the wedding's own timezone) ---------------- */
  const target = new Date(C.dateISO);
  const [y, m, d] = (C.dateISO || "").slice(0, 10).split("-").map(Number);
  const noonUTC = new Date(Date.UTC(y, m - 1, d, 12));
  const fmt = (opts, loc = "ar") => new Intl.DateTimeFormat(loc + (C.arabicDigits ? "" : "-u-nu-latn"), { timeZone: "UTC", ...opts }).format(noonUTC);
  const weekday = fmt({ weekday: "long" });
  const month = fmt({ month: "long" });
  const dateLong = `${num(d)} ${month} ${num(y)}`;
  const hasBride = !!(C.bride && String(C.bride).trim());
  const couple = hasBride ? `${C.groom} و${C.bride}` : C.groom;
  let hijriShort = "";
  try {
    if (C.showHijri) {
      const parts = {};
      new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" })
        .formatToParts(noonUTC).forEach((p) => (parts[p.type] = p.value));
      const hy = parseInt(parts.year, 10);
      if (hy) hijriShort = `${num(+parts.day)} / ${num(+parts.month)} / ${num(hy)}هـ`;
    }
  } catch (e) { hijriShort = ""; }

  /* ---------------- fill text ---------------- */
  $$("[data-guest]").forEach((el) => (el.textContent = displayName));
  $$("[data-bind]").forEach((el) => {
    const v = C[el.dataset.bind];
    if (v == null || v === "") el.style.display = "none";
    else el.textContent = v;
  });
  if (!hasBride) $("#amp").style.display = "none";
  $("#dWeekday").textContent = `يوم ${weekday}`;
  $("#dGreg").textContent = `${num(d)} / ${num(m)} / ${num(y)}م`;
  if (hijriShort) $("#dHijri").textContent = hijriShort; else $("#hijriCell").style.display = "none";
  $("#cdDate").textContent = `${weekday} ${dateLong}`;
  $("#signNames").textContent = hasBride ? `${C.groom} & ${C.bride}` : C.groom;
  $(".note-field > span").firstChild.textContent = hasBride ? "كلمة للعروسين " : "كلمة للمعرس ";
  document.title = `دعوة زواج | ${couple}`;

  /* ---------------- image layers ---------------- */
  const POS = ["top", "right", "bottom", "left", "width", "height"];
  $$("[data-layers]").forEach((sec) => {
    const list = (C.layers || {})[sec.dataset.layers] || [];
    list.forEach((L) => {
      if (!L || !L.src) return;
      const host = sec.querySelector(L.z === "front" ? ".layers-front" : ".layers-back") || sec.querySelector(".layers-back");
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
      img.alt = "";
      img.decoding = "async";
      img.src = L.src;
      w.appendChild(img);
      host.appendChild(w);
    });
  });

  /* ---------------- intro / seal ---------------- */
  if (C.background) $(".bg").style.backgroundImage = `url("${C.background}")`;
  const intro = $("#intro");
  const music = $("#music");
  const musicBtn = $("#musicBtn");
  if (C.music) {
    music.src = C.music;
    musicBtn.hidden = false;
    musicBtn.addEventListener("click", () => {
      if (music.paused) { music.play().catch(() => {}); musicBtn.classList.remove("off"); }
      else { music.pause(); musicBtn.classList.add("off"); }
    });
  }
  $("#openBtn").addEventListener("click", () => {
    $("#app").classList.add("opened");
    intro.classList.add("opening");
    if (C.music) music.play().catch(() => musicBtn.classList.add("off"));
    setTimeout(() => (intro.hidden = true), 1400);
  });

  /* ---------------- sections: reveal + dots + next ---------------- */
  const pagesEl = $("#pages");
  const dotsEl = $("#dots");
  const visibleSections = () => $$(".page").filter((s) => !s.hidden);
  function renderDots() {
    dotsEl.innerHTML = visibleSections().map(() => "<b></b>").join("");
  }
  renderDots();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in-view");
        const idx = visibleSections().indexOf(e.target);
        $$("b", dotsEl).forEach((b, i) => b.classList.toggle("on", i === idx));
      }
    });
  }, { root: pagesEl, threshold: 0.45 });
  $$(".page").forEach((s) => io.observe(s));
  $$("[data-next]").forEach((btn) => btn.addEventListener("click", () => {
    const next = btn.closest(".page").nextElementSibling;
    if (next && !next.hidden) next.scrollIntoView({ behavior: "smooth" });
  }));

  /* ---------------- countdown ---------------- */
  const cd = { D: $("#cdD"), H: $("#cdH"), M: $("#cdM"), S: $("#cdS") };
  function tick() {
    let diff = target - Date.now();
    if (isNaN(diff)) return;
    if (diff <= 0) {
      $("#countdown").hidden = true;
      const done = $("#cdDone");
      done.hidden = false;
      done.textContent = diff > -24 * 3600e3 ? "اليوم هو اليوم الموعود ✦" : "تمّ الزفاف بحمد الله 🤍 شكراً لمحبتكم";
      return;
    }
    const s = Math.floor(diff / 1000);
    cd.D.textContent = num(Math.floor(s / 86400));
    cd.H.textContent = num(Math.floor((s % 86400) / 3600));
    cd.M.textContent = num(Math.floor((s % 3600) / 60));
    cd.S.textContent = num(s % 60);
    setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  tick();

  /* add to calendar (.ics) + map */
  const mapBtn = $("#mapBtn");
  if (C.mapUrl) mapBtn.href = C.mapUrl; else mapBtn.hidden = true;
  $("#calBtn").addEventListener("click", (ev) => {
    ev.preventDefault();
    const z = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = new Date(target.getTime() + 4 * 3600e3);
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wedding//ar", "BEGIN:VEVENT",
      "UID:" + z(target) + "@wedding", "DTSTAMP:" + z(new Date()),
      "DTSTART:" + z(target), "DTEND:" + z(end),
      `SUMMARY:زفاف ${C.groom} و${C.bride}`,
      `LOCATION:${[C.venue, C.city].filter(Boolean).join(" - ")}`,
      C.mapUrl ? "URL:" + C.mapUrl : "",
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:غداً حفل الزفاف", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].filter(Boolean).join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "wedding.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });

  /* ---------------- RSVP slider ---------------- */
  const PHRASES = {
    0: "للأسف… لن أتمكّن من الحضور",
    10: "احتمال ضعيف… لكن القلب حاضر",
    20: "صعبة… لكنّي لن أقول لا",
    30: "سأحاول قدر استطاعتي",
    40: "الظروف تحكم… وسأبذل جهدي",
    50: "بين و بين… والخيرة فيما اختاره الله",
    60: "أميل إلى الحضور",
    70: "على الأغلب سأكون هناك",
    80: "شبه مؤكد… احجزوا لي مكاناً",
    90: "لن يمنعني إلا ظرفٌ قاهر",
    100: "بإذن الله، سأكون حاضراً",
  };
  const range = $("#chance");
  const pctEl = $("#pct");
  const phraseEl = $("#phrase");
  const gFill = $("#gFill");
  const CIRC = 2 * Math.PI * 52;
  function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
  let lastV = null;
  function updateMeter() {
    const v = +range.value;
    range.style.setProperty("--p", v + "%");
    pctEl.textContent = pctText(v);
    phraseEl.textContent = PHRASES[v] || "";
    gFill.style.strokeDashoffset = String(CIRC * (1 - Math.max(v, 1) / 100));
    // sage -> ivory -> soft green
    const c = v < 60 ? mix([141, 149, 126], [239, 238, 233], v / 60) : mix([239, 238, 233], [127, 209, 161], (v - 60) / 40);
    gFill.style.stroke = pctEl.style.color = `rgb(${c})`;
    if (lastV !== null && lastV !== v && navigator.vibrate) navigator.vibrate(6);
    lastV = v;
  }
  range.addEventListener("input", updateMeter);

  /* ---------------- letters ---------------- */
  function letterFor(v) {
    const n = `<strong>${esc(displayName)}</strong>`;
    const when = `${weekday} ${dateLong}`;
    const at = [C.timeText, C.venue ? "في " + C.venue : ""].filter(Boolean).join("، ");
    if (v === 0) return {
      eyebrow: "وصلنا ردّكم",
      title: "عذركم مقبول",
      body: [
        `${n}، نتفهّم تماماً أن الظروف لا تسير دائماً كما نحب، ولا عتب على المحب.`,
        "سنفتقد وجودكم بيننا تلك الليلة، ودعواتكم الصادقة تصلنا أينما كنتم، وهي خير هدية.",
        "وإن تغيّرت الظروف، فمكانكم محفوظ والباب مفتوح حتى آخر لحظة.",
      ],
    };
    if (v <= 40) return {
      eyebrow: "رسالة خاصة",
      title: "نرجو أن نراكم",
      body: [
        `${n}، شكراً لصراحتكم، فهي من المحبة.`,
        `نعلم أن الأمر غير مؤكّد بعد (${pctText(v)})، ويبقى الأمل كبيراً، فالمناسبة لا تكتمل إلا بأهلها.`,
        `مكانكم محفوظ، ونسأل الله أن ييسّر لكم الحضور ${when}.`,
      ],
    };
    if (v <= 60) return {
      eyebrow: "رسالة خاصة",
      title: "نصف الطريق!",
      body: [
        `${n}، يسعدنا أن احتمال حضوركم ${pctText(v)}… ووالنصف الآخر نتركه للدعاء.`,
        "تلك الليلة تعني لنا الكثير، ووجودكم فيها له قيمة لا تُقدّر.",
        `نترقّبكم ${when}${at ? "، " + at : ""}.`,
      ],
    };
    if (v < 100) return {
      eyebrow: "رسالة خاصة",
      title: "بانتظاركم",
      body: [
        `${n}، خبرٌ يسرّنا، وحضوركم المرتقب يزيد المناسبة بهجةً وقدراً.`,
        "نسأل الله أن ييسّر أموركم ويجمعنا بكم على خيرٍ وفرح.",
        `موعدنا ${when}${at ? "، " + at : ""}.`,
      ],
    };
    return {
      eyebrow: "رسالة خاصة",
      title: "حيّاكم الله",
      body: [
        `${n}، حضوركم شرفٌ لنا، وشكراً لأنكم اخترتم أن تكونوا معنا في هذه الليلة.`,
        "المجلس مجلسكم، والليلة تكتمل بوجود أهل الطيب والوفاء.",
        `نراكم ${when}${at ? "، " + at : ""}`,
      ],
    };
  }

  const letterSec = $("#p-letter");
  const letterCard = $(".letter", letterSec);
  function showLetter(v, scroll) {
    const L = letterFor(v);
    $("#lEyebrow").textContent = L.eyebrow;
    $("#lTitle").textContent = L.title;
    $("#lBody").innerHTML = L.body.map((p) => `<p>${p}</p>`).join("");
    $$(".letter-body p", letterSec).forEach((p, i) => (p.style.transitionDelay = 0.25 + i * 0.35 + "s"));
    $(".sign", letterSec).style.transitionDelay = 0.25 + L.body.length * 0.35 + "s";
    letterCard.classList.remove("show");
    const wasHidden = letterSec.hidden;
    letterSec.hidden = false;
    if (wasHidden) { renderDots(); }
    requestAnimationFrame(() => {
      if (scroll) letterSec.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => letterCard.classList.add("show"), scroll ? 450 : 50);
    });
  }

  /* ---------------- submit ---------------- */
  const sendBtn = $("#sendBtn");
  const noteEl = $("#guestNote");
  sendBtn.addEventListener("click", async () => {
    const v = +range.value;
    const note = noteEl.value.trim();
    sendBtn.disabled = true;
    sendBtn.textContent = "جارٍ الإرسال…";
    try { localStorage.setItem(storeKey, JSON.stringify({ v, note, t: Date.now() })); } catch (e) {}
    if (C.rsvpEndpoint) {
      try {
        await fetch(C.rsvpEndpoint, {
          method: "POST",
          mode: "no-cors",
          body: new URLSearchParams({ name: guestName || "(بدون اسم)", guest: guestId, chance: String(v), note, ua: navigator.userAgent.slice(0, 120) }),
        });
      } catch (e) { /* still show the letter */ }
    }
    sendBtn.disabled = false;
    sendBtn.textContent = "تحديث ردّي";
    showLetter(v, true);
  });
  $("#editBtn").addEventListener("click", () => $("#p-rsvp").scrollIntoView({ behavior: "smooth" }));

  /* restore previous answer */
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(storeKey) || "null"); } catch (e) {}
  if (saved && typeof saved.v === "number") {
    range.value = saved.v;
    noteEl.value = saved.note || "";
    sendBtn.textContent = "تحديث ردّي";
    showLetter(saved.v, false);
  }
  updateMeter();
})();
