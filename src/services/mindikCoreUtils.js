import { toCanonicalMindikCode, isValidOfficialDocNumber, isDocumentLinkedToCase } from '../constants/mindikChainRegistry.js';

/**
 * Hitung umur otomatis dari tanggal lahir (ISO YYYY-MM-DD atau teks tanggal).
 */
export function calculateAgeFromDob(dobStr) {
  if (!dobStr) return '';
  let birthYear = null;
  let birthMonth = 0;
  let birthDay = 1;

  const str = String(dobStr).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    birthYear = parseInt(isoMatch[1], 10);
    birthMonth = parseInt(isoMatch[2], 10) - 1;
    birthDay = parseInt(isoMatch[3], 10);
  } else {
    const yearMatch = str.match(/\b(19\d{2}|20\d{2})\b/);
    if (yearMatch) {
      birthYear = parseInt(yearMatch[1], 10);
    }
  }

  if (!birthYear || isNaN(birthYear)) return '';
  const now = new Date();
  let age = now.getFullYear() - birthYear;
  if (isoMatch) {
    const mDiff = now.getMonth() - birthMonth;
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < birthDay)) {
      age--;
    }
  }
  return age >= 0 && age < 130 ? String(age) : '';
}

/**
 * Format biodata subjek hukum (Pelapor, Saksi, Terlapor, Tersangka) menjadi blok teks KUHAP lengkap.
 */
export function formatSubjectBiodataBlock(subject = {}) {
  if (!subject || !subject.nama) return '';
  const namaStr = subject.alias ? `${subject.nama} Als. ${subject.alias}` : subject.nama;
  const rawDob = subject.tanggal_lahir || subject.tgl_lahir || '';
  const formattedDob = rawDob ? formatTanggalIndonesia(rawDob) : '';
  const ttlStr = (subject.tempat_lahir && formattedDob)
    ? `${subject.tempat_lahir}, ${formattedDob}`
    : (subject.ttl || subject.tempat_lahir || formattedDob || '-');
  const rawUmur = subject.umur || calculateAgeFromDob(rawDob) || '';
  const umurStr = rawUmur ? (String(rawUmur).toLowerCase().includes('tahun') ? String(rawUmur) : `${rawUmur} Tahun`) : '-';
  const jkStr = subject.jenis_kelamin || subject.jk || 'Laki-laki';
  const wargaStr = subject.kewarganegaraan || 'Indonesia';
  const agamaStr = subject.agama || '-';
  const kerjaStr = subject.pekerjaan || '-';
  const didikStr = subject.pendidikan || '-';
  const nikStr = subject.nik || '-';
  const alamatStr = subject.alamat || '-';
  const hpStr = subject.no_hp || subject.kontak || subject.phone || '';

  const lines = [
    `Nama             : ${namaStr}`,
    `NIK              : ${nikStr}`,
    `Tempat/Tgl Lahir : ${ttlStr}`,
    `Umur             : ${umurStr}`,
    `Jenis Kelamin    : ${jkStr}`,
    `Kewarganegaraan  : ${wargaStr}`,
    `Agama            : ${agamaStr}`,
    `Pekerjaan        : ${kerjaStr}`,
    `Pendidikan       : ${didikStr}`,
    `Alamat           : ${alamatStr}`
  ];
  if (hpStr) {
    lines.push(`No. HP / Kontak  : ${hpStr}`);
  }
  return lines.join('\n');
}

/**
 * Normalisasi 1 objek Subjek Hukum sesuai 13 field standar KUHAP.
 */
export function normalizeSubjectRecord(s = {}, idx = 0, roleLabel = 'Subjek') {
  if (!s) return null;
  const nama = (s.nama || s.name || '').trim();
  const alias = (s.alias || '').trim();
  const nik = (s.nik || s.no_identitas || s.nomor_identitas || s.no_ktp || s.nomor_ktp || s.identitas || '').trim();
  let tempat_lahir = (s.tempat_lahir || '').trim();
  let tanggal_lahir = (s.tanggal_lahir || s.tgl_lahir || '').trim();

  if (!tempat_lahir && !tanggal_lahir && (s.ttl || s.tempat_tanggal_lahir || s.tempat_tgl_lahir)) {
    const rawTtlSrc = String(s.ttl || s.tempat_tanggal_lahir || s.tempat_tgl_lahir);
    const parts = rawTtlSrc.split(',');
    if (parts.length >= 2) {
      tempat_lahir = parts[0].trim();
      tanggal_lahir = parts.slice(1).join(',').trim();
    } else {
      tempat_lahir = rawTtlSrc.trim();
    }
  }

  const formattedDob = tanggal_lahir ? formatTanggalIndonesia(tanggal_lahir) : '';
  const ttl = (tempat_lahir && formattedDob)
    ? `${tempat_lahir}, ${formattedDob}`
    : (s.ttl || s.tempat_tanggal_lahir || s.tempat_tgl_lahir || tempat_lahir || formattedDob || '');
  const autoAge = calculateAgeFromDob(tanggal_lahir);
  const rawUmur = s.umur || s.usia || autoAge || '';
  const umurClean = String(rawUmur).replace(/\s*tahun\s*/i, '').trim();
  const umurFormatted = umurClean ? `${umurClean} Tahun` : '';
  const jenis_kelamin = s.jenis_kelamin || s.jk || s.kelamin || 'Laki-laki';
  const kewarganegaraan = s.kewarganegaraan || s.warga_negara || s.wn || 'Indonesia';
  const agama = s.agama || 'Islam';
  const pekerjaan = s.pekerjaan || s.kerja || '';
  const pendidikan = s.pendidikan || s.pendidikan_terakhir || '';
  const status_pernikahan = (s.status_pernikahan || s.status_kawin || s.status_nikah || s.marital_status || s.perkawinan || '').trim();
  const alamat = (s.alamat || s.tempat_tinggal || s.kediaman || s.alamat_tinggal || s.domisili || '').trim();
  const no_hp = s.no_hp || s.kontak || s.phone || '';
  const nomor_sp_tap = s.nomor_sp_tap || s.no_sp_tap_tsk || s.no_sp_tap || s.tap_tsk_no || s.no_tap_tsk || s.no_stap_tsk || '';
  const tanggal_sp_tap = s.tanggal_sp_tap || s.tgl_sp_tap_tsk || s.tgl_sp_tap || s.tap_tsk_tgl || s.tgl_tap_tsk || s.tgl_stap_tsk || '';

  const normalized = {
    ...s,
    no: idx + 1,
    id: s.id || `${roleLabel.toLowerCase()}_${idx + 1}`,
    nama,
    alias,
    nama_lengkap: alias ? `${nama} Als. ${alias}` : nama,
    nik,
    no_identitas: nik,
    nomor_identitas: nik,
    tempat_lahir,
    tanggal_lahir,
    tgl_lahir: formattedDob || tanggal_lahir,
    ttl,
    tempat_tanggal_lahir: ttl,
    tempat_tgl_lahir: ttl,
    umur: umurFormatted || umurClean,
    usia: umurFormatted || umurClean,
    umur_angka: umurClean,
    jenis_kelamin,
    jk: jenis_kelamin,
    kelamin: jenis_kelamin,
    kewarganegaraan,
    warga_negara: kewarganegaraan,
    wn: kewarganegaraan,
    agama,
    pekerjaan,
    kerja: pekerjaan,
    pendidikan,
    pendidikan_terakhir: pendidikan,
    status_pernikahan,
    status_kawin: status_pernikahan,
    status_nikah: status_pernikahan,
    perkawinan: status_pernikahan,
    alamat,
    tempat_tinggal: alamat,
    kediaman: alamat,
    alamat_tinggal: alamat,
    domisili: alamat,
    no_hp,
    kontak: no_hp,
    nomor_sp_tap,
    tanggal_sp_tap: tanggal_sp_tap ? formatTanggalIndonesia(tanggal_sp_tap) : '',
    role_category: s.role_category || roleLabel
  };
  normalized.biodata_lengkap = formatSubjectBiodataBlock(normalized);
  return normalized;
}

export function enrichSubjectWithPool(subj = {}, pool = []) {
  if (!subj || typeof subj !== 'object') return subj;
  const sId = subj.id ? String(subj.id).trim() : '';
  const sNik = String(subj.nik || subj.no_identitas || '').trim().toLowerCase();
  const sName = String(subj.nama || subj.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const matched = (Array.isArray(pool) ? pool : []).find((cand) => {
    if (!cand || typeof cand !== 'object') return false;
    if (sId && cand.id && String(cand.id).trim() === sId) return true;
    const cNik = String(cand.nik || cand.no_identitas || '').trim().toLowerCase();
    if (sNik && sNik !== '-' && cNik && cNik === sNik) return true;
    const cName = String(cand.nama || cand.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return Boolean(sName && sName !== '-' && cName && cName === sName);
  });
  if (!matched) return subj;

  const merged = { ...matched };
  Object.keys(subj).forEach((k) => {
    const v = subj[k];
    if (v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim() !== '-') {
      merged[k] = v;
    }
  });
  return merged;
}

/**
 * Prefix ID permanen untuk entitas Tersangka agar unik dan tidak pernah bergantung
 * pada urutan indeks array (0, 1, tsk-1, dsb.).
 */
export const SUSPECT_ID_PREFIX = 'suspect-v1-';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POSITIONAL_SUBJECT_ID_REGEX = /^(?:\d+|(?:subjek|terlapor|tersangka|saksi|pelapor|korban|tsk|ter|sub|vic)[-_]\d+)$/i;

function generateUuidV4Fallback() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : ((r & 0x3) | 0x8);
    return v.toString(16);
  });
}

export function isUuidString(val) {
  return UUID_REGEX.test(String(val || '').trim());
}

export function isPositionalSubjectId(val) {
  const s = String(val || '').trim();
  if (!s || s === 'null' || s === 'undefined') return true;
  return POSITIONAL_SUBJECT_ID_REGEX.test(s);
}

/**
 * Menghasilkan ID permanen unik per tersangka berformat `suspect-v1-<uuid>`.
 */
export function createSuspectId() {
  return `${SUSPECT_ID_PREFIX}${generateUuidV4Fallback()}`;
}

/**
 * Mempertahankan ID tersangka eksisting yang sudah valid & non-posisional,
 * atau membuat ID permanen baru (`suspect-v1-<uuid>`) jika kosong/posisional.
 */
export function ensurePermanentSuspectId(existingId) {
  const clean = String(existingId || '').trim();
  if (clean && !isPositionalSubjectId(clean)) {
    return clean;
  }
  return createSuspectId();
}

/**
 * Mengekstrak UUID murni dari ID tersangka (`suspect-v1-<uuid>` atau `<uuid>`)
 * agar aman disimpan pada kolom `public.case_suspects.id` bertipe UUID.
 */
export function extractRawUuidFromSuspectId(id) {
  const clean = String(id || '').trim();
  if (!clean) return null;
  if (UUID_REGEX.test(clean)) return clean.toLowerCase();
  if (clean.toLowerCase().startsWith(SUSPECT_ID_PREFIX)) {
    const raw = clean.slice(SUSPECT_ID_PREFIX.length).trim();
    if (UUID_REGEX.test(raw)) return raw.toLowerCase();
  }
  return null;
}

/**
 * Kanonikalisasi ID tersangka untuk perbandingan Prioritas 1 (ID eksak):
 * menyamakan `suspect-v1-<uuid>` dengan `<uuid>` yang sama persis,
 * sementara ID tersangka berbeda tidak pernah cocok satu sama lain.
 */
export function canonicalizeSuspectId(id) {
  const clean = String(id || '').trim();
  if (!clean || clean === 'null' || clean === 'undefined') return '';
  const rawUuid = extractRawUuidFromSuspectId(clean);
  if (rawUuid) return rawUuid;
  return clean;
}

/**
 * Mengecek apakah perkara sudah memiliki array terlapor_list eksplisit
 * (termasuk array kosong `[]` setelah seluruh terlapor dihapus/dialihkan).
 */
export function hasExplicitTerlaporArray(caseObj = {}) {
  if (!caseObj || typeof caseObj !== 'object') return false;
  const refs = caseObj.references && typeof caseObj.references === 'object' ? caseObj.references : {};
  return Array.isArray(refs.terlapor_list) || Array.isArray(caseObj.terlapor_list);
}

/**
 * Memuat daftar Terlapor perkara secara konsisten tanpa membangkitkan kembali
 * terlapor yang telah dihapus atau dialihkan dari kolom scalar lama.
 */
export function hydrateCaseTerlaporList(caseObj = {}, dbSuspects = []) {
  if (!caseObj || typeof caseObj !== 'object') return [];
  const refs = caseObj.references && typeof caseObj.references === 'object' ? caseObj.references : {};

  // Jika references.terlapor_list (otoritatif) atau caseObj.terlapor_list berupa array eksplisit
  // (termasuk []), JANGAN PERNAH menghidupkan kembali dari nama_terlapor/terlapor_name/person/case_suspects.
  if (Array.isArray(refs.terlapor_list)) {
    return refs.terlapor_list.filter((t) => t && typeof t === 'object' && String(t.nama || t.name || '').trim());
  }
  if (Array.isArray(caseObj.terlapor_list)) {
    return caseObj.terlapor_list.filter((t) => t && typeof t === 'object' && String(t.nama || t.name || '').trim());
  }

  // Kompatibilitas perkara lama yang belum pernah memiliki terlapor_list eksplisit
  const safeDb = Array.isArray(dbSuspects) ? dbSuspects : [];
  const dbTerlapor = safeDb.filter((s) => s && s.status === 'terlapor' && String(s.nama || s.name || '').trim());
  if (dbTerlapor.length > 0) return dbTerlapor;

  const hasExplicitTersangka =
    (Array.isArray(refs.tersangka_list) && refs.tersangka_list.length > 0) ||
    (Array.isArray(caseObj.tersangka_list) && caseObj.tersangka_list.length > 0) ||
    safeDb.some((s) => s && (s.status === 'tersangka' || !s.status) && String(s.nama || s.name || '').trim());
  if (hasExplicitTersangka) return [];

  const legacyName = String(
    caseObj.nama_terlapor || caseObj.terlapor_name || caseObj.reported_name || caseObj.terlapor || ''
  ).trim();
  if (
    legacyName &&
    legacyName !== '-' &&
    legacyName.toLowerCase() !== 'dalam penyelidikan'
  ) {
    return [{
      id: `ter-${Date.now()}-1`,
      nama: legacyName,
      alamat: caseObj.locus || '',
      status: 'terlapor'
    }];
  }
  if (
    caseObj.person &&
    typeof caseObj.person === 'object' &&
    String(caseObj.person.nama || '').trim() &&
    String(caseObj.person.nama).trim().toLowerCase() !== 'dalam penyelidikan' &&
    caseObj.person.status !== 'saksi' &&
    caseObj.person.status !== 'pelapor'
  ) {
    return [{ ...caseObj.person, status: 'terlapor' }];
  }
  return [];
}

/**
 * Memuat daftar Tersangka perkara secara konsisten dengan mempertahankan ID permanen
 * dan mencegah duplikasi antar sumber `references.tersangka_list`, `tersangka_list`, dan `case_suspects`.
 */
export function hydrateCaseTersangkaList(caseObj = {}, dbSuspects = []) {
  if (!caseObj || typeof caseObj !== 'object') return [];
  const refs = caseObj.references && typeof caseObj.references === 'object' ? caseObj.references : {};
  const primaryList = Array.isArray(refs.tersangka_list)
    ? refs.tersangka_list
    : (Array.isArray(caseObj.tersangka_list) ? caseObj.tersangka_list : null);

  const safeDb = Array.isArray(dbSuspects)
    ? dbSuspects.filter((s) => s && (s.status === 'tersangka' || !s.status) && String(s.nama || s.name || '').trim())
    : [];

  const merged = [];
  const seenIds = new Set();
  const seenNiks = new Set();
  const seenNames = new Set();

  const normN = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normNik = (v) => {
    const s = String(v || '').trim();
    return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s.toLowerCase();
  };

  const pushEntry = (raw) => {
    if (!raw || typeof raw !== 'object') return;
    const nama = String(raw.nama || raw.name || '').trim();
    if (!nama || nama === '-') return;
    const permId = ensurePermanentSuspectId(raw.id);
    const canonId = canonicalizeSuspectId(permId);
    const nikKey = normNik(raw.nik || raw.no_identitas);
    const nameKey = normN(nama);
    if (
      (canonId && seenIds.has(canonId)) ||
      (nikKey && seenNiks.has(nikKey)) ||
      (nameKey && seenNames.has(nameKey))
    ) {
      return;
    }
    if (canonId) seenIds.add(canonId);
    if (nikKey) seenNiks.add(nikKey);
    if (nameKey) seenNames.add(nameKey);
    merged.push({
      ...raw,
      id: permId,
      nama,
      status: 'tersangka'
    });
  };

  if (Array.isArray(primaryList)) {
    primaryList.forEach(pushEntry);
    // Hanya tambahkan dari dbSuspects bila primaryList memang tidak punya array eksplisit
    if (primaryList.length === 0 && !Array.isArray(refs.tersangka_list) && safeDb.length > 0) {
      safeDb.forEach(pushEntry);
    }
  } else {
    safeDb.forEach(pushEntry);
  }

  return merged;
}

/**
 * Mengalihkan 1 entri Terlapor secara penuh ke Daftar Tersangka:
 * - Menyalin seluruh biodata (termasuk is_lansia & is_disabilitas)
 * - Memberikan ID permanen unik `suspect-v1-<uuid>`
 * - Menetapkan status awal menunggu `S.Tap.Tsk` (tanpa nomor TAP)
 * - Menghapus Terlapor tersebut 100% dari `terlaporList` (0 salinan tersisa)
 */
export function transferTerlaporToTersangkaState(terlaporList = [], tersangkaList = [], targetItemOrIndex) {
  const safeTerlapor = Array.isArray(terlaporList) ? [...terlaporList] : [];
  const safeTersangka = Array.isArray(tersangkaList) ? [...tersangkaList] : [];

  let targetIdx = -1;
  if (typeof targetItemOrIndex === 'number') {
    targetIdx = targetItemOrIndex;
  } else if (targetItemOrIndex && typeof targetItemOrIndex === 'object') {
    targetIdx = safeTerlapor.findIndex((item) =>
      item === targetItemOrIndex ||
      (item?.id && targetItemOrIndex.id && String(item.id) === String(targetItemOrIndex.id)) ||
      (item?.nama && targetItemOrIndex.nama && String(item.nama).trim().toLowerCase() === String(targetItemOrIndex.nama).trim().toLowerCase())
    );
  }

  const sourceItem = targetIdx >= 0 ? safeTerlapor[targetIdx] : (typeof targetItemOrIndex === 'object' ? targetItemOrIndex : null);
  const sourceName = String(sourceItem?.nama || sourceItem?.name || '').trim();
  if (!sourceItem || !sourceName) {
    return {
      ok: false,
      error: 'Mohon isi Nama Lengkap Terlapor terlebih dahulu sebelum mengalihkan ke Daftar Tersangka.',
      nextTerlaporList: safeTerlapor,
      nextTersangkaList: safeTersangka,
      transferredSuspect: null,
      alreadyExisted: false
    };
  }

  const normName = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normNik = (v) => {
    const s = String(v || '').trim();
    return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s.toLowerCase();
  };
  const srcNameKey = normName(sourceName);
  const srcNikKey = normNik(sourceItem.nik);

  // Hapus 100% dari daftar Terlapor (baik target baru maupun bila sudah ada di daftar Tersangka)
  const nextTerlaporList = safeTerlapor.filter((item, idx) => {
    if (targetIdx >= 0 && idx === targetIdx) return false;
    if (sourceItem.id && item?.id && String(item.id) === String(sourceItem.id)) return false;
    if (srcNameKey && normName(item?.nama || item?.name) === srcNameKey) return false;
    return true;
  });

  const existingTskIdx = safeTersangka.findIndex((tsk) => {
    const tNik = normNik(tsk?.nik);
    if (srcNikKey && tNik && srcNikKey === tNik) return true;
    return normName(tsk?.nama || tsk?.name) === srcNameKey;
  });

  if (existingTskIdx >= 0) {
    const existing = safeTersangka[existingTskIdx];
    const updatedExisting = {
      ...sourceItem,
      ...existing,
      id: ensurePermanentSuspectId(existing.id),
      is_lansia: Boolean(existing.is_lansia || sourceItem.is_lansia),
      is_disabilitas: Boolean(existing.is_disabilitas || sourceItem.is_disabilitas),
      status: 'tersangka'
    };
    const nextTersangkaList = safeTersangka.map((item, idx) => (idx === existingTskIdx ? updatedExisting : item));
    return {
      ok: true,
      error: '',
      nextTerlaporList,
      nextTersangkaList,
      transferredSuspect: updatedExisting,
      alreadyExisted: true
    };
  }

  const transferredSuspect = {
    ...sourceItem,
    id: createSuspectId(),
    nama: sourceName,
    alias: String(sourceItem.alias || '').trim(),
    nik: String(sourceItem.nik || '').trim(),
    tempat_lahir: String(sourceItem.tempat_lahir || 'Kolaka Timur').trim(),
    tanggal_lahir: sourceItem.tanggal_lahir || sourceItem.tgl_lahir || '',
    tgl_lahir: sourceItem.tanggal_lahir || sourceItem.tgl_lahir || '',
    ttl: sourceItem.ttl || '',
    umur: sourceItem.umur ? String(sourceItem.umur).trim() : '',
    jenis_kelamin: sourceItem.jenis_kelamin || 'Laki-laki',
    is_lansia: Boolean(sourceItem.is_lansia),
    is_disabilitas: Boolean(sourceItem.is_disabilitas),
    kewarganegaraan: sourceItem.kewarganegaraan || 'Indonesia',
    agama: sourceItem.agama || 'Islam',
    pekerjaan: sourceItem.pekerjaan || '',
    pendidikan: sourceItem.pendidikan || 'SMA',
    status_pernikahan: sourceItem.status_pernikahan || sourceItem.status_kawin || 'Kawin',
    status_kawin: sourceItem.status_pernikahan || sourceItem.status_kawin || 'Kawin',
    alamat: sourceItem.alamat || '',
    no_hp: sourceItem.no_hp || sourceItem.kontak || '',
    kontak: sourceItem.no_hp || sourceItem.kontak || '',
    status: 'tersangka',
    tap_status: 'menunggu_tap_tsk',
    nomor_sp_tap: null,
    no_sp_tap_tsk: null,
    tanggal_sp_tap: null,
    tgl_sp_tap_tsk: null
  };

  return {
    ok: true,
    error: '',
    nextTerlaporList,
    nextTersangkaList: [...safeTersangka, transferredSuspect],
    transferredSuspect,
    alreadyExisted: false
  };
}

/**
 * Menyusun payload pembersihan Terlapor & Tersangka sebelum simpan ke DB:
 * - Menjamin setiap Tersangka punya ID permanen (`suspect-v1-<uuid>` atau ID eksisting non-posisional)
 * - Jika `terlaporList` kosong `[]`, memaksa kolom scalar `nama_terlapor` & `terlapor_name` menjadi `""`
 *   (tidak pernah jatuh kembali ke nilai lama atau `"Dalam Penyelidikan"`).
 */
export function buildCaseSubjectsSavePayload({
  terlaporList = [],
  tersangkaList = [],
  locus = ''
} = {}) {
  const cleanLocus = String(locus || '').trim();
  const cleanOne = (s, idx, roleStatus) => {
    const tglLahir = s.tanggal_lahir || s.tgl_lahir || null;
    const tempatLahir = String(s.tempat_lahir || 'Kolaka Timur').trim();
    const idFinal = roleStatus === 'tersangka'
      ? ensurePermanentSuspectId(s.id)
      : (String(s.id || '').trim() || `ter-${Date.now()}-${idx + 1}`);
    return {
      ...s,
      id: idFinal,
      nama: String(s.nama || '').trim(),
      alias: String(s.alias || '').trim(),
      nik: String(s.nik || '').trim() || '-',
      tempat_lahir: tempatLahir,
      tanggal_lahir: tglLahir,
      tgl_lahir: tglLahir,
      ttl: s.ttl || ((tempatLahir && tglLahir) ? `${tempatLahir}, ${tglLahir}` : ''),
      umur: s.umur ? String(s.umur).trim() : null,
      jenis_kelamin: s.jenis_kelamin || 'Laki-laki',
      is_lansia: Boolean(s.is_lansia),
      is_disabilitas: Boolean(s.is_disabilitas),
      kewarganegaraan: String(s.kewarganegaraan || '').trim() || 'Indonesia',
      pekerjaan: String(s.pekerjaan || '').trim() || 'Wiraswasta',
      pendidikan: String(s.pendidikan || '').trim() || 'SMA',
      agama: s.agama || 'Islam',
      status_pernikahan: s.status_pernikahan || s.status_kawin || 'Kawin',
      status_kawin: s.status_pernikahan || s.status_kawin || 'Kawin',
      alamat: String(s.alamat || '').trim() || cleanLocus,
      no_hp: String(s.no_hp || s.kontak || '').trim(),
      kontak: String(s.no_hp || s.kontak || '').trim(),
      status: roleStatus,
      nomor_sp_tap: s.nomor_sp_tap || s.no_sp_tap_tsk || null,
      no_sp_tap_tsk: s.no_sp_tap_tsk || s.nomor_sp_tap || null,
      tanggal_sp_tap: s.tanggal_sp_tap || s.tgl_sp_tap_tsk || null,
      tgl_sp_tap_tsk: s.tgl_sp_tap_tsk || s.tanggal_sp_tap || null
    };
  };

  const cleanedTerlapor = (Array.isArray(terlaporList) ? terlaporList : [])
    .filter((t) => t && String(t.nama || '').trim())
    .map((t, idx) => cleanOne(t, idx, 'terlapor'));

  const cleanedTersangka = (Array.isArray(tersangkaList) ? tersangkaList : [])
    .filter((t) => t && String(t.nama || '').trim())
    .map((t, idx) => cleanOne(t, idx, 'tersangka'));

  // Jika terlapor_list kosong [], scalar nama_terlapor / terlapor_name WAJIB "" (bukan nama lama!)
  const namaTerlaporJoined = cleanedTerlapor.map((t) => t.nama).filter(Boolean).join(', ');
  const leadPerson = cleanedTersangka[0] || cleanedTerlapor[0] || null;
  const personSnapshot = leadPerson
    ? {
        id: leadPerson.id,
        nama: leadPerson.nama,
        nik: leadPerson.nik || '-',
        gender: leadPerson.jenis_kelamin || 'Laki-laki',
        alamat: leadPerson.alamat || cleanLocus,
        pob_dob: leadPerson.ttl || `${leadPerson.tempat_lahir || 'Kolaka Timur'}, ${leadPerson.tgl_lahir || ''}`,
        umur: leadPerson.umur || '',
        pekerjaan: leadPerson.pekerjaan || 'Wiraswasta',
        agama: leadPerson.agama || 'Islam',
        status: leadPerson.status
      }
    : {};

  return {
    cleanedTerlapor,
    cleanedTersangka,
    nama_terlapor: namaTerlaporJoined,
    terlapor_name: namaTerlaporJoined,
    terlapor_list: cleanedTerlapor,
    tersangka_list: cleanedTersangka,
    person: personSnapshot
  };
}

/**
 * Deduplikasi subjek hukum tunggal lintas sumber (case_suspects, terlapor_list, terlapor_name, person).
 * - Identitas unik per orang berdasarkan `nik` (jika valid bukan `-`) ATAU `nama` ternormalisasi.
 * - Menggabungkan seluruh field non-kosong menjadi 1 objek tunggal tanpa saling menimpa dgn kosong.
 * - Mempertahankan status tertinggi ('tersangka' menang atas 'terlapor').
 */
export function deduplicateSubjectRecords(records = [], roleLabel = 'Subjek') {
  if (!Array.isArray(records) || records.length === 0) return [];

  const normNameKey = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normNikKey = (val) => {
    const s = String(val || '').trim();
    return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s.toLowerCase();
  };
  const isValPresent = (val) => {
    if (val === undefined || val === null) return false;
    if (typeof val === 'string') {
      const t = val.trim();
      return t !== '' && t !== '-' && t !== 'null' && t !== 'undefined';
    }
    return true;
  };
  const isSyntheticId = (idVal) => isPositionalSubjectId(idVal);

  const rawMergedList = [];
  const byId = new Map();
  const byNik = new Map();
  const byName = new Map();

  records.forEach((rawItem) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const rawName = String(rawItem.nama || rawItem.name || '').trim();
    if (!rawName || rawName === '-') return;

    const cleanRaw = {};
    Object.keys(rawItem).forEach((k) => {
      if (isValPresent(rawItem[k])) {
        cleanRaw[k] = rawItem[k];
      }
    });
    if (!cleanRaw.nama && cleanRaw.name) {
      cleanRaw.nama = cleanRaw.name;
    }

    const nameKey = normNameKey(cleanRaw.nama);
    if (!nameKey || nameKey === '-') return;
    const nikKey = normNikKey(cleanRaw.nik || cleanRaw.no_identitas || cleanRaw.nomor_identitas || cleanRaw.no_ktp);
    const canonIdKey = !isSyntheticId(cleanRaw.id) ? canonicalizeSuspectId(cleanRaw.id) : '';

    let existingIdx = -1;
    if (canonIdKey && byId.has(canonIdKey)) {
      existingIdx = byId.get(canonIdKey);
    } else if (nikKey && byNik.has(nikKey)) {
      existingIdx = byNik.get(nikKey);
    } else if (byName.has(nameKey)) {
      existingIdx = byName.get(nameKey);
    }

    if (existingIdx >= 0) {
      const target = rawMergedList[existingIdx];
      Object.keys(cleanRaw).forEach((k) => {
        if (k === 'status' || k === 'id' || k === 'no' || k === 'biodata_lengkap' || k === 'role_category') return;
        if (!isValPresent(target[k])) {
          target[k] = cleanRaw[k];
        }
      });

      // Pertahankan ID permanen (suspect-v1-... atau UUID riil) atas ID posisional
      if (isSyntheticId(target.id) && !isSyntheticId(cleanRaw.id)) {
        target.id = cleanRaw.id;
      }

      // Pertahankan status tertinggi ('tersangka' menang atas 'terlapor')
      const prevStatus = String(target.status || '').toLowerCase().trim();
      const nextStatus = String(cleanRaw.status || '').toLowerCase().trim();
      if (prevStatus === 'tersangka' || nextStatus === 'tersangka') {
        target.status = 'tersangka';
      } else if (!prevStatus && nextStatus) {
        target.status = nextStatus;
      }

      if (canonIdKey) byId.set(canonIdKey, existingIdx);
      if (nikKey) byNik.set(nikKey, existingIdx);
      if (nameKey) byName.set(nameKey, existingIdx);
      const mergedNik = normNikKey(target.nik || target.no_identitas);
      if (mergedNik) byNik.set(mergedNik, existingIdx);
    } else {
      const targetIdx = rawMergedList.length;
      rawMergedList.push(cleanRaw);
      if (canonIdKey) byId.set(canonIdKey, targetIdx);
      if (nikKey) byNik.set(nikKey, targetIdx);
      byName.set(nameKey, targetIdx);
    }
  });

  return rawMergedList
    .map((mergedRaw, idx) => normalizeSubjectRecord(mergedRaw, idx, roleLabel))
    .filter(Boolean);
}

/**
 * Resolusi fallback Terlapor yang aman dari data terstruktur perkara:
 * 1. case_suspects dengan status 'terlapor' + activeCase.terlapor_list + references.terlapor_list
 * 2. Jika filter 'terlapor' murni kosong, gunakan subjek case_suspects (termasuk 'tersangka'
 *    karena tersangka pada tahap penyidikan berasal dari terlapor)
 * 3. Fallback legacy (activeCase.person & terlapor_name) HANYA dipakai bila sumber terstruktur kosong
 *    agar nilai usang di kolom cases.terlapor_name / cases.person tidak menimpa case_suspects.
 * Dilarang keras mengambil data terlapor dari pelapor_name, nama_pelapor, investigators, atau dummy statis.
 */
export function resolveCaseTerlaporFallback(suspectsArr = [], activeCase = {}, refsObj = {}) {
  const safeSuspects = Array.isArray(suspectsArr) ? suspectsArr : [];
  const mergedCase = {
    ...(activeCase && typeof activeCase === 'object' ? activeCase : {}),
    references: {
      ...(activeCase?.references && typeof activeCase.references === 'object' ? activeCase.references : {}),
      ...(refsObj && typeof refsObj === 'object' ? refsObj : {})
    }
  };

  // Jika perkara sudah memiliki array terlapor_list eksplisit (termasuk [] setelah hapus/alih),
  // hormati secara ketat dan JANGAN pernah membangkitkan terlapor dari nama_terlapor/person lama!
  if (hasExplicitTerlaporArray(mergedCase)) {
    const explicitTerlapor = hydrateCaseTerlaporList(mergedCase, []);
    return deduplicateSubjectRecords(explicitTerlapor, 'Terlapor');
  }

  const pureTerlapor = safeSuspects.filter((s) => s && s.status === 'terlapor' && String(s.nama || s.name || '').trim());
  if (pureTerlapor.length > 0) {
    return deduplicateSubjectRecords(pureTerlapor, 'Terlapor');
  }

  const structuredOther = safeSuspects.filter((s) => s && (s.nama || s.name) && s.status !== 'saksi' && s.status !== 'pelapor');
  if (structuredOther.length > 0) {
    return deduplicateSubjectRecords(structuredOther, 'Terlapor');
  }

  const legacyList = [];
  if (
    activeCase?.person &&
    activeCase.person.nama &&
    String(activeCase.person.nama).trim().toLowerCase() !== 'dalam penyelidikan' &&
    activeCase.person.status !== 'saksi' &&
    activeCase.person.status !== 'pelapor'
  ) {
    legacyList.push(activeCase.person);
  }
  const legacyName = String(activeCase?.nama_terlapor || activeCase?.terlapor_name || activeCase?.reported_name || activeCase?.terlapor || '').trim();
  if (legacyName && legacyName !== '-' && legacyName.toLowerCase() !== 'dalam penyelidikan') {
    legacyList.push({ nama: legacyName, status: 'terlapor' });
  }
  return deduplicateSubjectRecords(legacyList, 'Terlapor');
}

/**
 * Mengisi 11 field biodata KUHAP beserta seluruh permutasi tag indeks (i = 1..5) dan array loop
 * untuk setiap group prefix (misal TERLAPOR, SUBJEK, TSK, TERSANGKA):
 * - ${P}_${i}_${F}, ${F}_${P}_${i}, ${P}${i}_${F}, ${F}_${P}${i} (UPPERCASE & lowercase)
 * - Array loop {#TERLAPOR}, {#SUBJEK}, dst.
 */
export function populateIndexedSubjectGroup(
  targetObj,
  subjectList = [],
  groupPrefixes = ['TERLAPOR', 'SUBJEK'],
  enrichmentPool = []
) {
  if (!targetObj || typeof targetObj !== 'object') return [];
  const enrichedRaw = (Array.isArray(subjectList) ? subjectList : [])
    .filter(item => item && (item.nama || item.name))
    .map(item => enrichSubjectWithPool(item, enrichmentPool));
  const primaryGroupLabel = groupPrefixes[0] || 'Subjek';
  const normalizedList = deduplicateSubjectRecords(enrichedRaw, primaryGroupLabel);

  const buildFieldMapForItem = (item) => {
    const exists = Boolean(item && item.nama);
    if (!exists) {
      return {
        NAMA: '', NAMA_LENGKAP: '', NAMA_ALIAS: '', ALIAS: '',
        NIK: '', NO_IDENTITAS: '', NOMOR_IDENTITAS: '', NO_KTP: '', NOMOR_KTP: '', IDENTITAS: '',
        KEWARGANEGARAAN: '', WARGA_NEGARA: '', WN: '',
        JENIS_KELAMIN: '', JK: '', KELAMIN: '',
        TTL: '', TEMPAT_TANGGAL_LAHIR: '', TEMPAT_TGL_LAHIR: '', TEMPAT_LAHIR: '', TANGGAL_LAHIR: '', TGL_LAHIR: '',
        UMUR: '', USIA: '',
        PEKERJAAN: '', KERJA: '',
        PENDIDIKAN: '', PENDIDIKAN_TERAKHIR: '',
        AGAMA: '',
        STATUS_PERNIKAHAN: '', STATUS_KAWIN: '', STATUS_NIKAH: '', PERKAWINAN: '',
        ALAMAT: '', TEMPAT_TINGGAL: '', KEDIAMAN: '', ALAMAT_TINGGAL: '', DOMISILI: '',
        NO_HP: '', KONTAK: '', BIODATA_LENGKAP: ''
      };
    }
    return {
      NAMA: item.nama || '',
      NAMA_LENGKAP: item.nama_lengkap || item.nama || '',
      NAMA_ALIAS: item.nama_lengkap || item.nama || '',
      ALIAS: item.alias || '',
      NIK: item.nik || '',
      NO_IDENTITAS: item.nik || '',
      NOMOR_IDENTITAS: item.nik || '',
      NO_KTP: item.nik || '',
      NOMOR_KTP: item.nik || '',
      IDENTITAS: item.nik || '',
      KEWARGANEGARAAN: item.kewarganegaraan || 'Indonesia',
      WARGA_NEGARA: item.kewarganegaraan || 'Indonesia',
      WN: item.kewarganegaraan || 'Indonesia',
      JENIS_KELAMIN: item.jenis_kelamin || '',
      JK: item.jenis_kelamin || '',
      KELAMIN: item.jenis_kelamin || '',
      TTL: item.ttl || '',
      TEMPAT_TANGGAL_LAHIR: item.ttl || '',
      TEMPAT_TGL_LAHIR: item.ttl || '',
      TEMPAT_LAHIR: item.tempat_lahir || '',
      TANGGAL_LAHIR: item.tgl_lahir || '',
      TGL_LAHIR: item.tgl_lahir || '',
      UMUR: item.umur || '',
      USIA: item.umur || '',
      PEKERJAAN: item.pekerjaan || '',
      KERJA: item.pekerjaan || '',
      PENDIDIKAN: item.pendidikan || '',
      PENDIDIKAN_TERAKHIR: item.pendidikan || '',
      AGAMA: item.agama || '',
      STATUS_PERNIKAHAN: item.status_pernikahan || '',
      STATUS_KAWIN: item.status_pernikahan || '',
      STATUS_NIKAH: item.status_pernikahan || '',
      PERKAWINAN: item.status_pernikahan || '',
      ALAMAT: item.alamat || '',
      TEMPAT_TINGGAL: item.alamat || '',
      KEDIAMAN: item.alamat || '',
      ALAMAT_TINGGAL: item.alamat || '',
      DOMISILI: item.alamat || '',
      NO_HP: item.no_hp || '',
      KONTAK: item.no_hp || '',
      BIODATA_LENGKAP: item.biodata_lengkap || ''
    };
  };

  groupPrefixes.forEach((rawPrefix) => {
    const P = String(rawPrefix || '').toUpperCase().trim();
    const p = P.toLowerCase();
    if (!P) return;

    // 1. Array Loop {#TERLAPOR}, {#SUBJEK}, {#TERSANGKA}, dll dengan properti UPPERCASE & lowercase lengkap
    const loopItems = normalizedList.map((item, idx) => {
      const noStr = String(idx + 1);
      const hurufStr = String.fromCharCode(97 + (idx % 26));
      const hurufKapStr = hurufStr.toUpperCase();
      const namaVal = item.nama || '';
      const nikVal = item.nik || '';
      const wnVal = item.kewarganegaraan || 'Indonesia';
      const jkVal = item.jenis_kelamin || '';
      const ttlVal = item.ttl || '';
      const umurVal = item.umur || '';
      const kerjaVal = item.pekerjaan || '';
      const didikVal = item.pendidikan || '';
      const agamaVal = item.agama || '';
      const kawinVal = item.status_pernikahan || '';
      const alamatVal = item.alamat || '';
      const tapNoVal = item.NO_SP_TAP_TSK || item.nomor_sp_tap || item.no_sp_tap_tsk || item.tap_tsk_no || item.NO_TAP_TSK || '';
      const tapTglVal = item.TGL_SP_TAP_TSK || item.tanggal_sp_tap || item.tgl_sp_tap_tsk || item.tap_tsk_tgl || item.TGL_TAP_TSK || '';
      return {
        ...item,
        no: noStr,
        NO: noStr,
        urut: noStr,
        URUT: noStr,
        huruf: hurufStr,
        HURUF: hurufStr,
        huruf_kapital: hurufKapStr,
        HURUF_KAPITAL: hurufKapStr,
        nama: namaVal,
        NAMA: namaVal,
        nama_tersangka: namaVal,
        NAMA_TERSANGKA: namaVal,
        nama_tsk: namaVal,
        NAMA_TSK: namaVal,
        nama_terlapor: namaVal,
        NAMA_TERLAPOR: namaVal,
        terlapor_nama: namaVal,
        TERLAPOR_NAMA: namaVal,
        nik: nikVal,
        NIK: nikVal,
        identitas: nikVal,
        IDENTITAS: nikVal,
        no_identitas: nikVal,
        NO_IDENTITAS: nikVal,
        nomor_identitas: nikVal,
        NOMOR_IDENTITAS: nikVal,
        no_ktp: nikVal,
        NO_KTP: nikVal,
        nomor_ktp: nikVal,
        NOMOR_KTP: nikVal,
        kewarganegaraan: wnVal,
        KEWARGANEGARAAN: wnVal,
        warga_negara: wnVal,
        WARGA_NEGARA: wnVal,
        wn: wnVal,
        WN: wnVal,
        jenis_kelamin: jkVal,
        JENIS_KELAMIN: jkVal,
        jk: jkVal,
        JK: jkVal,
        kelamin: jkVal,
        KELAMIN: jkVal,
        ttl: ttlVal,
        TTL: ttlVal,
        tempat_tanggal_lahir: ttlVal,
        TEMPAT_TANGGAL_LAHIR: ttlVal,
        tempat_tgl_lahir: ttlVal,
        TEMPAT_TGL_LAHIR: ttlVal,
        tempat_lahir: item.tempat_lahir || '',
        TEMPAT_LAHIR: item.tempat_lahir || '',
        tgl_lahir: item.tgl_lahir || '',
        TGL_LAHIR: item.tgl_lahir || '',
        tanggal_lahir: item.tgl_lahir || '',
        TANGGAL_LAHIR: item.tgl_lahir || '',
        umur: umurVal,
        UMUR: umurVal,
        usia: umurVal,
        USIA: umurVal,
        pekerjaan: kerjaVal,
        PEKERJAAN: kerjaVal,
        kerja: kerjaVal,
        KERJA: kerjaVal,
        kerja_tsk: kerjaVal,
        KERJA_TSK: kerjaVal,
        pekerjaan_tsk: kerjaVal,
        PEKERJAAN_TSK: kerjaVal,
        kerja_terlapor: kerjaVal,
        KERJA_TERLAPOR: kerjaVal,
        pekerjaan_terlapor: kerjaVal,
        PEKERJAAN_TERLAPOR: kerjaVal,
        pendidikan: didikVal,
        PENDIDIKAN: didikVal,
        pendidikan_terakhir: didikVal,
        PENDIDIKAN_TERAKHIR: didikVal,
        agama: agamaVal,
        AGAMA: agamaVal,
        status_pernikahan: kawinVal,
        STATUS_PERNIKAHAN: kawinVal,
        status_kawin: kawinVal,
        STATUS_KAWIN: kawinVal,
        status_nikah: kawinVal,
        STATUS_NIKAH: kawinVal,
        perkawinan: kawinVal,
        PERKAWINAN: kawinVal,
        alamat: alamatVal,
        ALAMAT: alamatVal,
        alamat_tsk: alamatVal,
        ALAMAT_TSK: alamatVal,
        alamat_terlapor: alamatVal,
        ALAMAT_TERLAPOR: alamatVal,
        tempat_tinggal: alamatVal,
        TEMPAT_TINGGAL: alamatVal,
        kediaman: alamatVal,
        KEDIAMAN: alamatVal,
        alamat_tinggal: alamatVal,
        ALAMAT_TINGGAL: alamatVal,
        domisili: alamatVal,
        DOMISILI: alamatVal,
        no_sp_tap_tsk: tapNoVal,
        NO_SP_TAP_TSK: tapNoVal,
        nomor_sp_tap: tapNoVal,
        NOMOR_SP_TAP: tapNoVal,
        nomor_sp_tap_tsk: tapNoVal,
        NOMOR_SP_TAP_TSK: tapNoVal,
        no_tap_tsk: tapNoVal,
        NO_TAP_TSK: tapNoVal,
        nomor_tap_tsk: tapNoVal,
        NOMOR_TAP_TSK: tapNoVal,
        no_stap_tsk: tapNoVal,
        NO_STAP_TSK: tapNoVal,
        nomor_stap_tsk: tapNoVal,
        NOMOR_STAP_TSK: tapNoVal,
        nomor_surat: tapNoVal,
        NOMOR_SURAT: tapNoVal,
        tgl_sp_tap_tsk: tapTglVal,
        TGL_SP_TAP_TSK: tapTglVal,
        tanggal_sp_tap: tapTglVal,
        TANGGAL_SP_TAP: tapTglVal,
        tanggal_sp_tap_tsk: tapTglVal,
        TANGGAL_SP_TAP_TSK: tapTglVal,
        tgl_tap_tsk: tapTglVal,
        TGL_TAP_TSK: tapTglVal,
        tanggal_tap_tsk: tapTglVal,
        TANGGAL_TAP_TSK: tapTglVal,
        tgl_stap_tsk: tapTglVal,
        TGL_STAP_TSK: tapTglVal,
        tanggal_stap_tsk: tapTglVal,
        TANGGAL_STAP_TSK: tapTglVal,
        tanggal_surat: tapTglVal,
        TANGGAL_SURAT: tapTglVal
      };
    });
    targetObj[P] = loopItems;
    targetObj[p] = loopItems;
    targetObj[`${P}_LIST`] = loopItems;
    targetObj[`${p}_list`] = loopItems;
    targetObj[`DAFTAR_${P}`] = loopItems;
    targetObj[`daftar_${p}`] = loopItems;

    if (P === 'TERLAPOR') {
      const jumlahTl = loopItems.length;
      const sebutanTl = jumlahTl > 1 ? 'para Terlapor' : 'Terlapor';
      const sebutanTlKap = jumlahTl > 1 ? 'Para Terlapor' : 'Terlapor';
      targetObj.JUMLAH_TERLAPOR = String(jumlahTl);
      targetObj.jumlah_terlapor = String(jumlahTl);
      targetObj.SEBUTAN_TERLAPOR = sebutanTl;
      targetObj.sebutan_terlapor = sebutanTl;
      targetObj.SEBUTAN_TERLAPOR_KAPITAL = sebutanTlKap;
      targetObj.sebutan_terlapor_kapital = sebutanTlKap;
    }

    // 2. Indexed slots i = 1..6 dengan seluruh 4 pola permutasi penulisan tag (slot di atas jumlah subjek otomatis dikosongkan '')
    for (let i = 1; i <= 6; i++) {
      const item = normalizedList[i - 1] || null;
      const fieldMap = buildFieldMapForItem(item);
      Object.entries(fieldMap).forEach(([F, val]) => {
        const f = F.toLowerCase();
        // Pola 1: PREFIX_i_FIELD (contoh: TERLAPOR_1_NAMA)
        targetObj[`${P}_${i}_${F}`] = val;
        targetObj[`${p}_${i}_${f}`] = val;
        // Pola 2: FIELD_PREFIX_i (contoh: NAMA_TERLAPOR_1)
        targetObj[`${F}_${P}_${i}`] = val;
        targetObj[`${f}_${p}_${i}`] = val;
        // Pola 3: PREFIXi_FIELD (contoh: TERLAPOR1_NAMA)
        targetObj[`${P}${i}_${F}`] = val;
        targetObj[`${p}${i}_${f}`] = val;
        // Pola 4: FIELD_PREFIXi (contoh: NAMA_TERLAPOR1)
        targetObj[`${F}_${P}${i}`] = val;
        targetObj[`${f}_${p}${i}`] = val;
      });
    }
  });

  return normalizedList;
}

/**
 * Helper untuk mengisi seluruh tag prefix Subjek Hukum (TERSANGKA_*, TERLAPOR_*, SAKSI_*, PELAPOR_*, SUBJEK_*)
 */
export function populateSubjectPrefixVariables(targetMap, prefix, subjectList = [], primarySubject = null) {
  const validList = (Array.isArray(subjectList) ? subjectList : [])
    .filter(item => item && item.nama)
    .map((item, i) => normalizeSubjectRecord(item, i, prefix));
  const primary = primarySubject && primarySubject.nama
    ? normalizeSubjectRecord(primarySubject, 0, prefix)
    : (validList[0] || null);

  const upper = prefix.toUpperCase();
  const lower = prefix.toLowerCase();

  // Biodata Lengkap Gabungan atau Tunggal
  const biodataBlock = validList.length > 1
    ? validList.map((item, i) => `${i + 1}. ${item.biodata_lengkap}`).join('\n\n')
    : (primary ? primary.biodata_lengkap : '');

  targetMap[`BIODATA_${upper}_LENGKAP`] = biodataBlock;
  targetMap[`biodata_${lower}_lengkap`] = biodataBlock;

  if (primary) {
    const fields = {
      NAMA: primary.nama,
      ALIAS: primary.alias,
      NAMA_ALIAS: primary.nama_lengkap,
      NAMA_LENGKAP: primary.nama_lengkap,
      NIK: primary.nik,
      NO_IDENTITAS: primary.nik,
      NOMOR_IDENTITAS: primary.nik,
      NO_KTP: primary.nik,
      NOMOR_KTP: primary.nik,
      IDENTITAS: primary.nik,
      TEMPAT_LAHIR: primary.tempat_lahir,
      TANGGAL_LAHIR: primary.tgl_lahir,
      TGL_LAHIR: primary.tgl_lahir,
      TTL: primary.ttl,
      TEMPAT_TANGGAL_LAHIR: primary.ttl,
      TEMPAT_TGL_LAHIR: primary.ttl,
      UMUR: primary.umur,
      USIA: primary.umur,
      JENIS_KELAMIN: primary.jenis_kelamin,
      JK: primary.jenis_kelamin,
      KELAMIN: primary.jenis_kelamin,
      KEWARGANEGARAAN: primary.kewarganegaraan,
      WARGA_NEGARA: primary.kewarganegaraan,
      WN: primary.kewarganegaraan,
      AGAMA: primary.agama,
      PEKERJAAN: primary.pekerjaan,
      KERJA: primary.pekerjaan,
      PENDIDIKAN: primary.pendidikan,
      PENDIDIKAN_TERAKHIR: primary.pendidikan,
      STATUS_PERNIKAHAN: primary.status_pernikahan,
      STATUS_KAWIN: primary.status_pernikahan,
      STATUS_NIKAH: primary.status_pernikahan,
      PERKAWINAN: primary.status_pernikahan,
      ALAMAT: primary.alamat,
      TEMPAT_TINGGAL: primary.alamat,
      KEDIAMAN: primary.alamat,
      ALAMAT_TINGGAL: primary.alamat,
      DOMISILI: primary.alamat,
      NO_HP: primary.no_hp,
      KONTAK: primary.no_hp
    };

    Object.entries(fields).forEach(([fKey, fVal]) => {
      // Format PREFIX_FIELD (contoh: TERSANGKA_NAMA, SAKSI_NIK)
      targetMap[`${upper}_${fKey}`] = fVal || '';
      targetMap[`${lower}_${fKey.toLowerCase()}`] = fVal || '';
      // Format FIELD_PREFIX (contoh: NAMA_TERSANGKA, NIK_TERSANGKA)
      targetMap[`${fKey}_${upper}`] = fVal || '';
      targetMap[`${fKey.toLowerCase()}_${lower}`] = fVal || '';
    });
  }

  // Indexed slots 1..5 & array loop lengkap untuk semua 11 field dan permutasi tag
  populateIndexedSubjectGroup(targetMap, validList, [upper]);
}

/**
 * Normalisasi kode template mindik secara tunggal melalui toCanonicalMindikCode
 * agar seragam dengan MINDIK_PRESETS & CHAIN_RULES.
 */
export function normalizeTemplateCode(rawCode = '', rawTitle = '') {
  return toCanonicalMindikCode(rawCode, rawTitle);
}

/**
 * Ekstraksi berlapis Nomor Surat & Tanggal Surat dari baris dokumen arsip
 * (memeriksa kolom utama tabel DAN objek/string JSON meta_values / metadata / form_values).
 */
export function extractArchivedDocNumberAndDate(doc = {}) {
  if (!doc || typeof doc !== 'object') return { docNo: '', rawDocDate: '', formattedDocDate: '' };

  const parseMetaObj = (m) => {
    if (!m) return {};
    if (typeof m === 'object') return m;
    if (typeof m === 'string') {
      try {
        return JSON.parse(m) || {};
      } catch {
        return {};
      }
    }
    return {};
  };

  const mv = {
    ...parseMetaObj(doc.form_data),
    ...parseMetaObj(doc.form_values),
    ...parseMetaObj(doc.metadata),
    ...parseMetaObj(doc.meta_values)
  };

  const candidateNos = [
    doc.doc_number,
    doc.document_number,
    doc.nomor_surat,
    doc.doc_no,
    doc.no_surat,
    mv.NOMOR_SURAT,
    mv.nomor_surat,
    mv.NO_SURAT,
    mv.no_surat,
    mv.DOC_NO,
    mv.doc_no,
    mv.NO_TAP_TSK,
    mv.no_tap_tsk,
    mv.NOMOR_TAP_TSK,
    mv.nomor_tap_tsk,
    mv.NO_STAP_TSK,
    mv.no_stap_tsk,
    mv.NOMOR_STAP_TSK,
    mv.nomor_stap_tsk,
    mv.NO_SP_TAP_TSK,
    mv.no_sp_tap_tsk,
    mv.NOMOR_SP_TAP_TSK,
    mv.nomor_sp_tap_tsk,
    mv.NO_SP_TAP,
    mv.no_sp_tap,
    mv.NOMOR_SP_TAP,
    mv.nomor_sp_tap,
    mv.NO_SPRIN_SIDIK,
    mv.NOMOR_SPRIN_SIDIK
  ];

  let docNo = '';
  let firstNonEmptyNo = '';
  for (const cand of candidateNos) {
    if (cand !== undefined && cand !== null) {
      const s = String(cand).trim();
      if (s !== '' && s !== '-' && s !== 'null' && s !== 'undefined') {
        if (!firstNonEmptyNo) firstNonEmptyNo = s;
        if (isValidOfficialDocNumber(s)) {
          docNo = s;
          break;
        }
      }
    }
  }
  if (!docNo) docNo = firstNonEmptyNo;

  const candidateDates = [
    doc.tanggal_surat,
    doc.tgl_surat,
    doc.doc_date,
    doc.document_date,
    mv.TANGGAL_SURAT,
    mv.tanggal_surat,
    mv.TGL_SURAT,
    mv.tgl_surat,
    mv.DOC_DATE,
    mv.doc_date,
    mv.TGL_TAP_TSK,
    mv.tgl_tap_tsk,
    mv.TANGGAL_TAP_TSK,
    mv.tanggal_tap_tsk,
    mv.TGL_STAP_TSK,
    mv.tgl_stap_tsk,
    mv.TANGGAL_STAP_TSK,
    mv.tanggal_stap_tsk,
    mv.TGL_SP_TAP_TSK,
    mv.tgl_sp_tap_tsk,
    mv.TANGGAL_SP_TAP_TSK,
    mv.tanggal_sp_tap_tsk,
    mv.TANGGAL_SP_TAP,
    mv.tanggal_sp_tap,
    mv.TGL_SP_TAP,
    mv.tgl_sp_tap,
    doc.created_at
  ];

  let rawDocDate = '';
  for (const cand of candidateDates) {
    if (cand !== undefined && cand !== null) {
      const s = String(cand).trim();
      if (s !== '' && s !== '-' && s !== 'null' && s !== 'undefined' && !/^\.{3,}$|^\u2026+$/.test(s)) {
        rawDocDate = s;
        break;
      }
    }
  }

  const formattedDocDate = rawDocDate ? formatTanggalIndonesia(rawDocDate) : '';
  return { docNo, rawDocDate, formattedDocDate, metaObj: mv };
}

/**
 * Membangkitkan variabel tanggal terurai universal (HARI_*, TGL_ANGKA_*, TANGGAL_ANGKA_*,
 * BULAN_*, TAHUN_*, TERBILANG_TAHUN_*, TANGGAL_TERURAI_*) untuk setiap prefix tanpa menimpa TANGGAL_<PREFIX>.
 */
export function assignDecomposedDateTags(targetObj, rawDateValue, prefixes = []) {
  if (!targetObj || typeof targetObj !== 'object' || !rawDateValue || !Array.isArray(prefixes) || prefixes.length === 0) {
    return;
  }
  const trimmed = String(rawDateValue).trim();
  if (!trimmed || trimmed === '-' || /\.{3,}|\u2026/.test(trimmed)) return;

  const iso = toIsoDateString(trimmed);
  const parts = parseDateParts(iso || trimmed);
  if (!parts || (!parts.hari && !parts.tanggal && !parts.bulan && !parts.tahun)) return;

  const hari = parts.hari || '';
  const tglAngka = parts.tanggal ? String(parseInt(parts.tanggal, 10) || parts.tanggal) : '';
  const bulan = parts.bulan || '';
  const tahun = parts.tahun || '';
  const terbilangThn = parts.terbilangTahun || (tahun ? terbilangTahun(tahun) : '');
  const terurai = (hari && tglAngka && bulan && tahun)
    ? `hari ${hari} tanggal ${tglAngka} bulan ${bulan} tahun ${tahun}`
    : (parts.tanggalLengkap || '');

  prefixes.forEach((rawPrefix) => {
    const pUpper = String(rawPrefix || '')
      .toUpperCase()
      .trim()
      .replace(/[^A-Z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    if (!pUpper) return;

    const setTag = (upperKey, val) => {
      if (!val) return;
      targetObj[upperKey] = val;
      targetObj[upperKey.toLowerCase()] = val;
    };

    setTag(`HARI_${pUpper}`, hari);
    setTag(`TGL_ANGKA_${pUpper}`, tglAngka);
    setTag(`TANGGAL_ANGKA_${pUpper}`, tglAngka);
    setTag(`TANGGAL_${pUpper}_HARI`, tglAngka);
    setTag(`TGL_${pUpper}_HARI`, tglAngka);
    setTag(`BULAN_${pUpper}`, bulan);
    setTag(`BULAN_${pUpper}_UPPER`, bulan ? bulan.toUpperCase() : '');
    setTag(`TANGGAL_${pUpper}_BULAN`, bulan);
    setTag(`TANGGAL_${pUpper}_BULAN_UPPER`, bulan ? bulan.toUpperCase() : '');
    setTag(`TGL_${pUpper}_BULAN`, bulan);
    setTag(`TAHUN_${pUpper}`, tahun);
    setTag(`TANGGAL_${pUpper}_TAHUN`, tahun);
    setTag(`TGL_${pUpper}_TAHUN`, tahun);
    setTag(`TERBILANG_TAHUN_${pUpper}`, terbilangThn);
    setTag(`TANGGAL_TERURAI_${pUpper}`, terurai);
  });
}

export function extractDocTargetSuspectInfo(metaObj = {}, doc = null) {
  const mv = metaObj && typeof metaObj === 'object' ? metaObj : {};
  const d = doc && typeof doc === 'object' ? doc : {};
  const explicitIds = [];
  const canonicalExplicitIds = [];
  const ids = [];
  const explicitNames = [];
  const legacyNames = [];
  const names = [];
  const niks = [];

  const normNameStr = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const pushExplicitId = (val) => {
    if (val === undefined || val === null) return;
    const s = String(val).trim();
    if (!s || s === 'null' || s === 'undefined' || s === '-') return;
    if (!explicitIds.includes(s)) explicitIds.push(s);
    if (!ids.includes(s)) ids.push(s);
    const canon = canonicalizeSuspectId(s);
    if (canon && !canonicalExplicitIds.includes(canon)) canonicalExplicitIds.push(canon);
  };
  const pushExplicitName = (val) => {
    if (val === undefined || val === null) return;
    const s = normNameStr(val);
    if (!s || s === '-' || s === 'null' || s === 'undefined') return;
    if (!explicitNames.includes(s)) explicitNames.push(s);
    if (!names.includes(s)) names.push(s);
  };
  const pushLegacyName = (val) => {
    if (val === undefined || val === null) return;
    const s = normNameStr(val);
    if (!s || s === '-' || s === 'null' || s === 'undefined') return;
    if (!legacyNames.includes(s)) legacyNames.push(s);
    if (!names.includes(s)) names.push(s);
  };
  const pushNik = (val) => {
    if (val === undefined || val === null) return;
    const s = String(val).trim().toLowerCase();
    if (!s || s === '-' || s === 'null' || s === 'undefined') return;
    if (!niks.includes(s)) niks.push(s);
  };

  // Prioritas 1: ID target eksplisit (doc root & metadata/form_data).
  // CATATAN: Jangan pernah memasukkan mv.target_subject (nama orang) ke daftar ID!
  pushExplicitId(d.target_subject_id);
  pushExplicitId(d.target_suspect_id);
  pushExplicitId(d.suspect_id);
  pushExplicitId(mv.target_subject_id);
  pushExplicitId(mv.target_suspect_id);
  pushExplicitId(mv.suspect_id);
  if (Array.isArray(mv.target_suspect_ids) && mv.target_suspect_ids.length === 1) {
    pushExplicitId(mv.target_suspect_ids[0]);
  } else if (Array.isArray(mv.target_suspect_ids) && mv.target_suspect_ids.length > 1) {
    mv.target_suspect_ids.forEach((v) => {
      const s = String(v || '').trim();
      if (s && s !== 'null' && s !== 'undefined' && !ids.includes(s)) ids.push(s);
    });
  }
  if (Array.isArray(mv.target_subject_ids) && mv.target_subject_ids.length === 1) {
    pushExplicitId(mv.target_subject_ids[0]);
  } else if (Array.isArray(mv.target_subject_ids) && mv.target_subject_ids.length > 1) {
    mv.target_subject_ids.forEach((v) => {
      const s = String(v || '').trim();
      if (s && s !== 'null' && s !== 'undefined' && !ids.includes(s)) ids.push(s);
    });
  }

  // Nama target eksplisit (untuk kompatibilitas arsip lama tanpa target_subject_id)
  pushExplicitName(d.target_subject_name);
  pushExplicitName(d.target_suspect_name);
  pushExplicitName(d.target_subject);
  pushExplicitName(mv.target_subject_name);
  pushExplicitName(mv.target_suspect_name);
  pushExplicitName(mv.target_subject);

  if (mv.suspect_data && !Array.isArray(mv.suspect_data) && typeof mv.suspect_data === 'object') {
    pushExplicitId(mv.suspect_data.id);
    pushExplicitName(mv.suspect_data.nama_lengkap || mv.suspect_data.nama || mv.suspect_data.name);
    pushNik(mv.suspect_data.nik || mv.suspect_data.no_identitas);
  } else if (Array.isArray(mv.suspect_data) && mv.suspect_data.length === 1 && mv.suspect_data[0]) {
    pushExplicitId(mv.suspect_data[0].id);
    pushExplicitName(mv.suspect_data[0].nama_lengkap || mv.suspect_data[0].nama || mv.suspect_data[0].name);
    pushNik(mv.suspect_data[0].nik || mv.suspect_data[0].no_identitas);
  }

  // Nama & NIK legacy pada form_data/meta_values (dipakai HANYA bila arsip tidak memiliki ID target eksplisit)
  pushLegacyName(mv.TERSANGKA_NAMA);
  pushLegacyName(mv.tersangka_nama);
  pushLegacyName(mv.SUBJEK_NAMA);
  pushLegacyName(mv.subjek_nama);
  pushLegacyName(mv.NAMA_TERSANGKA);
  pushLegacyName(mv.nama_tersangka);
  pushLegacyName(mv.NAMA_TSK);
  pushLegacyName(mv.nama_tsk);
  pushLegacyName(mv.NAMA_SAKSI);
  pushLegacyName(mv.nama_saksi);
  pushLegacyName(mv.SAKSI_NAMA);
  pushLegacyName(mv.saksi_nama);
  pushLegacyName(mv.NAMA_DIPANGGIL);
  pushLegacyName(mv.nama_dipanggil);

  pushNik(d.target_suspect_nik);
  pushNik(mv.target_suspect_nik);
  pushNik(mv.target_subject_nik);
  pushNik(mv.NIK_TERSANGKA);
  pushNik(mv.nik_tersangka);
  pushNik(mv.NIK_TSK);
  pushNik(mv.NIK);
  pushNik(mv.nik);

  return {
    ids,
    explicitIds,
    canonicalExplicitIds,
    names,
    explicitNames,
    legacyNames,
    niks
  };
}

/**
 * Normalisasi nama tersangka untuk pencocokan deterministik lintas format
 * (trim + lowercase + collapse spaces + ekuivalensi Als./Alias).
 */
export function normalizeSuspectNameForMatch(val = '') {
  const base = String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!base || base === '-' || base === 'null' || base === 'undefined') return '';
  return base.replace(/\bals\.?\s+/g, 'alias ').replace(/\s+/g, ' ').trim();
}

/**
 * Mengekstrak nama dasar sebelum "Alias" / "Als." / "Bin" / "Binti"
 * untuk pencocokan fallback terkendali (hanya digunakan jika unik di perkara).
 */
export function extractBaseSuspectName(val = '') {
  const norm = normalizeSuspectNameForMatch(val);
  if (!norm) return '';
  const stripped = norm.split(/\b(?:alias|als\.?|bin|binti)\b/i)[0] || '';
  return stripped.replace(/[,.;:]+$/g, '').trim();
}

/**
 * Mengecek apakah sebuah baris dokumen arsip adalah Surat Ketetapan Penetapan Tersangka (S.Tap.Tsk / S-4)
 * termasuk seluruh kode & alias legacy maupun fallback judul "Penetapan Tersangka".
 */
export function isTapTskArchiveDoc(doc = {}) {
  if (!doc || typeof doc !== 'object') return false;
  if (isTapRevocationDoc(doc)) return false;
  const rawCode = String(
    doc.template_code || doc.code || doc.document_type || doc.original_template_code || ''
  ).toUpperCase().trim();
  const rawTitle = String(
    doc.doc_title || doc.title || doc.document_name || ''
  ).toUpperCase().trim();

  if (
    rawCode.includes('PEMBERITAHUAN') ||
    rawCode.includes('CABUT') ||
    rawCode.includes('PENCABUTAN') ||
    rawTitle.includes('PEMBERITAHUAN') ||
    rawTitle.includes('PENCABUTAN')
  ) {
    return false;
  }

  const normalizedCode = rawCode
    .replace(/[{}]/g, '')
    .replace(/[.\-\s/]+/g, '_')
    .replace(/[^A-Z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  if (
    normalizedCode === 'TAP_TSK' ||
    normalizedCode === 'S_TAP_TSK' ||
    normalizedCode === 'SP_TAP_TSK' ||
    normalizedCode === 'STAP_TSK' ||
    normalizedCode === 'SURAT_KETETAPAN_PENETAPAN_TERSANGKA' ||
    normalizedCode === 'SURAT_KETETAPAN_TERSANGKA' ||
    normalizedCode === 'KETETAPAN_TERSANGKA' ||
    normalizedCode === 'PENETAPAN_TERSANGKA' ||
    normalizedCode === 'S_4' ||
    normalizedCode === 'S4'
  ) {
    return true;
  }

  const canon = toCanonicalMindikCode(rawCode, rawTitle);
  if (canon === 'TAP_TSK') return true;

  if (
    (rawTitle.includes('PENETAPAN TERSANGKA') || rawTitle.includes('KETETAPAN TERSANGKA')) &&
    !rawTitle.includes('PEMBERITAHUAN') &&
    !rawTitle.includes('PENCABUTAN')
  ) {
    return true;
  }

  return false;
}

/**
 * Daftar seluruh alias tag Nomor & Tanggal S.Tap.Tsk (UPPERCASE & lowercase)
 * untuk sinkronisasi serentak dan sanitasi anti-bocor lintas pipeline.
 */
export const TAP_TSK_NUMBER_ALIAS_KEYS_UPPER = [
  'NO_SP_TAP_TSK',
  'NOMOR_SP_TAP_TSK',
  'NO_SP_TAP',
  'NOMOR_SP_TAP',
  'NO_TAP_TSK',
  'NOMOR_TAP_TSK',
  'NO_STAP_TSK',
  'NOMOR_STAP_TSK',
  'NO_S_TAP_TSK',
  'NOMOR_S_TAP_TSK',
  'SP_TAP_TSK'
];

export const TAP_TSK_DATE_ALIAS_KEYS_UPPER = [
  'TGL_SP_TAP_TSK',
  'TANGGAL_SP_TAP_TSK',
  'TGL_SP_TAP',
  'TANGGAL_SP_TAP',
  'TGL_TAP_TSK',
  'TANGGAL_TAP_TSK',
  'TGL_STAP_TSK',
  'TANGGAL_STAP_TSK',
  'TGL_S_TAP_TSK',
  'TANGGAL_S_TAP_TSK',
  'TANGGAL_PENETAPAN'
];

export const TAP_TSK_ROOT_ALIAS_KEYS = [
  ...TAP_TSK_NUMBER_ALIAS_KEYS_UPPER.flatMap((k) => [k, k.toLowerCase()]),
  ...TAP_TSK_DATE_ALIAS_KEYS_UPPER.flatMap((k) => [k, k.toLowerCase()])
];

/**
 * Menyuntikkan seluruh alias Nomor & Tanggal S.Tap.Tsk (UPPERCASE + lowercase)
 * ke objek target (baik root payload, formValues, maupun elemen loop {#TERSANGKA}).
 */
export function applyTapTskAliasKeys(targetObj, docNo = '', formattedDate = '', options = {}) {
  if (!targetObj || typeof targetObj !== 'object') return targetObj;
  const { includeGenericDocKeys = false, preserveEmpty = true } = options || {};
  const cleanNo = docNo !== undefined && docNo !== null ? String(docNo).trim() : '';
  const cleanDate = formattedDate !== undefined && formattedDate !== null ? String(formattedDate).trim() : '';

  if (preserveEmpty || cleanNo) {
    TAP_TSK_NUMBER_ALIAS_KEYS_UPPER.forEach((k) => {
      targetObj[k] = cleanNo;
      targetObj[k.toLowerCase()] = cleanNo;
    });
    if (includeGenericDocKeys) {
      targetObj.NOMOR_SURAT = cleanNo;
      targetObj.nomor_surat = cleanNo;
      targetObj.NOMOR = cleanNo;
      targetObj.nomor = cleanNo;
    }
  }
  if (preserveEmpty || cleanDate) {
    TAP_TSK_DATE_ALIAS_KEYS_UPPER.forEach((k) => {
      targetObj[k] = cleanDate;
      targetObj[k.toLowerCase()] = cleanDate;
    });
    if (includeGenericDocKeys) {
      targetObj.TANGGAL_SURAT = cleanDate;
      targetObj.tanggal_surat = cleanDate;
      targetObj.TANGGAL = cleanDate;
      targetObj.tanggal = cleanDate;
    }
  }
  return targetObj;
}

/**
 * Pencocokan kepemilikan arsip dokumen per tersangka secara deterministik & eksklusif:
 * 1) Prioritas 1 (ID Eksak): Cocok bila `canonicalizeSuspectId` cocok dengan `target_subject_id` /
 *    `target_suspect_id` / `suspect_id`. Bila arsip memiliki ID eksplisit yang TIDAK cocok:
 *    - Jika ID eksplisit tersebut dimiliki oleh tersangka lain di perkara (atau `explicitNames`
 *      menunjuk orang lain), LANGSUNG tolak (`false`) agar tidak pernah terjadi kebocoran silang.
 *    - Hanya jika ID eksplisit berupa ID lama/posisional/orphaned yang tidak dimiliki tersangka lain
 *      di perkara dan tidak bertentangan dengan `explicitNames`, izinkan lanjut ke Prioritas 2 & 3.
 * 2) Prioritas 2 (NIK Eksak): Cocok ketat berdasarkan NIK.
 * 3) Prioritas 3 (Nama Ternormalisasi): Cocok nama penuh (trim + lowercase + collapse spaces +
 *    ekuivalensi Als./Alias), atau nama dasar sebelum Alias/Bin/Binti HANYA jika unik di perkara.
 * 4) Larangan Fallback Buta: Jika tidak ada kecocokan ketat, kembalikan `false`.
 */
export function doesArchiveDocMatchSuspect(doc = {}, metaObj = {}, suspectRecord = null, options = {}) {
  if (!doc || typeof doc !== 'object' || !suspectRecord) return false;
  const sIdRaw = (typeof suspectRecord === 'object' && suspectRecord.id)
    ? String(suspectRecord.id).trim()
    : '';
  const sCanonId = canonicalizeSuspectId(sIdRaw);
  const rawNamesForSuspect = typeof suspectRecord === 'string'
    ? [suspectRecord]
    : [suspectRecord.nama, suspectRecord.nama_lengkap, suspectRecord.name, suspectRecord.alias ? `${suspectRecord.nama || ''} Alias ${suspectRecord.alias}` : ''];
  const sNamesNorm = Array.from(new Set(rawNamesForSuspect.map(normalizeSuspectNameForMatch).filter(Boolean)));
  const sBaseName = extractBaseSuspectName(
    typeof suspectRecord === 'string'
      ? suspectRecord
      : (suspectRecord.nama || suspectRecord.nama_lengkap || suspectRecord.name || '')
  );
  const rawNik = (typeof suspectRecord === 'object' && (suspectRecord.nik || suspectRecord.no_identitas))
    ? String(suspectRecord.nik || suspectRecord.no_identitas).trim().toLowerCase()
    : '';
  const sNik = (rawNik && rawNik !== '-' && rawNik !== 'null' && rawNik !== 'undefined') ? rawNik : '';

  if (!sCanonId && sNamesNorm.length === 0 && !sNik) return false;

  const target = extractDocTargetSuspectInfo(metaObj, doc);
  const targetExplicitNamesNorm = Array.from(new Set(target.explicitNames.map(normalizeSuspectNameForMatch).filter(Boolean)));
  const targetLegacyNamesNorm = Array.from(new Set(target.legacyNames.map(normalizeSuspectNameForMatch).filter(Boolean)));
  const allCaseSuspects = Array.isArray(options?.allCaseSuspects) ? options.allCaseSuspects : [];

  // Prioritas 1: Arsip memiliki ID target eksplisit
  if (target.canonicalExplicitIds.length > 0) {
    if (sCanonId && target.canonicalExplicitIds.includes(sCanonId)) {
      return true;
    }

    // Tolak keras jika ID eksplisit tersebut dimiliki oleh tersangka lain pada perkara ini
    const ownedByOtherSuspect = allCaseSuspects.some((other) => {
      if (!other || typeof other !== 'object') return false;
      const otherCanon = canonicalizeSuspectId(other.id);
      if (!otherCanon || otherCanon === sCanonId) return false;
      return target.canonicalExplicitIds.includes(otherCanon);
    });
    if (ownedByOtherSuspect) return false;

    // Jika explicitNames ada dan tidak cocok dengan tersangka ini (misal arsip ber-ID milik Tsk B yg
    // punya target_suspect_name Tsk B tetapi NAMA_TERSANGKA basi Tsk A), tolak keras!
    if (targetExplicitNamesNorm.length > 0) {
      const explicitMatchesThis = targetExplicitNamesNorm.some((en) => sNamesNorm.includes(en)) ||
        (sBaseName && targetExplicitNamesNorm.some((en) => extractBaseSuspectName(en) === sBaseName));
      if (!explicitMatchesThis) return false;
    }

    // Hanya izinkan fallback ke NIK/Nama bila ID eksplisit bersifat legacy/posisional/terlapor
    // atau tidak dikenali sebagai milik tersangka lain saat daftar tersangka perkara diketahui
    const allIdsAreLegacyOrPositional = target.explicitIds.every((eid) =>
      isPositionalSubjectId(eid) || /^ter[-_]/i.test(String(eid || '').trim())
    );
    const isOrphanedKnownCaseId = allCaseSuspects.length > 0 && !ownedByOtherSuspect;
    if (!allIdsAreLegacyOrPositional && !isOrphanedKnownCaseId) {
      return false;
    }
  }

  // Prioritas 2: Kecocokan NIK eksak
  if (sNik && target.niks.length > 0 && target.niks.includes(sNik)) {
    return true;
  }

  // Prioritas 3: Kecocokan nama tersangka ternormalisasi (utamakan explicitNames jika ada)
  const namesToMatch = targetExplicitNamesNorm.length > 0 ? targetExplicitNamesNorm : targetLegacyNamesNorm;
  if (sNamesNorm.length > 0 && namesToMatch.length > 0) {
    if (sNamesNorm.some((sn) => namesToMatch.includes(sn))) {
      return true;
    }
    // Perbandingan nama dasar sebelum Alias/Als./Bin/Binti HANYA jika unik di antara tersangka perkara
    if (sBaseName) {
      const baseCollisionCount = allCaseSuspects.length > 0
        ? allCaseSuspects.filter((cand) => {
            const cBase = extractBaseSuspectName(cand?.nama || cand?.nama_lengkap || cand?.name || '');
            return cBase && cBase === sBaseName;
          }).length
        : 1;
      if (baseCollisionCount <= 1) {
        const matchedByBase = namesToMatch.some((tn) => {
          const tBase = extractBaseSuspectName(tn);
          return tBase && tBase === sBaseName;
        });
        if (matchedByBase) return true;
      }
    }
  }

  // Prioritas 4: Larangan fallback buta
  return false;
}

/**
 * Resolver Per-Subjek Dokumen Arsip Surat Panggilan Ke-1 (SPGL_SAKSI_1 atau SPGL_TSK_1).
 * Prioritas #1: Dokumen arsip bernomor sah yang memiliki targetSubject / meta_values nama/ID
 *               yang cocok (case-insensitive, trimmed) dengan Saksi/Tersangka terpilih.
 * Prioritas #2: Dokumen arsip Panggilan Ke-1 terbaru pada perkara tersebut.
 *
 * @param {Array} archivedDocs - Daftar arsip dokumen perkara aktif (public.documents)
 * @param {'SAKSI'|'TSK'} category - Kategori panggilan ('SAKSI' atau 'TSK')
/**
 * Menyaring arsip dokumen agar terikat ketat pada ID perkara aktif (mencegah kebocoran lintas perkara,
 * misal arsip UJI-02 tidak pernah ikut dicocokkan saat memproses UJI-01).
 */
export function filterArchivedDocsForCase(archivedDocs = [], activeCase = null) {
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  if (docs.length === 0) return [];
  const rawCaseId = typeof activeCase === 'string'
    ? activeCase
    : (activeCase && typeof activeCase === 'object' ? (activeCase.id || activeCase.case_id || '') : '');
  const targetCaseId = String(rawCaseId || '').trim();
  if (!targetCaseId) return docs;
  return docs.filter((doc) => {
    if (!doc || typeof doc !== 'object') return false;
    const docCaseId = String(doc.case_id || '').trim();
    if (!docCaseId) return true;
    if (docCaseId === targetCaseId) return true;
    if (activeCase && typeof activeCase === 'object') {
      return isDocumentLinkedToCase(doc, activeCase);
    }
    return false;
  });
}

/**
 * Mencari arsip Surat Panggilan Ke-1 (Saksi atau Tersangka) berdasarkan subjek target.
 * @param {Array} archivedDocs - Daftar dokumen arsip perkara
 * @param {'SAKSI'|'TSK'} category - Kategori panggilan
 * @param {object|string|null} targetSubject - Objek subjek terpilih atau nama subjek
 */
export function resolveFirstSummonsDocForSubject(archivedDocs = [], category = 'SAKSI', targetSubject = null, activeCase = null) {
  const caseScopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);
  const isSaksiCat = String(category || '').toUpperCase().includes('SAKSI');
  const targetId = (targetSubject && typeof targetSubject === 'object' && targetSubject.id)
    ? String(targetSubject.id).trim()
    : '';
  const rawTargetName = typeof targetSubject === 'string'
    ? targetSubject
    : (targetSubject?.nama || targetSubject?.nama_lengkap || targetSubject?.name || '');
  const targetName = String(rawTargetName || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const normalizeNameStr = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const isFirstCallArchive = (doc) => {
    if (!doc || typeof doc !== 'object') return false;
    const rawCode = String(doc.template_code || doc.code || doc.document_type || doc.original_template_code || '').toUpperCase().trim();
    const rawTitle = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
    const canon = toCanonicalMindikCode(rawCode, rawTitle);

    const isExplicitSecond =
      canon === 'SPGL_SAKSI_2' ||
      canon === 'SPGL_TSK_2' ||
      /(?:^|_)2$/.test(rawCode) ||
      /\b(KE[-\s]?2|KEDUA|II)\b/.test(rawTitle);
    if (isExplicitSecond) return false;

    if (isSaksiCat) {
      if (canon === 'SPGL_SAKSI_1' || rawCode === 'SPGL_SAKSI_1' || rawCode === 'SPGL_SAKSI' || rawCode === 'SURAT_PANGGILAN_SAKSI_1' || rawCode === 'PANGGILAN_SAKSI_1') {
        return true;
      }
      if (rawTitle.includes('PANGGILAN') && rawTitle.includes('SAKSI')) {
        return true;
      }
      return false;
    } else {
      if (canon === 'SPGL_TSK_1' || rawCode === 'SPGL_TSK_1' || rawCode === 'SPGL_TSK' || rawCode === 'SURAT_PANGGILAN_TERSANGKA_1' || rawCode === 'PANGGILAN_TSK_1') {
        return true;
      }
      if (rawTitle.includes('PANGGILAN') && (rawTitle.includes('TERSANGKA') || rawTitle.includes('TSK'))) {
        return true;
      }
      return false;
    }
  };

  const candidates = caseScopedDocs
    .filter(isFirstCallArchive)
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      const targetInfo = extractDocTargetSuspectInfo(mv);
      const docSubjectNames = new Set(targetInfo.names.map(normalizeNameStr).filter(Boolean));
      [
        doc.target_subject,
        doc.target_suspect_name,
        mv.target_subject,
        mv.target_subject_name,
        mv.target_suspect_name,
        mv.NAMA_SAKSI,
        mv.nama_saksi,
        mv.SAKSI_NAMA,
        mv.saksi_nama,
        mv.NAMA_TERSANGKA,
        mv.nama_tersangka,
        mv.TERSANGKA_NAMA,
        mv.tersangka_nama,
        mv.NAMA_TSK,
        mv.nama_tsk,
        mv.NAMA_DIPANGGIL,
        mv.nama_dipanggil,
        mv.SUBJEK_NAMA,
        mv.subjek_nama
      ].forEach((n) => {
        const cleanN = normalizeNameStr(n);
        if (cleanN && cleanN !== '-' && cleanN !== 'null' && cleanN !== 'undefined') {
          docSubjectNames.add(cleanN);
        }
      });

      const primaryDocSubjectName =
        mv.target_subject_name ||
        mv.target_suspect_name ||
        (isSaksiCat ? (mv.NAMA_SAKSI || mv.SAKSI_NAMA) : (mv.NAMA_TERSANGKA || mv.NAMA_TSK || mv.TERSANGKA_NAMA)) ||
        mv.NAMA_DIPANGGIL ||
        mv.target_subject ||
        '';

      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate || (ext.rawDocDate ? formatTanggalIndonesia(ext.rawDocDate) : ''),
        targetIds: targetInfo.ids,
        subjectNames: Array.from(docSubjectNames),
        subjectDisplayName: String(primaryDocSubjectName || '').trim()
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (candidates.length === 0) {
    return {
      found: false,
      matchedBySubject: false,
      doc: null,
      docNo: '',
      rawDocDate: '',
      formattedDocDate: '',
      subjectName: rawTargetName || ''
    };
  }

  // Prioritas 1: Cocok ID subjek
  if (targetId) {
    for (let i = candidates.length - 1; i >= 0; i--) {
      if (candidates[i].targetIds.includes(targetId)) {
        return {
          found: true,
          matchedBySubject: true,
          doc: candidates[i].doc,
          docNo: candidates[i].docNo,
          rawDocDate: candidates[i].rawDocDate,
          formattedDocDate: candidates[i].formattedDocDate,
          subjectName: candidates[i].subjectDisplayName || rawTargetName || ''
        };
      }
    }
  }

  // Prioritas 2: Cocok nama subjek (case-insensitive, trimmed)
  if (targetName) {
    for (let i = candidates.length - 1; i >= 0; i--) {
      if (candidates[i].subjectNames.includes(targetName)) {
        return {
          found: true,
          matchedBySubject: true,
          doc: candidates[i].doc,
          docNo: candidates[i].docNo,
          rawDocDate: candidates[i].rawDocDate,
          formattedDocDate: candidates[i].formattedDocDate,
          subjectName: candidates[i].subjectDisplayName || rawTargetName || ''
        };
      }
    }
  }

  // Prioritas 3 (Fallback): Jika belum ada match spesifik nama, ambil arsip Panggilan Ke-1 terbaru pada perkara tersebut
  const latest = candidates[candidates.length - 1];
  return {
    found: true,
    matchedBySubject: !targetName && !targetId,
    doc: latest.doc,
    docNo: latest.docNo,
    rawDocDate: latest.rawDocDate,
    formattedDocDate: latest.formattedDocDate,
    subjectName: latest.subjectDisplayName || rawTargetName || ''
  };
}

/**
 * Menyuntikkan seluruh variasi ejaan tag Nomor & Tanggal Panggilan Ke-1 (Saksi maupun Tersangka)
 * ke objek target (baik context maupun finalPayload).
 */
export function assignFirstSummonsReferenceTags(targetObj, category = 'SAKSI', docNo = '', formattedDate = '', rawDocDate = '', forFormUi = false) {
  if (!targetObj || typeof targetObj !== 'object') return;
  const isSaksiCat = String(category || '').toUpperCase().includes('SAKSI');
  const cleanNo = isValidOfficialDocNumber(docNo) ? String(docNo).trim() : '';
  const cleanFormattedDate = formattedDate || (rawDocDate ? formatTanggalIndonesia(rawDocDate) : '');
  const dateValueToSet = forFormUi ? (cleanFormattedDate || rawDocDate || '') : cleanFormattedDate;

  const setKeyBoth = (upperKey, val) => {
    if (!val) return;
    targetObj[upperKey] = val;
    targetObj[upperKey.toLowerCase()] = val;
  };

  if (isSaksiCat) {
    const noAliasesSaksi1 = [
      'NO_SPGIL_SAKSI_1',
      'NO_SPGL_SAKSI_1',
      'NOMOR_SPGIL_SAKSI_1',
      'NOMOR_SPGL_SAKSI_1',
      'NOMOR_PANGGILAN_SAKSI_1',
      'NO_PANGGILAN_SAKSI_1',
      'NO_SURAT_PANGGILAN_SAKSI_1',
      'NOMOR_SURAT_PANGGILAN_SAKSI_1'
    ];
    const tglAliasesSaksi1 = [
      'TGL_SPGIL_SAKSI_1',
      'TGL_SPGL_SAKSI_1',
      'TANGGAL_SPGIL_SAKSI_1',
      'TANGGAL_SPGL_SAKSI_1',
      'TANGGAL_PANGGILAN_SAKSI_1',
      'TGL_PANGGILAN_SAKSI_1',
      'TGL_SURAT_PANGGILAN_SAKSI_1',
      'TANGGAL_SURAT_PANGGILAN_SAKSI_1'
    ];
    if (cleanNo) noAliasesSaksi1.forEach((k) => setKeyBoth(k, cleanNo));
    if (dateValueToSet) tglAliasesSaksi1.forEach((k) => setKeyBoth(k, dateValueToSet));
    if (rawDocDate || cleanFormattedDate) {
      assignDecomposedDateTags(targetObj, rawDocDate || cleanFormattedDate, ['SPGIL_SAKSI_1', 'SPGL_SAKSI_1', 'PANGGILAN_SAKSI_1']);
    }
  } else {
    const noAliasesTsk1 = [
      'NO_SPGIL_TSK_1',
      'NO_SPGL_TSK_1',
      'NOMOR_SPGIL_TSK_1',
      'NOMOR_SPGL_TSK_1',
      'NOMOR_PANGGILAN_TSK_1',
      'NO_PANGGILAN_TSK_1',
      'NO_SURAT_PANGGILAN_TSK_1',
      'NOMOR_SURAT_PANGGILAN_TSK_1',
      'NOMOR_PANGGILAN_TERSANGKA_1',
      'NO_PANGGILAN_TERSANGKA_1'
    ];
    const tglAliasesTsk1 = [
      'TGL_SPGIL_TSK_1',
      'TGL_SPGL_TSK_1',
      'TANGGAL_SPGIL_TSK_1',
      'TANGGAL_SPGL_TSK_1',
      'TANGGAL_PANGGILAN_TSK_1',
      'TGL_PANGGILAN_TSK_1',
      'TGL_SURAT_PANGGILAN_TSK_1',
      'TANGGAL_SURAT_PANGGILAN_TSK_1',
      'TANGGAL_PANGGILAN_TERSANGKA_1',
      'TGL_PANGGILAN_TERSANGKA_1'
    ];
    if (cleanNo) noAliasesTsk1.forEach((k) => setKeyBoth(k, cleanNo));
    if (dateValueToSet) tglAliasesTsk1.forEach((k) => setKeyBoth(k, dateValueToSet));
    if (rawDocDate || cleanFormattedDate) {
      assignDecomposedDateTags(targetObj, rawDocDate || cleanFormattedDate, ['SPGIL_TSK_1', 'SPGL_TSK_1', 'PANGGILAN_TSK_1']);
    }
  }
}

/**
 * Mencari arsip Surat Panggilan Ke-2 (Saksi atau Tersangka) untuk rujukan otomatis SPGIL_*_2 pada 005 & 006.
 */
export function resolveSecondSummonsDocForSubject(archivedDocs = [], category = 'SAKSI', targetSubject = null, activeCase = null) {
  const caseScopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);
  const isSaksiCat = String(category || '').toUpperCase().includes('SAKSI');
  const targetId = (targetSubject && typeof targetSubject === 'object' && targetSubject.id)
    ? String(targetSubject.id).trim()
    : '';
  const rawTargetName = typeof targetSubject === 'string'
    ? targetSubject
    : (targetSubject?.nama || targetSubject?.nama_lengkap || targetSubject?.name || '');
  const normalizeNameStr = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const targetName = normalizeNameStr(rawTargetName);

  const isSecondCallArchive = (doc) => {
    if (!doc || typeof doc !== 'object') return false;
    const rawCode = String(doc.template_code || doc.code || doc.document_type || doc.original_template_code || '').toUpperCase().trim();
    const rawTitle = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
    const canon = toCanonicalMindikCode(rawCode, rawTitle);
    if (isSaksiCat) {
      if (canon === 'SPGL_SAKSI_2' || rawCode === 'SPGL_SAKSI_2' || rawCode === 'SURAT_PANGGILAN_SAKSI_2' || rawCode === 'PANGGILAN_SAKSI_2') {
        return true;
      }
      return rawTitle.includes('PANGGILAN') && rawTitle.includes('SAKSI') && /\b(KE[-\s]?2|KEDUA|II|2)\b/.test(rawTitle);
    }
    if (canon === 'SPGL_TSK_2' || rawCode === 'SPGL_TSK_2' || rawCode === 'SURAT_PANGGILAN_TERSANGKA_2' || rawCode === 'PANGGILAN_TSK_2') {
      return true;
    }
    return rawTitle.includes('PANGGILAN') && (rawTitle.includes('TERSANGKA') || rawTitle.includes('TSK')) && /\b(KE[-\s]?2|KEDUA|II|2)\b/.test(rawTitle);
  };

  const candidates = caseScopedDocs
    .filter(isSecondCallArchive)
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      const targetInfo = extractDocTargetSuspectInfo(mv);
      const ids = new Set(targetInfo.ids);
      if (doc.target_suspect_id) ids.add(String(doc.target_suspect_id).trim());
      if (doc.suspect_id) ids.add(String(doc.suspect_id).trim());
      const names = new Set(targetInfo.names.map(normalizeNameStr).filter(Boolean));
      [doc.target_subject, doc.target_suspect_name, mv.NAMA_SAKSI, mv.NAMA_TERSANGKA, mv.NAMA_TSK, mv.NAMA_DIPANGGIL]
        .forEach((n) => {
          const clean = normalizeNameStr(n);
          if (clean && clean !== '-' && clean !== 'null' && clean !== 'undefined') names.add(clean);
        });
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate || (ext.rawDocDate ? formatTanggalIndonesia(ext.rawDocDate) : ''),
        targetIds: Array.from(ids),
        subjectNames: Array.from(names)
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (candidates.length === 0) {
    return { found: false, matchedBySubject: false, doc: null, docNo: '', rawDocDate: '', formattedDocDate: '' };
  }
  if (targetId) {
    for (let i = candidates.length - 1; i >= 0; i--) {
      if (candidates[i].targetIds.includes(targetId)) {
        return { found: true, matchedBySubject: true, ...candidates[i] };
      }
    }
  }
  if (targetName) {
    for (let i = candidates.length - 1; i >= 0; i--) {
      if (candidates[i].subjectNames.includes(targetName)) {
        return { found: true, matchedBySubject: true, ...candidates[i] };
      }
    }
  }
  const latest = candidates[candidates.length - 1];
  return { found: true, matchedBySubject: !targetName && !targetId, ...latest };
}

/**
 * Menyuntikkan variasi ejaan tag Nomor & Tanggal Panggilan Ke-2 (SPGIL_*_2 & SPGL_*_2).
 */
export function assignSecondSummonsReferenceTags(targetObj, category = 'SAKSI', docNo = '', formattedDate = '', rawDocDate = '', forFormUi = false) {
  if (!targetObj || typeof targetObj !== 'object') return;
  const isSaksiCat = String(category || '').toUpperCase().includes('SAKSI');
  const cleanNo = isValidOfficialDocNumber(docNo) ? String(docNo).trim() : '';
  const cleanFormattedDate = formattedDate || (rawDocDate ? formatTanggalIndonesia(rawDocDate) : '');
  const dateValueToSet = forFormUi ? (cleanFormattedDate || rawDocDate || '') : cleanFormattedDate;
  const setKeyBoth = (upperKey, val) => {
    if (!val) return;
    targetObj[upperKey] = val;
    targetObj[upperKey.toLowerCase()] = val;
  };
  if (isSaksiCat) {
    const noAliases = ['NO_SPGIL_SAKSI_2', 'NO_SPGL_SAKSI_2', 'NOMOR_SPGIL_SAKSI_2', 'NOMOR_SPGL_SAKSI_2', 'NO_PANGGILAN_SAKSI_2', 'NOMOR_PANGGILAN_SAKSI_2'];
    const tglAliases = ['TGL_SPGIL_SAKSI_2', 'TGL_SPGL_SAKSI_2', 'TANGGAL_SPGIL_SAKSI_2', 'TANGGAL_SPGL_SAKSI_2', 'TGL_PANGGILAN_SAKSI_2', 'TANGGAL_PANGGILAN_SAKSI_2'];
    if (cleanNo) noAliases.forEach((k) => setKeyBoth(k, cleanNo));
    if (dateValueToSet) tglAliases.forEach((k) => setKeyBoth(k, dateValueToSet));
  } else {
    const noAliases = ['NO_SPGIL_TSK_2', 'NO_SPGL_TSK_2', 'NOMOR_SPGIL_TSK_2', 'NOMOR_SPGL_TSK_2', 'NO_PANGGILAN_TSK_2', 'NOMOR_PANGGILAN_TSK_2', 'NO_PANGGILAN_TERSANGKA_2'];
    const tglAliases = ['TGL_SPGIL_TSK_2', 'TGL_SPGL_TSK_2', 'TANGGAL_SPGIL_TSK_2', 'TANGGAL_SPGL_TSK_2', 'TGL_PANGGILAN_TSK_2', 'TANGGAL_PANGGILAN_TSK_2', 'TANGGAL_PANGGILAN_TERSANGKA_2'];
    if (cleanNo) noAliases.forEach((k) => setKeyBoth(k, cleanNo));
    if (dateValueToSet) tglAliases.forEach((k) => setKeyBoth(k, dateValueToSet));
  }
}

/**
 * Mendeteksi apakah dokumen arsip merupakan Pencabutan Penetapan Tersangka (S-4.3).
 */
export function isTapRevocationDoc(doc = {}) {
  if (!doc || typeof doc !== 'object') return false;
  const rawCode = String(doc.template_code || doc.code || doc.original_template_code || '').toUpperCase().trim();
  const rawTitle = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawCode, rawTitle);
  return (
    rawCode === 'S-4.3' ||
    rawCode === 'S_4_3' ||
    rawCode === 'S4.3' ||
    rawCode.includes('CABUT_TAP_TSK') ||
    rawCode.includes('PENCABUTAN_TAP_TSK') ||
    rawCode.includes('PENCABUTAN_PENETAPAN_TERSANGKA') ||
    canon.includes('CABUT_TAP_TSK') ||
    canon.includes('PENCABUTAN_TAP_TSK') ||
    (rawTitle.includes('PENCABUTAN') && rawTitle.includes('PENETAPAN TERSANGKA'))
  );
}

/**
 * Mengaudit seluruh arsip TAP_TSK aktif (yang belum dicabut oleh S-4.3 lebih baru)
 * milik 1 tersangka tertentu pada 1 perkara.
 * Aturan keras: 1 tersangka dalam 1 perkara maksimal memiliki 1 TAP_TSK aktif.
 */
export function inspectSuspectActiveTapDocs(archivedDocs = [], suspectRecord = null, activeCase = null, options = {}) {
  const empty = {
    activeTapDocs: [],
    hasExistingActiveTap: false,
    duplicateTapConflict: false,
    existingTap: null,
    duplicates: [],
    blockDuplicateIssueMessage: '',
    duplicateConflictMessage: ''
  };
  if (!suspectRecord) return empty;
  const scopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);
  if (scopedDocs.length === 0) return empty;

  const normalizeName = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const sId = (typeof suspectRecord === 'object' && suspectRecord.id)
    ? String(suspectRecord.id).trim()
    : '';
  const sName = normalizeName(
    typeof suspectRecord === 'string'
      ? suspectRecord
      : (suspectRecord.nama || suspectRecord.nama_lengkap || suspectRecord.name || '')
  );
  if (!sId && !sName) return empty;

  const allCaseSuspects = Array.isArray(options?.allCaseSuspects)
    ? options.allCaseSuspects
    : (activeCase && typeof activeCase === 'object'
      ? hydrateCaseTersangkaList(activeCase, [])
      : []);
  const matchOpts = { allCaseSuspects };

  let latestRevocationTs = -Infinity;
  for (const doc of scopedDocs) {
    if (!isTapRevocationDoc(doc)) continue;
    const ext = extractArchivedDocNumberAndDate(doc);
    if (!isValidOfficialDocNumber(ext.docNo)) continue;
    if (doesArchiveDocMatchSuspect(doc, ext.metaObj || {}, suspectRecord, matchOpts)) {
      const ts = new Date(doc.created_at || ext.rawDocDate || 0).getTime();
      if (Number.isFinite(ts) && ts > latestRevocationTs) {
        latestRevocationTs = ts;
      }
    }
  }

  const matchedTaps = scopedDocs
    .filter((doc) => isTapTskArchiveDoc(doc))
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      const target = extractDocTargetSuspectInfo(mv, doc);
      const ts = new Date(doc.created_at || ext.rawDocDate || 0).getTime();
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate || (ext.rawDocDate ? formatTanggalIndonesia(ext.rawDocDate) : ''),
        metaObj: mv,
        target,
        ts: Number.isFinite(ts) ? ts : 0
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo) && doesArchiveDocMatchSuspect(entry.doc, entry.metaObj, suspectRecord, matchOpts))
    .filter((entry) => latestRevocationTs === -Infinity || entry.ts > latestRevocationTs)
    .sort((a, b) => a.ts - b.ts);

  // Deduplikasi baris yang merujuk ID dokumen atau nomor surat identik (ambil versi terbaru)
  const dedupByKey = new Map();
  for (const entry of matchedTaps) {
    const normNo = String(entry.docNo || '').trim().toUpperCase();
    const key = normNo ? `no:${normNo}` : (entry.doc?.id ? `id:${entry.doc.id}` : `dt:${entry.rawDocDate}`);
    dedupByKey.set(key, entry);
  }
  const dedupedActive = Array.from(dedupByKey.values()).sort((a, b) => a.ts - b.ts);

  const duplicates = dedupedActive.map((e) => ({
    id: e.doc?.id || '',
    docNo: e.docNo,
    rawDocDate: e.rawDocDate,
    formattedDocDate: e.formattedDocDate
  }));
  const hasExistingActiveTap = dedupedActive.length >= 1;
  const duplicateTapConflict = dedupedActive.length > 1;
  const latest = dedupedActive[dedupedActive.length - 1] || null;
  const dupListText = duplicates
    .map((d) => `${d.docNo}${d.formattedDocDate ? ` (${d.formattedDocDate})` : ''}`)
    .join('; ');

  return {
    activeTapDocs: dedupedActive,
    hasExistingActiveTap,
    duplicateTapConflict,
    existingTap: dedupedActive.length === 1 ? dedupedActive[0] : null,
    duplicates,
    blockDuplicateIssueMessage: latest
      ? `Tersangka ini sudah memiliki Penetapan Tersangka (TAP_TSK) aktif pada perkara ini (${latest.docNo}, ${latest.formattedDocDate || latest.rawDocDate || '-'}). Satu tersangka dalam satu perkara tidak boleh memiliki lebih dari satu TAP_TSK.`
      : '',
    duplicateConflictMessage: duplicateTapConflict
      ? `Terdeteksi anomali data: ditemukan ${dedupedActive.length} arsip Penetapan Tersangka (TAP_TSK) aktif untuk tersangka yang sama (${dupListText}). Bersihkan arsip TAP_TSK duplikat pada Arsip Perkara sebelum menerbitkan dokumen turunan.`
      : ''
  };
}

/**
 * Sumber kebenaran tunggal siklus status Tersangka berbasis arsip TAP_TSK aktif:
 * - 0 arsip TAP_TSK untuk tersangka ini -> `Menunggu S.Tap.Tsk`
 * - Tepat 1 arsip TAP_TSK aktif -> `Tersangka Resmi (Terbit S.Tap.Tsk)` beserta nomor & tanggal
 * - >= 2 arsip TAP_TSK aktif pada tersangka yang sama -> `DUPLICATE_TAP_CONFLICT`
 */
export function getSuspectTapStatus(suspectRecord = null, archivedDocs = [], activeCase = null) {
  const inspection = inspectSuspectActiveTapDocs(archivedDocs, suspectRecord, activeCase);
  if (inspection.duplicateTapConflict) {
    return {
      statusCode: 'DUPLICATE_TAP_CONFLICT',
      isEstablished: false,
      hasActiveTap: false,
      duplicateTapConflict: true,
      badgeLabel: 'Konflik Duplikat S.Tap.Tsk',
      tapDocNo: '',
      tapDocDate: '',
      tapDoc: null,
      duplicateTapDocs: inspection.duplicates,
      message: inspection.duplicateConflictMessage
    };
  }
  if (inspection.existingTap) {
    return {
      statusCode: 'ESTABLISHED',
      isEstablished: true,
      hasActiveTap: true,
      duplicateTapConflict: false,
      badgeLabel: 'Tersangka Resmi (Terbit S.Tap.Tsk)',
      tapDocNo: inspection.existingTap.docNo,
      tapDocDate: inspection.existingTap.formattedDocDate || inspection.existingTap.rawDocDate || '',
      tapDoc: inspection.existingTap.doc,
      duplicateTapDocs: [],
      message: ''
    };
  }
  const namaLabel = typeof suspectRecord === 'string'
    ? suspectRecord
    : (suspectRecord?.nama || suspectRecord?.nama_lengkap || suspectRecord?.name || 'Tersangka');
  return {
    statusCode: 'WAITING_TAP_TSK',
    isEstablished: false,
    hasActiveTap: false,
    duplicateTapConflict: false,
    badgeLabel: 'Menunggu S.Tap.Tsk',
    tapDocNo: '',
    tapDocDate: '',
    tapDoc: null,
    duplicateTapDocs: [],
    message: `Tersangka "${namaLabel}" masih berstatus Menunggu S.Tap.Tsk. Buat dan simpan Surat Ketetapan Penetapan Tersangka (TAP_TSK) untuk tersangka ini terlebih dahulu.`
  };
}

/**
 * Resolver 4-Lapis Dokumen Arsip Per-Tersangka (TAP_TSK, SPRIN_KAP, SPRIN_HAN).
 * Memastikan tersangka ke-1..ke-5 tidak pernah tertukar/mewarisi nomor milik tersangka lain.
 * Khusus TAP_TSK: bila ditemukan >1 arsip aktif untuk 1 tersangka yang sama, tandai duplicateTapConflict: true
 * tanpa menebak/mengisi otomatis.
 */
export function resolvePerSuspectDocuments(suspectList = [], archivedDocs = [], docCategory = 'TAP_TSK', activeCase = null) {
  const validSuspects = Array.isArray(suspectList) ? suspectList : [];
  if (validSuspects.length === 0) return [];

  const pickVal = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null) {
        const s = String(v).trim();
        if (s !== '' && s !== '-' && s !== 'null' && s !== 'undefined') return s;
      }
    }
    return '';
  };

  const matchingDocs = filterArchivedDocsForCase(archivedDocs, activeCase)
    .filter((doc) => {
      if (!doc) return false;
      const rawUp = String(doc.template_code || doc.code || doc.document_type || '').toUpperCase().trim();
      const canon = toCanonicalMindikCode(rawUp, doc.doc_title || doc.title || doc.document_name || '');
      if (docCategory === 'TAP_TSK') return isTapTskArchiveDoc(doc);
      if (docCategory === 'SPRIN_KAP') return canon === 'SPRIN_KAP_DAN_BA' || rawUp === 'SPRIN_KAP' || rawUp === 'SP_KAP';
      if (docCategory === 'SPRIN_HAN') return canon === 'SPRIN_HAN_DAN_BA' || rawUp === 'SPRIN_HAN' || rawUp === 'SP_HAN';
      if (docCategory === 'PERPANJANGAN_PU') {
        return canon === 'SPRIN_PANJANG_HAN_40_KN_DAN_BA' || canon === 'MINTA_PANJANG_HAN_40_KN' || rawUp.includes('PANJANG_HAN_40') || rawUp.includes('PERPANJANGAN_HAN_PU');
      }
      if (docCategory === 'PERPANJANGAN_PN1') {
        return canon === 'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA' || canon === 'MINTA_PANJANG_HAN_30_KPN1' || rawUp.includes('KPN1') || rawUp.includes('PN_1') || rawUp.includes('PN1');
      }
      if (docCategory === 'PERPANJANGAN_PN2') {
        return canon === 'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA' || canon === 'MINTA_PANJANG_HAN_30_KPN2' || rawUp.includes('KPN2') || rawUp.includes('PN_2') || rawUp.includes('PN2');
      }
      return false;
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      const target = extractDocTargetSuspectInfo(mv, doc);
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate,
        metaObj: mv,
        target
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  const results = new Array(validSuspects.length).fill(null);
  const claimedDocIndices = new Set();

  // Pass 1: Pencocokan deterministik Prioritas 1 (ID eksak eksklusif) -> Prioritas 2 (arsip lama tanpa ID: NIK/nama eksak)
  validSuspects.forEach((s, idx) => {
    if (!s || typeof s !== 'object') {
      results[idx] = { docNo: '', rawDocDate: '', formattedDocDate: '', metaObj: {} };
      return;
    }

    // Aturan keras TAP_TSK: 1 tersangka maksimal 1 TAP_TSK aktif per perkara.
    // Bila terdeteksi >1 arsip TAP_TSK aktif untuk tersangka yang sama, tandai konflik & JANGAN mengisi otomatis.
    // Bila 0 arsip cocok untuk tersangka ini, JANGAN mencuri arsip milik tersangka lain atau melakukan fallback buta.
    if (docCategory === 'TAP_TSK') {
      const tapInspection = inspectSuspectActiveTapDocs(archivedDocs, s, activeCase, { allCaseSuspects: validSuspects });
      if (tapInspection.duplicateTapConflict) {
        results[idx] = {
          docNo: '',
          rawDocDate: '',
          formattedDocDate: '',
          metaObj: {},
          ambiguous: true,
          duplicateTapConflict: true,
          duplicateTapDocs: tapInspection.duplicates,
          duplicateTapMessage: tapInspection.duplicateConflictMessage
        };
        return;
      }
      if (tapInspection.existingTap) {
        const matchedIdx = matchingDocs.findIndex((m) =>
          (m.doc?.id && tapInspection.existingTap.doc?.id && m.doc.id === tapInspection.existingTap.doc.id) ||
          m.docNo === tapInspection.existingTap.docNo
        );
        if (matchedIdx >= 0) claimedDocIndices.add(matchedIdx);
        results[idx] = {
          docNo: tapInspection.existingTap.docNo,
          rawDocDate: tapInspection.existingTap.rawDocDate,
          formattedDocDate: tapInspection.existingTap.formattedDocDate,
          metaObj: tapInspection.existingTap.metaObj || {},
          ambiguous: false,
          duplicateTapConflict: false,
          duplicateTapDocs: []
        };
        return;
      }
      // Prioritas 4a: Properti TAP pada objek tersangka sendiri (tap_tsk_no / nomor_sp_tap / no_sp_tap_tsk)
      const rowTapNo = pickVal(
        s.tap_tsk_no,
        s.nomor_sp_tap,
        s.no_sp_tap_tsk,
        s.no_tap_tsk,
        s.no_stap_tsk,
        s.no_sp_tap,
        s.nomor_sptap,
        s.no_sptap_tsk
      );
      const rowTapDate = pickVal(
        s.tap_tsk_tgl,
        s.tanggal_sp_tap,
        s.tgl_sp_tap_tsk,
        s.tgl_tap_tsk,
        s.tgl_stap_tsk,
        s.tgl_sp_tap,
        s.tanggal_sptap,
        s.tgl_sptap_tsk
      );
      if (rowTapNo && isValidOfficialDocNumber(rowTapNo)) {
        results[idx] = {
          docNo: rowTapNo,
          rawDocDate: rowTapDate,
          formattedDocDate: rowTapDate ? formatTanggalIndonesia(rowTapDate) : '',
          metaObj: {},
          ambiguous: false,
          duplicateTapConflict: false,
          duplicateTapDocs: []
        };
        return;
      }
      // Prioritas 4b: Fallback arsip TAP_TSK tunggal level perkara HANYA jika perkara memiliki tepat 1 tersangka
      // dan arsip lama tersebut tidak menyimpan ID/nama target milik orang lain.
      if (validSuspects.length === 1 && matchingDocs.length === 1) {
        const lone = matchingDocs[0];
        if (
          lone &&
          lone.target.explicitIds.length === 0 &&
          lone.target.explicitNames.length === 0 &&
          lone.target.legacyNames.length === 0 &&
          lone.target.niks.length === 0
        ) {
          claimedDocIndices.add(0);
          results[idx] = {
            docNo: lone.docNo,
            rawDocDate: lone.rawDocDate,
            formattedDocDate: lone.formattedDocDate,
            metaObj: lone.metaObj || {},
            ambiguous: false,
            duplicateTapConflict: false,
            duplicateTapDocs: []
          };
          return;
        }
      }
      results[idx] = {
        docNo: '',
        rawDocDate: '',
        formattedDocDate: '',
        metaObj: {},
        ambiguous: false,
        duplicateTapConflict: false,
        duplicateTapDocs: []
      };
      return;
    }

    // Non-TAP_TSK: gunakan pencocokan eksklusif Prioritas 1 (ID) -> Prioritas 2 (arsip lama tanpa ID: NIK/nama)
    const strictMatches = [];
    for (let k = matchingDocs.length - 1; k >= 0; k--) {
      if (doesArchiveDocMatchSuspect(matchingDocs[k].doc, matchingDocs[k].metaObj, s)) {
        strictMatches.push(k);
      }
    }
    if (strictMatches.length > 0) {
      const k = strictMatches[0];
      claimedDocIndices.add(k);
      results[idx] = {
        docNo: matchingDocs[k].docNo,
        rawDocDate: matchingDocs[k].rawDocDate,
        formattedDocDate: matchingDocs[k].formattedDocDate,
        metaObj: matchingDocs[k].metaObj || {},
        ambiguous: strictMatches.length > 1
      };
      return;
    }

    // Lapis 3: Kolom langsung milik baris public.case_suspects tersangka ini
    let rowNo = '';
    let rowDate = '';
    if (docCategory === 'SPRIN_KAP') {
      rowNo = pickVal(s.no_sprin_kap, s.nomor_sprin_kap);
      rowDate = pickVal(s.tgl_sprin_kap, s.tanggal_sprin_kap);
    } else if (docCategory === 'SPRIN_HAN') {
      rowNo = pickVal(s.no_sprin_han, s.nomor_sprin_han);
      rowDate = pickVal(s.tgl_sprin_han, s.tanggal_sprin_han);
    } else if (docCategory === 'PERPANJANGAN_PU') {
      rowNo = pickVal(s.no_perpanjangan_pu, s.no_panjang_han_kn, s.no_sprin_han_kn);
      rowDate = pickVal(s.tgl_perpanjangan_pu, s.tgl_panjang_han_kn, s.tgl_sprin_han_kn);
    } else if (docCategory === 'PERPANJANGAN_PN1') {
      rowNo = pickVal(s.no_perpanjangan_pn_1, s.no_sprin_han_pn_1, s.no_tap_han_pn_1);
      rowDate = pickVal(s.tgl_perpanjangan_pn_1, s.tgl_sprin_han_pn_1, s.tgl_tap_han_pn_1);
    } else if (docCategory === 'PERPANJANGAN_PN2') {
      rowNo = pickVal(s.no_perpanjangan_pn_2, s.no_sprin_han_pn_2, s.no_tap_han_pn_2);
      rowDate = pickVal(s.tgl_perpanjangan_pn_2, s.tgl_sprin_han_pn_2, s.tgl_tap_han_pn_2);
    }
    if (rowNo && isValidOfficialDocNumber(rowNo)) {
      matchingDocs.forEach((m, k) => {
        if (m.docNo === rowNo) claimedDocIndices.add(k);
      });
      const matchedByNo = matchingDocs.find(m => m.docNo === rowNo);
      const effDate = rowDate || matchedByNo?.rawDocDate || '';
      results[idx] = {
        docNo: rowNo,
        rawDocDate: effDate,
        formattedDocDate: effDate ? formatTanggalIndonesia(effDate) : '',
        metaObj: matchedByNo?.metaObj || {}
      };
    }
  });

  // Pass 2: Larangan fallback buta untuk TAP_TSK dan perkara multi-tersangka (>1 tersangka).
  // Hanya izinkan fallback arsip tunggal tanpa target sama sekali pada perkara 1 tersangka non-TAP.
  validSuspects.forEach((s, idx) => {
    if (results[idx] !== null) return;
    const candidate = (docCategory !== 'TAP_TSK' && validSuspects.length === 1) ? matchingDocs[0] : null;
    const isUnclaimedSingleLegacy = candidate &&
      !claimedDocIndices.has(0) &&
      candidate.target.explicitIds.length === 0 &&
      candidate.target.names.length === 0;

    if (isUnclaimedSingleLegacy) {
      claimedDocIndices.add(0);
      results[idx] = {
        docNo: candidate.docNo,
        rawDocDate: candidate.rawDocDate,
        formattedDocDate: candidate.formattedDocDate,
        metaObj: candidate.metaObj || {}
      };
    } else {
      results[idx] = { docNo: '', rawDocDate: '', formattedDocDate: '', metaObj: {} };
    }
  });

  return results;
}

/**
 * Mengisi tag terindeks TSK_1..6 / TERSANGKA_1..6 / NOMOR_TAP_TSK_1..6 serta SPRIN_KAP & SPRIN_HAN per tersangka,
 * sekaligus membangun objek loop {#TERSANGKA} & {#DASAR_TAP_TSK} lengkap beserta tata bahasa tunggal/jamak.
 */
export function buildEnrichedSuspectLoopEntry(s, idx = 0) {
  const norm = normalizeSubjectRecord(s, idx, 'Tersangka') || s || {};
  const noStr = String(idx + 1);
  const hurufStr = String.fromCharCode(97 + (idx % 26));
  const hurufKapStr = hurufStr.toUpperCase();
  const romanOrder = idx === 0 ? 'I' : idx === 1 ? 'II' : idx === 2 ? 'III' : idx === 3 ? 'IV' : idx === 4 ? 'V' : idx === 5 ? 'VI' : noStr;
  const namaVal = norm.nama || s?.nama || '';
  const nikVal = norm.nik || s?.nik || '';
  const wnVal = norm.kewarganegaraan || s?.kewarganegaraan || 'Indonesia';
  const jkVal = norm.jenis_kelamin || s?.jenis_kelamin || 'Laki-laki';
  const sTglLahirRaw = s?.tgl_lahir || s?.tanggal_lahir || norm.tgl_lahir || '';
  const formattedTglLahir = formatTanggalIndonesia(sTglLahirRaw) || norm.tgl_lahir || '';
  const tempatLahirVal = norm.tempat_lahir || s?.tempat_lahir || '';
  const ttlVal = norm.ttl || ((tempatLahirVal && formattedTglLahir) ? `${tempatLahirVal}, ${formattedTglLahir}` : (s?.ttl || s?.pob_dob || tempatLahirVal || ''));
  const rawUmurVal = norm.umur || s?.umur || '';
  const umurVal = rawUmurVal ? (String(rawUmurVal).includes('Tahun') ? String(rawUmurVal) : `${rawUmurVal} Tahun`) : '';
  const kerjaVal = norm.pekerjaan || s?.pekerjaan || '';
  const didikVal = norm.pendidikan || s?.pendidikan || '';
  const agamaVal = norm.agama || s?.agama || '';
  const kawinVal = norm.status_pernikahan || s?.status_pernikahan || s?.status_kawin || s?.marital_status || '';
  const alamatVal = norm.alamat || s?.alamat || '';

  const tapNo = s?.nomor_sp_tap || s?.no_sp_tap_tsk || s?.tap_tsk_no || s?.no_tap_tsk || s?.no_stap_tsk || norm.nomor_sp_tap || '';
  const tapTgl = s?.tanggal_sp_tap || s?.tgl_sp_tap_tsk || s?.tap_tsk_tgl || s?.tgl_tap_tsk || s?.tgl_stap_tsk || norm.tanggal_sp_tap || '';
  const kapNo = s?.no_sprin_kap || s?.no_sp_kap || norm.no_sprin_kap || '';
  const kapTgl = s?.tgl_sprin_kap || s?.tgl_sp_kap || norm.tgl_sprin_kap || '';
  const hanNo = s?.no_sprin_han || norm.no_sprin_han || '';
  const hanTgl = s?.tgl_sprin_han || norm.tgl_sprin_han || '';
  const mulaiDitahanVal = s?.mulai_ditahan || s?.MULAI_DITAHAN || hanTgl || '';
  const akhirDitahanVal = s?.akhir_ditahan || s?.AKHIR_DITAHAN || s?.tanggal_akhir_han_penyidik || '';
  const tglAkhirHanPenyidikVal = s?.tanggal_akhir_han_penyidik || s?.tgl_akhir_han_penyidik || akhirDitahanVal || '';
  const puNo = s?.no_perpanjangan_pu || s?.no_sprin_han_kn || s?.no_panjang_han_kn || '';
  const puTgl = s?.tgl_perpanjangan_pu || s?.tgl_sprin_han_kn || s?.tgl_panjang_han_kn || '';
  const pn1No = s?.no_perpanjangan_pn_1 || s?.no_sprin_han_pn_1 || s?.no_tap_han_pn_1 || '';
  const pn1Tgl = s?.tgl_perpanjangan_pn_1 || s?.tgl_sprin_han_pn_1 || s?.tgl_tap_han_pn_1 || '';
  const pn2No = s?.no_perpanjangan_pn_2 || s?.no_sprin_han_pn_2 || s?.no_tap_han_pn_2 || '';
  const pn2Tgl = s?.tgl_perpanjangan_pn_2 || s?.tgl_sprin_han_pn_2 || s?.tgl_tap_han_pn_2 || '';
  const tglMulaiJangHanPuVal = s?.tgl_mulai_jang_han_pu || s?.TGL_MULAI_JANG_HAN_PU || '';
  const tglAkhirHanPuVal = s?.tgl_akhir_han_pu || s?.TGL_AKHIR_HAN_PU || '';
  const tglMulaiJangHanPn1Val = s?.tgl_mulai_jang_han_pn1 || s?.TGL_MULAI_JANG_HAN_PN1 || '';
  const tglAkhirHanPn1Val = s?.tgl_akhir_han_pn1 || s?.TGL_AKHIR_HAN_PN1 || '';
  const tglMulaiJangHanPn2Val = s?.tgl_mulai_jang_han_pn2 || s?.TGL_MULAI_JANG_HAN_PN2 || '';
  const tglAkhirHanPn2Val = s?.tgl_akhir_han_pn2 || s?.TGL_AKHIR_HAN_PN2 || '';
  const panjangHanKnVal = s?.panjang_han_kn || s?.PANJANG_HAN_KN || s?.no_panjang_han_kn || puNo || '';
  const tapHanPn1Val = s?.tap_han_pn_1 || s?.TAP_HAN_PN_1 || s?.no_tap_han_pn_1 || pn1No || '';
  const tapHanPn2Val = s?.tap_han_pn_2 || s?.TAP_HAN_PN_2 || s?.no_tap_han_pn_2 || pn2No || '';
  const tempatHanVal = s?.tempat_penahanan || s?.TEMPAT_PENAHANAN || s?.tempat_han || s?.TEMPAT_HAN || 'Rumah Tahanan Negara Polres Kolaka Timur';

  return {
    ...s,
    ...norm,
    no: noStr,
    NO: noStr,
    urut: noStr,
    URUT: noStr,
    huruf: hurufStr,
    HURUF: hurufStr,
    huruf_kapital: hurufKapStr,
    HURUF_KAPITAL: hurufKapStr,
    urutan_tersangka: idx + 1,
    URUTAN_TERSANGKA: idx + 1,
    status_tersangka_label: s?.status_tersangka_label || `Tersangka ${romanOrder}`,
    STATUS_TERSANGKA_LABEL: s?.status_tersangka_label || `Tersangka ${romanOrder}`,
    nama: namaVal,
    NAMA: namaVal,
    nama_tersangka: namaVal,
    NAMA_TERSANGKA: namaVal,
    nama_tsk: namaVal,
    NAMA_TSK: namaVal,
    nik: nikVal,
    NIK: nikVal,
    kewarganegaraan: wnVal,
    KEWARGANEGARAAN: wnVal,
    warga_negara: wnVal,
    WARGA_NEGARA: wnVal,
    jenis_kelamin: jkVal,
    JENIS_KELAMIN: jkVal,
    jk: jkVal,
    JK: jkVal,
    tempat_lahir: tempatLahirVal,
    TEMPAT_LAHIR: tempatLahirVal,
    tgl_lahir: formattedTglLahir,
    TGL_LAHIR: formattedTglLahir,
    tanggal_lahir: formattedTglLahir,
    TANGGAL_LAHIR: formattedTglLahir,
    ttl: ttlVal,
    TTL: ttlVal,
    tempat_tanggal_lahir: ttlVal,
    TEMPAT_TANGGAL_LAHIR: ttlVal,
    umur: umurVal,
    UMUR: umurVal,
    usia: umurVal,
    USIA: umurVal,
    pekerjaan: kerjaVal,
    PEKERJAAN: kerjaVal,
    kerja: kerjaVal,
    KERJA: kerjaVal,
    kerja_tsk: kerjaVal,
    KERJA_TSK: kerjaVal,
    pekerjaan_tsk: kerjaVal,
    PEKERJAAN_TSK: kerjaVal,
    pendidikan: didikVal,
    PENDIDIKAN: didikVal,
    pendidikan_terakhir: didikVal,
    PENDIDIKAN_TERAKHIR: didikVal,
    agama: agamaVal,
    AGAMA: agamaVal,
    status_kawin: kawinVal,
    STATUS_KAWIN: kawinVal,
    status_nikah: kawinVal,
    STATUS_NIKAH: kawinVal,
    status_pernikahan: kawinVal,
    STATUS_PERNIKAHAN: kawinVal,
    alamat: alamatVal,
    ALAMAT: alamatVal,
    alamat_tsk: alamatVal,
    ALAMAT_TSK: alamatVal,
    tempat_tinggal: alamatVal,
    TEMPAT_TINGGAL: alamatVal,
    no_sp_tap_tsk: tapNo,
    NO_SP_TAP_TSK: tapNo,
    nomor_sp_tap: tapNo,
    NOMOR_SP_TAP: tapNo,
    nomor_sp_tap_tsk: tapNo,
    NOMOR_SP_TAP_TSK: tapNo,
    no_sp_tap: tapNo,
    NO_SP_TAP: tapNo,
    no_tap_tsk: tapNo,
    NO_TAP_TSK: tapNo,
    nomor_tap_tsk: tapNo,
    NOMOR_TAP_TSK: tapNo,
    no_stap_tsk: tapNo,
    NO_STAP_TSK: tapNo,
    nomor_stap_tsk: tapNo,
    NOMOR_STAP_TSK: tapNo,
    no_s_tap_tsk: tapNo,
    NO_S_TAP_TSK: tapNo,
    nomor_s_tap_tsk: tapNo,
    NOMOR_S_TAP_TSK: tapNo,
    nomor_surat: tapNo,
    NOMOR_SURAT: tapNo,
    tgl_sp_tap_tsk: tapTgl,
    TGL_SP_TAP_TSK: tapTgl,
    tanggal_sp_tap: tapTgl,
    TANGGAL_SP_TAP: tapTgl,
    tanggal_sp_tap_tsk: tapTgl,
    TANGGAL_SP_TAP_TSK: tapTgl,
    tgl_sp_tap: tapTgl,
    TGL_SP_TAP: tapTgl,
    tgl_tap_tsk: tapTgl,
    TGL_TAP_TSK: tapTgl,
    tanggal_tap_tsk: tapTgl,
    TANGGAL_TAP_TSK: tapTgl,
    tgl_stap_tsk: tapTgl,
    TGL_STAP_TSK: tapTgl,
    tanggal_stap_tsk: tapTgl,
    TANGGAL_STAP_TSK: tapTgl,
    tgl_s_tap_tsk: tapTgl,
    TGL_S_TAP_TSK: tapTgl,
    tanggal_s_tap_tsk: tapTgl,
    TANGGAL_S_TAP_TSK: tapTgl,
    tanggal_surat: tapTgl,
    TANGGAL_SURAT: tapTgl,
    no_sprin_kap: kapNo,
    NO_SPRIN_KAP: kapNo,
    no_sp_kap: kapNo,
    NO_SP_KAP: kapNo,
    tgl_sprin_kap: kapTgl,
    TGL_SPRIN_KAP: kapTgl,
    tgl_sp_kap: kapTgl,
    TGL_SP_KAP: kapTgl,
    no_sprin_han: hanNo,
    NO_SPRIN_HAN: hanNo,
    tgl_sprin_han: hanTgl,
    TGL_SPRIN_HAN: hanTgl,
    mulai_ditahan: mulaiDitahanVal,
    MULAI_DITAHAN: mulaiDitahanVal,
    akhir_ditahan: akhirDitahanVal,
    AKHIR_DITAHAN: akhirDitahanVal,
    tanggal_akhir_han_penyidik: tglAkhirHanPenyidikVal,
    TANGGAL_AKHIR_HAN_PENYIDIK: tglAkhirHanPenyidikVal,
    tgl_akhir_han_penyidik: tglAkhirHanPenyidikVal,
    TGL_AKHIR_HAN_PENYIDIK: tglAkhirHanPenyidikVal,
    no_perpanjangan_pu: puNo,
    NO_PERPANJANGAN_PU: puNo,
    no_sprin_han_kn: puNo,
    NO_SPRIN_HAN_KN: puNo,
    no_panjang_han_kn: puNo,
    NO_PANJANG_HAN_KN: puNo,
    tgl_perpanjangan_pu: puTgl,
    TGL_PERPANJANGAN_PU: puTgl,
    tgl_sprin_han_kn: puTgl,
    TGL_SPRIN_HAN_KN: puTgl,
    tanggal_sprin_han_kn: puTgl,
    TANGGAL_SPRIN_HAN_KN: puTgl,
    tgl_panjang_han_kn: puTgl,
    TGL_PANJANG_HAN_KN: puTgl,
    no_perpanjangan_pn_1: pn1No,
    NO_PERPANJANGAN_PN_1: pn1No,
    no_sprin_han_pn_1: pn1No,
    NO_SPRIN_HAN_PN_1: pn1No,
    no_sprin_han_pn1: pn1No,
    NO_SPRIN_HAN_PN1: pn1No,
    no_tap_han_pn_1: tapHanPn1Val,
    NO_TAP_HAN_PN_1: tapHanPn1Val,
    tgl_perpanjangan_pn_1: pn1Tgl,
    TGL_PERPANJANGAN_PN_1: pn1Tgl,
    tgl_sprin_han_pn_1: pn1Tgl,
    TGL_SPRIN_HAN_PN_1: pn1Tgl,
    tanggal_sprin_han_pn_1: pn1Tgl,
    TANGGAL_SPRIN_HAN_PN_1: pn1Tgl,
    tgl_sprin_han_pn1: pn1Tgl,
    TGL_SPRIN_HAN_PN1: pn1Tgl,
    tgl_tap_han_pn_1: pn1Tgl,
    TGL_TAP_HAN_PN_1: pn1Tgl,
    no_perpanjangan_pn_2: pn2No,
    NO_PERPANJANGAN_PN_2: pn2No,
    no_sprin_han_pn_2: pn2No,
    NO_SPRIN_HAN_PN_2: pn2No,
    no_sprin_han_pn2: pn2No,
    NO_SPRIN_HAN_PN2: pn2No,
    no_tap_han_pn_2: tapHanPn2Val,
    NO_TAP_HAN_PN_2: tapHanPn2Val,
    tgl_perpanjangan_pn_2: pn2Tgl,
    TGL_PERPANJANGAN_PN_2: pn2Tgl,
    tgl_sprin_han_pn_2: pn2Tgl,
    TGL_SPRIN_HAN_PN_2: pn2Tgl,
    tanggal_sprin_han_pn_2: pn2Tgl,
    TANGGAL_SPRIN_HAN_PN_2: pn2Tgl,
    tgl_sprin_han_pn2: pn2Tgl,
    TGL_SPRIN_HAN_PN2: pn2Tgl,
    tgl_tap_han_pn_2: pn2Tgl,
    TGL_TAP_HAN_PN_2: pn2Tgl,
    tgl_mulai_jang_han_pu: tglMulaiJangHanPuVal,
    TGL_MULAI_JANG_HAN_PU: tglMulaiJangHanPuVal,
    tanggal_mulai_jang_han_pu: tglMulaiJangHanPuVal,
    TANGGAL_MULAI_JANG_HAN_PU: tglMulaiJangHanPuVal,
    tgl_akhir_han_pu: tglAkhirHanPuVal,
    TGL_AKHIR_HAN_PU: tglAkhirHanPuVal,
    tgl_akhir_jang_han_pu: tglAkhirHanPuVal,
    TGL_AKHIR_JANG_HAN_PU: tglAkhirHanPuVal,
    tanggal_akhir_han_pu: tglAkhirHanPuVal,
    TANGGAL_AKHIR_HAN_PU: tglAkhirHanPuVal,
    tgl_mulai_jang_han_pn1: tglMulaiJangHanPn1Val,
    TGL_MULAI_JANG_HAN_PN1: tglMulaiJangHanPn1Val,
    tgl_mulai_jang_han_pn_1: tglMulaiJangHanPn1Val,
    TGL_MULAI_JANG_HAN_PN_1: tglMulaiJangHanPn1Val,
    tanggal_mulai_jang_han_pn1: tglMulaiJangHanPn1Val,
    TANGGAL_MULAI_JANG_HAN_PN1: tglMulaiJangHanPn1Val,
    tgl_akhir_han_pn1: tglAkhirHanPn1Val,
    TGL_AKHIR_HAN_PN1: tglAkhirHanPn1Val,
    tgl_akhir_han_pn_1: tglAkhirHanPn1Val,
    TGL_AKHIR_HAN_PN_1: tglAkhirHanPn1Val,
    tgl_akhir_jang_han_pn1: tglAkhirHanPn1Val,
    TGL_AKHIR_JANG_HAN_PN1: tglAkhirHanPn1Val,
    tanggal_akhir_han_pn1: tglAkhirHanPn1Val,
    TANGGAL_AKHIR_HAN_PN1: tglAkhirHanPn1Val,
    tgl_mulai_jang_han_pn2: tglMulaiJangHanPn2Val,
    TGL_MULAI_JANG_HAN_PN2: tglMulaiJangHanPn2Val,
    tgl_mulai_jang_han_pn_2: tglMulaiJangHanPn2Val,
    TGL_MULAI_JANG_HAN_PN_2: tglMulaiJangHanPn2Val,
    tanggal_mulai_jang_han_pn2: tglMulaiJangHanPn2Val,
    TANGGAL_MULAI_JANG_HAN_PN2: tglMulaiJangHanPn2Val,
    tgl_akhir_han_pn2: tglAkhirHanPn2Val,
    TGL_AKHIR_HAN_PN2: tglAkhirHanPn2Val,
    tgl_akhir_han_pn_2: tglAkhirHanPn2Val,
    TGL_AKHIR_HAN_PN_2: tglAkhirHanPn2Val,
    tgl_akhir_jang_han_pn2: tglAkhirHanPn2Val,
    TGL_AKHIR_JANG_HAN_PN2: tglAkhirHanPn2Val,
    tanggal_akhir_han_pn2: tglAkhirHanPn2Val,
    TANGGAL_AKHIR_HAN_PN2: tglAkhirHanPn2Val,
    panjang_han_kn: panjangHanKnVal,
    PANJANG_HAN_KN: panjangHanKnVal,
    tap_han_pn_1: tapHanPn1Val,
    TAP_HAN_PN_1: tapHanPn1Val,
    tap_han_pn_2: tapHanPn2Val,
    TAP_HAN_PN_2: tapHanPn2Val,
    tempat_penahanan: tempatHanVal,
    TEMPAT_PENAHANAN: tempatHanVal,
    tempat_han: tempatHanVal,
    TEMPAT_HAN: tempatHanVal,
    tempat_rutan_han: tempatHanVal,
    TEMPAT_RUTAN_HAN: tempatHanVal
  };
}

export function applyPerSuspectDocTags(targetObj, suspectList = [], archivedDocs = [], activeCase = null) {
  if (!targetObj || typeof targetObj !== 'object') return [];
  const validSuspects = (Array.isArray(suspectList) ? suspectList : []).filter(s => s && s.nama);
  const scopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);

  const tapResolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'TAP_TSK', activeCase);
  const kapResolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'SPRIN_KAP', activeCase);
  const hanResolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'SPRIN_HAN', activeCase);
  const puResolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'PERPANJANGAN_PU', activeCase);
  const pn1Resolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'PERPANJANGAN_PN1', activeCase);
  const pn2Resolved = resolvePerSuspectDocuments(validSuspects, scopedDocs, 'PERPANJANGAN_PN2', activeCase);

  const setIndexedAlias = (key, val) => {
    targetObj[key] = val;
    targetObj[key.toLowerCase()] = val;
  };

  for (let i = 1; i <= 6; i++) {
    const idx = i - 1;
    const tap = tapResolved[idx] || { docNo: '', rawDocDate: '', formattedDocDate: '' };
    const kap = kapResolved[idx] || { docNo: '', rawDocDate: '', formattedDocDate: '' };
    const han = hanResolved[idx] || { docNo: '', rawDocDate: '', formattedDocDate: '' };

    const tapNo = tap.docNo || '';
    const tapTgl = tap.formattedDocDate || '';
    const kapNo = kap.docNo || '';
    const kapTgl = kap.formattedDocDate || '';
    const hanNo = han.docNo || '';
    const hanTgl = han.formattedDocDate || '';

    // Alias SP Tap Tersangka per-tersangka (1..6, slot di atas jumlahTsk otomatis '')
    setIndexedAlias(`TSK_${i}_NOMOR_SP_TAP`, tapNo);
    setIndexedAlias(`TSK_${i}_NO_SP_TAP`, tapNo);
    setIndexedAlias(`TSK_${i}_NO_SP_TAP_TSK`, tapNo);
    setIndexedAlias(`TSK_${i}_NOMOR_SP_TAP_TSK`, tapNo);
    setIndexedAlias(`TSK_${i}_NOMOR_TAP_TSK`, tapNo);
    setIndexedAlias(`TSK_${i}_NO_TAP_TSK`, tapNo);
    setIndexedAlias(`TSK_${i}_NO_STAP_TSK`, tapNo);
    setIndexedAlias(`TSK_${i}_NOMOR_STAP_TSK`, tapNo);
    setIndexedAlias(`TERSANGKA_${i}_NOMOR_SP_TAP`, tapNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_SP_TAP`, tapNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_SP_TAP_TSK`, tapNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_TAP_TSK`, tapNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_STAP_TSK`, tapNo);
    setIndexedAlias(`NO_TAP_TSK_${i}`, tapNo);
    setIndexedAlias(`NOMOR_TAP_TSK_${i}`, tapNo);
    setIndexedAlias(`NO_SP_TAP_TSK_${i}`, tapNo);
    setIndexedAlias(`NOMOR_SP_TAP_TSK_${i}`, tapNo);
    setIndexedAlias(`NO_STAP_TSK_${i}`, tapNo);
    setIndexedAlias(`NOMOR_STAP_TSK_${i}`, tapNo);

    setIndexedAlias(`TSK_${i}_TGL_SP_TAP`, tapTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_SP_TAP`, tapTgl);
    setIndexedAlias(`TSK_${i}_TGL_SP_TAP_TSK`, tapTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_SP_TAP_TSK`, tapTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_TAP_TSK`, tapTgl);
    setIndexedAlias(`TSK_${i}_TGL_TAP_TSK`, tapTgl);
    setIndexedAlias(`TSK_${i}_TGL_STAP_TSK`, tapTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_STAP_TSK`, tapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_SP_TAP`, tapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TANGGAL_SP_TAP`, tapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_SP_TAP_TSK`, tapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_TAP_TSK`, tapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_STAP_TSK`, tapTgl);
    setIndexedAlias(`TGL_TAP_TSK_${i}`, tapTgl);
    setIndexedAlias(`TANGGAL_TAP_TSK_${i}`, tapTgl);
    setIndexedAlias(`TGL_SP_TAP_TSK_${i}`, tapTgl);
    setIndexedAlias(`TANGGAL_SP_TAP_TSK_${i}`, tapTgl);
    setIndexedAlias(`TGL_STAP_TSK_${i}`, tapTgl);
    setIndexedAlias(`TANGGAL_STAP_TSK_${i}`, tapTgl);

    // Alias Sprin Kap per-tersangka
    setIndexedAlias(`TSK_${i}_NOMOR_SPRIN_KAP`, kapNo);
    setIndexedAlias(`TSK_${i}_NO_SPRIN_KAP`, kapNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_SPRIN_KAP`, kapNo);
    setIndexedAlias(`NOMOR_SPRIN_KAP_${i}`, kapNo);
    setIndexedAlias(`TSK_${i}_TGL_SPRIN_KAP`, kapTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_SPRIN_KAP`, kapTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_SPRIN_KAP`, kapTgl);
    setIndexedAlias(`TANGGAL_SPRIN_KAP_${i}`, kapTgl);

    // Alias Sprin Han per-tersangka
    setIndexedAlias(`TSK_${i}_NOMOR_SPRIN_HAN`, hanNo);
    setIndexedAlias(`TSK_${i}_NO_SPRIN_HAN`, hanNo);
    setIndexedAlias(`TERSANGKA_${i}_NO_SPRIN_HAN`, hanNo);
    setIndexedAlias(`NOMOR_SPRIN_HAN_${i}`, hanNo);
    setIndexedAlias(`TSK_${i}_TGL_SPRIN_HAN`, hanTgl);
    setIndexedAlias(`TSK_${i}_TANGGAL_SPRIN_HAN`, hanTgl);
    setIndexedAlias(`TERSANGKA_${i}_TGL_SPRIN_HAN`, hanTgl);
    setIndexedAlias(`TANGGAL_SPRIN_HAN_${i}`, hanTgl);
  }

  const enrichedList = validSuspects.map((s, idx) => {
    const tap = tapResolved[idx] || {};
    const kap = kapResolved[idx] || {};
    const han = hanResolved[idx] || {};
    const pu = puResolved[idx] || {};
    const pn1 = pn1Resolved[idx] || {};
    const pn2 = pn2Resolved[idx] || {};

    const hanMeta = han.metaObj || {};
    const puMeta = pu.metaObj || {};
    const pn1Meta = pn1.metaObj || {};
    const pn2Meta = pn2.metaObj || {};

    const hanStartIso =
      toIsoDateString(hanMeta.MULAI_DITAHAN_ISO || hanMeta.MULAI_DITAHAN || hanMeta.TGL_MULAI_HAN) ||
      toIsoDateString(han.rawDocDate || s.tgl_sprin_han || s.mulai_ditahan) ||
      '';
    const hanEndIso =
      toIsoDateString(hanMeta.AKHIR_DITAHAN_ISO || hanMeta.AKHIR_DITAHAN || hanMeta.TGL_AKHIR_HAN || hanMeta.TGL_AKHIR_HAN_PENYIDIK || hanMeta.TANGGAL_AKHIR_HAN_PENYIDIK) ||
      (hanStartIso ? addDaysToIsoDate(hanStartIso, 19) : '') ||
      toIsoDateString(s.akhir_ditahan || s.tanggal_akhir_han_penyidik || s.tgl_akhir_han_penyidik);

    const puStartIso =
      toIsoDateString(puMeta.MULAI_DITAHAN_ISO || puMeta.TGL_MULAI_JANG_HAN_PU || puMeta.MULAI_PERPANJANGAN || puMeta.MULAI_DITAHAN) ||
      (hanEndIso ? addDaysToIsoDate(hanEndIso, 1) : '') ||
      toIsoDateString(pu.rawDocDate || s.tgl_mulai_jang_han_pu);
    const puEndIso =
      toIsoDateString(puMeta.AKHIR_DITAHAN_ISO || puMeta.TGL_AKHIR_HAN_PU || puMeta.AKHIR_PERPANJANGAN || puMeta.AKHIR_DITAHAN) ||
      (puStartIso ? addDaysToIsoDate(puStartIso, 39) : '') ||
      toIsoDateString(s.tgl_akhir_han_pu);

    const pn1StartIso =
      toIsoDateString(pn1Meta.MULAI_DITAHAN_ISO || pn1Meta.TGL_MULAI_JANG_HAN_PN1 || pn1Meta.MULAI_PERPANJANGAN || pn1Meta.MULAI_DITAHAN) ||
      (puEndIso ? addDaysToIsoDate(puEndIso, 1) : '') ||
      toIsoDateString(pn1.rawDocDate || s.tgl_mulai_jang_han_pn1);
    const pn1EndIso =
      toIsoDateString(pn1Meta.AKHIR_DITAHAN_ISO || pn1Meta.TGL_AKHIR_HAN_PN1 || pn1Meta.AKHIR_PERPANJANGAN || pn1Meta.AKHIR_DITAHAN) ||
      (pn1StartIso ? addDaysToIsoDate(pn1StartIso, 29) : '') ||
      toIsoDateString(s.tgl_akhir_han_pn1);

    const pn2StartIso =
      toIsoDateString(pn2Meta.MULAI_DITAHAN_ISO || pn2Meta.TGL_MULAI_JANG_HAN_PN2 || pn2Meta.MULAI_PERPANJANGAN || pn2Meta.MULAI_DITAHAN) ||
      (pn1EndIso ? addDaysToIsoDate(pn1EndIso, 1) : '') ||
      toIsoDateString(pn2.rawDocDate || s.tgl_mulai_jang_han_pn2);
    const pn2EndIso =
      toIsoDateString(pn2Meta.AKHIR_DITAHAN_ISO || pn2Meta.TGL_AKHIR_HAN_PN2 || pn2Meta.AKHIR_PERPANJANGAN || pn2Meta.AKHIR_DITAHAN) ||
      (pn2StartIso ? addDaysToIsoDate(pn2StartIso, 29) : '') ||
      toIsoDateString(s.tgl_akhir_han_pn2);

    const hanStartFormatted = han.formattedDocDate || (hanStartIso ? formatTanggalIndonesia(hanStartIso) : '');
    const hanEndFormatted = hanEndIso ? formatTanggalIndonesia(hanEndIso) : (s.akhir_ditahan || s.tanggal_akhir_han_penyidik || '');
    const puStartFormatted = puStartIso ? formatTanggalIndonesia(puStartIso) : (s.tgl_mulai_jang_han_pu || '');
    const puEndFormatted = puEndIso ? formatTanggalIndonesia(puEndIso) : (s.tgl_akhir_han_pu || '');
    const pn1StartFormatted = pn1StartIso ? formatTanggalIndonesia(pn1StartIso) : (s.tgl_mulai_jang_han_pn1 || '');
    const pn1EndFormatted = pn1EndIso ? formatTanggalIndonesia(pn1EndIso) : (s.tgl_akhir_han_pn1 || '');
    const pn2StartFormatted = pn2StartIso ? formatTanggalIndonesia(pn2StartIso) : (s.tgl_mulai_jang_han_pn2 || '');
    const pn2EndFormatted = pn2EndIso ? formatTanggalIndonesia(pn2EndIso) : (s.tgl_akhir_han_pn2 || '');

    const kapFallback = kap.docNo ? kap : getDokumenRef(archivedDocs, ['SPRIN_KAP_DAN_BA', 'SPRIN_KAP', 'SP_KAP'], s);
    const lepasKap = getDokumenRef(archivedDocs, ['SPRIN_LEPAS_KAP_DAN_BA', '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA', 'SPRIN_LEPAS_KAP'], s);
    const resolvedKapNo = kapFallback.docNo || s.no_sprin_kap || '';
    const resolvedKapTgl = kapFallback.formattedDate || (s.tgl_sprin_kap ? formatTanggalIndonesia(s.tgl_sprin_kap) : '');
    const resolvedLepasKapNo = lepasKap.docNo || s.no_sprin_lepas_kap || '';
    const resolvedLepasKapTgl = lepasKap.formattedDate || (s.tgl_sprin_lepas_kap ? formatTanggalIndonesia(s.tgl_sprin_lepas_kap) : '');

    const resolvedPuNo = pu.docNo || s.no_perpanjangan_pu || s.no_sprin_han_kn || s.no_panjang_han_kn || '';
    const resolvedPuTgl = pu.formattedDocDate || (s.tgl_perpanjangan_pu ? formatTanggalIndonesia(s.tgl_perpanjangan_pu) : '') || (s.tgl_sprin_han_kn ? formatTanggalIndonesia(s.tgl_sprin_han_kn) : '');
    const resolvedPn1No = pn1.docNo || s.no_perpanjangan_pn_1 || s.no_sprin_han_pn_1 || s.no_tap_han_pn_1 || '';
    const resolvedPn1Tgl = pn1.formattedDocDate || (s.tgl_perpanjangan_pn_1 ? formatTanggalIndonesia(s.tgl_perpanjangan_pn_1) : '') || (s.tgl_sprin_han_pn_1 ? formatTanggalIndonesia(s.tgl_sprin_han_pn_1) : '');
    const resolvedPn2No = pn2.docNo || s.no_perpanjangan_pn_2 || s.no_sprin_han_pn_2 || s.no_tap_han_pn_2 || '';
    const resolvedPn2Tgl = pn2.formattedDocDate || (s.tgl_perpanjangan_pn_2 ? formatTanggalIndonesia(s.tgl_perpanjangan_pn_2) : '') || (s.tgl_sprin_han_pn_2 ? formatTanggalIndonesia(s.tgl_sprin_han_pn_2) : '');

    const resolvedPanjangHanKn =
      puMeta.PANJANG_HAN_KN ||
      puMeta.NO_PANJANG_HAN_KN ||
      s.panjang_han_kn ||
      s.no_panjang_han_kn ||
      resolvedPuNo ||
      '';
    const resolvedTapHanPn1 =
      pn1Meta.TAP_HAN_PN_1 ||
      pn1Meta.NO_TAP_HAN_PN_1 ||
      s.tap_han_pn_1 ||
      s.no_tap_han_pn_1 ||
      resolvedPn1No ||
      '';
    const resolvedTapHanPn2 =
      pn2Meta.TAP_HAN_PN_2 ||
      pn2Meta.NO_TAP_HAN_PN_2 ||
      s.tap_han_pn_2 ||
      s.no_tap_han_pn_2 ||
      resolvedPn2No ||
      '';
    const resolvedTempatHan =
      s.tempat_penahanan ||
      s.tempat_han ||
      hanMeta.TEMPAT_PENAHANAN ||
      hanMeta.TEMPAT_HAN ||
      puMeta.TEMPAT_PENAHANAN ||
      puMeta.TEMPAT_HAN ||
      pn1Meta.TEMPAT_PENAHANAN ||
      pn1Meta.TEMPAT_HAN ||
      pn2Meta.TEMPAT_PENAHANAN ||
      pn2Meta.TEMPAT_HAN ||
      targetObj.TEMPAT_PENAHANAN ||
      targetObj.TEMPAT_HAN ||
      'Rumah Tahanan Negara Polres Kolaka Timur';

    const withDocs = {
      ...s,
      nomor_sp_tap: tap.duplicateTapConflict ? '' : (tap.docNo || s.nomor_sp_tap || s.no_sp_tap_tsk || ''),
      no_sp_tap_tsk: tap.duplicateTapConflict ? '' : (tap.docNo || s.no_sp_tap_tsk || s.nomor_sp_tap || ''),
      tanggal_sp_tap: tap.duplicateTapConflict ? '' : (tap.formattedDocDate || (s.tanggal_sp_tap ? formatTanggalIndonesia(s.tanggal_sp_tap) : '')),
      tgl_sp_tap_tsk: tap.duplicateTapConflict ? '' : (tap.formattedDocDate || (s.tgl_sp_tap_tsk ? formatTanggalIndonesia(s.tgl_sp_tap_tsk) : '')),
      duplicateTapConflict: Boolean(tap.duplicateTapConflict),
      duplicateTapDocs: Array.isArray(tap.duplicateTapDocs) ? tap.duplicateTapDocs : [],
      duplicateTapMessage: tap.duplicateTapMessage || '',
      no_sprin_kap: resolvedKapNo,
      NO_SPRIN_KAP: resolvedKapNo,
      tgl_sprin_kap: resolvedKapTgl,
      TGL_SPRIN_KAP: resolvedKapTgl,
      no_sprin_lepas_kap: resolvedLepasKapNo,
      NO_SPRIN_LEPAS_KAP: resolvedLepasKapNo,
      tgl_sprin_lepas_kap: resolvedLepasKapTgl,
      TGL_SPRIN_LEPAS_KAP: resolvedLepasKapTgl,
      no_sprin_han: han.docNo || s.no_sprin_han || '',
      tgl_sprin_han: hanStartFormatted,
      mulai_ditahan: s.mulai_ditahan || hanStartFormatted || '',
      akhir_ditahan: s.akhir_ditahan || hanEndFormatted || '',
      tanggal_akhir_han_penyidik: hanEndFormatted,
      tgl_akhir_han_penyidik: hanEndFormatted,
      no_perpanjangan_pu: resolvedPuNo,
      no_sprin_han_kn: resolvedPuNo,
      no_panjang_han_kn: resolvedPanjangHanKn,
      tgl_perpanjangan_pu: resolvedPuTgl,
      tgl_sprin_han_kn: resolvedPuTgl,
      tgl_panjang_han_kn: resolvedPuTgl,
      no_perpanjangan_pn_1: resolvedPn1No,
      no_sprin_han_pn_1: resolvedPn1No,
      no_tap_han_pn_1: resolvedTapHanPn1,
      tgl_perpanjangan_pn_1: resolvedPn1Tgl,
      tgl_sprin_han_pn_1: resolvedPn1Tgl,
      tgl_tap_han_pn_1: resolvedPn1Tgl,
      no_perpanjangan_pn_2: resolvedPn2No,
      no_sprin_han_pn_2: resolvedPn2No,
      no_tap_han_pn_2: resolvedTapHanPn2,
      tgl_perpanjangan_pn_2: resolvedPn2Tgl,
      tgl_sprin_han_pn_2: resolvedPn2Tgl,
      tgl_tap_han_pn_2: resolvedPn2Tgl,
      tgl_mulai_jang_han_pu: puStartFormatted,
      tgl_akhir_han_pu: puEndFormatted,
      tgl_mulai_jang_han_pn1: pn1StartFormatted,
      tgl_akhir_han_pn1: pn1EndFormatted,
      tgl_mulai_jang_han_pn2: pn2StartFormatted,
      tgl_akhir_han_pn2: pn2EndFormatted,
      panjang_han_kn: resolvedPanjangHanKn,
      tap_han_pn_1: resolvedTapHanPn1,
      tap_han_pn_2: resolvedTapHanPn2,
      tempat_penahanan: resolvedTempatHan,
      tempat_han: resolvedTempatHan,
      tempat_han_pu: resolvedTempatHan,
      TEMPAT_HAN_PU: resolvedTempatHan,
      tempat_akhir_han: resolvedTempatHan,
      TEMPAT_AKHIR_HAN: resolvedTempatHan
    };
    return buildEnrichedSuspectLoopEntry(withDocs, idx);
  });

  // Variabel bantuan tata bahasa tunggal/jamak, NAMA_TERSANGKA_DKK, & loop {#DASAR_TAP_TSK}
  const jumlahTsk = enrichedList.length;
  const firstPureSuspectName = String(enrichedList[0]?.NAMA || '').replace(/\s+dkk\.?$/i, '').trim();
  const namaTersangkaDkkVal = (jumlahTsk > 1 && firstPureSuspectName) ? `${firstPureSuspectName} Dkk` : firstPureSuspectName;
  const sebutanTsk = jumlahTsk > 1 ? 'para Tersangka' : 'Tersangka';
  const sebutanTskKapital = jumlahTsk > 1 ? 'Para Tersangka' : 'Tersangka';
  setIndexedAlias('JUMLAH_TERSANGKA', String(jumlahTsk));
  setIndexedAlias('SEBUTAN_TERSANGKA', sebutanTsk);
  setIndexedAlias('SEBUTAN_TERSANGKA_KAPITAL', sebutanTskKapital);
  setIndexedAlias('NAMA_TERSANGKA_DKK', namaTersangkaDkkVal);
  setIndexedAlias('NAMA_TERSANGKA_PERIHAL', namaTersangkaDkkVal);
  enrichedList.forEach((item) => {
    if (item && typeof item === 'object') {
      item.NAMA_TERSANGKA_DKK = namaTersangkaDkkVal;
      item.nama_tersangka_dkk = namaTersangkaDkkVal;
    }
  });

  const dasarTapTskLoop = enrichedList
    .filter((item) => Boolean(item.NO_SP_TAP_TSK))
    .map((item, idx) => {
      const noStr = String(idx + 1);
      const hurufStr = String.fromCharCode(97 + (idx % 26));
      const kalimat = `Surat Ketetapan Penetapan Tersangka Nomor: ${item.NO_SP_TAP_TSK}${item.TGL_SP_TAP_TSK ? `, tanggal ${item.TGL_SP_TAP_TSK}` : ''}, atas nama tersangka ${item.NAMA}`;
      return {
        ...item,
        no: noStr,
        NO: noStr,
        urut: noStr,
        URUT: noStr,
        huruf: hurufStr,
        HURUF: hurufStr,
        NOMOR: item.NO_SP_TAP_TSK,
        nomor: item.NO_SP_TAP_TSK,
        TANGGAL: item.TGL_SP_TAP_TSK,
        tanggal: item.TGL_SP_TAP_TSK,
        DASAR: kalimat,
        dasar: kalimat,
        URAIAN: kalimat,
        uraian: kalimat
      };
    });
  targetObj.DASAR_TAP_TSK = dasarTapTskLoop;
  targetObj.dasar_tap_tsk = dasarTapTskLoop;
  const rujukanTapTskJoined = dasarTapTskLoop.map((d) => d.DASAR).filter(Boolean).join('\n');
  setIndexedAlias('RUJUKAN_TAP_TSK', rujukanTapTskJoined);
  setIndexedAlias('DAFTAR_TAP_TSK', rujukanTapTskJoined);
  setIndexedAlias('PENETAPAN_TERSANGKA', rujukanTapTskJoined);

  return enrichedList;
}

export const FAMILY_NOTIFICATION_TEMPLATES = new Set([
  'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA'
]);

export function isFamilyNotificationTemplate(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);
  return FAMILY_NOTIFICATION_TEMPLATES.has(canon) || FAMILY_NOTIFICATION_TEMPLATES.has(rawUpper);
}

/**
 * Konversi tanggal apa pun (ISO YYYY-MM-DD, timestamp ISO, DD-MM-YYYY, Date,
 * atau teks Indonesia seperti "21 November 2026") menjadi string ISO 'YYYY-MM-DD'
 * untuk kontrol HTML <input type="date">. Mengembalikan '' bila placeholder/kosong.
 */
export function toIsoDateString(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (!str || str === '-' || /\.{3,}|\u2026/.test(str)) return '';

  // 1. ISO YYYY-MM-DD atau YYYY-MM-DDTHH:mm:ss
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // 2. DD-MM-YYYY atau DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${y}-${m}-${d}`;
  }

  // 3. Teks Indonesia: "21 November 2026"
  const bulanIndo = [
    'januari', 'februari', 'maret', 'april', 'mei', 'juni',
    'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
  ];
  const textMatch = str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (textMatch) {
    const dNum = parseInt(textMatch[1], 10);
    const mIdx = bulanIndo.indexOf(textMatch[2].toLowerCase());
    const yNum = textMatch[3];
    if (mIdx >= 0 && dNum >= 1 && dNum <= 31) {
      return `${yNum}-${String(mIdx + 1).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    }
  }

  return '';
}

/**
 * Format date into Indonesian locale string: '08 September 2026'
 */
export function formatIndonesianDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(d);
}

/**
 * Konversi string tanggal (misal ISO '2026-09-10') ke format teks bahasa Indonesia resmi: '10 September 2026'.
 * Menangani teks yang sudah terformat agar tidak rusak dan aman untuk input manual maupun date picker HTML.
 */
export function formatTanggalIndonesia(dateStr) {
  if (!dateStr) return '';
  if (typeof dateStr !== 'string') {
    try {
      dateStr = String(dateStr);
    } catch {
      return '';
    }
  }
  // Tangani jika format sudah berupa teks (bukan YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr;

  const bulanIndo = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const parts = dateStr.split('T')[0].split('-');
  const tahun = parts[0];
  const bulan = bulanIndo[parseInt(parts[1], 10) - 1];
  const hari = parseInt(parts[2], 10).toString();

  return `${hari} ${bulan} ${tahun}`;
}

export const NAMA_HARI_INDONESIA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const NAMA_BULAN_INDONESIA = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Helper Terbilang Angka / Tahun (Pure Function)
 */
export function terbilangAngka(n) {
  const angka = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  n = Math.floor(n);
  if (isNaN(n) || n < 0) return '';
  if (n === 0) return 'nol';
  if (n < 12) return angka[n];
  if (n < 20) return terbilangAngka(n - 10) + ' belas';
  if (n < 100) return terbilangAngka(Math.floor(n / 10)) + ' puluh' + (n % 10 !== 0 ? ' ' + angka[n % 10] : '');
  if (n < 200) return 'seratus' + (n - 100 !== 0 ? ' ' + terbilangAngka(n - 100) : '');
  if (n < 1000) return terbilangAngka(Math.floor(n / 100)) + ' ratus' + (n % 100 !== 0 ? ' ' + terbilangAngka(n % 100) : '');
  if (n < 2000) return 'seribu' + (n - 1000 !== 0 ? ' ' + terbilangAngka(n - 1000) : '');
  if (n < 1000000) return terbilangAngka(Math.floor(n / 1000)) + ' ribu' + (n % 1000 !== 0 ? ' ' + terbilangAngka(n % 1000) : '');
  if (n < 1000000000) return terbilangAngka(Math.floor(n / 1000000)) + ' juta' + (n % 1000000 !== 0 ? ' ' + terbilangAngka(n % 1000000) : '');
  if (n < 1000000000000) return terbilangAngka(Math.floor(n / 1000000000)) + ' miliar' + (n % 1000000000 !== 0 ? ' ' + terbilangAngka(n % 1000000000) : '');
  if (n < 1000000000000000) return terbilangAngka(Math.floor(n / 1000000000000)) + ' triliun' + (n % 1000000000000 !== 0 ? ' ' + terbilangAngka(n % 1000000000000) : '');
  return n.toString();
}

export const terbilang = terbilangAngka;
export const angkaKeTerbilang = terbilangAngka;

function parseNominalDigits(angka) {
  if (angka === null || angka === undefined || angka === '') return NaN;
  if (typeof angka === 'number') {
    return Number.isFinite(angka) ? Math.trunc(Math.abs(angka)) : NaN;
  }
  let raw = String(angka).trim();
  if (!raw || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(raw)) return NaN;
  raw = raw
    .replace(/rp\.?/gi, '')
    .replace(/idr/gi, '')
    .replace(/[,./]-$/g, '')
    .replace(/[,.]00$/g, '')
    .replace(/[^\d]/g, '');
  if (!raw) return NaN;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && !Number.isNaN(parsed) ? parsed : NaN;
}

/**
 * Memformat angka nominal rupiah dengan pemisah ribuan titik Indonesia (contoh: 10000000 -> "10.000.000").
 */
export function formatNominalRibuan(angka) {
  const numericVal = parseNominalDigits(angka);
  if (!Number.isFinite(numericVal) || Number.isNaN(numericVal)) return '';
  return new Intl.NumberFormat('id-ID').format(numericVal);
}

/**
 * Mengonversi angka nominal rupiah menjadi kalimat terbilang bahasa Indonesia huruf kecil yang rapi
 * (contoh: 10000000 -> "sepuluh juta rupiah", "Rp 1.500.000,-" -> "satu juta lima ratus ribu rupiah").
 */
export function terbilangRupiah(angka) {
  const numericVal = parseNominalDigits(angka);
  if (!Number.isFinite(numericVal) || Number.isNaN(numericVal)) return '';
  if (numericVal === 0) return 'nol rupiah';
  const words = terbilangAngka(numericVal).replace(/\s+/g, ' ').trim().toLowerCase();
  return words ? `${words} rupiah` : '';
}

/**
 * Mengonversi angka bilangan menjadi format naskah dinas "N (terbilang)",
 * contoh: formatAngkaTerbilang(1) -> "1 (satu)", formatAngkaTerbilang(2) -> "2 (dua)", formatAngkaTerbilang(12) -> "12 (dua belas)".
 */
export function formatAngkaTerbilang(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return '1 (satu)';
  const intVal = Math.trunc(num);
  const words = terbilangAngka(intVal).toLowerCase().trim();
  return words ? `${intVal} (${words})` : String(intVal);
}

/**
 * Mencari dokumen arsip Surat Pengantar BP Tahap I Kembali P-19 terbaru yang sah pada perkara aktif.
 */
export function resolvePengantarKembaliP19FromArchive(archivedDocs = [], activeCase = {}) {
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const matching = docs
    .filter((doc) => {
      if (!doc || typeof doc !== 'object') return false;
      const rawCode = String(doc.template_code || doc.code || doc.original_template_code || '').toUpperCase().trim();
      const rawTitle = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
      const canon = toCanonicalMindikCode(rawCode, rawTitle);
      if (canon === 'PENGANTAR_BP_KEMBALI_P19') return true;
      if (rawCode.includes('PENGANTAR') && (rawCode.includes('P19') || rawCode.includes('P_19') || rawCode.includes('KEMBALI'))) return true;
      if (
        rawTitle.includes('PENGIRIMAN KEMBALI BERKAS PERKARA') ||
        (rawTitle.includes('PENGANTAR') && (rawTitle.includes('TAHAP I KEMBALI') || rawTitle.includes('TAHAP 1 KEMBALI') || /\bP[-\s]?19\b/.test(rawTitle)))
      ) {
        return true;
      }
      return false;
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate,
        metaObj: ext.metaObj || {}
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (matching.length > 0) {
    const latest = matching[matching.length - 1];
    return {
      found: true,
      docNo: latest.docNo,
      rawDocDate: latest.rawDocDate,
      formattedDocDate: latest.formattedDocDate,
      metaObj: latest.metaObj
    };
  }

  const refs = activeCase?.references || {};
  const fallbackNo =
    activeCase?.nomor_pengantar_kembali_p19 ||
    activeCase?.no_pengantar_kembali_p19 ||
    refs.no_pengantar_bp_kembali_p19 ||
    refs.nomor_pengantar_kembali_p19 ||
    refs.no_pengantar_kembali_p19 ||
    '';
  const fallbackRawDate =
    activeCase?.tgl_pengantar_kembali_p19 ||
    activeCase?.tanggal_pengantar_kembali_p19 ||
    refs.tgl_pengantar_bp_kembali_p19 ||
    refs.tgl_pengantar_kembali_p19 ||
    '';
  if (isValidOfficialDocNumber(fallbackNo)) {
    return {
      found: true,
      docNo: fallbackNo,
      rawDocDate: fallbackRawDate,
      formattedDocDate: fallbackRawDate ? formatTanggalIndonesia(fallbackRawDate) : ''
    };
  }

  return { found: false, docNo: '', rawDocDate: '', formattedDocDate: '' };
}

/**
 * Mencari dokumen arsip / metadata Surat P-21 (Kejaksaan) terbaru pada perkara aktif.
 */
export function resolveP21FromArchive(archivedDocs = [], activeCase = {}, cleanInput = {}) {
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  let docNo = '';
  let rawDocDate = '';

  for (let i = docs.length - 1; i >= 0; i--) {
    const doc = docs[i];
    if (!doc || typeof doc !== 'object') continue;
    const rawCode = String(doc.template_code || doc.code || '').toUpperCase().trim();
    const rawTitle = String(doc.doc_title || doc.title || '').toUpperCase().trim();
    const canon = toCanonicalMindikCode(rawCode, rawTitle);
    const ext = extractArchivedDocNumberAndDate(doc);
    const mv = ext.metaObj || {};

    if (canon === 'P21_KN' || rawCode.includes('P21') || rawCode.includes('P_21') || /\bP[-\s]?21\b/.test(rawTitle)) {
      if (isValidOfficialDocNumber(ext.docNo)) {
        docNo = ext.docNo;
        rawDocDate = ext.rawDocDate;
        break;
      }
    }
    const metaP21No = mv.NO_P21_KN || mv.no_p21_kn || mv.SURAT_P21 || mv.surat_p21 || mv.NO_SURAT_P21 || mv.no_surat_p21 || mv.NOMOR_P21 || mv.nomor_p21 || '';
    if (isValidOfficialDocNumber(metaP21No)) {
      docNo = String(metaP21No).trim();
      rawDocDate = mv.TGL_P21_KN || mv.tgl_p21_kn || mv.TANGGAL_P21_KN || mv.TGL_SURAT_P21 || mv.TANGGAL_SURAT_P21 || ext.rawDocDate || '';
      break;
    }
  }

  const refs = activeCase?.references || {};
  const finalNo =
    cleanInput?.NO_P21_KN ||
    cleanInput?.no_p21_kn ||
    cleanInput?.SURAT_P21 ||
    cleanInput?.surat_p21 ||
    cleanInput?.NO_SURAT_P21 ||
    cleanInput?.no_surat_p21 ||
    cleanInput?.NOMOR_P21_KN ||
    cleanInput?.NOMOR_SURAT_P21 ||
    docNo ||
    activeCase?.no_p21_kn ||
    activeCase?.surat_p21 ||
    activeCase?.no_surat_p21 ||
    refs.no_p21_kn ||
    refs.surat_p21 ||
    refs.no_surat_p21 ||
    '';
  const finalRawDate =
    cleanInput?.TGL_P21_KN ||
    cleanInput?.tgl_p21_kn ||
    cleanInput?.TANGGAL_P21_KN ||
    cleanInput?.TGL_SURAT_P21 ||
    cleanInput?.TANGGAL_SURAT_P21 ||
    rawDocDate ||
    activeCase?.tgl_p21_kn ||
    refs.tgl_p21_kn ||
    '';

  return {
    docNo: String(finalNo || '').trim(),
    rawDocDate: String(finalRawDate || '').trim(),
    formattedDocDate: finalRawDate ? formatTanggalIndonesia(finalRawDate) : ''
  };
}

/**
 * Membangun array loop {#BARANG_BUKTI} & teks {DAFTAR_BARANG_BUKTI} secara seragam.
 * Jika data barang bukti kosong, menyertakan 1 item fallback bertitik-titik agar loop docxtemplater tidak pernah kosong/error.
 */
/**
 * Mencari dokumen arsip terbaru berdasarkan predikat kanonik/judul.
 */
export function resolveLatestDocByPredicate(archivedDocs = [], matcherFn) {
  const docs = Array.isArray(archivedDocs) ? archivedDocs : [];
  const matches = docs
    .filter((doc) => {
      if (!doc || typeof doc !== 'object') return false;
      const rawCode = String(doc.template_code || doc.code || doc.original_template_code || '').toUpperCase().trim();
      const rawTitle = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
      const canon = toCanonicalMindikCode(rawCode, rawTitle);
      return Boolean(matcherFn(canon, rawCode, rawTitle, doc));
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      return {
        doc,
        docNo: ext.docNo || '',
        rawDocDate: ext.rawDocDate || '',
        formattedDocDate: ext.formattedDocDate || '',
        hasValidNo: isValidOfficialDocNumber(ext.docNo)
      };
    })
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (matches.length === 0) return { found: false, docNo: '', rawDocDate: '', formattedDocDate: '' };
  const validMatches = matches.filter((m) => m.hasValidNo);
  const chosen = validMatches.length > 0 ? validMatches[validMatches.length - 1] : matches[matches.length - 1];
  return {
    found: true,
    docNo: chosen.docNo,
    rawDocDate: chosen.rawDocDate,
    formattedDocDate: chosen.formattedDocDate
  };
}

/**
 * Membangun array loop {#BARANG_BUKTI} & teks {DAFTAR_BARANG_BUKTI} secara seragam.
 * Jika data barang bukti kosong, menyertakan 1 item fallback bertitik-titik agar loop docxtemplater tidak pernah kosong/error.
 */
export function buildNormalizedBarangBuktiList(rawEvidenceSources = [], rawTextInput = '') {
  const seenEv = new Set();
  const list = [];

  const pushItem = (rawName, rawJumlah = '', rawKet = '') => {
    const cleanName = String(rawName || '')
      .replace(/^\s*(?:\d+|[a-zA-Z])[.)]\s*/, '')
      .trim();
    if (!cleanName || cleanName === '-') return;
    const jumlahStr = String(rawJumlah || '').trim();
    const ketStr = String(rawKet || '').trim();
    const uraianLengkap =
      jumlahStr && !cleanName.toLowerCase().includes(jumlahStr.toLowerCase())
        ? `${jumlahStr} ${cleanName}${ketStr ? ` (${ketStr})` : ''}`
        : `${cleanName}${ketStr ? ` (${ketStr})` : ''}`;
    const dedupKey = uraianLengkap.toLowerCase();
    if (seenEv.has(dedupKey)) return;
    seenEv.add(dedupKey);

    const idx = list.length;
    const noStr = String(idx + 1);
    const hurufStr = String.fromCharCode(97 + (idx % 26));
    list.push({
      no: noStr,
      NO: noStr,
      huruf: hurufStr,
      HURUF: hurufStr,
      nama: uraianLengkap,
      NAMA: uraianLengkap,
      nama_barang: cleanName,
      NAMA_BARANG: cleanName,
      nama_barang_bukti: uraianLengkap,
      NAMA_BARANG_BUKTI: uraianLengkap,
      uraian: uraianLengkap,
      URAIAN: uraianLengkap,
      jumlah: jumlahStr || '1 (satu) buah',
      JUMLAH: jumlahStr || '1 (satu) buah',
      keterangan: ketStr,
      KETERANGAN: ketStr
    });
  };

  (Array.isArray(rawEvidenceSources) ? rawEvidenceSources : []).forEach((ev) => {
    if (!ev) return;
    if (typeof ev === 'string') {
      ev.split(/\r?\n|;/).forEach((line) => pushItem(line));
    } else if (typeof ev === 'object') {
      const namaBb = ev.nama_barang_bukti || ev.NAMA_BARANG_BUKTI || ev.uraian || ev.URAIAN || ev.nama_barang || ev.nama || ev.NAMA || ev.jenis_barang || ev.file_name || '';
      const jumlahBb = ev.jumlah || ev.kuantitas || '';
      const ketBb = ev.keterangan || ev.deskripsi || '';
      pushItem(namaBb, jumlahBb, ketBb);
    }
  });

  if (list.length === 0 && rawTextInput && typeof rawTextInput === 'string') {
    rawTextInput.split(/\r?\n|;/).forEach((line) => pushItem(line));
  }

  const daftarString = list.length > 0
    ? list.map((b) => `${b.NO}. ${b.URAIAN}`).join('\n')
    : '';

  if (list.length === 0) {
    const dots = '........................................';
    list.push({
      no: '1',
      NO: '1',
      huruf: 'a',
      HURUF: 'a',
      nama: dots,
      NAMA: dots,
      nama_barang: dots,
      NAMA_BARANG: dots,
      nama_barang_bukti: dots,
      NAMA_BARANG_BUKTI: dots,
      uraian: dots,
      URAIAN: dots,
      jumlah: '',
      JUMLAH: '',
      keterangan: '',
      KETERANGAN: ''
    });
  }

  return { list, daftarString };
}

/**
 * Mengonversi angka tahun (contoh: 2024 -> "dua ribu dua puluh empat", 2025 -> "dua ribu dua puluh lima", 2026 -> "dua ribu dua puluh enam", 2000 -> "dua ribu").
 */
export function tahunKeTerbilang(tahunInput) {
  if (!tahunInput) return '';
  const str = String(tahunInput).trim();
  const fourDigitMatch = str.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
  const num = fourDigitMatch ? parseInt(fourDigitMatch[1], 10) : parseInt(str.replace(/\D/g, ''), 10);
  if (isNaN(num) || num <= 0) return '';
  return terbilangAngka(num).toLowerCase().trim();
}

export const terbilangTahun = tahunKeTerbilang;

/**
 * Menambahkan `days` hari pada tanggal ISO (atau teks tanggal Indonesia) secara aman tanpa pergeseran zona waktu (UTC).
 * Contoh: addDaysToIsoDate('2026-11-30', 1) -> '2026-12-01', addDaysToIsoDate('2026-12-31', 1) -> '2027-01-01'.
 */
export function addDaysToIsoDate(isoDateStr, days = 1) {
  const cleanIso = toIsoDateString(isoDateStr);
  if (!cleanIso) return '';
  const match = cleanIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const delta = Number.isFinite(Number(days)) ? Math.trunc(Number(days)) : 1;

  const utcDate = new Date(Date.UTC(year, month, day + delta));
  if (isNaN(utcDate.getTime())) return '';

  const outYear = String(utcDate.getUTCFullYear());
  const outMonth = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const outDay = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${outYear}-${outMonth}-${outDay}`;
}

/**
 * Normalisasi format jam naskah dinas Polri (mengubah "09:00" atau "09.00 WITA" menjadi "09.00").
 */
export function formatJamPolri(rawTime) {
  if (!rawTime) return '';
  let str = String(rawTime).trim();
  if (!str || /^(\.{3,}|\u2026+)$/.test(str)) return '';
  if (/^\d{4}-\d{2}-\d{2}T/i.test(str)) {
    str = str.split(/T/i)[1]?.split('.')[0] || str;
  }
  str = str.replace(/\s*(WITA|WIB|WIT)\s*$/i, '').trim();
  const hhmm = str.match(/^(\d{1,2})[:.](\d{2})/);
  if (hhmm) {
    return `${hhmm[1].padStart(2, '0')}.${hhmm[2]}`;
  }
  return str.replace(/:/g, '.');
}

/**
 * Ekstraksi nama hari bahasa Indonesia (Senin s.d. Minggu).
 */
export function getNamaHariIndonesia(dateInput) {
  if (!dateInput) return '';
  const parts = parseDateParts(dateInput);
  return parts.hari || '';
}

/**
 * Parser bagian tanggal (Hari, Angka Tanggal, Bulan Indo, Tahun 4 Digit, Terbilang Tahun).
 * Menerima format ISO YYYY-MM-DD, teks "DD Bulan YYYY", atau Date object.
 */
export function parseDateParts(dateInput) {
  if (!dateInput) {
    return { hari: '', tanggal: '', bulan: '', tahun: '', terbilangTahun: '', tanggalLengkap: '' };
  }

  let d = null;
  let year = '';
  let monthIndex = -1;
  let day = '';

  if (dateInput instanceof Date && !isNaN(dateInput.getTime())) {
    d = dateInput;
    year = String(d.getFullYear());
    monthIndex = d.getMonth();
    day = String(d.getDate());
  } else if (typeof dateInput === 'string') {
    const str = dateInput.trim();
    // 1. Format ISO YYYY-MM-DD
    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      year = isoMatch[1];
      monthIndex = parseInt(isoMatch[2], 10) - 1;
      day = String(parseInt(isoMatch[3], 10));
      d = new Date(parseInt(year, 10), monthIndex, parseInt(day, 10));
    } else {
      // 2. Format Teks DD Bulan YYYY (misal '12 September 2026')
      const textMatch = str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
      if (textMatch) {
        day = String(parseInt(textMatch[1], 10));
        const monthName = textMatch[2].toLowerCase();
        monthIndex = NAMA_BULAN_INDONESIA.findIndex(b => b.toLowerCase() === monthName);
        year = textMatch[3];
        if (monthIndex >= 0) {
          d = new Date(parseInt(year, 10), monthIndex, parseInt(day, 10));
        }
      } else {
        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
          d = parsed;
          year = String(d.getFullYear());
          monthIndex = d.getMonth();
          day = String(d.getDate());
        }
      }
    }
  }

  if (!d || isNaN(d.getTime()) || monthIndex < 0 || monthIndex > 11) {
    return {
      hari: '',
      tanggal: day || '',
      bulan: (monthIndex >= 0 && monthIndex <= 11) ? NAMA_BULAN_INDONESIA[monthIndex] : '',
      tahun: year || '',
      terbilangTahun: year ? terbilangTahun(year) : '',
      tanggalLengkap: dateInput
    };
  }

  const hari = NAMA_HARI_INDONESIA[d.getDay()];
  const bulan = NAMA_BULAN_INDONESIA[monthIndex];
  const terbilangThn = terbilangTahun(year);

  return {
    hari,
    tanggal: day,
    bulan,
    tahun: year,
    terbilangTahun: terbilangThn,
    tanggalLengkap: `${day} ${bulan} ${year}`
  };
}

/**
 * Membangun 6 tag waktu BA standar secara konsisten berdasarkan suffix:
 * HARI_${suffix}, TANGGAL_${suffix}, BULAN_${suffix}, TAHUN_${suffix}, TERBILANG_TAHUN_${suffix}, JAM_${suffix}.
 * Jika dateStr kosong/placeholder, otomatis fallback ke fallbackDateStr.
 */
export function buildWaktuBATags(dateStr = '', timeStr = '', suffix = 'BA', fallbackDateStr = '') {
  const cleanSuffix = String(suffix || '')
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (!cleanSuffix) return {};

  const isEmptyOrPlaceholder = (v) => {
    if (v === null || v === undefined) return true;
    const s = String(v).trim();
    return !s || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(s);
  };

  const effectiveDate = !isEmptyOrPlaceholder(dateStr)
    ? dateStr
    : (!isEmptyOrPlaceholder(fallbackDateStr) ? fallbackDateStr : '');
  const parts = parseDateParts(effectiveDate);
  const parsedTanggal = parts.tanggal ? String(parseInt(parts.tanggal, 10) || parts.tanggal) : '';
  const tahunVal = parts.tahun || '';
  const terbilangThnVal = (tahunVal ? tahunKeTerbilang(Number(tahunVal)) : '') || parts.terbilangTahun || '';
  const jamVal = !isEmptyOrPlaceholder(timeStr)
    ? (formatJamPolri(timeStr) || String(timeStr).trim())
    : '';

  return {
    [`HARI_${cleanSuffix}`]: parts.hari || '',
    [`TANGGAL_${cleanSuffix}`]: parsedTanggal,
    [`BULAN_${cleanSuffix}`]: parts.bulan || '',
    [`TAHUN_${cleanSuffix}`]: tahunVal,
    [`TERBILANG_TAHUN_${cleanSuffix}`]: terbilangThnVal,
    [`JAM_${cleanSuffix}`]: jamVal
  };
}

/**
 * Mencari rujukan nomor & tanggal dokumen dari riwayat arsip Mindik perkara.
 * Urutan prioritas: (1) dokumen sah milik tersangkaId terkait -> (2) dokumen sah level perkara (tanpa target per-tersangka) -> kosong (fallback ke input manual).
 */
export function getDokumenRef(mindikHistory = [], templateKeys = [], tersangkaId = null, activeCase = null) {
  const emptyRef = {
    found: false,
    docNo: '',
    nomor_surat: '',
    tanggal_surat: '',
    rawDate: '',
    formattedDate: '',
    metaObj: {},
    doc: null
  };
  const docs = filterArchivedDocsForCase(mindikHistory, activeCase);
  if (docs.length === 0) return emptyRef;

  const rawKeyList = (Array.isArray(templateKeys) ? templateKeys : [templateKeys])
    .map(k => String(k || '').toUpperCase().trim())
    .filter(Boolean);
  if (rawKeyList.length === 0) return emptyRef;

  const rawSet = new Set(rawKeyList);
  const canonSet = new Set(rawKeyList.map(k => toCanonicalMindikCode(k)));

  const normalizeName = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const suspectIdStr = (tersangkaId && typeof tersangkaId === 'object')
    ? String(tersangkaId.id || tersangkaId.suspect_id || '').trim()
    : (tersangkaId !== null && tersangkaId !== undefined && String(tersangkaId).trim() && !/\s/.test(String(tersangkaId).trim())
      ? String(tersangkaId).trim()
      : '');
  const suspectNameStr = normalizeName(
    (tersangkaId && typeof tersangkaId === 'object')
      ? (tersangkaId.nama || tersangkaId.nama_lengkap || tersangkaId.name || '')
      : (typeof tersangkaId === 'string' ? tersangkaId : '')
  );

  const matchingDocs = docs
    .filter((doc) => {
      if (!doc || typeof doc !== 'object') return false;
      const docRawUpper = String(doc.template_code || doc.code || doc.original_template_code || '').toUpperCase().trim();
      const docTitle = doc.doc_title || doc.title || doc.document_name || '';
      const docCanon = toCanonicalMindikCode(docRawUpper, docTitle);
      return rawSet.has(docRawUpper) || rawSet.has(docCanon) || canonSet.has(docCanon);
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      const targetInfo = extractDocTargetSuspectInfo(mv);
      const candidateNames = new Set(targetInfo.names.map(normalizeName).filter(Boolean));
      [
        doc.target_subject,
        doc.target_suspect_name,
        mv.target_subject,
        mv.target_subject_name,
        mv.target_suspect_name,
        mv.NAMA_TERSANGKA,
        mv.nama_tersangka,
        mv.TERSANGKA_NAMA,
        mv.tersangka_nama,
        mv.NAMA_TSK,
        mv.nama_tsk
      ].forEach((n) => {
        const cleanN = normalizeName(n);
        if (cleanN && cleanN !== '-' && cleanN !== 'null' && cleanN !== 'undefined') {
          candidateNames.add(cleanN);
        }
      });
      const candidateIds = new Set(targetInfo.ids.map(v => String(v).trim()).filter(Boolean));
      if (doc.suspect_id) candidateIds.add(String(doc.suspect_id).trim());
      if (doc.target_suspect_id) candidateIds.add(String(doc.target_suspect_id).trim());
      if (doc.target_subject_id) candidateIds.add(String(doc.target_subject_id).trim());
      return {
        doc,
        docNo: ext.docNo,
        rawDate: ext.rawDocDate || '',
        formattedDate: ext.formattedDocDate || '',
        metaObj: mv,
        ids: Array.from(candidateIds),
        names: Array.from(candidateNames),
        hasExplicitTarget: candidateIds.size > 0 || candidateNames.size > 0
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (matchingDocs.length === 0) return emptyRef;

  const toResult = (entry) => ({
    found: true,
    docNo: entry.docNo,
    nomor_surat: entry.docNo,
    tanggal_surat: entry.formattedDate || entry.rawDate || '',
    rawDate: entry.rawDate,
    formattedDate: entry.formattedDate,
    metaObj: entry.metaObj,
    doc: entry.doc
  });

  if (suspectIdStr || suspectNameStr) {
    for (let i = matchingDocs.length - 1; i >= 0; i--) {
      const entry = matchingDocs[i];
      if ((suspectIdStr && entry.ids.includes(suspectIdStr)) || (suspectNameStr && entry.names.includes(suspectNameStr))) {
        return toResult(entry);
      }
    }
    // Fallback ke dokumen level perkara yang tidak terikat tersangka spesifik lain
    for (let i = matchingDocs.length - 1; i >= 0; i--) {
      const entry = matchingDocs[i];
      if (!entry.hasExplicitTarget) {
        return toResult(entry);
      }
    }
    return emptyRef;
  }

  return toResult(matchingDocs[matchingDocs.length - 1]);
}

/**
 * Kalkulasi otomatis tanggal berakhir masa penahanan inklusif (tanggal mulai sudah terhitung sebagai hari ke-1).
 * Rumus: akhirIso = addDaysToIsoDate(mulaiIso, durasiHari - 1).
 * Mengembalikan format ISO YYYY-MM-DD tanpa pergeseran zona waktu.
 */
export function hitungTanggalAkhirPenahanan(tanggalMulaiStr, durasiHari = 20) {
  const cleanMulaiIso = toIsoDateString(tanggalMulaiStr);
  if (!cleanMulaiIso) return '';
  const daysToAdd = Math.max(1, Number(durasiHari) || 20) - 1;
  return addDaysToIsoDate(cleanMulaiIso, daysToAdd);
}

const BULAN_ROMAWI_LIST = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/**
 * Klasifikasi tahap penahanan / perpanjangan penahanan berdasarkan kode template & judul.
 * Mengembalikan { isDetentionDoc, stage, durationDays, lamaText, hasBa, isPnStage }
 * - stage: 'SP_HAN' (20 hari), 'PU' (40 hari), 'PN1' (30 hari), 'PN2' (30 hari), atau null
 */
/**
 * Mengonversi angka bulan (1-12) atau string tanggal ke angka Romawi (I s.d. XII).
 */
export function toRomanMonth(dateOrMonthInput) {
  if (typeof dateOrMonthInput === 'number' && dateOrMonthInput >= 1 && dateOrMonthInput <= 12) {
    return BULAN_ROMAWI_LIST[dateOrMonthInput - 1];
  }
  const iso = toIsoDateString(dateOrMonthInput);
  if (iso) {
    const m = parseInt(iso.split('-')[1], 10);
    if (m >= 1 && m <= 12) return BULAN_ROMAWI_LIST[m - 1];
  }
  const parsed = parseDateParts(dateOrMonthInput);
  if (parsed?.bulan) {
    const idx = NAMA_BULAN_INDONESIA.findIndex(b => b.toLowerCase() === parsed.bulan.toLowerCase());
    if (idx >= 0) return BULAN_ROMAWI_LIST[idx];
  }
  return BULAN_ROMAWI_LIST[new Date().getMonth()];
}

/**
 * Mengekstrak kode RES (mis. '0.0' atau '1.2') dari metadata perkara atau arsip dokumen.
 */
export function resolveCaseKodeRes(activeCase = null, archivedDocs = []) {
  const explicit = activeCase?.kode_res || activeCase?.references?.kode_res || activeCase?.kode_klasifikasi_res;
  if (explicit && String(explicit).trim()) {
    return String(explicit).trim().replace(/^RES\.?/i, '').replace(/\.$/, '');
  }
  const candidates = [
    activeCase?.no_sprin_sidik,
    activeCase?.no_sprin_lidik,
    ...(Array.isArray(archivedDocs) ? archivedDocs.map(d => d?.meta_values?.NOMOR_SURAT || d?.doc_number || '') : [])
  ].filter(Boolean);
  for (const cand of candidates) {
    const match = String(cand).match(/RES\.([0-9]+(?:\.[0-9]+)*)\.?/i);
    if (match && match[1]) return match[1];
  }
  return '0.0';
}

/**
 * Memformat pola nomor surat dinamis dengan substitusi {NO}, {BULAN_ROMAWI}, {KODE_RES}, {TAHUN}
 * serta menyelaraskan bulan Romawi / tahun pada pola default yang belum bernomor.
 */
export function buildDynamicDocNumberPattern(patternStr = '', dateStr = '', activeCase = null, archivedDocs = []) {
  const raw = String(patternStr || '').trim();
  if (!raw) return '';
  const iso = toIsoDateString(dateStr);
  const parsed = parseDateParts(dateStr);
  const romanMonth = toRomanMonth(iso || dateStr);
  const yearStr = (iso && iso.slice(0, 4)) || parsed?.tahun || String(new Date().getFullYear());
  const kodeRes = resolveCaseKodeRes(activeCase, archivedDocs);

  let result = raw
    .replace(/\{NO\}/gi, '....')
    .replace(/\{BULAN_ROMAWI\}/gi, romanMonth)
    .replace(/\{KODE_RES\}/gi, kodeRes)
    .replace(/\{TAHUN\}/gi, yearStr);

  // Jika menggunakan pola standar (mis. /I/RES.0.0/2026/) yang masih belum diberi nomor urut,
  // sinkronkan bulan Romawi & tahun sesuai TANGGAL_SURAT aktif.
  const isUnnumberedDraft = /(\.{3,}|\u2026+|\/\s+\/)/.test(result);
  if (isUnnumberedDraft) {
    result = result
      .replace(/\/(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)(\/RES\.)/i, `/${romanMonth}$2`)
      .replace(/(\/RES\.)0\.0(\.?\/)/i, `$1${kodeRes}$2`)
      .replace(/(\/RES\.[0-9.]+\.?\/)(20\d{2})(\/|$)/i, `$1${yearStr}$3`);
  }
  return result;
}

/**
 * Menghitung jumlah hari penahanan secara inklusif antara tanggal mulai & tanggal akhir.
 */
export function hitungLamaHariInklusif(startDateInput, endDateInput) {
  const startIso = toIsoDateString(startDateInput);
  const endIso = toIsoDateString(endDateInput);
  if (!startIso || !endIso) return '';
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  const diffDays = Math.floor((endUtc - startUtc) / 86400000);
  if (diffDays < 0) return '';
  return String(diffDays + 1);
}

/**
 * Klasifikasi tahap penahanan / perpanjangan penahanan berdasarkan kode template & judul.
 * Mengembalikan { isDetentionDoc, stage, durationDays, lamaText, hasBa, isPnStage }
 * - stage: 'SP_HAN' (20 hari), 'PU' (40 hari), 'PN1' (30 hari), 'PN2' (30 hari), atau null
 */
export function getDetentionStageConfig(rawCode = '', title = '') {
  const upCode = String(rawCode || '').toUpperCase().trim();
  const upTitle = String(title || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(upCode, upTitle);
  const combined = `${upCode} ${canon} ${upTitle}`;
  const isFamilyLetter = FAMILY_NOTIFICATION_TEMPLATES.has(canon) || combined.includes('PEMBERITAHUAN') || combined.includes('KELUARGA');

  const isKeluarHan =
    canon === 'SPRIN_KELUAR_HAN' ||
    upCode.includes('KELUAR_HAN') ||
    upTitle.includes('PENGELUARAN TAHANAN');

  if (isKeluarHan) {
    return {
      isDetentionDoc: false,
      isKeluarHanDoc: true,
      isPenangguhanAlihDoc: false,
      isPembantaranLanjutanDoc: false,
      stage: 'KELUAR_HAN',
      durationDays: 0,
      lamaText: '',
      hasBa: true,
      isPnStage: false
    };
  }

  const isPembantaranLanjutanKabur =
    [
      'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
      'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
      'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
      'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
      'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
      'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
      'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
      'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
      'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI'
    ].includes(canon) ||
    combined.includes('PEMBANTARAN') ||
    combined.includes('BANTAR') ||
    combined.includes('RAWAT_INAP') ||
    combined.includes('RAWAT INAP') ||
    combined.includes('HAN_LANJUTAN') ||
    combined.includes('PENAHANAN LANJUTAN') ||
    combined.includes('MELARIKAN_DIRI') ||
    combined.includes('MELARIKAN DIRI') ||
    combined.includes('KABUR');

  if (isPembantaranLanjutanKabur) {
    return {
      isDetentionDoc: false,
      isKeluarHanDoc: false,
      isPenangguhanAlihDoc: false,
      isPembantaranLanjutanDoc: true,
      stage: 'PEMBANTARAN_LANJUTAN',
      durationDays: 0,
      lamaText: '',
      hasBa: false,
      isPnStage: false
    };
  }

  const isPenangguhanOrAlihHan =
    [
      'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
      'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
      'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
      'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
      'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
      'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
      'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
      'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA'
    ].includes(canon) ||
    combined.includes('PENANGGUHAN') ||
    combined.includes('TANGGUH') ||
    combined.includes('PENGALIHAN') ||
    combined.includes('ALIH_JENIS') ||
    combined.includes('ALIH_HAN') ||
    combined.includes('UANG_JAMINAN') ||
    combined.includes('UANG_TANGGUNGAN');

  if (isPenangguhanOrAlihHan) {
    return {
      isDetentionDoc: false,
      isKeluarHanDoc: false,
      isPenangguhanAlihDoc: true,
      isPembantaranLanjutanDoc: false,
      stage: 'PENANGGUHAN_ALIH',
      durationDays: 0,
      lamaText: '',
      hasBa: false,
      isPnStage: false
    };
  }

  const isPn2 =
    canon === 'MINTA_PANJANG_HAN_30_KPN2' ||
    canon === 'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA' ||
    /\b(PN_?2|KPN_?2|TAHAP_?2_?KPN|30_HARI_2_KPN)\b/.test(combined) ||
    (combined.includes('HAN') && (combined.includes('PN 2') || combined.includes('PN.2') || combined.includes('PN_2') || combined.includes('KPN2') || combined.includes('KPN 2') || combined.includes('KE-2')));

  if (isPn2) {
    const hasBa = !isFamilyLetter && (canon === 'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA' || upCode.includes('DAN_BA') || upCode.startsWith('SPRIN_') || upCode.startsWith('BA_'));
    return {
      isDetentionDoc: true,
      stage: 'PN2',
      durationDays: 30,
      lamaText: '30 (tiga puluh) hari',
      hasBa,
      isPnStage: true
    };
  }

  const isPn1 =
    canon === 'MINTA_PANJANG_HAN_30_KPN1' ||
    canon === 'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA' ||
    /\b(PN_?1|KPN_?1|TAHAP_?1_?KPN|30_HARI_1_KPN)\b/.test(combined) ||
    (combined.includes('HAN') && (combined.includes('PN 1') || combined.includes('PN.1') || combined.includes('PN_1') || combined.includes('KPN1') || combined.includes('KPN 1') || combined.includes('PENGADILAN NEGERI')));

  if (isPn1) {
    const hasBa = !isFamilyLetter && (canon === 'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA' || upCode.includes('DAN_BA') || upCode.startsWith('SPRIN_') || upCode.startsWith('BA_'));
    return {
      isDetentionDoc: true,
      stage: 'PN1',
      durationDays: 30,
      lamaText: '30 (tiga puluh) hari',
      hasBa,
      isPnStage: true
    };
  }

  const isPu =
    canon === 'MINTA_PANJANG_HAN_40_KN' ||
    canon === 'SPRIN_PANJANG_HAN_40_KN_DAN_BA' ||
    (combined.includes('HAN') && (
      combined.includes('PANJANG') ||
      combined.includes('PERPANJANG') ||
      combined.includes('40') ||
      combined.includes('_PU') ||
      combined.includes('_KN') ||
      combined.includes('KEJARI') ||
      combined.includes('PENUNTUT UMUM')
    ));

  if (isPu) {
    const hasBa = !isFamilyLetter && (canon === 'SPRIN_PANJANG_HAN_40_KN_DAN_BA' || upCode.includes('DAN_BA') || upCode.startsWith('SPRIN_') || upCode.startsWith('BA_'));
    return {
      isDetentionDoc: true,
      stage: 'PU',
      durationDays: 40,
      lamaText: '40 (empat puluh) hari',
      hasBa,
      isPnStage: false
    };
  }

  const isSpHan =
    canon === 'SPRIN_HAN_DAN_BA' ||
    upCode === 'SPRIN_HAN' ||
    upCode === 'SP_HAN' ||
    upCode === 'BA_HAN' ||
    upCode === 'SPRIN_HAN_DAN_BA' ||
    (combined.includes('PENAHANAN') && !combined.includes('PENGANTAR') && !combined.includes('TAHAP'));

  if (isSpHan) {
    return {
      isDetentionDoc: true,
      stage: 'SP_HAN',
      durationDays: 20,
      lamaText: '20 (dua puluh) hari',
      hasBa: !isFamilyLetter,
      isPnStage: false
    };
  }

  return {
    isDetentionDoc: false,
    stage: null,
    durationDays: 20,
    lamaText: '20 (dua puluh) hari',
    hasBa: false,
    isPnStage: false
  };
}

/**
 * Mencari dokumen arsip terbaru untuk suatu daftar tahap/kode yang cocok dengan tersangka terpilih
 * (prioritas: cocok ID tersangka -> cocok nama tersangka -> fallback dokumen sah terbaru di arsip).
 */
export function findLatestSuspectStageDoc(archivedDocs = [], matcherFn, targetSuspect = null) {
  const safeDocs = (Array.isArray(archivedDocs) ? archivedDocs : [])
    .filter((doc) => {
      if (!doc) return false;
      const rawUp = String(doc.template_code || doc.code || doc.document_type || '').toUpperCase().trim();
      const titleUp = String(doc.doc_title || doc.title || doc.document_name || '').toUpperCase().trim();
      const canon = toCanonicalMindikCode(rawUp, titleUp);
      return matcherFn(canon, rawUp, titleUp, doc);
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate,
        metaObj: ext.metaObj || {},
        target: extractDocTargetSuspectInfo(ext.metaObj || {})
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo) || Object.keys(entry.metaObj).length > 0)
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  if (safeDocs.length === 0) return null;

  const sId = targetSuspect?.id ? String(targetSuspect.id).trim() : '';
  const sName = String(targetSuspect?.nama || targetSuspect?.nama_lengkap || '').trim().toLowerCase();

  if (sId) {
    for (let i = safeDocs.length - 1; i >= 0; i--) {
      if (safeDocs[i].target.ids.includes(sId)) return safeDocs[i];
    }
  }
  if (sName) {
    for (let i = safeDocs.length - 1; i >= 0; i--) {
      if (safeDocs[i].target.names.includes(sName)) return safeDocs[i];
    }
  }
  // Fallback ke dokumen sah terbaru tanpa target spesifik atau dokumen terakhir
  for (let i = safeDocs.length - 1; i >= 0; i--) {
    if (safeDocs[i].target.ids.length === 0 && safeDocs[i].target.names.length === 0) {
      return safeDocs[i];
    }
  }
  return safeDocs[safeDocs.length - 1];
}

/**
 * Resolusi otomatis tanggal mulai & akhir penahanan inklusif berantai (SP.Han 20 hari -> PU 40 hari -> PN1 30 hari -> PN2 30 hari)
 * untuk tersangka terpilih berdasarkan arsip perkara.
 *
 * Rumus Inklusif (tanggal mulai dihitung hari ke-1):
 * - Akhir tahap = addDaysToIsoDate(mulaiIso, durasiHari - 1)
 * - Mulai tahap berikutnya = addDaysToIsoDate(akhirTahapSebelumnya, 1)
 */
export function resolveChainedDetentionDates({
  templateCode = '',
  templateTitle = '',
  tanggalSuratIso = '',
  archivedDocs = [],
  targetSuspect = null,
  explicitStartIso = '',
  explicitEndIso = ''
} = {}) {
  const stageCfg = getDetentionStageConfig(templateCode, templateTitle);
  const fallbackBaseIso = toIsoDateString(tanggalSuratIso) || new Date().toISOString().split('T')[0];

  const extractStageBounds = (entry, stageDuration, startKeys = [], endKeys = []) => {
    if (!entry) return { startIso: '', endIso: '' };
    const mv = entry.metaObj || {};
    let sIso = '';
    for (const k of [...startKeys, 'MULAI_DITAHAN_ISO', 'MULAI_DITAHAN', 'TANGGAL_MULAI_DITAHAN', 'TGL_MULAI_HAN', 'TANGGAL_MULAI_HAN']) {
      const cand = toIsoDateString(mv[k] || mv[k.toLowerCase()]);
      if (cand) {
        sIso = cand;
        break;
      }
    }
    if (!sIso) {
      sIso = toIsoDateString(entry.rawDocDate);
    }

    let eIso = '';
    for (const k of [...endKeys, 'AKHIR_DITAHAN_ISO', 'AKHIR_DITAHAN', 'TANGGAL_AKHIR_DITAHAN', 'TGL_AKHIR_HAN', 'TANGGAL_AKHIR_HAN']) {
      const cand = toIsoDateString(mv[k] || mv[k.toLowerCase()]);
      if (cand) {
        eIso = cand;
        break;
      }
    }
    if (!eIso && sIso) {
      eIso = addDaysToIsoDate(sIso, stageDuration - 1);
    }
    return { startIso: sIso, endIso: eIso };
  };

  // 1. Cari arsip Tahap 1: SP.Han (20 hari)
  const spHanEntry = findLatestSuspectStageDoc(
    archivedDocs,
    (canon, rawUp) => canon === 'SPRIN_HAN_DAN_BA' || rawUp === 'SPRIN_HAN' || rawUp === 'SP_HAN' || rawUp === 'BA_HAN',
    targetSuspect
  );
  const spHanBounds = extractStageBounds(
    spHanEntry,
    20,
    ['TGL_MULAI_HAN', 'TANGGAL_MULAI_HAN', 'MULAI_DITAHAN'],
    ['TGL_AKHIR_HAN', 'TANGGAL_AKHIR_HAN', 'TGL_AKHIR_HAN_PENYIDIK', 'AKHIR_DITAHAN']
  );
  if (!spHanBounds.startIso && targetSuspect?.tgl_sprin_han) {
    const sCand = toIsoDateString(targetSuspect.tgl_sprin_han);
    if (sCand) {
      spHanBounds.startIso = sCand;
      spHanBounds.endIso = addDaysToIsoDate(sCand, 19);
    }
  }

  // 2. Cari arsip Tahap 2: Perpanjangan PU / Kejari (40 hari)
  const puEntry = findLatestSuspectStageDoc(
    archivedDocs,
    (canon, rawUp, titleUp) => getDetentionStageConfig(rawUp || canon, titleUp).stage === 'PU',
    targetSuspect
  );
  const puBounds = extractStageBounds(
    puEntry,
    40,
    ['TGL_MULAI_JANG_HAN_PU', 'TANGGAL_MULAI_JANG_HAN_PU', 'MULAI_PERPANJANGAN', 'MULAI_DITAHAN'],
    ['TGL_AKHIR_HAN_PU', 'TANGGAL_AKHIR_HAN_PU', 'AKHIR_PERPANJANGAN', 'AKHIR_DITAHAN']
  );
  // Jika arsip PU belum memiliki tanggal akhir namun SP.Han ada, turunkan berantai
  if (!puBounds.startIso && spHanBounds.endIso) {
    puBounds.startIso = addDaysToIsoDate(spHanBounds.endIso, 1);
    puBounds.endIso = addDaysToIsoDate(puBounds.startIso, 39);
  }

  // 3. Cari arsip Tahap 3: Perpanjangan PN 1 (30 hari)
  const pn1Entry = findLatestSuspectStageDoc(
    archivedDocs,
    (canon, rawUp, titleUp) => getDetentionStageConfig(rawUp || canon, titleUp).stage === 'PN1',
    targetSuspect
  );
  const pn1Bounds = extractStageBounds(
    pn1Entry,
    30,
    ['TGL_MULAI_JANG_HAN_PN1', 'TANGGAL_MULAI_JANG_HAN_PN1', 'MULAI_PERPANJANGAN', 'MULAI_DITAHAN'],
    ['TGL_AKHIR_HAN_PN1', 'TANGGAL_AKHIR_HAN_PN1', 'AKHIR_PERPANJANGAN', 'AKHIR_DITAHAN']
  );
  if (!pn1Bounds.startIso && puBounds.endIso) {
    pn1Bounds.startIso = addDaysToIsoDate(puBounds.endIso, 1);
    pn1Bounds.endIso = addDaysToIsoDate(pn1Bounds.startIso, 29);
  }

  // 4. Cari arsip Tahap 4: Perpanjangan PN 2 (30 hari)
  const pn2Entry = findLatestSuspectStageDoc(
    archivedDocs,
    (canon, rawUp, titleUp) => getDetentionStageConfig(rawUp || canon, titleUp).stage === 'PN2',
    targetSuspect
  );
  const pn2Bounds = extractStageBounds(
    pn2Entry,
    30,
    ['TGL_MULAI_JANG_HAN_PN2', 'TANGGAL_MULAI_JANG_HAN_PN2', 'MULAI_PERPANJANGAN', 'MULAI_DITAHAN'],
    ['TGL_AKHIR_HAN_PN2', 'TANGGAL_AKHIR_HAN_PN2', 'AKHIR_PERPANJANGAN', 'AKHIR_DITAHAN']
  );
  if (!pn2Bounds.startIso && pn1Bounds.endIso) {
    pn2Bounds.startIso = addDaysToIsoDate(pn1Bounds.endIso, 1);
    pn2Bounds.endIso = addDaysToIsoDate(pn2Bounds.startIso, 29);
  }

  // Hitung default mulai & akhir untuk tahap aktif
  let defaultStartIso = fallbackBaseIso;
  if (stageCfg.stage === 'SP_HAN' || stageCfg.stage === 'KELUAR_HAN') {
    defaultStartIso = stageCfg.stage === 'KELUAR_HAN' ? (spHanBounds.startIso || fallbackBaseIso) : fallbackBaseIso;
  } else if (stageCfg.stage === 'PU') {
    defaultStartIso = spHanBounds.endIso ? addDaysToIsoDate(spHanBounds.endIso, 1) : fallbackBaseIso;
  } else if (stageCfg.stage === 'PN1') {
    defaultStartIso = puBounds.endIso ? addDaysToIsoDate(puBounds.endIso, 1) : fallbackBaseIso;
  } else if (stageCfg.stage === 'PN2') {
    defaultStartIso = pn1Bounds.endIso ? addDaysToIsoDate(pn1Bounds.endIso, 1) : fallbackBaseIso;
  }

  const cleanExplicitStart = toIsoDateString(explicitStartIso);
  const cleanExplicitEnd = toIsoDateString(explicitEndIso);

  const mulaiIso = cleanExplicitStart || defaultStartIso;
  const akhirIso = cleanExplicitEnd || (
    stageCfg.stage === 'KELUAR_HAN'
      ? (pn2Bounds.endIso || pn1Bounds.endIso || puBounds.endIso || spHanBounds.endIso || fallbackBaseIso)
      : (mulaiIso ? addDaysToIsoDate(mulaiIso, stageCfg.durationDays - 1) : '')
  );

  const spHanMv = spHanEntry?.metaObj || {};
  const puMv = puEntry?.metaObj || {};
  const pn1Mv = pn1Entry?.metaObj || {};
  const pn2Mv = pn2Entry?.metaObj || {};

  const resolvedTempatHanFromArchive =
    spHanMv.TEMPAT_PENAHANAN ||
    spHanMv.TEMPAT_HAN ||
    puMv.TEMPAT_PENAHANAN ||
    puMv.TEMPAT_HAN ||
    pn1Mv.TEMPAT_PENAHANAN ||
    pn1Mv.TEMPAT_HAN ||
    pn2Mv.TEMPAT_PENAHANAN ||
    pn2Mv.TEMPAT_HAN ||
    '';

  return {
    ...stageCfg,
    mulaiIso,
    akhirIso,
    defaultStartIso,
    defaultEndIso: defaultStartIso ? addDaysToIsoDate(defaultStartIso, stageCfg.durationDays - 1) : '',
    akhirHanPenyidikIso: stageCfg.stage === 'SP_HAN' ? akhirIso : (spHanBounds.endIso || ''),
    mulaiHanPuIso: stageCfg.stage === 'PU' ? mulaiIso : (puBounds.startIso || ''),
    akhirHanPuIso: stageCfg.stage === 'PU' ? akhirIso : (puBounds.endIso || ''),
    mulaiHanPn1Iso: stageCfg.stage === 'PN1' ? mulaiIso : (pn1Bounds.startIso || ''),
    akhirHanPn1Iso: stageCfg.stage === 'PN1' ? akhirIso : (pn1Bounds.endIso || ''),
    mulaiHanPn2Iso: stageCfg.stage === 'PN2' ? mulaiIso : (pn2Bounds.startIso || ''),
    akhirHanPn2Iso: stageCfg.stage === 'PN2' ? akhirIso : (pn2Bounds.endIso || ''),
    spHanDocNo: spHanEntry?.docNo || '',
    spHanDocDateRaw: spHanEntry?.rawDocDate || '',
    spHanDocDateFormatted: spHanEntry?.formattedDocDate || '',
    puDocNo: puEntry?.docNo || '',
    puDocDateRaw: puEntry?.rawDocDate || '',
    puDocDateFormatted: puEntry?.formattedDocDate || '',
    panjangHanKnNo: puMv.PANJANG_HAN_KN || puMv.NO_PANJANG_HAN_KN || puEntry?.docNo || '',
    pn1DocNo: pn1Entry?.docNo || '',
    pn1DocDateRaw: pn1Entry?.rawDocDate || '',
    pn1DocDateFormatted: pn1Entry?.formattedDocDate || '',
    tapHanPn1No: pn1Mv.TAP_HAN_PN_1 || pn1Mv.NO_TAP_HAN_PN_1 || pn1Entry?.docNo || '',
    pn2DocNo: pn2Entry?.docNo || '',
    pn2DocDateRaw: pn2Entry?.rawDocDate || '',
    pn2DocDateFormatted: pn2Entry?.formattedDocDate || '',
    tapHanPn2No: pn2Mv.TAP_HAN_PN_2 || pn2Mv.NO_TAP_HAN_PN_2 || pn2Entry?.docNo || '',
    archivedTempatHan: resolvedTempatHanFromArchive
  };
}

  /**
   * Normalisasi format string jam/waktu naskah dinas.
   */
  export function formatWaktuJam(timeInput) {
    if (!timeInput) return '';
    const str = String(timeInput).trim();
    // Tangani format ISO datetime misal 2026-09-12T14:30:00
    if (/^\d{4}-\d{2}-\d{2}T/i.test(str)) {
      const timePart = str.split(/T/i)[1]?.split('.')[0] || '';
      if (timePart) {
        return timePart.substring(0, 5).replace(':', '.');
      }
    }
    return str;
  }


  /**
   * Helper untuk meringkas dan mengkapitalkan nomor surat di header halaman ke-2 dst.
   * Format naskah dinas kepolisian: memotong string sebelum '/Polres' atau '/POLRES' jika ditemukan,
   * dan mengembalikan huruf kapital seluruhnya (contoh: 'SP.GAS/10/IX/RES.1.24/2026/SATRESKRIM').
   * Fallback Safety: Jika tidak ada '/Polres', mengembalikan nomor surat utuh dalam format huruf kapital (.toUpperCase()).
   * Jika string kosong/null/undefined, kembalikan string kosong ''.
   */
  export const formatNomorSuratHeader = (nomorLengkap) => {
    if (!nomorLengkap) return '';
    const ringkas = String(nomorLengkap).split(/\/polres/i)[0].trim();
    return ringkas.toUpperCase();
  };

  /**
   * Helper untuk memastikan teks tanggal pada header menjadi kapital seluruhnya (contoh: '11 SEPTEMBER 2026').
   * Jika string kosong/null/undefined, kembalikan string kosong ''.
   */
  export const formatTanggalSuratHeader = (teksTanggal) => {
    if (!teksTanggal) return '';
    return String(teksTanggal).toUpperCase();
  };

  /**
   * Kamus Pangkat Polri (Pemetaan Nama Lengkap <-> Singkatan Resmi Naskah Dinas Polri).
   */
  export const MAP_PANGKAT_LENGKAP = {
    // Perwira Tinggi (Pati)
    'JENDERAL POL': 'JENDERAL POLISI',
    'JENDERAL POLISI': 'JENDERAL POLISI',
    'JENDERAL': 'JENDERAL POLISI',
    'KOMJEN POL': 'KOMISARIS JENDERAL POLISI',
    'KOMJEN': 'KOMISARIS JENDERAL POLISI',
    'IRJEN POL': 'INSPEKTUR JENDERAL POLISI',
    'IRJEN': 'INSPEKTUR JENDERAL POLISI',
    'BRIGJEN POL': 'BRIGADIR JENDERAL POLISI',
    'BRIGJEN': 'BRIGADIR JENDERAL POLISI',

    // Perwira Menengah (Pamen)
    'KOMBES POL': 'KOMISARIS BESAR POLISI',
    'KOMBES': 'KOMISARIS BESAR POLISI',
    'AKBP': 'AJUN KOMISARIS BESAR POLISI',
    'KOMPOL': 'KOMISARIS POLISI',

    // Perwira Pertama (Pama)
    'AKP': 'AJUN KOMISARIS POLISI',
    'IPTU': 'INSPEKTUR POLISI SATU',
    'IPDA': 'INSPEKTUR POLISI DUA',

  // Bintara Tinggi & Bintara
  'AIPTU': 'AJUN INSPEKTUR POLISI SATU',
  'AIPDA': 'AJUN INSPEKTUR POLISI DUA',
  'BRIPKA': 'BRIGADIR POLISI KEPALA',
  'BRIGPOL': 'BRIGADIR POLISI',
  'BRIGADIR': 'BRIGADIR POLISI',
  'BRIG POL': 'BRIGADIR POLISI',
  'BRIGADIR POL': 'BRIGADIR POLISI',
  'BRIPTU': 'BRIGADIR POLISI SATU',
  'BRIPDA': 'BRIGADIR POLISI DUA',

    // Tamtama
    'ABRIP': 'AJUN BRIGADIR POLISI',
    'ABRIPDA': 'AJUN BRIGADIR POLISI DUA',
    'ABRIPTU': 'AJUN BRIGADIR POLISI SATU',
    'BHARAKA': 'BHAYANGKARA KEPALA',
    'BHARATU': 'BHAYANGKARA SATU',
    'BHARADA': 'BHAYANGKARA DUA'
  };

  export const MAP_PANGKAT_SINGKAT = {
    'BHAYANGKARA DUA': 'BHARADA',
    'BHARADA': 'BHARADA',
    'BHAYANGKARA SATU': 'BHARATU',
    'BHARATU': 'BHARATU',
    'BHAYANGKARA KEPALA': 'BHARAKA',
    'BHARAKA': 'BHARAKA',
    'AJUN BRIGADIR POLISI DUA': 'ABRIPDA',
    'ABRIPDA': 'ABRIPDA',
    'AJUN BRIGADIR POLISI SATU': 'ABRIPTU',
    'ABRIPTU': 'ABRIPTU',
    'AJUN BRIGADIR POLISI': 'ABRIP',
    'ABRIP': 'ABRIP',
    'BRIGADIR POLISI DUA': 'BRIPDA',
    'BRIPDA': 'BRIPDA',
    'BRIGADIR POLISI SATU': 'BRIPTU',
    'BRIPTU': 'BRIPTU',
    'BRIGADIR POLISI': 'BRIGPOL',
    'BRIGPOL': 'BRIGPOL',
    'BRIGADIR': 'BRIGPOL',
    'BRIGADIR POLISI KEPALA': 'BRIPKA',
    'BRIPKA': 'BRIPKA',
    'AJUN INSPEKTUR POLISI DUA': 'AIPDA',
    'AIPDA': 'AIPDA',
    'AJUN INSPEKTUR POLISI SATU': 'AIPTU',
    'AIPTU': 'AIPTU',
    'INSPEKTUR POLISI DUA': 'IPDA',
    'IPDA': 'IPDA',
    'INSPEKTUR POLISI SATU': 'IPTU',
    'IPTU': 'IPTU',
    'AJUN KOMISARIS POLISI': 'AKP',
    'AKP': 'AKP',
    'KOMISARIS POLISI': 'KOMPOL',
    'KOMPOL': 'KOMPOL',
    'AJUN KOMISARIS BESAR POLISI': 'AKBP',
    'AKBP': 'AKBP',
    'KOMISARIS BESAR POLISI': 'KOMBES POL',
    'KOMBES POL': 'KOMBES POL',
    'KOMBES': 'KOMBES POL',
    'BRIGADIR JENDERAL POLISI': 'BRIGJEN POL',
    'BRIGJEN POL': 'BRIGJEN POL',
    'BRIGJEN': 'BRIGJEN POL',
    'INSPEKTUR JENDERAL POLISI': 'IRJEN POL',
    'IRJEN POL': 'IRJEN POL',
    'IRJEN': 'IRJEN POL',
    'KOMISARIS JENDERAL POLISI': 'KOMJEN POL',
    'KOMJEN POL': 'KOMJEN POL',
    'KOMJEN': 'KOMJEN POL',
    'JENDERAL POLISI': 'JENDERAL POL',
    'JENDERAL POL': 'JENDERAL POL',
    'JENDERAL': 'JENDERAL POL'
  };

  /**
   * Helper konversi semua variasi nama pangkat Polri (panjang maupun singkatan)
   * menjadi singkatan resmi seragam (`IPDA`, `AKP`, `BRIPKA`, `KOMBES POL`, dll.)
   * baik pada batang tubuh maupun blok tanda tangan bawah.
   */
  export const formatPangkatSingkat = (rawPangkat) => {
    if (!rawPangkat) return '';
    const str = String(rawPangkat).trim().toUpperCase();
    const cleanKey = str.replace(/\./g, '').replace(/\s+/g, ' ').trim();
    if (!cleanKey) return '';

    if (MAP_PANGKAT_SINGKAT[cleanKey]) {
      return MAP_PANGKAT_SINGKAT[cleanKey];
    }

    for (const [fullOrKey, abbr] of Object.entries(MAP_PANGKAT_SINGKAT)) {
      if (cleanKey === fullOrKey) {
        return abbr;
      }
    }

    return cleanKey;
  };

export const toPangkatSingkat = formatPangkatSingkat;

/**
 * Normalisasi pangkat Polri penandatangan menjadi singkatan standar resmi (AKP, IPDA, BRIPKA, dll.).
 * Ekspansi pangkat panjang dinonaktifkan agar blok tanda tangan selalu memakai singkatan pangkat standar.
 */
export const expandPangkatPolri = (pangkat) => {
  if (!pangkat) return '';
  return formatPangkatSingkat(pangkat) || String(pangkat).trim();
};

export const formatPangkatLengkap = formatPangkatSingkat;
export const toPangkatLengkap = formatPangkatSingkat;

  const PERWIRA_RANKS_SET = new Set([
    'IPDA',
    'IPTU',
    'AKP',
    'KOMPOL',
    'AKBP',
    'KOMBES POL',
    'BRIGJEN POL',
    'IRJEN POL',
    'KOMJEN POL',
    'JENDERAL POL'
  ]);

  const BINTARA_TAMTAMA_RANKS_SET = new Set([
    'AIPTU',
    'AIPDA',
    'BRIPKA',
    'BRIGPOL',
    'BRIGADIR',
    'BRIPTU',
    'BRIPDA',
    'ABRIP',
    'ABRIPTU',
    'ABRIPDA',
    'BHARAKA',
    'BHARATU',
    'BHARADA'
  ]);

  /**
   * Menentukan jabatan fungsional KUHAP ('Penyidik' vs 'Penyidik Pembantu') secara otomatis berdasarkan pangkat Polri:
   * - Perwira (IPDA ke atas): 'Penyidik' (Title Case) & 'PENYIDIK' (Upper Case)
   * - Bintara / Tamtama (AIPTU ke bawah): 'Penyidik Pembantu' (Title Case) & 'PENYIDIK PEMBANTU' (Upper Case)
   * - Bila pangkat kosong, gunakan fallbackJabatan (mengandung 'PEMBANTU' -> 'Penyidik Pembantu', selain itu 'Penyidik').
   *
   * Mengembalikan String primitif ('Penyidik' atau 'Penyidik Pembantu') yang juga memiliki properti
   * `.titleCase` dan `.upperCase` agar kompatibel baik dengan perbandingan string `=== "Penyidik"`
   * maupun destrukturisasi `{ titleCase, upperCase }`.
   */
  export function resolveJabatanPenyidikByPangkat(rawPangkat = '', fallbackJabatan = '') {
    const rawFallback = String(fallbackJabatan || '').trim();
    if (/\bPENYELIDIK\b/i.test(rawFallback) && !/\bPENYIDIK\b/i.test(rawFallback)) {
      return 'Penyelidik';
    }
    const pkt = formatPangkatSingkat(rawPangkat);
    let titleCase = 'Penyidik';
    if (pkt) {
      if (PERWIRA_RANKS_SET.has(pkt)) {
        titleCase = 'Penyidik';
      } else if (BINTARA_TAMTAMA_RANKS_SET.has(pkt)) {
        titleCase = 'Penyidik Pembantu';
      } else if (/^(IPDA|IPTU|AKP|KOMPOL|AKBP|KOMBES|BRIGJEN|IRJEN|KOMJEN|JENDERAL)\b/i.test(pkt)) {
        titleCase = 'Penyidik';
      } else if (/^(AIPTU|AIPDA|BRIPKA|BRIGPOL|BRIGADIR|BRIPTU|BRIPDA|ABRIP|BHARA)/i.test(pkt)) {
        titleCase = 'Penyidik Pembantu';
      } else {
        titleCase = /PEMBANTU/i.test(rawFallback) ? 'Penyidik Pembantu' : 'Penyidik';
      }
    } else {
      titleCase = /PEMBANTU/i.test(rawFallback) ? 'Penyidik Pembantu' : 'Penyidik';
    }
    return titleCase;
  }

const JABATAN_UPPER_ACRONYMS = new Set([
  'RI', 'TI', 'SPKT', 'NRP', 'POLRI', 'TNI', 'KPK', 'KPN', 'PPNS', 'BUMN', 'RSUD', 'DPR', 'DPRD', 'MPR', 'DPD', 'PT', 'CV'
]);
const JABATAN_LOWER_CONNECTORS = new Set([
  'di', 'ke', 'dari', 'dan', 'atau', 'pada', 'atas', 'tentang', 'untuk', 'yang', 'dengan'
]);

/**
 * Menormalisasi kapitalisasi jabatan penyidik untuk naskah Berita Acara (BA):
 * - Mengandung "PENYIDIK PEMBANTU" (case-insensitive) -> "Penyidik Pembantu"
 * - Mengandung "PENYIDIK" (selain penyidik pembantu) -> "Penyidik"
 * - Mengandung "PENYELIDIK" -> "Penyelidik"
 * - Jabatan lain (non-kosong) -> Title Case standar (tidak ALL CAPS, mempertahankan akronim resmi).
 */
export function formatJabatanPenyidikTitleCase(rawJabatan = '') {
  const raw = String(rawJabatan || '').trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  if (/PENYIDIK\s+PEMBANTU/i.test(raw)) return 'Penyidik Pembantu';
  if (/\bPENYIDIK\b/i.test(raw)) return 'Penyidik';
  if (/\bPENYELIDIK\b/i.test(raw)) return 'Penyelidik';

  return raw
    .split(/(\s+|\/|-)/)
    .map((part, idx) => {
      if (!part || /^(\s+|\/|-)$/.test(part)) return part;
      const alpha = part.replace(/[^A-Za-z]/g, '');
      const upper = alpha.toUpperCase();
      if (upper && JABATAN_UPPER_ACRONYMS.has(upper)) return part.toUpperCase();
      const lower = part.toLowerCase();
      if (idx > 0 && JABATAN_LOWER_CONNECTORS.has(lower)) return lower;
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join('');
}

/**
 * Menormalisasi kapitalisasi jabatan personel untuk naskah Surat Perintah (WAJIB KAPITAL SEMUA):
 * - Mengandung "PENYIDIK PEMBANTU" -> "PENYIDIK PEMBANTU"
 * - Mengandung "PENYIDIK" -> "PENYIDIK"
 * - Mengandung "PENYELIDIK" -> "PENYELIDIK"
 * - Jabatan lain (non-kosong) -> UPPERCASE penuh.
 */
export function formatJabatanPenyidikUpperCase(rawJabatan = '') {
  const raw = String(rawJabatan || '').trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  if (/PENYIDIK\s+PEMBANTU/i.test(raw)) return 'PENYIDIK PEMBANTU';
  if (/\bPENYIDIK\b/i.test(raw)) return 'PENYIDIK';
  if (/\bPENYELIDIK\b/i.test(raw)) return 'PENYELIDIK';
  return raw.toUpperCase();
}

const COMBINED_SPRIN_AND_BA_CANONICAL_CODES = new Set([
  'SPRIN_KAP_DAN_BA',
  'SPRIN_LEPAS_KAP_DAN_BA',
  'SPRIN_HAN_DAN_BA',
  'SPRIN_PANJANG_HAN_40_KN_DAN_BA',
  'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA',
  'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA',
  'SPRIN_KELUAR_HAN',
  'SPRIN_BAWA_SAKSI_DAN_BA',
  'SPRIN_BAWA_TSK_DAN_BA',
  'SPRIN_BAWA_LEWAT_KAP',
  'SPRIN_BUNGKUS_SEGEL',
  'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
  'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN',
  'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  'SPRIN_DAN_BA_PENAHANAN_LANJUTAN'
]);

const PURE_SPRIN_RAW_CODES = new Set([
  'SP_KAP',
  'SP_HAN',
  'SP_SITA',
  'SP_GLEDAH',
  'SP_GELEDAH',
  'SP_SIDIK',
  'SP_LIDIK',
  'SPRIN_KAP',
  'SPRIN_HAN',
  'SPRIN_SITA',
  'SPRIN_GELEDAH',
  'SPRIN_GLEDAH'
]);

const PURE_BERITA_ACARA_CANONICAL_CODES = new Set([
  'BA_PENYITAAN',
  'SURAT_TANDA_PENERIMAAN',
  'BA_CARI_SAKSI',
  'BA_HAK_TSK',
  'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
  'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II',
  'BERITA_ACARA_PENCARIAN_ORANG_DPO',
  'BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  'BERITA_ACARA_PENCARIAN_BARANG_DPB',
  'BERITA_ACARA_PENYERAHAN_BARANG_DPB',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA',
  'BA_PEMULIHAN_HAK',
  'HAK_KORBAN',
  'HAK_PEREMPUAN',
  'HAK_SAKSI'
]);

/**
 * Klasifikasi tegas mode kapitalisasi jabatan personel Mindik:
 * - isSuratPerintahOnly : Surat Perintah murni (WAJIB KAPITAL SEMUA, dilarang Title Case BA)
 * - isPureBeritaAcara   : Berita Acara / BA murni & STP (Title Case BA)
 * - isCombinedSprinAndBa: Gabungan Sprin + BA (personel Sprin KAPITAL SEMUA; tag khusus BA Title Case)
 */
export function classifyMindikJabatanDocument(templateCode = '', templateTitle = '') {
  const rawUp = String(templateCode || '')
    .toUpperCase()
    .trim()
    .replace(/[{}]/g, '')
    .replace(/[.\-\s/]+/g, '_')
    .replace(/[^A-Z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  const titleUp = String(templateTitle || '').toUpperCase().trim();
  const canonicalCode = toCanonicalMindikCode(rawUp, templateTitle) || rawUp;

  const rawHasBa = /(?:^|_)DAN_BA(?:_|$)|(?:^|_)BA_|^BA$|^BAP(?:_|$)|BERITA_ACARA/.test(rawUp);
  const titleHasBa = /\bBERITA\s+ACARA\b|\bDAN\s+BA\b|&\s*BA\b|\bBA\s+/.test(titleUp);
  const rawStartsWithBa = /^(?:BA|BAP|BERITA_ACARA)(?:_|$)/.test(rawUp);
  const rawHasSprin = /^(?:SPRIN|SPGAS|SP_GAS|SP_SIDIK|SP_LIDIK|SP_KAP|SP_HAN|SP_SITA|SP_GLEDAH|SP_GELEDAH|SP_HENTI|SP_TANGGUH|SP_ALIH|SP_BANTAR|SP_CABUT|SP_BAWA|SP_KELUAR|SURAT_PERINTAH)(?:_|$)/.test(rawUp);
  const titleHasSprin = /\bSURAT\s+PERINTAH\b|\bSPRIN\b|\bSP\.?\s*(?:GAS|SIDIK|LIDIK|KAP|HAN|SITA|GLEDAH|GELEDAH)\b/.test(titleUp);

  if (PURE_SPRIN_RAW_CODES.has(rawUp) && !titleHasBa) {
    return {
      canonicalCode,
      isSuratPerintahOnly: true,
      isPureBeritaAcara: false,
      isCombinedSprinAndBa: false
    };
  }

  if (rawStartsWithBa && !rawHasSprin && !titleHasSprin) {
    return {
      canonicalCode,
      isSuratPerintahOnly: false,
      isPureBeritaAcara: true,
      isCombinedSprinAndBa: false
    };
  }

  const isCombinedSprinAndBa = Boolean(
    COMBINED_SPRIN_AND_BA_CANONICAL_CODES.has(canonicalCode) ||
    (rawHasSprin && (rawHasBa || titleHasBa)) ||
    (titleHasSprin && titleHasBa)
  );

  if (isCombinedSprinAndBa) {
    return {
      canonicalCode,
      isSuratPerintahOnly: false,
      isPureBeritaAcara: false,
      isCombinedSprinAndBa: true
    };
  }

  const isPureBeritaAcara = Boolean(
    PURE_BERITA_ACARA_CANONICAL_CODES.has(canonicalCode) ||
    canonicalCode.startsWith('BA_') ||
    canonicalCode.startsWith('BAP_') ||
    canonicalCode.startsWith('BERITA_ACARA_') ||
    rawUp.startsWith('BA_') ||
    rawUp.startsWith('BAP_') ||
    rawUp.startsWith('BERITA_ACARA_') ||
    rawUp === 'SURAT_TANDA_PENERIMAAN' ||
    rawUp === 'STP' ||
    titleUp.startsWith('BERITA ACARA') ||
    titleUp.startsWith('BA ')
  );

  if (isPureBeritaAcara) {
    return {
      canonicalCode,
      isSuratPerintahOnly: false,
      isPureBeritaAcara: true,
      isCombinedSprinAndBa: false
    };
  }

  const isSuratPerintahOnly = Boolean(
    canonicalCode.startsWith('SPRIN_') ||
    canonicalCode.startsWith('SPGAS_') ||
    canonicalCode.startsWith('SP_SIDIK') ||
    canonicalCode.startsWith('SP_LIDIK') ||
    canonicalCode.startsWith('SP_HENTI') ||
    canonicalCode.startsWith('SP_KAP') ||
    canonicalCode.startsWith('SP_HAN') ||
    canonicalCode.startsWith('SP_SITA') ||
    canonicalCode.startsWith('SP_GLEDAH') ||
    canonicalCode.startsWith('SP_GELEDAH') ||
    rawHasSprin ||
    titleHasSprin
  );

  return {
    canonicalCode,
    isSuratPerintahOnly,
    isPureBeritaAcara: false,
    isCombinedSprinAndBa: false
  };
}

  export function resolveJabatanPenyidikPair(rawPangkat = '', fallbackJabatan = '') {
    const titleCase = formatJabatanPenyidikTitleCase(resolveJabatanPenyidikByPangkat(rawPangkat, fallbackJabatan));
    return {
      titleCase,
      upperCase: formatJabatanPenyidikUpperCase(titleCase)
    };
  }

  /**
   * Mengekstrak pangkat singkat dari awalan string nama lengkap berformat "[PANGKAT] [NAMA]",
   * contoh: "BRIPKA MUH. ABDIANSYAH DANIAL, S.H." -> "BRIPKA".
   */
  export function extractLeadingPangkatFromLabel(rawLabel = '') {
    const str = String(rawLabel || '').trim();
    if (!str) return '';
    const upper = str.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
    const multiWordRanks = [
      'JENDERAL POLISI', 'JENDERAL POL', 'KOMISARIS JENDERAL POLISI', 'KOMJEN POL',
      'INSPEKTUR JENDERAL POLISI', 'IRJEN POL', 'BRIGADIR JENDERAL POLISI', 'BRIGJEN POL',
      'KOMISARIS BESAR POLISI', 'KOMBES POL', 'AJUN KOMISARIS BESAR POLISI', 'AJUN KOMISARIS POLISI',
      'KOMISARIS POLISI', 'INSPEKTUR POLISI SATU', 'INSPEKTUR POLISI DUA',
      'AJUN INSPEKTUR POLISI SATU', 'AJUN INSPEKTUR POLISI DUA',
      'BRIGADIR POLISI KEPALA', 'BRIGADIR POLISI SATU', 'BRIGADIR POLISI DUA', 'BRIGADIR POLISI'
    ];
    for (const r of multiWordRanks) {
      if (upper === r || upper.startsWith(r + ' ')) {
        return formatPangkatSingkat(r);
      }
    }
    const firstToken = upper.split(' ')[0] || '';
    if (PERWIRA_RANKS_SET.has(firstToken) || BINTARA_TAMTAMA_RANKS_SET.has(firstToken)) {
      return formatPangkatSingkat(firstToken);
    }
    return '';
  }

  /**
   * Mencari objek personel dari Direktori Personel / daftar penyidik perkara berdasarkan ID, NRP, atau Nama,
   * lalu mengekstrak nomor HP personel tersebut (`no_hp` / `phone` / `no_telepon` / `telepon` / `whatsapp` / `hp`).
   */
  export function findPersonnelRecordMatch(targetOfficer = {}, personnelPool = []) {
    if (!targetOfficer || typeof targetOfficer !== 'object') return null;
    const pool = (Array.isArray(personnelPool) ? personnelPool : []).filter(p => p && typeof p === 'object');
    if (pool.length === 0) return null;

    const stripRank = (nm = '') =>
      String(nm || '')
        .replace(/^(JENDERAL POLISI|JENDERAL POL|KOMJEN POL|IRJEN POL|BRIGJEN POL|KOMBES POL|AKBP|KOMPOL|AKP|IPTU|IPDA|AIPTU|AIPDA|BRIPKA|BRIGPOL|BRIGADIR|BRIPTU|BRIPDA|BHARAKA|BHARATU|BHARADA)\s+/i, '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');

    const targetId = String(targetOfficer.id || targetOfficer.user_id || '').trim();
    const targetNrp = String(targetOfficer.nrp || '').trim().toLowerCase();
    const targetName = stripRank(targetOfficer.nama || targetOfficer.full_name || targetOfficer.name || '');

    if (targetId && targetId !== '-') {
      const byId = pool.find(p => String(p.id || p.user_id || '').trim() === targetId);
      if (byId) return byId;
    }
    if (targetNrp && targetNrp !== '-') {
      const byNrp = pool.find(p => String(p.nrp || '').trim().toLowerCase() === targetNrp);
      if (byNrp) return byNrp;
    }
    if (targetName && targetName !== '-') {
      const byName = pool.find(p => stripRank(p.nama || p.full_name || p.name || '') === targetName);
      if (byName) return byName;
    }
    return null;
  }

  export function extractOfficerPhoneNumber(officer = {}, personnelPool = []) {
    const pickHp = (obj) => {
      if (!obj || typeof obj !== 'object') return '';
      for (const v of [obj.no_hp, obj.phone, obj.no_telepon, obj.telepon, obj.whatsapp, obj.hp, obj.kontak]) {
        if (v !== undefined && v !== null) {
          const s = String(v).trim();
          if (s && s !== '-' && s !== 'null' && s !== 'undefined') return s;
        }
      }
      return '';
    };
    const direct = pickHp(officer);
    if (direct) return direct;
    const matched = findPersonnelRecordMatch(officer, personnelPool);
    return pickHp(matched);
  }

  /**
   * Helper untuk mendeteksi personel yang ditunjuk sebagai Penyidik Penangan Perkara.
   * Mendukung objek penyidik_penangan, properti spesifik perkara, indeks slot tim penyidik (1..5),
   * flag is_penangan pada array investigators, dengan fallback default ke Penyidik 1.
   */
  export const getPenyidikPenangan = (activeCase = {}) => {
    if (!activeCase) return null;

    // 1. Prioritas Utama: Cari elemen di array investigators yang memiliki flag is_penangan: true
    if (Array.isArray(activeCase.investigators) && activeCase.investigators.length > 0) {
      const found = activeCase.investigators.find(inv => inv.is_penangan === true || inv.is_penangan === 'true' || inv.is_penangan === 1);
      if (found && found.nama) return found;
    }

    // 2. Ditentukan berdasarkan index slot (1 s.d. 5)
    const idx = Number(
      activeCase.penyidik_penangan_index ||
      activeCase.penyidik_penangan_slot ||
      activeCase.references?.penyidik_penangan_index ||
      activeCase.references?.penyidik_penangan?.index
    );
    if (idx) {
      if (activeCase[`penyidik_${idx}_nama`]) {
        return {
          nama: activeCase[`penyidik_${idx}_nama`],
          pangkat: activeCase[`penyidik_${idx}_pangkat`] || '',
          nrp: activeCase[`penyidik_${idx}_nrp`] || '',
          jabatan: activeCase[`penyidik_${idx}_jabatan`] || (idx === 1 ? 'Kanit' : 'Penyidik Pembantu')
        };
      }
      if (Array.isArray(activeCase.investigators)) {
        const byOrder = activeCase.investigators.find(inv => Number(inv.role_order) === idx);
        if (byOrder && byOrder.nama) return byOrder;
      }
    }

    // 3. Objek penyidik_penangan langsung
    if (activeCase.penyidik_penangan && activeCase.penyidik_penangan.nama) {
      return activeCase.penyidik_penangan;
    }

    // 4. Dari references.penyidik_penangan
    if (activeCase.references?.penyidik_penangan?.nama) {
      return activeCase.references.penyidik_penangan;
    }

    // 5. Direct properties di tabel case
    if (activeCase.penyidik_penangan_nama) {
      return {
        nama: activeCase.penyidik_penangan_nama,
        pangkat: activeCase.penyidik_penangan_pangkat || '',
        nrp: activeCase.penyidik_penangan_nrp || '',
        jabatan: activeCase.penyidik_penangan_jabatan || ''
      };
    }

    // 6. Default Fallback: Penyidik 1 / Kanit
    if (activeCase.penyidik_1_nama) {
      return {
        nama: activeCase.penyidik_1_nama,
        pangkat: activeCase.penyidik_1_pangkat || '',
        nrp: activeCase.penyidik_1_nrp || '',
        jabatan: activeCase.penyidik_1_jabatan || ''
      };
    }

    if (Array.isArray(activeCase.investigators) && activeCase.investigators[0]?.nama) {
      return activeCase.investigators[0];
    }

    return null;
  };

/**
 * Clean & normalize XML templates in PizZip to remove duplicate bracket errors
 * (e.g. {{TAG}} -> {TAG}) common in Word editor formatting.
 */
/**
 * Mengekstrak teks gabungan seluruh <w:t> dari potongan XML WordprocessingML.
 */
function extractXmlPlainText(xmlChunk = '') {
  let out = '';
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let m;
  while ((m = re.exec(xmlChunk)) !== null) {
    out += m[1];
  }
  return out;
}

/**
 * Menemukan blok elemen XML secara presisi dengan penghitung kedalaman tag (depth-safe untuk nested table).
 */
function findTagBlocks(xml, tagName) {
  const openRe = new RegExp(`<${tagName}(?=[\\s>/])[^>]*>`, 'g');
  const closeTag = `</${tagName}>`;
  const closeLen = closeTag.length;
  const results = [];
  let pos = 0;

  while (pos < xml.length) {
    openRe.lastIndex = pos;
    const openMatch = openRe.exec(xml);
    if (!openMatch) break;
    const start = openMatch.index;
    const openStr = openMatch[0];
    if (openStr.endsWith('/>')) {
      results.push({ start, end: start + openStr.length, xml: openStr, selfClosing: true });
      pos = start + openStr.length;
      continue;
    }

    let depth = 1;
    const nextRe = new RegExp(`<${tagName}(?=[\\s>/])[^>]*>|${closeTag}`, 'g');
    nextRe.lastIndex = start + openStr.length;
    let m;
    let end = -1;
    while ((m = nextRe.exec(xml)) !== null) {
      if (m[0] === closeTag) {
        depth--;
        if (depth === 0) {
          end = m.index + closeLen;
          break;
        }
      } else if (!m[0].endsWith('/>')) {
        depth++;
      }
    }
    if (end === -1) break;
    results.push({ start, end, xml: xml.slice(start, end), selfClosing: false });
    pos = end;
  }
  return results;
}

/**
 * Mengklasifikasikan seluruh placeholder {TAG} di dalam teks XML untuk slot PENYIDIK_1..5.
 */
function analyzeInvestigatorSlotTags(plainText = '') {
  const tags = [...plainText.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1].trim().toUpperCase());
  const slotNums = new Set();
  const otherTags = [];

  for (const tag of tags) {
    const slotMatch = tag.match(/^PENYIDIK_?([1-5])(?:_[A-Z0-9_]+)?$/);
    if (slotMatch) {
      slotNums.add(Number(slotMatch[1]));
    } else {
      otherTags.push(tag);
    }
  }

  return {
    slotNums: [...slotNums],
    otherTags
  };
}

/**
 * Mengubah nomor urut awal ("3." / "3)") pada teks XML blok yang digeser jika ada slot kosong di atasnya.
 */
function renumberSlotPrefixInXml(blockXml, oldSlotNum, newSlotNum) {
  if (!oldSlotNum || !newSlotNum || oldSlotNum === newSlotNum) return blockXml;
  let replaced = false;
  return blockXml.replace(/(<w:t(?:\s[^>]*)?>)([\s\S]*?)(<\/w:t>)/g, (full, openTag, textContent, closeTag) => {
    if (replaced) return full;
    const nextText = textContent.replace(
      new RegExp(`^(\\s*)${oldSlotNum}(\\s*[.)]?)(\\s*)$`),
      (_, sp1, punct, sp2) => {
        replaced = true;
        return `${sp1}${newSlotNum}${punct}${sp2}`;
      }
    );
    if (replaced) return `${openTag}${nextText}${closeTag}`;
    const inlineText = textContent.replace(
      new RegExp(`^(\\s*)${oldSlotNum}([.)]\\s*)`),
      (_, sp1, punct) => {
        replaced = true;
        return `${sp1}${newSlotNum}${punct}`;
      }
    );
    if (replaced) return `${openTag}${inlineText}${closeTag}`;
    return full;
  });
}

/**
 * Memecah satu paragraf <w:p> yang berisi baris lunak (<w:br/>) campuran slot terisi & kosong
 * menjadi beberapa paragraf <w:p> dengan menjaga properti paragraf & run.
 */
function splitMixedSoftBreakParagraph(pXml) {
  const openMatch = pXml.match(/^<w:p(?:\s[^>]*)?>/);
  if (!openMatch) return [pXml];
  const openP = openMatch[0];
  let inner = pXml.slice(openP.length, pXml.length - '</w:p>'.length);
  const pPrMatch = inner.match(/^<w:pPr>[\s\S]*?<\/w:pPr>/);
  const pPr = pPrMatch ? pPrMatch[0] : '';
  if (pPr) inner = inner.slice(pPr.length);

  const MARKER = '\uE000__MINDIK_BR_SPLIT__\uE000';
  const expandedInner = inner.replace(/<w:r(?:\s[^>]*)?>[\s\S]*?<\/w:r>/g, (rXml) => {
    if (!/<w:br(?:\s(?![^>]*w:type="page")[^>]*)?\/>/i.test(rXml)) return rXml;
    const rOpenMatch = rXml.match(/^<w:r(?:\s[^>]*)?>/);
    if (!rOpenMatch) return rXml;
    const rOpen = rOpenMatch[0];
    let rBody = rXml.slice(rOpen.length, rXml.length - '</w:r>'.length);
    const rPrMatch = rBody.match(/^<w:rPr>[\s\S]*?<\/w:rPr>/);
    const rPr = rPrMatch ? rPrMatch[0] : '';
    if (rPr) rBody = rBody.slice(rPr.length);
    const parts = rBody.split(/<w:br(?:\s(?![^>]*w:type="page")[^>]*)?\/>/gi);
    return parts.map((part) => `${rOpen}${rPr}${part}</w:r>`).join(MARKER);
  });

  if (!expandedInner.includes(MARKER)) return [pXml];
  return expandedInner.split(MARKER).map((chunk) => `${openP}${pPr}${chunk}</w:p>`);
}

function findDirectTableElements(containerXml, tagName) {
  const innerTables = findTagBlocks(containerXml, 'w:tbl').filter((t) => t.start > 0);
  return findTagBlocks(containerXml, tagName).filter(
    (el) => el.start > 0 && !innerTables.some((t) => el.start > t.start && el.end <= t.end)
  );
}

function isBlankParagraphXml(pXml = '') {
  if (!pXml) return true;
  if (/<(?:w:drawing|w:pict|w:object|w:tbl|w:sectPr|v:imagedata)\b/i.test(pXml)) return false;
  if (/<w:br\b[^>]*w:type=["'](?:page|column)["']/i.test(pXml)) return false;
  const plain = extractXmlPlainText(pXml).replace(/[\s\u00a0]+/g, '');
  return plain.length === 0;
}

function removeXmlAttr(attrs = '', attrName) {
  return String(attrs || '').replace(new RegExp(`\\s+${attrName}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'gi'), '');
}

function setXmlAttr(attrs = '', attrName, val) {
  const cleaned = removeXmlAttr(attrs, attrName);
  return `${cleaned} ${attrName}="${val}"`;
}

function updateSpacingAttrs(attrs = '', { clampBefore = false, clampAfter = false, forceSingleBlank = false } = {}) {
  let out = String(attrs || '');
  if (clampBefore) {
    out = removeXmlAttr(out, 'w:beforeLines');
    out = removeXmlAttr(out, 'w:beforeAutospacing');
    out = setXmlAttr(out, 'w:before', '0');
  }
  if (clampAfter) {
    out = removeXmlAttr(out, 'w:afterLines');
    out = removeXmlAttr(out, 'w:afterAutospacing');
    out = setXmlAttr(out, 'w:after', '0');
  }
  if (forceSingleBlank) {
    out = removeXmlAttr(out, 'w:lineRule');
    out = setXmlAttr(out, 'w:line', '240');
    out = setXmlAttr(out, 'w:lineRule', 'auto');
  } else if (clampAfter) {
    const lineMatch = out.match(/\bw:line\s*=\s*["'](\d+)["']/i);
    if (lineMatch) {
      const lineNum = Number(lineMatch[1]);
      const ruleMatch = out.match(/\bw:lineRule\s*=\s*["']([^"']+)["']/i);
      const lineRule = (ruleMatch ? ruleMatch[1] : 'auto').toLowerCase();
      if ((lineRule === 'auto' && lineNum > 260) || ((lineRule === 'exact' || lineRule === 'atleast') && lineNum > 280)) {
        out = setXmlAttr(out, 'w:line', '240');
        out = setXmlAttr(out, 'w:lineRule', 'auto');
      }
    }
  }
  return out;
}

const SPACING_INSERT_ANCHOR_RE = /(<w:(?:ind|contextualSpacing|mirrorIndents|suppressOverlap|jc|textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|sectPr|pPrChange)\b)/i;

function insertSpacingIntoPPrInner(pPrInner, spacingTag) {
  if (/<w:spacing\b([^>]*?)(?:\s*\/>|>\s*<\/w:spacing>)/i.test(pPrInner)) {
    return pPrInner;
  }
  if (SPACING_INSERT_ANCHOR_RE.test(pPrInner)) {
    return pPrInner.replace(SPACING_INSERT_ANCHOR_RE, `${spacingTag}$1`);
  }
  return `${pPrInner}${spacingTag}`;
}

function stripTrailingSoftBreaksFromParagraph(pXml) {
  let out = pXml;
  for (let pass = 0; pass < 10; pass++) {
    const next = out
      .replace(/(<(?:w:br(?:\s+w:type="textWrapping")?|w:cr)\s*\/>)(\s*<\/w:r>\s*<\/w:p>)$/i, '$2')
      .replace(/<w:r(?:\s+[^>]*)?>\s*(?:<w:rPr(?:\s+[^>]*)?>[\s\S]*?<\/w:rPr>)?\s*(?:<(?:w:br(?:\s+w:type="textWrapping")?|w:cr)\s*\/>\s*)*<\/w:r>(\s*<\/w:p>)$/i, '$1');
    if (next === out) break;
    out = next;
  }
  return out;
}

function clampParagraphSpacing(pXml, opts = {}) {
  if (!pXml) return pXml;
  const plainTrim = extractXmlPlainText(pXml).trim();
  // Jangan ubah tag penutup loop Docxtemplater mentah (pre-render); post-render akan merapikan hasil akhirnya
  if (/^\{\/[^}]+\}$/.test(plainTrim)) return pXml;

  let working = opts.clampAfter ? stripTrailingSoftBreaksFromParagraph(pXml) : pXml;

  const scMatch = working.match(/^<w:p(\s+[^>]*)?\/>$/);
  if (scMatch) {
    const spacingTag = `<w:spacing${updateSpacingAttrs('', opts)}/>`;
    return `<w:p${scMatch[1] || ''}><w:pPr>${spacingTag}</w:pPr></w:p>`;
  }

  const openMatch = working.match(/^<w:p(?:\s+[^>]*)?>/);
  if (!openMatch) return working;
  const openEnd = openMatch[0].length;
  const closeIdx = working.lastIndexOf('</w:p>');
  if (closeIdx === -1) return working;

  const inner = working.slice(openEnd, closeIdx);
  const pPrSelfMatch = inner.match(/^<w:pPr\s*\/>/);
  if (pPrSelfMatch) {
    const spacingTag = `<w:spacing${updateSpacingAttrs('', opts)}/>`;
    return `${openMatch[0]}<w:pPr>${spacingTag}</w:pPr>${inner.slice(pPrSelfMatch[0].length)}</w:p>`;
  }

  const pPrMatch = inner.match(/^<w:pPr(?:\s+[^>]*)?>([\s\S]*?)<\/w:pPr>/);
  if (pPrMatch) {
    let pPrInner = pPrMatch[1];
    if (/<w:spacing\b([^>]*?)(?:\s*\/>|>\s*<\/w:spacing>)/i.test(pPrInner)) {
      pPrInner = pPrInner.replace(
        /<w:spacing\b([^>]*?)(?:\s*\/>|>\s*<\/w:spacing>)/i,
        (_, a) => `<w:spacing${updateSpacingAttrs(a, opts)}/>`
      );
    } else {
      const spacingTag = `<w:spacing${updateSpacingAttrs('', opts)}/>`;
      pPrInner = insertSpacingIntoPPrInner(pPrInner, spacingTag);
    }
    const pPrOpen = pPrMatch[0].match(/^<w:pPr(?:\s+[^>]*)?>/)[0];
    return `${openMatch[0]}${pPrOpen}${pPrInner}</w:pPr>${inner.slice(pPrMatch[0].length)}</w:p>`;
  }

  const spacingTag = `<w:spacing${updateSpacingAttrs('', opts)}/>`;
  return `${openMatch[0]}<w:pPr>${spacingTag}</w:pPr>${inner}</w:p>`;
}

function makeSingleBlankParagraphXml(sampleBlankXml = '') {
  const opts = { clampBefore: true, clampAfter: true, forceSingleBlank: true };
  if (sampleBlankXml && /<w:pPr(?:\s+[^>]*)?>[\s\S]*?<\/w:pPr>/i.test(sampleBlankXml)) {
    const pPrMatch = sampleBlankXml.match(/<w:pPr(?:\s+[^>]*)?>([\s\S]*?)<\/w:pPr>/i);
    let cleanedPPrInner = pPrMatch ? pPrMatch[1] : '';
    cleanedPPrInner = cleanedPPrInner
      .replace(/<w:numPr(?:\s+[^>]*)?>[\s\S]*?<\/w:numPr>/gi, '')
      .replace(/<w:pBdr(?:\s+[^>]*)?>[\s\S]*?<\/w:pBdr>/gi, '')
      .replace(/<w:pStyle\b[^>]*w:val=["'][^"']*list[^"']*["'][^>]*\/>/gi, '')
      .replace(/<w:spacing\b([^>]*?)(?:\s*\/>|>\s*<\/w:spacing>)/gi, '');
    return clampParagraphSpacing(`<w:p><w:pPr>${cleanedPPrInner}</w:pPr></w:p>`, opts);
  }
  return clampParagraphSpacing('<w:p/>', opts);
}

function tightenCellTop(tcXml) {
  const directPs = findDirectTableElements(tcXml, 'w:p');
  if (directPs.length === 0) return tcXml;

  const firstNonBlankIdx = directPs.findIndex((p) => !isBlankParagraphXml(p.xml));
  if (firstNonBlankIdx === -1) {
    const sample = directPs[0].xml;
    let out = tcXml;
    for (let i = directPs.length - 1; i >= 1; i--) {
      out = out.slice(0, directPs[i].start) + out.slice(directPs[i].end);
    }
    return out.slice(0, directPs[0].start) + makeSingleBlankParagraphXml(sample) + out.slice(directPs[0].end);
  }

  let out = tcXml;
  const clampedTarget = clampParagraphSpacing(directPs[firstNonBlankIdx].xml, { clampBefore: true });
  out = out.slice(0, directPs[firstNonBlankIdx].start) + clampedTarget + out.slice(directPs[firstNonBlankIdx].end);
  for (let i = firstNonBlankIdx - 1; i >= 0; i--) {
    out = out.slice(0, directPs[i].start) + out.slice(directPs[i].end);
  }
  return out;
}

function tightenCellBottom(tcXml, { keepTrailingBlanks = 0 } = {}) {
  const directPs = findDirectTableElements(tcXml, 'w:p');
  if (directPs.length === 0) return tcXml;

  let lastNonBlankIdx = -1;
  for (let i = directPs.length - 1; i >= 0; i--) {
    if (!isBlankParagraphXml(directPs[i].xml)) {
      lastNonBlankIdx = i;
      break;
    }
  }

  if (lastNonBlankIdx === -1) {
    const sample = directPs[0].xml;
    let out = tcXml;
    for (let i = directPs.length - 1; i >= 1; i--) {
      out = out.slice(0, directPs[i].start) + out.slice(directPs[i].end);
    }
    return out.slice(0, directPs[0].start) + makeSingleBlankParagraphXml(sample) + out.slice(directPs[0].end);
  }

  const trailingStart = lastNonBlankIdx + 1;
  if (tcXml.slice(directPs[lastNonBlankIdx].end).includes('<w:tbl')) {
    return tcXml.slice(0, directPs[lastNonBlankIdx].start) +
      clampParagraphSpacing(directPs[lastNonBlankIdx].xml, { clampAfter: true }) +
      tcXml.slice(directPs[lastNonBlankIdx].end);
  }

  const sampleBlank = trailingStart < directPs.length ? directPs[trailingStart].xml : '';
  let out = tcXml;
  for (let i = directPs.length - 1; i >= trailingStart; i--) {
    out = out.slice(0, directPs[i].start) + out.slice(directPs[i].end);
  }
  const clampedLast = clampParagraphSpacing(directPs[lastNonBlankIdx].xml, { clampAfter: true });
  const replacement = keepTrailingBlanks === 1
    ? `${clampedLast}${makeSingleBlankParagraphXml(sampleBlank)}`
    : clampedLast;
  return out.slice(0, directPs[lastNonBlankIdx].start) + replacement + out.slice(directPs[lastNonBlankIdx].end);
}

function stripTrHeight(trXml) {
  return trXml.replace(/<w:trPr(?:\s+[^>]*)?>([\s\S]*?)<\/w:trPr>/i, (_, inner) => {
    const cleanedInner = inner.replace(/<w:trHeight\b[^>]*\/>/gi, '');
    return cleanedInner.trim() ? `<w:trPr>${cleanedInner}</w:trPr>` : '';
  });
}

function normalizeSpacerRowXml(trXml) {
  let out = stripTrHeight(trXml);
  const cells = findDirectTableElements(out, 'w:tc');
  for (let i = cells.length - 1; i >= 0; i--) {
    const cleanedTc = tightenCellBottom(cells[i].xml, { keepTrailingBlanks: 0 });
    out = out.slice(0, cells[i].start) + cleanedTc + out.slice(cells[i].end);
  }
  return out;
}

function extractBookmarkMarkers(xmlSlice = '') {
  return (xmlSlice.match(/<w:bookmark(?:Start|End)\b[^>]*\/>/gi) || []).join('');
}

/**
 * Merapatkan celah vertikal di akhir daftar penyidik ("Kepada :") tepat sebelum bagian "Untuk :"
 * agar selalu tersisa tepat 1 baris kosong standar (1 spasi) tanpa paragraph spacing berlebih.
 */
export function tightenKepadaToUntukSpacingInXml(xmlInput) {
  let xml = String(xmlInput || '');
  if (!xml) return xml;

  const UNTUK_HEADER_RE = /^(?:(?:\d+|[a-z])\.\s*)?untuk\s*(?::|\s*$)/i;
  const KEPADA_HEADER_RE = /^(?:(?:\d+|[a-z])\.\s*)?kepada\s*(?::|\s*$)/i;
  const STOP_BEFORE_KEPADA_RE = /\b(MENIMBANG|MENGINGAT|PERTIMBANGAN|DASAR|DIPERINTAHKAN|TEMBUSAN|DIKELUARKAN|KASAT\s+RESKRIM|KAPOLRES|TERSANGKA|TERLAPOR|BARANG\s+BUKTI)\b/i;

  const paragraphs = findTagBlocks(xml, 'w:p');
  const pairs = [];

  for (let uIdx = 0; uIdx < paragraphs.length; uIdx++) {
    const untukP = paragraphs[uIdx];
    if (untukP.selfClosing) continue;
    const uNorm = extractXmlPlainText(untukP.xml).replace(/[\s\u00a0]+/g, ' ').trim();
    if (!UNTUK_HEADER_RE.test(uNorm)) continue;

    let lastFilledIdx = -1;
    let hasKepada = false;
    const minScan = Math.max(0, uIdx - 120);

    for (let j = uIdx - 1; j >= minScan; j--) {
      const candP = paragraphs[j];
      if (isBlankParagraphXml(candP.xml)) continue;
      if (lastFilledIdx === -1) {
        lastFilledIdx = j;
      }
      const cNorm = extractXmlPlainText(candP.xml).replace(/[\s\u00a0]+/g, ' ').trim();
      if (KEPADA_HEADER_RE.test(cNorm) || /\bkepada\s*:/i.test(cNorm)) {
        hasKepada = true;
        break;
      }
      if (STOP_BEFORE_KEPADA_RE.test(cNorm)) {
        break;
      }
    }

    if (hasKepada && lastFilledIdx !== -1 && lastFilledIdx < uIdx) {
      pairs.push({ lastFilledP: paragraphs[lastFilledIdx], untukP });
    }
  }

  if (pairs.length === 0) return xml;

  const allTables = findTagBlocks(xml, 'w:tbl');
  let prevReplaceEnd = 0;

  // Proses dari pasangan terbawah ke teratas? Evaluasi dari awal untuk filter tumpang-tindih, lalu terapkan mundur
  const ops = [];
  for (const pair of pairs) {
    const { lastFilledP, untukP } = pair;
    if (lastFilledP.start < prevReplaceEnd) continue;

    const between = xml.slice(lastFilledP.end, untukP.start);
    const hasTableTagsInBetween = /<\/?(?:w:tbl|w:tr|w:tc)\b/i.test(between);

    if (!hasTableTagsInBetween) {
      // Pola 1: paragraf selevel langsung (di body maupun di dalam sel <w:tc> yang sama)
      const betweenPs = findTagBlocks(between, 'w:p');
      if (!betweenPs.every((p) => isBlankParagraphXml(p.xml))) continue;
      const sampleBlank = betweenPs[0]?.xml || '';
      const bookmarks = extractBookmarkMarkers(between);
      const replacement =
        clampParagraphSpacing(lastFilledP.xml, { clampAfter: true }) +
        makeSingleBlankParagraphXml(sampleBlank) +
        bookmarks +
        clampParagraphSpacing(untukP.xml, { clampBefore: true });
      ops.push({ start: lastFilledP.start, end: untukP.end, replacement });
      prevReplaceEnd = untukP.end;
      continue;
    }

    // Cari tabel terdalam yang membungkus kedua paragraf (Pola 2)
    let sharedTbl = null;
    for (let t = allTables.length - 1; t >= 0; t--) {
      const tbl = allTables[t];
      if (tbl.start <= lastFilledP.start && tbl.end >= untukP.end) {
        sharedTbl = tbl;
        break;
      }
    }

    if (sharedTbl) {
      const trs = findDirectTableElements(sharedTbl.xml, 'w:tr');
      const lastRel = lastFilledP.start - sharedTbl.start;
      const lastEndRel = lastFilledP.end - sharedTbl.start;
      const untukRel = untukP.start - sharedTbl.start;
      const untukEndRel = untukP.end - sharedTbl.start;

      const trFilledIdx = trs.findIndex((tr) => tr.start <= lastRel && tr.end >= lastEndRel);
      const trUntukIdx = trs.findIndex((tr) => tr.start <= untukRel && tr.end >= untukEndRel);
      if (trFilledIdx === -1 || trUntukIdx === -1 || trFilledIdx >= trUntukIdx) continue;

      let allGapRowsBlank = true;
      for (let g = trFilledIdx + 1; g < trUntukIdx; g++) {
        if (!findTagBlocks(trs[g].xml, 'w:p').every((p) => isBlankParagraphXml(p.xml))) {
          allGapRowsBlank = false;
          break;
        }
      }
      if (!allGapRowsBlank) continue;

      const hasGapRows = trUntukIdx - trFilledIdx > 1;
      let nextTblXml = sharedTbl.xml;

      // 1. Rapikan trUntuk (indeks tertinggi -> tidak menggeser indeks sebelumnya)
      let trUntukXml = trs[trUntukIdx].xml;
      const untukCells = findDirectTableElements(trUntukXml, 'w:tc');
      for (let c = untukCells.length - 1; c >= 0; c--) {
        trUntukXml = trUntukXml.slice(0, untukCells[c].start) + tightenCellTop(untukCells[c].xml) + trUntukXml.slice(untukCells[c].end);
      }
      nextTblXml = nextTblXml.slice(0, trs[trUntukIdx].start) + trUntukXml + nextTblXml.slice(trs[trUntukIdx].end);

      // 2. Jika ada baris kosong pemisah di antara keduanya, pertahankan tepat 1 baris kosong ringkas
      if (hasGapRows) {
        for (let g = trUntukIdx - 1; g >= trFilledIdx + 2; g--) {
          nextTblXml = nextTblXml.slice(0, trs[g].start) + nextTblXml.slice(trs[g].end);
        }
        const keptSpacerXml = normalizeSpacerRowXml(trs[trFilledIdx + 1].xml);
        nextTblXml = nextTblXml.slice(0, trs[trFilledIdx + 1].start) + keptSpacerXml + nextTblXml.slice(trs[trFilledIdx + 1].end);
      }

      // 3. Rapikan trFilled
      let trFilledXml = trs[trFilledIdx].xml;
      const filledCells = findDirectTableElements(trFilledXml, 'w:tc');
      const filledRelInTr = lastFilledP.start - (sharedTbl.start + trs[trFilledIdx].start);
      for (let c = filledCells.length - 1; c >= 0; c--) {
        const cell = filledCells[c];
        const isLastFilledCell = cell.start <= filledRelInTr && filledRelInTr < cell.end;
        const keepTrailingBlanks = !hasGapRows && isLastFilledCell ? 1 : 0;
        trFilledXml = trFilledXml.slice(0, cell.start) + tightenCellBottom(cell.xml, { keepTrailingBlanks }) + trFilledXml.slice(cell.end);
      }
      trFilledXml = stripTrHeight(trFilledXml);
      nextTblXml = nextTblXml.slice(0, trs[trFilledIdx].start) + trFilledXml + nextTblXml.slice(trs[trFilledIdx].end);

      ops.push({ start: sharedTbl.start, end: sharedTbl.end, replacement: nextTblXml });
      prevReplaceEnd = sharedTbl.end;
      continue;
    }

    // Pola 3 & 4: Salah satu berada di dalam tabel dan yang lain di luar (atau di tabel berbeda)
    const tblKepada = allTables.find((t) => !allTables.some((outer) => outer !== t && outer.start < t.start && outer.end >= t.end && outer.end < untukP.start) && t.start <= lastFilledP.start && t.end <= untukP.start && lastFilledP.end <= t.end);
    const tblUntuk = allTables.find((t) => !allTables.some((outer) => outer !== t && outer.start < t.start && outer.end >= t.end) && t.start >= (tblKepada ? tblKepada.end : lastFilledP.end) && t.start <= untukP.start && untukP.end <= t.end);

    const leftEnd = tblKepada ? tblKepada.end : lastFilledP.end;
    const rightStart = tblUntuk ? tblUntuk.start : untukP.start;
    if (leftEnd > rightStart) continue;

    const gapXml = xml.slice(leftEnd, rightStart);
    if (/<w:tbl\b/i.test(gapXml)) continue;
    const gapPs = findTagBlocks(gapXml, 'w:p');
    if (!gapPs.every((p) => isBlankParagraphXml(p.xml))) continue;

    let leftStart = lastFilledP.start;
    let leftReplacement = clampParagraphSpacing(lastFilledP.xml, { clampAfter: true });

    if (tblKepada) {
      const trs = findDirectTableElements(tblKepada.xml, 'w:tr');
      const lastRel = lastFilledP.start - tblKepada.start;
      const trFilledIdx = trs.findIndex((tr) => tr.start <= lastRel && tr.end >= lastFilledP.end - tblKepada.start);
      if (trFilledIdx === -1) continue;

      let canStripTrailingRows = true;
      for (let g = trFilledIdx + 1; g < trs.length; g++) {
        if (!findTagBlocks(trs[g].xml, 'w:p').every((p) => isBlankParagraphXml(p.xml))) {
          canStripTrailingRows = false;
          break;
        }
      }
      if (!canStripTrailingRows) continue;

      let nextTblXml = tblKepada.xml;
      for (let g = trs.length - 1; g > trFilledIdx; g--) {
        nextTblXml = nextTblXml.slice(0, trs[g].start) + nextTblXml.slice(trs[g].end);
      }
      let trFilledXml = trs[trFilledIdx].xml;
      const filledCells = findDirectTableElements(trFilledXml, 'w:tc');
      for (let c = filledCells.length - 1; c >= 0; c--) {
        trFilledXml = trFilledXml.slice(0, filledCells[c].start) + tightenCellBottom(filledCells[c].xml, { keepTrailingBlanks: 0 }) + trFilledXml.slice(filledCells[c].end);
      }
      trFilledXml = stripTrHeight(trFilledXml);
      nextTblXml = nextTblXml.slice(0, trs[trFilledIdx].start) + trFilledXml + nextTblXml.slice(trs[trFilledIdx].end);
      leftStart = tblKepada.start;
      leftReplacement = nextTblXml;
    }

    let rightEnd = untukP.end;
    let rightReplacement = clampParagraphSpacing(untukP.xml, { clampBefore: true });

    if (tblUntuk) {
      const trs = findDirectTableElements(tblUntuk.xml, 'w:tr');
      const untukRel = untukP.start - tblUntuk.start;
      const trUntukIdx = trs.findIndex((tr) => tr.start <= untukRel && tr.end >= untukP.end - tblUntuk.start);
      if (trUntukIdx === -1) continue;
      let canStripLeadingRows = true;
      for (let g = 0; g < trUntukIdx; g++) {
        if (!findTagBlocks(trs[g].xml, 'w:p').every((p) => isBlankParagraphXml(p.xml))) {
          canStripLeadingRows = false;
          break;
        }
      }
      if (!canStripLeadingRows) continue;

      let nextTblXml = tblUntuk.xml;
      let trUntukXml = trs[trUntukIdx].xml;
      const untukCells = findDirectTableElements(trUntukXml, 'w:tc');
      for (let c = untukCells.length - 1; c >= 0; c--) {
        trUntukXml = trUntukXml.slice(0, untukCells[c].start) + tightenCellTop(untukCells[c].xml) + trUntukXml.slice(untukCells[c].end);
      }
      nextTblXml = nextTblXml.slice(0, trs[trUntukIdx].start) + trUntukXml + nextTblXml.slice(trs[trUntukIdx].end);
      for (let g = trUntukIdx - 1; g >= 0; g--) {
        nextTblXml = nextTblXml.slice(0, trs[g].start) + nextTblXml.slice(trs[g].end);
      }
      rightEnd = tblUntuk.end;
      rightReplacement = nextTblXml;
    }

    const sampleBlank = gapPs[0]?.xml || '';
    const bookmarks = extractBookmarkMarkers(gapXml);
    ops.push({
      start: leftStart,
      end: rightEnd,
      replacement: `${leftReplacement}${makeSingleBlankParagraphXml(sampleBlank)}${bookmarks}${rightReplacement}`
    });
    prevReplaceEnd = rightEnd;
  }

  for (let i = ops.length - 1; i >= 0; i--) {
    const op = ops[i];
    xml = xml.slice(0, op.start) + op.replacement + xml.slice(op.end);
  }
  return xml;
}

/**
 * Menghapus otomatis baris/paragraf/baris tabel slot PENYIDIK_1 s.d. PENYIDIK_5 yang NAMA-nya kosong
 * sebelum Docxtemplater merender dokumen, termasuk sisa kata "NRP", nomor urut kosong, & jabatan pasangannya,
 * serta merapatkan jarak akhir daftar penyidik ke bagian "Untuk :" menjadi 1 spasi.
 */
export function cleanEmptyInvestigatorSlotsInDocxXml(zip, dataMap = {}) {
  if (!zip || typeof zip.files !== 'object') return;

  const emptySlots = new Set();
  const filledSlots = [];
  for (let i = 1; i <= 5; i++) {
    const nameVal = String(
      dataMap[`PENYIDIK_${i}_NAMA`] ??
      dataMap[`penyidik_${i}_nama`] ??
      ''
    ).trim();
    const isEmpty = !nameVal || nameVal === '-' || /^(\.{2,}|\u2026+)$/.test(nameVal);
    if (isEmpty) {
      emptySlots.add(i);
    } else {
      filledSlots.push(i);
    }
  }

  const slotDisplayMap = new Map();
  filledSlots.forEach((slotNum, idx) => {
    slotDisplayMap.set(slotNum, idx + 1);
  });

  const PROTECTED_LABEL_RE = /\b(KEPADA|DIPERINTAHKAN|UNTUK|DASAR|MENIMBANG|DIKELUARKAN|PADA TANGGAL)\b/i;

  const processXmlString = (xmlInput, isMainDoc = false) => {
    let xml = String(xmlInput || '');
    if (emptySlots.size === 0 || !/PENYIDIK_?[1-5](?:_|\})/i.test(xml)) {
      return isMainDoc ? tightenKepadaToUntukSpacingInXml(xml) : xml;
    }

    // 1. Hapus baris tabel (<w:tr>) daun yang khusus menampung slot kosong PENYIDIK_n
    const allTrs = findTagBlocks(xml, 'w:tr');
    const leafTrs = allTrs.filter((tr, idx) => {
      for (let j = idx + 1; j < allTrs.length; j++) {
        if (allTrs[j].start >= tr.end) break;
        if (allTrs[j].start > tr.start && allTrs[j].end < tr.end) return false;
      }
      return true;
    });

    for (let k = leafTrs.length - 1; k >= 0; k--) {
      const tr = leafTrs[k];
      const plain = extractXmlPlainText(tr.xml);
      const { slotNums, otherTags } = analyzeInvestigatorSlotTags(plain);
      if (slotNums.length === 0 || otherTags.length > 0) continue;

      const allEmpty = slotNums.every((n) => emptySlots.has(n));
      if (allEmpty && !PROTECTED_LABEL_RE.test(plain)) {
        // Pastikan bukan satu-satunya baris dalam <w:tbl>
        const before = xml.slice(0, tr.start);
        const after = xml.slice(tr.end);
        const parentTblOpenIdx = before.lastIndexOf('<w:tbl');
        const siblingBefore = parentTblOpenIdx >= 0 ? /<w:tr(?=\s|>)/.test(before.slice(parentTblOpenIdx)) : false;
        const parentTblCloseIdx = after.indexOf('</w:tbl>');
        const siblingAfter = parentTblCloseIdx >= 0 ? /<w:tr(?=\s|>)/.test(after.slice(0, parentTblCloseIdx)) : false;
        if (siblingBefore || siblingAfter) {
          xml = before + after;
        }
      } else if (slotNums.length === 1 && !emptySlots.has(slotNums[0])) {
        const oldNo = slotNums[0];
        const newNo = slotDisplayMap.get(oldNo);
        if (newNo && newNo !== oldNo) {
          xml = xml.slice(0, tr.start) + renumberSlotPrefixInXml(tr.xml, oldNo, newNo) + xml.slice(tr.end);
        }
      }
    }

    // 2. Pecah paragraf berisi <w:br/> jika mencampur slot terisi dan slot kosong
    const preParagraphs = findTagBlocks(xml, 'w:p');
    for (let k = preParagraphs.length - 1; k >= 0; k--) {
      const p = preParagraphs[k];
      if (p.selfClosing || !/<w:br/i.test(p.xml)) continue;
      const plain = extractXmlPlainText(p.xml);
      const { slotNums, otherTags } = analyzeInvestigatorSlotTags(plain);
      if (otherTags.length > 0 || slotNums.length < 2) continue;
      const hasEmpty = slotNums.some((n) => emptySlots.has(n));
      const hasFilled = slotNums.some((n) => !emptySlots.has(n));
      if (hasEmpty && hasFilled) {
        const splitPieces = splitMixedSoftBreakParagraph(p.xml);
        if (splitPieces.length > 1) {
          xml = xml.slice(0, p.start) + splitPieces.join('') + xml.slice(p.end);
        }
      }
    }

    // 3. Hapus paragraf (<w:p>) milik slot kosong (termasuk baris NRP, Jabatan, & nomor urut pendampingnya)
    const paragraphs = findTagBlocks(xml, 'w:p');
    const removeIndices = new Set();
    const renumberMap = new Map();

    paragraphs.forEach((p, idx) => {
      if (p.selfClosing) return;
      const plain = extractXmlPlainText(p.xml);
      const { slotNums, otherTags } = analyzeInvestigatorSlotTags(plain);
      if (slotNums.length === 0 || otherTags.length > 0) return;

      const allEmpty = slotNums.every((n) => emptySlots.has(n));
      if (allEmpty && !PROTECTED_LABEL_RE.test(plain)) {
        removeIndices.add(idx);
        // Cek apakah paragraf tepat sebelumnya hanya berisi nomor slot ("3." / "4." / "5.")
        if (idx > 0 && slotNums.length === 1) {
          const prevP = paragraphs[idx - 1];
          const gap = xml.slice(prevP.end, p.start);
          if (!gap.trim()) {
            const prevPlain = extractXmlPlainText(prevP.xml).trim();
            if (new RegExp(`^${slotNums[0]}[.)]?$`).test(prevPlain)) {
              removeIndices.add(idx - 1);
            }
          }
        }
      } else if (slotNums.length === 1 && !emptySlots.has(slotNums[0])) {
        const oldNo = slotNums[0];
        const newNo = slotDisplayMap.get(oldNo);
        if (newNo && newNo !== oldNo) {
          renumberMap.set(idx, { oldNo, newNo });
        }
      }
    });

    if (removeIndices.size > 0 || renumberMap.size > 0) {
      for (let idx = paragraphs.length - 1; idx >= 0; idx--) {
        const p = paragraphs[idx];
        if (renumberMap.has(idx)) {
          const { oldNo, newNo } = renumberMap.get(idx);
          xml = xml.slice(0, p.start) + renumberSlotPrefixInXml(p.xml, oldNo, newNo) + xml.slice(p.end);
          continue;
        }
        if (!removeIndices.has(idx)) continue;

        const before = xml.slice(0, p.start);
        const after = xml.slice(p.end);
        const tcOpenIdx = before.lastIndexOf('<w:tc');
        const tcCloseBefore = before.lastIndexOf('</w:tc>');
        const isInsideTc = tcOpenIdx > tcCloseBefore;

        if (isInsideTc) {
          const tcSliceBefore = before.slice(tcOpenIdx);
          const tcCloseAfterIdx = after.indexOf('</w:tc>');
          const tcSliceAfter = tcCloseAfterIdx >= 0 ? after.slice(0, tcCloseAfterIdx) : '';
          const hasOtherPInTc = /<w:p(?=\s|>|\/)/.test(tcSliceBefore) || /<w:p(?=\s|>|\/)/.test(tcSliceAfter);
          if (!hasOtherPInTc) {
            xml = before + '<w:p/>' + after;
            continue;
          }
        }
        xml = before + after;
      }
    }

    return isMainDoc ? tightenKepadaToUntukSpacingInXml(xml) : xml;
  };

  Object.keys(zip.files).forEach((fileName) => {
    if (fileName === 'word/document.xml' || /^word\/(?:header|footer)\d*\.xml$/i.test(fileName)) {
      try {
        const originalXml = zip.file(fileName).asText();
        const cleanedXml = processXmlString(originalXml, fileName === 'word/document.xml');
        if (cleanedXml !== originalXml) {
          zip.file(fileName, cleanedXml);
        }
      } catch {
        // Lewati jika file XML gagal dibaca
      }
    }
  });
}

export function normalizeDocxXml(zip) {
  Object.keys(zip.files).forEach((fileName) => {
    if (fileName.endsWith('.xml') || fileName.endsWith('.xml.rels')) {
      try {
        let content = zip.file(fileName).asText();
        // Replace 2 or more curly braces with single curly brace
        const cleaned = content.replace(/\{\{+/g, '{').replace(/\}\}+/g, '}');
        zip.file(fileName, cleaned);
      } catch {
        // Skip binary or non-text xml if any
      }
    }
  });
}

// ============================================================================
// STANDAR PENAMAAN FILE OUTPUT UNDUHAN .DOCX TERPUSAT
// ============================================================================

const SHORT_MONTH_ABBR_ID = [
  'JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN',
  'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'
];

const FULL_MONTH_NAME_TO_ABBR = {
  JANUARI: 'JAN', FEBRUARI: 'FEB', MARET: 'MAR', APRIL: 'APR',
  MEI: 'MEI', JUNI: 'JUN', JULI: 'JUL', AGUSTUS: 'AGU',
  SEPTEMBER: 'SEP', OKTOBER: 'OKT', NOVEMBER: 'NOV', NOPEMBER: 'NOV', DESEMBER: 'DES'
};

const ROMAN_MONTH_REGEX = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/i;
const WINDOWS_ILLEGAL_FILENAME_CHARS = /[\\/:*?"<>|\u0000-\u001F]+/g;

function sanitizeFilenameSegment(raw = '') {
  return String(raw || '')
    .replace(WINDOWS_ILLEGAL_FILENAME_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .trim();
}

function truncateSubjectForFilename(rawName = '', maxLen = 35) {
  const cleaned = sanitizeFilenameSegment(rawName).toUpperCase();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;

  const hasDkk = /\s+DKK$/i.test(cleaned);
  const suffix = hasDkk ? ' DKK' : '';
  const body = hasDkk ? cleaned.replace(/\s+DKK$/i, '').trim() : cleaned;
  const budget = Math.max(8, maxLen - suffix.length);
  if (body.length <= budget) return `${body}${suffix}`.trim();

  const sliced = body.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace >= Math.floor(budget * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return `${trimmed.replace(/[.,-]+$/, '').trim()}${suffix}`.trim();
}

/**
 * Ekstraksi kode LP / LI singkat untuk nama file unduhan:
 * - "LP/B/37/XII/2026/SPKT/Polres Kolaka Timur/Polda Sulawesi Tenggara" -> "LP 37"
 * - "LP/A/2/V/2026/SPKT/Polres Koltim" -> "LP 2"
 * - "LI/14/IV/2026/Satreskrim" -> "LI 14"
 */
export function extractShortLpLabel(nomorLp = '') {
  const raw = String(nomorLp || '').trim().replace(/\s+/g, ' ');
  if (!raw || /^[-.\u2026]+$/.test(raw)) return '';

  let prefix = 'LP';
  if (/^\s*LI\b/i.test(raw) || /(?:^|[\s/])LI(?=[/\-\s])/i.test(raw)) {
    prefix = 'LI';
  } else if (/^\s*LP\b/i.test(raw) || /(?:^|[\s/])LP(?=[/\-\s])/i.test(raw)) {
    prefix = 'LP';
  } else if (/\bDUMAS\b/i.test(raw)) {
    prefix = 'DUMAS';
  }

  const slashParts = raw.split('/').map((s) => s.trim()).filter(Boolean);
  if (slashParts.length >= 2) {
    for (let i = 1; i < slashParts.length; i++) {
      const seg = slashParts[i].replace(/\.+$/, '').trim();
      if (!seg || /^[-.\u2026_]+$/.test(seg)) continue;
      if (ROMAN_MONTH_REGEX.test(seg)) continue;
      if (/^RES\./i.test(seg)) continue;
      if (/^(?:19|20)\d{2}$/.test(seg) && i > 2) continue;
      if (/^\d+[A-Za-z0-9.-]*$/.test(seg)) {
        const normalizedNum = /^\d+$/.test(seg) ? String(parseInt(seg, 10)) : seg;
        return sanitizeFilenameSegment(`${prefix} ${normalizedNum}`);
      }
    }
  }

  const fallbackMatch = raw.match(/(?:LP|LI|DUMAS)[^0-9]{0,20}?(\d+[A-Za-z0-9.-]*)/i) || raw.match(/\b(\d{1,5})\b/);
  if (fallbackMatch && fallbackMatch[1]) {
    const cleanNum = fallbackMatch[1].replace(/\.+$/, '').trim();
    const normalizedNum = /^\d+$/.test(cleanNum) ? String(parseInt(cleanNum, 10)) : cleanNum;
    return sanitizeFilenameSegment(`${prefix} ${normalizedNum}`);
  }
  return '';
}

/**
 * Ekstraksi segmen nomor urut surat utama dari nomor dinas lengkap:
 * - "SP.Sidik/50/XII/RES.1.8/2026/Satreskrim" -> "50"
 * - "B/11.a/IV/RES.1.11./2026/Satreskrim" -> "11.a"
 * - "B/11a/IV/RES.1.11./2026/Satreskrim" -> "11a"
 * - "B/SP2HP/15/V/RES.1.24./2026/Satreskrim" -> "15"
 */
export function extractShortDocNumber(nomorSurat = '') {
  const raw = String(nomorSurat || '').trim().replace(/\s+/g, ' ');
  if (!raw || /^[-.\u2026_]+$/.test(raw)) return '';
  if (/\.{3,}|\u2026|_{3,}/.test(raw)) {
    // Jika masih placeholder titik-titik pada segmen nomor, anggap belum ada nomor
    const withoutDots = raw.replace(/\.{3,}|\u2026|_{3,}/g, '');
    if (!/\d/.test(withoutDots.split('/')[1] || '')) return '';
  }

  const slashParts = raw.split('/').map((s) => s.trim()).filter(Boolean);
  if (slashParts.length >= 2) {
    for (let i = 1; i < slashParts.length; i++) {
      const seg = slashParts[i].replace(/\.+$/, '').trim();
      if (!seg || /^[-.\u2026_]+$/.test(seg)) continue;
      if (ROMAN_MONTH_REGEX.test(seg)) continue;
      if (/^RES\./i.test(seg)) continue;
      if (/^(?:19|20)\d{2}$/.test(seg)) continue;
      if (/^\d+[A-Za-z0-9.-]*$/.test(seg)) {
        return sanitizeFilenameSegment(seg);
      }
    }
  }

  const pureMatch = raw.match(/^\d+[A-Za-z0-9.-]*$/);
  if (pureMatch) return sanitizeFilenameSegment(raw);

  const tokenMatch = raw.match(/(?:^|[\s/-])(\d+[A-Za-z0-9.-]*)(?=$|[\s/-])/);
  if (tokenMatch && tokenMatch[1] && !/^(?:19|20)\d{2}$/.test(tokenMatch[1])) {
    return sanitizeFilenameSegment(tokenMatch[1]);
  }
  return '';
}

function formatShortDateLabelForFilename(rawDate = '') {
  const s = String(rawDate || '').trim();
  if (!s || /^[-.\u2026]+$/.test(s)) return '';

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const dayNum = parseInt(isoMatch[3], 10);
    if (monthIdx >= 0 && monthIdx < 12 && dayNum >= 1 && dayNum <= 31) {
      return `${dayNum} ${SHORT_MONTH_ABBR_ID[monthIdx]}`;
    }
  }

  const idLongMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+\d{4})?$/);
  if (idLongMatch) {
    const dayNum = parseInt(idLongMatch[1], 10);
    const monUp = idLongMatch[2].toUpperCase();
    const abbr = FULL_MONTH_NAME_TO_ABBR[monUp] || (SHORT_MONTH_ABBR_ID.includes(monUp) ? monUp : '');
    if (dayNum >= 1 && dayNum <= 31 && abbr) {
      return `${dayNum} ${abbr}`;
    }
  }

  return sanitizeFilenameSegment(s).toUpperCase().slice(0, 14);
}

const MINDIK_DOWNLOAD_FILENAME_MAP = {
  // === MINDIK OBJEK ORANG (TERSANGKA / SAKSI / KORBAN / PIHAK / TERLAPOR) ===
  SPRIN_HAN_DAN_BA: { prefix: 'SP HAN', mode: 'person', roleLabel: 'TSK' },
  SPRIN_HAN: { prefix: 'SP HAN', mode: 'person', roleLabel: 'TSK' },
  BA_HAN: { prefix: 'BA HAN', mode: 'person', roleLabel: 'TSK' },
  SPRIN_KAP_DAN_BA: { prefix: 'SP KAP', mode: 'person', roleLabel: 'TSK' },
  SPRIN_KAP: { prefix: 'SP KAP', mode: 'person', roleLabel: 'TSK' },
  BA_KAP: { prefix: 'BA KAP', mode: 'person', roleLabel: 'TSK' },
  TAP_TSK: { prefix: 'SP TAP', mode: 'person', roleLabel: 'TSK' },
  SP_TAP_TSK: { prefix: 'SP TAP', mode: 'person', roleLabel: 'TSK' },
  PEMBERITAHUAN_TAP_TSK: { prefix: 'PEMBERITAHUAN TAP', mode: 'person', roleLabel: 'TSK' },
  PEMBERITAHUAN_TAP_TSK_JPU: { prefix: 'PEMBERITAHUAN TAP TSK JPU', mode: 'person', roleLabel: '' },
  SPDP_TSK: { prefix: 'SPDP', mode: 'person', roleLabel: 'TSK' },
  SPDP_TERLAPOR: { prefix: 'SPDP', mode: 'person', roleLabel: 'TERLAPOR' },
  SPDP_KORPORASI: { prefix: 'SPDP KORPORASI', mode: 'person', roleLabel: '' },
  SPDP_LANJUTAN_TSK: { prefix: 'SPDP LANJUTAN', mode: 'person', roleLabel: 'TSK' },
  SPDP_LANJUTAN_KORPORASI: { prefix: 'SPDP LANJUTAN KORPORASI', mode: 'person', roleLabel: '' },
  SPDP_KORWAS_PPNS_TSK_ORANG: { prefix: 'SPDP KORWAS PPNS', mode: 'person', roleLabel: 'TSK' },
  SPDP_KORWAS_PPNS_TSK_KORPORASI: { prefix: 'SPDP KORWAS PPNS KORPORASI', mode: 'person', roleLabel: '' },
  SPGL_SAKSI_1: { prefix: 'SPGL 1', mode: 'person', roleLabel: 'SAKSI' },
  SPGL_SAKSI_2: { prefix: 'SPGL 2', mode: 'person', roleLabel: 'SAKSI' },
  SPGL_TSK_1: { prefix: 'SPGL 1', mode: 'person', roleLabel: 'TSK' },
  SPGL_TSK_2: { prefix: 'SPGL 2', mode: 'person', roleLabel: 'TSK' },
  SPRIN_BAWA_SAKSI_DAN_BA: { prefix: 'SP BAWA', mode: 'person', roleLabel: 'SAKSI' },
  SPRIN_BAWA_TSK_DAN_BA: { prefix: 'SP BAWA', mode: 'person', roleLabel: 'TSK' },
  SPRIN_BAWA_LEWAT_KAP: { prefix: 'SP BAWA HADAP', mode: 'person', roleLabel: 'TSK' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA: { prefix: 'BA HAK', mode: 'person', roleLabel: 'TSK' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI: { prefix: 'BA HAK', mode: 'person', roleLabel: 'SAKSI' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN: { prefix: 'BA HAK', mode: 'person', roleLabel: 'KORBAN' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN: { prefix: 'BA HAK PEREMPUAN', mode: 'person', roleLabel: '' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA: { prefix: 'BA HAK LANSIA', mode: 'person', roleLabel: '' },
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS: { prefix: 'BA HAK DISABILITAS', mode: 'person', roleLabel: '' },
  BA_PEMULIHAN_HAK: { prefix: 'BA PULIH HAK', mode: 'person', roleLabel: '' },
  BA_PENYITAAN: { prefix: 'BA SITA', mode: 'person', roleLabel: '', includeDate: true },
  SURAT_TANDA_PENERIMAAN: { prefix: 'STP', mode: 'person', roleLabel: '' },
  SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA: { prefix: 'PEMBERITAHUAN KAP', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PELEPASAN_PENANGKAPAN: { prefix: 'SP LEPAS KAP', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA: { prefix: 'PEMBERITAHUAN HAN', mode: 'person', roleLabel: 'TSK' },
  MINTA_PANJANG_HAN_40_KN: { prefix: 'MOHON PANJANG HAN PU', mode: 'person', roleLabel: 'TSK' },
  SPRIN_PANJANG_HAN_40_KN_DAN_BA: { prefix: 'SP PANJANG HAN PU', mode: 'person', roleLabel: 'TSK' },
  PEMBERITAHUAN_PANJANG_HAN_40_KN: { prefix: 'PEMBERITAHUAN PANJANG HAN PU', mode: 'person', roleLabel: 'TSK' },
  MINTA_PANJANG_HAN_30_KPN1: { prefix: 'MOHON PANJANG HAN PN1', mode: 'person', roleLabel: 'TSK' },
  SPRIN_PANJANG_HAN_30_KPN1_DAN_BA: { prefix: 'SP PANJANG HAN PN1', mode: 'person', roleLabel: 'TSK' },
  PEMBERITAHUAN_PANJANG_HAN_30_KPN1: { prefix: 'PEMBERITAHUAN PANJANG HAN PN1', mode: 'person', roleLabel: 'TSK' },
  MINTA_PANJANG_HAN_30_KPN2: { prefix: 'MOHON PANJANG HAN PN2', mode: 'person', roleLabel: 'TSK' },
  SPRIN_PANJANG_HAN_30_KPN2_DAN_BA: { prefix: 'SP PANJANG HAN PN2', mode: 'person', roleLabel: 'TSK' },
  PEMBERITAHUAN_PANJANG_HAN_30_KPN2: { prefix: 'PEMBERITAHUAN PANJANG HAN PN2', mode: 'person', roleLabel: 'TSK' },
  SPRIN_KELUAR_HAN: { prefix: 'SP KELUAR HAN', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENGELUARAN_TAHANAN: { prefix: 'SP KELUAR HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN: { prefix: 'TAP JAMINAN HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN: { prefix: 'TAP TANGGUNGAN HAN', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN: { prefix: 'SP TANGGUH HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA: { prefix: 'PEMBERITAHUAN TANGGUH HAN', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN: { prefix: 'SP CABUT TANGGUH HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA: { prefix: 'PEMBERITAHUAN CABUT TANGGUH', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN: { prefix: 'SP ALIH HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA: { prefix: 'PEMBERITAHUAN ALIH HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS: { prefix: 'MOHON RAWAT INAP', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN: { prefix: 'SP BANTAR HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA: { prefix: 'PEMBERITAHUAN BANTAR HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP: { prefix: 'AMBIL TAHANAN RS', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN: { prefix: 'SP CABUT BANTAR HAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA: { prefix: 'PEMBERITAHUAN CABUT BANTAR', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENAHANAN_LANJUTAN: { prefix: 'SP HAN LANJUTAN', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA: { prefix: 'PEMBERITAHUAN HAN LANJUTAN', mode: 'person', roleLabel: 'TSK' },
  BA_TAHANAN_MELARIKAN_DIRI: { prefix: 'BA TAHANAN KABUR', mode: 'person', roleLabel: 'TSK' },
  SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN: { prefix: 'SP GELEDAH BADAN', mode: 'person', roleLabel: 'TSK' },
  DAFTAR_PENCARIAN_ORANG_DPO: { prefix: 'DPO', mode: 'person', roleLabel: 'TSK' },
  SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN: { prefix: 'BANTUAN DPO', mode: 'person', roleLabel: 'TSK' },
  BERITA_ACARA_PENCARIAN_ORANG_DPO: { prefix: 'BA CARI DPO', mode: 'person', roleLabel: 'TSK' },
  BERITA_ACARA_PENYERAHAN_DIRI_DPO: { prefix: 'BA SERAH DIRI DPO', mode: 'person', roleLabel: 'TSK' },
  PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO: { prefix: 'CABUT DPO', mode: 'person', roleLabel: 'TSK' },
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN: { prefix: 'PEMBERITAHUAN CABUT DPO', mode: 'person', roleLabel: 'TSK' },
  SURAT_UNDANGAN_KLARIFIKASI: { prefix: 'UNDANGAN KLARIFIKASI', mode: 'person', roleLabel: '' },
  VER_LUKA: { prefix: 'VER LUKA', mode: 'person', roleLabel: '' },
  VER_MAYAT: { prefix: 'VER MAYAT', mode: 'person', roleLabel: '' },
  VER_PSIKIATRIKUM: { prefix: 'VER PSIKIATRIKUM', mode: 'person', roleLabel: '' },

  // === MINDIK UMUM (LEVEL PERKARA / TIDAK BEROBJEK 1 ORANG) ===
  SPRIN_SIDIK: { prefix: 'SP SIDIK', mode: 'general' },
  SPRIN_SIDIK_MORE_5: { prefix: 'SP SIDIK', mode: 'general' },
  SPRIN_SIDIK_TAMBAHAN: { prefix: 'SP SIDIK TAMBAHAN', mode: 'general' },
  SPGAS_SIDIK: { prefix: 'SP GAS SIDIK', mode: 'general' },
  SPGAS_SIDIK_MORE_5: { prefix: 'SP GAS SIDIK', mode: 'general' },
  SPGAS_SIDIK_TAMBAHAN: { prefix: 'SP GAS SIDIK TAMBAHAN', mode: 'general' },
  SPRIN_GAS_SIDIK: { prefix: 'SP GAS SIDIK', mode: 'general' },
  SPRIN_LIDIK: { prefix: 'SP LIDIK', mode: 'general' },
  SPGAS_LIDIK: { prefix: 'SP GAS LIDIK', mode: 'general' },
  SPRIN_GAS_LIDIK: { prefix: 'SP GAS LIDIK', mode: 'general' },
  SPRIN_SIDIK_LANJUTAN: { prefix: 'SP SIDIK LANJUTAN', mode: 'general' },
  SPGAS_SIDIK_LANJUTAN: { prefix: 'SP GAS SIDIK LANJUTAN', mode: 'general' },
  SPRIN_GAS_SIDIK_LANJUTAN: { prefix: 'SP GAS SIDIK LANJUTAN', mode: 'general' },
  SPGAS_KAP: { prefix: 'SP GAS KAP', mode: 'person', roleLabel: 'TSK' },
  SPRIN_SITA_UMUM: { prefix: 'SP SITA', mode: 'general' },
  PERMOHONAN_PERSETUJUAN_SITA: { prefix: 'MOHON SETUJU SITA KPN', mode: 'general' },
  SP2HP_PENYIDIKAN: { prefix: 'SP2HP SIDIK', mode: 'general' },
  SP2HP_PENYELIDIKAN: { prefix: 'SP2HP LIDIK', mode: 'general' },
  PENGANTAR_BP_TAHAP1: { prefix: 'PENGANTAR TAHAP 1', mode: 'general' },
  PENGANTAR_BP_KEMBALI_P19: { prefix: 'PENGANTAR P19', mode: 'general' },
  PENGANTAR_TAHAP2: { prefix: 'PENGANTAR TAHAP 2', mode: 'general' },
  SAMPUL_BERKAS_PERKARA: { prefix: 'SAMPUL BERKAS PERKARA', mode: 'general' },
  TANDA_TERIMA_BP_TAHAP1: { prefix: 'TANDA TERIMA TAHAP 1', mode: 'general' },
  TANDA_TERIMA_BP_KEMBALI_P19: { prefix: 'TANDA TERIMA P19', mode: 'general' },
  BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II: { prefix: 'BA SERAH TAHAP 2', mode: 'general' },
  SPDP_TANPA_TERSANGKA: { prefix: 'SPDP TANPA TSK', mode: 'general' },
  PENGIRIMAN_KEMBALI_SPDP_P20: { prefix: 'SPDP KEMBALI P20', mode: 'general' },
  SPDP_KORWAS_PPNS_TANPA_TSK: { prefix: 'SPDP KORWAS PPNS', mode: 'general' },
  SPRIN_BUNGKUS_SEGEL: { prefix: 'SP BUNGKUS SEGEL', mode: 'general' },
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK: { prefix: 'SP GELEDAH RUMAH', mode: 'general' },
  SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN: { prefix: 'MOHON SETUJU GELEDAH KPN', mode: 'general' },
  SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN: { prefix: 'MOHON IZIN GELEDAH KPN', mode: 'general' },
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN: { prefix: 'SP GELEDAH RUMAH IZIN PN', mode: 'general' },
  DAFTAR_PENCARIAN_BARANG_DPB: { prefix: 'DPB', mode: 'general' },
  SURAT_BANTUAN_PENCARIAN_DPB_SATKER_LAIN: { prefix: 'BANTUAN DPB', mode: 'general' },
  BERITA_ACARA_PENCARIAN_BARANG_DPB: { prefix: 'BA CARI DPB', mode: 'general' },
  BERITA_ACARA_PENEMUAN_BARANG_DPB: { prefix: 'BA TEMU DPB', mode: 'general' },
  PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB: { prefix: 'CABUT DPB', mode: 'general' },
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN: { prefix: 'PEMBERITAHUAN CABUT DPB', mode: 'general' },
  SPRIN_PENGHENTIAN_PENYIDIKAN: { prefix: 'SP HENTI SIDIK', mode: 'general' },
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN: { prefix: 'TAP HENTI SIDIK', mode: 'general' },
  SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU: { prefix: 'PEMBERITAHUAN SP3 PU', mode: 'general' },
  SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: { prefix: 'SP CABUT HENTI SIDIK', mode: 'general' },
  SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: { prefix: 'TAP CABUT HENTI SIDIK', mode: 'general' },
  SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: { prefix: 'SP HENTI SIDIK GELAR PU', mode: 'general' },
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: { prefix: 'TAP HENTI SIDIK GELAR PU', mode: 'general' },
  SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU: { prefix: 'PEMBERITAHUAN SP3 GELAR PU', mode: 'general' },
  SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF: { prefix: 'SP HENTI LIDIK RJ', mode: 'general' },
  SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ: { prefix: 'TAP HENTI LIDIK RJ', mode: 'general' },
  SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF: { prefix: 'SP HENTI SIDIK RJ', mode: 'general' },
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ: { prefix: 'TAP HENTI SIDIK RJ', mode: 'general' },
  SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ: { prefix: 'KESEPAKATAN RJ', mode: 'general' }
};

function buildFallbackPrefixFromTitle(templateTitle = '', templateCode = '') {
  const base = sanitizeFilenameSegment(templateTitle || templateCode || 'DOKUMEN MINDIK')
    .toUpperCase()
    .replace(/\bSURAT PERINTAH TUGAS\b/g, 'SP GAS')
    .replace(/\bSURAT PERINTAH\b/g, 'SP')
    .replace(/\bSURAT KETETAPAN\b/g, 'TAP')
    .replace(/\bSURAT PANGGILAN\b/g, 'SPGL')
    .replace(/\bBERITA ACARA\b/g, 'BA')
    .replace(/\bPERMOHONAN\b/g, 'MOHON')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (base.length <= 30) return base || 'DOKUMEN MINDIK';
  const cut = base.slice(0, 30);
  const sp = cut.lastIndexOf(' ');
  return (sp >= 15 ? cut.slice(0, sp) : cut).trim() || 'DOKUMEN MINDIK';
}

/**
 * Builder nama file unduhan `.docx` standar terpusat untuk seluruh Mindik:
 * - Mindik objek orang: `<SINGKATAN> [<PERAN>] <NAMA_SUBJEK> [<TGL_SINGKAT>] <LP_SINGKAT>.docx`
 * - Mindik umum: `<SINGKATAN> [NOMOR <NO_SURAT_SINGKAT>] <LP_SINGKAT>.docx`
 * Menggunakan spasi biasa dan aman untuk Windows File Explorer.
 */
export function buildMindikDownloadFilename({
  templateCode = '',
  templateTitle = '',
  nomorSurat = '',
  nomorLp = '',
  targetSubjectName = '',
  targetSubjectRole = '',
  extraDateLabel = ''
} = {}) {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canonical = toCanonicalMindikCode(rawUpper, templateTitle) || rawUpper;
  const spec =
    MINDIK_DOWNLOAD_FILENAME_MAP[canonical] ||
    MINDIK_DOWNLOAD_FILENAME_MAP[rawUpper] ||
    null;

  const lpShort = extractShortLpLabel(nomorLp);
  const docNoShort = extractShortDocNumber(nomorSurat);
  const subjectClean = truncateSubjectForFilename(targetSubjectName, 35);
  const shortDate = formatShortDateLabelForFilename(extraDateLabel);

  const prefix = spec?.prefix || buildFallbackPrefixFromTitle(templateTitle, canonical);
  const isPersonDoc = spec
    ? spec.mode === 'person'
    : Boolean(subjectClean);

  const parts = [prefix];

  if (isPersonDoc) {
    if (subjectClean) {
      let rolePart = spec?.roleLabel || '';
      if (!spec && targetSubjectRole) {
        const rUp = String(targetSubjectRole).toUpperCase().trim();
        if (rUp === 'TERSANGKA' || rUp === 'TSK') rolePart = 'TSK';
        else if (rUp === 'SAKSI' || rUp === 'KORBAN' || rUp === 'TERLAPOR') rolePart = rUp;
      }
      if (rolePart && !prefix.toUpperCase().includes(rolePart)) {
        parts.push(rolePart);
      }
      parts.push(subjectClean);
      if (spec?.includeDate && shortDate) {
        parts.push(shortDate);
      }
    } else if (docNoShort) {
      parts.push(`NOMOR ${docNoShort}`);
    }
  } else if (docNoShort) {
    parts.push(`NOMOR ${docNoShort}`);
  }

  if (lpShort) {
    parts.push(lpShort);
  }

  const baseName = sanitizeFilenameSegment(parts.filter(Boolean).join(' ')) || 'DOKUMEN MINDIK';
  return `${baseName}.docx`;
}
