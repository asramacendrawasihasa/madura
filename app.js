let supabaseClient = null;
let currentUser = null;
let authMode = "login";
let gameState = null;
let activeStoreId = null;
let gameSpeed = 1; // 0 = pause, 1 = normal, 3 = 3x, 5 = 5x
let tickAccumulator = 0;
let lastFrameTime = performance.now();

function initSupabase() {
  if (
    typeof window.supabase !== "undefined" &&
    GAME_CONFIG.SUPABASE_URL.startsWith("https://") &&
    !GAME_CONFIG.SUPABASE_URL.includes("MASUKKAN_")
  ) {
    supabaseClient = window.supabase.createClient(
      GAME_CONFIG.SUPABASE_URL,
      GAME_CONFIG.SUPABASE_ANON_KEY
    );
  }
}

function createInitialGameState(juraganName = "Juragan") {
  const firstStoreId = "store_1";
  const initialStock = {};
  const initialPrices = {};

  GAME_CONFIG.ITEMS.forEach((item) => {
    initialStock[item.id] = item.tier === 1 ? 15 : 0;
    initialPrices[item.id] = item.sellPrice;
  });

  return {
    juraganName,
    cash: GAME_CONFIG.INITIAL_CASH,
    day: 1,
    hour: 6,
    dailyProfit: 0,
    dailyRevenue: 0,
    dailyExpense: 0,
    kprs: [],
    stores: [
      {
        id: firstStoreId,
        name: "Cabang #1 (Sewa Kios)",
        propId: "kios_gang",
        owned: false,
        daysActive: 1,
        reputation: 50,
        openHour: 6,
        closeHour: 22,
        ownerStandby: true,
        facilities: [],
        staff: [],
        stock: initialStock,
        customPrices: initialPrices,
        perishableQueue: []
      }
    ],
    logs: [
      `Hari ke-1 06:00: Modal awal Rp${formatRupiah(GAME_CONFIG.INITIAL_CASH)} siap diputar. Selamat berjualan!`
    ]
  };
}

function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById("tab-login").classList.toggle("active", mode === "login");
  document.getElementById("tab-register").classList.toggle("active", mode === "register");
  document.getElementById("juragan-name-group").classList.toggle("hidden", mode !== "register");
  document.getElementById("auth-submit-btn").textContent =
    mode === "login" ? "Masuk ke Toko" : "Daftar & Mulai Simulasi";
  document.getElementById("auth-message").textContent = "";
}

async function handleAuth(e) {
  e.preventDefault();
  const msgEl = document.getElementById("auth-message");
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  const juraganName = document.getElementById("juragan-name").value.trim() || "Juragan Baru";

  if (!supabaseClient) {
    msgEl.textContent = "Supabase belum dikonfigurasi di config.js. Mode uji lokal aktif.";
    gameState = createInitialGameState(juraganName);
    startGameUI();
    return;
  }

  msgEl.textContent = "Memproses...";

  try {
    if (authMode === "register") {
      const { data, error } = await supabaseClient.auth.signUp({ email, password });
      if (error) throw error;
      if (data.user) {
        const freshState = createInitialGameState(juraganName);
        await supabaseClient.from("player_saves").upsert({
          user_id: data.user.id,
          juragan_name: juraganName,
          game_state: freshState,
          updated_at: new Date().toISOString()
        });
        currentUser = data.user;
        gameState = freshState;
            gameState = freshState;
    msgEl.textContent = "";
    startGameUI();

        startGameUI();
      }
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      await loadGameFromSupabase(data.user.id, email);
          await loadGameFromSupabase(data.user.id, email);
    msgEl.textContent = "";
    startGameUI();

      startGameUI();
    }
  } catch (err) {
    msgEl.textContent = "Gagal: " + err.message;
  }
}

async function loadGameFromSupabase(userId, fallbackName) {
  const { data, error } = await supabaseClient
    .from("player_saves")
    .select("game_state, juragan_name, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error load:", error);
    alert("Gagal memuat data dari Supabase: " + error.message);
    gameState = createInitialGameState(fallbackName);
    gameState.idleEnabled = false;
    return;
  }

  if (!data) {
    gameState = createInitialGameState(fallbackName);
    gameState.idleEnabled = false;
    await saveGameToSupabase();
  } else {
    gameState = data.game_state;
    if (data.juragan_name) gameState.juraganName = data.juragan_name;
    if (typeof gameState.idleEnabled === "undefined") gameState.idleEnabled = false;

    if (gameState.idleEnabled && data.updated_at) {
      processOfflineProgress(data.updated_at);
    }
  }
}

async function saveGameToSupabase() {
  if (!gameState) return false;
  localStorage.setItem("warung_sim_backup", JSON.stringify(gameState));
  if (!supabaseClient || !currentUser) return false;

  const { error } = await supabaseClient.from("player_saves").upsert(
    {
      user_id: currentUser.id,
      juragan_name: gameState.juraganName,
      game_state: gameState,
      updated_at: new Date().toISOString()
    },
    { onConflict: "user_id" }
  );

  if (error) {
    console.error("Gagal simpan ke Supabase:", error);
    addLog("❌ Gagal simpan ke Supabase: " + error.message);
    return false;
  }
  return true;
}

async function manualSave() {
  const ok = await saveGameToSupabase();
  if (ok) {
    addLog("✅ Progress berhasil tersimpan permanen di Supabase.");
  }
  renderAll();
}

async function logout() {
  await saveGameToSupabase();
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  async function logout() {
  await saveGameToSupabase();
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  document.getElementById("auth-message").textContent = "";
  document.getElementById("game-screen").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
}

  document.getElementById("game-screen").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
}

function startGameUI() {
  activeStoreId = gameState.stores[0].id;
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");
  renderAll();
  requestAnimationFrame(gameLoop);
}

function setGameSpeed(spd) {
  gameSpeed = spd;
  [0, 1, 5, 10].forEach((s) => {
    document.getElementById(`spd-${s}`).classList.toggle("active", s === spd);
  });
}


function gameLoop(now) {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  if (gameSpeed > 0 && gameState) {
    tickAccumulator += dt * gameSpeed;
    if (tickAccumulator >= GAME_CONFIG.REAL_SECONDS_PER_GAME_HOUR) {
      tickAccumulator -= GAME_CONFIG.REAL_SECONDS_PER_GAME_HOUR;
      advanceOneGameHour();
    }
  }
  requestAnimationFrame(gameLoop);
}

function advanceOneGameHour() {
  gameState.hour += 1;
  if (gameState.hour >= 24) {
    gameState.hour = 0;
    gameState.day += 1;
    processNewDay();
  }

  gameState.stores.forEach((store) => {
    store.daysActive = gameState.day;
    if (isStoreOpen(store, gameState.hour)) {
      simulateStoreHour(store, gameState.hour);
    }
    runAutoRestockIfStaffed(store);
  });

  if (gameState.hour === 0) {
    saveGameToSupabase();
  }
  renderAll();
}

function processNewDay() {
  gameState.dailyProfit = 0;
  gameState.dailyRevenue = 0;
  gameState.dailyExpense = 0;

  // Cek barang kadaluarsa (telur & roti)
  gameState.stores.forEach((store) => {
    GAME_CONFIG.ITEMS.forEach((item) => {
      if (item.perishableDays && store.stock[item.id] > 5 && Math.random() < 0.15) {
        const spoiled = Math.min(store.stock[item.id], Math.floor(Math.random() * 3) + 1);
        store.stock[item.id] -= spoiled;
        const loss = spoiled * item.buyPrice;
        gameState.dailyExpense += loss;
        addLog(`⚠️ [${store.name}] ${spoiled} ${item.name} rusak/kadaluarsa (rugi Rp${formatRupiah(loss)}).`);
      }
    });
  });

  // Tagihan bulanan setiap 30 hari
  if (gameState.day % 30 === 1 && gameState.day > 1) {
    processMonthlyBills();
  }
}

function processMonthlyBills() {
  let totalBills = 0;
  gameState.stores.forEach((store) => {
    const prop = GAME_CONFIG.PROPERTIES.find((p) => p.id === store.propId);
    if (!store.owned && prop) {
      totalBills += prop.rentMonthly;
    }
    store.facilities.forEach((fId) => {
      const fac = GAME_CONFIG.FACILITIES.find((f) => f.id === fId);
      if (fac) totalBills += fac.monthlyElec;
    });
    store.staff.forEach((st) => {
      totalBills += st.salary;
    });
  });

  gameState.kprs.forEach((kpr) => {
    if (kpr.remainingMonths > 0) {
      totalBills += kpr.monthlyInstallment;
      kpr.remainingMonths -= 1;
    }
  });

  gameState.cash -= totalBills;
  gameState.dailyExpense += totalBills;
  addLog(`📅 Tagihan bulanan (sewa, gaji, listrik, KPR) sebesar Rp${formatRupiah(totalBills)} telah diproses.`);
}
function isStoreOpen(store, hour) {
  const hasStaff = store.staff.length > 0 || store.ownerStandby;
  if (!hasStaff) return false;
  if (store.closeHour === 24) return true;
  if (store.openHour <= store.closeHour) {
    return hour >= store.openHour && hour < store.closeHour;
  }
  return hour >= store.openHour || hour < store.closeHour;
}

function getHourMultiplier(hour, store) {
  let mult = 1.0;
  if (hour >= 6 && hour < 9) mult = 1.3;
  else if (hour >= 9 && hour < 15) mult = 0.9;
  else if (hour >= 15 && hour < 21) mult = 1.6;
  else if (hour >= 21) {
    mult = 1.1;
    if (store.facilities.includes("neon_24h")) mult += 0.25;
  } else {
    mult = 0.5;
    if (store.facilities.includes("neon_24h")) mult += 0.25;
  }
  return mult;
}

function simulateStoreHour(store, hour) {
  const prop = GAME_CONFIG.PROPERTIES.find((p) => p.id === store.propId);
  const baseTraffic = prop ? prop.baseTraffic : 3;
  const repMult = 0.5 + (store.reputation / 100);
  const expectedCustomers = Math.max(
    0,
    Math.round(baseTraffic * getHourMultiplier(hour, store) * repMult * (0.7 + Math.random() * 0.6))
  );

  const availableItems = GAME_CONFIG.ITEMS.filter((item) => {
    const facOk = !item.reqFacility || store.facilities.includes(item.reqFacility);
    return facOk && (store.stock[item.id] || 0) > 0;
  });

  if (availableItems.length === 0) {
    store.reputation = Math.max(0, store.reputation - 0.5);
    return;
  }

  let hourRev = 0;
  let hourCost = 0;

  for (let c = 0; c < expectedCustomers; c++) {
    const picked = availableItems[Math.floor(Math.random() * availableItems.length)];
    const qty = Math.min(store.stock[picked.id], Math.floor(Math.random() * 2) + 1);
    const sellPrice = store.customPrices[picked.id] || picked.sellPrice;

    if (sellPrice > picked.sellPrice * 1.15 && Math.random() < 0.4) {
      store.reputation = Math.max(0, store.reputation - 0.3);
      continue;
    }

    store.stock[picked.id] -= qty;
    const rev = qty * sellPrice;
    const cost = qty * picked.buyPrice;
    hourRev += rev;
    hourCost += cost;
    store.reputation = Math.min(100, +(store.reputation + 0.08).toFixed(2));
  }

  const net = hourRev - hourCost;
    gameState.cash += hourRev;

  gameState.dailyRevenue += hourRev;
  gameState.dailyProfit += net;
}

function runAutoRestockIfStaffed(store) {
  const hasWarehouseStaff = store.staff.some((s) => s.roleId === "gudang" || s.roleId === "kepala_toko");
  if (!hasWarehouseStaff) return;

  const maxCap = getStoreMaxStock(store);
  let currentTotal = getStoreTotalStock(store);

  GAME_CONFIG.ITEMS.forEach((item) => {
    if (currentTotal >= maxCap) return;
    const facOk = !item.reqFacility || store.facilities.includes(item.reqFacility);
    if (!facOk) return;
    if ((store.stock[item.id] || 0) < 5) {
      const addQty = Math.min(10, maxCap - currentTotal);
      const totalCost = addQty * item.buyPrice;
      if (gameState.cash >= totalCost + 1000000) {
        gameState.cash -= totalCost;
        store.stock[item.id] = (store.stock[item.id] || 0) + addQty;
        currentTotal += addQty;
        gameState.dailyExpense += totalCost;
      }
    }
  });
}
function buyStock(itemId, qty) {
  const store = getActiveStore();
  const item = GAME_CONFIG.ITEMS.find((i) => i.id === itemId);
  if (!store || !item) return;

  const maxCap = getStoreMaxStock(store);
  const currentTotal = getStoreTotalStock(store);
  if (currentTotal + qty > maxCap) {
    alert("Kapasitas rak/gudang toko penuh! Lakukan upgrade fasilitas/gudang.");
    return;
  }

  const cost = item.buyPrice * qty;
  if (gameState.cash < cost) {
    alert("Uang tunai tidak cukup untuk kulakan ini.");
    return;
  }

  gameState.cash -= cost;
  store.stock[itemId] = (store.stock[itemId] || 0) + qty;
  gameState.dailyExpense += cost;
  addLog(`[${store.name}] Kulakan ${qty}x ${item.name} (-Rp${formatRupiah(cost)}).`);
  renderAll();
}

function restockAllNeeded() {
  const store = getActiveStore();
  if (!store) return;
  let totalSpent = 0;
  const maxCap = getStoreMaxStock(store);
  let currentTotal = getStoreTotalStock(store);

  GAME_CONFIG.ITEMS.forEach((item) => {
    if (currentTotal >= maxCap) return;
    const facOk = !item.reqFacility || store.facilities.includes(item.reqFacility);
    if (!facOk) return;
    if ((store.stock[item.id] || 0) < 10) {
      const needed = Math.min(15, maxCap - currentTotal);
      const cost = needed * item.buyPrice;
      if (gameState.cash >= cost) {
        gameState.cash -= cost;
        store.stock[item.id] = (store.stock[item.id] || 0) + needed;
        currentTotal += needed;
        totalSpent += cost;
      }
    }
  });

  gameState.dailyExpense += totalSpent;
  addLog(`[${store.name}] Isi ulang otomatis stok menipis (-Rp${formatRupiah(totalSpent)}).`);
  renderAll();
}

function updateCustomPrice(itemId, val) {
  const store = getActiveStore();
  const num = parseInt(val, 10);
  if (store && !isNaN(num) && num > 0) {
    store.customPrices[itemId] = num;
    renderAll();
  }
}

function buyFacility(facId) {
  const store = getActiveStore();
  const fac = GAME_CONFIG.FACILITIES.find((f) => f.id === facId);
  if (!store || !fac || store.facilities.includes(facId)) return;

  if (gameState.cash < fac.cost) {
    alert("Uang tunai tidak mencukupi.");
    return;
  }
  gameState.cash -= fac.cost;
  gameState.dailyExpense += fac.cost;
  store.facilities.push(facId);
  addLog(`[${store.name}] Membeli fasilitas ${fac.name} (-Rp${formatRupiah(fac.cost)}).`);
  renderAll();
}

function hireStaff(roleId) {
  const store = getActiveStore();
  const role = GAME_CONFIG.STAFF_ROLES.find((r) => r.id === roleId);
  if (!store || !role) return;

  const names = ["Budi", "Siti", "Rizal", "Dewi", "Tari", "Fajar", "Nadia", "Hendra"];
  const randomName = names[Math.floor(Math.random() * names.length)];
  store.staff.push({
    id: "st_" + Date.now(),
    name: randomName,
    roleId: role.id,
    roleName: role.name,
    salary: role.salary
  });
  addLog(`[${store.name}] Merekrut ${randomName} sebagai ${role.name}.`);
  renderAll();
}

function fireStaff(staffId) {
  const store = getActiveStore();
  if (!store) return;
  store.staff = store.staff.filter((s) => s.id !== staffId);
  renderAll();
}

function acquireProperty(propId, mode) {
  const prop = GAME_CONFIG.PROPERTIES.find((p) => p.id === propId);
  if (!prop) return;

  const idx = gameState.stores.length + 1;
  const stockInit = {};
  const priceInit = {};
  GAME_CONFIG.ITEMS.forEach((i) => {
    stockInit[i.id] = 0;
    priceInit[i.id] = i.sellPrice;
  });

  if (mode === "rent") {
    if (gameState.cash < prop.rentMonthly) {
      alert("Uang tunai kurang untuk sewa bulan pertama.");
      return;
    }
    gameState.cash -= prop.rentMonthly;
    gameState.dailyExpense += prop.rentMonthly;
    gameState.stores.push({
      id: "store_" + Date.now(),
      name: `Cabang #${idx} (Sewa ${prop.name})`,
      propId: prop.id,
      owned: false,
      daysActive: 1,
      reputation: 50,
      openHour: 6,
      closeHour: 22,
      ownerStandby: false,
      facilities: [],
      staff: [],
      stock: stockInit,
      customPrices: priceInit
    });
    addLog(`🏢 Membuka cabang sewa: ${prop.name}!`);
  } else if (mode === "cash") {
    if (gameState.cash < prop.buyPrice) {
      alert("Uang tunai tidak cukup untuk beli tunai.");
      return;
    }
    gameState.cash -= prop.buyPrice;
    gameState.dailyExpense += prop.buyPrice;
    gameState.stores.push({
      id: "store_" + Date.now(),
      name: `Cabang #${idx} (Hak Milik)`,
      propId: prop.id,
      owned: true,
      daysActive: 1,
      reputation: 55,
      openHour: 6,
      closeHour: 24,
      ownerStandby: false,
      facilities: [],
      staff: [],
      stock: stockInit,
      customPrices: priceInit
    });
    addLog(`🏆 Berhasil membeli toko HAK MILIK: ${prop.name}!`);
  } else if (mode === "kpr") {
    if (gameState.day < 60) {
      alert("Syarat KPR: Toko sudah beroperasi minimal 60 hari simulasi.");
      return;
    }
    if (gameState.kprs.filter((k) => k.remainingMonths > 0).length >= GAME_CONFIG.MAX_ACTIVE_KPR) {
      alert("Maksimal 3 cicilan KPR aktif bersamaan.");
      return;
    }
    const dp = Math.round(prop.buyPrice * GAME_CONFIG.KPR_DP_PERCENT);
    if (gameState.cash < dp) {
      alert(`DP minimal 20% membutuhkan Rp${formatRupiah(dp)}.`);
      return;
    }
    const tenor = 24;
    const totalLoan = prop.buyPrice - dp;
    const totalWithInterest = totalLoan * (1 + GAME_CONFIG.KPR_ANNUAL_INTEREST * (tenor / 12));
    const monthlyInstallment = Math.round(totalWithInterest / tenor);

    gameState.cash -= dp;
    gameState.dailyExpense += dp;
    gameState.kprs.push({
      id: "kpr_" + Date.now(),
      propName: prop.name,
      remainingMonths: tenor,
      monthlyInstallment
    });
    gameState.stores.push({
      id: "store_" + Date.now(),
      name: `Cabang #${idx} (KPR Hak Milik)`,
      propId: prop.id,
      owned: true,
      daysActive: 1,
      reputation: 55,
      openHour: 6,
      closeHour: 24,
      ownerStandby: false,
      facilities: [],
      staff: [],
      stock: stockInit,
      customPrices: priceInit
    });
    addLog(`🏦 KPR disetujui untuk ${prop.name}! Cicilan Rp${formatRupiah(monthlyInstallment)}/bln (24 bln).`);
  }
  renderAll();
}
function updateStoreSchedule() {
  const store = getActiveStore();
  if (!store) return;
  store.openHour = parseInt(document.getElementById("open-hour").value, 10) || 6;
  store.closeHour = parseInt(document.getElementById("close-hour").value, 10) || 22;
  store.ownerStandby = document.getElementById("owner-standby").checked;
  renderAll();
}

function changeActiveStore(storeId) {
  activeStoreId = storeId;
  renderAll();
}

function showTab(tabName) {
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`tab-${tabName}`).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));
  event.target.classList.add("active");
}

function resetGameProgress() {
  if (!confirm("Yakin ingin mengulang simulasi dari Hari ke-1 dengan modal Rp25.000.000?")) return;
  gameState = createInitialGameState(gameState.juraganName);
  activeStoreId = gameState.stores[0].id;
  saveGameToSupabase();
  renderAll();
}

function getActiveStore() {
  return gameState.stores.find((s) => s.id === activeStoreId) || gameState.stores[0];
}

function getStoreTotalStock(store) {
  return Object.values(store.stock || {}).reduce((a, b) => a + b, 0);
}

function getStoreMaxStock(store) {
  const prop = GAME_CONFIG.PROPERTIES.find((p) => p.id === store.propId);
  let cap = prop ? prop.maxStock : 300;
  if (store.facilities.includes("gudang_lv2")) cap += 700;
  return cap;
}

function calculateTotalInventoryValue() {
  let total = 0;
  gameState.stores.forEach((store) => {
    GAME_CONFIG.ITEMS.forEach((item) => {
      total += (store.stock[item.id] || 0) * item.buyPrice;
    });
  });
  return total;
}

function addLog(text) {
  const timeStr = `Hari ke-${gameState.day} ${String(gameState.hour).padStart(2, "0")}:00`;
  gameState.logs.unshift(`${timeStr} — ${text}`);
  if (gameState.logs.length > 60) gameState.logs.pop();
}

function formatRupiah(num) {
  return Math.round(num).toLocaleString("id-ID");
}

function renderAll() {
  if (!gameState) return;
    const idleBtn = document.getElementById("btn-idle-mode");
  if (idleBtn) {
    idleBtn.textContent = gameState.idleEnabled ? "🟢 Idle: ON" : "💤 Idle: OFF";
    idleBtn.style.background = gameState.idleEnabled ? "#dcfce7" : "#fff";
    idleBtn.style.color = gameState.idleEnabled ? "#15803d" : "#1e293b";
  }

  const store = getActiveStore();
  const invVal = calculateTotalInventoryValue();
  const ownedCount = gameState.stores.filter((s) => s.owned).length;

  document.getElementById("display-juragan").textContent = `Juragan ${gameState.juraganName}`;
  document.getElementById("owned-count").textContent = ownedCount;
  document.getElementById("stat-cash").textContent = "Rp " + formatRupiah(gameState.cash);
  document.getElementById("stat-inventory").textContent = "Rp " + formatRupiah(invVal);
  document.getElementById("stat-daily-profit").textContent =
    (gameState.dailyProfit >= 0 ? "+Rp " : "-Rp ") + formatRupiah(Math.abs(gameState.dailyProfit));
  document.getElementById("game-day").textContent = `Hari ke-${gameState.day}`;
  document.getElementById("game-hour").textContent = `${String(gameState.hour).padStart(2, "0")}:00`;

  const sel = document.getElementById("active-store-select");
  sel.innerHTML = gameState.stores
    .map((s) => `<option value="${s.id}" ${s.id === store.id ? "selected" : ""}>${s.name}</option>`)
    .join("");

  const openNow = isStoreOpen(store, gameState.hour);
  const badge = document.getElementById("store-status-badge");
  badge.textContent = openNow ? "BUKA" : "TUTUP";
  badge.className = openNow ? "status-open" : "status-closed";

  const prop = GAME_CONFIG.PROPERTIES.find((p) => p.id === store.propId);
  document.getElementById("store-type-name").textContent = prop ? prop.name : "-";
  document.getElementById("store-ownership-type").textContent = store.owned ? "Hak Milik" : "Sewa Bulanan";
  document.getElementById("store-reputation").textContent = store.reputation;
  document.getElementById("store-stock-count").textContent = getStoreTotalStock(store);
  document.getElementById("store-max-stock").textContent = getStoreMaxStock(store);
  document.getElementById("open-hour").value = store.openHour;
  document.getElementById("close-hour").value = store.closeHour;
  document.getElementById("owner-standby").checked = store.ownerStandby;

  document.getElementById("activity-log").innerHTML = gameState.logs
    .map((l) => `<div class="log-item">${l}</div>`)
    .join("");

  const tbody = document.getElementById("inventory-table-body");
  tbody.innerHTML = GAME_CONFIG.ITEMS.map((item) => {
    const locked = item.reqFacility && !store.facilities.includes(item.reqFacility);
    const sellP = store.customPrices[item.id] || item.sellPrice;
    const profit = sellP - item.buyPrice;
    return `
      <tr>
        <td>${item.name} ${locked ? `<small style="color:#dc2626">(Butuh ${item.reqFacility})</small>` : ""}</td>
        <td>Tier ${item.tier}</td>
        <td><strong>${store.stock[item.id] || 0}</strong></td>
        <td>Rp${formatRupiah(item.buyPrice)}</td>
        <td><input type="number" class="price-input" value="${sellP}" onchange="updateCustomPrice('${item.id}', this.value)" /></td>
        <td style="color:${profit >= 0 ? "#15803d" : "#dc2626"}">Rp${formatRupiah(profit)}</td>
        <td>
          <button class="btn-sm" ${locked ? "disabled" : ""} onclick="buyStock('${item.id}', 10)">+10</button>
          <button class="btn-sm" ${locked ? "disabled" : ""} onclick="buyStock('${item.id}', 30)">+30</button>
        </td>
      </tr>
    `;
  }).join("");

  document.getElementById("facilities-grid").innerHTML = GAME_CONFIG.FACILITIES.map((fac) => {
    const owned = store.facilities.includes(fac.id);
    return `
      <div class="sub-card">
        <div>
          <strong>${fac.name}</strong>
          <p class="hint">${fac.desc}</p>
          <small>Listrik: +Rp${formatRupiah(fac.monthlyElec)}/bln</small>
        </div>
        <div>
          <p><strong>Harga: Rp${formatRupiah(fac.cost)}</strong></p>
          <button class="btn-primary full-width" ${owned ? "disabled" : ""} onclick="buyFacility('${fac.id}')">
            ${owned ? "Sudah Terpasang" : "Beli Fasilitas"}
          </button>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("hire-staff-list").innerHTML = GAME_CONFIG.STAFF_ROLES.map(
    (role) => `
      <div class="sub-card mt-1">
        <div class="flex-between">
          <div>
            <strong>${role.name}</strong><br />
            <small>Gaji: Rp${formatRupiah(role.salary)} / bulan</small>
          </div>
          <button class="btn-primary" onclick="hireStaff('${role.id}')">Rekrut</button>
        </div>
      </div>
    `
  ).join("");

  document.getElementById("active-staff-list").innerHTML =
    store.staff.length === 0
      ? `<p class="hint">Belum ada karyawan di cabang ini.</p>`
      : store.staff
          .map(
            (st) => `
        <div class="sub-card mt-1">
          <div class="flex-between">
            <div>
              <strong>${st.name}</strong> — ${st.roleName}<br />
              <small>Gaji: Rp${formatRupiah(st.salary)}/bln</small>
            </div>
            <button class="btn-sm" onclick="fireStaff('${st.id}')">Lepas</button>
          </div>
        </div>
      `
          )
          .join("");

  document.getElementById("property-market-grid").innerHTML = GAME_CONFIG.PROPERTIES.map((p) => {
    const dp = Math.round(p.buyPrice * GAME_CONFIG.KPR_DP_PERCENT);
    return `
      <div class="sub-card">
        <div>
          <strong>${p.name}</strong>
          <p class="hint">Traffic Dasar: ${p.baseTraffic} pembeli/jam • Kapasitas: ${p.maxStock}</p>
          <small>Sewa: Rp${formatRupiah(p.rentMonthly)}/bln</small><br />
          <small>Beli Tunai: Rp${formatRupiah(p.buyPrice)}</small><br />
          <small>DP KPR (20%): Rp${formatRupiah(dp)}</small>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          <button class="btn-sm" onclick="acquireProperty('${p.id}', 'rent')">Sewa Toko</button>
          <button class="btn-sm" onclick="acquireProperty('${p.id}', 'cash')">Beli Tunai</button>
          <button class="btn-primary" onclick="acquireProperty('${p.id}', 'kpr')">Ajukan KPR</button>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("active-kpr-list").innerHTML =
    gameState.kprs.length === 0
      ? `<p class="hint">Belum ada cicilan KPR aktif.</p>`
      : gameState.kprs
          .map(
            (k) => `<div class="log-item"><strong>${k.propName}</strong>: Cicilan Rp${formatRupiah(k.monthlyInstallment)}/bln (Sisa ${k.remainingMonths} bulan)</div>`
          )
          .join("");

  const totalAsset = gameState.cash + invVal + gameState.stores.filter((s) => s.owned).length * 150000000;
  document.getElementById("financial-report-box").innerHTML = `
    <p>Uang Tunai (Cash): <strong>Rp${formatRupiah(gameState.cash)}</strong></p>
    <p>Nilai Aset Stok Barang: <strong>Rp${formatRupiah(invVal)}</strong></p>
    <p>Omzet Hari Ini: <strong>Rp${formatRupiah(gameState.dailyRevenue)}</strong></p>
    <p>Pengeluaran / Belanja Hari Ini: <strong>Rp${formatRupiah(gameState.dailyExpense)}</strong></p>
    <p>Estimasi Total Kekayaan Bersih: <strong>Rp${formatRupiah(totalAsset)}</strong></p>
  `;
}
function toggleIdleMode() {
  if (!gameState) return;
  gameState.idleEnabled = !gameState.idleEnabled;
  addLog(
    gameState.idleEnabled
      ? "🟢 Mode Idle ON: Toko dengan karyawan akan tetap berjalan saat browser ditutup."
      : "⚪ Mode Idle OFF: Simulasi berhenti sepenuhnya saat browser ditutup."
  );
  saveGameToSupabase();
  renderAll();
}

function processOfflineProgress(lastUpdatedIso) {
  const lastTime = new Date(lastUpdatedIso).getTime();
  const now = Date.now();
  const elapsedSeconds = Math.floor((now - lastTime) / 1000);

  if (elapsedSeconds < 120) return;
  const cappedSeconds = Math.min(elapsedSeconds, 14400);
  const hoursToSimulate = Math.floor(cappedSeconds / GAME_CONFIG.REAL_SECONDS_PER_GAME_HOUR);

  if (hoursToSimulate <= 0) return;

  const cashBefore = gameState.cash;
  const dayBefore = gameState.day;

  for (let i = 0; i < hoursToSimulate; i++) {
    gameState.hour += 1;
    if (gameState.hour >= 24) {
      gameState.hour = 0;
      gameState.day += 1;
      processNewDay();
    }

    gameState.stores.forEach((store) => {
      store.daysActive = gameState.day;
      const hasEmployee = store.staff.length > 0;
      if (hasEmployee && isStoreOpenOffline(store, gameState.hour)) {
        simulateStoreHour(store, gameState.hour);
      }
      runAutoRestockIfStaffed(store);
    });
  }

  const netDiff = gameState.cash - cashBefore;
  const daysPassed = gameState.day - dayBefore;
  const summary = `💤 Laporan Offline (${hoursToSimulate} jam game / ${daysPassed} hari berlalu): Saldo ${
    netDiff >= 0 ? "+Rp" + formatRupiah(netDiff) : "-Rp" + formatRupiah(Math.abs(netDiff))
  }.`;

  addLog(summary);
  saveGameToSupabase();
  setTimeout(() => alert(summary), 400);
}

function isStoreOpenOffline(store, hour) {
  if (store.closeHour === 24) return true;
  if (store.openHour <= store.closeHour) {
    return hour >= store.openHour && hour < store.closeHour;
  }
  return hour >= store.openHour || hour < store.closeHour;
}

window.addEventListener("DOMContentLoaded", () => {
  initSupabase();
});
