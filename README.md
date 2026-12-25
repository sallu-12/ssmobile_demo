# SS Mobile Shop — 3 Websites + Google Apps Script Backend (All 12 Features)

Is folder mein **SS Mobile Shop** ke liye **3 alag-alag 3D Glassmorphism themes** + poora **Google Apps Script + Google Sheets + Google Drive** backend ready hai.

## Files Included
- `theme1-obsidian-glass.html` — Dark Obsidian + Electric Cyan & Gold Glassmorphism
- `theme2-aurora-light.html` — Apple-style Frosted Aurora Light Glass (Indigo & Rose)
- `theme3-emerald-luxury.html` — Royal Emerald & Copper 3D Showroom
- `base.css` — Shared 3D tilt, floating orbs, glass cards, animations & responsive CSS
- `app.js` — Poora 12-feature interactive engine (Google Apps Script sync + local browser demo mode)
- `Code.gs` — Complete Google Apps Script backend (Sheets auto-setup + Google Drive uploads + Daily 9 AM trigger)

## Instant Preview (Local Browser)
Kisi bhi HTML file ko double-click karke browser mein kholo:
- `theme1-obsidian-glass.html`
- `theme2-aurora-light.html`
- `theme3-emerald-luxury.html`

Top-right button se **Customer View** aur **Shopkeeper Panel** ke beech switch karo. Bottom-left pill se teeno themes compare kar sakte ho!

## Google Apps Script + Sheets + Drive Deploy Steps (₹0 Cost)
1. **Google Drive** mein ek naya **Google Sheet** banao — naam rakho: `SS Mobile Shop DB`.
2. Sheet mein **Extensions → Apps Script** open karo.
3. Default `Code.gs` ko replace karke is folder ka `Code.gs` poora paste karo.
   - Top pe `APP_CONFIG` mein apna exact branch `CITY`, `PHONE` (91 ke saath), `INSTAGRAM_HANDLE`, aur `GOOGLE_REVIEW_URL` update karo.
4. Left sidebar mein `+` click karke ye files add karo:
   - `base.css` (HTML file bana kar `<style>...</style>` ke andar ya plain include — naam `base.css` rakho)
   - `app.js` (HTML file bana kar naam `app.js` rakho)
   - Jo theme pasand aaye: `theme1-obsidian-glass`, `theme2-aurora-light`, ya `theme3-emerald-luxury`
   - HTML file mein:
     - `<link rel="stylesheet" href="base.css">` ko replace karo: `<style><?!= include('base.css'); ?></style>`
     - `<script src="app.js"></script>` ko replace karo: `<script><?!= include('app.js'); ?></script>`
5. Apps Script editor mein upar function dropdown se **`setupDatabase`** select karke **Run** karo (1-time permission allow karo).
   - Saare **11 Google Sheet tabs** + sample data + **`SS_Mobile_Shop_Uploads` Google Drive folder** auto create ho jayenge!
6. **Deploy → New deployment → Web app**:
   - Execute as: `Me`
   - Who has access: `Anyone`
   - Generated URL ko **Instagram Bio**, **Counter QR**, aur **WhatsApp** mein lagao!
   - Theme switch directly URL se bhi kar sakte ho:
     - `?theme=obsidian`
     - `?theme=aurora`
     - `?theme=emerald`
7. *(Optional)* Daily 9 AM Birthday & Comeback summary email ke liye Apps Script → **Triggers → Add Trigger** → function: `sendDailyOwnerSummary` → Time-driven → Day timer → 9am–10am.
