/* =====================================================================
   SS MOBILE SHOP — 6 CORE KILLER FEATURES ENGINE
   1. Scratch Card & 3D Spin-to-Win (7-day coupon + real wheel labels + confetti)
   2. Counter QR Capture (?qr=1 → auto saves Name + Phone + @InstaID to Admin)
   3. Refer-a-Friend Chain (unique code + friend claim + tracker table)
   4. Birthday & Festival ₹500 Voucher (auto today birthday detect + 1-click WA)
   5. Happy Buyer Video & Insta Tag Hub (permission + Drive photo + ready caption)
   6. Monthly "Tag & Win" Lucky Draw (leaderboard + live random winner + confetti)
   ===================================================================== */

(function () {
  // FINAL PRODUCTION CONFIG
  const TRIAL_MODE = true;           // Allows Admin to pick winner anytime while testing
  const SCRATCH_DEMO_RESET = false;  // Keep Hero card Winner Locked on refresh until Admin picks!
  const ADMIN_PASS = "1234";         // Admin Panel password
  const ADMIN_AUTH_KEY = "ss_admin_unlocked_v1";

  const PRIZES = [
    { label: "₹50 Cash Off", color: "#0ea5e9" },
    { label: "₹40 Cover Off", color: "#f59e0b" },
    { label: "₹30 Cash Off", color: "#8b5cf6" },
    { label: "Free Stand", color: "#10b981" },
    { label: "₹20 Glass Off", color: "#ec4899" },
    { label: "Free Cleaning", color: "#6366f1" }
  ];

  const DEFAULT_STATE = {
    config: {
      SHOP_NAME: "SS Mobile Shop — Pardi",
      CITY: "Pardi, Nagpur",
      PHONE: "919876543210",
      INSTAGRAM_HANDLE: "ssmobile_official",
      INSTAGRAM_URL: "https://www.instagram.com/ssmobile_official/",
      REFERRAL_REWARD: "₹50 Off / Free Screen Cleaning",
      REPOST_BONUS: "Free Screen Cleaning + ₹40 Cover Off"
    },
    qrLeads: [
      { ID: "QR-101", CreatedAt: isoDate(new Date()), Name: "Rahul Deshmukh", Phone: "9876501111", InstaID: "@rahul_d07", Bought: "Mobile • iPhone 15", Source: "Counter QR" },
      { ID: "QR-102", CreatedAt: isoDate(new Date()), Name: "Sneha Patil", Phone: "9876502222", InstaID: "@sneha.clicks", Bought: "Tablet • iPad 10th", Source: "Counter QR" }
    ],
    coupons: [
      { Code: "SS-9K42P", Name: "Rahul Deshmukh", Phone: "9876501111", Prize: "Free 11D Glass", ExpiresAt: isoDate(addDays(new Date(), 7)), Status: "Active" }
    ],
    referrals: [
      { ID: "REF-101", OwnerName: "Rahul Deshmukh", OwnerPhone: "9876501111", Code: "RAHU111", FriendName: "Rohan Joshi", FriendPhone: "9876509988", Date: isoDate(new Date()), Status: "Redeemed", PointsGiven: true }
    ],
    refOwners: [
      { Code: "RAHU111", Name: "Rahul Deshmukh", Phone: "9876501111" }
    ],
    birthdays: [
      { ID: "BD-101", Name: "Rahul Deshmukh", Phone: "9876501111", DOB: isoDate(new Date()), InstaID: "@rahul_d07" },
      { ID: "BD-102", Name: "Aakash Verma", Phone: "9876503333", DOB: "2002-09-02", InstaID: "@aakash_v22" }
    ],
    videos: [
      { ID: "VID-101", CreatedAt: isoDate(new Date()), Name: "Rahul Deshmukh", Phone: "9876501111", Model: "iPhone 15 128GB", InstaID: "@rahul_d07", Permission: "Yes", PhotoURL: "", Status: "Posted" },
      { ID: "VID-102", CreatedAt: isoDate(new Date()), Name: "Vikas Sharma", Phone: "9876506666", Model: "Vivo V40 Pro", InstaID: "@vikas_sharma99", Permission: "Yes", PhotoURL: "", Status: "Pending Post" }
    ],
    lucky: [
      { ID: "LD-1", Name: "Rahul Deshmukh", Phone: "9876501111", InstaID: "@rahul_d07", Reason: "Unboxing Reel + Tag", Points: 3, Winner: "No" },
      { ID: "LD-2", Name: "Sneha Patil", Phone: "9876502222", InstaID: "@sneha.clicks", Reason: "Counter QR Scan", Points: 2, Winner: "No" },
      { ID: "LD-3", Name: "Aakash Verma", Phone: "9876503333", InstaID: "@aakash_v22", Reason: "Friend Referral", Points: 2, Winner: "No" },
      { ID: "LD-4", Name: "Vikas Sharma", Phone: "9876506666", InstaID: "@vikas_sharma99", Reason: "Story Repost", Points: 1, Winner: "No" }
    ],
    monthlyWinner: null,
    manualTop3: null
  };

  const STORE_KEY = "ss_mobile_6feat_v4";
  const isGAS = typeof google !== "undefined" && google.script && google.script.run;
  let state = loadState();
  let currentPrize = PRIZES[0].label;
  let wheelDeg = 0;

  // =================================================================
  // STORAGE & GOOGLE APPS SCRIPT BRIDGE
  // =================================================================

  function loadState() {
    try {
      const r = localStorage.getItem(STORE_KEY);
      if (r) {
        const parsed = JSON.parse(r);
        // On refresh, always show Hero card as "🔒 Winner Locked" until Admin picks again!
        parsed.monthlyWinner = null;
        return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

  function callGAS(action, payload) {
    if (!isGAS) return Promise.resolve(null);
    return new Promise((res, rej) => {
      google.script.run
        .withSuccessHandler(r => (r && r.ok) ? res(r.data) : rej(new Error(r?.error || "GAS error")))
        .withFailureHandler(rej)
        .apiCall(action, payload);
    });
  }

  // =================================================================
  // NAVIGATION (HOME GRID <-> OPENED FEATURE PANEL)
  // =================================================================

  let currentMode = "customer";
  let currentSection = "home";

  const CUST_MENU = [
    { id: "home", ico: "🏠", label: "Home" },
    { id: "scratch", ico: "🎁", label: "Scratch & Spin Gift" },
    { id: "qr", ico: "📱", label: "Counter QR (@InstaID)" },
    { id: "refer", ico: "🤝", label: "Refer-a-Friend Chain" },
    { id: "bday", ico: "🎂", label: "Birthday Special Gift" },
    { id: "video", ico: "📸", label: "Buyer Video & Insta Hub" },
    { id: "lucky", ico: "🏆", label: "Monthly Lucky Draw" }
  ];

  const ADMIN_MENU = [
    { id: "home", ico: "🏠", label: "Admin Dashboard" },
    { id: "all", ico: "📋", label: "All-in-One View" },
    { id: "qr", ico: "📱", label: "QR Scan Leads" },
    { id: "coupons", ico: "🎁", label: "Saved Gift Coupons" },
    { id: "refs", ico: "🤝", label: "Referral Tracker" },
    { id: "bday", ico: "🎂", label: "Birthdays & Festival" },
    { id: "videos", ico: "📸", label: "Unboxing Reels & Caption" },
    { id: "lucky", ico: "🏆", label: "Pick Lucky Winner" }
  ];

  function setupAppMenu() {
    const topbar = document.querySelector(".topbar");
    const modeSwitch = topbar?.querySelector(".mode-switch");

    if (topbar && !topbar.querySelector(".menu-dot-btn")) {
      const dotBtn = document.createElement("button");
      dotBtn.type = "button";
      dotBtn.className = "menu-dot-btn";
      dotBtn.setAttribute("aria-label", "Open Menu");
      dotBtn.innerHTML = "&#8942;";
      dotBtn.addEventListener("click", openDrawer);
      topbar.appendChild(dotBtn);
    }

    if (!document.getElementById("appDrawer")) {
      const backdrop = document.createElement("div");
      backdrop.id = "drawerBackdrop";
      backdrop.className = "drawer-backdrop";
      backdrop.addEventListener("click", closeDrawer);

      const drawer = document.createElement("aside");
      drawer.id = "appDrawer";
      drawer.className = "app-drawer";
      drawer.innerHTML = `
        <div class="drawer-head">
          <strong id="drawerTitle">SS Mobile Menu</strong>
          <button type="button" class="drawer-close" aria-label="Close">✕</button>
        </div>
        <div id="drawerModeSlot" class="drawer-mode-slot"></div>
        <div id="drawerList" class="drawer-list"></div>
        <div class="drawer-foot">
          <div class="drawer-themes">
            <small>Switch Theme</small>
            <div class="drawer-theme-row" id="drawerThemeRow"></div>
          </div>
        </div>`;
      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
      drawer.querySelector(".drawer-close")?.addEventListener("click", closeDrawer);
    }

    // Move the existing [Customer | Admin] pill switcher into the 3-dot drawer!
    const slot = document.getElementById("drawerModeSlot");
    if (modeSwitch && slot && modeSwitch.parentElement !== slot) {
      slot.appendChild(modeSwitch);
    }

    renderDrawerItems();
  }

  function updateThemeLinks() {
    const themeRow = document.getElementById("drawerThemeRow");
    if (!themeRow) return;
    const port = window.location.port;
    const host = window.location.hostname || "";
    const isLocal = !!port;
    const isGASHost = host.includes("googleusercontent.com") || host.includes("script.google.com");
    const themes = isLocal
      ? [
          { name: "Obsidian", active: port === "3001", url: "http://localhost:3001/" + currentMode },
          { name: "Aurora", active: port === "3002", url: "http://localhost:3002/" + currentMode },
          { name: "Emerald", active: port === "3003", url: "http://localhost:3003/" + currentMode }
        ]
      : isGASHost
        ? [
            { name: "Obsidian", active: document.title.includes("Obsidian"), url: "?theme=obsidian&panel=" + currentMode },
            { name: "Aurora", active: document.title.includes("Aurora"), url: "?theme=aurora&panel=" + currentMode },
            { name: "Emerald", active: document.title.includes("Emerald"), url: "?theme=emerald&panel=" + currentMode }
          ]
        : [
            { name: "Obsidian", active: document.title.includes("Obsidian"), url: "theme1-obsidian-glass.html" },
            { name: "Aurora", active: document.title.includes("Aurora"), url: "theme2-aurora-light.html" },
            { name: "Emerald", active: document.title.includes("Emerald"), url: "theme3-emerald-luxury.html" }
          ];
    themeRow.innerHTML = themes.map(t =>
      `<a href="${t.url}" class="${t.active ? 'active' : ''}">${t.name}</a>`
    ).join("");
  }

  function renderDrawerItems() {
    updateThemeLinks();
    const list = document.getElementById("drawerList");
    const title = document.getElementById("drawerTitle");
    if (!list) return;
    const items = currentMode === "admin" ? ADMIN_MENU : CUST_MENU;
    if (title) title.textContent = currentMode === "admin" ? "Admin Features" : "Customer Features";

    list.innerHTML = items.map(it => `
      <button type="button" class="drawer-item ${currentSection === it.id ? 'active' : ''}" data-drawer-go="${it.id}">
        <span class="di-ico">${it.ico}</span>
        <span>${it.label}</span>
      </button>`).join("") + `
      <button type="button" class="drawer-item" id="drawerWebQrBtn">
        <span class="di-ico">🌐</span>
        <span>Scan Website QR</span>
      </button>
      <a href="${esc(state.config.INSTAGRAM_URL)}" target="_blank" rel="noopener" class="drawer-item" style="text-decoration:none;border-top:1px solid var(--border);margin-top:6px;padding-top:14px;">
        <span class="di-ico">📸</span>
        <span>Follow @${esc(state.config.INSTAGRAM_HANDLE)} ↗</span>
      </a>`;
    document.getElementById("drawerWebQrBtn")?.addEventListener("click", openWebsiteQrModal);

    list.querySelectorAll("[data-drawer-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.drawerGo;
        if (currentMode === "admin") openAdmin(target);
        else openCust(target);
        closeDrawer();
      });
    });
  }

  function openDrawer() {
    renderDrawerItems();
    document.getElementById("drawerBackdrop")?.classList.add("open");
    document.getElementById("appDrawer")?.classList.add("open");
  }
  function closeDrawer() {
    document.getElementById("drawerBackdrop")?.classList.remove("open");
    document.getElementById("appDrawer")?.classList.remove("open");
  }

  function isAdminAuthed() {
    try { return localStorage.getItem(ADMIN_AUTH_KEY) === "1"; } catch (e) { return false; }
  }

  function showAdminLoginModal() {
    let bd = document.getElementById("adminAuthBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "adminAuthBackdrop";
      bd.className = "top5-backdrop";
      bd.innerHTML = `
        <div class="top5-modal" style="max-width:360px;">
          <div class="top5-head">
            <h3>🔒 Admin Login</h3>
            <button type="button" class="drawer-close" id="adminAuthClose" aria-label="Close">✕</button>
          </div>
          <p style="font-size:13px;color:var(--muted);margin-bottom:14px;">Shopkeeper Admin Panel kholne ke liye password daalo.</p>
          <form id="adminAuthForm">
            <div class="field">
              <label>Admin Password</label>
              <input id="adminPassInput" type="password" placeholder="Enter password" autocomplete="current-password" required>
            </div>
            <div id="adminAuthErr" style="font-size:12.5px;color:var(--red);min-height:18px;margin-bottom:8px;"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Unlock Admin Panel</button>
          </form>
        </div>`;
      document.body.appendChild(bd);
      bd.querySelector("#adminAuthClose")?.addEventListener("click", () => {
        bd.classList.remove("open");
        if (currentMode !== "admin") setMode("customer", true);
      });
      bd.addEventListener("click", e => {
        if (e.target === bd) {
          bd.classList.remove("open");
          if (currentMode !== "admin") setMode("customer", true);
        }
      });
      bd.querySelector("#adminAuthForm")?.addEventListener("submit", e => {
        e.preventDefault();
        const entered = (document.getElementById("adminPassInput")?.value || "").trim();
        if (entered === ADMIN_PASS) {
          try { localStorage.setItem(ADMIN_AUTH_KEY, "1"); } catch (err) {}
          bd.classList.remove("open");
          document.getElementById("adminAuthErr").textContent = "";
          document.getElementById("adminPassInput").value = "";
          setMode("admin", true);
          toast("✅ Admin Panel Unlocked!");
        } else {
          document.getElementById("adminAuthErr").textContent = "❌ Galat password! Try again.";
        }
      });
    }
    bd.classList.add("open");
    setTimeout(() => document.getElementById("adminPassInput")?.focus(), 100);
  }

  function setMode(mode, skipAuth) {
    const m = mode === "admin" ? "admin" : "customer";
    if (m === "admin" && !skipAuth) {
      closeDrawer();
      showAdminLoginModal();
      return;
    }
    currentMode = m;
    document.querySelectorAll("[data-mode-btn]").forEach(b => b.classList.toggle("active", b.dataset.modeBtn === m));
    document.getElementById("customerApp")?.classList.toggle("hidden", m !== "customer");
    document.getElementById("adminApp")?.classList.toggle("hidden", m !== "admin");
    if (m === "customer") openCust("home");
    else openAdmin("home");
    renderAll();
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("panel", m);
      u.searchParams.delete("qr");
      window.history.replaceState({}, "", u.toString());
    } catch (e) {}
  }

  const NAV_KEY = "ss_last_nav_v1";

  function saveNav() {
    try { localStorage.setItem(NAV_KEY, JSON.stringify({ mode: currentMode, section: currentSection })); } catch (e) {}
  }

  function loadNav() {
    try {
      const raw = localStorage.getItem(NAV_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { mode: "customer", section: "home" };
  }

  function openCust(id, skipScroll) {
    currentSection = id;
    document.getElementById("custHome")?.classList.toggle("hidden", id !== "home");
    document.querySelectorAll("[data-c-panel]").forEach(p => p.classList.toggle("hidden", p.dataset.cPanel !== id));
    if (id === "scratch") {
      setTimeout(() => { initScratch(); drawWheel(); }, 60);
    }
    if (id === "qr") setupQR();
    saveNav();
    renderDrawerItems();
    if (!skipScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAdmin(id, skipScroll) {
    currentSection = id;
    const isAll = id === "all";
    document.getElementById("adminHome")?.classList.toggle("hidden", id !== "home");
    document.querySelectorAll("[data-a-panel]").forEach(p => {
      p.classList.toggle("hidden", !isAll && p.dataset.aPanel !== id);
      const backBtn = p.querySelector(".back-btn");
      if (backBtn) backBtn.classList.toggle("hidden", isAll && p.dataset.aPanel !== "qr");
    });
    renderAll();
    saveNav();
    renderDrawerItems();
    if (!skipScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function injectAdminAllButton() {
    const adminHome = document.getElementById("adminHome");
    if (!adminHome || document.getElementById("adminAllBtn")) return;
    const head = adminHome.querySelector(".section-label");
    if (!head) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "adminAllBtn";
    btn.className = "btn btn-primary btn-sm";
    btn.innerHTML = "📋 View All 6 Sections";
    btn.addEventListener("click", () => openAdmin("all"));
    head.appendChild(btn);
  }

  // =================================================================
  // INIT
  // =================================================================

  function getTop3Grouped() {
    if (Array.isArray(state.manualTop3) && state.manualTop3.length > 0) {
      return state.manualTop3.slice(0, 3);
    }
    const map = {};
    state.lucky.forEach(l => {
      const key = cleanPhone(l.Phone) || (l.InstaID || l.Name || "").toLowerCase();
      if (!key) return;
      if (!map[key]) {
        map[key] = { Name: l.Name, Phone: l.Phone, InstaID: l.InstaID || "", Points: 0, Reasons: [] };
      }
      map[key].Points += Number(l.Points || 0);
      if (l.InstaID && !map[key].InstaID) map[key].InstaID = l.InstaID;
      if (l.Reason && !map[key].Reasons.includes(l.Reason)) map[key].Reasons.push(l.Reason);
    });
    return Object.values(map).sort((a, b) => b.Points - a.Points).slice(0, 3);
  }

  function refreshTop5Button() {
    const row = document.querySelector(".avatar-row");
    if (!row) return;
    const top3 = getTop3Grouped();
    const initials = (top3.length ? top3 : [{ Name: "R" }, { Name: "S" }, { Name: "A" }])
      .map(x => `<span>${esc((x.Name || "S").charAt(0).toUpperCase())}</span>`).join("") + `<span class="av-more">TOP 3</span>`;

    row.innerHTML = `
      <div class="avatars">${initials}</div>
      <div class="top5-label">
        <div class="top5-title-line">
          <strong>Top 3 Buyers</strong>
          <span class="top5-rating">★ 4.8</span>
        </div>
        <small>Pardi, Nagpur • <a href="${esc(state.config.INSTAGRAM_URL)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:var(--accent);text-decoration:none;font-weight:800;">@${esc(state.config.INSTAGRAM_HANDLE)} ↗</a></small>
      </div>
      <span class="top5-arrow" aria-hidden="true">›</span>`;
  }

  function setupTop5Button() {
    const row = document.querySelector(".avatar-row");
    if (!row || row.dataset.top5Ready === "1") return;
    row.dataset.top5Ready = "1";
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");

    refreshTop5Button();
    row.addEventListener("click", openTop5Modal);
    row.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") openTop5Modal(); });

    if (!document.getElementById("top5Backdrop")) {
      const bd = document.createElement("div");
      bd.id = "top5Backdrop";
      bd.className = "top5-backdrop";
      bd.innerHTML = `
        <div class="top5-modal">
          <div class="top5-head">
            <h3>🏆 Top 3 Champions</h3>
            <button type="button" class="drawer-close" id="top5Close" aria-label="Close">✕</button>
          </div>
          <div id="top5List"></div>
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:12px;" id="top5GoLucky">Open Full Lucky Draw →</button>
        </div>`;
      document.body.appendChild(bd);
      bd.addEventListener("click", e => { if (e.target === bd) bd.classList.remove("open"); });
      bd.querySelector("#top5Close")?.addEventListener("click", () => bd.classList.remove("open"));
      bd.querySelector("#top5GoLucky")?.addEventListener("click", () => {
        bd.classList.remove("open");
        setMode("customer");
        openCust("lucky");
      });
    }
  }

  function openTop5Modal() {
    const list = document.getElementById("top5List");
    const bd = document.getElementById("top5Backdrop");
    if (!list || !bd) return;
    const medals = ["🥇", "🥈", "🥉"];
    const tierCls = ["tier-1", "tier-2", "tier-3"];
    const tierName = ["GOLD #1", "SILVER #2", "BRONZE #3"];
    const top3 = getTop3Grouped();
    list.innerHTML = top3.map((u, i) => `
      <div class="top3-card ${tierCls[i] || ''}">
        <div class="top3-avatar">
          ${esc((u.Name || "S").charAt(0).toUpperCase())}
          <span class="top3-medal">${medals[i]}</span>
        </div>
        <div class="top3-info">
          <div class="top3-tier">${tierName[i]}</div>
          <strong>${esc(u.Name)}</strong>
          <small>${esc(u.InstaID || u.Phone)}</small>
        </div>
        <div class="top3-score"><b>${u.Points}</b><span>PTS</span></div>
      </div>`).join("");
    bd.classList.add("open");
  }

  function setupHowItWorks() {
    const actions = document.querySelector(".hero-actions");
    if (actions && !document.getElementById("howItWorksBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "howItWorksBtn";
      btn.className = "btn btn-ghost";
      btn.innerHTML = "ℹ️ How It Works";
      btn.addEventListener("click", () => document.getElementById("hiwBackdrop")?.classList.add("open"));
      actions.appendChild(btn);
    }

    if (!document.getElementById("hiwBackdrop")) {
      const bd = document.createElement("div");
      bd.id = "hiwBackdrop";
      bd.className = "top5-backdrop";
      bd.innerHTML = `
        <div class="top5-modal" style="max-width:460px;max-height:86vh;overflow-y:auto;">
          <div class="top5-head">
            <h3>ℹ️ How It Works (Simple Guide)</h3>
            <button type="button" class="drawer-close" id="hiwClose" aria-label="Close">✕</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:13px;">
            <div class="card" style="padding:13px 15px;">
              <b>⭐ Points Kya Hote Hain?</b>
              <p style="color:var(--muted);margin-top:3px;">Jitne zyada points, utna zyada Top 3 mein aane aur Monthly Winner banne ka chance!</p>
            </div>
            <div class="card" style="padding:13px 15px;">
              <b>📈 Points Kaise Milte Hain?</b>
              <ul style="margin:6px 0 0 18px;color:var(--muted);line-height:1.6;">
                <li>📱 <b>Counter QR Scan:</b> +1 Point</li>
                <li>🤝 <b>Friend Referral:</b> +2 Points (dost ko laao)</li>
                <li>📸 <b>Insta Reel Tag / Story Share:</b> +2 Points *(Admin verify ke baad)*</li>
              </ul>
            </div>
            <div class="card" style="padding:13px 15px;">
              <b>🏆 Top 3 Champions &amp; Monthly Winner</b>
              <p style="color:var(--muted);margin-top:3px;">Top 3 Champions mein se mahine mein <b>1 Winner</b> chuna jata hai. Admin aapko <b>4-digit Secret Code</b> WhatsApp karega — Hero card pe code daal ke <b>Golden Scratch Card</b> unlock karo!</p>
            </div>
            <div class="card" style="padding:13px 15px;">
              <b>🎡 Spin-to-Win &amp; Birthday Gifts</b>
              <ul style="margin:6px 0 0 18px;color:var(--muted);line-height:1.6;">
                <li>Naam + 10-digit Number daalo &amp; Spin karo (<b>up to ₹50 Cash Off</b>, Cover/Glass Off, Free Stand &amp; Cleaning — 7 din valid!).</li>
                <li>🎂 Birthday save karo aur <b>Special Gift</b> code pao.</li>
              </ul>
            </div>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:14px;" id="hiwOk">Samajh Aa Gaya ✓</button>
        </div>`;
      document.body.appendChild(bd);
      bd.addEventListener("click", e => { if (e.target === bd) bd.classList.remove("open"); });
      bd.querySelector("#hiwClose")?.addEventListener("click", () => bd.classList.remove("open"));
      bd.querySelector("#hiwOk")?.addEventListener("click", () => bd.classList.remove("open"));
    }
  }

  async function init() {
    if (isGAS) {
      try {
        const remote = await callGAS("getInitialData", {});
        if (remote) state = Object.assign(state, remote);
      } catch (e) {}
    }
    setupAppMenu();
    injectAdminAllButton();
    setupTop5Button();
    setupHowItWorks();
    bindForms();
    setupQR();
    drawWheel();
    renderAll();

    // Live cross-tab sync: when Admin approves in another tab, Customer tab unlocks immediately!
    window.addEventListener("storage", e => {
      if (e.key === STORE_KEY && e.newValue) {
        try {
          state = JSON.parse(e.newValue);
          renderAll();
        } catch (err) {}
      }
    });

    // Lock Admin logout helper exposed on window.SS
    if (window.SS) {
      window.SS.lockAdmin = () => {
        try { localStorage.removeItem(ADMIN_AUTH_KEY); } catch (err) {}
        setMode("customer", true);
        toast("🔒 Admin Panel Locked");
      };
    }

    document.querySelectorAll("[data-mode-btn]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.modeBtn)));

    const qs = new URLSearchParams(window.location.search);
    if (qs.get("qr") === "1") {
      setMode("customer", true);
      openCust("qr", true);
    } else {
      const savedNav = loadNav();
      if (savedNav.mode === "admin" && isAdminAuthed()) {
        setMode("admin", true);
        openAdmin(savedNav.section || "home", true);
      } else {
        setMode("customer", true);
        openCust(savedNav.mode === "customer" ? (savedNav.section || "home") : "home", true);
      }
    }
  }

  // =================================================================
  // RENDER ALL TABLES & STATS
  // =================================================================

  function renderAll() {
    setTxt("stQr", state.qrLeads.length);
    setTxt("stCoupons", state.coupons.length);
    setTxt("stRefs", state.referrals.length);
    setTxt("stReels", state.videos.length);
    setTxt("stLucky", state.lucky.length);
    const todayBdays = getTodayBirthdays();
    setTxt("stBday", todayBdays.length);

    // 1. Coupons table (Admin)
    fill("tbCoupons", state.coupons.map(c => `
      <tr>
        <td><span class="badge b-hot">${esc(c.Code)}</span></td>
        <td><b>${esc(c.Name)}</b></td>
        <td>${esc(c.Phone)}</td>
        <td>${esc(c.Prize)}</td>
        <td>${esc(c.ExpiresAt)}</td>
        <td><span class="badge b-ok">${esc(c.Status)}</span></td>
      </tr>`).join(""));

    // 2. QR Leads table (Admin)
    fill("tbQrLeads", state.qrLeads.map(q => {
      const bought = q.Bought || q.Category || "—";
      const msg = `Namaste ${q.Name} ji! SS Mobile Shop pe ${bought !== "—" ? bought + " ke liye " : ""}thank you! Aapka @${q.InstaID.replace(/^@/,'')} save ho gaya hai. Latest offer chahiye to reply karein!`;
      return `<tr>
        <td><b>${esc(q.Name)}</b><div style="font-size:11.5px;color:var(--muted);">${esc(bought)}</div></td>
        <td>${esc(q.Phone)}</td>
        <td><span class="badge b-info">${esc(q.InstaID)}</span></td>
        <td>${esc(q.CreatedAt)}</td>
        <td><a class="btn btn-wa btn-sm" href="${wa(q.Phone, msg)}" target="_blank">WhatsApp</a></td>
      </tr>`;
    }).join(""));

    // 3. Referrals table (Admin shows Approve button; Customer shows clean status!)
    fill("tbReferrals", state.referrals.map(r => {
      const done = r.Status === "Redeemed";
      return `<tr>
        <td><b>${esc(r.OwnerName)}</b></td>
        <td><span class="badge b-info">${esc(r.Code)}</span></td>
        <td>${esc(r.FriendName)} (${esc(r.FriendPhone)})</td>
        <td>
          ${done
            ? '<span class="badge b-ok">✓ Redeemed</span>'
            : `<div style="display:flex;gap:6px;align-items:center;"><span class="badge b-hot">Pending</span><button class="btn btn-primary btn-sm" onclick="window.SS.approveReferral('${esc(r.ID)}')">Approve (+2 Pts)</button></div>`}
        </td>
      </tr>`;
    }).join(""));
    fill("tbReferralsCust", state.referrals.map(r => `
      <tr>
        <td><b>${esc(r.OwnerName)}</b></td>
        <td><span class="badge b-info">${esc(r.Code)}</span></td>
        <td>${esc(r.FriendName)}</td>
        <td><span class="badge ${r.Status === 'Redeemed' ? 'b-ok' : 'b-hot'}">${esc(r.Status)}</span></td>
      </tr>`).join(""));

    // 4. Today's Birthdays (Admin)
    const bdBox = document.getElementById("adminBdayCards");
    if (bdBox) {
      bdBox.innerHTML = todayBdays.length ? todayBdays.map(b => {
        const code = "BDAY-" + b.Name.slice(0, 3).toUpperCase() + "GIFT";
        const msg = `Happy Birthday ${b.Name} ji! 🎂 SS Mobile Shop ki taraf se aapko ek Special Birthday Gift (Code: ${code}) — agle 10 din mein dukaan pe aake claim karein!`;
        return `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;padding:16px;">
          <div><strong>🎉 ${esc(b.Name)}</strong><div style="font-size:12.5px;color:var(--muted);">${esc(b.Phone)} • Code: <b>${code}</b></div></div>
          <a class="btn btn-wa btn-sm" href="${wa(b.Phone, msg)}" target="_blank">Send Gift Msg</a>
        </div>`;
      }).join("") : `<p style="color:var(--muted);font-size:13.5px;">Aaj kisi ka birthday nahi hai. Customer jab Birthday save karega to automatic yahan dikhega!</p>`;
    }

    // 5. Video & Insta Hub (Admin — Verified +2 Pts ONLY on Shared!)
    fill("tbVideos", state.videos.map(v => {
      const cap = `Congratulations ${v.Name} bhai! 🎉\nNew ${v.Model} from @${state.config.INSTAGRAM_HANDLE}\nTag: ${v.InstaID}\n#SSMobileShop #HappyCustomer`;
      const waMsg = `Bhai ${v.Name}, aapki unboxing reel live ho gayi hai! 🎉 Story pe share karke @${state.config.INSTAGRAM_HANDLE} tag karo aur *+2 Lucky Points + ${state.config.REPOST_BONUS}* unlock karo!`;
      const btnLabel = v.Status === "Pending Post"
        ? "Mark Posted"
        : v.Status === "Posted"
          ? "Verify Shared ✓ (+2 Pts)"
          : "✓ +2 Pts Added";
      const isDone = v.Status === "Shared";
      return `<tr>
        <td><b>${esc(v.Name)}</b><div style="font-size:11.5px;color:var(--muted);">${esc(v.Model)}</div></td>
        <td><span class="badge b-pink">${esc(v.InstaID)}</span></td>
        <td>${esc(v.Permission)}</td>
        <td><span class="badge ${isDone ? 'b-ok' : 'b-hot'}">${esc(v.Status)}</span></td>
        <td><div style="display:flex;gap:6px;">
          <button class="btn btn-ghost btn-sm" onclick="window.SS.copy('${escAttr(cap)}')">Copy Caption</button>
          <a class="btn btn-wa btn-sm" href="${wa(v.Phone, waMsg)}" target="_blank">Repost WA</a>
          <button class="btn ${isDone ? 'btn-ghost' : 'btn-primary'} btn-sm" ${isDone ? 'disabled' : ''} onclick="window.SS.nextVideo('${esc(v.ID)}')">${btnLabel}</button>
        </div></td>
      </tr>`;
    }).join(""));

    // 6. Lucky Draw Leaderboard (STRICTLY TOP 3 ONLY — uses Admin Manual Top 3 if set!)
    const top3All = getTop3Grouped();
    const curMonth = isoDate(new Date()).slice(0, 7);
    const mw = (state.monthlyWinner && state.monthlyWinner.month === curMonth) ? state.monthlyWinner : null;
    const ldRows = top3All.map((l, i) => {
      const isWin = mw && cleanPhone(mw.Phone) === cleanPhone(l.Phone);
      return `<tr>
        <td><b>#${i + 1}</b></td>
        <td><b>${esc(l.Name)}</b></td>
        <td><span class="badge b-info">${esc(l.InstaID || '—')}</span></td>
        <td>${esc(l.Reasons.join(", "))}</td>
        <td><b>${l.Points}</b></td>
        <td>${isWin ? '<span class="badge b-hot">🏆 MONTH WINNER</span>' : (i === 0 ? '<span class="badge b-ok">#1 TOP</span>' : '<span style="color:var(--muted);">Finalist</span>')}</td>
      </tr>`;
    }).join("");
    fill("tbLucky", ldRows);
    fill("tbLuckyAdmin", ldRows);

    // Admin Winner Banner shows Secret 4-Digit Access Code + 1-click Copy + WA send!
    const monthLabel = mw ? formatMonth(mw.month) : "";
    const wHtmlCust = mw
      ? `<div class="winner-banner"><div style="font-size:12px;font-weight:800;">🏆 ${esc(monthLabel)} OFFICIAL WINNER</div><div style="font-size:26px;font-weight:900;margin:6px 0;">${esc(mw.Name)}</div><div class="badge b-hot">${esc(mw.InstaID || mw.Phone)} • ${mw.Points} pts</div>${mw.Reasons ? `<div style="font-size:12px;color:var(--muted);margin-top:6px;">Work: ${esc(mw.Reasons)}</div>` : ""}</div>`
      : "";
    const waWinMsg = mw ? `Badhai ho ${mw.Name} ji! 🎉 Aap SS Mobile Shop ke ${monthLabel} Lucky Winner hain! Website khol ke apna Secret 4-Digit Code *${mw.accessCode || "----"}* daalo aur Golden Scratch Card unlock karo! 🎁` : "";
    const wHtmlAdmin = mw
      ? `<div class="winner-banner">
          <div style="font-size:12px;font-weight:800;">🏆 ${esc(monthLabel)} OFFICIAL WINNER</div>
          <div style="font-size:26px;font-weight:900;margin:6px 0;">${esc(mw.Name)}</div>
          <div class="badge b-hot">${esc(mw.InstaID || mw.Phone)} • ${mw.Points} pts</div>
          ${mw.Reasons ? `<div style="font-size:12px;color:var(--muted);margin-top:6px;">Work: ${esc(mw.Reasons)}</div>` : ""}
          <div style="margin-top:14px;padding:12px;border-radius:14px;background:var(--bg-2);border:1.5px dashed var(--accent-2);display:inline-flex;flex-direction:column;gap:8px;align-items:center;">
            <span style="font-size:11px;font-weight:800;color:var(--muted);letter-spacing:0.6px;">SECRET 4-DIGIT SCRATCH CODE</span>
            <strong style="font-size:28px;font-weight:900;letter-spacing:6px;color:var(--accent-2);">${esc(mw.accessCode || "----")}</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-ghost btn-sm" onclick="window.SS.copy('${esc(mw.accessCode || "")}')">📋 Copy Code</button>
              <a class="btn btn-wa btn-sm" href="${wa(mw.Phone, waWinMsg)}" target="_blank">Send on WhatsApp</a>
              <button type="button" class="btn btn-ghost btn-sm" onclick="window.SS.clearWinner()">🗑 Reset Winner</button>
            </div>
          </div>
        </div>`
      : "";
    const manualEditor = `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <h3 style="font-size:16px;">✏️ Set Top 3 Champions (Manual)</h3>
          ${Array.isArray(state.manualTop3) && state.manualTop3.length ? `<button type="button" class="btn btn-ghost btn-sm" onclick="window.SS.resetTop3()">Auto Points Wapas</button>` : `<span class="badge b-info">Auto Mode</span>`}
        </div>
        <form id="manualTop3Form" onsubmit="window.SS.saveManualTop3(event)">
          ${[0, 1, 2].map(i => {
            const cur = top3All[i] || { Name: "", InstaID: "", Points: 3 - i };
            const medals = ["🥇 #1 Gold", "🥈 #2 Silver", "🥉 #3 Bronze"];
            return `<div class="fgrid" style="grid-template-columns:1.3fr 1.2fr 0.6fr;gap:8px;margin-bottom:8px;">
              <div class="field" style="margin:0;"><label>${medals[i]}</label><input id="t3n${i}" value="${esc(cur.Name)}" placeholder="Name" required></div>
              <div class="field" style="margin:0;"><label>@InstaID</label><input id="t3i${i}" value="${esc(cur.InstaID || '')}" placeholder="@handle"></div>
              <div class="field" style="margin:0;"><label>Pts</label><input id="t3p${i}" type="number" min="0" value="${Number(cur.Points || 0)}"></div>
            </div>`;
          }).join("")}
          <button type="submit" class="btn btn-primary btn-sm" style="width:100%;margin-top:8px;">💾 Save Top 3 (Customer pe Live Dikhega)</button>
        </form>
      </div>`;
    fill("winnerCust", wHtmlCust);
    fill("winnerAdmin", wHtmlAdmin + manualEditor);

    refreshTop5Button();
    renderHeroWinnerScratch();
  }

  const MEGA_PRIZES = [
    "Free Screen Glass",
    "Free Charging Cable",
    "Free Back Cover",
    "₹50 Cash Off",
    "₹40 Accessory Off",
    "₹30 Cash Off"
  ];

  let winnerVerifiedPhone = "";

  function renderHeroWinnerScratch() {
    const screen = document.querySelector(".device-screen");
    if (!screen) return;
    const curMonth = isoDate(new Date()).slice(0, 7);
    const mw = (state.monthlyWinner && state.monthlyWinner.month === curMonth) ? state.monthlyWinner : null;

    if (!mw) {
      screen.style.padding = "";
      screen.innerHTML = `
        <span style="font-size:10.5px;font-weight:900;letter-spacing:1.2px;padding-right:44px;opacity:0.9;">${esc(formatMonth(curMonth))} DRAW</span>
        <div>
          <div style="font-size:clamp(22px,5.5vw,27px);font-weight:900;line-height:1.12;display:flex;align-items:center;gap:8px;">🔒 Winner Locked</div>
          <div style="font-size:12.5px;opacity:0.9;margin-top:6px;">Unlocks exclusively for this month's lucky winner</div>
        </div>
        <div style="font-size:11.5px;font-weight:700;opacity:0.85;">SS Mobile Shop • Official Rewards</div>`;
      return;
    }

    if (!mw.winnerPrize) {
      mw.winnerPrize = MEGA_PRIZES[Math.floor(Math.random() * MEGA_PRIZES.length)];
      saveState();
    }

    const isUnlocked = !!mw.scratchApproved;

    // Customer view: winner enters the 4-digit Secret Access Code given by Admin!
    if (!isUnlocked && !mw.scratched) {
      screen.style.padding = "";
      screen.innerHTML = `
        <span style="font-size:10.5px;font-weight:900;letter-spacing:1px;padding-right:44px;">🏆 ${esc(formatMonth(mw.month))} WINNER</span>
        <div>
          <div style="font-size:clamp(20px,5.2vw,25px);font-weight:900;line-height:1.15;">${esc(mw.Name)}</div>
          <div style="font-size:11.5px;opacity:0.92;margin-top:4px;">Enter 4-digit code to unlock scratch card</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;width:100%;">
          <input id="winCodeInput" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" onkeydown="if(event.key==='Enter')window.SS.unlockWithCode()" style="flex:1;min-width:0;border:none;border-radius:12px;padding:9px 12px;font-size:14px;font-weight:800;letter-spacing:2px;text-align:center;color:#0f172a;background:rgba(255,255,255,0.95);outline:none;">
          <button type="button" onclick="window.SS.unlockWithCode()" style="border:none;border-radius:12px;padding:9px 14px;font-size:12.5px;font-weight:800;background:#0f172a;color:#fff;cursor:pointer;white-space:nowrap;">Unlock</button>
        </div>`;
      return;
    }

    // Already scratched -> show prize locked (code shown when unlocked/admin)
    if (mw.scratched) {
      screen.style.padding = "";
      const showCode = isUnlocked || currentMode === "admin";
      screen.innerHTML = `
        <span style="font-size:clamp(10px,2.8vw,11px);font-weight:900;letter-spacing:1px;padding-right:44px;">🏆 ${esc(formatMonth(mw.month))} WINNER GIFT</span>
        <div>
          <div style="font-size:clamp(20px,5.2vw,26px);font-weight:900;line-height:1.15;word-break:break-word;">${esc(mw.winnerPrize)}</div>
          <div style="font-size:clamp(11.5px,3.2vw,13px);opacity:0.95;margin-top:6px;">Claimed by <b>${esc(mw.Name)}</b></div>
        </div>
        <div style="font-size:clamp(11px,3vw,12.5px);font-weight:800;">${showCode ? `Code: <b>${esc(mw.winnerCode || "WIN-SS")}</b> ✓` : "✓ Claimed by Winner"}</div>`;
      return;
    }

    const devCard = screen.closest(".device-card");
    if (devCard) devCard.style.animation = "none";

    screen.style.padding = "0";
    screen.innerHTML = `
      <div style="position:relative;width:100%;height:196px;border-radius:22px;overflow:hidden;">
        <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:18px;background:linear-gradient(135deg,#0f172a,#312e81,#be185d);color:#fff;">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:1px;color:#fde68a;">🎉 ${esc(mw.Name.toUpperCase())} WON</div>
            <strong style="font-size:22px;display:block;margin:6px 0;">${esc(mw.winnerPrize)}</strong>
            <div style="font-size:11.5px;opacity:0.9;">Show at SS Mobile Shop (7 days)</div>
          </div>
        </div>
        <canvas id="heroScratchCanvas" style="position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;transition:opacity 0.45s ease;"></canvas>
      </div>`;

    const c = document.getElementById("heroScratchCanvas");
    if (!c) return;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = c.getBoundingClientRect();
    const cssW = Math.max(240, rect.width || screen.offsetWidth || 320);
    const cssH = 196;
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    ctx.scale(dpr, dpr);

    // Rich brushed metallic gold foil
    const g = ctx.createLinearGradient(0, 0, cssW, cssH);
    g.addColorStop(0, "#d97706");
    g.addColorStop(0.32, "#fde68a");
    g.addColorStop(0.65, "#f59e0b");
    g.addColorStop(1, "#b45309");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle sparkle dots for premium scratch foil look
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % cssW, (i * 41) % cssH, (i % 3) + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#451a03";
    ctx.font = "800 15px Plus Jakarta Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏆 " + mw.Name + " — Winner!", cssW / 2, cssH / 2 - 10);
    ctx.font = "700 13px Plus Jakarta Sans, sans-serif";
    ctx.fillText("✨ Swipe to Scratch & Reveal ✨", cssW / 2, cssH / 2 + 16);

    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 48;

    let drawing = false;
    let lastPt = null;
    let moves = 0;
    let done = false;

    const getPt = e => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const checkCleared = () => {
      if (done) return;
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
      let cleared = 0, total = 0;
      for (let i = 3; i < pixels.length; i += 64) {
        total++;
        if (pixels[i] === 0) cleared++;
      }
      if (total > 0 && cleared / total >= 0.42) {
        done = true;
        c.style.opacity = "0";
        c.style.pointerEvents = "none";
        mw.scratched = true;
        mw.winnerCode = "WIN-" + Math.random().toString(36).substring(2, 6).toUpperCase();
        state.coupons.unshift({
          Code: mw.winnerCode, Name: mw.Name, Phone: cleanPhone(mw.Phone),
          Prize: mw.winnerPrize, ExpiresAt: isoDate(addDays(new Date(), 7)), Status: "Winner Gift"
        });
        saveState();
        fireConfetti();
        toast("🎉 Unlocked: " + mw.winnerPrize + " (" + mw.winnerCode + ")");
        setTimeout(() => {
          if (devCard) devCard.style.animation = "";
          renderHeroWinnerScratch();
        }, 1200);
      }
    };

    c.addEventListener("pointerdown", e => {
      if (done) return;
      drawing = true;
      lastPt = getPt(e);
      c.setPointerCapture?.(e.pointerId);
      ctx.beginPath();
      ctx.arc(lastPt.x, lastPt.y, 24, 0, Math.PI * 2);
      ctx.fill();
    });
    c.addEventListener("pointermove", e => {
      if (!drawing || done) return;
      const pt = getPt(e);
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
      if (++moves % 10 === 0) checkCleared();
    });
    const endDraw = () => {
      if (!drawing) return;
      drawing = false;
      lastPt = null;
      checkCleared();
    };
    c.addEventListener("pointerup", endDraw);
    c.addEventListener("pointercancel", endDraw);
    c.addEventListener("pointerleave", endDraw);
  }

  function getAllGrouped() {
    const map = {};
    state.lucky.forEach(l => {
      const key = cleanPhone(l.Phone) || (l.InstaID || l.Name || "").toLowerCase();
      if (!key) return;
      if (!map[key]) {
        map[key] = { Name: l.Name, Phone: l.Phone, InstaID: l.InstaID || "", Points: 0, Reasons: [] };
      }
      map[key].Points += Number(l.Points || 0);
      if (l.InstaID && !map[key].InstaID) map[key].InstaID = l.InstaID;
      if (l.Reason && !map[key].Reasons.includes(l.Reason)) map[key].Reasons.push(l.Reason);
    });
    return Object.values(map).sort((a, b) => b.Points - a.Points);
  }

  // =================================================================
  // FEATURE 1: SCRATCH CARD + REAL LABELLED WHEEL + CONFETTI
  // =================================================================

  let scratchUnlocked = false;
  let scratchSaved = false;
  let pendingCustomer = null;

  function initScratch() {
    const c = document.getElementById("scratchCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    setTxt("scratchPrizeText", currentPrize);
    const w = (c.width = c.offsetWidth || 360);
    const h = (c.height = c.offsetHeight || 175);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#94a3b8"); g.addColorStop(0.5, "#f1f5f9"); g.addColorStop(1, "#64748b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0f172a"; ctx.font = "800 18px Plus Jakarta Sans, sans-serif";
    ctx.textAlign = "center"; ctx.fillText("✨ Scratch Karke Gift Dekho ✨", w / 2, h / 2 + 6);

    let down = false;
    let strokes = 0;
    const scratch = e => {
      if (!down || !scratchUnlocked) return;
      const r = c.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(((cx - r.left) / r.width) * w, ((cy - r.top) / r.height) * h, 28, 0, Math.PI * 2);
      ctx.fill();
      strokes++;
      if (!scratchSaved && strokes > 18 && pendingCustomer) {
        scratchSaved = true;
        saveCouponNow(pendingCustomer.name, pendingCustomer.phone);
      }
    };
    c.onmousedown = () => down = true;
    c.onmouseup = () => down = false;
    c.onmousemove = scratch;
    c.ontouchstart = e => { down = true; scratch(e); };
    c.ontouchend = () => down = false;
    c.ontouchmove = scratch;
  }

  function saveCouponNow(name, phone) {
    const code = "SS-" + Math.random().toString(36).substring(2, 7).toUpperCase();
    const rec = {
      Code: code, Name: name, Phone: cleanPhone(phone),
      Prize: currentPrize, ExpiresAt: isoDate(addDays(new Date(), 7)), Status: "Active"
    };
    state.coupons.unshift(rec); saveState(); renderAll();
    callGAS("saveScratchCoupon", { name: rec.Name, phone: rec.Phone, prize: rec.Prize }).catch(() => {});
    document.getElementById("couponOut").innerHTML =
      `<div class="voucher"><div style="font-size:12px;font-weight:800;">7 DIN VALID COUPON</div><div class="big">${code}</div><b>${esc(rec.Prize)}</b><div style="font-size:12px;color:var(--muted);margin-top:4px;">SS Mobile Shop pe dikhao!</div></div>`;
    fireConfetti(); toast("Coupon Saved: " + code);
  }

  function drawWheel() {
    const c = document.getElementById("wheelCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    const size = 280, r = size / 2;
    c.width = size; c.height = size;
    const arc = (2 * Math.PI) / PRIZES.length;

    PRIZES.forEach((p, i) => {
      const a0 = i * arc;
      ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r - 6, a0, a0 + arc); ctx.closePath();
      ctx.fillStyle = p.color; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();

      ctx.save(); ctx.translate(r, r); ctx.rotate(a0 + arc / 2);
      ctx.textAlign = "right"; ctx.fillStyle = "#ffffff";
      ctx.font = "800 12px Plus Jakarta Sans, sans-serif";
      ctx.fillText(p.label, r - 18, 4);
      ctx.restore();
    });

    ctx.beginPath(); ctx.arc(r, r, 28, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "800 11px Plus Jakarta Sans, sans-serif";
    ctx.textAlign = "center"; ctx.fillText("SS", r, r + 4);
  }

  function spinWheel() {
    const name = val("cpName");
    const phone = cleanPhone(val("cpPhone"));
    if (!name) {
      document.getElementById("cpName")?.focus();
      return toast("Pehle apna Naam daalo!");
    }
    if (phone.length !== 10) {
      document.getElementById("cpPhone")?.focus();
      return toast("Pehle 10-digit WhatsApp Number daalo!");
    }
    pendingCustomer = { name, phone };

    const c = document.getElementById("wheelCanvas");
    if (!c) return;
    if (TRIAL_MODE) scratchSaved = false;
    const idx = Math.floor(Math.random() * PRIZES.length);
    const sliceDeg = 360 / PRIZES.length;
    const target = 270 - (idx * sliceDeg + sliceDeg / 2);
    wheelDeg += 1440 + ((target - (wheelDeg % 360) + 360) % 360);
    c.style.transform = `rotate(${wheelDeg}deg)`;
    setTimeout(() => {
      currentPrize = PRIZES[idx].label;
      setTxt("scratchPrizeText", currentPrize);
      const out = document.getElementById("wheelMsg");
      if (pendingCustomer && !scratchSaved) {
        scratchSaved = true;
        saveCouponNow(pendingCustomer.name, pendingCustomer.phone);
        if (out) out.innerHTML = `🎉 Jeeta: <b>${currentPrize}</b> — Coupon automatically saved!`;
      } else {
        if (out) out.innerHTML = `🎉 Jeeta: <b>${currentPrize}</b> — Left side pe Naam & Number daal ke save karo!`;
      }
      fireConfetti();
      toast("Jeeta: " + currentPrize + " 🎉");
    }, 4500);
  }

  // =================================================================
  // FEATURE 2: QR SCAN URL GENERATOR
  // =================================================================

  function setupQR() {
    // Main Counter QR scans directly to SS Mobile's Instagram page!
    const instaSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(state.config.INSTAGRAM_URL)}`;
    document.querySelectorAll(".js-qr").forEach(img => img.src = instaSrc);
  }

  function openWebsiteQrModal() {
    closeDrawer();
    const liveUrl = "https://sallu-12.github.io/ssmobile_demo/";
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(liveUrl)}`;
    let bd = document.getElementById("webQrBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "webQrBackdrop";
      bd.className = "top5-backdrop";
      bd.innerHTML = `
        <div class="top5-modal" style="max-width:360px;text-align:center;">
          <div class="top5-head">
            <h3>🌐 Website Scan QR</h3>
            <button type="button" class="drawer-close" id="webQrClose" aria-label="Close">✕</button>
          </div>
          <div class="qr-frame" style="margin:8px auto;"><img id="webQrImg" alt="Website QR"></div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:10px;">Scan karke mobile pe website kholo</div>
        </div>`;
      document.body.appendChild(bd);
      bd.addEventListener("click", e => { if (e.target === bd) bd.classList.remove("open"); });
      bd.querySelector("#webQrClose")?.addEventListener("click", () => bd.classList.remove("open"));
    }
    const img = document.getElementById("webQrImg");
    if (img) img.src = qrSrc;
    bd.classList.add("open");
  }

  // =================================================================
  // FORMS (ALL 6 FEATURES)
  // =================================================================

  function bindForms() {
    // 1. Save 7-day Spin Coupon directly
    onSub("couponForm", async e => {
      const name = val("cpName");
      const phone = cleanPhone(val("cpPhone"));
      if (phone.length !== 10) return toast("10-digit WhatsApp number daalo!");
      saveCouponNow(name, phone);
      e.target.reset();
    });

    // 2. Counter QR Form -> AUTO ADMIN PANEL (with Bought Category + Model!)
    onSub("qrForm", async e => {
      const phone = cleanPhone(val("qrPhone"));
      if (phone.length !== 10) return toast("10-digit mobile number daalo!");
      const cat = val("qrCategory") || "Mobile";
      const model = val("qrModel");
      const bought = model ? `${cat} • ${model}` : cat;
      const rec = {
        ID: "QR-" + rand4(), CreatedAt: isoDate(new Date()),
        Name: val("qrName"), Phone: phone,
        InstaID: cleanInsta(val("qrInsta")), Bought: bought, Source: "Counter QR"
      };
      state.qrLeads.unshift(rec);
      state.lucky.unshift({ ID: "LD-" + rand4(), Name: rec.Name, Phone: rec.Phone, InstaID: rec.InstaID, Reason: `QR (${cat})`, Points: 1, Winner: "No" });
      saveState(); renderAll();
      callGAS("saveQrLead", { name: rec.Name, phone: rec.Phone, instaId: rec.InstaID, bought }).catch(() => {});
      document.getElementById("qrOut").innerHTML =
        `<div class="output">✅ Done ${esc(rec.Name)}! Aapka <b>${esc(rec.InstaID)}</b> (${esc(bought)}) seedha Admin Panel mein save ho gaya + <b>1 Lucky Draw Entry</b> mil gayi!</div>`;
      fireConfetti(); toast("Saved straight to Admin Panel!"); e.target.reset();
    });

    // 3A. Generate & Register My Referral Code
    onSub("myRefForm", e => {
      const name = val("mrName");
      const phone = cleanPhone(val("mrPhone"));
      if (phone.length !== 10) return toast("10-digit WhatsApp number daalo!");
      const code = makeRef(name, phone);
      if (!Array.isArray(state.refOwners)) state.refOwners = [];
      if (!state.refOwners.find(x => x.Code === code)) {
        state.refOwners.push({ Code: code, Name: name, Phone: phone });
        saveState();
      }
      const msg = `Visit *SS Mobile Shop (Pardi, Nagpur)* and share my referral code *${code}* at the counter — we both unlock *${state.config.REFERRAL_REWARD}*! 🎁`;
      document.getElementById("myRefOut").innerHTML =
        `<div class="voucher"><div style="font-size:11px;font-weight:800;letter-spacing:0.8px;">YOUR PERSONAL REFERRAL CODE</div><div class="big">${code}</div>
         <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">Share with friends — points add only after Admin verifies friend's shop visit!</div>
         <div style="display:flex;gap:8px;justify-content:center;margin-top:8px;flex-wrap:wrap;">
           <button type="button" class="btn btn-ghost btn-sm" onclick="window.SS.copy('${code}')">📋 Copy Code</button>
           <a class="btn btn-wa btn-sm" href="${wa("", msg)}" target="_blank">Share on WhatsApp</a>
         </div></div>`;
      toast("Code Ready: " + code);
    });

    // 3B. Friend Claim Referral (Anti-Fraud: blocks self, fake, duplicate & waits for Admin approval!)
    onSub("claimRefForm", async e => {
      const code = val("crCode").toUpperCase();
      const fn = val("crFriendName"), fp = cleanPhone(val("crFriendPhone"));
      if (fp.length !== 10) return toast("Friend ka 10-digit mobile number daalo!");

      const owners = Array.isArray(state.refOwners) ? state.refOwners : [];
      const allKnown = [...owners, ...state.qrLeads, ...state.birthdays, ...state.coupons, ...state.videos];
      const owner = allKnown.find(x => (x.Code || makeRef(x.Name, x.Phone)).toUpperCase() === code);
      if (!owner) return toast("❌ Invalid Referral Code! Pehle Step 1 se sahi code banao.");
      if (cleanPhone(owner.Phone) === fp) return toast("❌ Apna khud ka code khud use nahi kar sakte!");
      if (state.referrals.find(r => cleanPhone(r.FriendPhone) === fp)) {
        return toast("❌ Ye friend number pehle hi referral claim kar chuka hai!");
      }

      const ownerName = owner.Name;
      state.referrals.unshift({
        ID: "REF-" + rand4(), OwnerName: ownerName, OwnerPhone: cleanPhone(owner.Phone),
        Code: code, FriendName: fn, FriendPhone: fp, Date: isoDate(new Date()),
        Status: "Pending Approval", PointsGiven: false
      });
      saveState(); renderAll();
      callGAS("applyReferral", { ownerName, referralCode: code, friendName: fn, friendPhone: fp }).catch(() => {});
      document.getElementById("claimRefOut").innerHTML =
        `<div class="output">⏳ Request sent to Admin! Friend ke dukaan visit pe Admin verify karte hi dono ko <b>${state.config.REFERRAL_REWARD}</b> &amp; <b>+2 Lucky Points</b> milenge.</div>`;
      toast("⏳ Sent for Admin Verification!"); e.target.reset();
    });

    // 4. Birthday Save (and GAS saveBirthday!)
    onSub("bdayForm", e => {
      const phone = cleanPhone(val("bdPhone"));
      if (phone.length !== 10) return toast("10-digit WhatsApp number daalo!");
      const rec = { ID: "BD-" + rand4(), Name: val("bdName"), Phone: phone, DOB: val("bdDob"), InstaID: cleanInsta(val("bdInsta")) };
      state.birthdays.unshift(rec); saveState(); renderAll();
      callGAS("saveBirthday", { name: rec.Name, phone: rec.Phone, dob: rec.DOB, instaId: rec.InstaID }).catch(() => {});
      const code = "BDAY-" + rec.Name.slice(0, 3).toUpperCase() + "GIFT";
      document.getElementById("bdayOut").innerHTML =
        `<div class="voucher"><div style="font-size:12px;font-weight:800;">BIRTHDAY &amp; FESTIVAL SPECIAL</div><div class="big">Special Gift</div><b>Code: ${code}</b><div style="font-size:12px;color:var(--muted);margin-top:4px;">Dukaan pe Birthday / Festival pe claim karein!</div></div>`;
      toast("Birthday Voucher Saved!"); e.target.reset();
    });

    // 5. Happy Buyer Video & Insta Tag Hub (with Photo Preview + Base64)
    document.getElementById("vhPhoto")?.addEventListener("change", async e => {
      const f = e.target.files?.[0];
      const prev = document.getElementById("vhPreview");
      if (f && prev) { prev.src = await toBase64(f); prev.classList.remove("hidden"); }
    });

    onSub("videoForm", async e => {
      const phone = cleanPhone(val("vhPhone"));
      if (phone.length !== 10) return toast("10-digit WhatsApp number daalo!");
      const f = document.getElementById("vhPhoto")?.files?.[0];
      let photoBase64 = "", photoName = "", photoMime = "";
      if (f) { photoBase64 = await toBase64(f); photoName = f.name; photoMime = f.type; }
      const insta = cleanInsta(val("vhInsta"));
      const rec = {
        ID: "VID-" + rand4(), CreatedAt: isoDate(new Date()),
        Name: val("vhName"), Phone: phone, Model: val("vhModel"),
        InstaID: insta, Permission: val("vhPerm"), PhotoURL: photoBase64,
        Status: "Pending Post", PointsGiven: false
      };
      state.videos.unshift(rec);
      saveState(); renderAll();
      callGAS("submitBuyerVideo", { name: rec.Name, phone: rec.Phone, model: rec.Model, instaId: insta, permission: rec.Permission, photoBase64, photoName, photoMime }).catch(() => {});

      const cap = `Congratulations ${rec.Name} bhai! 🎉\nNew ${rec.Model} from @${state.config.INSTAGRAM_HANDLE} 🔥\nTag: ${insta}\n#SSMobileShop #${rec.Model.replace(/\s+/g,'')} #HappyCustomer`;
      document.getElementById("videoOut").innerHTML = `
        <div class="output">${esc(cap)}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="window.SS.copy('${escAttr(cap)}')">📋 Copy Caption + @Tag</button>
          <span class="badge b-hot">⏳ Reel Tag Verify Hone Pe +2 Pts Add Honge!</span>
        </div>`;
      fireConfetti(); toast("Saved! Verify Shared pe +2 pts milenge"); e.target.reset();
      document.getElementById("vhPreview")?.classList.add("hidden");
    });
  }

  // =================================================================
  // PUBLIC ACTIONS
  // =================================================================

  window.SS = {
    openCust, openAdmin, spinWheel,
    saveManualTop3(e) {
      e.preventDefault();
      const list = [0, 1, 2].map(i => ({
        Name: val("t3n" + i),
        Phone: "987650000" + (i + 1),
        InstaID: cleanInsta(val("t3i" + i)),
        Points: Math.max(0, Number(val("t3p" + i) || 0)),
        Reasons: ["Admin Selected"]
      })).filter(x => x.Name);
      if (!list.length) return toast("Kam se kam 1 naam daalo!");
      state.manualTop3 = list;
      saveState();
      renderAll();
      toast("✅ Top 3 Champions saved & LIVE on Customer Panel!");
    },
    approveReferral(id) {
      const r = state.referrals.find(x => x.ID === id);
      if (!r || r.Status === "Redeemed") return;
      r.Status = "Redeemed";
      if (!r.PointsGiven) {
        r.PointsGiven = true;
        state.lucky.unshift({
          ID: "LD-" + rand4(), Name: r.OwnerName, Phone: r.OwnerPhone || "",
          InstaID: "", Reason: "Verified Referral (" + r.FriendName + ")", Points: 2, Winner: "No"
        });
      }
      saveState(); renderAll();
      fireConfetti();
      toast("✅ Referral approved! +2 Points added to " + r.OwnerName);
    },
    clearWinner() {
      state.monthlyWinner = null;
      state.lucky.forEach(x => x.Winner = "No");
      saveState();
      renderAll();
      toast("Winner cleared! Card is locked until next draw.");
    },
    resetTop3() {
      state.manualTop3 = null;
      saveState();
      renderAll();
      toast("Auto points leaderboard restored!");
    },
    unlockWithCode() {
      const curMonth = isoDate(new Date()).slice(0, 7);
      const mw = (state.monthlyWinner && state.monthlyWinner.month === curMonth) ? state.monthlyWinner : null;
      if (!mw) return toast("Abhi is mahine ka winner declare nahi hua!");
      const entered = (document.getElementById("winCodeInput")?.value || "").trim();
      if (!entered || entered.length !== 4) return toast("4-digit code daalo!");
      if (entered === String(mw.accessCode || "")) {
        mw.scratchApproved = true;
        saveState();
        renderHeroWinnerScratch();
        fireConfetti();
        toast("✅ Code Verified! Ab Golden Scratch Card ghis ke gift dekho!");
      } else {
        toast("❌ Galat 4-digit code! Admin se sahi code lo.");
      }
    },
    async pickWinner() {
      const curMonth = isoDate(new Date()).slice(0, 7);
      if (!TRIAL_MODE && state.monthlyWinner && state.monthlyWinner.month === curMonth) {
        return toast(`Is month (${curMonth}) ka winner pehle hi fix hai: ${state.monthlyWinner.Name}! (Max 1/month)`);
      }
      const top3 = getTop3Grouped();
      if (!top3.length) return toast("Abhi koi entries nahi hain!");

      const boxes = [document.getElementById("winnerCust"), document.getElementById("winnerAdmin")].filter(Boolean);
      let ticks = 0;
      const timer = setInterval(() => {
        const sample = top3[ticks % top3.length];
        const preview = `<div class="winner-banner"><div style="font-size:12px;font-weight:800;">🎲 CHECKING TOP 3 CHAMPIONS...</div><div style="font-size:24px;font-weight:900;margin:6px 0;">${esc(sample.Name)}</div><div class="badge b-info">${esc(sample.InstaID || sample.Phone)} • ${sample.Points} pts</div></div>`;
        boxes.forEach(b => b.innerHTML = preview);
        ticks++;
      }, 140);

      setTimeout(async () => {
        clearInterval(timer);
        let winnerCandidate = top3[0];
        const totalWeight = top3.reduce((sum, u) => sum + Math.max(1, Number(u.Points || 1)), 0);
        let roll = Math.random() * totalWeight;
        for (const u of top3) {
          roll -= Math.max(1, Number(u.Points || 1));
          if (roll <= 0) { winnerCandidate = u; break; }
        }
        let finalWinner = {
          month: curMonth,
          Name: winnerCandidate.Name,
          Phone: winnerCandidate.Phone,
          InstaID: winnerCandidate.InstaID,
          Points: winnerCandidate.Points,
          Reasons: winnerCandidate.Reasons.join(", "),
          accessCode: String(Math.floor(1000 + Math.random() * 9000)),
          scratchApproved: false,
          scratched: false,
          DeclaredAt: isoDate(new Date())
        };
        if (isGAS) {
          try {
            const res = await callGAS("pickLuckyWinner", {});
            if (res && res.winner) finalWinner = res.winner;
          } catch (e) {}
        }
        state.monthlyWinner = finalWinner;
        state.lucky.forEach(x => x.Winner = (cleanPhone(x.Phone) === cleanPhone(finalWinner.Phone) ? "WINNER" : "No"));
        saveState(); renderAll();
        fireConfetti();
        toast(`🏆 ${curMonth} Winner: ${finalWinner.Name} (${finalWinner.Points} pts)!`);
      }, 1800);
    },
    nextVideo(id) {
      const v = state.videos.find(x => x.ID === id);
      if (!v || v.Status === "Shared") return;
      if (v.Status === "Pending Post") {
        v.Status = "Posted";
        toast("Marked Posted! Repost check karke Verify dabao");
      } else {
        v.Status = "Shared";
        if (!v.PointsGiven) {
          v.PointsGiven = true;
          state.lucky.unshift({
            ID: "LD-" + rand4(), Name: v.Name, Phone: v.Phone,
            InstaID: v.InstaID, Reason: "Verified Insta Tag", Points: 2, Winner: "No"
          });
          fireConfetti();
          toast("✅ Verified! +2 Points Top 5 mein add ho gaye!");
        }
      }
      saveState(); renderAll();
      callGAS("updateVideoStatus", { id: v.ID, status: v.Status }).catch(() => {});
    },
    sendFestivalBlast() {
      const msg = `Festival Special 🎉 SS Mobile Shop pe aapke liye ek Special Festival Gift ready hai! Aaj hi dukaan pe aao & claim karo!`;
      window.open(wa("", msg), "_blank");
    },
    copy(t) { navigator.clipboard?.writeText(t).then(() => toast("Copied! Paste directly 📋")); }
  };

  // =================================================================
  // CONFETTI CELEBRATION
  // =================================================================

  function fireConfetti() {
    const c = document.getElementById("confettiCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    c.width = window.innerWidth; c.height = window.innerHeight;
    const colors = ["#38bdf8", "#f59e0b", "#ec4899", "#10b981", "#8b5cf6", "#ffffff"];
    const parts = Array.from({ length: 90 }, () => ({
      x: Math.random() * c.width, y: -20 - Math.random() * 140,
      w: 7 + Math.random() * 6, h: 5 + Math.random() * 6,
      vx: -3 + Math.random() * 6, vy: 3 + Math.random() * 5,
      rot: Math.random() * 360, vr: -6 + Math.random() * 12,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    (function draw() {
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (++frames < 120) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  // =================================================================
  // HELPERS
  // =================================================================

  function getTodayBirthdays() {
    const mmdd = isoDate(new Date()).slice(-5);
    return state.birthdays.filter(b => b.DOB && String(b.DOB).slice(-5) === mmdd);
  }
  function onSub(id, fn) { document.getElementById(id)?.addEventListener("submit", async e => { e.preventDefault(); try { await fn(e); } catch (err) { toast(err.message); } }); }
  function val(id) { return (document.getElementById(id)?.value || "").trim(); }
  function setTxt(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
  function fill(id, html) { const el = document.getElementById(id); if (el) el.innerHTML = html; }
  function rand4() { return Math.floor(1000 + Math.random() * 9000); }
  function cleanPhone(p) { const d = String(p || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : d; }
  function cleanInsta(h) { const x = String(h || "").trim().replace(/^@+/, ""); return x ? "@" + x : ""; }
  function makeRef(n, p) { return (String(n || "SS").replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "SS") + cleanPhone(p).slice(-3); }
  function formatMonth(ym) {
    const names = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
    const parts = String(ym || "").split("-");
    const idx = Number(parts[1]) - 1;
    return (names[idx] && parts[0]) ? `${names[idx]} ${parts[0]}` : String(ym || "");
  }
  function isoDate(d) { return new Date(d).toISOString().split("T")[0]; }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function wa(phone, msg) {
    const d = String(phone || "").replace(/\D/g, "");
    const base = d ? `https://wa.me/${d.length === 10 ? '91' + d : d}` : "https://wa.me/";
    return `${base}?text=${encodeURIComponent(msg)}`;
  }
  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function escAttr(s) { return String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n"); }
  function toBase64(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
  function toast(m) { const t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 3200); }

  document.addEventListener("DOMContentLoaded", init);
})();
