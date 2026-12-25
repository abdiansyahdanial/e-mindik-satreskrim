# Lanjutan S-38.3 — pekerjaan belum selesai

Tujuan: BA hak berdasarkan peran disimpan lebih dulu di server, lalu BA hak tambahan diterbitkan untuk orang yang sama dalam perkara yang sama. BA Hak Saksi dan BA Hak Perempuan harus menjadi arsip terpisah dengan ID perkara dan ID saksi yang sama.

## Progres lokal

- `src/components/CaseCreateModal.jsx` dan `src/components/CaseEditModal.jsx`: ID saksi baru berformat `witness-v1-`; jalur edit membaca referensi terbaru sebelum memperbarui. Edit bersamaan belum ditangani secara atomik.
- `src/services/witnessIdentity.js`: pembuatan dan pemeriksaan ID serta pembacaan langsung server untuk BA Hak Saksi, termasuk penolakan hasil pemeriksaan yang kedaluwarsa. `src/services/witnessIdentity.test.js` menguji fungsi dengan server tiruan.
- `src/views/mindik/MindikGeneratorView.jsx`: pemilih khusus BA Hak Perempuan membaca saksi dari perkara di server, mengisi identitas dan status Saksi, mengikat target arsip, dan menghubungkan guard sebelum simpan dan unduh. Simpan BA hak yang gagal tidak dianggap sukses di UI. Perpindahan otomatis dari BA Hak Saksi, draft terpisah, dan kesatuan identitas pada seluruh alur belum selesai.
- `src/components/OfficialDocPreview.jsx`: unduh dan cetak memanggil guard dari Generator. Keluaran final dan konsistensi identitas pada pratinjau belum diverifikasi melalui aplikasi.
- `src/services/localDataSyncService.js`: opsi `requireCaseId` menolak fallback penyimpanan arsip dengan `case_id` kosong untuk jalur yang mengaktifkannya.

## Pengujian dan batasnya

`npm.cmd run build` berhasil setelah edit terakhir. `node --test src/services/witnessIdentity.test.js` lulus empat tes fungsi, termasuk server tiruan untuk A/B dan pergantian target saat pemeriksaan. Tes ini tidak menjalankan tombol atau merender Generator dan tidak membuktikan bahwa dua BA berhasil tersimpan. Tidak ada backend non-Production yang diuji. Jangan gunakan atau deploy fitur ini sebagai fitur selesai.

## Tugas pertama ketika dilanjutkan

Uji tombol **Simpan ke Arsip** di Generator dengan server tiruan: jika BA Hak Saksi A ada di server, BA Hak Perempuan A harus tersimpan dengan `case_id` dan `target_subject_id` A; tindakan untuk B harus ditolak tanpa penulisan. Periksa payload dan alasan kegagalan. Gunakan data uji, bukan Supabase Production. Periksa juga kegagalan simpan BA peran dan perubahan target saat pemeriksaan berlangsung.

Setelah itu verifikasi unduh, cetak, dan pemuatan ulang arsip melalui jalur aplikasi; pastikan kedua BA A berkode berbeda dan tetap menunjuk perkara serta saksi yang sama. Selesaikan perpindahan target, isolasi draft berdasarkan perkara/ID saksi/kode BA, perlindungan dari biodata lama, serta pastikan data yang dikirim ke pembentuk dokumen sama dengan target arsip. Verifikasi ulang pengaman pratinjau dan jalur final sebelum fitur digunakan.

Saksi lama, konversi Dumas, perluasan ke peran lain, dan edit perkara bersamaan adalah pekerjaan terpisah. Jangan menghubungkan arsip lama berdasarkan nama, NIK, atau urutan; jangan mengubah DOCX atau pemetaan impor template.
