// IDs with this namespace are created once when a witness is added to a case.
// Legacy IDs, including positional IDs, require an explicit verification flow.
const WITNESS_ID_PATTERN = /^witness-v1-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const BA_HAK_TERSANGKA_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA';
export const S383_WITNESS_ROLE_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI';
export const BA_HAK_SAKSI_CODE = S383_WITNESS_ROLE_CODE;
export const BA_HAK_KORBAN_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN';
export const BA_HAK_DISABILITAS_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS';
export const S383_WOMEN_RIGHTS_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN';
export const BA_HAK_PEREMPUAN_CODE = S383_WOMEN_RIGHTS_CODE;
export const BA_HAK_LANSIA_CODE = 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA';
export const BA_PEMULIHAN_HAK_CODE = 'BA_PEMULIHAN_HAK';

export const S383_WITNESS_FLOW_CODES = Object.freeze([
  S383_WITNESS_ROLE_CODE,
  S383_WOMEN_RIGHTS_CODE
]);

export const BA_HAK_ROLE_CODES = Object.freeze([
  BA_HAK_TERSANGKA_CODE,
  BA_HAK_SAKSI_CODE,
  BA_HAK_KORBAN_CODE
]);

export const BA_HAK_ADDITIONAL_CODES = Object.freeze([
  BA_HAK_PEREMPUAN_CODE,
  BA_HAK_LANSIA_CODE,
  BA_HAK_DISABILITAS_CODE
]);

export const BA_HAK_SUBJECT_FLOW_CODES = Object.freeze([
  ...BA_HAK_ROLE_CODES,
  ...BA_HAK_ADDITIONAL_CODES
]);

// All 7 BA Hak master .docx files (027-033) have no {NOMOR_SURAT} in document body.
export const BA_HAK_NO_NUMBER_CODES = Object.freeze([
  BA_HAK_TERSANGKA_CODE,
  BA_HAK_SAKSI_CODE,
  BA_HAK_KORBAN_CODE,
  BA_HAK_DISABILITAS_CODE,
  BA_HAK_PEREMPUAN_CODE,
  BA_HAK_LANSIA_CODE,
  BA_PEMULIHAN_HAK_CODE
]);

const S383_DRAFT_PREFIX = 'emindik_s383_draft_v1::';

const S383_PERSON11_ATTRS = Object.freeze([
  'NAMA',
  'NIK',
  'KEWARGANEGARAAN',
  'JENIS_KELAMIN',
  'TTL',
  'UMUR',
  'PEKERJAAN',
  'PENDIDIKAN',
  'AGAMA',
  'STATUS_KAWIN',
  'ALAMAT'
]);

export const S383_WITNESS_BIODATA_KEYS = Object.freeze([
  ...S383_PERSON11_ATTRS.map((attr) => `${attr}_SAKSI`),
  ...S383_PERSON11_ATTRS.map((attr) => `${attr}_KORBAN`),
  ...S383_PERSON11_ATTRS.map((attr) => `${attr}_PIHAK`),
  'SAKSI_NAMA',
  'SAKSI_NIK',
  'SAKSI_TTL',
  'SAKSI_PEKERJAAN',
  'KERJA_SAKSI',
  'SAKSI_ALAMAT',
  'NAMA_DIPANGGIL'
]);

export const S383_DRAFT_ALLOWED_KEYS = Object.freeze([
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  'HARI_BA_HAK',
  'TANGGAL_BA_HAK',
  'BULAN_BA_HAK',
  'TAHUN_BA_HAK',
  'TERBILANG_TAHUN_BA_HAK',
  'JAM_BA_HAK',
  'URAIAN_PEMENUHAN_HAK',
  'TEMPAT_SURAT',
  'SAKSI_1_TIPE',
  'SAKSI_1_PERSONEL_ID',
  'NAMA_SAKSI_1',
  'NIK_SAKSI_1',
  'TTL_SAKSI_1',
  'PEKERJAAN_SAKSI_1',
  'KEWARGANEGARAAN_SAKSI_1',
  'AGAMA_SAKSI_1',
  'ALAMAT_SAKSI_1',
  'JABATAN_SAKSI_1',
  'SAKSI_2_TIPE',
  'SAKSI_2_PERSONEL_ID',
  'NAMA_SAKSI_2',
  'NIK_SAKSI_2',
  'TTL_SAKSI_2',
  'PEKERJAAN_SAKSI_2',
  'KEWARGANEGARAAN_SAKSI_2',
  'AGAMA_SAKSI_2',
  'ALAMAT_SAKSI_2',
  'JABATAN_SAKSI_2'
]);

const S383_RESET_ON_SWITCH_KEYS = Object.freeze([
  'URAIAN_PEMENUHAN_HAK',
  'TANGGAL_BA_HAK_DATE',
  'TANGGAL_BA_HAK_ISO',
  'JAM_BA_HAK_TIME',
  'SAKSI_1_TIPE',
  'SAKSI_1_PERSONEL_ID',
  'NAMA_SAKSI_1',
  'NIK_SAKSI_1',
  'TTL_SAKSI_1',
  'PEKERJAAN_SAKSI_1',
  'KEWARGANEGARAAN_SAKSI_1',
  'AGAMA_SAKSI_1',
  'ALAMAT_SAKSI_1',
  'JABATAN_SAKSI_1',
  'SAKSI_2_TIPE',
  'SAKSI_2_PERSONEL_ID',
  'NAMA_SAKSI_2',
  'NIK_SAKSI_2',
  'TTL_SAKSI_2',
  'PEKERJAAN_SAKSI_2',
  'KEWARGANEGARAAN_SAKSI_2',
  'AGAMA_SAKSI_2',
  'ALAMAT_SAKSI_2',
  'JABATAN_SAKSI_2'
]);

export function isS383WitnessFlowCode(templateCode) {
  return S383_WITNESS_FLOW_CODES.includes(String(templateCode || '').trim());
}

export function isBaHakNoNumberCode(templateCode) {
  return BA_HAK_NO_NUMBER_CODES.includes(String(templateCode || '').trim());
}

export function isBaHakRoleCode(templateCode) {
  return BA_HAK_ROLE_CODES.includes(String(templateCode || '').trim());
}

export function isBaHakAdditionalCode(templateCode) {
  return BA_HAK_ADDITIONAL_CODES.includes(String(templateCode || '').trim());
}

export function isBaHakSubjectFlowCode(templateCode) {
  return BA_HAK_SUBJECT_FLOW_CODES.includes(String(templateCode || '').trim());
}

export function normalizeBaHakRole(role) {
  const raw = String(role || '').trim().toLowerCase();
  if (raw === 'saksi') return 'Saksi';
  if (raw === 'tersangka' || raw === 'tsk') return 'Tersangka';
  if (raw === 'korban' || raw === 'pelapor') return 'Korban';
  return '';
}

export function getRoleCodeForSubjectRole(role) {
  const norm = normalizeBaHakRole(role);
  if (norm === 'Saksi') return BA_HAK_SAKSI_CODE;
  if (norm === 'Tersangka') return BA_HAK_TERSANGKA_CODE;
  if (norm === 'Korban') return BA_HAK_KORBAN_CODE;
  return '';
}

export function getDefaultRoleForBaHakCode(templateCode) {
  const code = String(templateCode || '').trim();
  if (code === BA_HAK_SAKSI_CODE) return 'Saksi';
  if (code === BA_HAK_TERSANGKA_CODE) return 'Tersangka';
  if (code === BA_HAK_KORBAN_CODE) return 'Korban';
  return '';
}

export function isFemaleSubject(subject) {
  const raw = String(subject?.jenis_kelamin || subject?.jk || subject?.gender || '').trim().toLowerCase();
  return raw === 'perempuan' || raw === 'wanita';
}

export function getApplicableRightsDocsForSubject(subject, role) {
  const normalizedRole = normalizeBaHakRole(role);
  if (!subject || typeof subject !== 'object' || !normalizedRole) return [];

  const primaryByRole = {
    Saksi: {
      code: BA_HAK_SAKSI_CODE,
      nomor: '028',
      label: 'BA Hak Saksi',
      kind: 'utama',
      role: 'Saksi'
    },
    Tersangka: {
      code: BA_HAK_TERSANGKA_CODE,
      nomor: '027',
      label: 'BA Hak Tersangka',
      kind: 'utama',
      role: 'Tersangka'
    },
    Korban: {
      code: BA_HAK_KORBAN_CODE,
      nomor: '029',
      label: 'BA Hak Korban',
      kind: 'utama',
      role: 'Korban'
    }
  };

  const docs = [primaryByRole[normalizedRole]];

  if (isFemaleSubject(subject)) {
    docs.push({
      code: BA_HAK_PEREMPUAN_CODE,
      nomor: '031',
      label: 'BA Hak Perempuan',
      kind: 'tambahan',
      attribute: 'Perempuan',
      role: normalizedRole
    });
  }
  if (Boolean(subject.is_lansia)) {
    docs.push({
      code: BA_HAK_LANSIA_CODE,
      nomor: '032',
      label: 'BA Hak Orang Lanjut Usia',
      kind: 'tambahan',
      attribute: 'Lansia',
      role: normalizedRole
    });
  }
  if (Boolean(subject.is_disabilitas)) {
    docs.push({
      code: BA_HAK_DISABILITAS_CODE,
      nomor: '030',
      label: 'BA Hak Penyandang Disabilitas',
      kind: 'tambahan',
      attribute: 'Disabilitas',
      role: normalizedRole
    });
  }

  return docs;
}

export function createWitnessId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('ID saksi tidak dapat dibuat: randomUUID tidak tersedia.');
  }
  return `witness-v1-${globalThis.crypto.randomUUID()}`;
}

export function hasVerifiedWitnessId(witness) {
  return WITNESS_ID_PATTERN.test(String(witness?.id || ''));
}

export function findVerifiedWitness(witnesses, witnessId) {
  if (!WITNESS_ID_PATTERN.test(String(witnessId || ''))) return null;
  const matches = (Array.isArray(witnesses) ? witnesses : [])
    .filter((witness) => hasVerifiedWitnessId(witness) && witness.id === witnessId);
  return matches.length === 1 ? matches[0] : null;
}

export function hasValidBaHakSubjectId(subject, role) {
  const norm = normalizeBaHakRole(role);
  if (norm === 'Saksi') return hasVerifiedWitnessId(subject);
  if (!norm) return false;
  return Boolean(String(subject?.id || '').trim());
}

export function findVerifiedBaHakSubject(subjects, subjectId, role) {
  const norm = normalizeBaHakRole(role);
  if (norm === 'Saksi') return findVerifiedWitness(subjects, subjectId);
  const targetId = String(subjectId || '').trim();
  if (!norm || !targetId) return null;
  const matches = (Array.isArray(subjects) ? subjects : [])
    .filter((item) => item && String(item.id || '').trim() === targetId);
  return matches.length === 1 ? matches[0] : null;
}

export function getBaHakDraftStorageKey(caseId, subjectId, templateCode, role = 'Saksi') {
  const cleanCaseId = String(caseId || '').trim();
  const cleanSubjectId = String(subjectId || '').trim();
  const cleanCode = String(templateCode || '').trim();
  const normRole = normalizeBaHakRole(role) || getDefaultRoleForBaHakCode(cleanCode) || 'Saksi';
  if (!cleanCaseId || !cleanSubjectId || !isBaHakSubjectFlowCode(cleanCode)) {
    return null;
  }
  if ((normRole === 'Saksi' || cleanCode === BA_HAK_SAKSI_CODE) && !hasVerifiedWitnessId({ id: cleanSubjectId })) {
    return null;
  }
  return `${S383_DRAFT_PREFIX}${cleanCaseId}::${cleanSubjectId}::${cleanCode}`;
}

export function getS383DraftStorageKey(caseId, witnessId, templateCode) {
  return getBaHakDraftStorageKey(caseId, witnessId, templateCode, 'Saksi');
}

export function readBaHakSubjectDraft(storage, caseId, subjectId, templateCode, role = 'Saksi') {
  const key = getBaHakDraftStorageKey(caseId, subjectId, templateCode, role);
  if (!key || !storage || typeof storage.getItem !== 'function') return {};
  try {
    const raw = storage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean = {};
    for (const allowedKey of S383_DRAFT_ALLOWED_KEYS) {
      if (parsed[allowedKey] !== undefined) {
        clean[allowedKey] = String(parsed[allowedKey] ?? '');
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function readS383WitnessDraft(storage, caseId, witnessId, templateCode) {
  return readBaHakSubjectDraft(storage, caseId, witnessId, templateCode, 'Saksi');
}

export function writeBaHakSubjectDraft(storage, caseId, subjectId, templateCode, valuesObj, role = 'Saksi') {
  const key = getBaHakDraftStorageKey(caseId, subjectId, templateCode, role);
  if (!key || !storage || typeof storage.setItem !== 'function' || !valuesObj || typeof valuesObj !== 'object') {
    return {};
  }
  const existing = readBaHakSubjectDraft(storage, caseId, subjectId, templateCode, role);
  const next = { ...existing };
  for (const allowedKey of S383_DRAFT_ALLOWED_KEYS) {
    if (valuesObj[allowedKey] !== undefined) {
      next[allowedKey] = String(valuesObj[allowedKey] ?? '');
    }
  }
  try {
    storage.setItem(key, JSON.stringify(next));
  } catch {
    // Abaikan bila penyimpanan lokal penuh.
  }
  return next;
}

export function writeS383WitnessDraft(storage, caseId, witnessId, templateCode, valuesObj) {
  return writeBaHakSubjectDraft(storage, caseId, witnessId, templateCode, valuesObj, 'Saksi');
}

export function clearS383WitnessBiodataFields(valuesObj = {}) {
  const next = { ...(valuesObj && typeof valuesObj === 'object' ? valuesObj : {}) };
  for (const key of S383_WITNESS_BIODATA_KEYS) {
    next[key] = '';
    next[key.toLowerCase()] = '';
  }
  delete next.__S383_WITNESS_ID__;
  delete next.__BA_HAK_SUBJECT_ID__;
  delete next.__BA_HAK_SUBJECT_ROLE__;
  delete next.__SELECTED_SUBJECTS__;
  return next;
}

export function buildBaHakSubjectFormState({
  previousValues = {},
  subject = null,
  role = 'Saksi',
  caseId = '',
  templateCode = '',
  buildPerson11TagsFn,
  storage = null
}) {
  const normalizedRole = normalizeBaHakRole(role) || getDefaultRoleForBaHakCode(templateCode) || 'Saksi';
  const next = clearS383WitnessBiodataFields(previousValues);
  for (const draftKey of S383_RESET_ON_SWITCH_KEYS) {
    next[draftKey] = '';
    delete next[draftKey.toLowerCase()];
  }
  [1, 2].forEach((slotNum) => {
    [
      `KERJA_SAKSI_${slotNum}`,
      `kerja_saksi_${slotNum}`,
      `SAKSI_${slotNum}_NAMA`,
      `saksi_${slotNum}_nama`,
      `SAKSI_${slotNum}_PEKERJAAN`,
      `saksi_${slotNum}_pekerjaan`,
      `SAKSI_${slotNum}_KERJA`,
      `saksi_${slotNum}_kerja`,
      `SAKSI_${slotNum}_ALAMAT`,
      `saksi_${slotNum}_alamat`,
      `SAKSI_${slotNum}_NIK`,
      `saksi_${slotNum}_nik`,
      `SAKSI_${slotNum}_TTL`,
      `saksi_${slotNum}_ttl`,
      `SAKSI_${slotNum}_KEWARGANEGARAAN`,
      `saksi_${slotNum}_kewarganegaraan`,
      `SAKSI_${slotNum}_AGAMA`,
      `saksi_${slotNum}_agama`,
      `SAKSI_${slotNum}_JABATAN`,
      `saksi_${slotNum}_jabatan`
    ].forEach((staleKey) => {
      delete next[staleKey];
    });
  });
  if (isBaHakNoNumberCode(templateCode)) {
    next.NOMOR_SURAT = '';
    next.nomor_surat = '';
    next.DOC_NO = '';
    next.doc_no = '';
    next.NO_SURAT = '';
    next.no_surat = '';
  }
  next.STATUS_PIHAK_HAK = normalizedRole;

  if (!subject || !hasValidBaHakSubjectId(subject, normalizedRole)) {
    return next;
  }

  const draft = readBaHakSubjectDraft(storage, caseId, subject.id, templateCode, normalizedRole);
  Object.assign(next, draft);
  [1, 2].forEach((slotNum) => {
    const tipeKey = `SAKSI_${slotNum}_TIPE`;
    const namaKey = `NAMA_SAKSI_${slotNum}`;
    const kerjaKey = `PEKERJAAN_SAKSI_${slotNum}`;
    const alamatKey = `ALAMAT_SAKSI_${slotNum}`;
    const curTipe = String(next[tipeKey] || '').trim().toLowerCase();
    if (!curTipe) {
      next[tipeKey] = 'polri';
    }
    if (String(next[tipeKey]).toLowerCase() === 'polri' && !String(next[namaKey] || '').trim()) {
      if (!String(next[kerjaKey] || '').trim()) next[kerjaKey] = 'Polri';
      if (!String(next[alamatKey] || '').trim()) next[alamatKey] = 'Aspolres Kolaka Timur';
    }
  });

  const category = normalizedRole === 'Saksi'
    ? 'SAKSI'
    : (normalizedRole === 'Korban' ? 'PELAPOR' : 'TERSANGKA');
  const person = { ...subject, _category: category };

  if (typeof buildPerson11TagsFn === 'function') {
    const saksiTags = buildPerson11TagsFn(person, 'SAKSI');
    const korbanTags = buildPerson11TagsFn(person, 'KORBAN');
    const pihakTags = buildPerson11TagsFn(person, 'PIHAK');
    if (normalizedRole === 'Saksi') {
      Object.assign(next, saksiTags, pihakTags);
      next.SAKSI_NAMA = saksiTags.NAMA_SAKSI || '';
      next.SAKSI_NIK = saksiTags.NIK_SAKSI || '';
      next.SAKSI_TTL = saksiTags.TTL_SAKSI || '';
      next.SAKSI_PEKERJAAN = saksiTags.PEKERJAAN_SAKSI || '';
      next.KERJA_SAKSI = saksiTags.PEKERJAAN_SAKSI || '';
      next.SAKSI_ALAMAT = saksiTags.ALAMAT_SAKSI || '';
      next.NAMA_DIPANGGIL = saksiTags.NAMA_SAKSI || '';
    } else if (normalizedRole === 'Korban') {
      Object.assign(next, korbanTags, pihakTags);
    } else {
      Object.assign(next, pihakTags);
      next.NAMA_TERSANGKA = pihakTags.NAMA_PIHAK || '';
      next.NIK = pihakTags.NIK_PIHAK || '';
    }
  }

  next.__SELECTED_SUBJECTS__ = [person];
  next.__BA_HAK_SUBJECT_ID__ = String(subject.id);
  next.__BA_HAK_SUBJECT_ROLE__ = normalizedRole;
  if (normalizedRole === 'Saksi') {
    next.__S383_WITNESS_ID__ = String(subject.id);
  }
  next.STATUS_PIHAK_HAK = normalizedRole;
  return next;
}

export function buildS383WitnessFormState({
  previousValues = {},
  witness = null,
  caseId = '',
  templateCode = '',
  buildPerson11TagsFn,
  storage = null
}) {
  return buildBaHakSubjectFormState({
    previousValues,
    subject: witness,
    role: 'Saksi',
    caseId,
    templateCode,
    buildPerson11TagsFn,
    storage
  });
}

// Create a shallow, render-only clone of the case that excludes shared Tahap 8
// drafts, unrelated witnesses, and active suspect fields so old biodata or other
// subjects can never leak into BA Hak documents.
export function buildS383IsolatedCaseForRender(activeCase, options = {}) {
  if (!activeCase || typeof activeCase !== 'object') return activeCase;
  const keepSuspect = options?.keepSuspect && typeof options.keepSuspect === 'object'
    ? options.keepSuspect
    : null;
  const refs = activeCase.references && typeof activeCase.references === 'object'
    ? { ...activeCase.references }
    : {};
  delete refs.tahap8Case;
  refs.saksi_list = [];
  refs.saksi = [];
  refs.tersangka_list = keepSuspect ? [keepSuspect] : [];
  return {
    ...activeCase,
    saksi_list: [],
    saksi: [],
    saksi_name: '',
    tersangka_list: keepSuspect ? [keepSuspect] : [],
    nama_tersangka: keepSuspect ? (keepSuspect.nama || '') : '',
    tersangka_name: keepSuspect ? (keepSuspect.nama || '') : '',
    references: refs
  };
}

export async function verifyWitnessExistsOnServer(client, caseId, witnessId) {
  if (!caseId || !hasVerifiedWitnessId({ id: witnessId })) {
    return { ok: false, reason: 'Pilih saksi dengan ID permanen pada perkara aktif.' };
  }
  try {
    const caseResult = await client.from('cases').select('id,references').eq('id', caseId).maybeSingle();
    if (caseResult.error || !caseResult.data || String(caseResult.data.id) !== String(caseId)) {
      return { ok: false, reason: 'Data perkara pada server tidak dapat diverifikasi.' };
    }
    const witness = findVerifiedWitness(caseResult.data.references?.saksi_list, witnessId);
    if (!witness) {
      return { ok: false, reason: 'Saksi tidak ditemukan secara unik pada perkara di server.' };
    }
    return { ok: true, witness };
  } catch {
    return { ok: false, reason: 'Server tidak dapat dihubungi untuk memverifikasi identitas saksi.' };
  }
}

export async function verifyWitnessExistsOnServerCurrent(client, caseId, witnessId, isCurrent) {
  if (typeof isCurrent !== 'function' || !isCurrent()) {
    return { ok: false, reason: 'Perkara atau saksi telah berubah; ulangi tindakan.' };
  }
  const result = await verifyWitnessExistsOnServer(client, caseId, witnessId);
  if (!isCurrent()) {
    return { ok: false, reason: 'Perkara atau saksi telah berubah; ulangi tindakan.' };
  }
  return result;
}

export async function verifySubjectExistsOnServer(client, caseId, subjectId, role) {
  const normRole = normalizeBaHakRole(role);
  if (normRole === 'Saksi') {
    const res = await verifyWitnessExistsOnServer(client, caseId, subjectId);
    return res.ok ? { ok: true, subject: res.witness, witness: res.witness } : res;
  }
  if (!caseId || !normRole || !String(subjectId || '').trim()) {
    return { ok: false, reason: `Pilih ${normRole || 'subjek'} yang terdaftar pada perkara aktif.` };
  }
  try {
    const caseResult = await client.from('cases').select('id,references').eq('id', caseId).maybeSingle();
    if (caseResult.error || !caseResult.data || String(caseResult.data.id) !== String(caseId)) {
      return { ok: false, reason: 'Data perkara pada server tidak dapat diverifikasi.' };
    }
    const refs = caseResult.data.references || {};
    if (normRole === 'Korban') {
      const pool = Array.isArray(refs.victims) && refs.victims.length > 0
        ? refs.victims
        : (Array.isArray(refs.pelapor_list) ? refs.pelapor_list : []);
      const subject = findVerifiedBaHakSubject(pool, subjectId, 'Korban');
      if (!subject) {
        return { ok: false, reason: 'Korban tidak ditemukan secara unik pada perkara di server.' };
      }
      return { ok: true, subject };
    }

    // Tersangka: cek references.tersangka_list lalu fallback ke case_suspects
    const refPool = Array.isArray(refs.tersangka_list) ? refs.tersangka_list : [];
    let subject = findVerifiedBaHakSubject(refPool, subjectId, 'Tersangka');
    if (!subject) {
      const suspRes = await client.from('case_suspects').select('*').eq('case_id', caseId);
      if (!suspRes.error && Array.isArray(suspRes.data)) {
        const suspPool = suspRes.data.filter((row) => !row.status || row.status === 'tersangka');
        subject = findVerifiedBaHakSubject(suspPool, subjectId, 'Tersangka');
      }
    }
    if (!subject) {
      return { ok: false, reason: 'Tersangka tidak ditemukan secara unik pada perkara di server.' };
    }
    return { ok: true, subject };
  } catch {
    return { ok: false, reason: `Server tidak dapat dihubungi untuk memverifikasi identitas ${normRole.toLowerCase()}.` };
  }
}

export async function verifySubjectExistsOnServerCurrent(client, caseId, subjectId, role, isCurrent) {
  if (typeof isCurrent !== 'function' || !isCurrent()) {
    return { ok: false, reason: 'Perkara atau subjek telah berubah; ulangi tindakan.' };
  }
  const result = await verifySubjectExistsOnServer(client, caseId, subjectId, role);
  if (!isCurrent()) {
    return { ok: false, reason: 'Perkara atau subjek telah berubah; ulangi tindakan.' };
  }
  return result;
}

// Read the case and role document directly from the server; local case state and
// local archive entries are deliberately not evidence of a successful save.
export async function verifyWitnessRoleArchive(client, caseId, witnessId) {
  const existsResult = await verifyWitnessExistsOnServer(client, caseId, witnessId);
  if (!existsResult.ok) return existsResult;
  try {
    const result = await client.from('documents')
      .select('id,case_id,template_code,meta_values')
      .eq('case_id', caseId)
      .eq('template_code', S383_WITNESS_ROLE_CODE)
      .eq('meta_values->>target_subject_id', witnessId)
      .limit(1);
    if (result.error) return { ok: false, reason: 'Arsip BA Hak Saksi di server tidak dapat diverifikasi.' };
    const found = (result.data || []).some((doc) => doc.id && String(doc.case_id) === String(caseId)
      && doc.template_code === S383_WITNESS_ROLE_CODE
      && doc.meta_values?.target_subject_id === witnessId);
    return found
      ? { ok: true, witness: existsResult.witness }
      : { ok: false, reason: 'Terbitkan dan simpan BA Hak Saksi untuk saksi ini terlebih dahulu.' };
  } catch {
    return { ok: false, reason: 'Server tidak dapat dihubungi untuk memverifikasi BA Hak Saksi.' };
  }
}

// Callers must invalidate the token immediately when case, witness or template changes.
export async function verifyWitnessRoleArchiveCurrent(client, caseId, witnessId, isCurrent) {
  if (typeof isCurrent !== 'function' || !isCurrent()) {
    return { ok: false, reason: 'Perkara atau saksi telah berubah; ulangi tindakan.' };
  }
  const result = await verifyWitnessRoleArchive(client, caseId, witnessId);
  if (!isCurrent()) {
    return { ok: false, reason: 'Perkara atau saksi telah berubah; ulangi tindakan.' };
  }
  return result;
}

export async function verifySubjectRoleArchive(client, caseId, subjectId, role) {
  const normRole = normalizeBaHakRole(role);
  if (normRole === 'Saksi') {
    const res = await verifyWitnessRoleArchive(client, caseId, subjectId);
    return res.ok ? { ok: true, subject: res.witness, witness: res.witness } : res;
  }
  const existsResult = await verifySubjectExistsOnServer(client, caseId, subjectId, normRole);
  if (!existsResult.ok) return existsResult;
  const roleCode = getRoleCodeForSubjectRole(normRole);
  try {
    const result = await client.from('documents')
      .select('id,case_id,template_code,meta_values')
      .eq('case_id', caseId)
      .eq('template_code', roleCode);
    if (result.error) {
      return { ok: false, reason: `Arsip BA Hak ${normRole} di server tidak dapat diverifikasi.` };
    }
    const targetId = String(subjectId);
    const found = (result.data || []).some((doc) => {
      if (!doc?.id || String(doc.case_id) !== String(caseId) || doc.template_code !== roleCode) return false;
      const meta = doc.meta_values || {};
      return String(meta.target_subject_id || '') === targetId
        || (normRole === 'Tersangka' && String(meta.target_suspect_id || '') === targetId);
    });
    return found
      ? { ok: true, subject: existsResult.subject }
      : { ok: false, reason: `Buat dan simpan BA Hak ${normRole} untuk ${normRole.toLowerCase()} ini terlebih dahulu.` };
  } catch {
    return { ok: false, reason: `Server tidak dapat dihubungi untuk memverifikasi BA Hak ${normRole}.` };
  }
}

export async function verifySubjectRoleArchiveCurrent(client, caseId, subjectId, role, isCurrent) {
  if (typeof isCurrent !== 'function' || !isCurrent()) {
    return { ok: false, reason: 'Perkara atau subjek telah berubah; ulangi tindakan.' };
  }
  const result = await verifySubjectRoleArchive(client, caseId, subjectId, role);
  if (!isCurrent()) {
    return { ok: false, reason: 'Perkara atau subjek telah berubah; ulangi tindakan.' };
  }
  return result;
}

export async function verifyBaHakActionGuard({
  client,
  caseId,
  templateCode,
  subjectId,
  role,
  formValues,
  buildPerson11TagsFn,
  isCurrent
}) {
  const cleanCode = String(templateCode || '').trim();
  if (!isBaHakSubjectFlowCode(cleanCode)) {
    return { ok: true };
  }
  const normRole = normalizeBaHakRole(role) || getDefaultRoleForBaHakCode(cleanCode) || 'Saksi';
  if (!caseId) {
    return { ok: false, reason: 'ID perkara tidak tersedia; tindakan belum dapat dilanjutkan.' };
  }
  const formBoundId = String(formValues?.__BA_HAK_SUBJECT_ID__ || formValues?.__S383_WITNESS_ID__ || '');
  if (!hasValidBaHakSubjectId({ id: subjectId }, normRole) || String(subjectId || '') !== formBoundId) {
    return {
      ok: false,
      reason: `Identitas ${normRole.toLowerCase()} pada formulir belum terhubung secara pasti ke target arsip. Pilih ${normRole.toLowerCase()} yang terverifikasi; tindakan belum dapat dilanjutkan.`
    };
  }
  if (formValues?.STATUS_PIHAK_HAK !== normRole) {
    return {
      ok: false,
      reason: `Status pihak pada formulir berubah. Pilih kembali ${normRole.toLowerCase()} sebelum melanjutkan.`
    };
  }

  const isAdditional = isBaHakAdditionalCode(cleanCode);
  const result = isAdditional
    ? await verifySubjectRoleArchiveCurrent(client, caseId, subjectId, normRole, isCurrent)
    : await verifySubjectExistsOnServerCurrent(client, caseId, subjectId, normRole, isCurrent);
  if (!result.ok) {
    return result;
  }

  const serverSubject = result.subject || result.witness;
  if (typeof buildPerson11TagsFn === 'function' && serverSubject) {
    const expected = {};
    if (cleanCode === BA_HAK_SAKSI_CODE) {
      Object.assign(expected, buildPerson11TagsFn(serverSubject, 'SAKSI'));
    } else if (cleanCode === BA_HAK_KORBAN_CODE) {
      Object.assign(expected, buildPerson11TagsFn(serverSubject, 'KORBAN'));
    } else if (isAdditional) {
      Object.assign(expected, buildPerson11TagsFn(serverSubject, 'PIHAK'));
      if (normRole === 'Saksi') {
        Object.assign(expected, buildPerson11TagsFn(serverSubject, 'SAKSI'));
      }
    }
    const hasDrift = Object.entries(expected).some(
      ([key, value]) => String(formValues?.[key] ?? '') !== String(value ?? '')
    );
    if (hasDrift) {
      return {
        ok: false,
        reason: `Identitas ${normRole.toLowerCase()} pada formulir tidak sesuai dengan data perkara di server. Muat ulang perkara dan pilih kembali ${normRole.toLowerCase()}.`
      };
    }
  }

  if (typeof isCurrent === 'function' && !isCurrent()) {
    return { ok: false, reason: 'Perkara atau subjek telah berubah; ulangi tindakan.' };
  }
  return { ok: true, subject: serverSubject, witness: normRole === 'Saksi' ? serverSubject : undefined };
}

export async function verifyS383ActionGuard({
  client,
  caseId,
  templateCode,
  witnessId,
  formValues,
  buildPerson11TagsFn,
  isCurrent
}) {
  if (!isS383WitnessFlowCode(templateCode)) {
    return { ok: true };
  }
  return verifyBaHakActionGuard({
    client,
    caseId,
    templateCode,
    subjectId: witnessId,
    role: 'Saksi',
    formValues,
    buildPerson11TagsFn,
    isCurrent
  });
}
