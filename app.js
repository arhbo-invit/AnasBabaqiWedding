(function () {
  "use strict";
  const C = window.WEDDING || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------- helpers ---------------- */
  const AR = "٠١٢٣٤٥٦٧٨٩";
  const num = (v) => (C.arabicDigits ? String(v).replace(/\d/g, (d) => AR[d]) : String(v));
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
  // "17 رجب، 1448 هـ"
  const hijri = C.showHijri ? safe(() => {
    const parts = new Intl.DateTimeFormat(C.arabicDigits ? "ar-SA-u-ca-islamic-umalqura" : "ar-SA-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).formatToParts(noonUTC);
    const get = (t) => (parts.find((x) => x.type === t) || {}).value || "";
    return `${get("day")} ${get("month")}، ${get("year")} هـ`;
  }) : "";

  /* ---------------- fill text ---------------- */
  const pill = $("#guestPill");
  function setGuest(name) {
    currentName = String(name || "").trim();
    $$("[data-guest]").forEach((el) => (el.textContent = currentName));
    $(".to-label", pill).textContent = (C.guestTitle || "إلى /") + " ";
    pill.classList.remove("pending");
    pill.style.display = currentName ? "" : "none";
  }
  setGuest(guestName);
  if (!guestName && guestId && C.sheetApi) { pill.style.display = ""; pill.classList.add("pending"); } // name is on its way

  // schedule (reception, dinner, ...)
  const schedEl = $("#schedule");
  // the column title is "جدول المناسبة", then one line per item: "الاستقبال 8:00 م"
  (C.schedule || []).forEach((it) => {
    const d = document.createElement("span");
    d.className = "sched";
    d.textContent = `${it.label} ${it.time}`;
    schedEl.appendChild(d);
  });
  if (C.hostName == null) C.hostName = C.groom;
  if (C.cityLine == null) C.cityLine = C.city;
  if (!(C.schedule || []).length) schedEl.style.display = "none";
  $$("[data-bind]").forEach((el) => {
    const v = C[el.dataset.bind];
    if (v == null || v === "") el.style.display = "none";
    else el.textContent = v;
  });
  $("#dWeekday").textContent = `يوم ${weekday}`;
  $("#dGreg").textContent = dateLong;
  if (hijri) $("#dHijri").textContent = hijri; else $("#dHijri").style.display = "none";
  const mapLink = $("#mapLink");
  if (C.mapUrl) mapLink.href = C.mapUrl; else { mapLink.removeAttribute("href"); $(".map-hint").style.display = "none"; }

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

  /* ---------------- RSVP: two choices ---------------- */
  const STATUSES = ["confirmed", "declined"];
  // older answers: 100% → confirmed, 0% → declined; "tentative" / 1..99% → not decided (the form is shown again)
  function toStatus(x) {
    if (STATUSES.includes(x)) return x;
    if (x === "" || x == null || isNaN(+x)) return "";
    const v = +x;
    return v <= 0 ? "declined" : v >= 100 ? "confirmed" : "";
  }

  const sendBtn = $("#sendBtn"), errEl = $("#rsvpError");
  const options = $$(".choice");
  let selected = "";
  function select(status) {
    selected = STATUSES.includes(status) ? status : "";
    options.forEach((o) => {
      const on = o.dataset.status === selected;
      o.classList.toggle("on", on);
      o.setAttribute("aria-checked", on ? "true" : "false");
      o.tabIndex = on || (!selected && o === options[0]) ? 0 : -1;
    });
    sendBtn.disabled = !selected;
    errEl.hidden = true;
  }
  options.forEach((o, i) => {
    o.addEventListener("click", () => select(o.dataset.status));
    o.addEventListener("keydown", (e) => {   // radio-group keyboard support
      const k = e.key;
      if (k === " " || k === "Enter") { e.preventDefault(); select(o.dataset.status); return; }
      const dir = k === "ArrowDown" || k === "ArrowLeft" ? 1 : k === "ArrowUp" || k === "ArrowRight" ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const next = options[(i + dir + options.length) % options.length];
      select(next.dataset.status); next.focus();
    });
  });

  /* ---------------- messages after replying ---------------- */
  const first = (C.schedule || [])[0];
  const WHEN = `${weekday} ${dateLong}`;
  const DETAILS = [first ? `${first.label} الساعة ${first.time}` : "", [C.venue, C.city].filter(Boolean).join(" – ")].filter(Boolean).join("، ");
  const MESSAGES = {
    confirmed: { eyebrow: "تم تسجيل ردكم", title: "حيّاكم الله",
      body: ["يسعدنا تشريفكم ومشاركتكم فرحتنا، ونسأل الله أن يجمعنا بكم على خير."], details: true },
    declined: { eyebrow: "تم تسجيل ردكم", title: "لكم خالص التقدير",
      body: ["نقدّر اعتذاركم، ونشكر لكم تفضلكم بالرد، سائلين الله أن يجمعنا بكم في مناسبات الخير والأفراح."], details: false },
  };
  $("#lWhen").textContent = WHEN;
  $("#lDetails").textContent = DETAILS;

  const form = $("#rsvpForm"), letter = $("#letter"), card = $("#rsvpCard");
  let shownStatus = "";
  function showLetter(status, animate) {
    const L = MESSAGES[status];
    if (!L) return;
    shownStatus = status;
    letter.dataset.status = status;
    $("#lEyebrow").textContent = L.eyebrow;
    $("#lTitle").textContent = L.title;
    const nameEl = $("#lName");
    nameEl.textContent = currentName;
    nameEl.hidden = !currentName;                 // no name → element removed from layout
    $("#lBody").innerHTML = L.body.map((p) => `<p>${esc(p)}</p>`).join("");
    $("#lEvent").hidden = !L.details;
    let delay = 0.2;
    $$(".l-anim", letter).forEach((el) => { if (!el.hidden) { el.style.transitionDelay = delay + "s"; delay += 0.18; } });
    $$(".letter-body p", letter).forEach((p) => { p.style.transitionDelay = delay + "s"; delay += 0.25; });
    $$(".l-after", letter).forEach((el) => { el.style.transitionDelay = delay + "s"; delay += 0.18; });
    letter.classList.remove("show");
    form.hidden = true;
    letter.hidden = false;
    requestAnimationFrame(() => setTimeout(() => letter.classList.add("show"), animate ? 60 : 0));
    if (animate) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function showForm() {
    letter.hidden = true;
    form.hidden = false;
    select(shownStatus || selected);           // pre-select the saved answer
  }

  /* ---------------- submit (message shows only after the sheet confirms the save) ---------------- */
  const saveLocal = (status) => safe(() => localStorage.setItem(storeKey, JSON.stringify({ s: status, t: Date.now() })));
  sendBtn.addEventListener("click", async () => {
    if (!selected) return;
    const status = selected;
    sendBtn.disabled = true;
    sendBtn.textContent = "جارٍ الإرسال…";
    errEl.hidden = true;
    let ok;
    if (!C.sheetApi) ok = true;                  // no sheet connected (local preview): nothing to save remotely
    else if (!guestId) ok = false;               // link without a guest code cannot be recorded
    else { const res = await api({ action: "reply", status }); ok = !!(res && res.ok && res.status === status); }
    sendBtn.disabled = false;
    if (!ok) {
      sendBtn.textContent = shownStatus ? "تحديث الرد" : "إرسال الرد";
      errEl.hidden = false;
      return;
    }
    saveLocal(status);
    sendBtn.textContent = "تحديث الرد";
    showLetter(status, true);
  });
  $("#editBtn").addEventListener("click", showForm);

  /* ---------------- add to calendar ---------------- */
  // iPhone / iPad / Mac → .ics (opens the Calendar "add event" sheet); Android & others → Google Calendar
  const start = new Date(C.dateISO);
  const end = new Date(start.getTime() + (C.durationHours || 4) * 3600e3);
  const stamp = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const calTitle = C.calendarTitle || `حفل زفاف ${C.groom || ""}`.trim();
  const calPlace = [C.venue, C.city].filter(Boolean).join("، ");
  const calNotes = [(C.schedule || []).map((it) => `${it.label} ${it.time}`).join(" — "), C.mapUrl ? `الموقع: ${C.mapUrl}` : ""].filter(Boolean).join("\n");
  function icsText() {
    const escI = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const enc = new TextEncoder();
    const fold = (line) => {                       // RFC 5545: max 75 octets per line
      const out = []; let cur = "", n = 0;
      for (const ch of line) {
        const b = enc.encode(ch).length;
        if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; }
        cur += ch; n += b;
      }
      out.push(cur);
      return out.join("\r\n ");
    };
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wedding-invitation//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:wedding-${stamp(start)}@invitation`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${escI(calTitle)}`, `LOCATION:${escI(calPlace)}`, `DESCRIPTION:${escI(calNotes)}`,
      C.mapUrl ? `URL:${C.mapUrl}` : "",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escI(calTitle)}`, "TRIGGER:-P1D", "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escI(calTitle)}`, "TRIGGER:-PT3H", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].filter(Boolean).map(fold).join("\r\n") + "\r\n";
  }
  const googleCalUrl = () => "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: calTitle, dates: `${stamp(start)}/${stamp(end)}`, location: calPlace, details: calNotes,
  });
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  $("#calBtn").addEventListener("click", () => {
    if (!isApple) { window.open(googleCalUrl(), "_blank", "noopener"); return; }
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.maxTouchPoints > 1) {
      location.href = "wedding.ics";              // a real file: iOS (also inside WhatsApp) opens the Calendar "add event" sheet
    } else {
      downloadIcs();
    }
  });
  function downloadIcs() {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([icsText()], { type: "text/calendar;charset=utf-8" })), download: "wedding.ics" });
    document.body.appendChild(a); a.click(); a.remove();
  }
  // after changing the date/venue: open the site with ?make-ics to download a fresh wedding.ics, then replace the file
  if (params.has("make-ics")) setTimeout(downloadIcs, 500);
  window.__ics = icsText; window.__gcal = googleCalUrl;

  /* restore a previous answer from this device (sheet answer below takes priority) */
  const saved = safe(() => JSON.parse(localStorage.getItem(storeKey) || "null"));
  const savedStatus = saved ? toStatus(saved.s != null ? saved.s : saved.v) : "";
  select("");
  if (savedStatus) {
    selected = savedStatus;
    sendBtn.textContent = "تحديث الرد";
    showLetter(savedStatus, false);
  }

  /* ---------------- load guest from the sheet + count the open ---------------- */
  if (guestId && C.sheetApi) {
    const k = "wedding-opened:" + guestId;
    const firstVisit = !safe(() => sessionStorage.getItem(k));   // count once per visit, not on every refresh
    api({ action: firstVisit ? "open" : "guest" }).then((res) => {
      if (!res || !res.ok) {
        dbg(res ? "code not found in column A of the Guests sheet" : "could not reach the sheet");
        if (!guestName) setGuest("");
        return;
      }
      if (firstVisit) safe(() => sessionStorage.setItem(k, "1"));
      if (res.name) setGuest(res.name);          // the sheet is the source of truth for the name
      const sheetStatus = toStatus(res.status != null && res.status !== "" ? res.status : res.chance);
      if (sheetStatus) {
        saveLocal(sheetStatus);
        selected = sheetStatus;
        sendBtn.textContent = "تحديث الرد";
        if (form.hidden || !letter.hidden || !savedStatus) showLetter(sheetStatus, false);
      } else if (!letter.hidden && shownStatus) {
        showLetter(shownStatus, false);          // refresh with the real name
      }
    });
  }
})();
