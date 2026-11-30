# STAR Carnival · Dinding Tandatangan

Tetamu sign di tablet → tandatangan terbang ke skrin besar → VIP sign → semua tandatangan membentuk **bintang ⭐** → kilat → **video poster** dimainkan (dengan bunyi) → paparan **gambar + nama + tandatangan VIP** dengan konfeti.

## Fail
| Fail | Guna di |
|---|---|
| `index.html` | Halaman pelancar (pautan ke semua) |
| `display.html` | Laptop → projektor / LED |
| `sign.html` | Tablet tetamu (boleh banyak tablet) |
| `vip.html` | Tablet VIP di pentas |
| `config.js` | **Satu-satunya fail yang perlu diubah** (Firebase, nama VIP, jawatan, bentuk) |
| `assets/` | `poster.mp4`, `poster.jpg`, `vip.png` (gambar VIP tanpa latar) |

## Lokasi
Dalam repo destarx/main: https://destarx.github.io/main/starcarnival/

## Firebase
`config.js` mengambil konfigurasi Firebase hub (skjb-icthub) daripada `../site-config.js` secara automatik.
Peraturan Firestore untuk `starcarnival_sigs` dan `starcarnival_state` ada dalam `firestore.rules` hub. Salin blok itu ke
Firebase Console → Firestore Database → Rules → Publish. Tanpa langkah ini tablet tidak dapat menghantar tandatangan.
Selepas majlis, buang blok itu (atau tukar kepada `if false`).

## Hari majlis
- Laptop projektor: buka `display.html` → klik sekali (skrin penuh + bunyi). Pastikan bunyi laptop disambung ke PA.
- Tekan **H** untuk panel: **D** demo, **R** reveal manual (backup jika tablet VIP bermasalah), **P** ulang animasi, **F** skrin penuh.
- Sebelum tetamu tiba: Panel → **Padam SEMUA tandatangan** (buang data latihan).
- Jika skrin di-refresh selepas sambutan VIP, ia terus paparkan kad VIP.

## Tukar bentuk
`config.js` → `reveal: { shape: 'text', text: 'SKJB' }` untuk perkataan, atau `shape: 'star'` untuk bintang.
