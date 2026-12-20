# WEBSITE_CONTEXT.md — Peta Arsitektur E-Mindik Satreskrim Polres Kolaka Timur

Dokumen referensi lengkap arsitektur repositori **`project-web-v1`** (**E-Mindik Satreskrim — Polres Kolaka Timur**) sesuai kondisi kode aktual di workspace. Lampirkan file ini pada sesi AI berikutnya agar konteks struktur, alur state, skema data, utilitas ekspor, batas ruang lingkup, dan aturan konvensi proyek langsung terbaca secara akurat.

---

## 1. Ringkasan Proyek & Tech Stack

- **Nama & Fungsi Aplikasi:** **E-Mindik Satreskrim — Polres Kolaka Timur** (`package.json` name: `project-web-v1`), sistem digital administrasi penyidikan Polri yang mencakup:
  - Pencatatan Pengaduan Masyarakat (Dumas) & bukti digital (loket SPKT terisolasi + mode Reskrim, termasuk Smart Scan OCR & unggah QR lewat HP via `/mobile-upload`).
  - Manajemen Berkas Perkara (Laporan Polisi Model A & Model B, multi-subjek Terlapor/Tersangka/Saksi/Korban, susunan Kasat & Tim Penyidik 1–5).
  - Generator Dokumen Mindik `.docx` berbasis template Word asli (alur KUHAP 2025 6 Tahap dengan Pohon Mindik akordeon, Per-Suspect Locking, & Arsip Dokumen).
  - Visualisasi **Timeline Penanganan Perkara** (jalur berbelok + ekspor PDF F4 Landscape) dan **Panduan Alur & Ambang Batas Penanganan Perkara (KUHAP 2025)** berpola Hibrida 2-Pintu (+ ekspor `.docx` F4 Portrait & PDF F4 Portrait).
- **Framework & Build Tool:**
  - Frontend: `react` (`^19.2.8`), `react-dom` (`^19.2.8`), `vite` (`^8.2.2`), `@vitejs/plugin-react` (`^6.1.0`).
  - Dev Server API Bridge: `vite.config.js` membungkus handler Vercel di `/api/*` sebagai middleware Connect lokal (`/api/convert-docx-to-pdf`, `/api/send-email`, `/api/r2-presign`, `/api/r2-storage`, `/api/ocr-scan`) sekaligus menyuntikkan variabel `.env` tanpa membocorkan kunci non-`VITE_` ke bundle klien (`envPrefix: ['VITE_']`).
  - Production Hosting / Routing: Konfigurasi `vercel.json` (SPA rewrite ke `/index.html` untuk semua rute non-`/api/*` + header `Content-Security-Policy`).
- **Styling & UI:**
  - Tema **01 // Midnight Crimson (Dark Tactical Crimson)** di `src/index.css` dan `src/App.css`.
  - `tailwindcss` (`^3.4.19`), `postcss` (`^8.5.29`), `autoprefixer` (`^10.6.1`), Vanilla CSS token (`:root`), dan stylesheet modular terisolasi per fitur (`CaseTimeline.css`, `CaseHandlingGuide.css`, `MindikDateTime.css`, `MindikTree.css`, `ExpandingSidebar.css`, `dumas.css`, `docx-preview.css`, `LoginPage.css`).
  - Ikon: `lucide-react` (`^1.42.0`).
- **Database, Autentikasi & Storage:**
  - **Database & Auth:** `@supabase/supabase-js` (`^2.116.0`) terhubung via `src/supabaseClient.js` (PostgreSQL + RLS + Supabase Auth + Realtime + RPC `delete_user_completely` dalam `supabase_schema.sql`). Bucket Supabase Storage: `'templates'` (master `.docx` & `temp-previews/` sementara) dan `'documents'`.
  - **Object Storage Bukti Digital:** Cloudflare R2 S3-compatible menggunakan `@aws-sdk/client-s3` (`^3.1133.0`) & `@aws-sdk/s3-request-presigner` (`^3.1133.0`) melalui pola Presigned PUT URL serverless (`/api/r2-presign`, `/api/r2-storage`, `src/lib/r2Client.js`).
  - **Cache & Fallback Luring:** `localStorage` & `sessionStorage` dengan utilitas sinkronisasi non-destruktif `src/services/localDataSyncService.js`.
- **Daftar Lengkap Dependensi (`package.json`):**
  - `dependencies`:
    - `@aws-sdk/client-s3`: `^3.1133.0` (klien S3 Cloudflare R2 di `/api/*`)
    - `@aws-sdk/s3-request-presigner`: `^3.1133.0` (pembuat presigned URL R2)
    - `@google/genai`: `^2.22.0` (paket Gemini GenAI)
    - `@supabase/supabase-js`: `^2.116.0` (klien database, auth, storage Supabase)
    - `docx-preview`: `^0.4.0` (fallback renderer pratinjau `.docx` lokal via `renderAsync`)
    - `docxtemplater`: `^3.69.3` (engine render placeholder & loop `{#...}` di `.docx`)
    - `file-saver`: `^2.0.5` (`saveAs` untuk unduh file `.docx`/PDF di browser)
    - `groq-sdk`: `^1.6.0` (OCR scan dokumen fisik di `api/ocr-scan.js`)
    - `lucide-react`: `^1.42.0` (ikon UI)
    - `mammoth`: `^1.12.2` (ekstraksi/utilitas dokumen Word)
    - `pdf-lib`: `^1.17.1` (penggabungan gambar bukti menjadi 1 PDF di `src/utils/evidenceDocHelper.js`)
    - `pizzip`: `^3.2.0` (baca/manipulasi/rakit arsip ZIP OOXML `.docx` di browser)
    - `qrcode.react`: `^4.2.0` (pembuat QR Code untuk sinkronisasi kamera HP -> browser)
    - `react`: `^19.2.8`
    - `react-dom`: `^19.2.8`
    - `react-router-dom`: `^7.18.3`
    - `resend`: `^6.28.0` (notifikasi email pendaftaran & persetujuan akun di `api/send-email.js`)
  - `devDependencies`:
    - `@types/react`: `^19.2.18`
    - `@types/react-dom`: `^19.2.4`
    - `@vitejs/plugin-react`: `^6.1.0`
    - `autoprefixer`: `^10.6.1`
    - `oxlint`: `^1.79.0`
    - `postcss`: `^8.5.29`
    - `tailwindcss`: `^3.4.19`
    - `vite`: `^8.2.2`

---

## 2. Pohon Struktur Folder & File

*(Mengabaikan `node_modules/`, `.git/`, `dist/`, `.vercel/`, `.obsidian/`, `.agent/`, dan file sementara.)*

```text
.
├── .agentrules
├── .cursorrules
├── .env
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── package-lock.json
├── postcss.config.cjs
├── PROJECT_CONTEXT.md
├── README.md
├── repomix-output.md
├── Supabase.md
├── supabase_schema.sql
├── tailwind.config.js
├── vercel.json
├── vite.config.js
├── api/
│   ├── _auth.js
│   ├── convert-docx-to-pdf.js
│   ├── ocr-scan.js
│   ├── r2-presign.js
│   ├── r2-storage.js
│   └── send-email.js
├── docs/
│   ├── integrasi-cloudflare-r2.md
│   └── integrasi-gemini-vision-ocr.md
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   ├── logo-satreskrim-koltim.png
│   └── logo.png
└── src/
    ├── App.css
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── supabaseClient.js
    ├── assets/
    │   ├── hero.png
    │   ├── LOGO TRIBRATA HITAM 2026.png
    │   ├── logo-satreskrim-koltim.png
    │   ├── logo.png
    │   ├── react.svg
    │   └── vite.svg
    ├── components/
    │   ├── AuthAlertModal.jsx
    │   ├── CaseCreateModal.jsx
    │   ├── CaseDetail.jsx
    │   ├── CaseDetailModal.jsx
    │   ├── CaseEditModal.jsx
    │   ├── CaseForm.jsx
    │   ├── DocPreviewModal.jsx
    │   ├── MindikGenerator.jsx
    │   ├── Navbar.jsx
    │   ├── NewCaseModal.jsx
    │   ├── OfficialDocPreview.jsx
    │   ├── TemplateStudio.jsx
    │   ├── UserManagementModal.jsx
    │   ├── cases/
    │   │   ├── CaseHandlingGuide.css
    │   │   ├── CaseHandlingGuideModal.jsx
    │   │   ├── CaseTimeline.css
    │   │   ├── CaseTimelineModal.jsx
    │   │   └── CaseTimelinePdfPreviewModal.jsx
    │   ├── command/
    │   │   ├── case-file-panel.tsx
    │   │   ├── command-bar.tsx
    │   │   ├── dashboard-shell.tsx
    │   │   ├── document-panel.tsx
    │   │   ├── hero-banner.tsx
    │   │   ├── hud.tsx
    │   │   ├── live-clock.tsx
    │   │   ├── sidebar.tsx
    │   │   └── telemetry-cards.tsx
    │   ├── common/
    │   │   └── ComponentErrorBoundary.jsx
    │   ├── dumas/
    │   │   ├── AddEvidenceModal.jsx
    │   │   ├── DaftarBuktiDigital.jsx
    │   │   ├── DumasDetailView.jsx
    │   │   ├── DumasErrorBoundary.jsx
    │   │   ├── DumasFormView.jsx
    │   │   ├── DumasListView.jsx
    │   │   ├── DumasModeSelectModal.jsx
    │   │   ├── EvidenceLightboxModal.jsx
    │   │   ├── EvidenceQrSyncModal.jsx
    │   │   ├── LiveMobileBridge.jsx
    │   │   ├── ModalHandoverSpkt.jsx
    │   │   ├── ModalQrUploadBukti.jsx
    │   │   ├── ModalSelectPamapta.jsx
    │   │   └── sections/
    │   │       ├── BuktiDigitalSection.jsx
    │   │       ├── PelaporSection.jsx
    │   │       ├── TerlaporSection.jsx
    │   │       └── UraianPerkaraSection.jsx
    │   ├── layout/
    │   │   ├── ExpandingSidebar.css
    │   │   └── ExpandingSidebar.jsx
    │   ├── mindik/
    │   │   ├── MindikDatePicker.jsx
    │   │   ├── MindikDateTime.css
    │   │   ├── MindikTimePicker.jsx
    │   │   ├── PersonIdentity11Form.jsx
    │   │   ├── RjSp3FormPanel.jsx
    │   │   ├── SpdpVarianFormPanel.jsx
    │   │   ├── Tahap6FormPanel.jsx
    │   │   ├── Tahap7FormPanel.jsx
    │   │   └── Tahap8FormPanel.jsx
    │   ├── mindikTree/
    │   │   ├── mindikTreeConfig.js
    │   │   └── MindikTreePanel.jsx
    │   ├── personnel/
    │   │   └── SpktPersonnelTab.jsx
    │   └── ui/ (direktori kosong)
    ├── constants/
    │   ├── crimeCategories.js
    │   ├── mindikChainRegistry.js
    │   └── mindikPresets.js
    ├── data/
    │   ├── mockCases.js
    │   ├── mockDocuments.js
    │   ├── mockPersonnel.js
    │   └── mockTemplates.js
    ├── hooks/ (direktori kosong)
    ├── lib/
    │   ├── geminiOcrService.js
    │   └── r2Client.js
    ├── services/
    │   ├── dumasService.js
    │   ├── emailService.js
    │   ├── localDataSyncService.js
    │   ├── mindikCoreUtils.js
    │   ├── mindikGenerator.js
    │   ├── mindikStagesHelpers.js
    │   └── r2Service.js
    ├── styles/
    │   ├── docx-preview.css
    │   └── dumas.css
    ├── utils/
    │   ├── caseHandlingGuideExport.js
    │   ├── caseHandlingGuideHelper.js
    │   ├── caseTimelineHelper.js
    │   ├── caseTimelinePdfGenerator.js
    │   ├── dumasEvidenceStore.js
    │   ├── dumasPrintGenerator.js
    │   ├── evidenceDocHelper.js
    │   ├── mindikGenerator.js
    │   ├── rbacHelper.js
    │   └── templateHelper.js
    └── views/
        ├── AdminTemplateStudio.jsx
        ├── ArchivesView.jsx
        ├── CasesView.jsx
        ├── DashboardView.jsx
        ├── DocGeneratorView.jsx
        ├── DumasView.jsx
        ├── LoginPage.css
        ├── LoginPage.jsx
        ├── MobileUploadView.jsx
        ├── PendingApprovalView.jsx
        ├── PersonnelView.jsx
        └── mindik/
            ├── MindikGeneratorView.jsx
            ├── mindikPrerequisites.js
            └── MindikTree.css
```

### Penjelasan File Inti

- **Root Konfigurasi & Skema:**
  - `index.html`: Dokumen HTML utama dengan judul `E-Mindik Satreskrim — Polres Kolaka Timur`, font `Inter` & `Orbitron`, dan mount point `#root`.
  - `package.json`: Definisi dependensi runtime/dev serta skrip `dev`, `build`, `lint`, `preview`.
  - `vite.config.js`: Konfigurasi Vite + React dan jembatan dev middleware untuk endpoint `/api/*`.
  - `vercel.json`: Aturan SPA rewrite (`/((?!api/).*)` -> `/index.html`) dan HTTP security header CSP.
  - `tailwind.config.js` & `postcss.config.cjs`: Palet ekstensi tema (`obsidian`, `crimson`, `cream`, `silver`), animasi HUD, dan setup PostCSS.
  - `.oxlintrc.json`: Konfigurasi linter (`oxlint`) dengan plugin `react` dan `oxc`.
  - `supabase_schema.sql`: Skema DDL tabel `profiles`, `investigators`, `cases`, `case_suspects`, `documents`, `document_templates`, `laporan_pengaduan`, kebijakan RLS, serta RPC `delete_user_completely`.
  - `PROJECT_CONTEXT.md` & `docs/*`: Dokumentasi arsitektur lama dan catatan integrasi R2 / OCR.

- **Serverless API (`api/`):**
  - `api/_auth.js`: Verifikasi JWT Bearer Supabase (`verifySupabaseAuth`, `requireSupabaseAuth`) untuk mengamankan endpoint `/api/*`.
  - `api/convert-docx-to-pdf.js`: Endpoint konversi buffer `.docx` ke PDF melalui layanan Gotenberg (`GOTENBERG_URL`) bila dikonfigurasi.
  - `api/ocr-scan.js`: Endpoint pemindaian OCR berkas fisik Dumas/LP menggunakan Groq Vision SDK (`groq-sdk`).
  - `api/r2-presign.js`: Endpoint pembuat Presigned PUT/GET/DELETE URL Cloudflare R2 (mengecualikan login hanya untuk folder upload QR `mobile-upload/`).
  - `api/r2-storage.js`: Endpoint operasi backend Cloudflare R2 (`upload`, `get-url`, `get-upload-url`).
  - `api/send-email.js`: Endpoint pengiriman email transaksional pendaftaran/aktivasi akun lewat Resend (`resend`).

- **Core Entry, Styling & Klien (`src/`):**
  - `src/main.jsx`: Entry point React 19 yang me-render `<App />` dengan `StrictMode` dan `src/index.css`.
  - `src/App.jsx`: Controller utama aplikasi: verifikasi sesi auth & role RBAC, sinkronisasi data Supabase & `localStorage`, penggabungan `allMergedCases`, navigasi tab, dan mounting seluruh modal global.
  - `src/supabaseClient.js`: Inisialisasi singleton `supabase` dan helper `getSupabaseAuthHeaders` untuk otorisasi `/api/*`.
  - `src/index.css` & `src/App.css`: Design token CSS global (`--bg-primary`, `--crimson`, kelas `.modal-backdrop`, `.btn`, `.badge`, `.tactical-table`, dsb.).

- **Views Utama (`src/views/`):**
  - `src/views/LoginPage.jsx` (+ `LoginPage.css`): Laman masuk dinas dan pendaftaran personel baru (memicu notifikasi email).
  - `src/views/PendingApprovalView.jsx`: Layar tunggu verifikasi untuk akun berstatus `pending` dengan listener Supabase Realtime.
  - `src/views/MobileUploadView.jsx`: Rute publik `/mobile-upload` untuk foto dokumen/bukti dari kamera HP via QR Code (kompresi, konversi PDF, unggah R2, atau kirim mode `purpose="ocr"`).
  - `src/views/DashboardView.jsx`: Dashboard metrik taktis perkara, penahanan, dokumen mindik, dan daftar cepat perkara/dokumen terbaru.
  - `src/views/DumasView.jsx`: Controller sub-view Pengaduan Masyarakat (`list` / `form` / `detail`), pemindaian OCR, penyerahan SPKT, dan handover menjadi Berkas Perkara.
  - `src/views/CasesView.jsx`: Tabel/daftar Berkas Perkara (LP Model A & B), pencarian, filter status, serta tombol `Detail`, `Edit`, `Timeline`, `Mindik`, dan `Hapus`.
  - `src/views/mindik/MindikGeneratorView.jsx`: Halaman **Generator Mindik** interaktif dengan Pohon Mindik Akordeon 6 Tahap, Per-Suspect Locking, form kondisional per dokumen, penomoran otomatis, pratinjau Office Viewer, serta simpan ke arsip.
  - `src/views/mindik/mindikPrerequisites.js`: Wrapper evaluasi prasyarat rantai formil KUHAP (`checkPrerequisite`, `MINDIK_CODES`) berbasis `mindikChainRegistry.js`.
  - `src/views/mindik/MindikTree.css`: Gaya CSS terisolasi (`.mtree-*`) untuk Pohon Mindik Akordeon Progresif dan efek pijar klik.
  - `src/views/DocGeneratorView.jsx`: View generator Mindik versi awal (disediakan pula re-export lewat `src/components/MindikGenerator.jsx`).
  - `src/views/ArchivesView.jsx`: Arsip Mindik hirarki 2 tingkat berbasis kartu LP induk + panel dokumen yatim (*re-link*) + tombol sinkronisasi lokal ke database.
  - `src/views/PersonnelView.jsx`: Direktori personel penyidik Reskrim dan sub-tab personel Piket SPKT/Pamapta (khusus `super_admin`).
  - `src/views/AdminTemplateStudio.jsx`: Studio pengunggahan dan pemetaan master template `.docx` + `dynamic_fields` ke bucket `'templates'` Supabase (khusus `super_admin`).

- **Komponen Modal & Perkara (`src/components/` & `src/components/cases/`):**
  - `src/components/CaseDetailModal.jsx`: Re-export bersih `CaseDetail` sebagai `default` dan named `CaseDetailModal`.
  - `src/components/CaseDetail.jsx`: Modal dossier detail perkara (Locus/Tempus, Pelapor, Korban, Manajemen Subjek Terlapor/Tersangka, Tim Penyidik 1–5, Riwayat Dokumen Mindik, serta trigger **Hibrida 2-Pintu** Panduan Alur KUHAP 2025).
  - `src/components/CaseCreateModal.jsx` (juga di-alias oleh `src/components/NewCaseModal.jsx` & `src/components/CaseForm.jsx`): Modal pendaftaran Berkas Perkara/LP baru beserta 4 kategori subjek dan tim penyidik 1–5.
  - `src/components/CaseEditModal.jsx`: Modal edit menyeluruh data LP, Kasat Reskrim, Penyidik Penangan, slot Penyidik 1–5, serta 4 kategori subjek hukum (13 field KUHAP).
  - `src/components/cases/CaseHandlingGuideModal.jsx`: Modal Hibrida 2-Pintu Panduan Alur & Ambang Batas Penanganan Perkara (`mode: 'prompt' | 'setup' | 'viewer'`), setup kilat, tabel editor/ceklis interaktif, deteksi bentrok urutan, tambah blok tersangka baru, dan tombol ekspor Word/PDF F4.
  - `src/components/cases/CaseHandlingGuide.css`: Gaya CSS terisolasi berprefix `.chg-*` untuk `CaseHandlingGuideModal`.
  - `src/components/cases/CaseTimelineModal.jsx`: Modal visualisasi **Timeline Penanganan Perkara** jalur berbelok beranimasi SVG dengan filter per-tersangka.
  - `src/components/cases/CaseTimelinePdfPreviewModal.jsx`: Modal pratinjau & pilihan tema (gelap/terang) sebelum cetak PDF Landscape F4 Timeline.
  - `src/components/cases/CaseTimeline.css`: Gaya CSS terisolasi berprefix `.ctl-*` untuk modal Timeline.
  - `src/components/OfficialDocPreview.jsx`: Renderer pratinjau dokumen Mindik resmi (unggah sementara ke `temp-previews/` bucket `templates` untuk Microsoft Office Online Viewer + auto-cleanup unmount + fallback lokal `docx-preview`).
  - `src/components/DocPreviewModal.jsx`: Modal pratinjau arsip dokumen yang menghidrasi metadata tersimpan + data tersangka dari `case_suspects` untuk dirender oleh `OfficialDocPreview`.
  - `src/components/UserManagementModal.jsx`: Modal persetujuan akun pengguna baru, mutasi role 4-tier (`super_admin`, `admin`, `anggota`, `spkt`), dan penghapusan akun (`super_admin`).
  - `src/components/AuthAlertModal.jsx`: Modal alert status autentikasi/registrasi bergaya Midnight Crimson.
  - `src/components/Navbar.jsx`: Bilah atas berisi pencarian global (disembunyikan pada role SPKT), jam taktis WITA real-time, identitas pengguna, dan aksi cepat `+ Perkara Baru` / `+ Mindik`.
  - `src/components/layout/ExpandingSidebar.jsx` (+ `ExpandingSidebar.css`): Navigasi sidebar kiri yang mengembang saat hover/focus/tap dengan pemfilteran menu ketat per role RBAC.
  - `src/components/common/ComponentErrorBoundary.jsx`: Error boundary pemulihan jika render komponen mengalami crash/storage korup.
  - `src/components/personnel/SpktPersonnelTab.jsx`: Sub-tab pengelolaan daftar perwira piket/Pamapta SPKT.
  - `src/components/MindikGenerator.jsx` & `src/components/TemplateStudio.jsx`: Wrapper re-export ke `DocGeneratorView` dan `AdminTemplateStudio`.

- **Komponen Sub-Modul Khusus (`command/`, `dumas/`, `mindik/`, `mindikTree/`):**
  - `src/components/command/*.tsx`: Komponen dashboard taktis (`hero-banner.tsx`, `telemetry-cards.tsx`, `case-file-panel.tsx`, `document-panel.tsx`, `hud.tsx` [menyediakan `HudCorners`, `TacticalButton`, `HudCard`, `PulseDot`, `cn`], serta `sidebar.tsx`, `command-bar.tsx`, `dashboard-shell.tsx`, `live-clock.tsx`).
  - `src/components/dumas/*`: UI lengkap Dumas (`DumasModeSelectModal.jsx`, `DumasListView.jsx`, `DumasFormView.jsx`, `DumasDetailView.jsx`, `DumasErrorBoundary.jsx`, `AddEvidenceModal.jsx`, `DaftarBuktiDigital.jsx`, `EvidenceLightboxModal.jsx`, `EvidenceQrSyncModal.jsx` [di-alias `LiveMobileBridge.jsx` & `ModalQrUploadBukti.jsx`], `ModalHandoverSpkt.jsx`, `ModalSelectPamapta.jsx`, dan section formulir `PelaporSection.jsx`, `TerlaporSection.jsx`, `UraianPerkaraSection.jsx`, `BuktiDigitalSection.jsx`).
  - `src/components/mindik/*`: Komponen input & panel kondisional Generator Mindik (`MindikDatePicker.jsx`, `MindikTimePicker.jsx`, `MindikDateTime.css`, `PersonIdentity11Form.jsx`, `SpdpVarianFormPanel.jsx`, `Tahap6FormPanel.jsx`, `Tahap7FormPanel.jsx`, `Tahap8FormPanel.jsx`, `RjSp3FormPanel.jsx`).
  - `src/components/mindikTree/mindikTreeConfig.js` & `MindikTreePanel.jsx`: Konfigurasi peta lengkap 6 Tahap KUHAP 2025 + UI Pohon Akordeon Progresif & Switcher Tersangka.

- **Constants, Data, Libs, Services & Utils:**
  - `src/constants/mindikChainRegistry.js`: *Single Source of Truth* kanonikalisasi kode template (`toCanonicalMindikCode`), `CANONICAL_CODE_ALIASES`, `CHAIN_RULES`, `PREREQUISITE_LABELS`, pencocokan dokumen-perkara (`isDocumentLinkedToCase`), dan normalisasi nomor LP (`normalizeLpNumber`, `isSameLpNumber`).
  - `src/constants/mindikPresets.js`: Daftar field preset tag variabel (`MINDIK_PRESETS`), judul resmi (`MINDIK_PRESET_TITLES`), tab kategori (`MINDIK_CATEGORY_TABS`), dan pemetaan kategori (`MINDIK_CODE_TO_CATEGORY`).
  - `src/constants/crimeCategories.js`: Klasifikasi jenis tindak pidana terkelompok untuk dropdown formulir perkara/Dumas.
  - `src/data/*`: Referensi data awal/statik (`mockCases.js`, `mockDocuments.js` [array kosong], `mockPersonnel.js`, `mockTemplates.js`).
  - `src/lib/geminiOcrService.js`: Pengompres gambar sisi klien + pemanggilan `/api/ocr-scan` dan normalisasi hasil JSON OCR ke field formulir Dumas.
  - `src/lib/r2Client.js` (+ wrapper `src/services/r2Service.js`): Upload presigned PUT, URL publik `r2.dev`, dan hapus file Cloudflare R2.
  - `src/services/mindikGenerator.js`: Core business logic payload & render `.docx` (`buildUniversalCaseContext`, `buildMindikPayload`, `buildDocxDataMap`, `generateDocxBlob`, `generateAndDownloadDocx`, XML post-processing).
  - `src/services/mindikCoreUtils.js`: Utilitas subjek KUHAP (`normalizeSubjectRecord`, `deduplicateSubjectRecords`, `populateSubjectPrefixVariables`, `buildEnrichedSuspectLoopEntry`), parser tanggal/hari/terbilang (`formatTanggalIndonesia`, `toIsoDateString`, `terbilangRupiah`, `calculateAgeFromDob`), dan resolver per-tersangka.
  - `src/services/mindikStagesHelpers.js`: Konfigurasi & resolver tag kondisional untuk grup Penggeledahan, Penangguhan/Pengalihan Han, Pembantaran/Lanjutan, SP3/RJ, Tahap 6, Tahap 7, Tahap 8, SPDP Varian, serta Paket 12 Dokumen RJ/SP3 (`resolveRjSp3BatchTagValues`, `buildPelapor10Tags`).
  - `src/services/dumasService.js`: Operasi CRUD `laporan_pengaduan`, normalisasi bukti digital, konversi Dumas ke Berkas Perkara (`convertDumasToCase`), serta handover SPKT (`submitHandoverSpktToReskrim`).
  - `src/services/localDataSyncService.js`: Sinkronisasi otomatis & manual dari cache `localStorage` ke tabel Supabase `cases` & `documents` secara *merge/upsert* non-destruktif.
  - `src/services/emailService.js`: Wrapper non-blocking memanggil `/api/send-email`.
  - `src/utils/mindikGenerator.js`: Re-export terpadu dari `src/services/mindikGenerator.js`.
  - `src/utils/caseHandlingGuideHelper.js`: Engine 3 skenario, generator blok pengembangan tersangka, kalkulator 4 ambang batas KUHAP 2025, validator urutan waktu, dan persistensi `references` + `localStorage`.
  - `src/utils/caseHandlingGuideExport.js`: Builder ekspor ganda Panduan Alur (`.docx` F4 via `PizZip` & cetak PDF F4).
  - `src/utils/caseTimelineHelper.js` & `src/utils/caseTimelinePdfGenerator.js`: Pengolah event riwayat Mindik & SLA Timeline Perkara + generator HTML PDF Landscape F4.
  - `src/utils/dumasPrintGenerator.js`: Generator HTML cetak Surat Laporan Pengaduan Dumas dan STTL (`printSuratPengaduan`, `printTandaTerimaDumas`).
  - `src/utils/dumasEvidenceStore.js`: Single store baca/tulis daftar bukti digital Dumas di `localStorage`.
  - `src/utils/evidenceDocHelper.js`: Kompresi gambar Canvas dan konversi multi-gambar ke 1 File PDF memakai `pdf-lib`.
  - `src/utils/rbacHelper.js`: Helper normalisasi role 4-tier (`normalizeUserRole`, `isSpktRole`, `getRoleLabel`, `getRoleBadgeStyle`).
  - `src/utils/templateHelper.js`: Penghapusan template storage & whitelist `INDIVIDUAL_TSK_DOCS` / `PARENT_CASE_DOCS`.

---

## 3. Arsitektur Routing / Navigasi / State Utama

1. **Entry Point & Rute Khusus Tanpa Login:**
   - `index.html` memuat `/src/main.jsx`, yang me-render `<App />` dengan `src/index.css`.
   - Di awal render `App.jsx`, pemeriksaan `window.location.pathname.startsWith('/mobile-upload')` langsung me-render `<MobileUploadView />` untuk sesi kamera HP QR tanpa memerlukan login.
2. **Alur Autentikasi & Verifikasi Akun (`App.jsx` & `LoginPage.jsx`):**
   - `isAuthChecking` mengecek sesi aktif via `supabase.auth.getSession()`, lalu memverifikasi baris `public.profiles`. Akun non-`super_admin` wajib memiliki `status === 'active'` (jika belum disetujui, sesi ditolak dan login/registrasi diarahkan sesuai status akun; `PendingApprovalView.jsx` juga mendukung Realtime approval).
   - 4 Tier Role (`src/utils/rbacHelper.js`): `'super_admin'`, `'admin'`, `'anggota'`, dan `'spkt'` (`isSpktRole`).
3. **Navigasi Tab Terproteksi (`App.jsx` & `ExpandingSidebar.jsx`):**
   - Navigasi internal memakai state `activeTab` (disimpan ke `sessionStorage` key `'emindik_active_tab'`), bukan React Router `<Routes>`:
     - `'dashboard'` -> `<DashboardView />`
     - `'dumas'` -> `<DumasView />`
     - `'cases'` -> `<CasesView />`
     - `'generator'` -> `<MindikGeneratorView />`
     - `'archives'` -> `<ArchivesView />`
     - `'personnel'` -> `<PersonnelView />` *(guard: hanya `userRole === 'super_admin'`)*
     - `'admin-templates'` -> `<AdminTemplateStudio />` *(guard: hanya `userRole === 'super_admin'`)*
   - **Isolasi Mutlak Role SPKT:** Saat `isSpktRole(userRole)` bernilai `true`, `App.jsx` mengosongkan state sensitif (`cases`, `personnel`, `documents`, `selectedCaseForDetail` = kosong/null), hanya mengambil data `dumasList`, mengunci `activeTab` ke `'dumas'`, serta menyembunyikan pencarian LP di `Navbar.jsx`.
4. **State Pusat & Merging Perkara (`App.jsx`):**
   - State inti di `App`: `cases`, `dumasList`, `personnel`, `documents`, plus modal state:
     - `selectedCaseForDetail` -> membuka `<CaseDetailModal />` (`CaseDetail.jsx`)
     - `caseForGenerator`, `templateForGenerator`, `suspectForGenerator` -> handover konteks ke `<MindikGeneratorView />`
     - `isNewCaseModalOpen` -> membuka `<NewCaseModal />` (`CaseCreateModal.jsx`)
     - `selectedDocForPreview` -> membuka `<DocPreviewModal />`
     - `isUserManagementOpen` -> membuka `<UserManagementModal />` (khusus `super_admin`)
   - **`allMergedCases` (`useMemo` di `App.jsx`):** Menggabungkan secara non-destruktif:
     1. Seluruh perkara di `public.cases` (termasuk LP Model A dan LP Model B) beserta cache `localStorage` (`CASES_LOCAL_STORAGE_KEY`).
     2. Record dari `dumasList` (`laporan_pengaduan`) yang nomornya berpola LP (`/^LP[\s/._:-]*(?:[AB]|\d)/i`) atau sudah memiliki dokumen terkait, dikonversi lewat `convertDumasToCase`.
     3. Kartu LP yang direkonstruksi otomatis dari arsip `documents` apabila induknya belum ada di `cases`.

---

## 4. Komponen & Fitur Berkas Perkara / Detail Perkara

### Daftar File Terkait
- Daftar Berkas: `src/views/CasesView.jsx`
- Wrapper & Modal Detail Perkara: `src/components/CaseDetailModal.jsx` -> `src/components/CaseDetail.jsx`
- Modal Tambah Perkara Baru: `src/components/NewCaseModal.jsx` -> `src/components/CaseCreateModal.jsx`
- Modal Edit Perkara Lengkap: `src/components/CaseEditModal.jsx`
- Fitur Timeline Perkara: `src/components/cases/CaseTimelineModal.jsx`, `src/components/cases/CaseTimelinePdfPreviewModal.jsx`, `src/components/cases/CaseTimeline.css`, `src/utils/caseTimelineHelper.js`, `src/utils/caseTimelinePdfGenerator.js`
- Fitur Panduan Alur & Ambang Batas KUHAP 2025 (Hibrida 2-Pintu): `src/components/cases/CaseHandlingGuideModal.jsx`, `src/components/cases/CaseHandlingGuide.css`, `src/utils/caseHandlingGuideHelper.js`, `src/utils/caseHandlingGuideExport.js`

### Kontrak Props & State Utama
- **`CasesView.jsx`:**
  - Props: `{ cases = [], documents = [], onSelectCase, onNewCase, onGenerateDocForCase, onDeleteCase, onUpdateCase, userRole = 'admin', personnel = [] }`
  - State internal: `searchTerm`, `statusFilter`, `caseToDelete`, `caseToEdit` (`CaseEditModal`), `caseForTimeline` (`CaseTimelineModal`), `isDeleting`. Menghitung jumlah dokumen terkait per perkara memakai `isDocumentLinkedToCase`.
- **`CaseDetailModal` (`CaseDetail.jsx`):**
  - Dipanggil dari `App.jsx` dengan props: `{ caseItem, personnel, onClose, onGenerateDocForCase, onUpdateCase, caseDocuments, fetchCaseDetail?, loadData? }`.
  - State internal: `suspects` (di-fetch dari `public.case_suspects` berdasarkan `caseItem.id` dengan fallback ke `caseItem.terlapor_list` dan `caseItem.person`), `isLoadingSuspects`, `isModalOpen` (tambah Terlapor), `isEditModalOpen` (`CaseEditModal`), `editingSuspect`, `formData`, `suspectForm`, `subjekTab` (`'all' | 'tersangka' | 'terlapor'`), `submittingSuspect`, `notice`.
  - State **Panduan Alur KUHAP 2025 (Hibrida 2-Pintu)** di `CaseDetail.jsx`:
    - `guideStatus` (`'active' | 'dismissed' | null`) & `guideData` (diinisialisasi via `readCaseHandlingGuideState(caseItem)`).
    - `guideModalMode` (`'prompt' | 'setup' | 'viewer' | null`), dikontrol 1 kali per pembukaan perkara menggunakan `promptedCaseIdRef`:
      - **Pintu 1:** Jika `guideStatus === null` saat perkara dibuka -> `setGuideModalMode('prompt')`. Klik `"Tidak, Tahapan Normal"` memanggil `handleDismissHandlingGuide()` (`status: 'dismissed'`) sehingga pop-up tidak muncul lagi saat dibuka ulang. Klik `"Ya, Buat Panduan Alur Cepat"` beralih ke `'setup'`.
      - **Pintu 2:** Header `CaseDetail.jsx` selalu menampilkan tombol permanen: `"Panduan Alur (X/Y Selesai)"` bila `'active'`, atau `"+ Panduan Alur Cepat"` bila `'dismissed'`/`null`.
- **`CaseHandlingGuideModal.jsx`:**
  - Props: `{ isOpen, mode ('prompt' | 'setup' | 'viewer'), caseItem, suspects, guideData, onClose, onDismissPrompt, onChangeMode, onSaveGuideData }`.
  - Engine helper (`caseHandlingGuideHelper.js`):
    - `GUIDE_SCENARIOS` (`SERAHAN_1_HARI`, `TERTANGKAP_TANGAN`, `TAMBAHAN_TERSANGKA`), `buildScenarioGuideData(...)`, `createExtraSuspectBlock(...)`.
    - `computeKuhapDeadlines(steps, guideData)` (hitung 4 kartu ambang batas: `1×24 jam Penangkapan`, `Tembusan Keluarga & S-4.1`, `Persetujuan Sita PN 5 Hari`, `SPDP 7 Hari & Akhir Han 20 Hari` inklusif `+19 hari`).
    - `validateGuideStepSequence(steps, scenario, extraBlocks)` (deteksi bentrok jam/urutan KUHAP).

### Struktur Objek `caseItem` & Kolom `references` (JSONB)
- **Properti Utama `caseItem` (tabel `public.cases`):**
  - Identitas perkara: `id`, `no_lp` / `nomor_lp`, `tanggal_lp`, `tindak_pidana`, `pasal_uu` / `dasar_pasal_uu` / `pasal`, `locus`, `tempus`, `sprin_val_date`, `sprin_loc`, `sprin_date`, `status` (`'active' | 'completed' | 'archived'`), `created_at`, `updated_at`.
  - Pihak & Subjek: `pelapor_name` / `nama_pelapor`, `terlapor_name` / `nama_terlapor`, `person` (snapshot JSONB), `terlapor_list` (JSONB array + sinkronisasi ke tabel relasi `case_suspects`), `saksi_list`, `tersangka_list`, `victims` / `pelapor_list`.
  - Pejabat & Penyidik: `kasat_nama`, `kasat_pangkat`, `kasat_nrp`, `penyidik_1..5_nama/pangkat/nrp/jabatan`, `penyidik_penangan_index`, `penyidik_penangan_nama`, `penyidik_penangan_pangkat`, `penyidik_penangan_nrp`, `penyidik_penangan_jabatan`, `investigators` (JSONB array).
  - Rujukan cepat: `no_sprin_sidik`, `no_spdp`, `no_p21_kn`.
- **Struktur `caseItem.references` (JSONB di `public.cases` — tanpa migrasi tabel baru):**
  - Rujukan administrasi perkara: `no_sprin_sidik`, `tgl_sprin_sidik`, `no_spdp`, `no_p21_kn`, `no_sp_tap_tsk`, `tgl_sp_tap_tsk`, `no_sprin_kap`, `no_sprin_han`, dsb.
  - Snapshot daftar subjek & penangan: `victims`, `pelapor_list`, `saksi_list`, `terlapor_list`, `tersangka_list`, `barang_bukti`, `dumas_id`, `penyidik_penangan_index`, `penyidik_penangan`.
  - Draf panel tahap Generator Mindik: misal `geledah`, `penangguhanAlih`, `pembantaranLanjutan`, `rjSp3Batch`, dll.
  - **Panduan Alur KUHAP 2025:**
    - `handling_guide_status`: `'active' | 'dismissed' | null`
    - `handling_guide_data`: `{ scenario, startDateIso, startTime, witnessCount, suspectName, steps: [...], extraBlocks: [...], updatedAt }`

### Alur Update & Fallback Penyimpanan Lokal
- `handleUpdateCase(updatedCase, options)` di `src/App.jsx` memperbarui state `cases` dan `selectedCaseForDetail`, memunculkan toast (kecuali `options.silent === true`), dan secara opsional menyinkronkan `references` ke `supabase.from('cases').update({ references }).eq('id', updatedCase.id)`.
- `persistCaseHandlingGuide(caseItem, { status, data }, onUpdateCase)` di `src/utils/caseHandlingGuideHelper.js` menggabungkan `handling_guide_status` & `handling_guide_data` ke `caseItem.references`, menulis cadangan ke `localStorage` (`emindik_handling_guide_${caseItem.id}`), memanggil `onUpdateCase(..., { silent: true, skipRemoteReferencesSync: true })`, dan meng-update `public.cases.references` ke server dengan error-handling senyap.
- Pembacaan via `readCaseHandlingGuideState(caseItem)` memprioritaskan `caseItem.references` dan otomatis fallback ke `localStorage` (`emindik_handling_guide_${caseItem.id}`).
- Cache perkara & dokumen umum juga memiliki cadangan `localStorage`: `'emindik_cases_records_v1'`, `'emindik_archive_documents'`, `'emindik_dumas_records_v1'`, dan `'emindik_dumas_evidence_single_store_v1'` (`localDataSyncService.js` & `dumasEvidenceStore.js`).

---

## 5. Utilitas Ekspor, Cetak & Dokumen

| Berkas Utilitas / Komponen | Format Output | Library & Pola Kerja |
|---|---|---|
| `src/services/mindikGenerator.js` (+ `src/utils/mindikGenerator.js`) | `.docx` resmi Kepolisian | Menggunakan **`PizZip`** + **`Docxtemplater`** + **`file-saver`** (`saveAs`). Mengambil master `.docx` dari Supabase Storage bucket `'templates'` (`fetchDocxArrayBuffer`), menyusun payload tag via `buildUniversalCaseContext` & `buildMindikPayload`, membersihkan slot penyidik kosong (`cleanEmptyInvestigatorSlotsInDocxXml`), merapatkan jarak `Kepada` -> `Untuk` (`tightenKepadaToUntukSpacingInXml`), lalu me-render via `new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true, nullGetter: () => '' })`. |
| `src/components/OfficialDocPreview.jsx` & `src/components/DocPreviewModal.jsx` | Pratinjau Live & Cetak Word | Memanggil `generateDocxBlob`, mengunggah salinan sementara ke Supabase Storage `templates/temp-previews/...` (auto-cleanup saat unmount) agar dapat dirender di **Microsoft Office Online Viewer**, dengan fallback lokal otomatis menggunakan **`docx-preview`** (`renderAsync`). Juga mengunduh langsung via `saveAs`. |
| `src/utils/caseHandlingGuideExport.js` | **`.docx` F4 Portrait** & **PDF F4 Portrait** | **1) `.docx` F4:** Merakit OOXML valid secara murni di browser menggunakan **`PizZip`** + **`file-saver`** (`buildCaseHandlingGuideDocxBlob`, `exportCaseHandlingGuideDocx`) — ukuran F4 Portrait (`12240 × 18720` twips), `<w:tblHeader/>`, `<w:cantSplit/>`, escape XML (`escapeXml`). **2) PDF F4:** `generateCaseHandlingGuidePdfHtml` + `exportCaseHandlingGuidePdf` dengan `@page { size: 8.5in 13in portrait; margin: 9mm 10mm; }`, membuka jendela cetak via `window.open` dengan fallback hidden `<iframe>`. |
| `src/utils/caseTimelinePdfGenerator.js` (+ `CaseTimelinePdfPreviewModal.jsx`) | **PDF F4 Landscape** | Menghasilkan halaman SVG jalur berbelok terpaginasi (`generateCaseTimelinePdfHtml`, `printCaseTimelinePdf`) dengan `@page { size: 13in 8.5in landscape; margin: 7mm 9mm; }`, mendukung tema gelap/terang & `window.open` + fallback hidden `<iframe>`. |
| `src/utils/dumasPrintGenerator.js` | Cetak Surat Pengaduan & STTL | `generateSuratPengaduanHtml` & `generateTandaTerimaDumasHtml` menggunakan pola `triggerPrint(htmlContent, docTitle)` (`window.open` + fallback hidden `<iframe>`). |
| `src/utils/evidenceDocHelper.js` | `.pdf` dari foto bukti | `compressImageClient` (HTML5 Canvas) + `convertImagesToSinglePdf` memakai **`pdf-lib`** (`PDFDocument.create()`). |
| `api/convert-docx-to-pdf.js` | `.pdf` server-side | Endpoint serverless opsional yang mem-forward `.docx` buffer ke microservice Gotenberg (`GOTENBERG_URL`); bila tidak disetel, melempar pesan agar memakai pratinjau `.docx` klien. |

---

## 6. Daftar File yang Sedang / Rencana Disentuh vs Dilarang Disentuh

### A. Ruang Lingkup Aman (Fitur Panduan Alur & Ambang Batas Penanganan Perkara — KUHAP 2025)
File-file ini merupakan satu-satunya target pengembangan/penyempurnaan untuk fitur Panduan Alur KUHAP 2025 pada Detail Berkas Perkara:
- `src/utils/caseHandlingGuideHelper.js` (engine 3 skenario, `createExtraSuspectBlock`, kalkulator 4 ambang batas KUHAP 2025, validator urutan waktu, `readCaseHandlingGuideState`, `persistCaseHandlingGuide`)
- `src/utils/caseHandlingGuideExport.js` (ekspor ganda `.docx` F4 via `PizZip` & PDF F4 Portrait)
- `src/components/cases/CaseHandlingGuideModal.jsx` (pop-up 1× Pintu 1, setup kilat, tabel ceklis/editor interaktif, peringatan bentrok, tombol ekspor)
- `src/components/cases/CaseHandlingGuide.css` (gaya CSS terisolasi `.chg-*`)
- `src/components/CaseDetail.jsx` (HANYA integrasi Pintu 1 pop-up 1× + Pintu 2 tombol header pada Detail Perkara)
- `src/App.jsx` (HANYA sinkronisasi asinkron ringan `references` pada `handleUpdateCase` tanpa menyentuh logika lain)

### B. Daftar File yang DILARANG Disentuh (Fitur Stabil & Terisolasi)
Jangan mengubah atau merusak modul-modul berikut kecuali diminta secara eksplisit:
- **Fitur Timeline Penanganan Perkara:** `src/components/cases/CaseTimelineModal.jsx`, `src/components/cases/CaseTimelinePdfPreviewModal.jsx`, `src/components/cases/CaseTimeline.css`, `src/utils/caseTimelineHelper.js`, `src/utils/caseTimelinePdfGenerator.js`.
- **Isolasi RBAC & Auth:** guard role `spkt` dan logika autentikasi di `src/App.jsx`, `src/utils/rbacHelper.js`, `src/views/LoginPage.jsx`, `src/views/PendingApprovalView.jsx`.
- **Pratinjau & Generator Mindik Eksisting:** `src/components/OfficialDocPreview.jsx` (Office Viewer + auto-cleanup `temp-previews/`), `src/components/DocPreviewModal.jsx`, `src/services/mindikGenerator.js`, `src/services/mindikCoreUtils.js`, `src/services/mindikStagesHelpers.js`, `src/constants/mindikPresets.js`, `src/constants/mindikChainRegistry.js`, `src/components/mindikTree/*`, `src/views/mindik/*`, serta form panel `src/components/mindik/*` (logika loop `{#TERSANGKA}`, `{#TERLAPOR}`, `{#BARANG_BUKTI}`, `IS_SINGLE_*`/`IS_MULTI_*`, Per-Suspect Locking, pembersihan slot penyidik kosong, dan pangkat singkat penandatangan).
- **Menu Lain & Skema Global:** `src/views/DashboardView.jsx`, `src/views/DumasView.jsx`, `src/views/CasesView.jsx`, `src/views/ArchivesView.jsx`, `src/views/PersonnelView.jsx`, `src/views/AdminTemplateStudio.jsx`, `src/views/MobileUploadView.jsx`, seluruh `src/components/dumas/*`, `src/index.css`, `src/App.css`, `supabase_schema.sql`, serta `/api/*`.

---

## 7. Aturan Konvensi Proyek & Perintah Validasi

- **Isolasi CSS & Tema Visual:**
  - Gunakan palet **Midnight Crimson / Dark Tactical Crimson**: latar `#07090d` / `#0b0e14`, permukaan `#11151d` / `#11161f`, aksen crimson `#ff2a2a` / `#ff3b3b`, rose `#fda4af`, emerald `#10b981`, amber `#f59e0b`, teks `#f8fafc` / `#cbd5e1` / `#94a3b8`.
  - Setiap modul baru wajib memakai stylesheet terpisah dengan prefix class eksklusif (contoh: `.chg-*` untuk Case Handling Guide, `.ctl-*` untuk Case Timeline, `.mtree-*` untuk Mindik Tree, `.mdtp-*` untuk Date/Time Picker).
  - JANGAN mengubah `src/index.css` atau `src/App.css`, dan jangan mengunci scroll dengan mengubah `overflow`/`position` pada `html` atau `body` (gunakan `overscroll-behavior: contain` di modal).
- **Komponen Input Tanggal & Jam Kustom:**
  - Semua input tanggal di form/modal baru **WAJIB** menggunakan `<MindikDatePicker />` (dan `<MindikTimePicker />` bila sesuai) dari `src/components/mindik/` — **JANGAN** memakai `<input type="date">` bawaan browser pada fitur baru.
- **Aturan Terminologi Mutlak:**
  - **0 kemunculan** kata `"Presisi"`, `"Roadmap"`, `"Supabase"`, maupun `"Sah"` / `"Disahkan"` / `"Sahkan"` (*case-insensitive*) pada teks antarmuka pengguna maupun file ekspor (`.docx`/PDF) untuk fitur baru. Gunakan `"Dibuat"`, `"Buat"`, `"Selesai"`, `"Timeline Penanganan Perkara"`, dsb.
- **Tanpa Migrasi Database & Tanpa Dependensi Baru:**
  - Simpan metadata tambahan perkara ke kolom JSONB `public.cases.references` + cadangan `localStorage`; gunakan `pizzip`, `file-saver`, `lucide-react`, dan paket yang sudah ada di `package.json`.
- **Perintah Validasi dari `package.json`:**
  - `npm run dev` (`vite`) — Menjalankan server pengembangan lokal lengkap dengan middleware `/api/*`.
  - `npm run lint` (`oxlint`) / `npx oxlint --quiet` — Pemeriksaan lint seluruh repositori (`0 errors` wajib sebelum selesai).
  - `npm run build` (`vite build`) — Build bundle produksi (`dist/`) untuk memastikan transformasi JSX/ESM/CSS bersih tanpa error (`exit 0`).
  - `npm run preview` (`vite preview`) — Pratinjau lokal hasil build produksi.
