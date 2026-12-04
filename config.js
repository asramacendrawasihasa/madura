const GAME_CONFIG = {
  // KONEKSI SUPABASE (Ganti dengan URL & Anon Key proyek Supabase kamu)
  SUPABASE_URL: "https://frvgvhgmvuxggaidufqq.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_fqFgpUgn8_24GKMuMEs_wQ_XJWq9tAS",

  // SKALA WAKTU (1 Hari = 30 Menit = 1800 Detik nyata -> 1 Jam game = 75 Detik nyata)
  REAL_SECONDS_PER_GAME_HOUR: 75,

  // MODAL AWAL & TARGET
  INITIAL_CASH: 25000000, // Rp 25 Juta
  TARGET_OWNED_STORES: 10,

  // DAFTAR 36 ITEM BARANG
  ITEMS: [
    // TIER 1: Sembako & Kebutuhan Pokok
    { id: "beras_prem", name: "Beras Premium (1kg)", tier: 1, buyPrice: 13500, sellPrice: 15000, reqFacility: null, perishableDays: null },
    { id: "beras_med", name: "Beras Medium (1kg)", tier: 1, buyPrice: 11500, sellPrice: 13000, reqFacility: null, perishableDays: null },
    { id: "minyak_pouch", name: "Minyak Goreng Pouch (1L)", tier: 1, buyPrice: 15500, sellPrice: 17500, reqFacility: null, perishableDays: null },
    { id: "minyak_curah", name: "Minyak Goreng Curah (1kg)", tier: 1, buyPrice: 14000, sellPrice: 16000, reqFacility: null, perishableDays: null },
    { id: "telur", name: "Telur Ayam Negeri (1kg)", tier: 1, buyPrice: 26000, sellPrice: 29000, reqFacility: null, perishableDays: 14 },
    { id: "gula", name: "Gula Pasir (1kg)", tier: 1, buyPrice: 15500, sellPrice: 17500, reqFacility: null, perishableDays: null },
    { id: "terigu", name: "Tepung Terigu (1kg)", tier: 1, buyPrice: 10500, sellPrice: 12500, reqFacility: null, perishableDays: null },
    { id: "mie_goreng", name: "Mie Instan Goreng", tier: 1, buyPrice: 2800, sellPrice: 3500, reqFacility: null, perishableDays: null },
    { id: "mie_kuah", name: "Mie Instan Kuah", tier: 1, buyPrice: 2700, sellPrice: 3500, reqFacility: null, perishableDays: null },
    { id: "kecap", name: "Kecap Manis (220ml)", tier: 1, buyPrice: 8500, sellPrice: 10000, reqFacility: null, perishableDays: null },
    { id: "saus", name: "Saus Sambal (135ml)", tier: 1, buyPrice: 6000, sellPrice: 7500, reqFacility: null, perishableDays: null },
    { id: "garam", name: "Garam Dapur (250gr)", tier: 1, buyPrice: 2000, sellPrice: 3000, reqFacility: null, perishableDays: null },
    { id: "galon_isi", name: "Air Galon Isi Ulang", tier: 1, buyPrice: 5000, sellPrice: 7000, reqFacility: null, perishableDays: null },
    { id: "galon_merk", name: "Air Galon Bermerek", tier: 1, buyPrice: 17500, sellPrice: 21000, reqFacility: null, perishableDays: null },
    { id: "gas_lpg", name: "Gas LPG 3kg (Isi)", tier: 1, buyPrice: 18500, sellPrice: 22000, reqFacility: null, perishableDays: null },

    // TIER 2: Minuman Dingin, Jajanan & Kebersihan
    { id: "air_botol", name: "Air Mineral Botol 600ml", tier: 2, buyPrice: 2200, sellPrice: 3500, reqFacility: "kulkas", perishableDays: null },
    { id: "teh_botol", name: "Teh Kemasan Botol", tier: 2, buyPrice: 3000, sellPrice: 4500, reqFacility: "kulkas", perishableDays: null },
    { id: "soda", name: "Minuman Soda Kaleng", tier: 2, buyPrice: 5500, sellPrice: 7500, reqFacility: "kulkas", perishableDays: null },
    { id: "kopi_kaleng", name: "Kopi Kaleng Dingin", tier: 2, buyPrice: 6000, sellPrice: 8000, reqFacility: "kulkas", perishableDays: null },
    { id: "energi_botol", name: "Minuman Energi Botol", tier: 2, buyPrice: 5000, sellPrice: 7000, reqFacility: "kulkas", perishableDays: null },
    { id: "es_krim", name: "Es Krim Stik / Cup", tier: 2, buyPrice: 3500, sellPrice: 5000, reqFacility: "freezer", perishableDays: null },
    { id: "kopi_sachet", name: "Kopi Sachet (1 Renteng)", tier: 2, buyPrice: 12000, sellPrice: 15000, reqFacility: null, perishableDays: null },
    { id: "keripik", name: "Keripik Kentang / Snack", tier: 2, buyPrice: 7500, sellPrice: 10000, reqFacility: null, perishableDays: null },
    { id: "biskuit", name: "Biskuit Kemasan", tier: 2, buyPrice: 6000, sellPrice: 8000, reqFacility: null, perishableDays: null },
    { id: "roti_tawar", name: "Roti Tawar", tier: 2, buyPrice: 11000, sellPrice: 14000, reqFacility: null, perishableDays: 5 },
    { id: "sabun", name: "Sabun Mandi Batang", tier: 2, buyPrice: 3500, sellPrice: 5000, reqFacility: null, perishableDays: null },
    { id: "sampo", name: "Sampo Sachet (1 Renteng)", tier: 2, buyPrice: 9000, sellPrice: 12000, reqFacility: null, perishableDays: null },
    { id: "deterjen", name: "Deterjen Bubuk (800gr)", tier: 2, buyPrice: 16000, sellPrice: 19500, reqFacility: null, perishableDays: null },
    { id: "pasta_gigi", name: "Pasta Gigi (120gr)", tier: 2, buyPrice: 9500, sellPrice: 12000, reqFacility: null, perishableDays: null },
    { id: "obat_nyamuk", name: "Obat Nyamuk Bakar/Semprot", tier: 2, buyPrice: 4000, sellPrice: 5500, reqFacility: null, perishableDays: null },

    // TIER 3: Produk Unggulan Warung Madura
    { id: "rokok_kretek", name: "Rokok Kretek (12 Btg)", tier: 3, buyPrice: 15000, sellPrice: 17000, reqFacility: "etalase", perishableDays: null },
    { id: "rokok_filter", name: "Rokok Filter (16 Btg)", tier: 3, buyPrice: 23500, sellPrice: 26000, reqFacility: "etalase", perishableDays: null },
    { id: "rokok_mild", name: "Rokok Putih / Mild", tier: 3, buyPrice: 29000, sellPrice: 32000, reqFacility: "etalase", perishableDays: null },
    { id: "korek_api", name: "Korek Api Gas", tier: 3, buyPrice: 1500, sellPrice: 3000, reqFacility: "etalase", perishableDays: null },
    { id: "bensin", name: "Bensin Eceran (1 Liter)", tier: 3, buyPrice: 10000, sellPrice: 12000, reqFacility: "pom_mini", perishableDays: null },
    { id: "pulsa_token", name: "Pulsa & Token Listrik", tier: 3, buyPrice: 20000, sellPrice: 22000, reqFacility: "edc_pulsa", perishableDays: null }
  ],

  // UPGRADE FASILITAS PER TOKO
  FACILITIES: [
    { id: "etalase", name: "Etalase Kaca Rokok", cost: 1800000, monthlyElec: 25000, desc: "Membuka jualan Rokok & Korek (+15% pembeli malam)" },
    { id: "kulkas", name: "Kulkas Showcase 1 Pintu", cost: 3500000, monthlyElec: 180000, desc: "Membuka jualan Minuman Dingin" },
    { id: "freezer", name: "Freezer Box Es Krim", cost: 3200000, monthlyElec: 200000, desc: "Membuka jualan Es Krim" },
    { id: "pom_mini", name: "Pom Mini (Pertamini)", cost: 4500000, monthlyElec: 50000, desc: "Membuka jualan Bensin Eceran" },
    { id: "edc_pulsa", name: "HP / Mesin EDC Pulsa", cost: 1200000, monthlyElec: 15000, desc: "Membuka layanan Pulsa & Token Listrik" },
    { id: "neon_24h", name: "Spanduk & Neon 24 Jam", cost: 850000, monthlyElec: 60000, desc: "Pembeli malam (21.00-05.00) naik +25%" },
    { id: "cctv", name: "Paket CCTV (4 Kamera)", cost: 1500000, monthlyElec: 20000, desc: "Menekan risiko kecurangan kasir & pencurian 90%" },
    { id: "kasir_barcode", name: "Mesin Kasir Barcode", cost: 2500000, monthlyElec: 30000, desc: "Kecepatan kasir +25% & cegah salah hitung kembalian" },
    { id: "gudang_lv2", name: "Perluasan Gudang Lv.2", cost: 5000000, monthlyElec: 0, desc: "Kapasitas stok total naik dari 300 ke 1.000 unit" }
  ],

  // TIPE PROPERTI (SEWA & BELI / KPR)
  PROPERTIES: [
    { id: "kios_gang", name: "Kios Gang Perumahan", baseTraffic: 3, rentMonthly: 2000000, buyPrice: 150000000, maxStock: 300 },
    { id: "ruko_jalan", name: "Ruko 1 Lantai Jalan Raya", baseTraffic: 5, rentMonthly: 3500000, buyPrice: 300000000, maxStock: 600 },
    { id: "ruko_strategis", name: "Ruko 2 Lantai Dekat Pasar/Pabrik", baseTraffic: 8, rentMonthly: 5500000, buyPrice: 500000000, maxStock: 1200 }
  ],

  // JABATAN KARYAWAN
  STAFF_ROLES: [
    { id: "kasir_pagi", name: "Kasir Shift Pagi (07.00-19.00)", salary: 2200000 },
    { id: "kasir_malam", name: "Kasir Shift Malam (19.00-07.00)", salary: 2600000 },
    { id: "gudang", name: "Staf Gudang & Auto-Restock", salary: 2500000 },
    { id: "kepala_toko", name: "Kepala Toko (Manajemen Otomatis)", salary: 3800000 }
  ],

  // KPR BANK
  KPR_DP_PERCENT: 0.20, // DP 20%
  KPR_ANNUAL_INTEREST: 0.10, // Bunga flat 10% per tahun (12 bulan game)
  MAX_ACTIVE_KPR: 3
};
