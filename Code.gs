/**
 * =====================================================================
 * SS MOBILE SHOP — CLEAN 6-FEATURE GOOGLE APPS SCRIPT BACKEND
 * Only includes the 6 requested features (Sheets + Drive + Triggers):
 *   1. Scratch Card & 3D Spin-to-Win Coupons (7-day valid)
 *   2. Counter QR Scan Leads (Name + Mobile + @InstaID -> Auto Admin)
 *   3. Refer-a-Friend Chain
 *   4. Birthday & Festival ₹500 Voucher (Auto today birthday detect)
 *   5. Happy Buyer Video & Insta Tag Hub (Drive photo upload + Caption)
 *   6. Monthly "Tag & Win" Lucky Draw (Leaderboard + Pick Winner)
 * =====================================================================
 */

const APP_CONFIG = {
  SHOP_NAME: "SS Mobile Shop — Pardi",
  CITY: "Pardi, Nagpur (CTS No. 970, Plot No. 1767/A/6)",
  PHONE: "919876543210",
  INSTAGRAM_HANDLE: "ssmobile_official",
  INSTAGRAM_URL: "https://www.instagram.com/ssmobile_official/",
  DRIVE_FOLDER_NAME: "SS_Mobile_Shop_Uploads",
  REFERRAL_REWARD: "₹300 Off / Free 11D Glass",
  REPOST_BONUS: "Free 11D Tempered Glass + ₹200 Cover Voucher"
};

const SHEETS = {
  COUPONS: "Scratch_Coupons",
  QR_LEADS: "QR_Leads",
  REFERRALS: "Referrals",
  BIRTHDAYS: "Birthdays",
  VIDEOS: "Video_Insta_Hub",
  LUCKY: "Lucky_Draw"
};

function doGet(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  const map = {
    obsidian: "theme1-obsidian-glass",
    aurora: "theme2-aurora-light",
    emerald: "theme3-emerald-luxury"
  };
  const file = map[(p.theme || "aurora").toLowerCase()] || "theme2-aurora-light";
  return HtmlService.createTemplateFromFile(file)
    .evaluate()
    .setTitle(APP_CONFIG.SHOP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag("viewport", "width=device-width, initial-scale=1.0");
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function apiCall(action, payload) {
  try {
    return { ok: true, data: route_(action, payload || {}) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function route_(action, p) {
  switch (action) {
    case "getInitialData": return getAllData_();
    case "saveScratchCoupon": return saveCoupon_(p);
    case "saveQrLead": return saveQrLead_(p);
    case "applyReferral": return applyReferral_(p);
    case "saveBirthday": return saveBirthday_(p);
    case "submitBuyerVideo": return submitVideo_(p);
    case "updateVideoStatus": return updateVideoStatus_(p);
    case "pickLuckyWinner": return pickWinner_();
    default: throw new Error("Unknown action: " + action);
  }
}

/**
 * 1-Time Setup: Creates all 6 Sheet tabs + Google Drive Upload Folder
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schema = {};
  schema[SHEETS.COUPONS] = ["Code", "Name", "Phone", "Prize", "ExpiresAt", "Status"];
  schema[SHEETS.QR_LEADS] = ["ID", "CreatedAt", "Name", "Phone", "InstaID", "Bought", "Source"];
  schema[SHEETS.REFERRALS] = ["ID", "OwnerName", "Code", "FriendName", "FriendPhone", "Date", "Status"];
  schema[SHEETS.BIRTHDAYS] = ["ID", "Name", "Phone", "DOB", "InstaID"];
  schema[SHEETS.VIDEOS] = ["ID", "CreatedAt", "Name", "Phone", "Model", "InstaID", "Permission", "PhotoURL", "Status"];
  schema[SHEETS.LUCKY] = ["ID", "Name", "Phone", "InstaID", "Reason", "Points", "Winner"];

  Object.keys(schema).forEach(function (name) {
    let sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(schema[name]);
      sh.getRange(1, 1, 1, schema[name].length).setFontWeight("bold").setBackground("#0f172a").setFontColor("#ffffff");
      sh.setFrozenRows(1);
    }
  });

  const folder = getDriveFolder_();
  return { message: "6-Feature DB & Drive Folder Ready!", folderUrl: folder.getUrl() };
}

function getAllData_() {
  return {
    config: APP_CONFIG,
    coupons: read_(SHEETS.COUPONS),
    qrLeads: read_(SHEETS.QR_LEADS),
    referrals: read_(SHEETS.REFERRALS),
    birthdays: read_(SHEETS.BIRTHDAYS),
    videos: read_(SHEETS.VIDEOS),
    lucky: read_(SHEETS.LUCKY)
  };
}

// 1. Scratch & Spin Coupon (7 days)
function saveCoupon_(p) {
  const code = "SS-" + Math.random().toString(36).substring(2, 7).toUpperCase();
  const exp = iso_(addDays_(new Date(), 7));
  getSheet_(SHEETS.COUPONS).appendRow([code, p.name, phone_(p.phone), p.prize, exp, "Active"]);
  return { code: code, prize: p.prize, expiresAt: exp };
}

// 2. Counter QR Scan -> Auto Admin Panel
function saveQrLead_(p) {
  const id = "QR-" + id4_();
  const insta = insta_(p.instaId);
  getSheet_(SHEETS.QR_LEADS).appendRow([id, iso_(new Date()), p.name, phone_(p.phone), insta, p.bought || "Mobile", "Counter QR"]);
  addLucky_(p.name, p.phone, insta, "QR (" + (p.bought || "Mobile") + ")", 1);
  return { id: id, instaId: insta };
}

// 3. Refer-a-Friend
function applyReferral_(p) {
  const id = "REF-" + id4_();
  getSheet_(SHEETS.REFERRALS).appendRow([id, p.ownerName || "VIP Member", String(p.referralCode).toUpperCase(), p.friendName, phone_(p.friendPhone), iso_(new Date()), "Pending"]);
  return { id: id, reward: APP_CONFIG.REFERRAL_REWARD };
}

// 4. Birthday & Festival Voucher
function saveBirthday_(p) {
  const id = "BD-" + id4_();
  getSheet_(SHEETS.BIRTHDAYS).appendRow([id, p.name, phone_(p.phone), p.dob, insta_(p.instaId)]);
  return { id: id };
}

// 5. Happy Buyer Video & Insta Tag Hub (with Drive Photo Upload)
// Points are ONLY awarded when Admin marks status as "Shared" (verified!)
function submitVideo_(p) {
  const id = "VID-" + id4_();
  const insta = insta_(p.instaId);
  let photoUrl = "";
  if (p.photoBase64 && p.photoName) {
    photoUrl = uploadPhoto_(p.photoBase64, id + "_" + p.photoName, p.photoMime || "image/jpeg");
  }
  getSheet_(SHEETS.VIDEOS).appendRow([id, iso_(new Date()), p.name, phone_(p.phone), p.model, insta, p.permission || "Yes", photoUrl, "Pending Post"]);
  return { id: id, photoUrl: photoUrl };
}

function updateVideoStatus_(p) {
  const sh = getSheet_(SHEETS.VIDEOS);
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(p.id)) {
      const prevStatus = String(rows[i][8]);
      sh.getRange(i + 1, 9).setValue(p.status);
      // Award +2 points ONLY once when transitioning to verified "Shared"
      if (p.status === "Shared" && prevStatus !== "Shared") {
        addLucky_(rows[i][2], rows[i][3], rows[i][5], "Verified Insta Tag", 2);
      }
      return { id: p.id, status: p.status };
    }
  }
  throw new Error("Video not found");
}

// 6. Monthly Tag & Win Lucky Draw
function addLucky_(name, phone, insta, reason, pts) {
  getSheet_(SHEETS.LUCKY).appendRow(["LD-" + id4_(), name, phone_(phone), insta, reason, pts, "No"]);
}

function pickWinner_() {
  const curMonth = iso_(new Date()).slice(0, 7);
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty("MONTHLY_WINNER_" + curMonth);
  if (saved) {
    return { alreadyDeclared: true, winner: JSON.parse(saved) };
  }

  const rows = read_(SHEETS.LUCKY);
  if (!rows.length) throw new Error("No entries yet");

  // Group by Phone, take TOP 3 by total points, then weighted random pick (max 1/month)
  const map = {};
  rows.forEach(function (r) {
    const key = phone_(r.Phone) || String(r.InstaID || r.Name || "").toLowerCase();
    if (!key) return;
    if (!map[key]) map[key] = { Name: r.Name, Phone: phone_(r.Phone), InstaID: r.InstaID || "", Points: 0, Reasons: [] };
    map[key].Points += Number(r.Points || 0);
    if (r.Reason && map[key].Reasons.indexOf(r.Reason) === -1) map[key].Reasons.push(r.Reason);
  });
  const top3 = Object.keys(map)
    .map(function (k) { return map[k]; })
    .sort(function (a, b) { return b.Points - a.Points; })
    .slice(0, 3);

  const totalWeight = top3.reduce(function (s, u) { return s + Math.max(1, Number(u.Points || 1)); }, 0);
  let roll = Math.random() * totalWeight;
  let picked = top3[0];
  for (let j = 0; j < top3.length; j++) {
    roll -= Math.max(1, Number(top3[j].Points || 1));
    if (roll <= 0) { picked = top3[j]; break; }
  }

  const sh = getSheet_(SHEETS.LUCKY);
  for (let i = 0; i < rows.length; i++) {
    sh.getRange(i + 2, 7).setValue(phone_(rows[i].Phone) === picked.Phone ? "WINNER" : "No");
  }

  const winner = {
    month: curMonth, Name: picked.Name, Phone: picked.Phone,
    InstaID: picked.InstaID, Points: picked.Points,
    Reasons: picked.Reasons.join(", "),
    accessCode: String(id4_()),
    DeclaredAt: iso_(new Date())
  };
  props.setProperty("MONTHLY_WINNER_" + curMonth, JSON.stringify(winner));
  return { alreadyDeclared: false, winner: winner };
}

// Google Drive Helper
function uploadPhoto_(base64, fileName, mime) {
  const folder = getDriveFolder_();
  const raw = base64.includes(",") ? base64.split(",")[1] : base64;
  const blob = Utilities.newBlob(Utilities.base64Decode(raw), mime, fileName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return "https://drive.google.com/uc?export=view&id=" + file.getId();
}

function getDriveFolder_() {
  const f = DriveApp.getFoldersByName(APP_CONFIG.DRIVE_FOLDER_NAME);
  if (f.hasNext()) return f.next();
  const created = DriveApp.createFolder(APP_CONFIG.DRIVE_FOLDER_NAME);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return created;
}

// Helpers
function getSheet_(n) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);
  if (!s) throw new Error("Missing tab " + n + ". Run setupDatabase() first.");
  return s;
}
function read_(n) {
  const v = getSheet_(n).getDataRange().getValues();
  if (v.length < 2) return [];
  const h = v[0];
  return v.slice(1).map(function (r) {
    const o = {};
    h.forEach(function (k, i) { o[k] = r[i]; });
    return o;
  });
}
function phone_(p) { const d = String(p || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : d; }
function insta_(h) { const x = String(h || "").trim().replace(/^@+/, ""); return x ? "@" + x : ""; }
function id4_() { return Math.floor(1000 + Math.random() * 9000); }
function addDays_(d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
function iso_(d) { return Utilities.formatDate(new Date(d), Session.getScriptTimeZone() || "Asia/Kolkata", "yyyy-MM-dd"); }
