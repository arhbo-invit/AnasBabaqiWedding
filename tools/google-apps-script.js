/**
 * يحفظ ردود الضيوف في نفس ملف جوجل شيت الخاص بك (ورقة جديدة اسمها "الردود").
 * Saves guest responses into your existing Google Sheet (a new tab called "الردود").
 *
 * طريقة التركيب:
 * 1) افتح ملف الشيت ← Extensions (الإضافات) ← Apps Script
 * 2) احذف أي كود موجود والصق هذا الملف كاملاً ← احفظ
 * 3) Deploy (نشر) ← New deployment ← النوع: Web app
 *      Execute as: Me        Who has access: Anyone
 * 4) انسخ رابط Web app (ينتهي بـ /exec) وضعه في config.js داخل rsvpEndpoint
 *
 * إذا غيّر الضيف إجابته لاحقاً يتم تحديث نفس السطر بدل إضافة سطر جديد.
 */
const SHEET_NAME = "الردود";
const HEADERS = ["آخر تحديث", "اسم الضيف", "رقم/معرّف", "احتمال الحضور %", "التصنيف", "كلمة للعروسين", "عدد التعديلات", "الجهاز"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.setRightToLeft(true);
    }
    const p = (e && e.parameter) || {};
    const name = String(p.name || "").slice(0, 80);
    const guest = String(p.guest || "").slice(0, 40);
    const chance = Math.max(0, Math.min(100, Number(p.chance) || 0));
    const note = String(p.note || "").slice(0, 300);
    const label = chance === 0 ? "لن يحضر" : chance <= 40 ? "مستبعد" : chance <= 60 ? "غير متأكد" : chance < 100 ? "على الأغلب" : "مؤكد";

    // find existing row by id (or by name if no id)
    const key = guest || name;
    const col = guest ? 3 : 2;
    let row = 0;
    if (sh.getLastRow() > 1) {
      const vals = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues();
      for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === key) { row = i + 2; break; }
    }
    if (row) {
      const edits = Number(sh.getRange(row, 7).getValue()) || 0;
      sh.getRange(row, 1, 1, 8).setValues([[new Date(), name, guest, chance, label, note, edits + 1, p.ua || ""]]);
    } else {
      sh.appendRow([new Date(), name, guest, chance, label, note, 0, p.ua || ""]);
    }
    return ContentService.createTextOutput("ok");
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("RSVP endpoint is running ✓");
}
