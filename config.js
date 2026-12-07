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
    { label: "الاستقبال",  time: "8:00 م" },
    { label: "وقت العشاء", time: "10:00 م" },
  ],
  showHijri: true,                  // يحسب التاريخ الهجري تلقائياً
  arabicDigits: false,              // true = ٢٦ ، false = 26

  /* ---------- المكان ---------- */
  venue: "قاعة لافيورا",
  city: "الرياض",
  cityLine: "مدينة الرياض",          // السطر الظاهر تحت اسم القاعة
  mapUrl: "https://maps.app.goo.gl/QkZPzTQRweAvRUey8",   // ضع رابط الموقع الدقيق من خرائط Google

  /* ---------- نص الدعوة ---------- */
  cardTitle: "دعــوة خاصــة",                 // ـ (التطويل) يمدّ الحرف كما في التصميم
  inviteIntro: "بكل الحب والتقدير\nأتشرف بدعوتكم لحضور حفل زواجي",   // \n = سطر جديد
  closing: "بحضوركم يتم لنا الفرح والسرور",
  scheduleTitle: "جدول المناسبة",
  hostLabel: "الداعي",
  hostName: "أنــس خالــد بابــقي",           // اسم الداعي كما يظهر في الدعوة (بالتطويل)
  guestTitle: "إلى",               // يظهر قبل اسم الضيف: "إلى / خالد". إذا لم يوجد اسم يُخفى السطر

  /* ---------- إضافة إلى التقويم ---------- */
  calendarTitle: "حفل زفاف أنس خالد بابقي",
  durationHours: 4,                  // مدة الحفل في التقويم (من وقت الاستقبال)

  /* ---------- الخلفية الحيّة ----------
     الرخام الأساسي + طبقات منفصلة (الأوراق غصناً غصناً، والوادي بأعماقه: الجبال ← الوادي والقرية ← النخيل ← الكثبان الأمامية).
     g     : "top" مثبتة أعلى الشاشة | "bottom" مثبتة أسفلها (الزخارف بعرض الشاشة فتظهر كاملة في كل الجوالات)
     depth : العمق 0 (بعيد) … 1 (قريب) — يحدد قوة الحركة مع إمالة الجوال أو حركة الماوس
     x , y : الإزاحة % عند الوصول لصفحة تأكيد الحضور (رقم = من 0 إليه ، أو [من, إلى])   r : الدوران   s : التكبير
     idle  : حركة حيّة مستمرة "sway" (تمايل الغصن) | "palm" (النخيل مع الريح) | "drift" (ورقة طائرة)
     live  : تأثيرات الجو — particles ذرات ضوء ، sheen لمعة على الرخام ، glow توهج خلف الوادي ، tilt الإمالة ، intro افتتاحية
     لإيقاف الخلفية المتحركة كاملة: scene: null */
  background: "images/marble.webp",
  scene: {
    art: [941, 1672],
    live: { intro: true, particles: true, sheen: true, glow: true, tilt: true },
    layers: [
      { src: "images/scene/land-back.webp", g: "bottom", left: 0.0, top: 63.756, width: 100.0, origin: "50% 100%", depth: 0.15, y: [0.6, -0.4] },
      { src: "images/scene/land-valley.webp", g: "bottom", left: 0.0, top: 72.01, width: 100.0, origin: "50% 100%", depth: 0.35, y: [1, -0.9] },
      { src: "images/scene/land-palms.webp", g: "bottom", left: 36.876, top: 82.297, width: 26.142, origin: "50% 100%", depth: 0.5, y: [1.3, -1.2], idle: "palm" },
      { src: "images/scene/land-front.webp", g: "bottom", left: 0.0, top: 80.921, width: 100.0, origin: "50% 100%", depth: 0.7, y: [1.6, -1.6], s: [1, 1.01] },
      { src: "images/scene/leaf-l.webp", g: "bottom", left: 0.0, top: 54.545, width: 15.834, origin: "0% 50%", depth: 0.85, x: -7, r: -5, idle: "sway" },
      { src: "images/scene/leaf-bl.webp", g: "bottom", left: 0.0, top: 69.916, width: 27.736, origin: "0% 100%", depth: 0.95, x: -6, y: 3, r: -4, idle: "sway" },
      { src: "images/scene/leaf-bot.webp", g: "bottom", left: 20.298, top: 89.414, width: 23.804, origin: "30% 100%", depth: 0.9, y: 6, r: 3, idle: "sway" },
      { src: "images/scene/leaf-br.webp", g: "bottom", left: 78.321, top: 82.955, width: 21.679, origin: "100% 100%", depth: 0.95, x: 6, y: 3, r: 4, idle: "sway" },
      { src: "images/scene/leaf-tl.webp", g: "top", left: 0.0, top: 0.0, width: 28.374, origin: "0% 0%", depth: 0.95, x: -6, y: -4, r: -6, idle: "sway" },
      { src: "images/scene/leaf-tr.webp", g: "top", left: 43.252, top: 0.0, width: 56.748, origin: "100% 0%", depth: 0.95, x: 5, y: -5, r: 4, idle: "sway" },
      { src: "images/scene/leaf-r1.webp", g: "top", left: 84.485, top: 12.261, width: 15.515, origin: "100% 50%", depth: 0.85, x: 7, r: 5, idle: "sway" },
      { src: "images/scene/leaf-r2.webp", g: "top", left: 94.899, top: 16.926, width: 5.101, origin: "100% 50%", depth: 0.8, x: 8, r: 6, idle: "sway" },
      { src: "images/scene/leaf-r3.webp", g: "top", left: 77.258, top: 27.033, width: 22.742, origin: "100% 30%", depth: 0.9, x: 7, y: -1, r: 4, idle: "sway" },
      { src: "images/scene/leaf-r4.webp", g: "top", left: 91.605, top: 41.627, width: 8.395, origin: "100% 50%", depth: 0.8, x: 8, r: 5, idle: "sway" },
      { src: "images/scene/leaf-r5.webp", g: "top", left: 92.136, top: 48.624, width: 7.864, origin: "100% 50%", depth: 0.85, x: 8, r: 6, idle: "sway" },
      { src: "images/scene/leaf-loose.webp", g: "top", left: 47.29, top: 5.323, width: 14.984, origin: "50% 50%", depth: 1, x: -38, y: 44, r: -140, idle: "drift" },
    ],
  },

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
