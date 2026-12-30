import { toCanonicalMindikCode, isValidOfficialDocNumber } from '../constants/mindikChainRegistry.js';
import {
  filterArchivedDocsForCase,
  extractArchivedDocNumberAndDate,
  extractDocTargetSuspectInfo,
  resolveFirstSummonsDocForSubject,
  resolveSecondSummonsDocForSubject,
  toIsoDateString,
  formatTanggalIndonesia,
  formatNominalRibuan,
  terbilangRupiah,
  formatJamPolri,
  parseDateParts,
  buildWaktuBATags,
  getDokumenRef,
  hitungLamaHariInklusif,
  getNamaHariIndonesia,
  calculateAgeFromDob,
  terbilangTahun,
  formatNomorSuratHeader,
  formatTanggalSuratHeader,
  formatJabatanPenyidikTitleCase,
  formatPangkatSingkat,
  hydrateCaseTersangkaList,
  canonicalizeSuspectId,
  isTapTskArchiveDoc,
  inspectSuspectActiveTapDocs,
  normalizeSuspectNameForMatch,
  TAP_TSK_ROOT_ALIAS_KEYS,
  applyTapTskAliasKeys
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
    c.pelapor_nama,
    refs.nama_pelapor,
    dumas.nama_pelapor,
    dumas.pelapor_name,
    dumas.pelapor_nama
  );
  const nik = pickVal(
    firstPelaporList?.nik,
    firstPelaporList?.no_ktp,
    firstPelaporList?.no_identitas,
    c.pelapor_nik,
    refs.pelapor_nik,
    dumas.pelapor_nik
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
    refs.pelapor_tgl_lahir,
    dumas.pelapor_tanggal_lahir,
    dumas.pelapor_tgl_lahir
  );
  const ttlCombined = (rawTempatLahir && rawTglLahir)
    ? `${rawTempatLahir}, ${formatTanggalIndonesia(rawTglLahir) || rawTglLahir}`
    : '';
  const ttl = pickVal(
    firstPelaporList?.ttl,
    firstPelaporList?.tempat_tanggal_lahir,
    c.pelapor_ttl,
    c.pelapor_tempat_tanggal_lahir,
    refs.pelapor_ttl,
    dumas.pelapor_ttl,
    dumas.pelapor_tempat_tanggal_lahir,
    ttlCombined,
    rawTempatLahir
  );
  const rawUmurInput = pickVal(
    firstPelaporList?.umur,
    firstPelaporList?.usia,
    c.pelapor_umur,
    c.pelapor_usia,
    refs.pelapor_umur,
    dumas.pelapor_umur,
    calculateAgeFromDob(rawTglLahir || ttl)
  );
  const umurDigits = rawUmurInput.replace(/\s*tahun\s*/i, '').trim();
  const umur = umurDigits
    ? (/^\d+$/.test(umurDigits) ? `${umurDigits} Tahun` : rawUmurInput)
    : '';
  const pekerjaan = pickVal(
    firstPelaporList?.pekerjaan,
    c.pelapor_pekerjaan,
    refs.pelapor_pekerjaan,
    dumas.pelapor_pekerjaan
  );
  const rawWn = pickVal(
    firstPelaporList?.kewarganegaraan,
    firstPelaporList?.warga_negara,
    c.pelapor_kewarganegaraan,
    refs.pelapor_kewarganegaraan,
    dumas.pelapor_kewarganegaraan
  );
  const kewarganegaraan = /^WNI$/i.test(rawWn) ? 'Indonesia' : (rawWn || '');
  const pendidikan = pickVal(
    firstPelaporList?.pendidikan,
    firstPelaporList?.pendidikan_terakhir,
    c.pelapor_pendidikan,
    refs.pelapor_pendidikan,
    dumas.pelapor_pendidikan
  );
  const agama = pickVal(
    firstPelaporList?.agama,
    c.pelapor_agama,
    refs.pelapor_agama,
    dumas.pelapor_agama
  );
  const alamat = pickVal(
    firstPelaporList?.alamat,
    firstPelaporList?.domisili,
    c.pelapor_alamat,
    c.pelapor_domisili,
    refs.pelapor_alamat,
    dumas.pelapor_alamat,
    dumas.pelapor_domisili
  );
  const no_hp = pickVal(
    firstPelaporList?.no_hp,
    firstPelaporList?.telepon,
    firstPelaporList?.kontak,
    c.pelapor_hp,
    c.pelapor_telepon,
    c.pelapor_kontak,
    refs.pelapor_hp,
    dumas.pelapor_hp,
    dumas.pelapor_telepon,
    dumas.pelapor_kontak
  );

  return {
    nama,
    nik,
    jenis_kelamin,
    ttl,
    tempat_lahir: rawTempatLahir,
    tanggal_lahir: rawTglLahir,
    umur,
    pekerjaan,
    kewarganegaraan,
    pendidikan,
    agama,
    alamat,
    no_hp,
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
  // Pelaksanaan khusus Sprin Membawa/Menghadapkan Tersangka Lewat Waktu Penangkapan.
  'TEMPAT_BAWA_HADAP',
  'WAKTU_BAWA_HADAP',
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
  'TANGGAL_PELAKSANAAN_BAWA_HADAP_DATE',
  'WAKTU_BAWA_HADAP_TIME',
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
  ], null, activeCase);
  const spglSaksi2SubjRef = resolveSecondSummonsDocForSubject(archivedDocs, 'SAKSI', null, activeCase);
  const spglTsk2Ref = getDokumenRef(
    archivedDocs,
    ['SPGL_TSK_2', 'SURAT_PANGGILAN_TERSANGKA_2', 'PANGGILAN_TSK_2'],
    targetSuspect,
    activeCase
  );
  const spglTsk2SubjRef = resolveSecondSummonsDocForSubject(archivedDocs, 'TSK', targetSuspect, activeCase);
  const spglSaksi1SubjRef = resolveFirstSummonsDocForSubject(archivedDocs, 'SAKSI', null, activeCase);
  const spglTsk1SubjRef = resolveFirstSummonsDocForSubject(archivedDocs, 'TSK', targetSuspect, activeCase);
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
  resolved.NO_SPGIL_SAKSI_1 = resolveInputOrSaved('NO_SPGIL_SAKSI_1', spglSaksi1SubjRef.docNo);
  resolved.TGL_SPGIL_SAKSI_1 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_SAKSI_1,
    cleanInput.TANGGAL_SPGIL_SAKSI_1,
    savedState.TGL_SPGIL_SAKSI_1,
    spglSaksi1SubjRef.rawDocDate || spglSaksi1SubjRef.formattedDocDate
  ));
  resolved.NO_SPGIL_SAKSI_2 = resolveInputOrSaved('NO_SPGIL_SAKSI_2', spglSaksi2SubjRef.docNo || spglSaksi2Ref.docNo);
  resolved.TGL_SPGIL_SAKSI_2 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_SAKSI_2,
    cleanInput.TANGGAL_SPGIL_SAKSI_2,
    savedState.TGL_SPGIL_SAKSI_2,
    spglSaksi2SubjRef.rawDocDate || spglSaksi2SubjRef.formattedDocDate || spglSaksi2Ref.rawDate || spglSaksi2Ref.formattedDate
  ));
  resolved.NO_SPGIL_TSK_1 = resolveInputOrSaved('NO_SPGIL_TSK_1', spglTsk1SubjRef.docNo);
  resolved.TGL_SPGIL_TSK_1 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_TSK_1,
    cleanInput.TANGGAL_SPGIL_TSK_1,
    savedState.TGL_SPGIL_TSK_1,
    spglTsk1SubjRef.rawDocDate || spglTsk1SubjRef.formattedDocDate
  ));
  resolved.NO_SPGIL_TSK_2 = resolveInputOrSaved('NO_SPGIL_TSK_2', spglTsk2SubjRef.docNo || spglTsk2Ref.docNo);
  resolved.TGL_SPGIL_TSK_2 = fmtDate(pickFirstClean(
    cleanInput.TGL_SPGIL_TSK_2,
    cleanInput.TANGGAL_SPGIL_TSK_2,
    savedState.TGL_SPGIL_TSK_2,
    spglTsk2SubjRef.rawDocDate || spglTsk2SubjRef.formattedDocDate || spglTsk2Ref.rawDate || spglTsk2Ref.formattedDate
  ));
  resolved.CARA_CARI_SAKSI_1 = resolveInputOrSaved('CARA_CARI_SAKSI_1');
  resolved.CARA_CARI_SAKSI_2 = resolveInputOrSaved('CARA_CARI_SAKSI_2');
  resolved.ALASAN_SAKSI_TIDAK_DITEMUKAN = resolveInputOrSaved('ALASAN_SAKSI_TIDAK_DITEMUKAN');
  resolved.URAIAN_BAWA_SAKSI = resolveInputOrSaved('URAIAN_BAWA_SAKSI');
  resolved.URAIAN_BAWA_TSK = resolveInputOrSaved('URAIAN_BAWA_TSK');
  resolved.URAIAN_BAWA_HADAP = resolveInputOrSaved('URAIAN_BAWA_HADAP');
  resolved.TEMPAT_BAWA_HADAP = resolveInputOrSaved('TEMPAT_BAWA_HADAP');
  const tanggalPelaksanaanBawaHadap = pickFirstClean(
    cleanInput.TANGGAL_PELAKSANAAN_BAWA_HADAP_DATE,
    cleanInput.tanggal_pelaksanaan_bawa_hadap_date,
    savedState.TANGGAL_PELAKSANAAN_BAWA_HADAP_DATE
  );
  const waktuPelaksanaanBawaHadap = pickFirstClean(
    cleanInput.WAKTU_BAWA_HADAP_TIME,
    cleanInput.waktu_bawa_hadap_time,
    savedState.WAKTU_BAWA_HADAP_TIME
  );
  const pelaksanaanBawaHadapTags = buildWaktuBATags(
    tanggalPelaksanaanBawaHadap,
    waktuPelaksanaanBawaHadap,
    'BAWA_HADAP',
    ''
  );
  // Pecahan tanggal khusus ini berasal dari satu tanggal pelaksanaan; tag
  // JAM_BAWA_HADAP tetap berasal dari pemetaan BA yang sudah berlaku.
  ['HARI_BAWA_HADAP', 'TANGGAL_BAWA_HADAP', 'BULAN_BAWA_HADAP', 'TAHUN_BAWA_HADAP'].forEach((key) => {
    resolved[key] = pelaksanaanBawaHadapTags[key] || '';
  });
  resolved.TANGGAL_PELAKSANAAN_BAWA_HADAP_DATE = tanggalPelaksanaanBawaHadap;
  // Template sudah menulis label WITA, sehingga hanya kirim angka jam.
  resolved.WAKTU_BAWA_HADAP = pelaksanaanBawaHadapTags.JAM_BAWA_HADAP || '';
  resolved.WAKTU_BAWA_HADAP_TIME = waktuPelaksanaanBawaHadap;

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

const TAHAP_8_WITNESS_UI_STATE_KEYS = [
  'SAKSI_1_TIPE', 'SAKSI_1_PERSONEL_ID',
  'SAKSI_2_TIPE', 'SAKSI_2_PERSONEL_ID'
];

const TAHAP_8_PARTY_11_KEYS = ['KORBAN', 'SAKSI', 'PIHAK'].flatMap((suf) =>
  Object.keys(buildPerson11Tags({}, suf))
);

export const TAHAP_8_SUSPECT_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_8_TAG_KEYS,
  'TEMPAT_SURAT',
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  'NO_PUTUSAN_PRAPID',
  'TGL_PUTUSAN_PRAPID',
  ...TAHAP_8_WITNESS_12_KEYS,
  ...TAHAP_8_WITNESS_UI_STATE_KEYS
]));

export const TAHAP_8_CASE_PERSIST_KEYS = Array.from(new Set([
  ...TAHAP_8_TAG_KEYS,
  'TEMPAT_SURAT',
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  ...TAHAP_8_PARTY_11_KEYS,
  ...TAHAP_8_WITNESS_12_KEYS,
  ...TAHAP_8_WITNESS_UI_STATE_KEYS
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

  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA' ||
    canon === 'BA_HAK_TSK' ||
    rc === '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA' ||
    rc === 'BA_BERITAHU_HAK_TSK'
  ) {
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
  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI' ||
    canon === 'HAK_SAKSI' ||
    rc === '17_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI' ||
    rc === 'BA_HAK_SAKSI'
  ) {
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
  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN' ||
    canon === 'HAK_KORBAN' ||
    rc === '18_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN' ||
    rc === 'BA_HAK_KORBAN'
  ) {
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
  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS' ||
    rc === '19_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS' ||
    rc === 'BA_HAK_DISABILITAS'
  ) {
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
  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN' ||
    canon === 'HAK_PEREMPUAN' ||
    rc === '20_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN' ||
    rc === 'BA_HAK_PEREMPUAN'
  ) {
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
  if (
    canon === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA' ||
    rc === '21_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA' ||
    rc === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_LANSIA'
  ) {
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
  if (
    canon === 'BA_PEMULIHAN_HAK' ||
    rc === '22_BA_PEMULIHAN_HAK' ||
    rc === 'BA_PEMULIHAN_HAK_PASCA_PRAPERADILAN'
  ) {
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

/**
 * Helper terpusat untuk mendeteksi seluruh 7 jenis BA Hak (S-38.3) beserta seluruh aliasnya.
 */
export function isBaHakDoc(templateCode = '', templateTitle = '') {
  return Boolean(getTahap8Config(templateCode, templateTitle).isTahap8Doc);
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

  const matchesTahap8Suspect = (metaObj, subj) => {
    if (!subj) return true;
    const normId = typeof subj === 'object' ? String(subj.id || '').trim() : '';
    const normName = (typeof subj === 'object' ? (subj.nama || subj.nama_lengkap || subj.name || '') : String(subj || ''))
      .trim().toLowerCase().replace(/\s+/g, ' ');
    if (!normId && !normName) return true;
    const tInfo = extractDocTargetSuspectInfo(metaObj || {});
    if (tInfo.ids.length === 0 && tInfo.names.length === 0) return false;
    if (normId && tInfo.ids.includes(normId)) return true;
    if (normName && tInfo.names.map((x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ')).includes(normName)) {
      return true;
    }
    return false;
  };

  t8Docs.forEach((doc) => {
    const cfgDoc = getTahap8Config(doc.template_code || doc.code, doc.doc_title || doc.title);
    const mv = extractArchivedDocNumberAndDate(doc).metaObj || {};
    if (cfgDoc.perSuspect) {
      if (!targetSuspect || matchesTahap8Suspect(mv, targetSuspect)) {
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

  // 2. 4 Tag Pemenuhan & Pemulihan Hak (URAIAN_PEMENUHAN_HAK tetap pasif string kosong '' tanpa input UI)
  resolved.URAIAN_PEMENUHAN_HAK = resolveInputOrSaved('URAIAN_PEMENUHAN_HAK') || '';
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
    if (forFormUi) {
      TAHAP_8_WITNESS_UI_STATE_KEYS.forEach((uk) => {
        const uVal = resolveInputOrSaved(uk);
        if (isClean(uVal)) {
          resolved[uk] = uVal;
        }
      });
    }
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

export const SPDP_KORWAS_EXTRA_KEYS = [
  'SATKER_PPNS',
  'NO_AKTA_PENDIRIAN_KORPORASI',
  'TEMPAT_TGL_PENDIRIAN_KORPORASI'
];

export const SPDP_VARIAN_PERSIST_KEYS = Array.from(new Set([
  ...SPDP_KORPORASI_7_KEYS,
  ...SPDP_KORWAS_EXTRA_KEYS,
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
  isKorwas: false,
  needsKorporasi: false,
  needsSplitAktaKorporasi: false,
  needsSpTapTsk: false,
  isTanpaTersangka: false,
  needsP20: false,
  isP20: false,
  needsLanjutan: false,
  isLanjutan: false
};

/**
 * Menentukan konfigurasi 5 varian dokumen SPDP + 3 varian SPDP Korwas PPNS agar panel form & resolver terisolasi rapi.
 */
export function getSpdpVarianConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const titleUpper = String(templateTitle || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (rawUpper === 'SPDP_KORWAS_PPNS_TSK_ORANG' || canon === 'SPDP_KORWAS_PPNS_TSK_ORANG') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_KORWAS_PPNS_TSK_ORANG',
      isKorwas: true
    };
  }
  if (rawUpper === 'SPDP_KORWAS_PPNS_TSK_KORPORASI' || canon === 'SPDP_KORWAS_PPNS_TSK_KORPORASI') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_KORWAS_PPNS_TSK_KORPORASI',
      isKorwas: true,
      needsKorporasi: true,
      needsSplitAktaKorporasi: true,
      needsSpTapTsk: true
    };
  }
  if (rawUpper === 'SPDP_KORWAS_PPNS_TANPA_TSK' || canon === 'SPDP_KORWAS_PPNS_TANPA_TSK') {
    return {
      ...EMPTY_SPDP_VARIAN_CFG,
      isSpdpVarianDoc: true,
      subtype: 'SPDP_KORWAS_PPNS_TANPA_TSK',
      isKorwas: true,
      isTanpaTersangka: true
    };
  }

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
  const scopedArchivedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);
  const cfg = getSpdpVarianConfig(templateCode, templateTitle);
  const savedState = extractCaseSpdpVarianRefs(scopedArchivedDocs, activeCase);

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

  // Auto-lookup dokumen rujukan dari arsip perkara (terikat ketat pada perkara aktif)
  const spdpAwalRef = getDokumenRef(scopedArchivedDocs, [
    'SPDP_TSK',
    'SPDP_TERLAPOR',
    'SPDP_TANPA_TERSANGKA',
    'SPDP_LIDIK_ANON',
    'SPDP_ANONIM',
    'SPDP_KORPORASI',
    'SPDP',
    'SURAT_PEMBERITAHUAN_DIMULAINYA_PENYIDIKAN'
  ], null, activeCase);
  const spTapTskRef = getDokumenRef(scopedArchivedDocs, [
    'TAP_TSK',
    'SP_TAP_TSK',
    'SURAT_KETETAPAN_TERSANGKA',
    'KETETAPAN_TERSANGKA',
    'S-6.4'
  ], null, activeCase);
  const p20Ref = getDokumenRef(scopedArchivedDocs, ['P20', 'P_20', 'SURAT_P20', 'P-20'], null, activeCase);
  const spHentiRef = getDokumenRef(scopedArchivedDocs, [
    'SPRIN_PENGHENTIAN_PENYIDIKAN',
    '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    'SP_HENTI_SIDIK',
    'SPRIN_HENTI_SIDIK'
  ], null, activeCase);
  const tapHentiRef = getDokumenRef(scopedArchivedDocs, [
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    'TAP_HENTI_SIDIK',
    'KETETAPAN_HENTI_SIDIK'
  ], null, activeCase);
  const spCabutHentiRef = getDokumenRef(scopedArchivedDocs, [
    'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    '26_SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_CABUT_HENTI_SIDIK',
    'SP_CABUT_HENTI_SIDIK',
    'S-1.8'
  ], null, activeCase);
  const tapCabutHentiRef = getDokumenRef(scopedArchivedDocs, [
    'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    '27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'TAP_CABUT_HENTI_SIDIK',
    'S-1.9'
  ], null, activeCase);
  const sprinSidikLanjutanRef = getDokumenRef(scopedArchivedDocs, [
    'SPRIN_SIDIK_LANJUTAN',
    'SPRIN_PENYIDIKAN_LANJUTAN',
    'SP_SIDIK_LANJUTAN'
  ], null, activeCase);
  const sprinGasLanjutanRef = getDokumenRef(scopedArchivedDocs, [
    'SPRIN_GAS_SIDIK_LANJUTAN',
    'SPRIN_TUGAS_SIDIK_LANJUTAN',
    'SP_GAS_SIDIK_LANJUTAN'
  ], null, activeCase);

  const resolved = {};

  // 1. 7 Tag Identitas Korporasi + 3 Tag Khusus SPDP Korwas PPNS (121-123) + SP Tap Tersangka Korporasi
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

  // Tag khusus 121-123 (SATKER_PPNS & akta terpisah 122 tanpa merusak TEMPAT_TGL_AKTA_KORPORASI pada 116 & 120)
  SPDP_KORWAS_EXTRA_KEYS.forEach((k) => {
    resolved[k] = resolveInputOrSaved(
      k,
      pickFirstClean(
        activeCase?.[k.toLowerCase()],
        activeCase?.references?.[k.toLowerCase()],
        ''
      )
    );
  });

  // Rujukan TAP tingkat root HANYA ditarik otomatis dari arsip kasus untuk varian korporasi (116, 120, 122);
  // untuk tersangka orang (121, 059, 119, dll.), TAP wajib terikat ketat per-tersangka di mindikGenerator.js!
  const allowCaseLevelTapAuto = Boolean(cfg.needsKorporasi);
  resolved.NO_SP_TAP_TSK = allowCaseLevelTapAuto
    ? pickFirstClean(
        cleanInput.NO_SP_TAP_TSK,
        cleanInput.no_sp_tap_tsk,
        cleanInput.NOMOR_SP_TAP_TSK,
        cleanInput.NO_TAP_TSK,
        savedState.NO_SP_TAP_TSK,
        spTapTskRef.docNo,
        activeCase?.no_tap_tsk,
        activeCase?.references?.no_tap_tsk
      )
    : '';
  resolved.TGL_SP_TAP_TSK = allowCaseLevelTapAuto
    ? fmtDate(pickFirstClean(
        cleanInput.TGL_SP_TAP_TSK,
        cleanInput.tgl_sp_tap_tsk,
        cleanInput.TANGGAL_SP_TAP_TSK,
        cleanInput.TGL_TAP_TSK,
        savedState.TGL_SP_TAP_TSK,
        spTapTskRef.rawDate || spTapTskRef.formattedDate,
        activeCase?.tgl_tap_tsk,
        activeCase?.references?.tgl_tap_tsk
      ))
    : '';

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

// ============================================================================
// PAKET 12 DOKUMEN RJ & SP3 TERVERIFIKASI (HELPER 10-BUTIR PELAPOR & RESOLVER)
// ============================================================================

export const RJ_SP3_PELAPOR_10_KEYS = [
  'NAMA_PELAPOR',
  'NIK_PELAPOR',
  'JENIS_KELAMIN_PELAPOR',
  'TTL_PELAPOR',
  'UMUR_PELAPOR',
  'PEKERJAAN_PELAPOR',
  'KEWARGANEGARAAN_PELAPOR',
  'PENDIDIKAN_PELAPOR',
  'AGAMA_PELAPOR',
  'ALAMAT_PELAPOR'
];

export const RJ_SP3_PERSIST_ONLY_KEYS = [
  ...RJ_SP3_PELAPOR_10_KEYS,
  'NO_SPDP',
  'TGL_SPDP',
  'NO_SP_TAP_TSK',
  'TGL_SP_TAP_TSK',
  'NO_PEMBERITAHUAN_TAP_TSK',
  'TGL_PEMBERITAHUAN_TAP_TSK',
  'NO_TAP_HENTI_SIDIK',
  'TGL_TAP_HENTI_SIDIK',
  'NO_SP_HENTI_SIDIK',
  'TGL_SP_HENTI_SIDIK',
  'NO_ND_PERSETUJUAN_GELAR',
  'TGL_ND_PERSETUJUAN_GELAR',
  'NO_ND_UNDANGAN_GELAR',
  'TGL_ND_UNDANGAN_GELAR',
  'NO_LHGP_RJ',
  'TGL_LHGP_RJ',
  'TGL_KESEPAKATAN_DAMAI',
  'TGL_KESEPAKATAN_RJ',
  'TGL_PERMOHONAN_KORBAN',
  'TGL_PERMOHONAN_TERSANGKA',
  'TGL_DISPOSISI_KAPOLRES',
  'ISI_DISPOSISI_KAPOLRES',
  'HARI_GELAR_PERKARA',
  'TANGGAL_GELAR_PERKARA',
  'TGL_GELAR_PERKARA',
  'JAM_GELAR_PERKARA',
  'TEMPAT_GELAR_PERKARA',
  'PIMPINAN_GELAR_PERKARA',
  'HASIL_GELAR_RJ',
  'TEMPAT_KEJADIAN',
  'WAKTU_KEJADIAN',
  'ALASAN_CABUT_LP_RJ',
  'ALASAN_PERMOHONAN_TSK_RJ',
  'POIN_PERDAMAIAN_1',
  'POIN_PERDAMAIAN_2',
  'POIN_PERDAMAIAN_3'
];

export const RJ_SP3_BATCH_TAG_KEYS = Array.from(new Set([
  ...RJ_SP3_PERSIST_ONLY_KEYS,
  'TGL_ANGKA_HENTI_SIDIK',
  'TANGGAL_ANGKA_HENTI_SIDIK',
  'HARI_HENTI_SIDIK',
  'BULAN_HENTI_SIDIK',
  'TAHUN_HENTI_SIDIK',
  'TERBILANG_TAHUN_HENTI_SIDIK'
]));

const EMPTY_RJ_SP3_CFG = Object.freeze({
  isRjSp3Doc: false,
  subtype: '',
  docNumberIndex: '',
  group: '',
  isKejaksaanSurat: false,
  isNotaDinas: false,
  needsHentiSidikRefs: false,
  needsGelarSchedule: false,
  needsGelarUndanganOnly: false,
  needsDisposisi: false,
  needsKesepakatanDates: false,
  needsPelapor10: false,
  needsPermohonanKorban: false,
  needsPermohonanTsk: false,
  needsPerdamaianPoin: false,
  supportsMultiSuspect: false
});

/**
 * Konfigurasi modular 12 dokumen RJ & SP3 (01 s.d. 12).
 */
export function getRjSp3BatchConfig(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  const map = {
    PEMBERITAHUAN_SP3_KE_KN: {
      subtype: '01_PEMBERITAHUAN_SP3_KN',
      docNumberIndex: '01',
      group: 'PENYELESAIAN_KN',
      isKejaksaanSurat: true,
      needsHentiSidikRefs: true,
      needsKesepakatanDates: true,
      supportsMultiSuspect: true
    },
    PERMOHONAN_TAP_HENTI_SIDIK_RJ: {
      subtype: '02_MOHON_TAP_HENTI_RJ',
      docNumberIndex: '02',
      group: 'PENYELESAIAN_KN',
      needsHentiSidikRefs: true,
      needsKesepakatanDates: true,
      needsGelarUndanganOnly: true,
      supportsMultiSuspect: true
    },
    NOTA_DINAS_PERSETUJUAN_GELAR_RJ: {
      subtype: '03_ND_PERSETUJUAN_GELAR_RJ',
      docNumberIndex: '03',
      group: 'GELAR_RJ',
      isNotaDinas: true,
      needsKesepakatanDates: true
    },
    NOTA_DINAS_UNDANGAN_GELAR_RJ: {
      subtype: '04_ND_UNDANGAN_GELAR_RJ',
      docNumberIndex: '04',
      group: 'GELAR_RJ',
      isNotaDinas: true,
      needsGelarSchedule: true,
      needsDisposisi: true,
      needsKesepakatanDates: true
    },
    NOTA_DINAS_PENGIRIMAN_LHGP_RJ: {
      subtype: '05_ND_KIRIM_LHGP_RJ',
      docNumberIndex: '05',
      group: 'GELAR_RJ',
      isNotaDinas: true,
      needsGelarSchedule: true,
      needsGelarUndanganOnly: true,
      needsDisposisi: true
    },
    LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ: {
      subtype: '06_LHGP_KHUSUS_RJ',
      docNumberIndex: '06',
      group: 'GELAR_RJ',
      needsGelarUndanganOnly: true
    },
    LEMBAR_DISPOSISI_KAPOLRES_RJ: {
      subtype: '07_DISPOSISI_KAPOLRES_RJ',
      docNumberIndex: '07',
      group: 'GELAR_RJ',
      needsDisposisi: true,
      needsGelarSchedule: true
    },
    SARAN_PENDAPAT_ABSEN_GELAR_RJ: {
      subtype: '08_SARAN_ABSEN_GELAR_RJ',
      docNumberIndex: '08',
      group: 'GELAR_RJ',
      needsGelarSchedule: true,
      needsGelarUndanganOnly: true
    },
    PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN: {
      subtype: '09_CABUT_LP_KORBAN',
      docNumberIndex: '09',
      group: 'PARA_PIHAK_RJ',
      needsPelapor10: true,
      needsPermohonanKorban: true,
      needsKesepakatanDates: true
    },
    PERMOHONAN_PENGHENTIAN_PERKARA_TSK: {
      subtype: '10_MOHON_HENTI_TSK',
      docNumberIndex: '10',
      group: 'PARA_PIHAK_RJ',
      needsPelapor10: true,
      needsPermohonanTsk: true,
      needsKesepakatanDates: true,
      supportsMultiSuspect: true
    },
    SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK: {
      subtype: '11_KESEPAKATAN_DAMAI',
      docNumberIndex: '11',
      group: 'PARA_PIHAK_RJ',
      needsPelapor10: true,
      needsKesepakatanDates: true,
      needsPerdamaianPoin: true,
      supportsMultiSuspect: true
    },
    SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ: {
      subtype: '12_KESEPAKATAN_RJ',
      docNumberIndex: '12',
      group: 'PARA_PIHAK_RJ',
      needsPelapor10: true,
      needsKesepakatanDates: true,
      needsPerdamaianPoin: true,
      supportsMultiSuspect: true
    }
  };

  if (map[canon]) {
    return {
      ...EMPTY_RJ_SP3_CFG,
      isRjSp3Doc: true,
      ...map[canon]
    };
  }
  return EMPTY_RJ_SP3_CFG;
}

/**
 * Helper Identitas 10-Butir Pelapor/Korban:
 * NAMA_PELAPOR, NIK_PELAPOR, JENIS_KELAMIN_PELAPOR, TTL_PELAPOR, UMUR_PELAPOR,
 * PEKERJAAN_PELAPOR, KEWARGANEGARAAN_PELAPOR, PENDIDIKAN_PELAPOR, AGAMA_PELAPOR, ALAMAT_PELAPOR.
 */
export function buildPelapor10Tags(
  pelaporObj = {},
  cleanInput = {},
  activeCase = {},
  savedState = {},
  options = {}
) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(v).trim());
  const pickClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };

  const baseProfile = extractPelaporProfileFromCase(activeCase);
  const rawPelObj = (pelaporObj && typeof pelaporObj === 'object') ? pelaporObj : {};

  const nama = pickClean(
    cleanInput.NAMA_PELAPOR,
    cleanInput.nama_pelapor,
    cleanInput.PELAPOR_NAMA,
    cleanInput.pelapor_nama,
    savedState?.NAMA_PELAPOR,
    rawPelObj.nama,
    rawPelObj.nama_lengkap,
    baseProfile.nama
  );
  const nik = pickClean(
    cleanInput.NIK_PELAPOR,
    cleanInput.nik_pelapor,
    cleanInput.PELAPOR_NIK,
    cleanInput.pelapor_nik,
    savedState?.NIK_PELAPOR,
    rawPelObj.nik,
    rawPelObj.no_ktp,
    baseProfile.nik
  );

  const rawJk = pickClean(
    cleanInput.JENIS_KELAMIN_PELAPOR,
    cleanInput.jenis_kelamin_pelapor,
    cleanInput.PELAPOR_JENIS_KELAMIN,
    cleanInput.pelapor_jenis_kelamin,
    cleanInput.PELAPOR_JK,
    cleanInput.pelapor_jk,
    savedState?.JENIS_KELAMIN_PELAPOR,
    rawPelObj.jenis_kelamin,
    rawPelObj.jk,
    baseProfile.jenis_kelamin
  );
  let normalizedJk = '';
  if (rawJk) {
    if (/^(p|perempuan|wanita|female)$/i.test(rawJk)) {
      normalizedJk = 'Perempuan';
    } else if (/^(l|laki[-\s]?laki|pria|male)$/i.test(rawJk)) {
      normalizedJk = 'Laki-laki';
    } else {
      normalizedJk = rawJk;
    }
  } else {
    normalizedJk = options.defaultJenisKelamin || 'Perempuan';
  }

  const rawTempatLahir = pickClean(
    rawPelObj.tempat_lahir,
    cleanInput.TEMPAT_LAHIR_PELAPOR,
    baseProfile.tempat_lahir
  );
  const rawTglLahir = pickClean(
    rawPelObj.tanggal_lahir,
    rawPelObj.tgl_lahir,
    cleanInput.TGL_LAHIR_PELAPOR,
    baseProfile.tanggal_lahir
  );
  const ttlCombined = (rawTempatLahir && rawTglLahir)
    ? `${rawTempatLahir}, ${formatTanggalIndonesia(rawTglLahir) || rawTglLahir}`
    : '';
  const ttl = pickClean(
    cleanInput.TTL_PELAPOR,
    cleanInput.ttl_pelapor,
    cleanInput.PELAPOR_TTL,
    cleanInput.pelapor_ttl,
    savedState?.TTL_PELAPOR,
    rawPelObj.ttl,
    rawPelObj.tempat_tanggal_lahir,
    baseProfile.ttl,
    ttlCombined
  );

  const rawUmur = pickClean(
    cleanInput.UMUR_PELAPOR,
    cleanInput.umur_pelapor,
    cleanInput.PELAPOR_UMUR,
    cleanInput.pelapor_umur,
    cleanInput.USIA_PELAPOR,
    savedState?.UMUR_PELAPOR,
    rawPelObj.umur,
    rawPelObj.usia,
    baseProfile.umur,
    calculateAgeFromDob(rawTglLahir || ttl)
  );
  const umurDigits = rawUmur.replace(/\s*tahun\s*/i, '').trim();
  const umur = umurDigits
    ? (/^\d+$/.test(umurDigits) ? `${umurDigits} Tahun` : rawUmur)
    : '';

  const pekerjaan = pickClean(
    cleanInput.PEKERJAAN_PELAPOR,
    cleanInput.pekerjaan_pelapor,
    cleanInput.PELAPOR_PEKERJAAN,
    cleanInput.pelapor_pekerjaan,
    savedState?.PEKERJAAN_PELAPOR,
    rawPelObj.pekerjaan,
    baseProfile.pekerjaan
  );

  const rawWn = pickClean(
    cleanInput.KEWARGANEGARAAN_PELAPOR,
    cleanInput.kewarganegaraan_pelapor,
    cleanInput.PELAPOR_KEWARGANEGARAAN,
    cleanInput.pelapor_kewarganegaraan,
    savedState?.KEWARGANEGARAAN_PELAPOR,
    rawPelObj.kewarganegaraan,
    rawPelObj.warga_negara,
    baseProfile.kewarganegaraan
  );
  const kewarganegaraan = /^WNI$/i.test(rawWn) ? 'Indonesia' : (rawWn || 'Indonesia');

  const pendidikan = pickClean(
    cleanInput.PENDIDIKAN_PELAPOR,
    cleanInput.pendidikan_pelapor,
    cleanInput.PELAPOR_PENDIDIKAN,
    cleanInput.pelapor_pendidikan,
    savedState?.PENDIDIKAN_PELAPOR,
    rawPelObj.pendidikan,
    rawPelObj.pendidikan_terakhir,
    baseProfile.pendidikan
  );

  const agama = pickClean(
    cleanInput.AGAMA_PELAPOR,
    cleanInput.agama_pelapor,
    cleanInput.PELAPOR_AGAMA,
    cleanInput.pelapor_agama,
    savedState?.AGAMA_PELAPOR,
    rawPelObj.agama,
    baseProfile.agama,
    'Islam'
  );

  const alamat = pickClean(
    cleanInput.ALAMAT_PELAPOR,
    cleanInput.alamat_pelapor,
    cleanInput.PELAPOR_ALAMAT,
    cleanInput.pelapor_alamat,
    savedState?.ALAMAT_PELAPOR,
    rawPelObj.alamat,
    rawPelObj.domisili,
    baseProfile.alamat
  );

  return {
    NAMA_PELAPOR: nama,
    NIK_PELAPOR: nik,
    JENIS_KELAMIN_PELAPOR: normalizedJk,
    TTL_PELAPOR: ttl,
    UMUR_PELAPOR: umur,
    PEKERJAAN_PELAPOR: pekerjaan,
    KEWARGANEGARAAN_PELAPOR: kewarganegaraan,
    PENDIDIKAN_PELAPOR: pendidikan,
    AGAMA_PELAPOR: agama,
    ALAMAT_PELAPOR: alamat
  };
}

/**
 * Mengekstrak state tersimpan Paket 12 Dokumen RJ & SP3 dari references & riwayat arsip.
 */
export function extractCaseRjSp3BatchRefs(archivedDocs = [], activeCase = {}) {
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(v).trim());
  const refBatch = (activeCase?.references?.rjSp3Batch && typeof activeCase.references.rjSp3Batch === 'object')
    ? activeCase.references.rjSp3Batch
    : {};
  const refPenghentian = (activeCase?.references?.penghentianRj && typeof activeCase.references.penghentianRj === 'object')
    ? activeCase.references.penghentianRj
    : {};
  const merged = {};

  (Array.isArray(archivedDocs) ? archivedDocs : [])
    .slice()
    .sort((a, b) => new Date(a?.created_at || 0).getTime() - new Date(b?.created_at || 0).getTime())
    .forEach((doc) => {
      const parsedArch = extractArchivedDocNumberAndDate(doc);
      const mv = (parsedArch?.metaObj && typeof parsedArch.metaObj === 'object')
        ? parsedArch.metaObj
        : ((doc?.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {});
      RJ_SP3_PERSIST_ONLY_KEYS.forEach((k) => {
        const cand = mv[k] ?? mv[k.toLowerCase()];
        if (isClean(cand)) {
          merged[k] = String(cand).trim();
        }
      });
    });

  RJ_SP3_PERSIST_ONLY_KEYS.forEach((k) => {
    if (isClean(refBatch[k])) {
      merged[k] = String(refBatch[k]).trim();
    } else if (!merged[k] && isClean(refPenghentian[k])) {
      merged[k] = String(refPenghentian[k]).trim();
    }
  });

  return merged;
}

/**
 * Resolver terpadu untuk seluruh tag Paket 12 Dokumen RJ & SP3:
 * - Identitas 10-Butir Pelapor/Korban (buildPelapor10Tags)
 * - Rujukan otomatis arsip (SPDP, SP Tap Tsk, Pemberitahuan Tap Tsk, SP3, S.Tap Henti Sidik, ND Gelar, LHGP)
 * - Pemecahan komponen tanggal Henti Sidik (TGL_ANGKA_HENTI_SIDIK, BULAN_HENTI_SIDIK, TAHUN_HENTI_SIDIK)
 * - Jadwal & kelengkapan Gelar Perkara Khusus RJ
 */
export function resolveRjSp3BatchTagValues(
  firstArg = {},
  posCaseObj,
  posFormValues,
  posArchivedDocs,
  posSuspects
) {
  let templateCode = '';
  let templateTitle = '';
  let activeCase = {};
  let cleanInput = {};
  let archivedDocs = [];
  let activeRawDate = '';
  let effectiveNomorSurat = '';
  let effectiveTanggalSurat = '';
  let forFormUi = false;

  if (typeof firstArg === 'string') {
    templateCode = firstArg;
    activeCase = posCaseObj && typeof posCaseObj === 'object' ? posCaseObj : {};
    cleanInput = posFormValues && typeof posFormValues === 'object' ? posFormValues : {};
    archivedDocs = Array.isArray(posArchivedDocs) ? posArchivedDocs : [];
    void posSuspects;
  } else if (firstArg && typeof firstArg === 'object') {
    templateCode = firstArg.templateCode || '';
    templateTitle = firstArg.templateTitle || '';
    activeCase = firstArg.activeCase || firstArg.caseObj || {};
    cleanInput = firstArg.cleanInput || firstArg.formValues || {};
    archivedDocs = Array.isArray(firstArg.archivedDocs) ? firstArg.archivedDocs : [];
    activeRawDate = firstArg.activeRawDate || '';
    effectiveNomorSurat = firstArg.effectiveNomorSurat || '';
    effectiveTanggalSurat = firstArg.effectiveTanggalSurat || '';
    forFormUi = Boolean(firstArg.forFormUi);
  }
  const isClean = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(\.{2,}|\u2026+|-|null|undefined)$/i.test(String(v).trim());
  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (isClean(v)) return String(v).trim();
    }
    return '';
  };
  const fmtDate = (val) => {
    if (!isClean(val)) return '';
    const s = String(val).trim();
    if (forFormUi) return toIsoDateString(s) || '';
    return formatTanggalIndonesia(s) || s;
  };

  const cfg = getRjSp3BatchConfig(templateCode, templateTitle);
  const savedState = extractCaseRjSp3BatchRefs(archivedDocs, activeCase);

  const pelaporObj =
    (Array.isArray(activeCase?.pelapor_list) && activeCase.pelapor_list[0]) ||
    (Array.isArray(activeCase?.victims) && activeCase.victims[0]) ||
    (activeCase?.dumas && typeof activeCase.dumas === 'object' ? {
      nama: activeCase.dumas.pelapor_nama || activeCase.dumas.nama_pelapor,
      nik: activeCase.dumas.pelapor_nik,
      jenis_kelamin: activeCase.dumas.pelapor_jenis_kelamin || activeCase.dumas.pelapor_jk,
      ttl: activeCase.dumas.pelapor_ttl,
      tempat_lahir: activeCase.dumas.pelapor_tempat_lahir,
      tanggal_lahir: activeCase.dumas.pelapor_tanggal_lahir,
      umur: activeCase.dumas.pelapor_umur,
      pekerjaan: activeCase.dumas.pelapor_pekerjaan,
      kewarganegaraan: activeCase.dumas.pelapor_kewarganegaraan,
      pendidikan: activeCase.dumas.pelapor_pendidikan,
      agama: activeCase.dumas.pelapor_agama,
      alamat: activeCase.dumas.pelapor_alamat || activeCase.dumas.pelapor_domisili
    } : {});

  const pelapor10 = buildPelapor10Tags(pelaporObj, cleanInput, activeCase, savedState);

  // Auto-lookup arsip perkara
  const spdpRef = getDokumenRef(archivedDocs, [
    'SPDP_TSK', 'SPDP_TERLAPOR', 'SPDP_KORPORASI', 'SPDP_TANPA_TERSANGKA', 'SPDP_LIDIK_ANON', 'SPDP'
  ], null, activeCase);
  const caseTersangkaForRj = hydrateCaseTersangkaList(activeCase, []);
  const targetSuspectForRj = firstArg?.targetSuspect || (caseTersangkaForRj.length === 1 ? caseTersangkaForRj[0] : null);
  const resolvedRjTap = targetSuspectForRj
    ? resolveSuspectTapTskInfo(targetSuspectForRj, archivedDocs, activeCase, cleanInput)
    : (caseTersangkaForRj.length > 1
      ? (() => {
          const mapRes = buildCaseTapTskMap(caseTersangkaForRj, archivedDocs, activeCase, cleanInput);
          const firstResolved = mapRes.list.find((e) => e.found && !e.duplicateTapConflict);
          return firstResolved || { docNo: '', rawDate: '', formattedDate: '' };
        })()
      : { docNo: '', rawDate: '', formattedDate: '' });
  const tapTskRef = {
    docNo: resolvedRjTap.docNo || '',
    rawDate: resolvedRjTap.rawDate || '',
    formattedDate: resolvedRjTap.formattedDate || ''
  };
  const noticeTapTskRef = getDokumenRef(archivedDocs, [
    'PEMBERITAHUAN_TAP_TSK_JPU',
    'PEMBERITAHUAN_TAP_TSK',
    '09_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_PU',
    '08_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_TERSANGKA'
  ]);
  const spHentiRef = getDokumenRef(archivedDocs, [
    'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
    'SPRIN_PENGHENTIAN_PENYIDIKAN',
    '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SP_HENTI_SIDIK',
    'SP3'
  ]);
  const tapHentiRef = getDokumenRef(archivedDocs, [
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'TAP_HENTI_SIDIK'
  ]);
  const ndPersetujuanRef = getDokumenRef(archivedDocs, [
    'NOTA_DINAS_PERSETUJUAN_GELAR_RJ',
    '03_NOTA_DINAS_PERSETUJUAN_GELAR_PERKARA_KHUSUS'
  ]);
  const ndUndanganRef = getDokumenRef(archivedDocs, [
    'NOTA_DINAS_UNDANGAN_GELAR_RJ',
    '04_NOTA_DINAS_UNDANGAN_GELAR_PERKARA_RJ'
  ]);
  const lhgpRef = getDokumenRef(archivedDocs, [
    'LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ',
    '06_LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ',
    'GELAR_PERKARA',
    'LAPORAN_HASIL_GELAR_PERKARA'
  ]);
  const kesepakatanDamaiRef = getDokumenRef(archivedDocs, [
    'SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK',
    '11_SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK'
  ]);
  const kesepakatanRjRef = getDokumenRef(archivedDocs, [
    'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ',
    '12_SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ'
  ]);
  const mohonKorbanRef = getDokumenRef(archivedDocs, [
    'PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN',
    '09_PERMOHONAN_PENGHENTIAN_CABUT_LP_PELAPOR'
  ]);
  const mohonTskRef = getDokumenRef(archivedDocs, [
    'PERMOHONAN_PENGHENTIAN_PERKARA_TSK',
    '10_PERMOHONAN_PENGHENTIAN_PERKARA_TERSANGKA'
  ]);
  const disposisiRef = getDokumenRef(archivedDocs, [
    'LEMBAR_DISPOSISI_KAPOLRES_RJ',
    '07_LEMBAR_DISPOSISI_KAPOLRES'
  ]);

  const resolved = { ...pelapor10 };

  resolved.NO_SPDP = pickFirstClean(
    cleanInput.NO_SPDP,
    cleanInput.no_spdp,
    savedState.NO_SPDP,
    spdpRef.docNo,
    activeCase?.no_spdp,
    activeCase?.references?.no_spdp
  );
  resolved.TGL_SPDP = fmtDate(pickFirstClean(
    cleanInput.TGL_SPDP,
    cleanInput.tgl_spdp,
    savedState.TGL_SPDP,
    spdpRef.rawDate || spdpRef.formattedDate,
    activeCase?.tgl_spdp,
    activeCase?.references?.tgl_spdp
  ));

  resolved.NO_SP_TAP_TSK = pickFirstClean(
    cleanInput.NO_SP_TAP_TSK,
    cleanInput.no_sp_tap_tsk,
    cleanInput.NO_TAP_TSK,
    savedState.NO_SP_TAP_TSK,
    tapTskRef.docNo,
    activeCase?.no_tap_tsk,
    activeCase?.references?.no_tap_tsk
  );
  resolved.TGL_SP_TAP_TSK = fmtDate(pickFirstClean(
    cleanInput.TGL_SP_TAP_TSK,
    cleanInput.tgl_sp_tap_tsk,
    cleanInput.TGL_TAP_TSK,
    savedState.TGL_SP_TAP_TSK,
    tapTskRef.rawDate || tapTskRef.formattedDate,
    activeCase?.tgl_tap_tsk,
    activeCase?.references?.tgl_tap_tsk
  ));

  resolved.NO_PEMBERITAHUAN_TAP_TSK = pickFirstClean(
    cleanInput.NO_PEMBERITAHUAN_TAP_TSK,
    cleanInput.no_pemberitahuan_tap_tsk,
    savedState.NO_PEMBERITAHUAN_TAP_TSK,
    noticeTapTskRef.docNo,
    activeCase?.no_pemberitahuan_tap_tsk
  );
  resolved.TGL_PEMBERITAHUAN_TAP_TSK = fmtDate(pickFirstClean(
    cleanInput.TGL_PEMBERITAHUAN_TAP_TSK,
    cleanInput.tgl_pemberitahuan_tap_tsk,
    savedState.TGL_PEMBERITAHUAN_TAP_TSK,
    noticeTapTskRef.rawDate || noticeTapTskRef.formattedDate,
    activeCase?.tgl_pemberitahuan_tap_tsk
  ));

  const rawTglTapHenti = pickFirstClean(
    cleanInput.TGL_TAP_HENTI_SIDIK,
    cleanInput.tgl_tap_henti_sidik,
    cleanInput.TANGGAL_TAP_HENTI_SIDIK,
    tapHentiRef.rawDate || tapHentiRef.formattedDate,
    savedState.TGL_TAP_HENTI_SIDIK,
    activeCase?.tgl_tap_henti_sidik,
    activeCase?.references?.penghentianRj?.TGL_TAP_HENTI_SIDIK
  );
  resolved.NO_TAP_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_TAP_HENTI_SIDIK,
    cleanInput.no_tap_henti_sidik,
    cleanInput.NOMOR_TAP_HENTI_SIDIK,
    tapHentiRef.docNo,
    savedState.NO_TAP_HENTI_SIDIK,
    activeCase?.no_tap_henti_sidik,
    activeCase?.references?.penghentianRj?.NO_TAP_HENTI_SIDIK
  );
  resolved.TGL_TAP_HENTI_SIDIK = fmtDate(rawTglTapHenti);

  const rawTglSpHenti = pickFirstClean(
    cleanInput.TGL_SP_HENTI_SIDIK,
    cleanInput.tgl_sp_henti_sidik,
    cleanInput.TANGGAL_SP_HENTI_SIDIK,
    spHentiRef.rawDate || spHentiRef.formattedDate,
    savedState.TGL_SP_HENTI_SIDIK,
    activeCase?.tgl_sp_henti_sidik,
    activeCase?.references?.penghentianRj?.TGL_SP_HENTI_SIDIK
  );
  resolved.NO_SP_HENTI_SIDIK = pickFirstClean(
    cleanInput.NO_SP_HENTI_SIDIK,
    cleanInput.no_sp_henti_sidik,
    cleanInput.NOMOR_SP_HENTI_SIDIK,
    spHentiRef.docNo,
    savedState.NO_SP_HENTI_SIDIK,
    activeCase?.no_sp_henti_sidik,
    activeCase?.references?.penghentianRj?.NO_SP_HENTI_SIDIK
  );
  resolved.TGL_SP_HENTI_SIDIK = fmtDate(rawTglSpHenti);

  // Pecah komponen tanggal mulai henti sidik -> TGL_ANGKA_HENTI_SIDIK, BULAN_HENTI_SIDIK, TAHUN_HENTI_SIDIK
  const sourceHentiDate = pickFirstClean(rawTglSpHenti, rawTglTapHenti, activeRawDate, effectiveTanggalSurat);
  const hentiIso = toIsoDateString(sourceHentiDate) || sourceHentiDate;
  const hentiParts = parseDateParts(hentiIso);
  const tglAngkaHenti = hentiParts?.tanggal ? String(parseInt(hentiParts.tanggal, 10) || hentiParts.tanggal) : '';
  resolved.TGL_ANGKA_HENTI_SIDIK = pickFirstClean(cleanInput.TGL_ANGKA_HENTI_SIDIK, tglAngkaHenti);
  resolved.TANGGAL_ANGKA_HENTI_SIDIK = resolved.TGL_ANGKA_HENTI_SIDIK;
  resolved.HARI_HENTI_SIDIK = pickFirstClean(cleanInput.HARI_HENTI_SIDIK, hentiParts?.hari);
  resolved.BULAN_HENTI_SIDIK = pickFirstClean(cleanInput.BULAN_HENTI_SIDIK, hentiParts?.bulan);
  resolved.TAHUN_HENTI_SIDIK = pickFirstClean(cleanInput.TAHUN_HENTI_SIDIK, hentiParts?.tahun);
  resolved.TERBILANG_TAHUN_HENTI_SIDIK = pickFirstClean(
    cleanInput.TERBILANG_TAHUN_HENTI_SIDIK,
    hentiParts?.terbilangTahun || (hentiParts?.tahun ? terbilangTahun(hentiParts.tahun) : '')
  );

  // Nota Dinas, LHGP, Disposisi, Permohonan, & Kesepakatan RJ
  resolved.NO_ND_PERSETUJUAN_GELAR = pickFirstClean(
    cleanInput.NO_ND_PERSETUJUAN_GELAR,
    cleanInput.no_nd_persetujuan_gelar,
    cfg.subtype === '03_ND_PERSETUJUAN_GELAR_RJ' ? effectiveNomorSurat : '',
    ndPersetujuanRef.docNo,
    savedState.NO_ND_PERSETUJUAN_GELAR
  );
  resolved.TGL_ND_PERSETUJUAN_GELAR = fmtDate(pickFirstClean(
    cleanInput.TGL_ND_PERSETUJUAN_GELAR,
    cleanInput.tgl_nd_persetujuan_gelar,
    cfg.subtype === '03_ND_PERSETUJUAN_GELAR_RJ' ? effectiveTanggalSurat : '',
    ndPersetujuanRef.rawDate || ndPersetujuanRef.formattedDate,
    savedState.TGL_ND_PERSETUJUAN_GELAR
  ));

  resolved.NO_ND_UNDANGAN_GELAR = pickFirstClean(
    cleanInput.NO_ND_UNDANGAN_GELAR,
    cleanInput.no_nd_undangan_gelar,
    cfg.subtype === '04_ND_UNDANGAN_GELAR_RJ' ? effectiveNomorSurat : '',
    ndUndanganRef.docNo,
    savedState.NO_ND_UNDANGAN_GELAR
  );
  resolved.TGL_ND_UNDANGAN_GELAR = fmtDate(pickFirstClean(
    cleanInput.TGL_ND_UNDANGAN_GELAR,
    cleanInput.tgl_nd_undangan_gelar,
    cfg.subtype === '04_ND_UNDANGAN_GELAR_RJ' ? effectiveTanggalSurat : '',
    ndUndanganRef.rawDate || ndUndanganRef.formattedDate,
    savedState.TGL_ND_UNDANGAN_GELAR
  ));

  resolved.NO_LHGP_RJ = pickFirstClean(
    cleanInput.NO_LHGP_RJ,
    cleanInput.no_lhgp_rj,
    cfg.subtype === '06_LHGP_KHUSUS_RJ' ? effectiveNomorSurat : '',
    lhgpRef.docNo,
    savedState.NO_LHGP_RJ
  );
  resolved.TGL_LHGP_RJ = fmtDate(pickFirstClean(
    cleanInput.TGL_LHGP_RJ,
    cleanInput.tgl_lhgp_rj,
    cfg.subtype === '06_LHGP_KHUSUS_RJ' ? effectiveTanggalSurat : '',
    lhgpRef.rawDate || lhgpRef.formattedDate,
    savedState.TGL_LHGP_RJ
  ));

  const rawTglDamai = pickFirstClean(
    cleanInput.TGL_KESEPAKATAN_DAMAI,
    cleanInput.tgl_kesepakatan_damai,
    cfg.subtype === '11_KESEPAKATAN_DAMAI' ? (activeRawDate || effectiveTanggalSurat) : '',
    kesepakatanDamaiRef.rawDate || kesepakatanDamaiRef.formattedDate,
    savedState.TGL_KESEPAKATAN_DAMAI
  );
  resolved.TGL_KESEPAKATAN_DAMAI = fmtDate(rawTglDamai);

  const rawTglKesepakatanRj = pickFirstClean(
    cleanInput.TGL_KESEPAKATAN_RJ,
    cleanInput.tgl_kesepakatan_rj,
    cfg.subtype === '12_KESEPAKATAN_RJ' ? (activeRawDate || effectiveTanggalSurat) : '',
    kesepakatanRjRef.rawDate || kesepakatanRjRef.formattedDate,
    savedState.TGL_KESEPAKATAN_RJ,
    rawTglDamai
  );
  resolved.TGL_KESEPAKATAN_RJ = fmtDate(rawTglKesepakatanRj);

  resolved.TGL_PERMOHONAN_KORBAN = fmtDate(pickFirstClean(
    cleanInput.TGL_PERMOHONAN_KORBAN,
    cleanInput.tgl_permohonan_korban,
    cfg.subtype === '09_CABUT_LP_KORBAN' ? (activeRawDate || effectiveTanggalSurat) : '',
    mohonKorbanRef.rawDate || mohonKorbanRef.formattedDate,
    savedState.TGL_PERMOHONAN_KORBAN
  ));

  resolved.TGL_PERMOHONAN_TERSANGKA = fmtDate(pickFirstClean(
    cleanInput.TGL_PERMOHONAN_TERSANGKA,
    cleanInput.tgl_permohonan_tersangka,
    cfg.subtype === '10_MOHON_HENTI_TSK' ? (activeRawDate || effectiveTanggalSurat) : '',
    mohonTskRef.rawDate || mohonTskRef.formattedDate,
    savedState.TGL_PERMOHONAN_TERSANGKA
  ));

  resolved.TGL_DISPOSISI_KAPOLRES = fmtDate(pickFirstClean(
    cleanInput.TGL_DISPOSISI_KAPOLRES,
    cleanInput.tgl_disposisi_kapolres,
    cfg.subtype === '07_DISPOSISI_KAPOLRES_RJ' ? (activeRawDate || effectiveTanggalSurat) : '',
    disposisiRef.rawDate || disposisiRef.formattedDate,
    savedState.TGL_DISPOSISI_KAPOLRES
  ));

  resolved.ISI_DISPOSISI_KAPOLRES = pickFirstClean(
    cleanInput.ISI_DISPOSISI_KAPOLRES,
    cleanInput.isi_disposisi_kapolres,
    savedState.ISI_DISPOSISI_KAPOLRES,
    'ACC / Laksanakan gelar perkara khusus sesuai ketentuan Perpol No. 8 Tahun 2021.'
  );

  // Jadwal Gelar Perkara Khusus (RJ)
  const rawTglGelar = pickFirstClean(
    cleanInput.TANGGAL_GELAR_PERKARA,
    cleanInput.tanggal_gelar_perkara,
    cleanInput.TGL_GELAR_PERKARA,
    cleanInput.tgl_gelar_perkara,
    savedState.TANGGAL_GELAR_PERKARA,
    savedState.TGL_GELAR_PERKARA,
    lhgpRef.rawDate || lhgpRef.formattedDate,
    activeCase?.tgl_gelar_perkara,
    activeCase?.references?.tgl_gelar_perkara,
    activeRawDate
  );
  const formattedTglGelar = fmtDate(rawTglGelar);
  resolved.TANGGAL_GELAR_PERKARA = formattedTglGelar;
  resolved.TGL_GELAR_PERKARA = formattedTglGelar;

  const computedHariGelar = rawTglGelar
    ? getNamaHariIndonesia(toIsoDateString(rawTglGelar) || rawTglGelar)
    : '';
  resolved.HARI_GELAR_PERKARA = pickFirstClean(
    cleanInput.HARI_GELAR_PERKARA,
    cleanInput.hari_gelar_perkara,
    computedHariGelar,
    savedState.HARI_GELAR_PERKARA
  );
  resolved.JAM_GELAR_PERKARA = pickFirstClean(
    cleanInput.JAM_GELAR_PERKARA,
    cleanInput.jam_gelar_perkara,
    savedState.JAM_GELAR_PERKARA,
    '11.00 WITA'
  );
  resolved.TEMPAT_GELAR_PERKARA = pickFirstClean(
    cleanInput.TEMPAT_GELAR_PERKARA,
    cleanInput.tempat_gelar_perkara,
    savedState.TEMPAT_GELAR_PERKARA,
    'Ruangan Satreskrim Polres Kolaka Timur'
  );
  resolved.PIMPINAN_GELAR_PERKARA = pickFirstClean(
    cleanInput.PIMPINAN_GELAR_PERKARA,
    cleanInput.pimpinan_gelar_perkara,
    savedState.PIMPINAN_GELAR_PERKARA,
    'Kasat Reskrim Polres Kolaka Timur'
  );
  resolved.HASIL_GELAR_RJ = pickFirstClean(
    cleanInput.HASIL_GELAR_RJ,
    cleanInput.hasil_gelar_rj,
    savedState.HASIL_GELAR_RJ,
    'Rekomendasi Penghentian Penyidikan melalui mekanisme Keadilan Restoratif (Restorative Justice).'
  );

  // Locus, Tempus & Teks Kesepakatan Para Pihak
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
  resolved.ALASAN_CABUT_LP_RJ = pickFirstClean(
    cleanInput.ALASAN_CABUT_LP_RJ,
    cleanInput.alasan_cabut_lp_rj,
    savedState.ALASAN_CABUT_LP_RJ,
    'Telah tercapai kesepakatan damai dan penyelesaian perkara secara kekeluargaan melalui Keadilan Restoratif.'
  );
  resolved.ALASAN_PERMOHONAN_TSK_RJ = pickFirstClean(
    cleanInput.ALASAN_PERMOHONAN_TSK_RJ,
    cleanInput.alasan_permohonan_tsk_rj,
    savedState.ALASAN_PERMOHONAN_TSK_RJ,
    'Telah terjadi perdamaian dengan pihak Pelapor/Korban serta pemulihan kerugian.'
  );
  resolved.POIN_PERDAMAIAN_1 = pickFirstClean(cleanInput.POIN_PERDAMAIAN_1, savedState.POIN_PERDAMAIAN_1);
  resolved.POIN_PERDAMAIAN_2 = pickFirstClean(cleanInput.POIN_PERDAMAIAN_2, savedState.POIN_PERDAMAIAN_2);
  resolved.POIN_PERDAMAIAN_3 = pickFirstClean(cleanInput.POIN_PERDAMAIAN_3, savedState.POIN_PERDAMAIAN_3);

  return resolved;
}

// =============================================================================
// KELOMPOK PENYITAAN TERPADU S-17 (1 SPRIN_SITA_UMUM -> N BA_PENYITAAN S-17.2
// + SURAT_TANDA_PENERIMAAN S-17.1 -> PERMOHONAN_PERSETUJUAN_SITA KPN S-17.3)
// =============================================================================

export const PENYITAAN_S17_CODES = {
  SPRIN_SITA_UMUM: 'SPRIN_SITA_UMUM',
  BA_PENYITAAN: 'BA_PENYITAAN',
  SURAT_TANDA_PENERIMAAN: 'SURAT_TANDA_PENERIMAAN',
  PERMOHONAN_PERSETUJUAN_SITA: 'PERMOHONAN_PERSETUJUAN_SITA'
};

export const PENYITAAN_NO_NUMBER_CODES = new Set([
  'BA_PENYITAAN',
  'SURAT_TANDA_PENERIMAAN'
]);

export const PENYITAAN_POLRI_DEFAULT_PEKERJAAN = 'Polri';
export const PENYITAAN_POLRI_DEFAULT_ALAMAT = 'Aspolres Kolaka Timur';

export const PENYITAAN_S17_TAG_KEYS = [
  'NO_SPRIN_SITA',
  'TGL_SPRIN_SITA',
  'HARI_BA_SITA',
  'TANGGAL_BA_SITA',
  'BULAN_BA_SITA',
  'TAHUN_BA_SITA',
  'TERBILANG_TAHUN_BA_SITA',
  'TANGGAL_SITA_LENGKAP',
  'JAM_BA_SITA',
  'LOKASI_SITA',
  'PERAN_PIHAK_SITA',
  'NAMA_PIHAK_SITA',
  'NIK_PIHAK_SITA',
  'JK_PIHAK_SITA',
  'TTL_PIHAK_SITA',
  'PEKERJAAN_PIHAK_SITA',
  'KEWARGANEGARAAN_PIHAK_SITA',
  'PENDIDIKAN_PIHAK_SITA',
  'AGAMA_PIHAK_SITA',
  'ALAMAT_PIHAK_SITA',
  'NAMA_SAKSI_1',
  'PEKERJAAN_SAKSI_1',
  'ALAMAT_SAKSI_1',
  'NAMA_SAKSI_2',
  'PEKERJAAN_SAKSI_2',
  'ALAMAT_SAKSI_2',
  'TANGGAL_SURAT_UPPER',
  'NOMOR_SURAT_HEADER',
  'TANGGAL_SURAT_HEADER',
  'TANGGAL_RESUME',
  'GABUNGAN_LOKASI_SITA',
  'NAMA_SAKSI_DASAR',
  'NIK_SAKSI_DASAR',
  'JK_SAKSI_DASAR',
  'TTL_SAKSI_DASAR',
  'PEKERJAAN_SAKSI_DASAR',
  'KEWARGANEGARAAN_SAKSI_DASAR',
  'PENDIDIKAN_SAKSI_DASAR',
  'AGAMA_SAKSI_DASAR',
  'ALAMAT_SAKSI_DASAR',
  'TUJUAN_SURAT',
  'ALAMAT_TUJUAN',
  'TEMPAT_SURAT'
];

export function isPenyitaanNoNumberCode(rawCode = '', title = '') {
  const canon = toCanonicalMindikCode(rawCode, title);
  return PENYITAAN_NO_NUMBER_CODES.has(canon);
}

export function getPenyitaanS17Config(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);

  if (canon === 'BA_PENYITAAN') {
    return {
      isPenyitaanS17Doc: true,
      isBaPenyitaan: true,
      isStp: false,
      isPersetujuanKpn: false,
      isNoNumber: true,
      subtype: 'S17_2_BA_PENYITAAN',
      canonicalCode: 'BA_PENYITAAN',
      badge: 'S-17.2'
    };
  }
  if (canon === 'SURAT_TANDA_PENERIMAAN') {
    return {
      isPenyitaanS17Doc: true,
      isBaPenyitaan: false,
      isStp: true,
      isPersetujuanKpn: false,
      isNoNumber: true,
      subtype: 'S17_1_STP',
      canonicalCode: 'SURAT_TANDA_PENERIMAAN',
      badge: 'S-17.1'
    };
  }
  if (canon === 'PERMOHONAN_PERSETUJUAN_SITA') {
    return {
      isPenyitaanS17Doc: true,
      isBaPenyitaan: false,
      isStp: false,
      isPersetujuanKpn: true,
      isNoNumber: false,
      subtype: 'S17_3_PERSETUJUAN_KPN',
      canonicalCode: 'PERMOHONAN_PERSETUJUAN_SITA',
      badge: 'S-17.3'
    };
  }
  return {
    isPenyitaanS17Doc: false,
    isBaPenyitaan: false,
    isStp: false,
    isPersetujuanKpn: false,
    isNoNumber: false,
    subtype: '',
    canonicalCode: canon,
    badge: ''
  };
}

/**
 * Menghapus penomoran manual di awal baris barang bukti (mis. "1. ", "2) ", "- ", "a. ")
 * agar tidak ganda dengan auto-numbering Word di template S-17.1 / S-17.2.
 */
export function stripLeadingEvidenceNumber(rawText = '') {
  return String(rawText || '')
    .replace(/^\s*(?:(?:\d+|[a-zA-Z])\s*[.)]|[-•*])\s+/, '')
    .trim();
}

/**
 * Menggabungkan lokasi unik dari BA Penyitaan terpilih sesuai kaidah bahasa Indonesia baku:
 * - 1 lokasi -> "Lokasi A"
 * - 2 lokasi -> "Lokasi A dan Lokasi B"
 * - 3+ lokasi -> "Lokasi A, Lokasi B, dan Lokasi C"
 */
export function formatGabunganLokasiSita(locations = []) {
  const unique = [];
  const seen = new Set();
  (Array.isArray(locations) ? locations : []).forEach((loc) => {
    const clean = String(loc || '').trim();
    if (!clean || clean === '-') return;
    const key = clean.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(clean);
  });
  if (unique.length === 0) return '';
  if (unique.length === 1) return unique[0];
  if (unique.length === 2) return `${unique[0]} dan ${unique[1]}`;
  return `${unique.slice(0, -1).join(', ')}, dan ${unique[unique.length - 1]}`;
}

/**
 * Kalkulator Tenggat 5 Hari KUHAP sejak tanggal pelaksanaan penyitaan (BA Sita):
 * - 0 <= elapsedDays <= 4 -> ON_TIME ("Hari ke-X / 5 — Dalam Tenggat")
 * - elapsedDays === 5 -> DUE_TODAY ("Hari ke-5 / 5 — Batas Akhir KUHAP")
 * - elapsedDays > 5 -> OVERDUE ("Melewati Batas 5 Hari (+Y hari)")
 */
export function evaluateBaSitaDeadline(tanggalSitaIso = '', referenceDateIso = '') {
  const sitaIso = toIsoDateString(tanggalSitaIso);
  const refIso = toIsoDateString(referenceDateIso) || new Date().toISOString().split('T')[0];
  if (!sitaIso || !refIso) {
    return {
      elapsedDays: 0,
      remainingDays: 5,
      overdueDays: 0,
      status: 'ON_TIME',
      label: 'Hari ke-0 / 5 — Dalam Tenggat'
    };
  }
  const parseUtcNoon = (iso) => {
    const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
    return Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0);
  };
  const diffDays = Math.floor((parseUtcNoon(refIso) - parseUtcNoon(sitaIso)) / 86400000);
  const elapsedDays = Number.isFinite(diffDays) ? Math.max(0, diffDays) : 0;

  if (elapsedDays > 5) {
    const overdueDays = elapsedDays - 5;
    return {
      elapsedDays,
      remainingDays: 0,
      overdueDays,
      status: 'OVERDUE',
      label: `Melewati Batas 5 Hari (+${overdueDays} hari)`
    };
  }
  if (elapsedDays === 5) {
    return {
      elapsedDays: 5,
      remainingDays: 0,
      overdueDays: 0,
      status: 'DUE_TODAY',
      label: 'Hari ke-5 / 5 — Batas Akhir KUHAP'
    };
  }
  return {
    elapsedDays,
    remainingDays: Math.max(0, 5 - elapsedDays),
    overdueDays: 0,
    status: 'ON_TIME',
    label: `Hari ke-${elapsedDays} / 5 — Dalam Tenggat`
  };
}

function normalizeSitaEvidenceArray(rawList) {
  const items = [];
  if (Array.isArray(rawList)) {
    rawList.forEach((entry) => {
      if (!entry) return;
      if (typeof entry === 'string') {
        const clean = stripLeadingEvidenceNumber(entry);
        if (clean) items.push(clean);
      } else if (typeof entry === 'object') {
        const rawText = entry.URAIAN_BARANG || entry.uraian_barang || entry.uraian || entry.nama_barang_bukti || entry.NAMA_BARANG_BUKTI || entry.nama || '';
        const clean = stripLeadingEvidenceNumber(rawText);
        if (clean) items.push(clean);
      }
    });
  } else if (typeof rawList === 'string' && rawList.trim()) {
    rawList.split(/\r?\n/).forEach((line) => {
      const clean = stripLeadingEvidenceNumber(line);
      if (clean) items.push(clean);
    });
  }
  return items;
}

function parseDocMetaSafe(doc) {
  if (!doc || typeof doc !== 'object') return {};
  const parsePart = (obj) => {
    if (!obj) return {};
    if (typeof obj === 'object') return obj;
    if (typeof obj === 'string') {
      try { return JSON.parse(obj) || {}; } catch { return {}; }
    }
    return {};
  };
  return {
    ...parsePart(doc.form_data),
    ...parsePart(doc.form_values),
    ...parsePart(doc.metadata),
    ...parsePart(doc.meta_values)
  };
}

function normalizePihak9Fields(raw = {}, fallback = {}) {
  const pick = (...vals) => {
    for (const v of vals) {
      if (v === undefined || v === null) continue;
      const s = String(v).trim();
      if (s && s !== 'null' && s !== 'undefined') return s;
    }
    return '';
  };
  const tglLahirRaw = pick(raw.tanggal_lahir, raw.tgl_lahir, fallback.tanggal_lahir, fallback.tgl_lahir);
  const tempatLahir = pick(raw.tempat_lahir, fallback.tempat_lahir);
  const computedTtl = tempatLahir && tglLahirRaw
    ? `${tempatLahir}, ${formatTanggalIndonesia(tglLahirRaw) || tglLahirRaw}`
    : '';
  return {
    nama: pick(raw.nama, raw.nama_lengkap, raw.NAMA_PIHAK_SITA, fallback.nama),
    nik: pick(raw.nik, raw.no_identitas, raw.NIK_PIHAK_SITA, fallback.nik),
    jenis_kelamin: pick(raw.jenis_kelamin, raw.jk, raw.JK_PIHAK_SITA, fallback.jenis_kelamin, 'Laki-laki'),
    ttl: pick(raw.ttl, raw.TTL_PIHAK_SITA, computedTtl, fallback.ttl),
    pekerjaan: pick(raw.pekerjaan, raw.PEKERJAAN_PIHAK_SITA, fallback.pekerjaan),
    kewarganegaraan: pick(raw.kewarganegaraan, raw.KEWARGANEGARAAN_PIHAK_SITA, fallback.kewarganegaraan, 'Indonesia'),
    pendidikan: pick(raw.pendidikan, raw.PENDIDIKAN_PIHAK_SITA, fallback.pendidikan),
    agama: pick(raw.agama, raw.AGAMA_PIHAK_SITA, fallback.agama, 'Islam'),
    alamat: pick(raw.alamat, raw.ALAMAT_PIHAK_SITA, fallback.alamat)
  };
}

/**
 * Menentukan peran aktual pihak yang menguasai barang bukti (`Tersangka` / `Korban` / `Saksi`)
 * berdasarkan status terkini pada `activeCase`:
 * 1. Jika pihak cocok (berdasarkan `id`, `nik` eksak, atau nama ternormalisasi trim + lowercase + collapse spaces)
 *    dengan daftar Tersangka (`hydrateCaseTersangkaList(activeCase)`), WAJIB mengembalikan `'Tersangka'`.
 * 2. Jika bukan Tersangka, gunakan `baMeta.peran_pihak_sita` yang valid (`Tersangka` / `Korban` / `Saksi`).
 * 3. Jika belum valid/kosong, cocokkan dengan daftar Pelapor/Korban atau Saksi pada `activeCase`.
 * 4. Fallback terakhir `'Saksi'`.
 */
export function resolveActualPeranPihakSita(baMeta = {}, activeCase = null) {
  const normalizePeranLabel = (raw) => {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (s === 'tersangka') return 'Tersangka';
    if (s === 'korban' || s === 'pelapor' || s === 'pelapor / korban' || s === 'pelapor/korban') return 'Korban';
    if (s === 'saksi') return 'Saksi';
    return '';
  };

  const normalizeName = (raw) => {
    const s = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s;
  };

  const normalizeNikExact = (raw) => {
    const s = String(raw || '').trim();
    return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s;
  };

  const normalizeId = (raw) => canonicalizeSuspectId(raw);

  const safeMeta = baMeta && typeof baMeta === 'object' ? baMeta : {};
  const pihakObj = safeMeta.pihak_sita && typeof safeMeta.pihak_sita === 'object' ? safeMeta.pihak_sita : {};

  const targetId = normalizeId(
    pihakObj.id ||
    pihakObj.subject_id ||
    safeMeta.pihak_sita_id ||
    safeMeta.PIHAK_SITA_ID ||
    safeMeta.ID_PIHAK_SITA ||
    safeMeta.id_pihak_sita ||
    ''
  );
  const targetNik = normalizeNikExact(
    pihakObj.nik ||
    pihakObj.no_identitas ||
    safeMeta.nik_pihak_sita ||
    safeMeta.NIK_PIHAK_SITA ||
    safeMeta.nik ||
    ''
  );
  const targetName = normalizeName(
    pihakObj.nama ||
    pihakObj.nama_lengkap ||
    pihakObj.name ||
    safeMeta.nama_pihak_sita ||
    safeMeta.NAMA_PIHAK_SITA ||
    safeMeta.nama ||
    ''
  );

  const matchesPerson = (entry) => {
    if (!entry) return false;
    if (typeof entry === 'string') {
      return Boolean(targetName && normalizeName(entry) === targetName);
    }
    if (typeof entry !== 'object') return false;
    const entryId = normalizeId(entry.id || entry.suspect_id || entry.subject_id || '');
    if (targetId && entryId && targetId === entryId) return true;
    const entryNik = normalizeNikExact(entry.nik || entry.no_identitas || '');
    if (targetNik && entryNik && targetNik === entryNik) return true;
    const entryName = normalizeName(entry.nama || entry.nama_lengkap || entry.name || '');
    if (targetName && entryName && targetName === entryName) return true;
    return false;
  };

  const caseObj = activeCase && typeof activeCase === 'object' ? activeCase : null;
  const dbSuspects = Array.isArray(caseObj?.case_suspects) ? caseObj.case_suspects : [];

  // 1. Cek kecocokan terhadap daftar Tersangka aktual pada activeCase
  if (caseObj && (targetId || targetNik || targetName)) {
    const tersangkaList = hydrateCaseTersangkaList(caseObj, dbSuspects);
    if (tersangkaList.some(matchesPerson)) {
      return 'Tersangka';
    }
  }

  // 2. Jika bukan Tersangka, hormati baMeta.peran_pihak_sita yang valid
  const explicitPeran = normalizePeranLabel(
    safeMeta.peran_pihak_sita || safeMeta.PERAN_PIHAK_SITA || ''
  );
  if (explicitPeran) {
    return explicitPeran;
  }

  // 3. Jika belum ada peran valid, cocokkan terhadap daftar Pelapor/Korban dan Saksi pada activeCase
  if (caseObj && (targetId || targetNik || targetName)) {
    const refs = caseObj.references && typeof caseObj.references === 'object' ? caseObj.references : {};
    const pelaporCandidates = [
      ...dbSuspects.filter((s) => s && (s.status === 'pelapor' || s.status === 'korban')),
      ...(Array.isArray(caseObj.pelapor_list) ? caseObj.pelapor_list : []),
      ...(Array.isArray(refs.pelapor_list) ? refs.pelapor_list : []),
      ...(Array.isArray(caseObj.victims) ? caseObj.victims : []),
      ...(Array.isArray(refs.victims) ? refs.victims : [])
    ];
    const scalarPelaporName = caseObj.nama_pelapor || caseObj.pelapor_name || caseObj.pelapor;
    if (scalarPelaporName) {
      pelaporCandidates.push({
        nama: scalarPelaporName,
        nik: caseObj.pelapor_nik || refs.pelapor_nik || ''
      });
    }
    if (pelaporCandidates.some(matchesPerson)) {
      return 'Korban';
    }

    const saksiCandidates = [
      ...dbSuspects.filter((s) => s && s.status === 'saksi'),
      ...(Array.isArray(caseObj.saksi_list) ? caseObj.saksi_list : []),
      ...(Array.isArray(refs.saksi_list) ? refs.saksi_list : []),
      ...(Array.isArray(caseObj.saksi) ? caseObj.saksi : [])
    ];
    if (saksiCandidates.some(matchesPerson)) {
      return 'Saksi';
    }
  }

  // 4. Fallback terakhir
  return 'Saksi';
}

/**
 * Mengekstrak dan menormalisasi seluruh arsip `BA_PENYITAAN` (S-17.2) milik perkara aktif.
 */
export function extractCaseBaSitaList(caseDocs = [], activeCase = null) {
  const scoped = activeCase ? filterArchivedDocsForCase(caseDocs, activeCase) : (Array.isArray(caseDocs) ? caseDocs : []);
  const baDocs = scoped
    .filter((doc) => {
      if (!doc || typeof doc !== 'object') return false;
      const canon = toCanonicalMindikCode(
        doc.template_code || doc.code || doc.document_type || doc.original_template_code || '',
        doc.doc_title || doc.title || doc.document_name || ''
      );
      return canon === 'BA_PENYITAAN';
    })
    .sort((a, b) => {
      const mvA = parseDocMetaSafe(a);
      const mvB = parseDocMetaSafe(b);
      const pmA = mvA.penyitaan_meta && typeof mvA.penyitaan_meta === 'object' ? mvA.penyitaan_meta : {};
      const pmB = mvB.penyitaan_meta && typeof mvB.penyitaan_meta === 'object' ? mvB.penyitaan_meta : {};
      const dA = toIsoDateString(pmA.tanggal_sita_iso || mvA.TANGGAL_SITA_ISO || mvA.TANGGAL_SURAT || a.tgl_surat || a.created_at) || '';
      const dB = toIsoDateString(pmB.tanggal_sita_iso || mvB.TANGGAL_SITA_ISO || mvB.TANGGAL_SURAT || b.tgl_surat || b.created_at) || '';
      if (dA && dB && dA !== dB) return dA.localeCompare(dB);
      return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
    });

  return baDocs.map((doc, idx) => {
    const mv = parseDocMetaSafe(doc);
    const pm = mv.penyitaan_meta && typeof mv.penyitaan_meta === 'object' ? mv.penyitaan_meta : {};
    const tanggalSitaIso =
      toIsoDateString(pm.tanggal_sita_iso || mv.TANGGAL_SITA_ISO || mv.TANGGAL_BA_SITA_DATE || mv.TANGGAL_SURAT || doc.tgl_surat || doc.created_at) || '';
    const tanggalSitaLengkap =
      String(pm.tanggal_sita_lengkap || mv.TANGGAL_SITA_LENGKAP || (tanggalSitaIso ? formatTanggalIndonesia(tanggalSitaIso) : '')).trim();
    const jamBaSita = formatJamPolri(pm.jam_ba_sita || mv.JAM_BA_SITA || mv.JAM_BA_SITA_TIME || '10.00') || '10.00';
    const lokasiSita = String(pm.lokasi_sita || mv.LOKASI_SITA || mv.lokasi_sita || '').trim();
    const tempatSurat = String(pm.tempat_surat || mv.TEMPAT_SURAT || mv.tempat_surat || 'Tirawuta').trim();
    const rawPeranPihak = String(pm.peran_pihak_sita || mv.PERAN_PIHAK_SITA || mv.peran_pihak_sita || '').trim();
    const pihakSitaId = String(pm.pihak_sita?.id || pm.pihak_sita_id || mv.PIHAK_SITA_ID || mv.ID_PIHAK_SITA || '').trim();

    const pihakSita = normalizePihak9Fields(
      pm.pihak_sita && typeof pm.pihak_sita === 'object' ? pm.pihak_sita : {},
      {
        nama: mv.NAMA_PIHAK_SITA || mv.nama_pihak_sita || '',
        nik: mv.NIK_PIHAK_SITA || mv.nik_pihak_sita || '',
        jenis_kelamin: mv.JK_PIHAK_SITA || mv.jk_pihak_sita || '',
        ttl: mv.TTL_PIHAK_SITA || mv.ttl_pihak_sita || '',
        pekerjaan: mv.PEKERJAAN_PIHAK_SITA || mv.pekerjaan_pihak_sita || '',
        kewarganegaraan: mv.KEWARGANEGARAAN_PIHAK_SITA || mv.kewarganegaraan_pihak_sita || 'Indonesia',
        pendidikan: mv.PENDIDIKAN_PIHAK_SITA || mv.pendidikan_pihak_sita || '',
        agama: mv.AGAMA_PIHAK_SITA || mv.agama_pihak_sita || 'Islam',
        alamat: mv.ALAMAT_PIHAK_SITA || mv.alamat_pihak_sita || ''
      }
    );
    if (pihakSitaId) pihakSita.id = pihakSitaId;
    const peranPihak = resolveActualPeranPihakSita(
      {
        peran_pihak_sita: rawPeranPihak,
        pihak_sita: pihakSita,
        pihak_sita_id: pihakSitaId
      },
      activeCase
    );

    const saksi1 = {
      tipe: String(pm.saksi_1?.tipe || mv.SAKSI_1_TIPE || 'sipil').toLowerCase(),
      personel_id: String(pm.saksi_1?.personel_id || mv.SAKSI_1_PERSONEL_ID || ''),
      nama: String(pm.saksi_1?.nama || mv.NAMA_SAKSI_1 || mv.nama_saksi_1 || '').trim(),
      pekerjaan: String(pm.saksi_1?.pekerjaan || mv.PEKERJAAN_SAKSI_1 || mv.pekerjaan_saksi_1 || '').trim(),
      alamat: String(pm.saksi_1?.alamat || mv.ALAMAT_SAKSI_1 || mv.alamat_saksi_1 || '').trim()
    };
    const saksi2 = {
      tipe: String(pm.saksi_2?.tipe || mv.SAKSI_2_TIPE || 'sipil').toLowerCase(),
      personel_id: String(pm.saksi_2?.personel_id || mv.SAKSI_2_PERSONEL_ID || ''),
      nama: String(pm.saksi_2?.nama || mv.NAMA_SAKSI_2 || mv.nama_saksi_2 || '').trim(),
      pekerjaan: String(pm.saksi_2?.pekerjaan || mv.PEKERJAAN_SAKSI_2 || mv.pekerjaan_saksi_2 || '').trim(),
      alamat: String(pm.saksi_2?.alamat || mv.ALAMAT_SAKSI_2 || mv.alamat_saksi_2 || '').trim()
    };

    const rawBbSource = pm.barang_bukti_sita ?? mv.BARANG_BUKTI_SITA ?? mv.barang_bukti_sita ?? [];
    const barangBuktiSita = normalizeSitaEvidenceArray(rawBbSource);

    const penyidikPelaksana = {
      id: String(pm.penyidik_pelaksana?.id || mv.PENYIDIK_PENANGAN_ID || '').trim(),
      nama: String(pm.penyidik_pelaksana?.nama || mv.PENYIDIK_PENANGAN_NAMA || '').trim(),
      pangkat: formatPangkatSingkat(pm.penyidik_pelaksana?.pangkat || mv.PENYIDIK_PENANGAN_PANGKAT || ''),
      nrp: String(pm.penyidik_pelaksana?.nrp || mv.PENYIDIK_PENANGAN_NRP || '').trim(),
      jabatan: formatJabatanPenyidikTitleCase(pm.penyidik_pelaksana?.jabatan || mv.PENYIDIK_PENANGAN_JABATAN || ''),
      no_hp: String(pm.penyidik_pelaksana?.no_hp || mv.PENYIDIK_PENANGAN_NO_HP || '').trim()
    };

    return {
      ba_sita_id: String(pm.ba_sita_id || doc.id || `ba-sita-${idx + 1}`),
      doc_id: String(doc.id || ''),
      urutan: idx + 1,
      created_at: doc.created_at || '',
      tanggal_sita_iso: tanggalSitaIso,
      tanggal_sita_lengkap: tanggalSitaLengkap,
      jam_ba_sita: jamBaSita,
      lokasi_sita: lokasiSita,
      tempat_surat: tempatSurat,
      peran_pihak_sita: peranPihak,
      pihak_sita: pihakSita,
      saksi_1: saksi1,
      saksi_2: saksi2,
      penyidik_pelaksana: penyidikPelaksana,
      barang_bukti_sita: barangBuktiSita,
      rawDoc: doc
    };
  });
}

/**
 * Mendeteksi ID arsip `BA_PENYITAAN` yang sudah pernah dicakup pada arsip
 * `PERMOHONAN_PERSETUJUAN_SITA` (S-17.3) sebelumnya.
 */
export function getSubmittedBaSitaIds(caseDocs = [], activeCase = null) {
  const scoped = activeCase ? filterArchivedDocsForCase(caseDocs, activeCase) : (Array.isArray(caseDocs) ? caseDocs : []);
  const submittedIds = new Set();
  const submittedMap = new Map();

  scoped.forEach((doc) => {
    if (!doc || typeof doc !== 'object') return;
    const canon = toCanonicalMindikCode(
      doc.template_code || doc.code || doc.document_type || doc.original_template_code || '',
      doc.doc_title || doc.title || doc.document_name || ''
    );
    if (canon !== 'PERMOHONAN_PERSETUJUAN_SITA') return;
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = parseDocMetaSafe(doc);
    const pm = mv.penyitaan_meta && typeof mv.penyitaan_meta === 'object' ? mv.penyitaan_meta : {};
    const ids = new Set();
    const collect = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((id) => {
        const clean = String(id || '').trim();
        if (clean) ids.add(clean);
      });
    };
    collect(pm.selected_ba_sita_ids);
    collect(mv.selected_ba_sita_ids);
    collect(mv.SELECTED_BA_SITA_IDS);
    if (Array.isArray(mv.DAFTAR_BA_SITA)) {
      mv.DAFTAR_BA_SITA.forEach((row) => {
        if (row?.ba_sita_id) ids.add(String(row.ba_sita_id).trim());
      });
    }
    ids.forEach((id) => {
      submittedIds.add(id);
      submittedMap.set(id, {
        docId: String(doc.id || ''),
        docNo: ext.docNo || doc.doc_number || '',
        docDate: ext.formattedDocDate || ext.rawDocDate || ''
      });
    });
  });

  return {
    submittedIds,
    submittedMap,
    submittedIdList: Array.from(submittedIds)
  };
}

/**
 * Membangun objek metadata terstruktur `penyitaan_meta` untuk disimpan di `meta_values`
 * saat mengarsipkan BA_PENYITAAN, SURAT_TANDA_PENERIMAAN, atau PERMOHONAN_PERSETUJUAN_SITA.
 */
export function buildPenyitaanArchiveMeta({
  canonicalCode = '',
  docId = '',
  formValues = {},
  activeCaseDocs = [],
  activeCase = null
} = {}) {
  const cfg = getPenyitaanS17Config(canonicalCode);
  if (!cfg.isPenyitaanS17Doc) return null;

  if (cfg.isBaPenyitaan) {
    const tanggalSitaIso =
      toIsoDateString(formValues.TANGGAL_SITA_ISO || formValues.TANGGAL_BA_SITA_DATE || formValues.TANGGAL_SURAT) ||
      new Date().toISOString().split('T')[0];
    const tanggalSitaLengkap = formatTanggalIndonesia(tanggalSitaIso) || '';
    const jamBaSita = formatJamPolri(formValues.JAM_BA_SITA || formValues.JAM_BA_SITA_TIME || '10.00') || '10.00';
    const barangBuktiSita = normalizeSitaEvidenceArray(formValues.BARANG_BUKTI_SITA ?? formValues.barang_bukti_sita ?? []);
    const pihakSitaId = String(formValues.PIHAK_SITA_ID || formValues.ID_PIHAK_SITA || '').trim();
    const pihakSita = normalizePihak9Fields({
      nama: formValues.NAMA_PIHAK_SITA,
      nik: formValues.NIK_PIHAK_SITA,
      jenis_kelamin: formValues.JK_PIHAK_SITA,
      ttl: formValues.TTL_PIHAK_SITA,
      pekerjaan: formValues.PEKERJAAN_PIHAK_SITA,
      kewarganegaraan: formValues.KEWARGANEGARAAN_PIHAK_SITA,
      pendidikan: formValues.PENDIDIKAN_PIHAK_SITA,
      agama: formValues.AGAMA_PIHAK_SITA,
      alamat: formValues.ALAMAT_PIHAK_SITA
    });
    if (pihakSitaId) pihakSita.id = pihakSitaId;
    return {
      ba_sita_id: String(docId || formValues.BA_SITA_ID || `ba-sita-${Date.now()}`),
      tanggal_sita_iso: tanggalSitaIso,
      tanggal_sita_lengkap: tanggalSitaLengkap,
      jam_ba_sita: jamBaSita,
      lokasi_sita: String(formValues.LOKASI_SITA || '').trim(),
      tempat_surat: String(formValues.TEMPAT_SURAT || 'Tirawuta').trim(),
      peran_pihak_sita: String(formValues.PERAN_PIHAK_SITA || 'Saksi').trim() || 'Saksi',
      pihak_sita_id: pihakSitaId,
      pihak_sita: pihakSita,
      saksi_1: {
        tipe: String(formValues.SAKSI_1_TIPE || 'sipil').toLowerCase(),
        personel_id: String(formValues.SAKSI_1_PERSONEL_ID || ''),
        nama: String(formValues.NAMA_SAKSI_1 || '').trim(),
        pekerjaan: String(formValues.PEKERJAAN_SAKSI_1 || '').trim(),
        alamat: String(formValues.ALAMAT_SAKSI_1 || '').trim()
      },
      saksi_2: {
        tipe: String(formValues.SAKSI_2_TIPE || 'sipil').toLowerCase(),
        personel_id: String(formValues.SAKSI_2_PERSONEL_ID || ''),
        nama: String(formValues.NAMA_SAKSI_2 || '').trim(),
        pekerjaan: String(formValues.PEKERJAAN_SAKSI_2 || '').trim(),
        alamat: String(formValues.ALAMAT_SAKSI_2 || '').trim()
      },
      penyidik_pelaksana: {
        id: String(formValues.PENYIDIK_PENANGAN_ID || '').trim(),
        nama: String(formValues.PENYIDIK_PENANGAN_NAMA || '').trim(),
        pangkat: formatPangkatSingkat(formValues.PENYIDIK_PENANGAN_PANGKAT || ''),
        nrp: String(formValues.PENYIDIK_PENANGAN_NRP || '').trim(),
        jabatan: formatJabatanPenyidikTitleCase(formValues.PENYIDIK_PENANGAN_JABATAN || ''),
        no_hp: String(formValues.PENYIDIK_PENANGAN_NO_HP || '').trim()
      },
      barang_bukti_sita: barangBuktiSita
    };
  }

  if (cfg.isStp) {
    const baList = extractCaseBaSitaList(activeCaseDocs, activeCase);
    const srcId = String(formValues.SOURCE_BA_SITA_ID || formValues.source_ba_sita_id || '').trim();
    const srcBa = baList.find((b) => b.ba_sita_id === srcId || b.doc_id === srcId) || baList[baList.length - 1] || null;
    return {
      source_ba_sita_id: srcBa?.ba_sita_id || srcId || '',
      tanggal_stp_iso: toIsoDateString(formValues.TANGGAL_SURAT || srcBa?.tanggal_sita_iso) || '',
      pihak_nama: srcBa?.pihak_sita?.nama || String(formValues.NAMA_PIHAK_SITA || '').trim(),
      jumlah_bb: srcBa?.barang_bukti_sita?.length || normalizeSitaEvidenceArray(formValues.BARANG_BUKTI_SITA).length
    };
  }

  if (cfg.isPersetujuanKpn) {
    const selectedIds = Array.isArray(formValues.SELECTED_BA_SITA_IDS)
      ? formValues.SELECTED_BA_SITA_IDS.map((x) => String(x || '').trim()).filter(Boolean)
      : (Array.isArray(formValues.selected_ba_sita_ids)
        ? formValues.selected_ba_sita_ids.map((x) => String(x || '').trim()).filter(Boolean)
        : []);
    return {
      selected_ba_sita_ids: selectedIds,
      tanggal_resume_iso: toIsoDateString(formValues.TANGGAL_RESUME || formValues.TANGGAL_RESUME_DATE || formValues.TANGGAL_SURAT) || ''
    };
  }

  return null;
}

/**
 * Resolver lengkap payload dokumen Penyitaan S-17 (S-17.1, S-17.2, S-17.3)
 * selaras 1:1 dengan seluruh tag template master .docx.
 */
export function resolvePenyitaanS17TagValues({
  templateCode = '',
  templateTitle = '',
  activeCase = {},
  cleanInput = {},
  archivedDocs = [],
  activeRawDate = '',
  effectiveNomorSurat = '',
  effectiveTanggalSurat = '',
  forFormUi = false
} = {}) {
  const cfg = getPenyitaanS17Config(templateCode, templateTitle);
  if (!cfg.isPenyitaanS17Doc) return {};

  const pickFirstClean = (...vals) => {
    for (const v of vals) {
      if (v === undefined || v === null) continue;
      const s = String(v).trim();
      if (s && s !== '-' && s !== 'null' && s !== 'undefined' && !/^(\.{2,}|\u2026+)$/.test(s)) {
        return s;
      }
    }
    return '';
  };

  const cleanEventStr = (val) => String(val || '').replace(/\s+/g, ' ').trim();

  const resolveCaseTerlaporFallback = () => {
    const refs = activeCase?.references && typeof activeCase.references === 'object' ? activeCase.references : {};
    const extractNames = (arr) =>
      (Array.isArray(arr) ? arr : [])
        .map((x) => (typeof x === 'string' ? x.trim() : String(x?.nama_lengkap || x?.nama || x?.name || '').trim()))
        .filter((n) => n && n !== '-' && !/^dalam\s+penyelidikan$/i.test(n));
    const tskNames = [
      ...extractNames(activeCase?.tersangka_list),
      ...extractNames(refs.tersangka_list)
    ];
    if (tskNames.length > 0) {
      const uniq = Array.from(new Set(tskNames));
      return uniq.length > 1 ? `${uniq[0]}, dkk` : uniq[0];
    }
    const trlNames = [
      ...extractNames(activeCase?.terlapor_list),
      ...extractNames(refs.terlapor_list)
    ];
    if (trlNames.length > 0) {
      const uniq = Array.from(new Set(trlNames));
      return uniq.length > 1 ? `${uniq[0]}, dkk` : uniq[0];
    }
    const scalar = pickFirstClean(
      cleanInput.NAMA_TERLAPOR,
      cleanInput.nama_terlapor,
      activeCase?.nama_terlapor,
      activeCase?.terlapor_name,
      activeCase?.terlapor
    );
    return scalar || 'dalam penyelidikan';
  };

  const scopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);

  // Rujukan SPRIN_SITA_UMUM ketat (HANYA surat perintah penyitaan, TIDAK pernah tertimpa BA/STP/Persetujuan/Izin)
  const sprinSitaRef = getDokumenRef(scopedDocs, [
    'SPRIN_SITA_UMUM',
    '6_SPRIN_PENYITAAN_UMUM',
    'SPRIN_SITA',
    'SP_SITA',
    'SURAT_PERINTAH_PENYITAAN'
  ]);
  const noSprinSita = pickFirstClean(
    sprinSitaRef.docNo,
    cleanInput.NO_SPRIN_SITA,
    cleanInput.no_sprin_sita,
    activeCase?.no_sprin_sita,
    activeCase?.references?.no_sprin_sita
  );
  const rawTglSprinSita = pickFirstClean(
    sprinSitaRef.rawDate || sprinSitaRef.formattedDate,
    cleanInput.TGL_SPRIN_SITA,
    cleanInput.tgl_sprin_sita,
    activeCase?.tgl_sprin_sita,
    activeCase?.references?.tgl_sprin_sita
  );
  const tglSprinSita = rawTglSprinSita
    ? (formatTanggalIndonesia(rawTglSprinSita) || rawTglSprinSita)
    : '';

  // Rujukan SPRIN_SIDIK & SPDP untuk S-17.3 (Permohonan Persetujuan Penyitaan KPN)
  const sprinSidikRef = getDokumenRef(scopedDocs, ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5', 'SP_SIDIK']);
  const noSprinSidik = pickFirstClean(
    sprinSidikRef.docNo,
    cleanInput.NO_SPRIN_SIDIK,
    cleanInput.NOMOR_SPRIN_SIDIK,
    activeCase?.no_sprin_sidik,
    activeCase?.references?.no_sprin_sidik
  );
  const rawTglSprinSidik = pickFirstClean(
    sprinSidikRef.rawDate || sprinSidikRef.formattedDate,
    cleanInput.TGL_SPRIN_SIDIK,
    cleanInput.TANGGAL_SPRIN_SIDIK,
    activeCase?.tgl_sprin_sidik,
    activeCase?.references?.tgl_sprin_sidik
  );
  const tglSprinSidik = rawTglSprinSidik
    ? (formatTanggalIndonesia(rawTglSprinSidik) || rawTglSprinSidik)
    : '';

  const spdpRef = getDokumenRef(scopedDocs, [
    'SPDP_TSK', 'SPDP_TERLAPOR', 'SPDP_KORPORASI', 'SPDP_TANPA_TERSANGKA',
    'SPDP_LANJUTAN_TSK', 'SPDP_LANJUTAN_KORPORASI', 'PENGIRIMAN_KEMBALI_SPDP_P20',
    'SPDP_KORWAS_PPNS_TSK_ORANG', 'SPDP_KORWAS_PPNS_TSK_KORPORASI', 'SPDP_KORWAS_PPNS_TANPA_TSK', 'SPDP'
  ]);
  const noSpdp = pickFirstClean(
    spdpRef.docNo,
    cleanInput.NO_SPDP,
    cleanInput.NOMOR_SPDP,
    activeCase?.no_spdp,
    activeCase?.references?.no_spdp
  );
  const rawTglSpdp = pickFirstClean(
    spdpRef.rawDate || spdpRef.formattedDate,
    cleanInput.TGL_SPDP,
    cleanInput.TANGGAL_SPDP,
    activeCase?.tgl_spdp,
    activeCase?.references?.tgl_spdp
  );
  const tglSpdp = rawTglSpdp
    ? (formatTanggalIndonesia(rawTglSpdp) || rawTglSpdp)
    : '';

  const waktuKejadianClean = cleanEventStr(
    pickFirstClean(cleanInput.WAKTU_KEJADIAN, cleanInput.waktu_kejadian, activeCase?.tempus, activeCase?.waktu_kejadian)
  );
  const tempatKejadianClean = cleanEventStr(
    pickFirstClean(cleanInput.TEMPAT_KEJADIAN, cleanInput.tempat_kejadian, activeCase?.locus, activeCase?.tempat_kejadian, activeCase?.tkp)
  );

  const tempatSuratVal = pickFirstClean(
    cleanInput.TEMPAT_SURAT,
    cleanInput.tempat_surat,
    activeCase?.sprin_loc,
    'Tirawuta'
  );

  const baSitaList = extractCaseBaSitaList(scopedDocs, activeCase);

  const buildPenyidikOverrideFields = (pelaksanaObj = null) => {
    const out = {};
    const nama = pickFirstClean(cleanInput.PENYIDIK_PENANGAN_NAMA, pelaksanaObj?.nama);
    const pangkat = formatPangkatSingkat(pickFirstClean(cleanInput.PENYIDIK_PENANGAN_PANGKAT, pelaksanaObj?.pangkat));
    const nrp = pickFirstClean(cleanInput.PENYIDIK_PENANGAN_NRP, pelaksanaObj?.nrp);
    const jabatanRaw = pickFirstClean(cleanInput.PENYIDIK_PENANGAN_JABATAN, pelaksanaObj?.jabatan);
    const jabatan = jabatanRaw ? formatJabatanPenyidikTitleCase(jabatanRaw) : '';
    const noHp = pickFirstClean(
      cleanInput.PENYIDIK_PENANGAN_NO_HP,
      pelaksanaObj?.no_hp,
      activeCase?.penyidik_penangan_hp,
      activeCase?.penyidik_penangan_no_hp,
      activeCase?.penyidik_1_hp,
      activeCase?.penyidik_hp,
      activeCase?.no_hp_penyidik
    );
    if (nama) out.PENYIDIK_PENANGAN_NAMA = nama;
    if (pangkat) out.PENYIDIK_PENANGAN_PANGKAT = pangkat;
    if (nrp) out.PENYIDIK_PENANGAN_NRP = nrp;
    if (jabatan) out.PENYIDIK_PENANGAN_JABATAN = jabatan;
    if (noHp) {
      out.PENYIDIK_PENANGAN_NO_HP = noHp;
      out.NO_HP_PENYIDIK_PENANGAN = noHp;
      out.PENYIDIK_PENANGAN_HP = noHp;
    }
    return out;
  };

  // =========================================================================
  // MODE 1: BA_PENYITAAN (S-17.2)
  // =========================================================================
  if (cfg.isBaPenyitaan) {
    const tanggalSitaIso =
      toIsoDateString(
        cleanInput.TANGGAL_SITA_ISO ||
        cleanInput.TANGGAL_BA_SITA_DATE ||
        cleanInput.TANGGAL_SURAT ||
        activeRawDate
      ) || '';
    const jamRaw = pickFirstClean(cleanInput.JAM_BA_SITA, cleanInput.JAM_BA_SITA_TIME, '10.00');
    const waktuTags = buildWaktuBATags(tanggalSitaIso, jamRaw, 'BA_SITA', activeRawDate);
    const tanggalSitaLengkap = tanggalSitaIso ? (formatTanggalIndonesia(tanggalSitaIso) || '') : (effectiveTanggalSurat || '');
    const lokasiSita = pickFirstClean(cleanInput.LOKASI_SITA, cleanInput.lokasi_sita, activeCase?.locus);
    const peranPihak = pickFirstClean(cleanInput.PERAN_PIHAK_SITA, cleanInput.peran_pihak_sita, 'Saksi');

    const pihak = normalizePihak9Fields({
      nama: cleanInput.NAMA_PIHAK_SITA || cleanInput.nama_pihak_sita,
      nik: cleanInput.NIK_PIHAK_SITA || cleanInput.nik_pihak_sita,
      jenis_kelamin: cleanInput.JK_PIHAK_SITA || cleanInput.jk_pihak_sita,
      ttl: cleanInput.TTL_PIHAK_SITA || cleanInput.ttl_pihak_sita,
      pekerjaan: cleanInput.PEKERJAAN_PIHAK_SITA || cleanInput.pekerjaan_pihak_sita,
      kewarganegaraan: cleanInput.KEWARGANEGARAAN_PIHAK_SITA || cleanInput.kewarganegaraan_pihak_sita,
      pendidikan: cleanInput.PENDIDIKAN_PIHAK_SITA || cleanInput.pendidikan_pihak_sita,
      agama: cleanInput.AGAMA_PIHAK_SITA || cleanInput.agama_pihak_sita,
      alamat: cleanInput.ALAMAT_PIHAK_SITA || cleanInput.alamat_pihak_sita
    });

    const bbStrings = normalizeSitaEvidenceArray(cleanInput.BARANG_BUKTI_SITA ?? cleanInput.barang_bukti_sita ?? []);
    const bbLoop = bbStrings.length > 0
      ? bbStrings.map((u, idx) => ({ NO_BB: idx + 1, no_bb: idx + 1, URAIAN_BARANG: u, uraian_barang: u }))
      : (forFormUi ? [] : [{ NO_BB: 1, no_bb: 1, URAIAN_BARANG: '........................................', uraian_barang: '........................................' }]);

    return {
      NOMOR_SURAT: '',
      NO_SPRIN_SITA: noSprinSita,
      TGL_SPRIN_SITA: tglSprinSita,
      WAKTU_KEJADIAN: waktuKejadianClean,
      TEMPAT_KEJADIAN: tempatKejadianClean,
      HARI_BA_SITA: waktuTags.HARI_BA_SITA || '',
      TANGGAL_BA_SITA: waktuTags.TANGGAL_BA_SITA || '',
      BULAN_BA_SITA: waktuTags.BULAN_BA_SITA || '',
      TAHUN_BA_SITA: waktuTags.TAHUN_BA_SITA || '',
      TERBILANG_TAHUN_BA_SITA: waktuTags.TERBILANG_TAHUN_BA_SITA || '',
      TANGGAL_SITA_LENGKAP: tanggalSitaLengkap,
      JAM_BA_SITA: waktuTags.JAM_BA_SITA || formatJamPolri(jamRaw) || '10.00',
      LOKASI_SITA: lokasiSita,
      TEMPAT_SURAT: tempatSuratVal,
      PERAN_PIHAK_SITA: peranPihak,
      NAMA_PIHAK_SITA: pihak.nama,
      NIK_PIHAK_SITA: pihak.nik,
      JK_PIHAK_SITA: pihak.jenis_kelamin,
      TTL_PIHAK_SITA: pihak.ttl,
      PEKERJAAN_PIHAK_SITA: pihak.pekerjaan,
      KEWARGANEGARAAN_PIHAK_SITA: pihak.kewarganegaraan,
      PENDIDIKAN_PIHAK_SITA: pihak.pendidikan,
      AGAMA_PIHAK_SITA: pihak.agama,
      ALAMAT_PIHAK_SITA: pihak.alamat,
      NAMA_SAKSI_1: String(cleanInput.NAMA_SAKSI_1 || cleanInput.nama_saksi_1 || '').trim(),
      PEKERJAAN_SAKSI_1: String(cleanInput.PEKERJAAN_SAKSI_1 || cleanInput.pekerjaan_saksi_1 || '').trim(),
      ALAMAT_SAKSI_1: String(cleanInput.ALAMAT_SAKSI_1 || cleanInput.alamat_saksi_1 || '').trim(),
      NAMA_SAKSI_2: String(cleanInput.NAMA_SAKSI_2 || cleanInput.nama_saksi_2 || '').trim(),
      PEKERJAAN_SAKSI_2: String(cleanInput.PEKERJAAN_SAKSI_2 || cleanInput.pekerjaan_saksi_2 || '').trim(),
      ALAMAT_SAKSI_2: String(cleanInput.ALAMAT_SAKSI_2 || cleanInput.alamat_saksi_2 || '').trim(),
      ...buildPenyidikOverrideFields(),
      BARANG_BUKTI_SITA: bbLoop
    };
  }

  // =========================================================================
  // MODE 2: SURAT_TANDA_PENERIMAAN (S-17.1) — Warisan 1-ke-1 dari BA Penyitaan terpilih
  // =========================================================================
  if (cfg.isStp) {
    const sourceBaId = String(cleanInput.SOURCE_BA_SITA_ID || cleanInput.source_ba_sita_id || '').trim();
    const sourceBa =
      (sourceBaId ? baSitaList.find((b) => b.ba_sita_id === sourceBaId || b.doc_id === sourceBaId) : null) ||
      baSitaList[baSitaList.length - 1] ||
      null;

    const pihak = sourceBa
      ? sourceBa.pihak_sita
      : normalizePihak9Fields({
          nama: cleanInput.NAMA_PIHAK_SITA,
          nik: cleanInput.NIK_PIHAK_SITA,
          jenis_kelamin: cleanInput.JK_PIHAK_SITA,
          ttl: cleanInput.TTL_PIHAK_SITA,
          pekerjaan: cleanInput.PEKERJAAN_PIHAK_SITA,
          kewarganegaraan: cleanInput.KEWARGANEGARAAN_PIHAK_SITA,
          pendidikan: cleanInput.PENDIDIKAN_PIHAK_SITA,
          agama: cleanInput.AGAMA_PIHAK_SITA,
          alamat: cleanInput.ALAMAT_PIHAK_SITA
        });

    const bbStrings = sourceBa
      ? sourceBa.barang_bukti_sita
      : normalizeSitaEvidenceArray(cleanInput.BARANG_BUKTI_SITA ?? cleanInput.barang_bukti_sita ?? []);
    const bbLoop = bbStrings.length > 0
      ? bbStrings.map((u, idx) => ({ NO_BB: idx + 1, no_bb: idx + 1, URAIAN_BARANG: u, uraian_barang: u }))
      : (forFormUi ? [] : [{ NO_BB: 1, no_bb: 1, URAIAN_BARANG: '........................................', uraian_barang: '........................................' }]);

    const stpDateIso = toIsoDateString(cleanInput.TANGGAL_SURAT || activeRawDate || sourceBa?.tanggal_sita_iso) || '';
    const stpDateText = stpDateIso ? (formatTanggalIndonesia(stpDateIso) || '') : (effectiveTanggalSurat || sourceBa?.tanggal_sita_lengkap || '');

    return {
      NOMOR_SURAT: '',
      NO_SPRIN_SITA: noSprinSita,
      TGL_SPRIN_SITA: tglSprinSita,
      NAMA_TERLAPOR: resolveCaseTerlaporFallback(),
      WAKTU_KEJADIAN: waktuKejadianClean,
      TEMPAT_KEJADIAN: tempatKejadianClean,
      TEMPAT_SURAT: pickFirstClean(cleanInput.TEMPAT_SURAT, sourceBa?.tempat_surat, tempatSuratVal),
      TANGGAL_SURAT: stpDateText,
      TANGGAL_SITA_LENGKAP: sourceBa?.tanggal_sita_lengkap || stpDateText,
      LOKASI_SITA: sourceBa?.lokasi_sita || pickFirstClean(cleanInput.LOKASI_SITA),
      PERAN_PIHAK_SITA: sourceBa
        ? resolveActualPeranPihakSita(sourceBa, activeCase)
        : resolveActualPeranPihakSita(
            {
              peran_pihak_sita: cleanInput.PERAN_PIHAK_SITA || cleanInput.peran_pihak_sita || '',
              pihak_sita: pihak,
              pihak_sita_id: cleanInput.PIHAK_SITA_ID || cleanInput.ID_PIHAK_SITA || ''
            },
            activeCase
          ),
      NAMA_PIHAK_SITA: pihak.nama,
      NIK_PIHAK_SITA: pihak.nik,
      JK_PIHAK_SITA: pihak.jenis_kelamin,
      TTL_PIHAK_SITA: pihak.ttl,
      PEKERJAAN_PIHAK_SITA: pihak.pekerjaan,
      KEWARGANEGARAAN_PIHAK_SITA: pihak.kewarganegaraan,
      PENDIDIKAN_PIHAK_SITA: pihak.pendidikan,
      AGAMA_PIHAK_SITA: pihak.agama,
      ALAMAT_PIHAK_SITA: pihak.alamat,
      NAMA_SAKSI_1: sourceBa ? sourceBa.saksi_1.nama : String(cleanInput.NAMA_SAKSI_1 || '').trim(),
      PEKERJAAN_SAKSI_1: sourceBa ? sourceBa.saksi_1.pekerjaan : String(cleanInput.PEKERJAAN_SAKSI_1 || '').trim(),
      ALAMAT_SAKSI_1: sourceBa ? sourceBa.saksi_1.alamat : String(cleanInput.ALAMAT_SAKSI_1 || '').trim(),
      NAMA_SAKSI_2: sourceBa ? sourceBa.saksi_2.nama : String(cleanInput.NAMA_SAKSI_2 || '').trim(),
      PEKERJAAN_SAKSI_2: sourceBa ? sourceBa.saksi_2.pekerjaan : String(cleanInput.PEKERJAAN_SAKSI_2 || '').trim(),
      ALAMAT_SAKSI_2: sourceBa ? sourceBa.saksi_2.alamat : String(cleanInput.ALAMAT_SAKSI_2 || '').trim(),
      ...buildPenyidikOverrideFields(sourceBa?.penyidik_pelaksana || null),
      BARANG_BUKTI_SITA: bbLoop
    };
  }

  // =========================================================================
  // MODE 3: PERMOHONAN_PERSETUJUAN_SITA (S-17.3) — Bundel Multi-BA + Tenggat 5 Hari
  // =========================================================================
  const explicitSelectedIds = Array.isArray(cleanInput.SELECTED_BA_SITA_IDS)
    ? cleanInput.SELECTED_BA_SITA_IDS.map((x) => String(x || '').trim()).filter(Boolean)
    : (Array.isArray(cleanInput.selected_ba_sita_ids)
      ? cleanInput.selected_ba_sita_ids.map((x) => String(x || '').trim()).filter(Boolean)
      : null);

  const selectedBas = explicitSelectedIds !== null
    ? baSitaList.filter((ba) => explicitSelectedIds.includes(ba.ba_sita_id) || (ba.doc_id && explicitSelectedIds.includes(ba.doc_id)))
    : baSitaList;

  const gabunganLokasiSita = formatGabunganLokasiSita(selectedBas.map((ba) => ba.lokasi_sita));

  const daftarBaSita = selectedBas.map((ba, idx) => {
    const actualPeran = resolveActualPeranPihakSita(ba, activeCase);
    return {
      NO_URUT_BA: idx + 1,
      no_urut_ba: idx + 1,
      ba_sita_id: ba.ba_sita_id,
      PERAN_PIHAK_SITA: actualPeran,
      peran_pihak_sita: actualPeran,
      NAMA_PIHAK_SITA: ba.pihak_sita.nama,
      NIK_PIHAK_SITA: ba.pihak_sita.nik,
      JK_PIHAK_SITA: ba.pihak_sita.jenis_kelamin,
      TTL_PIHAK_SITA: ba.pihak_sita.ttl,
      PEKERJAAN_PIHAK_SITA: ba.pihak_sita.pekerjaan,
      KEWARGANEGARAAN_PIHAK_SITA: ba.pihak_sita.kewarganegaraan,
      PENDIDIKAN_PIHAK_SITA: ba.pihak_sita.pendidikan,
      AGAMA_PIHAK_SITA: ba.pihak_sita.agama,
      ALAMAT_PIHAK_SITA: ba.pihak_sita.alamat,
      TANGGAL_BA_SITA: ba.tanggal_sita_lengkap,
      tanggal_ba_sita: ba.tanggal_sita_lengkap,
      LOKASI_SITA: ba.lokasi_sita,
      BARANG_BUKTI_SITA: (ba.barang_bukti_sita.length > 0
        ? ba.barang_bukti_sita
        : ['........................................']
      ).map((uraian, bbIdx) => ({
        NO_BB: bbIdx + 1,
        no_bb: bbIdx + 1,
        URAIAN_BARANG: stripLeadingEvidenceNumber(uraian),
        uraian_barang: stripLeadingEvidenceNumber(uraian)
      }))
    };
  });

  const fallbackSaksiDasar = selectedBas[0]?.pihak_sita || {};
  const saksiDasar = normalizePihak9Fields(
    {
      nama: cleanInput.NAMA_SAKSI_DASAR || cleanInput.nama_saksi_dasar,
      nik: cleanInput.NIK_SAKSI_DASAR || cleanInput.nik_saksi_dasar,
      jenis_kelamin: cleanInput.JK_SAKSI_DASAR || cleanInput.jk_saksi_dasar,
      ttl: cleanInput.TTL_SAKSI_DASAR || cleanInput.ttl_saksi_dasar,
      pekerjaan: cleanInput.PEKERJAAN_SAKSI_DASAR || cleanInput.pekerjaan_saksi_dasar,
      kewarganegaraan: cleanInput.KEWARGANEGARAAN_SAKSI_DASAR || cleanInput.kewarganegaraan_saksi_dasar,
      pendidikan: cleanInput.PENDIDIKAN_SAKSI_DASAR || cleanInput.pendidikan_saksi_dasar,
      agama: cleanInput.AGAMA_SAKSI_DASAR || cleanInput.agama_saksi_dasar,
      alamat: cleanInput.ALAMAT_SAKSI_DASAR || cleanInput.alamat_saksi_dasar
    },
    fallbackSaksiDasar
  );

  const rawSuratDateForUpper = pickFirstClean(effectiveTanggalSurat, activeRawDate, cleanInput.TANGGAL_SURAT);
  const suratDateIsoForUpper = toIsoDateString(rawSuratDateForUpper);
  const suratDateFormatted = suratDateIsoForUpper
    ? (formatTanggalIndonesia(suratDateIsoForUpper) || rawSuratDateForUpper)
    : (rawSuratDateForUpper ? (formatTanggalIndonesia(rawSuratDateForUpper) || rawSuratDateForUpper) : '');
  const rawResumeDate = pickFirstClean(cleanInput.TANGGAL_RESUME, cleanInput.TANGGAL_RESUME_DATE, activeRawDate);
  const resumeDateIso = toIsoDateString(rawResumeDate);
  const tanggalResumeFormatted = resumeDateIso
    ? (formatTanggalIndonesia(resumeDateIso) || rawResumeDate)
    : (rawResumeDate ? (formatTanggalIndonesia(rawResumeDate) || rawResumeDate) : suratDateFormatted);

  const nomorSuratRawForHeader = pickFirstClean(
    effectiveNomorSurat,
    cleanInput.NOMOR_SURAT,
    cleanInput.NO_SURAT,
    cleanInput.DOC_NO
  );
  const nomorSuratHeader = formatNomorSuratHeader(nomorSuratRawForHeader);
  const tanggalSuratUpper = String(suratDateFormatted || '').toUpperCase();
  const tanggalSuratHeader = formatTanggalSuratHeader(suratDateFormatted) || tanggalSuratUpper;

  return {
    NO_SPRIN_SITA: noSprinSita,
    TGL_SPRIN_SITA: tglSprinSita,
    ...(noSprinSidik ? { NO_SPRIN_SIDIK: noSprinSidik } : {}),
    ...(tglSprinSidik ? { TGL_SPRIN_SIDIK: tglSprinSidik } : {}),
    ...(noSpdp ? { NO_SPDP: noSpdp } : {}),
    ...(tglSpdp ? { TGL_SPDP: tglSpdp } : {}),
    WAKTU_KEJADIAN: waktuKejadianClean,
    TEMPAT_KEJADIAN: tempatKejadianClean,
    TEMPAT_SURAT: tempatSuratVal,
    TUJUAN_SURAT: pickFirstClean(cleanInput.TUJUAN_SURAT, 'KETUA PENGADILAN NEGERI KOLAKA'),
    ALAMAT_TUJUAN: pickFirstClean(cleanInput.ALAMAT_TUJUAN, 'Kolaka'),
    NOMOR_SURAT_HEADER: nomorSuratHeader,
    TANGGAL_SURAT_HEADER: tanggalSuratHeader,
    TANGGAL_SURAT_UPPER: tanggalSuratUpper,
    TANGGAL_RESUME: tanggalResumeFormatted,
    GABUNGAN_LOKASI_SITA: gabunganLokasiSita,
    NAMA_SAKSI_DASAR: saksiDasar.nama,
    NIK_SAKSI_DASAR: saksiDasar.nik,
    JK_SAKSI_DASAR: saksiDasar.jenis_kelamin,
    TTL_SAKSI_DASAR: saksiDasar.ttl,
    PEKERJAAN_SAKSI_DASAR: saksiDasar.pekerjaan,
    KEWARGANEGARAAN_SAKSI_DASAR: saksiDasar.kewarganegaraan,
    PENDIDIKAN_SAKSI_DASAR: saksiDasar.pendidikan,
    AGAMA_SAKSI_DASAR: saksiDasar.agama,
    ALAMAT_SAKSI_DASAR: saksiDasar.alamat,
    ...buildPenyidikOverrideFields(selectedBas[0]?.penyidik_pelaksana || null),
    DAFTAR_BA_SITA: daftarBaSita
  };
}

// ============================================================================
// SATU RESOLVER KANONIK S.TAP.TSK PER TERSANGKA (MULTI-TERSANGKA & INDIVIDUAL)
// ============================================================================

export { TAP_TSK_ROOT_ALIAS_KEYS, applyTapTskAliasKeys };

/**
 * Mengenali seluruh kode, alias, dan judul arsip S.Tap.Tsk (S-4):
 * TAP_TSK, S_TAP_TSK, SP_TAP_TSK, STAP_TSK, SURAT_KETETAPAN_PENETAPAN_TERSANGKA,
 * PENETAPAN_TERSANGKA, S-4, serta fallback judul "Penetapan Tersangka".
 */
export function isTapTskDocument(doc = {}) {
  return isTapTskArchiveDoc(doc);
}

/**
 * Daftar kode kanonik dokumen Mindik yang membutuhkan rujukan S.Tap.Tsk
 * (Kategori A multi-tersangka & Kategori B individual per-tersangka).
 */
export const TAP_TSK_CATEGORY_A_CODES = new Set([
  'SPDP_TSK',
  'PENGIRIMAN_KEMBALI_SPDP_P20',
  'SPDP_LANJUTAN_TSK',
  'SPDP_KORWAS_PPNS_TSK_ORANG',
  'MINTA_PANJANG_HAN_40_KN',
  'MINTA_PANJANG_HAN_30_KPN1',
  'MINTA_PANJANG_HAN_30_KPN2',
  'PENGANTAR_BP_KEMBALI_P19',
  'PENGANTAR_BP_TAHAP1',
  'PENGANTAR_TAHAP2',
  'SPRIN_PENGHENTIAN_PENYIDIKAN',
  'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
  'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU',
  'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
  'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
  'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
  'SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU',
  'PEMBERITAHUAN_SP3_KE_KN',
  'PERMOHONAN_TAP_HENTI_SIDIK_RJ'
]);

export const TAP_TSK_CATEGORY_B_CODES = new Set([
  'SPRIN_BAWA_TSK_DAN_BA',
  'SPRIN_BAWA_LEWAT_KAP',
  'PEMBERITAHUAN_TAP_TSK',
  'PEMBERITAHUAN_TAP_TSK_JPU',
  'SPRIN_KAP_DAN_BA',
  'SPGAS_KAP',
  'SPRIN_LEPAS_KAP_DAN_BA',
  'SPRIN_HAN_DAN_BA',
  'SPRIN_PANJANG_HAN_40_KN_DAN_BA',
  'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA',
  'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA',
  'SPRIN_KELUAR_HAN',
  'SPGL_TSK_1',
  'SPGL_TSK_2',
  'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
  'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
  'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
  'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
  'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  'DAFTAR_PENCARIAN_ORANG_DPO',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA'
]);

/**
 * Mengecek apakah sebuah template membutuhkan rujukan S.Tap.Tsk (untuk ringkasan UI & sinkronisasi).
 */
export function isTapTskReferencingTemplate(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);
  if (
    canon === 'TAP_TSK' ||
    canon === 'SPDP_KORPORASI' ||
    canon === 'SPDP_LANJUTAN_KORPORASI' ||
    rawUpper === 'SPDP_KORWAS_PPNS_TSK_KORPORASI' ||
    canon === 'SPDP_TANPA_TERSANGKA' ||
    rawUpper === 'SPDP_KORWAS_PPNS_TANPA_TSK' ||
    canon === 'SPDP_TERLAPOR'
  ) {
    return false;
  }
  return (
    TAP_TSK_CATEGORY_A_CODES.has(rawUpper) ||
    TAP_TSK_CATEGORY_A_CODES.has(canon) ||
    TAP_TSK_CATEGORY_B_CODES.has(rawUpper) ||
    TAP_TSK_CATEGORY_B_CODES.has(canon)
  );
}

/**
 * Resolver kanonik tunggal Nomor & Tanggal S.Tap.Tsk untuk 1 tersangka target:
 * - Prioritas 1: Arsip S.Tap.Tsk yang cocok ketat via ID (`canonicalizeSuspectId`)
 * - Prioritas 2: Kecocokan `nik` eksak
 * - Prioritas 3: Kecocokan nama ternormalisasi (+ nama dasar sebelum Alias/Bin jika unik)
 * - Prioritas 4: Fallback properti `tap_tsk_no`/`tap_tsk_tgl`/`nomor_sp_tap` pada objek tersangka di
 *   `suspect`/`activeCase`, atau `formValues` (saat edit manual / 1 tersangka), atau arsip S.Tap.Tsk
 *   tunggal level perkara HANYA jika perkara memiliki tepat 1 tersangka dan arsip lama tanpa ID/nama target.
 */
export function resolveSuspectTapTskInfo(
  suspect = null,
  caseDocuments = [],
  activeCase = null,
  formValues = {},
  options = {}
) {
  const suspectObj = typeof suspect === 'string' ? { nama: suspect } : (suspect && typeof suspect === 'object' ? suspect : null);
  const suspectId = String(suspectObj?.id || suspectObj?.suspect_id || '').trim();
  const suspectName = String(suspectObj?.nama || suspectObj?.nama_lengkap || suspectObj?.name || '').trim();

  const empty = {
    found: false,
    source: 'none',
    docNo: '',
    rawDate: '',
    formattedDate: '',
    doc: null,
    duplicateTapConflict: false,
    duplicateTapDocs: [],
    duplicateTapMessage: '',
    suspectId,
    suspectName
  };
  if (!suspectObj || (!suspectId && !suspectName)) return empty;

  const pickValidNo = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null) {
        const s = String(v).trim();
        if (s && isValidOfficialDocNumber(s)) return s;
      }
    }
    return '';
  };
  const pickCleanDate = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null) {
        const s = String(v).trim();
        if (s && s !== '-' && s !== 'null' && s !== 'undefined' && !/^\.{3,}$|^\u2026+$/.test(s)) {
          return s;
        }
      }
    }
    return '';
  };

  const allCaseSuspects = Array.isArray(options?.allCaseSuspects)
    ? options.allCaseSuspects
    : hydrateCaseTersangkaList(activeCase || {}, []);
  const scopedDocs = filterArchivedDocsForCase(caseDocuments, activeCase);
  const allowLatestOnDuplicate = Boolean(options?.allowLatestOnDuplicate);

  // Prioritas 1, 2, 3: Pencocokan arsip S.Tap.Tsk melalui inspectSuspectActiveTapDocs
  const inspection = inspectSuspectActiveTapDocs(scopedDocs, suspectObj, activeCase, { allCaseSuspects });
  if (inspection.duplicateTapConflict) {
    if (allowLatestOnDuplicate && inspection.activeTapDocs.length > 0) {
      const latest = inspection.activeTapDocs[inspection.activeTapDocs.length - 1];
      return {
        found: true,
        source: 'archive',
        docNo: latest.docNo,
        rawDate: latest.rawDocDate,
        formattedDate: latest.formattedDocDate || (latest.rawDocDate ? formatTanggalIndonesia(latest.rawDocDate) : ''),
        doc: latest.doc,
        duplicateTapConflict: true,
        duplicateTapDocs: inspection.duplicates,
        duplicateTapMessage: inspection.duplicateConflictMessage,
        suspectId,
        suspectName
      };
    }
    return {
      ...empty,
      source: 'duplicate_conflict',
      duplicateTapConflict: true,
      duplicateTapDocs: inspection.duplicates,
      duplicateTapMessage: inspection.duplicateConflictMessage
    };
  }

  if (inspection.existingTap) {
    const t = inspection.existingTap;
    return {
      found: true,
      source: 'archive',
      docNo: t.docNo,
      rawDate: t.rawDocDate,
      formattedDate: t.formattedDocDate || (t.rawDocDate ? formatTanggalIndonesia(t.rawDocDate) : ''),
      doc: t.doc,
      duplicateTapConflict: false,
      duplicateTapDocs: [],
      duplicateTapMessage: '',
      suspectId,
      suspectName
    };
  }

  // Prioritas 4a: Properti pada objek tersangka sendiri atau salinannya di activeCase
  const normSelfName = normalizeSuspectNameForMatch(suspectName);
  const selfCanonId = canonicalizeSuspectId(suspectId);
  const selfNik = String(suspectObj.nik || suspectObj.no_identitas || '').trim().toLowerCase();
  const caseCopy = allCaseSuspects.find((c) => {
    if (!c || typeof c !== 'object') return false;
    const cCanon = canonicalizeSuspectId(c.id);
    if (selfCanonId && cCanon && selfCanonId === cCanon) return true;
    const cNik = String(c.nik || c.no_identitas || '').trim().toLowerCase();
    if (selfNik && selfNik !== '-' && cNik && cNik === selfNik) return true;
    return Boolean(normSelfName && normalizeSuspectNameForMatch(c.nama || c.nama_lengkap || c.name) === normSelfName);
  }) || null;

  const propNo = pickValidNo(
    suspectObj.tap_tsk_no,
    suspectObj.nomor_sp_tap,
    suspectObj.no_sp_tap_tsk,
    suspectObj.no_tap_tsk,
    suspectObj.no_stap_tsk,
    suspectObj.no_sp_tap,
    caseCopy?.tap_tsk_no,
    caseCopy?.nomor_sp_tap,
    caseCopy?.no_sp_tap_tsk,
    caseCopy?.no_tap_tsk,
    caseCopy?.no_stap_tsk
  );
  const propDate = pickCleanDate(
    suspectObj.tap_tsk_tgl,
    suspectObj.tanggal_sp_tap,
    suspectObj.tgl_sp_tap_tsk,
    suspectObj.tgl_tap_tsk,
    suspectObj.tgl_stap_tsk,
    suspectObj.tgl_sp_tap,
    caseCopy?.tap_tsk_tgl,
    caseCopy?.tanggal_sp_tap,
    caseCopy?.tgl_sp_tap_tsk,
    caseCopy?.tgl_tap_tsk,
    caseCopy?.tgl_stap_tsk
  );
  if (propNo) {
    return {
      found: true,
      source: 'suspect_prop',
      docNo: propNo,
      rawDate: propDate,
      formattedDate: propDate ? formatTanggalIndonesia(propDate) : '',
      doc: null,
      duplicateTapConflict: false,
      duplicateTapDocs: [],
      duplicateTapMessage: '',
      suspectId,
      suspectName
    };
  }

  // Prioritas 4b: Fallback arsip S.Tap.Tsk tunggal level perkara HANYA jika perkara memiliki tepat 1 tersangka
  // dan arsip lama tersebut tidak menyimpan ID/nama target milik orang lain.
  const effectiveCaseSuspectCount = Math.max(allCaseSuspects.length, 1);
  if (effectiveCaseSuspectCount === 1) {
    const tapDocs = scopedDocs
      .filter((d) => isTapTskArchiveDoc(d))
      .map((d) => {
        const ext = extractArchivedDocNumberAndDate(d);
        const target = extractDocTargetSuspectInfo(ext.metaObj || {}, d);
        return { doc: d, ext, target };
      })
      .filter((entry) => isValidOfficialDocNumber(entry.ext.docNo));

    if (tapDocs.length === 1) {
      const lone = tapDocs[0];
      const hasNoTargetIdentity =
        lone.target.explicitIds.length === 0 &&
        lone.target.explicitNames.length === 0 &&
        lone.target.legacyNames.length === 0 &&
        lone.target.niks.length === 0;
      if (hasNoTargetIdentity) {
        return {
          found: true,
          source: 'single_case_legacy',
          docNo: lone.ext.docNo,
          rawDate: lone.ext.rawDocDate,
          formattedDate: lone.ext.formattedDocDate || (lone.ext.rawDocDate ? formatTanggalIndonesia(lone.ext.rawDocDate) : ''),
          doc: lone.doc,
          duplicateTapConflict: false,
          duplicateTapDocs: [],
          duplicateTapMessage: '',
          suspectId,
          suspectName
        };
      }
    }
  }

  // Prioritas 4c: Fallback input manual formValues (jika diizinkan dan bukan milik tersangka lain)
  const fv = formValues && typeof formValues === 'object' ? formValues : {};
  const allowFormFallback = options?.allowFormFallback !== false && effectiveCaseSuspectCount === 1;
  if (allowFormFallback) {
    const formNo = pickValidNo(
      fv.NO_SP_TAP_TSK,
      fv.no_sp_tap_tsk,
      fv.NO_TAP_TSK,
      fv.no_tap_tsk,
      fv.NOMOR_TAP_TSK,
      fv.nomor_tap_tsk,
      fv.NO_STAP_TSK,
      fv.no_stap_tsk,
      fv.NOMOR_STAP_TSK,
      fv.nomor_stap_tsk,
      fv.NOMOR_SP_TAP_TSK,
      fv.nomor_sp_tap_tsk,
      fv.NOMOR_SP_TAP,
      fv.nomor_sp_tap
    );
    const formDate = pickCleanDate(
      fv.TGL_SP_TAP_TSK,
      fv.tgl_sp_tap_tsk,
      fv.TANGGAL_SP_TAP_TSK,
      fv.tanggal_sp_tap_tsk,
      fv.TGL_TAP_TSK,
      fv.tgl_tap_tsk,
      fv.TANGGAL_TAP_TSK,
      fv.tanggal_tap_tsk,
      fv.TGL_STAP_TSK,
      fv.tgl_stap_tsk,
      fv.TANGGAL_STAP_TSK,
      fv.tanggal_stap_tsk,
      fv.TANGGAL_SP_TAP,
      fv.tanggal_sp_tap
    );
    if (formNo) {
      return {
        found: true,
        source: 'form_values',
        docNo: formNo,
        rawDate: formDate,
        formattedDate: formDate ? formatTanggalIndonesia(formDate) : '',
        doc: null,
        duplicateTapConflict: false,
        duplicateTapDocs: [],
        duplicateTapMessage: '',
        suspectId,
        suspectName
      };
    }
  }

  return empty;
}

/**
 * Membangun peta kanonik S.Tap.Tsk untuk seluruh tersangka dalam 1 perkara
 * tanpa pernah saling menukar nomor antar tersangka.
 */
export function buildCaseTapTskMap(
  suspects = [],
  caseDocuments = [],
  activeCase = null,
  formValues = {},
  options = {}
) {
  const validSuspects = (Array.isArray(suspects) ? suspects : []).filter(
    (s) => s && typeof s === 'object' && String(s.nama || s.nama_lengkap || s.name || '').trim()
  );
  const byId = new Map();
  const byCanonId = new Map();
  const byNik = new Map();
  const byName = new Map();
  const list = [];

  validSuspects.forEach((s, idx) => {
    const info = resolveSuspectTapTskInfo(s, caseDocuments, activeCase, formValues, {
      ...options,
      allCaseSuspects: validSuspects,
      allowFormFallback: validSuspects.length === 1 && options?.allowFormFallback !== false
    });
    const entry = {
      index: idx,
      suspect: s,
      ...info
    };
    list.push(entry);
    if (info.suspectId) byId.set(info.suspectId, entry);
    const canonId = canonicalizeSuspectId(info.suspectId);
    if (canonId) byCanonId.set(canonId, entry);
    const nikClean = String(s.nik || s.no_identitas || '').trim().toLowerCase();
    if (nikClean && nikClean !== '-') byNik.set(nikClean, entry);
    const normNm = normalizeSuspectNameForMatch(info.suspectName);
    if (normNm) byName.set(normNm, entry);
  });

  const resolvedEntries = list.filter((e) => e.found && e.docNo && !e.duplicateTapConflict);
  const missingEntries = list.filter((e) => !e.found && !e.duplicateTapConflict);
  const conflictEntries = list.filter((e) => e.duplicateTapConflict);
  const rujukanLines = resolvedEntries.map(
    (e) => `Surat Ketetapan Penetapan Tersangka Nomor: ${e.docNo}${e.formattedDate ? `, tanggal ${e.formattedDate}` : ''}, atas nama tersangka ${e.suspectName}`
  );

  return {
    list,
    byId,
    byCanonId,
    byNik,
    byName,
    rujukanLines,
    summaryText: rujukanLines.join('\n'),
    resolvedCount: resolvedEntries.length,
    missingCount: missingEntries.length,
    conflictCount: conflictEntries.length,
    allResolved: validSuspects.length > 0 && missingEntries.length === 0 && conflictEntries.length === 0
  };
}
