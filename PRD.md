# Product Requirements Document (PRD)
# Free Game Claimer — Browser Extension

**Versi:** 1.0.0  
**Tanggal:** 13 Desember 2026  
**Platform Target:** Google Chrome, Microsoft Edge, Brave, Arc, dan browser berbasis Chromium lainnya (Manifest V3)

---

## 1. Ringkasan Produk (Product Overview)

**Free Game Claimer** adalah ekstensi browser gratis berbasis Manifest V3 yang secara otomatis mendeteksi dan membantu mengklaim game gratis (giveaway berbatas waktu / *free-to-keep*) dari 5 platform distribusi game PC utama: **Steam**, **Epic Games Store**, **GOG**, **IndieGala**, dan **Prime Gaming**.

Pengguna sering melewatkan giveaway game gratis karena jadwal promosi tiap platform berbeda-beda dan masa berlakunya singkat. Ekstensi ini memecahkan masalah tersebut dengan menjadwalkan pengecekan berkala di latar belakang sesuai interval pilihan pengguna, menampilkan daftar game gratis yang sedang aktif dalam popup yang bersih, serta mengotomatiskan alur klaim menggunakan sesi login browser pengguna yang sudah ada.

---

## 2. Tujuan & Metrik Keberhasilan (Goals & Success Metrics)

### Tujuan Utama
1. **Deteksi Otomatis Multi-Platform:** Mengumpulkan daftar game gratis aktif dari 5 toko (Epic Games, Steam, GOG, IndieGala, Prime Gaming) secara berkala.
2. **Klaim Otomatis & Aman:** Mengklaim game secara otomatis memanfaatkan sesi login browser pengguna, tanpa menyimpan password/kredensial sensitif.
3. **Kontrol Penuh Pengguna:** Memberikan pengaturan fleksibel untuk frekuensi pengecekan, pemilihan toko aktif, mode otomatis vs notifikasi saja, serta riwayat klaim.
4. **Antarmuka Ringkas & Intuitif:** Menyediakan popup UI bertema gelap (*dark mode*) dengan tab **Free Games** dan **Settings**, filter platform cepat, dan counter total game yang telah diklaim.

### Non-Goals (Di Luar Ruang Lingkup)
- Tidak melewati (*bypass*) CAPTCHA, proteksi anti-bot, atau verifikasi 2FA. Jika toko meminta login atau CAPTCHA, ekstensi berhenti dan memberi notifikasi agar pengguna menyelesaikannya secara manual di tab browser.
- Tidak menyimpan username/password pengguna atau menggunakan server backend eksternal yang mengumpulkan data pribadi.
- Tidak mengklaim game *free-to-play* permanen yang bukan merupakan giveaway/promosi berbatas waktu.

---

## 3. Target Pengguna (User Personas)

- **Casual & Enthusiast PC Gamer:** Memiliki akun di beberapa storefront (Steam, Epic, GOG, Prime Gaming, IndieGala) dan ingin membangun koleksi game gratis tanpa harus mengecek tiap toko setiap minggu.
- **Busy Professional:** Tidak sempat memantau media sosial atau berita diskon game, menginginkan notifikasi dan klaim otomatis di latar belakang.

---

## 4. Kebutuhan Fungsional (Functional Requirements)

### 4.1. Integrasi 5 Platform Game (Store Fetchers)
Setiap platform memiliki modul *fetcher* terpisah yang menormalkan data ke skema `FreeGame` standar (`id`, `store`, `title`, `description`, `imageUrl`, `storeUrl`, `freeUntil`, `status`):

| Platform | ID | Sumber Data Giveaway | Alur Klaim |
|---|---|---|---|
| **Epic Games Store** | `epic` | Epic Store Free Games Promotions API (`freeGamesPromotions`) | Buka halaman produk -> klik tombol *Get* -> *Place Order* |
| **Steam** | `steam` | Steam Store Search (`maxprice=free&specials=1`) | Buka halaman app -> klik *Add to Account* |
| **GOG** | `gog` | Halaman giveaway & katalog promosi 100% off GOG | Buka halaman giveaway/produk -> klik *Claim* / *Add to library* |
| **IndieGala** | `indiegala` | Halaman `freebies.indiegala.com` | Buka halaman freebie -> klik *Add to Your Library* |
| **Prime Gaming** | `prime` | Halaman penawaran `gaming.amazon.com` | Buka halaman offer -> klik *Claim game* |

### 4.2. Penjadwalan Pengecekan (Configurable Check Interval)
- Menggunakan `chrome.alarms` API agar berjalan hemat daya sesuai standar Manifest V3.
- Pilihan interval pengecekan:
  - Setiap **15 menit**
  - Setiap **30 menit**
  - Setiap **1 jam** (default)
  - Setiap **3 jam**
  - Setiap **6 jam**
  - Setiap **12 jam**
  - Setiap **24 jam**
  - **Manual saja** (nonaktifkan pengecekan otomatis)
- Menyediakan tombol **Check Now** untuk memicu pemindaian instan kapan saja.

### 4.3. Mesin Klaim Otomatis (Auto-Claim Engine)
- Menjalankan antrean klaim (*claim queue*) secara berurutan agar tidak membebani browser atau memicu rate-limit toko.
- Memanfaatkan *content script* khusus per toko yang mendeteksi tombol klaim secara akurat.
- **Deteksi Login & CAPTCHA:**
  - Jika pengguna belum login di toko terkait, status game ditandai `login_required`, tab difokuskan (atau dikirim notifikasi), dan pengguna diarahkan login.
  - Jika muncul CAPTCHA / verifikasi keamanan, status ditandai `captcha_required` dan ekstensi menyerahkan interaksi sepenuhnya ke pengguna.
- Menyimpan daftar ID game yang sudah diklaim di `chrome.storage.local` agar tidak diklaim berulang kali.
- Mendukung mode:
  - **Auto-Claim ON:** Otomatis mengklaim game baru saat pengecekan berkala menemukan giveaway.
  - **Auto-Claim OFF (Notify Only):** Hanya memberi tahu pengguna dan menampilkan tombol **Claim** manual pada tiap kartu game.

### 4.4. Popup UI
Mengacu pada desain referensi:
1. **Header:**
   - Ikon brand gamepad berwarna ungu.
   - Judul: **Free Game Claimer**
   - Subjudul dinamis: `{N} games claimed`
   - Tombol aksi cepat *Refresh / Check Now* dan indikator waktu pengecekan terakhir.
2. **Tab Navigasi:**
   - **Settings**
   - **Free Games** (default aktif, garis bawah hijau emerald `#22c55e`)
3. **Tab Free Games:**
   - Filter pill horizontal: `All`, `Epic`, `Prime`, `Steam`, `GOG`, `IndieGala` (bisa memilih satu atau semua platform).
   - Bar ringkasan jumlah game tersedia + tombol **Claim All**.
   - Daftar kartu game:
     - Thumbnail 16:9 dengan fallback visual jika gambar gagal dimuat.
     - Judul game (tebal, putih).
     - Metadata: `{Nama Toko} · Free until {Tanggal}` (contoh: `Epic Games · Free until Dec 10`).
     - Deskripsi singkat maksimal 2 baris dengan elipsis.
     - Status badge / tombol aksi: `Claim`, `Claiming...`, `Claimed`, `Login Required`, atau `Action Needed`.
4. **Tab Settings:**
   - Dropdown/pilihan **Check Frequency**.
   - Toggle **Auto-Claim Free Games**.
   - Toggle **Desktop Notifications**.
   - Toggle **Open Claim Tabs in Background**.
   - Toggle per platform (**Epic Games**, **Prime Gaming**, **Steam**, **GOG**, **IndieGala**).
   - Informasi riwayat klaim + tombol **Clear Claim History** dan **Reset Settings**.

### 4.5. Notifikasi & Badge Ekstensi
- Badge ikon ekstensi menampilkan angka jumlah game gratis yang belum diklaim.
- Notifikasi desktop (`chrome.notifications`) muncul saat:
  - Ditemukan giveaway baru.
  - Game berhasil diklaim.
  - Diperlukan tindakan manual pengguna (login / CAPTCHA).

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)

- **Privasi & Keamanan:** 100% *client-side*. Tidak ada telemetri, tidak ada pengiriman cookie/token ke pihak ketiga. Semua data disimpan lokal di `chrome.storage.local`.
- **Performa:** Popup terbuka dalam `< 150ms` dengan data tersimpan di cache lokal; background service worker hanya aktif saat alarm berbunyi atau dipicu pengguna.
- **Ketahanan (Resilience):** Jika satu toko gagal diakses atau struktur HTML berubah, 4 toko lainnya tetap berjalan normal tanpa membuat ekstensi crash.
- **Aksesibilitas & Responsivitas:** Lebar popup optimal `390px` dengan tinggi dinamis hingga `580px`, kontras warna memenuhi standar keterbacaan *dark mode*.

---

## 6. Arsitektur Teknis (Technical Architecture)

### Tech Stack
- **Manifest:** Chrome Extension Manifest V3
- **Bahasa:** TypeScript (strict mode)
- **UI Framework:** React 19 + CSS modern (variabel warna dark mode, tanpa bloat runtime)
- **Bundler:** Vite (multi-entry build untuk Popup, Background Service Worker, dan Content Scripts)
- **Testing:** Vitest (unit test untuk parser 5 toko, storage manager, scheduler, dan claim queue)

### Struktur Direktori
```text
free-game-claimer/
├── PRD.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── manifest.json
│   └── icons/
│       ├── icon-16.png
│       ├── icon-32.png
│       ├── icon-48.png
│       └── icon-128.png
└── src/
    ├── types/
    │   └── index.ts              # Skema FreeGame, StoreId, UserSettings, Messages
    ├── shared/
    │   ├── constants.ts          # Default settings, metadata toko, interval opsi
    │   ├── storage.ts            # Wrapper chrome.storage.local
    │   └── format.ts             # Formatter tanggal & teks
    ├── background/
    │   ├── index.ts              # Entry point Service Worker (alarms, messages, lifecycle)
    │   ├── scheduler.ts          # Manajemen chrome.alarms
    │   ├── claimer.ts            # Antrean klaim berbasis tab + content script messaging
    │   ├── notifications.ts      # Notifikasi desktop & badge counter
    │   └── fetchers/
    │       ├── index.ts          # Agregasi semua store fetcher
    │       ├── epic.ts           # Epic Games API fetcher & parser
    │       ├── steam.ts          # Steam free promotions fetcher & parser
    │       ├── gog.ts            # GOG giveaway fetcher & parser
    │       ├── indiegala.ts      # IndieGala freebies fetcher & parser
    │       └── prime.ts          # Prime Gaming offers fetcher & parser
    ├── content/
    │   └── claimer.ts            # Content script otomatis untuk 5 domain toko
    ├── popup/
    │   ├── index.html
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── styles.css
    │   └── components/
    │       ├── Header.tsx
    │       ├── TabBar.tsx
    │       ├── StoreFilter.tsx
    │       ├── GameCard.tsx
    │       ├── FreeGamesTab.tsx
    │       └── SettingsTab.tsx
    └── __tests__/
        ├── fetchers.test.ts      # Unit test parser Epic, Steam, GOG, IndieGala, Prime
        ├── format.test.ts        # Unit test formatter tanggal & status
        └── storage.test.ts       # Unit test state & settings persistence
```

---

## 7. Permissions (Manifest V3)

| Permission | Tujuan |
|---|---|
| `storage` | Menyimpan pengaturan pengguna, cache daftar game gratis, dan riwayat klaim. |
| `alarms` | Menjadwalkan pengecekan giveaway berkala sesuai interval pilihan pengguna. |
| `notifications` | Mengirim notifikasi saat game baru ditemukan, diklaim, atau butuh login/CAPTCHA. |
| `tabs` | Membuka halaman toko saat mengklaim game dan menutupnya setelah selesai. |
| `host_permissions` | Mengakses endpoint publik dan menjalankan content script pada domain resmi Epic Games, Steam, GOG, IndieGala, dan Prime Gaming. |

---

## 8. Rencana Verifikasi & Pengujian (Testing Plan)

1. **Unit Testing (Vitest):**
   - Pengujian parsing respons JSON/HTML dari masing-masing 5 platform (termasuk edge case: game tidak gratis, tanggal berakhir kosong, respons error).
   - Pengujian penyimpanan dan pembaruan pengaturan serta deduplikasi game yang sudah diklaim.
2. **Type-Checking & Production Build:**
   - `tsc --noEmit` bebas error.
   - `npm run build` menghasilkan folder `dist/` siap muat (*Load Unpacked*) di `chrome://extensions`.
3. **Verifikasi Visual & Fungsional Popup:**
   - Memastikan UI popup tampil rapi sesuai desain (header dengan counter, tab Settings & Free Games, filter 5 toko, kartu game, dan halaman Settings).
