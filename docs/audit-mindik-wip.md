# Audit Mindik — Status Pekerjaan Final Lokal (`wip/audit-mindik-fields`)

- **Penghapusan Total Penandatangan Fiktif & Pengaman Penandatangan Kosong:**
  - Seluruh fallback keras `"Wahyu Hidayat, S.H."` / `"IPTU"` / `"78120567"` dihapus total dari `src/services/mindikGenerator.js` dan `src/views/mindik/MindikGeneratorView.jsx`.
  - Apabila pejabat penandatangan kosong, nilai `ATASAN_NAMA`/`ATASAN_PANGKAT`/`ATASAN_NRP` dibiarkan kosong `""` dan UI/validator (`checkMissingAtasanSigner`) memblokir simpan serta unduh dengan pesan tegas.
- **Aturan Keras 1 Tersangka = Maksimal 1 `TAP_TSK` Aktif Per Perkara:**
  - Penerbitan `TAP_TSK` ganda untuk tersangka yang sudah memiliki `TAP_TSK` aktif pada perkara yang sama diblokir oleh `validateSuspectTapRules` & `MindikGeneratorView.jsx` (kecuali bila ada arsip Pencabutan Penetapan Tersangka `S-4.3` yang lebih baru).
  - Bila terdeteksi anomali `> 1` arsip `TAP_TSK` aktif untuk 1 tersangka yang sama, `resolvePerSuspectDocuments` dan `getIssuedDocumentForSuspect` menandai `duplicateTapConflict: true` (tidak diam-diam memilih salah satu) dan UI memblokir simpan/unduh dokumen turunan hingga arsip duplikat dibersihkan.
- **Perbaikan Pratinjau (`OfficialDocPreview.jsx`) & Warning `L77`:**
  - Race/early-return `isLoading=true` dan bypass upload lokal sudah diperbaiki; fallback `Date.now()` pada `useMemo` baris `L77` diganti fallback deterministik sehingga warning `react(purity)` hilang (`0`).
- **Verifikasi Diff Nyata 122/122 Terhadap Snapshot Production (`prod-templates-snapshot.json`):**
  - Seluruh 122/122 kode unik CSV (001–123, tanpa 118) telah dicocokkan *read-only* terhadap `D:\Format tamplate mindik input website\prod-templates-snapshot.json` (di luar repo Git) ke `docs/audit-122-dynamic-fields-diff.json` dan `docs/audit-122-template-report.md`, lengkap dengan `production_id`, hash SHA-256 `dynamic_fields` untuk *stale check*, serta rencana *backup* & *rollback*.
  - Keluarga BA Hak S-38.3 (`027–033`) hanya dicatat faktanya tanpa mengganggu `wip/s383-hak-saksi`.
- **Catatan Penutup Eksekusi Pemilik:**
  - Migrasi metadata Production **P1 (7 kode) + P2 aman (9 kode)** telah dieksekusi oleh pemilik di Supabase SQL Editor (`Success. No rows returned`) dan terverifikasi lewat `00_verify_after_update.sql` (`17 rows`: 7 P1 + 9 P2 aman + 1 P2 ditahan `id=166`).
  - Uji visual browser pada harness lokal (`http://127.0.0.1:5187/`) telah dijalankan oleh pemilik dan **berjalan dengan baik** (pratinjau, pergantian subjek, validasi `SATKER_PPNS`, simpan, dan unduh `.docx` berhasil).
