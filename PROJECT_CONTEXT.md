# PROJECT CONTEXT: E-MINDIK SATRESKRIM POLRES KOLAKA TIMUR

Dokumen ringkasan arsitektur resmi untuk sistem otomasi administrasi penyidikan (E-Mindik) Satreskrim Polres Kolaka Timur.

---

## 1. Tech Stack Utama

- **Frontend Core**: [[React]] 19 (`react`, `react-dom`), [[Vite]] 8 (`vite`, `@vitejs/plugin-react`)
- **Routing & State**: [[React Router]] DOM v7 (`react-router-dom`), React Hooks & Local/Supabase State Sync
- **Styling & UI**: Vanilla CSS murni (`index.css`, `App.css`, `LoginPage.css`), [[Lucide React]] Icons (`lucide-react`)
- **Quality & Linting**: [[Oxlint]] (`oxlint`, `.oxlintrc.json`)
- **Backend & Database**: [[Supabase]] (`@supabase/supabase-js`)
  - **Database**: PostgreSQL dengan Row Level Security (RLS) & Stored Procedures (RPC).
  - **Auth**: Supabase Auth (Email & Password) dengan alur persetujuan status (`pending`, `active`, `rejected`).
  - **Storage**: Bucket `docx-templates` untuk master template Microsoft Word.
- **Document Processing Engine**:
  - `docxtemplater` & `pizzip`: Engine parsing dan merge data perkara ke berkas `.docx` di sisi klien.
  - `mammoth` & `docx-preview`: Pratinjau visual template dan dokumen DOCX langsung di browser.
  - `file-saver`: Download handler berkas hasil generate.
  - `pdf-lib`: Utilitas manipulasi format PDF.
- **Cloud Storage (Cloudflare R2)**:
  - `@aws-sdk/client-s3` & `@aws-sdk/s3-request-presigner`: Integrasi S3-compatible storage untuk upload dan manajemen berkas perkara (PDF, JPG, lampiran bukti).
  - `src/lib/r2Client.js` & `src/services/r2Service.js`: Modul helper penyimpanan berkas perkara terenkripsi ke Cloudflare R2 dengan metadata lengkap dan presigned URLs.
- **AI & Computer Vision (Google Gemini AI)**:
  - `@google/genai`: SDK resmi Google Gen AI untuk fitur Smart Scan OCR berkas fisik surat pengaduan/LP.
  - `src/lib/geminiOcrService.js`: Service multimodal Vision untuk mengekstrak entitas pelapor, saksi, terlapor, dan delik perkara ke format JSON terstruktur.
- **Serverless API Endpoints** (`/api`):
  - `api/send-email.js`: Integrasi notifikasi email transaksional via [[Resend]] (`resend`).
  - `api/convert-docx-to-pdf.js`: Konversi DOCX ke PDF.
  - `api/r2-storage.js`: Operasi backend serverless storage Cloudflare R2 (presigned URL generation & file upload).

---

## 2. Modul Utama (`src`)

| Modul / Direktori | Peran & Tanggung Jawab Utama |
|---|---|
| `src/App.jsx` | Controller root aplikasi, sinkronisasi state real-time Supabase, verifikasi sesi, guard rute berdasarkan Role-Based Access Control (RBAC). |
| `src/views/LoginPage.jsx` & `PendingApprovalView.jsx` | Alur autentikasi personel, registrasi anggota baru (status `pending`), validasi akun aktif, dan redirect approval. |
| `src/views/DashboardView.jsx` | Tampilan ringkasan metrik statistik perkara, perkara aktif, jumlah personel, dan dokumen mindik terkini. |
| `src/views/CasesView.jsx` | Manajemen daftar berkas perkara (Laporan Polisi / LP), pencarian, filter status, pembukaan modal detail, serta aksi cepat generate dokumen. |
| `src/views/DocGeneratorView.jsx` | Generator mindik dinamis: pemilihan template, pemetaan otomatis variabel perkara/tersangka, live preview, dan unduh berkas DOCX resmi. |
| `src/views/ArchivesView.jsx` | Manajemen arsip dokumen mindik yang telah dibuat, histori nomor surat, preview, dan cetak ulang. |
| `src/views/PersonnelView.jsx` | Manajemen data direktori penyidik & penyidik pembantu Satreskrim (Khusus `super_admin`). |
| `src/views/AdminTemplateStudio.jsx` | Studio manajemen master template DOCX, pemetaan placeholder variabel Polri, dan sinkronisasi bucket Supabase (Khusus `super_admin`). |
| `src/components/CaseDetail.jsx` | Dossier lengkap perkara: identitas pelapor, terlapor/multi-tersangka, susunan tim penyidik penangan, riwayat rujukan administrasi surat. |
| `src/components/UserManagementModal.jsx` | Panel persetujuan (approval) anggota baru dan mutasi hak akses/role (Khusus `super_admin`). |
| `src/components/OfficialDocPreview.jsx` | Komponen visualizer kop surat dinas resmi POLRI dan layout pratinjau dokumen mindik standar kepolisian. |
| `src/services/mindikGenerator.js` | Core business logic otomasi: konversi format tanggal/waktu Indonesia, fungsi terbilang angka/tahun, ekstraksi rujukan surat, dan inject variabel DOCX. |
| `src/services/emailService.js` | Layanan pengiriman notifikasi email non-blocking (asynchronous background) saat registrasi dan aktivasi akun. |
| `src/constants/mindikPresets.js` | Definisi preset tag variabel dokumen kepolisian (Lidik, Sprin Sidik, SPDP, Sita/Geledah, Penahanan/Pembantaran, Penghentian/SP3 & RJ, Berkas Perkara), tab kategori, dan judul resmi dokumen. |
| `src/constants/mindikChainRegistry.js` | Single Source of Truth kanonikalisasi kode template (`toCanonicalMindikCode`), pemetaan alias S-code/A-code, dan aturan prasyarat berjenjang KUHAP (`CHAIN_RULES`). |
| `src/utils/templateHelper.js` | Helper klasifikasi dokumen induk perkara (*parent case*) vs dokumen perorangan tersangka (*individual suspect*). |

---

## 3. Skema Data Penting (Database PostgreSQL Supabase)

### A. `public.profiles`
Menyimpan identitas akun pengguna dan status otorisasi:
- `id` (UUID, PK relasi ke `auth.users.id`)
- `nama`, `full_name`, `pangkat`, `rank`, `nrp`, `rank_nrp`, `jabatan`, `satker`, `unit`, `phone`
- `role`: `'super_admin'` | `'admin'` | `'anggota'` | `'penyidik'`
- `status`: `'pending'` | `'active'` | `'rejected'`

### B. `public.investigators`
Direktori personel penyidik aktif Satreskrim untuk penugasan tim:
- `id` (TEXT, PK), `nama`, `pangkat`, `nrp` (UNIQUE), `jabatan`, `role`, `phone`, `status` (`'active'` | `'standby'` | `'inactive'`)

### C. `public.cases`
Berkas perkara induk / Laporan Polisi (LP):
- `id` (TEXT, PK), `no_lp` (UNIQUE), `tindak_pidana`, `pasal_uu`, `pasal`, `locus`, `tempus`
- `pelapor_name`, `terlapor_name`, `sprin_val_date`, `sprin_loc`, `sprin_date`, `status` (`'active'` | `'completed'` | `'archived'`)
- `investigators` (JSONB): Daftar anggota tim penyidik beserta penanda penyidik penangan.
- `person` (JSONB): Snapshot data terlapor/tersangka awal.
- `references` (JSONB): Nomor-nomor surat rujukan dasar penyidikan (`no_spdp`, `no_sprin_gas`, `no_sprin_sidik`, dsb).
- Kolom sinkronisasi: `penyidik_penangan_index`, `penyidik_penangan_nama`, `penyidik_penangan_nrp`, dsb.

### D. `public.case_suspects`
Entitas multi-tersangka dalam satu perkara beserta rujukan administrasi perorangan:
- `id` (UUID, PK), `case_id` (FK ke `cases.id` ON DELETE CASCADE)
- Identitas: `nama`, `nik`, `jenis_kelamin`, `tempat_lahir`, `tgl_lahir`, `umur`, `agama`, `pekerjaan`, `kewarganegaraan`, `pendidikan`, `status_pernikahan`, `alamat`, `status` (`'terlapor'` | `'tersangka'`)
- Administrasi surat: `no_sp_tap_tsk`, `no_sprin_kap`, `no_sprin_han`, `no_panjang_han_kn`, `no_sprin_han_kn`, `no_tap_han_pn_1`, `no_sprin_han_pn_1`, `no_tap_han_pn_2`, `no_sprin_han_pn_2`.

### E. `public.document_templates` & Supabase Storage
- Tabel metadata template: `id`, `title`, `code` (UNIQUE), `category`, `file_path`, `file_url`, `dynamic_fields` (JSONB).
- Storage Bucket `docx-templates`: Wadah berkas template master `.docx`.

### F. Stored Procedure (RPC)
- `public.delete_user_completely(target_user_id UUID)`: Menghapus data akun secara terpadu di `auth.users`, `public.profiles`, dan `public.investigators`.

---

## 4. Alur Kerja Utama Aplikasi (Core Workflows)

```mermaid
graph TD
    subgraph "1. Auth & Onboarding"
        A[Registrasi Penyidik] --> B[Profil Tersimpan: Status Pending]
        B --> C[Email Notifikasi ke Super Admin]
        C --> D{Super Admin Review di UserManagement}
        D -- Approve --> E[Status Active + Notifikasi Email]
        D -- Reject --> F[Status Rejected]
        E --> G[Penyidik Login ke Dashboard]
    end

    subgraph "2. Manajemen Perkara (Cases)"
        G --> H[Registrasi LP Baru di NewCaseModal]
        H --> I[Input Data Perkara, Locus, Tempus, Pasal]
        I --> J[Tugaskan Tim Penyidik & Penyidik Penangan]
        J --> K[Dossier CaseDetail: Kelola Multi-Tersangka]
    end

    subgraph "3. Otomasi Dokumen Mindik"
        K --> L[Pilih Perkara & Target Tersangka]
        L --> M[Pilih Template Mindik: SPDP / Sprin Sidik / Sp.Kap / Sp.Han dll]
        M --> N[mindikGenerator: Auto-populate Data & Kalkulasi Tanggal]
        N --> O[Live Preview di OfficialDocPreview]
        O --> P[Generate & Unduh DOCX via Docxtemplater]
        P --> Q[Pencatatan Riwayat ke Arsip]
    end

    subgraph "4. Template Studio (Super Admin)"
        G --> R[Akses AdminTemplateStudio]
        R --> S[Upload Master File DOCX dengan Tag Variabel Polri]
        S --> T[Simpan File ke Bucket docx-templates & DB]
    end
```

---

## 5. Batasan & Ketentuan Pengembangan (Rules of Engagement)

Sesuai [[.agentrules]]:
1. **Fokus Ruang Lingkup**: Modifikasi hanya file yang diminta secara eksplisit.
2. **Folder Terlarang**: Jangan memindai atau membaca `node_modules`, `dist`, `.git`, atau berkas biner besar.
3. **Konteks Arsitektur**: Jadikan berkas `PROJECT_CONTEXT.md` ini sebagai rujukan utama sebelum melakukan perubahan arsitektur.
4. **Efisiensi Token**: Hindari menulis ulang file penuh jika hanya merubah sebagian baris; lakukan perbaikan langsung ke sasaran fungsi/komponen.
5. **Format Catatan**: Dokumentasi baru disimpan dalam folder `docs/` menggunakan format Markdown dan tautan Obsidian `[[wikilinks]]`.

---

## 6. Kategori Dokumen Mindik & Ekspansi Tag Otomasi (Tahap 1–5: 43 Dokumen & 163 Tag Baru)

### A. Kategori Tab Generator Mindik (`MINDIK_CATEGORY_TABS`)
- `LIDIK` (Penyelidikan)
- `SP_SIDIK` (SP Sidik & Penyidikan Lanjutan)
- `SPDP` (SPDP Dinamis Tersangka / Terlapor / Anonim / Korporasi / P-20)
- `TERSANGKA` (Penetapan, Pemberitahuan & Panggilan Tersangka)
- `SITA_GELEDAH` (Penyitaan & Penggeledahan `01`–`05`)
- `SAKSI_KORBAN` (Panggilan Saksi, Hak & Visum)
- `HAK` (Pemenuhan & Pemulihan Hak)
- `PENAHANAN` (Penangkapan, Pelepasan, Penahanan, Perpanjangan, Penangguhan/Pengalihan `06`–`13`, Pembantaran/Rawat Inap/Lanjutan/Kabur `14`–`22`, Pengeluaran Tahanan)
- `PENGHENTIAN` (Penghentian / SP3 & Keadilan Restoratif `23`–`34`)
- `BERKAS_PERKARA` (Sampul, Pengantar Tahap I, Tanda Terima, P-19, Tahap II)

### B. Rincian 43 Dokumen Baru & 163 Tag Terdaftar (`mindikGenerator.js`)
1. **Tahap 1 — Tugas Tangkap, Pelepasan, Pemberitahuan Keluarga & Sinkronisasi Penahanan (9 Dokumen, 30 Tag Awal):**
   - Dokumen: `10.1_SPRIN_TUGAS_PENANGKAPAN` (`S-6.2`), `10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA` (`S-6.12`/`S-6.13`), `10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA` (`S-6.14`), `10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA` (`S-6.8`), `13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA` (`S-7.5`), `14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA` (`S-7.4`), `14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA` (`S-8.4`), `14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA` (`S-8.8`), `14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA` (`S-8.12`).
   - Tag utama (`TAHAP_1_TAG_KEYS`, 30): Rujukan `NO_SPRIN_KAP`/`TGL_SPRIN_KAP`/`NO_SPRIN_LEPAS_KAP`/`TGL_SPRIN_LEPAS_KAP` (4), waktu BA pelepasan `*_LEPAS_KAP` (6), biodata 2 Saksi BA `*_SAKSI_1..2` (12), waktu & tempat BA Perpanjangan PU `*_HAN_PU` & `TEMPAT_HAN_PU` (7), dan `TEMPAT_AKHIR_HAN` (1), ditenagai helper `buildWaktuBATags`, `terbilangRupiah`, dan `getDokumenRef`.
2. **Tahap 2 — Kelompok Penggeledahan (5 Dokumen, 24 Tag):**
   - Dokumen: `01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN` (`S-6.6`/`S-6.7`), `02_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK` (`S-15`/`S-15.2`), `03_SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN` (`S-15.3`), `04_SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN` (`S-15.5`), `05_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN` (`S-15.7`/`S-15.2`).
   - Tag utama (`PENGGELEDAHAN_TAG_KEYS`, 24): Waktu BA Geledah `*_GELEDAH` (6), `LOKASI_GELEDAH` & `URAIAN_HASIL_GELEDAH` (2), rujukan `NO_SPRIN_GELEDAH`/`TGL_SPRIN_GELEDAH`/`TGL_BA_GELEDAH`/`NO_SURAT_IZIN_GELEDAH`/`TGL_SURAT_IZIN_GELEDAH`/`NO_TAP_IZIN_GELEDAH`/`TGL_TAP_IZIN_GELEDAH` (7), identitas penghuni `*_PENGHUNI_GELEDAH` (7), dan `JABATAN_SAKSI_1..2` (2).
3. **Tahap 3 — Penangguhan & Pengalihan Jenis Penahanan (8 Dokumen, 52 Tag):**
   - Dokumen: `06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN` (`S-9`), `07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN` (`S-9.1`), `08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN` (`S-9.2`/`S-9.3`), `09_SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA` (`S-9.4`), `10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN` (`S-9.5`/`S-9.6`), `11_SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA` (`S-9.7`), `12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN` (`S-10`/`S-10.1`), `13_SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA` (`S-10.2`).
   - Tag utama (`PENANGGUHAN_ALIH_TAG_KEYS`, 52): Jaminan/tanggungan nominal & terbilang rupiah (4), identitas penjamin (9), rujukan penangguhan/pencabutan & wajib lapor (9), waktu BA `TANGGUH_HAN` (6) & `CABUT_TANGGUH` (6), sisa masa tahanan `SISA_HARI_HAN`/`TGL_MULAI_HAN_LANJUTAN`/`TGL_AKHIR_HAN_LANJUTAN` (3), pengalihan jenis tahanan (9), dan waktu BA `ALIH_HAN` (6).
4. **Tahap 4 — Rawat Inap RS, Pembantaran, Penahanan Lanjutan & Melarikan Diri (9 Dokumen, 49 Tag):**
   - Dokumen: `14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS` (`S-12`), `15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN` (`S-12.1`/`S-12.2`), `16_SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA` (`S-12.3`), `17_SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP` (`S-12.4`), `18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN` (`S-12.5`/`S-12.6`), `19_SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA` (`S-12.7`), `20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN` (`S-13`/`S-13.1`), `21_SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA` (`S-13.2`), `22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI` (`S-7.1`).
   - Tag utama (`PEMBANTARAN_LANJUTAN_TAG_KEYS`, 49): Data medis & rawat inap RS (12), rujukan/uraian pembantaran & keluar tahanan (8), waktu BA `BANTAR_HAN` (6), waktu BA `CABUT_BANTAR` (6), penahanan lanjutan (4 + 3 tag shared Tahap 3), waktu BA `HAN_LANJUTAN` (6), dan waktu + kronologis tersangka melarikan diri `*_KABUR`/`KRONOLOGIS_MELARIKAN_DIRI` (7).
5. **Tahap 5 — Penghentian Penyidikan (SP3) & Keadilan Restoratif / RJ (12 Dokumen, 8 Tag Baru):**
   - Penghentian Umum & Pencabutan (`23`–`27`): `23_SPRIN_PENGHENTIAN_PENYIDIKAN` (`S-1.5`), `24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN` (`S-1.6`), `25_SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU` (`S-1.7`), `26_SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN` (`S-1.8`), `27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN` (`S-1.9`).
   - Penghentian Gelar Perkara Bersama PU — Pasal 62 ayat (2) & (3) KUHAP 2025 (`28`–`30`): `28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU` (`S-1.5`), `29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU` (`S-1.6`), `30_SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU` (`S-1.7`).
   - Penghentian Keadilan Restoratif / RJ — Perpol No. 8 Tahun 2021 (`31`–`34`): `31_SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF` (`A.15`), `32_SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ` (`A.15.1`), `33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF` (`A.16`), `34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ` (`A.16.1`).
   - Tag utama (`PENGHENTIAN_RJ_TAG_KEYS`, 8): `ALASAN_PENGHENTIAN_SIDIK` (10 alasan Pasal 24 KUHAP 2025 + manual), `TGL_GELAR_BERSAMA_PU` (fallback `TANGGAL_GELAR_PERKARA`), `NO_TAP_HENTI_LIDIK`, `TGL_TAP_HENTI_LIDIK`, serta 4 identitas pelapor S.Tap RJ (`JENIS_KELAMIN_PELAPOR`, `TTL_PELAPOR`, `PEKERJAAN_PELAPOR`, `ALAMAT_PELAPOR`), lengkap dengan sinkronisasi `NO_SP_HENTI_SIDIK`, `TGL_SP_HENTI_SIDIK`, `NO_TAP_HENTI_SIDIK`, `TGL_TAP_HENTI_SIDIK`, `NO_TAP_CABUT_HENTI_SIDIK`, `TGL_TAP_CABUT_HENTI_SIDIK`, `NO_PUTUSAN_PRAPID`, dan `TGL_PUTUSAN_PRAPID`.

---

## 7. Ekspansi Tahap 6–8 (33 Dokumen Baru) & Pohon Mindik Akordeon Progresif (Tahap 9)

### A. Arsitektur Modular & Helper Tahap 6–8 (`src/services/mindikStagesHelpers.js`, `src/components/mindik/*`)
1. **Tahap 6 — Helper Identitas 11-Butir & 11 Dokumen Tambahan (`AUDIT_TAHAP_6_DOCS_11`, `TAHAP_6_TAG_KEYS`: 123 tag):**
   - Helper `buildPerson11Tags(personObj, suffix)` untuk `KORBAN`, `SAKSI`, `PIHAK`, `PENGUASA` + `{NIK_SAKSI_1}` / `{NIK_SAKSI_2}` melalui panel `<PersonIdentity11Form />` dan `<Tahap6FormPanel />`.
   - 11 dokumen (`01`–`11`): `BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II` (`S-50.4`), `VER_LUKA` (`S-48`), `VER_PSIKIATRI` (`S-48`), `BA_CARI_SAKSI` (`S-5.16`), `SPRIN_BAWA_SAKSI_DAN_BA` (`S-5.2`/`S-5.3`), `SPRIN_BAWA_TSK_DAN_BA` (`S-5.7`/`S-5.8`), `SPRIN_BAWA_LEWAT_KAP` (`S-5.14`/`S-5.15`), `PEMBERITAHUAN_TAP_TSK` (`S-4.1`), `PEMBERITAHUAN_TAP_TSK_JPU` (`S-4.1`), `PENGIRIMAN_KEMBALI_SPDP_P20` (`S-2.2`), dan `SPRIN_BUNGKUS_SEGEL` (`S-16`/`S-16.1`).
2. **Tahap 7 — Klarifikasi, SP2HP, DPO & DPB (`AUDIT_TAHAP_7_DOCS_15`, `TAHAP_7_TAG_KEYS`: 88 tag):**
   - 15 dokumen (`01`–`15`) dengan panel `<Tahap7FormPanel />`: `SURAT_UNDANGAN_KLARIFIKASI` (`A.6`), `SP2HP_PENYELIDIKAN` (`S-51.1`), `SP2HP_PENYIDIKAN` (`S-51.1`), kelompok DPO (`04`–`09`, `S-23` s.d. `S-23.6`, Per-Suspect Locking), dan kelompok DPB (`10`–`15`, `S-24` s.d. `S-24.5`).
3. **Tahap 8 — 7 Berita Acara Pemenuhan & Pemulihan Hak (`AUDIT_TAHAP_8_DOCS_7`, `TAHAP_8_TAG_KEYS`: 10 tag):**
   - 7 dokumen `S-38.3` (`16`–`22`) dengan `<Tahap8FormPanel />`: `BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA` (`16`, per-suspect), Saksi (`17`), Korban (`18`), Penyandang Disabilitas (`19`), Perempuan (`20`), Orang Lanjut Usia (`21`), dan `BA_PEMULIHAN_HAK` (`22`, per-suspect), disertai pintasan 1-klik **"Salin Identitas Pihak"** pada `<PersonIdentity11Form />`.

### B. Pohon Mindik Akordeon Progresif & Efek Pijar Klik — Tahap 9 (`src/components/mindikTree/*`, `src/views/mindik/MindikTree.css`)
- **Pemetaan Penuh 6 Tahap KUHAP 2025 (`MINDIK_TREE_STAGES` di `mindikTreeConfig.js`):**
  1. `STAGE_1_LIDIK` — Tahap 1: Penyelidikan (`SPRIN_LIDIK`, `SPGAS_LIDIK`, `SURAT_UNDANGAN_KLARIFIKASI`, `SP2HP_PENYELIDIKAN` + `BRANCH_1_RJ_LIDIK`: `A.15.1 -> A.15`).
  2. `STAGE_2_SIDIK_TSK` — Tahap 2: Dasar Penyidikan & Penetapan Tersangka (`SPRIN_SIDIK`, `SPGAS_SIDIK`, `SPDP_*`, `SP2HP_PENYIDIKAN`, `TAP_TSK` + `BRANCH_2_TAP_TSK_HAK` [`PEMBERITAHUAN_TAP_TSK`, `PEMBERITAHUAN_TAP_TSK_JPU`, `BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA`] + `BRANCH_2_SIDIK_LANJUTAN` [`SPRIN_SIDIK_TAMBAHAN`, `SPGAS_SIDIK_TAMBAHAN`, `PENGIRIMAN_KEMBALI_SPDP_P20`, `SPRIN_SIDIK_LANJUTAN`, `SPGAS_SIDIK_LANJUTAN`]).
  3. `STAGE_3_PANGGIL_GELEDAH_SITA` — Tahap 3: Pemanggilan, Visum, Penggeledahan, Penyitaan, DPO/DPB & BA Hak (`8` Sub-Cabang: `BRANCH_3_PANGGILAN` + `BA_CARI_SAKSI`, `BRANCH_3_VISUM`, `BRANCH_3_GELEDAH_MENDESAK`, `BRANCH_3_GELEDAH_IZIN_PN`, `BRANCH_3_PENYITAAN`, `BRANCH_3_DPO` [`04`–`09`], `BRANCH_3_DPB` [`10`–`15`], `BRANCH_3_PEMENUHAN_PEMULIHAN_HAK` [`17`–`22`]).
  4. `STAGE_4_PENANGKAPAN` — Tahap 4: Penangkapan (`SPRIN_KAP_DAN_BA` + `BRANCH_4_TINDAK_LANJUT_KAP` + `BRANCH_4_PELEPASAN_KAP`).
  5. `STAGE_5_PENAHANAN` — Tahap 5: Penahanan (`SPRIN_HAN_DAN_BA` + sub-cabang pemberitahuan/perpanjangan `13.1`, `14.0`–`14.6`, penangguhan/pengalihan `06`–`13`, pembantaran/rawat inap/lanjutan/kabur `14`–`22`, dan pengeluaran tahanan `SPRIN_KELUAR_HAN`).
  6. `STAGE_6_PEMBERKASAN_PENGHENTIAN` — Tahap 6: Pemberkasan & Penghentian (`BRANCH_6_PELIMPAHAN`, `BRANCH_6_SP3_UMUM`, `BRANCH_6_SP3_GELAR_PU`, `BRANCH_6_RJ_SIDIK`), beserta fallback kategori terpisah untuk template kustom Studio.
- **Tata Letak & Isolasi CSS (`MindikTree.css`, `MindikTreePanel.jsx`):** Grid 2 kolom (`>=960px`: pohon akordeon eksklusif 2 tingkat di kiri + inspector sticky di kanan; `<960px`: bottom sheet `<dialog>`), switcher chip per-tersangka (`MindikSuspectSwitcher`), seluruh selector terisolasi di bawah prefix `.mtree-*` dengan palet gelap/crimson eksisting, status terminologi `"Dibuat"`/`"Buat"`, serta 4 efek pijar saat klik (`.mtree-pijar-open`, `.mtree-spark-clip` + `triggerMtreeClickSpark`, `.mtree-pijar-click`, `.mtree-pijar-done`).
