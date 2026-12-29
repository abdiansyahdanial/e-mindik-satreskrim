import {
  MINDIK_PRESETS,
  MINDIK_PRESET_TITLES
} from '../../constants/mindikPresets.js';
import {
  toCanonicalMindikCode,
  resolveLatestArchiveDoc,
  isValidOfficialDocNumber,
  isNoNumberArchiveCode
} from '../../constants/mindikChainRegistry.js';
import {
  getIssuedDocumentForSuspect,
  isIndividualSuspectTemplate
} from '../../services/mindikGenerator.js';

/**
 * Helper global ringan untuk memicu efek pijar radial (.mtree-click-spark) tepat di koordinat klik.
 * Ditempatkan di mindikTreeConfig agar MindikTreePanel.jsx hanya mengekspor komponen React (Fast Refresh).
 */
export function triggerMtreeClickSpark(event) {
  if (!event || !event.currentTarget) return;
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const host = event.currentTarget;
  const clip = host.querySelector(':scope > .mtree-spark-clip') || host.querySelector('.mtree-spark-clip');
  if (!clip) return;

  const rect = host.getBoundingClientRect();
  const hasPointerCoords =
    typeof event.clientX === 'number' &&
    typeof event.clientY === 'number' &&
    (event.clientX !== 0 || event.clientY !== 0);

  const x = hasPointerCoords ? event.clientX - rect.left : rect.width / 2;
  const y = hasPointerCoords ? event.clientY - rect.top : rect.height / 2;

  const spark = document.createElement('span');
  spark.className = 'mtree-click-spark';
  spark.style.setProperty('--spark-x', `${Math.round(x)}px`);
  spark.style.setProperty('--spark-y', `${Math.round(y)}px`);
  clip.appendChild(spark);

  window.setTimeout(() => {
    if (spark.parentNode) {
      spark.parentNode.removeChild(spark);
    }
  }, 560);
}

/**
 * Konfigurasi Pohon Mindik Akordeon Progresif 6 Tahap (KUHAP 2025 / KUHP 2023).
 * Setiap node memetakan kode kanonik resmi dari MINDIK_PRESETS & Template Studio.
 * PENTING: Hanya menggunakan terminologi "Dibuat" / "Buat" (tanpa "Sah"/"Sahkan").
 */
export const MINDIK_TREE_STAGES = [
  {
    id: 'STAGE_1_LIDIK',
    stageNumber: 1,
    title: 'Tahap 1 — Penyelidikan',
    subtitle: 'Sprin Penyelidikan, Tugas Lidik & RJ Penyelidikan',
    scopeLabel: 'Level Perkara',
    perSuspect: false,
    requiredStageDocs: [],
    lockHint: 'Pilih Berkas Perkara (LP) aktif terlebih dahulu.',
    primaryBranchId: 'BRANCH_1_RJ_LIDIK',
    rootDocs: [
      {
        code: 'SPRIN_LIDIK',
        badge: 'A.5 / SP.Lidik',
        shortTitle: 'Surat Perintah Penyelidikan (SP.Lidik)',
        requiresDocs: [],
        unlockLabel: 'Dasar Penyelidikan'
      },
      {
        code: 'SPGAS_LIDIK',
        badge: 'A.5.2 / SP.Gas.Lidik',
        shortTitle: 'Surat Perintah Tugas Penyelidikan',
        requiresDocs: ['SPRIN_LIDIK'],
        unlockLabel: 'Buat SP.Lidik di atas terlebih dahulu'
      },
      {
        code: 'SURAT_UNDANGAN_KLARIFIKASI',
        badge: 'A.6',
        shortTitle: 'Surat Undangan Klarifikasi',
        requiresDocs: [],
        unlockLabel: 'Siap dibuat pada tahap Penyelidikan'
      },
      {
        code: 'SP2HP_PENYELIDIKAN',
        badge: 'S-51.1 Lidik',
        shortTitle: 'SP2HP Penyelidikan',
        requiresDocs: [],
        unlockLabel: 'Pemberitahuan perkembangan penyelidikan ke Pelapor'
      }
    ],
    branches: [
      {
        id: 'BRANCH_1_RJ_LIDIK',
        title: 'Penghentian Penyelidikan (Keadilan Restoratif / RJ)',
        subtitle: 'Mekanisme RJ tahap penyelidikan (Perpol 8/2021)',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_LIDIK'],
        unlockHint: 'Terbuka otomatis setelah SP.Lidik dibuat.',
        docs: [
          {
            code: 'SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ',
            badge: 'A.15.1',
            shortTitle: 'S.Tap Penghentian Penyelidikan RJ'
          },
          {
            code: 'SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF',
            badge: 'A.15',
            shortTitle: 'Sprin Penghentian Penyelidikan RJ'
          }
        ]
      }
    ]
  },
  {
    id: 'STAGE_2_SIDIK_TSK',
    stageNumber: 2,
    title: 'Tahap 2 — Dasar Penyidikan & Penetapan Tersangka',
    subtitle: 'SP.Sidik (S-1), SP.Gas (S-1.2), SPDP (S-2), SP2HP Sidik, & S.Tap Tersangka (S-4)',
    scopeLabel: 'Level Perkara',
    perSuspect: false,
    requiredStageDocs: [],
    lockHint: 'Pilih Berkas Perkara (LP) aktif.',
    primaryBranchId: 'BRANCH_2_TAP_TSK_HAK',
    rootDocs: [
      {
        code: 'SPRIN_SIDIK',
        badge: 'S-1',
        shortTitle: 'Surat Perintah Penyidikan (SP.Sidik)',
        requiresDocs: []
      },
      {
        code: 'SPGAS_SIDIK',
        badge: 'S-1.2',
        shortTitle: 'Surat Perintah Tugas Penyidikan',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'SPDP_TSK',
        badge: 'S-2',
        shortTitle: 'SPDP (Tersangka)',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'SPDP_TERLAPOR',
        badge: 'S-2.1',
        shortTitle: 'SPDP (Terlapor)',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'SPDP_TANPA_TERSANGKA',
        badge: 'S-2.1 Tanpa Tsk',
        shortTitle: 'SPDP (Tanpa Tersangka)',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'SPDP_KORPORASI',
        badge: 'S-2 Korporasi',
        shortTitle: 'SPDP (Korporasi)',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'SP2HP_PENYIDIKAN',
        badge: 'S-51.1 Sidik',
        shortTitle: 'SP2HP Penyidikan',
        requiresDocs: ['SPRIN_SIDIK']
      },
      {
        code: 'TAP_TSK',
        badge: 'S-4',
        shortTitle: 'S.Tap Penetapan Tersangka',
        requiresDocs: ['SPRIN_SIDIK'],
        perSuspect: true
      }
    ],
    branches: [
      {
        id: 'BRANCH_2_TAP_TSK_HAK',
        title: 'Pemberitahuan & Hak Penetapan Tersangka',
        subtitle: 'Pemberitahuan Tap Tsk ke Tersangka/PU (S-4.1) & BA Pembacaan Hak Tersangka (S-38.3)',
        isOptional: false,
        isPrimaryDescendant: true,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
        unlockHint: 'Terbuka otomatis setelah SP.Sidik (S-1) dan S.Tap Tersangka (S-4) dibuat.',
        docs: [
          {
            code: 'PEMBERITAHUAN_TAP_TSK',
            badge: 'S-4.1 (08 Tsk)',
            shortTitle: 'Pemberitahuan Penetapan Tersangka ke Tersangka',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          },
          {
            code: 'PEMBERITAHUAN_TAP_TSK_JPU',
            badge: 'S-4.1 (09 PU)',
            shortTitle: 'Pemberitahuan Penetapan Tersangka ke Penuntut Umum',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          },
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
            badge: 'S-38.3 (16 Tsk)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Tersangka',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_2_SIDIK_LANJUTAN',
        title: 'Penyidikan Tambahan, Lanjutan & SPDP P-20',
        subtitle: 'Sprin Tambahan (4/4.1), Kirim Kembali SPDP P-20 (10), Sidik Lanjutan (4.2/4.3) & >5 Penyidik',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK'],
        unlockHint: 'Terbuka otomatis setelah SP.Sidik (S-1) dibuat.',
        docs: [
          {
            code: 'SPRIN_SIDIK_TAMBAHAN',
            badge: 'S-1.3 (4)',
            shortTitle: 'Sprin Penyidikan Tambahan'
          },
          {
            code: 'SPGAS_SIDIK_TAMBAHAN',
            badge: 'S-1.4 (4.1)',
            shortTitle: 'SP.Gas Penyidikan Tambahan',
            requiresDocs: ['SPRIN_SIDIK_TAMBAHAN']
          },
          {
            code: 'PENGIRIMAN_KEMBALI_SPDP_P20',
            badge: 'S-2.2 (P-20)',
            shortTitle: 'Pengiriman Kembali SPDP (P-20)',
            requiresDocs: ['SPDP']
          },
          {
            code: 'SPRIN_SIDIK_LANJUTAN',
            badge: 'S-1.10 (4.2)',
            shortTitle: 'Sprin Penyidikan Lanjutan Pasca Prapid'
          },
          {
            code: 'SPGAS_SIDIK_LANJUTAN',
            badge: 'S-1.11 (4.3)',
            shortTitle: 'SP.Gas Penyidikan Lanjutan Pasca Prapid',
            requiresDocs: ['SPRIN_SIDIK_LANJUTAN']
          },
          {
            code: 'SPDP_LANJUTAN_TSK',
            badge: 'S-2.3 (Lanjutan Tsk)',
            shortTitle: 'SPDP Lanjutan (Pasca Praperadilan)',
            requiresDocs: ['SPRIN_SIDIK_LANJUTAN']
          },
          {
            code: 'SPDP_LANJUTAN_KORPORASI',
            badge: 'S-2.3 (Lanjutan Korp)',
            shortTitle: 'SPDP Lanjutan Korporasi (Pasca Praperadilan)',
            requiresDocs: ['SPRIN_SIDIK_LANJUTAN']
          },
          {
            code: 'SPRIN_SIDIK_MORE_5',
            badge: 'S-1 (>5)',
            shortTitle: 'Sprin Penyidikan (>5 Penyidik)'
          },
          {
            code: 'SPGAS_SIDIK_MORE_5',
            badge: 'S-1.2 (>5)',
            shortTitle: 'SP.Gas Penyidikan (>5 Penyidik)'
          }
        ]
      }
    ]
  },
  {
    id: 'STAGE_3_PANGGIL_GELEDAH_SITA',
    stageNumber: 3,
    title: 'Tahap 3 — Pemanggilan, Visum, Geledah, Sita, DPO/DPB & BA Hak',
    subtitle: 'Panggilan & Membawa, Visum, Geledah Mendesak/Izin PN, Sita/Segel BB, DPO, DPB & BA Hak',
    scopeLabel: 'Level Perkara',
    perSuspect: false,
    requiredStageDocs: ['SPRIN_SIDIK'],
    lockHint: 'Buat SP.Sidik (S-1) di Tahap 2 untuk membuka Tahap 3.',
    primaryBranchId: 'BRANCH_3_PANGGILAN',
    rootDocs: [],
    branches: [
      {
        id: 'BRANCH_3_PANGGILAN',
        title: 'Panggilan & Membawa Saksi/Tersangka',
        subtitle: 'Panggilan Saksi 1->2, Membawa/Pencarian Saksi, serta Panggilan & Membawa Tersangka',
        isPrimaryDescendant: true,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SPGL_SAKSI_1',
            badge: '5.1 Saksi',
            shortTitle: 'Surat Panggilan Saksi Ke-1',
            requiresDocs: ['SPRIN_SIDIK']
          },
          {
            code: 'SPGL_SAKSI_2',
            badge: '5.2 Saksi',
            shortTitle: 'Surat Panggilan Saksi Ke-2',
            requiresDocs: ['SPRIN_SIDIK', 'SPGL_SAKSI_1']
          },
          {
            code: 'SPRIN_BAWA_SAKSI_DAN_BA',
            badge: 'S-5.2 & S-5.3 (05)',
            shortTitle: 'Sprin & BA Membawa Saksi',
            requiresDocs: ['SPRIN_SIDIK', 'SPGL_SAKSI_1']
          },
          {
            code: 'BA_CARI_SAKSI',
            badge: 'S-5.16 (04)',
            shortTitle: 'Berita Acara Pencarian Saksi',
            requiresDocs: ['SPRIN_SIDIK', 'SPGL_SAKSI_1']
          },
          {
            code: 'SPGL_TSK_1',
            badge: '5.1 Tsk',
            shortTitle: 'Surat Panggilan Tersangka Ke-1',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          },
          {
            code: 'SPGL_TSK_2',
            badge: '5.2 Tsk',
            shortTitle: 'Surat Panggilan Tersangka Ke-2',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK', 'SPGL_TSK_1'],
            perSuspect: true
          },
          {
            code: 'SPRIN_BAWA_TSK_DAN_BA',
            badge: 'S-5.7 & S-5.8 (06)',
            shortTitle: 'Sprin & BA Membawa Tersangka',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK', 'SPGL_TSK_1'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_3_VISUM',
        title: 'Permintaan Visum Medis',
        subtitle: 'Surat Permintaan Visum et Repertum (02) & Visum et Psikiatrikum (03)',
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'VER_LUKA',
            badge: 'S-48 (02 VER)',
            shortTitle: 'Surat Permintaan Visum et Repertum'
          },
          {
            code: 'VER_PSIKIATRI',
            badge: 'S-48 (03 VEP)',
            shortTitle: 'Surat Permintaan Visum et Psikiatrikum'
          }
        ]
      },
      {
        id: 'BRANCH_3_GELEDAH_MENDESAK',
        title: 'Penggeledahan Rumah Mendesak',
        subtitle: 'Sprin & BA Geledah Rumah Mendesak (02) -> Permintaan Persetujuan KPN (03)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
            badge: 'S-15 / S-15.2 (02)',
            shortTitle: 'Sprin & BA Penggeledahan Rumah Mendesak'
          },
          {
            code: 'SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN',
            badge: 'S-15.3 (03)',
            shortTitle: 'Permintaan Persetujuan Penggeledahan ke KPN',
            requiresDocs: ['SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK']
          }
        ]
      },
      {
        id: 'BRANCH_3_GELEDAH_IZIN_PN',
        title: 'Penggeledahan Rumah Izin PN',
        subtitle: 'Permintaan Izin KPN (04) -> Sprin & BA Geledah Rumah Setelah Izin PN (05)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN',
            badge: 'S-15.5 (04)',
            shortTitle: 'Permintaan Izin Penggeledahan ke KPN'
          },
          {
            code: 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN',
            badge: 'S-15.7 / S-15.2 (05)',
            shortTitle: 'Sprin & BA Geledah Rumah Setelah Izin PN',
            requiresDocs: ['SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN']
          }
        ]
      },
      {
        id: 'BRANCH_3_PENYITAAN',
        title: 'Penyitaan & Bungkus/Segel Barang Bukti',
        subtitle: 'Sprin Penyitaan Umum (6), BA Penyitaan (S-17.2), STP (S-17.1), Persetujuan KPN 5 Hari (S-17.3), Bungkus/Segel & Titip Rawat BB',
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SPRIN_SITA_UMUM',
            badge: 'SP.Sita (6)',
            shortTitle: 'Surat Perintah Penyitaan Umum'
          },
          {
            code: 'BA_PENYITAAN',
            badge: 'S-17.2 (BA Sita)',
            shortTitle: 'Berita Acara Penyitaan (Multi-BA)',
            requiresDocs: ['SPRIN_SITA_UMUM']
          },
          {
            code: 'SURAT_TANDA_PENERIMAAN',
            badge: 'S-17.1 (STP)',
            shortTitle: 'Surat Tanda Penerimaan Barang Bukti',
            requiresDocs: ['BA_PENYITAAN']
          },
          {
            code: 'PERMOHONAN_PERSETUJUAN_SITA',
            badge: 'S-17.3 (KPN 5 Hari)',
            shortTitle: 'Permohonan Persetujuan Penyitaan ke KPN',
            requiresDocs: ['SPRIN_SITA_UMUM', 'BA_PENYITAAN']
          },
          {
            code: 'SPRIN_BUNGKUS_SEGEL',
            badge: 'S-17.7 & S-17.8 (11)',
            shortTitle: 'Sprin & BA Pembungkusan & Penyegelan BB',
            requiresDocs: ['SPRIN_SITA_UMUM']
          },
          {
            code: 'IZIN_SITA_PN',
            badge: 'Izin PN',
            shortTitle: 'Permohonan Izin Sita ke Pengadilan Negeri'
          },
          {
            code: 'MOHON_TITIP_RAWAT_BB',
            badge: 'Mohon Titip',
            shortTitle: 'Permohonan Penitipan / Perawatan BB'
          },
          {
            code: 'SPRIN_TITIP_RAWAT_BB',
            badge: 'SP.Titip BB',
            shortTitle: 'Sprin Penitipan Rawat Barang Bukti'
          }
        ]
      },
      {
        id: 'BRANCH_3_DPO',
        title: 'Daftar Pencarian Orang (DPO)',
        subtitle: 'Penerbitan DPO (04), Bantuan Satker Lain (05), BA Pencarian/Serah Diri (06/07) & Pencabutan (08/09)',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
        unlockHint: 'Memerlukan SP.Sidik (S-1) dan S.Tap Tersangka (S-4).',
        docs: [
          {
            code: 'DAFTAR_PENCARIAN_ORANG_DPO',
            badge: 'S-23 (04 DPO)',
            shortTitle: 'Daftar Pencarian Orang (DPO)',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          },
          {
            code: 'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
            badge: 'S-23.1 (05)',
            shortTitle: 'Surat Bantuan Pencarian DPO ke Satker Lain',
            requiresDocs: ['DAFTAR_PENCARIAN_ORANG_DPO'],
            perSuspect: true
          },
          {
            code: 'BERITA_ACARA_PENCARIAN_ORANG_DPO',
            badge: 'S-23.2 (06)',
            shortTitle: 'BA Pencarian Orang (DPO)',
            requiresDocs: ['DAFTAR_PENCARIAN_ORANG_DPO'],
            perSuspect: true
          },
          {
            code: 'BERITA_ACARA_PENYERAHAN_DIRI_DPO',
            badge: 'S-23.3 (07)',
            shortTitle: 'BA Penyerahan Diri (DPO)',
            requiresDocs: ['DAFTAR_PENCARIAN_ORANG_DPO'],
            perSuspect: true
          },
          {
            code: 'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
            badge: 'S-23.5 (08)',
            shortTitle: 'Pencabutan Daftar Pencarian Orang (DPO)',
            requiresDocs: ['DAFTAR_PENCARIAN_ORANG_DPO'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
            badge: 'S-23.6 (09)',
            shortTitle: 'Pemberitahuan Pencabutan DPO ke Satker Lain',
            requiresDocs: ['PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_3_DPB',
        title: 'Daftar Pencarian Barang (DPB)',
        subtitle: 'Penerbitan DPB (10), Bantuan Satker Lain (11), BA Pencarian/Penyerahan (12/13) & Pencabutan (14/15)',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        unlockHint: 'Terbuka otomatis setelah SP.Sidik dibuat.',
        docs: [
          {
            code: 'DAFTAR_PENCARIAN_BARANG_DPB',
            badge: 'S-24 (10 DPB)',
            shortTitle: 'Daftar Pencarian Barang (DPB)'
          },
          {
            code: 'SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN',
            badge: 'S-24.1 (11)',
            shortTitle: 'Bantuan Pencarian DPB ke Satker Lain',
            requiresDocs: ['DAFTAR_PENCARIAN_BARANG_DPB']
          },
          {
            code: 'BERITA_ACARA_PENCARIAN_BARANG_DPB',
            badge: 'S-24.2 (12)',
            shortTitle: 'BA Pencarian Barang (DPB)',
            requiresDocs: ['DAFTAR_PENCARIAN_BARANG_DPB']
          },
          {
            code: 'BERITA_ACARA_PENYERAHAN_BARANG_DPB',
            badge: 'S-24.3 (13)',
            shortTitle: 'BA Penyerahan Barang DPB',
            requiresDocs: ['DAFTAR_PENCARIAN_BARANG_DPB']
          },
          {
            code: 'PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB',
            badge: 'S-24.4 (14)',
            shortTitle: 'Pencabutan Daftar Pencarian Barang (DPB)',
            requiresDocs: ['DAFTAR_PENCARIAN_BARANG_DPB']
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN',
            badge: 'S-24.5 (15)',
            shortTitle: 'Pemberitahuan Pencabutan DPB ke Satker Lain',
            requiresDocs: ['PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB']
          }
        ]
      },
      {
        id: 'BRANCH_3_PEMENUHAN_PEMULIHAN_HAK',
        title: 'BA Pemenuhan & Pemulihan Hak (S-38.3 — KUHAP 2025)',
        subtitle: 'BA Hak Saksi, Korban, Disabilitas, Perempuan, Lansia, & BA Pemulihan Hak Pasca Praperadilan',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK'],
        unlockHint: 'Terbuka otomatis setelah SP.Sidik dibuat.',
        docs: [
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
            badge: 'S-38.3 (17 Saksi)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Saksi'
          },
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN',
            badge: 'S-38.3 (18 Korban)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Korban'
          },
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS',
            badge: 'S-38.3 (19 Disabilitas)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Penyandang Disabilitas'
          },
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN',
            badge: 'S-38.3 (20 Perempuan)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Perempuan'
          },
          {
            code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA',
            badge: 'S-38.3 (21 Lansia)',
            shortTitle: 'BA Pemberitahuan & Pembacaan Hak Orang Lanjut Usia'
          },
          {
            code: 'BA_PEMULIHAN_HAK',
            badge: 'S-38.3 (22 Pulih)',
            shortTitle: 'Berita Acara Pemulihan Hak (Pasca Praperadilan)',
            requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
            perSuspect: true
          },
          {
            code: 'HAK_SAKSI',
            badge: 'BA Hak Saksi (Lama)',
            shortTitle: 'BA Pemberitahuan Hak Saksi (Format Awal)'
          },
          {
            code: 'HAK_KORBAN',
            badge: 'BA Hak Korban (Lama)',
            shortTitle: 'BA Pemberitahuan Hak Korban (Format Awal)'
          },
          {
            code: 'HAK_PEREMPUAN',
            badge: 'BA Hak Perempuan (Lama)',
            shortTitle: 'BA Pemberitahuan Hak Perempuan (Format Awal)'
          }
        ]
      }
    ]
  },
  {
    id: 'STAGE_4_PENANGKAPAN',
    stageNumber: 4,
    title: 'Tahap 4 — Penangkapan & Turunannya',
    subtitle: 'Sprin & BA Tangkap (10), Geledah Badan (01), Pemberitahuan Keluarga (10.4) & Pelepasan (10.2/10.3)',
    scopeLabel: 'Per Tersangka',
    perSuspect: true,
    requiredStageDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
    lockHint: 'Buat SP.Sidik (S-1) dan S.Tap Tersangka (S-4) terlebih dahulu.',
    primaryBranchId: 'BRANCH_4_TINDAK_LANJUT_KAP',
    rootDocs: [
      {
        code: 'SPRIN_KAP_DAN_BA',
        badge: 'S-6 / S-6.3 (10)',
        shortTitle: 'Surat Perintah Penangkapan & BA Penangkapan',
        requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
        perSuspect: true
      }
    ],
    branches: [
      {
        id: 'BRANCH_4_TINDAK_LANJUT_KAP',
        title: 'Tindak Lanjut Penangkapan',
        subtitle: 'Pemberitahuan keluarga (10.4), Geledah badan (01), Sprin Tugas (10.1), & Membawa lewat waktu (07)',
        isPrimaryDescendant: true,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_KAP_DAN_BA'],
        unlockHint: 'Otomatis terbuka setelah SP.Kap & BA (10) dibuat.',
        docs: [
          {
            code: 'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
            badge: 'S-6.8 (10.4)',
            shortTitle: 'Pemberitahuan Penangkapan ke Keluarga',
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
            badge: 'S-6.6 & S-6.7 (01)',
            shortTitle: 'Sprin & BA Penggeledahan Badan/Pakaian',
            perSuspect: true
          },
          {
            code: 'SPGAS_KAP',
            badge: 'S-6.2 (10.1)',
            shortTitle: 'Surat Perintah Tugas Penangkapan',
            perSuspect: true
          },
          {
            code: 'SPRIN_BAWA_LEWAT_KAP',
            badge: 'S-5.14 & S-5.15 (07)',
            shortTitle: 'Sprin & BA Membawa Tsk Lewat Waktu Penangkapan',
            perSuspect: true
          },
          {
            code: 'BA_HAK_TSK',
            badge: 'BA Hak Tsk (Lama)',
            shortTitle: 'BA Pemberitahuan Hak Tersangka (Format Awal)',
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_4_PELEPASAN_KAP',
        title: 'Pelepasan Penangkapan',
        subtitle: 'Sprin & BA Pelepasan (10.2) -> Pemberitahuan Pelepasan ke Keluarga (10.3)',
        isOptional: true,
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_KAP_DAN_BA'],
        unlockHint: 'Terbuka setelah SP.Kap & BA (10) dibuat.',
        docs: [
          {
            code: 'SPRIN_LEPAS_KAP_DAN_BA',
            badge: 'S-6.12 & S-6.13 (10.2)',
            shortTitle: 'Sprin & BA Pelepasan Penangkapan',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
            badge: 'S-6.14 (10.3)',
            shortTitle: 'Pemberitahuan Pelepasan Penangkapan ke Keluarga',
            requiresDocs: ['SPRIN_LEPAS_KAP_DAN_BA'],
            perSuspect: true
          }
        ]
      }
    ]
  },
  {
    id: 'STAGE_5_PENAHANAN',
    stageNumber: 5,
    title: 'Tahap 5 — Penahanan',
    subtitle: 'Penahanan, Perpanjangan Berjenjang PU/PN, Penangguhan, Pembantaran & Pengeluaran',
    scopeLabel: 'Per Tersangka',
    perSuspect: true,
    requiredStageDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
    lockHint: 'Buat SP.Sidik dan S.Tap Tersangka terlebih dahulu.',
    primaryBranchId: 'BRANCH_5_PEMBERITAHUAN_HAN',
    rootDocs: [
      {
        code: 'SPRIN_HAN_DAN_BA',
        badge: 'S-7 / BA.Han',
        shortTitle: 'Surat Perintah Penahanan & BA Penahanan (20 Hari)',
        requiresDocs: ['SPRIN_SIDIK', 'TAP_TSK'],
        perSuspect: true
      }
    ],
    branches: [
      {
        id: 'BRANCH_5_PEMBERITAHUAN_HAN',
        title: 'Pemberitahuan Penahanan ke Keluarga',
        subtitle: 'Surat resmi pemberitahuan penahanan & penangkapan/penahanan',
        isPrimaryDescendant: true,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_HAN_DAN_BA'],
        unlockHint: 'Otomatis terbuka setelah SP.Han & BA dibuat.',
        docs: [
          {
            code: 'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
            badge: 'S-7.4',
            shortTitle: 'Pemberitahuan Penahanan ke Keluarga',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
            badge: 'S-7.5 (13.1)',
            shortTitle: 'Pemberitahuan Penangkapan & Penahanan ke Keluarga',
            requiresDocs: ['SPRIN_KAP_DAN_BA', 'SPRIN_HAN_DAN_BA'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_5_PERPANJANGAN_HAN',
        title: 'Rantai Perpanjangan Penahanan (Berjenjang)',
        subtitle: 'Alur progresif: PU 40 Hari -> KPN I 30 Hari -> KPN II 30 Hari',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_HAN_DAN_BA'],
        unlockHint: 'Terbuka setelah SP.Han & BA dibuat.',
        docs: [
          {
            code: 'MINTA_PANJANG_HAN_40_KN',
            badge: 'PU 40 Hr (Mohon)',
            shortTitle: 'Permohonan Perpanjangan Penahanan 40 Hari ke PU',
            requiresDocs: ['SPRIN_HAN_DAN_BA'],
            perSuspect: true
          },
          {
            code: 'SPRIN_PANJANG_HAN_40_KN_DAN_BA',
            badge: 'PU 40 Hr (Sprin/BA)',
            shortTitle: 'Sprin & BA Perpanjangan Han 40 Hari (PU)',
            requiresDocs: ['MINTA_PANJANG_HAN_40_KN'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
            badge: 'S-8.4',
            shortTitle: 'Pemberitahuan Perpanjangan Han PU ke Keluarga',
            requiresDocs: ['SPRIN_PANJANG_HAN_40_KN_DAN_BA'],
            perSuspect: true
          },
          {
            code: 'MINTA_PANJANG_HAN_30_KPN1',
            badge: 'PN 1 (Mohon)',
            shortTitle: 'Permohonan Perpanjangan Han 30 Hari KPN Ke-1',
            requiresDocs: ['SPRIN_PANJANG_HAN_40_KN_DAN_BA'],
            perSuspect: true
          },
          {
            code: 'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA',
            badge: 'PN 1 (Sprin/BA)',
            shortTitle: 'Sprin & BA Perpanjangan Han 30 Hari (KPN 1)',
            requiresDocs: ['MINTA_PANJANG_HAN_30_KPN1'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
            badge: 'S-8.8',
            shortTitle: 'Pemberitahuan Perpanjangan Han PN 1 ke Keluarga',
            requiresDocs: ['SPRIN_PANJANG_HAN_30_KPN1_DAN_BA'],
            perSuspect: true
          },
          {
            code: 'MINTA_PANJANG_HAN_30_KPN2',
            badge: 'PN 2 (Mohon)',
            shortTitle: 'Permohonan Perpanjangan Han 30 Hari KPN Ke-2',
            requiresDocs: ['SPRIN_PANJANG_HAN_30_KPN1_DAN_BA'],
            perSuspect: true
          },
          {
            code: 'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA',
            badge: 'PN 2 (Sprin/BA)',
            shortTitle: 'Sprin & BA Perpanjangan Han 30 Hari (KPN 2)',
            requiresDocs: ['MINTA_PANJANG_HAN_30_KPN2'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
            badge: 'S-8.12',
            shortTitle: 'Pemberitahuan Perpanjangan Han PN 2 ke Keluarga',
            requiresDocs: ['SPRIN_PANJANG_HAN_30_KPN2_DAN_BA'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_5_PENANGGUHAN_ALIH',
        title: 'Penangguhan & Pengalihan Jenis Penahanan',
        subtitle: 'Jaminan/Tanggungan (S-9), Penangguhan, Pencabutan, & Pengalihan Jenis (S-10)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_HAN_DAN_BA'],
        unlockHint: 'Terbuka setelah SP.Han & BA dibuat.',
        docs: [
          {
            code: 'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
            badge: 'S-9',
            shortTitle: 'Ketetapan Uang Jaminan Penangguhan',
            perSuspect: true
          },
          {
            code: 'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
            badge: 'S-9.1',
            shortTitle: 'Ketetapan Uang Tanggungan Penangguhan',
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
            badge: 'S-9.2 & S-9.3',
            shortTitle: 'Sprin & BA Penangguhan Penahanan',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
            badge: 'S-9.4',
            shortTitle: 'Pemberitahuan Penangguhan Han ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
            badge: 'S-9.5 & S-9.6',
            shortTitle: 'Sprin & BA Pencabutan Penangguhan Han',
            requiresDocs: ['SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
            badge: 'S-9.7',
            shortTitle: 'Pemberitahuan Pencabutan Penangguhan ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
            badge: 'S-10 & S-10.1',
            shortTitle: 'Sprin & BA Pengalihan Jenis Penahanan',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
            badge: 'S-10.2',
            shortTitle: 'Pemberitahuan Pengalihan Jenis Han ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_5_PEMBANTARAN_RS',
        title: 'Pembantaran / Rawat Inap RS & Penahanan Lanjutan',
        subtitle: 'Rawat Inap RS (S-12), Pembantaran, Pencabutan & Penahanan Lanjutan (S-13)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_HAN_DAN_BA'],
        unlockHint: 'Terbuka setelah SP.Han & BA dibuat.',
        docs: [
          {
            code: 'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
            badge: 'S-12',
            shortTitle: 'Permohonan Rawat Inap Tersangka ke RS',
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
            badge: 'S-12.1 & S-12.2',
            shortTitle: 'Sprin & BA Pembantaran Penahanan',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
            badge: 'S-12.3',
            shortTitle: 'Pemberitahuan Pembantaran Han ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
            badge: 'S-12.4',
            shortTitle: 'Surat Pengambilan Tahanan Selesai Rawat Inap',
            requiresDocs: ['SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
            badge: 'S-12.5 & S-12.6',
            shortTitle: 'Sprin & BA Pencabutan Pembantaran Han',
            requiresDocs: ['SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
            badge: 'S-12.7',
            shortTitle: 'Pemberitahuan Pencabutan Pembantaran ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN'],
            perSuspect: true
          },
          {
            code: 'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
            badge: 'S-13 & S-13.1',
            shortTitle: 'Sprin & BA Penahanan Lanjutan',
            perSuspect: true
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
            badge: 'S-13.2',
            shortTitle: 'Pemberitahuan Penahanan Lanjutan ke Keluarga',
            requiresDocs: ['SPRIN_DAN_BA_PENAHANAN_LANJUTAN'],
            perSuspect: true
          }
        ]
      },
      {
        id: 'BRANCH_5_KELUAR_KABUR',
        title: 'Pengeluaran Tahanan & Kejadian Khusus',
        subtitle: 'Sprin Pengeluaran Tahanan & BA Tersangka Melarikan Diri (S-7.1)',
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_HAN_DAN_BA'],
        unlockHint: 'Terbuka setelah SP.Han & BA dibuat.',
        docs: [
          {
            code: 'SPRIN_KELUAR_HAN',
            badge: 'S-14 / SP.Keluar.Han (17)',
            shortTitle: 'Sprin & BA Pengeluaran Tahanan',
            perSuspect: true
          },
          {
            code: 'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
            badge: 'S-7.1 (22)',
            shortTitle: 'BA Tersangka Melarikan Diri',
            perSuspect: true
          }
        ]
      }
    ]
  },
  {
    id: 'STAGE_6_PEMBERKASAN_PENGHENTIAN',
    stageNumber: 6,
    title: 'Tahap 6 — Pemberkasan (Tahap I & II) atau Penghentian (SP3 / RJ)',
    subtitle: 'Pelimpahan Berkas Perkara, SP3 Umum, SP3 Gelar Bersama PU & RJ Penyidikan',
    scopeLabel: 'Level Perkara',
    perSuspect: false,
    requiredStageDocs: ['SPRIN_SIDIK'],
    lockHint: 'Buat SP.Sidik (S-1) di Tahap 2 terlebih dahulu.',
    primaryBranchId: 'BRANCH_6_PELIMPAHAN',
    rootDocs: [],
    branches: [
      {
        id: 'BRANCH_6_PELIMPAHAN',
        title: 'Pelimpahan Berkas Perkara (Tahap I -> P-19 -> Tahap II)',
        subtitle: 'Pengantar Tahap I (18), Sampul & TT (18.1), Kembali P-19 (18.3/18.4), Tahap II (19) & BA Tahap II (01)',
        isPrimaryDescendant: true,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK', 'SPDP', 'TAP_TSK'],
        unlockHint: 'Memerlukan SP.Sidik, SPDP, dan S.Tap Tersangka (S-4).',
        docs: [
          {
            code: 'PENGANTAR_BP_TAHAP1',
            badge: 'Tahap I (18)',
            shortTitle: 'Surat Pengantar Berkas Perkara (Tahap I)',
            requiresDocs: ['SPRIN_SIDIK', 'SPDP', 'TAP_TSK']
          },
          {
            code: 'SAMPUL_BERKAS_PERKARA',
            badge: 'Sampul BP (18.1)',
            shortTitle: 'Sampul Berkas Perkara (BP)',
            requiresDocs: ['PENGANTAR_BP_TAHAP1']
          },
          {
            code: 'TANDA_TERIMA_TAHAP1',
            badge: 'TT Tahap I (18.1)',
            shortTitle: 'Tanda Terima Berkas Perkara Tahap I',
            requiresDocs: ['PENGANTAR_BP_TAHAP1']
          },
          {
            code: 'PENGANTAR_BP_KEMBALI_P19',
            badge: 'P-19 (18.3)',
            shortTitle: 'Surat Pengantar Kembali Berkas Perkara (P-19)',
            requiresDocs: ['PENGANTAR_BP_TAHAP1']
          },
          {
            code: 'TANDA_TERIMA_KEMBALI_P19',
            badge: 'TT P-19 (18.4)',
            shortTitle: 'Tanda Terima Pengembalian Berkas Perkara (P-19)',
            requiresDocs: ['PENGANTAR_BP_KEMBALI_P19']
          },
          {
            code: 'PENGANTAR_TAHAP2',
            badge: 'Tahap II (19)',
            shortTitle: 'Surat Pengantar Pengiriman Tsk dan BB Tahap II',
            requiresDocs: ['PENGANTAR_BP_TAHAP1']
          },
          {
            code: 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II',
            badge: 'S-50.4 (01 BA Tahap II)',
            shortTitle: 'BA Penyerahan Tersangka & Barang Bukti Tahap II',
            requiresDocs: ['PENGANTAR_BP_TAHAP1']
          }
        ]
      },
      {
        id: 'BRANCH_6_SP3_UMUM',
        title: 'SP3 Umum & Pencabutan',
        subtitle: 'S.Tap SP3 (24) -> Sprin SP3 (23) -> Pemberitahuan PU (25); Pencabutan (27 -> 26)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
            badge: 'S-1.6 (24)',
            shortTitle: 'S.Tap Penghentian Penyidikan (SP3)'
          },
          {
            code: 'SPRIN_PENGHENTIAN_PENYIDIKAN',
            badge: 'S-1.5 (23)',
            shortTitle: 'Sprin Penghentian Penyidikan (SP3)',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN']
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU',
            badge: 'S-1.7 (25)',
            shortTitle: 'Pemberitahuan Penghentian Penyidikan ke PU',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN']
          },
          {
            code: 'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
            badge: 'S-1.9 (27)',
            shortTitle: 'S.Tap Pencabutan Penghentian Penyidikan',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN']
          },
          {
            code: 'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
            badge: 'S-1.8 (26)',
            shortTitle: 'Sprin Pencabutan Penghentian Penyidikan',
            requiresDocs: ['SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN']
          }
        ]
      },
      {
        id: 'BRANCH_6_SP3_GELAR_PU',
        title: 'SP3 Gelar Bersama PU',
        subtitle: 'Pasal 62 ayat (2) & (3) KUHAP 2025: S.Tap (29) -> Sprin (28) -> Pemberitahuan PU (30)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
            badge: 'S-1.6 (29 Gelar PU)',
            shortTitle: 'S.Tap Penghentian Sidik Gelar Bersama PU'
          },
          {
            code: 'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
            badge: 'S-1.5 (28 Gelar PU)',
            shortTitle: 'Sprin Penghentian Sidik Gelar Bersama PU',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU']
          },
          {
            code: 'SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU',
            badge: 'S-1.7 (30 Gelar PU)',
            shortTitle: 'Pemberitahuan Penghentian Sidik Gelar PU',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU']
          }
        ]
      },
      {
        id: 'BRANCH_6_RJ_SIDIK',
        title: 'Keadilan Restoratif / RJ Penyidikan',
        subtitle: 'Perpol 8/2021: S.Tap RJ (34) -> Sprin RJ (33)',
        isPrimaryDescendant: false,
        progressiveChain: true,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
            badge: 'A.16.1 (34)',
            shortTitle: 'S.Tap Penghentian Penyidikan / RJ'
          },
          {
            code: 'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
            badge: 'A.16 (33)',
            shortTitle: 'Sprin Penghentian Penyidikan / RJ',
            requiresDocs: ['SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ']
          }
        ]
      },
      {
        id: 'BRANCH_6_PAKET_RJ_SP3_LENGKAP',
        title: 'Paket Berkas Kelengkapan RJ & Pemberitahuan SP3',
        subtitle: 'Permohonan Para Pihak (09–10), Kesepakatan Damai/RJ (11–12), Nota Dinas & LHGP Khusus (03–08), Penetapan & SP3 KN (01–02)',
        isPrimaryDescendant: false,
        progressiveChain: false,
        requiresParentDocs: ['SPRIN_SIDIK'],
        docs: [
          {
            code: 'PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN',
            badge: 'RJ 09',
            shortTitle: 'Permohonan Penghentian / Cabut LP (Pelapor/Korban)'
          },
          {
            code: 'PERMOHONAN_PENGHENTIAN_PERKARA_TSK',
            badge: 'RJ 10',
            shortTitle: 'Permohonan Penghentian Proses Hukum (Tersangka)'
          },
          {
            code: 'SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK',
            badge: 'RJ 11',
            shortTitle: 'Surat Kesepakatan Damai Para Pihak'
          },
          {
            code: 'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ',
            badge: 'RJ 12',
            shortTitle: 'Surat Kesepakatan Penyelesaian Perkara (RJ)'
          },
          {
            code: 'NOTA_DINAS_PERSETUJUAN_GELAR_RJ',
            badge: 'RJ 03',
            shortTitle: 'Nota Dinas Persetujuan Gelar Perkara Khusus (RJ)'
          },
          {
            code: 'LEMBAR_DISPOSISI_KAPOLRES_RJ',
            badge: 'RJ 07',
            shortTitle: 'Lembar Disposisi Kapolres (Gelar Khusus RJ)'
          },
          {
            code: 'NOTA_DINAS_UNDANGAN_GELAR_RJ',
            badge: 'RJ 04',
            shortTitle: 'Nota Dinas Undangan Gelar Perkara Khusus (RJ)'
          },
          {
            code: 'SARAN_PENDAPAT_ABSEN_GELAR_RJ',
            badge: 'RJ 08',
            shortTitle: 'Saran Pendapat & Absen Gelar Perkara Khusus'
          },
          {
            code: 'LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ',
            badge: 'RJ 06',
            shortTitle: 'Laporan Hasil Gelar Perkara Khusus (RJ)'
          },
          {
            code: 'NOTA_DINAS_PENGIRIMAN_LHGP_RJ',
            badge: 'RJ 05',
            shortTitle: 'Nota Dinas Pengiriman LHGP Khusus (RJ)'
          },
          {
            code: 'PERMOHONAN_TAP_HENTI_SIDIK_RJ',
            badge: 'RJ 02',
            shortTitle: 'Surat Permohonan Penetapan Penghentian Penyidikan (RJ)'
          },
          {
            code: 'PEMBERITAHUAN_SP3_KE_KN',
            badge: 'S-1.7 (RJ 01)',
            shortTitle: 'Pemberitahuan Penghentian Penyidikan ke Kejari (RJ)'
          }
        ]
      }
    ]
  }
];

/**
 * Daftar seluruh kode kanonik resmi yang sudah terpetakan ke dalam Pohon Mindik 6 Tahap.
 */
export const MAPPED_MINDIK_CODES = new Set(
  MINDIK_TREE_STAGES.flatMap((stage) => [
    ...(stage.rootDocs || []).map((d) => d.code),
    ...(stage.branches || []).flatMap((b) => (b.docs || []).map((d) => d.code))
  ])
);

/**
 * Peta auto-open sub-cabang utama setelah dokumen induk berhasil dibuat.
 */
export const PARENT_TO_AUTO_OPEN_BRANCH = {
  SPRIN_LIDIK: { stageId: 'STAGE_1_LIDIK', branchId: 'BRANCH_1_RJ_LIDIK', message: 'Cabang lanjutan Penyelidikan & RJ Lidik kini terbuka.' },
  TAP_TSK: { stageId: 'STAGE_2_SIDIK_TSK', branchId: 'BRANCH_2_TAP_TSK_HAK', message: 'Sub-cabang Pemberitahuan Tap Tersangka & BA Hak Tersangka kini terbuka.' },
  SPRIN_SIDIK: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_PANGGILAN', message: 'Tahap 3 (Pemanggilan, Visum, Geledah, Sita, DPO/DPB & BA Hak) serta cabang lanjutan Sidik kini terbuka.' },
  SPRIN_KAP_DAN_BA: { stageId: 'STAGE_4_PENANGKAPAN', branchId: 'BRANCH_4_TINDAK_LANJUT_KAP', message: 'Sub-cabang Tindak Lanjut Penangkapan telah dibuka otomatis.' },
  SPRIN_HAN_DAN_BA: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PEMBERITAHUAN_HAN', message: 'Sub-cabang Pemberitahuan Penahanan & Rantai Perpanjangan kini terbuka.' },
  MINTA_PANJANG_HAN_40_KN: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PERPANJANGAN_HAN', message: 'Langkah berikutnya (Sprin & BA Perpanjangan Han PU 40 Hari) kini terbuka.' },
  SPRIN_PANJANG_HAN_40_KN_DAN_BA: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PERPANJANGAN_HAN', message: 'Pemberitahuan Keluarga PU & Permohonan KPN 1 kini terbuka.' },
  MINTA_PANJANG_HAN_30_KPN1: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PERPANJANGAN_HAN', message: 'Langkah berikutnya (Sprin & BA Perpanjangan Han KPN 1) kini terbuka.' },
  SPRIN_PANJANG_HAN_30_KPN1_DAN_BA: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PERPANJANGAN_HAN', message: 'Pemberitahuan Keluarga KPN 1 & Permohonan KPN 2 kini terbuka.' },
  MINTA_PANJANG_HAN_30_KPN2: { stageId: 'STAGE_5_PENAHANAN', branchId: 'BRANCH_5_PERPANJANGAN_HAN', message: 'Langkah berikutnya (Sprin & BA Perpanjangan Han KPN 2) kini terbuka.' },
  PENGANTAR_BP_TAHAP1: { stageId: 'STAGE_6_PEMBERKASAN_PENGHENTIAN', branchId: 'BRANCH_6_PELIMPAHAN', message: 'Sampul BP, Tanda Terima Tahap I, Kembali P-19 & Tahap II kini terbuka.' },
  PENGANTAR_BP_KEMBALI_P19: { stageId: 'STAGE_6_PEMBERKASAN_PENGHENTIAN', branchId: 'BRANCH_6_PELIMPAHAN', message: 'Tanda Terima Kembali P-19 kini terbuka.' },
  DAFTAR_PENCARIAN_ORANG_DPO: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_DPO', message: 'Turunan DPO (Bantuan Satker, BA Pencarian/Serah Diri & Pencabutan) kini terbuka.' },
  PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_DPO', message: 'Surat Pemberitahuan Pencabutan DPO ke Satker Lain kini terbuka.' },
  DAFTAR_PENCARIAN_BARANG_DPB: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_DPB', message: 'Turunan DPB (Bantuan Satker, BA Pencarian/Penyerahan & Pencabutan) kini terbuka.' },
  PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_DPB', message: 'Surat Pemberitahuan Pencabutan DPB ke Satker Lain kini terbuka.' },
  SPRIN_SITA_UMUM: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_PENYITAAN', message: 'BA Penyitaan (S-17.2) kini terbuka di bawah Surat Perintah Penyitaan Umum.' },
  BA_PENYITAAN: { stageId: 'STAGE_3_PANGGIL_GELEDAH_SITA', branchId: 'BRANCH_3_PENYITAAN', message: 'Surat Tanda Penerimaan (S-17.1) & Permohonan Persetujuan Penyitaan ke KPN (S-17.3) kini terbuka.' }
};

/**
 * Cek apakah satu kode rujukan (misal 'SPRIN_SIDIK', 'SPDP', 'TAP_TSK') sudah dibuat.
 */
function isRefRequirementMet({
  reqCode,
  activeCaseDocs = [],
  currentCase = null,
  activeSuspect = null,
  scopePerSuspect = false
}) {
  const safeDocs = Array.isArray(activeCaseDocs) ? activeCaseDocs : [];
  if (reqCode === 'LP') {
    return Boolean(currentCase && (currentCase.id || currentCase.nomor_lp || currentCase.no_lp));
  }

  const candidateCodes =
    reqCode === 'SPDP'
      ? ['SPDP_TSK', 'SPDP_TERLAPOR', 'SPDP_TANPA_TERSANGKA', 'SPDP_LIDIK_ANON', 'SPDP_KORPORASI', 'SPDP']
      : reqCode === 'SPRIN_SIDIK'
        ? ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5']
        : [reqCode];

  // Cek per-tersangka bila node termasuk kategori Per-Suspect Locking & tersangka aktif dipilih
  if (
    scopePerSuspect &&
    activeSuspect &&
    candidateCodes.some((c) => isIndividualSuspectTemplate(c, ''))
  ) {
    for (const c of candidateCodes) {
      if (getIssuedDocumentForSuspect(safeDocs, c, activeSuspect)) {
        return true;
      }
    }
    return false;
  }

  // Fallback level perkara: cek arsip valid ataupun nomor rujukan tersimpan pada objek perkara
  const docMatch = resolveLatestArchiveDoc(safeDocs, candidateCodes, false);
  if (docMatch) return true;

  if (reqCode === 'SPRIN_SIDIK') {
    const noSidik = currentCase?.no_sprin_sidik || currentCase?.references?.no_sprin_sidik || '';
    if (isValidOfficialDocNumber(noSidik)) return true;
  }

  // Cek arsip tersimpan (termasuk dokumen tanpa nomor seperti BA_PENYITAAN / STP)
  const persisted = resolveLatestArchiveDoc(safeDocs, candidateCodes, true);
  if (persisted && (isNoNumberArchiveCode(reqCode) || (persisted.id && isValidOfficialDocNumber(persisted.doc_number || persisted.nomor_surat)))) {
    return true;
  }

  return false;
}

/**
 * Evaluasi status suatu node dokumen terhadap arsip perkara, tersangka aktif, & toggle "Buka Semua Prasyarat".
 */
export function evaluateTreeDocStatus({
  node,
  templateObj,
  activeCaseDocs = [],
  currentCase = null,
  activeSuspect = null,
  unlockAllPrerequisites = false
}) {
  const canonicalCode = toCanonicalMindikCode(node.code, templateObj?.title || templateObj?.name || node.shortTitle || '');
  const isPerSuspectDoc =
    Boolean(node.perSuspect) ||
    isIndividualSuspectTemplate(canonicalCode, templateObj?.title || templateObj?.name || node.shortTitle || '');

  // Cek apakah dokumen ini sudah dibuat
  let issuedDoc = null;
  if (isPerSuspectDoc && activeSuspect) {
    issuedDoc = getIssuedDocumentForSuspect(
      activeCaseDocs,
      canonicalCode,
      activeSuspect,
      templateObj?.title || node.shortTitle || ''
    );
  } else {
    issuedDoc = resolveLatestArchiveDoc(
      activeCaseDocs,
      canonicalCode === 'SPRIN_SIDIK' ? ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5'] : [canonicalCode],
      false
    );
    if (!issuedDoc) {
      const persisted = resolveLatestArchiveDoc(
        activeCaseDocs,
        canonicalCode === 'SPRIN_SIDIK' ? ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5'] : [canonicalCode],
        true
      );
      if (persisted && (isNoNumberArchiveCode(canonicalCode) || (persisted.id && isValidOfficialDocNumber(persisted.doc_number || persisted.nomor_surat)))) {
        issuedDoc = persisted;
      }
    }
  }

  const isCreated = Boolean(issuedDoc);
  const reqs = Array.isArray(node.requiresDocs) ? node.requiresDocs : [];
  const missingReqs = reqs.filter(
    (reqCode) =>
      !isRefRequirementMet({
        reqCode,
        activeCaseDocs,
        currentCase,
        activeSuspect,
        scopePerSuspect: isPerSuspectDoc
      })
  );

  const prerequisitesMet = missingReqs.length === 0;
  const isUnlocked = unlockAllPrerequisites || prerequisitesMet || isCreated;

  return {
    canonicalCode,
    isPerSuspectDoc,
    isCreated,
    issuedDoc,
    docNumber: issuedDoc?.doc_number || issuedDoc?.nomor_surat || '',
    prerequisitesMet,
    isUnlocked,
    missingReqs,
    missingHint:
      missingReqs.length > 0
        ? `Buat ${missingReqs.map((r) => MINDIK_PRESET_TITLES[r] || r).join(' & ')} di atas terlebih dahulu`
        : ''
  };
}

/**
 * Bangun model data Pohon Mindik lengkap berdasarkan `templates` aktif (Supabase + Preset + Studio),
 * `activeCaseDocs`, `currentCase`, `activeSuspect`, `searchQuery`, dan `unlockAllPrerequisites`.
 * Seluruh template yang tidak masuk 6 tahap baku dikumpulkan otomatis ke cabang fallback "Template Tambahan / Kustom Studio"
 * sehingga 0 template terhilang.
 */
export function buildMindikTreeModel({
  templates = [],
  activeCaseDocs = [],
  currentCase = null,
  activeSuspect = null,
  searchQuery = '',
  unlockAllPrerequisites = false
}) {
  const safeTemplates = Array.isArray(templates) ? templates : [];

  // Indeks template berdasarkan kode kanonik maupun raw uppercase
  const templateByCode = new Map();
  safeTemplates.forEach((tpl) => {
    const rawCode = String(tpl.code || tpl.template_code || '').toUpperCase().trim();
    const canonical = toCanonicalMindikCode(rawCode, tpl.title || tpl.name || '');
    if (canonical && !templateByCode.has(canonical)) {
      templateByCode.set(canonical, tpl);
    }
    if (rawCode && !templateByCode.has(rawCode)) {
      templateByCode.set(rawCode, tpl);
    }
  });

  const normalizedQuery = String(searchQuery || '').trim().toLowerCase();
  const matchesQuery = (docItem) => {
    if (!normalizedQuery) return true;
    const hay = [
      docItem.code,
      docItem.canonicalCode,
      docItem.badge,
      docItem.title,
      docItem.shortTitle
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(normalizedQuery);
  };

  const resolveTemplateObj = (node) => {
    const found =
      templateByCode.get(node.code) ||
      templateByCode.get(toCanonicalMindikCode(node.code, node.shortTitle)) ||
      null;
    if (found) return found;

    // Jika berasal dari MINDIK_PRESETS resmi namun belum tersinkron ke Supabase, sediakan objek virtual siap-pilih
    if (MINDIK_PRESETS[node.code]) {
      return {
        id: `preset_${node.code}`,
        code: node.code,
        template_code: node.code,
        title: MINDIK_PRESET_TITLES[node.code] || node.shortTitle,
        name: MINDIK_PRESET_TITLES[node.code] || node.shortTitle,
        isVirtualPreset: true
      };
    }
    return null;
  };

  const consumedTemplateIds = new Set();
  const buildDocEntry = (node, extraStageReqs = []) => {
    const templateObj = resolveTemplateObj(node);
    if (!templateObj) return null;
    if (templateObj.id) consumedTemplateIds.add(String(templateObj.id));
    consumedTemplateIds.add(toCanonicalMindikCode(templateObj.code || templateObj.template_code, templateObj.title || ''));

    const combinedReqs = Array.from(new Set([...(extraStageReqs || []), ...(node.requiresDocs || [])]));
    const status = evaluateTreeDocStatus({
      node: { ...node, requiresDocs: combinedReqs },
      templateObj,
      activeCaseDocs,
      currentCase,
      activeSuspect,
      unlockAllPrerequisites
    });

    return {
      ...node,
      ...status,
      templateObj,
      title: templateObj.title || templateObj.name || MINDIK_PRESET_TITLES[node.code] || node.shortTitle,
      selectCode: templateObj.code || templateObj.template_code || node.code
    };
  };

  const stages = MINDIK_TREE_STAGES.map((stage) => {
    const stageMissingReqs = (stage.requiredStageDocs || []).filter(
      (reqCode) =>
        !isRefRequirementMet({
          reqCode,
          activeCaseDocs,
          currentCase,
          activeSuspect,
          scopePerSuspect: Boolean(stage.perSuspect)
        })
    );
    const stageUnlocked = unlockAllPrerequisites || stageMissingReqs.length === 0;

    const rootDocs = (stage.rootDocs || [])
      .map((node) => buildDocEntry(node, []))
      .filter(Boolean);

    const visibleRootDocs = normalizedQuery ? rootDocs.filter(matchesQuery) : rootDocs;

    const branches = (stage.branches || []).map((branch) => {
      const branchParentReqs = Array.isArray(branch.requiresParentDocs) ? branch.requiresParentDocs : [];
      const missingBranchReqs = branchParentReqs.filter(
        (reqCode) =>
          !isRefRequirementMet({
            reqCode,
            activeCaseDocs,
            currentCase,
            activeSuspect,
            scopePerSuspect: Boolean(stage.perSuspect)
          })
      );
      const branchUnlocked =
        unlockAllPrerequisites || (stageUnlocked && missingBranchReqs.length === 0);

      const rawDocs = (branch.docs || [])
        .map((node) => buildDocEntry(node, branchUnlocked ? [] : branchParentReqs))
        .filter(Boolean);

      let visibleDocs = rawDocs;
      let hiddenCount = 0;

      if (normalizedQuery) {
        visibleDocs = rawDocs.filter(matchesQuery);
      } else if (branch.progressiveChain && !unlockAllPrerequisites) {
        // Rantai progresif: tampilkan semua yg sudah dibuat + langkah berikutnya yang terbuka/siap
        const kept = [];
        for (let i = 0; i < rawDocs.length; i += 1) {
          const item = rawDocs[i];
          if (item.isCreated || item.prerequisitesMet || i === 0) {
            kept.push(item);
          } else {
            hiddenCount += 1;
          }
        }
        visibleDocs = kept;
      }

      const createdCount = rawDocs.filter((d) => d.isCreated).length;
      const totalCount = rawDocs.length;
      const hasSearchMatch = normalizedQuery ? visibleDocs.length > 0 : true;

      return {
        ...branch,
        isUnlocked: branchUnlocked,
        missingBranchReqs,
        docs: rawDocs,
        visibleDocs,
        hiddenCount,
        createdCount,
        totalCount,
        hasSearchMatch
      };
    });

    const visibleBranches = normalizedQuery
      ? branches.filter((b) => b.hasSearchMatch)
      : branches;

    const allStageDocs = [...rootDocs, ...branches.flatMap((b) => b.docs)];
    const createdCount = allStageDocs.filter((d) => d.isCreated).length;
    const totalCount = allStageDocs.length;
    const hasSearchMatch = normalizedQuery
      ? visibleRootDocs.length > 0 || visibleBranches.length > 0
      : true;

    return {
      ...stage,
      isUnlocked: stageUnlocked,
      stageMissingReqs,
      rootDocs,
      visibleRootDocs,
      branches,
      visibleBranches,
      createdCount,
      totalCount,
      hasSearchMatch
    };
  });

  // Kumpulkan template Kustom / Template Studio apa pun yang belum terpetakan di 6 Tahap
  const unmappedCustomDocs = safeTemplates
    .filter((tpl) => {
      const idStr = tpl.id ? String(tpl.id) : '';
      const rawCode = String(tpl.code || tpl.template_code || '').toUpperCase().trim();
      const canonical = toCanonicalMindikCode(rawCode, tpl.title || tpl.name || '');
      if (idStr && consumedTemplateIds.has(idStr)) return false;
      if (canonical && MAPPED_MINDIK_CODES.has(canonical)) return false;
      if (rawCode && MAPPED_MINDIK_CODES.has(rawCode)) return false;
      return true;
    })
    .map((tpl) =>
      buildDocEntry(
        {
          code: tpl.code || tpl.template_code || tpl.id,
          badge: tpl.category || 'Studio',
          shortTitle: tpl.title || tpl.name || tpl.code || 'Template Kustom',
          requiresDocs: []
        },
        []
      )
    )
    .filter(Boolean);

  if (unmappedCustomDocs.length > 0) {
    const visibleCustomDocs = normalizedQuery
      ? unmappedCustomDocs.filter(matchesQuery)
      : unmappedCustomDocs;

    stages.push({
      id: 'STAGE_CUSTOM_STUDIO',
      stageNumber: 7,
      title: 'Template Tambahan / Kustom Studio',
      subtitle: 'Template khusus dari Template Studio atau arsip kustom Anda',
      scopeLabel: 'Kustom Studio',
      perSuspect: false,
      requiredStageDocs: [],
      lockHint: '',
      primaryBranchId: '',
      isUnlocked: true,
      stageMissingReqs: [],
      rootDocs: unmappedCustomDocs,
      visibleRootDocs: visibleCustomDocs,
      branches: [],
      visibleBranches: [],
      createdCount: unmappedCustomDocs.filter((d) => d.isCreated).length,
      totalCount: unmappedCustomDocs.length,
      hasSearchMatch: normalizedQuery ? visibleCustomDocs.length > 0 : true
    });
  }

  return stages.filter((s) => (normalizedQuery ? s.hasSearchMatch : true));
}
