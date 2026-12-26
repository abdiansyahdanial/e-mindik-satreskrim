# Lanjutan S-38.3 — status terbaru

Tujuan: BA hak berdasarkan peran (`027` Tersangka, `028` Saksi, `029` Korban) dibuat dan disimpan lebih dulu di server, lalu BA hak tambahan (`031` Perempuan, `032` Lansia, `030` Disabilitas) diterbitkan untuk orang yang sama dalam perkara yang sama tanpa memerlukan nomor surat. Setiap BA hak tersimpan sebagai arsip terpisah dengan `case_id` dan `target_subject_id` yang sama.

## Progres lokal yang telah diselesaikan

- **Pembebasan Nomor Surat pada BA Hak (`027–033`):**
  - Seluruh 7 master `.docx` BA Hak (`027–033`) tidak memuat `{NOMOR_SURAT}` di isi naskah (`word/document.xml`) dan hanya memilikinya di footer (`footer1`/`footer2`), sehingga dirender bersih sebagai string kosong `""` tanpa sisa tag.
  - `src/views/mindik/MindikGeneratorView.jsx`: menyembunyikan input `Nomor Surat Resmi`, menghilangkan peringatan placeholder `....`, tidak memblokir tombol Pratinjau/Simpan/Unduh saat `NOMOR_SURAT` kosong, menyaring field `NOMOR_SURAT` dari metadata `dynamic_fields`, dan menyimpan `NOMOR_SURAT: ""` tanpa nomor fiktif `BA.Hak.*`.
- **Atribut Kerentanan di Berkas Perkara (`src/components/CaseCreateModal.jsx` & `src/components/CaseEditModal.jsx`):**
  - Menambahkan checkbox `is_lansia` (**Lansia**) dan `is_disabilitas` (**Disabilitas**) pada form identitas **Korban**, **Saksi**, **Terlapor**, dan **Tersangka** (default aman `false` untuk perkara lama).
  - Atribut **Perempuan** dibaca otomatis dari pilihan `jenis_kelamin === 'Perempuan'` (tanpa checkbox ganda).
  - ID saksi baru tetap berformat `witness-v1-`, dan jalur edit tetap membaca `references` terbaru sebelum memperbarui.
- **Resolver Hak Dinamis & Guard Lintas Peran (`src/services/witnessIdentity.js`, `src/components/mindik/Tahap8FormPanel.jsx`, `src/views/mindik/MindikGeneratorView.jsx`):**
  - `getApplicableRightsDocsForSubject(subject, role)` otomatis menentukan daftar BA Hak yang berlaku bagi subjek: BA Hak Utama sesuai peran (`028` Saksi / `027` Tersangka / `029` Korban) diikuti BA Hak Tambahan sesuai atribut (`031` Perempuan, `032` Lansia, `030` Disabilitas).
  - Panel dinamis di `MindikGeneratorView.jsx` menampilkan daftar BA Hak yang relevan saat subjek dipilih, mengunci `STATUS_PIHAK_HAK` sesuai peran subjek (`Saksi` / `Tersangka` / `Korban`), memverifikasi arsip BA Hak Peran di server sebelum BA Hak Tambahan, mengisolasi draft per `(case_id, subject_id, template_code)`, membersihkan biodata lama, serta mengisolasi objek perkara render (`buildS383IsolatedCaseForRender`).
  - `src/components/OfficialDocPreview.jsx`: membersihkan blob lama saat target berubah dan memeriksa `requestSeqRef` sebelum/sesudah `onBeforeFinalOutput` pada Unduh & Cetak.
- **Pengujian & Harness Lokal (`src/services/witnessIdentity.test.js`, `scripts/test-s383-witness-flow.mjs`, `scripts/spdp-harness/`):**
  - Unit test diperluas menjadi 11 tes (termasuk `isBaHakNoNumberCode`, kombinasi `getApplicableRightsDocsForSubject` lintas peran, dan `verifyBaHakActionGuard` untuk Saksi/Tersangka/Korban).
  - Matriks E2E 6 skenario memverifikasi simpan tanpa nomor surat, render Word XML `031` & `032` 0 sisa tag & 0 nomor fiktif, penolakan 0 tulis, gagal simpan BA peran, *in-flight target change*, isolasi draft, dan pemuatan ulang arsip.
  - Tab **`Uji S-38.3 (BA Hak Tanpa Nomor & Kerentanan)`** pada harness lokal `http://127.0.0.1:5187/` memuat contoh subjek beragam (Saksi Perempuan, Saksi Lansia+Disabilitas, Saksi Perempuan+Lansia, Tersangka Perempuan, Korban Perempuan+Disabilitas).

## Pengujian dan batasnya

- Teruji otomatis dengan server tiruan in-memory & master `.docx` *read-only* lokal melalui 6 perintah verifikasi (`witnessIdentity.test.js` 11/11 lulus, `test-s383-witness-flow.mjs` 7/7 lulus termasuk jalur unduh `027–033`, `test-spdp-korwas-validation.mjs` 5/5 lulus, `test-audit-mindik-matrix.mjs` 13/13 lulus, `oxlint --quiet` 0 errors, `npm run build` exit 0).
- Uji visual browser pada harness lokal (`http://127.0.0.1:5187/`, tab `Uji S-38.3`): pratinjau dan unduh `.docx` BA Hak tanpa nomor surat telah diverifikasi berjalan baik untuk subjek yang memenuhi syarat, sementara blokir Saksi B yang belum memiliki arsip `028` menampilkan pesan alasan jelas di footer dan modal pratinjau dengan `0` penulisan ke server tiruan.
- Perbaikan tambahan yang ikut diverifikasi: pendaftaran 122 template (termasuk `027–033`) di mock `document_templates` harness, perbaikan bug laten `archivedDocMatchesSuspect` pada `extractCaseTahap8Refs` (`src/services/mindikStagesHelpers.js`), serta fallback unduh Blob dan banner pesan alasan guard di `OfficialDocPreview.jsx` & footer `MindikGeneratorView.jsx`.
- Catatan metadata Production: ketujuh baris template `027–033` di Production masih memiliki `NOMOR_SURAT` di `dynamic_fields`; UI Generator sudah mengabaikannya secara lokal sehingga langsung bekerja, namun 1 paket SQL pembersihan `NOMOR_SURAT` pada `dynamic_fields` `027–033` dapat disiapkan opsional di tahap berikutnya agar metadata Production ikut bersih.
- Batas uji: pengujian terhadap backend non-Production nyata tetap perlu dikonfirmasi pemilik sebelum rilis ke Production.

## Batasan ruang lingkup terpisah

Saksi lama (ID non-`witness-v1-`), konversi Dumas, dan edit perkara bersamaan tetap merupakan pekerjaan terpisah. Jangan menghubungkan arsip lama berdasarkan nama, NIK, atau urutan; jangan mengubah master `.docx` atau pemetaan impor template.
