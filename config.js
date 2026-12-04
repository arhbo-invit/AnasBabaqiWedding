/* =====================================================================
   ملف الإعدادات — كل ما تحتاج تعديله موجود هنا فقط
   CONFIG — this is the only file you need to edit.
   ===================================================================== */
window.WEDDING = {

  /* ---------- العريس ---------- */
  groom: "أنس خالد بابقي",

  /* ---------- الموعد ----------  (+03:00 = توقيت السعودية) */
  dateISO: "2026-12-26T20:00:00+03:00",
  // برنامج الحفل (يظهر في خانة الوقت). أضف أو احذف بنفس الشكل
  schedule: [
    { label: "الاستقبال", time: "8:00 مساءً" },
    { label: "العشاء",    time: "10:30 مساءً" },
  ],
  showHijri: true,                  // يحسب التاريخ الهجري تلقائياً
  arabicDigits: false,              // true = ٢٦ ، false = 26

  /* ---------- المكان ---------- */
  venue: "قاعة لافيورا",
  city: "الرياض",
  mapUrl: "https://maps.app.goo.gl/ybv6zUrqGfFvudss6?g_st=ic",   // ضع رابط الموقع الدقيق من خرائط Google

  /* ---------- نص الدعوة ---------- */
  inviteIntro: "نتشرّف بدعوتكم لحضور حفل زفاف",
  inviteBody: "وذلك بمشيئة الله تعالى",
  closing: "أفراحنا تزدان بحضوركم",
  guestTitle: "الفاضل",              // يظهر قبل اسم الضيف: "الفاضل / خالد". إذا لم يوجد اسم يُخفى السطر

  /* ---------- الخلفية ---------- */
  background: "images/bg.webp",

  /* ---------- جوجل شيت ----------
     رابط Google Apps Script (ينتهي بـ /exec) — انظر tools/google-apps-script.js
     منه يجلب الموقع اسم الضيف (من رمزه ?g=) ويسجّل فتح الدعوة واحتمال الحضور. */
  sheetApi: "https://script.google.com/macros/s/AKfycby88jB_U18EB-TmEiMZIfcH3PlOOMJlGG9PhuTzMsAz6F6oxGnsrub0c909c-ePSTQZRg/exec",

  /* ---------- موسيقى (اختياري) ---------- مثلاً "images/music.mp3" */
  music: "",

  /* =====================================================================
     طبقات الصور لكل صفحة — IMAGE LAYERS
     أضف أي عدد من الصور لكل صفحة. كل صورة:
       src      : مسار الصورة (PNG/WebP بخلفية شفافة، أو SVG، أو صورة كاملة)
       z        : "back" خلف المحتوى  |  "front" فوق المحتوى (لا تمنع اللمس)
       full     : true = تغطي الشاشة كاملة
       top / right / bottom / left / width : الموقع والحجم ("-10%" ، "40px" ، "60%" ...)
       rotate   : زاوية الدوران بالدرجات
       flip     : true = قلب أفقي (مرآة)
       opacity  : الشفافية من 0 إلى 1
       motion   : "float" طفو | "zoom" تكبير بطيء | "sway" تمايل | "fall" نزول | "none"
     الصفحات: invite (الدعوة) ، rsvp (تأكيد الحضور)

     أمثلة:
       { src: "images/ornament.png", z: "back", top: "0", left: "0", width: "100%", opacity: .6 }
       { src: "images/pattern.png",  full: true, z: "back", opacity: .08, motion: "zoom" }
     ===================================================================== */
  layers: {
    invite: [],
    rsvp: [],
  },
};
