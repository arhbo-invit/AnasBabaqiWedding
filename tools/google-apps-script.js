/**
 * دعوة زفاف — ربط الموقع بجوجل شيت
 * ------------------------------------------------------------------
 * - زر "إنشاء الروابط" يعطي كل ضيف رمزاً ورابطاً خاصاً (?g=رمز) ورابط واتساب جاهز
 * - الموقع يقرأ اسم الضيف من الشيت بالرمز فيظهر "إلى / الاسم"
 * - يُسجَّل تلقائياً: هل فتح الدعوة؟ عدد مرات الفتح، أول/آخر فتح، حالة الحضور (سيحضر / معتذر)
 *
 * التركيب:
 * 1) ملف الشيت ← Extensions ← Apps Script ← الصق هذا الملف كاملاً ← عدّل الإعدادات بالأسفل ← احفظ
 * 2) شغّل الدالة setup مرة واحدة (تنشئ/تحدّث ورقة Guests وورقة Summary وترحّل الردود القديمة)
 * 3) Deploy ← New deployment ← Web app ← Execute as: Me ← Who has access: Anyone
 * 4) انسخ رابط /exec وضعه في config.js داخل sheetApi
 * 5) اكتب الأسماء في العمود B والجوال في C ← من قائمة "الزفاف" اختر "إنشاء الروابط"
 *
 * ⚠️ بعد أي تعديل على هذا الكود: Deploy ← Manage deployments ← Edit ← Version: New version
 */

const SITE_URL = "https://arhbo-invit.github.io/AnasBabaqiWedding/";   // رابط موقع الدعوة (ينتهي بـ /)
const SHEET = "Guests";                      // اسم ورقة الضيوف
const SHORTEN = true;                        // true = يختصر رابط كل ضيف (https://is.gd/xxxxxx) | false = الرابط الكامل
const TOKEN_LENGTH = 6;                      // طول رمز الضيف في الرابط

// رسالة الواتساب — {name} اسم الضيف، {link} رابط الدعوة (الرابط في آخر سطر حتى تظهر صورة الدعوة)
const MESSAGE = "السلام عليكم {name}،\nنتشرّف بدعوتكم لحضور حفل زفاف أنس خالد بابقي\n\nاضغط هنا لفتح دعوتك\n{link}";

// أعمدة ورقة Guests
const HEADERS = ["الرمز", "الاسم", "الجوال", "رابط الدعوة", "إرسال واتساب",
                 "فتح الدعوة؟", "عدد مرات الفتح", "أول فتح", "آخر فتح",
                 "حالة الحضور", "رمز الحالة", "وقت الرد"];
const C_TOKEN = 1, C_NAME = 2, C_PHONE = 3, C_LINK = 4, C_WA = 5,
      C_OPENED = 6, C_COUNT = 7, C_FIRST = 8, C_LAST = 9,
      C_STATUS_AR = 10, C_STATUS = 11, C_ANSWERED = 12;
const OPENED_YES = "✅ نعم", OPENED_NO = "لا";

// حالتا الحضور في الموقع: الرمز التقني ← النص في الشيت
// (tentative للردود القديمة فقط: تبقى محفوظة، والموقع يعرض لصاحبها خياري الحضور من جديد)
const STATUS_AR = { confirmed: "سيحضر", declined: "معتذر", tentative: "رد قديم غير محدد" };
const REPLY_STATUSES = ["confirmed", "declined"];   // ما يقبله الموقع الآن

// يحوّل أي قيمة قديمة أو جديدة إلى رمز الحالة:
// رمز كما هو | نص عربي (ومنه "لم يتأكد بعد" القديم) | نسبة قديمة: 0 → declined ، 1..99 → tentative ، 100 → confirmed
function toStatus_(code, ar) {
  if (STATUS_AR[code]) return code;
  for (const k in STATUS_AR) if (STATUS_AR[k] === ar) return k;
  if (ar === "لم يتأكد بعد" || code === "tentative") return "tentative";
  if (ar === "" || ar == null) return "";
  const v = Number(String(ar).replace("%", ""));
  if (isNaN(v)) return "";
  return v <= 0 ? "declined" : v >= 100 ? "confirmed" : "tentative";
}

function sh_() { return SpreadsheetApp.getActive().getSheetByName(SHEET); }

/* ---------- شغّلها مرة واحدة ---------- */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const s = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  migrate_(s);                                  // ترحيل الردود القديمة (النسب) قبل تغيير العناوين
  s.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  s.setFrozenRows(1); s.setRightToLeft(true);

  const t = ss.getSheetByName("Summary") || ss.insertSheet("Summary");
  t.clear(); t.setRightToLeft(true);
  const K = "Guests!K2:K";
  t.getRange("A1:B9").setValues([
    ["إجمالي المدعوين", "=COUNTA(Guests!B2:B)"],
    ["فتحوا الدعوة", '=COUNTIF(Guests!F2:F,"' + OPENED_YES + '")'],
    ["لم يفتحوا بعد", "=B1-B2"],
    ["نسبة الفتح", "=IFERROR(B2/B1,0)"],
    ["أرسلوا رداً", "=B6+B7"],
    ["سيحضر", '=COUNTIF(' + K + ',"confirmed")'],
    ["معتذر", '=COUNTIF(' + K + ',"declined")'],
    ["ردود قديمة غير محددة (بانتظار ردهم من جديد)", '=COUNTIF(' + K + ',"tentative")'],
    ["لم يرد بعد", "=B1-B5"],
  ]);
  t.getRange("B4").setNumberFormat("0%");
  t.getRange("A1:A9").setFontWeight("bold"); t.setColumnWidth(1, 300);
}

/* ---------- ترحيل الردود القديمة المسجلة بالنسب (لا يحذف أي رد) ---------- */
function migrateOldReplies() {
  const n = migrate_(sh_());
  SpreadsheetApp.getUi().alert(n ? "تم ترحيل " + n + " رد قديم." : "لا توجد ردود قديمة تحتاج ترحيل.");
}
function migrate_(s) {
  if (!s || s.getLastRow() < 2) return 0;
  const rng = s.getRange(2, C_STATUS_AR, s.getLastRow() - 1, 2), v = rng.getValues();
  let changed = 0;
  v.forEach((r) => {
    if (STATUS_AR[r[1]] && r[0] === STATUS_AR[r[1]]) return;   // already in the new format
    const st = toStatus_(r[1], r[0]);
    if (!st) return;                                           // no reply yet
    r[0] = STATUS_AR[st]; r[1] = st; changed++;
  });
  if (changed) rng.setValues(v);
  return changed;
}

/* ---------- قائمة "الزفاف" أعلى الشيت ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("الزفاف")
    .addItem("إنشاء الروابط للضيوف الجدد", "generate")
    .addItem("إعادة إنشاء كل الروابط (بعد تغيير رابط الموقع)", "regenerateAll")
    .addItem("ترحيل الردود القديمة", "migrateOldReplies")
    .addToUi();
}

// 0551234567 / 551234567 / 00966... → 966551234567
function norm_(p) {
  let d = String(p).replace(/\D/g, "");
  if (d.indexOf("00") === 0) d = d.slice(2);
  if (/^05\d{8}$/.test(d)) d = "966" + d.slice(1);
  else if (/^5\d{8}$/.test(d)) d = "966" + d;
  else if (/^9660\d{9}$/.test(d)) d = "966" + d.slice(4);
  return d;
}

function token_() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789"; let t = "";
  for (let i = 0; i < TOKEN_LENGTH; i++) t += a[Math.floor(Math.random() * a.length)];
  return t;
}

// اختصار عبر is.gd، ولو فشل نرجع الرابط الكامل
function short_(url) {
  try {
    const res = UrlFetchApp.fetch("https://is.gd/create.php?format=simple&url=" + encodeURIComponent(url), { muteHttpExceptions: true });
    const t = res.getContentText().trim();
    Utilities.sleep(300);
    return t.indexOf("https://is.gd/") === 0 ? t : url;
  } catch (e) { return url; }
}

/* ---------- الزر: رمز + رابط + واتساب لكل ضيف ---------- */
function regenerateAll() { generate(true); }   // يعيد بناء الروابط للجميع (الرموز تبقى كما هي)

function generate(rebuildAll) {
  rebuildAll = rebuildAll === true;
  const ui = SpreadsheetApp.getUi(), s = sh_();
  if (!/^https:\/\//.test(SITE_URL) || SITE_URL.indexOf("YOUR-SITE-URL") !== -1) {
    ui.alert("عدّل SITE_URL في أعلى الكود إلى رابط موقع الدعوة أولاً (يبدأ بـ https:// وينتهي بـ /).");
    return;
  }
  if (!s) { ui.alert("ما لقيت ورقة اسمها " + SHEET + ".\nشغّل الدالة setup مرة واحدة أولاً."); return; }
  const n = s.getLastRow();
  if (n < 2) { ui.alert("الورقة فاضية.\nاكتب الاسم في العمود B والجوال في C من السطر ٢."); return; }
  const rng = s.getRange(2, 1, n - 1, C_OPENED), v = rng.getValues();
  let count = 0;
  v.forEach((r) => {
    if (!r[C_NAME - 1]) return;
    count++;
    const isNew = !r[C_TOKEN - 1];
    if (isNew) r[C_TOKEN - 1] = token_();
    if (!r[C_OPENED - 1]) r[C_OPENED - 1] = OPENED_NO;
    // الاسم داخل الرابط احتياطاً: يظهر في الدعوة حتى لو تأخر رد الشيت
    const longUrl = SITE_URL + "?g=" + r[C_TOKEN - 1] + "&n=" + encodeURIComponent(String(r[C_NAME - 1]).trim());
    const keep = !rebuildAll && !isNew && r[C_LINK - 1] && (!SHORTEN || String(r[C_LINK - 1]).indexOf("https://is.gd/") === 0);
    if (!keep) r[C_LINK - 1] = SHORTEN ? short_(longUrl) : longUrl;
    const msg = MESSAGE.replace("{name}", r[C_NAME - 1]).replace("{link}", r[C_LINK - 1]);
    r[C_WA - 1] = r[C_PHONE - 1] ? '=HYPERLINK("https://wa.me/' + norm_(r[C_PHONE - 1]) + "?text=" + encodeURIComponent(msg) + '","إرسال")' : "";
  });
  if (!count) { ui.alert("ما لقيت أسماء في العمود B."); return; }
  rng.setValues(v);
  ui.alert("تم تجهيز " + count + " رابط" + (rebuildAll ? " (أُعيد بناؤها كلها)" : "") + ". شوف العمودين D و E.\nجرّب رابطك بإضافة &debug=1 لو احتجت تتأكد.");
}

/* ---------- طلبات الموقع ---------- */
function find_(g) {
  const s = sh_(); if (!s) return null;
  const n = s.getLastRow();
  if (!g || n < 2) return null;
  const toks = s.getRange(2, C_TOKEN, n - 1, 1).getValues();
  for (let i = 0; i < toks.length; i++) if (String(toks[i][0]) === String(g)) return i + 2;
  return null;
}
let CALLBACK_ = "";   // JSONP: بعض متصفحات التطبيقات تمنع fetch، فنرجع البيانات كسكربت
function out_(o) {
  if (CALLBACK_) return ContentService.createTextOutput(CALLBACK_ + "(" + JSON.stringify(o) + ")").setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
// action=guest : يرجع اسم الضيف وحالته
// action=open  : مثل guest + يسجّل فتح الدعوة
// action=reply : يسجّل الحالة status = confirmed | declined (يحدّث نفس السطر ولا يكرر الضيف)
function doGet(e) {
  const p = (e && e.parameter) || {};
  CALLBACK_ = /^[A-Za-z_$][\w$]{0,40}$/.test(p.callback || "") ? p.callback : "";
  const row = find_(String(p.g || "").trim());
  if (!row) return out_({ ok: false });
  const s = sh_();
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const now = new Date();
    const r = s.getRange(row, 1, 1, HEADERS.length).getValues()[0];
    const markOpen = () => {
      s.getRange(row, C_OPENED, 1, 4).setValues([[OPENED_YES, (Number(r[C_COUNT - 1]) || 0) + 1, r[C_FIRST - 1] || now, now]]);
    };
    if (p.action === "open") markOpen();
    if (p.action === "reply") {
      const st = REPLY_STATUSES.indexOf(p.status) !== -1 ? p.status : "";
      if (!st) return out_({ ok: false, error: "invalid status" });
      s.getRange(row, C_STATUS_AR, 1, 3).setValues([[STATUS_AR[st], st, now]]);
      if (r[C_OPENED - 1] !== OPENED_YES) markOpen();
      SpreadsheetApp.flush();                    // make sure it is saved before confirming to the site
      return out_({ ok: true, status: st });
    }
    return out_({ ok: true, name: r[C_NAME - 1], status: toStatus_(r[C_STATUS - 1], r[C_STATUS_AR - 1]) });
  } finally {
    lock.releaseLock();
  }
}
