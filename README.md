# Free Game Claimer — Browser Extension

Ekstensi browser Manifest V3 (Chrome, Edge, Brave, Arc) untuk mendeteksi dan mengklaim game gratis (*free-to-keep* giveaways) secara otomatis dari **Epic Games Store**, **Steam**, **GOG**, **IndieGala**, dan **Prime Gaming** sesuai jadwal pengecekan pilihan pengguna.

Lihat dokumen spesifikasi lengkap di [PRD.md](./PRD.md).

## Fitur Utama
- **5 Platform Utama:** Epic Games Store, Prime Gaming, Steam, GOG, dan IndieGala.
- **Interval Pengecekan Fleksibel:** 15 menit, 30 menit, 1 jam, 3 jam, 6 jam, 12 jam, 24 jam, atau Manual.
- **Auto-Claim & Notifikasi:** Otomatis mengklaim game baru di latar belakang menggunakan sesi login browser Anda, atau mode notifikasi saja.
- **Aman & Privat:** 100% *client-side*, tanpa server pihak ketiga, tidak menyimpan password, dan selalu menyerahkan login / CAPTCHA ke pengguna di tab browser.
- **Dark Mode Popup UI:** Tab **Free Games** dengan filter toko + tombol **Claim All**, serta tab **Settings** lengkap.

## Cara Build & Install di Chrome

1. Install dependencies dan build ekstensi:
   ```bash
   npm install
   npm run build
   ```
2. Buka Chrome / Edge / Brave lalu kunjungi `chrome://extensions`.
3. Aktifkan **Developer mode** di pojok kanan atas.
4. Klik **Load unpacked** dan pilih folder `dist/` di dalam direktori proyek ini.

## Perintah Pengembangan
- `npm run typecheck` — Pemeriksaan tipe TypeScript (`tsc --noEmit`)
- `npm test` — Menjalankan seluruh unit test (Vitest)
- `npm run build` — Build produksi Manifest V3 ke folder `dist/`
- `npm run dev` — Preview antarmuka popup di browser lokal
