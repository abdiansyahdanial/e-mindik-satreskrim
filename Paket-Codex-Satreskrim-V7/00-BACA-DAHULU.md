# Paket penerapan halaman publik Satreskrim — V7 disetujui

## Langkah pengguna (Windows / VS Code)
1. Unduh ZIP, ekstrak ke **D:\1. RESERSE DIGITAL WEBSITE\Paket-Codex-Satreskrim-V7**. Pastikan folder tersebut berisi 00-BACA-DAHULU.md, 01-PROMPT-CODEX-V7.txt, src, referensi, tests, dan opsional. Jika ekstraksi membuat folder bersarang, beri Codex lokasi sebenarnya.
2. Buka proyek **D:\1. RESERSE DIGITAL WEBSITE** di VS Code (bukan folder paket).
3. Buka panel Codex pada sesi proyek yang sedang berjalan. Salin seluruh isi **01-PROMPT-CODEX-V7.txt** ke chat Codex atau lampirkan berkas instruksi tersebut dan minta eksekusi lengkap. Paket sudah membawa komponen, jangan meminta Codex menggambar ulang.
4. Setelah Codex menyelesaikan pengujian, lihat URL localhost yang diberikan, biasanya http://localhost:5173/. Apabila server belum berjalan, buka terminal VS Code pada root proyek lalu jalankan `npm run dev`. Gunakan tab incognito untuk memeriksa halaman publik tanpa menghapus sesi browser utama.
5. Bandingkan dengan referensi/Demo-Satreskrim-V7-Hujan-Petir-Otomatis.html yang dibuka di browser tersendiri. V7 referensi mulai dalam simulasi malam hujan petir; **produksi wajib otomatis**, jadi kondisi awal bisa berbeda. Jangan menilai perbedaan cahaya sebagai kegagalan sebelum membandingkan mode yang sama.

## Isi paket
- src/views/PublicServiceLanding.jsx — komponen React publik siap pasang, dengan callback login yang harus dipertahankan dari integrasi lama.
- src/views/PublicServiceLanding.css — CSS dari demo V7, hanya kelas publik; tanpa body global dan panel pratinjau.
- src/views/publicWeatherV7.mjs — parser BMKG / Open-Meteo, pemilihan prakiraan yang berlaku, fallback, jam WITA.
- src/views/publicRainV7.mjs — 235 partikel dengan posisi/kecepatan dari demo yang disetujui.
- src/assets/sat-public-v7/ — gambar cerah, hujan, malam, malam hujan; logo, tanda neon, logo 110, font dan lisensi OFL. Folder unik menghindari tabrakan dengan aset internal.
- referensi/ — HTML asli yang telah disetujui. Jangan pasang HTML ini sebagai halaman produksi atau menyalin panel demo.
- tests/weather-v7.test.mjs — uji modul cuaca yang bisa dijalankan dengan Node standar.
- opsional/api/public-weather.mjs — endpoint Vercel Node terisolasi, hanya bila perlu dan kompatibel; tidak aktif jika tidak disalin dan diaktifkan.
- SHA256SUMS.txt — manifest integritas paket.

## Cuaca
BMKG: Rate-rate 74.11.01.1002, sumber utama. Open-Meteo: cadangan nonkomersial dengan koordinat representatif Rate-rate (-4.0361, 121.8956), Asia/Makassar. Tidak membaca lokasi perangkat pengguna. Tidak ada API key, autentikasi, token, pengiriman data perkara, atau langganan yang digunakan. Open-Meteo wajib mengikuti ketentuan penggunaan dan atribusi; periksa kembali sebelum produksi.
https://www.bmkg.go.id/data/prakiraan-cuaca
https://open-meteo.com/en/docs
https://open-meteo.com/en/terms
Pemeriksaan ulang 15 menit bukan frekuensi pembaruan penyedia. Prakiraan bukan pengamatan real-time di Mako. Petir hanya ditampilkan pada kode prakiraan petir, bukan deteksi sambaran sebenarnya. Jika dua sumber gagal, tampilkan status unavailable dan hanya sesuaikan siang/malam WITA. Pertahankan preferensi reduced motion. Cuaca dan peta memerlukan koneksi internet.

## Status verifikasi pembuatan paket
- HTML V7 asli: diuji desktop 1440×900 dan mobile 390×844, perubahan posisi hujan dan kilatan petir terbukti; fallback data cuaca diuji dengan respons mock.
- Modul JS paket: 8 pengujian Node lulus; referensi aset dan font serta 235 partikel dicek.
- Lingkungan pembuat paket tidak memiliki repositori Windows maupun dependency React proyek Anda. Build/lint React, pengujian integrasi login/RBAC/rute internal, dan perbandingan visual setelah mount **belum** dilakukan. Codex pada VS Code wajib menjalankannya.
- Akses langsung BMKG dan Open-Meteo serta tampilan Google Maps gagal dimuat pada lingkungan pengujian sebelumnya; belum terverifikasi dari jaringan pengguna. Endpoint opsional belum diuji pada deployment Vercel. Jangan menyatakan cuaca produksi atau peta berhasil sebelum benar-benar diperiksa.
- Perbedaan yang disengaja dari HTML demo: mode otomatis sebagai default, tombol manual cuaca dan pemilih foto lokal demo tidak ada di produksi; data galeri resmi hanya melalui prop lama, jika tersedia. Panel berita yang belum mempunyai foto kegiatan resmi menggunakan ilustrasi Mako dengan label yang jelas, sebagaimana demo. Validasi judul/tautan berita, alamat, email, logo/aset, dan hak publikasi sebelum deployment.
- Tidak ada perubahan langsung pada repo, database atau deployment pengguna ketika paket dibuat.
