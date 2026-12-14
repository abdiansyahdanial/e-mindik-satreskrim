import { toCanonicalMindikCode } from '../constants/mindikChainRegistry.js';
import {
  extractArchivedDocNumberAndDate,
  extractDocTargetSuspectInfo,
  toIsoDateString,
  formatTanggalIndonesia,
  formatNominalRibuan,
  terbilangRupiah,
  formatJamPolri,
  parseDateParts,
  buildWaktuBATags,
  getDokumenRef,
  hitungLamaHariInklusif,
  getNamaHariIndonesia
} from './mindikCoreUtils.js';

/**
 * Konfigurasi dokumen kelompok Penggeledahan (01 s.d. 05) untuk payload & panel UI kondisional.
 */
export function getPenggeledahanConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (canon === 'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN') {
    return {
      isPenggeledahanDoc: true,
      subtype: '01_BADAN',
      isKpnSurat: false,
      needsLokasi: false,
      needsPenghuni: false,
      needsSaksi: true,
      needsJabatanSaksi: false,
      needsWaktuBA: true,
      needsHasil: true,
      needsSprinRef: false,
      needsIzinRef: false
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK') {
    return {
      isPenggeledahanDoc: true,
      subtype: '02_RUMAH_MENDESAK',
      isKpnSurat: false,
      needsLokasi: true,
      needsPenghuni: true,
      needsSaksi: true,
      needsJabatanSaksi: true,
      needsWaktuBA: true,
      needsHasil: true,
      needsSprinRef: false,
      needsIzinRef: false
    };
  }
  if (canon === 'SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN') {
    return {
      isPenggeledahanDoc: true,
      subtype: '03_PERSETUJUAN_KPN',
      isKpnSurat: true,
      needsLokasi: true,
      needsPenghuni: true,
      needsSaksi: false,
      needsJabatanSaksi: false,
      needsWaktuBA: false,
      needsHasil: true,
      needsSprinRef: true,
      needsIzinRef: false
    };
  }
  if (canon === 'SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN') {
    return {
      isPenggeledahanDoc: true,
      subtype: '04_IZIN_KPN',
      isKpnSurat: true,
      needsLokasi: true,
      needsPenghuni: true,
      needsSaksi: false,
      needsJabatanSaksi: false,
      needsWaktuBA: false,
      needsHasil: true,
      needsSprinRef: false,
      needsIzinRef: false
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN') {
    return {
      isPenggeledahanDoc: true,
      subtype: '05_RUMAH_IZIN_PN',
      isKpnSurat: false,
      needsLokasi: true,
      needsPenghuni: true,
      needsSaksi: true,
      needsJabatanSaksi: true,
      needsWaktuBA: true,
      needsHasil: true,
      needsSprinRef: false,
      needsIzinRef: true
    };
  }

  return {
    isPenggeledahanDoc: false,
    subtype: null,
    isKpnSurat: false,
    needsLokasi: false,
    needsPenghuni: false,
    needsSaksi: false,
    needsJabatanSaksi: false,
    needsWaktuBA: false,
    needsHasil: false,
    needsSprinRef: false,
    needsIzinRef: false
  };
}

export function extractCaseGeledahRefs(archivedDocs = [], activeCase = {}) {
  const refGeledah = (activeCase?.references?.geledah && typeof activeCase.references.geledah === 'object')
    ? activeCase.references.geledah
    : {};
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const merged = {};
  const keys = [
    'LOKASI_GELEDAH', 'URAIAN_HASIL_GELEDAH',
    'TANGGAL_GELEDAH_DATE', 'TANGGAL_GELEDAH_ISO', 'JAM_GELEDAH_TIME', 'JAM_GELEDAH',
    'TGL_BA_GELEDAH', 'NO_SPRIN_GELEDAH', 'TGL_SPRIN_GELEDAH',
    'NO_SURAT_IZIN_GELEDAH', 'TGL_SURAT_IZIN_GELEDAH',
    'NO_TAP_IZIN_GELEDAH', 'TGL_TAP_IZIN_GELEDAH',
    'NAMA_PENGHUNI_GELEDAH', 'NIK_PENGHUNI_GELEDAH', 'TTL_PENGHUNI_GELEDAH',
    'PEKERJAAN_PENGHUNI_GELEDAH', 'KEWARGANEGARAAN_PENGHUNI_GELEDAH',
    'AGAMA_PENGHUNI_GELEDAH', 'ALAMAT_PENGHUNI_GELEDAH',
    'NAMA_SAKSI_1', 'NIK_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'JABATAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1',
    'NAMA_SAKSI_2', 'NIK_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'JABATAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2'
  ];

  // Pertama isi dari references.geledah
  keys.forEach((k) => {
    const v = refGeledah[k];
    if (v !== undefined && v !== null && String(v).trim() && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim())) {
      merged[k] = String(v).trim();
    }
  });

  // Lapis kedua dari riwayat arsip Penggeledahan terbaru (ASC order)
  const geledahDocs = docs
    .filter((d) => {
      if (!d || typeof d !== 'object') return false;
      const rc = String(d.template_code || d.code || '').toUpperCase().trim();
      const rt = String(d.doc_title || d.title || '').toUpperCase().trim();
      return getPenggeledahanConfig(rc, rt).isPenggeledahanDoc || rc.includes('GELEDAH');
    })
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  geledahDocs.forEach((doc) => {
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = ext.metaObj || {};
    keys.forEach((k) => {
      const v = mv[k] ?? mv[k.toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim())) {
        merged[k] = String(v).trim();
      }
    });
  });

  // Nilai references.geledah terbaru selalu diutamakan bila baru diperbarui UI
  keys.forEach((k) => {
    const v = refGeledah[k];
    if (v !== undefined && v !== null && String(v).trim() && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim())) {
      merged[k] = String(v).trim();
    }
  });

  return merged;
}

export const PENANGGUHAN_ALIH_TAG_KEYS = [
  'NOMINAL_UANG_JAMINAN',
  'TERBILANG_UANG_JAMINAN',
  'NOMINAL_UANG_TANGGUNGAN',
  'TERBILANG_UANG_TANGGUNGAN',
  'NAMA_PENJAMIN',
  'NIK_PENJAMIN',
  'JENIS_KELAMIN_PENJAMIN',
  'TTL_PENJAMIN',
  'PEKERJAAN_PENJAMIN',
  'KEWARGANEGARAAN_PENJAMIN',
  'AGAMA_PENJAMIN',
  'ALAMAT_PENJAMIN',
  'HUBUNGAN_PENJAMIN',
  'TGL_MOHON_TANGGUH_HAN',
  'HARI_WAJIB_LAPOR',
  'KET_JAMINAN_CABUT_TANGGUH',
  'NO_TAP_JAMINAN_HAN',
  'TGL_TAP_JAMINAN_HAN',
  'NO_SPRIN_TANGGUH_HAN',
  'TGL_SPRIN_TANGGUH_HAN',
  'NO_SPRIN_CABUT_TANGGUH_HAN',
  'TGL_SPRIN_CABUT_TANGGUH_HAN',
  'HARI_TANGGUH_HAN',
  'TANGGAL_TANGGUH_HAN',
  'BULAN_TANGGUH_HAN',
  'TAHUN_TANGGUH_HAN',
  'TERBILANG_TAHUN_TANGGUH_HAN',
  'JAM_TANGGUH_HAN',
  'HARI_CABUT_TANGGUH',
  'TANGGAL_CABUT_TANGGUH',
  'BULAN_CABUT_TANGGUH',
  'TAHUN_CABUT_TANGGUH',
  'TERBILANG_TAHUN_CABUT_TANGGUH',
  'JAM_CABUT_TANGGUH',
  'SISA_HARI_HAN',
  'TGL_MULAI_HAN_LANJUTAN',
  'TGL_AKHIR_HAN_LANJUTAN',
  'TGL_MOHON_ALIH_HAN',
  'NO_SPRIN_ALIH_HAN',
  'TGL_SPRIN_ALIH_HAN',
  'JENIS_HAN_ASAL',
  'JENIS_HAN_TUJUAN',
  'TEMPAT_HAN_TUJUAN',
  'LAMA_HARI_ALIH_HAN',
  'TGL_MULAI_ALIH_HAN',
  'TGL_AKHIR_ALIH_HAN',
  'HARI_ALIH_HAN',
  'TANGGAL_ALIH_HAN',
  'BULAN_ALIH_HAN',
  'TAHUN_ALIH_HAN',
  'TERBILANG_TAHUN_ALIH_HAN',
  'JAM_ALIH_HAN'
];

export const PENANGGUHAN_ALIH_PERSIST_KEYS = [
  ...PENANGGUHAN_ALIH_TAG_KEYS,
  'TANGGAL_TANGGUH_HAN_DATE',
  'TANGGAL_TANGGUH_HAN_ISO',
  'JAM_TANGGUH_HAN_TIME',
  'TANGGAL_CABUT_TANGGUH_DATE',
  'TANGGAL_CABUT_TANGGUH_ISO',
  'JAM_CABUT_TANGGUH_TIME',
  'TANGGAL_ALIH_HAN_DATE',
  'TANGGAL_ALIH_HAN_ISO',
  'JAM_ALIH_HAN_TIME'
];

const EMPTY_PENANGGUHAN_CFG = {
  isPenangguhanAlihDoc: false,
  subtype: null,
  group: null,
  isFamilyLetter: false,
  needsUangJaminan: false,
  needsUangTanggungan: false,
  needsPenjamin: false,
  needsPenjaminWajib: false,
  needsWaktuBA: false,
  baSuffix: null,
  needsMohonTangguh: false,
  needsWajibLapor: false,
  needsKetJaminan: false,
  needsTapJaminanRef: false,
  needsSprinTangguhRef: false,
  needsSprinCabutRef: false,
  needsSisaMasaHan: false,
  needsAlihHan: false,
  needsSprinAlihRef: false
};

/**
 * Konfigurasi dokumen kelompok Penangguhan & Pengalihan Jenis Penahanan (06 s.d. 13).
 */
export function getPenangguhanAlihConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (canon === 'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '06_TAP_JAMINAN',
      group: 'PENANGGUHAN',
      needsUangJaminan: true,
      needsPenjamin: true
    };
  }
  if (canon === 'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '07_TAP_TANGGUNGAN',
      group: 'PENANGGUHAN',
      needsUangTanggungan: true,
      needsPenjamin: true,
      needsPenjaminWajib: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '08_SPRIN_BA_TANGGUH',
      group: 'PENANGGUHAN',
      needsUangJaminan: true,
      needsUangTanggungan: true,
      needsPenjamin: true,
      needsWaktuBA: true,
      baSuffix: 'TANGGUH_HAN',
      needsMohonTangguh: true,
      needsWajibLapor: true,
      needsTapJaminanRef: true
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '09_SURAT_KELUARGA_TANGGUH',
      group: 'PENANGGUHAN',
      isFamilyLetter: true,
      needsPenjamin: true,
      needsMohonTangguh: true,
      needsWajibLapor: true,
      needsTapJaminanRef: true,
      needsSprinTangguhRef: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '10_SPRIN_BA_CABUT',
      group: 'PENCABUTAN',
      needsPenjamin: true,
      needsWaktuBA: true,
      baSuffix: 'CABUT_TANGGUH',
      needsTapJaminanRef: true,
      needsSprinTangguhRef: true,
      needsKetJaminan: true,
      needsSisaMasaHan: true
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '11_SURAT_KELUARGA_CABUT',
      group: 'PENCABUTAN',
      isFamilyLetter: true,
      needsPenjamin: true,
      needsSprinTangguhRef: true,
      needsSprinCabutRef: true,
      needsKetJaminan: true,
      needsSisaMasaHan: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '12_SPRIN_BA_ALIH',
      group: 'PENGALIHAN',
      needsWaktuBA: true,
      baSuffix: 'ALIH_HAN',
      needsAlihHan: true
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA') {
    return {
      ...EMPTY_PENANGGUHAN_CFG,
      isPenangguhanAlihDoc: true,
      subtype: '13_SURAT_KELUARGA_ALIH',
      group: 'PENGALIHAN',
      isFamilyLetter: true,
      needsAlihHan: true,
      needsSprinAlihRef: true
    };
  }
  return { ...EMPTY_PENANGGUHAN_CFG };
}

function getSuspectStorageKey(targetSuspect = null) {
  if (!targetSuspect) return 'default';
  if (typeof targetSuspect === 'string') {
    return String(targetSuspect).trim().toLowerCase().replace(/\s+/g, '_') || 'default';
  }
  const idPart = String(targetSuspect.id || targetSuspect.suspect_id || '').trim();
  if (idPart) return `id_${idPart}`;
  const namePart = String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  return namePart ? `name_${namePart}` : 'default';
}

function extractCasePenangguhanAlihRefs(archivedDocs = [], activeCase = {}, targetSuspect = null) {
  const refRoot = (activeCase?.references?.penangguhanAlih && typeof activeCase.references.penangguhanAlih === 'object')
    ? activeCase.references.penangguhanAlih
    : {};
  const subjKey = getSuspectStorageKey(targetSuspect);
  const nameKey = targetSuspect && typeof targetSuspect === 'object'
    ? getSuspectStorageKey(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
    : '';
  const hasScopedObj = Boolean(
    (subjKey && refRoot[subjKey] && typeof refRoot[subjKey] === 'object') ||
    (nameKey && refRoot[nameKey] && typeof refRoot[nameKey] === 'object')
  );
  const scopedRef = hasScopedObj
    ? {
        ...(nameKey && typeof refRoot[nameKey] === 'object' ? refRoot[nameKey] : {}),
        ...(subjKey && typeof refRoot[subjKey] === 'object' ? refRoot[subjKey] : {})
      }
    : (typeof refRoot.NOMINAL_UANG_JAMINAN === 'string' || typeof refRoot.NAMA_PENJAMIN === 'string' || typeof refRoot.JENIS_HAN_ASAL === 'string'
      ? refRoot
      : {});

  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const normSubjId = (targetSuspect && typeof targetSuspect === 'object' && targetSuspect.id)
    ? String(targetSuspect.id).trim()
    : '';
  const normSubjName = (targetSuspect && typeof targetSuspect === 'object')
    ? String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '').trim().toLowerCase().replace(/\s+/g, ' ')
    : '';

  const isPlaceholderStr = (val) => !val || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(val).trim());
  const merged = {};
  PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((k) => {
    const v = scopedRef[k];
    if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
      merged[k] = String(v).trim();
    }
  });

  const matchingDocs = docs
    .filter((d) => {
      if (!d || typeof d !== 'object') return false;
      const rc = String(d.template_code || d.code || '').toUpperCase().trim();
      const rt = String(d.doc_title || d.title || '').toUpperCase().trim();
      if (!getPenangguhanAlihConfig(rc, rt).isPenangguhanAlihDoc) return false;
      if (!normSubjId && !normSubjName) return true;
      const ext = extractArchivedDocNumberAndDate(d);
      const tInfo = extractDocTargetSuspectInfo(ext.metaObj || {});
      if (tInfo.ids.length === 0 && tInfo.names.length === 0) return true;
      if (normSubjId && tInfo.ids.includes(normSubjId)) return true;
      if (normSubjName && tInfo.names.map(x => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ')).includes(normSubjName)) {
        return true;
      }
      return false;
    })
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  matchingDocs.forEach((doc) => {
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = ext.metaObj || {};
    PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((k) => {
      const v = mv[k] ?? mv[k.toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
        merged[k] = String(v).trim();
      }
    });
  });

  PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((k) => {
    const v = scopedRef[k];
    if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
      merged[k] = String(v).trim();
    }
  });

  return merged;
}

/**
 * Resolver terpusat 52 tag Penangguhan & Pengalihan Jenis Penahanan (dipakai bersama oleh buildUniversalCaseContext & buildMindikPayload).
 */
export function resolvePenangguhanAlihTagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  targetSuspect = null,
  penangguhanCfg = EMPTY_PENANGGUHAN_CFG,
  effectiveNomorSurat = '',
  effectiveTanggalSurat = '',
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const isPlaceholderStr = (val) => {
    if (val === null || val === undefined) return true;
    const s = String(val).trim();
    return s === '' || s === '-' || /^(\.{2,}|\u2026+)$/.test(s) || /^(null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null && !isPlaceholderStr(v)) {
        return String(v).trim();
      }
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val || isPlaceholderStr(val)) return '';
    return forFormUi ? (toIsoDateString(val) || String(val).trim()) : formatTanggalIndonesia(val);
  };

  const savedState = extractCasePenangguhanAlihRefs(archivedDocs, activeCase, targetSuspect);
  const pickField = (keyUpper) => pickFirstClean(
    cleanInput[keyUpper],
    cleanInput[keyUpper.toLowerCase()],
    savedState[keyUpper]
  );

  // 1. Uang Jaminan & Uang Tanggungan (4 tag)
  const rawNomJaminan = pickField('NOMINAL_UANG_JAMINAN');
  const nominalUangJaminan = formatNominalRibuan(rawNomJaminan) || rawNomJaminan;
  const terbilangUangJaminan = (rawNomJaminan ? terbilangRupiah(rawNomJaminan) : '') || pickField('TERBILANG_UANG_JAMINAN');

  const rawNomTanggungan = pickField('NOMINAL_UANG_TANGGUNGAN');
  const nominalUangTanggungan = formatNominalRibuan(rawNomTanggungan) || rawNomTanggungan;
  const terbilangUangTanggungan = (rawNomTanggungan ? terbilangRupiah(rawNomTanggungan) : '') || pickField('TERBILANG_UANG_TANGGUNGAN');

  // 2. Identitas Penjamin (9 tag)
  const namaPenjamin = pickField('NAMA_PENJAMIN');
  const nikPenjamin = pickField('NIK_PENJAMIN');
  const jkPenjamin = pickField('JENIS_KELAMIN_PENJAMIN');
  const ttlPenjamin = pickField('TTL_PENJAMIN');
  const pekerjaanPenjamin = pickField('PEKERJAAN_PENJAMIN');
  const kewarganegaraanPenjamin = pickField('KEWARGANEGARAAN_PENJAMIN');
  const agamaPenjamin = pickField('AGAMA_PENJAMIN');
  const alamatPenjamin = pickField('ALAMAT_PENJAMIN');
  const hubunganPenjamin = pickField('HUBUNGAN_PENJAMIN');

  // 3. Rujukan dokumen (06/07 -> TAP_JAMINAN_HAN, 08 -> SPRIN_TANGGUH_HAN, 10 -> SPRIN_CABUT_TANGGUH_HAN, 12 -> SPRIN_ALIH_HAN)
  const tapJaminanRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
    '06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
    'S-9',
    'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
    '07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
    'S-9.1'
  ], targetSuspect);
  const sprinTangguhRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
    '08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
    'S-9.2',
    'S-9.3'
  ], targetSuspect);
  const sprinCabutRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
    '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
    'S-9.5',
    'S-9.6'
  ], targetSuspect);
  const sprinAlihRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
    '12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
    'S-10',
    'S-10.1'
  ], targetSuspect);

  const isActiveTapJaminan =
    penangguhanCfg.subtype === '06_TAP_JAMINAN' ||
    penangguhanCfg.subtype === '07_TAP_TANGGUNGAN';

  const noTapJaminanHan = pickFirstClean(
    cleanInput.NO_TAP_JAMINAN_HAN,
    cleanInput.no_tap_jaminan_han,
    isActiveTapJaminan ? effectiveNomorSurat : '',
    tapJaminanRef.docNo,
    savedState.NO_TAP_JAMINAN_HAN
  );
  const tglTapJaminanHan = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_JAMINAN_HAN,
    cleanInput.tgl_tap_jaminan_han,
    isActiveTapJaminan ? effectiveTanggalSurat : '',
    tapJaminanRef.rawDate || tapJaminanRef.formattedDate,
    savedState.TGL_TAP_JAMINAN_HAN
  ));
  const noSprinTangguhHan = pickFirstClean(
    cleanInput.NO_SPRIN_TANGGUH_HAN,
    cleanInput.no_sprin_tangguh_han,
    penangguhanCfg.subtype === '08_SPRIN_BA_TANGGUH' ? effectiveNomorSurat : '',
    sprinTangguhRef.docNo,
    savedState.NO_SPRIN_TANGGUH_HAN
  );
  const tglSprinTangguhHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_TANGGUH_HAN,
    cleanInput.tgl_sprin_tangguh_han,
    penangguhanCfg.subtype === '08_SPRIN_BA_TANGGUH' ? effectiveTanggalSurat : '',
    sprinTangguhRef.rawDate || sprinTangguhRef.formattedDate,
    savedState.TGL_SPRIN_TANGGUH_HAN
  ));
  const noSprinCabutTangguhHan = pickFirstClean(
    cleanInput.NO_SPRIN_CABUT_TANGGUH_HAN,
    cleanInput.no_sprin_cabut_tangguh_han,
    penangguhanCfg.subtype === '10_SPRIN_BA_CABUT' ? effectiveNomorSurat : '',
    sprinCabutRef.docNo,
    savedState.NO_SPRIN_CABUT_TANGGUH_HAN
  );
  const tglSprinCabutTangguhHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_CABUT_TANGGUH_HAN,
    cleanInput.tgl_sprin_cabut_tangguh_han,
    penangguhanCfg.subtype === '10_SPRIN_BA_CABUT' ? effectiveTanggalSurat : '',
    sprinCabutRef.rawDate || sprinCabutRef.formattedDate,
    savedState.TGL_SPRIN_CABUT_TANGGUH_HAN
  ));

  const tglMohonTangguhHan = fmtDate(pickField('TGL_MOHON_TANGGUH_HAN'));
  const hariWajibLapor = pickField('HARI_WAJIB_LAPOR');
  const ketJaminanCabutTangguh = pickField('KET_JAMINAN_CABUT_TANGGUH');

  // 4, 5, 8. Waktu BA Penangguhan (TANGGUH_HAN), Pencabutan (CABUT_TANGGUH), & Pengalihan (ALIH_HAN)
  const resolveBASection = (suffix, refPayload) => {
    const tglInput = pickFirstClean(
      cleanInput[`TANGGAL_${suffix}_DATE`],
      cleanInput[`tanggal_${suffix.toLowerCase()}_date`],
      cleanInput[`TANGGAL_${suffix}_ISO`],
      toIsoDateString(cleanInput[`TANGGAL_${suffix}`]) ? cleanInput[`TANGGAL_${suffix}`] : '',
      savedState[`TANGGAL_${suffix}_DATE`],
      savedState[`TANGGAL_${suffix}_ISO`],
      refPayload?.metaObj?.[`TANGGAL_${suffix}_DATE`],
      refPayload?.rawDate
    );
    const jamInput = pickFirstClean(
      cleanInput[`JAM_${suffix}_TIME`],
      cleanInput[`jam_${suffix.toLowerCase()}_time`],
      cleanInput[`JAM_${suffix}`],
      cleanInput[`jam_${suffix.toLowerCase()}`],
      savedState[`JAM_${suffix}_TIME`],
      refPayload?.metaObj?.[`JAM_${suffix}_TIME`],
      '10:00'
    );
    return buildWaktuBATags(tglInput, jamInput, suffix, activeRawDate);
  };

  const waktuTangguhTags = resolveBASection('TANGGUH_HAN', sprinTangguhRef);
  const waktuCabutTags = resolveBASection('CABUT_TANGGUH', sprinCabutRef);
  const waktuAlihTags = resolveBASection('ALIH_HAN', sprinAlihRef);

  // 6. Sisa Masa Penahanan / Penahanan Lanjutan (3 tag)
  const rawTglMulaiHanLanjutan = pickField('TGL_MULAI_HAN_LANJUTAN');
  const rawTglAkhirHanLanjutan = pickField('TGL_AKHIR_HAN_LANJUTAN');
  const manualSisaHari = pickField('SISA_HARI_HAN');
  const sisaHariHan = manualSisaHari || hitungLamaHariInklusif(rawTglMulaiHanLanjutan, rawTglAkhirHanLanjutan);

  // 7. Pengalihan Jenis Penahanan (9 tag)
  const tglMohonAlihHan = fmtDate(pickField('TGL_MOHON_ALIH_HAN'));
  const noSprinAlihHan = pickFirstClean(
    cleanInput.NO_SPRIN_ALIH_HAN,
    cleanInput.no_sprin_alih_han,
    penangguhanCfg.subtype === '12_SPRIN_BA_ALIH' ? effectiveNomorSurat : '',
    sprinAlihRef.docNo,
    savedState.NO_SPRIN_ALIH_HAN
  );
  const tglSprinAlihHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_ALIH_HAN,
    cleanInput.tgl_sprin_alih_han,
    penangguhanCfg.subtype === '12_SPRIN_BA_ALIH' ? effectiveTanggalSurat : '',
    sprinAlihRef.rawDate || sprinAlihRef.formattedDate,
    savedState.TGL_SPRIN_ALIH_HAN
  ));
  const jenisHanAsal = pickField('JENIS_HAN_ASAL');
  const jenisHanTujuan = pickField('JENIS_HAN_TUJUAN');
  const tempatHanTujuan = pickField('TEMPAT_HAN_TUJUAN');
  const rawTglMulaiAlihHan = pickField('TGL_MULAI_ALIH_HAN');
  const rawTglAkhirAlihHan = pickField('TGL_AKHIR_ALIH_HAN');
  const manualLamaAlih = pickField('LAMA_HARI_ALIH_HAN');
  const lamaHariAlihHan = manualLamaAlih || hitungLamaHariInklusif(rawTglMulaiAlihHan, rawTglAkhirAlihHan);

  return {
    NOMINAL_UANG_JAMINAN: nominalUangJaminan,
    TERBILANG_UANG_JAMINAN: terbilangUangJaminan,
    NOMINAL_UANG_TANGGUNGAN: nominalUangTanggungan,
    TERBILANG_UANG_TANGGUNGAN: terbilangUangTanggungan,
    NAMA_PENJAMIN: namaPenjamin,
    NIK_PENJAMIN: nikPenjamin,
    JENIS_KELAMIN_PENJAMIN: jkPenjamin,
    TTL_PENJAMIN: ttlPenjamin,
    PEKERJAAN_PENJAMIN: pekerjaanPenjamin,
    KEWARGANEGARAAN_PENJAMIN: kewarganegaraanPenjamin,
    AGAMA_PENJAMIN: agamaPenjamin,
    ALAMAT_PENJAMIN: alamatPenjamin,
    HUBUNGAN_PENJAMIN: hubunganPenjamin,
    TGL_MOHON_TANGGUH_HAN: tglMohonTangguhHan,
    HARI_WAJIB_LAPOR: hariWajibLapor,
    KET_JAMINAN_CABUT_TANGGUH: ketJaminanCabutTangguh,
    NO_TAP_JAMINAN_HAN: noTapJaminanHan,
    TGL_TAP_JAMINAN_HAN: tglTapJaminanHan,
    NO_SPRIN_TANGGUH_HAN: noSprinTangguhHan,
    TGL_SPRIN_TANGGUH_HAN: tglSprinTangguhHan,
    NO_SPRIN_CABUT_TANGGUH_HAN: noSprinCabutTangguhHan,
    TGL_SPRIN_CABUT_TANGGUH_HAN: tglSprinCabutTangguhHan,
    ...waktuTangguhTags,
    ...waktuCabutTags,
    SISA_HARI_HAN: sisaHariHan,
    TGL_MULAI_HAN_LANJUTAN: fmtDate(rawTglMulaiHanLanjutan),
    TGL_AKHIR_HAN_LANJUTAN: fmtDate(rawTglAkhirHanLanjutan),
    TGL_MOHON_ALIH_HAN: tglMohonAlihHan,
    NO_SPRIN_ALIH_HAN: noSprinAlihHan,
    TGL_SPRIN_ALIH_HAN: tglSprinAlihHan,
    JENIS_HAN_ASAL: jenisHanAsal,
    JENIS_HAN_TUJUAN: jenisHanTujuan,
    TEMPAT_HAN_TUJUAN: tempatHanTujuan,
    LAMA_HARI_ALIH_HAN: lamaHariAlihHan,
    TGL_MULAI_ALIH_HAN: fmtDate(rawTglMulaiAlihHan),
    TGL_AKHIR_ALIH_HAN: fmtDate(rawTglAkhirAlihHan),
    ...waktuAlihTags
  };
}

export const PEMBANTARAN_LANJUTAN_TAG_KEYS = [
  // Data Medis & Rawat Inap (12)
  'NAMA_RUMAH_SAKIT',
  'ALAMAT_RUMAH_SAKIT',
  'NAMA_DOKTER',
  'HASIL_DIAGNOSA_DOKTER',
  'NO_SURAT_DOKTER',
  'TGL_SURAT_DOKTER',
  'NO_SURAT_DOKTER_SEHAT',
  'TGL_SURAT_DOKTER_SEHAT',
  'NO_SURAT_RAWAT_INAP',
  'TGL_SURAT_RAWAT_INAP',
  'TGL_MULAI_RAWAT_INAP',
  'TGL_SELESAI_RAWAT_INAP',
  // Rujukan & Uraian Pembantaran / Pengeluaran (8)
  'NO_SPRIN_KELUAR_HAN',
  'TGL_SPRIN_KELUAR_HAN',
  'NO_SPRIN_BANTAR_HAN',
  'TGL_SPRIN_BANTAR_HAN',
  'NO_SPRIN_CABUT_BANTAR_HAN',
  'TGL_SPRIN_CABUT_BANTAR_HAN',
  'URAIAN_BANTAR_HAN',
  'URAIAN_CABUT_BANTAR',
  // Waktu BA Pembantaran (6)
  'HARI_BANTAR_HAN',
  'TANGGAL_BANTAR_HAN',
  'BULAN_BANTAR_HAN',
  'TAHUN_BANTAR_HAN',
  'TERBILANG_TAHUN_BANTAR_HAN',
  'JAM_BANTAR_HAN',
  // Waktu BA Pencabutan Pembantaran (6)
  'HARI_CABUT_BANTAR',
  'TANGGAL_CABUT_BANTAR',
  'BULAN_CABUT_BANTAR',
  'TAHUN_CABUT_BANTAR',
  'TERBILANG_TAHUN_CABUT_BANTAR',
  'JAM_CABUT_BANTAR',
  // Penahanan Lanjutan (4)
  'NO_SPRIN_HAN_LANJUTAN',
  'TGL_SPRIN_HAN_LANJUTAN',
  'DASAR_HAN_LANJUTAN',
  'ALASAN_HAN_LANJUTAN',
  // Waktu BA Penahanan Lanjutan (6)
  'HARI_HAN_LANJUTAN',
  'TANGGAL_HAN_LANJUTAN',
  'BULAN_HAN_LANJUTAN',
  'TAHUN_HAN_LANJUTAN',
  'TERBILANG_TAHUN_HAN_LANJUTAN',
  'JAM_HAN_LANJUTAN',
  // Tersangka Melarikan Diri (7)
  'HARI_KABUR',
  'TANGGAL_KABUR',
  'BULAN_KABUR',
  'TAHUN_KABUR',
  'TERBILANG_TAHUN_KABUR',
  'JAM_KABUR',
  'KRONOLOGIS_MELARIKAN_DIRI'
];

export const PEMBANTARAN_LANJUTAN_PERSIST_KEYS = [
  ...PEMBANTARAN_LANJUTAN_TAG_KEYS,
  'SISA_HARI_HAN',
  'TGL_MULAI_HAN_LANJUTAN',
  'TGL_AKHIR_HAN_LANJUTAN',
  'TANGGAL_BANTAR_HAN_DATE',
  'TANGGAL_BANTAR_HAN_ISO',
  'JAM_BANTAR_HAN_TIME',
  'TANGGAL_CABUT_BANTAR_DATE',
  'TANGGAL_CABUT_BANTAR_ISO',
  'JAM_CABUT_BANTAR_TIME',
  'TANGGAL_HAN_LANJUTAN_DATE',
  'TANGGAL_HAN_LANJUTAN_ISO',
  'JAM_HAN_LANJUTAN_TIME',
  'TANGGAL_KABUR_DATE',
  'TANGGAL_KABUR_ISO',
  'JAM_KABUR_TIME'
];

const EMPTY_PEMBANTARAN_LANJUTAN_CFG = {
  isPembantaranLanjutanDoc: false,
  subtype: null,
  group: null,
  isHospitalSurat: false,
  isFamilyLetter: false,
  needsMedisRS: false,
  needsDiagnosaAwal: false,
  needsSuratSehat: false,
  needsRawatInapRef: false,
  needsBantarRef: false,
  needsCabutBantarRef: false,
  needsUraianBantar: false,
  needsUraianCabutBantar: false,
  needsHanLanjutan: false,
  needsSprinHanLanjutanRef: false,
  needsKabur: false,
  needsWaktuBA: false,
  baSuffix: null
};

/**
 * Konfigurasi dokumen kelompok Rawat Inap, Pembantaran, Penahanan Lanjutan & Melarikan Diri (14 s.d. 22).
 */
export function getPembantaranLanjutanConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (canon === 'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '14_MOHON_RAWAT_INAP',
      group: 'PEMBANTARAN',
      isHospitalSurat: true,
      needsMedisRS: true,
      needsDiagnosaAwal: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '15_SPRIN_BA_BANTAR',
      group: 'PEMBANTARAN',
      needsMedisRS: true,
      needsDiagnosaAwal: true,
      needsRawatInapRef: true,
      needsUraianBantar: true,
      needsWaktuBA: true,
      baSuffix: 'BANTAR_HAN'
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '16_SURAT_KELUARGA_BANTAR',
      group: 'PEMBANTARAN',
      isFamilyLetter: true,
      needsMedisRS: true,
      needsDiagnosaAwal: true,
      needsRawatInapRef: true,
      needsBantarRef: true
    };
  }
  if (canon === 'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '17_SURAT_AMBIL_RS',
      group: 'PEMBANTARAN',
      isHospitalSurat: true,
      needsMedisRS: true,
      needsSuratSehat: true,
      needsRawatInapRef: true,
      needsBantarRef: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '18_SPRIN_BA_CABUT_BANTAR',
      group: 'PEMBANTARAN',
      needsMedisRS: true,
      needsSuratSehat: true,
      needsBantarRef: true,
      needsUraianCabutBantar: true,
      needsWaktuBA: true,
      baSuffix: 'CABUT_BANTAR'
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '19_SURAT_KELUARGA_CABUT_BANTAR',
      group: 'PEMBANTARAN',
      isFamilyLetter: true,
      needsMedisRS: true,
      needsSuratSehat: true,
      needsBantarRef: true,
      needsCabutBantarRef: true
    };
  }
  if (canon === 'SPRIN_DAN_BA_PENAHANAN_LANJUTAN') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '20_SPRIN_BA_LANJUTAN',
      group: 'LANJUTAN',
      needsHanLanjutan: true,
      needsWaktuBA: true,
      baSuffix: 'HAN_LANJUTAN'
    };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '21_SURAT_KELUARGA_LANJUTAN',
      group: 'LANJUTAN',
      isFamilyLetter: true,
      needsHanLanjutan: true,
      needsSprinHanLanjutanRef: true
    };
  }
  if (canon === 'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI') {
    return {
      ...EMPTY_PEMBANTARAN_LANJUTAN_CFG,
      isPembantaranLanjutanDoc: true,
      subtype: '22_BA_KABUR',
      group: 'KABUR',
      needsKabur: true,
      needsWaktuBA: true,
      baSuffix: 'KABUR'
    };
  }
  return { ...EMPTY_PEMBANTARAN_LANJUTAN_CFG };
}

export function extractCasePembantaranLanjutanRefs(archivedDocs = [], activeCase = {}, targetSuspect = null) {
  const refRoot = (activeCase?.references?.pembantaranLanjutan && typeof activeCase.references.pembantaranLanjutan === 'object')
    ? activeCase.references.pembantaranLanjutan
    : {};
  const subjKey = getSuspectStorageKey(targetSuspect);
  const nameKey = targetSuspect && typeof targetSuspect === 'object'
    ? getSuspectStorageKey(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
    : '';
  const hasScopedObj = Boolean(
    (subjKey && refRoot[subjKey] && typeof refRoot[subjKey] === 'object') ||
    (nameKey && refRoot[nameKey] && typeof refRoot[nameKey] === 'object')
  );
  const scopedRef = hasScopedObj
    ? {
        ...(nameKey && typeof refRoot[nameKey] === 'object' ? refRoot[nameKey] : {}),
        ...(subjKey && typeof refRoot[subjKey] === 'object' ? refRoot[subjKey] : {})
      }
    : (typeof refRoot.NAMA_RUMAH_SAKIT === 'string' || typeof refRoot.DASAR_HAN_LANJUTAN === 'string' || typeof refRoot.KRONOLOGIS_MELARIKAN_DIRI === 'string'
      ? refRoot
      : {});

  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const normSubjId = (targetSuspect && typeof targetSuspect === 'object' && targetSuspect.id)
    ? String(targetSuspect.id).trim()
    : '';
  const normSubjName = (targetSuspect && typeof targetSuspect === 'object')
    ? String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '').trim().toLowerCase().replace(/\s+/g, ' ')
    : '';

  const isPlaceholderStr = (val) => !val || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(val).trim());
  const merged = {};
  PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((k) => {
    const v = scopedRef[k];
    if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
      merged[k] = String(v).trim();
    }
  });

  const matchingDocs = docs
    .filter((d) => {
      if (!d || typeof d !== 'object') return false;
      const rc = String(d.template_code || d.code || '').toUpperCase().trim();
      const rt = String(d.doc_title || d.title || '').toUpperCase().trim();
      if (!getPembantaranLanjutanConfig(rc, rt).isPembantaranLanjutanDoc) return false;
      if (!normSubjId && !normSubjName) return true;
      const ext = extractArchivedDocNumberAndDate(d);
      const tInfo = extractDocTargetSuspectInfo(ext.metaObj || {});
      if (tInfo.ids.length === 0 && tInfo.names.length === 0) return true;
      if (normSubjId && tInfo.ids.includes(normSubjId)) return true;
      if (normSubjName && tInfo.names.map(x => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ')).includes(normSubjName)) {
        return true;
      }
      return false;
    })
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  matchingDocs.forEach((doc) => {
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = ext.metaObj || {};
    PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((k) => {
      const v = mv[k] ?? mv[k.toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
        merged[k] = String(v).trim();
      }
    });
  });

  PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((k) => {
    const v = scopedRef[k];
    if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
      merged[k] = String(v).trim();
    }
  });

  return merged;
}

/**
 * Resolver terpusat 49 tag Rawat Inap, Pembantaran, Penahanan Lanjutan & Melarikan Diri (14 s.d. 22).
 */
export function resolvePembantaranLanjutanTagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  targetSuspect = null,
  pembantaranCfg = EMPTY_PEMBANTARAN_LANJUTAN_CFG,
  effectiveNomorSurat = '',
  effectiveTanggalSurat = '',
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const isPlaceholderStr = (val) => {
    if (val === null || val === undefined) return true;
    const s = String(val).trim();
    return s === '' || s === '-' || /^(\.{2,}|\u2026+)$/.test(s) || /^(null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null && !isPlaceholderStr(v)) {
        return String(v).trim();
      }
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val || isPlaceholderStr(val)) return '';
    return forFormUi ? (toIsoDateString(val) || String(val).trim()) : formatTanggalIndonesia(val);
  };

  const savedState = extractCasePembantaranLanjutanRefs(archivedDocs, activeCase, targetSuspect);
  const pickField = (keyUpper) => pickFirstClean(
    cleanInput[keyUpper],
    cleanInput[keyUpper.toLowerCase()],
    savedState[keyUpper]
  );

  // Rujukan Arsip per-tersangka: 14, 17(Keluar Han), 15(Bantar), 18(Cabut Bantar), 20(Han Lanjutan)
  const rawatInapRef = getDokumenRef(archivedDocs, [
    'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
    '14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
    'S-12'
  ], targetSuspect);
  const sprinKeluarHanRef = getDokumenRef(archivedDocs, [
    'SPRIN_KELUAR_HAN',
    'SP_KELUAR_HAN',
    'SPRIN_KELUAR_HAN_DAN_BA',
    'BA_KELUAR_HAN',
    '17_SPRIN_PENGELUARAN_HAN_DAN_BA',
    '17._SPRIN_PENGELUARAN_HAN_DAN_BA'
  ], targetSuspect);
  const sprinBantarRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
    '15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
    'S-12.1',
    'S-12.2'
  ], targetSuspect);
  const sprinCabutBantarRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
    '18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
    'S-12.5',
    'S-12.6'
  ], targetSuspect);
  const sprinHanLanjutanRef = getDokumenRef(archivedDocs, [
    'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
    '20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
    'S-13',
    'S-13.1'
  ], targetSuspect);

  // 1. Data Medis & Rawat Inap (12 tag)
  const namaRumahSakit = pickField('NAMA_RUMAH_SAKIT');
  const alamatRumahSakit = pickField('ALAMAT_RUMAH_SAKIT');
  const namaDokter = pickField('NAMA_DOKTER');
  const hasilDiagnosaDokter = pickField('HASIL_DIAGNOSA_DOKTER');
  const noSuratDokter = pickField('NO_SURAT_DOKTER');
  const tglSuratDokter = fmtDate(pickField('TGL_SURAT_DOKTER'));
  const noSuratDokterSehat = pickField('NO_SURAT_DOKTER_SEHAT');
  const tglSuratDokterSehat = fmtDate(pickField('TGL_SURAT_DOKTER_SEHAT'));
  const noSuratRawatInap = pickFirstClean(
    cleanInput.NO_SURAT_RAWAT_INAP,
    cleanInput.no_surat_rawat_inap,
    pembantaranCfg.subtype === '14_MOHON_RAWAT_INAP' ? effectiveNomorSurat : '',
    rawatInapRef.docNo,
    savedState.NO_SURAT_RAWAT_INAP
  );
  const tglSuratRawatInap = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_RAWAT_INAP,
    cleanInput.tgl_surat_rawat_inap,
    pembantaranCfg.subtype === '14_MOHON_RAWAT_INAP' ? effectiveTanggalSurat : '',
    rawatInapRef.rawDate || rawatInapRef.formattedDate,
    savedState.TGL_SURAT_RAWAT_INAP
  ));
  const tglMulaiRawatInap = fmtDate(pickField('TGL_MULAI_RAWAT_INAP'));
  const tglSelesaiRawatInap = fmtDate(pickField('TGL_SELESAI_RAWAT_INAP'));

  // 2. Rujukan & Uraian Pembantaran / Pengeluaran (8 tag)
  const noSprinKeluarHan = pickFirstClean(
    cleanInput.NO_SPRIN_KELUAR_HAN,
    cleanInput.no_sprin_keluar_han,
    sprinKeluarHanRef.docNo,
    savedState.NO_SPRIN_KELUAR_HAN
  );
  const tglSprinKeluarHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_KELUAR_HAN,
    cleanInput.tgl_sprin_keluar_han,
    sprinKeluarHanRef.rawDate || sprinKeluarHanRef.formattedDate,
    savedState.TGL_SPRIN_KELUAR_HAN
  ));
  const noSprinBantarHan = pickFirstClean(
    cleanInput.NO_SPRIN_BANTAR_HAN,
    cleanInput.no_sprin_bantar_han,
    pembantaranCfg.subtype === '15_SPRIN_BA_BANTAR' ? effectiveNomorSurat : '',
    sprinBantarRef.docNo,
    savedState.NO_SPRIN_BANTAR_HAN
  );
  const tglSprinBantarHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_BANTAR_HAN,
    cleanInput.tgl_sprin_bantar_han,
    pembantaranCfg.subtype === '15_SPRIN_BA_BANTAR' ? effectiveTanggalSurat : '',
    sprinBantarRef.rawDate || sprinBantarRef.formattedDate,
    savedState.TGL_SPRIN_BANTAR_HAN
  ));
  const noSprinCabutBantarHan = pickFirstClean(
    cleanInput.NO_SPRIN_CABUT_BANTAR_HAN,
    cleanInput.no_sprin_cabut_bantar_han,
    pembantaranCfg.subtype === '18_SPRIN_BA_CABUT_BANTAR' ? effectiveNomorSurat : '',
    sprinCabutBantarRef.docNo,
    savedState.NO_SPRIN_CABUT_BANTAR_HAN
  );
  const tglSprinCabutBantarHan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_CABUT_BANTAR_HAN,
    cleanInput.tgl_sprin_cabut_bantar_han,
    pembantaranCfg.subtype === '18_SPRIN_BA_CABUT_BANTAR' ? effectiveTanggalSurat : '',
    sprinCabutBantarRef.rawDate || sprinCabutBantarRef.formattedDate,
    savedState.TGL_SPRIN_CABUT_BANTAR_HAN
  ));
  const uraianBantarHan = pickField('URAIAN_BANTAR_HAN');
  const uraianCabutBantar = pickField('URAIAN_CABUT_BANTAR');

  // 3, 4, 6, 7. Waktu BA BANTAR_HAN, CABUT_BANTAR, HAN_LANJUTAN, KABUR
  const resolveTahap4BA = (suffix, refPayload) => {
    const tglInput = pickFirstClean(
      cleanInput[`TANGGAL_${suffix}_DATE`],
      cleanInput[`tanggal_${suffix.toLowerCase()}_date`],
      cleanInput[`TANGGAL_${suffix}_ISO`],
      toIsoDateString(cleanInput[`TANGGAL_${suffix}`]) ? cleanInput[`TANGGAL_${suffix}`] : '',
      savedState[`TANGGAL_${suffix}_DATE`],
      savedState[`TANGGAL_${suffix}_ISO`],
      refPayload?.metaObj?.[`TANGGAL_${suffix}_DATE`],
      refPayload?.rawDate
    );
    const jamInput = pickFirstClean(
      cleanInput[`JAM_${suffix}_TIME`],
      cleanInput[`jam_${suffix.toLowerCase()}_time`],
      cleanInput[`JAM_${suffix}`],
      cleanInput[`jam_${suffix.toLowerCase()}`],
      savedState[`JAM_${suffix}_TIME`],
      refPayload?.metaObj?.[`JAM_${suffix}_TIME`],
      '10:00'
    );
    return buildWaktuBATags(tglInput, jamInput, suffix, activeRawDate);
  };

  const baKaburRef = getDokumenRef(archivedDocs, [
    'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
    '22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
    'S-7.1'
  ], targetSuspect);

  const waktuBantarTags = resolveTahap4BA('BANTAR_HAN', sprinBantarRef);
  const waktuCabutBantarTags = resolveTahap4BA('CABUT_BANTAR', sprinCabutBantarRef);
  const waktuHanLanjutanTags = resolveTahap4BA('HAN_LANJUTAN', sprinHanLanjutanRef);
  const waktuKaburTags = resolveTahap4BA('KABUR', baKaburRef);

  // 5. Penahanan Lanjutan (4 tag)
  const noSprinHanLanjutan = pickFirstClean(
    cleanInput.NO_SPRIN_HAN_LANJUTAN,
    cleanInput.no_sprin_han_lanjutan,
    pembantaranCfg.subtype === '20_SPRIN_BA_LANJUTAN' ? effectiveNomorSurat : '',
    sprinHanLanjutanRef.docNo,
    savedState.NO_SPRIN_HAN_LANJUTAN
  );
  const tglSprinHanLanjutan = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_HAN_LANJUTAN,
    cleanInput.tgl_sprin_han_lanjutan,
    pembantaranCfg.subtype === '20_SPRIN_BA_LANJUTAN' ? effectiveTanggalSurat : '',
    sprinHanLanjutanRef.rawDate || sprinHanLanjutanRef.formattedDate,
    savedState.TGL_SPRIN_HAN_LANJUTAN
  ));

  const explicitDasarLanjutan = pickField('DASAR_HAN_LANJUTAN');
  let autoDasarLanjutan = '';
  if (!explicitDasarLanjutan) {
    if (sprinCabutBantarRef.found && sprinCabutBantarRef.docNo) {
      autoDasarLanjutan = `Surat Perintah Pencabutan Pembantaran Penahanan Nomor: ${sprinCabutBantarRef.docNo}${sprinCabutBantarRef.formattedDate ? `, tanggal ${sprinCabutBantarRef.formattedDate}` : ''}`;
    } else {
      const sprinCabutTangguhRef = getDokumenRef(archivedDocs, [
        'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
        '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
        'S-9.5'
      ], targetSuspect);
      if (sprinCabutTangguhRef.found && sprinCabutTangguhRef.docNo) {
        autoDasarLanjutan = `Surat Perintah Pencabutan Penangguhan Penahanan Nomor: ${sprinCabutTangguhRef.docNo}${sprinCabutTangguhRef.formattedDate ? `, tanggal ${sprinCabutTangguhRef.formattedDate}` : ''}`;
      } else if (baKaburRef.found && baKaburRef.docNo) {
        autoDasarLanjutan = `Berita Acara Tersangka Melarikan Diri Nomor: ${baKaburRef.docNo}${baKaburRef.formattedDate ? `, tanggal ${baKaburRef.formattedDate}` : ''}`;
      }
    }
  }
  const dasarHanLanjutan = explicitDasarLanjutan || autoDasarLanjutan;
  const alasanHanLanjutan = pickField('ALASAN_HAN_LANJUTAN');

  // 7. Kronologis Melarikan Diri
  const kronologisMelarikanDiri = pickField('KRONOLOGIS_MELARIKAN_DIRI');

  return {
    NAMA_RUMAH_SAKIT: namaRumahSakit,
    ALAMAT_RUMAH_SAKIT: alamatRumahSakit,
    NAMA_DOKTER: namaDokter,
    HASIL_DIAGNOSA_DOKTER: hasilDiagnosaDokter,
    NO_SURAT_DOKTER: noSuratDokter,
    TGL_SURAT_DOKTER: tglSuratDokter,
    NO_SURAT_DOKTER_SEHAT: noSuratDokterSehat,
    TGL_SURAT_DOKTER_SEHAT: tglSuratDokterSehat,
    NO_SURAT_RAWAT_INAP: noSuratRawatInap,
    TGL_SURAT_RAWAT_INAP: tglSuratRawatInap,
    TGL_MULAI_RAWAT_INAP: tglMulaiRawatInap,
    TGL_SELESAI_RAWAT_INAP: tglSelesaiRawatInap,
    NO_SPRIN_KELUAR_HAN: noSprinKeluarHan,
    TGL_SPRIN_KELUAR_HAN: tglSprinKeluarHan,
    NO_SPRIN_BANTAR_HAN: noSprinBantarHan,
    TGL_SPRIN_BANTAR_HAN: tglSprinBantarHan,
    NO_SPRIN_CABUT_BANTAR_HAN: noSprinCabutBantarHan,
    TGL_SPRIN_CABUT_BANTAR_HAN: tglSprinCabutBantarHan,
    URAIAN_BANTAR_HAN: uraianBantarHan,
    URAIAN_CABUT_BANTAR: uraianCabutBantar,
    ...waktuBantarTags,
    ...waktuCabutBantarTags,
    NO_SPRIN_HAN_LANJUTAN: noSprinHanLanjutan,
    TGL_SPRIN_HAN_LANJUTAN: tglSprinHanLanjutan,
    DASAR_HAN_LANJUTAN: dasarHanLanjutan,
    ALASAN_HAN_LANJUTAN: alasanHanLanjutan,
    ...waktuHanLanjutanTags,
    ...waktuKaburTags,
    KRONOLOGIS_MELARIKAN_DIRI: kronologisMelarikanDiri
  };
}

/**
 * TAHAP 5: Kelompok Penghentian Penyidikan (SP3) & Keadilan Restoratif (23 s.d. 34 — 8 Tag Baru)
 */
export const TAHAP_1_TAG_KEYS = [
  'NO_SPRIN_KAP',
  'TGL_SPRIN_KAP',
  'NO_SPRIN_LEPAS_KAP',
  'TGL_SPRIN_LEPAS_KAP',
  'HARI_LEPAS_KAP',
  'TANGGAL_LEPAS_KAP',
  'BULAN_LEPAS_KAP',
  'TAHUN_LEPAS_KAP',
  'TERBILANG_TAHUN_LEPAS_KAP',
  'JAM_LEPAS_KAP',
  'NAMA_SAKSI_1',
  'TTL_SAKSI_1',
  'PEKERJAAN_SAKSI_1',
  'KEWARGANEGARAAN_SAKSI_1',
  'AGAMA_SAKSI_1',
  'ALAMAT_SAKSI_1',
  'NAMA_SAKSI_2',
  'TTL_SAKSI_2',
  'PEKERJAAN_SAKSI_2',
  'KEWARGANEGARAAN_SAKSI_2',
  'AGAMA_SAKSI_2',
  'ALAMAT_SAKSI_2',
  'HARI_HAN_PU',
  'TANGGAL_HAN_PU',
  'BULAN_HAN_PU',
  'TAHUN_HAN_PU',
  'TERBILANG_TAHUN_HAN_PU',
  'JAM_HAN_PU',
  'TEMPAT_HAN_PU',
  'TEMPAT_AKHIR_HAN'
];

export const PENGGELEDAHAN_TAG_KEYS = [
  'HARI_GELEDAH',
  'TANGGAL_GELEDAH',
  'BULAN_GELEDAH',
  'TAHUN_GELEDAH',
  'TERBILANG_TAHUN_GELEDAH',
  'JAM_GELEDAH',
  'LOKASI_GELEDAH',
  'URAIAN_HASIL_GELEDAH',
  'NO_SPRIN_GELEDAH',
  'TGL_SPRIN_GELEDAH',
  'TGL_BA_GELEDAH',
  'NO_SURAT_IZIN_GELEDAH',
  'TGL_SURAT_IZIN_GELEDAH',
  'NO_TAP_IZIN_GELEDAH',
  'TGL_TAP_IZIN_GELEDAH',
  'NAMA_PENGHUNI_GELEDAH',
  'NIK_PENGHUNI_GELEDAH',
  'TTL_PENGHUNI_GELEDAH',
  'PEKERJAAN_PENGHUNI_GELEDAH',
  'KEWARGANEGARAAN_PENGHUNI_GELEDAH',
  'AGAMA_PENGHUNI_GELEDAH',
  'ALAMAT_PENGHUNI_GELEDAH',
  'JABATAN_SAKSI_1',
  'JABATAN_SAKSI_2'
];

export const PENGHENTIAN_RJ_TAG_KEYS = [
  'ALASAN_PENGHENTIAN_SIDIK',
  'TGL_GELAR_BERSAMA_PU',
  'NO_TAP_HENTI_LIDIK',
  'TGL_TAP_HENTI_LIDIK',
  'JENIS_KELAMIN_PELAPOR',
  'TTL_PELAPOR',
  'PEKERJAAN_PELAPOR',
  'ALAMAT_PELAPOR'
];

export const PENGHENTIAN_RJ_PERSIST_KEYS = [
  ...PENGHENTIAN_RJ_TAG_KEYS,
  'NO_SP_HENTI_SIDIK',
  'TGL_SP_HENTI_SIDIK',
  'NO_TAP_HENTI_SIDIK',
  'TGL_TAP_HENTI_SIDIK',
  'NO_TAP_CABUT_HENTI_SIDIK',
  'TGL_TAP_CABUT_HENTI_SIDIK',
  'NO_PUTUSAN_PRAPID',
  'TGL_PUTUSAN_PRAPID'
];

export const PASAL_24_ALASAN_PENGHENTIAN_OPTIONS = [
  'tidak terdapat cukup alat bukti',
  'peristiwa tersebut bukan merupakan tindak pidana',
  'penyidikan dihentikan demi hukum',
  'terdapat putusan pengadilan berkekuatan hukum tetap atas perkara yang sama',
  'kedaluarsa',
  'tersangka meninggal dunia',
  'ditariknya pengaduan pada tindak pidana aduan',
  'tercapainya penyelesaian perkara melalui mekanisme keadilan restoratif',
  'tersangka membayar maksimum pidana denda kategori II',
  'tersangka membayar maksimum pidana denda kategori IV'
];

export const AUDIT_NEW_DOCS_43 = [
  // Tahap 1 (9)
  { tahap: 1, code: '10.1_SPRIN_TUGAS_PENANGKAPAN', canonical: 'SPGAS_KAP' },
  { tahap: 1, code: '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA', canonical: 'SPRIN_LEPAS_KAP_DAN_BA' },
  { tahap: 1, code: '10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA' },
  { tahap: 1, code: '10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA' },
  { tahap: 1, code: '13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA' },
  { tahap: 1, code: '14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA' },
  { tahap: 1, code: '14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA' },
  { tahap: 1, code: '14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA' },
  { tahap: 1, code: '14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA' },
  // Tahap 2 (5)
  { tahap: 2, code: '01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN', canonical: 'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN' },
  { tahap: 2, code: '02_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK', canonical: 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK' },
  { tahap: 2, code: '03_SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN', canonical: 'SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN' },
  { tahap: 2, code: '04_SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN', canonical: 'SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN' },
  { tahap: 2, code: '05_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN', canonical: 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN' },
  // Tahap 3 (8)
  { tahap: 3, code: '06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN', canonical: 'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN' },
  { tahap: 3, code: '07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN', canonical: 'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN' },
  { tahap: 3, code: '08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN', canonical: 'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN' },
  { tahap: 3, code: '09_SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA' },
  { tahap: 3, code: '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN', canonical: 'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN' },
  { tahap: 3, code: '11_SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA' },
  { tahap: 3, code: '12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN', canonical: 'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN' },
  { tahap: 3, code: '13_SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA' },
  // Tahap 4 (9)
  { tahap: 4, code: '14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS', canonical: 'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS' },
  { tahap: 4, code: '15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN', canonical: 'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN' },
  { tahap: 4, code: '16_SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA' },
  { tahap: 4, code: '17_SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP', canonical: 'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP' },
  { tahap: 4, code: '18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN', canonical: 'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN' },
  { tahap: 4, code: '19_SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA' },
  { tahap: 4, code: '20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN', canonical: 'SPRIN_DAN_BA_PENAHANAN_LANJUTAN' },
  { tahap: 4, code: '21_SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA', canonical: 'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA' },
  { tahap: 4, code: '22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI', canonical: 'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI' },
  // Tahap 5 (12)
  { tahap: 5, code: '23_SPRIN_PENGHENTIAN_PENYIDIKAN', canonical: 'SPRIN_PENGHENTIAN_PENYIDIKAN' },
  { tahap: 5, code: '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN', canonical: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' },
  { tahap: 5, code: '25_SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU', canonical: 'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU' },
  { tahap: 5, code: '26_SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN', canonical: 'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN' },
  { tahap: 5, code: '27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN', canonical: 'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN' },
  { tahap: 5, code: '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU', canonical: 'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' },
  { tahap: 5, code: '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU', canonical: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' },
  { tahap: 5, code: '30_SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU', canonical: 'SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU' },
  { tahap: 5, code: '31_SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF', canonical: 'SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF' },
  { tahap: 5, code: '32_SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ', canonical: 'SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ' },
  { tahap: 5, code: '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF', canonical: 'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF' },
  { tahap: 5, code: '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ', canonical: 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ' }
];

export const AUDIT_NEW_TAGS_163 = [
  ...TAHAP_1_TAG_KEYS,
  ...PENGGELEDAHAN_TAG_KEYS,
  ...PENANGGUHAN_ALIH_TAG_KEYS,
  ...PEMBANTARAN_LANJUTAN_TAG_KEYS,
  ...PENGHENTIAN_RJ_TAG_KEYS
];

const EMPTY_PENGHENTIAN_RJ_CFG = Object.freeze({
  isPenghentianRjDoc: false,
  subtype: null,
  group: null,
  isKejaksaanSurat: false,
  needsAlasanPenghentian: false,
  needsTglGelarBersamaPu: false,
  needsPrapidPencabutan: false,
  needsPelaporIdentity: false,
  needsTapHentiLidikRef: false,
  needsInvestigatorSlotCleanup: false
});

export function getPenghentianRjConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  const map = {
    SPRIN_PENGHENTIAN_PENYIDIKAN: {
      subtype: '23_SPRIN_HENTI',
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: true
    },
    SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN: {
      subtype: '24_TAP_HENTI',
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: false
    },
    SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU: {
      subtype: '25_SURAT_PU_HENTI',
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: true,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: false
    },
    SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: {
      subtype: '26_SPRIN_CABUT_HENTI',
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: true,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: true
    },
    SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: {
      subtype: '27_TAP_CABUT_HENTI',
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: true,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: false
    },
    SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: {
      subtype: '28_SPRIN_HENTI_GELAR',
      group: 'GELAR_BERSAMA_PU',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: true,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: true
    },
    SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: {
      subtype: '29_TAP_HENTI_GELAR',
      group: 'GELAR_BERSAMA_PU',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: true,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: false
    },
    SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU: {
      subtype: '30_SURAT_PU_HENTI_GELAR',
      group: 'GELAR_BERSAMA_PU',
      isKejaksaanSurat: true,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: true,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: false
    },
    SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF: {
      subtype: '31_SPRIN_HENTI_LIDIK_RJ',
      group: 'RESTORATIF_LIDIK',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: true,
      needsInvestigatorSlotCleanup: true
    },
    SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ: {
      subtype: '32_TAP_HENTI_LIDIK_RJ',
      group: 'RESTORATIF_LIDIK',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: true,
      needsTapHentiLidikRef: true,
      needsInvestigatorSlotCleanup: false
    },
    SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF: {
      subtype: '33_SPRIN_HENTI_SIDIK_RJ',
      group: 'RESTORATIF_SIDIK',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: true,
      needsInvestigatorSlotCleanup: true
    },
    SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ: {
      subtype: '34_TAP_HENTI_SIDIK_RJ',
      group: 'RESTORATIF_SIDIK',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: false,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: true,
      needsTapHentiLidikRef: true,
      needsInvestigatorSlotCleanup: false
    }
  };

  if (map[canon]) {
    return { isPenghentianRjDoc: true, ...map[canon] };
  }
  if (canon === 'SP_HENTI_SIDIK' || canon === 'TAP_HENTI_SIDIK') {
    return {
      isPenghentianRjDoc: true,
      subtype: canon,
      group: 'UMUM_PENCABUTAN',
      isKejaksaanSurat: false,
      needsAlasanPenghentian: true,
      needsTglGelarBersamaPu: false,
      needsPrapidPencabutan: false,
      needsPelaporIdentity: false,
      needsTapHentiLidikRef: false,
      needsInvestigatorSlotCleanup: canon === 'SP_HENTI_SIDIK'
    };
  }
  return { ...EMPTY_PENGHENTIAN_RJ_CFG };
}

export function extractPelaporProfileFromCase(activeCase = {}) {
  const c = activeCase && typeof activeCase === 'object' ? activeCase : {};
  const refs = c.references && typeof c.references === 'object' ? c.references : {};
  const dumas = (c.dumas && typeof c.dumas === 'object' ? c.dumas : refs.dumas) || {};
  const firstPelaporList =
    (Array.isArray(c.pelapor_list) && c.pelapor_list[0]) ||
    (Array.isArray(refs.pelapor_list) && refs.pelapor_list[0]) ||
    (Array.isArray(c.victims) && c.victims[0]) ||
    (Array.isArray(refs.victims) && refs.victims[0]) ||
    null;

  const pickVal = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null) {
        const s = String(v).trim();
        if (s && s !== '-' && !/^(\.{2,}|\u2026+|null|undefined)$/i.test(s)) return s;
      }
    }
    return '';
  };

  const nama = pickVal(
    firstPelaporList?.nama,
    firstPelaporList?.nama_lengkap,
    firstPelaporList?.name,
    c.nama_pelapor,
    c.pelapor_name,
    dumas.nama_pelapor,
    dumas.pelapor_name
  );
  const jenis_kelamin = pickVal(
    firstPelaporList?.jenis_kelamin,
    firstPelaporList?.jk,
    c.pelapor_jk,
    c.pelapor_jenis_kelamin,
    refs.pelapor_jk,
    refs.pelapor_jenis_kelamin,
    dumas.pelapor_jk,
    dumas.pelapor_jenis_kelamin
  );
  const rawTempatLahir = pickVal(
    firstPelaporList?.tempat_lahir,
    c.pelapor_tempat_lahir,
    refs.pelapor_tempat_lahir,
    dumas.pelapor_tempat_lahir
  );
  const rawTglLahir = pickVal(
    firstPelaporList?.tanggal_lahir,
    firstPelaporList?.tgl_lahir,
    c.pelapor_tanggal_lahir,
    c.pelapor_tgl_lahir,
    refs.pelapor_tanggal_lahir,
    dumas.pelapor_tanggal_lahir
  );
  const ttlCombined = (rawTempatLahir && rawTglLahir)
    ? `${rawTempatLahir}, ${formatTanggalIndonesia(rawTglLahir)}`
    : '';
  const ttl = pickVal(
    firstPelaporList?.ttl,
    c.pelapor_ttl,
    refs.pelapor_ttl,
    dumas.pelapor_ttl,
    ttlCombined,
    rawTempatLahir
  );
  const pekerjaan = pickVal(
    firstPelaporList?.pekerjaan,
    c.pelapor_pekerjaan,
    refs.pelapor_pekerjaan,
    dumas.pelapor_pekerjaan
  );
  const alamat = pickVal(
    firstPelaporList?.alamat,
    c.pelapor_alamat,
    refs.pelapor_alamat,
    dumas.pelapor_alamat
  );

  return {
    nama,
    jenis_kelamin,
    ttl,
    pekerjaan,
    alamat,
    isIncomplete: !jenis_kelamin || !ttl || !pekerjaan || !alamat
  };
}

function extractCasePenghentianRjRefs(archivedDocs = [], activeCase = {}) {
  const refRoot = (activeCase?.references?.penghentianRj && typeof activeCase.references.penghentianRj === 'object')
    ? activeCase.references.penghentianRj
    : {};
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const isPlaceholderStr = (val) => !val || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(val).trim());
  const merged = {};

  const matchingDocs = docs
    .filter((d) => {
      if (!d || typeof d !== 'object') return false;
      const rc = String(d.template_code || d.code || '').toUpperCase().trim();
      const rt = String(d.doc_title || d.title || d.judul || '').toUpperCase().trim();
      return getPenghentianRjConfig(rc, rt).isPenghentianRjDoc || rc === 'SPRIN_SIDIK_LANJUTAN';
    })
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  matchingDocs.forEach((doc) => {
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = ext.metaObj || {};
    PENGHENTIAN_RJ_PERSIST_KEYS.forEach((k) => {
      const v = mv[k] ?? mv[k.toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
        merged[k] = String(v).trim();
      }
    });
  });

  PENGHENTIAN_RJ_PERSIST_KEYS.forEach((k) => {
    const v = refRoot[k];
    if (v !== undefined && v !== null && String(v).trim() && !isPlaceholderStr(v)) {
      merged[k] = String(v).trim();
    }
  });

  return merged;
}

/**
 * Resolver terpusat 8 tag baru Penghentian Penyidikan & Keadilan Restoratif + sinkronisasi rujukan SP3 & Praperadilan.
 */
export function resolvePenghentianRjTagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  penghentianCfg = EMPTY_PENGHENTIAN_RJ_CFG,
  effectiveNomorSurat = '',
  effectiveTanggalSurat = '',
  fallbackRawGelarPerkara = '',
  forFormUi = false
} = {}) {
  const isPlaceholderStr = (val) => {
    if (val === null || val === undefined) return true;
    const s = String(val).trim();
    return s === '' || s === '-' || /^(\.{2,}|\u2026+)$/.test(s) || /^(null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null && !isPlaceholderStr(v)) {
        return String(v).trim();
      }
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val || isPlaceholderStr(val)) return '';
    return forFormUi ? (toIsoDateString(val) || String(val).trim()) : formatTanggalIndonesia(val);
  };

  const savedState = extractCasePenghentianRjRefs(archivedDocs, activeCase);
  const pelaporProfile = extractPelaporProfileFromCase(activeCase);

  const spHentiRef = getDokumenRef(archivedDocs, [
    'SPRIN_PENGHENTIAN_PENYIDIKAN',
    '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    'SP_HENTI_SIDIK',
    'SPRIN_HENTI_SIDIK',
    'SP3'
  ]);
  const tapHentiRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    'TAP_HENTI_SIDIK',
    'KETETAPAN_HENTI_SIDIK'
  ]);
  const tapCabutHentiRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    '27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'TAP_CABUT_HENTI_SIDIK',
    'S-1.9'
  ]);
  const tapHentiLidikRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ',
    '32_SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ',
    'TAP_HENTI_LIDIK_RJ',
    'TAP_HENTI_LIDIK',
    'A-15.1',
    'A.15.1'
  ]);
  const gelarArchRef = getDokumenRef(archivedDocs, ['GELAR_PERKARA', 'LAPORAN_HASIL_GELAR_PERKARA', 'LHP_GELAR']);

  const isThisSprinHenti =
    penghentianCfg.subtype === '23_SPRIN_HENTI' ||
    penghentianCfg.subtype === '28_SPRIN_HENTI_GELAR' ||
    penghentianCfg.subtype === '33_SPRIN_HENTI_SIDIK_RJ' ||
    penghentianCfg.subtype === 'SP_HENTI_SIDIK';
  const isThisTapHenti =
    penghentianCfg.subtype === '24_TAP_HENTI' ||
    penghentianCfg.subtype === '29_TAP_HENTI_GELAR' ||
    penghentianCfg.subtype === '34_TAP_HENTI_SIDIK_RJ' ||
    penghentianCfg.subtype === 'TAP_HENTI_SIDIK';

  const alasanPenghentianSidik = pickFirstClean(
    cleanInput.ALASAN_PENGHENTIAN_SIDIK,
    cleanInput.alasan_penghentian_sidik,
    savedState.ALASAN_PENGHENTIAN_SIDIK,
    activeCase?.alasan_penghentian_sidik,
    activeCase?.references?.alasan_penghentian_sidik
  );
  const tglGelarBersamaPu = fmtDate(pickFirstClean(
    cleanInput.TGL_GELAR_BERSAMA_PU,
    cleanInput.tgl_gelar_bersama_pu,
    cleanInput.TANGGAL_GELAR_BERSAMA_PU,
    cleanInput.tanggal_gelar_bersama_pu,
    savedState.TGL_GELAR_BERSAMA_PU,
    fallbackRawGelarPerkara,
    cleanInput.TANGGAL_GELAR_PERKARA,
    cleanInput.TGL_GELAR_PERKARA,
    gelarArchRef.rawDate || gelarArchRef.formattedDate,
    activeCase?.tgl_gelar_perkara,
    activeCase?.references?.tgl_gelar_perkara
  ));

  const noTapHentiLidik = pickFirstClean(
    cleanInput.NO_TAP_HENTI_LIDIK,
    cleanInput.no_tap_henti_lidik,
    cleanInput.NOMOR_TAP_HENTI_LIDIK,
    penghentianCfg.subtype === '32_TAP_HENTI_LIDIK_RJ' ? effectiveNomorSurat : '',
    tapHentiLidikRef.docNo,
    savedState.NO_TAP_HENTI_LIDIK,
    activeCase?.no_tap_henti_lidik
  );
  const tglTapHentiLidik = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_HENTI_LIDIK,
    cleanInput.tgl_tap_henti_lidik,
    cleanInput.TANGGAL_TAP_HENTI_LIDIK,
    penghentianCfg.subtype === '32_TAP_HENTI_LIDIK_RJ' ? effectiveTanggalSurat : '',
    tapHentiLidikRef.rawDate || tapHentiLidikRef.formattedDate,
    savedState.TGL_TAP_HENTI_LIDIK,
    activeCase?.tgl_tap_henti_lidik
  ));

  const jenisKelaminPelapor = pickFirstClean(
    cleanInput.JENIS_KELAMIN_PELAPOR,
    cleanInput.jenis_kelamin_pelapor,
    cleanInput.PELAPOR_JENIS_KELAMIN,
    cleanInput.pelapor_jenis_kelamin,
    cleanInput.PELAPOR_JK,
    savedState.JENIS_KELAMIN_PELAPOR,
    pelaporProfile.jenis_kelamin
  );
  const ttlPelapor = pickFirstClean(
    cleanInput.TTL_PELAPOR,
    cleanInput.ttl_pelapor,
    cleanInput.PELAPOR_TTL,
    cleanInput.pelapor_ttl,
    savedState.TTL_PELAPOR,
    pelaporProfile.ttl
  );
  const pekerjaanPelapor = pickFirstClean(
    cleanInput.PEKERJAAN_PELAPOR,
    cleanInput.pekerjaan_pelapor,
    cleanInput.PELAPOR_PEKERJAAN,
    cleanInput.pelapor_pekerjaan,
    savedState.PEKERJAAN_PELAPOR,
    pelaporProfile.pekerjaan
  );
  const alamatPelapor = pickFirstClean(
    cleanInput.ALAMAT_PELAPOR,
    cleanInput.alamat_pelapor,
    cleanInput.PELAPOR_ALAMAT,
    cleanInput.pelapor_alamat,
    savedState.ALAMAT_PELAPOR,
    pelaporProfile.alamat
  );

  // Rujukan SP3 & Praperadilan Sinkronisasi
  const noSpHentiSidik = pickFirstClean(
    cleanInput.NO_SP_HENTI_SIDIK,
    cleanInput.no_sp_henti_sidik,
    cleanInput.NOMOR_SP_HENTI_SIDIK,
    isThisSprinHenti ? effectiveNomorSurat : '',
    spHentiRef.docNo,
    savedState.NO_SP_HENTI_SIDIK,
    activeCase?.no_sp_henti_sidik
  );
  const tglSpHentiSidik = fmtDate(pickFirstClean(
    cleanInput.TGL_SP_HENTI_SIDIK,
    cleanInput.tgl_sp_henti_sidik,
    cleanInput.TANGGAL_SP_HENTI_SIDIK,
    isThisSprinHenti ? effectiveTanggalSurat : '',
    spHentiRef.rawDate || spHentiRef.formattedDate,
    savedState.TGL_SP_HENTI_SIDIK,
    activeCase?.tgl_sp_henti_sidik
  ));

  const noTapHentiSidik = pickFirstClean(
    cleanInput.NO_TAP_HENTI_SIDIK,
    cleanInput.no_tap_henti_sidik,
    cleanInput.NOMOR_TAP_HENTI_SIDIK,
    isThisTapHenti ? effectiveNomorSurat : '',
    tapHentiRef.docNo,
    savedState.NO_TAP_HENTI_SIDIK,
    activeCase?.no_tap_henti_sidik
  );
  const tglTapHentiSidik = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_HENTI_SIDIK,
    cleanInput.tgl_tap_henti_sidik,
    cleanInput.TANGGAL_TAP_HENTI_SIDIK,
    isThisTapHenti ? effectiveTanggalSurat : '',
    tapHentiRef.rawDate || tapHentiRef.formattedDate,
    savedState.TGL_TAP_HENTI_SIDIK,
    activeCase?.tgl_tap_henti_sidik
  ));

  const noTapCabutHentiSidik = pickFirstClean(
    cleanInput.NO_TAP_CABUT_HENTI_SIDIK,
    cleanInput.no_tap_cabut_henti_sidik,
    cleanInput.NOMOR_TAP_CABUT_HENTI_SIDIK,
    penghentianCfg.subtype === '27_TAP_CABUT_HENTI' ? effectiveNomorSurat : '',
    tapCabutHentiRef.docNo,
    savedState.NO_TAP_CABUT_HENTI_SIDIK,
    activeCase?.no_tap_cabut_henti_sidik
  );
  const tglTapCabutHentiSidik = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_CABUT_HENTI_SIDIK,
    cleanInput.tgl_tap_cabut_henti_sidik,
    cleanInput.TANGGAL_TAP_CABUT_HENTI_SIDIK,
    penghentianCfg.subtype === '27_TAP_CABUT_HENTI' ? effectiveTanggalSurat : '',
    tapCabutHentiRef.rawDate || tapCabutHentiRef.formattedDate,
    savedState.TGL_TAP_CABUT_HENTI_SIDIK,
    activeCase?.tgl_tap_cabut_henti_sidik
  ));

  const noPutusanPrapid = pickFirstClean(
    cleanInput.NO_PUTUSAN_PRAPID,
    cleanInput.no_putusan_prapid,
    cleanInput.NOMOR_PUTUSAN_PRAPID,
    cleanInput.nomor_putusan_prapid,
    savedState.NO_PUTUSAN_PRAPID,
    activeCase?.no_putusan_prapid,
    activeCase?.references?.no_putusan_prapid
  );
  const tglPutusanPrapid = fmtDate(pickFirstClean(
    cleanInput.TGL_PUTUSAN_PRAPID,
    cleanInput.tgl_putusan_prapid,
    cleanInput.TANGGAL_PUTUSAN_PRAPID,
    cleanInput.tanggal_putusan_prapid,
    savedState.TGL_PUTUSAN_PRAPID,
    activeCase?.tgl_putusan_prapid,
    activeCase?.references?.tgl_putusan_prapid
  ));

  return {
    ALASAN_PENGHENTIAN_SIDIK: alasanPenghentianSidik,
    TGL_GELAR_BERSAMA_PU: tglGelarBersamaPu,
    NO_TAP_HENTI_LIDIK: noTapHentiLidik,
    TGL_TAP_HENTI_LIDIK: tglTapHentiLidik,
    JENIS_KELAMIN_PELAPOR: jenisKelaminPelapor,
    TTL_PELAPOR: ttlPelapor,
    PEKERJAAN_PELAPOR: pekerjaanPelapor,
    ALAMAT_PELAPOR: alamatPelapor,
    NO_SP_HENTI_SIDIK: noSpHentiSidik,
    TGL_SP_HENTI_SIDIK: tglSpHentiSidik,
    NO_TAP_HENTI_SIDIK: noTapHentiSidik,
    TGL_TAP_HENTI_SIDIK: tglTapHentiSidik,
    NO_TAP_CABUT_HENTI_SIDIK: noTapCabutHentiSidik,
    TGL_TAP_CABUT_HENTI_SIDIK: tglTapCabutHentiSidik,
    NO_PUTUSAN_PRAPID: noPutusanPrapid,
    TGL_PUTUSAN_PRAPID: tglPutusanPrapid
  };
}

// ============================================================================
// KELOMPOK TAHAP 6: HELPER IDENTITAS 11-BUTIR & 11 DOKUMEN TAMBAHAN (120+ TAG)
// ============================================================================

export const PERSON_11_SUFFIXES = ['KORBAN', 'SAKSI', 'PIHAK', 'PENGUASA'];

export const PERSON_11_FIELD_DEFS = [
  { field: 'nama', aliases: ['nama_lengkap', 'name'] },
  { field: 'nik', aliases: ['no_ktp', 'no_identitas', 'nomor_identitas', 'ktp'] },
  { field: 'kewarganegaraan', aliases: ['warga_negara', 'kebangsaan'] },
  { field: 'jenis_kelamin', aliases: ['jk', 'kelamin', 'gender'] },
  { field: 'ttl', aliases: ['tempat_tanggal_lahir', 'tempat_tgl_lahir'] },
  { field: 'umur', aliases: ['usia'] },
  { field: 'pekerjaan', aliases: ['kerja', 'profesi'] },
  { field: 'pendidikan', aliases: ['pendidikan_terakhir'] },
  { field: 'agama', aliases: ['kepercayaan'] },
  { field: 'status_kawin', aliases: ['status_pernikahan', 'status_nikah', 'pernikahan'] },
  { field: 'alamat', aliases: ['alamat_lengkap', 'domisili', 'tempat_tinggal'] }
];

/**
 * Helper reusable membangun 11 tag standar identitas pihak berdasarkan suffix:
 * NAMA_${suffix}, NIK_${suffix}, KEWARGANEGARAAN_${suffix}, JENIS_KELAMIN_${suffix},
 * TTL_${suffix}, UMUR_${suffix}, PEKERJAAN_${suffix}, PENDIDIKAN_${suffix},
 * AGAMA_${suffix}, STATUS_KAWIN_${suffix}, ALAMAT_${suffix}.
 */
export function buildPerson11Tags(personObj = {}, suffix = '') {
  const cleanSuffix = String(suffix || '')
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (!cleanSuffix) return {};

  const src = personObj && typeof personObj === 'object' ? personObj : {};
  const isCleanVal = (v) => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    return Boolean(s) && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(s);
  };
  const pickAttr = (field, aliases = []) => {
    for (const k of [field, field.toUpperCase(), ...aliases, ...aliases.map((a) => a.toUpperCase())]) {
      if (isCleanVal(src[k])) return String(src[k]).trim();
    }
    return '';
  };

  let derivedTtl = pickAttr('ttl', ['tempat_tanggal_lahir', 'tempat_tgl_lahir']);
  if (!derivedTtl) {
    const tmp = pickAttr('tempat_lahir', []);
    const tgl = pickAttr('tgl_lahir', ['tanggal_lahir']);
    if (tmp && tgl) derivedTtl = `${tmp}, ${tgl}`;
    else if (tmp || tgl) derivedTtl = tmp || tgl;
  }

  let derivedUmur = pickAttr('umur', ['usia']);
  if (!derivedUmur && derivedTtl) {
    const yearMatch = derivedTtl.match(/\b(19\d{2}|20[0-2]\d)\b/);
    if (yearMatch) {
      const calcAge = new Date().getFullYear() - Number(yearMatch[1]);
      if (calcAge >= 0 && calcAge <= 120) derivedUmur = `${calcAge} Tahun`;
    }
  }

  const resolvedMap = {
    NAMA: pickAttr('nama', ['nama_lengkap', 'name']),
    NIK: pickAttr('nik', ['no_ktp', 'no_identitas', 'nomor_identitas', 'ktp']),
    KEWARGANEGARAAN: pickAttr('kewarganegaraan', ['warga_negara', 'kebangsaan']),
    JENIS_KELAMIN: pickAttr('jenis_kelamin', ['jk', 'kelamin', 'gender']),
    TTL: derivedTtl,
    UMUR: derivedUmur,
    PEKERJAAN: pickAttr('pekerjaan', ['kerja', 'profesi']),
    PENDIDIKAN: pickAttr('pendidikan', ['pendidikan_terakhir']),
    AGAMA: pickAttr('agama', ['kepercayaan']),
    STATUS_KAWIN: pickAttr('status_kawin', ['status_pernikahan', 'status_nikah', 'pernikahan']),
    ALAMAT: pickAttr('alamat', ['alamat_lengkap', 'domisili', 'tempat_tinggal'])
  };

  const out = {};
  Object.entries(resolvedMap).forEach(([prefixKey, val]) => {
    out[`${prefixKey}_${cleanSuffix}`] = val || '';
  });
  return out;
}

export const TAHAP_6_WAKTU_SUFFIXES = [
  'TAHAP_2',
  'CARI_SAKSI',
  'BAWA_SAKSI',
  'BAWA_TSK',
  'BAWA_HADAP',
  'BUNGKUS_BB'
];

export const TAHAP_6_WAKTU_TAG_KEYS = TAHAP_6_WAKTU_SUFFIXES.flatMap((suf) => [
  `HARI_${suf}`,
  `TANGGAL_${suf}`,
  `BULAN_${suf}`,
  `TAHUN_${suf}`,
  `TERBILANG_TAHUN_${suf}`,
  `JAM_${suf}`
]);

export const TAHAP_6_PERSON_11_TAG_KEYS = PERSON_11_SUFFIXES.flatMap((suf) =>
  Object.keys(buildPerson11Tags({}, suf))
);

export const TAHAP_6_WITNESS_NIK_KEYS = ['NIK_SAKSI_1', 'NIK_SAKSI_2'];

export const TAHAP_6_SPECIFIC_TAG_KEYS = [
  // BA Penyerahan Tahap II (4)
  'TGL_P21_KN',
  'NAMA_JAKSA_PENERIMA',
  'PANGKAT_JABATAN_JAKSA',
  'TEMPAT_TAHAP_2',
  // Visum et Repertum & Psikiatrikum (10)
  'HARI_LAPOR_VER',
  'TANGGAL_LAPOR_VER',
  'JAM_LAPOR_VER',
  'PIHAK_PENEMU_VER',
  'HARI_TEMU_VER',
  'TANGGAL_TEMU_VER',
  'JAM_TEMU_VER',
  'LOKASI_TEMU_VER',
  'URAIAN_LUKA_VER',
  'URAIAN_PSIKIS_VEP',
  // Pencarian & Membawa Saksi/Tersangka (12)
  'NO_SPRIN_BAWA_SAKSI',
  'TGL_SPRIN_BAWA_SAKSI',
  'NO_SPGIL_SAKSI_2',
  'TGL_SPGIL_SAKSI_2',
  'NO_SPGIL_TSK_2',
  'TGL_SPGIL_TSK_2',
  'CARA_CARI_SAKSI_1',
  'CARA_CARI_SAKSI_2',
  'ALASAN_SAKSI_TIDAK_DITEMUKAN',
  'URAIAN_BAWA_SAKSI',
  'URAIAN_BAWA_TSK',
  'URAIAN_BAWA_HADAP',
  // Pengiriman Kembali SPDP Setelah P-20 (8)
  'NO_SURAT_P20',
  'TGL_SURAT_P20',
  'PERKEMBANGAN_SPDP_1',
  'PERKEMBANGAN_SPDP_2',
  'PERKEMBANGAN_SPDP_3',
  'RTL_SPDP_1',
  'RTL_SPDP_2',
  'RTL_SPDP_3',
  // Bungkus & Segel BB (7)
  'NO_TAP_SITA',
  'TGL_TAP_SITA',
  'NO_SPRIN_SITA',
  'TGL_SPRIN_SITA',
  'TGL_BA_SITA',
  'NAMA_PEMILIK_BB',
  'URAIAN_BUNGKUS_SEGEL_BB'
];

export const TAHAP_6_TAG_KEYS = Array.from(new Set([
  ...TAHAP_6_PERSON_11_TAG_KEYS,
  ...TAHAP_6_WITNESS_NIK_KEYS,
  ...TAHAP_6_WAKTU_TAG_KEYS,
  ...TAHAP_6_SPECIFIC_TAG_KEYS
]));

export const TAHAP_6_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_6_TAG_KEYS,
  ...TAHAP_6_WAKTU_SUFFIXES.flatMap((s) => [`TANGGAL_${s}_DATE`, `TANGGAL_${s}_ISO`, `JAM_${s}_TIME`]),
  'TANGGAL_LAPOR_VER_DATE',
  'JAM_LAPOR_VER_TIME',
  'TANGGAL_TEMU_VER_DATE',
  'JAM_TEMU_VER_TIME',
  'NAMA_RUMAH_SAKIT',
  'NO_P21_KN',
  'NAMA_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1', 'JABATAN_SAKSI_1',
  'NAMA_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2', 'JABATAN_SAKSI_2'
]));

export const AUDIT_TAHAP_6_DOCS_11 = [
  { num: '01', code: '01_BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II', canonical: 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II' },
  { num: '02', code: '02_SURAT_PERMINTAAN_VISUM_ET_REPERTUM', canonical: 'VER_LUKA' },
  { num: '03', code: '03_SURAT_PERMINTAAN_VISUM_ET_PSIKIATRIKUM', canonical: 'VER_PSIKIATRI' },
  { num: '04', code: '04_BERITA_ACARA_PENCARIAN_SAKSI', canonical: 'BA_CARI_SAKSI' },
  { num: '05', code: '05_SPRIN_DAN_BA_MEMBAWA_SAKSI', canonical: 'SPRIN_BAWA_SAKSI_DAN_BA' },
  { num: '06', code: '06_SPRIN_DAN_BA_MEMBAWA_TERSANGKA', canonical: 'SPRIN_BAWA_TSK_DAN_BA' },
  { num: '07', code: '07_SPRIN_DAN_BA_MEMBAWA_TERSANGKA_LEWAT_WAKTU_PENANGKAPAN', canonical: 'SPRIN_BAWA_LEWAT_KAP' },
  { num: '08', code: '08_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_TERSANGKA', canonical: 'PEMBERITAHUAN_TAP_TSK' },
  { num: '09', code: '09_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_PU', canonical: 'PEMBERITAHUAN_TAP_TSK_JPU' },
  { num: '10', code: '10_SURAT_PENGIRIMAN_KEMBALI_SPDP_SETELAH_P20', canonical: 'PENGIRIMAN_KEMBALI_SPDP_P20' },
  { num: '11', code: '11_SPRIN_DAN_BA_BUNGKUS_DAN_SEGEL_BB', canonical: 'SPRIN_BUNGKUS_SEGEL' }
];

const EMPTY_TAHAP_6_CFG = Object.freeze({
  isTahap6Doc: false,
  subtype: null,
  needsWaktuBA: false,
  baSuffix: '',
  needsTahap2BA: false,
  needsVisum: false,
  visumType: '',
  needsCariSaksi: false,
  needsBawaSaksi: false,
  needsBawaTsk: false,
  needsBawaHadap: false,
  needsTapTskNotice: '',
  needsSpdpP20: false,
  needsBungkusSegel: false,
  needs2Saksi: false,
  person11Suffix: '',
  isKejaksaanSurat: false
});

/**
 * Mengidentifikasi apakah template aktif termasuk salah satu dari 11 dokumen Tahap 6.
 */
export function getTahap6Config(templateCode = '', templateTitle = '') {
  const rc = String(templateCode || '').toUpperCase().trim();
  const rt = String(templateTitle || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rc, templateTitle);

  if (
    canon === 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II' ||
    rc === '01_BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II' ||
    rc === 'S-50.4' ||
    rc === 'S_50_4' ||
    ((rc.includes('BERITA_ACARA') || rc.startsWith('BA_') || rt.includes('BERITA ACARA') || /^BA\b/.test(rt)) &&
      (rc.includes('TAHAP_II') || rc.includes('TAHAP_2') || rc.includes('TAHAP2') || rt.includes('TAHAP II') || rt.includes('TAHAP 2')))
  ) {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '01_BA_TAHAP_2',
      needsWaktuBA: true,
      baSuffix: 'TAHAP_2',
      needsTahap2BA: true,
      needs2Saksi: true
    };
  }
  if (canon === 'VER_LUKA' || rc === '02_SURAT_PERMINTAAN_VISUM_ET_REPERTUM') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '02_VER_LUKA',
      needsVisum: true,
      visumType: 'LUKA',
      person11Suffix: 'KORBAN'
    };
  }
  if (canon === 'VER_PSIKIATRI' || rc === '03_SURAT_PERMINTAAN_VISUM_ET_PSIKIATRIKUM') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '03_VER_PSIKIATRI',
      needsVisum: true,
      visumType: 'PSIKIATRI',
      person11Suffix: 'KORBAN'
    };
  }
  if (canon === 'BA_CARI_SAKSI' || rc === '04_BERITA_ACARA_PENCARIAN_SAKSI' || rc === 'S-5.16') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '04_BA_CARI_SAKSI',
      needsWaktuBA: true,
      baSuffix: 'CARI_SAKSI',
      needsCariSaksi: true,
      needs2Saksi: true,
      person11Suffix: 'SAKSI'
    };
  }
  if (canon === 'SPRIN_BAWA_SAKSI_DAN_BA' || rc === '05_SPRIN_DAN_BA_MEMBAWA_SAKSI' || rc === 'S-5.2' || rc === 'S-5.3') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '05_BAWA_SAKSI',
      needsWaktuBA: true,
      baSuffix: 'BAWA_SAKSI',
      needsBawaSaksi: true,
      person11Suffix: 'SAKSI'
    };
  }
  if (canon === 'SPRIN_BAWA_TSK_DAN_BA' || rc === '06_SPRIN_DAN_BA_MEMBAWA_TERSANGKA' || rc === 'S-5.7' || rc === 'S-5.8') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '06_BAWA_TSK',
      needsWaktuBA: true,
      baSuffix: 'BAWA_TSK',
      needsBawaTsk: true
    };
  }
  if (canon === 'SPRIN_BAWA_LEWAT_KAP' || rc === '07_SPRIN_DAN_BA_MEMBAWA_TERSANGKA_LEWAT_WAKTU_PENANGKAPAN' || rc === 'S-5.14' || rc === 'S-5.15') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '07_BAWA_HADAP',
      needsWaktuBA: true,
      baSuffix: 'BAWA_HADAP',
      needsBawaHadap: true
    };
  }
  if (canon === 'PEMBERITAHUAN_TAP_TSK' || rc === '08_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_TERSANGKA') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '08_BERITAHU_TAP_TSK',
      needsTapTskNotice: 'TSK'
    };
  }
  if (canon === 'PEMBERITAHUAN_TAP_TSK_JPU' || rc === '09_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_PU') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '09_BERITAHU_TAP_TSK_PU',
      needsTapTskNotice: 'PU',
      isKejaksaanSurat: true
    };
  }
  if (canon === 'PENGIRIMAN_KEMBALI_SPDP_P20' || rc === '10_SURAT_PENGIRIMAN_KEMBALI_SPDP_SETELAH_P20' || rc === 'S-2.2') {
    // Dikonsolidasikan ke SpdpVarianFormPanel & resolveSpdpVarianTagValues agar tidak ada form P-20 ganda
    return EMPTY_TAHAP_6_CFG;
  }
  if (canon === 'SPRIN_BUNGKUS_SEGEL' || rc === '11_SPRIN_DAN_BA_BUNGKUS_DAN_SEGEL_BB' || rc === 'S-17.7' || rc === 'S-17.8') {
    return {
      ...EMPTY_TAHAP_6_CFG,
      isTahap6Doc: true,
      subtype: '11_BUNGKUS_SEGEL_BB',
      needsWaktuBA: true,
      baSuffix: 'BUNGKUS_BB',
      needsBungkusSegel: true,
      needs2Saksi: true
    };
  }
  return EMPTY_TAHAP_6_CFG;
}

function extractCaseTahap6Refs(archivedDocs = [], activeCase = {}) {
  const refT6 = (activeCase?.references?.tahap6 && typeof activeCase.references.tahap6 === 'object')
    ? activeCase.references.tahap6
    : {};
  const merged = {};
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim());

  TAHAP_6_PERSIST_KEYS.forEach((k) => {
    if (isClean(refT6[k])) merged[k] = String(refT6[k]).trim();
  });

  const t6Docs = (Array.isArray(archivedDocs) ? archivedDocs : [])
    .filter((d) => d && typeof d === 'object' && getTahap6Config(d.template_code || d.code, d.doc_title || d.title).isTahap6Doc)
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  t6Docs.forEach((doc) => {
    const mv = extractArchivedDocNumberAndDate(doc).metaObj || {};
    TAHAP_6_PERSIST_KEYS.forEach((k) => {
      const cand = mv[k] ?? mv[k.toLowerCase()];
      if (isClean(cand)) merged[k] = String(cand).trim();
    });
  });

  return merged;
}

/**
 * Menyusun seluruh tag Kelompok Tahap 6 (44 tag 11-butir + 2 NIK saksi + 36 waktu BA + 41 tag spesifik)
 * secara ADITIF dengan auto-lookup rujukan arsip (getDokumenRef) & fallback manual.
 */
export function resolveTahap6TagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  targetSuspect = null,
  allSubjects = {},
  primarySaksiObj = null,
  tahap6Cfg = EMPTY_TAHAP_6_CFG,
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const savedState = extractCaseTahap6Refs(archivedDocs, activeCase);
  const isClean = (v) => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    return Boolean(s) && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val) return '';
    const s = String(val).trim();
    if (!s || /^(\.{2,}|\u2026+|-)$/i.test(s)) return '';
    if (forFormUi) return toIsoDateString(s) || s;
    const iso = toIsoDateString(s);
    return iso ? (formatTanggalIndonesia(iso) || s) : s;
  };
  const resolveInputOrSaved = (key, extraFallback = '') => pickFirstClean(
    cleanInput[key],
    cleanInput[key.toLowerCase()],
    savedState[key],
    extraFallback
  );

  const resolved = {};

  // 1. Identitas 11-Butir Pihak: KORBAN, SAKSI, PIHAK, PENGUASA (4 x 11 = 44 tag)
  const korbanPoolDefault =
    (Array.isArray(allSubjects?.korban) && allSubjects.korban[0]) ||
    (Array.isArray(allSubjects?.pelapor) && allSubjects.pelapor[0]) ||
    activeCase?.korban ||
    null;
  const saksiPoolDefault =
    primarySaksiObj ||
    (Array.isArray(allSubjects?.saksi) && allSubjects.saksi[0]) ||
    (Array.isArray(activeCase?.saksi_list) && activeCase.saksi_list[0]) ||
    null;

  const personSourceBySuffix = {
    KORBAN: korbanPoolDefault || {},
    SAKSI: saksiPoolDefault || {},
    PIHAK: {},
    PENGUASA: {}
  };

  PERSON_11_SUFFIXES.forEach((suf) => {
    const baseTags = buildPerson11Tags(personSourceBySuffix[suf], suf);
    const out11 = {};
    Object.keys(baseTags).forEach((tagKey) => {
      // Khusus SAKSI, dukung sinkronisasi dua arah dengan alias Surat Panggilan ({NAMA_SAKSI}, {KERJA_SAKSI}, {ALAMAT_SAKSI}, {SAKSI_NAMA})
      let synFallback = '';
      if (suf === 'SAKSI') {
        if (tagKey === 'NAMA_SAKSI') synFallback = pickFirstClean(cleanInput.SAKSI_NAMA, cleanInput.saksi_nama);
        else if (tagKey === 'PEKERJAAN_SAKSI') synFallback = pickFirstClean(cleanInput.KERJA_SAKSI, cleanInput.kerja_saksi, cleanInput.SAKSI_PEKERJAAN);
        else if (tagKey === 'ALAMAT_SAKSI') synFallback = pickFirstClean(cleanInput.SAKSI_ALAMAT, cleanInput.saksi_alamat);
        else if (tagKey === 'TTL_SAKSI') synFallback = pickFirstClean(cleanInput.SAKSI_TTL, cleanInput.saksi_ttl);
        else if (tagKey === 'NIK_SAKSI') synFallback = pickFirstClean(cleanInput.SAKSI_NIK, cleanInput.saksi_nik);
      }
      out11[tagKey] = resolveInputOrSaved(tagKey, synFallback || baseTags[tagKey] || '');
    });
    Object.assign(resolved, out11);
  });

  // 2. 6 Grup Waktu BA (36 tag via buildWaktuBATags)
  TAHAP_6_WAKTU_SUFFIXES.forEach((suf) => {
    const dateKey = `TANGGAL_${suf}_DATE`;
    const isoKey = `TANGGAL_${suf}_ISO`;
    const timeKey = `JAM_${suf}_TIME`;
    const rawDateInput = pickFirstClean(
      cleanInput[dateKey],
      cleanInput[dateKey.toLowerCase()],
      cleanInput[isoKey],
      toIsoDateString(cleanInput[`TANGGAL_${suf}`]),
      savedState[dateKey],
      savedState[isoKey],
      toIsoDateString(savedState[`TANGGAL_${suf}`])
    );
    const rawTimeInput = pickFirstClean(
      cleanInput[timeKey],
      cleanInput[timeKey.toLowerCase()],
      cleanInput[`JAM_${suf}`],
      savedState[timeKey],
      savedState[`JAM_${suf}`],
      '10:00'
    );
    const wTags = buildWaktuBATags(rawDateInput, rawTimeInput, suf, activeRawDate);
    Object.entries(wTags).forEach(([wk, wv]) => {
      if (!rawDateInput && isClean(cleanInput[wk])) {
        resolved[wk] = String(cleanInput[wk]).trim();
      } else {
        resolved[wk] = wv;
      }
    });
  });

  // 3. Rujukan Otomatis Dokumen Tahap 6 via getDokumenRef
  const sprinBawaSaksiRef = getDokumenRef(archivedDocs, [
    'SPRIN_BAWA_SAKSI_DAN_BA',
    '05_SPRIN_DAN_BA_MEMBAWA_SAKSI',
    'SP_BAWA_SAKSI',
    'S-5.2',
    'S-5.3'
  ]);
  const spglSaksi2Ref = getDokumenRef(archivedDocs, [
    'SPGL_SAKSI_2',
    'SURAT_PANGGILAN_SAKSI_2',
    'PANGGILAN_SAKSI_2'
  ]);
  const spglTsk2Ref = getDokumenRef(
    archivedDocs,
    ['SPGL_TSK_2', 'SURAT_PANGGILAN_TERSANGKA_2', 'PANGGILAN_TSK_2'],
    targetSuspect
  );
  const sprinSitaRef = getDokumenRef(archivedDocs, [
    'SPRIN_SITA_UMUM',
    '6_SPRIN_PENYITAAN_UMUM',
    'SPRIN_SITA',
    'SP_SITA',
    'SPRIN_PENYITAAN'
  ]);
  const tapSitaRef = getDokumenRef(archivedDocs, [
    'TAP_SITA',
    'TAP_IZIN_SITA',
    'PENETAPAN_SITA_PN',
    'IZIN_SITA_PN'
  ]);
  const baSitaRef = getDokumenRef(archivedDocs, ['BA_SITA', 'BERITA_ACARA_PENYITAAN']);
  const p21Ref = getDokumenRef(archivedDocs, ['SURAT_P21', 'P21', 'P21_KN', 'PENGANTAR_TAHAP2']);
  const p20Ref = getDokumenRef(archivedDocs, ['SURAT_P20', 'P20', 'P20_KN']);

  // 4. BA Penyerahan Tahap II (4 tag)
  resolved.TGL_P21_KN = fmtDate(pickFirstClean(
    cleanInput.TGL_P21_KN,
    cleanInput.tgl_p21_kn,
    cleanInput.TANGGAL_P21_KN,
    cleanInput.TANGGAL_P21,
    savedState.TGL_P21_KN,
    p21Ref.metaObj?.TGL_P21_KN || p21Ref.rawDate || '',
    activeCase?.tgl_p21_kn || activeCase?.references?.tgl_p21_kn
  ));
  resolved.NAMA_JAKSA_PENERIMA = resolveInputOrSaved('NAMA_JAKSA_PENERIMA', cleanInput.JAKSA_PENERIMA);
  resolved.PANGKAT_JABATAN_JAKSA = resolveInputOrSaved('PANGKAT_JABATAN_JAKSA', cleanInput.JABATAN_JAKSA_PENERIMA);
  resolved.TEMPAT_TAHAP_2 = resolveInputOrSaved('TEMPAT_TAHAP_2', 'Kolaka');

  // 5. Visum et Repertum & Psikiatrikum (10 tag)
  const resolveVerEvent = (suffixEvent) => {
    const rawDate = pickFirstClean(
      cleanInput[`TANGGAL_${suffixEvent}_DATE`],
      cleanInput[`TANGGAL_${suffixEvent}`],
      savedState[`TANGGAL_${suffixEvent}_DATE`],
      savedState[`TANGGAL_${suffixEvent}`]
    );
    const rawTime = pickFirstClean(
      cleanInput[`JAM_${suffixEvent}_TIME`],
      cleanInput[`JAM_${suffixEvent}`],
      savedState[`JAM_${suffixEvent}_TIME`],
      savedState[`JAM_${suffixEvent}`]
    );
    const parsed = rawDate ? parseDateParts(rawDate) : { hari: '', tanggalLengkap: '' };
    const isoVal = rawDate ? (toIsoDateString(rawDate) || '') : '';
    resolved[`HARI_${suffixEvent}`] = pickFirstClean(
      !rawDate ? cleanInput[`HARI_${suffixEvent}`] : '',
      parsed.hari,
      savedState[`HARI_${suffixEvent}`]
    );
    resolved[`TANGGAL_${suffixEvent}`] = forFormUi
      ? (isoVal || rawDate)
      : pickFirstClean(isoVal ? formatTanggalIndonesia(isoVal) : '', parsed.tanggalLengkap, rawDate);
    resolved[`JAM_${suffixEvent}`] = rawTime ? (formatJamPolri(rawTime) || rawTime) : '';
  };
  resolveVerEvent('LAPOR_VER');
  resolveVerEvent('TEMU_VER');
  resolved.PIHAK_PENEMU_VER = resolveInputOrSaved('PIHAK_PENEMU_VER');
  resolved.LOKASI_TEMU_VER = resolveInputOrSaved('LOKASI_TEMU_VER');
  resolved.URAIAN_LUKA_VER = resolveInputOrSaved('URAIAN_LUKA_VER');
  resolved.URAIAN_PSIKIS_VEP = resolveInputOrSaved('URAIAN_PSIKIS_VEP');
  if (tahap6Cfg.needsVisum) {
    const curRs = pickFirstClean(cleanInput.NAMA_RUMAH_SAKIT, savedState.NAMA_RUMAH_SAKIT);
    if (curRs) resolved.NAMA_RUMAH_SAKIT = curRs;
  }

  // 6. Pencarian & Membawa Saksi/Tersangka (12 tag)
  resolved.NO_SPRIN_BAWA_SAKSI = resolveInputOrSaved('NO_SPRIN_BAWA_SAKSI', sprinBawaSaksiRef.docNo);
  resolved.TGL_SPRIN_BAWA_SAKSI = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_BAWA_SAKSI,
    cleanInput.TANGGAL_SPRIN_BAWA_SAKSI,
    savedState.TGL_SPRIN_BAWA_SAKSI,
    sprinBawaSaksiRef.rawDate || sprinBawaSaksiRef.formattedDate
  ));
  resolved.NO_SPGIL_SAKSI_2 = resolveInputOrSaved('NO_SPGIL_SAKSI_2', spglSaksi2Ref.docNo);
  resolved.TGL_SPGIL_SAKSI_2 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_SAKSI_2,
    cleanInput.TANGGAL_SPGIL_SAKSI_2,
    savedState.TGL_SPGIL_SAKSI_2,
    spglSaksi2Ref.rawDate || spglSaksi2Ref.formattedDate
  ));
  resolved.NO_SPGIL_TSK_2 = resolveInputOrSaved('NO_SPGIL_TSK_2', spglTsk2Ref.docNo);
  resolved.TGL_SPGIL_TSK_2 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_TSK_2,
    cleanInput.TANGGAL_SPGIL_TSK_2,
    savedState.TGL_SPGIL_TSK_2,
    spglTsk2Ref.rawDate || spglTsk2Ref.formattedDate
  ));
  resolved.CARA_CARI_SAKSI_1 = resolveInputOrSaved('CARA_CARI_SAKSI_1');
  resolved.CARA_CARI_SAKSI_2 = resolveInputOrSaved('CARA_CARI_SAKSI_2');
  resolved.ALASAN_SAKSI_TIDAK_DITEMUKAN = resolveInputOrSaved('ALASAN_SAKSI_TIDAK_DITEMUKAN');
  resolved.URAIAN_BAWA_SAKSI = resolveInputOrSaved('URAIAN_BAWA_SAKSI');
  resolved.URAIAN_BAWA_TSK = resolveInputOrSaved('URAIAN_BAWA_TSK');
  resolved.URAIAN_BAWA_HADAP = resolveInputOrSaved('URAIAN_BAWA_HADAP');

  // 7. Pengiriman Kembali SPDP Setelah P-20 (8 tag)
  resolved.NO_SURAT_P20 = resolveInputOrSaved('NO_SURAT_P20', p20Ref.docNo || cleanInput.NO_P20_KN || cleanInput.SURAT_P20);
  resolved.TGL_SURAT_P20 = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_P20,
    cleanInput.TANGGAL_SURAT_P20,
    cleanInput.TGL_P20_KN,
    savedState.TGL_SURAT_P20,
    p20Ref.rawDate || p20Ref.formattedDate
  ));
  [1, 2, 3].forEach((n) => {
    resolved[`PERKEMBANGAN_SPDP_${n}`] = resolveInputOrSaved(`PERKEMBANGAN_SPDP_${n}`);
    resolved[`RTL_SPDP_${n}`] = resolveInputOrSaved(`RTL_SPDP_${n}`);
  });

  // 8. Bungkus & Segel BB (7 tag)
  resolved.NO_TAP_SITA = resolveInputOrSaved('NO_TAP_SITA', tapSitaRef.metaObj?.NO_TAP_SITA || tapSitaRef.docNo);
  resolved.TGL_TAP_SITA = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_SITA,
    cleanInput.TANGGAL_TAP_SITA,
    savedState.TGL_TAP_SITA,
    tapSitaRef.metaObj?.TGL_TAP_SITA || tapSitaRef.rawDate || tapSitaRef.formattedDate
  ));
  resolved.NO_SPRIN_SITA = resolveInputOrSaved('NO_SPRIN_SITA', sprinSitaRef.docNo);
  resolved.TGL_SPRIN_SITA = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_SITA,
    cleanInput.TANGGAL_SPRIN_SITA,
    savedState.TGL_SPRIN_SITA,
    sprinSitaRef.rawDate || sprinSitaRef.formattedDate
  ));
  resolved.TGL_BA_SITA = fmtDate(pickFirstClean(
    cleanInput.TGL_BA_SITA,
    cleanInput.TANGGAL_BA_SITA,
    savedState.TGL_BA_SITA,
    baSitaRef.rawDate || sprinSitaRef.metaObj?.TANGGAL_BA_SITA || sprinSitaRef.rawDate
  ));
  resolved.NAMA_PEMILIK_BB = resolveInputOrSaved('NAMA_PEMILIK_BB', targetSuspect?.nama || '');
  resolved.URAIAN_BUNGKUS_SEGEL_BB = resolveInputOrSaved('URAIAN_BUNGKUS_SEGEL_BB');

  return resolved;
}

// ============================================================================
// KELOMPOK TAHAP 7: KLARIFIKASI, SP2HP, DPO & DPB (15 DOKUMEN & 88 TAG BARU)
// ============================================================================
export const TAHAP_7_STATUS_DIUNDANG_OPTIONS = [
  'Pelapor',
  'Saksi',
  'Terlapor',
  'Pihak Terkait'
];

export const TAHAP_7_ALASAN_CABUT_DPO_OPTIONS = [
  'telah tertangkap',
  'menyerahkan diri',
  'diserahkan',
  'demi hukum'
];

export const TAHAP_7_WAKTU_SUFFIXES = ['CARI_DPO', 'SERAH_DIRI', 'CARI_DPB', 'SERAH_DPB'];

export const TAHAP_7_WAKTU_TAG_KEYS = TAHAP_7_WAKTU_SUFFIXES.flatMap((suf) => [
  `HARI_${suf}`,
  `TANGGAL_${suf}`,
  `BULAN_${suf}`,
  `TAHUN_${suf}`,
  `TERBILANG_TAHUN_${suf}`,
  `JAM_${suf}`
]);

export const TAHAP_7_KLARIFIKASI_KEYS = [
  'STATUS_DIUNDANG',
  'HARI_KLARIFIKASI',
  'TANGGAL_KLARIFIKASI',
  'JAM_KLARIFIKASI',
  'TEMPAT_KLARIFIKASI',
  'DOKUMEN_DIBAWA_KLARIFIKASI'
];

export const TAHAP_7_SP2HP_KEYS = [
  'PERKEMBANGAN_LIDIK_1',
  'PERKEMBANGAN_LIDIK_2',
  'PERKEMBANGAN_LIDIK_3',
  'RTL_LIDIK_1',
  'RTL_LIDIK_2',
  'RTL_LIDIK_3',
  'PERKEMBANGAN_SIDIK_1',
  'PERKEMBANGAN_SIDIK_2',
  'PERKEMBANGAN_SIDIK_3',
  'RTL_SIDIK_1',
  'RTL_SIDIK_2',
  'RTL_SIDIK_3'
];

export const TAHAP_7_DPO_REF_KEYS = [
  'NO_DPO',
  'TGL_DPO',
  'NO_CABUT_DPO',
  'TGL_CABUT_DPO',
  'NO_SURAT_BANTUAN_DPO',
  'TGL_SURAT_BANTUAN_DPO',
  'INSTANSI_PEMINTA_DPO',
  'NO_SURAT_PEMINTA_DPO',
  'TGL_SURAT_PEMINTA_DPO'
];

export const TAHAP_7_DPO_DETAIL_KEYS = [
  'KONTAK_DPO',
  'RIWAYAT_HUKUM_DPO',
  'RUMUS_DACTILOSCOPY_DPO',
  'CIRI_KHUSUS_DPO',
  'NO_REG_TP_DPO',
  'KET_LAIN_DPO',
  'ALASAN_CABUT_DPO',
  'URAIAN_CARI_DPO',
  'URAIAN_SERAH_DIRI',
  'KONDISI_FISIK_SERAH_DIRI'
];

export const TAHAP_7_DPB_REF_KEYS = [
  'NO_DPB',
  'TGL_DPB',
  'NO_CABUT_DPB',
  'TGL_CABUT_DPB',
  'NO_TAP_SITA_DPB',
  'TGL_TAP_SITA_DPB',
  'NO_SURAT_BANTUAN_DPB',
  'TGL_SURAT_BANTUAN_DPB'
];

export const TAHAP_7_DPB_SPEC_KEYS = [
  'NAMA_BARANG_DPB',
  'JUMLAH_BARANG_DPB',
  'TANDA_KHUSUS_DPB',
  'CIRI_BARANG_DPB',
  'WARNA_BARANG_DPB',
  'TAHUN_BUAT_DPB',
  'TAKSIRAN_HARGA_DPB',
  'MERK_BARANG_DPB',
  'NO_SERI_DPB',
  'NO_IMEI_DPB',
  'NO_RANGKA_DPB',
  'NO_MESIN_DPB',
  'TEMPAT_BUAT_DPB',
  'CARA_HILANG_DPB',
  'KET_TAMBAHAN_DPB'
];

export const TAHAP_7_DPB_URAIAN_KEYS = [
  'KONDISI_BARANG_DPB',
  'RINCIAN_BARANG_SERAH_DPB',
  'URAIAN_CARI_DPB',
  'URAIAN_SERAH_DPB'
];

export const TAHAP_7_SPECIFIC_TAG_KEYS = Array.from(new Set([
  ...TAHAP_7_KLARIFIKASI_KEYS,
  ...TAHAP_7_SP2HP_KEYS,
  ...TAHAP_7_DPO_REF_KEYS,
  ...TAHAP_7_DPO_DETAIL_KEYS,
  ...TAHAP_7_DPB_REF_KEYS,
  ...TAHAP_7_DPB_SPEC_KEYS,
  ...TAHAP_7_DPB_URAIAN_KEYS
]));

export const TAHAP_7_TAG_KEYS = Array.from(new Set([
  ...TAHAP_7_SPECIFIC_TAG_KEYS,
  ...TAHAP_7_WAKTU_TAG_KEYS
]));

const TAHAP_7_PENGUASA_11_KEYS = [
  'NAMA_PENGUASA', 'NIK_PENGUASA', 'KEWARGANEGARAAN_PENGUASA', 'JENIS_KELAMIN_PENGUASA',
  'TTL_PENGUASA', 'UMUR_PENGUASA', 'PEKERJAAN_PENGUASA', 'PENDIDIKAN_PENGUASA',
  'AGAMA_PENGUASA', 'STATUS_KAWIN_PENGUASA', 'ALAMAT_PENGUASA'
];

const TAHAP_7_WITNESS_12_KEYS = [
  'NAMA_SAKSI_1', 'NIK_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1',
  'NAMA_SAKSI_2', 'NIK_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2'
];

export const TAHAP_7_DPO_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_7_DPO_REF_KEYS,
  ...TAHAP_7_DPO_DETAIL_KEYS,
  'HARI_CARI_DPO', 'TANGGAL_CARI_DPO', 'BULAN_CARI_DPO', 'TAHUN_CARI_DPO', 'TERBILANG_TAHUN_CARI_DPO', 'JAM_CARI_DPO',
  'TANGGAL_CARI_DPO_DATE', 'TANGGAL_CARI_DPO_ISO', 'JAM_CARI_DPO_TIME',
  'HARI_SERAH_DIRI', 'TANGGAL_SERAH_DIRI', 'BULAN_SERAH_DIRI', 'TAHUN_SERAH_DIRI', 'TERBILANG_TAHUN_SERAH_DIRI', 'JAM_SERAH_DIRI',
  'TANGGAL_SERAH_DIRI_DATE', 'TANGGAL_SERAH_DIRI_ISO', 'JAM_SERAH_DIRI_TIME',
  ...TAHAP_7_WITNESS_12_KEYS
]));

export const TAHAP_7_DPB_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_7_DPB_REF_KEYS,
  ...TAHAP_7_DPB_SPEC_KEYS,
  ...TAHAP_7_DPB_URAIAN_KEYS,
  'HARI_CARI_DPB', 'TANGGAL_CARI_DPB', 'BULAN_CARI_DPB', 'TAHUN_CARI_DPB', 'TERBILANG_TAHUN_CARI_DPB', 'JAM_CARI_DPB',
  'TANGGAL_CARI_DPB_DATE', 'TANGGAL_CARI_DPB_ISO', 'JAM_CARI_DPB_TIME',
  'HARI_SERAH_DPB', 'TANGGAL_SERAH_DPB', 'BULAN_SERAH_DPB', 'TAHUN_SERAH_DPB', 'TERBILANG_TAHUN_SERAH_DPB', 'JAM_SERAH_DPB',
  'TANGGAL_SERAH_DPB_DATE', 'TANGGAL_SERAH_DPB_ISO', 'JAM_SERAH_DPB_TIME',
  ...TAHAP_7_PENGUASA_11_KEYS,
  ...TAHAP_7_WITNESS_12_KEYS
]));

export const TAHAP_7_CASE_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_7_KLARIFIKASI_KEYS,
  'TANGGAL_KLARIFIKASI_DATE',
  'TANGGAL_KLARIFIKASI_ISO',
  'JAM_KLARIFIKASI_TIME',
  ...TAHAP_7_SP2HP_KEYS
]));

export const TAHAP_7_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_7_CASE_PERSIST_KEYS,
  ...TAHAP_7_DPO_PERSIST_KEYS,
  ...TAHAP_7_DPB_PERSIST_KEYS
]));

export const AUDIT_TAHAP_7_DOCS_15 = [
  { num: '01', code: '01_SURAT_UNDANGAN_KLARIFIKASI', canonical: 'SURAT_UNDANGAN_KLARIFIKASI', perSuspect: false },
  { num: '02', code: '02_SP2HP_PENYELIDIKAN', canonical: 'SP2HP_PENYELIDIKAN', perSuspect: false },
  { num: '03', code: '03_SP2HP_PENYIDIKAN', canonical: 'SP2HP_PENYIDIKAN', perSuspect: false },
  { num: '04', code: '04_DAFTAR_PENCARIAN_ORANG_DPO', canonical: 'DAFTAR_PENCARIAN_ORANG_DPO', perSuspect: true },
  { num: '05', code: '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN', canonical: 'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN', perSuspect: true },
  { num: '06', code: '06_BERITA_ACARA_PENCARIAN_ORANG_DPO', canonical: 'BERITA_ACARA_PENCARIAN_ORANG_DPO', perSuspect: true },
  { num: '07', code: '07_BERITA_ACARA_PENYERAHAN_DIRI_DPO', canonical: 'BERITA_ACARA_PENYERAHAN_DIRI_DPO', perSuspect: true },
  { num: '08', code: '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO', canonical: 'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO', perSuspect: true },
  { num: '09', code: '09_SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN', canonical: 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN', perSuspect: true },
  { num: '10', code: '10_DAFTAR_PENCARIAN_BARANG_DPB', canonical: 'DAFTAR_PENCARIAN_BARANG_DPB', perSuspect: false },
  { num: '11', code: '11_SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN', canonical: 'SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN', perSuspect: false },
  { num: '12', code: '12_BERITA_ACARA_PENCARIAN_BARANG_DPB', canonical: 'BERITA_ACARA_PENCARIAN_BARANG_DPB', perSuspect: false },
  { num: '13', code: '13_BERITA_ACARA_PENYERAHAN_BARANG_DPB', canonical: 'BERITA_ACARA_PENYERAHAN_BARANG_DPB', perSuspect: false },
  { num: '14', code: '14_PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB', canonical: 'PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB', perSuspect: false },
  { num: '15', code: '15_SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN', canonical: 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN', perSuspect: false }
];

const EMPTY_TAHAP_7_CFG = Object.freeze({
  isTahap7Doc: false,
  subtype: null,
  group: '',
  needsKlarifikasi: false,
  needsSp2hpLidik: false,
  needsSp2hpSidik: false,
  isPelaporSurat: false,
  isDpoGroup: false,
  needsDpoDetail: false,
  needsCariDpo: false,
  needsSerahDiriDpo: false,
  needsCabutDpo: false,
  isDpbGroup: false,
  needsDpbSpecs: false,
  needsCariDpb: false,
  needsSerahDpb: false,
  needsCabutDpb: false,
  needsPenguasaBarang: false,
  needsWaktuBA: false,
  baSuffix: '',
  needs2Saksi: false,
  isSatkerLainSurat: false,
  perSuspect: false
});

/**
 * Mengidentifikasi apakah template aktif termasuk salah satu dari 15 dokumen Tahap 7.
 */
export function getTahap7Config(templateCode = '', templateTitle = '') {
  const rc = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rc, templateTitle);

  if (canon === 'SURAT_UNDANGAN_KLARIFIKASI' || rc === '01_SURAT_UNDANGAN_KLARIFIKASI' || rc === 'A.6' || rc === 'A_6') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '01_KLARIFIKASI', group: 'KLARIFIKASI_SP2HP', needsKlarifikasi: true };
  }
  if (canon === 'SP2HP_PENYELIDIKAN' || rc === '02_SP2HP_PENYELIDIKAN') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '02_SP2HP_LIDIK', group: 'KLARIFIKASI_SP2HP', needsSp2hpLidik: true, isPelaporSurat: true };
  }
  if (canon === 'SP2HP_PENYIDIKAN' || rc === '03_SP2HP_PENYIDIKAN') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '03_SP2HP_SIDIK', group: 'KLARIFIKASI_SP2HP', needsSp2hpSidik: true, isPelaporSurat: true };
  }
  if (canon === 'DAFTAR_PENCARIAN_ORANG_DPO' || rc === '04_DAFTAR_PENCARIAN_ORANG_DPO' || rc === 'S-23') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '04_DPO', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, perSuspect: true };
  }
  if (canon === 'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN' || rc === '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN' || rc === 'S-23.1') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '05_BANTUAN_DPO', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, isSatkerLainSurat: true, perSuspect: true };
  }
  if (canon === 'BERITA_ACARA_PENCARIAN_ORANG_DPO' || rc === '06_BERITA_ACARA_PENCARIAN_ORANG_DPO' || rc === 'S-23.2') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '06_BA_CARI_DPO', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, needsCariDpo: true, needsWaktuBA: true, baSuffix: 'CARI_DPO', needs2Saksi: true, perSuspect: true };
  }
  if (canon === 'BERITA_ACARA_PENYERAHAN_DIRI_DPO' || rc === '07_BERITA_ACARA_PENYERAHAN_DIRI_DPO' || rc === 'S-23.3') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '07_BA_SERAH_DIRI', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, needsSerahDiriDpo: true, needsWaktuBA: true, baSuffix: 'SERAH_DIRI', needs2Saksi: true, perSuspect: true };
  }
  if (canon === 'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO' || rc === '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO' || rc === 'S-23.5') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '08_CABUT_DPO', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, needsCabutDpo: true, perSuspect: true };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN' || rc === '09_SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN' || rc === 'S-23.6') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '09_BERITAHU_CABUT_DPO', group: 'DPO', isDpoGroup: true, needsDpoDetail: true, needsCabutDpo: true, isSatkerLainSurat: true, perSuspect: true };
  }
  if (canon === 'DAFTAR_PENCARIAN_BARANG_DPB' || rc === '10_DAFTAR_PENCARIAN_BARANG_DPB' || rc === 'S-24') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '10_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true };
  }
  if (canon === 'SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN' || rc === '11_SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN' || rc === 'S-24.1') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '11_BANTUAN_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true, isSatkerLainSurat: true };
  }
  if (canon === 'BERITA_ACARA_PENCARIAN_BARANG_DPB' || rc === '12_BERITA_ACARA_PENCARIAN_BARANG_DPB' || rc === 'S-24.2') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '12_BA_CARI_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true, needsCariDpb: true, needsWaktuBA: true, baSuffix: 'CARI_DPB', needs2Saksi: true };
  }
  if (canon === 'BERITA_ACARA_PENYERAHAN_BARANG_DPB' || rc === '13_BERITA_ACARA_PENYERAHAN_BARANG_DPB' || rc === 'S-24.3') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '13_BA_SERAH_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true, needsSerahDpb: true, needsWaktuBA: true, baSuffix: 'SERAH_DPB', needsPenguasaBarang: true, needs2Saksi: true };
  }
  if (canon === 'PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB' || rc === '14_PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB' || rc === 'S-24.4') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '14_CABUT_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true, needsCabutDpb: true };
  }
  if (canon === 'SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN' || rc === '15_SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN' || rc === 'S-24.5') {
    return { ...EMPTY_TAHAP_7_CFG, isTahap7Doc: true, subtype: '15_BERITAHU_CABUT_DPB', group: 'DPB', isDpbGroup: true, needsDpbSpecs: true, needsCabutDpb: true, isSatkerLainSurat: true };
  }
  return EMPTY_TAHAP_7_CFG;
}

function getDpoSuspectRefKey(targetSuspect) {
  if (!targetSuspect) return 'default';
  if (typeof targetSuspect === 'string') {
    return String(targetSuspect).trim().toLowerCase().replace(/\s+/g, '_') || 'default';
  }
  const idPart = String(targetSuspect.id || targetSuspect.suspect_id || '').trim();
  if (idPart) return `id_${idPart}`;
  const namePart = String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  return namePart ? `name_${namePart}` : 'default';
}

function extractCaseTahap7Refs(archivedDocs = [], activeCase = {}, targetSuspect = null) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim());
  const dpoMerged = {};
  const dpbMerged = {};
  const caseMerged = {};

  // 1. Level-perkara Klarifikasi/SP2HP & DPB state
  const refCase = (activeCase?.references?.tahap7Case && typeof activeCase.references.tahap7Case === 'object')
    ? activeCase.references.tahap7Case
    : {};
  TAHAP_7_CASE_PERSIST_KEYS.forEach((k) => {
    if (isClean(refCase[k])) caseMerged[k] = String(refCase[k]).trim();
  });

  const refDpb = (activeCase?.references?.dpb && typeof activeCase.references.dpb === 'object')
    ? activeCase.references.dpb
    : {};
  TAHAP_7_DPB_PERSIST_KEYS.forEach((k) => {
    if (isClean(refDpb[k])) dpbMerged[k] = String(refDpb[k]).trim();
  });

  // 2. Per-tersangka DPO state (mendukung key by id & by nama pada activeCase.references.dpo dan properti objek tersangka)
  const refDpoRoot = (activeCase?.references?.dpo && typeof activeCase.references.dpo === 'object')
    ? activeCase.references.dpo
    : {};
  const dpoScopeKeys = new Set();
  if (targetSuspect) {
    dpoScopeKeys.add(getDpoSuspectRefKey(targetSuspect));
    if (typeof targetSuspect === 'object') {
      const nKey = String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '_');
      if (nKey) dpoScopeKeys.add(`name_${nKey}`);
    }
  }
  const dpoKeyList = Array.from(dpoScopeKeys).filter((k) => refDpoRoot[k] && typeof refDpoRoot[k] === 'object');
  const dpoScopedObj = dpoKeyList.reduce((acc, k) => ({ ...acc, ...refDpoRoot[k] }), {});
  TAHAP_7_DPO_PERSIST_KEYS.forEach((k) => {
    const subjCand = (targetSuspect && typeof targetSuspect === 'object')
      ? (targetSuspect[k] ?? targetSuspect[k.toLowerCase()] ?? targetSuspect.dpo_data?.[k] ?? targetSuspect.references?.[k])
      : undefined;
    const val = isClean(subjCand) ? subjCand : dpoScopedObj[k];
    if (isClean(val)) dpoMerged[k] = String(val).trim();
  });

  // 3. Arsip dokumen Tahap 7 sebelumnya (terurut lama -> baru; DPO disaring sesuai tersangka bila terikat)
  const targetId = (targetSuspect && typeof targetSuspect === 'object' && targetSuspect.id) ? String(targetSuspect.id).trim() : '';
  const targetName = (typeof targetSuspect === 'string'
    ? targetSuspect
    : (targetSuspect?.nama || targetSuspect?.nama_lengkap || targetSuspect?.name || '')).trim().toLowerCase().replace(/\s+/g, ' ');

  const t7Docs = (Array.isArray(archivedDocs) ? archivedDocs : [])
    .filter((d) => d && typeof d === 'object' && getTahap7Config(d.template_code || d.code, d.doc_title || d.title).isTahap7Doc)
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  t7Docs.forEach((doc) => {
    const cfg = getTahap7Config(doc.template_code || doc.code, doc.doc_title || doc.title);
    const mv = extractArchivedDocNumberAndDate(doc).metaObj || {};
    if (cfg.group === 'DPO') {
      const docSubjId = String(doc.suspect_id || doc.target_suspect_id || doc.target_subject_id || mv.target_subject_id || '').trim();
      const docSubjName = String(doc.target_suspect_name || mv.NAMA_TERSANGKA || mv.nama_tersangka || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const hasDocTarget = Boolean(docSubjId || docSubjName);
      if (hasDocTarget && (targetId || targetName)) {
        const sameId = targetId && docSubjId && targetId === docSubjId;
        const sameName = targetName && docSubjName && targetName === docSubjName;
        if (!sameId && !sameName) return;
      }
      TAHAP_7_DPO_PERSIST_KEYS.forEach((k) => {
        const cand = mv[k] ?? mv[k.toLowerCase()];
        if (isClean(cand)) dpoMerged[k] = String(cand).trim();
      });
    } else if (cfg.group === 'DPB') {
      TAHAP_7_DPB_PERSIST_KEYS.forEach((k) => {
        const cand = mv[k] ?? mv[k.toLowerCase()];
        if (isClean(cand)) dpbMerged[k] = String(cand).trim();
      });
    } else {
      TAHAP_7_CASE_PERSIST_KEYS.forEach((k) => {
        const cand = mv[k] ?? mv[k.toLowerCase()];
        if (isClean(cand)) caseMerged[k] = String(cand).trim();
      });
    }
  });

  return {
    ...caseMerged,
    ...dpbMerged,
    ...dpoMerged,
    _dpo: dpoMerged,
    _dpb: dpbMerged,
    _case: caseMerged
  };
}

/**
 * Menyusun seluruh 88 tag Kelompok Tahap 7 (Klarifikasi, SP2HP, DPO & DPB)
 * secara ADITIF dengan auto-lookup rujukan arsip (getDokumenRef) & persistensi per-tersangka/perkara.
 */
export function resolveTahap7TagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  targetSuspect = null,
  tahap7Cfg = EMPTY_TAHAP_7_CFG,
  effectiveNomorSurat = '',
  effectiveTanggalSurat = '',
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const savedState = extractCaseTahap7Refs(archivedDocs, activeCase, targetSuspect);
  const savedT6 = extractCaseTahap6Refs(archivedDocs, activeCase);

  const isClean = (v) => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    return Boolean(s) && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val) return '';
    const s = String(val).trim();
    if (!s || /^(\.{2,}|\u2026+|-)$/i.test(s)) return '';
    if (forFormUi) return toIsoDateString(s) || s;
    const iso = toIsoDateString(s);
    return iso ? (formatTanggalIndonesia(iso) || s) : s;
  };
  const resolveInputOrSaved = (key, extraFallback = '') => pickFirstClean(
    cleanInput[key],
    cleanInput[key.toLowerCase()],
    savedState[key],
    extraFallback
  );

  const resolved = {};

  // 1. Undangan Klarifikasi (6 tag)
  const rawKlarifDate = pickFirstClean(
    cleanInput.TANGGAL_KLARIFIKASI_DATE,
    cleanInput.tanggal_klarifikasi_date,
    cleanInput.TANGGAL_KLARIFIKASI_ISO,
    toIsoDateString(cleanInput.TANGGAL_KLARIFIKASI),
    savedState.TANGGAL_KLARIFIKASI_DATE,
    savedState.TANGGAL_KLARIFIKASI_ISO,
    toIsoDateString(savedState.TANGGAL_KLARIFIKASI)
  );
  const rawKlarifTime = pickFirstClean(
    cleanInput.JAM_KLARIFIKASI_TIME,
    cleanInput.jam_klarifikasi_time,
    cleanInput.JAM_KLARIFIKASI,
    savedState.JAM_KLARIFIKASI_TIME,
    savedState.JAM_KLARIFIKASI
  );
  const parsedKlarif = rawKlarifDate ? parseDateParts(rawKlarifDate) : { hari: '', tanggalLengkap: '' };
  resolved.STATUS_DIUNDANG = resolveInputOrSaved('STATUS_DIUNDANG', tahap7Cfg.needsKlarifikasi ? 'Pelapor' : '');
  resolved.HARI_KLARIFIKASI = pickFirstClean(
    !rawKlarifDate ? cleanInput.HARI_KLARIFIKASI : '',
    parsedKlarif.hari,
    savedState.HARI_KLARIFIKASI
  );
  resolved.TANGGAL_KLARIFIKASI = forFormUi
    ? (toIsoDateString(rawKlarifDate) || rawKlarifDate || pickFirstClean(cleanInput.TANGGAL_KLARIFIKASI, savedState.TANGGAL_KLARIFIKASI))
    : pickFirstClean(
        rawKlarifDate ? formatTanggalIndonesia(rawKlarifDate) : '',
        parsedKlarif.tanggalLengkap,
        cleanInput.TANGGAL_KLARIFIKASI,
        savedState.TANGGAL_KLARIFIKASI
      );
  resolved.JAM_KLARIFIKASI = rawKlarifTime ? (formatJamPolri(rawKlarifTime) || rawKlarifTime) : '';
  resolved.TEMPAT_KLARIFIKASI = resolveInputOrSaved(
    'TEMPAT_KLARIFIKASI',
    tahap7Cfg.needsKlarifikasi ? 'Ruang Unit Idik Satreskrim Polres Kolaka Timur' : ''
  );
  resolved.DOKUMEN_DIBAWA_KLARIFIKASI = resolveInputOrSaved('DOKUMEN_DIBAWA_KLARIFIKASI');

  // 2. SP2HP Penyelidikan & Penyidikan (12 tag)
  [1, 2, 3].forEach((n) => {
    resolved[`PERKEMBANGAN_LIDIK_${n}`] = resolveInputOrSaved(`PERKEMBANGAN_LIDIK_${n}`);
    resolved[`RTL_LIDIK_${n}`] = resolveInputOrSaved(`RTL_LIDIK_${n}`);
    resolved[`PERKEMBANGAN_SIDIK_${n}`] = resolveInputOrSaved(`PERKEMBANGAN_SIDIK_${n}`);
    resolved[`RTL_SIDIK_${n}`] = resolveInputOrSaved(`RTL_SIDIK_${n}`);
  });

  // 3. Rujukan Otomatis DPO via getDokumenRef (per-tersangka)
  const dpoRef = getDokumenRef(
    archivedDocs,
    ['DAFTAR_PENCARIAN_ORANG_DPO', '04_DAFTAR_PENCARIAN_ORANG_DPO', 'DPO', 'S-23'],
    targetSuspect
  );
  const cabutDpoRef = getDokumenRef(
    archivedDocs,
    ['PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO', '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO', 'PENCABUTAN_DPO', 'S-23.5'],
    targetSuspect
  );
  const bantuanDpoRef = getDokumenRef(
    archivedDocs,
    ['SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN', '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN', 'S-23.1'],
    targetSuspect
  );

  resolved.NO_DPO = resolveInputOrSaved(
    'NO_DPO',
    pickFirstClean(tahap7Cfg.subtype === '04_DPO' ? effectiveNomorSurat : '', dpoRef.docNo)
  );
  resolved.TGL_DPO = fmtDate(pickFirstClean(
    cleanInput.TGL_DPO,
    cleanInput.TANGGAL_DPO,
    savedState.TGL_DPO,
    tahap7Cfg.subtype === '04_DPO' ? effectiveTanggalSurat : '',
    dpoRef.rawDate || dpoRef.formattedDate
  ));
  resolved.NO_CABUT_DPO = resolveInputOrSaved(
    'NO_CABUT_DPO',
    pickFirstClean(tahap7Cfg.subtype === '08_CABUT_DPO' ? effectiveNomorSurat : '', cabutDpoRef.docNo)
  );
  resolved.TGL_CABUT_DPO = fmtDate(pickFirstClean(
    cleanInput.TGL_CABUT_DPO,
    cleanInput.TANGGAL_CABUT_DPO,
    savedState.TGL_CABUT_DPO,
    tahap7Cfg.subtype === '08_CABUT_DPO' ? effectiveTanggalSurat : '',
    cabutDpoRef.rawDate || cabutDpoRef.formattedDate
  ));
  resolved.NO_SURAT_BANTUAN_DPO = resolveInputOrSaved(
    'NO_SURAT_BANTUAN_DPO',
    pickFirstClean(tahap7Cfg.subtype === '05_BANTUAN_DPO' ? effectiveNomorSurat : '', bantuanDpoRef.docNo)
  );
  resolved.TGL_SURAT_BANTUAN_DPO = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_BANTUAN_DPO,
    cleanInput.TANGGAL_SURAT_BANTUAN_DPO,
    savedState.TGL_SURAT_BANTUAN_DPO,
    tahap7Cfg.subtype === '05_BANTUAN_DPO' ? effectiveTanggalSurat : '',
    bantuanDpoRef.rawDate || bantuanDpoRef.formattedDate
  ));
  resolved.INSTANSI_PEMINTA_DPO = resolveInputOrSaved('INSTANSI_PEMINTA_DPO');
  resolved.NO_SURAT_PEMINTA_DPO = resolveInputOrSaved('NO_SURAT_PEMINTA_DPO');
  resolved.TGL_SURAT_PEMINTA_DPO = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_PEMINTA_DPO,
    cleanInput.TANGGAL_SURAT_PEMINTA_DPO,
    savedState.TGL_SURAT_PEMINTA_DPO
  ));

  // Detail DPO (10 tag)
  resolved.KONTAK_DPO = resolveInputOrSaved('KONTAK_DPO', targetSuspect?.no_hp || targetSuspect?.phone || '');
  resolved.RIWAYAT_HUKUM_DPO = resolveInputOrSaved('RIWAYAT_HUKUM_DPO');
  resolved.RUMUS_DACTILOSCOPY_DPO = resolveInputOrSaved('RUMUS_DACTILOSCOPY_DPO');
  resolved.CIRI_KHUSUS_DPO = resolveInputOrSaved('CIRI_KHUSUS_DPO');
  resolved.NO_REG_TP_DPO = resolveInputOrSaved('NO_REG_TP_DPO');
  resolved.KET_LAIN_DPO = resolveInputOrSaved('KET_LAIN_DPO');
  resolved.ALASAN_CABUT_DPO = resolveInputOrSaved(
    'ALASAN_CABUT_DPO',
    tahap7Cfg.needsCabutDpo ? 'telah tertangkap' : ''
  );
  resolved.URAIAN_CARI_DPO = resolveInputOrSaved('URAIAN_CARI_DPO');
  resolved.URAIAN_SERAH_DIRI = resolveInputOrSaved('URAIAN_SERAH_DIRI');
  resolved.KONDISI_FISIK_SERAH_DIRI = resolveInputOrSaved('KONDISI_FISIK_SERAH_DIRI', 'sehat jasmani dan rohani');

  // 4. Rujukan Otomatis DPB via getDokumenRef (level perkara)
  const dpbRef = getDokumenRef(
    archivedDocs,
    ['DAFTAR_PENCARIAN_BARANG_DPB', '10_DAFTAR_PENCARIAN_BARANG_DPB', 'DPB', 'S-24']
  );
  const cabutDpbRef = getDokumenRef(
    archivedDocs,
    ['PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB', '14_PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB', 'PENCABUTAN_DPB', 'S-24.4']
  );
  const bantuanDpbRef = getDokumenRef(
    archivedDocs,
    ['SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN', '11_SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN', 'S-24.1']
  );
  const tapSitaDpbRef = getDokumenRef(
    archivedDocs,
    ['TAP_SITA', 'TAP_IZIN_SITA', 'PENETAPAN_SITA_PN', 'IZIN_SITA_PN']
  );

  resolved.NO_DPB = resolveInputOrSaved(
    'NO_DPB',
    pickFirstClean(tahap7Cfg.subtype === '10_DPB' ? effectiveNomorSurat : '', dpbRef.docNo)
  );
  resolved.TGL_DPB = fmtDate(pickFirstClean(
    cleanInput.TGL_DPB,
    cleanInput.TANGGAL_DPB,
    savedState.TGL_DPB,
    tahap7Cfg.subtype === '10_DPB' ? effectiveTanggalSurat : '',
    dpbRef.rawDate || dpbRef.formattedDate
  ));
  resolved.NO_CABUT_DPB = resolveInputOrSaved(
    'NO_CABUT_DPB',
    pickFirstClean(tahap7Cfg.subtype === '14_CABUT_DPB' ? effectiveNomorSurat : '', cabutDpbRef.docNo)
  );
  resolved.TGL_CABUT_DPB = fmtDate(pickFirstClean(
    cleanInput.TGL_CABUT_DPB,
    cleanInput.TANGGAL_CABUT_DPB,
    savedState.TGL_CABUT_DPB,
    tahap7Cfg.subtype === '14_CABUT_DPB' ? effectiveTanggalSurat : '',
    cabutDpbRef.rawDate || cabutDpbRef.formattedDate
  ));
  resolved.NO_TAP_SITA_DPB = resolveInputOrSaved(
    'NO_TAP_SITA_DPB',
    pickFirstClean(cleanInput.NO_TAP_SITA, savedT6.NO_TAP_SITA, tapSitaDpbRef.metaObj?.NO_TAP_SITA, tapSitaDpbRef.docNo)
  );
  resolved.TGL_TAP_SITA_DPB = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_SITA_DPB,
    cleanInput.TANGGAL_TAP_SITA_DPB,
    savedState.TGL_TAP_SITA_DPB,
    cleanInput.TGL_TAP_SITA,
    savedT6.TGL_TAP_SITA,
    tapSitaDpbRef.metaObj?.TGL_TAP_SITA,
    tapSitaDpbRef.rawDate || tapSitaDpbRef.formattedDate
  ));
  resolved.NO_SURAT_BANTUAN_DPB = resolveInputOrSaved(
    'NO_SURAT_BANTUAN_DPB',
    pickFirstClean(tahap7Cfg.subtype === '11_BANTUAN_DPB' ? effectiveNomorSurat : '', bantuanDpbRef.docNo)
  );
  resolved.TGL_SURAT_BANTUAN_DPB = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_BANTUAN_DPB,
    cleanInput.TANGGAL_SURAT_BANTUAN_DPB,
    savedState.TGL_SURAT_BANTUAN_DPB,
    tahap7Cfg.subtype === '11_BANTUAN_DPB' ? effectiveTanggalSurat : '',
    bantuanDpbRef.rawDate || bantuanDpbRef.formattedDate
  ));

  // 15 Spesifikasi Barang DPB + 4 Uraian/Kondisi
  TAHAP_7_DPB_SPEC_KEYS.forEach((k) => {
    resolved[k] = resolveInputOrSaved(k);
  });
  TAHAP_7_DPB_URAIAN_KEYS.forEach((k) => {
    resolved[k] = resolveInputOrSaved(k);
  });

  // Sinkronisasi Penguasa Barang 11-Butir dari state DPB tersimpan bila belum terisi dari input form aktif
  if (tahap7Cfg.needsPenguasaBarang) {
    TAHAP_7_PENGUASA_11_KEYS.forEach((pk) => {
      const val = resolveInputOrSaved(pk, savedState._dpb?.[pk] || '');
      if (isClean(val)) {
        resolved[pk] = val;
      }
    });
  }

  // Sinkronisasi 2 Saksi BA dari state DPO/DPB tersimpan pada BA 06, 07, 12, 13
  if (tahap7Cfg.needs2Saksi) {
    TAHAP_7_WITNESS_12_KEYS.forEach((wk) => {
      const val = resolveInputOrSaved(wk);
      if (isClean(val)) {
        resolved[wk] = val;
      }
    });
  }

  // 5. 4 Grup Waktu BA via buildWaktuBATags (CARI_DPO, SERAH_DIRI, CARI_DPB, SERAH_DPB = 24 tag)
  TAHAP_7_WAKTU_SUFFIXES.forEach((suf) => {
    const dateKey = `TANGGAL_${suf}_DATE`;
    const isoKey = `TANGGAL_${suf}_ISO`;
    const timeKey = `JAM_${suf}_TIME`;
    const rawDateInput = pickFirstClean(
      cleanInput[dateKey],
      cleanInput[dateKey.toLowerCase()],
      cleanInput[isoKey],
      toIsoDateString(cleanInput[`TANGGAL_${suf}`]),
      savedState[dateKey],
      savedState[isoKey],
      toIsoDateString(savedState[`TANGGAL_${suf}`])
    );
    const rawTimeInput = pickFirstClean(
      cleanInput[timeKey],
      cleanInput[timeKey.toLowerCase()],
      cleanInput[`JAM_${suf}`],
      savedState[timeKey],
      savedState[`JAM_${suf}`],
      '10:00'
    );
    const wTags = buildWaktuBATags(rawDateInput, rawTimeInput, suf, activeRawDate);
    Object.entries(wTags).forEach(([wk, wv]) => {
      if (!rawDateInput && isClean(cleanInput[wk])) {
        resolved[wk] = String(cleanInput[wk]).trim();
      } else {
        resolved[wk] = wv;
      }
    });
  });

  return resolved;
}

// ============================================================================
// KELOMPOK TAHAP 8: 7 BERITA ACARA HAK (S-38.3 — 10 TAG BARU)
// ============================================================================

export const TAHAP_8_STATUS_PIHAK_OPTIONS = [
  'Tersangka',
  'Saksi',
  'Korban',
  'Penyandang Disabilitas'
];

export const TAHAP_8_WAKTU_SUFFIXES = ['BA_HAK'];

export const TAHAP_8_WAKTU_TAG_KEYS = TAHAP_8_WAKTU_SUFFIXES.flatMap((suf) => [
  `HARI_${suf}`,
  `TANGGAL_${suf}`,
  `BULAN_${suf}`,
  `TAHUN_${suf}`,
  `TERBILANG_TAHUN_${suf}`,
  `JAM_${suf}`
]);

export const TAHAP_8_SPECIFIC_TAG_KEYS = [
  'URAIAN_PEMENUHAN_HAK',
  'STATUS_PIHAK_HAK',
  'NO_SPRIN_PULIH_HAK',
  'TGL_SPRIN_PULIH_HAK'
];

export const TAHAP_8_TAG_KEYS = Array.from(new Set([
  ...TAHAP_8_WAKTU_TAG_KEYS,
  ...TAHAP_8_SPECIFIC_TAG_KEYS
]));

const TAHAP_8_WITNESS_12_KEYS = [
  'NAMA_SAKSI_1', 'NIK_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1',
  'NAMA_SAKSI_2', 'NIK_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2'
];

const TAHAP_8_PARTY_11_KEYS = ['KORBAN', 'SAKSI', 'PIHAK'].flatMap((suf) =>
  Object.keys(buildPerson11Tags({}, suf))
);

export const TAHAP_8_SUSPECT_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_8_TAG_KEYS,
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  'NO_PUTUSAN_PRAPID',
  'TGL_PUTUSAN_PRAPID',
  ...TAHAP_8_WITNESS_12_KEYS
]));

export const TAHAP_8_CASE_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_8_TAG_KEYS,
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  ...TAHAP_8_PARTY_11_KEYS,
  ...TAHAP_8_WITNESS_12_KEYS
]));

export const TAHAP_8_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_8_SUSPECT_PERSIST_KEYS,
  ...TAHAP_8_CASE_PERSIST_KEYS
]));

export const AUDIT_TAHAP_8_DOCS_7 = [
  { num: '16', code: '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', perSuspect: true, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Tsk' },
  { num: '17', code: '17_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', perSuspect: false, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Saksi' },
  { num: '18', code: '18_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN', perSuspect: false, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Korban' },
  { num: '19', code: '19_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS', perSuspect: false, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Disabilitas' },
  { num: '20', code: '20_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN', perSuspect: false, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Perempuan' },
  { num: '21', code: '21_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA', canonical: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA', perSuspect: false, kodeResmi: 'S-38.3', prefix: 'BA.Hak.Lansia' },
  { num: '22', code: '22_BA_PEMULIHAN_HAK', canonical: 'BA_PEMULIHAN_HAK', perSuspect: true, kodeResmi: 'S-38.3', prefix: 'BA.Pulih.Hak' }
];

const EMPTY_TAHAP_8_CFG = Object.freeze({
  isTahap8Doc: false,
  subtype: null,
  needsWaktuBA: false,
  baSuffix: '',
  person11Suffix: '',
  defaultStatusPihak: '',
  needsPemulihanHak: false,
  needs2Saksi: false,
  perSuspect: false
});

/**
 * Mengidentifikasi apakah template aktif termasuk salah satu dari 7 Berita Acara Hak Tahap 8 (S-38.3).
 */
export function getTahap8Config(templateCode = '', templateTitle = '') {
  const rc = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rc, templateTitle);

  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA' || rc === '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '16_BA_HAK_TSK',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: '',
      defaultStatusPihak: 'Tersangka',
      needs2Saksi: true,
      perSuspect: true
    };
  }
  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI' || rc === '17_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '17_BA_HAK_SAKSI',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: 'SAKSI',
      defaultStatusPihak: 'Saksi',
      needs2Saksi: true
    };
  }
  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN' || rc === '18_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '18_BA_HAK_KORBAN',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: 'KORBAN',
      defaultStatusPihak: 'Korban',
      needs2Saksi: true
    };
  }
  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS' || rc === '19_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '19_BA_HAK_DISABILITAS',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: 'PIHAK',
      defaultStatusPihak: 'Penyandang Disabilitas',
      needs2Saksi: true
    };
  }
  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN' || rc === '20_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '20_BA_HAK_PEREMPUAN',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: 'PIHAK',
      defaultStatusPihak: 'Korban',
      needs2Saksi: true
    };
  }
  if (canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA' || rc === '21_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '21_BA_HAK_LANSIA',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: 'PIHAK',
      defaultStatusPihak: 'Korban',
      needs2Saksi: true
    };
  }
  if (canon === 'BA_PEMULIHAN_HAK' || rc === '22_BA_PEMULIHAN_HAK') {
    return {
      ...EMPTY_TAHAP_8_CFG,
      isTahap8Doc: true,
      subtype: '22_BA_PEMULIHAN_HAK',
      needsWaktuBA: true,
      baSuffix: 'BA_HAK',
      person11Suffix: '',
      defaultStatusPihak: 'Tersangka',
      needsPemulihanHak: true,
      needs2Saksi: true,
      perSuspect: true
    };
  }
  return EMPTY_TAHAP_8_CFG;
}

function extractCaseTahap8Refs(archivedDocs = [], activeCase = {}, targetSuspect = null) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-)$/i.test(String(v).trim());
  const caseMerged = {};
  const suspectMerged = {};

  const refCase = (activeCase?.references?.tahap8Case && typeof activeCase.references.tahap8Case === 'object')
    ? activeCase.references.tahap8Case
    : {};
  TAHAP_8_CASE_PERSIST_KEYS.forEach((k) => {
    if (isClean(refCase[k])) caseMerged[k] = String(refCase[k]).trim();
  });

  const refSuspectRoot = (activeCase?.references?.tahap8Suspect && typeof activeCase.references.tahap8Suspect === 'object')
    ? activeCase.references.tahap8Suspect
    : {};
  const scopeKeys = new Set();
  if (targetSuspect) {
    scopeKeys.add(getDpoSuspectRefKey(targetSuspect));
    if (typeof targetSuspect === 'object') {
      const nKey = String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '_');
      if (nKey) scopeKeys.add(`name_${nKey}`);
    }
  }
  const matchedKeys = Array.from(scopeKeys).filter((k) => refSuspectRoot[k] && typeof refSuspectRoot[k] === 'object');
  const scopedObj = matchedKeys.reduce((acc, k) => ({ ...acc, ...refSuspectRoot[k] }), {});
  TAHAP_8_SUSPECT_PERSIST_KEYS.forEach((k) => {
    if (isClean(scopedObj[k])) suspectMerged[k] = String(scopedObj[k]).trim();
  });

  const t8Docs = (Array.isArray(archivedDocs) ? archivedDocs : [])
    .filter((d) => d && typeof d === 'object' && getTahap8Config(d.template_code || d.code, d.doc_title || d.title).isTahap8Doc)
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  t8Docs.forEach((doc) => {
    const cfgDoc = getTahap8Config(doc.template_code || doc.code, doc.doc_title || doc.title);
    const mv = extractArchivedDocNumberAndDate(doc).metaObj || {};
    if (cfgDoc.perSuspect) {
      if (!targetSuspect || archivedDocMatchesSuspect(doc, targetSuspect)) {
        TAHAP_8_SUSPECT_PERSIST_KEYS.forEach((k) => {
          const cand = mv[k] ?? mv[k.toLowerCase()];
          if (isClean(cand)) suspectMerged[k] = String(cand).trim();
        });
      }
    } else {
      TAHAP_8_CASE_PERSIST_KEYS.forEach((k) => {
        const cand = mv[k] ?? mv[k.toLowerCase()];
        if (isClean(cand)) caseMerged[k] = String(cand).trim();
      });
    }
  });

  return {
    ...caseMerged,
    ...suspectMerged,
    _case: caseMerged,
    _suspect: suspectMerged
  };
}

/**
 * Menyusun seluruh 10 tag Berita Acara Hak Tahap 8 (6 waktu BA_HAK + 4 tag pemenuhan/pemulihan hak)
 * secara ADITIF dengan auto-lookup Sprin Pemulihan Hak & sinkronisasi 2 Saksi Pendamping.
 */
export function resolveTahap8TagValues({
  cleanInput = {},
  archivedDocs = [],
  activeCase = {},
  targetSuspect = null,
  tahap8Cfg = EMPTY_TAHAP_8_CFG,
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const allRefs = extractCaseTahap8Refs(archivedDocs, activeCase, targetSuspect);
  const savedState = tahap8Cfg?.perSuspect ? (allRefs._suspect || {}) : (allRefs._case || {});

  const isClean = (v) => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    return Boolean(s) && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(s);
  };
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!val) return '';
    const s = String(val).trim();
    if (!s || /^(\.{2,}|\u2026+|-)$/i.test(s)) return '';
    if (forFormUi) return toIsoDateString(s) || s;
    const iso = toIsoDateString(s);
    return iso ? (formatTanggalIndonesia(iso) || s) : s;
  };
  const resolveInputOrSaved = (key, extraFallback = '') => pickFirstClean(
    cleanInput[key],
    cleanInput[key.toLowerCase()],
    savedState[key],
    extraFallback
  );

  const sprinPulihRef = getDokumenRef(
    archivedDocs,
    ['SPRIN_PULIH_HAK', 'SP_PULIH_HAK', 'SURAT_PERINTAH_PEMULIHAN_HAK'],
    targetSuspect
  );

  const resolved = {};

  // 1. 6 Tag Waktu BA Hak (via buildWaktuBATags(..., 'BA_HAK'))
  const rawDateInput = pickFirstClean(
    cleanInput.TANGGAL_BA_HAK_DATE,
    cleanInput.tanggal_ba_hak_date,
    cleanInput.TANGGAL_BA_HAK_ISO,
    toIsoDateString(cleanInput.TANGGAL_BA_HAK),
    savedState.TANGGAL_BA_HAK_DATE,
    savedState.TANGGAL_BA_HAK_ISO,
    toIsoDateString(savedState.TANGGAL_BA_HAK)
  );
  const rawTimeInput = pickFirstClean(
    cleanInput.JAM_BA_HAK_TIME,
    cleanInput.jam_ba_hak_time,
    cleanInput.JAM_BA_HAK,
    savedState.JAM_BA_HAK_TIME,
    savedState.JAM_BA_HAK,
    '10:00'
  );
  const wTags = buildWaktuBATags(rawDateInput, rawTimeInput, 'BA_HAK', activeRawDate);
  Object.entries(wTags).forEach(([wk, wv]) => {
    if (!rawDateInput && isClean(cleanInput[wk])) {
      resolved[wk] = String(cleanInput[wk]).trim();
    } else {
      resolved[wk] = wv;
    }
  });

  // 2. 4 Tag Pemenuhan & Pemulihan Hak
  resolved.URAIAN_PEMENUHAN_HAK = resolveInputOrSaved('URAIAN_PEMENUHAN_HAK');
  resolved.STATUS_PIHAK_HAK = pickFirstClean(
    cleanInput.STATUS_PIHAK_HAK,
    cleanInput.status_pihak_hak,
    tahap8Cfg?.defaultStatusPihak,
    savedState.STATUS_PIHAK_HAK,
    'Tersangka'
  );
  resolved.NO_SPRIN_PULIH_HAK = resolveInputOrSaved(
    'NO_SPRIN_PULIH_HAK',
    pickFirstClean(
      cleanInput.NOMOR_SPRIN_PULIH_HAK,
      sprinPulihRef.docNo,
      activeCase?.no_sprin_pulih_hak,
      activeCase?.references?.no_sprin_pulih_hak
    )
  );
  resolved.TGL_SPRIN_PULIH_HAK = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_PULIH_HAK,
    cleanInput.tgl_sprin_pulih_hak,
    cleanInput.TANGGAL_SPRIN_PULIH_HAK,
    cleanInput.tanggal_sprin_pulih_hak,
    savedState.TGL_SPRIN_PULIH_HAK,
    sprinPulihRef.rawDate || sprinPulihRef.formattedDate,
    activeCase?.tgl_sprin_pulih_hak,
    activeCase?.references?.tgl_sprin_pulih_hak
  ));

  // 3. Sinkronisasi 2 Saksi Pendamping & 11-butir PIHAK/KORBAN/SAKSI dari state Tahap 8 bila terisi
  if (tahap8Cfg?.isTahap8Doc) {
    TAHAP_8_WITNESS_12_KEYS.forEach((wk) => {
      const wVal = resolveInputOrSaved(wk);
      if (isClean(wVal)) {
        resolved[wk] = wVal;
      }
    });
    if (tahap8Cfg.person11Suffix) {
      const p11Keys = Object.keys(buildPerson11Tags({}, tahap8Cfg.person11Suffix));
      p11Keys.forEach((pk) => {
        const pVal = resolveInputOrSaved(pk);
        if (isClean(pVal)) {
          resolved[pk] = pVal;
        }
      });
    }
  }

  return resolved;
}


// ============================================================================
// VARIAN SPDP (KORPORASI, TANPA TERSANGKA, KEMBALI P-20, LANJUTAN TSK & KORP)
// ============================================================================

export const SPDP_KORPORASI_7_KEYS = [
  'NAMA_KORPORASI',
  'TEMPAT_TGL_AKTA_KORPORASI',
  'TEMPAT_KEDUDUKAN_KORPORASI',
  'KEBANGSAAN_KORPORASI',
  'JENIS_KORPORASI',
  'BENTUK_USAHA_KORPORASI',
  'PENANGGUNG_JAWAB_KORPORASI'
];

export const SPDP_P20_KEYS = [
  'NO_SPDP',
  'TGL_SPDP',
  'HARI_SPDP_LAMA',
  'NO_SURAT_P20',
  'TGL_SURAT_P20',
  'TEMPAT_KEJADIAN',
  'WAKTU_KEJADIAN',
  'PERKEMBANGAN_SPDP_1',
  'PERKEMBANGAN_SPDP_2',
  'PERKEMBANGAN_SPDP_3',
  'RTL_SPDP_1',
  'RTL_SPDP_2',
  'RTL_SPDP_3'
];

export const SPDP_LANJUTAN_17_KEYS = [
  'NO_SPDP',
  'TGL_SPDP',
  'NO_TAP_HENTI_SIDIK',
  'TGL_TAP_HENTI_SIDIK',
  'NO_SP_HENTI_SIDIK',
  'TGL_SP_HENTI_SIDIK',
  'NAMA_PN',
  'NO_PUTUSAN_PRAPID',
  'TGL_PUTUSAN_PRAPID',
  'NO_TAP_CABUT_HENTI_SIDIK',
  'TGL_TAP_CABUT_HENTI_SIDIK',
  'NO_SP_CABUT_HENTI_SIDIK',
  'TGL_SP_CABUT_HENTI_SIDIK',
  'NO_SPRIN_SIDIK_LANJUTAN',
  'TGL_SPRIN_SIDIK_LANJUTAN',
  'NO_SPRIN_GAS_LANJUTAN',
  'TGL_SPRIN_GAS_LANJUTAN'
];

export const SPDP_VARIAN_PERSIST_KEYS = Array.from(new Set([
  ...SPDP_KORPORASI_7_KEYS,
  ...SPDP_P20_KEYS,
  ...SPDP_LANJUTAN_17_KEYS,
  'NO_SP_TAP_TSK',
  'TGL_SP_TAP_TSK'
]));

export const SPDP_VARIAN_TAG_KEYS = Array.from(new Set([
  ...SPDP_VARIAN_PERSIST_KEYS,
  'NOMOR_KORPORASI_SP_TAP_TSK',
  'NO_KORPORASI',
  'TGL_SURAT_P_20',
  'NO_SURAT_P_20'
]));

const EMPTY_SPDP_VARIAN_CFG = {
  isSpdpVarianDoc: false,
  subtype: '',
  needsKorporasi: false,
  needsSpTapTsk: false,
  isTanpaTersangka: false,
  needsP20: false,
  isP20: false,
  needsLanjutan: false,
  isLanjutan: false
};

/**
 * Menentukan konfigurasi 5 varian dokumen SPDP agar panel form & resolver terisolasi rapi.
 */
export function getSpdpVarianConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const titleUpper = String(templateTitle || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (canon === 'SPDP_KORPORASI') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_KORPORASI',
      needsKorporasi: true,
      needsSpTapTsk: true
    };
  }
  if (
    canon === 'SPDP_TANPA_TERSANGKA' ||
    canon === 'SPDP_LIDIK_ANON' ||
    rawUpper === 'SPDP_ANONIM' ||
    rawUpper === 'SPDP_DALAM_LIDIK' ||
    titleUpper.includes('TANPA TERSANGKA')
  ) {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_TANPA_TERSANGKA',
      isTanpaTersangka: true
    };
  }
  if (
    canon === 'PENGIRIMAN_KEMBALI_SPDP_P20' ||
    rawUpper === '10_SURAT_PENGIRIMAN_KEMBALI_SPDP_SETELAH_P20' ||
    rawUpper === 'S-2.2'
  ) {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'PENGIRIMAN_KEMBALI_SPDP_P20',
      needsP20: true,
      isP20: true
    };
  }
  if (canon === 'SPDP_LANJUTAN_TSK') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_LANJUTAN_TSK',
      needsLanjutan: true,
      isLanjutan: true
    };
  }
  if (canon === 'SPDP_LANJUTAN_KORPORASI') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_LANJUTAN_KORPORASI',
      needsKorporasi: true,
      needsLanjutan: true,
      isLanjutan: true
    };
  }

  return EMPTY_SPDP_VARIAN_CFG;
}

/**
 * Mengambil state tersimpan varian SPDP (termasuk data korporasi) dari perkara & riwayat arsip.
 */
export function extractCaseSpdpVarianRefs(archivedDocs = [], activeCase = {}) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(v).trim());
  const refVarian = (activeCase?.references?.spdpVarian && typeof activeCase.references.spdpVarian === 'object')
    ? activeCase.references.spdpVarian
    : {};
  const refPenghentian = (activeCase?.references?.penghentian && typeof activeCase.references.penghentian === 'object')
    ? activeCase.references.penghentian
    : {};
  const merged = {};

  (Array.isArray(archivedDocs) ? archivedDocs : []).forEach((doc) => {
    const parsedArch = extractArchivedDocNumberAndDate(doc);
    const meta = (parsedArch?.metaObj && typeof parsedArch.metaObj === 'object') ? parsedArch.metaObj : ((doc?.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {});
    SPDP_VARIAN_PERSIST_KEYS.forEach((k) => {
      const cand = meta[k] ?? meta[k.toLowerCase()];
      if (!merged[k] && isClean(cand)) {
        merged[k] = String(cand).trim();
      }
    });
  });

  SPDP_VARIAN_PERSIST_KEYS.forEach((k) => {
    if (isClean(refVarian[k])) {
      merged[k] = String(refVarian[k]).trim();
    } else if (!merged[k] && isClean(refPenghentian[k])) {
      merged[k] = String(refPenghentian[k]).trim();
    }
  });

  return merged;
}

/**
 * Meresolusi seluruh tag 5 varian SPDP (Korporasi 7 butir + SP Tap Tsk, Tanpa Tersangka,
 * Pengiriman Kembali SPDP P-20, SPDP Lanjutan Tersangka, SPDP Lanjutan Korporasi).
 */
export function resolveSpdpVarianTagValues({
  templateCode = '',
  templateTitle = '',
  activeCase = {},
  cleanInput = {},
  archivedDocs = [],
  activeRawDate = '',
  forFormUi = false
} = {}) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(v).trim());
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };
  const cfg = getSpdpVarianConfig(templateCode, templateTitle);
  const savedState = extractCaseSpdpVarianRefs(archivedDocs, activeCase);

  const fmtDate = (val) => {
    if (!isClean(val)) return '';
    const s = String(val).trim();
    if (forFormUi) return toIsoDateString(s) || '';
    return formatTanggalIndonesia(s) || s;
  };

  const resolveInputOrSaved = (key, fallbackVal = '') => {
    return pickFirstClean(
      cleanInput[key],
      cleanInput[key.toLowerCase()],
      savedState[key],
      fallbackVal
    );
  };

  // Auto-lookup dokumen rujukan dari arsip perkara
  const spdpAwalRef = getDokumenRef(archivedDocs, [
    'SPDP_TSK',
    'SPDP_TERLAPOR',
    'SPDP_TANPA_TERSANGKA',
    'SPDP_LIDIK_ANON',
    'SPDP_ANONIM',
    'SPDP_KORPORASI',
    'SPDP',
    'SURAT_PEMBERITAHUAN_DIMULAINYA_PENYIDIKAN'
  ]);
  const spTapTskRef = getDokumenRef(archivedDocs, [
    'TAP_TSK',
    'SP_TAP_TSK',
    'SURAT_KETETAPAN_TERSANGKA',
    'KETETAPAN_TERSANGKA',
    'S-6.4'
  ]);
  const p20Ref = getDokumenRef(archivedDocs, ['P20', 'P_20', 'SURAT_P20', 'P-20']);
  const spHentiRef = getDokumenRef(archivedDocs, [
    'SPRIN_PENGHENTIAN_PENYIDIKAN',
    '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    'SP_HENTI_SIDIK',
    'SPRIN_HENTI_SIDIK'
  ]);
  const tapHentiRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    'TAP_HENTI_SIDIK',
    'KETETAPAN_HENTI_SIDIK'
  ]);
  const spCabutHentiRef = getDokumenRef(archivedDocs, [
    'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    '26_SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_CABUT_HENTI_SIDIK',
    'SP_CABUT_HENTI_SIDIK',
    'S-1.8'
  ]);
  const tapCabutHentiRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    '27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'TAP_CABUT_HENTI_SIDIK',
    'S-1.9'
  ]);
  const sprinSidikLanjutanRef = getDokumenRef(archivedDocs, [
    'SPRIN_SIDIK_LANJUTAN',
    'SPRIN_PENYIDIKAN_LANJUTAN',
    'SP_SIDIK_LANJUTAN'
  ]);
  const sprinGasLanjutanRef = getDokumenRef(archivedDocs, [
    'SPRIN_GAS_SIDIK_LANJUTAN',
    'SPRIN_TUGAS_SIDIK_LANJUTAN',
    'SP_GAS_SIDIK_LANJUTAN'
  ]);

  const resolved = {};

  // 1. 7 Tag Identitas Korporasi + SP Tap Tersangka Korporasi
  SPDP_KORPORASI_7_KEYS.forEach((k) => {
    const defaultVal = k === 'KEBANGSAAN_KORPORASI' ? 'Indonesia' : '';
    resolved[k] = resolveInputOrSaved(
      k,
      pickFirstClean(
        activeCase?.[k.toLowerCase()],
        defaultVal
      )
    );
  });

  resolved.NO_SP_TAP_TSK = pickFirstClean(
    cleanInput.NO_SP_TAP_TSK,
    cleanInput.no_sp_tap_tsk,
    cleanInput.NOMOR_SP_TAP_TSK,
    cleanInput.NO_TAP_TSK,
    savedState.NO_SP_TAP_TSK,
    spTapTskRef.docNo,
    activeCase?.no_tap_tsk,
    activeCase?.references?.no_tap_tsk
  );
  resolved.TGL_SP_TAP_TSK = fmtDate(pickFirstClean(
    cleanInput.TGL_SP_TAP_TSK,
    cleanInput.tgl_sp_tap_tsk,
    cleanInput.TANGGAL_SP_TAP_TSK,
    cleanInput.TGL_TAP_TSK,
    savedState.TGL_SP_TAP_TSK,
    spTapTskRef.rawDate || spTapTskRef.formattedDate,
    activeCase?.tgl_tap_tsk,
    activeCase?.references?.tgl_tap_tsk
  ));

  // 2. Rujukan SPDP Awal (untuk P-20 & Lanjutan Pasca Praperadilan)
  const rawSpdpAwalDate = pickFirstClean(
    cleanInput.TGL_SPDP,
    cleanInput.tgl_spdp,
    cleanInput.TANGGAL_SPDP_LAMA,
    savedState.TGL_SPDP,
    spdpAwalRef.rawDate || spdpAwalRef.formattedDate,
    activeCase?.tgl_spdp,
    activeCase?.references?.tgl_spdp
  );
  resolved.NO_SPDP = pickFirstClean(
    cleanInput.NO_SPDP,
    cleanInput.no_spdp,
    cleanInput.NO_SPDP_LAMA,
    savedState.NO_SPDP,
    spdpAwalRef.docNo,
    activeCase?.no_spdp,
    activeCase?.references?.no_spdp
  );
  resolved.TGL_SPDP = fmtDate(rawSpdpAwalDate);

  const computedHariSpdpLama = rawSpdpAwalDate
    ? getNamaHariIndonesia(toIsoDateString(rawSpdpAwalDate) || rawSpdpAwalDate)
    : '';
  resolved.HARI_SPDP_LAMA = pickFirstClean(
    cleanInput.HARI_SPDP_LAMA,
    cleanInput.hari_spdp_lama,
    computedHariSpdpLama,
    savedState.HARI_SPDP_LAMA
  );

  // 3. Tag Pengiriman Kembali SPDP Setelah P-20 (S-2.2)
  resolved.NO_SURAT_P20 = pickFirstClean(
    cleanInput.NO_SURAT_P20,
    cleanInput.no_surat_p20,
    cleanInput.NO_P20,
    savedState.NO_SURAT_P20,
    p20Ref.docNo,
    activeCase?.no_p20,
    activeCase?.references?.no_p20
  );
  resolved.TGL_SURAT_P20 = fmtDate(pickFirstClean(
    cleanInput.TGL_SURAT_P20,
    cleanInput.tgl_surat_p20,
    cleanInput.TANGGAL_SURAT_P20,
    cleanInput.TGL_P20,
    savedState.TGL_SURAT_P20,
    p20Ref.rawDate || p20Ref.formattedDate,
    activeCase?.tgl_p20,
    activeCase?.references?.tgl_p20
  ));

  resolved.TEMPAT_KEJADIAN = pickFirstClean(
    cleanInput.TEMPAT_KEJADIAN,
    cleanInput.tempat_kejadian,
    savedState.TEMPAT_KEJADIAN,
    activeCase?.locus,
    activeCase?.lokasi,
    activeCase?.tempat_kejadian
  );
  resolved.WAKTU_KEJADIAN = pickFirstClean(
    cleanInput.WAKTU_KEJADIAN,
    cleanInput.waktu_kejadian,
    savedState.WAKTU_KEJADIAN,
    activeCase?.tempus,
    activeCase?.waktu_kejadian,
    formatTanggalIndonesia(activeCase?.tgl_kejadian || '')
  );

  ['PERKEMBANGAN_SPDP_1', 'PERKEMBANGAN_SPDP_2', 'PERKEMBANGAN_SPDP_3', 'RTL_SPDP_1', 'RTL_SPDP_2', 'RTL_SPDP_3'].forEach((k) => {
    resolved[k] = resolveInputOrSaved(k);
  });

  // 4. Tag SPDP Lanjutan Pasca Praperadilan (S-2.3 Tersangka & Korporasi)
  resolved.NO_TAP_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_TAP_HENTI_SIDIK,
    cleanInput.no_tap_henti_sidik,
    savedState.NO_TAP_HENTI_SIDIK,
    tapHentiRef.docNo,
    activeCase?.no_tap_henti_sidik,
    activeCase?.references?.penghentian?.NO_TAP_HENTI_SIDIK
  );
  resolved.TGL_TAP_HENTI_SIDIK = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_HENTI_SIDIK,
    cleanInput.tgl_tap_henti_sidik,
    savedState.TGL_TAP_HENTI_SIDIK,
    tapHentiRef.rawDate || tapHentiRef.formattedDate,
    activeCase?.tgl_tap_henti_sidik,
    activeCase?.references?.penghentian?.TGL_TAP_HENTI_SIDIK
  ));

  resolved.NO_SP_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_SP_HENTI_SIDIK,
    cleanInput.no_sp_henti_sidik,
    savedState.NO_SP_HENTI_SIDIK,
    spHentiRef.docNo,
    activeCase?.no_sp_henti_sidik,
    activeCase?.references?.penghentian?.NO_SP_HENTI_SIDIK
  );
  resolved.TGL_SP_HENTI_SIDIK = fmtDate(pickFirstClean(
    cleanInput.TGL_SP_HENTI_SIDIK,
    cleanInput.tgl_sp_henti_sidik,
    savedState.TGL_SP_HENTI_SIDIK,
    spHentiRef.rawDate || spHentiRef.formattedDate,
    activeCase?.tgl_sp_henti_sidik,
    activeCase?.references?.penghentian?.TGL_SP_HENTI_SIDIK
  ));

  resolved.NAMA_PN = pickFirstClean(
    cleanInput.NAMA_PN,
    cleanInput.nama_pn,
    savedState.NAMA_PN,
    activeCase?.nama_pn,
    'Kolaka'
  );

  resolved.NO_PUTUSAN_PRAPID = pickFirstClean(
    cleanInput.NO_PUTUSAN_PRAPID,
    cleanInput.no_putusan_prapid,
    savedState.NO_PUTUSAN_PRAPID,
    activeCase?.no_putusan_prapid,
    activeCase?.references?.penghentian?.NO_PUTUSAN_PRAPID
  );
  resolved.TGL_PUTUSAN_PRAPID = fmtDate(pickFirstClean(
    cleanInput.TGL_PUTUSAN_PRAPID,
    cleanInput.tgl_putusan_prapid,
    savedState.TGL_PUTUSAN_PRAPID,
    activeCase?.tgl_putusan_prapid,
    activeCase?.references?.penghentian?.TGL_PUTUSAN_PRAPID
  ));

  resolved.NO_TAP_CABUT_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_TAP_CABUT_HENTI_SIDIK,
    cleanInput.no_tap_cabut_henti_sidik,
    savedState.NO_TAP_CABUT_HENTI_SIDIK,
    tapCabutHentiRef.docNo,
    activeCase?.no_tap_cabut_henti_sidik,
    activeCase?.references?.penghentian?.NO_TAP_CABUT_HENTI_SIDIK
  );
  resolved.TGL_TAP_CABUT_HENTI_SIDIK = fmtDate(pickFirstClean(
    cleanInput.TGL_TAP_CABUT_HENTI_SIDIK,
    cleanInput.tgl_tap_cabut_henti_sidik,
    savedState.TGL_TAP_CABUT_HENTI_SIDIK,
    tapCabutHentiRef.rawDate || tapCabutHentiRef.formattedDate,
    activeCase?.tgl_tap_cabut_henti_sidik,
    activeCase?.references?.penghentian?.TGL_TAP_CABUT_HENTI_SIDIK
  ));

  resolved.NO_SP_CABUT_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_SP_CABUT_HENTI_SIDIK,
    cleanInput.no_sp_cabut_henti_sidik,
    savedState.NO_SP_CABUT_HENTI_SIDIK,
    spCabutHentiRef.docNo,
    activeCase?.no_sp_cabut_henti_sidik,
    activeCase?.references?.no_sp_cabut_henti_sidik
  );
  resolved.TGL_SP_CABUT_HENTI_SIDIK = fmtDate(pickFirstClean(
    cleanInput.TGL_SP_CABUT_HENTI_SIDIK,
    cleanInput.tgl_sp_cabut_henti_sidik,
    savedState.TGL_SP_CABUT_HENTI_SIDIK,
    spCabutHentiRef.rawDate || spCabutHentiRef.formattedDate,
    activeCase?.tgl_sp_cabut_henti_sidik,
    activeCase?.references?.tgl_sp_cabut_henti_sidik
  ));

  resolved.NO_SPRIN_SIDIK_LANJUTAN = pickFirstClean(
    cleanInput.NO_SPRIN_SIDIK_LANJUTAN,
    cleanInput.no_sprin_sidik_lanjutan,
    savedState.NO_SPRIN_SIDIK_LANJUTAN,
    sprinSidikLanjutanRef.docNo,
    activeCase?.no_sprin_sidik_lanjutan,
    activeCase?.references?.no_sprin_sidik_lanjutan
  );
  resolved.TGL_SPRIN_SIDIK_LANJUTAN = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_SIDIK_LANJUTAN,
    cleanInput.tgl_sprin_sidik_lanjutan,
    savedState.TGL_SPRIN_SIDIK_LANJUTAN,
    sprinSidikLanjutanRef.rawDate || sprinSidikLanjutanRef.formattedDate,
    activeCase?.tgl_sprin_sidik_lanjutan,
    activeCase?.references?.tgl_sprin_sidik_lanjutan
  ));

  resolved.NO_SPRIN_GAS_LANJUTAN = pickFirstClean(
    cleanInput.NO_SPRIN_GAS_LANJUTAN,
    cleanInput.no_sprin_gas_lanjutan,
    savedState.NO_SPRIN_GAS_LANJUTAN,
    sprinGasLanjutanRef.docNo,
    activeCase?.no_sprin_gas_lanjutan,
    activeCase?.references?.no_sprin_gas_lanjutan
  );
  resolved.TGL_SPRIN_GAS_LANJUTAN = fmtDate(pickFirstClean(
    cleanInput.TGL_SPRIN_GAS_LANJUTAN,
    cleanInput.tgl_sprin_gas_lanjutan,
    savedState.TGL_SPRIN_GAS_LANJUTAN,
    sprinGasLanjutanRef.rawDate || sprinGasLanjutanRef.formattedDate,
    activeCase?.tgl_sprin_gas_lanjutan,
    activeCase?.references?.tgl_sprin_gas_lanjutan
  ));

  // Alias tambahan yang mungkin dipakai template variasi penulisan
  resolved.NO_SURAT_P_20 = resolved.NO_SURAT_P20;
  resolved.TGL_SURAT_P_20 = resolved.TGL_SURAT_P20;
  resolved.NOMOR_KORPORASI_SP_TAP_TSK = resolved.NO_SP_TAP_TSK;
  resolved.NO_KORPORASI = resolved.NO_SP_TAP_TSK;

  void cfg;
  void activeRawDate;
  return resolved;
}
