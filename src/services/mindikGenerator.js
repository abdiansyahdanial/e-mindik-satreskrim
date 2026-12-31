import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fileSaver from 'file-saver';
const saveAs = fileSaver.saveAs || fileSaver;
import { supabase } from '../supabaseClient.js';
import { toCanonicalMindikCode, normalizeCanonicalTemplateCode, isValidOfficialDocNumber, getChainRuleForCode } from '../constants/mindikChainRegistry.js';
import {
  filterArchivedDocsForCase,
  inspectSuspectActiveTapDocs,
  doesArchiveDocMatchSuspect,
  getSuspectTapStatus,
  normalizeSubjectRecord,
  enrichSubjectWithPool,
  deduplicateSubjectRecords,
  resolveCaseTerlaporFallback,
  populateIndexedSubjectGroup,
  populateSubjectPrefixVariables,
  normalizeTemplateCode,
  extractArchivedDocNumberAndDate,
  assignDecomposedDateTags,
  extractDocTargetSuspectInfo,
  resolveFirstSummonsDocForSubject,
  assignFirstSummonsReferenceTags,
  resolveSecondSummonsDocForSubject,
  assignSecondSummonsReferenceTags,
  resolvePerSuspectDocuments,
  applyPerSuspectDocTags,
  isFamilyNotificationTemplate,
  toIsoDateString,
  formatTanggalIndonesia,
  terbilangAngka,
  formatAngkaTerbilang,
  resolvePengantarKembaliP19FromArchive,
  resolveP21FromArchive,
  resolveLatestDocByPredicate,
  buildNormalizedBarangBuktiList,
  tahunKeTerbilang,
  terbilangTahun,
  addDaysToIsoDate,
  formatJamPolri,
  parseDateParts,
  buildWaktuBATags,
  getDokumenRef,
  hitungTanggalAkhirPenahanan,
  hitungLamaHariInklusif,
  getDetentionStageConfig,
  findLatestSuspectStageDoc,
  resolveChainedDetentionDates,
  formatNomorSuratHeader,
  formatTanggalSuratHeader,
  MAP_PANGKAT_SINGKAT,
  formatPangkatSingkat,
  toPangkatSingkat,
  expandPangkatPolri,
  toPangkatLengkap,
  formatJabatanPenyidikTitleCase,
  formatJabatanPenyidikUpperCase,
  classifyMindikJabatanDocument,
  resolveJabatanPenyidikPair,
  extractLeadingPangkatFromLabel,
  findPersonnelRecordMatch,
  extractOfficerPhoneNumber,
  getPenyidikPenangan,
  tightenKepadaToUntukSpacingInXml,
  cleanEmptyInvestigatorSlotsInDocxXml,
  normalizeDocxXml,
  buildMindikDownloadFilename,
  TAP_TSK_ROOT_ALIAS_KEYS,
  applyTapTskAliasKeys
} from './mindikCoreUtils.js';
import {
  getPenggeledahanConfig,
  extractCaseGeledahRefs,
  PENANGGUHAN_ALIH_TAG_KEYS,
  getPenangguhanAlihConfig,
  resolvePenangguhanAlihTagValues,
  PEMBANTARAN_LANJUTAN_TAG_KEYS,
  getPembantaranLanjutanConfig,
  extractCasePembantaranLanjutanRefs,
  resolvePembantaranLanjutanTagValues,
  PENGHENTIAN_RJ_TAG_KEYS,
  getPenghentianRjConfig,
  resolvePenghentianRjTagValues,
  buildPerson11Tags,
  TAHAP_6_TAG_KEYS,
  getTahap6Config,
  resolveTahap6TagValues,
  TAHAP_7_TAG_KEYS,
  getTahap7Config,
  resolveTahap7TagValues,
  TAHAP_8_TAG_KEYS,
  getTahap8Config,
  resolveTahap8TagValues,
  SPDP_VARIAN_TAG_KEYS,
  SPDP_KORWAS_EXTRA_KEYS,
  getSpdpVarianConfig,
  resolveSpdpVarianTagValues,
  extractPelaporProfileFromCase,
  RJ_SP3_BATCH_TAG_KEYS,
  RJ_SP3_PELAPOR_10_KEYS,
  getRjSp3BatchConfig,
  resolveRjSp3BatchTagValues,
  buildPelapor10Tags,
  PENYITAAN_S17_TAG_KEYS,
  isPenyitaanNoNumberCode,
  getPenyitaanS17Config,
  resolvePenyitaanS17TagValues,
  isTapTskDocument,
  resolveSuspectTapTskInfo,
  buildCaseTapTskMap,
  isTapTskReferencingTemplate,
  TAP_TSK_CATEGORY_A_CODES,
  TAP_TSK_CATEGORY_B_CODES
} from './mindikStagesHelpers.js';

export { normalizeCanonicalTemplateCode };
export * from './mindikCoreUtils.js';
export * from './mindikStagesHelpers.js';

/**
 * Daftar kode kanonik dokumen individual per-tersangka yang wajib dikunci per-subjek
 * setelah arsip surat tersebut diterbitkan untuk tersangka yang bersangkutan.
 */
export const INDIVIDUAL_SUSPECT_TEMPLATES = new Set([
  'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  '01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  'S-6.6',
  'S-6.7',
  'TAP_TSK',
  'SP_TAP_TSK',
  'PEMBERITAHUAN_TAP_TSK',
  'PEMBERITAHUAN_TAP_TSK_JPU',
  'SPGL_TSK_1',
  'SPGL_TSK',
  'SPGL_TSK_2',
  'SPRIN_BAWA_TSK_DAN_BA',
  'SPRIN_KAP',
  'SPRIN_KAP_DAN_BA',
  'SPGAS_KAP',
  '10.1_SPRIN_TUGAS_PENANGKAPAN',
  'SPRIN_TUGAS_PENANGKAPAN',
  'S-6.2',
  'SPRIN_BAWA_LEWAT_KAP',
  'BA_HAK_TSK',
  'SPRIN_LEPAS_KAP_DAN_BA',
  '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA',
  'SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA',
  'S-6.12',
  'S-6.13',
  'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  '10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  'S-6.14',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  '10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  'S-6.8',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  '13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  'S-7.5',
  'SPRIN_HAN',
  'SPRIN_HAN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  '14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  'S-7.4',
  'PERPANJANGAN_HAN',
  'PERPANJANGAN_HAN_PU',
  'MINTA_PANJANG_HAN_40_KN',
  'SPRIN_PANJANG_HAN_40_KN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  '14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  'S-8.4',
  'PERPANJANGAN_HAN_PN_1',
  'PERPANJANGAN_PN_1',
  'MINTA_PANJANG_HAN_30_KPN1',
  'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  '14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  'S-8.8',
  'PERPANJANGAN_HAN_PN_2',
  'PERPANJANGAN_PN_2',
  'MINTA_PANJANG_HAN_30_KPN2',
  'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  '14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  'S-8.12',
  'SPRIN_KELUAR_HAN',
  'SP_KELUAR_HAN',
  'SPRIN_KELUAR_HAN_DAN_BA',
  'BA_KELUAR_HAN',
  'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
  '06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
  'S-9',
  'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
  '07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
  'S-9.1',
  'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  '08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  'S-9.2',
  'S-9.3',
  'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  '09_SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  'S-9.4',
  'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  'S-9.5',
  'S-9.6',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  '11_SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  'S-9.7',
  'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  '12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  'S-10',
  'S-10.1',
  'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  '13_SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  'S-10.2',
  'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
  '14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
  'S-12',
  'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  '15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  'S-12.1',
  'S-12.2',
  'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  '16_SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  'S-12.3',
  'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
  '17_SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
  'S-12.4',
  'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  '18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  'S-12.5',
  'S-12.6',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  '19_SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  'S-12.7',
  'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
  '20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
  'S-13',
  'S-13.1',
  'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
  '21_SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
  'S-13.2',
  'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
  '22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
  'S-7.1',
  '06_SPRIN_DAN_BA_MEMBAWA_TERSANGKA',
  'SPRIN_DAN_BA_MEMBAWA_TERSANGKA',
  'S-5.7',
  'S-5.8',
  '07_SPRIN_DAN_BA_MEMBAWA_TERSANGKA_LEWAT_WAKTU_PENANGKAPAN',
  'SPRIN_DAN_BA_MEMBAWA_TERSANGKA_LEWAT_WAKTU_PENANGKAPAN',
  'S-5.14',
  'S-5.15',
  '08_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_TERSANGKA',
  'SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_TERSANGKA',
  '09_SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_PU',
  'SURAT_PEMBERITAHUAN_PENETAPAN_TERSANGKA_KE_PU',
  '04_DAFTAR_PENCARIAN_ORANG_DPO',
  'DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23',
  '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  'S-23.1',
  '06_BERITA_ACARA_PENCARIAN_ORANG_DPO',
  'BERITA_ACARA_PENCARIAN_ORANG_DPO',
  'S-23.2',
  '07_BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  'BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  'S-23.3',
  '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23.5',
  '09_SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  'S-23.6',
  '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  '22_BA_PEMULIHAN_HAK',
  'BA_PEMULIHAN_HAK'
]);

/**
 * Mengecek apakah sebuah kode template termasuk kategori surat individual per-tersangka.
 */
export function isIndividualSuspectTemplate(templateCode = '', templateTitle = '') {
  const rawUpper = String(templateCode || '').toUpperCase().trim();
  const canon = toCanonicalMindikCode(rawUpper, templateTitle);
  return INDIVIDUAL_SUSPECT_TEMPLATES.has(rawUpper) || INDIVIDUAL_SUSPECT_TEMPLATES.has(canon);
}

const INSTANSI_UPPER_ACRONYMS = new Set([
  'RI', 'TI', 'SPDP', 'KPK', 'PPATK', 'OJK', 'KPN', 'KSEI',
  'NCB', 'PPNS', 'TNI', 'POLRI', 'DPR', 'DPRD', 'MPR', 'DPD',
  'RSUD', 'BUMN', 'PT', 'CV'
]);

// Khusus label jabatan pada blok tanda tangan BA. Data master tetap disimpan
// apa adanya; normalisasi ini menggunakan helper Title Case jabatan terpusat.
function formatJabatanPenandatanganBa(value = '') {
  return formatJabatanPenyidikTitleCase(value);
}

const INSTANSI_LOWER_CONNECTORS = new Set([
  'di', 'ke', 'dari', 'dan', 'atau', 'pada', 'atas', 'tentang', 'untuk', 'yang', 'dengan'
]);

/**
 * Mengubah teks tujuan instansi kapital penuh menjadi Title Case resmi
 * (tetap mempertahankan akronim resmi & kata hubung di tengah kalimat).
 */
export function toTitleCaseInstansi(str = '') {
  if (str === null || str === undefined) return '';
  const trimmed = String(str).trim();
  if (!trimmed) return '';

  const formatSegment = (seg, isFirstWord) => {
    if (!seg) return '';
    const match = seg.match(/^([^A-Za-z0-9]*)([A-Za-z0-9.]+)([^A-Za-z0-9]*)$/);
    if (!match) return seg;
    const [, prefix, core, suffix] = match;
    if (core === 'Polri') return `${prefix}Polri${suffix}`;
    const cleanAlphaNum = core.replace(/\./g, '').toUpperCase();
    if (INSTANSI_UPPER_ACRONYMS.has(cleanAlphaNum)) {
      return `${prefix}${core.toUpperCase()}${suffix}`;
    }
    const lowerCore = core.toLowerCase();
    if (!isFirstWord && INSTANSI_LOWER_CONNECTORS.has(lowerCore)) {
      return `${prefix}${lowerCore}${suffix}`;
    }
    const titled = lowerCore.charAt(0).toUpperCase() + lowerCore.slice(1);
    return `${prefix}${titled}${suffix}`;
  };

  return trimmed
    .split(/\s+/)
    .map((word, wordIdx) => {
      if (word.includes('/') || word.includes('-')) {
        return word
          .split(/([/-])/)
          .map((part, subIdx) => (part === '/' || part === '-' ? part : formatSegment(part, wordIdx === 0 && subIdx === 0)))
          .join('');
      }
      return formatSegment(word, wordIdx === 0);
    })
    .join(' ');
}

/**
 * Memeriksa apakah tersangka tertentu sudah memiliki dokumen arsip sah untuk templateCode yang dipilih.
 * Jika dokumen arsip tersebut dihapus dari caseDocuments, fungsi ini otomatis mengembalikan null
 * sehingga kunci per-tersangka langsung terbuka kembali.
 *
 * @param {Array} caseDocuments - Daftar dokumen arsip perkara aktif (public.documents)
 * @param {string} templateCode - Kode template yang sedang aktif
 * @param {object|string} suspectRecord - Objek tersangka atau nama tersangka
 * @param {string} templateTitle - Judul template opsional
 * @returns {object|null} Dokumen arsip yang cocok (lengkap dengan docNo) atau null jika belum terbit/sudah dihapus
 */
export function getIssuedDocumentForSuspect(caseDocuments = [], templateCode = '', suspectRecord = null, templateTitle = '', activeCase = null) {
  const scopedDocs = filterArchivedDocsForCase(caseDocuments, activeCase);
  if (scopedDocs.length === 0 || !templateCode || !suspectRecord) {
    return null;
  }

  const rawTplUpper = String(templateCode || '').toUpperCase().trim();
  const targetCanon = toCanonicalMindikCode(rawTplUpper, templateTitle);

  // Aturan keras TAP_TSK: 1 tersangka = maksimal 1 TAP_TSK aktif per perkara (kecuali dicabut S-4.3 lebih baru).
  // Bila ditemukan >1 arsip TAP_TSK aktif untuk tersangka yang sama, kembalikan penanda duplicateTapConflict: true
  // tanpa diam-diam menebak/mengisi salah satunya.
  if (targetCanon === 'TAP_TSK') {
    const tapCheck = inspectSuspectActiveTapDocs(scopedDocs, suspectRecord, activeCase);
    if (tapCheck.duplicateTapConflict) {
      return {
        duplicateTapConflict: true,
        duplicateTapDocs: tapCheck.duplicates,
        duplicateTapMessage: tapCheck.duplicateConflictMessage,
        doc_number: '',
        nomor_surat: '',
        formatted_date: ''
      };
    }
    if (tapCheck.existingTap) {
      return {
        ...tapCheck.existingTap.doc,
        doc_number: tapCheck.existingTap.docNo,
        nomor_surat: tapCheck.existingTap.docNo,
        formatted_date: tapCheck.existingTap.formattedDocDate,
        duplicateTapConflict: false
      };
    }
    return null;
  }

  const normalizeName = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const suspectId = (typeof suspectRecord === 'object' && suspectRecord.id)
    ? String(suspectRecord.id).trim()
    : '';
  const suspectName = normalizeName(
    typeof suspectRecord === 'string'
      ? suspectRecord
      : (suspectRecord.nama || suspectRecord.nama_lengkap || suspectRecord.name || '')
  );

  if (!suspectId && !suspectName) return null;

  const matchingDocs = scopedDocs
    .filter((doc) => {
      if (!doc || typeof doc !== 'object') return false;
      const docRawUpper = String(doc.template_code || doc.code || doc.original_template_code || '').toUpperCase().trim();
      const docTitle = doc.doc_title || doc.title || '';
      const docCanon = toCanonicalMindikCode(docRawUpper, docTitle);
      return docCanon === targetCanon || (rawTplUpper && docRawUpper === rawTplUpper);
    })
    .map((doc) => {
      const ext = extractArchivedDocNumberAndDate(doc);
      const mv = ext.metaObj || {};
      return {
        doc,
        docNo: ext.docNo,
        rawDocDate: ext.rawDocDate,
        formattedDocDate: ext.formattedDocDate,
        metaObj: mv
      };
    })
    .filter((entry) => isValidOfficialDocNumber(entry.docNo))
    .sort((a, b) => new Date(a.doc?.created_at || 0).getTime() - new Date(b.doc?.created_at || 0).getTime());

  for (let i = matchingDocs.length - 1; i >= 0; i--) {
    const entry = matchingDocs[i];
    if (doesArchiveDocMatchSuspect(entry.doc, entry.metaObj, suspectRecord)) {
      return {
        ...entry.doc,
        doc_number: entry.docNo,
        nomor_surat: entry.docNo,
        formatted_date: entry.formattedDocDate
      };
    }
  }

  return null;
}

/**
 * Menentukan apakah suatu template memerlukan pejabat penandatangan atasan (ATASAN_NAMA).
 */
export function requiresAtasanSigner(template = null) {
  if (!template || typeof template !== 'object') return false;
  const rawCode = String(template.code || template.template_code || '').toUpperCase().trim();
  const titleUp = String(template.title || template.name || '').toUpperCase().trim();
  const catUp = String(template.category || '').toUpperCase().trim();

  if (
    rawCode.startsWith('BA_') ||
    rawCode.startsWith('BERITA_ACARA_') ||
    rawCode.startsWith('SAMPUL_') ||
    rawCode.startsWith('TANDA_TERIMA_') ||
    rawCode === 'SURAT_TANDA_PENERIMAAN' ||
    rawCode === 'STP' ||
    rawCode.startsWith('STP_') ||
    rawCode.startsWith('NOTA_DINAS_') ||
    rawCode.startsWith('LAPORAN_HASIL_') ||
    rawCode.startsWith('LEMBAR_DISPOSISI_') ||
    rawCode.startsWith('SARAN_PENDAPAT_') ||
    rawCode.startsWith('PERMOHONAN_PENGHENTIAN_') ||
    rawCode.startsWith('SURAT_KESEPAKATAN_')
  ) {
    return false;
  }
  if (catUp === 'BERITA ACARA' || titleUp.startsWith('BA ') || titleUp.startsWith('BERITA ACARA')) {
    return false;
  }
  if (catUp === 'SURAT' || catUp === 'SURAT PERINTAH' || catUp === 'PENETAPAN') {
    return true;
  }
  return (
    rawCode.startsWith('SPDP') ||
    rawCode.startsWith('SPRIN_') ||
    rawCode.startsWith('SPGAS_') ||
    rawCode.startsWith('SPGL_') ||
    rawCode.startsWith('TAP_') ||
    rawCode.startsWith('SURAT_') ||
    rawCode.startsWith('PEMBERITAHUAN_') ||
    rawCode.startsWith('PENGANTAR_') ||
    rawCode.startsWith('PENGIRIMAN_') ||
    rawCode.startsWith('MINTA_') ||
    rawCode.startsWith('PERMOHONAN_') ||
    rawCode.startsWith('VER_') ||
    rawCode.startsWith('SP2HP_') ||
    rawCode.startsWith('DAFTAR_PENCARIAN_') ||
    rawCode.startsWith('PENCABUTAN_DAFTAR_')
  );
}

/**
 * Validasi kelengkapan pejabat penandatangan atasan (tanpa fallback nama pejabat fiktif).
 */
export function checkMissingAtasanSigner({
  template = null,
  formValues = {},
  activeCase = {},
  personnelList = [],
  archivedDocs = []
} = {}) {
  if (!requiresAtasanSigner(template)) {
    return { missing: false, resolvedNama: '', message: '' };
  }
  const cleanStr = (v) => {
    const s = String(v || '').trim();
    if (!s || s === '-' || s === 'null' || s === 'undefined' || /^\.{3,}$/.test(s)) return '';
    return s;
  };
  const pool = [
    ...(Array.isArray(personnelList) ? personnelList : []),
    ...(Array.isArray(activeCase?.investigators) ? activeCase.investigators : [])
  ];
  const dirKasat = pool.find((p) => {
    if (!p || typeof p !== 'object') return false;
    const rUp = String(p.role || '').toUpperCase();
    const jUp = String(p.jabatan || '').toUpperCase();
    return rUp === 'KASAT' || jUp.includes('KASAT') || jUp.includes('KEPALA SATUAN');
  }) || null;

  const scopedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);
  let archivedNama = '';
  for (let i = scopedDocs.length - 1; i >= 0; i--) {
    const mv = scopedDocs[i]?.meta_values || scopedDocs[i]?.metadata || {};
    if (mv && typeof mv === 'object') {
      const cand = cleanStr(mv.ATASAN_NAMA || mv.KASAT_NAMA || mv.atasan_nama || mv.kasat_nama);
      if (cand) {
        archivedNama = cand;
        break;
      }
    }
  }

  const resolvedNama =
    cleanStr(formValues?.ATASAN_NAMA) ||
    cleanStr(formValues?.atasan_nama) ||
    cleanStr(formValues?.KASAT_NAMA) ||
    cleanStr(formValues?.kasat_nama) ||
    cleanStr(activeCase?.kasat_nama) ||
    cleanStr(activeCase?.atasan_nama) ||
    cleanStr(activeCase?.references?.kasat_nama) ||
    cleanStr(activeCase?.references?.atasan_nama) ||
    archivedNama ||
    cleanStr(dirKasat?.nama);

  if (!resolvedNama) {
    return {
      missing: true,
      resolvedNama: '',
      message: 'Pejabat penandatangan belum dipilih atau data personel atasan kosong. Pilih pejabat penandatangan terlebih dahulu sebelum menyimpan atau mengunduh dokumen.'
    };
  }
  return { missing: false, resolvedNama, message: '' };
}

/**
 * Menentukan apakah suatu template dokumen turunan mewajibkan tersangka target
 * sudah memiliki arsip TAP_TSK aktif (status Tersangka Resmi / Terbit S.Tap.Tsk).
 */
export function requiresSuspectActiveTap(template = null) {
  if (!template || typeof template !== 'object') return false;
  const rawCode = String(template.code || template.template_code || '').toUpperCase().trim();
  const title = template.title || template.name || '';
  const canonicalCode = toCanonicalMindikCode(rawCode, title);
  if (!rawCode && !canonicalCode) return false;
  if (canonicalCode === 'TAP_TSK') return false;

  const nonSuspectTapExempt = new Set([
    'SPDP_KORPORASI',
    'SPDP_LANJUTAN_KORPORASI',
    'SPDP_KORWAS_PPNS_TSK_KORPORASI',
    'SPDP_TANPA_TERSANGKA',
    'SPDP_KORWAS_PPNS_TANPA_TSK',
    'SPDP_TERLAPOR',
    'SPDP_LIDIK_ANON',
    'SPRIN_SIDIK',
    'SPRIN_SIDIK_MORE_5',
    'SPGAS_SIDIK',
    'SPGAS_SIDIK_MORE_5',
    'SPRIN_LIDIK',
    'SPGAS_LIDIK',
    'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
    'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN',
    'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN',
    'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA',
    'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS'
  ]);
  if (nonSuspectTapExempt.has(rawCode) || nonSuspectTapExempt.has(canonicalCode)) {
    return false;
  }

  if (
    canonicalCode === 'SPDP_TSK' ||
    canonicalCode === 'SPDP_LANJUTAN_TSK' ||
    rawCode === 'SPDP_KORWAS_PPNS_TSK_ORANG'
  ) {
    return true;
  }

  const rule = getChainRuleForCode(rawCode || canonicalCode, title);
  return Boolean(Array.isArray(rule?.required) && rule.required.includes('TAP_TSK'));
}

/**
 * Validasi aturan keras TAP_TSK per tersangka:
 * 1. Saat membuat TAP_TSK: blokir HANYA jika tersangka target itu sendiri sudah memiliki TAP_TSK aktif pada perkara ini (kecuali dicabut S-4.3 lebih baru).
 * 2. Saat membuat dokumen turunan:
 *    a) Blokir jika terdeteksi anomali >1 arsip TAP_TSK aktif untuk 1 tersangka yang sama.
 *    b) Untuk dokumen turunan yang mewajibkan TAP_TSK (SP.Kap, SP.Han, SPDP Tersangka, BA Hak Tersangka, dll.),
 *       blokir jika tersangka target masih berstatus Menunggu S.Tap.Tsk (belum memiliki arsip TAP_TSK miliknya sendiri).
 */
export function validateSuspectTapRules({
  template = null,
  activeCase = null,
  archivedDocs = [],
  targetSuspects = [],
  enforceMissingTap = true
} = {}) {
  const okResult = {
    blocked: false,
    reasonCode: '',
    duplicateTapConflict: false,
    existingTap: null,
    missingTapSuspect: null,
    duplicateTapDocs: [],
    message: ''
  };
  if (!template) return okResult;
  const rawCode = String(template.code || template.template_code || '').toUpperCase().trim();
  const title = template.title || template.name || '';
  const canonicalCode = toCanonicalMindikCode(rawCode, title);

  const isCorporateOrNoSuspect =
    rawCode === 'SPDP_KORPORASI' ||
    rawCode === 'SPDP_LANJUTAN_KORPORASI' ||
    rawCode === 'SPDP_KORWAS_PPNS_TSK_KORPORASI' ||
    rawCode === 'SPDP_TANPA_TERSANGKA' ||
    rawCode === 'SPDP_KORWAS_PPNS_TANPA_TSK' ||
    canonicalCode === 'SPDP_KORPORASI' ||
    canonicalCode === 'SPDP_LANJUTAN_KORPORASI' ||
    canonicalCode === 'SPDP_TANPA_TERSANGKA' ||
    canonicalCode === 'SPRIN_SIDIK' ||
    canonicalCode === 'SPGAS_SIDIK' ||
    canonicalCode === 'SPRIN_LIDIK' ||
    canonicalCode === 'SPGAS_LIDIK' ||
    canonicalCode === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI' ||
    canonicalCode === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN' ||
    canonicalCode === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN' ||
    canonicalCode === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA' ||
    canonicalCode === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS';
  if (isCorporateOrNoSuspect) return okResult;

  const suspects = (Array.isArray(targetSuspects) ? targetSuspects : []).filter(Boolean);
  if (suspects.length === 0) return okResult;

  const isTapTskDoc = canonicalCode === 'TAP_TSK';

  for (const subj of suspects) {
    const info = inspectSuspectActiveTapDocs(archivedDocs, subj, activeCase);
    if (isTapTskDoc && info.hasExistingActiveTap) {
      return {
        blocked: true,
        reasonCode: 'EXISTING_ACTIVE_TAP_TSK',
        duplicateTapConflict: info.duplicateTapConflict,
        existingTap: info.existingTap || info.activeTapDocs[info.activeTapDocs.length - 1] || null,
        missingTapSuspect: null,
        duplicateTapDocs: info.duplicates,
        message: info.blockDuplicateIssueMessage
      };
    }
    if (!isTapTskDoc && info.duplicateTapConflict) {
      return {
        blocked: true,
        reasonCode: 'DUPLICATE_TAP_CONFLICT',
        duplicateTapConflict: true,
        existingTap: null,
        missingTapSuspect: null,
        duplicateTapDocs: info.duplicates,
        message: info.duplicateConflictMessage
      };
    }
  }

  if (!isTapTskDoc && enforceMissingTap && requiresSuspectActiveTap(template)) {
    for (const subj of suspects) {
      const catUpper = String(subj._category || subj.status || '').toUpperCase().trim();
      if (catUpper === 'SAKSI' || catUpper === 'PELAPOR' || catUpper === 'KORBAN') continue;
      const tapStatus = getSuspectTapStatus(subj, archivedDocs, activeCase);
      if (!tapStatus.hasActiveTap) {
        return {
          blocked: true,
          reasonCode: 'MISSING_SUSPECT_TAP_TSK',
          duplicateTapConflict: false,
          existingTap: null,
          missingTapSuspect: subj,
          duplicateTapDocs: [],
          message: tapStatus.message
        };
      }
    }
  }

  return okResult;
}

/**
 * Daftar dokumen kolektif multi-tersangka yang mendukung auto-routing varian 1_TSK s.d. 6_TSK.
 */
export const COLLECTIVE_MULTI_SUSPECT_TEMPLATES = new Set([
  'SPDP_TSK',
  'SPDP_MORE_1_TSK',
  'PENGIRIMAN_KEMBALI_SPDP_P20',
  'SPDP_LANJUTAN_TSK',
  'SPRIN_SIDIK_LANJUTAN',
  'SPGAS_SIDIK_LANJUTAN',
  'MINTA_PANJANG_HAN_40_KN',
  'MINTA_PANJANG_HAN_30_KPN1',
  'MINTA_PANJANG_HAN_30_KPN2',
  'SAMPUL_BERKAS_PERKARA',
  'PENGANTAR_BP_TAHAP1',
  'PENGANTAR_BP_KEMBALI_P19',
  'PENGANTAR_TAHAP2',
  'IZIN_SITA_PN',
  'IZIN_SITA_PN_LEBIH_1',
  'PEMBERITAHUAN_SP3_KE_KN',
  'PERMOHONAN_TAP_HENTI_SIDIK_RJ',
  'PERMOHONAN_PENGHENTIAN_PERKARA_TSK',
  'SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK',
  'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ'
]);

/**
 * Hybrid Auto-Routing Template Multi-Tersangka (1_TSK s.d. 6_TSK).
 * Mengecek apakah di daftar `allTemplates` tersedia varian spesifik `_${suspectCount}_TSK`
 * (atau `SPDP_MORE_1_TSK` saat `suspectCount > 1` untuk `SPDP_TSK`).
 * Jika ditemukan di database, mengembalikan template varian tersebut;
 * jika tidak ditemukan, tetap menggunakan `basePreset` (yang merender loop dinamis `{#TERSANGKA}`).
 */
export function resolveMultiSuspectTemplateVariant(basePreset, allTemplates = [], suspectCount = 1) {
  if (!basePreset || typeof basePreset !== 'object') return basePreset;
  const count = Math.max(1, Math.min(6, Number(suspectCount) || 1));
  const rawBaseCode = String(basePreset.code || basePreset.template_code || '').toUpperCase().trim();
  const baseTitle = basePreset.title || basePreset.name || '';
  const canonicalBase = toCanonicalMindikCode(rawBaseCode, baseTitle);

  const isCollectiveCandidate =
    COLLECTIVE_MULTI_SUSPECT_TEMPLATES.has(canonicalBase) ||
    COLLECTIVE_MULTI_SUSPECT_TEMPLATES.has(rawBaseCode);

  if (!isCollectiveCandidate || !Array.isArray(allTemplates) || allTemplates.length === 0) {
    return basePreset;
  }

  // Daftar prefix kandidat untuk dicocokkan dengan akhiran `_${count}_TSK` atau `_${count}_TERSANGKA`
  const baseStem = rawBaseCode
    .replace(/_MORE_1_TSK$/i, '')
    .replace(/_LEBIH_1_TSK$/i, '')
    .replace(/_[1-6]_(?:TSK|TERSANGKA)$/i, '')
    .replace(/_TSK$/i, '');
  const canonicalStem = canonicalBase
    .replace(/_MORE_1_TSK$/i, '')
    .replace(/_LEBIH_1_TSK$/i, '')
    .replace(/_[1-6]_(?:TSK|TERSANGKA)$/i, '')
    .replace(/_TSK$/i, '');

  const candidateVariantCodes = new Set([
    `${rawBaseCode}_${count}_TSK`,
    `${canonicalBase}_${count}_TSK`,
    `${baseStem}_${count}_TSK`,
    `${canonicalStem}_${count}_TSK`,
    `${baseStem}_${count}_TERSANGKA`,
    `${canonicalStem}_${count}_TERSANGKA`
  ]);

  if (canonicalBase === 'PENGANTAR_BP_TAHAP1') {
    candidateVariantCodes.add(`PENGANTAR_TAHAP_1_${count}_TSK`);
    candidateVariantCodes.add(`PENGANTAR_BP_TAHAP_1_${count}_TSK`);
  } else if (canonicalBase === 'PENGANTAR_TAHAP2') {
    candidateVariantCodes.add(`PENGANTAR_TAHAP_2_${count}_TSK`);
  } else if (canonicalBase === 'MINTA_PANJANG_HAN_40_KN') {
    candidateVariantCodes.add(`PERMOHONAN_PERPANJANGAN_HAN_${count}_TSK`);
  }

  // 1. Cek varian spesifik `_${count}_TSK` yang memiliki file template (.docx) di database
  const exactCountVariant = allTemplates.find((t) => {
    if (!t) return false;
    const tCode = String(t.code || t.template_code || '').toUpperCase().trim();
    return candidateVariantCodes.has(tCode);
  });
  if (exactCountVariant) {
    return {
      ...basePreset,
      ...exactCountVariant,
      _routedFromCode: rawBaseCode || canonicalBase,
      _routedVariantCode: exactCountVariant.code || exactCountVariant.template_code,
      _routedSuspectCount: count
    };
  }

  // 2. Fallback khusus SPDP_TSK -> SPDP_MORE_1_TSK bila jumlah tersangka > 1
  if (count > 1 && canonicalBase === 'SPDP_TSK') {
    const more1Variant = allTemplates.find((t) => {
      const tCode = String(t?.code || t?.template_code || '').toUpperCase().trim();
      return tCode === 'SPDP_MORE_1_TSK' || toCanonicalMindikCode(tCode, t?.title || '') === 'SPDP_MORE_1_TSK';
    });
    if (more1Variant && (more1Variant.file_path || more1Variant.file_url || more1Variant.storage_path)) {
      return {
        ...basePreset,
        ...more1Variant,
        _routedFromCode: rawBaseCode || canonicalBase,
        _routedVariantCode: more1Variant.code || more1Variant.template_code,
        _routedSuspectCount: count
      };
    }
  }

  return basePreset;
}

/**
 * Penggabungan aman (Safe Merge) antara chainedContext dan formValues.
 * Nilai dari formValues HANYA menimpa chainedContext jika benar-benar terisi
 * (bukan undefined, null, atau string kosong "").
 *
 * Opsi `formatDatesForDocx` (default false):
 * - false: menjaga tanggal tetap dalam format ISO YYYY-MM-DD untuk state UI form (<input type="date">).
 * - true: mengonversi tanggal ISO menjadi teks Indonesia ("21 November 2026") khusus payload .docx.
 */
export function mergeChainedWithForm(chainedContext = {}, formValues = {}, options = {}) {
  const { formatDatesForDocx = false } = options || {};
  const merged = { ...(chainedContext || {}) };

  // Proses kunci lowercase terlebih dahulu lalu kunci UPPERCASE agar nilai aktif form
  // (mis. NAMA_SAKSI_1 yang baru dipilih operator) tidak pernah tertimpa kunci lowercase lama.
  const orderedKeys = Object.keys(formValues || {}).sort((a, b) => {
    const aUpper = a === a.toUpperCase() ? 1 : 0;
    const bUpper = b === b.toUpperCase() ? 1 : 0;
    return aUpper - bUpper;
  });

  orderedKeys.forEach((rawKey) => {
    const cleanKey = rawKey.replace(/[{}]/g, '').trim();
    if (!cleanKey) return;
    const value = formValues[rawKey];

    // HANYA timpa jika value benar-benar terisi (bukan string kosong, null, atau undefined)
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      const strTrim = typeof value === 'string' ? value.trim() : value;
      const formattedVal = (formatDatesForDocx && typeof strTrim === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(strTrim))
        ? formatTanggalIndonesia(strTrim)
        : value;

      merged[cleanKey] = formattedVal;
      merged[cleanKey.toUpperCase()] = formattedVal;
      merged[cleanKey.toLowerCase()] = formattedVal;
    }
  });

  return merged;
}

/**
 * ============================================================================
 * UNIVERSAL CHAINED MINDIK ENGINE — SINGLE SOURCE OF TRUTH
 * ============================================================================
 * Membangun konteks global perkara + seluruh rantai dokumen mindik yang sudah
 * tersimpan di Arsip (baik kode mindik yang ada sekarang maupun template baru
 * di masa depan), pewarisan Tim Penyidik, Barang Bukti, dan 4 Kategori Subjek Hukum.
 *
 * @param {string|object} caseIdOrCase - ID perkara atau objek perkara
 * @param {object} activeFormValues - Nilai input manual pada Generator Mindik (prioritas tertinggi)
 * @param {object} options - Opsi tambahan (archivedDocs, suspectsList, personnelList, selectedSubjects, dll)
 */
export async function buildUniversalCaseContext(caseIdOrCase, activeFormValues = {}, options = {}) {
  let activeCase = typeof caseIdOrCase === 'object' && caseIdOrCase !== null
    ? { ...caseIdOrCase }
    : {};
  const caseId = typeof caseIdOrCase === 'string'
    ? caseIdOrCase
    : (activeCase.id || options.caseId || null);

  let arsipDocs = Array.isArray(options.archivedDocs) ? [...options.archivedDocs] : [];
  let dbSuspects = Array.isArray(options.suspectsList) ? [...options.suspectsList] : [];
  let dbEvidence = [];

  if (caseId) {
    try {
      const safeCaseIdStr = String(caseId).trim();
      const queries = [];
      // 1. Jika hanya diberikan caseId string, ambil data perkara dari tabel cases
      if (!activeCase.id) {
        queries.push(
          supabase.from('cases').select('*').eq('id', safeCaseIdStr).maybeSingle()
            .then(({ data }) => { if (data) activeCase = { ...data, ...activeCase }; })
        );
      }
      // 2. Ambil seluruh dokumen arsip perkara ini (gabungkan dengan options.archivedDocs bila ada,
      //    serta fallback perbandingan string case_id dan nomor_lp tanpa kehilangan arsip lintas-sumber)
      const initialPassedDocs = [...arsipDocs];
      if (initialPassedDocs.length === 0) {
        queries.push(
          supabase.from('documents').select('*').eq('case_id', safeCaseIdStr).order('created_at', { ascending: true })
            .then(async ({ data }) => {
              const collected = Array.isArray(data) ? [...data] : [];
              const lpCandidate = activeCase.nomor_lp || activeCase.no_lp;
              if (lpCandidate) {
                try {
                  const { data: byLp } = await supabase
                    .from('documents')
                    .select('*')
                    .eq('nomor_lp', lpCandidate)
                    .order('created_at', { ascending: true });
                  if (Array.isArray(byLp) && byLp.length > 0) {
                    const seenIds = new Set(collected.map((d) => d?.id).filter(Boolean));
                    byLp.forEach((row) => {
                      if (row && (!row.id || !seenIds.has(row.id))) {
                        collected.push(row);
                        if (row.id) seenIds.add(row.id);
                      }
                    });
                  }
                } catch { /* ignore fallback error */ }
              }
              if (collected.length > 0) {
                arsipDocs = collected;
              }
            })
        );
      }
      // 3. Ambil daftar subjek di tabel case_suspects jika belum tersedia
      if (dbSuspects.length === 0) {
        queries.push(
          supabase.from('case_suspects').select('*').eq('case_id', safeCaseIdStr)
            .then(({ data }) => { if (Array.isArray(data)) dbSuspects = data; })
        );
      }
      await Promise.all(queries);

      // 3b. Gabungkan cache offline / localStorage bila tersedia (deduplikasi by id)
      if (typeof window !== 'undefined') {
        try {
          const localDocs = JSON.parse(localStorage.getItem('emindik_archive_documents') || '[]');
          const lpCand = activeCase.nomor_lp || activeCase.no_lp;
          const matchedLocal = localDocs.filter((d) =>
            d && (String(d.case_id) === safeCaseIdStr || (lpCand && (d.nomor_lp === lpCand || d.no_lp === lpCand)))
          );
          if (matchedLocal.length > 0) {
            const seenIds = new Set(arsipDocs.map((d) => d?.id).filter(Boolean));
            matchedLocal.forEach((d) => {
              if (!d.id || !seenIds.has(d.id)) {
                arsipDocs.push(d);
                if (d.id) seenIds.add(d.id);
              }
            });
          }
        } catch { }
      }

      // 4. Ambil lampiran barang bukti dari Dumas jika perkara terhubung ke dumas_id bertipe UUID valid
      // (kolom laporan_id di public.lampiran_barang_bukti bertipe UUID — jangan kirim 'case-xxx')
      const dumasId = activeCase.dumas_id || activeCase.references?.dumas_id;
      const isValidUuid = typeof dumasId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dumasId.trim());
      if (isValidUuid && !Array.isArray(activeCase.lampiran_barang_bukti)) {
        const { data: evData, error: evError } = await supabase
          .from('lampiran_barang_bukti')
          .select('*')
          .eq('laporan_id', dumasId.trim());
        if (!evError && Array.isArray(evData)) {
          dbEvidence = evData;
        }
      }
    } catch (err) {
      console.warn('[buildUniversalCaseContext] Non-fatal query warning:', err);
    }
  }

  // Pastikan arsipDocs terurut deterministik berdasarkan created_at ascending (terlama -> terbaru)
  arsipDocs.sort((a, b) => new Date(a?.created_at || 0).getTime() - new Date(b?.created_at || 0).getTime());

  const context = {};
  const setBothCase = (key, val) => {
    if (val === undefined || val === null) return;
    context[key.toUpperCase()] = val;
    context[key.toLowerCase()] = val;
  };

  // ---------------------------------------------------------------------------
  // A. DATA INDUK PERKARA & DUMAS / LP
  // ---------------------------------------------------------------------------
  const nomorLp = activeCase.nomor_lp || activeCase.no_lp || '';
  const rawTglLp = activeCase.tanggal_lp || activeCase.tgl_lp || activeCase.sprin_date || '';
  const tanggalLp = formatTanggalIndonesia(rawTglLp);
  const tindakPidana = activeCase.tindak_pidana || '';
  const pasal = activeCase.pasal || '';
  const dasarPasalUu = activeCase.dasar_pasal_uu || activeCase.pasal_uu || pasal || '';
  const tempatKejadian = activeCase.locus || activeCase.tempat_kejadian || activeCase.tkp || '';
  const waktuKejadian = activeCase.tempus || activeCase.waktu_kejadian || '';
  const kronologi = activeCase.uraian_kejadian || activeCase.kronologi || activeCase.uraian_singkat || '';
  const uraianSingkat = activeCase.uraian_singkat || activeCase.uraian_kejadian || kronologi || '';
  const unitPenangan = activeCase.unit || activeCase.unit_penangan || 'Satreskrim Polres Kolaka Timur';
  const tempatSurat = activeCase.tempat_surat || 'Tirawuta';

  setBothCase('NOMOR_LP', nomorLp);
  setBothCase('NO_LP', nomorLp);
  setBothCase('TANGGAL_LP', tanggalLp);
  setBothCase('TGL_LP', tanggalLp);
  assignDecomposedDateTags(context, rawTglLp || tanggalLp, ['LP']);
  setBothCase('TINDAK_PIDANA', tindakPidana);
  setBothCase('PASAL', pasal);
  setBothCase('DASAR_PASAL_UU', dasarPasalUu);
  setBothCase('TEMPAT_KEJADIAN', tempatKejadian);
  setBothCase('LOCUS_DELICTI', tempatKejadian);
  setBothCase('TKP', tempatKejadian);
  setBothCase('WAKTU_KEJADIAN', waktuKejadian);
  setBothCase('TEMPUS_DELICTI', waktuKejadian);
  setBothCase('KRONOLOGI', kronologi);
  setBothCase('KRONOLOGIS', kronologi);
  setBothCase('URAIAN_KEJADIAN', kronologi);
  setBothCase('URAIAN_SINGKAT', uraianSingkat);
  setBothCase('URAIAN_PERKARA', uraianSingkat);
  setBothCase('UNIT_PENANGAN', unitPenangan);
  setBothCase('TEMPAT_SURAT', tempatSurat);

  // Pejabat Penandatangan / Atasan (Kasat Reskrim) - Pangkat Singkat Resmi
  // Resolusi berlapis: activeCase -> references -> arsip dokumen perkara -> Direktori Personel -> Konfigurasi Default Kasat Reskrim
  const personnelPoolForAtasanCtx = [
    ...(Array.isArray(options.personnelList) ? options.personnelList : []),
    ...(Array.isArray(options.personnel) ? options.personnel : []),
    ...(Array.isArray(activeCase.investigators) ? activeCase.investigators : []),
    ...(Array.isArray(activeCase.references?.investigators) ? activeCase.references.investigators : [])
  ];
  const directoryKasatCtx = personnelPoolForAtasanCtx.find((p) => {
    if (!p || typeof p !== 'object') return false;
    const roleUp = String(p.role || '').toUpperCase();
    const jabUp = String(p.jabatan || '').toUpperCase();
    return roleUp === 'KASAT' || jabUp.includes('KASAT') || jabUp.includes('KEPALA SATUAN');
  }) || null;

  let archivedAtasanNamaCtx = '';
  let archivedAtasanPangkatCtx = '';
  let archivedAtasanNrpCtx = '';
  for (let i = arsipDocs.length - 1; i >= 0; i--) {
    const mv = arsipDocs[i]?.meta_values || arsipDocs[i]?.metadata || {};
    if (mv && typeof mv === 'object') {
      if (!archivedAtasanNamaCtx) archivedAtasanNamaCtx = mv.ATASAN_NAMA || mv.KASAT_NAMA || mv.atasan_nama || mv.kasat_nama || '';
      if (!archivedAtasanPangkatCtx) archivedAtasanPangkatCtx = mv.ATASAN_PANGKAT || mv.KASAT_PANGKAT || mv.atasan_pangkat || mv.kasat_pangkat || '';
      if (!archivedAtasanNrpCtx) archivedAtasanNrpCtx = mv.ATASAN_NRP || mv.KASAT_NRP || mv.atasan_nrp || mv.kasat_nrp || '';
    }
  }

  const atasanNama = (
    activeCase.kasat_nama ||
    activeCase.atasan_nama ||
    activeCase.references?.kasat_nama ||
    activeCase.references?.atasan_nama ||
    archivedAtasanNamaCtx ||
    directoryKasatCtx?.nama ||
    ''
  ).replace(/^(AKBP|KOMPOL|AKP|IPTU|IPDA)\s+/i, '').trim();
  const atasanPangkatSingkat = formatPangkatSingkat(
    activeCase.kasat_pangkat ||
    activeCase.atasan_pangkat ||
    activeCase.references?.kasat_pangkat ||
    activeCase.references?.atasan_pangkat ||
    archivedAtasanPangkatCtx ||
    directoryKasatCtx?.pangkat ||
    extractLeadingPangkatFromLabel(activeCase.kasat_nama || directoryKasatCtx?.nama || '') ||
    ''
  ) || '';
  const atasanPangkat = atasanPangkatSingkat;
  const atasanNrp = (
    activeCase.kasat_nrp ||
    activeCase.atasan_nrp ||
    activeCase.references?.kasat_nrp ||
    activeCase.references?.atasan_nrp ||
    archivedAtasanNrpCtx ||
    directoryKasatCtx?.nrp ||
    ''
  ).trim();
  const atasanJabatan = activeCase.kasat_jabatan || activeCase.atasan_jabatan || activeCase.references?.kasat_jabatan || 'Kasat Reskrim';
  const kapolresPangkat = formatPangkatSingkat(activeCase.kapolres_pangkat || '') || (activeCase.kapolres_pangkat || '').trim();

  setBothCase('ATASAN_NAMA', atasanNama);
  setBothCase('ATASAN_PANGKAT', atasanPangkat);
  setBothCase('ATASAN_PANGKAT_LENGKAP', atasanPangkat);
  setBothCase('ATASAN_PANGKAT_SINGKAT', atasanPangkatSingkat);
  setBothCase('ATASAN_NRP', atasanNrp);
  setBothCase('ATASAN_JABATAN', atasanJabatan);
  setBothCase('ATASAN_PANGKAT_NRP', atasanPangkat && atasanNrp ? `${atasanPangkat} / ${atasanNrp}` : (atasanPangkat || atasanNrp));
  setBothCase('KASAT_NAMA', atasanNama);
  setBothCase('KASAT_PANGKAT', atasanPangkat);
  setBothCase('KASAT_PANGKAT_LENGKAP', atasanPangkat);
  setBothCase('KASAT_PANGKAT_SINGKAT', atasanPangkatSingkat);
  setBothCase('KASAT_NRP', atasanNrp);
  setBothCase('KASAT_JABATAN', atasanJabatan);
  setBothCase('KASAT_PANGKAT_NRP', atasanPangkat && atasanNrp ? `${atasanPangkat} / ${atasanNrp}` : (atasanPangkat || atasanNrp));
  setBothCase('PEMBERI_PERINTAH_NAMA', atasanNama);
  setBothCase('PEMBERI_PERINTAH_PANGKAT', atasanPangkat);
  setBothCase('PEMBERI_PERINTAH_PANGKAT_LENGKAP', atasanPangkat);
  setBothCase('PEMBERI_PERINTAH_NRP', atasanNrp);
  setBothCase('PEMBERI_PERINTAH_JABATAN', atasanJabatan);
  setBothCase('PEMBERI_PERINTAH_PANGKAT_NRP', atasanPangkat && atasanNrp ? `${atasanPangkat} / ${atasanNrp}` : (atasanPangkat || atasanNrp));
  if (kapolresPangkat) {
    setBothCase('KAPOLRES_PANGKAT', kapolresPangkat);
    setBothCase('KAPOLRES_PANGKAT_LENGKAP', kapolresPangkat);
    setBothCase('MENGETAHUI_PANGKAT', kapolresPangkat);
    setBothCase('MENGETAHUI_PANGKAT_LENGKAP', kapolresPangkat);
  }

  // ---------------------------------------------------------------------------
  // B. RESOLUSI RANTAI DOKUMEN OTOMATIS (DYNAMIC DOCUMENT CHAIN)
  // ---------------------------------------------------------------------------
  const daftarDasarSurat = [];
  if (nomorLp) {
    daftarDasarSurat.push({
      no: 1,
      huruf: 'a',
      kode: 'LP',
      judul: 'Laporan Polisi',
      nomor: nomorLp,
      tanggal: tanggalLp,
      dasar: `Laporan Polisi Nomor: ${nomorLp}${tanggalLp ? `, tanggal ${tanggalLp}` : ''}`,
      uraian: `Laporan Polisi Nomor: ${nomorLp}${tanggalLp ? `, tanggal ${tanggalLp}` : ''}`
    });
  }

  let archivedInvestigators = [];

  // Helper untuk memetakan SELURUH pola alias placeholder untuk suatu kelompok kode surat
  // KETENTUAN MUTLAK: Konteks rantai dilarang mengisi key generik surat aktif
  // (NOMOR_SURAT, NO_SURAT, DOC_NO, NOMOR_SURAT_HEADER) agar nomor surat arsip tidak bocor.
  const FORBIDDEN_GENERIC_ACTIVE_KEYS = new Set([
    'SURAT',
    'SURAT_HEADER',
    'DOC'
  ]);
  const assignDocumentAliases = (aliasCodes = [], docNo = '', docDateFormatted = '', dasarKalimat = '', rawDocDate = '') => {
    const validAliasCodes = [];
    aliasCodes.forEach((aliasCode) => {
      const code = String(aliasCode || '').toUpperCase().trim();
      if (!code || FORBIDDEN_GENERIC_ACTIVE_KEYS.has(code)) return;
      validAliasCodes.push(code);
      if (docNo) {
        setBothCase(`NOMOR_${code}`, docNo);
        setBothCase(`NO_${code}`, docNo);
        setBothCase(`${code}_NOMOR`, docNo);
        setBothCase(`${code}_NO`, docNo);
      }
      if (docDateFormatted) {
        setBothCase(`TANGGAL_${code}`, docDateFormatted);
        setBothCase(`TGL_${code}`, docDateFormatted);
        setBothCase(`${code}_TANGGAL`, docDateFormatted);
        setBothCase(`${code}_TGL`, docDateFormatted);
      }
      if (dasarKalimat) {
        setBothCase(`DASAR_${code}`, dasarKalimat);
      }
    });
    if (validAliasCodes.length > 0 && (rawDocDate || docDateFormatted)) {
      assignDecomposedDateTags(context, rawDocDate || docDateFormatted, validAliasCodes);
    }
  };

  // Resolusi deterministik per kode kanonik: dokumen sah terbaru (created_at terbesar)
  // selalu menang. Dokumen placeholder ('....') diabaikan bila sudah ada dokumen sah lain.
  const latestDocByCanonical = new Map();
  arsipDocs.forEach((doc) => {
    if (!doc) return;
    const rawOriginalCode = (doc.template_code || doc.code || doc.document_type || '')
      .toUpperCase()
      .trim()
      .replace(/[.\-\s/]+/g, '_')
      .replace(/[^A-Z0-9_]/g, '')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    const docTitle = (doc.doc_title || doc.title || doc.document_name || rawOriginalCode || 'MINDIK').trim();
    const canonicalCode = toCanonicalMindikCode(rawOriginalCode, docTitle);
    if (!canonicalCode) return;

    const extracted = extractArchivedDocNumberAndDate(doc);
    const hasValidNo = isValidOfficialDocNumber(extracted.docNo);
    const prevEntry = latestDocByCanonical.get(canonicalCode);

    // Jika sudah ada dokumen bernomor sah dan kandidat saat ini hanya placeholder ('....'), jangan timpa
    if (prevEntry && prevEntry.hasValidNo && !hasValidNo) {
      return;
    }

    latestDocByCanonical.set(canonicalCode, {
      doc,
      rawOriginalCode,
      canonicalCode,
      docTitle,
      hasValidNo,
      ...extracted
    });
  });

  latestDocByCanonical.forEach((entry) => {
    const { rawOriginalCode, canonicalCode: rawCode, docTitle, docNo, rawDocDate, formattedDocDate: docDateFormatted, metaObj: mv } = entry;
    const dasarKalimat = docNo
      ? `${docTitle} Nomor: ${docNo}${docDateFormatted ? `, tanggal ${docDateFormatted}` : ''}`
      : docTitle;

    // 1. Pola Generik Universal untuk SETIAP template (saat ini & masa depan):
    // NOMOR_<KODE>, NO_<KODE>, <KODE>_NOMOR, <KODE>_NO, TANGGAL_<KODE>, TGL_<KODE>, <KODE>_TANGGAL, <KODE>_TGL, DASAR_<KODE>
    const baseCodesToMap = new Set([rawCode]);
    if (rawOriginalCode) baseCodesToMap.add(rawOriginalCode);
    assignDocumentAliases(Array.from(baseCodesToMap), docNo, docDateFormatted, dasarKalimat, rawDocDate);

    // Tambahkan ke loop array {#DAFTAR_DASAR_SURAT} hanya bila nomor surat valid/sah
    if (docNo && entry.hasValidNo) {
      const nextIdx = daftarDasarSurat.length;
      const huruf = String.fromCharCode(97 + (nextIdx % 26));
      daftarDasarSurat.push({
        no: nextIdx + 1,
        huruf,
        kode: rawCode,
        judul: docTitle,
        nomor: docNo,
        tanggal: docDateFormatted,
        dasar: dasarKalimat,
        uraian: dasarKalimat
      });
    }

    // 2. Ekstrak Tim Penyidik dari meta_values SPRIN_SIDIK / SPRIN_LIDIK / SPGAS_SIDIK jika ada
    if ((rawCode.includes('SPRIN_SIDIK') || rawCode.includes('SPRIN_LIDIK') || rawCode.includes('GAS_SIDIK')) && mv) {
      const extracted = [];
      for (let i = 1; i <= 10; i++) {
        const pNama = mv[`PENYIDIK_${i}_NAMA`] || mv[`penyidik_${i}_nama`];
        if (pNama) {
          extracted.push({
            no: i,
            nama: pNama,
            pangkat: toPangkatSingkat(mv[`PENYIDIK_${i}_PANGKAT`] || mv[`penyidik_${i}_pangkat`] || ''),
            nrp: mv[`PENYIDIK_${i}_NRP`] || mv[`penyidik_${i}_nrp`] || '',
            jabatan: mv[`PENYIDIK_${i}_JABATAN`] || mv[`penyidik_${i}_jabatan`] || (i === 1 ? 'Kanit' : 'Penyidik Pembantu')
          });
        }
      }
      if (extracted.length > archivedInvestigators.length) {
        archivedInvestigators = extracted;
      }
    }

    // 3. Pemetaan Alias Standar Polri Lintas Tahap (membangkitkan semua sinonim versi kode)
    if (
      rawCode === 'SPRIN_LIDIK' ||
      rawCode === 'SP_LIDIK' ||
      (rawCode.includes('LIDIK') && !rawCode.includes('GAS') && !rawCode.startsWith('SPDP'))
    ) {
      assignDocumentAliases(
        ['SPRIN_LIDIK', 'SP_LIDIK', 'SURAT_PERINTAH_PENYELIDIKAN'],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docNo && entry.hasValidNo) activeCase.no_sprin_lidik = docNo;
      if (rawDocDate) activeCase.tgl_sprin_lidik = rawDocDate;
    }
    if (rawCode === 'SPGAS_LIDIK' || rawCode === 'SPRIN_GAS_LIDIK' || rawCode.includes('GAS_LIDIK')) {
      assignDocumentAliases(
        ['SPGAS_LIDIK', 'SPRIN_GAS_LIDIK', 'SP_GAS_LIDIK', 'SURAT_PERINTAH_TUGAS_PENYELIDIKAN'],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docNo && entry.hasValidNo) activeCase.no_sprin_gas_lidik = docNo;
      if (rawDocDate) activeCase.tgl_sprin_gas_lidik = rawDocDate;
    }
    if (rawCode === 'LI' || rawCode === 'LAPORAN_INFORMASI') {
      assignDocumentAliases(['LI', 'LAPORAN_INFORMASI'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
      if (docNo && entry.hasValidNo) activeCase.nomor_li = docNo;
      if (rawDocDate) activeCase.tanggal_li = rawDocDate;
    }
    if (rawCode === 'LHP' || rawCode.includes('HASIL_PENYELIDIKAN')) {
      assignDocumentAliases(['LHP', 'LAPORAN_HASIL_PENYELIDIKAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'SPRIN_SIDIK_LANJUTAN' || rawCode === 'SP_SIDIK_LANJUTAN') {
      assignDocumentAliases(['SPRIN_SIDIK_LANJUTAN', 'SP_SIDIK_LANJUTAN', 'SIDIK_LANJUTAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
      if (docNo && entry.hasValidNo) activeCase.no_sprin_sidik_lanjutan = docNo;
      if (rawDocDate) activeCase.tgl_sprin_sidik_lanjutan = rawDocDate;
    }
    if (rawCode === 'SPGAS_SIDIK_LANJUTAN' || rawCode === 'SPRIN_GAS_SIDIK_LANJUTAN' || rawCode === 'SP_GAS_SIDIK_LANJUTAN') {
      assignDocumentAliases(['SPGAS_SIDIK_LANJUTAN', 'SPRIN_GAS_SIDIK_LANJUTAN', 'SP_GAS_SIDIK_LANJUTAN', 'GAS_SIDIK_LANJUTAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (
      rawCode === 'SP_HENTI_SIDIK' ||
      rawCode === 'SPRIN_HENTI_SIDIK' ||
      rawCode === 'SP3' ||
      rawCode === 'SPRIN_PENGHENTIAN_PENYIDIKAN' ||
      rawCode === 'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      rawCode === 'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF'
    ) {
      assignDocumentAliases(['SP_HENTI_SIDIK', 'SPRIN_HENTI_SIDIK', 'SP3', rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (
      rawCode === 'TAP_HENTI_SIDIK' ||
      rawCode === 'KETETAPAN_HENTI_SIDIK' ||
      rawCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' ||
      rawCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      rawCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ'
    ) {
      assignDocumentAliases(['TAP_HENTI_SIDIK', 'KETETAPAN_HENTI_SIDIK', rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN') {
      assignDocumentAliases(['TAP_CABUT_HENTI_SIDIK', rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ') {
      assignDocumentAliases(['TAP_HENTI_LIDIK', rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }

    // - Tahap Sidik: SPRIN_SIDIK & SPGAS_SIDIK (terbaru di arsip menang atas kolom lama di cases)
    if (rawCode === 'SPRIN_SIDIK' || rawCode === 'SPRIN_SIDIK_MORE_5') {
      assignDocumentAliases(
        ['SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK', 'SURAT_PERINTAH_PENYIDIKAN', rawCode],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docNo && entry.hasValidNo) activeCase.no_sprin_sidik = docNo;
      if (rawDocDate) activeCase.tgl_sprin_sidik = rawDocDate;
    }
    if (rawCode === 'SPGAS_SIDIK' || rawCode === 'SPGAS_SIDIK_MORE_5') {
      assignDocumentAliases(
        ['SPGAS_SIDIK', 'SPRIN_GAS_SIDIK', 'SP_GAS_SIDIK', 'GAS_SIDIK', 'SPRIN_TUGAS_PENYIDIKAN', 'SURAT_PERINTAH_TUGAS_PENYIDIKAN', rawCode],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docNo && entry.hasValidNo) activeCase.no_sprin_gas_sidik = docNo;
      if (rawDocDate) activeCase.tgl_sprin_gas_sidik = rawDocDate;
    }

    // - Tahap SPDP & Penetapan Tersangka
    const isInitialSpdpArch =
      rawCode === 'SPDP_TSK' ||
      rawCode === 'SPDP_TERLAPOR' ||
      rawCode === 'SPDP_TANPA_TERSANGKA' ||
      rawCode === 'SPDP_LIDIK_ANON' ||
      rawCode === 'SPDP_ANONIM' ||
      rawCode === 'SPDP_KORPORASI' ||
      rawCode === 'SPDP' ||
      rawCode === 'SURAT_PEMBERITAHUAN_DIMULAINYA_PENYIDIKAN';
    const isFollowUpSpdpArch =
      rawCode === 'PENGIRIMAN_KEMBALI_SPDP_P20' ||
      rawCode === 'SPDP_LANJUTAN_TSK' ||
      rawCode === 'SPDP_LANJUTAN_KORPORASI';
    if (isInitialSpdpArch) {
      assignDocumentAliases(
        [rawCode, 'SPDP', 'SPDP_TSK', 'SPDP_TERLAPOR', 'SURAT_PEMBERITAHUAN_DIMULAINYA_PENYIDIKAN'],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docNo && entry.hasValidNo) activeCase.no_spdp = docNo;
      if (rawDocDate) activeCase.tgl_spdp = rawDocDate;
    } else if (isFollowUpSpdpArch) {
      assignDocumentAliases([rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
      if (!activeCase.no_spdp && docNo && entry.hasValidNo) activeCase.no_spdp = docNo;
      if (!activeCase.tgl_spdp && rawDocDate) activeCase.tgl_spdp = rawDocDate;
    }
    if (rawCode === 'TAP_TSK') {
      assignDocumentAliases(
        ['TAP_TSK', 'SP_TAP_TSK', 'SP_TAP', 'S_TAP_TSK', 'PENETAPAN_TERSANGKA'],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
      if (docDateFormatted) setBothCase('TANGGAL_PENETAPAN', docDateFormatted);
    }
    if (rawCode === 'PEMBERITAHUAN_TAP_TSK' || rawCode === 'PEMBERITAHUAN_TAP_TSK_JPU') {
      assignDocumentAliases(
        rawCode === 'PEMBERITAHUAN_TAP_TSK'
          ? ['PEMBERITAHUAN_TAP_TSK', 'PEMBERITAHUAN_TAP_TSK_KE_TSK']
          : ['PEMBERITAHUAN_TAP_TSK_JPU', 'PEMBERITAHUAN_TAP_TSK_KE_JPU'],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
    }

    // - Tahap Upaya Paksa & Panggilan
    if (rawCode.includes('PANGGIL') || rawCode.startsWith('SPGL')) {
      const spglAliases = [rawCode, 'PANGGILAN', 'SPGL', 'SURAT_PANGGILAN'];
      if (rawCode.includes('TSK') || rawCode.includes('TERSANGKA')) {
        spglAliases.push('SPGL_TSK', 'SURAT_PANGGILAN_TERSANGKA');
        if (rawCode === 'SPGL_TSK_1' || rawCode === 'SPGL_TSK') {
          spglAliases.push('SPGL_TSK_1', 'SPGIL_TSK_1', 'PANGGILAN_TSK_1', 'PANGGILAN_TERSANGKA_1');
        } else if (rawCode === 'SPGL_TSK_2') {
          spglAliases.push('SPGL_TSK_2', 'SPGIL_TSK_2', 'PANGGILAN_TSK_2', 'PANGGILAN_TERSANGKA_2');
        }
      } else if (rawCode.includes('SAKSI')) {
        spglAliases.push('SPGL_SAKSI', 'SURAT_PANGGILAN_SAKSI');
        if (rawCode === 'SPGL_SAKSI_1' || rawCode === 'SPGL_SAKSI') {
          spglAliases.push('SPGL_SAKSI_1', 'SPGIL_SAKSI_1', 'PANGGILAN_SAKSI_1');
        } else if (rawCode === 'SPGL_SAKSI_2') {
          spglAliases.push('SPGL_SAKSI_2', 'SPGIL_SAKSI_2', 'PANGGILAN_SAKSI_2');
        }
      }
      assignDocumentAliases(spglAliases, docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'SPRIN_KAP_DAN_BA' || (rawCode.includes('KAP') && !rawCode.includes('UNGKAP'))) {
      assignDocumentAliases([rawCode, 'SPRIN_KAP_DAN_BA', 'SP_KAP', 'SPRIN_KAP', 'BA_KAP', 'SURAT_PERINTAH_PENANGKAPAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'SPRIN_HAN_DAN_BA' || rawCode.includes('HAN')) {
      const hanStage = getDetentionStageConfig(rawCode, docTitle);
      if (!hanStage.isKeluarHanDoc && !hanStage.isPenangguhanAlihDoc && !hanStage.isPembantaranLanjutanDoc) {
        if (hanStage.stage === 'PU') {
          assignDocumentAliases(
            [rawCode, 'SPRIN_HAN_KN', 'PANJANG_HAN_KN', 'PERPANJANGAN_HAN', 'PERPANJANGAN_HAN_PU', 'SPRIN_PANJANG_HAN_40_KN_DAN_BA', 'MINTA_PANJANG_HAN_40_KN'],
            docNo,
            docDateFormatted,
            dasarKalimat,
            rawDocDate
          );
          setBothCase('PANJANG_HAN_KN', mv?.PANJANG_HAN_KN || mv?.NO_PANJANG_HAN_KN || docNo || '');
        } else if (hanStage.stage === 'PN1') {
          assignDocumentAliases(
            [rawCode, 'SPRIN_HAN_PN_1', 'SPRIN_HAN_PN1', 'TAP_HAN_PN_1', 'TAP_HAN_PN1', 'PERPANJANGAN_HAN_PN_1', 'PERPANJANGAN_PN_1', 'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA', 'MINTA_PANJANG_HAN_30_KPN1'],
            docNo,
            docDateFormatted,
            dasarKalimat,
            rawDocDate
          );
          setBothCase('TAP_HAN_PN_1', mv?.TAP_HAN_PN_1 || mv?.NO_TAP_HAN_PN_1 || docNo || '');
        } else if (hanStage.stage === 'PN2') {
          assignDocumentAliases(
            [rawCode, 'SPRIN_HAN_PN_2', 'SPRIN_HAN_PN2', 'TAP_HAN_PN_2', 'TAP_HAN_PN2', 'PERPANJANGAN_HAN_PN_2', 'PERPANJANGAN_PN_2', 'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA', 'MINTA_PANJANG_HAN_30_KPN2'],
            docNo,
            docDateFormatted,
            dasarKalimat,
            rawDocDate
          );
          setBothCase('TAP_HAN_PN_2', mv?.TAP_HAN_PN_2 || mv?.NO_TAP_HAN_PN_2 || docNo || '');
        } else {
          assignDocumentAliases(
            [rawCode, 'SPRIN_HAN_DAN_BA', 'SP_HAN', 'SPRIN_HAN', 'BA_HAN', 'SURAT_PERINTAH_PENAHANAN'],
            docNo,
            docDateFormatted,
            dasarKalimat,
            rawDocDate
          );
        }
        if (mv?.TEMPAT_PENAHANAN || mv?.TEMPAT_HAN) {
          const archivedTempat = mv.TEMPAT_PENAHANAN || mv.TEMPAT_HAN;
          setBothCase('TEMPAT_PENAHANAN', archivedTempat);
          setBothCase('TEMPAT_HAN', archivedTempat);
          setBothCase('TEMPAT_RUTAN_HAN', archivedTempat);
        }
      }
    }
    if (
      rawCode === 'SPRIN_SITA_UMUM' ||
      rawCode === 'SPRIN_SITA' ||
      rawCode === 'SP_SITA' ||
      rawCode === 'SURAT_PERINTAH_PENYITAAN' ||
      rawCode === '6_SPRIN_PENYITAAN_UMUM'
    ) {
      assignDocumentAliases([rawCode, 'SP_SITA', 'SPRIN_SITA', 'SPRIN_SITA_UMUM', 'SURAT_PERINTAH_PENYITAAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    } else if (rawCode.includes('SITA')) {
      assignDocumentAliases([rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode.includes('GELEDAH')) {
      if (
        rawCode === 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK' ||
        rawCode === 'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN'
      ) {
        assignDocumentAliases([rawCode, 'SP_GELEDAH', 'SPRIN_GELEDAH', 'SURAT_PERINTAH_PENGGELEDAHAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
      } else {
        assignDocumentAliases([rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
      }
    }

    // - Berkas Perkara (Tahap 1, P-19, Tahap 2)
    if (rawCode === 'SAMPUL_BERKAS_PERKARA') {
      assignDocumentAliases(['SAMPUL_BERKAS_PERKARA', 'SAMPUL_BP', 'BERKAS_PERKARA'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'PENGANTAR_BP_TAHAP1') {
      assignDocumentAliases(['PENGANTAR_BP_TAHAP1', 'PENGANTAR_TAHAP_1', 'PENGANTAR_TAHAP1', 'PENGANTAR_BP_TAHAP_1'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'PENGANTAR_BP_KEMBALI_P19') {
      assignDocumentAliases(
        [
          'PENGANTAR_BP_KEMBALI_P19',
          'PENGANTAR_KEMBALI_P19',
          'PENGANTAR_TAHAP_1_P19',
          'PENGANTAR_TAHAP1_P19',
          'PENGANTAR_BP_TAHAP_1_P19',
          'PENGANTAR_P19'
        ],
        docNo,
        docDateFormatted,
        dasarKalimat,
        rawDocDate
      );
    }
    if (rawCode === 'SPRIN_KELUAR_HAN') {
      assignDocumentAliases(['SPRIN_KELUAR_HAN', 'SP_KELUAR_HAN', 'KELUAR_HAN'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode === 'PENGANTAR_TAHAP2') {
      assignDocumentAliases(['PENGANTAR_TAHAP2', 'PENGANTAR_TAHAP_2', 'PENGANTAR_KIRIM_TSK_BB_TAHAP_2'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }

    // - Tahap Pemberkasan: SP2HP, RESUME, & GELAR PERKARA
    if (rawCode.includes('SP2HP')) {
      assignDocumentAliases([rawCode, 'SP2HP'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode.includes('RESUME')) {
      assignDocumentAliases([rawCode, 'RESUME_BP', 'RESUME'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (rawCode.includes('GELAR_PERKARA') || rawCode === 'LHP_GELAR') {
      assignDocumentAliases([rawCode, 'GELAR_PERKARA', 'LAPORAN_HASIL_GELAR_PERKARA'], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
    if (
      rawCode === 'NOTA_DINAS_UNDANGAN_GELAR_RJ' ||
      rawCode === 'NOTA_DINAS_PERSETUJUAN_GELAR_RJ' ||
      rawCode === 'NOTA_DINAS_PENGIRIMAN_LHGP_RJ' ||
      rawCode === 'LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ' ||
      rawCode === 'LEMBAR_DISPOSISI_KAPOLRES_RJ' ||
      rawCode === 'SARAN_PENDAPAT_ABSEN_GELAR_RJ' ||
      rawCode === 'PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN' ||
      rawCode === 'PERMOHONAN_PENGHENTIAN_PERKARA_TSK' ||
      rawCode === 'SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK' ||
      rawCode === 'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ' ||
      rawCode === 'PEMBERITAHUAN_SP3_KE_KN' ||
      rawCode === 'PERMOHONAN_TAP_HENTI_SIDIK_RJ'
    ) {
      assignDocumentAliases([rawCode], docNo, docDateFormatted, dasarKalimat, rawDocDate);
    }
  });

  // Fallback Nomor & Tanggal LI dari properti perkara / dumas asal bila ada
  const fallbackLiNo = activeCase.nomor_li || activeCase.no_li || activeCase.references?.nomor_li || activeCase.references?.no_li ||
    (/^(?:LI|R\/LI)[/\s-]/i.test(String(activeCase.references?.no_dumas_asal || '')) ? activeCase.references.no_dumas_asal : '');
  const rawFallbackLiTgl = activeCase.tanggal_li || activeCase.tgl_li || activeCase.references?.tanggal_li || activeCase.references?.tgl_li || '';
  const fallbackLiTgl = formatTanggalIndonesia(rawFallbackLiTgl);
  if ((fallbackLiNo || fallbackLiTgl) && !context.NOMOR_LI && !context.NO_LI) {
    assignDocumentAliases(
      ['LI', 'LAPORAN_INFORMASI'],
      fallbackLiNo,
      fallbackLiTgl,
      fallbackLiNo ? `Laporan Informasi Nomor: ${fallbackLiNo}${fallbackLiTgl ? `, tanggal ${fallbackLiTgl}` : ''}` : 'Laporan Informasi',
      rawFallbackLiTgl
    );
  }

  // Fallback rantai dari kolom langsung di activeCase / activeCase.references bila belum ada di tabel documents
  const fallbackSprinSidikNo = activeCase.no_sprin_sidik || activeCase.sprin_sidik || activeCase.references?.no_sprin_sidik || '';
  const rawFallbackSprinSidikTgl = activeCase.tgl_sprin_sidik || activeCase.references?.tgl_sprin_sidik || '';
  const fallbackSprinSidikTgl = formatTanggalIndonesia(rawFallbackSprinSidikTgl);
  if (fallbackSprinSidikNo && isValidOfficialDocNumber(fallbackSprinSidikNo) && !isValidOfficialDocNumber(context.NOMOR_SPRIN_SIDIK)) {
    assignDocumentAliases(
      ['SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK', 'SURAT_PERINTAH_PENYIDIKAN'],
      fallbackSprinSidikNo,
      fallbackSprinSidikTgl,
      `Surat Perintah Penyidikan Nomor: ${fallbackSprinSidikNo}${fallbackSprinSidikTgl ? `, tanggal ${fallbackSprinSidikTgl}` : ''}`,
      rawFallbackSprinSidikTgl
    );
  }

  const fallbackGasSidikNo = activeCase.no_sprin_gas_sidik || activeCase.no_sp_gas_sidik || activeCase.references?.no_spgas_sidik || activeCase.references?.no_sprin_gas_sidik || '';
  const rawFallbackGasSidikTgl = activeCase.tgl_sprin_gas_sidik || activeCase.tgl_sp_gas_sidik || activeCase.references?.tgl_sprin_gas_sidik || '';
  const fallbackGasSidikTgl = formatTanggalIndonesia(rawFallbackGasSidikTgl);
  if (fallbackGasSidikNo && isValidOfficialDocNumber(fallbackGasSidikNo) && !isValidOfficialDocNumber(context.NOMOR_SPGAS_SIDIK)) {
    assignDocumentAliases(
      ['SPGAS_SIDIK', 'SPRIN_GAS_SIDIK', 'SP_GAS_SIDIK', 'GAS_SIDIK', 'SPRIN_TUGAS_PENYIDIKAN'],
      fallbackGasSidikNo,
      fallbackGasSidikTgl,
      `Surat Perintah Tugas Penyidikan Nomor: ${fallbackGasSidikNo}${fallbackGasSidikTgl ? `, tanggal ${fallbackGasSidikTgl}` : ''}`,
      rawFallbackGasSidikTgl
    );
  }

  // Loop Array {#DAFTAR_DASAR_SURAT}
  context.DAFTAR_DASAR_SURAT = daftarDasarSurat;
  context.daftar_dasar_surat = daftarDasarSurat;

  // ---------------------------------------------------------------------------
  // C. PEWARISAN TIM PENYIDIK GLOBAL (PENYIDIK_1..10 & {#PENYIDIK})
  //    Pisahkan tegas Surat Perintah (KAPITAL SEMUA) vs BA murni (Title Case) vs Gabungan Sprin+BA.
  // ---------------------------------------------------------------------------
  const ctxTplCode =
    options.templateCode ||
    options.template?.code ||
    options.template?.template_code ||
    activeFormValues?.TEMPLATE_CODE ||
    activeFormValues?.template_code ||
    '';
  const ctxTplTitle =
    options.templateTitle ||
    options.template?.title ||
    options.template?.name ||
    activeFormValues?.TEMPLATE_TITLE ||
    activeFormValues?.template_title ||
    '';
  const jabatanDocModeCtx = classifyMindikJabatanDocument(ctxTplCode, ctxTplTitle);
  const useTitleCaseForTeamCtx = jabatanDocModeCtx.isPureBeritaAcara;
  const useUpperCaseForAllCtx = jabatanDocModeCtx.isSuratPerintahOnly;

  const teamList = [];
  const rawInvList = Array.isArray(activeCase.investigators) && activeCase.investigators.length > 0
    ? activeCase.investigators
    : (Array.isArray(activeCase.references?.investigators) && activeCase.references.investigators.length > 0
      ? activeCase.references.investigators
      : archivedInvestigators);
  const personnelPoolCtx = [
    ...(Array.isArray(options.personnelList) ? options.personnelList : []),
    ...(Array.isArray(options.personnel) ? options.personnel : []),
    ...(Array.isArray(activeCase.investigators) ? activeCase.investigators : []),
    ...(Array.isArray(activeCase.references?.investigators) ? activeCase.references.investigators : []),
    ...archivedInvestigators
  ];

  for (let i = 1; i <= 10; i++) {
    const fromCasePropNama = activeCase[`penyidik_${i}_nama`];
    const fromArr = rawInvList[i - 1] || {};
    const pNama = (fromCasePropNama || fromArr.nama || '').trim();
    const matchedDirPerson = pNama
      ? findPersonnelRecordMatch({ nama: pNama, nrp: activeCase[`penyidik_${i}_nrp`] || fromArr.nrp }, personnelPoolCtx)
      : null;
    const pPangkatRaw = activeCase[`penyidik_${i}_pangkat`] || fromArr.pangkat || matchedDirPerson?.pangkat || '';
    const pPangkat = formatPangkatSingkat(pPangkatRaw);
    const pNrp = (activeCase[`penyidik_${i}_nrp`] || fromArr.nrp || matchedDirPerson?.nrp || '').trim();
    const rawFallbackJab = activeCase[`penyidik_${i}_jabatan`] || fromArr.jabatan || matchedDirPerson?.jabatan || (i === 1 ? 'Penyidik' : 'Penyidik Pembantu');
    const jabPair = pNama ? resolveJabatanPenyidikPair(pPangkat || pPangkatRaw, rawFallbackJab) : { titleCase: '', upperCase: '' };
    const pJabatanTitle = formatJabatanPenyidikTitleCase(jabPair.titleCase);
    const pJabatanUpper = formatJabatanPenyidikUpperCase(jabPair.upperCase);
    const pJabatan = useTitleCaseForTeamCtx ? pJabatanTitle : pJabatanUpper;
    const pPangkatNrp = pPangkat && pNrp ? `${pPangkat} / ${pNrp}` : (pPangkat || pNrp || '');
    const pNoHp = pNama ? extractOfficerPhoneNumber({ ...fromArr, nama: pNama, nrp: pNrp }, personnelPoolCtx) : '';

    const pPangkatLengkap = pPangkat;
    setBothCase(`PENYIDIK_${i}_NAMA`, pNama);
    setBothCase(`PENYIDIK_${i}_PANGKAT`, pPangkat);
    setBothCase(`PENYIDIK_${i}_PANGKAT_SINGKAT`, pPangkat);
    setBothCase(`PENYIDIK_${i}_PANGKAT_LENGKAP`, pPangkatLengkap);
    setBothCase(`PENYIDIK_${i}_NRP`, pNrp);
    setBothCase(`PENYIDIK_${i}_JABATAN`, pJabatan);
    setBothCase(`JABATAN_PENYIDIK_${i}`, pJabatan);
    setBothCase(`PENYIDIK_${i}_JABATAN_TITLE`, pJabatanTitle);
    setBothCase(`PENYIDIK_${i}_JABATAN_UPPER`, pJabatanUpper);
    setBothCase(`PENYIDIK_${i}_PANGKAT_NRP`, pPangkatNrp);
    if (pNoHp) {
      setBothCase(`PENYIDIK_${i}_NO_HP`, pNoHp);
    }

    if (pNama) {
      teamList.push({
        no: teamList.length + 1,
        nama: pNama,
        pangkat: pPangkat,
        pangkat_singkat: pPangkat,
        pangkat_lengkap: pPangkatLengkap,
        nrp: pNrp,
        jabatan: pJabatan,
        JABATAN: pJabatan,
        jabatan_title: pJabatanTitle,
        JABATAN_TITLE: pJabatanTitle,
        jabatan_upper: pJabatanUpper,
        JABATAN_UPPER: pJabatanUpper,
        pangkat_nrp: pPangkatNrp,
        no_hp: pNoHp,
        phone: pNoHp
      });
    }
  }

  const primaryPenyidik = teamList[0] || {};
  if (primaryPenyidik.nama) {
    const primaryJabPair = resolveJabatanPenyidikPair(primaryPenyidik.pangkat, primaryPenyidik.jabatan);
    const primaryJabTitle = formatJabatanPenyidikTitleCase(primaryJabPair.titleCase);
    const primaryJabUpper = formatJabatanPenyidikUpperCase(primaryJabPair.upperCase);
    const primaryJabEffective = useUpperCaseForAllCtx ? primaryJabUpper : primaryJabTitle;
    const primaryPangkatSingkat = formatPangkatSingkat(primaryPenyidik.pangkat);
    const primaryPangkatNrp = primaryPangkatSingkat && primaryPenyidik.nrp
      ? `${primaryPangkatSingkat} / ${primaryPenyidik.nrp}`
      : (primaryPangkatSingkat || primaryPenyidik.nrp || '');
    setBothCase('PENYIDIK_NAMA', primaryPenyidik.nama);
    setBothCase('PENYIDIK_PANGKAT', primaryPangkatSingkat);
    setBothCase('PENYIDIK_PANGKAT_LENGKAP', primaryPangkatSingkat);
    setBothCase('PENYIDIK_PANGKAT_SINGKAT', primaryPangkatSingkat);
    setBothCase('PENYIDIK_NRP', primaryPenyidik.nrp);
    setBothCase('PENYIDIK_JABATAN', primaryJabEffective);
    setBothCase('JABATAN_PENYIDIK', primaryJabEffective);
    setBothCase('PENYIDIK_BA_JABATAN', useUpperCaseForAllCtx ? primaryJabUpper : primaryJabTitle);
    setBothCase('PENYIDIK_JABATAN_UPPER', primaryJabUpper);
    setBothCase('PENYIDIK_PANGKAT_NRP', primaryPangkatNrp);
    setBothCase('YANG_MENERIMA_PERINTAH_PANGKAT', primaryPangkatSingkat);
    setBothCase('YANG_MENERIMA_PERINTAH_PANGKAT_LENGKAP', primaryPangkatSingkat);
    setBothCase('PENERIMA_PERINTAH_PANGKAT', primaryPangkatSingkat);
    setBothCase('PENERIMA_PERINTAH_PANGKAT_LENGKAP', primaryPangkatSingkat);
    setBothCase('KANIT_PANGKAT', primaryPangkatSingkat);
    setBothCase('KANIT_PANGKAT_LENGKAP', primaryPangkatSingkat);
  }
  const penanganCtx = getPenyidikPenangan(activeCase) || primaryPenyidik;
  if (penanganCtx?.nama) {
    const matchedPenanganDir = findPersonnelRecordMatch(penanganCtx, personnelPoolCtx);
    const penPktRaw = penanganCtx.pangkat || matchedPenanganDir?.pangkat || '';
    const penPktSingkat = formatPangkatSingkat(penPktRaw);
    const penNrp = (penanganCtx.nrp || matchedPenanganDir?.nrp || '').trim();
    const penJabPair = resolveJabatanPenyidikPair(penPktSingkat, penanganCtx.jabatan || matchedPenanganDir?.jabatan || 'Penyidik');
    const penJabTitle = formatJabatanPenyidikTitleCase(penJabPair.titleCase);
    const penJabUpper = formatJabatanPenyidikUpperCase(penJabPair.upperCase);
    const penNoHp = extractOfficerPhoneNumber(penanganCtx, personnelPoolCtx);
    setBothCase('PENYIDIK_PENANGAN_NAMA', penanganCtx.nama);
    setBothCase('PENYIDIK_PENANGAN_PANGKAT', penPktSingkat);
    setBothCase('PENYIDIK_PENANGAN_PANGKAT_LENGKAP', penPktSingkat);
    setBothCase('PENYIDIK_PENANGAN_PANGKAT_SINGKAT', penPktSingkat);
    setBothCase('PENYIDIK_PENANGAN_NRP', penNrp);
    setBothCase('PENYIDIK_PENANGAN_JABATAN', useUpperCaseForAllCtx ? penJabUpper : penJabTitle);
    setBothCase('PENYIDIK_PENANGAN_JABATAN_UPPER', penJabUpper);
    setBothCase('PENYIDIK_PENANGAN_PANGKAT_NRP', penPktSingkat && penNrp ? `${penPktSingkat} / ${penNrp}` : (penPktSingkat || penNrp));
    if (penNoHp) {
      setBothCase('PENYIDIK_PENANGAN_NO_HP', penNoHp);
      setBothCase('NO_HP_PENYIDIK_PENANGAN', penNoHp);
      setBothCase('PENYIDIK_PENANGAN_HP', penNoHp);
      if (!context.NO_HP) {
        setBothCase('NO_HP', penNoHp);
      }
    }
  }

  context.PENYIDIK = teamList;
  context.penyidik = teamList;
  context.TIM_PENYIDIK = teamList;
  context.tim_penyidik = teamList;
  context.PENYIDIK_LIST = teamList;
  context.penyidik_list = teamList;

  // ---------------------------------------------------------------------------
  // D. PEWARISAN DAFTAR BARANG BUKTI ({DAFTAR_BARANG_BUKTI} & {#BARANG_BUKTI})
  // ---------------------------------------------------------------------------
  const rawEvidenceSources = [
    ...(Array.isArray(activeCase.lampiran_barang_bukti) ? activeCase.lampiran_barang_bukti : []),
    ...(Array.isArray(activeCase.barang_bukti) ? activeCase.barang_bukti : []),
    ...(Array.isArray(activeCase.case_evidence) ? activeCase.case_evidence : []),
    ...(Array.isArray(activeCase.evidenceList) ? activeCase.evidenceList : []),
    ...(Array.isArray(activeCase.references?.barang_bukti) ? activeCase.references.barang_bukti : []),
    ...(Array.isArray(options.evidenceList) ? options.evidenceList : []),
    ...dbEvidence
  ];

  const rawEvidenceTextCtx =
    activeFormValues?.DAFTAR_BARANG_BUKTI ||
    activeFormValues?.BARANG_BUKTI ||
    (typeof activeCase.barang_bukti === 'string' ? activeCase.barang_bukti : '') ||
    (typeof activeCase.daftar_barang_bukti === 'string' ? activeCase.daftar_barang_bukti : '');

  const { list: barangBuktiArray, daftarString: daftarBarangBuktiStr } = buildNormalizedBarangBuktiList(
    rawEvidenceSources,
    rawEvidenceTextCtx
  );

  setBothCase('DAFTAR_BARANG_BUKTI', daftarBarangBuktiStr);
  context.BARANG_BUKTI = barangBuktiArray;
  context.barang_bukti = barangBuktiArray;
  context.BARANG_BUKTI_LIST = barangBuktiArray;
  context.barang_bukti_list = barangBuktiArray;

  // ---------------------------------------------------------------------------
  // E. 4 KATEGORI SUBJEK HUKUM TERPADU (PELAPOR, SAKSI, TERLAPOR, TERSANGKA)
  // ---------------------------------------------------------------------------
  const refs = activeCase.references || {};

  // 1. Pelapor / Korban
  const rawPelaporList = [
    ...(Array.isArray(activeCase.pelapor_list) ? activeCase.pelapor_list : []),
    ...(Array.isArray(refs.pelapor_list) ? refs.pelapor_list : []),
    ...(Array.isArray(activeCase.victims) ? activeCase.victims : []),
    ...(Array.isArray(refs.victims) ? refs.victims : [])
  ];
  if (activeCase.nama_pelapor || activeCase.pelapor_name) {
    rawPelaporList.push({
      nama: activeCase.nama_pelapor || activeCase.pelapor_name,
      nik: activeCase.pelapor_nik || refs.pelapor_nik || '',
      tempat_lahir: activeCase.pelapor_tempat_lahir || refs.pelapor_tempat_lahir || '',
      tanggal_lahir: activeCase.pelapor_tanggal_lahir || refs.pelapor_tanggal_lahir || '',
      ttl: activeCase.pelapor_ttl || refs.pelapor_ttl || '',
      umur: activeCase.pelapor_umur || refs.pelapor_umur || '',
      jenis_kelamin: activeCase.pelapor_jk || refs.pelapor_jk || 'Laki-laki',
      pekerjaan: activeCase.pelapor_pekerjaan || refs.pelapor_pekerjaan || '',
      agama: activeCase.pelapor_agama || refs.pelapor_agama || 'Islam',
      alamat: activeCase.pelapor_alamat || refs.pelapor_alamat || '',
      no_hp: activeCase.pelapor_kontak || refs.pelapor_kontak || ''
    });
  }

  // 2. Saksi-Saksi
  const rawSaksiList = [
    ...dbSuspects.filter(s => s && s.status === 'saksi'),
    ...(Array.isArray(activeCase.saksi_list) ? activeCase.saksi_list : []),
    ...(Array.isArray(refs.saksi_list) ? refs.saksi_list : []),
    ...(Array.isArray(activeCase.saksi) ? activeCase.saksi : []),
    ...(Array.isArray(refs.saksi) ? refs.saksi : [])
  ];

  // 3. Terlapor / Calon Tersangka (prioritas: selectedSubjects -> caseSuspects/terlapor_list -> legacy fallback bila kosong)
  const terlaporClean = resolveCaseTerlaporFallback(dbSuspects, activeCase, refs);

  // 4. Tersangka
  const rawTersangkaList = [
    ...dbSuspects.filter(s => s && (s.status === 'tersangka' || !s.status)),
    ...(Array.isArray(activeCase.tersangka_list) ? activeCase.tersangka_list : []),
    ...(Array.isArray(refs.tersangka_list) ? refs.tersangka_list : [])
  ];

  const pelaporClean = deduplicateSubjectRecords(rawPelaporList, 'Pelapor');
  const saksiClean = deduplicateSubjectRecords(rawSaksiList, 'Saksi');
  const tersangkaClean = deduplicateSubjectRecords(rawTersangkaList, 'Tersangka');

  populateSubjectPrefixVariables(context, 'PELAPOR', pelaporClean);
  populateSubjectPrefixVariables(context, 'KORBAN', pelaporClean);
  populateSubjectPrefixVariables(context, 'SAKSI', saksiClean);
  populateSubjectPrefixVariables(context, 'TERLAPOR', terlaporClean);
  populateSubjectPrefixVariables(context, 'TERSANGKA', tersangkaClean);

  // Resolusi Per-Tersangka (TAP_TSK, SPRIN_KAP, SPRIN_HAN) tanpa pernah tertukar antar tersangka maupun antar perkara
  arsipDocs = filterArchivedDocsForCase(arsipDocs, activeCase);
  const enrichedTersangkaClean = applyPerSuspectDocTags(context, tersangkaClean, arsipDocs, activeCase);
  if (enrichedTersangkaClean.length > 0) {
    context.TERSANGKA = enrichedTersangkaClean;
    context.tersangka = enrichedTersangkaClean;
    context.TERSANGKA_LIST = enrichedTersangkaClean;
    context.tersangka_list = enrichedTersangkaClean;
    context.DAFTAR_TERSANGKA = enrichedTersangkaClean;
    context.daftar_tersangka = enrichedTersangkaClean;
  }

  // Target Subjek Universal (Jika dipilih dari Pemilih Subjek di Generator Mindik)
  const rawTargetSubjects = Array.isArray(options.selectedSubjects) && options.selectedSubjects.length > 0
    ? options.selectedSubjects
    : (options.activeSubject ? [options.activeSubject] : []);
  const targetSubjects = deduplicateSubjectRecords(rawTargetSubjects, 'Subjek');
  if (targetSubjects.length > 0) {
    populateSubjectPrefixVariables(context, 'SUBJEK', targetSubjects);
  } else {
    const defaultSubjek = enrichedTersangkaClean.length > 0
      ? enrichedTersangkaClean
      : (terlaporClean.length > 0 ? terlaporClean : (saksiClean.length > 0 ? saksiClean : pelaporClean));
    populateSubjectPrefixVariables(context, 'SUBJEK', defaultSubjek);
  }

  // Resolusi Per-Subjek Nomor & Tanggal Surat Panggilan Ke-1 (Saksi & Tersangka) dari arsip perkara aktif
  const targetSaksiForSpgl1 =
    targetSubjects.find(s => s && (s._category === 'SAKSI' || s.status === 'saksi')) ||
    targetSubjects[0] ||
    (activeFormValues?.NAMA_SAKSI ? { nama: activeFormValues.NAMA_SAKSI } : null) ||
    saksiClean[0] ||
    null;
  const resolvedSpglSaksi1Ctx = resolveFirstSummonsDocForSubject(arsipDocs, 'SAKSI', targetSaksiForSpgl1, activeCase);
  if (resolvedSpglSaksi1Ctx.found && resolvedSpglSaksi1Ctx.docNo) {
    assignFirstSummonsReferenceTags(
      context,
      'SAKSI',
      resolvedSpglSaksi1Ctx.docNo,
      resolvedSpglSaksi1Ctx.formattedDocDate,
      resolvedSpglSaksi1Ctx.rawDocDate,
      Boolean(options.forFormUi)
    );
  }

  const targetTskForSpgl1 =
    targetSubjects.find(s => s && (s._category === 'TERSANGKA' || s._category === 'TERLAPOR' || s.status === 'tersangka')) ||
    targetSubjects[0] ||
    (activeFormValues?.NAMA_TERSANGKA || activeFormValues?.NAMA_TSK
      ? { nama: activeFormValues.NAMA_TERSANGKA || activeFormValues.NAMA_TSK }
      : null) ||
    enrichedTersangkaClean[0] ||
    null;
  const resolvedSpglTsk1Ctx = resolveFirstSummonsDocForSubject(arsipDocs, 'TSK', targetTskForSpgl1, activeCase);
  if (resolvedSpglTsk1Ctx.found && resolvedSpglTsk1Ctx.docNo) {
    assignFirstSummonsReferenceTags(
      context,
      'TSK',
      resolvedSpglTsk1Ctx.docNo,
      resolvedSpglTsk1Ctx.formattedDocDate,
      resolvedSpglTsk1Ctx.rawDocDate,
      Boolean(options.forFormUi)
    );
  }

  // Sinkronisasi alias tempat & nomor/tanggal surat perintah penahanan & perpanjangan (PU, PN1, PN2) pada root context
  const targetTskForDetentionCtx =
    targetSubjects.find(s => s && (s._category === 'TERSANGKA' || s._category === 'TERLAPOR' || s.status === 'tersangka')) ||
    targetSubjects[0] ||
    options.activeSuspect ||
    enrichedTersangkaClean[0] ||
    null;
  const resolvedDetentionCtx = resolveChainedDetentionDates({
    templateCode: options.template?.code || options.template?.template_code || options.templateCode || '',
    templateTitle: options.template?.title || options.template?.name || '',
    tanggalSuratIso: activeFormValues?.TANGGAL_SURAT || options.docDate || '',
    archivedDocs: arsipDocs,
    targetSuspect: targetTskForDetentionCtx
  });
  const formatDetDateCtx = (isoVal) => {
    if (!isoVal) return '';
    return options.forFormUi ? isoVal : formatTanggalIndonesia(isoVal);
  };
  const ctxTempatHan =
    activeFormValues?.TEMPAT_PENAHANAN ||
    activeFormValues?.TEMPAT_HAN ||
    resolvedDetentionCtx.archivedTempatHan ||
    targetTskForDetentionCtx?.tempat_penahanan ||
    targetTskForDetentionCtx?.TEMPAT_PENAHANAN ||
    context.TEMPAT_PENAHANAN ||
    context.TEMPAT_HAN ||
    'Rumah Tahanan Negara Polres Kolaka Timur';
  setBothCase('TEMPAT_PENAHANAN', ctxTempatHan);
  setBothCase('TEMPAT_HAN', ctxTempatHan);
  setBothCase('TEMPAT_RUTAN_HAN', ctxTempatHan);

  const ctxNoSprinHan = targetTskForDetentionCtx?.NO_SPRIN_HAN || resolvedDetentionCtx.spHanDocNo || context.NO_SPRIN_HAN || '';
  const ctxTglSprinHan = targetTskForDetentionCtx?.TGL_SPRIN_HAN || (options.forFormUi ? resolvedDetentionCtx.spHanDocDateRaw : resolvedDetentionCtx.spHanDocDateFormatted) || context.TGL_SPRIN_HAN || '';
  if (ctxNoSprinHan) setBothCase('NO_SPRIN_HAN', ctxNoSprinHan);
  if (ctxTglSprinHan) {
    setBothCase('TGL_SPRIN_HAN', ctxTglSprinHan);
    setBothCase('TANGGAL_SPRIN_HAN', ctxTglSprinHan);
  }

  const ctxNoSprinHanKn = targetTskForDetentionCtx?.NO_SPRIN_HAN_KN || resolvedDetentionCtx.puDocNo || context.NO_SPRIN_HAN_KN || '';
  const ctxTglSprinHanKn = targetTskForDetentionCtx?.TGL_SPRIN_HAN_KN || (options.forFormUi ? resolvedDetentionCtx.puDocDateRaw : resolvedDetentionCtx.puDocDateFormatted) || context.TGL_SPRIN_HAN_KN || '';
  setBothCase('NO_SPRIN_HAN_KN', ctxNoSprinHanKn);
  setBothCase('TGL_SPRIN_HAN_KN', ctxTglSprinHanKn);
  setBothCase('TANGGAL_SPRIN_HAN_KN', ctxTglSprinHanKn);
  setBothCase('NO_PANJANG_HAN_KN', ctxNoSprinHanKn);
  setBothCase('TGL_PANJANG_HAN_KN', ctxTglSprinHanKn);
  setBothCase('PANJANG_HAN_KN', targetTskForDetentionCtx?.PANJANG_HAN_KN || resolvedDetentionCtx.panjangHanKnNo || ctxNoSprinHanKn || '');

  const ctxNoSprinHanPn1 = targetTskForDetentionCtx?.NO_SPRIN_HAN_PN_1 || resolvedDetentionCtx.pn1DocNo || context.NO_SPRIN_HAN_PN_1 || '';
  const ctxTglSprinHanPn1 = targetTskForDetentionCtx?.TGL_SPRIN_HAN_PN_1 || (options.forFormUi ? resolvedDetentionCtx.pn1DocDateRaw : resolvedDetentionCtx.pn1DocDateFormatted) || context.TGL_SPRIN_HAN_PN_1 || '';
  setBothCase('NO_SPRIN_HAN_PN_1', ctxNoSprinHanPn1);
  setBothCase('NO_SPRIN_HAN_PN1', ctxNoSprinHanPn1);
  setBothCase('TGL_SPRIN_HAN_PN_1', ctxTglSprinHanPn1);
  setBothCase('TANGGAL_SPRIN_HAN_PN_1', ctxTglSprinHanPn1);
  setBothCase('TGL_SPRIN_HAN_PN1', ctxTglSprinHanPn1);
  setBothCase('NO_TAP_HAN_PN_1', targetTskForDetentionCtx?.NO_TAP_HAN_PN_1 || resolvedDetentionCtx.tapHanPn1No || ctxNoSprinHanPn1 || '');
  setBothCase('TGL_TAP_HAN_PN_1', ctxTglSprinHanPn1);
  setBothCase('TAP_HAN_PN_1', targetTskForDetentionCtx?.TAP_HAN_PN_1 || resolvedDetentionCtx.tapHanPn1No || ctxNoSprinHanPn1 || '');

  const ctxNoSprinHanPn2 = targetTskForDetentionCtx?.NO_SPRIN_HAN_PN_2 || resolvedDetentionCtx.pn2DocNo || context.NO_SPRIN_HAN_PN_2 || '';
  const ctxTglSprinHanPn2 = targetTskForDetentionCtx?.TGL_SPRIN_HAN_PN_2 || (options.forFormUi ? resolvedDetentionCtx.pn2DocDateRaw : resolvedDetentionCtx.pn2DocDateFormatted) || context.TGL_SPRIN_HAN_PN_2 || '';
  setBothCase('NO_SPRIN_HAN_PN_2', ctxNoSprinHanPn2);
  setBothCase('NO_SPRIN_HAN_PN2', ctxNoSprinHanPn2);
  setBothCase('TGL_SPRIN_HAN_PN_2', ctxTglSprinHanPn2);
  setBothCase('TANGGAL_SPRIN_HAN_PN_2', ctxTglSprinHanPn2);
  setBothCase('TGL_SPRIN_HAN_PN2', ctxTglSprinHanPn2);
  setBothCase('NO_TAP_HAN_PN_2', targetTskForDetentionCtx?.NO_TAP_HAN_PN_2 || resolvedDetentionCtx.tapHanPn2No || ctxNoSprinHanPn2 || '');
  setBothCase('TGL_TAP_HAN_PN_2', ctxTglSprinHanPn2);
  setBothCase('TAP_HAN_PN_2', targetTskForDetentionCtx?.TAP_HAN_PN_2 || resolvedDetentionCtx.tapHanPn2No || ctxNoSprinHanPn2 || '');

  const ctxTglAkhirHanPenyidik = formatDetDateCtx(resolvedDetentionCtx.akhirHanPenyidikIso) || targetTskForDetentionCtx?.TANGGAL_AKHIR_HAN_PENYIDIK || '';
  const ctxTglMulaiPu = formatDetDateCtx(resolvedDetentionCtx.mulaiHanPuIso) || targetTskForDetentionCtx?.TGL_MULAI_JANG_HAN_PU || '';
  const ctxTglAkhirPu = formatDetDateCtx(resolvedDetentionCtx.akhirHanPuIso) || targetTskForDetentionCtx?.TGL_AKHIR_HAN_PU || '';
  const ctxTglMulaiPn1 = formatDetDateCtx(resolvedDetentionCtx.mulaiHanPn1Iso) || targetTskForDetentionCtx?.TGL_MULAI_JANG_HAN_PN1 || '';
  const ctxTglAkhirPn1 = formatDetDateCtx(resolvedDetentionCtx.akhirHanPn1Iso) || targetTskForDetentionCtx?.TGL_AKHIR_HAN_PN1 || '';
  const ctxTglMulaiPn2 = formatDetDateCtx(resolvedDetentionCtx.mulaiHanPn2Iso) || targetTskForDetentionCtx?.TGL_MULAI_JANG_HAN_PN2 || '';
  const ctxTglAkhirPn2 = formatDetDateCtx(resolvedDetentionCtx.akhirHanPn2Iso) || targetTskForDetentionCtx?.TGL_AKHIR_HAN_PN2 || '';

  setBothCase('TANGGAL_AKHIR_HAN_PENYIDIK', ctxTglAkhirHanPenyidik);
  setBothCase('TGL_AKHIR_HAN_PENYIDIK', ctxTglAkhirHanPenyidik);
  setBothCase('TGL_MULAI_JANG_HAN_PU', ctxTglMulaiPu);
  setBothCase('TANGGAL_MULAI_JANG_HAN_PU', ctxTglMulaiPu);
  setBothCase('TGL_AKHIR_HAN_PU', ctxTglAkhirPu);
  setBothCase('TGL_AKHIR_JANG_HAN_PU', ctxTglAkhirPu);
  setBothCase('TANGGAL_AKHIR_HAN_PU', ctxTglAkhirPu);
  setBothCase('TGL_MULAI_JANG_HAN_PN1', ctxTglMulaiPn1);
  setBothCase('TGL_MULAI_JANG_HAN_PN_1', ctxTglMulaiPn1);
  setBothCase('TANGGAL_MULAI_JANG_HAN_PN1', ctxTglMulaiPn1);
  setBothCase('TGL_AKHIR_HAN_PN1', ctxTglAkhirPn1);
  setBothCase('TGL_AKHIR_HAN_PN_1', ctxTglAkhirPn1);
  setBothCase('TGL_AKHIR_JANG_HAN_PN1', ctxTglAkhirPn1);
  setBothCase('TANGGAL_AKHIR_HAN_PN1', ctxTglAkhirPn1);
  setBothCase('TGL_MULAI_JANG_HAN_PN2', ctxTglMulaiPn2);
  setBothCase('TGL_MULAI_JANG_HAN_PN_2', ctxTglMulaiPn2);
  setBothCase('TANGGAL_MULAI_JANG_HAN_PN2', ctxTglMulaiPn2);
  setBothCase('TGL_AKHIR_HAN_PN2', ctxTglAkhirPn2);
  setBothCase('TGL_AKHIR_HAN_PN_2', ctxTglAkhirPn2);
  setBothCase('TGL_AKHIR_JANG_HAN_PN2', ctxTglAkhirPn2);
  setBothCase('TANGGAL_AKHIR_HAN_PN2', ctxTglAkhirPn2);
  setBothCase('TEMPAT_HAN_PU', ctxTempatHan);
  setBothCase('TEMPAT_HAN_PN1', ctxTempatHan);
  setBothCase('TEMPAT_HAN_PN2', ctxTempatHan);
  setBothCase('TEMPAT_AKHIR_HAN', ctxTempatHan);

  // Rujukan otomatis SP.Kap, SP.Kap.Lepas, & Waktu BA Lepas Kap + Perpanjangan PU/PN1/PN2 + Saksi 1/2
  const sprinKapRefCtx = getDokumenRef(arsipDocs, ['SPRIN_KAP_DAN_BA', 'SPRIN_KAP', 'SP_KAP'], targetTskForDetentionCtx);
  const ctxNoSprinKap = targetTskForDetentionCtx?.NO_SPRIN_KAP || targetTskForDetentionCtx?.no_sprin_kap || sprinKapRefCtx.docNo || context.NO_SPRIN_KAP || '';
  const ctxTglSprinKap = targetTskForDetentionCtx?.TGL_SPRIN_KAP || (options.forFormUi ? sprinKapRefCtx.rawDate : sprinKapRefCtx.formattedDate) || context.TGL_SPRIN_KAP || '';
  if (ctxNoSprinKap) setBothCase('NO_SPRIN_KAP', ctxNoSprinKap);
  if (ctxTglSprinKap) {
    setBothCase('TGL_SPRIN_KAP', ctxTglSprinKap);
    setBothCase('TANGGAL_SPRIN_KAP', ctxTglSprinKap);
  }

  const sprinLepasKapRefCtx = getDokumenRef(
    arsipDocs,
    ['SPRIN_LEPAS_KAP_DAN_BA', '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA', 'SPRIN_LEPAS_KAP', 'S-6.12', 'S-6.13'],
    targetTskForDetentionCtx
  );
  const ctxNoSprinLepasKap = targetTskForDetentionCtx?.NO_SPRIN_LEPAS_KAP || targetTskForDetentionCtx?.no_sprin_lepas_kap || sprinLepasKapRefCtx.docNo || context.NO_SPRIN_LEPAS_KAP || '';
  const ctxTglSprinLepasKap = targetTskForDetentionCtx?.TGL_SPRIN_LEPAS_KAP || (options.forFormUi ? sprinLepasKapRefCtx.rawDate : sprinLepasKapRefCtx.formattedDate) || context.TGL_SPRIN_LEPAS_KAP || '';
  if (ctxNoSprinLepasKap) {
    setBothCase('NO_SPRIN_LEPAS_KAP', ctxNoSprinLepasKap);
    setBothCase('NOMOR_SPRIN_LEPAS_KAP', ctxNoSprinLepasKap);
  }
  if (ctxTglSprinLepasKap) {
    setBothCase('TGL_SPRIN_LEPAS_KAP', ctxTglSprinLepasKap);
    setBothCase('TANGGAL_SPRIN_LEPAS_KAP', ctxTglSprinLepasKap);
  }

  const lepasMetaCtx = sprinLepasKapRefCtx.metaObj || {};
  const fallbackSuratDateCtx = activeFormValues?.TANGGAL_SURAT || options.docDate || '';
  const waktuLepasCtx = buildWaktuBATags(
    lepasMetaCtx.TANGGAL_LEPAS_KAP_DATE || lepasMetaCtx.TANGGAL_LEPAS_KAP_ISO || lepasMetaCtx.TGL_LEPAS_KAP || sprinLepasKapRefCtx.rawDate || '',
    lepasMetaCtx.JAM_LEPAS_KAP_TIME || lepasMetaCtx.JAM_LEPAS_KAP || '',
    'LEPAS_KAP',
    fallbackSuratDateCtx
  );
  Object.entries(waktuLepasCtx).forEach(([wk, wv]) => {
    if (wv) setBothCase(wk, wv);
  });

  const hanPuTagsCtx = buildWaktuBATags(
    resolvedDetentionCtx.puDocDateRaw || ctxTglMulaiPu || ctxTglSprinHanKn || '',
    '09:00',
    'HAN_PU',
    fallbackSuratDateCtx
  );
  Object.entries(hanPuTagsCtx).forEach(([wk, wv]) => {
    if (wv) setBothCase(wk, wv);
  });
  const hanPn1TagsCtx = buildWaktuBATags(
    resolvedDetentionCtx.pn1DocDateRaw || ctxTglMulaiPn1 || ctxTglSprinHanPn1 || '',
    '09:00',
    'HAN_PN1',
    fallbackSuratDateCtx
  );
  Object.entries(hanPn1TagsCtx).forEach(([wk, wv]) => {
    if (wv) setBothCase(wk, wv);
  });
  const hanPn2TagsCtx = buildWaktuBATags(
    resolvedDetentionCtx.pn2DocDateRaw || ctxTglMulaiPn2 || ctxTglSprinHanPn2 || '',
    '09:00',
    'HAN_PN2',
    fallbackSuratDateCtx
  );
  Object.entries(hanPn2TagsCtx).forEach(([wk, wv]) => {
    if (wv) setBothCase(wk, wv);
  });

  // Fallback 2 Saksi BA (12 tag) dari daftar saksi perkara jika tersedia (dikecualikan pada keluarga BA Hak S-38.3)
  const isTahap8CtxForWitnessFallback = getTahap8Config(options?.templateCode || '', options?.templateTitle || '').isTahap8Doc;
  if (!isTahap8CtxForWitnessFallback) {
    [0, 1].forEach((sIdx) => {
      const num = sIdx + 1;
      const saksiItem = saksiClean[sIdx] ? normalizeSubjectRecord(saksiClean[sIdx], sIdx, 'Saksi') : null;
      if (saksiItem) {
        if (!context[`NAMA_SAKSI_${num}`]) setBothCase(`NAMA_SAKSI_${num}`, saksiItem.nama || '');
        if (!context[`TTL_SAKSI_${num}`]) setBothCase(`TTL_SAKSI_${num}`, saksiItem.ttl || '');
        if (!context[`PEKERJAAN_SAKSI_${num}`]) setBothCase(`PEKERJAAN_SAKSI_${num}`, saksiItem.pekerjaan || '');
        if (!context[`KEWARGANEGARAAN_SAKSI_${num}`]) setBothCase(`KEWARGANEGARAAN_SAKSI_${num}`, saksiItem.kewarganegaraan || '');
        if (!context[`AGAMA_SAKSI_${num}`]) setBothCase(`AGAMA_SAKSI_${num}`, saksiItem.agama || '');
        if (!context[`ALAMAT_SAKSI_${num}`]) setBothCase(`ALAMAT_SAKSI_${num}`, saksiItem.alamat || '');
      }
    });
  }

  // Rujukan Pengantar Tahap 1, Surat P-19, & Pengantar Tahap 2 via getDokumenRef
  const tahap1RefCtx = getDokumenRef(arsipDocs, ['PENGANTAR_BP_TAHAP1', 'PENGANTAR_TAHAP_1', 'PENGANTAR_TAHAP1', 'PENGANTAR_BP_TAHAP_1']);
  if (tahap1RefCtx.docNo) {
    setBothCase('NOMOR_PENGANTAR_TAHAP_1', tahap1RefCtx.docNo);
    setBothCase('NO_PENGANTAR_TAHAP_1', tahap1RefCtx.docNo);
    setBothCase('NOMOR_PENGANTAR_TAHAP1', tahap1RefCtx.docNo);
    const tglThp1Ctx = options.forFormUi ? tahap1RefCtx.rawDate : tahap1RefCtx.formattedDate;
    if (tglThp1Ctx) {
      setBothCase('TANGGAL_PENGANTAR_TAHAP_1', tglThp1Ctx);
      setBothCase('TGL_PENGANTAR_TAHAP_1', tglThp1Ctx);
      setBothCase('TANGGAL_PENGANTAR_TAHAP1', tglThp1Ctx);
    }
  }

  const tahap2RefCtx = getDokumenRef(arsipDocs, ['PENGANTAR_TAHAP2', 'PENGANTAR_TAHAP_2', 'PENGANTAR_KIRIM_TSK_BB_TAHAP_2', 'PENGANTAR_PENGIRIMAN_TSK_DAN_BB_TAHAP_2']);
  if (tahap2RefCtx.docNo) {
    setBothCase('NO_PENGANTAR_TAHAP_2', tahap2RefCtx.docNo);
    setBothCase('NOMOR_PENGANTAR_TAHAP_2', tahap2RefCtx.docNo);
    const tglThp2Ctx = options.forFormUi ? tahap2RefCtx.rawDate : tahap2RefCtx.formattedDate;
    if (tglThp2Ctx) {
      setBothCase('TANGGAL_PENGANTAR_TAHAP_2', tglThp2Ctx);
      setBothCase('TGL_PENGANTAR_TAHAP_2', tglThp2Ctx);
    }
  }

  // Rujukan & State Kelompok Penggeledahan (24 Tag Baru) pada konteks perkara
  const geledahStateCtx = extractCaseGeledahRefs(arsipDocs, activeCase);
  const sprinGeledahCtx = getDokumenRef(arsipDocs, [
    'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
    '02_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
    'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN',
    '05_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN'
  ]);
  const izinGeledahCtx = getDokumenRef(arsipDocs, [
    'SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN',
    '04_SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN',
    'S-15.5'
  ]);
  const formatGeledahDateCtx = (val) => {
    if (!val) return '';
    return options.forFormUi ? (toIsoDateString(val) || val) : formatTanggalIndonesia(val);
  };
  const ctxNoSprinGeledah = sprinGeledahCtx.docNo || geledahStateCtx.NO_SPRIN_GELEDAH || '';
  const ctxTglSprinGeledah = formatGeledahDateCtx(sprinGeledahCtx.rawDate || sprinGeledahCtx.formattedDate || geledahStateCtx.TGL_SPRIN_GELEDAH || '');
  const ctxRawTglBaGeledah = geledahStateCtx.TANGGAL_GELEDAH_DATE || sprinGeledahCtx.metaObj?.TANGGAL_GELEDAH_DATE || sprinGeledahCtx.rawDate || geledahStateCtx.TGL_BA_GELEDAH || '';
  const ctxTglBaGeledah = formatGeledahDateCtx(ctxRawTglBaGeledah);
  const ctxNoSuratIzinGeledah = izinGeledahCtx.docNo || geledahStateCtx.NO_SURAT_IZIN_GELEDAH || '';
  const ctxTglSuratIzinGeledah = formatGeledahDateCtx(izinGeledahCtx.rawDate || izinGeledahCtx.formattedDate || geledahStateCtx.TGL_SURAT_IZIN_GELEDAH || '');

  setBothCase('NO_SPRIN_GELEDAH', ctxNoSprinGeledah);
  setBothCase('TGL_SPRIN_GELEDAH', ctxTglSprinGeledah);
  setBothCase('TGL_BA_GELEDAH', ctxTglBaGeledah);
  setBothCase('NO_SURAT_IZIN_GELEDAH', ctxNoSuratIzinGeledah);
  setBothCase('TGL_SURAT_IZIN_GELEDAH', ctxTglSuratIzinGeledah);
  setBothCase('NO_TAP_IZIN_GELEDAH', geledahStateCtx.NO_TAP_IZIN_GELEDAH || '');
  setBothCase('TGL_TAP_IZIN_GELEDAH', formatGeledahDateCtx(geledahStateCtx.TGL_TAP_IZIN_GELEDAH || ''));
  setBothCase('LOKASI_GELEDAH', geledahStateCtx.LOKASI_GELEDAH || '');
  setBothCase('URAIAN_HASIL_GELEDAH', geledahStateCtx.URAIAN_HASIL_GELEDAH || '');

  [
    'NAMA_PENGHUNI_GELEDAH', 'NIK_PENGHUNI_GELEDAH', 'TTL_PENGHUNI_GELEDAH',
    'PEKERJAAN_PENGHUNI_GELEDAH', 'KEWARGANEGARAAN_PENGHUNI_GELEDAH',
    'AGAMA_PENGHUNI_GELEDAH', 'ALAMAT_PENGHUNI_GELEDAH',
    'JABATAN_SAKSI_1', 'JABATAN_SAKSI_2'
  ].forEach((gk) => {
    if (geledahStateCtx[gk]) setBothCase(gk, geledahStateCtx[gk]);
  });
  [
    'NAMA_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1',
    'NAMA_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2'
  ].forEach((sk) => {
    if (geledahStateCtx[sk] && !context[sk]) setBothCase(sk, geledahStateCtx[sk]);
  });

  const waktuGeledahCtx = buildWaktuBATags(
    ctxRawTglBaGeledah,
    geledahStateCtx.JAM_GELEDAH_TIME || geledahStateCtx.JAM_GELEDAH || '',
    'GELEDAH',
    fallbackSuratDateCtx
  );
  Object.entries(waktuGeledahCtx).forEach(([wk, wv]) => {
    if (wv) setBothCase(wk, wv);
  });

  // Rujukan & State Kelompok Penangguhan & Pengalihan Jenis Penahanan (52 Tag Baru)
  const targetSubjPenangguhanCtx =
    (Array.isArray(targetSubjects) && targetSubjects[0]) ||
    options?.activeSuspect ||
    (Array.isArray(enrichedTersangkaClean) && enrichedTersangkaClean[0]) ||
    null;
  const penangguhanAlihCtxMap = resolvePenangguhanAlihTagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    targetSuspect: targetSubjPenangguhanCtx,
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(penangguhanAlihCtxMap).forEach(([pk, pv]) => {
    setBothCase(pk, pv);
  });

  // Rujukan & State Kelompok Rawat Inap, Pembantaran, Penahanan Lanjutan & Melarikan Diri (49 Tag Baru)
  const pembantaranLanjutanCtxMap = resolvePembantaranLanjutanTagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    targetSuspect: targetSubjPenangguhanCtx,
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(pembantaranLanjutanCtxMap).forEach(([pk, pv]) => {
    setBothCase(pk, pv);
  });

  // Sinkronisasi 3 tag shared Sisa Masa Tahanan apabila baru tersimpan pada state Tahap 4 (20/21)
  const pemLanjSavedCtx = extractCasePembantaranLanjutanRefs(arsipDocs, activeCase, targetSubjPenangguhanCtx);
  const sharedLanjMulaiCtx = context.TGL_MULAI_HAN_LANJUTAN || (pemLanjSavedCtx.TGL_MULAI_HAN_LANJUTAN ? (options?.forFormUi ? (toIsoDateString(pemLanjSavedCtx.TGL_MULAI_HAN_LANJUTAN) || pemLanjSavedCtx.TGL_MULAI_HAN_LANJUTAN) : formatTanggalIndonesia(pemLanjSavedCtx.TGL_MULAI_HAN_LANJUTAN)) : '');
  const sharedLanjAkhirCtx = context.TGL_AKHIR_HAN_LANJUTAN || (pemLanjSavedCtx.TGL_AKHIR_HAN_LANJUTAN ? (options?.forFormUi ? (toIsoDateString(pemLanjSavedCtx.TGL_AKHIR_HAN_LANJUTAN) || pemLanjSavedCtx.TGL_AKHIR_HAN_LANJUTAN) : formatTanggalIndonesia(pemLanjSavedCtx.TGL_AKHIR_HAN_LANJUTAN)) : '');
  const sharedSisaHariCtx = context.SISA_HARI_HAN || pemLanjSavedCtx.SISA_HARI_HAN || hitungLamaHariInklusif(pemLanjSavedCtx.TGL_MULAI_HAN_LANJUTAN, pemLanjSavedCtx.TGL_AKHIR_HAN_LANJUTAN);
  if (sharedLanjMulaiCtx && !context.TGL_MULAI_HAN_LANJUTAN) setBothCase('TGL_MULAI_HAN_LANJUTAN', sharedLanjMulaiCtx);
  if (sharedLanjAkhirCtx && !context.TGL_AKHIR_HAN_LANJUTAN) setBothCase('TGL_AKHIR_HAN_LANJUTAN', sharedLanjAkhirCtx);
  if (sharedSisaHariCtx && !context.SISA_HARI_HAN) setBothCase('SISA_HARI_HAN', sharedSisaHariCtx);

  // Rujukan & State Kelompok Penghentian Penyidikan & Keadilan Restoratif (Tahap 5 — 8 Tag Baru + SP3/Prapid)
  const penghentianRjCtxMap = resolvePenghentianRjTagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    fallbackRawGelarPerkara: context.TANGGAL_GELAR_PERKARA || context.TGL_GELAR_PERKARA || '',
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(penghentianRjCtxMap).forEach(([pk, pv]) => {
    // Jangan timpa default JENIS_KELAMIN_PELAPOR dari populateSubjectPrefixVariables bila pelapor_jk kosong saat bukan mode UI/RJ
    if (pk === 'JENIS_KELAMIN_PELAPOR' && !pv && context.JENIS_KELAMIN_PELAPOR && !options?.forFormUi) {
      return;
    }
    setBothCase(pk, pv);
  });

  // Rujukan & Identitas 11-Butir Kelompok Tahap 6 (44 tag 11-butir + 36 waktu BA + 41 spesifik + 2 NIK saksi)
  const primarySaksiCtx = (
    Array.isArray(targetSubjects) &&
    targetSubjects[0] &&
    (targetSubjects[0]._category === 'SAKSI' || targetSubjects[0].status === 'saksi')
  )
    ? normalizeSubjectRecord(enrichSubjectWithPool(targetSubjects[0], saksiClean), 0, 'Saksi')
    : null;
  const tahap6CtxMap = resolveTahap6TagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    targetSuspect: targetSubjPenangguhanCtx,
    allSubjects: {
      korban: pelaporClean,
      pelapor: pelaporClean,
      saksi: saksiClean
    },
    primarySaksiObj: primarySaksiCtx,
    tahap6Cfg: getTahap6Config(options?.templateCode || '', options?.templateTitle || ''),
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(tahap6CtxMap).forEach(([pk, pv]) => {
    const isSaksiSyn = ['NAMA_SAKSI', 'PEKERJAAN_SAKSI', 'ALAMAT_SAKSI', 'TTL_SAKSI', 'NIK_SAKSI'].includes(pk);
    if (isSaksiSyn && !pv && context[pk] && !options?.forFormUi) {
      return;
    }
    if (pv !== undefined && (pv !== '' || !(pk in context))) {
      setBothCase(pk, pv);
    }
  });

  // Rujukan, Spesifikasi DPO/DPB, Klarifikasi & SP2HP Kelompok Tahap 7 (88 Tag Baru)
  const tahap7CtxMap = resolveTahap7TagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    targetSuspect: targetSubjPenangguhanCtx,
    tahap7Cfg: getTahap7Config(options?.templateCode || '', options?.templateTitle || ''),
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(tahap7CtxMap).forEach(([pk, pv]) => {
    if (pv !== undefined && (pv !== '' || !(pk in context))) {
      setBothCase(pk, pv);
    }
  });

  // Berita Acara Pemenuhan & Pemulihan Hak Kelompok Tahap 8 (10 Tag Baru)
  const tahap8CtxCfg = getTahap8Config(options?.templateCode || '', options?.templateTitle || '');
  const tahap8CtxMap = resolveTahap8TagValues({
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeCase,
    targetSuspect: targetSubjPenangguhanCtx,
    tahap8Cfg: tahap8CtxCfg,
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(tahap8CtxMap).forEach(([pk, pv]) => {
    const forcePulihRefScope =
      tahap8CtxCfg.perSuspect && (pk === 'NO_SPRIN_PULIH_HAK' || pk === 'TGL_SPRIN_PULIH_HAK');
    if (pv !== undefined && (forcePulihRefScope || pv !== '' || !(pk in context))) {
      setBothCase(pk, pv);
    }
  });

  // 5 Varian SPDP Baru (Korporasi, Tanpa Tersangka, P-20, Lanjutan Tsk & Korporasi)
  const spdpVarianCtxCfg = getSpdpVarianConfig(options?.templateCode || '', options?.templateTitle || '');
  const spdpVarianCtxMap = resolveSpdpVarianTagValues({
    templateCode: options?.templateCode || '',
    templateTitle: options?.templateTitle || '',
    activeCase,
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(spdpVarianCtxMap).forEach(([pk, pv]) => {
    const forceFollowUpSpdpKey =
      (spdpVarianCtxCfg.isP20 || spdpVarianCtxCfg.isLanjutan) &&
      (pk === 'NO_SPDP' || pk === 'TGL_SPDP' || pk === 'HARI_SPDP_LAMA');
    if (pv !== undefined && (forceFollowUpSpdpKey || pv !== '' || !(pk in context))) {
      setBothCase(pk, pv);
    }
  });
  if (spdpVarianCtxCfg.isLanjutan && spdpVarianCtxMap.TGL_SPRIN_SIDIK_LANJUTAN) {
    assignDecomposedDateTags(context, spdpVarianCtxMap.TGL_SPRIN_SIDIK_LANJUTAN, ['SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK']);
  }

  // Paket 12 Dokumen RJ & SP3 Terverifikasi + Identitas 10-Butir Pelapor/Korban
  const rjSp3CtxCfg = getRjSp3BatchConfig(options?.templateCode || '', options?.templateTitle || '');
  const rjSp3CtxMap = resolveRjSp3BatchTagValues({
    templateCode: options?.templateCode || '',
    templateTitle: options?.templateTitle || '',
    activeCase,
    cleanInput: activeFormValues || {},
    archivedDocs: arsipDocs,
    activeRawDate: fallbackSuratDateCtx,
    forFormUi: Boolean(options?.forFormUi)
  });
  Object.entries(rjSp3CtxMap).forEach(([pk, pv]) => {
    if (pk === 'JENIS_KELAMIN_PELAPOR' && !rjSp3CtxCfg.isRjSp3Doc && !extractPelaporProfileFromCase(activeCase).jenis_kelamin && context.JENIS_KELAMIN_PELAPOR) {
      return;
    }
    if (pv !== undefined && (rjSp3CtxCfg.isRjSp3Doc || pv !== '' || !(pk in context))) {
      setBothCase(pk, pv);
    }
  });

  // Modul Penyitaan Terpadu S-17 (S-17.1 STP, S-17.2 BA Penyitaan, S-17.3 Persetujuan KPN)
  const penyitaanS17CtxCfg = getPenyitaanS17Config(options?.templateCode || '', options?.templateTitle || '');
  if (penyitaanS17CtxCfg.isPenyitaanS17Doc) {
    const penyitaanS17CtxMap = resolvePenyitaanS17TagValues({
      templateCode: options?.templateCode || '',
      templateTitle: options?.templateTitle || '',
      activeCase,
      cleanInput: activeFormValues || {},
      archivedDocs: arsipDocs,
      activeRawDate: fallbackSuratDateCtx,
      forFormUi: Boolean(options?.forFormUi)
    });
    Object.entries(penyitaanS17CtxMap).forEach(([pk, pv]) => {
      if (Array.isArray(pv)) {
        context[pk] = pv;
        context[pk.toLowerCase()] = pv;
      } else if (pv !== undefined) {
        setBothCase(pk, pv);
      }
    });
  }

  // NAMA_TERSANGKA_DKK universal & penanda boolean tunggal vs jamak (IS_SINGLE_TSK, IS_MULTI_TSK, IS_SINGLE_TERLAPOR, IS_MULTI_TERLAPOR)
  const activeSuspectListForDkkCtx = enrichedTersangkaClean.length > 0 ? enrichedTersangkaClean : (targetSubjects.length > 0 ? targetSubjects : terlaporClean);
  const firstSuspectNameCtx = String(activeSuspectListForDkkCtx[0]?.NAMA || activeSuspectListForDkkCtx[0]?.nama || context.NAMA_TERSANGKA || '').replace(/\s+dkk\.?$/i, '').trim();
  const namaTskDkkCtx = (activeSuspectListForDkkCtx.length > 1 && firstSuspectNameCtx) ? `${firstSuspectNameCtx} Dkk` : firstSuspectNameCtx;
  setBothCase('NAMA_TERSANGKA_DKK', namaTskDkkCtx);
  setBothCase('NAMA_TERSANGKA_PERIHAL', namaTskDkkCtx);

  const selectedTskCtx = targetSubjects.filter(s => s && (s._category === 'TERSANGKA' || s.status === 'tersangka'));
  const selectedTerlaporCtx = targetSubjects.filter(s => s && (s._category === 'TERLAPOR' || s.status === 'terlapor'));
  const jumlahTskCtx = (selectedTskCtx.length > 0 ? selectedTskCtx : enrichedTersangkaClean).length;
  const jumlahTerlaporCtx = (selectedTerlaporCtx.length > 0 ? selectedTerlaporCtx : (targetSubjects.length > 0 ? targetSubjects : terlaporClean)).length;
  context.IS_SINGLE_TSK = jumlahTskCtx === 1;
  context.is_single_tsk = jumlahTskCtx === 1;
  context.IS_MULTI_TSK = jumlahTskCtx > 1;
  context.is_multi_tsk = jumlahTskCtx > 1;
  context.IS_SINGLE_TERLAPOR = jumlahTerlaporCtx === 1;
  context.is_single_terlapor = jumlahTerlaporCtx === 1;
  context.IS_MULTI_TERLAPOR = jumlahTerlaporCtx > 1;
  context.is_multi_terlapor = jumlahTerlaporCtx > 1;
  setBothCase('JUMLAH_TERSANGKA_TERBILANG', formatAngkaTerbilang(jumlahTskCtx || 1));
  setBothCase('JUMLAH_TERLAPOR_TERBILANG', formatAngkaTerbilang(jumlahTerlaporCtx || 1));

  // Auto-Fill Rujukan Surat Pengantar Kembali P-19 & Nomor P-21 dari arsip perkara aktif
  const resolvedP19Ctx = resolvePengantarKembaliP19FromArchive(arsipDocs, activeCase);
  const p19MetaCtx = resolvedP19Ctx?.metaObj || {};
  const suratP19RefCtx = getDokumenRef(arsipDocs, ['SURAT_P19', 'P19_KN', 'P19']);
  const ctxSuratP19 =
    p19MetaCtx.SURAT_P19 ||
    p19MetaCtx.NO_SURAT_P19 ||
    p19MetaCtx.NOMOR_SURAT_P19 ||
    p19MetaCtx.NO_P19_KN ||
    suratP19RefCtx.docNo ||
    activeCase?.surat_p19 ||
    activeCase?.references?.surat_p19 ||
    '';
  if (ctxSuratP19) {
    setBothCase('SURAT_P19', ctxSuratP19);
    setBothCase('NO_SURAT_P19', ctxSuratP19);
    setBothCase('NOMOR_SURAT_P19', ctxSuratP19);
    setBothCase('NO_P19_KN', ctxSuratP19);
  }
  if (resolvedP19Ctx.found && resolvedP19Ctx.docNo) {
    const p19DateVal = options.forFormUi ? resolvedP19Ctx.rawDocDate : resolvedP19Ctx.formattedDocDate;
    [
      'NOMOR_PENGANTAR_KEMBALI_P19',
      'NO_PENGANTAR_KEMBALI_P19',
      'NOMOR_PENGANTAR_TAHAP_1_P19',
      'NO_PENGANTAR_TAHAP_1_P19',
      'NOMOR_PENGANTAR_BP_KEMBALI_P19',
      'NO_PENGANTAR_BP_KEMBALI_P19',
      'NOMOR_PENGANTAR_P19',
      'NO_PENGANTAR_P19'
    ].forEach((k) => setBothCase(k, resolvedP19Ctx.docNo));
    if (p19DateVal) {
      [
        'TANGGAL_PENGANTAR_KEMBALI_P19',
        'TGL_PENGANTAR_KEMBALI_P19',
        'TANGGAL_PENGANTAR_TAHAP_1_P19',
        'TGL_PENGANTAR_TAHAP_1_P19',
        'TANGGAL_PENGANTAR_BP_KEMBALI_P19',
        'TGL_PENGANTAR_BP_KEMBALI_P19',
        'TANGGAL_PENGANTAR_P19',
        'TGL_PENGANTAR_P19'
      ].forEach((k) => setBothCase(k, p19DateVal));
    }
  }

  const resolvedP21Ctx = resolveP21FromArchive(arsipDocs, activeCase, activeFormValues);
  if (resolvedP21Ctx.docNo) {
    setBothCase('NO_P21_KN', resolvedP21Ctx.docNo);
    setBothCase('NOMOR_P21_KN', resolvedP21Ctx.docNo);
    setBothCase('SURAT_P21', resolvedP21Ctx.docNo);
    setBothCase('NO_SURAT_P21', resolvedP21Ctx.docNo);
    setBothCase('NOMOR_SURAT_P21', resolvedP21Ctx.docNo);
  }
  if (resolvedP21Ctx.rawDocDate || resolvedP21Ctx.formattedDocDate) {
    const p21DateVal = options.forFormUi ? resolvedP21Ctx.rawDocDate : resolvedP21Ctx.formattedDocDate;
    setBothCase('TGL_P21_KN', p21DateVal);
    setBothCase('TANGGAL_P21_KN', p21DateVal);
    setBothCase('TGL_SURAT_P21', p21DateVal);
    setBothCase('TANGGAL_SURAT_P21', p21DateVal);
  }

  // ---------------------------------------------------------------------------
  // F. PRIORITAS INPUT MANUAL (activeFormValues SELALU MENANG ATAS DEFAULT ARSIP)
  //    Menggunakan mergeChainedWithForm agar string kosong ("") tidak menimpa rantai arsip
  // ---------------------------------------------------------------------------
  // Pastikan context rantai murni TIDAK PERNAH membawa key generik surat aktif
  // (baik nomor maupun tanggal surat aktif) agar tidak membocorkan tanggal hari ini atau arsip lama.
  [
    'NOMOR_SURAT', 'nomor_surat',
    'NO_SURAT', 'no_surat',
    'DOC_NO', 'doc_no',
    'NOMOR_SURAT_HEADER', 'nomor_surat_header',
    'TANGGAL_SURAT', 'tanggal_surat',
    'TANGGAL_SURAT_HEADER', 'tanggal_surat_header',
    'DOC_DATE', 'doc_date',
    'TGL_SURAT', 'tgl_surat',
    'TANGGAL_NASKAH', 'tanggal_naskah',
    'TANGGAL_DOKUMEN', 'tanggal_dokumen',
    'HARI_SURAT', 'hari_surat',
    'TANGGAL_SURAT_HARI', 'tanggal_surat_hari',
    'TGL_SURAT_HARI', 'tgl_surat_hari',
    'TANGGAL_ANGKA_SURAT', 'tanggal_angka_surat',
    'TGL_ANGKA_SURAT', 'tgl_angka_surat',
    'BULAN_SURAT', 'bulan_surat',
    'BULAN_SURAT_UPPER', 'bulan_surat_upper',
    'TANGGAL_SURAT_BULAN', 'tanggal_surat_bulan',
    'TANGGAL_SURAT_BULAN_UPPER', 'tanggal_surat_bulan_upper',
    'TGL_SURAT_BULAN', 'tgl_surat_bulan',
    'TAHUN_SURAT', 'tahun_surat',
    'TANGGAL_SURAT_TAHUN', 'tanggal_surat_tahun',
    'TGL_SURAT_TAHUN', 'tgl_surat_tahun'
  ].forEach((gKey) => {
    delete context[gKey];
  });

  const mergedContext = mergeChainedWithForm(context, activeFormValues, {
    formatDatesForDocx: !options.forFormUi
  });

  // Pastikan rujukan Panggilan Ke-1 dari arsip selalu menimpa nilai kosong / placeholder '......' yang mungkin tersisa di formValues
  if (resolvedSpglSaksi1Ctx.found && resolvedSpglSaksi1Ctx.docNo) {
    assignFirstSummonsReferenceTags(
      mergedContext,
      'SAKSI',
      resolvedSpglSaksi1Ctx.docNo,
      resolvedSpglSaksi1Ctx.formattedDocDate,
      resolvedSpglSaksi1Ctx.rawDocDate,
      Boolean(options.forFormUi)
    );
  }
  if (resolvedSpglTsk1Ctx.found && resolvedSpglTsk1Ctx.docNo) {
    assignFirstSummonsReferenceTags(
      mergedContext,
      'TSK',
      resolvedSpglTsk1Ctx.docNo,
      resolvedSpglTsk1Ctx.formattedDocDate,
      resolvedSpglTsk1Ctx.rawDocDate,
      Boolean(options.forFormUi)
    );
  }

  // Pastikan rujukan Pengantar Kembali P-19 dari arsip selalu menimpa nilai kosong / placeholder '......' di formValues
  if (resolvedP19Ctx.found && resolvedP19Ctx.docNo) {
    const p19DateMerged = options.forFormUi ? resolvedP19Ctx.rawDocDate : resolvedP19Ctx.formattedDocDate;
    [
      'NOMOR_PENGANTAR_KEMBALI_P19',
      'NO_PENGANTAR_KEMBALI_P19',
      'NOMOR_PENGANTAR_TAHAP_1_P19',
      'NO_PENGANTAR_TAHAP_1_P19',
      'NOMOR_PENGANTAR_BP_KEMBALI_P19',
      'NO_PENGANTAR_BP_KEMBALI_P19',
      'NOMOR_PENGANTAR_P19',
      'NO_PENGANTAR_P19'
    ].forEach((k) => {
      if (!isValidOfficialDocNumber(mergedContext[k])) {
        mergedContext[k] = resolvedP19Ctx.docNo;
        mergedContext[k.toLowerCase()] = resolvedP19Ctx.docNo;
      }
    });
    if (p19DateMerged) {
      [
        'TANGGAL_PENGANTAR_KEMBALI_P19',
        'TGL_PENGANTAR_KEMBALI_P19',
        'TANGGAL_PENGANTAR_TAHAP_1_P19',
        'TGL_PENGANTAR_TAHAP_1_P19',
        'TANGGAL_PENGANTAR_BP_KEMBALI_P19',
        'TGL_PENGANTAR_BP_KEMBALI_P19',
        'TANGGAL_PENGANTAR_P19',
        'TGL_PENGANTAR_P19'
      ].forEach((k) => {
        if (!mergedContext[k] || /^(\.{2,}|\u2026+|-)$/.test(String(mergedContext[k]).trim())) {
          mergedContext[k] = p19DateMerged;
          mergedContext[k.toLowerCase()] = p19DateMerged;
        }
      });
    }
  }

  // Otomatisasi Masa Berlaku 1x24 Jam (H+1 dari TANGGAL_SURAT) untuk SPRIN_KAP / SPRIN_KAP_DAN_BA
  const rawOptionTplCode = (
    options.template?.code ||
    options.template?.template_code ||
    options.templateCode ||
    activeFormValues?.TEMPLATE_CODE ||
    activeFormValues?.template_code ||
    ''
  ).toUpperCase().trim();
  const canonicalOptionTplCode = toCanonicalMindikCode(
    rawOptionTplCode,
    options.template?.title || options.template?.name || ''
  );
  const isSprinKapOption =
    canonicalOptionTplCode === 'SPRIN_KAP' ||
    canonicalOptionTplCode === 'SPRIN_KAP_DAN_BA' ||
    rawOptionTplCode === 'SPRIN_KAP' ||
    rawOptionTplCode === 'SPRIN_KAP_DAN_BA';
  const rawActiveDateForKap = activeFormValues?.TANGGAL_SURAT || activeFormValues?.DOC_DATE || activeFormValues?.TGL_SURAT || options.docDate || '';
  if (rawActiveDateForKap) {
    assignDecomposedDateTags(mergedContext, rawActiveDateForKap, ['SURAT', 'DOC']);
  }
  const ALL_MASA_BERLAKU_ALIAS_KEYS = [
    'MASA_BERLAKU',
    'MASA_BERLAKU_SURAT',
    'MASA_BERLAKU_SPRIN',
    'MASA_BERLAKU_SIDIK',
    'MASA_BERLAKU_SITA',
    'MASA_BERLAKU_KAP',
    'SPRIN_MASA_BERLAKU',
    'SPRIN_MASA_BERLAKU_KAP',
    'TANGGAL_BERLAKU',
    'TGL_BERLAKU',
    'TANGGAL_MASA_BERLAKU',
    'TGL_MASA_BERLAKU',
    'BERLAKU_SAMPAI',
    'BERLAKU_SD',
    'DOC_VALIDITY'
  ];
  if (isSprinKapOption && rawActiveDateForKap) {
    const masaBerlakuIsoCtx = addDaysToIsoDate(rawActiveDateForKap, 1);
    const masaBerlakuValCtx = options.forFormUi ? masaBerlakuIsoCtx : formatTanggalIndonesia(masaBerlakuIsoCtx);
    if (masaBerlakuValCtx) {
      ALL_MASA_BERLAKU_ALIAS_KEYS.forEach((mk) => {
        mergedContext[mk] = masaBerlakuValCtx;
        mergedContext[mk.toLowerCase()] = masaBerlakuValCtx;
      });
    }
  } else {
    const explicitMasaBerlakuCtx =
      activeFormValues?.MASA_BERLAKU ||
      activeFormValues?.masa_berlaku ||
      activeFormValues?.TANGGAL_BERLAKU ||
      activeFormValues?.BERLAKU_SAMPAI ||
      activeFormValues?.MASA_BERLAKU_SPRIN ||
      activeFormValues?.MASA_BERLAKU_SURAT ||
      activeFormValues?.MASA_BERLAKU_SITA ||
      activeFormValues?.SPRIN_MASA_BERLAKU ||
      '';
    if (explicitMasaBerlakuCtx) {
      const masaValCtx = options.forFormUi
        ? (toIsoDateString(explicitMasaBerlakuCtx) || explicitMasaBerlakuCtx)
        : formatTanggalIndonesia(explicitMasaBerlakuCtx);
      ALL_MASA_BERLAKU_ALIAS_KEYS.forEach((mk) => {
        mergedContext[mk] = masaValCtx;
        mergedContext[mk.toLowerCase()] = masaValCtx;
      });
    }
  }

  // Debug log wajib untuk verifikasi di Console browser
  const resolvedKeys = Object.keys(mergedContext).filter((k) => {
    const u = k.toUpperCase();
    return (
      u.startsWith('NOMOR_') ||
      u.startsWith('NO_') ||
      u.startsWith('TANGGAL_') ||
      u.startsWith('TGL_') ||
      u.startsWith('DASAR_') ||
      u.endsWith('_NOMOR') ||
      u.endsWith('_NO') ||
      u.endsWith('_TANGGAL') ||
      u.endsWith('_TGL')
    ) && mergedContext[k] !== '' && mergedContext[k] !== '-';
  });
  console.log('[CHAINED-MINDIK-DEBUG]', {
    caseId,
    foundArchivesCount: arsipDocs.length,
    resolvedKeys
  });

  // Lampirkan metadata non-enumerable untuk inspeksi UI bila diperlukan
  Object.defineProperty(mergedContext, '_meta', {
    value: {
      activeCase,
      arsipDocs,
      daftarDasarSurat,
      teamList,
      barangBuktiArray,
      subjects: {
        pelapor: pelaporClean.map((s, i) => normalizeSubjectRecord(s, i, 'Pelapor')),
        saksi: saksiClean.map((s, i) => normalizeSubjectRecord(s, i, 'Saksi')),
        terlapor: terlaporClean.map((s, i) => normalizeSubjectRecord(s, i, 'Terlapor')),
        tersangka: enrichedTersangkaClean.map((s, i) => normalizeSubjectRecord(s, i, 'Tersangka'))
      }
    },
    enumerable: false
  });

  return mergedContext;
}

/**
 * Alias resmi resolveChainedMindikContext untuk buildUniversalCaseContext
 */
export const resolveChainedMindikContext = buildUniversalCaseContext;

async function syncDataFromArchive(currentCase, _suspectsList, formValues = {}) {
  if (!currentCase || !currentCase.id) return;
  try {
    const safeCaseIdStr = String(currentCase.id).trim();
    const { data: arsip } = await supabase
      .from('documents')
      .select('*')
      .eq('case_id', safeCaseIdStr)
      .order('created_at', { ascending: true });
    const scopedArsip = filterArchivedDocsForCase(arsip || [], currentCase);
    if (scopedArsip.length === 0) return;

    // 1. INJEKSI PAKSA SPRIN SIDIK (tanpa mutasi in-place pada currentCase/suspectsList agar renderKey preview stabil)
    const sprinSidik = scopedArsip.find(d =>
      normalizeTemplateCode(d.template_code || d.code, d.doc_title || d.title) === 'SPRIN_SIDIK'
    );
    if (sprinSidik) {
      const { docNo: no, rawDocDate: tgl, formattedDocDate: tglFormatted } = extractArchivedDocNumberAndDate(sprinSidik);
      if (no) {
        formValues.NO_SPRIN_SIDIK = (formValues.NO_SPRIN_SIDIK && String(formValues.NO_SPRIN_SIDIK).trim()) || no;
        formValues.NOMOR_SPRIN_SIDIK = (formValues.NOMOR_SPRIN_SIDIK && String(formValues.NOMOR_SPRIN_SIDIK).trim()) || no;
        formValues.NO_SP_SIDIK = (formValues.NO_SP_SIDIK && String(formValues.NO_SP_SIDIK).trim()) || no;
        formValues.NOMOR_SP_SIDIK = (formValues.NOMOR_SP_SIDIK && String(formValues.NOMOR_SP_SIDIK).trim()) || no;
      }
      if (tgl || tglFormatted) {
        formValues.TGL_SPRIN_SIDIK = (formValues.TGL_SPRIN_SIDIK && String(formValues.TGL_SPRIN_SIDIK).trim()) || tglFormatted || tgl;
        formValues.TANGGAL_SPRIN_SIDIK = (formValues.TANGGAL_SPRIN_SIDIK && String(formValues.TANGGAL_SPRIN_SIDIK).trim()) || tglFormatted || tgl;
        formValues.TGL_SP_SIDIK = (formValues.TGL_SP_SIDIK && String(formValues.TGL_SP_SIDIK).trim()) || tglFormatted || tgl;
        formValues.TANGGAL_SP_SIDIK = (formValues.TANGGAL_SP_SIDIK && String(formValues.TANGGAL_SP_SIDIK).trim()) || tglFormatted || tgl;
      }
    }

    // 2. INJEKSI PAKSA SPRIN GAS SIDIK
    const gasSidik = scopedArsip.find(d =>
      normalizeTemplateCode(d.template_code || d.code, d.doc_title || d.title) === 'SPGAS_SIDIK'
    );
    if (gasSidik) {
      const { docNo: no, rawDocDate: tgl, formattedDocDate: tglFormatted } = extractArchivedDocNumberAndDate(gasSidik);
      if (no) {
        formValues.NO_SPRIN_GAS_SIDIK = (formValues.NO_SPRIN_GAS_SIDIK && String(formValues.NO_SPRIN_GAS_SIDIK).trim()) || no;
        formValues.NOMOR_SPGAS_SIDIK = (formValues.NOMOR_SPGAS_SIDIK && String(formValues.NOMOR_SPGAS_SIDIK).trim()) || no;
        formValues.NO_SPGAS_SIDIK = (formValues.NO_SPGAS_SIDIK && String(formValues.NO_SPGAS_SIDIK).trim()) || no;
      }
      if (tgl || tglFormatted) {
        formValues.TGL_SPRIN_GAS_SIDIK = (formValues.TGL_SPRIN_GAS_SIDIK && String(formValues.TGL_SPRIN_GAS_SIDIK).trim()) || tglFormatted || tgl;
        formValues.TANGGAL_SPGAS_SIDIK = (formValues.TANGGAL_SPGAS_SIDIK && String(formValues.TANGGAL_SPGAS_SIDIK).trim()) || tglFormatted || tgl;
      }
    }
  } catch (e) {
    console.error('Universal Tracker Error:', e);
  }
}

// In-memory cache biner template untuk download instan (0 ms)
const templateArrayBufferCache = new Map();


  // Alias kompatibilitas
  const templateBufferCache = templateArrayBufferCache;

  /**
   * Clear in-memory template buffer cache if templates are modified in Template Studio
   */
  export function clearTemplateBufferCache() {
    templateArrayBufferCache.clear();
  }

  /**
   * Fetch physical .docx file from Supabase Storage.
   * Supports memory cache (templateArrayBufferCache), 'templates' and 'docx-templates' buckets, as well as subfolders.
   */
  export async function fetchDocxArrayBuffer(filePath) {
    if (!filePath) {
      throw new Error('Path template file di Supabase Storage tidak valid.');
    }

    const key = String(filePath).trim();

    // 1. Check in-memory cache first (Instant 0 ms response tanpa request jaringan)
    if (templateArrayBufferCache.has(key)) {
      return templateArrayBufferCache.get(key).slice(0);
    }

    // If filePath is a direct HTTP/HTTPS URL
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      try {
        const res = await fetch(filePath);
        if (res.ok) {
          const ab = await res.arrayBuffer();
          templateArrayBufferCache.set(key, ab);
          return ab.slice(0);
        }
      } catch (e) {
        console.warn('Fetch from direct URL failed, continuing with storage paths:', e);
      }
    }

    // Buckets to try in order of priority
    const bucketsToTry = ['templates', 'docx-templates'];

    // Clean path candidates
    const cleanPath = filePath.replace(/^\/+/, '');
    const pathWithoutTemplatesPrefix = cleanPath.startsWith('templates/') ? cleanPath.replace(/^templates\//, '') : cleanPath;
    const pathWithTemplatesPrefix = cleanPath.startsWith('templates/') ? cleanPath : `templates/${cleanPath}`;

    const pathsToTry = [cleanPath, pathWithoutTemplatesPrefix, pathWithTemplatesPrefix];

    for (const bucket of bucketsToTry) {
      for (const testPath of pathsToTry) {
        try {
          const { data, error } = await supabase.storage.from(bucket).download(testPath);
          if (!error && data) {
            const ab = await data.arrayBuffer();
            templateArrayBufferCache.set(key, ab);
            return ab.slice(0);
          }
        } catch (e) {
          // Continue trying
        }
      }
    }

    // Fallback: Try Public URL
    for (const bucket of bucketsToTry) {
      for (const testPath of pathsToTry) {
        try {
          const { data } = supabase.storage.from(bucket).getPublicUrl(testPath);
          if (data?.publicUrl) {
            const res = await fetch(data.publicUrl);
            if (res.ok) {
              const ab = await res.arrayBuffer();
              templateArrayBufferCache.set(key, ab);
              return ab.slice(0);
            }
          }
        } catch (e) {
          // Continue trying
        }
      }
    }

  throw new Error(`Gagal mengunduh file template .docx '${filePath}' dari Supabase Storage. Pastikan file tersimpan di bucket 'templates' atau 'docx-templates'.`);
}

  /**
   * STANDAR KAMUS PEMETAAN VARIABEL MINDIK RESMI SAT RESKRIM POLRES KOLAKA TIMUR
   * 
   * Memetakan SELURUH tag standar resmi secara konsisten (A. Surat Aktif, B. Rujukan Perkara,
   * C. Rujukan Tersangka, D. Unsur Yuridis & Perkara, E. Identitas Pihak, F. Penyidik & Pejabat).
   * 
   * Mendukung pemanggilan fleksibel:
   * - Positional: buildMindikPayload(activeCase, activeSuspect, cleanInput, suspectsList)
   * - Object: buildMindikPayload({ activeCase, activeSuspect, suspectsList, formValues })
   */
  export function buildMindikPayload(arg1 = {}, maybeSuspect = null, maybeInput = {}, maybeSuspectsList = [], maybeVictim = null, maybeVictimsList = []) {
    let activeCase = {};
    let activeSuspect = null;
    let suspectsList = [];
    let formValues = {};
    let activeVictim = null;
    let victimsList = [];
    let archivedDocs = [];
    let selectedSubjectsArg = [];
    let personnelListArg = [];

    // Deteksi fleksibel parameter object vs positional
    if (arg1 && (arg1.activeCase !== undefined || arg1.formValues !== undefined || arg1.activeSuspect !== undefined || arg1.suspectsList !== undefined || arg1.activeVictim !== undefined || arg1.victimsList !== undefined || arg1.selectedVictim !== undefined || arg1.archivedDocs !== undefined || arg1.selectedSubjects !== undefined || arg1.personnelList !== undefined)) {
      activeCase = arg1.activeCase || {};
      activeSuspect = arg1.activeSuspect || null;
      suspectsList = arg1.suspectsList || [];
      activeVictim = arg1.activeVictim || arg1.selectedVictim || null;
      victimsList = Array.isArray(arg1.victimsList) ? arg1.victimsList : (Array.isArray(arg1.victims) ? arg1.victims : []);
      formValues = arg1.formValues || {};
      archivedDocs = Array.isArray(arg1.archivedDocs)
        ? arg1.archivedDocs
        : (Array.isArray(activeCase?.archivedDocs) ? activeCase.archivedDocs : (Array.isArray(activeCase?.documents) ? activeCase.documents : []));
      selectedSubjectsArg = Array.isArray(arg1.selectedSubjects) ? arg1.selectedSubjects : [];
      personnelListArg = Array.isArray(arg1.personnelList)
        ? arg1.personnelList
        : (Array.isArray(arg1.personnel) ? arg1.personnel : (Array.isArray(activeCase?.investigators) ? activeCase.investigators : []));
    } else {
      activeCase = arg1 || {};
      activeSuspect = maybeSuspect || null;
      formValues = maybeInput || {};
      suspectsList = Array.isArray(maybeSuspectsList) && maybeSuspectsList.length > 0
        ? maybeSuspectsList
        : (activeSuspect ? [activeSuspect] : (activeCase.suspectsList || []));
      activeVictim = maybeVictim || null;
      victimsList = Array.isArray(maybeVictimsList) ? maybeVictimsList : [];
      archivedDocs = Array.isArray(activeCase?.archivedDocs) ? activeCase.archivedDocs : (Array.isArray(activeCase?.documents) ? activeCase.documents : []);
    }

    // Filter ketat arsip dokumen berdasarkan ID perkara aktif (mencegah kebocoran lintas perkara)
    archivedDocs = filterArchivedDocsForCase(archivedDocs, activeCase);

    // Bersihkan tanda kurung kurawal jika ada user yang mengetik { } di form
    const cleanInput = {};
    Object.keys(formValues || {}).forEach((k) => {
      const cleanKey = k.replace(/[{}]/g, '').trim();
      cleanInput[cleanKey] = formValues[k];
    });

    // A. SURAT AKTIF & LOGIKA EFEKTIF FORMAT SP TAP TERSANGKA
    const selectedTemplate = (arg1 && (arg1.template || arg1.selectedTemplate)) || activeCase?.template || null;
    const tplCode = (
      selectedTemplate?.code ||
      selectedTemplate?.template_code ||
      selectedTemplate?.kode ||
      selectedTemplate?.kode_dokumen ||
      selectedTemplate?.document_code ||
      cleanInput.TEMPLATE_CODE ||
      cleanInput.template_code ||
      cleanInput.KODE ||
      cleanInput.kode ||
      ''
    ).toUpperCase();

    const tplName = (
      selectedTemplate?.name ||
      selectedTemplate?.nama ||
      selectedTemplate?.title ||
      selectedTemplate?.judul ||
      cleanInput.TEMPLATE_TITLE ||
      cleanInput.template_title ||
      ''
    ).toLowerCase();

    const canonicalTplCode = toCanonicalMindikCode(tplCode, tplName);
    const jabatanDocMode = classifyMindikJabatanDocument(tplCode || canonicalTplCode, tplName);
    const useTitleCaseForTeam = jabatanDocMode.isPureBeritaAcara;
    const useUpperCaseForAllInvestigatorTags = jabatanDocMode.isSuratPerintahOnly;
    const isTapNoticeOrRevoke =
      tplCode.includes('PEMBERITAHUAN') ||
      tplCode.includes('CABUT') ||
      tplCode.includes('PENCABUTAN') ||
      tplName.includes('pemberitahuan') ||
      tplName.includes('pencabutan') ||
      tplName.includes('cabut');
    const isSpTap = !isTapNoticeOrRevoke && (
      canonicalTplCode === 'TAP_TSK' ||
      selectedTemplate?.code === 'SP_TAP_TSK' ||
      selectedTemplate?.code === 'S_TAP_TSK' ||
      selectedTemplate?.code === 'STAP_TSK'
    );

    const earlyDetStageCfg = getDetentionStageConfig(tplCode || canonicalTplCode, tplName);
    const isKapDoc = tplCode === 'BA_KAP' || tplCode === 'SPRIN_KAP_DAN_BA' || tplCode.includes('KAP');
    const isHanDoc = !earlyDetStageCfg.isPenangguhanAlihDoc && !earlyDetStageCfg.isPembantaranLanjutanDoc && !earlyDetStageCfg.isKeluarHanDoc &&
      (tplCode === 'SPRIN_HAN' || tplCode === 'BA_HAN' || tplCode === 'SPRIN_HAN_DAN_BA' || tplCode.includes('HAN'));

    const pickNonEmpty = (...candidates) => {
      for (const c of candidates) {
        if (c !== undefined && c !== null) {
          const s = String(c).trim();
          if (s !== '' && s !== '-' && s !== 'null' && s !== 'undefined') return s;
        }
      }
      return '';
    };

    const rawNomorSurat = cleanInput.NOMOR_SURAT
      || cleanInput.nomor_surat
      || cleanInput.NO_SURAT
      || cleanInput.no_surat
      || cleanInput.DOC_NO
      || cleanInput.doc_no
      || (isSpTap ? (cleanInput.nomor_sp_tap_tsk || cleanInput.no_sp_tap_tsk || cleanInput.nomor_sp_tap || '') : '')
      || '';
    const rawTanggalSurat = pickNonEmpty(
      arg1?.docDate,
      cleanInput.TANGGAL_SURAT,
      cleanInput.DOC_DATE,
      cleanInput.TGL_SURAT,
      cleanInput.TANGGAL_NASKAH,
      cleanInput.TANGGAL_DOKUMEN
    ) || pickNonEmpty(
      cleanInput.tanggal_surat,
      cleanInput.doc_date,
      cleanInput.tgl_surat,
      cleanInput.tanggal_naskah,
      cleanInput.tanggal_dokumen
    );

    const suspectNomorSpTap = isSpTap ? (activeSuspect?.nomor_sp_tap || activeSuspect?.no_sp_tap_tsk || '') : '';
    const suspectTanggalSpTap = isSpTap ? (activeSuspect?.tanggal_sp_tap || activeSuspect?.tgl_sp_tap_tsk || '') : '';

    // Kop Nomor Surat paling atas (Nomor : ...): gunakan murni exact string dari form input yang sedang aktif.
    // Khusus format SP_TAP_TSK: utamakan input mentah (raw exact string) dari pengguna di form, fallback ke suspectNomorSpTap
    const effectiveNomorSurat = isSpTap
      ? (rawNomorSurat || suspectNomorSpTap)
      : rawNomorSurat;
    const nomorSurat = effectiveNomorSurat;

    const activeRawDate = rawTanggalSurat
      || (isSpTap ? pickNonEmpty(cleanInput.tanggal_sp_tap, cleanInput.tgl_sp_tap_tsk, suspectTanggalSpTap) : '')
      || (isKapDoc ? pickNonEmpty(cleanInput.TANGGAL_KAP, cleanInput.tanggal_kap) : '')
      || (isHanDoc ? pickNonEmpty(cleanInput.TANGGAL_MULAI_HAN, cleanInput.tanggal_mulai_han) : '')
      || new Date().toISOString().split('T')[0];

    const effectiveTanggalSurat = activeRawDate;
    const formattedActiveDate = formatTanggalIndonesia(activeRawDate);
    const parsedActiveDate = parseDateParts(activeRawDate);
    const tanggalSurat = formattedActiveDate;
    const tempatSurat = cleanInput.TEMPAT_SURAT || cleanInput.tempat_surat || cleanInput.DOC_LOCATION ||
      (isKapDoc && cleanInput.TEMPAT_KAP ? cleanInput.TEMPAT_KAP : (isHanDoc && cleanInput.TEMPAT_HAN ? cleanInput.TEMPAT_HAN : 'Tirawuta'));
    const tujuanSurat = cleanInput.TUJUAN_SURAT || cleanInput.tujuan_surat || cleanInput.DOC_TARGET || '';
    const alamatTujuan = cleanInput.ALAMAT_TUJUAN || cleanInput.alamat_tujuan || cleanInput.DOC_TARGET_ADDR || '';
    const isSprinKapAutoDoc =
      canonicalTplCode === 'SPRIN_KAP' ||
      canonicalTplCode === 'SPRIN_KAP_DAN_BA' ||
      tplCode === 'SPRIN_KAP' ||
      tplCode === 'SPRIN_KAP_DAN_BA';
    const rawInputMasaBerlaku = pickNonEmpty(
      cleanInput.MASA_BERLAKU,
      cleanInput.masa_berlaku,
      cleanInput.TANGGAL_BERLAKU,
      cleanInput.tanggal_berlaku,
      cleanInput.BERLAKU_SAMPAI,
      cleanInput.berlaku_sampai,
      cleanInput.MASA_BERLAKU_SPRIN,
      cleanInput.masa_berlaku_sprin,
      cleanInput.MASA_BERLAKU_SURAT,
      cleanInput.masa_berlaku_surat,
      cleanInput.MASA_BERLAKU_SIDIK,
      cleanInput.masa_berlaku_sidik,
      cleanInput.MASA_BERLAKU_SITA,
      cleanInput.masa_berlaku_sita,
      cleanInput.SPRIN_MASA_BERLAKU,
      cleanInput.sprin_masa_berlaku,
      cleanInput.DOC_VALIDITY,
      cleanInput.doc_validity
    );
    const rawMasaBerlaku = isSprinKapAutoDoc
      ? (addDaysToIsoDate(activeRawDate, 1) || rawInputMasaBerlaku || '')
      : (rawInputMasaBerlaku || '');
    const masaBerlaku = formatTanggalIndonesia(rawMasaBerlaku);

    // B. RUJUKAN TINGKAT PERKARA (dari activeCase / input form)
    const nomorLp = cleanInput.NOMOR_LP || cleanInput.nomor_lp || activeCase?.nomor_lp || activeCase?.no_lp || '';
    const rawTanggalLp = cleanInput.TANGGAL_LP || cleanInput.tanggal_lp || cleanInput.TGL_LP || cleanInput.tgl_lp || activeCase?.tanggal_lp || activeCase?.sprin_date || '';
    const tanggalLp = formatTanggalIndonesia(rawTanggalLp);

    // Universal Auto-Sync Dokumen Induk (Scalable & Modular — Anti Empty-String Overwrite)
    const isSprinSidikDoc = tplCode === 'SPRIN_SIDIK' ||
      (tplCode.includes('SIDIK') && !tplCode.includes('GAS') && !tplCode.includes('TUGAS') && !tplCode.includes('TAMBAHAN') && !tplCode.includes('LANJUTAN'));
    const isSprinGasSidikDoc = tplCode === 'SPRIN_GAS_SIDIK' || tplCode === 'SPGAS_SIDIK' || tplCode === 'SPRIN_TUGAS_PENYIDIKAN' ||
      (tplCode.includes('GAS_SIDIK') && !tplCode.includes('TAMBAHAN') && !tplCode.includes('LANJUTAN'));

    const inputSprinSidik = pickNonEmpty(
      cleanInput.NO_SPRIN_SIDIK,
      cleanInput.no_sprin_sidik,
      cleanInput.NOMOR_SPRIN_SIDIK,
      cleanInput.nomor_sprin_sidik,
      cleanInput.NOMOR_SP_SIDIK,
      cleanInput.nomor_sp_sidik,
      cleanInput.NO_SP_SIDIK,
      cleanInput.no_sp_sidik,
      cleanInput.SPRIN_SIDIK_NOMOR,
      cleanInput.SPRIN_SIDIK_NO,
      cleanInput.NOMOR_SURAT_PERINTAH_PENYIDIKAN
    );

    const noSprinSidik = (isSprinSidikDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : (inputSprinSidik || pickNonEmpty(activeCase?.no_sprin_sidik, activeCase?.sprin_sidik, activeCase?.references?.no_sprin_sidik));

    const rawTglSprinSidik = (isSprinSidikDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_SIDIK,
        cleanInput.tgl_sprin_sidik,
        cleanInput.TANGGAL_SPRIN_SIDIK,
        cleanInput.tanggal_sprin_sidik,
        cleanInput.TGL_SP_SIDIK,
        cleanInput.TANGGAL_SP_SIDIK,
        cleanInput.SPRIN_SIDIK_TANGGAL,
        cleanInput.SPRIN_SIDIK_TGL,
        cleanInput.TANGGAL_SURAT_PERINTAH_PENYIDIKAN,
        activeCase?.tgl_sprin_sidik,
        activeCase?.references?.tgl_sprin_sidik,
        activeCase?.sprin_date
      );
    const tglSprinSidik = formatTanggalIndonesia(rawTglSprinSidik);

    const noSprinGasSidik = (isSprinGasSidikDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : (pickNonEmpty(
        cleanInput.NO_SPRIN_GAS_SIDIK,
        cleanInput.no_sprin_gas_sidik,
        cleanInput.NOMOR_SPRIN_GAS_SIDIK,
        cleanInput.nomor_sprin_gas_sidik,
        cleanInput.NOMOR_SPGAS_SIDIK,
        cleanInput.NO_SPGAS_SIDIK,
        activeCase?.no_sprin_gas_sidik,
        activeCase?.nomor_sprin_gas_sidik,
        activeCase?.no_sp_gas_sidik,
        activeCase?.references?.no_spgas_sidik,
        activeCase?.references?.no_sprin_gas_sidik
      ) || '-');
    const rawTglSprinGasSidik = (isSprinGasSidikDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_GAS_SIDIK,
        cleanInput.tgl_sprin_gas_sidik,
        cleanInput.TANGGAL_SPRIN_GAS_SIDIK,
        cleanInput.tanggal_sprin_gas_sidik,
        cleanInput.TANGGAL_SPGAS_SIDIK,
        cleanInput.TGL_SPGAS_SIDIK,
        activeCase?.tgl_sprin_gas_sidik,
        activeCase?.tanggal_sprin_gas_sidik,
        activeCase?.tgl_sp_gas_sidik,
        activeCase?.references?.tgl_sprin_gas_sidik
      );
    const formattedTglSprinGasSidik = formatTanggalIndonesia(rawTglSprinGasSidik);
    const tglSprinGasSidik = formattedTglSprinGasSidik || '-';

    const noSpdp = cleanInput.NO_SPDP || cleanInput.no_spdp || activeCase?.no_spdp || '';
    const rawTglSpdp = cleanInput.TGL_SPDP || cleanInput.tgl_spdp || cleanInput.TANGGAL_SPDP || cleanInput.tanggal_spdp || activeCase?.tgl_spdp || '';
    const tglSpdp = formatTanggalIndonesia(rawTglSpdp);

    const resolvedP21Payload = resolveP21FromArchive(archivedDocs, activeCase, cleanInput);
    const noP21Kn = resolvedP21Payload.docNo || '';
    const rawTglP21Kn = resolvedP21Payload.rawDocDate || '';
    const tglP21Kn = resolvedP21Payload.formattedDocDate || formatTanggalIndonesia(rawTglP21Kn);

    // Rujukan Penyelidikan (SPRIN_LIDIK, SPGAS_LIDIK, LI)
    const isPlaceholderVal = (v) => !v || /^(\.{2,}|\u2026+|-|\s*)$/.test(String(v).trim());
    const isSprinLidikDoc = tplCode === 'SPRIN_LIDIK' || tplCode === 'SP_LIDIK';
    const isSprinGasLidikDoc = tplCode === 'SPGAS_LIDIK' || tplCode === 'SPRIN_GAS_LIDIK' || tplCode === 'SP_GAS_LIDIK';
    const resolvedSprinLidikArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'SPRIN_LIDIK' || r === 'SPRIN_LIDIK' || r === 'SP_LIDIK');
    const resolvedGasLidikArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'SPGAS_LIDIK' || r === 'SPGAS_LIDIK' || r === 'SPRIN_GAS_LIDIK' || r === 'SP_GAS_LIDIK');
    const resolvedLiArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'LI' || r === 'LI' || r === 'LAPORAN_INFORMASI');

    const noSprinLidik = (isSprinLidikDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        cleanInput.NO_SPRIN_LIDIK, cleanInput.no_sprin_lidik,
        cleanInput.NOMOR_SPRIN_LIDIK, cleanInput.nomor_sprin_lidik,
        cleanInput.NO_SP_LIDIK, cleanInput.no_sp_lidik,
        resolvedSprinLidikArch.docNo,
        activeCase?.no_sprin_lidik, activeCase?.references?.no_sprin_lidik
      );
    const rawTglSprinLidik = (isSprinLidikDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_LIDIK, cleanInput.tgl_sprin_lidik,
        cleanInput.TANGGAL_SPRIN_LIDIK, cleanInput.tanggal_sprin_lidik,
        cleanInput.TGL_SP_LIDIK, cleanInput.TANGGAL_SP_LIDIK,
        resolvedSprinLidikArch.rawDocDate,
        activeCase?.tgl_sprin_lidik, activeCase?.references?.tgl_sprin_lidik
      );
    const tglSprinLidik = formatTanggalIndonesia(rawTglSprinLidik);

    const noSprinGasLidik = (isSprinGasLidikDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        cleanInput.NO_SPRIN_GAS_LIDIK, cleanInput.no_sprin_gas_lidik,
        cleanInput.NO_SPGAS_LIDIK, cleanInput.NOMOR_SPGAS_LIDIK,
        resolvedGasLidikArch.docNo,
        activeCase?.no_sprin_gas_lidik
      );
    const rawTglSprinGasLidik = (isSprinGasLidikDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_GAS_LIDIK, cleanInput.tgl_sprin_gas_lidik,
        cleanInput.TANGGAL_SPRIN_GAS_LIDIK, cleanInput.TGL_SPGAS_LIDIK, cleanInput.TANGGAL_SPGAS_LIDIK,
        resolvedGasLidikArch.rawDocDate,
        activeCase?.tgl_sprin_gas_lidik
      );
    const tglSprinGasLidik = formatTanggalIndonesia(rawTglSprinGasLidik);

    const nomorLi = pickNonEmpty(
      cleanInput.NOMOR_LI, cleanInput.nomor_li,
      cleanInput.NO_LI, cleanInput.no_li,
      resolvedLiArch.docNo,
      activeCase?.nomor_li, activeCase?.no_li,
      activeCase?.references?.nomor_li, activeCase?.references?.no_li,
      /^(?:LI|R\/LI)[/\s-]/i.test(String(activeCase?.references?.no_dumas_asal || '')) ? activeCase.references.no_dumas_asal : ''
    );
    const rawTanggalLi = pickNonEmpty(
      cleanInput.TANGGAL_LI, cleanInput.tanggal_li,
      cleanInput.TGL_LI, cleanInput.tgl_li,
      resolvedLiArch.rawDocDate,
      activeCase?.tanggal_li, activeCase?.tgl_li,
      activeCase?.references?.tanggal_li, activeCase?.references?.tgl_li
    );
    const tanggalLi = formatTanggalIndonesia(rawTanggalLi);

    // Rujukan Sidik Lanjutan & SP3 / Penghentian Penyidikan
    const isSprinSidikLanjutanDoc = tplCode === 'SPRIN_SIDIK_LANJUTAN' || tplCode === 'SP_SIDIK_LANJUTAN';
    const isGasSidikLanjutanDoc = tplCode === 'SPGAS_SIDIK_LANJUTAN' || tplCode === 'SPRIN_GAS_SIDIK_LANJUTAN';
    const resolvedSidikLanjutanArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'SPRIN_SIDIK_LANJUTAN' || r === 'SPRIN_SIDIK_LANJUTAN' || r === 'SP_SIDIK_LANJUTAN');
    const resolvedGasSidikLanjutanArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'SPGAS_SIDIK_LANJUTAN' || r === 'SPGAS_SIDIK_LANJUTAN' || r === 'SPRIN_GAS_SIDIK_LANJUTAN');
    const resolvedSpHentiArch = resolveLatestDocByPredicate(archivedDocs, (c, r) =>
      c === 'SP_HENTI_SIDIK' ||
      r === 'SP_HENTI_SIDIK' ||
      r === 'SPRIN_HENTI_SIDIK' ||
      r === 'SP3' ||
      c === 'SPRIN_PENGHENTIAN_PENYIDIKAN' ||
      c === 'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      c === 'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF' ||
      r === '23_SPRIN_PENGHENTIAN_PENYIDIKAN' ||
      r === '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      r === '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF'
    );
    const resolvedTapHentiArch = resolveLatestDocByPredicate(archivedDocs, (c, r) =>
      c === 'TAP_HENTI_SIDIK' ||
      r === 'TAP_HENTI_SIDIK' ||
      r === 'KETETAPAN_HENTI_SIDIK' ||
      c === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' ||
      c === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      c === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ' ||
      r === '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' ||
      r === '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      r === '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ'
    );

    const noSprinSidikLanjutan = (isSprinSidikLanjutanDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        cleanInput.NO_SPRIN_SIDIK_LANJUTAN, cleanInput.no_sprin_sidik_lanjutan,
        cleanInput.NOMOR_SPRIN_SIDIK_LANJUTAN,
        resolvedSidikLanjutanArch.docNo,
        activeCase?.no_sprin_sidik_lanjutan
      );
    const rawTglSprinSidikLanjutan = (isSprinSidikLanjutanDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_SIDIK_LANJUTAN, cleanInput.tgl_sprin_sidik_lanjutan,
        cleanInput.TANGGAL_SPRIN_SIDIK_LANJUTAN,
        resolvedSidikLanjutanArch.rawDocDate,
        activeCase?.tgl_sprin_sidik_lanjutan
      );
    const tglSprinSidikLanjutan = formatTanggalIndonesia(rawTglSprinSidikLanjutan);

    const noSprinGasSidikLanjutan = (isGasSidikLanjutanDoc && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        cleanInput.NO_SPRIN_GAS_SIDIK_LANJUTAN, cleanInput.no_sprin_gas_sidik_lanjutan,
        cleanInput.NO_SPGAS_SIDIK_LANJUTAN,
        resolvedGasSidikLanjutanArch.docNo
      );
    const rawTglSprinGasSidikLanjutan = (isGasSidikLanjutanDoc && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        cleanInput.TGL_SPRIN_GAS_SIDIK_LANJUTAN, cleanInput.tgl_sprin_gas_sidik_lanjutan,
        cleanInput.TANGGAL_SPRIN_GAS_SIDIK_LANJUTAN,
        resolvedGasSidikLanjutanArch.rawDocDate
      );
    const tglSprinGasSidikLanjutan = formatTanggalIndonesia(rawTglSprinGasSidikLanjutan);

    const noSpHentiSidik = pickNonEmpty(cleanInput.NO_SP_HENTI_SIDIK, cleanInput.no_sp_henti_sidik, cleanInput.NOMOR_SP_HENTI_SIDIK, resolvedSpHentiArch.docNo, activeCase?.no_sp_henti_sidik);
    const rawTglSpHentiSidik = pickNonEmpty(cleanInput.TGL_SP_HENTI_SIDIK, cleanInput.tgl_sp_henti_sidik, cleanInput.TANGGAL_SP_HENTI_SIDIK, resolvedSpHentiArch.rawDocDate, activeCase?.tgl_sp_henti_sidik);
    const tglSpHentiSidik = formatTanggalIndonesia(rawTglSpHentiSidik);

    const noTapHentiSidik = pickNonEmpty(cleanInput.NO_TAP_HENTI_SIDIK, cleanInput.no_tap_henti_sidik, cleanInput.NOMOR_TAP_HENTI_SIDIK, resolvedTapHentiArch.docNo, activeCase?.no_tap_henti_sidik);
    const rawTglTapHentiSidik = pickNonEmpty(cleanInput.TGL_TAP_HENTI_SIDIK, cleanInput.tgl_tap_henti_sidik, cleanInput.TANGGAL_TAP_HENTI_SIDIK, resolvedTapHentiArch.rawDocDate, activeCase?.tgl_tap_henti_sidik);
    const tglTapHentiSidik = formatTanggalIndonesia(rawTglTapHentiSidik);

    // Rujukan Resume & Gelar Perkara untuk S.Tap.Tsk (prioritas: arsip bila ada -> input manual)
    const resolvedResumeArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'RESUME_BP' || r.includes('RESUME'));
    const resolvedGelarArch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'GELAR_PERKARA' || r.includes('GELAR_PERKARA') || r === 'LHP_GELAR');
    const rawTglResume = pickNonEmpty(
      resolvedResumeArch.rawDocDate,
      !isPlaceholderVal(cleanInput.TANGGAL_RESUME) ? cleanInput.TANGGAL_RESUME : '',
      !isPlaceholderVal(cleanInput.tanggal_resume) ? cleanInput.tanggal_resume : '',
      !isPlaceholderVal(cleanInput.TGL_RESUME) ? cleanInput.TGL_RESUME : '',
      !isPlaceholderVal(cleanInput.tgl_resume) ? cleanInput.tgl_resume : '',
      activeCase?.tgl_resume,
      activeCase?.references?.tgl_resume
    );
    const tanggalResume = rawTglResume ? formatTanggalIndonesia(rawTglResume) : '';

    const rawTglGelarPerkara = pickNonEmpty(
      resolvedGelarArch.rawDocDate,
      !isPlaceholderVal(cleanInput.TANGGAL_GELAR_PERKARA) ? cleanInput.TANGGAL_GELAR_PERKARA : '',
      !isPlaceholderVal(cleanInput.tanggal_gelar_perkara) ? cleanInput.tanggal_gelar_perkara : '',
      !isPlaceholderVal(cleanInput.TGL_GELAR_PERKARA) ? cleanInput.TGL_GELAR_PERKARA : '',
      !isPlaceholderVal(cleanInput.tgl_gelar_perkara) ? cleanInput.tgl_gelar_perkara : '',
      activeCase?.tgl_gelar_perkara,
      activeCase?.references?.tgl_gelar_perkara
    );
    const tanggalGelarPerkara = rawTglGelarPerkara ? formatTanggalIndonesia(rawTglGelarPerkara) : '';

    // C. RUJUKAN TINGKAT TERSANGKA (terikat ketat pada ID perkara + resolver kanonik S.Tap.Tsk per tersangka)
    const isCorporateSpdpTpl =
      tplCode === 'SPDP_KORPORASI' ||
      tplCode === 'SPDP_LANJUTAN_KORPORASI' ||
      tplCode === 'SPDP_KORWAS_PPNS_TSK_KORPORASI' ||
      canonicalTplCode === 'SPDP_KORPORASI' ||
      canonicalTplCode === 'SPDP_LANJUTAN_KORPORASI';
    const primaryTargetSuspectForTap =
      activeSuspect ||
      (Array.isArray(selectedSubjectsArg) && selectedSubjectsArg[0]) ||
      (Array.isArray(cleanInput.__SELECTED_SUBJECTS__) && cleanInput.__SELECTED_SUBJECTS__[0]) ||
      (Array.isArray(suspectsList) && suspectsList.length === 1 ? suspectsList[0] : null);
    const allCaseTskPoolForTap = deduplicateSubjectRecords(
      [
        ...(Array.isArray(suspectsList) ? suspectsList : []),
        ...(Array.isArray(activeCase?.tersangka_list) ? activeCase.tersangka_list : []),
        ...(Array.isArray(activeCase?.references?.tersangka_list) ? activeCase.references.tersangka_list : []),
        ...(primaryTargetSuspectForTap ? [primaryTargetSuspectForTap] : [])
      ].filter((s) => s && (s.status === 'tersangka' || !s.status)),
      'Tersangka'
    );
    const resolvedPrimaryTapInfo = (!isCorporateSpdpTpl && primaryTargetSuspectForTap)
      ? resolveSuspectTapTskInfo(primaryTargetSuspectForTap, archivedDocs, activeCase, cleanInput, {
          allCaseSuspects: allCaseTskPoolForTap,
          allowFormFallback: false
        })
      : null;
    const activeSuspectTapDoc = resolvedPrimaryTapInfo
      ? (resolvedPrimaryTapInfo.duplicateTapConflict
        ? {
            duplicateTapConflict: true,
            duplicateTapDocs: resolvedPrimaryTapInfo.duplicateTapDocs,
            duplicateTapMessage: resolvedPrimaryTapInfo.duplicateTapMessage,
            doc_number: ''
          }
        : (resolvedPrimaryTapInfo.found
          ? {
              ...(resolvedPrimaryTapInfo.doc || {}),
              doc_number: resolvedPrimaryTapInfo.docNo,
              nomor_surat: resolvedPrimaryTapInfo.docNo,
              formatted_date: resolvedPrimaryTapInfo.formattedDate,
              duplicateTapConflict: false
            }
          : null))
      : null;
    const hasDuplicateTapConflict = Boolean(activeSuspectTapDoc?.duplicateTapConflict);
    const activeSuspectTapDate = (resolvedPrimaryTapInfo && resolvedPrimaryTapInfo.found && !hasDuplicateTapConflict)
      ? (resolvedPrimaryTapInfo.rawDate || resolvedPrimaryTapInfo.formattedDate)
      : '';

    // Cegah nomor S.Tap.Tsk basi milik tersangka LAIN yang menempel di cleanInput terbaca sebagai manualNoSpTap
    const otherSuspectTapNos = new Set();
    if (!isCorporateSpdpTpl && primaryTargetSuspectForTap && allCaseTskPoolForTap.length > 1) {
      const targetCanonIdForTap = String(primaryTargetSuspectForTap.id || '').trim();
      const targetNameLowForTap = String(primaryTargetSuspectForTap.nama || primaryTargetSuspectForTap.name || '').trim().toLowerCase();
      allCaseTskPoolForTap.forEach((other) => {
        if (!other) return;
        const oId = String(other.id || '').trim();
        const oName = String(other.nama || other.name || '').trim().toLowerCase();
        if ((targetCanonIdForTap && oId && oId === targetCanonIdForTap) || (targetNameLowForTap && oName && oName === targetNameLowForTap)) {
          return;
        }
        const otherTap = resolveSuspectTapTskInfo(other, archivedDocs, activeCase, {}, {
          allCaseSuspects: allCaseTskPoolForTap,
          allowFormFallback: false
        });
        if (otherTap.found && otherTap.docNo) {
          otherSuspectTapNos.add(otherTap.docNo.trim().toUpperCase());
        }
      });
    }

    const rawManualNoSpTap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SP_TAP_TSK) ? cleanInput.NO_SP_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.NO_TAP_TSK) ? cleanInput.NO_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.NOMOR_TAP_TSK) ? cleanInput.NOMOR_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.NO_STAP_TSK) ? cleanInput.NO_STAP_TSK : '',
      !isPlaceholderVal(cleanInput.NOMOR_STAP_TSK) ? cleanInput.NOMOR_STAP_TSK : '',
      !isPlaceholderVal(cleanInput.NOMOR_SP_TAP_TSK) ? cleanInput.NOMOR_SP_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.NOMOR_SP_TAP) ? cleanInput.NOMOR_SP_TAP : '',
      !isPlaceholderVal(cleanInput.no_sp_tap_tsk) ? cleanInput.no_sp_tap_tsk : '',
      !isPlaceholderVal(cleanInput.no_tap_tsk) ? cleanInput.no_tap_tsk : '',
      !isPlaceholderVal(cleanInput.nomor_tap_tsk) ? cleanInput.nomor_tap_tsk : '',
      !isPlaceholderVal(cleanInput.no_stap_tsk) ? cleanInput.no_stap_tsk : '',
      !isPlaceholderVal(cleanInput.nomor_sp_tap_tsk) ? cleanInput.nomor_sp_tap_tsk : '',
      !isPlaceholderVal(cleanInput.nomor_sp_tap) ? cleanInput.nomor_sp_tap : ''
    );
    const isManualTapLeakedFromOther = Boolean(
      rawManualNoSpTap && otherSuspectTapNos.has(String(rawManualNoSpTap).trim().toUpperCase())
    );
    const manualNoSpTap = isManualTapLeakedFromOther ? '' : rawManualNoSpTap;
    const rawManualTglSpTap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SP_TAP_TSK) ? cleanInput.TGL_SP_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SP_TAP_TSK) ? cleanInput.TANGGAL_SP_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.TGL_TAP_TSK) ? cleanInput.TGL_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.TANGGAL_TAP_TSK) ? cleanInput.TANGGAL_TAP_TSK : '',
      !isPlaceholderVal(cleanInput.TGL_STAP_TSK) ? cleanInput.TGL_STAP_TSK : '',
      !isPlaceholderVal(cleanInput.TANGGAL_STAP_TSK) ? cleanInput.TANGGAL_STAP_TSK : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SP_TAP) ? cleanInput.TANGGAL_SP_TAP : '',
      !isPlaceholderVal(cleanInput.tgl_sp_tap_tsk) ? cleanInput.tgl_sp_tap_tsk : '',
      !isPlaceholderVal(cleanInput.tanggal_sp_tap_tsk) ? cleanInput.tanggal_sp_tap_tsk : '',
      !isPlaceholderVal(cleanInput.tgl_tap_tsk) ? cleanInput.tgl_tap_tsk : '',
      !isPlaceholderVal(cleanInput.tanggal_tap_tsk) ? cleanInput.tanggal_tap_tsk : '',
      !isPlaceholderVal(cleanInput.tgl_stap_tsk) ? cleanInput.tgl_stap_tsk : '',
      !isPlaceholderVal(cleanInput.tanggal_sp_tap) ? cleanInput.tanggal_sp_tap : ''
    );
    const manualTglSpTap = isManualTapLeakedFromOther ? '' : rawManualTglSpTap;
    const noSpTapTsk = isSpTap
      ? (effectiveNomorSurat || suspectNomorSpTap || '-')
      : (hasDuplicateTapConflict ? '' : (activeSuspectTapDoc?.doc_number || manualNoSpTap || suspectNomorSpTap || ''));
    const rawTglSpTapTsk = isSpTap
      ? (effectiveTanggalSurat || suspectTanggalSpTap || '')
      : (hasDuplicateTapConflict ? '' : (activeSuspectTapDate || manualTglSpTap || suspectTanggalSpTap || (isCorporateSpdpTpl ? (activeCase?.tgl_sp_tap_tsk || activeCase?.tanggal_penetapan || '') : '')));
    const tglSpTapTsk = formatTanggalIndonesia(rawTglSpTapTsk);

    const isSprinKapDocNow =
      canonicalTplCode === 'SPRIN_KAP' ||
      canonicalTplCode === 'SPRIN_KAP_DAN_BA' ||
      tplCode === 'SPRIN_KAP' ||
      tplCode === 'SPRIN_KAP_DAN_BA';
    const sprinKapRefPayload = getDokumenRef(archivedDocs, ['SPRIN_KAP_DAN_BA', 'SPRIN_KAP', 'SP_KAP'], activeSuspect);
    const noSprinKap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SPRIN_KAP) ? cleanInput.NO_SPRIN_KAP : '',
      !isPlaceholderVal(cleanInput.no_sprin_kap) ? cleanInput.no_sprin_kap : '',
      !isPlaceholderVal(cleanInput.NOMOR_SPRIN_KAP) ? cleanInput.NOMOR_SPRIN_KAP : '',
      isSprinKapDocNow ? effectiveNomorSurat : '',
      sprinKapRefPayload.docNo,
      activeSuspect?.no_sprin_kap
    );
    const rawTglSprinKap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SPRIN_KAP) ? cleanInput.TGL_SPRIN_KAP : '',
      !isPlaceholderVal(cleanInput.tgl_sprin_kap) ? cleanInput.tgl_sprin_kap : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SPRIN_KAP) ? cleanInput.TANGGAL_SPRIN_KAP : '',
      !isPlaceholderVal(cleanInput.tanggal_sprin_kap) ? cleanInput.tanggal_sprin_kap : '',
      isSprinKapDocNow ? effectiveTanggalSurat : '',
      sprinKapRefPayload.rawDate || sprinKapRefPayload.formattedDate,
      activeSuspect?.tgl_sprin_kap
    );
    const tglSprinKap = formatTanggalIndonesia(rawTglSprinKap);

    const isLepasKapDocNow =
      canonicalTplCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
      tplCode === '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
      tplCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
      tplCode === 'SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
      tplCode === 'SPRIN_LEPAS_KAP';
    const sprinLepasKapRefPayload = getDokumenRef(
      archivedDocs,
      ['SPRIN_LEPAS_KAP_DAN_BA', '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA', 'SPRIN_LEPAS_KAP', 'S-6.12', 'S-6.13'],
      activeSuspect
    );
    const noSprinLepasKap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SPRIN_LEPAS_KAP) ? cleanInput.NO_SPRIN_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.no_sprin_lepas_kap) ? cleanInput.no_sprin_lepas_kap : '',
      !isPlaceholderVal(cleanInput.NOMOR_SPRIN_LEPAS_KAP) ? cleanInput.NOMOR_SPRIN_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.nomor_sprin_lepas_kap) ? cleanInput.nomor_sprin_lepas_kap : '',
      isLepasKapDocNow ? effectiveNomorSurat : '',
      sprinLepasKapRefPayload.docNo,
      activeSuspect?.no_sprin_lepas_kap
    );
    const rawTglSprinLepasKap = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SPRIN_LEPAS_KAP) ? cleanInput.TGL_SPRIN_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.tgl_sprin_lepas_kap) ? cleanInput.tgl_sprin_lepas_kap : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SPRIN_LEPAS_KAP) ? cleanInput.TANGGAL_SPRIN_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.tanggal_sprin_lepas_kap) ? cleanInput.tanggal_sprin_lepas_kap : '',
      isLepasKapDocNow ? effectiveTanggalSurat : '',
      sprinLepasKapRefPayload.rawDate || sprinLepasKapRefPayload.formattedDate,
      activeSuspect?.tgl_sprin_lepas_kap
    );
    const tglSprinLepasKap = formatTanggalIndonesia(rawTglSprinLepasKap);

    // Waktu BA Pelepasan Penangkapan (6 tag via buildWaktuBATags(..., 'LEPAS_KAP'))
    const rawTglLepasKapInput = pickNonEmpty(
      cleanInput.TANGGAL_LEPAS_KAP_DATE,
      cleanInput.tanggal_lepas_kap_date,
      !isPlaceholderVal(cleanInput.TANGGAL_LEPAS_KAP_ISO) ? cleanInput.TANGGAL_LEPAS_KAP_ISO : '',
      !isPlaceholderVal(cleanInput.TANGGAL_LEPAS_KAP) && (toIsoDateString(cleanInput.TANGGAL_LEPAS_KAP) || /\d{4}|[A-Za-z]{3,}/.test(String(cleanInput.TANGGAL_LEPAS_KAP)))
        ? cleanInput.TANGGAL_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.tanggal_lepas_kap) && (toIsoDateString(cleanInput.tanggal_lepas_kap) || /\d{4}|[A-Za-z]{3,}/.test(String(cleanInput.tanggal_lepas_kap)))
        ? cleanInput.tanggal_lepas_kap : '',
      !isPlaceholderVal(cleanInput.TGL_LEPAS_KAP) && (toIsoDateString(cleanInput.TGL_LEPAS_KAP) || /\d{4}|[A-Za-z]{3,}/.test(String(cleanInput.TGL_LEPAS_KAP)))
        ? cleanInput.TGL_LEPAS_KAP : '',
      sprinLepasKapRefPayload.metaObj?.TANGGAL_LEPAS_KAP_DATE,
      sprinLepasKapRefPayload.rawDate
    );
    const rawJamLepasKapInput = pickNonEmpty(
      cleanInput.JAM_LEPAS_KAP_TIME,
      cleanInput.jam_lepas_kap_time,
      !isPlaceholderVal(cleanInput.JAM_LEPAS_KAP) ? cleanInput.JAM_LEPAS_KAP : '',
      !isPlaceholderVal(cleanInput.jam_lepas_kap) ? cleanInput.jam_lepas_kap : '',
      sprinLepasKapRefPayload.metaObj?.JAM_LEPAS_KAP_TIME,
      sprinLepasKapRefPayload.metaObj?.JAM_LEPAS_KAP
    ) || (isLepasKapDocNow ? '10:00' : '');
    const waktuLepasKapTags = buildWaktuBATags(rawTglLepasKapInput, rawJamLepasKapInput, 'LEPAS_KAP', activeRawDate);
    const hariLepasKap = (!isPlaceholderVal(cleanInput.HARI_LEPAS_KAP) && !rawTglLepasKapInput)
      ? String(cleanInput.HARI_LEPAS_KAP).trim()
      : (waktuLepasKapTags.HARI_LEPAS_KAP || parsedActiveDate.hari || '');
    const tglLepasKap = (!isPlaceholderVal(cleanInput.TANGGAL_LEPAS_KAP) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_LEPAS_KAP).trim()) && !rawTglLepasKapInput)
      ? String(parseInt(cleanInput.TANGGAL_LEPAS_KAP, 10))
      : (waktuLepasKapTags.TANGGAL_LEPAS_KAP || parsedActiveDate.tanggal || '');
    const bulanLepasKap = (!isPlaceholderVal(cleanInput.BULAN_LEPAS_KAP) && !rawTglLepasKapInput)
      ? String(cleanInput.BULAN_LEPAS_KAP).trim()
      : (waktuLepasKapTags.BULAN_LEPAS_KAP || parsedActiveDate.bulan || '');
    const tahunLepasKap = waktuLepasKapTags.TAHUN_LEPAS_KAP ||
      (!isPlaceholderVal(cleanInput.TAHUN_LEPAS_KAP) ? String(cleanInput.TAHUN_LEPAS_KAP).trim() : '') ||
      parsedActiveDate.tahun ||
      String(new Date().getFullYear());
    const terbilangTahunLepasKap = waktuLepasKapTags.TERBILANG_TAHUN_LEPAS_KAP ||
      tahunKeTerbilang(Number(tahunLepasKap)) ||
      parsedActiveDate.terbilangTahun ||
      '';
    const jamLepasKap = waktuLepasKapTags.JAM_LEPAS_KAP || (isLepasKapDocNow ? '10.00' : '');

    const noSprinHan = cleanInput.NO_SPRIN_HAN || cleanInput.no_sprin_han || activeSuspect?.no_sprin_han || '';
    const rawTglSprinHan = cleanInput.TGL_SPRIN_HAN || cleanInput.tgl_sprin_han || cleanInput.TANGGAL_SPRIN_HAN || cleanInput.tanggal_sprin_han || activeSuspect?.tgl_sprin_han || '';
    const tglSprinHan = formatTanggalIndonesia(rawTglSprinHan);

    const noPanjangHanKn = cleanInput.NO_PANJANG_HAN_KN || cleanInput.no_panjang_han_kn || activeSuspect?.no_panjang_han_kn || '';
    const rawTglPanjangHanKn = cleanInput.TGL_PANJANG_HAN_KN || cleanInput.tgl_panjang_han_kn || activeSuspect?.tgl_panjang_han_kn || '';
    const tglPanjangHanKn = formatTanggalIndonesia(rawTglPanjangHanKn);

    const noSprinHanKn = cleanInput.NO_SPRIN_HAN_KN || cleanInput.no_sprin_han_kn || activeSuspect?.no_sprin_han_kn || '';
    const rawTglSprinHanKn = cleanInput.TGL_SPRIN_HAN_KN || cleanInput.tgl_sprin_han_kn || activeSuspect?.tgl_sprin_han_kn || '';
    const tglSprinHanKn = formatTanggalIndonesia(rawTglSprinHanKn);

    const noTapHanPn1 = cleanInput.NO_TAP_HAN_PN_1 || cleanInput.no_tap_han_pn_1 || activeSuspect?.no_tap_han_pn_1 || '';
    const rawTglTapHanPn1 = cleanInput.TGL_TAP_HAN_PN_1 || cleanInput.tgl_tap_han_pn_1 || activeSuspect?.tgl_tap_han_pn_1 || '';
    const tglTapHanPn1 = formatTanggalIndonesia(rawTglTapHanPn1);

    const noTapHanPn2 = cleanInput.NO_TAP_HAN_PN_2 || cleanInput.no_tap_han_pn_2 || activeSuspect?.no_tap_han_pn_2 || '';
    const rawTglTapHanPn2 = cleanInput.TGL_TAP_HAN_PN_2 || cleanInput.tgl_tap_han_pn_2 || activeSuspect?.tgl_tap_han_pn_2 || '';
    const tglTapHanPn2 = formatTanggalIndonesia(rawTglTapHanPn2);

    // C.1. DATA KHUSUS PENANGKAPAN (BA_KAP & SPRIN_KAP_DAN_BA)
    const isKapTemplate = tplCode.includes('KAP') || canonicalTplCode.includes('KAP');
    const rawTglBaKapInput = pickNonEmpty(
      cleanInput.TANGGAL_BA_KAP,
      cleanInput.tanggal_ba_kap,
      !isPlaceholderVal(cleanInput.TANGGAL_KAP) && toIsoDateString(cleanInput.TANGGAL_KAP) ? cleanInput.TANGGAL_KAP : '',
      !isPlaceholderVal(cleanInput.tanggal_kap) && toIsoDateString(cleanInput.tanggal_kap) ? cleanInput.tanggal_kap : '',
      !isPlaceholderVal(cleanInput.TGL_KAP) && toIsoDateString(cleanInput.TGL_KAP) ? cleanInput.TGL_KAP : '',
      !isPlaceholderVal(cleanInput.tgl_kap) && toIsoDateString(cleanInput.tgl_kap) ? cleanInput.tgl_kap : ''
    );
    const rawTglKap = rawTglBaKapInput || activeRawDate || activeSuspect?.tgl_sprin_kap || '';
    const parsedKap = parseDateParts(rawTglKap);
    const hariKap = (!isPlaceholderVal(cleanInput.HARI_KAP) && !rawTglBaKapInput && parsedKap.hari === '')
      ? String(cleanInput.HARI_KAP).trim()
      : (parsedKap.hari || parsedActiveDate.hari || '');
    const tglKap = (!isPlaceholderVal(cleanInput.TANGGAL_KAP) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_KAP).trim()) && !rawTglBaKapInput)
      ? String(parseInt(cleanInput.TANGGAL_KAP, 10))
      : (parsedKap.tanggal || parsedActiveDate.tanggal || '');
    const bulanKap = (!isPlaceholderVal(cleanInput.BULAN_KAP) && !rawTglBaKapInput && parsedKap.bulan === '')
      ? String(cleanInput.BULAN_KAP).trim()
      : (parsedKap.bulan || parsedActiveDate.bulan || '');
    const tahunKap = parsedKap.tahun || (!isPlaceholderVal(cleanInput.TAHUN_KAP) ? String(cleanInput.TAHUN_KAP).trim() : '') || parsedActiveDate.tahun || String(new Date().getFullYear());
    const terbilangTahunKap = tahunKeTerbilang(Number(tahunKap)) || parsedKap.terbilangTahun || parsedActiveDate.terbilangTahun || '';
    const tglLengkapKap = parsedKap.tanggalLengkap || (rawTglKap ? formatTanggalIndonesia(rawTglKap) : '');
    const rawJamBaKapInput = pickNonEmpty(
      cleanInput.JAM_BA_KAP_TIME,
      cleanInput.jam_ba_kap_time,
      !isPlaceholderVal(cleanInput.JAM_KAP) ? cleanInput.JAM_KAP : '',
      !isPlaceholderVal(cleanInput.jam_kap) ? cleanInput.jam_kap : ''
    ) || (isKapTemplate ? '09:00' : '');
    const jamKap = formatJamPolri(rawJamBaKapInput) || (isKapTemplate ? '09.00' : '');
    const tempatKap = (!isPlaceholderVal(cleanInput.TEMPAT_KAP) ? String(cleanInput.TEMPAT_KAP).trim() : '')
      || (!isPlaceholderVal(cleanInput.tempat_kap) ? String(cleanInput.tempat_kap).trim() : '')
      || (isKapTemplate ? 'Kab. Kolaka Timur' : '');

    // Waktu Penangkapan (Saat Tersangka Ditangkap) -> {WAKTU_KAP}
    const rawTglPenangkapan = pickNonEmpty(
      cleanInput.TANGGAL_PENANGKAPAN,
      cleanInput.tanggal_penangkapan
    ) || activeRawDate;
    const parsedPenangkapan = parseDateParts(rawTglPenangkapan);
    const hariPenangkapan = parsedPenangkapan.hari || parsedActiveDate.hari || hariKap || '';
    const tglPenangkapanFormatted = formatTanggalIndonesia(rawTglPenangkapan) || parsedPenangkapan.tanggalLengkap || tanggalSurat || '';
    const rawJamPenangkapan = pickNonEmpty(
      cleanInput.JAM_PENANGKAPAN_TIME,
      cleanInput.jam_penangkapan_time,
      cleanInput.JAM_PENANGKAPAN,
      cleanInput.jam_penangkapan
    ) || '08:00';
    const jamPenangkapanFormatted = formatJamPolri(rawJamPenangkapan) || '08.00';
    const hasExplicitPenangkapanInputs = Boolean(
      cleanInput.TANGGAL_PENANGKAPAN ||
      cleanInput.tanggal_penangkapan ||
      cleanInput.JAM_PENANGKAPAN_TIME ||
      cleanInput.jam_penangkapan_time
    );
    const customWaktuKapRaw = pickNonEmpty(cleanInput.WAKTU_KAP, cleanInput.waktu_kap);
    const isDefaultPlaceholderWaktuKap = !customWaktuKapRaw || /\.{2,}|\u2026+/.test(customWaktuKapRaw);
    const waktuKap = (!hasExplicitPenangkapanInputs && customWaktuKapRaw && !isDefaultPlaceholderWaktuKap)
      ? customWaktuKapRaw
      : (hariPenangkapan && tglPenangkapanFormatted
        ? `Hari ${hariPenangkapan} tanggal ${tglPenangkapanFormatted}, sekitar Pukul ${jamPenangkapanFormatted} WITA`
        : '');

    // C.2. DATA KHUSUS SPRIN & BA PENAHANAN + PERPANJANGAN PENAHANAN BERANTAI INKLUSIF
    // (SP.Han 20 Hari -> Perpanjangan PU 40 Hari -> Perpanjangan PN 1 30 Hari -> Perpanjangan PN 2 30 Hari)
    const detentionStageCfg = getDetentionStageConfig(tplCode || canonicalTplCode, tplName);
    const isHanTemplate = detentionStageCfg.isDetentionDoc ||
      (!detentionStageCfg.isPenangguhanAlihDoc && !detentionStageCfg.isPembantaranLanjutanDoc && !detentionStageCfg.isKeluarHanDoc && (tplCode.includes('HAN') || canonicalTplCode.includes('HAN')));
    const targetSuspectForDetention =
      (Array.isArray(selectedSubjectsArg) && selectedSubjectsArg[0]) ||
      (Array.isArray(cleanInput.__SELECTED_SUBJECTS__) && cleanInput.__SELECTED_SUBJECTS__[0]) ||
      activeSuspect ||
      (Array.isArray(suspectsList) && suspectsList[0]) ||
      null;

    const pickStageStartCandidate = () => {
      if (detentionStageCfg.stage === 'PU') {
        return pickNonEmpty(
          cleanInput.MULAI_DITAHAN,
          cleanInput.mulai_ditahan,
          cleanInput.TANGGAL_MULAI_DITAHAN,
          cleanInput.tanggal_mulai_ditahan,
          cleanInput.TGL_MULAI_JANG_HAN_PU,
          cleanInput.tgl_mulai_jang_han_pu,
          cleanInput.TANGGAL_MULAI_JANG_HAN_PU,
          cleanInput.MULAI_PERPANJANGAN,
          cleanInput.mulai_perpanjangan,
          cleanInput.TANGGAL_MULAI_HAN,
          cleanInput.TGL_MULAI_HAN
        );
      }
      if (detentionStageCfg.stage === 'PN1') {
        return pickNonEmpty(
          cleanInput.MULAI_DITAHAN,
          cleanInput.mulai_ditahan,
          cleanInput.TANGGAL_MULAI_DITAHAN,
          cleanInput.tanggal_mulai_ditahan,
          cleanInput.TGL_MULAI_JANG_HAN_PN1,
          cleanInput.tgl_mulai_jang_han_pn1,
          cleanInput.TANGGAL_MULAI_JANG_HAN_PN1,
          cleanInput.MULAI_PERPANJANGAN,
          cleanInput.mulai_perpanjangan,
          cleanInput.TANGGAL_MULAI_HAN,
          cleanInput.TGL_MULAI_HAN
        );
      }
      if (detentionStageCfg.stage === 'PN2') {
        return pickNonEmpty(
          cleanInput.MULAI_DITAHAN,
          cleanInput.mulai_ditahan,
          cleanInput.TANGGAL_MULAI_DITAHAN,
          cleanInput.tanggal_mulai_ditahan,
          cleanInput.TGL_MULAI_JANG_HAN_PN2,
          cleanInput.tgl_mulai_jang_han_pn2,
          cleanInput.TANGGAL_MULAI_JANG_HAN_PN2,
          cleanInput.MULAI_PERPANJANGAN,
          cleanInput.mulai_perpanjangan,
          cleanInput.TANGGAL_MULAI_HAN,
          cleanInput.TGL_MULAI_HAN
        );
      }
      return pickNonEmpty(
        cleanInput.MULAI_DITAHAN,
        cleanInput.mulai_ditahan,
        cleanInput.TANGGAL_MULAI_DITAHAN,
        cleanInput.tanggal_mulai_ditahan,
        cleanInput.TANGGAL_MULAI_HAN,
        cleanInput.tanggal_mulai_han,
        cleanInput.TGL_MULAI_HAN,
        cleanInput.tgl_mulai_han,
        cleanInput.SPRIN_MULAI_DITAHAN
      );
    };

    const pickStageEndCandidate = () => {
      if (detentionStageCfg.stage === 'PU') {
        return pickNonEmpty(
          cleanInput.AKHIR_DITAHAN,
          cleanInput.akhir_ditahan,
          cleanInput.TANGGAL_AKHIR_DITAHAN,
          cleanInput.tanggal_akhir_ditahan,
          cleanInput.TGL_AKHIR_HAN_PU,
          cleanInput.tgl_akhir_han_pu,
          cleanInput.TANGGAL_AKHIR_HAN_PU,
          cleanInput.AKHIR_PERPANJANGAN,
          cleanInput.akhir_perpanjangan,
          cleanInput.TANGGAL_AKHIR_HAN,
          cleanInput.TGL_AKHIR_HAN
        );
      }
      if (detentionStageCfg.stage === 'PN1') {
        return pickNonEmpty(
          cleanInput.AKHIR_DITAHAN,
          cleanInput.akhir_ditahan,
          cleanInput.TANGGAL_AKHIR_DITAHAN,
          cleanInput.tanggal_akhir_ditahan,
          cleanInput.TGL_AKHIR_HAN_PN1,
          cleanInput.tgl_akhir_han_pn1,
          cleanInput.TANGGAL_AKHIR_HAN_PN1,
          cleanInput.AKHIR_PERPANJANGAN,
          cleanInput.akhir_perpanjangan,
          cleanInput.TANGGAL_AKHIR_HAN,
          cleanInput.TGL_AKHIR_HAN
        );
      }
      if (detentionStageCfg.stage === 'PN2') {
        return pickNonEmpty(
          cleanInput.AKHIR_DITAHAN,
          cleanInput.akhir_ditahan,
          cleanInput.TANGGAL_AKHIR_DITAHAN,
          cleanInput.tanggal_akhir_ditahan,
          cleanInput.TGL_AKHIR_HAN_PN2,
          cleanInput.tgl_akhir_han_pn2,
          cleanInput.TANGGAL_AKHIR_HAN_PN2,
          cleanInput.AKHIR_PERPANJANGAN,
          cleanInput.akhir_perpanjangan,
          cleanInput.TANGGAL_AKHIR_HAN,
          cleanInput.TGL_AKHIR_HAN
        );
      }
      return pickNonEmpty(
        cleanInput.AKHIR_DITAHAN,
        cleanInput.akhir_ditahan,
        cleanInput.TANGGAL_AKHIR_DITAHAN,
        cleanInput.tanggal_akhir_ditahan,
        cleanInput.TANGGAL_AKHIR_HAN,
        cleanInput.tanggal_akhir_han,
        cleanInput.TGL_AKHIR_HAN,
        cleanInput.tgl_akhir_han,
        cleanInput.SPRIN_AKHIR_DITAHAN
      );
    };

    const explicitStartCandidate = pickStageStartCandidate();
    const explicitEndCandidate = pickStageEndCandidate();

    const resolvedDetention = resolveChainedDetentionDates({
      templateCode: tplCode || canonicalTplCode,
      templateTitle: tplName,
      tanggalSuratIso: activeRawDate,
      archivedDocs,
      targetSuspect: targetSuspectForDetention,
      explicitStartIso: !isPlaceholderVal(explicitStartCandidate) ? explicitStartCandidate : '',
      explicitEndIso: !isPlaceholderVal(explicitEndCandidate) ? explicitEndCandidate : ''
    });

    const rawTglMulaiHan = resolvedDetention.mulaiIso || (isHanTemplate ? activeRawDate : '');
    const rawTglAkhirHan = resolvedDetention.akhirIso || (rawTglMulaiHan ? hitungTanggalAkhirPenahanan(rawTglMulaiHan, resolvedDetention.durationDays || 20) : '');
    const tglMulaiHanFormatted = rawTglMulaiHan ? formatTanggalIndonesia(rawTglMulaiHan) : '';
    const tglAkhirHanFormatted = rawTglAkhirHan ? formatTanggalIndonesia(rawTglAkhirHan) : '';
    const lamaPenahananText = pickNonEmpty(cleanInput.LAMA_PENAHANAN, cleanInput.lama_penahanan, cleanInput.MASA_PENAHANAN, cleanInput.masa_penahanan) || resolvedDetention.lamaText || '20 (dua puluh) hari';

    // Tanggal rujukan lintas-tahap penahanan (Penyidik -> PU -> PN 1 -> PN 2)
    const tglAkhirHanPenyidikFormatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TANGGAL_AKHIR_HAN_PENYIDIK) ? cleanInput.TANGGAL_AKHIR_HAN_PENYIDIK : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PENYIDIK) ? cleanInput.TGL_AKHIR_HAN_PENYIDIK : '') ||
      resolvedDetention.akhirHanPenyidikIso ||
      (detentionStageCfg.stage === 'SP_HAN' ? rawTglAkhirHan : '')
    );
    const tglMulaiJangHanPuFormatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_MULAI_JANG_HAN_PU) ? cleanInput.TGL_MULAI_JANG_HAN_PU : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_MULAI_JANG_HAN_PU) ? cleanInput.TANGGAL_MULAI_JANG_HAN_PU : '') ||
      resolvedDetention.mulaiHanPuIso ||
      (detentionStageCfg.stage === 'PU' ? rawTglMulaiHan : '')
    );
    const tglAkhirHanPuFormatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PU) ? cleanInput.TGL_AKHIR_HAN_PU : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_JANG_HAN_PU) ? cleanInput.TGL_AKHIR_JANG_HAN_PU : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_AKHIR_HAN_PU) ? cleanInput.TANGGAL_AKHIR_HAN_PU : '') ||
      resolvedDetention.akhirHanPuIso ||
      (detentionStageCfg.stage === 'PU' ? rawTglAkhirHan : '')
    );
    const tglMulaiJangHanPn1Formatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_MULAI_JANG_HAN_PN1) ? cleanInput.TGL_MULAI_JANG_HAN_PN1 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_MULAI_JANG_HAN_PN_1) ? cleanInput.TGL_MULAI_JANG_HAN_PN_1 : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_MULAI_JANG_HAN_PN1) ? cleanInput.TANGGAL_MULAI_JANG_HAN_PN1 : '') ||
      resolvedDetention.mulaiHanPn1Iso ||
      (detentionStageCfg.stage === 'PN1' ? rawTglMulaiHan : '')
    );
    const tglAkhirHanPn1Formatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PN1) ? cleanInput.TGL_AKHIR_HAN_PN1 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PN_1) ? cleanInput.TGL_AKHIR_HAN_PN_1 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_JANG_HAN_PN1) ? cleanInput.TGL_AKHIR_JANG_HAN_PN1 : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_AKHIR_HAN_PN1) ? cleanInput.TANGGAL_AKHIR_HAN_PN1 : '') ||
      resolvedDetention.akhirHanPn1Iso ||
      (detentionStageCfg.stage === 'PN1' ? rawTglAkhirHan : '')
    );
    const tglMulaiJangHanPn2Formatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_MULAI_JANG_HAN_PN2) ? cleanInput.TGL_MULAI_JANG_HAN_PN2 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_MULAI_JANG_HAN_PN_2) ? cleanInput.TGL_MULAI_JANG_HAN_PN_2 : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_MULAI_JANG_HAN_PN2) ? cleanInput.TANGGAL_MULAI_JANG_HAN_PN2 : '') ||
      resolvedDetention.mulaiHanPn2Iso ||
      (detentionStageCfg.stage === 'PN2' ? rawTglMulaiHan : '')
    );
    const tglAkhirHanPn2Formatted = formatTanggalIndonesia(
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PN2) ? cleanInput.TGL_AKHIR_HAN_PN2 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_HAN_PN_2) ? cleanInput.TGL_AKHIR_HAN_PN_2 : '') ||
      (!isPlaceholderVal(cleanInput.TGL_AKHIR_JANG_HAN_PN2) ? cleanInput.TGL_AKHIR_JANG_HAN_PN2 : '') ||
      (!isPlaceholderVal(cleanInput.TANGGAL_AKHIR_HAN_PN2) ? cleanInput.TANGGAL_AKHIR_HAN_PN2 : '') ||
      resolvedDetention.akhirHanPn2Iso ||
      (detentionStageCfg.stage === 'PN2' ? rawTglAkhirHan : '')
    );

    // Rujukan nomor & tanggal surat perintah penahanan & perpanjangan (PU, PN1, PN2) serta ketetapan Kejari/KPN dari arsip
    const effectiveNoSprinHan = noSprinHan || resolvedDetention.spHanDocNo || '';
    const effectiveTglSprinHan = tglSprinHan || resolvedDetention.spHanDocDateFormatted || '';

    const effectiveNoSprinHanKn = pickNonEmpty(
      noSprinHanKn,
      noPanjangHanKn,
      resolvedDetention.puDocNo
    );
    const effectiveTglSprinHanKn = pickNonEmpty(
      tglSprinHanKn,
      tglPanjangHanKn,
      resolvedDetention.puDocDateFormatted
    );
    const effectivePanjangHanKn = pickNonEmpty(
      !isPlaceholderVal(cleanInput.PANJANG_HAN_KN) ? cleanInput.PANJANG_HAN_KN : '',
      !isPlaceholderVal(cleanInput.panjang_han_kn) ? cleanInput.panjang_han_kn : '',
      noPanjangHanKn,
      resolvedDetention.panjangHanKnNo,
      effectiveNoSprinHanKn
    );

    const effectiveNoSprinHanPn1 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SPRIN_HAN_PN_1) ? cleanInput.NO_SPRIN_HAN_PN_1 : '',
      !isPlaceholderVal(cleanInput.no_sprin_han_pn_1) ? cleanInput.no_sprin_han_pn_1 : '',
      !isPlaceholderVal(cleanInput.NO_SPRIN_HAN_PN1) ? cleanInput.NO_SPRIN_HAN_PN1 : '',
      noTapHanPn1,
      activeSuspect?.no_perpanjangan_pn_1,
      activeSuspect?.no_sprin_han_pn_1,
      resolvedDetention.pn1DocNo
    );
    const effectiveTglSprinHanPn1 = formatTanggalIndonesia(
      pickNonEmpty(
        !isPlaceholderVal(cleanInput.TGL_SPRIN_HAN_PN_1) ? cleanInput.TGL_SPRIN_HAN_PN_1 : '',
        !isPlaceholderVal(cleanInput.tgl_sprin_han_pn_1) ? cleanInput.tgl_sprin_han_pn_1 : '',
        !isPlaceholderVal(cleanInput.TANGGAL_SPRIN_HAN_PN_1) ? cleanInput.TANGGAL_SPRIN_HAN_PN_1 : '',
        !isPlaceholderVal(cleanInput.TGL_SPRIN_HAN_PN1) ? cleanInput.TGL_SPRIN_HAN_PN1 : '',
        rawTglTapHanPn1,
        activeSuspect?.tgl_perpanjangan_pn_1,
        activeSuspect?.tgl_sprin_han_pn_1,
        resolvedDetention.pn1DocDateRaw
      )
    ) || tglTapHanPn1 || resolvedDetention.pn1DocDateFormatted || '';
    const effectiveTapHanPn1 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TAP_HAN_PN_1) ? cleanInput.TAP_HAN_PN_1 : '',
      !isPlaceholderVal(cleanInput.tap_han_pn_1) ? cleanInput.tap_han_pn_1 : '',
      noTapHanPn1,
      resolvedDetention.tapHanPn1No,
      effectiveNoSprinHanPn1
    );

    const effectiveNoSprinHanPn2 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SPRIN_HAN_PN_2) ? cleanInput.NO_SPRIN_HAN_PN_2 : '',
      !isPlaceholderVal(cleanInput.no_sprin_han_pn_2) ? cleanInput.no_sprin_han_pn_2 : '',
      !isPlaceholderVal(cleanInput.NO_SPRIN_HAN_PN2) ? cleanInput.NO_SPRIN_HAN_PN2 : '',
      noTapHanPn2,
      activeSuspect?.no_perpanjangan_pn_2,
      activeSuspect?.no_sprin_han_pn_2,
      resolvedDetention.pn2DocNo,
      (detentionStageCfg.stage === 'PN2' && detentionStageCfg.hasBa) ? effectiveNomorSurat : ''
    );
    const effectiveTglSprinHanPn2 = formatTanggalIndonesia(
      pickNonEmpty(
        !isPlaceholderVal(cleanInput.TGL_SPRIN_HAN_PN_2) ? cleanInput.TGL_SPRIN_HAN_PN_2 : '',
        !isPlaceholderVal(cleanInput.tgl_sprin_han_pn_2) ? cleanInput.tgl_sprin_han_pn_2 : '',
        !isPlaceholderVal(cleanInput.TANGGAL_SPRIN_HAN_PN_2) ? cleanInput.TANGGAL_SPRIN_HAN_PN_2 : '',
        !isPlaceholderVal(cleanInput.TGL_SPRIN_HAN_PN2) ? cleanInput.TGL_SPRIN_HAN_PN2 : '',
        rawTglTapHanPn2,
        activeSuspect?.tgl_perpanjangan_pn_2,
        activeSuspect?.tgl_sprin_han_pn_2,
        resolvedDetention.pn2DocDateRaw
      )
    ) || tglTapHanPn2 || resolvedDetention.pn2DocDateFormatted || ((detentionStageCfg.stage === 'PN2' && detentionStageCfg.hasBa) ? tanggalSurat : '');
    const effectiveTapHanPn2 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TAP_HAN_PN_2) ? cleanInput.TAP_HAN_PN_2 : '',
      !isPlaceholderVal(cleanInput.tap_han_pn_2) ? cleanInput.tap_han_pn_2 : '',
      noTapHanPn2,
      resolvedDetention.tapHanPn2No,
      effectiveNoSprinHanPn2
    );
    const effectiveTglPanjangHanKn = pickNonEmpty(tglPanjangHanKn, effectiveTglSprinHanKn);
    const effectiveTglTapHanPn1 = pickNonEmpty(tglTapHanPn1, effectiveTglSprinHanPn1);
    const effectiveTglTapHanPn2 = pickNonEmpty(tglTapHanPn2, effectiveTglSprinHanPn2);

    // Rujukan Surat Panggilan Tersangka (jika tersangka hadir menghadap penyidik lewat panggilan, bukan SP.Kap)
    const spglTskArchiveEntry = findLatestSuspectStageDoc(
      archivedDocs,
      (canon, rawUp) => canon === 'SPGL_TSK_1' || canon === 'SPGL_TSK_2' || rawUp.startsWith('SPGL_TSK'),
      targetSuspectForDetention
    );
    const noSpglTsk = pickNonEmpty(cleanInput.NO_SPGL_TSK, cleanInput.no_spgl_tsk, cleanInput.NOMOR_SPGL_TSK, spglTskArchiveEntry?.docNo);
    const rawTglSpglTsk = pickNonEmpty(cleanInput.TGL_SPGL_TSK, cleanInput.tgl_spgl_tsk, cleanInput.TANGGAL_SPGL_TSK, spglTskArchiveEntry?.rawDocDate);
    const tglSpglTsk = formatTanggalIndonesia(rawTglSpglTsk);

    const isPlaceholderTempatHan = (v) => !v || /^(\.{2,}|\u2026+|-|\s*)$/.test(String(v).trim()) || /rumah tahanan Negara \.{2,}/i.test(String(v));
    const latestKeluarHanRef = getDokumenRef(archivedDocs, ['SPRIN_KELUAR_HAN', 'SP_KELUAR_HAN', 'BA_KELUAR_HAN'], targetSuspectForDetention);
    const archivedTempatAkhirHan =
      (!isPlaceholderTempatHan(latestKeluarHanRef.metaObj?.TEMPAT_AKHIR_HAN) ? latestKeluarHanRef.metaObj.TEMPAT_AKHIR_HAN : '') ||
      (!isPlaceholderTempatHan(latestKeluarHanRef.metaObj?.TEMPAT_PENAHANAN) ? latestKeluarHanRef.metaObj.TEMPAT_PENAHANAN : '') ||
      (!isPlaceholderTempatHan(latestKeluarHanRef.metaObj?.TEMPAT_HAN) ? latestKeluarHanRef.metaObj.TEMPAT_HAN : '') ||
      (!isPlaceholderTempatHan(resolvedDetention.archivedTempatHan) ? resolvedDetention.archivedTempatHan : '');
    const rawTempatHanCandidate = pickNonEmpty(
      !isPlaceholderTempatHan(cleanInput.TEMPAT_PENAHANAN) ? cleanInput.TEMPAT_PENAHANAN : '',
      !isPlaceholderTempatHan(cleanInput.tempat_penahanan) ? cleanInput.tempat_penahanan : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN) ? cleanInput.TEMPAT_HAN : '',
      !isPlaceholderTempatHan(cleanInput.tempat_han) ? cleanInput.tempat_han : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PU) ? cleanInput.TEMPAT_HAN_PU : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_AKHIR_HAN) ? cleanInput.TEMPAT_AKHIR_HAN : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_RUTAN_HAN) ? cleanInput.TEMPAT_RUTAN_HAN : '',
      !isPlaceholderTempatHan(cleanInput.tempat_rutan_han) ? cleanInput.tempat_rutan_han : '',
      !isPlaceholderTempatHan(resolvedDetention.archivedTempatHan) ? resolvedDetention.archivedTempatHan : '',
      !isPlaceholderTempatHan(targetSuspectForDetention?.tempat_penahanan) ? targetSuspectForDetention.tempat_penahanan : '',
      !isPlaceholderTempatHan(targetSuspectForDetention?.tempat_han) ? targetSuspectForDetention.tempat_han : ''
    );
    const tempatHan = rawTempatHanCandidate || 'Rumah Tahanan Negara Polres Kolaka Timur';
    const tempatHanPu = pickNonEmpty(
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PU) ? cleanInput.TEMPAT_HAN_PU : '',
      !isPlaceholderTempatHan(cleanInput.tempat_han_pu) ? cleanInput.tempat_han_pu : '',
      tempatHan
    );
    const tempatHanPn1 = pickNonEmpty(
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PN1) ? cleanInput.TEMPAT_HAN_PN1 : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PN_1) ? cleanInput.TEMPAT_HAN_PN_1 : '',
      tempatHan
    );
    const tempatHanPn2 = pickNonEmpty(
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PN2) ? cleanInput.TEMPAT_HAN_PN2 : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_HAN_PN_2) ? cleanInput.TEMPAT_HAN_PN_2 : '',
      tempatHan
    );
    const tempatAkhirHan = pickNonEmpty(
      !isPlaceholderTempatHan(cleanInput.TEMPAT_AKHIR_HAN) ? cleanInput.TEMPAT_AKHIR_HAN : '',
      !isPlaceholderTempatHan(cleanInput.tempat_akhir_han) ? cleanInput.tempat_akhir_han : '',
      !isPlaceholderTempatHan(cleanInput.TEMPAT_AKHIR_PENAHANAN) ? cleanInput.TEMPAT_AKHIR_PENAHANAN : '',
      archivedTempatAkhirHan,
      tempatHan
    );

    // Blok B: Waktu BA Penahanan (HARI_BA_HAN / HARI_HAN, TANGGAL_BA_HAN / TANGGAL_HAN, BULAN_BA_HAN / BULAN_HAN, TAHUN_BA_HAN / TAHUN_HAN, TERBILANG_TAHUN_BA_HAN / TERBILANG_TAHUN_HAN, JAM_BA_HAN / JAM_HAN)
    const rawTglBaHanInput = pickNonEmpty(
      cleanInput.TANGGAL_BA_HAN_DATE,
      cleanInput.tanggal_ba_han_date,
      !isPlaceholderVal(cleanInput.TANGGAL_BA_HAN) && toIsoDateString(cleanInput.TANGGAL_BA_HAN) ? cleanInput.TANGGAL_BA_HAN : '',
      !isPlaceholderVal(cleanInput.TANGGAL_HAN) && toIsoDateString(cleanInput.TANGGAL_HAN) ? cleanInput.TANGGAL_HAN : '',
      !isPlaceholderVal(cleanInput.tanggal_han) && toIsoDateString(cleanInput.tanggal_han) ? cleanInput.tanggal_han : '',
      !isPlaceholderVal(cleanInput.TGL_HAN) && toIsoDateString(cleanInput.TGL_HAN) ? cleanInput.TGL_HAN : ''
    );
    const rawTglHan = rawTglBaHanInput || activeRawDate || rawTglMulaiHan || '';
    const parsedHan = parseDateParts(rawTglHan);
    const hariHan = (!isPlaceholderVal(cleanInput.HARI_BA_HAN) && !rawTglBaHanInput && parsedHan.hari === '')
      ? String(cleanInput.HARI_BA_HAN).trim()
      : ((!isPlaceholderVal(cleanInput.HARI_HAN) && !rawTglBaHanInput && parsedHan.hari === '')
        ? String(cleanInput.HARI_HAN).trim()
        : (parsedHan.hari || parsedActiveDate.hari || ''));
    const tglHan = (!isPlaceholderVal(cleanInput.TANGGAL_BA_HAN) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_BA_HAN).trim()) && !rawTglBaHanInput)
      ? String(parseInt(cleanInput.TANGGAL_BA_HAN, 10))
      : ((!isPlaceholderVal(cleanInput.TANGGAL_HAN) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_HAN).trim()) && !rawTglBaHanInput)
        ? String(parseInt(cleanInput.TANGGAL_HAN, 10))
        : (parsedHan.tanggal || parsedActiveDate.tanggal || ''));
    const bulanHan = (!isPlaceholderVal(cleanInput.BULAN_BA_HAN) && !rawTglBaHanInput && parsedHan.bulan === '')
      ? String(cleanInput.BULAN_BA_HAN).trim()
      : ((!isPlaceholderVal(cleanInput.BULAN_HAN) && !rawTglBaHanInput && parsedHan.bulan === '')
        ? String(cleanInput.BULAN_HAN).trim()
        : (parsedHan.bulan || parsedActiveDate.bulan || ''));
    const tahunHan = parsedHan.tahun
      || (!isPlaceholderVal(cleanInput.TAHUN_BA_HAN) ? String(cleanInput.TAHUN_BA_HAN).trim() : '')
      || (!isPlaceholderVal(cleanInput.TAHUN_HAN) ? String(cleanInput.TAHUN_HAN).trim() : '')
      || parsedActiveDate.tahun
      || String(new Date().getFullYear());
    const terbilangTahunHan = tahunKeTerbilang(Number(tahunHan)) || parsedHan.terbilangTahun || parsedActiveDate.terbilangTahun || '';
    const tglLengkapHan = parsedHan.tanggalLengkap || (rawTglHan ? formatTanggalIndonesia(rawTglHan) : '');
    const rawJamBaHanInput = pickNonEmpty(
      cleanInput.JAM_BA_HAN_TIME,
      cleanInput.jam_ba_han_time,
      !isPlaceholderVal(cleanInput.JAM_BA_HAN) ? cleanInput.JAM_BA_HAN : '',
      !isPlaceholderVal(cleanInput.JAM_HAN) ? cleanInput.JAM_HAN : '',
      !isPlaceholderVal(cleanInput.jam_han) ? cleanInput.jam_han : ''
    ) || (isHanTemplate ? '09:00' : '');
    const jamHan = formatJamPolri(rawJamBaHanInput) || (isHanTemplate ? '09.00' : '');

    // Waktu BA Perpanjangan Penahanan PU (14.2) + Antisipasi PN 1 (14.4) & PN 2 (14.6)
    const buildHanStageBaTags = (stageKey, stageEnum) => {
      const explicitDate = pickNonEmpty(
        cleanInput[`TANGGAL_${stageKey}_DATE`],
        cleanInput[`tanggal_${stageKey.toLowerCase()}_date`],
        !isPlaceholderVal(cleanInput[`TANGGAL_${stageKey}_ISO`]) ? cleanInput[`TANGGAL_${stageKey}_ISO`] : '',
        !isPlaceholderVal(cleanInput[`TANGGAL_BA_${stageKey}`]) && toIsoDateString(cleanInput[`TANGGAL_BA_${stageKey}`]) ? cleanInput[`TANGGAL_BA_${stageKey}`] : '',
        !isPlaceholderVal(cleanInput[`TANGGAL_${stageKey}`]) && toIsoDateString(cleanInput[`TANGGAL_${stageKey}`]) ? cleanInput[`TANGGAL_${stageKey}`] : '',
        !isPlaceholderVal(cleanInput[`TGL_${stageKey}`]) && toIsoDateString(cleanInput[`TGL_${stageKey}`]) ? cleanInput[`TGL_${stageKey}`] : '',
        detentionStageCfg.stage === stageEnum ? rawTglBaHanInput : ''
      );
      const explicitTime = pickNonEmpty(
        cleanInput[`JAM_${stageKey}_TIME`],
        cleanInput[`jam_${stageKey.toLowerCase()}_time`],
        !isPlaceholderVal(cleanInput[`JAM_BA_${stageKey}`]) ? cleanInput[`JAM_BA_${stageKey}`] : '',
        !isPlaceholderVal(cleanInput[`JAM_${stageKey}`]) ? cleanInput[`JAM_${stageKey}`] : '',
        detentionStageCfg.stage === stageEnum ? rawJamBaHanInput : ''
      ) || rawJamBaHanInput;
      const computed = buildWaktuBATags(explicitDate || rawTglHan, explicitTime, stageKey, activeRawDate);
      return {
        [`HARI_${stageKey}`]: (!isPlaceholderVal(cleanInput[`HARI_${stageKey}`]) && !explicitDate)
          ? String(cleanInput[`HARI_${stageKey}`]).trim()
          : (computed[`HARI_${stageKey}`] || hariHan || parsedActiveDate.hari || ''),
        [`TANGGAL_${stageKey}`]: (!isPlaceholderVal(cleanInput[`TANGGAL_${stageKey}`]) && /^\d{1,2}$/.test(String(cleanInput[`TANGGAL_${stageKey}`]).trim()) && !explicitDate)
          ? String(parseInt(cleanInput[`TANGGAL_${stageKey}`], 10))
          : (computed[`TANGGAL_${stageKey}`] || tglHan || parsedActiveDate.tanggal || ''),
        [`BULAN_${stageKey}`]: (!isPlaceholderVal(cleanInput[`BULAN_${stageKey}`]) && !explicitDate)
          ? String(cleanInput[`BULAN_${stageKey}`]).trim()
          : (computed[`BULAN_${stageKey}`] || bulanHan || parsedActiveDate.bulan || ''),
        [`TAHUN_${stageKey}`]: computed[`TAHUN_${stageKey}`] || tahunHan || parsedActiveDate.tahun || '',
        [`TERBILANG_TAHUN_${stageKey}`]: computed[`TERBILANG_TAHUN_${stageKey}`] || terbilangTahunHan || '',
        [`JAM_${stageKey}`]: computed[`JAM_${stageKey}`] || jamHan || ''
      };
    };
    const waktuHanPuTags = buildHanStageBaTags('HAN_PU', 'PU');
    const waktuHanPn1Tags = buildHanStageBaTags('HAN_PN1', 'PN1');
    const waktuHanPn2Tags = buildHanStageBaTags('HAN_PN2', 'PN2');

    // Resolusi 2 Saksi BA (12 tag reusable untuk 10.2 & Tahap 2 + Jabatan Saksi Penggeledahan)
    const penggeledahanCfg = getPenggeledahanConfig(canonicalTplCode || tplCode, tplName);
    const tahap8CfgForSaksi = getTahap8Config(canonicalTplCode || tplCode, tplName);
    const geledahStatePayload = extractCaseGeledahRefs(archivedDocs, activeCase);
    const rawSaksiListPayload = [
      ...(Array.isArray(activeCase?.saksi_list) ? activeCase.saksi_list : []),
      ...(Array.isArray(activeCase?.references?.saksi_list) ? activeCase.references.saksi_list : []),
      ...(Array.isArray(activeCase?.saksi) ? activeCase.saksi : []),
      ...(Array.isArray(suspectsList) ? suspectsList.filter(s => s && s.status === 'saksi') : [])
    ];
    const cleanSaksiPoolPayload = deduplicateSubjectRecords(rawSaksiListPayload, 'Saksi');
    const resolveSaksiBaSlot = (num) => {
      // Pada seluruh keluarga BA Hak (Tahap 8), Saksi 1 & Saksi 2 WAJIB 100% bersumber dari
      // kartu Saksi Pendamping operator (Personel Polri / Saksi Sipil) — DILARANG fallback ke saksi perkara.
      const suppressPoolFallback = Boolean(tahap8CfgForSaksi.isTahap8Doc);
      const sObj = suppressPoolFallback
        ? null
        : (cleanInput[`__SAKSI_BA_${num}__`] && typeof cleanInput[`__SAKSI_BA_${num}__`] === 'object'
          ? normalizeSubjectRecord(cleanInput[`__SAKSI_BA_${num}__`], num - 1, 'Saksi')
          : (cleanSaksiPoolPayload[num - 1] ? normalizeSubjectRecord(cleanSaksiPoolPayload[num - 1], num - 1, 'Saksi') : null));
      const valOrFallback = (keys, geledahVal = '', objVal = '') => {
        for (const k of keys) {
          const v = cleanInput[k] ?? cleanInput[k.toLowerCase()];
          if (!isPlaceholderVal(v)) return String(v).trim();
        }
        if (penggeledahanCfg.isPenggeledahanDoc && !isPlaceholderVal(geledahVal)) {
          return String(geledahVal).trim();
        }
        return !isPlaceholderVal(objVal) ? String(objVal).trim() : '';
      };
      const nama = valOrFallback([`NAMA_SAKSI_${num}`, `NAMA_SAKSI_${num}_BA`, `SAKSI_${num}_NAMA`], geledahStatePayload[`NAMA_SAKSI_${num}`], sObj?.nama);
      const nik = valOrFallback([`NIK_SAKSI_${num}`, `SAKSI_${num}_NIK`], geledahStatePayload[`NIK_SAKSI_${num}`], sObj?.nik);
      const ttl = valOrFallback([`TTL_SAKSI_${num}`, `TTL_SAKSI_${num}_BA`, `SAKSI_${num}_TTL`], geledahStatePayload[`TTL_SAKSI_${num}`], sObj?.ttl);
      const pekerjaan = valOrFallback([`PEKERJAAN_SAKSI_${num}`, `KERJA_SAKSI_${num}`, `PEKERJAAN_SAKSI_${num}_BA`, `KERJA_SAKSI_${num}_BA`, `SAKSI_${num}_PEKERJAAN`, `SAKSI_${num}_KERJA`], geledahStatePayload[`PEKERJAAN_SAKSI_${num}`], sObj?.pekerjaan);
      const jabatan = valOrFallback([`JABATAN_SAKSI_${num}`, `SAKSI_${num}_JABATAN`], geledahStatePayload[`JABATAN_SAKSI_${num}`], sObj?.jabatan);
      const kewarganegaraan = valOrFallback([`KEWARGANEGARAAN_SAKSI_${num}`, `KEWARGANEGARAAN_SAKSI_${num}_BA`, `SAKSI_${num}_KEWARGANEGARAAN`], geledahStatePayload[`KEWARGANEGARAAN_SAKSI_${num}`], suppressPoolFallback ? '' : (sObj?.kewarganegaraan || (nama ? 'Indonesia' : '')));
      const agama = valOrFallback([`AGAMA_SAKSI_${num}`, `AGAMA_SAKSI_${num}_BA`, `SAKSI_${num}_AGAMA`], geledahStatePayload[`AGAMA_SAKSI_${num}`], suppressPoolFallback ? '' : (sObj?.agama || (nama ? 'Islam' : '')));
      const alamat = valOrFallback([`ALAMAT_SAKSI_${num}`, `ALAMAT_SAKSI_${num}_BA`, `SAKSI_${num}_ALAMAT`], geledahStatePayload[`ALAMAT_SAKSI_${num}`], sObj?.alamat);
      return { nama, nik, ttl, pekerjaan, jabatan, kewarganegaraan, agama, alamat };
    };
    const saksiBa1 = resolveSaksiBaSlot(1);
    const saksiBa2 = resolveSaksiBaSlot(2);

    // 24 Tag Kelompok Penggeledahan (Tahap 2)
    const sprinGeledahRefPayload = getDokumenRef(archivedDocs, [
      'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
      '02_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK',
      'SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN',
      '05_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN'
    ]);
    const izinGeledahRefPayload = getDokumenRef(archivedDocs, [
      'SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN',
      '04_SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN',
      'S-15.5'
    ]);
    const isActiveSprinRumahGeledah =
      penggeledahanCfg.subtype === '02_RUMAH_MENDESAK' ||
      penggeledahanCfg.subtype === '05_RUMAH_IZIN_PN';
    const rawTglGeledahInput = pickNonEmpty(
      cleanInput.TANGGAL_GELEDAH_DATE,
      cleanInput.tanggal_geledah_date,
      !isPlaceholderVal(cleanInput.TANGGAL_GELEDAH_ISO) ? cleanInput.TANGGAL_GELEDAH_ISO : '',
      !isPlaceholderVal(cleanInput.TANGGAL_GELEDAH) && (toIsoDateString(cleanInput.TANGGAL_GELEDAH) || /\d{4}|[A-Za-z]{3,}/.test(String(cleanInput.TANGGAL_GELEDAH)))
        ? cleanInput.TANGGAL_GELEDAH : '',
      !isPlaceholderVal(cleanInput.TGL_GELEDAH) && (toIsoDateString(cleanInput.TGL_GELEDAH) || /\d{4}|[A-Za-z]{3,}/.test(String(cleanInput.TGL_GELEDAH)))
        ? cleanInput.TGL_GELEDAH : '',
      geledahStatePayload.TANGGAL_GELEDAH_DATE,
      geledahStatePayload.TANGGAL_GELEDAH_ISO,
      sprinGeledahRefPayload.metaObj?.TANGGAL_GELEDAH_DATE,
      sprinGeledahRefPayload.rawDate
    );
    const rawJamGeledahInput = pickNonEmpty(
      cleanInput.JAM_GELEDAH_TIME,
      cleanInput.jam_geledah_time,
      !isPlaceholderVal(cleanInput.JAM_GELEDAH) ? cleanInput.JAM_GELEDAH : '',
      !isPlaceholderVal(cleanInput.jam_geledah) ? cleanInput.jam_geledah : '',
      geledahStatePayload.JAM_GELEDAH_TIME,
      geledahStatePayload.JAM_GELEDAH,
      sprinGeledahRefPayload.metaObj?.JAM_GELEDAH_TIME
    ) || (penggeledahanCfg.needsWaktuBA ? '10:00' : '');
    const waktuGeledahTags = buildWaktuBATags(rawTglGeledahInput, rawJamGeledahInput, 'GELEDAH', activeRawDate);
    const hariGeledah = (!isPlaceholderVal(cleanInput.HARI_GELEDAH) && !rawTglGeledahInput)
      ? String(cleanInput.HARI_GELEDAH).trim()
      : (waktuGeledahTags.HARI_GELEDAH || parsedActiveDate.hari || '');
    const tglGeledah = (!isPlaceholderVal(cleanInput.TANGGAL_GELEDAH) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_GELEDAH).trim()) && !rawTglGeledahInput)
      ? String(parseInt(cleanInput.TANGGAL_GELEDAH, 10))
      : (waktuGeledahTags.TANGGAL_GELEDAH || parsedActiveDate.tanggal || '');
    const bulanGeledah = (!isPlaceholderVal(cleanInput.BULAN_GELEDAH) && !rawTglGeledahInput)
      ? String(cleanInput.BULAN_GELEDAH).trim()
      : (waktuGeledahTags.BULAN_GELEDAH || parsedActiveDate.bulan || '');
    const tahunGeledah = waktuGeledahTags.TAHUN_GELEDAH ||
      (!isPlaceholderVal(cleanInput.TAHUN_GELEDAH) ? String(cleanInput.TAHUN_GELEDAH).trim() : '') ||
      parsedActiveDate.tahun ||
      String(new Date().getFullYear());
    const terbilangTahunGeledah = waktuGeledahTags.TERBILANG_TAHUN_GELEDAH ||
      tahunKeTerbilang(Number(tahunGeledah)) ||
      parsedActiveDate.terbilangTahun ||
      '';
    const jamGeledah = waktuGeledahTags.JAM_GELEDAH || (penggeledahanCfg.needsWaktuBA ? '10.00' : '');

    const lokasiGeledah = pickNonEmpty(
      !isPlaceholderVal(cleanInput.LOKASI_GELEDAH) ? cleanInput.LOKASI_GELEDAH : '',
      !isPlaceholderVal(cleanInput.lokasi_geledah) ? cleanInput.lokasi_geledah : '',
      geledahStatePayload.LOKASI_GELEDAH
    );
    const uraianHasilGeledah = pickNonEmpty(
      !isPlaceholderVal(cleanInput.URAIAN_HASIL_GELEDAH) ? cleanInput.URAIAN_HASIL_GELEDAH : '',
      !isPlaceholderVal(cleanInput.uraian_hasil_geledah) ? cleanInput.uraian_hasil_geledah : '',
      geledahStatePayload.URAIAN_HASIL_GELEDAH
    );
    const noSprinGeledah = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SPRIN_GELEDAH) ? cleanInput.NO_SPRIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.no_sprin_geledah) ? cleanInput.no_sprin_geledah : '',
      isActiveSprinRumahGeledah ? effectiveNomorSurat : '',
      sprinGeledahRefPayload.docNo,
      geledahStatePayload.NO_SPRIN_GELEDAH
    );
    const tglSprinGeledah = formatTanggalIndonesia(pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SPRIN_GELEDAH) ? cleanInput.TGL_SPRIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.tgl_sprin_geledah) ? cleanInput.tgl_sprin_geledah : '',
      isActiveSprinRumahGeledah ? effectiveTanggalSurat : '',
      sprinGeledahRefPayload.rawDate || sprinGeledahRefPayload.formattedDate,
      geledahStatePayload.TGL_SPRIN_GELEDAH
    ));
    const tglBaGeledah = formatTanggalIndonesia(pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_BA_GELEDAH) ? cleanInput.TGL_BA_GELEDAH : '',
      !isPlaceholderVal(cleanInput.tgl_ba_geledah) ? cleanInput.tgl_ba_geledah : '',
      rawTglGeledahInput,
      sprinGeledahRefPayload.metaObj?.TANGGAL_GELEDAH_DATE,
      sprinGeledahRefPayload.rawDate,
      geledahStatePayload.TGL_BA_GELEDAH
    ));
    const noSuratIzinGeledah = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_SURAT_IZIN_GELEDAH) ? cleanInput.NO_SURAT_IZIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.no_surat_izin_geledah) ? cleanInput.no_surat_izin_geledah : '',
      penggeledahanCfg.subtype === '04_IZIN_KPN' ? effectiveNomorSurat : '',
      izinGeledahRefPayload.docNo,
      geledahStatePayload.NO_SURAT_IZIN_GELEDAH
    );
    const tglSuratIzinGeledah = formatTanggalIndonesia(pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SURAT_IZIN_GELEDAH) ? cleanInput.TGL_SURAT_IZIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.tgl_surat_izin_geledah) ? cleanInput.tgl_surat_izin_geledah : '',
      penggeledahanCfg.subtype === '04_IZIN_KPN' ? effectiveTanggalSurat : '',
      izinGeledahRefPayload.rawDate || izinGeledahRefPayload.formattedDate,
      geledahStatePayload.TGL_SURAT_IZIN_GELEDAH
    ));
    const noTapIzinGeledah = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_TAP_IZIN_GELEDAH) ? cleanInput.NO_TAP_IZIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.no_tap_izin_geledah) ? cleanInput.no_tap_izin_geledah : '',
      geledahStatePayload.NO_TAP_IZIN_GELEDAH
    );
    const tglTapIzinGeledah = formatTanggalIndonesia(pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_TAP_IZIN_GELEDAH) ? cleanInput.TGL_TAP_IZIN_GELEDAH : '',
      !isPlaceholderVal(cleanInput.tgl_tap_izin_geledah) ? cleanInput.tgl_tap_izin_geledah : '',
      geledahStatePayload.TGL_TAP_IZIN_GELEDAH
    ));
    const pickPenghuniField = (keyUpper) => pickNonEmpty(
      !isPlaceholderVal(cleanInput[keyUpper]) ? cleanInput[keyUpper] : '',
      !isPlaceholderVal(cleanInput[keyUpper.toLowerCase()]) ? cleanInput[keyUpper.toLowerCase()] : '',
      geledahStatePayload[keyUpper]
    );
    const namaPenghuniGeledah = pickPenghuniField('NAMA_PENGHUNI_GELEDAH');
    const nikPenghuniGeledah = pickPenghuniField('NIK_PENGHUNI_GELEDAH');
    const ttlPenghuniGeledah = pickPenghuniField('TTL_PENGHUNI_GELEDAH');
    const pekerjaanPenghuniGeledah = pickPenghuniField('PEKERJAAN_PENGHUNI_GELEDAH');
    const kewarganegaraanPenghuniGeledah = pickPenghuniField('KEWARGANEGARAAN_PENGHUNI_GELEDAH');
    const agamaPenghuniGeledah = pickPenghuniField('AGAMA_PENGHUNI_GELEDAH');
    const alamatPenghuniGeledah = pickPenghuniField('ALAMAT_PENGHUNI_GELEDAH');

    // C.2b. TAG BARU KELOMPOK PENANGGUHAN & PENGALIHAN JENIS PENAHANAN (06 s.d. 13 — 52 TAG)
    const penangguhanAlihCfgPayload = getPenangguhanAlihConfig(tplCode || canonicalTplCode, tplName);
    const penangguhanAlihPayloadTags = resolvePenangguhanAlihTagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      targetSuspect: targetSuspectForDetention,
      penangguhanCfg: penangguhanAlihCfgPayload,
      effectiveNomorSurat,
      effectiveTanggalSurat,
      activeRawDate,
      forFormUi: false
    });
    const penangguhanAlihEntries = Object.entries(penangguhanAlihPayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2c. TAG BARU KELOMPOK RAWAT INAP, PEMBANTARAN, PENAHANAN LANJUTAN & MELARIKAN DIRI (14 s.d. 22 — 49 TAG)
    const pembantaranLanjutanCfgPayload = getPembantaranLanjutanConfig(tplCode || canonicalTplCode, tplName);
    const pembantaranLanjutanPayloadTags = resolvePembantaranLanjutanTagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      targetSuspect: targetSuspectForDetention,
      pembantaranCfg: pembantaranLanjutanCfgPayload,
      effectiveNomorSurat,
      effectiveTanggalSurat,
      activeRawDate,
      forFormUi: false
    });
    const pembantaranLanjutanEntries = Object.entries(pembantaranLanjutanPayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // Jembatan 3 tag shared (TGL_MULAI_HAN_LANJUTAN, TGL_AKHIR_HAN_LANJUTAN, SISA_HARI_HAN) bila diisi lewat state Tahap 4 (20/21)
    const pemLanjSavedPayload = extractCasePembantaranLanjutanRefs(archivedDocs, activeCase, targetSuspectForDetention);
    const pickNonPlaceholderStr = (v) => (v !== undefined && v !== null && !isPlaceholderVal(v) ? String(v).trim() : '');
    const mergedMulaiHanLanj = pickNonPlaceholderStr(cleanInput.TGL_MULAI_HAN_LANJUTAN || cleanInput.tgl_mulai_han_lanjutan)
      || (penangguhanAlihEntries.TGL_MULAI_HAN_LANJUTAN ? '' : pickNonPlaceholderStr(pemLanjSavedPayload.TGL_MULAI_HAN_LANJUTAN));
    const mergedAkhirHanLanj = pickNonPlaceholderStr(cleanInput.TGL_AKHIR_HAN_LANJUTAN || cleanInput.tgl_akhir_han_lanjutan)
      || (penangguhanAlihEntries.TGL_AKHIR_HAN_LANJUTAN ? '' : pickNonPlaceholderStr(pemLanjSavedPayload.TGL_AKHIR_HAN_LANJUTAN));
    if (!penangguhanAlihEntries.TGL_MULAI_HAN_LANJUTAN && mergedMulaiHanLanj) {
      const fMul = formatTanggalIndonesia(mergedMulaiHanLanj);
      penangguhanAlihEntries.TGL_MULAI_HAN_LANJUTAN = fMul;
      penangguhanAlihEntries.tgl_mulai_han_lanjutan = fMul;
    }
    if (!penangguhanAlihEntries.TGL_AKHIR_HAN_LANJUTAN && mergedAkhirHanLanj) {
      const fAkh = formatTanggalIndonesia(mergedAkhirHanLanj);
      penangguhanAlihEntries.TGL_AKHIR_HAN_LANJUTAN = fAkh;
      penangguhanAlihEntries.tgl_akhir_han_lanjutan = fAkh;
    }
    if (!penangguhanAlihEntries.SISA_HARI_HAN) {
      const calcSisaFallback = pickNonPlaceholderStr(pemLanjSavedPayload.SISA_HARI_HAN)
        || hitungLamaHariInklusif(mergedMulaiHanLanj, mergedAkhirHanLanj);
      if (calcSisaFallback) {
        penangguhanAlihEntries.SISA_HARI_HAN = calcSisaFallback;
        penangguhanAlihEntries.sisa_hari_han = calcSisaFallback;
      }
    }

    // C.2d. TAG BARU KELOMPOK PENGHENTIAN PENYIDIKAN & KEADILAN RESTORATIF (23 s.d. 34 — 8 TAG + SP3/PRAPID SYNC)
    const penghentianRjCfgPayload = getPenghentianRjConfig(tplCode || canonicalTplCode, tplName);
    const penghentianRjPayloadTags = resolvePenghentianRjTagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      penghentianCfg: penghentianRjCfgPayload,
      effectiveNomorSurat,
      effectiveTanggalSurat,
      fallbackRawGelarPerkara: rawTglGelarPerkara || tanggalGelarPerkara || '',
      forFormUi: false
    });
    const penghentianRjEntries = Object.entries(penghentianRjPayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2e. KELOMPOK TAHAP 6 (11 DOKUMEN TAMBAHAN & 120+ TAG BARU)
    const tahap6CfgPayload = getTahap6Config(tplCode || canonicalTplCode, tplName);
    const rawSelectedForT6 = selectedSubjectsArg.length > 0
      ? selectedSubjectsArg
      : (Array.isArray(cleanInput.__SELECTED_SUBJECTS__) && cleanInput.__SELECTED_SUBJECTS__.length > 0
        ? cleanInput.__SELECTED_SUBJECTS__
        : (Array.isArray(formValues?.__SELECTED_SUBJECTS__) ? formValues.__SELECTED_SUBJECTS__ : []));
    const selectedSaksiPrimaryPayload = (
      rawSelectedForT6.length > 0 &&
      (rawSelectedForT6[0]?._category === 'SAKSI' || rawSelectedForT6[0]?.status === 'saksi')
    )
      ? normalizeSubjectRecord(enrichSubjectWithPool(rawSelectedForT6[0], cleanSaksiPoolPayload), 0, 'Saksi')
      : null;
    const korbanPelaporPoolPayload = [
      ...(activeVictim ? [activeVictim] : []),
      ...(Array.isArray(victimsList) ? victimsList : []),
      ...(Array.isArray(activeCase?.victims) ? activeCase.victims : []),
      ...(Array.isArray(activeCase?.references?.victims) ? activeCase.references.victims : []),
      ...(Array.isArray(activeCase?.pelapor_list) ? activeCase.pelapor_list : []),
      ...(Array.isArray(activeCase?.references?.pelapor_list) ? activeCase.references.pelapor_list : []),
      ...(Array.isArray(suspectsList) ? suspectsList.filter(s => s && (s.status === 'pelapor' || s.status === 'korban')) : [])
    ];
    const tahap6PayloadTags = resolveTahap6TagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      targetSuspect: targetSuspectForDetention,
      allSubjects: {
        korban: korbanPelaporPoolPayload,
        pelapor: korbanPelaporPoolPayload,
        saksi: cleanSaksiPoolPayload
      },
      primarySaksiObj: selectedSaksiPrimaryPayload,
      tahap6Cfg: tahap6CfgPayload,
      activeRawDate,
      forFormUi: false
    });
    const tahap6Entries = Object.entries(tahap6PayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2f. KELOMPOK TAHAP 7 (KLARIFIKASI, SP2HP, DPO & DPB — 15 DOKUMEN & 88 TAG BARU)
    const tahap7CfgPayload = getTahap7Config(tplCode || canonicalTplCode, tplName);
    const tahap7PayloadTags = resolveTahap7TagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      targetSuspect: targetSuspectForDetention,
      tahap7Cfg: tahap7CfgPayload,
      effectiveNomorSurat,
      effectiveTanggalSurat,
      activeRawDate,
      forFormUi: false
    });
    const tahap7Entries = Object.entries(tahap7PayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2g. KELOMPOK TAHAP 8 (7 BERITA ACARA HAK S-38.3 — 10 TAG BARU)
    const tahap8CfgPayload = getTahap8Config(tplCode || canonicalTplCode, tplName);
    const tahap8PayloadTags = resolveTahap8TagValues({
      cleanInput,
      archivedDocs,
      activeCase,
      targetSuspect: targetSuspectForDetention,
      tahap8Cfg: tahap8CfgPayload,
      activeRawDate,
      forFormUi: false
    });
    const tahap8Entries = Object.entries(tahap8PayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2h. 5 VARIAN SPDP BARU (KORPORASI, TANPA TSK, KEMBALI P-20, LANJUTAN TSK & KORP)
    const spdpVarianCfgPayload = getSpdpVarianConfig(tplCode || canonicalTplCode, tplName);
    const spdpVarianPayloadTags = resolveSpdpVarianTagValues({
      templateCode: tplCode || canonicalTplCode,
      templateTitle: tplName,
      activeCase,
      cleanInput,
      archivedDocs,
      activeRawDate,
      forFormUi: false
    });
    const spdpVarianEntries = Object.entries(spdpVarianPayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // C.2i. PAKET 12 DOKUMEN RJ & SP3 TERVERIFIKASI + 10-BUTIR PELAPOR
    const rjSp3CfgPayload = getRjSp3BatchConfig(tplCode || canonicalTplCode, tplName);
    const rjSp3PayloadTags = resolveRjSp3BatchTagValues({
      templateCode: tplCode || canonicalTplCode,
      templateTitle: tplName,
      activeCase,
      cleanInput,
      archivedDocs,
      activeRawDate,
      effectiveNomorSurat,
      effectiveTanggalSurat,
      forFormUi: false
    });
    const hasExplicitOrCasePelaporJk = Boolean(
      cleanInput.JENIS_KELAMIN_PELAPOR ||
      cleanInput.jenis_kelamin_pelapor ||
      cleanInput.PELAPOR_JK ||
      extractPelaporProfileFromCase(activeCase).jenis_kelamin
    );
    const rjSp3Entries = Object.entries(rjSp3PayloadTags).reduce((acc, [pk, pv]) => {
      if (pk === 'JENIS_KELAMIN_PELAPOR' && !rjSp3CfgPayload.isRjSp3Doc && !hasExplicitOrCasePelaporJk) {
        return acc;
      }
      if (rjSp3CfgPayload.isRjSp3Doc || pv !== '') {
        acc[pk] = pv;
        acc[pk.toLowerCase()] = pv;
      }
      return acc;
    }, {});

    // C.2j. MODUL PENYITAAN TERPADU S-17 (S-17.1 STP, S-17.2 BA_PENYITAAN, S-17.3 PERMOHONAN_PERSETUJUAN_SITA)
    const penyitaanS17CfgPayload = getPenyitaanS17Config(tplCode || canonicalTplCode, tplName);
    const penyitaanS17PayloadTags = penyitaanS17CfgPayload.isPenyitaanS17Doc
      ? resolvePenyitaanS17TagValues({
          templateCode: tplCode || canonicalTplCode,
          templateTitle: tplName,
          activeCase,
          cleanInput,
          archivedDocs,
          activeRawDate,
          effectiveNomorSurat: effectiveNomorSurat || nomorSurat || '',
          effectiveTanggalSurat,
          forFormUi: false
        })
      : {};
    const penyitaanS17Entries = Object.entries(penyitaanS17PayloadTags).reduce((acc, [pk, pv]) => {
      acc[pk] = pv;
      acc[pk.toLowerCase()] = pv;
      return acc;
    }, {});

    // Blok C: Waktu Pelaksanaan Penahanan -> {WAKTU_HAN} / {WAKTU_PENAHANAN}
    const rawTglPelaksanaanHan = pickNonEmpty(
      cleanInput.TANGGAL_PELAKSANAAN_HAN,
      cleanInput.tanggal_pelaksanaan_han
    ) || rawTglMulaiHan || activeRawDate;
    const parsedPelaksanaanHan = parseDateParts(rawTglPelaksanaanHan);
    const hariPelaksanaanHan = parsedPelaksanaanHan.hari || hariHan || parsedActiveDate.hari || '';
    const tglPelaksanaanHanFormatted = formatTanggalIndonesia(rawTglPelaksanaanHan) || parsedPelaksanaanHan.tanggalLengkap || tglMulaiHanFormatted || tanggalSurat || '';
    const rawJamPelaksanaanHan = pickNonEmpty(
      cleanInput.JAM_PELAKSANAAN_HAN_TIME,
      cleanInput.jam_pelaksanaan_han_time,
      cleanInput.JAM_PENAHANAN_TIME,
      cleanInput.jam_penahanan_time
    ) || '08:30';
    const jamPelaksanaanHanFormatted = formatJamPolri(rawJamPelaksanaanHan) || '08.30';
    const hasExplicitPelaksanaanHanInputs = Boolean(
      cleanInput.TANGGAL_PELAKSANAAN_HAN ||
      cleanInput.tanggal_pelaksanaan_han ||
      cleanInput.JAM_PELAKSANAAN_HAN_TIME ||
      cleanInput.jam_pelaksanaan_han_time
    );
    const customWaktuHanRaw = pickNonEmpty(cleanInput.WAKTU_HAN, cleanInput.waktu_han, cleanInput.WAKTU_PENAHANAN, cleanInput.waktu_penahanan);
    const isDefaultPlaceholderWaktuHan = !customWaktuHanRaw || /\.{2,}|\u2026+/.test(customWaktuHanRaw);
    const waktuHan = (!hasExplicitPelaksanaanHanInputs && customWaktuHanRaw && !isDefaultPlaceholderWaktuHan)
      ? customWaktuHanRaw
      : (hariPelaksanaanHan && tglPelaksanaanHanFormatted
        ? `Hari ${hariPelaksanaanHan} tanggal ${tglPelaksanaanHanFormatted}, sekitar Pukul ${jamPelaksanaanHanFormatted} WITA`
        : '');

    // C.3.b. KALKULASI LAMA HARI & PENGURAIAN TANGGAL PENGELUARAN TAHANAN (SPRIN_KELUAR_HAN)
    const lamaHariHan = pickNonEmpty(
      hitungLamaHariInklusif(rawTglMulaiHan, rawTglAkhirHan),
      !isPlaceholderVal(cleanInput.LAMA_HARI_HAN) ? String(cleanInput.LAMA_HARI_HAN).trim() : '',
      !isPlaceholderVal(cleanInput.lama_hari_han) ? String(cleanInput.lama_hari_han).trim() : ''
    );

    const rawTglKeluarHanInput = pickNonEmpty(
      cleanInput.TANGGAL_KELUAR_HAN_DATE,
      cleanInput.tanggal_keluar_han_date,
      !isPlaceholderVal(cleanInput.TANGGAL_KELUAR_HAN_ISO) ? cleanInput.TANGGAL_KELUAR_HAN_ISO : '',
      !isPlaceholderVal(cleanInput.TANGGAL_KELUAR_HAN) && toIsoDateString(cleanInput.TANGGAL_KELUAR_HAN) ? cleanInput.TANGGAL_KELUAR_HAN : '',
      !isPlaceholderVal(cleanInput.tanggal_keluar_han) && toIsoDateString(cleanInput.tanggal_keluar_han) ? cleanInput.tanggal_keluar_han : '',
      !isPlaceholderVal(cleanInput.TGL_KELUAR_HAN) && toIsoDateString(cleanInput.TGL_KELUAR_HAN) ? cleanInput.TGL_KELUAR_HAN : ''
    );
    const rawTglKeluarHan = rawTglKeluarHanInput || activeRawDate || '';
    const parsedKeluarHan = parseDateParts(rawTglKeluarHan);
    const hariKeluarHan = (!isPlaceholderVal(cleanInput.HARI_KELUAR_HAN) && !rawTglKeluarHanInput && parsedKeluarHan.hari === '')
      ? String(cleanInput.HARI_KELUAR_HAN).trim()
      : (parsedKeluarHan.hari || parsedActiveDate.hari || '');
    const tglKeluarHan = (!isPlaceholderVal(cleanInput.TANGGAL_KELUAR_HAN) && /^\d{1,2}$/.test(String(cleanInput.TANGGAL_KELUAR_HAN).trim()) && !rawTglKeluarHanInput)
      ? String(parseInt(cleanInput.TANGGAL_KELUAR_HAN, 10))
      : (parsedKeluarHan.tanggal || parsedActiveDate.tanggal || '');
    const bulanKeluarHan = (!isPlaceholderVal(cleanInput.BULAN_KELUAR_HAN) && !rawTglKeluarHanInput && parsedKeluarHan.bulan === '')
      ? String(cleanInput.BULAN_KELUAR_HAN).trim()
      : (parsedKeluarHan.bulan || parsedActiveDate.bulan || '');
    const tahunKeluarHan = parsedKeluarHan.tahun
      || (!isPlaceholderVal(cleanInput.TAHUN_KELUAR_HAN) ? String(cleanInput.TAHUN_KELUAR_HAN).trim() : '')
      || parsedActiveDate.tahun
      || String(new Date().getFullYear());
    const terbilangTahunKeluarHan = tahunKeTerbilang(Number(tahunKeluarHan)) || parsedKeluarHan.terbilangTahun || parsedActiveDate.terbilangTahun || '';
    const tglLengkapKeluarHan = parsedKeluarHan.tanggalLengkap || (rawTglKeluarHan ? formatTanggalIndonesia(rawTglKeluarHan) : '');
    const tempatKeluarHan = (!isPlaceholderVal(cleanInput.TEMPAT_KELUAR_HAN) ? String(cleanInput.TEMPAT_KELUAR_HAN).trim() : '')
      || (!isPlaceholderVal(cleanInput.tempat_keluar_han) ? String(cleanInput.tempat_keluar_han).trim() : '')
      || tempatSurat
      || 'Tirawuta';

    // C.4. DATA KHUSUS SURAT PANGGILAN TERSANGKA (1 & 2) DAN SURAT PANGGILAN SAKSI (1 & 2)
    const isSpglDoc =
      canonicalTplCode.startsWith('SPGL_') ||
      tplCode.startsWith('SPGL_') ||
      tplCode.includes('PANGGIL') ||
      tplName.includes('panggilan');
    const isSpglSaksiDoc =
      canonicalTplCode.startsWith('SPGL_SAKSI') ||
      tplCode.startsWith('SPGL_SAKSI') ||
      (isSpglDoc && (tplCode.includes('SAKSI') || tplName.includes('saksi')));
    const isSpglTskDoc =
      canonicalTplCode.startsWith('SPGL_TSK') ||
      tplCode.startsWith('SPGL_TSK') ||
      (isSpglDoc && (tplCode.includes('TSK') || tplCode.includes('TERSANGKA') || tplName.includes('tersangka')));

    const rawTglPanggilanSource = pickNonEmpty(
      cleanInput.TANGGAL_PANGGILAN_ISO,
      cleanInput.tanggal_panggilan_iso,
      !isPlaceholderVal(cleanInput.TANGGAL_PANGGILAN) ? cleanInput.TANGGAL_PANGGILAN : '',
      !isPlaceholderVal(cleanInput.tanggal_panggilan) ? cleanInput.tanggal_panggilan : '',
      !isPlaceholderVal(cleanInput.TGL_PANGGILAN) ? cleanInput.TGL_PANGGILAN : '',
      !isPlaceholderVal(cleanInput.tgl_panggilan) ? cleanInput.tgl_panggilan : ''
    ) || (isSpglDoc ? addDaysToIsoDate(activeRawDate, 3) : '');
    const parsedPanggilan = parseDateParts(rawTglPanggilanSource);
    const hariPanggilan = parsedPanggilan.hari
      || (!isPlaceholderVal(cleanInput.HARI_PANGGILAN) ? String(cleanInput.HARI_PANGGILAN).trim() : '')
      || (!isPlaceholderVal(cleanInput.hari_panggilan) ? String(cleanInput.hari_panggilan).trim() : '');
    const tanggalPanggilanFormatted = formatTanggalIndonesia(rawTglPanggilanSource)
      || parsedPanggilan.tanggalLengkap
      || (!isPlaceholderVal(cleanInput.TANGGAL_PANGGILAN) ? String(cleanInput.TANGGAL_PANGGILAN).trim() : '');

    const rawJamPanggilanSource = pickNonEmpty(
      cleanInput.JAM_PANGGILAN_TIME,
      cleanInput.jam_panggilan_time,
      !isPlaceholderVal(cleanInput.JAM_PANGGILAN) ? cleanInput.JAM_PANGGILAN : '',
      !isPlaceholderVal(cleanInput.jam_panggilan) ? cleanInput.jam_panggilan : ''
    ) || (isSpglDoc ? '09:00' : '');
    const cleanJamPolriPgl = formatJamPolri(rawJamPanggilanSource);
    const jamPanggilanFormatted = cleanJamPolriPgl
      ? (/(WITA|WIB|WIT)$/i.test(String(rawJamPanggilanSource).trim())
        ? `${cleanJamPolriPgl} ${String(rawJamPanggilanSource).trim().match(/(WITA|WIB|WIT)$/i)[1].toUpperCase()}`
        : `${cleanJamPolriPgl} WITA`)
      : '';

    const isOldLongRoomDefault = (v) => /ruangan Unit I Pidum Satreskrim Polres Kolaka Timur Jln\./i.test(String(v || ''));
    const tempatPanggilan = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TEMPAT_PANGGILAN) && !isOldLongRoomDefault(cleanInput.TEMPAT_PANGGILAN) ? cleanInput.TEMPAT_PANGGILAN : '',
      !isPlaceholderVal(cleanInput.tempat_panggilan) && !isOldLongRoomDefault(cleanInput.tempat_panggilan) ? cleanInput.tempat_panggilan : ''
    ) || (isSpglDoc ? 'Ruang Unit Idik Satreskrim' : '');

    // Resolusi Penyidik Pemanggil ({MENEMUI_SIAPA}) & Kontak ({NO_HP} / {HP_PENYIDIK}) dari Direktori Personel
    const combinedPersonnelPool = [
      ...(Array.isArray(personnelListArg) ? personnelListArg : []),
      ...(Array.isArray(activeCase?.investigators) ? activeCase.investigators : []),
      ...(Array.isArray(activeCase?.references?.investigators) ? activeCase.references.investigators : [])
    ].filter(p => p && (p.nama || p.full_name));

    const getOfficerPhone = (p) => {
      if (!p || typeof p !== 'object') return '';
      return pickNonEmpty(p.phone, p.no_hp, p.no_telepon, p.telepon, p.whatsapp, p.hp, p.kontak);
    };
    const stripLeadingRankFromName = (rawName = '') => {
      return String(rawName || '')
        .replace(/^(JENDERAL POLISI|JENDERAL POL|KOMJEN POL|IRJEN POL|BRIGJEN POL|KOMBES POL|AKBP|KOMPOL|AKP|IPTU|IPDA|AIPTU|AIPDA|BRIPKA|BRIGPOL|BRIGADIR|BRIPTU|BRIPDA|BHARAKA|BHARATU|BHARADA)\s+/i, '')
        .trim();
    };
    const formatOfficerCallLabel = (p) => {
      if (!p || typeof p !== 'object') return '';
      const pkt = formatPangkatSingkat(p.pangkat || p.rank || '');
      const cleanNm = stripLeadingRankFromName(p.nama || p.full_name || '');
      if (!cleanNm) return '';
      return pkt ? `${pkt} ${cleanNm}` : cleanNm;
    };

    const selectedPemanggilId = pickNonEmpty(cleanInput.SELECTED_PEMANGGIL_ID, cleanInput.selected_pemanggil_id);
    let matchedPemanggilOfficer = null;
    if (selectedPemanggilId) {
      matchedPemanggilOfficer = combinedPersonnelPool.find(p =>
        String(p.id || '') === selectedPemanggilId ||
        String(p.user_id || '') === selectedPemanggilId ||
        String(p.nrp || '') === selectedPemanggilId
      ) || null;
    }
    const rawMenemuiInput = pickNonEmpty(
      !isPlaceholderVal(cleanInput.MENEMUI_SIAPA) ? cleanInput.MENEMUI_SIAPA : '',
      !isPlaceholderVal(cleanInput.menemui_siapa) ? cleanInput.menemui_siapa : ''
    );
    if (!matchedPemanggilOfficer && rawMenemuiInput) {
      const cleanInputNm = stripLeadingRankFromName(rawMenemuiInput).toLowerCase();
      matchedPemanggilOfficer = combinedPersonnelPool.find(p =>
        stripLeadingRankFromName(p.nama || p.full_name || '').toLowerCase() === cleanInputNm
      ) || null;
    }
    if (!matchedPemanggilOfficer && isSpglDoc) {
      const defaultCasePenangan = getPenyidikPenangan(activeCase);
      if (defaultCasePenangan?.nama) {
        const cleanPenNm = stripLeadingRankFromName(defaultCasePenangan.nama).toLowerCase();
        matchedPemanggilOfficer = combinedPersonnelPool.find(p =>
          (defaultCasePenangan.nrp && String(p.nrp) === String(defaultCasePenangan.nrp)) ||
          stripLeadingRankFromName(p.nama || p.full_name || '').toLowerCase() === cleanPenNm
        ) || defaultCasePenangan;
      } else if (combinedPersonnelPool.length > 0) {
        matchedPemanggilOfficer = combinedPersonnelPool[0];
      }
    }

    const normalizeMenemuiText = (rawText) => {
      const str = String(rawText || '').trim();
      if (!str) return '';
      for (const [fullRank, abbrRank] of Object.entries(MAP_PANGKAT_SINGKAT)) {
        if (str.toUpperCase().startsWith(fullRank + ' ')) {
          return `${abbrRank} ${str.slice(fullRank.length).trim()}`;
        }
      }
      return str;
    };

    const menemuiSiapa = matchedPemanggilOfficer
      ? (rawMenemuiInput && !selectedPemanggilId ? normalizeMenemuiText(rawMenemuiInput) : formatOfficerCallLabel(matchedPemanggilOfficer))
      : normalizeMenemuiText(rawMenemuiInput);

    const noHpPenyidikPemanggil = pickNonEmpty(
      !isPlaceholderVal(cleanInput.NO_HP_PENYIDIK) ? cleanInput.NO_HP_PENYIDIK : '',
      !isPlaceholderVal(cleanInput.HP_PENYIDIK) ? cleanInput.HP_PENYIDIK : '',
      !isPlaceholderVal(cleanInput.TELEPON_PENYIDIK) ? cleanInput.TELEPON_PENYIDIK : '',
      !isPlaceholderVal(cleanInput.NO_HP) ? cleanInput.NO_HP : '',
      !isPlaceholderVal(cleanInput.no_hp) ? cleanInput.no_hp : '',
      getOfficerPhone(matchedPemanggilOfficer)
    );

    // D. UNSUR YURIDIS & PERKARA
    const dasarPasalUu = cleanInput.DASAR_PASAL_UU || cleanInput.dasar_pasal_uu || activeCase?.dasar_pasal_uu || activeCase?.pasal_uu || '';
    const pasal = cleanInput.PASAL || cleanInput.pasal || activeCase?.pasal || '';
    const tindakPidana = cleanInput.TINDAK_PIDANA || cleanInput.tindak_pidana || activeCase?.tindak_pidana || '';
    const tempatKejadian = cleanInput.TEMPAT_KEJADIAN || cleanInput.tempat_kejadian || activeCase?.locus || '';
    const waktuKejadian = cleanInput.WAKTU_KEJADIAN || cleanInput.waktu_kejadian || activeCase?.tempus || '';
    const statusKasus = cleanInput.STATUS_KASUS || cleanInput.status_kasus || activeCase?.status_kasus || activeCase?.status || 'PENYIDIKAN';

    // E. IDENTITAS PIHAK
    const namaPelapor = cleanInput.NAMA_PELAPOR || cleanInput.nama_pelapor || activeCase?.nama_pelapor || activeCase?.pelapor_name || '';
    const resolvedFallbackTerlaporInit = resolveCaseTerlaporFallback(
      Array.isArray(suspectsList) && suspectsList.length > 0 ? suspectsList : (activeSuspect ? [activeSuspect] : []),
      activeCase,
      activeCase?.references || {}
    );
    const resolvedSelectedInit = (() => {
      const rawSel = selectedSubjectsArg.length > 0
        ? selectedSubjectsArg
        : (Array.isArray(cleanInput.__SELECTED_SUBJECTS__) && cleanInput.__SELECTED_SUBJECTS__.length > 0
          ? cleanInput.__SELECTED_SUBJECTS__
          : (Array.isArray(formValues?.__SELECTED_SUBJECTS__) ? formValues.__SELECTED_SUBJECTS__ : []));
      return deduplicateSubjectRecords(rawSel, 'Subjek');
    })();
    const initialTerlaporList = resolvedSelectedInit.length > 0 ? resolvedSelectedInit : resolvedFallbackTerlaporInit;
    // NAMA_TERLAPOR bersumber strictly dari selectedSubjects atau daftar terlapor perkara (tidak pernah dari pelapor/penyidik/dummy)
    const namaTerlapor = initialTerlaporList[0]?.nama || '';
    const namaTersangka = cleanInput.NAMA_TERSANGKA || cleanInput.nama_tersangka || activeSuspect?.nama || '';
    const nik = cleanInput.NIK || cleanInput.nik || activeSuspect?.nik || '';
    const jenisKelamin = cleanInput.JENIS_KELAMIN || cleanInput.jenis_kelamin || activeSuspect?.jenis_kelamin || 'Laki-laki';
    const tempatLahir = cleanInput.TEMPAT_LAHIR || cleanInput.tempat_lahir || activeSuspect?.tempat_lahir || '';
    const rawTglLahirSuspect = cleanInput.TGL_LAHIR || cleanInput.tgl_lahir || activeSuspect?.tgl_lahir || activeSuspect?.tanggal_lahir || '';
    const formattedTglLahirSuspect = formatTanggalIndonesia(rawTglLahirSuspect);
    const ttl = cleanInput.TTL || cleanInput.ttl || (
      (tempatLahir && rawTglLahirSuspect)
        ? `${tempatLahir}, ${formattedTglLahirSuspect}`
        : (activeSuspect?.ttl || activeSuspect?.pob_dob || tempatLahir || '')
    );
    const rawUmur = cleanInput.UMUR || cleanInput.umur || activeSuspect?.umur || '';
    const umur = rawUmur
      ? (String(rawUmur).includes('Tahun') ? String(rawUmur) : `${rawUmur} Tahun`)
      : '';
    const agama = cleanInput.AGAMA || cleanInput.agama || activeSuspect?.agama || '';
    const pekerjaan = cleanInput.PEKERJAAN || cleanInput.pekerjaan || activeSuspect?.pekerjaan || '';
    const kewarganegaraan = cleanInput.KEWARGANEGARAAN || cleanInput.kewarganegaraan || activeSuspect?.kewarganegaraan || 'Indonesia';
    const pendidikan = cleanInput.PENDIDIKAN || cleanInput.pendidikan || activeSuspect?.pendidikan || '';
    const statusKawin =
      cleanInput.STATUS_KAWIN ||
      cleanInput.status_kawin ||
      cleanInput.STATUS_NIKAH ||
      cleanInput.status_nikah ||
      cleanInput.STATUS_PERNIKAHAN ||
      cleanInput.status_pernikahan ||
      activeSuspect?.status_pernikahan ||
      activeSuspect?.status_kawin ||
      activeSuspect?.status_nikah ||
      activeSuspect?.marital_status ||
      initialTerlaporList[0]?.status_pernikahan ||
      initialTerlaporList[0]?.status_kawin ||
      '';
    const alamat = cleanInput.ALAMAT || cleanInput.alamat || activeSuspect?.alamat || activeCase?.alamat_tersangka || '';

    // E.1.1 STATUS & URUTAN ADMINISTRASI TERSANGKA
    const rawUrutanTsk = cleanInput.URUTAN_TERSANGKA || cleanInput.urutan_tersangka || activeSuspect?.urutan_tersangka || 1;
    const urutanTersangka = Number(rawUrutanTsk) || 1;
    const romanUrutan = urutanTersangka === 1 ? 'I' : urutanTersangka === 2 ? 'II' : urutanTersangka === 3 ? 'III' : urutanTersangka === 4 ? 'IV' : urutanTersangka === 5 ? 'V' : String(urutanTersangka);
    const statusTersangkaLabel = cleanInput.STATUS_TERSANGKA_LABEL || cleanInput.status_tersangka_label || activeSuspect?.status_tersangka_label || `Tersangka ${romanUrutan}`;
    const kontakTersangka = cleanInput.KONTAK_TERSANGKA || cleanInput.kontak_tersangka || activeSuspect?.kontak || activeSuspect?.phone || activeSuspect?.no_hp || '';

    // E.2. IDENTITAS KORBAN (10 Field Standar Mindik)
    const rawVictimsList = Array.isArray(victimsList) && victimsList.length > 0
      ? victimsList
      : (Array.isArray(activeCase?.victims) && activeCase.victims.length > 0
        ? activeCase.victims
        : (Array.isArray(activeCase?.references?.victims) ? activeCase.references.victims : []));

    const resolvedVictim = activeVictim || rawVictimsList[0] || null;

    const korbanNama = cleanInput.KORBAN_NAMA || cleanInput.korban_nama || resolvedVictim?.nama || activeCase?.nama_pelapor || activeCase?.pelapor_name || '';
    const korbanNik = cleanInput.KORBAN_NIK || cleanInput.korban_nik || resolvedVictim?.nik || '';
    const korbanJk = cleanInput.KORBAN_JK || cleanInput.korban_jk || cleanInput.KORBAN_JENIS_KELAMIN || cleanInput.korban_jenis_kelamin || resolvedVictim?.jenis_kelamin || (resolvedVictim ? 'Laki-laki' : '');
    const korbanTtl = cleanInput.KORBAN_TTL || cleanInput.korban_ttl || resolvedVictim?.ttl || '';
    const rawKorbanUmur = cleanInput.KORBAN_UMUR || cleanInput.korban_umur || resolvedVictim?.umur || '';
    const korbanUmur = rawKorbanUmur
      ? (String(rawKorbanUmur).includes('Tahun') ? String(rawKorbanUmur) : `${rawKorbanUmur} Tahun`)
      : '';
    const korbanKerja = cleanInput.KORBAN_KERJA || cleanInput.korban_kerja || cleanInput.KORBAN_PEKERJAAN || cleanInput.korban_pekerjaan || resolvedVictim?.pekerjaan || '';
    const korbanWarga = cleanInput.KORBAN_WARGA || cleanInput.korban_warga || cleanInput.KORBAN_KEWARGANEGARAAN || cleanInput.korban_kewarganegaraan || resolvedVictim?.kewarganegaraan || (korbanNama ? 'Indonesia' : '');
    const korbanDidik = cleanInput.KORBAN_DIDIK || cleanInput.korban_didik || cleanInput.KORBAN_PENDIDIKAN || cleanInput.korban_pendidikan || resolvedVictim?.pendidikan || '';
    const korbanAgama = cleanInput.KORBAN_AGAMA || cleanInput.korban_agama || resolvedVictim?.agama || '';
    const korbanAlamat = cleanInput.KORBAN_ALAMAT || cleanInput.korban_alamat || resolvedVictim?.alamat || (resolvedVictim ? '' : (activeCase?.locus || ''));

    // F. PENYIDIK & PEJABAT
    // Tanda Tangan Kasat Reskrim (Pemberi Perintah / Penandatangan Utama - Pangkat Singkat Baku)
    // Resolusi berlapis dari cleanInput -> activeCase -> references -> arsip perkara -> Direktori Personel -> Default Kasat Reskrim
    const directoryKasatOfficer = combinedPersonnelPool.find((p) => {
      if (!p || typeof p !== 'object') return false;
      const rUp = String(p.role || '').toUpperCase();
      const jUp = String(p.jabatan || '').toUpperCase();
      return rUp === 'KASAT' || jUp.includes('KASAT') || jUp.includes('KEPALA SATUAN');
    }) || null;

    let archivedAtasanNama = '';
    let archivedAtasanPangkat = '';
    let archivedAtasanNrp = '';
    for (let i = archivedDocs.length - 1; i >= 0; i--) {
      const mv = archivedDocs[i]?.meta_values || archivedDocs[i]?.metadata || {};
      if (mv && typeof mv === 'object') {
        if (!archivedAtasanNama) archivedAtasanNama = mv.ATASAN_NAMA || mv.KASAT_NAMA || mv.atasan_nama || mv.kasat_nama || '';
        if (!archivedAtasanPangkat) archivedAtasanPangkat = mv.ATASAN_PANGKAT || mv.KASAT_PANGKAT || mv.atasan_pangkat || mv.kasat_pangkat || '';
        if (!archivedAtasanNrp) archivedAtasanNrp = mv.ATASAN_NRP || mv.KASAT_NRP || mv.atasan_nrp || mv.kasat_nrp || '';
      }
    }

    const rawAtasanNamaCandidate = pickNonEmpty(
      !isPlaceholderVal(cleanInput.ATASAN_NAMA) ? cleanInput.ATASAN_NAMA : '',
      !isPlaceholderVal(cleanInput.atasan_nama) ? cleanInput.atasan_nama : '',
      !isPlaceholderVal(cleanInput.KASAT_NAMA) ? cleanInput.KASAT_NAMA : '',
      !isPlaceholderVal(cleanInput.kasat_nama) ? cleanInput.kasat_nama : '',
      activeCase?.kasat_nama,
      activeCase?.atasan_nama,
      activeCase?.references?.kasat_nama,
      activeCase?.references?.atasan_nama,
      archivedAtasanNama,
      directoryKasatOfficer?.nama,
      ''
    );
    const atasanNama = rawAtasanNamaCandidate.replace(/^(AKBP|KOMPOL|AKP|IPTU|IPDA)\s+/i, '').trim() || rawAtasanNamaCandidate;

    const matchedAtasanDir = findPersonnelRecordMatch(
      {
        nama: atasanNama,
        nrp: pickNonEmpty(cleanInput.ATASAN_NRP, cleanInput.KASAT_NRP, activeCase?.kasat_nrp, activeCase?.atasan_nrp)
      },
      combinedPersonnelPool
    ) || directoryKasatOfficer;

  const atasanPangkatRaw = pickNonEmpty(
    !isPlaceholderVal(cleanInput.ATASAN_PANGKAT) ? cleanInput.ATASAN_PANGKAT : '',
    !isPlaceholderVal(cleanInput.atasan_pangkat) ? cleanInput.atasan_pangkat : '',
    !isPlaceholderVal(cleanInput.KASAT_PANGKAT) ? cleanInput.KASAT_PANGKAT : '',
    !isPlaceholderVal(cleanInput.kasat_pangkat) ? cleanInput.kasat_pangkat : '',
    activeCase?.kasat_pangkat,
    activeCase?.atasan_pangkat,
    activeCase?.references?.kasat_pangkat,
    activeCase?.references?.atasan_pangkat,
    archivedAtasanPangkat,
    matchedAtasanDir?.pangkat,
    extractLeadingPangkatFromLabel(rawAtasanNamaCandidate),
    ''
  );
  const atasanPangkatSingkat = (toPangkatSingkat(atasanPangkatRaw) || atasanPangkatRaw || '').trim();
  const atasanPangkat = atasanPangkatSingkat;
  const atasanNrp = pickNonEmpty(
    !isPlaceholderVal(cleanInput.ATASAN_NRP) ? cleanInput.ATASAN_NRP : '',
    !isPlaceholderVal(cleanInput.atasan_nrp) ? cleanInput.atasan_nrp : '',
    !isPlaceholderVal(cleanInput.KASAT_NRP) ? cleanInput.KASAT_NRP : '',
    !isPlaceholderVal(cleanInput.kasat_nrp) ? cleanInput.kasat_nrp : '',
    activeCase?.kasat_nrp,
    activeCase?.atasan_nrp,
    activeCase?.references?.kasat_nrp,
    activeCase?.references?.atasan_nrp,
    archivedAtasanNrp,
    matchedAtasanDir?.nrp,
    ''
  );

  // Tanda Tangan Kanit / Yang Menerima Perintah / Pemeriksa BA (Pangkat Singkat Baku & Jabatan Otomatis Berbasis Pangkat)
  const penyidikNama = cleanInput.PENYIDIK_NAMA || cleanInput.penyidik_nama || activeCase?.penyidik_1_nama || '';
  const matchedPenyidikDir = findPersonnelRecordMatch(
    { nama: penyidikNama, nrp: cleanInput.PENYIDIK_NRP || cleanInput.penyidik_nrp || activeCase?.penyidik_1_nrp },
    combinedPersonnelPool
  );
  const penyidikPangkatRaw = cleanInput.PENYIDIK_PANGKAT || cleanInput.penyidik_pangkat || activeCase?.penyidik_1_pangkat || activeCase?.penyidik_pangkat || matchedPenyidikDir?.pangkat || '';
  const penyidikPangkatSingkat = (toPangkatSingkat(penyidikPangkatRaw) || penyidikPangkatRaw).trim();
  const penyidikPangkat = penyidikPangkatSingkat;
  const penyidikNrp = cleanInput.PENYIDIK_NRP || cleanInput.penyidik_nrp || activeCase?.penyidik_1_nrp || activeCase?.penyidik_nrp || matchedPenyidikDir?.nrp || '';
  const penyidikJabatanFallback = cleanInput.PENYIDIK_JABATAN || cleanInput.penyidik_jabatan || activeCase?.penyidik_1_jabatan || activeCase?.penyidik_jabatan || matchedPenyidikDir?.jabatan || '';
  const penyidikJabatanPair = resolveJabatanPenyidikPair(penyidikPangkatSingkat || penyidikPangkatRaw, penyidikJabatanFallback);
  const penyidikJabatanUpper = formatJabatanPenyidikUpperCase(penyidikJabatanPair.upperCase);
  const penyidikJabatan = useUpperCaseForAllInvestigatorTags
    ? penyidikJabatanUpper
    : formatJabatanPenyidikTitleCase(penyidikJabatanPair.titleCase);

  // Penyidik Penangan Perkara (Bukti Penyerahan Surat - Pangkat Singkat Standar, Jabatan Berbasis Pangkat, & Auto-Fill No. HP)
  const penanganCase = getPenyidikPenangan(activeCase);
  const penanganNama = cleanInput.PENYIDIK_PENANGAN_NAMA || cleanInput.penyidik_penangan_nama || penanganCase?.nama || activeCase?.penyidik_1_nama || penyidikNama || '';
  const matchedPenanganDir = findPersonnelRecordMatch(
    {
      id: penanganCase?.id || penanganCase?.user_id,
      nrp: cleanInput.PENYIDIK_PENANGAN_NRP || cleanInput.penyidik_penangan_nrp || penanganCase?.nrp || activeCase?.penyidik_1_nrp || penyidikNrp,
      nama: penanganNama
    },
    combinedPersonnelPool
  );
  const penanganPangkatRaw = cleanInput.PENYIDIK_PENANGAN_PANGKAT || cleanInput.penyidik_penangan_pangkat || penanganCase?.pangkat || matchedPenanganDir?.pangkat || activeCase?.penyidik_1_pangkat || penyidikPangkatRaw || penyidikPangkatSingkat || '';
  const penanganPangkatSingkat = (toPangkatSingkat(penanganPangkatRaw) || penanganPangkatRaw).trim();
  const penanganPangkat = penanganPangkatSingkat;
  const penanganNrp = cleanInput.PENYIDIK_PENANGAN_NRP || cleanInput.penyidik_penangan_nrp || penanganCase?.nrp || matchedPenanganDir?.nrp || activeCase?.penyidik_1_nrp || penyidikNrp || '';
  const penanganJabatanFallback = cleanInput.PENYIDIK_PENANGAN_JABATAN || cleanInput.penyidik_penangan_jabatan || penanganCase?.jabatan || matchedPenanganDir?.jabatan || activeCase?.penyidik_1_jabatan || penyidikJabatanFallback || 'Penyidik';
  const penanganJabatanPair = resolveJabatanPenyidikPair(penanganPangkatSingkat || penanganPangkatRaw, penanganJabatanFallback);
  const penanganJabatanUpper = formatJabatanPenyidikUpperCase(penanganJabatanPair.upperCase);
  const penanganJabatan = useUpperCaseForAllInvestigatorTags
    ? penanganJabatanUpper
    : formatJabatanPenyidikTitleCase(penanganJabatanPair.titleCase);
  const penanganPangkatNrp = penanganPangkat && penanganNrp ? `${penanganPangkat} / ${penanganNrp}` : (penanganPangkat || penanganNrp || '');
  const penanganNoHp = pickNonEmpty(
    !isPlaceholderVal(cleanInput.PENYIDIK_PENANGAN_NO_HP) ? cleanInput.PENYIDIK_PENANGAN_NO_HP : '',
    !isPlaceholderVal(cleanInput.NO_HP_PENYIDIK_PENANGAN) ? cleanInput.NO_HP_PENYIDIK_PENANGAN : '',
    !isPlaceholderVal(cleanInput.PENYIDIK_PENANGAN_HP) ? cleanInput.PENYIDIK_PENANGAN_HP : '',
    extractOfficerPhoneNumber(penanganCase, combinedPersonnelPool),
    extractOfficerPhoneNumber(matchedPenanganDir, combinedPersonnelPool),
    extractOfficerPhoneNumber({ nama: penanganNama, nrp: penanganNrp }, combinedPersonnelPool)
  );

    // Jabatan Penyidik Pemanggil pada Surat Panggilan ({JABATAN_PEMANGGIL}, {JABATAN_PEMANGGIL_UPPER}, {MENEMUI_JABATAN})
    const pemanggilRankSource =
      matchedPemanggilOfficer?.pangkat ||
      matchedPemanggilOfficer?.rank ||
      extractLeadingPangkatFromLabel(menemuiSiapa) ||
      penanganPangkat ||
      penyidikPangkat ||
      '';
    const pemanggilJabatanPair = resolveJabatanPenyidikPair(
      pemanggilRankSource,
      matchedPemanggilOfficer?.jabatan || cleanInput.JABATAN_PEMANGGIL || penanganJabatan
    );
    const jabatanPemanggil = pemanggilJabatanPair.titleCase;
    const jabatanPemanggilUpper = pemanggilJabatanPair.upperCase;

    // Fallback {NO_HP} ke nomor HP penyidikPenangan apabila belum terisi dari dropdown pemanggil
    const effectiveNoHpKoordinasi = noHpPenyidikPemanggil || penanganNoHp || '';

    // Daftar Tim Penerima Perintah & Personel Pendamping BA (Personel 1 s.d. 5):
    // - Surat Perintah murni & Gabungan Sprin+BA -> WAJIB KAPITAL SEMUA ("PENYIDIK" / "PENYIDIK PEMBANTU")
    // - Berita Acara (BA) murni -> Title Case ("Penyidik" / "Penyidik Pembantu")
    const formatTeamSlotJabatan = (pangkatSingkat, rawJab) => {
      const pair = resolveJabatanPenyidikPair(pangkatSingkat, rawJab);
      return useTitleCaseForTeam
        ? formatJabatanPenyidikTitleCase(pair.titleCase)
        : formatJabatanPenyidikUpperCase(pair.upperCase);
    };

    const penyidik1Nama = cleanInput.PENYIDIK_1_NAMA || cleanInput.penyidik_1_nama || activeCase?.penyidik_1_nama || penyidikNama || '';
    const penyidik1PangkatRaw = cleanInput.PENYIDIK_1_PANGKAT || cleanInput.penyidik_1_pangkat || activeCase?.penyidik_1_pangkat || penyidikPangkatRaw || '';
    const penyidik1PangkatSingkat = toPangkatSingkat(penyidik1PangkatRaw);
    const penyidik1Pangkat = penyidik1PangkatSingkat; // WAJIB Pangkat Singkat untuk Personel 1 di Batang Tubuh / Bagian "DIPERINTAHKAN Kepada"
    const penyidik1Nrp = cleanInput.PENYIDIK_1_NRP || cleanInput.penyidik_1_nrp || activeCase?.penyidik_1_nrp || penyidikNrp || '';
    const penyidik1Jabatan = penyidik1Nama
      ? formatTeamSlotJabatan(penyidik1PangkatSingkat, cleanInput.PENYIDIK_1_JABATAN || activeCase?.penyidik_1_jabatan || penyidikJabatanFallback)
      : '';

    const penyidik2Nama = cleanInput.PENYIDIK_2_NAMA || cleanInput.penyidik_2_nama || activeCase?.penyidik_2_nama || '';
    const penyidik2PangkatRaw = cleanInput.PENYIDIK_2_PANGKAT || cleanInput.penyidik_2_pangkat || activeCase?.penyidik_2_pangkat || '';
    const penyidik2PangkatSingkat = toPangkatSingkat(penyidik2PangkatRaw);
    const penyidik2Pangkat = penyidik2PangkatSingkat;
    const penyidik2Nrp = cleanInput.PENYIDIK_2_NRP || cleanInput.penyidik_2_nrp || activeCase?.penyidik_2_nrp || '';
    const penyidik2Jabatan = penyidik2Nama
      ? formatTeamSlotJabatan(penyidik2PangkatSingkat, cleanInput.PENYIDIK_2_JABATAN || activeCase?.penyidik_2_jabatan || 'Penyidik Pembantu')
      : '';

    const penyidik3Nama = cleanInput.PENYIDIK_3_NAMA || cleanInput.penyidik_3_nama || activeCase?.penyidik_3_nama || '';
    const penyidik3PangkatRaw = cleanInput.PENYIDIK_3_PANGKAT || cleanInput.penyidik_3_pangkat || activeCase?.penyidik_3_pangkat || '';
    const penyidik3PangkatSingkat = toPangkatSingkat(penyidik3PangkatRaw);
    const penyidik3Pangkat = penyidik3PangkatSingkat;
    const penyidik3Nrp = cleanInput.PENYIDIK_3_NRP || cleanInput.penyidik_3_nrp || activeCase?.penyidik_3_nrp || '';
    const penyidik3Jabatan = penyidik3Nama
      ? formatTeamSlotJabatan(penyidik3PangkatSingkat, cleanInput.PENYIDIK_3_JABATAN || activeCase?.penyidik_3_jabatan || 'Penyidik Pembantu')
      : '';

    const penyidik4Nama = cleanInput.PENYIDIK_4_NAMA || cleanInput.penyidik_4_nama || activeCase?.penyidik_4_nama || '';
    const penyidik4PangkatRaw = cleanInput.PENYIDIK_4_PANGKAT || cleanInput.penyidik_4_pangkat || activeCase?.penyidik_4_pangkat || '';
    const penyidik4PangkatSingkat = toPangkatSingkat(penyidik4PangkatRaw);
    const penyidik4Pangkat = penyidik4PangkatSingkat;
    const penyidik4Nrp = cleanInput.PENYIDIK_4_NRP || cleanInput.penyidik_4_nrp || activeCase?.penyidik_4_nrp || '';
    const penyidik4Jabatan = penyidik4Nama
      ? formatTeamSlotJabatan(penyidik4PangkatSingkat, cleanInput.PENYIDIK_4_JABATAN || activeCase?.penyidik_4_jabatan || 'Penyidik Pembantu')
      : '';

    const penyidik5Nama = cleanInput.PENYIDIK_5_NAMA || cleanInput.penyidik_5_nama || activeCase?.penyidik_5_nama || '';
    const penyidik5PangkatRaw = cleanInput.PENYIDIK_5_PANGKAT || cleanInput.penyidik_5_pangkat || activeCase?.penyidik_5_pangkat || '';
    const penyidik5PangkatSingkat = toPangkatSingkat(penyidik5PangkatRaw);
    const penyidik5Pangkat = penyidik5PangkatSingkat;
    const penyidik5Nrp = cleanInput.PENYIDIK_5_NRP || cleanInput.penyidik_5_nrp || activeCase?.penyidik_5_nrp || '';
    const penyidik5Jabatan = penyidik5Nama
      ? formatTeamSlotJabatan(penyidik5PangkatSingkat, cleanInput.PENYIDIK_5_JABATAN || activeCase?.penyidik_5_jabatan || 'Penyidik Pembantu')
      : '';

    const atasanJabatan = cleanInput.ATASAN_JABATAN || cleanInput.atasan_jabatan || activeCase?.kasat_jabatan || 'Kasat Reskrim';

    const atasanPangkatNrp = atasanPangkat && atasanNrp ? `${atasanPangkat} / ${atasanNrp}` : (atasanPangkat || atasanNrp || '');
    const penyidikPangkatNrp = penyidikPangkat && penyidikNrp ? `${penyidikPangkat} / ${penyidikNrp}` : (penyidikPangkat || penyidikNrp || '');
    const penyidik1PangkatNrp = penyidik1PangkatSingkat && penyidik1Nrp ? `${penyidik1PangkatSingkat} / ${penyidik1Nrp}` : (penyidik1PangkatSingkat || penyidik1Nrp || '');
    const penyidik2PangkatNrp = penyidik2PangkatSingkat && penyidik2Nrp ? `${penyidik2PangkatSingkat} / ${penyidik2Nrp}` : (penyidik2PangkatSingkat || penyidik2Nrp || '');
    const penyidik3PangkatNrp = penyidik3PangkatSingkat && penyidik3Nrp ? `${penyidik3PangkatSingkat} / ${penyidik3Nrp}` : (penyidik3PangkatSingkat || penyidik3Nrp || '');
    const penyidik4PangkatNrp = penyidik4PangkatSingkat && penyidik4Nrp ? `${penyidik4PangkatSingkat} / ${penyidik4Nrp}` : (penyidik4PangkatSingkat || penyidik4Nrp || '');
    const penyidik5PangkatNrp = penyidik5PangkatSingkat && penyidik5Nrp ? `${penyidik5PangkatSingkat} / ${penyidik5Nrp}` : (penyidik5PangkatSingkat || penyidik5Nrp || '');

  // Daftar Tim Personel di Batang Tubuh / Tabel Tugas (Loop Array) - Tetap Pangkat Singkat Sesuai Ketentuan Naskah Dinas
  const timPenyidik = [
    { no: 1, nama: penyidik1Nama, pangkat: penyidik1PangkatSingkat, nrp: penyidik1Nrp, jabatan: penyidik1Jabatan, pangkat_nrp: penyidik1Nrp ? `${penyidik1PangkatSingkat} / ${penyidik1Nrp}` : penyidik1PangkatSingkat, pangkat_singkat: penyidik1PangkatSingkat, pangkat_lengkap: expandPangkatPolri(penyidik1PangkatRaw || penyidik1PangkatSingkat) },
    { no: 2, nama: penyidik2Nama, pangkat: penyidik2PangkatSingkat, nrp: penyidik2Nrp, jabatan: penyidik2Jabatan, pangkat_nrp: penyidik2PangkatNrp, pangkat_singkat: penyidik2PangkatSingkat, pangkat_lengkap: expandPangkatPolri(penyidik2PangkatRaw || penyidik2PangkatSingkat) },
    { no: 3, nama: penyidik3Nama, pangkat: penyidik3PangkatSingkat, nrp: penyidik3Nrp, jabatan: penyidik3Jabatan, pangkat_nrp: penyidik3PangkatNrp, pangkat_singkat: penyidik3PangkatSingkat, pangkat_lengkap: expandPangkatPolri(penyidik3PangkatRaw || penyidik3PangkatSingkat) },
    { no: 4, nama: penyidik4Nama, pangkat: penyidik4PangkatSingkat, nrp: penyidik4Nrp, jabatan: penyidik4Jabatan, pangkat_nrp: penyidik4PangkatNrp, pangkat_singkat: penyidik4PangkatSingkat, pangkat_lengkap: expandPangkatPolri(penyidik4PangkatRaw || penyidik4PangkatSingkat) },
    { no: 5, nama: penyidik5Nama, pangkat: penyidik5PangkatSingkat, nrp: penyidik5Nrp, jabatan: penyidik5Jabatan, pangkat_nrp: penyidik5PangkatNrp, pangkat_singkat: penyidik5PangkatSingkat, pangkat_lengkap: expandPangkatPolri(penyidik5PangkatRaw || penyidik5PangkatSingkat) },
  ]
    .filter(p => p.nama && String(p.nama).trim() !== '-')
    .map((p, idx) => ({ ...p, no: idx + 1 }));

    const baseMap = {
      // A. SURAT AKTIF (Resmi UPPERCASE)
      NOMOR_SURAT: effectiveNomorSurat || nomorSurat || '',
      nomor_surat: effectiveNomorSurat || nomorSurat || '',
      NO_SURAT: effectiveNomorSurat || nomorSurat || '',
      no_surat: effectiveNomorSurat || nomorSurat || '',
      TANGGAL_SURAT: tanggalSurat,
      tanggal_surat: tanggalSurat,
      NOMOR_SURAT_HEADER: formatNomorSuratHeader(effectiveNomorSurat || nomorSurat),
      nomor_surat_header: formatNomorSuratHeader(effectiveNomorSurat || nomorSurat),
      TANGGAL_SURAT_HEADER: formatTanggalSuratHeader(tanggalSurat),
      tanggal_surat_header: formatTanggalSuratHeader(tanggalSurat),
      TEMPAT_SURAT: tempatSurat,
      TUJUAN_SURAT: tujuanSurat,
      ALAMAT_TUJUAN: alamatTujuan,
      MASA_BERLAKU: masaBerlaku,
      masa_berlaku: masaBerlaku,
      MASA_BERLAKU_SURAT: masaBerlaku,
      masa_berlaku_surat: masaBerlaku,
      MASA_BERLAKU_SPRIN: masaBerlaku,
      masa_berlaku_sprin: masaBerlaku,
      MASA_BERLAKU_SIDIK: masaBerlaku,
      masa_berlaku_sidik: masaBerlaku,
      MASA_BERLAKU_SITA: masaBerlaku,
      masa_berlaku_sita: masaBerlaku,
      MASA_BERLAKU_KAP: masaBerlaku,
      masa_berlaku_kap: masaBerlaku,
      SPRIN_MASA_BERLAKU: masaBerlaku,
      sprin_masa_berlaku: masaBerlaku,
      SPRIN_MASA_BERLAKU_KAP: masaBerlaku,
      sprin_masa_berlaku_kap: masaBerlaku,
      TANGGAL_BERLAKU: masaBerlaku,
      tanggal_berlaku: masaBerlaku,
      TGL_BERLAKU: masaBerlaku,
      tgl_berlaku: masaBerlaku,
      TANGGAL_MASA_BERLAKU: masaBerlaku,
      tanggal_masa_berlaku: masaBerlaku,
      TGL_MASA_BERLAKU: masaBerlaku,
      tgl_masa_berlaku: masaBerlaku,
      BERLAKU_SAMPAI: masaBerlaku,
      berlaku_sampai: masaBerlaku,
      BERLAKU_SD: masaBerlaku,
      berlaku_sd: masaBerlaku,
      DOC_VALIDITY: masaBerlaku,
      doc_validity: masaBerlaku,

      // B. RUJUKAN TINGKAT PERKARA (Resmi UPPERCASE)
      NOMOR_LP: nomorLp,
      TANGGAL_LP: tanggalLp,
      NO_SPRIN_SIDIK: noSprinSidik,
      no_sprin_sidik: noSprinSidik,
      NOMOR_SP_SIDIK: noSprinSidik,
      nomor_sp_sidik: noSprinSidik,
      NO_SP_SIDIK: noSprinSidik,
      no_sp_sidik: noSprinSidik,
      TGL_SPRIN_SIDIK: tglSprinSidik,
      tgl_sprin_sidik: tglSprinSidik,
      NO_SPRIN_GAS_SIDIK: noSprinGasSidik,
      TGL_SPRIN_GAS_SIDIK: tglSprinGasSidik,
      TANGGAL_SPRIN_GAS_SIDIK: tglSprinGasSidik,
      NO_SPDP: noSpdp,
      TGL_SPDP: tglSpdp,
      NO_P21_KN: noP21Kn,
      TGL_P21_KN: tglP21Kn,
      NO_SPRIN_LIDIK: noSprinLidik,
      no_sprin_lidik: noSprinLidik,
      NOMOR_SPRIN_LIDIK: noSprinLidik,
      nomor_sprin_lidik: noSprinLidik,
      TGL_SPRIN_LIDIK: tglSprinLidik,
      tgl_sprin_lidik: tglSprinLidik,
      TANGGAL_SPRIN_LIDIK: tglSprinLidik,
      tanggal_sprin_lidik: tglSprinLidik,
      NO_SPRIN_GAS_LIDIK: noSprinGasLidik,
      no_sprin_gas_lidik: noSprinGasLidik,
      NOMOR_SPGAS_LIDIK: noSprinGasLidik,
      TGL_SPRIN_GAS_LIDIK: tglSprinGasLidik,
      tgl_sprin_gas_lidik: tglSprinGasLidik,
      TANGGAL_SPGAS_LIDIK: tglSprinGasLidik,
      NOMOR_LI: nomorLi,
      nomor_li: nomorLi,
      NO_LI: nomorLi,
      no_li: nomorLi,
      TANGGAL_LI: tanggalLi,
      tanggal_li: tanggalLi,
      TGL_LI: tanggalLi,
      tgl_li: tanggalLi,
      NO_SPRIN_SIDIK_LANJUTAN: noSprinSidikLanjutan,
      no_sprin_sidik_lanjutan: noSprinSidikLanjutan,
      TGL_SPRIN_SIDIK_LANJUTAN: tglSprinSidikLanjutan,
      tgl_sprin_sidik_lanjutan: tglSprinSidikLanjutan,
      TANGGAL_SPRIN_SIDIK_LANJUTAN: tglSprinSidikLanjutan,
      NO_SPRIN_GAS_SIDIK_LANJUTAN: noSprinGasSidikLanjutan,
      no_sprin_gas_sidik_lanjutan: noSprinGasSidikLanjutan,
      TGL_SPRIN_GAS_SIDIK_LANJUTAN: tglSprinGasSidikLanjutan,
      tgl_sprin_gas_sidik_lanjutan: tglSprinGasSidikLanjutan,
      NO_SP_HENTI_SIDIK: noSpHentiSidik,
      no_sp_henti_sidik: noSpHentiSidik,
      TGL_SP_HENTI_SIDIK: tglSpHentiSidik,
      tgl_sp_henti_sidik: tglSpHentiSidik,
      TANGGAL_SP_HENTI_SIDIK: tglSpHentiSidik,
      NO_TAP_HENTI_SIDIK: noTapHentiSidik,
      no_tap_henti_sidik: noTapHentiSidik,
      TGL_TAP_HENTI_SIDIK: tglTapHentiSidik,
      tgl_tap_henti_sidik: tglTapHentiSidik,
      TANGGAL_TAP_HENTI_SIDIK: tglTapHentiSidik,
      TANGGAL_RESUME: tanggalResume,
      tanggal_resume: tanggalResume,
      TGL_RESUME: tanggalResume,
      tgl_resume: tanggalResume,
      TANGGAL_GELAR_PERKARA: tanggalGelarPerkara,
      tanggal_gelar_perkara: tanggalGelarPerkara,
      TGL_GELAR_PERKARA: tanggalGelarPerkara,
      tgl_gelar_perkara: tanggalGelarPerkara,

      // C. RUJUKAN TINGKAT TERSANGKA (Resmi UPPERCASE)
      NO_SP_TAP_TSK: noSpTapTsk,
      TGL_SP_TAP_TSK: tglSpTapTsk,
      NO_SPRIN_KAP: noSprinKap,
      TGL_SPRIN_KAP: tglSprinKap,
      TANGGAL_SPRIN_KAP: tglSprinKap,
      NO_SPRIN_LEPAS_KAP: noSprinLepasKap,
      no_sprin_lepas_kap: noSprinLepasKap,
      NOMOR_SPRIN_LEPAS_KAP: noSprinLepasKap,
      nomor_sprin_lepas_kap: noSprinLepasKap,
      TGL_SPRIN_LEPAS_KAP: tglSprinLepasKap,
      tgl_sprin_lepas_kap: tglSprinLepasKap,
      TANGGAL_SPRIN_LEPAS_KAP: tglSprinLepasKap,
      tanggal_sprin_lepas_kap: tglSprinLepasKap,
      HARI_LEPAS_KAP: hariLepasKap,
      hari_lepas_kap: hariLepasKap,
      TANGGAL_LEPAS_KAP: tglLepasKap,
      tanggal_lepas_kap: tglLepasKap,
      TGL_LEPAS_KAP: tglLepasKap,
      tgl_lepas_kap: tglLepasKap,
      BULAN_LEPAS_KAP: bulanLepasKap,
      bulan_lepas_kap: bulanLepasKap,
      TAHUN_LEPAS_KAP: tahunLepasKap,
      tahun_lepas_kap: tahunLepasKap,
      TERBILANG_TAHUN_LEPAS_KAP: terbilangTahunLepasKap,
      terbilang_tahun_lepas_kap: terbilangTahunLepasKap,
      JAM_LEPAS_KAP: jamLepasKap,
      jam_lepas_kap: jamLepasKap,
      NAMA_SAKSI_1: saksiBa1.nama,
      nama_saksi_1: saksiBa1.nama,
      NIK_SAKSI_1: saksiBa1.nik,
      nik_saksi_1: saksiBa1.nik,
      TTL_SAKSI_1: saksiBa1.ttl,
      ttl_saksi_1: saksiBa1.ttl,
      PEKERJAAN_SAKSI_1: saksiBa1.pekerjaan,
      pekerjaan_saksi_1: saksiBa1.pekerjaan,
      KERJA_SAKSI_1: saksiBa1.pekerjaan,
      kerja_saksi_1: saksiBa1.pekerjaan,
      KEWARGANEGARAAN_SAKSI_1: saksiBa1.kewarganegaraan,
      kewarganegaraan_saksi_1: saksiBa1.kewarganegaraan,
      AGAMA_SAKSI_1: saksiBa1.agama,
      agama_saksi_1: saksiBa1.agama,
      ALAMAT_SAKSI_1: saksiBa1.alamat,
      alamat_saksi_1: saksiBa1.alamat,
      NAMA_SAKSI_2: saksiBa2.nama,
      nama_saksi_2: saksiBa2.nama,
      NIK_SAKSI_2: saksiBa2.nik,
      nik_saksi_2: saksiBa2.nik,
      TTL_SAKSI_2: saksiBa2.ttl,
      ttl_saksi_2: saksiBa2.ttl,
      PEKERJAAN_SAKSI_2: saksiBa2.pekerjaan,
      pekerjaan_saksi_2: saksiBa2.pekerjaan,
      KERJA_SAKSI_2: saksiBa2.pekerjaan,
      kerja_saksi_2: saksiBa2.pekerjaan,
      KEWARGANEGARAAN_SAKSI_2: saksiBa2.kewarganegaraan,
      kewarganegaraan_saksi_2: saksiBa2.kewarganegaraan,
      AGAMA_SAKSI_2: saksiBa2.agama,
      agama_saksi_2: saksiBa2.agama,
      ALAMAT_SAKSI_2: saksiBa2.alamat,
      alamat_saksi_2: saksiBa2.alamat,
      JABATAN_SAKSI_1: saksiBa1.jabatan,
      jabatan_saksi_1: saksiBa1.jabatan,
      JABATAN_SAKSI_2: saksiBa2.jabatan,
      jabatan_saksi_2: saksiBa2.jabatan,
      HARI_GELEDAH: hariGeledah,
      hari_geledah: hariGeledah,
      TANGGAL_GELEDAH: tglGeledah,
      tanggal_geledah: tglGeledah,
      BULAN_GELEDAH: bulanGeledah,
      bulan_geledah: bulanGeledah,
      TAHUN_GELEDAH: tahunGeledah,
      tahun_geledah: tahunGeledah,
      TERBILANG_TAHUN_GELEDAH: terbilangTahunGeledah,
      terbilang_tahun_geledah: terbilangTahunGeledah,
      JAM_GELEDAH: jamGeledah,
      jam_geledah: jamGeledah,
      LOKASI_GELEDAH: lokasiGeledah,
      lokasi_geledah: lokasiGeledah,
      URAIAN_HASIL_GELEDAH: uraianHasilGeledah,
      uraian_hasil_geledah: uraianHasilGeledah,
      NO_SPRIN_GELEDAH: noSprinGeledah,
      no_sprin_geledah: noSprinGeledah,
      TGL_SPRIN_GELEDAH: tglSprinGeledah,
      tgl_sprin_geledah: tglSprinGeledah,
      TGL_BA_GELEDAH: tglBaGeledah,
      tgl_ba_geledah: tglBaGeledah,
      NO_SURAT_IZIN_GELEDAH: noSuratIzinGeledah,
      no_surat_izin_geledah: noSuratIzinGeledah,
      TGL_SURAT_IZIN_GELEDAH: tglSuratIzinGeledah,
      tgl_surat_izin_geledah: tglSuratIzinGeledah,
      NO_TAP_IZIN_GELEDAH: noTapIzinGeledah,
      no_tap_izin_geledah: noTapIzinGeledah,
      TGL_TAP_IZIN_GELEDAH: tglTapIzinGeledah,
      tgl_tap_izin_geledah: tglTapIzinGeledah,
      NAMA_PENGHUNI_GELEDAH: namaPenghuniGeledah,
      nama_penghuni_geledah: namaPenghuniGeledah,
      NIK_PENGHUNI_GELEDAH: nikPenghuniGeledah,
      nik_penghuni_geledah: nikPenghuniGeledah,
      TTL_PENGHUNI_GELEDAH: ttlPenghuniGeledah,
      ttl_penghuni_geledah: ttlPenghuniGeledah,
      PEKERJAAN_PENGHUNI_GELEDAH: pekerjaanPenghuniGeledah,
      pekerjaan_penghuni_geledah: pekerjaanPenghuniGeledah,
      KEWARGANEGARAAN_PENGHUNI_GELEDAH: kewarganegaraanPenghuniGeledah,
      kewarganegaraan_penghuni_geledah: kewarganegaraanPenghuniGeledah,
      AGAMA_PENGHUNI_GELEDAH: agamaPenghuniGeledah,
      agama_penghuni_geledah: agamaPenghuniGeledah,
      ALAMAT_PENGHUNI_GELEDAH: alamatPenghuniGeledah,
      alamat_penghuni_geledah: alamatPenghuniGeledah,
      ...penangguhanAlihEntries,
      ...pembantaranLanjutanEntries,
      ...penghentianRjEntries,
      ...tahap6Entries,
      ...tahap7Entries,
      ...tahap8Entries,
      ...spdpVarianEntries,
      ...rjSp3Entries,
      ...penyitaanS17Entries,
      HARI_HAN_PU: waktuHanPuTags.HARI_HAN_PU,
      hari_han_pu: waktuHanPuTags.HARI_HAN_PU,
      TANGGAL_HAN_PU: waktuHanPuTags.TANGGAL_HAN_PU,
      tanggal_han_pu: waktuHanPuTags.TANGGAL_HAN_PU,
      BULAN_HAN_PU: waktuHanPuTags.BULAN_HAN_PU,
      bulan_han_pu: waktuHanPuTags.BULAN_HAN_PU,
      TAHUN_HAN_PU: waktuHanPuTags.TAHUN_HAN_PU,
      tahun_han_pu: waktuHanPuTags.TAHUN_HAN_PU,
      TERBILANG_TAHUN_HAN_PU: waktuHanPuTags.TERBILANG_TAHUN_HAN_PU,
      terbilang_tahun_han_pu: waktuHanPuTags.TERBILANG_TAHUN_HAN_PU,
      JAM_HAN_PU: waktuHanPuTags.JAM_HAN_PU,
      jam_han_pu: waktuHanPuTags.JAM_HAN_PU,
      TEMPAT_HAN_PU: tempatHanPu,
      tempat_han_pu: tempatHanPu,
      HARI_HAN_PN1: waktuHanPn1Tags.HARI_HAN_PN1,
      hari_han_pn1: waktuHanPn1Tags.HARI_HAN_PN1,
      TANGGAL_HAN_PN1: waktuHanPn1Tags.TANGGAL_HAN_PN1,
      tanggal_han_pn1: waktuHanPn1Tags.TANGGAL_HAN_PN1,
      BULAN_HAN_PN1: waktuHanPn1Tags.BULAN_HAN_PN1,
      bulan_han_pn1: waktuHanPn1Tags.BULAN_HAN_PN1,
      TAHUN_HAN_PN1: waktuHanPn1Tags.TAHUN_HAN_PN1,
      tahun_han_pn1: waktuHanPn1Tags.TAHUN_HAN_PN1,
      TERBILANG_TAHUN_HAN_PN1: waktuHanPn1Tags.TERBILANG_TAHUN_HAN_PN1,
      terbilang_tahun_han_pn1: waktuHanPn1Tags.TERBILANG_TAHUN_HAN_PN1,
      JAM_HAN_PN1: waktuHanPn1Tags.JAM_HAN_PN1,
      jam_han_pn1: waktuHanPn1Tags.JAM_HAN_PN1,
      TEMPAT_HAN_PN1: tempatHanPn1,
      tempat_han_pn1: tempatHanPn1,
      HARI_HAN_PN2: waktuHanPn2Tags.HARI_HAN_PN2,
      hari_han_pn2: waktuHanPn2Tags.HARI_HAN_PN2,
      TANGGAL_HAN_PN2: waktuHanPn2Tags.TANGGAL_HAN_PN2,
      tanggal_han_pn2: waktuHanPn2Tags.TANGGAL_HAN_PN2,
      BULAN_HAN_PN2: waktuHanPn2Tags.BULAN_HAN_PN2,
      bulan_han_pn2: waktuHanPn2Tags.BULAN_HAN_PN2,
      TAHUN_HAN_PN2: waktuHanPn2Tags.TAHUN_HAN_PN2,
      tahun_han_pn2: waktuHanPn2Tags.TAHUN_HAN_PN2,
      TERBILANG_TAHUN_HAN_PN2: waktuHanPn2Tags.TERBILANG_TAHUN_HAN_PN2,
      terbilang_tahun_han_pn2: waktuHanPn2Tags.TERBILANG_TAHUN_HAN_PN2,
      JAM_HAN_PN2: waktuHanPn2Tags.JAM_HAN_PN2,
      jam_han_pn2: waktuHanPn2Tags.JAM_HAN_PN2,
      TEMPAT_HAN_PN2: tempatHanPn2,
      tempat_han_pn2: tempatHanPn2,
      TEMPAT_AKHIR_HAN: tempatAkhirHan,
      tempat_akhir_han: tempatAkhirHan,
      NO_SPRIN_HAN: effectiveNoSprinHan,
      TGL_SPRIN_HAN: effectiveTglSprinHan,
      NO_PANJANG_HAN_KN: effectivePanjangHanKn,
      TGL_PANJANG_HAN_KN: effectiveTglPanjangHanKn,
      TANGGAL_PANJANG_HAN_KN: effectiveTglPanjangHanKn,
      PANJANG_HAN_KN: effectivePanjangHanKn,
      panjang_han_kn: effectivePanjangHanKn,
      NO_SPRIN_HAN_KN: effectiveNoSprinHanKn,
      no_sprin_han_kn: effectiveNoSprinHanKn,
      TGL_SPRIN_HAN_KN: effectiveTglSprinHanKn,
      tgl_sprin_han_kn: effectiveTglSprinHanKn,
      TANGGAL_SPRIN_HAN_KN: effectiveTglSprinHanKn,
      tanggal_sprin_han_kn: effectiveTglSprinHanKn,
      NO_SPRIN_HAN_PN_1: effectiveNoSprinHanPn1,
      no_sprin_han_pn_1: effectiveNoSprinHanPn1,
      NO_SPRIN_HAN_PN1: effectiveNoSprinHanPn1,
      no_sprin_han_pn1: effectiveNoSprinHanPn1,
      TGL_SPRIN_HAN_PN_1: effectiveTglSprinHanPn1,
      tgl_sprin_han_pn_1: effectiveTglSprinHanPn1,
      TANGGAL_SPRIN_HAN_PN_1: effectiveTglSprinHanPn1,
      tanggal_sprin_han_pn_1: effectiveTglSprinHanPn1,
      TGL_SPRIN_HAN_PN1: effectiveTglSprinHanPn1,
      tgl_sprin_han_pn1: effectiveTglSprinHanPn1,
      NO_TAP_HAN_PN_1: effectiveTapHanPn1,
      TGL_TAP_HAN_PN_1: effectiveTglTapHanPn1,
      TANGGAL_TAP_HAN_PN_1: effectiveTglTapHanPn1,
      TAP_HAN_PN_1: effectiveTapHanPn1,
      tap_han_pn_1: effectiveTapHanPn1,
      NO_SPRIN_HAN_PN_2: effectiveNoSprinHanPn2,
      no_sprin_han_pn_2: effectiveNoSprinHanPn2,
      NO_SPRIN_HAN_PN2: effectiveNoSprinHanPn2,
      no_sprin_han_pn2: effectiveNoSprinHanPn2,
      TGL_SPRIN_HAN_PN_2: effectiveTglSprinHanPn2,
      tgl_sprin_han_pn_2: effectiveTglSprinHanPn2,
      TANGGAL_SPRIN_HAN_PN_2: effectiveTglSprinHanPn2,
      tanggal_sprin_han_pn_2: effectiveTglSprinHanPn2,
      TGL_SPRIN_HAN_PN2: effectiveTglSprinHanPn2,
      tgl_sprin_han_pn2: effectiveTglSprinHanPn2,
      NO_TAP_HAN_PN_2: effectiveTapHanPn2,
      TGL_TAP_HAN_PN_2: effectiveTglTapHanPn2,
      TANGGAL_TAP_HAN_PN_2: effectiveTglTapHanPn2,
      TAP_HAN_PN_2: effectiveTapHanPn2,
      tap_han_pn_2: effectiveTapHanPn2,

      // C.1. TAG PENANGKAPAN (BA_KAP & SPRIN_KAP_DAN_BA)
      HARI_KAP: hariKap,
      hari_kap: hariKap,
      TANGGAL_KAP: tglKap,
      tanggal_kap: tglKap,
      BULAN_KAP: bulanKap,
      bulan_kap: bulanKap,
      TAHUN_KAP: tahunKap,
      tahun_kap: tahunKap,
      TERBILANG_TAHUN_KAP: terbilangTahunKap,
      terbilang_tahun_kap: terbilangTahunKap,
      TERBILANG_TAHUN_BA_KAP: terbilangTahunKap,
      terbilang_tahun_ba_kap: terbilangTahunKap,
      TAHUN_KAP_TERBILANG: terbilangTahunKap,
      tahun_kap_terbilang: terbilangTahunKap,
      JAM_KAP: jamKap,
      jam_kap: jamKap,
      WAKTU_KAP: waktuKap,
      waktu_kap: waktuKap,
      TEMPAT_KAP: tempatKap,
      tempat_kap: tempatKap,
      TGL_KAP: tglKap,
      tgl_kap: tglKap,
      TANGGAL_LENGKAP_KAP: tglLengkapKap,
      tanggal_lengkap_kap: tglLengkapKap,

      // C.2. TAG SPRIN PENAHANAN & PERPANJANGAN PENAHANAN INKLUSIF BERANTAI
      MULAI_DITAHAN: tglMulaiHanFormatted,
      mulai_ditahan: tglMulaiHanFormatted,
      TANGGAL_MULAI_DITAHAN: tglMulaiHanFormatted,
      tanggal_mulai_ditahan: tglMulaiHanFormatted,
      TANGGAL_MULAI_HAN: tglMulaiHanFormatted,
      tanggal_mulai_han: tglMulaiHanFormatted,
      TGL_MULAI_HAN: tglMulaiHanFormatted,
      tgl_mulai_han: tglMulaiHanFormatted,
      SPRIN_MULAI_DITAHAN: tglMulaiHanFormatted,
      sprin_mulai_ditahan: tglMulaiHanFormatted,
      MULAI_PERPANJANGAN: tglMulaiHanFormatted,
      mulai_perpanjangan: tglMulaiHanFormatted,
      AKHIR_DITAHAN: tglAkhirHanFormatted,
      akhir_ditahan: tglAkhirHanFormatted,
      TANGGAL_AKHIR_DITAHAN: tglAkhirHanFormatted,
      tanggal_akhir_ditahan: tglAkhirHanFormatted,
      TANGGAL_AKHIR_HAN: tglAkhirHanFormatted,
      tanggal_akhir_han: tglAkhirHanFormatted,
      TGL_AKHIR_HAN: tglAkhirHanFormatted,
      tgl_akhir_han: tglAkhirHanFormatted,
      SPRIN_AKHIR_DITAHAN: tglAkhirHanFormatted,
      sprin_akhir_ditahan: tglAkhirHanFormatted,
      AKHIR_PERPANJANGAN: tglAkhirHanFormatted,
      akhir_perpanjangan: tglAkhirHanFormatted,
      LAMA_PENAHANAN: lamaPenahananText,
      lama_penahanan: lamaPenahananText,
      MASA_PENAHANAN: lamaPenahananText,
      masa_penahanan: lamaPenahananText,
      TANGGAL_AKHIR_HAN_PENYIDIK: tglAkhirHanPenyidikFormatted || tglAkhirHanFormatted,
      tanggal_akhir_han_penyidik: tglAkhirHanPenyidikFormatted || tglAkhirHanFormatted,
      TGL_AKHIR_HAN_PENYIDIK: tglAkhirHanPenyidikFormatted || tglAkhirHanFormatted,
      tgl_akhir_han_penyidik: tglAkhirHanPenyidikFormatted || tglAkhirHanFormatted,
      TGL_MULAI_JANG_HAN_PU: tglMulaiJangHanPuFormatted || tglMulaiHanFormatted,
      tgl_mulai_jang_han_pu: tglMulaiJangHanPuFormatted || tglMulaiHanFormatted,
      TANGGAL_MULAI_JANG_HAN_PU: tglMulaiJangHanPuFormatted || tglMulaiHanFormatted,
      tanggal_mulai_jang_han_pu: tglMulaiJangHanPuFormatted || tglMulaiHanFormatted,
      TGL_AKHIR_HAN_PU: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      tgl_akhir_han_pu: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      TGL_AKHIR_JANG_HAN_PU: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      tgl_akhir_jang_han_pu: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      TANGGAL_AKHIR_HAN_PU: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      tanggal_akhir_han_pu: tglAkhirHanPuFormatted || tglAkhirHanFormatted,
      TGL_MULAI_JANG_HAN_PN1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      tgl_mulai_jang_han_pn1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      TGL_MULAI_JANG_HAN_PN_1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      tgl_mulai_jang_han_pn_1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      TANGGAL_MULAI_JANG_HAN_PN1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      tanggal_mulai_jang_han_pn1: tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted,
      TGL_AKHIR_HAN_PN1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      tgl_akhir_han_pn1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      TGL_AKHIR_HAN_PN_1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      tgl_akhir_han_pn_1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      TGL_AKHIR_JANG_HAN_PN1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      tgl_akhir_jang_han_pn1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      TANGGAL_AKHIR_HAN_PN1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      tanggal_akhir_han_pn1: tglAkhirHanPn1Formatted || tglAkhirHanFormatted,
      TGL_MULAI_JANG_HAN_PN2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      tgl_mulai_jang_han_pn2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      TGL_MULAI_JANG_HAN_PN_2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      tgl_mulai_jang_han_pn_2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      TANGGAL_MULAI_JANG_HAN_PN2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      tanggal_mulai_jang_han_pn2: tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted,
      TGL_AKHIR_HAN_PN2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      tgl_akhir_han_pn2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      TGL_AKHIR_HAN_PN_2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      tgl_akhir_han_pn_2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      TGL_AKHIR_JANG_HAN_PN2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      tgl_akhir_jang_han_pn2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      TANGGAL_AKHIR_HAN_PN2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      tanggal_akhir_han_pn2: tglAkhirHanPn2Formatted || tglAkhirHanFormatted,
      TEMPAT_HAN: tempatHan,
      tempat_han: tempatHan,
      TEMPAT_PENAHANAN: tempatHan,
      tempat_penahanan: tempatHan,
      TEMPAT_RUTAN_HAN: tempatHan,
      tempat_rutan_han: tempatHan,
      NO_SPGL_TSK: noSpglTsk,
      no_spgl_tsk: noSpglTsk,
      NOMOR_SPGL_TSK: noSpglTsk,
      nomor_spgl_tsk: noSpglTsk,
      TGL_SPGL_TSK: tglSpglTsk,
      tgl_spgl_tsk: tglSpglTsk,
      TANGGAL_SPGL_TSK: tglSpglTsk,
      tanggal_spgl_tsk: tglSpglTsk,

      // C.3. TAG BA PENAHANAN (BA_HAN, SPRIN_HAN_DAN_BA, & SPRIN_PANJANG_HAN_*_DAN_BA)
      HARI_HAN: hariHan,
      hari_han: hariHan,
      HARI_BA_HAN: hariHan,
      hari_ba_han: hariHan,
      TANGGAL_HAN: tglHan,
      tanggal_han: tglHan,
      TANGGAL_BA_HAN: tglHan,
      tanggal_ba_han: tglHan,
      BULAN_HAN: bulanHan,
      bulan_han: bulanHan,
      BULAN_BA_HAN: bulanHan,
      bulan_ba_han: bulanHan,
      TAHUN_HAN: tahunHan,
      tahun_han: tahunHan,
      TAHUN_BA_HAN: tahunHan,
      tahun_ba_han: tahunHan,
      TERBILANG_TAHUN_HAN: terbilangTahunHan,
      terbilang_tahun_han: terbilangTahunHan,
      TERBILANG_TAHUN_BA_HAN: terbilangTahunHan,
      terbilang_tahun_ba_han: terbilangTahunHan,
      TAHUN_HAN_TERBILANG: terbilangTahunHan,
      tahun_han_terbilang: terbilangTahunHan,
      TAHUN_BA_HAN_TERBILANG: terbilangTahunHan,
      tahun_ba_han_terbilang: terbilangTahunHan,
      JAM_HAN: jamHan,
      jam_han: jamHan,
      JAM_BA_HAN: jamHan,
      jam_ba_han: jamHan,
      WAKTU_HAN: waktuHan,
      waktu_han: waktuHan,
      WAKTU_PENAHANAN: waktuHan,
      waktu_penahanan: waktuHan,
      TGL_HAN: tglHan,
      tgl_han: tglHan,
      TANGGAL_LENGKAP_HAN: tglLengkapHan,
      tanggal_lengkap_han: tglLengkapHan,
      LAMA_HARI_HAN: lamaHariHan,
      lama_hari_han: lamaHariHan,
      HARI_KELUAR_HAN: hariKeluarHan,
      hari_keluar_han: hariKeluarHan,
      TANGGAL_KELUAR_HAN: tglKeluarHan,
      tanggal_keluar_han: tglKeluarHan,
      TGL_KELUAR_HAN: tglKeluarHan,
      tgl_keluar_han: tglKeluarHan,
      BULAN_KELUAR_HAN: bulanKeluarHan,
      bulan_keluar_han: bulanKeluarHan,
      TAHUN_KELUAR_HAN: tahunKeluarHan,
      tahun_keluar_han: tahunKeluarHan,
      TERBILANG_TAHUN_KELUAR_HAN: terbilangTahunKeluarHan,
      terbilang_tahun_keluar_han: terbilangTahunKeluarHan,
      TANGGAL_LENGKAP_KELUAR_HAN: tglLengkapKeluarHan,
      tanggal_lengkap_keluar_han: tglLengkapKeluarHan,
      TEMPAT_KELUAR_HAN: tempatKeluarHan,
      tempat_keluar_han: tempatKeluarHan,

      // C.4. TAG SURAT PANGGILAN TERSANGKA & SAKSI (SPGL_TSK_1/2 & SPGL_SAKSI_1/2)
      HARI_PANGGILAN: hariPanggilan,
      hari_panggilan: hariPanggilan,
      TANGGAL_PANGGILAN: tanggalPanggilanFormatted,
      tanggal_panggilan: tanggalPanggilanFormatted,
      TGL_PANGGILAN: tanggalPanggilanFormatted,
      tgl_panggilan: tanggalPanggilanFormatted,
      JAM_PANGGILAN: jamPanggilanFormatted,
      jam_panggilan: jamPanggilanFormatted,
      TEMPAT_PANGGILAN: tempatPanggilan,
      tempat_panggilan: tempatPanggilan,
      MENEMUI_SIAPA: menemuiSiapa,
      menemui_siapa: menemuiSiapa,
      JABATAN_PEMANGGIL: jabatanPemanggil,
      jabatan_pemanggil: jabatanPemanggil,
      JABATAN_PEMANGGIL_UPPER: jabatanPemanggilUpper,
      jabatan_pemanggil_upper: jabatanPemanggilUpper,
      MENEMUI_JABATAN: jabatanPemanggil,
      menemui_jabatan: jabatanPemanggil,
      NO_HP_PENYIDIK: effectiveNoHpKoordinasi,
      no_hp_penyidik: effectiveNoHpKoordinasi,
      HP_PENYIDIK: effectiveNoHpKoordinasi,
      hp_penyidik: effectiveNoHpKoordinasi,
      TELEPON_PENYIDIK: effectiveNoHpKoordinasi,
      telepon_penyidik: effectiveNoHpKoordinasi,
      ...(effectiveNoHpKoordinasi ? {
        NO_HP: effectiveNoHpKoordinasi,
        no_hp: effectiveNoHpKoordinasi
      } : {}),

      // D. UNSUR YURIDIS & PERKARA (Resmi UPPERCASE)
      DASAR_PASAL_UU: dasarPasalUu,
      PASAL: pasal,
      TINDAK_PIDANA: tindakPidana,
      TEMPAT_KEJADIAN: tempatKejadian,
      WAKTU_KEJADIAN: waktuKejadian,
      STATUS_KASUS: statusKasus,

      // E. IDENTITAS PIHAK (Resmi UPPERCASE)
      NAMA_TERSANGKA: namaTersangka,
      NAMA_PELAPOR: namaPelapor,
      NAMA_TERLAPOR: namaTerlapor,
      NIK: nik,
      JENIS_KELAMIN: jenisKelamin,
      TEMPAT_LAHIR: tempatLahir,
      TGL_LAHIR: formattedTglLahirSuspect,
      TTL: ttl,
      UMUR: umur,
      AGAMA: agama,
      PEKERJAAN: pekerjaan,
      KEWARGANEGARAAN: kewarganegaraan,
      PENDIDIKAN: pendidikan,
      STATUS_KAWIN: statusKawin,
      status_kawin: statusKawin,
      STATUS_NIKAH: statusKawin,
      status_nikah: statusKawin,
      STATUS_PERNIKAHAN: statusKawin,
      status_pernikahan: statusKawin,
      ALAMAT: alamat,

      // E.1. IDENTITAS TERSANGKA LENGKAP & STATUS TERSANGKA
      NIK_TERSANGKA: nik,
      nik_tersangka: nik,
      TTL_TERSANGKA: ttl,
      ttl_tersangka: ttl,
      TEMPAT_LAHIR_TERSANGKA: tempatLahir,
      tempat_lahir_tersangka: tempatLahir,
      TGL_LAHIR_TERSANGKA: formattedTglLahirSuspect,
      tgl_lahir_tersangka: formattedTglLahirSuspect,
      JENIS_KELAMIN_TERSANGKA: jenisKelamin,
      jenis_kelamin_tersangka: jenisKelamin,
      AGAMA_TERSANGKA: agama,
      agama_tersangka: agama,
      PEKERJAAN_TERSANGKA: pekerjaan,
      pekerjaan_tersangka: pekerjaan,
      KEWARGANEGARAAN_TERSANGKA: kewarganegaraan,
      kewarganegaraan_tersangka: kewarganegaraan,
      PENDIDIKAN_TERSANGKA: pendidikan,
      pendidikan_tersangka: pendidikan,
      STATUS_KAWIN_TERSANGKA: statusKawin,
      status_kawin_tersangka: statusKawin,
      STATUS_NIKAH_TERSANGKA: statusKawin,
      status_nikah_tersangka: statusKawin,
      STATUS_PERNIKAHAN_TERSANGKA: statusKawin,
      status_pernikahan_tersangka: statusKawin,
      ALAMAT_TERSANGKA: alamat,
      alamat_tersangka: alamat,
      KONTAK_TERSANGKA: kontakTersangka,
      kontak_tersangka: kontakTersangka,
      STATUS_TERSANGKA_LABEL: statusTersangkaLabel,
      status_tersangka_label: statusTersangkaLabel,
      URUTAN_TERSANGKA: urutanTersangka,
      urutan_tersangka: urutanTersangka,

      // E.2. IDENTITAS KORBAN (10 Tag Standar Mindik)
      KORBAN_NAMA: korbanNama,
      korban_nama: korbanNama,
      KORBAN_NIK: korbanNik,
      korban_nik: korbanNik,
      KORBAN_JK: korbanJk,
      korban_jk: korbanJk,
      KORBAN_JENIS_KELAMIN: korbanJk,
      korban_jenis_kelamin: korbanJk,
      KORBAN_TTL: korbanTtl,
      korban_ttl: korbanTtl,
      KORBAN_UMUR: korbanUmur,
      korban_umur: korbanUmur,
      KORBAN_KERJA: korbanKerja,
      korban_kerja: korbanKerja,
      KORBAN_PEKERJAAN: korbanKerja,
      korban_pekerjaan: korbanKerja,
      KORBAN_WARGA: korbanWarga,
      korban_warga: korbanWarga,
      KORBAN_KEWARGANEGARAAN: korbanWarga,
      korban_kewarganegaraan: korbanWarga,
      KORBAN_DIDIK: korbanDidik,
      korban_didik: korbanDidik,
      KORBAN_PENDIDIKAN: korbanDidik,
      korban_pendidikan: korbanDidik,
      KORBAN_AGAMA: korbanAgama,
      korban_agama: korbanAgama,
      KORBAN_ALAMAT: korbanAlamat,
      korban_alamat: korbanAlamat,

    // F. PENYIDIK & PEJABAT (Resmi UPPERCASE)
    // Tanda Tangan Kasat Reskrim (Pemberi Perintah / Penandatangan Utama)
    ATASAN_NAMA: atasanNama,
    ATASAN_PANGKAT: atasanPangkat,
    ATASAN_PANGKAT_LENGKAP: atasanPangkat,
    atasan_pangkat_lengkap: atasanPangkat,
    ATASAN_NRP: atasanNrp,
    ATASAN_JABATAN: atasanJabatan,
    ATASAN_PANGKAT_NRP: atasanPangkatNrp,

    // Tanda Tangan Kanit / Yang Menerima Perintah / Pemeriksa BA (Pangkat Lengkap pada Penandatangan & Jabatan Berbasis Pangkat)
    PENYIDIK_NAMA: penyidikNama,
    PENYIDIK_PANGKAT: penyidikPangkat,
    PENYIDIK_PANGKAT_LENGKAP: penyidikPangkat,
    penyidik_pangkat_lengkap: penyidikPangkat,
    PENYIDIK_NRP: penyidikNrp,
    PENYIDIK_JABATAN: penyidikJabatan,
    PENYIDIK_JABATAN_UPPER: penyidikJabatanUpper,
    penyidik_jabatan_upper: penyidikJabatanUpper,
    PENYIDIK_PANGKAT_NRP: penyidikPangkatNrp,

    // Aliases spesifik Yang Menerima Perintah / Kanit / Penerima Perintah
    YANG_MENERIMA_PERINTAH_NAMA: penyidikNama,
    YANG_MENERIMA_PERINTAH_PANGKAT: penyidikPangkat,
    YANG_MENERIMA_PERINTAH_PANGKAT_LENGKAP: penyidikPangkat,
    yang_menerima_perintah_pangkat_lengkap: penyidikPangkat,
    YANG_MENERIMA_PERINTAH_NRP: penyidikNrp,
    YANG_MENERIMA_PERINTAH_JABATAN: penyidikJabatan,
    YANG_MENERIMA_PERINTAH_PANGKAT_NRP: penyidikPangkatNrp,
    PENERIMA_PERINTAH_NAMA: penyidikNama,
    PENERIMA_PERINTAH_PANGKAT: penyidikPangkat,
    PENERIMA_PERINTAH_PANGKAT_LENGKAP: penyidikPangkat,
    penerima_perintah_pangkat_lengkap: penyidikPangkat,
    PENERIMA_PERINTAH_NRP: penyidikNrp,
    PENERIMA_PERINTAH_JABATAN: penyidikJabatan,
    PENERIMA_PERINTAH_PANGKAT_NRP: penyidikPangkatNrp,
    KANIT_NAMA: penyidikNama,
    KANIT_PANGKAT: penyidikPangkat,
    KANIT_PANGKAT_LENGKAP: penyidikPangkat,
    kanit_pangkat_lengkap: penyidikPangkat,
    KANIT_NRP: penyidikNrp,
    KANIT_JABATAN: penyidikJabatan,
    KANIT_PANGKAT_NRP: penyidikPangkatNrp,
    PENYIDIK_1_PANGKAT_LENGKAP: penyidik1PangkatSingkat,

    // Penyidik Penangan Perkara (Bukti Penyerahan Surat - Pangkat Lengkap pada Penandatangan, Jabatan Berbasis Pangkat, & No. HP)
    PENYIDIK_PENANGAN_NAMA: penanganNama,
    PENYIDIK_PENANGAN_PANGKAT: penanganPangkat,
    PENYIDIK_PENANGAN_PANGKAT_LENGKAP: penanganPangkat,
    penyidik_penangan_pangkat_lengkap: penanganPangkat,
    PENYIDIK_PENANGAN_NRP: penanganNrp,
    PENYIDIK_PENANGAN_JABATAN: penanganJabatan,
    PENYIDIK_PENANGAN_JABATAN_UPPER: penanganJabatanUpper,
    penyidik_penangan_jabatan_upper: penanganJabatanUpper,
    PENYIDIK_PENANGAN_PANGKAT_NRP: penanganPangkatNrp,
    PENYIDIK_PENANGAN_NO_HP: penanganNoHp,
    penyidik_penangan_no_hp: penanganNoHp,
    NO_HP_PENYIDIK_PENANGAN: penanganNoHp,
    no_hp_penyidik_penangan: penanganNoHp,
    PENYIDIK_PENANGAN_HP: penanganNoHp,
    penyidik_penangan_hp: penanganNoHp,

      // Daftar Tim Penerima Perintah (Personel 1 s.d. 5) - Pangkat Singkat untuk Batang Tubuh
      PENYIDIK_1_NAMA: penyidik1Nama,
      PENYIDIK_1_PANGKAT: penyidik1PangkatSingkat,
      PENYIDIK_1_NRP: penyidik1Nrp,
      PENYIDIK_1_JABATAN: penyidik1Jabatan,
      PENYIDIK_1_PANGKAT_NRP: penyidik1PangkatNrp,

      PENYIDIK_2_NAMA: penyidik2Nama,
      PENYIDIK_2_PANGKAT: penyidik2Pangkat,
      PENYIDIK_2_NRP: penyidik2Nrp,
      PENYIDIK_2_JABATAN: penyidik2Jabatan,
      PENYIDIK_2_PANGKAT_NRP: penyidik2PangkatNrp,

      PENYIDIK_3_NAMA: penyidik3Nama,
      PENYIDIK_3_PANGKAT: penyidik3Pangkat,
      PENYIDIK_3_NRP: penyidik3Nrp,
      PENYIDIK_3_JABATAN: penyidik3Jabatan,
      PENYIDIK_3_PANGKAT_NRP: penyidik3PangkatNrp,

      PENYIDIK_4_NAMA: penyidik4Nama,
      PENYIDIK_4_PANGKAT: penyidik4Pangkat,
      PENYIDIK_4_NRP: penyidik4Nrp,
      PENYIDIK_4_JABATAN: penyidik4Jabatan,
      PENYIDIK_4_PANGKAT_NRP: penyidik4PangkatNrp,

      PENYIDIK_5_NAMA: penyidik5Nama,
      PENYIDIK_5_PANGKAT: penyidik5Pangkat,
      PENYIDIK_5_NRP: penyidik5Nrp,
      PENYIDIK_5_JABATAN: penyidik5Jabatan,
      PENYIDIK_5_PANGKAT_NRP: penyidik5PangkatNrp,

      // Aliases lowercase & format pendukung untuk kompatibilitas template fleksibel
      tempat_surat: tempatSurat,
      tujuan_surat: tujuanSurat,
      alamat_tujuan: alamatTujuan,

      nomor_lp: nomorLp,
      tanggal_lp: tanggalLp,
      TGL_LP: tanggalLp,
      tgl_lp: tanggalLp,

      no_sprin_sidik: noSprinSidik,
      tgl_sprin_sidik: tglSprinSidik,
      TANGGAL_SPRIN_SIDIK: tglSprinSidik,
      tanggal_sprin_sidik: tglSprinSidik,
      NOMOR_SPRIN_SIDIK: noSprinSidik,
      nomor_sprin_sidik: noSprinSidik,
      NO_SP_SIDIK: noSprinSidik,
      no_sp_sidik: noSprinSidik,
      TGL_SP_SIDIK: tglSprinSidik,
      tgl_sp_sidik: tglSprinSidik,

      no_sprin_gas_sidik: noSprinGasSidik,
      tgl_sprin_gas_sidik: tglSprinGasSidik,
      TANGGAL_SPRIN_GAS_SIDIK: tglSprinGasSidik,
      tanggal_sprin_gas_sidik: tglSprinGasSidik,
      NOMOR_SPRIN_GAS_SIDIK: noSprinGasSidik,
      nomor_sprin_gas_sidik: noSprinGasSidik,
      NO_SP_GAS_SIDIK: noSprinGasSidik,
      no_sp_gas_sidik: noSprinGasSidik,
      TGL_SP_GAS_SIDIK: tglSprinGasSidik,
      tgl_sp_gas_sidik: tglSprinGasSidik,
      TANGGAL_SP_GAS_SIDIK: tglSprinGasSidik,
      tanggal_sp_gas_sidik: tglSprinGasSidik,

      no_spdp: noSpdp,
      tgl_spdp: tglSpdp,
      TANGGAL_SPDP: tglSpdp,
      tanggal_spdp: tglSpdp,

      no_p21_kn: noP21Kn,
      tgl_p21_kn: tglP21Kn,

      no_sp_tap_tsk: noSpTapTsk,
      tgl_sp_tap_tsk: tglSpTapTsk,
      TANGGAL_SP_TAP_TSK: tglSpTapTsk,
      tanggal_sp_tap_tsk: tglSpTapTsk,
      TANGGAL_PENETAPAN: tglSpTapTsk,
      tanggal_penetapan: tglSpTapTsk,
      NOMOR_SP_TAP: noSpTapTsk,
      nomor_sp_tap: noSpTapTsk,
      NO_SP_TAP: noSpTapTsk,
      no_sp_tap: noSpTapTsk,
      SP_TAP_TSK: noSpTapTsk,
      sp_tap_tsk: noSpTapTsk,
      NOMOR_SP_TAP_TSK: noSpTapTsk,
      nomor_sp_tap_tsk: noSpTapTsk,

      no_sprin_kap: noSprinKap,
      tgl_sprin_kap: tglSprinKap,
      TANGGAL_SPRIN_KAP: tglSprinKap,
      tanggal_sprin_kap: tglSprinKap,

      no_sprin_han: noSprinHan,
      tgl_sprin_han: tglSprinHan,
      TANGGAL_SPRIN_HAN: tglSprinHan,
      tanggal_sprin_han: tglSprinHan,

      no_panjang_han_kn: noPanjangHanKn,
      tgl_panjang_han_kn: tglPanjangHanKn,
      no_sprin_han_kn: noSprinHanKn,
      tgl_sprin_han_kn: tglSprinHanKn,
      no_tap_han_pn_1: noTapHanPn1,
      tgl_tap_han_pn_1: tglTapHanPn1,
      no_tap_han_pn_2: noTapHanPn2,
      tgl_tap_han_pn_2: tglTapHanPn2,

      dasar_pasal_uu: dasarPasalUu,
      pasal: pasal,
      tindak_pidana: tindakPidana,
      tempat_kejadian: tempatKejadian,
      waktu_kejadian: waktuKejadian,
      status_kasus: statusKasus,

      nama_tersangka: namaTersangka,
      nama_pelapor: namaPelapor,
      nama_terlapor: namaTerlapor,
      TERLAPOR_NAMA: namaTerlapor,
      terlapor_nama: namaTerlapor,
      TERLAPOR: namaTerlapor,
      terlapor: namaTerlapor,
      nik: nik,
      jenis_kelamin: jenisKelamin,
      tempat_lahir: tempatLahir,
      tgl_lahir: formattedTglLahirSuspect,
      ttl: ttl,
      umur: umur,
      agama: agama,
      pekerjaan: pekerjaan,
      kewarganegaraan: kewarganegaraan,
      pendidikan: pendidikan,
      alamat: alamat,

      // Lowercase Aliases
      atasan_nama: atasanNama,
      atasan_pangkat: atasanPangkat,
      atasan_nrp: atasanNrp,
      atasan_jabatan: atasanJabatan,
      atasan_pangkat_nrp: atasanPangkatNrp,

      penyidik_nama: penyidikNama,
      penyidik_pangkat: penyidikPangkat,
      penyidik_nrp: penyidikNrp,
      penyidik_jabatan: penyidikJabatan,
      penyidik_pangkat_nrp: penyidikPangkatNrp,

      yang_menerima_perintah_nama: penyidikNama,
      yang_menerima_perintah_pangkat: penyidikPangkat,
      yang_menerima_perintah_nrp: penyidikNrp,
      yang_menerima_perintah_jabatan: penyidikJabatan,
      yang_menerima_perintah_pangkat_nrp: penyidikPangkatNrp,
      penerima_perintah_nama: penyidikNama,
      penerima_perintah_pangkat: penyidikPangkat,
      penerima_perintah_nrp: penyidikNrp,
      penerima_perintah_jabatan: penyidikJabatan,
      penerima_perintah_pangkat_nrp: penyidikPangkatNrp,
      kanit_nama: penyidikNama,
      kanit_pangkat: penyidikPangkat,
      kanit_nrp: penyidikNrp,
      kanit_jabatan: penyidikJabatan,
      kanit_pangkat_nrp: penyidikPangkatNrp,
      penyidik_pangkat_lengkap: penyidikPangkat,
      penyidik_1_pangkat_lengkap: toPangkatLengkap(penyidik1PangkatRaw),

      penyidik_penangan_nama: penanganNama,
      penyidik_penangan_pangkat: penanganPangkat,
      penyidik_penangan_nrp: penanganNrp,
      penyidik_penangan_jabatan: penanganJabatan,
      penyidik_penangan_pangkat_nrp: penanganPangkatNrp,

      penyidik_1_nama: penyidik1Nama,
      penyidik_1_pangkat: penyidik1PangkatSingkat,
      penyidik_1_nrp: penyidik1Nrp,
      penyidik_1_jabatan: penyidik1Jabatan,
      penyidik_1_pangkat_nrp: penyidik1PangkatNrp,

      penyidik_2_nama: penyidik2Nama,
      penyidik_2_pangkat: penyidik2PangkatSingkat,
      penyidik_2_nrp: penyidik2Nrp,
      penyidik_2_jabatan: penyidik2Jabatan,
      penyidik_2_pangkat_nrp: penyidik2PangkatNrp,

      penyidik_3_nama: penyidik3Nama,
      penyidik_3_pangkat: penyidik3PangkatSingkat,
      penyidik_3_nrp: penyidik3Nrp,
      penyidik_3_jabatan: penyidik3Jabatan,
      penyidik_3_pangkat_nrp: penyidik3PangkatNrp,

      penyidik_4_nama: penyidik4Nama,
      penyidik_4_pangkat: penyidik4PangkatSingkat,
      penyidik_4_nrp: penyidik4Nrp,
      penyidik_4_jabatan: penyidik4Jabatan,
      penyidik_4_pangkat_nrp: penyidik4PangkatNrp,

      penyidik_5_nama: penyidik5Nama,
      penyidik_5_pangkat: penyidik5PangkatSingkat,
      penyidik_5_nrp: penyidik5Nrp,
      penyidik_5_jabatan: penyidik5Jabatan,
      penyidik_5_pangkat_nrp: penyidik5PangkatNrp,

      tim_penyidik: timPenyidik,
      TIM_PENYIDIK: timPenyidik,
      petugas_list: timPenyidik,
      PETUGAS_LIST: timPenyidik,
      penyidik_list: timPenyidik,
      PENYIDIK_LIST: timPenyidik,
      investigators_list: timPenyidik,
      INVESTIGATORS_LIST: timPenyidik,

      // Legacy Aliases
      DOC_NO: effectiveNomorSurat || nomorSurat || '',
      doc_no: effectiveNomorSurat || nomorSurat || '',
      DOC_LOCATION: tempatSurat,
      doc_location: tempatSurat,
      DOC_DATE: tanggalSurat,
      doc_date: tanggalSurat,

      // Dukungan Multi-Tersangka & Terlapor (Array Perulangan Dokumen Kolektif, misal SPDP)
      tersangka_list: (() => {
        const rawTskArr = deduplicateSubjectRecords(
          [
            ...(Array.isArray(suspectsList) && suspectsList.length > 0 ? suspectsList : (activeSuspect ? [activeSuspect] : []))
              .filter((s) => s && (s.status === 'tersangka' || !s.status)),
            ...(Array.isArray(activeCase?.tersangka_list) ? activeCase.tersangka_list : []),
            ...(Array.isArray(activeCase?.references?.tersangka_list) ? activeCase.references.tersangka_list : [])
          ],
          'Tersangka'
        );
        const tapRes = resolvePerSuspectDocuments(rawTskArr, archivedDocs, 'TAP_TSK', activeCase);
        const kapRes = resolvePerSuspectDocuments(rawTskArr, archivedDocs, 'SPRIN_KAP', activeCase);
        const hanRes = resolvePerSuspectDocuments(rawTskArr, archivedDocs, 'SPRIN_HAN', activeCase);
        return rawTskArr.map((s, idx) => {
          const sTglLahir = s.tgl_lahir || s.tanggal_lahir || '';
          const formattedSTglLahir = formatTanggalIndonesia(sTglLahir);
          const sTapNo = tapRes[idx]?.docNo || '';
          const sTapTgl = tapRes[idx]?.formattedDocDate || '';
          const sKapNo = kapRes[idx]?.docNo || '';
          const sKapTgl = kapRes[idx]?.formattedDocDate || '';
          const sHanNo = hanRes[idx]?.docNo || '';
          const sHanTgl = hanRes[idx]?.formattedDocDate || '';
          return {
            no: idx + 1,
            nama: s.nama || '',
            nik: s.nik || '',
            jenis_kelamin: s.jenis_kelamin || '',
            ttl: (s.tempat_lahir && sTglLahir) ? `${s.tempat_lahir}, ${formattedSTglLahir}` : (s.ttl || s.pob_dob || s.tempat_lahir || ''),
            tempat_lahir: s.tempat_lahir || '',
            tgl_lahir: formattedSTglLahir,
            umur: s.umur ? (String(s.umur).includes('Tahun') ? String(s.umur) : `${s.umur} Tahun`) : '',
            agama: s.agama || '',
            pekerjaan: s.pekerjaan || '',
            pendidikan: s.pendidikan || '',
            kewarganegaraan: s.kewarganegaraan || 'Indonesia',
            status_kawin: s.status_pernikahan || s.marital_status || '',
            status_tersangka_label: s.status_tersangka_label || `Tersangka ${idx === 0 ? 'I' : idx === 1 ? 'II' : idx === 2 ? 'III' : idx === 3 ? 'IV' : idx + 1}`,
            urutan_tersangka: s.urutan_tersangka || (idx + 1),
            nomor_sp_tap: sTapNo,
            no_sp_tap_tsk: sTapNo,
            nomor_sp_tap_tsk: sTapNo,
            tanggal_sp_tap: sTapTgl,
            tgl_sp_tap: sTapTgl,
            tgl_sp_tap_tsk: sTapTgl,
            no_sprin_kap: sKapNo,
            tgl_sprin_kap: sKapTgl,
            no_sprin_han: sHanNo,
            tgl_sprin_han: sHanTgl
          };
        });
      })(),

      terlapor_list: (() => {
        const combined = resolveCaseTerlaporFallback(suspectsList, activeCase, activeCase?.references || {});
        return combined.map((s, idx) => {
          const sTglLahir = s.tgl_lahir || s.tanggal_lahir || '';
          const formattedSTglLahir = formatTanggalIndonesia(sTglLahir);
          return {
            no: idx + 1,
            nama: s.nama || '',
            nik: s.nik || '',
            jenis_kelamin: s.jenis_kelamin || '',
            ttl: (s.tempat_lahir && sTglLahir) ? `${s.tempat_lahir}, ${formattedSTglLahir}` : (s.ttl || s.pob_dob || s.tempat_lahir || ''),
            tempat_lahir: s.tempat_lahir || '',
            tgl_lahir: formattedSTglLahir,
            umur: s.umur ? (String(s.umur).includes('Tahun') ? String(s.umur) : `${s.umur} Tahun`) : '',
            agama: s.agama || '',
            pekerjaan: s.pekerjaan || '',
            pendidikan: s.pendidikan || '',
            kewarganegaraan: s.kewarganegaraan || 'Indonesia',
            status_kawin: s.status_pernikahan || s.marital_status || '',
            alamat: s.alamat || '',
            kontak: s.kontak || s.phone || s.no_hp || ''
          };
        });
      })(),

      korban_list: (rawVictimsList.length > 0 ? rawVictimsList : (korbanNama ? [{
        nama: korbanNama,
        nik: korbanNik,
        jenis_kelamin: korbanJk,
        ttl: korbanTtl,
        umur: korbanUmur,
        pekerjaan: korbanKerja,
        kewarganegaraan: korbanWarga,
        pendidikan: korbanDidik,
        agama: korbanAgama,
        alamat: korbanAlamat,
      }] : [])).map((v, idx) => ({
        no: idx + 1,
        nama: v.nama || '',
        nik: v.nik || '',
        jenis_kelamin: v.jenis_kelamin || '',
        ttl: v.ttl || '',
        umur: v.umur ? (String(v.umur).includes('Tahun') ? String(v.umur) : `${v.umur} Tahun`) : '',
        pekerjaan: v.pekerjaan || '',
        kewarganegaraan: v.kewarganegaraan || 'Indonesia',
        pendidikan: v.pendidikan || '',
        agama: v.agama || '',
        alamat: v.alamat || ''
      }))
    };

    baseMap.TERSANGKA = baseMap.tersangka_list;
    baseMap.tersangka = baseMap.tersangka_list;
    baseMap.TERSANGKA_LIST = baseMap.tersangka_list;

    // PISAHKAN DAFTAR SUBJEK UNTUK TAG INDIVIDUAL TSK_1..5 DAN TERLAPOR_1..5
    const isTerlaporDoc = canonicalTplCode === 'SPDP_TERLAPOR' ||
      tplCode.includes('TERLAPOR') ||
      tplName.includes('terlapor');

    const allSubjek = Array.isArray(suspectsList) && suspectsList.length > 0
      ? suspectsList
      : (activeSuspect ? [activeSuspect] : []);

    const allKnownSubjectsPool = [
      ...allSubjek,
      ...(Array.isArray(activeCase?.tersangka_list) ? activeCase.tersangka_list : []),
      ...(Array.isArray(activeCase?.references?.tersangka_list) ? activeCase.references.tersangka_list : []),
      ...(Array.isArray(activeCase?.terlapor_list) ? activeCase.terlapor_list : []),
      ...(Array.isArray(activeCase?.references?.terlapor_list) ? activeCase.references.terlapor_list : []),
      ...(Array.isArray(activeCase?.saksi_list) ? activeCase.saksi_list : []),
      ...(Array.isArray(activeCase?.references?.saksi_list) ? activeCase.references.saksi_list : []),
      ...(Array.isArray(activeCase?.saksi) ? activeCase.saksi : []),
      ...(Array.isArray(activeCase?.pelapor_list) ? activeCase.pelapor_list : []),
      ...(Array.isArray(activeCase?.references?.pelapor_list) ? activeCase.references.pelapor_list : []),
      ...(allSubjek.length === 0 && activeCase?.person ? [activeCase.person] : []),
      ...(allSubjek.length === 0 && namaTerlapor ? [{ nama: namaTerlapor }] : [])
    ];

    const rawSelectedFromForm = selectedSubjectsArg.length > 0
      ? selectedSubjectsArg
      : (Array.isArray(cleanInput.__SELECTED_SUBJECTS__) && cleanInput.__SELECTED_SUBJECTS__.length > 0
        ? cleanInput.__SELECTED_SUBJECTS__
        : (Array.isArray(formValues?.__SELECTED_SUBJECTS__) ? formValues.__SELECTED_SUBJECTS__ : []));

    // Daftar subjek yang dicentang manual di UI (termasuk bila status di DB sudah menjadi 'tersangka')
    const selectedSubjectsClean = deduplicateSubjectRecords(
      rawSelectedFromForm.map(item => enrichSubjectWithPool(item, allKnownSubjectsPool)),
      'Subjek'
    );

    // Fallback gabungan unik Terlapor: hanya dari caseSuspects (termasuk 'tersangka' bila 'terlapor' murni kosong) + terlapor_list + legacy fallback bila kosong
    const fallbackTerlaporClean = resolveCaseTerlaporFallback(allSubjek, activeCase, activeCase?.references || {})
      .map(item => enrichSubjectWithPool(item, allKnownSubjectsPool));
    const fallbackTerlaporDeduped = deduplicateSubjectRecords(fallbackTerlaporClean, 'Terlapor');

    // Prioritas utama: subjek terpilih di UI (__SELECTED_SUBJECTS__ / selectedSubjects), lalu fallback terlapor kasus
    const effectiveTargetTerlapor = selectedSubjectsClean.length > 0
      ? selectedSubjectsClean
      : fallbackTerlaporDeduped;

    const rawTersangkaCombined = [
      ...allSubjek.filter((s) => s && (s.status === 'tersangka' || !s.status)),
      ...(Array.isArray(activeCase?.tersangka_list) ? activeCase.tersangka_list : []),
      ...(Array.isArray(activeCase?.references?.tersangka_list) ? activeCase.references.tersangka_list : [])
    ].map(item => enrichSubjectWithPool(item, allKnownSubjectsPool));

    const tersangkaList = (isTerlaporDoc && effectiveTargetTerlapor.length > 0)
      ? effectiveTargetTerlapor
      : deduplicateSubjectRecords(rawTersangkaCombined, 'Tersangka');
    const terlaporList = effectiveTargetTerlapor;

    // Tag Mandiri Tersangka 1 s/d 6 (11 field lengkap + semua permutasi & resolusi per-tersangka + loop {#TERSANGKA} & {#DASAR_TAP_TSK})
    populateIndexedSubjectGroup(baseMap, tersangkaList, ['TSK', 'TERSANGKA'], allKnownSubjectsPool);
    const enrichedSuspectLoopItems = applyPerSuspectDocTags(baseMap, tersangkaList, archivedDocs, activeCase);
    baseMap.TERSANGKA = enrichedSuspectLoopItems;
    baseMap.tersangka = enrichedSuspectLoopItems;
    baseMap.TERSANGKA_LIST = enrichedSuspectLoopItems;
    baseMap.tersangka_list = enrichedSuspectLoopItems;
    baseMap.DAFTAR_TERSANGKA = enrichedSuspectLoopItems;
    baseMap.daftar_tersangka = enrichedSuspectLoopItems;

    // Tag Mandiri Terlapor & Subjek: isi seluruh tag tunggal (NAMA_TERLAPOR, TERLAPOR_NAMA, NIK_TERLAPOR, ...)
    // identik dengan TERLAPOR_1_* serta slot berindeks 1..6 dan loop {#TERLAPOR}
    populateSubjectPrefixVariables(baseMap, 'TERLAPOR', terlaporList, terlaporList[0] || null);
    populateIndexedSubjectGroup(baseMap, terlaporList, ['TERLAPOR', 'SUBJEK'], allKnownSubjectsPool);
    baseMap.terlapor_list = baseMap.TERLAPOR || [];
    baseMap.subjek_list = baseMap.SUBJEK || [];

    // Khusus template Terlapor tunggal/jamak yang memakai tag flat TERSANGKA / NAMA_TERSANGKA..ALAMAT:
    if (isTerlaporDoc && terlaporList.length > 0) {
      const primaryTerlapor = normalizeSubjectRecord(enrichSubjectWithPool(terlaporList[0], allKnownSubjectsPool), 0, 'Terlapor');
      if (primaryTerlapor) {
        baseMap.NAMA_TERSANGKA = primaryTerlapor.nama || '';
        baseMap.nama_tersangka = primaryTerlapor.nama || '';
        baseMap.NIK = primaryTerlapor.nik || '';
        baseMap.nik = primaryTerlapor.nik || '';
        baseMap.NO_IDENTITAS = primaryTerlapor.nik || '';
        baseMap.no_identitas = primaryTerlapor.nik || '';
        baseMap.NOMOR_IDENTITAS = primaryTerlapor.nik || '';
        baseMap.nomor_identitas = primaryTerlapor.nik || '';
        baseMap.KEWARGANEGARAAN = primaryTerlapor.kewarganegaraan || 'Indonesia';
        baseMap.kewarganegaraan = primaryTerlapor.kewarganegaraan || 'Indonesia';
        baseMap.JENIS_KELAMIN = primaryTerlapor.jenis_kelamin || '';
        baseMap.jenis_kelamin = primaryTerlapor.jenis_kelamin || '';
        baseMap.JK = primaryTerlapor.jenis_kelamin || '';
        baseMap.jk = primaryTerlapor.jenis_kelamin || '';
        baseMap.TEMPAT_LAHIR = primaryTerlapor.tempat_lahir || '';
        baseMap.tempat_lahir = primaryTerlapor.tempat_lahir || '';
        baseMap.TGL_LAHIR = primaryTerlapor.tgl_lahir || '';
        baseMap.tgl_lahir = primaryTerlapor.tgl_lahir || '';
        baseMap.TTL = primaryTerlapor.ttl || '';
        baseMap.ttl = primaryTerlapor.ttl || '';
        baseMap.TEMPAT_TANGGAL_LAHIR = primaryTerlapor.ttl || '';
        baseMap.tempat_tanggal_lahir = primaryTerlapor.ttl || '';
        baseMap.UMUR = primaryTerlapor.umur || '';
        baseMap.umur = primaryTerlapor.umur || '';
        baseMap.PEKERJAAN = primaryTerlapor.pekerjaan || '';
        baseMap.pekerjaan = primaryTerlapor.pekerjaan || '';
        baseMap.PENDIDIKAN = primaryTerlapor.pendidikan || '';
        baseMap.pendidikan = primaryTerlapor.pendidikan || '';
        baseMap.PENDIDIKAN_TERAKHIR = primaryTerlapor.pendidikan || '';
        baseMap.pendidikan_terakhir = primaryTerlapor.pendidikan || '';
        baseMap.AGAMA = primaryTerlapor.agama || '';
        baseMap.agama = primaryTerlapor.agama || '';
        baseMap.STATUS_KAWIN = primaryTerlapor.status_pernikahan || '';
        baseMap.status_kawin = primaryTerlapor.status_pernikahan || '';
        baseMap.STATUS_PERNIKAHAN = primaryTerlapor.status_pernikahan || '';
        baseMap.status_pernikahan = primaryTerlapor.status_pernikahan || '';
        baseMap.STATUS_NIKAH = primaryTerlapor.status_pernikahan || '';
        baseMap.status_nikah = primaryTerlapor.status_pernikahan || '';
        baseMap.ALAMAT = primaryTerlapor.alamat || '';
        baseMap.alamat = primaryTerlapor.alamat || '';
        baseMap.TEMPAT_TINGGAL = primaryTerlapor.alamat || '';
        baseMap.tempat_tinggal = primaryTerlapor.alamat || '';
      }
    }

    // Tag Mandiri Korban 1 s/d 5
    for (let i = 1; i <= 5; i++) {
      const v = rawVictimsList[i - 1] || (i === 1 && korbanNama ? {
        nama: korbanNama,
        nik: korbanNik,
        jenis_kelamin: korbanJk,
        ttl: korbanTtl,
        umur: korbanUmur,
        pekerjaan: korbanKerja,
        kewarganegaraan: korbanWarga,
        pendidikan: korbanDidik,
        agama: korbanAgama,
        alamat: korbanAlamat,
      } : {});
      const vUmur = v.umur ? (String(v.umur).includes('Tahun') ? String(v.umur) : `${v.umur} Tahun`) : '';

      baseMap[`KORBAN_${i}_NAMA`] = v.nama || '';
      baseMap[`korban_${i}_nama`] = v.nama || '';
      baseMap[`KORBAN_${i}_NIK`] = v.nik || '';
      baseMap[`korban_${i}_nik`] = v.nik || '';
      baseMap[`KORBAN_${i}_JK`] = v.jenis_kelamin || '';
      baseMap[`korban_${i}_jk`] = v.jenis_kelamin || '';
      baseMap[`KORBAN_${i}_JENIS_KELAMIN`] = v.jenis_kelamin || '';
      baseMap[`korban_${i}_jenis_kelamin`] = v.jenis_kelamin || '';
      baseMap[`KORBAN_${i}_TTL`] = v.ttl || '';
      baseMap[`korban_${i}_ttl`] = v.ttl || '';
      baseMap[`KORBAN_${i}_UMUR`] = vUmur;
      baseMap[`korban_${i}_umur`] = vUmur;
      baseMap[`KORBAN_${i}_KERJA`] = v.pekerjaan || '';
      baseMap[`korban_${i}_kerja`] = v.pekerjaan || '';
      baseMap[`KORBAN_${i}_PEKERJAAN`] = v.pekerjaan || '';
      baseMap[`korban_${i}_pekerjaan`] = v.pekerjaan || '';
      baseMap[`KORBAN_${i}_WARGA`] = v.kewarganegaraan || (v.nama ? 'Indonesia' : '');
      baseMap[`korban_${i}_warga`] = v.kewarganegaraan || (v.nama ? 'Indonesia' : '');
      baseMap[`KORBAN_${i}_KEWARGANEGARAAN`] = v.kewarganegaraan || (v.nama ? 'Indonesia' : '');
      baseMap[`korban_${i}_kewarganegaraan`] = v.kewarganegaraan || (v.nama ? 'Indonesia' : '');
      baseMap[`KORBAN_${i}_DIDIK`] = v.pendidikan || '';
      baseMap[`korban_${i}_didik`] = v.pendidikan || '';
      baseMap[`KORBAN_${i}_PENDIDIKAN`] = v.pendidikan || '';
      baseMap[`korban_${i}_pendidikan`] = v.pendidikan || '';
      baseMap[`KORBAN_${i}_AGAMA`] = v.agama || '';
      baseMap[`korban_${i}_agama`] = v.agama || '';
      baseMap[`KORBAN_${i}_ALAMAT`] = v.alamat || '';
      baseMap[`korban_${i}_alamat`] = v.alamat || '';
    }

    // Timpa dengan custom field manual form dinamis HANYA jika terisi (Anti Empty-String Overwrite via mergeChainedWithForm)
    const finalPayload = mergeChainedWithForm(baseMap, cleanInput, { formatDatesForDocx: true });

    // Pastikan variabel tanggal surat utama aktif tetap terformat teks resmi
    finalPayload.TANGGAL_SURAT = tanggalSurat;
    finalPayload.tanggal_surat = tanggalSurat;
    finalPayload.DOC_DATE = tanggalSurat;
    finalPayload.doc_date = tanggalSurat;

    // Sisipkan tag header baru tanpa menimpa tag yang sudah ada (Universal Header Naskah Dinas)
    if (effectiveNomorSurat) {
      finalPayload.NOMOR_SURAT = effectiveNomorSurat;
      finalPayload.nomor_surat = effectiveNomorSurat;
      finalPayload.DOC_NO = effectiveNomorSurat;
      finalPayload.doc_no = effectiveNomorSurat;
      if (isSpTap) {
        finalPayload.NOMOR_SP_TAP = effectiveNomorSurat;
        finalPayload.nomor_sp_tap = effectiveNomorSurat;
        finalPayload.NO_SP_TAP_TSK = effectiveNomorSurat;
        finalPayload.no_sp_tap_tsk = effectiveNomorSurat;
        finalPayload.NOMOR_SP_TAP_TSK = effectiveNomorSurat;
        finalPayload.nomor_sp_tap_tsk = effectiveNomorSurat;
      }
    }

    const finalNomorSurat = effectiveNomorSurat || finalPayload.NOMOR_SURAT || nomorSurat || '';
    finalPayload.NOMOR_SURAT = finalNomorSurat;
    finalPayload.nomor_surat = finalNomorSurat;
    finalPayload.NO_SURAT = finalNomorSurat;
    finalPayload.no_surat = finalNomorSurat;
    finalPayload.DOC_NO = finalNomorSurat;
    finalPayload.doc_no = finalNomorSurat;
    finalPayload.NOMOR_SURAT_HEADER = formatNomorSuratHeader(finalNomorSurat);
    finalPayload.nomor_surat_header = finalPayload.NOMOR_SURAT_HEADER;

    // Pastikan alias nomor milik dokumen aktif (misal NOMOR_SPGAS_SIDIK / NO_SPRIN_GAS_SIDIK / NOMOR_<K>)
    // ikut mencerminkan nomor surat aktif saat dokumen itu sendiri sedang di-generate
    if (finalNomorSurat && canonicalTplCode && canonicalTplCode !== 'MINDIK') {
      const kLower = canonicalTplCode.toLowerCase();
      finalPayload[`NOMOR_${canonicalTplCode}`] = finalNomorSurat;
      finalPayload[`nomor_${kLower}`] = finalNomorSurat;
      finalPayload[`NO_${canonicalTplCode}`] = finalNomorSurat;
      finalPayload[`no_${kLower}`] = finalNomorSurat;
      if (isSprinGasSidikDoc) {
        finalPayload.NOMOR_SPGAS_SIDIK = finalNomorSurat;
        finalPayload.nomor_spgas_sidik = finalNomorSurat;
        finalPayload.NO_SPGAS_SIDIK = finalNomorSurat;
        finalPayload.no_spgas_sidik = finalNomorSurat;
        finalPayload.NOMOR_SPRIN_GAS_SIDIK = finalNomorSurat;
        finalPayload.nomor_sprin_gas_sidik = finalNomorSurat;
        finalPayload.NO_SPRIN_GAS_SIDIK = finalNomorSurat;
        finalPayload.no_sprin_gas_sidik = finalNomorSurat;
        finalPayload.NO_SP_GAS_SIDIK = finalNomorSurat;
        finalPayload.no_sp_gas_sidik = finalNomorSurat;
      }
    }

    finalPayload.TANGGAL_SURAT_HEADER = formatTanggalSuratHeader(finalPayload.TANGGAL_SURAT || tanggalSurat);
    finalPayload.tanggal_surat_header = finalPayload.TANGGAL_SURAT_HEADER;

    // 1. Nama, Pangkat, NRP, & Jabatan Atasan & Kasat / Kapolres (Pangkat Singkat Resmi)
    finalPayload.ATASAN_NAMA = atasanNama;
    finalPayload.atasan_nama = atasanNama;
    finalPayload.ATASAN_NRP = atasanNrp;
    finalPayload.atasan_nrp = atasanNrp;
    finalPayload.ATASAN_JABATAN = atasanJabatan;
    finalPayload.atasan_jabatan = atasanJabatan;

    finalPayload.KASAT_NAMA = atasanNama;
    finalPayload.kasat_nama = atasanNama;
    finalPayload.KASAT_NRP = atasanNrp;
    finalPayload.kasat_nrp = atasanNrp;
    finalPayload.KASAT_JABATAN = atasanJabatan;
    finalPayload.kasat_jabatan = atasanJabatan;

    finalPayload.PEMBERI_PERINTAH_NAMA = atasanNama;
    finalPayload.pemberi_perintah_nama = atasanNama;
    finalPayload.PEMBERI_PERINTAH_NRP = atasanNrp;
    finalPayload.pemberi_perintah_nrp = atasanNrp;
    finalPayload.PEMBERI_PERINTAH_JABATAN = atasanJabatan;
    finalPayload.pemberi_perintah_jabatan = atasanJabatan;

  const atasanPangkatRawFinal = cleanInput.ATASAN_PANGKAT || cleanInput.atasan_pangkat || activeCase?.atasan_pangkat || activeCase?.kasat_pangkat || atasanPangkat || finalPayload.ATASAN_PANGKAT || '';
  const atasanPangkatSingkatFinal = (formatPangkatSingkat(atasanPangkatRawFinal) || atasanPangkatRawFinal || '').trim();
  finalPayload.ATASAN_PANGKAT = atasanPangkatSingkatFinal;
  finalPayload.atasan_pangkat = atasanPangkatSingkatFinal;
  finalPayload.ATASAN_PANGKAT_SINGKAT = atasanPangkatSingkatFinal;
  finalPayload.atasan_pangkat_singkat = atasanPangkatSingkatFinal;

  const kasatPangkatRawFinal = cleanInput.KASAT_PANGKAT || cleanInput.kasat_pangkat || activeCase?.kasat_pangkat || atasanPangkat || finalPayload.KASAT_PANGKAT || finalPayload.ATASAN_PANGKAT || '';
  const kasatPangkatSingkatFinal = (formatPangkatSingkat(kasatPangkatRawFinal) || kasatPangkatRawFinal || '').trim() || atasanPangkatSingkatFinal;
  finalPayload.KASAT_PANGKAT = kasatPangkatSingkatFinal;
  finalPayload.kasat_pangkat = kasatPangkatSingkatFinal;

  finalPayload.PEMBERI_PERINTAH_PANGKAT = atasanPangkatSingkatFinal;
  finalPayload.pemberi_perintah_pangkat = atasanPangkatSingkatFinal;
  finalPayload.ATASAN_PANGKAT_LENGKAP = atasanPangkatSingkatFinal;
  finalPayload.atasan_pangkat_lengkap = atasanPangkatSingkatFinal;
  finalPayload.KASAT_PANGKAT_LENGKAP = kasatPangkatSingkatFinal;
  finalPayload.kasat_pangkat_lengkap = kasatPangkatSingkatFinal;
  finalPayload.PEMBERI_PERINTAH_PANGKAT_LENGKAP = atasanPangkatSingkatFinal;
  finalPayload.pemberi_perintah_pangkat_lengkap = atasanPangkatSingkatFinal;

  if (finalPayload.KAPOLRES_PANGKAT || finalPayload.kapolres_pangkat || activeCase?.kapolres_pangkat) {
    const kapolresRaw = finalPayload.KAPOLRES_PANGKAT || finalPayload.kapolres_pangkat || activeCase?.kapolres_pangkat || '';
    const kapolresSingkat = (formatPangkatSingkat(kapolresRaw) || kapolresRaw).trim();
    finalPayload.KAPOLRES_PANGKAT = kapolresSingkat;
    finalPayload.kapolres_pangkat = kapolresSingkat;
    finalPayload.KAPOLRES_PANGKAT_LENGKAP = kapolresSingkat;
    finalPayload.kapolres_pangkat_lengkap = kapolresSingkat;
    finalPayload.MENGETAHUI_PANGKAT = kapolresSingkat;
    finalPayload.mengetahui_pangkat = kapolresSingkat;
    finalPayload.MENGETAHUI_PANGKAT_LENGKAP = kapolresSingkat;
    finalPayload.mengetahui_pangkat_lengkap = kapolresSingkat;
  }

  for (let i = 1; i <= 5; i++) {
    const rawPi = finalPayload[`PENYIDIK_${i}_PANGKAT`] || finalPayload[`penyidik_${i}_pangkat`] || activeCase?.[`penyidik_${i}_pangkat`] || '';
    const pktPi = (formatPangkatSingkat(rawPi) || rawPi).trim();
    finalPayload[`PENYIDIK_${i}_PANGKAT`] = pktPi;
    finalPayload[`penyidik_${i}_pangkat`] = pktPi;
    finalPayload[`PENYIDIK_${i}_PANGKAT_SINGKAT`] = pktPi;
    finalPayload[`penyidik_${i}_pangkat_singkat`] = pktPi;
    finalPayload[`PENYIDIK_${i}_PANGKAT_LENGKAP`] = pktPi;
    finalPayload[`penyidik_${i}_pangkat_lengkap`] = pktPi;
    const nrpPi = finalPayload[`PENYIDIK_${i}_NRP`] || finalPayload[`penyidik_${i}_nrp`] || activeCase?.[`penyidik_${i}_nrp`] || '';
    const pktNrpPi = pktPi && nrpPi ? `${pktPi} / ${nrpPi}` : (pktPi || nrpPi || '');
    finalPayload[`PENYIDIK_${i}_PANGKAT_NRP`] = pktNrpPi;
    finalPayload[`penyidik_${i}_pangkat_nrp`] = pktNrpPi;
    const namaPi = finalPayload[`PENYIDIK_${i}_NAMA`] || finalPayload[`penyidik_${i}_nama`] || activeCase?.[`penyidik_${i}_nama`] || '';
    if (namaPi || pktPi) {
      const jabPiPair = resolveJabatanPenyidikPair(pktPi, finalPayload[`PENYIDIK_${i}_JABATAN`] || (i === 1 ? 'Penyidik' : 'Penyidik Pembantu'));
      const jabPiTitle = formatJabatanPenyidikTitleCase(jabPiPair.titleCase);
      const jabPiUpper = formatJabatanPenyidikUpperCase(jabPiPair.upperCase);
      const jabPiEffective = useTitleCaseForTeam ? jabPiTitle : jabPiUpper;
      finalPayload[`PENYIDIK_${i}_JABATAN`] = jabPiEffective;
      finalPayload[`penyidik_${i}_jabatan`] = jabPiEffective;
      finalPayload[`JABATAN_PENYIDIK_${i}`] = jabPiEffective;
      finalPayload[`jabatan_penyidik_${i}`] = jabPiEffective;
      finalPayload[`PENYIDIK_${i}_JABATAN_TITLE`] = jabPiTitle;
      finalPayload[`penyidik_${i}_jabatan_title`] = jabPiTitle;
      finalPayload[`PENYIDIK_${i}_JABATAN_UPPER`] = jabPiUpper;
      finalPayload[`penyidik_${i}_jabatan_upper`] = jabPiUpper;
    }
  }

  // 2. Penyidik Penangan Perkara (Pangkat Singkat Standar, Jabatan Berbasis Pangkat, & Nomor HP untuk Bukti Penyerahan Surat)
  const penanganFinal = getPenyidikPenangan(activeCase) || activeCase?.penyidik_1 || {
    nama: finalPayload.PENYIDIK_1_NAMA || finalPayload.PENYIDIK_NAMA || '',
    pangkat: finalPayload.PENYIDIK_1_PANGKAT || finalPayload.PENYIDIK_PANGKAT || '',
    nrp: finalPayload.PENYIDIK_1_NRP || finalPayload.PENYIDIK_NRP || '',
    jabatan: finalPayload.PENYIDIK_1_JABATAN || finalPayload.PENYIDIK_JABATAN || ''
  };

    finalPayload.PENYIDIK_PENANGAN_NAMA = finalPayload.PENYIDIK_PENANGAN_NAMA || penanganFinal?.nama || '';
    finalPayload.penyidik_penangan_nama = finalPayload.PENYIDIK_PENANGAN_NAMA;

  const matchedPenanganDirFinal = findPersonnelRecordMatch(
    {
      id: penanganFinal?.id || penanganFinal?.user_id,
      nrp: finalPayload.PENYIDIK_PENANGAN_NRP || penanganFinal?.nrp,
      nama: finalPayload.PENYIDIK_PENANGAN_NAMA
    },
    combinedPersonnelPool
  );
  const penanganPangkatRawFinal = finalPayload.PENYIDIK_PENANGAN_PANGKAT || penanganFinal?.pangkat || matchedPenanganDirFinal?.pangkat || '';
  const penanganPangkatSingkatFinal = (toPangkatSingkat(penanganPangkatRawFinal) || penanganPangkatRawFinal).trim();
  finalPayload.PENYIDIK_PENANGAN_PANGKAT = penanganPangkatSingkatFinal;
  finalPayload.penyidik_penangan_pangkat = penanganPangkatSingkatFinal;
  finalPayload.PENYIDIK_PENANGAN_PANGKAT_LENGKAP = penanganPangkatSingkatFinal;
  finalPayload.penyidik_penangan_pangkat_lengkap = penanganPangkatSingkatFinal;
  finalPayload.PENYIDIK_PENANGAN_PANGKAT_SINGKAT = penanganPangkatSingkatFinal;
  finalPayload.penyidik_penangan_pangkat_singkat = penanganPangkatSingkatFinal;

    finalPayload.PENYIDIK_PENANGAN_NRP = finalPayload.PENYIDIK_PENANGAN_NRP || penanganFinal?.nrp || matchedPenanganDirFinal?.nrp || '';
    finalPayload.penyidik_penangan_nrp = finalPayload.PENYIDIK_PENANGAN_NRP;

  const finalPenanganJabPair = resolveJabatanPenyidikPair(
    penanganPangkatSingkatFinal || penanganPangkatRawFinal,
    finalPayload.PENYIDIK_PENANGAN_JABATAN || penanganFinal?.jabatan || matchedPenanganDirFinal?.jabatan || 'Penyidik'
  );
  const finalPenanganJabTitle = formatJabatanPenyidikTitleCase(finalPenanganJabPair.titleCase);
  const finalPenanganJabUpper = formatJabatanPenyidikUpperCase(finalPenanganJabPair.upperCase);
  const finalPenanganJabEffective = useUpperCaseForAllInvestigatorTags ? finalPenanganJabUpper : finalPenanganJabTitle;
  finalPayload.PENYIDIK_PENANGAN_JABATAN = finalPenanganJabEffective;
  finalPayload.penyidik_penangan_jabatan = finalPenanganJabEffective;
  finalPayload.PENYIDIK_PENANGAN_JABATAN_UPPER = finalPenanganJabUpper;
  finalPayload.penyidik_penangan_jabatan_upper = finalPenanganJabUpper;

    const finalPenanganNoHp =
      penanganNoHp ||
      extractOfficerPhoneNumber(penanganFinal, combinedPersonnelPool) ||
      extractOfficerPhoneNumber(matchedPenanganDirFinal, combinedPersonnelPool) ||
      extractOfficerPhoneNumber(
        { nama: finalPayload.PENYIDIK_PENANGAN_NAMA, nrp: finalPayload.PENYIDIK_PENANGAN_NRP },
        combinedPersonnelPool
      ) ||
      '';
    finalPayload.PENYIDIK_PENANGAN_NO_HP = finalPenanganNoHp;
    finalPayload.penyidik_penangan_no_hp = finalPenanganNoHp;
    finalPayload.NO_HP_PENYIDIK_PENANGAN = finalPenanganNoHp;
    finalPayload.no_hp_penyidik_penangan = finalPenanganNoHp;
    finalPayload.PENYIDIK_PENANGAN_HP = finalPenanganNoHp;
    finalPayload.penyidik_penangan_hp = finalPenanganNoHp;

    const finalPenanganPktNrp = finalPayload.PENYIDIK_PENANGAN_PANGKAT && finalPayload.PENYIDIK_PENANGAN_NRP
      ? `${finalPayload.PENYIDIK_PENANGAN_PANGKAT} / ${finalPayload.PENYIDIK_PENANGAN_NRP}`
      : (finalPayload.PENYIDIK_PENANGAN_PANGKAT || finalPayload.PENYIDIK_PENANGAN_NRP || '');
    finalPayload.PENYIDIK_PENANGAN_PANGKAT_NRP = finalPenanganPktNrp;
    finalPayload.penyidik_penangan_pangkat_nrp = finalPenanganPktNrp;

  // 3. Pangkat & Jabatan Penandatangan Sisi Kiri: Yang Menerima Perintah / Pemeriksa / Penangkap / Penahan Utama (Pangkat Singkat Standar)
  const penyidikPangkatRawFinal = cleanInput.PENYIDIK_PANGKAT || cleanInput.penyidik_pangkat || activeCase?.penyidik_pangkat || activeCase?.penyidik_1_pangkat || finalPayload.PENYIDIK_PANGKAT || '';
  const penyidikPangkatSingkatFinal = (toPangkatSingkat(penyidikPangkatRawFinal) || penyidikPangkatRawFinal).trim();
  finalPayload.PENYIDIK_PANGKAT = penyidikPangkatSingkatFinal;
  finalPayload.penyidik_pangkat = penyidikPangkatSingkatFinal;
  finalPayload.PENYIDIK_PANGKAT_SINGKAT = penyidikPangkatSingkatFinal;
  finalPayload.penyidik_pangkat_singkat = penyidikPangkatSingkatFinal;

  const finalPenyidikJabPair = resolveJabatanPenyidikPair(
    penyidikPangkatSingkatFinal || penyidikPangkatRawFinal,
    finalPayload.PENYIDIK_JABATAN || penyidikJabatanFallback
  );
  const finalPenyidikJabTitle = formatJabatanPenyidikTitleCase(finalPenyidikJabPair.titleCase);
  const finalPenyidikJabUpper = formatJabatanPenyidikUpperCase(finalPenyidikJabPair.upperCase);
  const finalPenyidikJabEffective = useUpperCaseForAllInvestigatorTags ? finalPenyidikJabUpper : finalPenyidikJabTitle;
  finalPayload.PENYIDIK_JABATAN = finalPenyidikJabEffective;
  finalPayload.penyidik_jabatan = finalPenyidikJabEffective;
  finalPayload.JABATAN_PENYIDIK = finalPenyidikJabEffective;
  finalPayload.jabatan_penyidik = finalPenyidikJabEffective;
  finalPayload.PENYIDIK_BA_JABATAN = useUpperCaseForAllInvestigatorTags ? finalPenyidikJabUpper : finalPenyidikJabTitle;
  finalPayload.penyidik_ba_jabatan = finalPayload.PENYIDIK_BA_JABATAN;
  finalPayload.PENYIDIK_JABATAN_UPPER = finalPenyidikJabUpper;
  finalPayload.penyidik_jabatan_upper = finalPenyidikJabUpper;

  // Mengikuti personel yang sama dengan {PENYIDIK_NAMA}/{PANGKAT}/{NRP}.
  // Jangan menurunkan jabatan dari pangkat untuk tag BA ini: bila master/input
  // tidak menyediakan jabatan, biarkan kosong agar validasi ekspor meminta data.
  const penandatanganBaJabatanRaw = cleanInput.PENYIDIK_JABATAN || cleanInput.penyidik_jabatan ||
    activeCase?.penyidik_1_jabatan || activeCase?.penyidik_jabatan || matchedPenyidikDir?.jabatan || '';
  finalPayload.PENANDATANGAN_BA_JABATAN = useUpperCaseForAllInvestigatorTags
    ? formatJabatanPenyidikUpperCase(penandatanganBaJabatanRaw)
    : formatJabatanPenandatanganBa(penandatanganBaJabatanRaw);
  finalPayload.penandatangan_ba_jabatan = finalPayload.PENANDATANGAN_BA_JABATAN;

    // JANGAN MEMUTASI PENYIDIK_1_PANGKAT MENJADI LENGKAP!
    // Personel 1 s.d. 5 di bagian daftar tugas "DIPERINTAHKAN Kepada" WAJIB pangkat singkat (AIPDA, BRIPKA, dll.)
    // serta jabatan KAPITAL SEMUA untuk Surat Perintah & Gabungan Sprin+BA (Title Case hanya pada BA murni).
    const penyidik1PangkatRawFinal = cleanInput.PENYIDIK_1_PANGKAT || cleanInput.penyidik_1_pangkat || activeCase?.penyidik_1_pangkat || penyidikPangkatRawFinal || '';
    finalPayload.PENYIDIK_1_PANGKAT = (toPangkatSingkat(penyidik1PangkatRawFinal) || penyidik1PangkatRawFinal).trim();
    finalPayload.penyidik_1_pangkat = finalPayload.PENYIDIK_1_PANGKAT;
    if (finalPayload.PENYIDIK_1_NAMA || finalPayload.PENYIDIK_1_PANGKAT) {
      const p1JabPairFinal = resolveJabatanPenyidikPair(finalPayload.PENYIDIK_1_PANGKAT, finalPayload.PENYIDIK_1_JABATAN);
      const p1JabTitle = formatJabatanPenyidikTitleCase(p1JabPairFinal.titleCase);
      const p1JabUpper = formatJabatanPenyidikUpperCase(p1JabPairFinal.upperCase);
      const p1JabEffective = useTitleCaseForTeam ? p1JabTitle : p1JabUpper;
      finalPayload.PENYIDIK_1_JABATAN = p1JabEffective;
      finalPayload.penyidik_1_jabatan = p1JabEffective;
      finalPayload.JABATAN_PENYIDIK_1 = p1JabEffective;
      finalPayload.jabatan_penyidik_1 = p1JabEffective;
      finalPayload.PENYIDIK_1_JABATAN_TITLE = p1JabTitle;
      finalPayload.penyidik_1_jabatan_title = p1JabTitle;
      finalPayload.PENYIDIK_1_JABATAN_UPPER = p1JabUpper;
      finalPayload.penyidik_1_jabatan_upper = p1JabUpper;
    }

  // Pemetaan seragam untuk Penandatangan Sisi Kiri (Yang Menerima Perintah / Kanit / P1)
  finalPayload.YANG_MENERIMA_PERINTAH_NAMA = finalPayload.PENYIDIK_NAMA || finalPayload.PENYIDIK_1_NAMA || '';
  finalPayload.yang_menerima_perintah_nama = finalPayload.YANG_MENERIMA_PERINTAH_NAMA;
  finalPayload.YANG_MENERIMA_PERINTAH_PANGKAT = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.yang_menerima_perintah_pangkat = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.YANG_MENERIMA_PERINTAH_PANGKAT_LENGKAP = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.yang_menerima_perintah_pangkat_lengkap = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.YANG_MENERIMA_PERINTAH_NRP = finalPayload.PENYIDIK_NRP || finalPayload.PENYIDIK_1_NRP || '';
  finalPayload.yang_menerima_perintah_nrp = finalPayload.YANG_MENERIMA_PERINTAH_NRP;
  finalPayload.YANG_MENERIMA_PERINTAH_JABATAN = finalPayload.PENYIDIK_JABATAN || finalPayload.PENYIDIK_1_JABATAN || '';
  finalPayload.yang_menerima_perintah_jabatan = finalPayload.YANG_MENERIMA_PERINTAH_JABATAN;

  finalPayload.PENERIMA_PERINTAH_NAMA = finalPayload.YANG_MENERIMA_PERINTAH_NAMA;
  finalPayload.penerima_perintah_nama = finalPayload.YANG_MENERIMA_PERINTAH_NAMA;
  finalPayload.PENERIMA_PERINTAH_PANGKAT = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.penerima_perintah_pangkat = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.PENERIMA_PERINTAH_PANGKAT_LENGKAP = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.penerima_perintah_pangkat_lengkap = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.PENERIMA_PERINTAH_NRP = finalPayload.YANG_MENERIMA_PERINTAH_NRP;
  finalPayload.penerima_perintah_nrp = finalPayload.YANG_MENERIMA_PERINTAH_NRP;
  finalPayload.PENERIMA_PERINTAH_JABATAN = finalPayload.YANG_MENERIMA_PERINTAH_JABATAN;
  finalPayload.penerima_perintah_jabatan = finalPayload.YANG_MENERIMA_PERINTAH_JABATAN;

  finalPayload.KANIT_NAMA = finalPayload.YANG_MENERIMA_PERINTAH_NAMA;
  finalPayload.kanit_nama = finalPayload.YANG_MENERIMA_PERINTAH_NAMA;
  finalPayload.KANIT_PANGKAT = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.kanit_pangkat = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.KANIT_PANGKAT_LENGKAP = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.kanit_pangkat_lengkap = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.KANIT_NRP = finalPayload.YANG_MENERIMA_PERINTAH_NRP;
  finalPayload.kanit_nrp = finalPayload.YANG_MENERIMA_PERINTAH_NRP;
  finalPayload.KANIT_JABATAN = finalPayload.YANG_MENERIMA_PERINTAH_JABATAN;
  finalPayload.kanit_jabatan = finalPayload.YANG_MENERIMA_PERINTAH_JABATAN;

  finalPayload.PENYIDIK_PANGKAT_LENGKAP = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.penyidik_pangkat_lengkap = finalPayload.PENYIDIK_PANGKAT;
  finalPayload.PENYIDIK_1_PANGKAT_LENGKAP = finalPayload.PENYIDIK_1_PANGKAT;
  finalPayload.penyidik_1_pangkat_lengkap = finalPayload.PENYIDIK_1_PANGKAT;

    // Format Pangkat / NRP untuk Penandatangan Tanda Tangan Bawah
    const finalPenyidikPktNrp = finalPayload.PENYIDIK_PANGKAT && (finalPayload.PENYIDIK_NRP || activeCase?.penyidik_1_nrp)
      ? `${finalPayload.PENYIDIK_PANGKAT} / ${finalPayload.PENYIDIK_NRP || activeCase?.penyidik_1_nrp}`
      : (finalPayload.PENYIDIK_PANGKAT || finalPayload.PENYIDIK_NRP || activeCase?.penyidik_1_nrp || '');
    finalPayload.PENYIDIK_PANGKAT_NRP = finalPenyidikPktNrp;
    finalPayload.penyidik_pangkat_nrp = finalPenyidikPktNrp;
    finalPayload.YANG_MENERIMA_PERINTAH_PANGKAT_NRP = finalPenyidikPktNrp;
    finalPayload.yang_menerima_perintah_pangkat_nrp = finalPenyidikPktNrp;
    finalPayload.PENERIMA_PERINTAH_PANGKAT_NRP = finalPenyidikPktNrp;
    finalPayload.penerima_perintah_pangkat_nrp = finalPenyidikPktNrp;
    finalPayload.KANIT_PANGKAT_NRP = finalPenyidikPktNrp;
    finalPayload.kanit_pangkat_nrp = finalPenyidikPktNrp;

    // Format Pangkat / NRP untuk Personel 1 di Batang Tubuh / "DIPERINTAHKAN Kepada : 1." (PANGKAT SINGKAT!)
    const p1Nrp = finalPayload.PENYIDIK_1_NRP || activeCase?.penyidik_1_nrp || '';
    const finalP1PktNrp = finalPayload.PENYIDIK_1_PANGKAT && p1Nrp
      ? `${finalPayload.PENYIDIK_1_PANGKAT} / ${p1Nrp}`
      : (finalPayload.PENYIDIK_1_PANGKAT || p1Nrp || '');
    finalPayload.PENYIDIK_1_PANGKAT_NRP = finalP1PktNrp;
    finalPayload.penyidik_1_pangkat_nrp = finalP1PktNrp;

    // Format Pangkat / NRP untuk Kasat / Atasan
    const finalAtasanPktNrp = finalPayload.ATASAN_PANGKAT && (finalPayload.ATASAN_NRP || activeCase?.kasat_nrp)
      ? `${finalPayload.ATASAN_PANGKAT} / ${finalPayload.ATASAN_NRP || activeCase?.kasat_nrp}`
      : (finalPayload.ATASAN_PANGKAT || finalPayload.ATASAN_NRP || activeCase?.kasat_nrp || '');
    finalPayload.ATASAN_PANGKAT_NRP = finalAtasanPktNrp;
    finalPayload.atasan_pangkat_nrp = finalAtasanPktNrp;
    finalPayload.KASAT_PANGKAT_NRP = finalAtasanPktNrp;
    finalPayload.kasat_pangkat_nrp = finalAtasanPktNrp;
    finalPayload.PEMBERI_PERINTAH_PANGKAT_NRP = finalAtasanPktNrp;
    finalPayload.pemberi_perintah_pangkat_nrp = finalAtasanPktNrp;

  // 4. Daftar Personel Tim di Batang Tubuh / Tabel Tugas (Loop Array {#PENYIDIK}) - Pangkat Singkat & Jabatan Terisolasi:
  //    Surat Perintah & Gabungan Sprin+BA -> WAJIB KAPITAL SEMUA; BA murni -> Title Case.
  const normalizeTimArray = (arr) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(p => p && p.nama && String(p.nama).trim() !== '-')
      .map((p, idx) => {
        const pSingkat = toPangkatSingkat(p.pangkat_singkat || p.pangkat || '');
        const jabPair = resolveJabatanPenyidikPair(pSingkat, p.jabatan || 'Penyidik Pembantu');
        const jabTitle = formatJabatanPenyidikTitleCase(jabPair.titleCase);
        const jabUpper = formatJabatanPenyidikUpperCase(jabPair.upperCase);
        const jabEffective = useTitleCaseForTeam ? jabTitle : jabUpper;
        const noHpOfficer = extractOfficerPhoneNumber(p, combinedPersonnelPool);
        return {
          ...p,
          no: idx + 1,
          pangkat: pSingkat, // WAJIB Pangkat Singkat untuk perulangan tabel tugas ("Kepada : 1..5")
          pangkat_singkat: pSingkat,
          pangkat_lengkap: pSingkat,
          jabatan: jabEffective,
          JABATAN: jabEffective,
          jabatan_title: jabTitle,
          JABATAN_TITLE: jabTitle,
          jabatan_upper: jabUpper,
          JABATAN_UPPER: jabUpper,
          pangkat_nrp: p.nrp ? `${pSingkat} / ${p.nrp}` : pSingkat,
          no_hp: noHpOfficer || p.no_hp || '',
          NO_HP: noHpOfficer || p.no_hp || ''
        };
      });
  };

    if (Array.isArray(finalPayload.tim_penyidik)) {
      const normalizedTim = normalizeTimArray(finalPayload.tim_penyidik);
      finalPayload.tim_penyidik = normalizedTim;
      finalPayload.TIM_PENYIDIK = normalizedTim;
      finalPayload.penyidik = normalizedTim;
      finalPayload.PENYIDIK = normalizedTim;
      finalPayload.penyidik_list = normalizedTim;
      finalPayload.PENYIDIK_LIST = normalizedTim;
      finalPayload.petugas_list = normalizedTim;
      finalPayload.PETUGAS_LIST = normalizedTim;
      finalPayload.investigators_list = normalizedTim;
      finalPayload.INVESTIGATORS_LIST = normalizedTim;
      finalPayload.personel = Array.isArray(finalPayload.personel) ? normalizeTimArray(finalPayload.personel) : normalizedTim;
      finalPayload.PERSONEL = Array.isArray(finalPayload.PERSONEL) ? normalizeTimArray(finalPayload.PERSONEL) : normalizedTim;
      finalPayload.anggota = Array.isArray(finalPayload.anggota) ? normalizeTimArray(finalPayload.anggota) : normalizedTim;
      finalPayload.ANGGOTA = Array.isArray(finalPayload.ANGGOTA) ? normalizeTimArray(finalPayload.ANGGOTA) : normalizedTim;
    }

    // Pastikan rantai rujukan mandiri (Chain of Reference) selalu terformat teks resmi
    finalPayload.TANGGAL_LP = tanggalLp;
    finalPayload.tanggal_lp = tanggalLp;
    finalPayload.TGL_LP = tanggalLp;
    finalPayload.tgl_lp = tanggalLp;

    finalPayload.TGL_SPRIN_SIDIK = tglSprinSidik;
    finalPayload.tgl_sprin_sidik = tglSprinSidik;
    finalPayload.TANGGAL_SPRIN_SIDIK = tglSprinSidik;
    finalPayload.tanggal_sprin_sidik = tglSprinSidik;

    finalPayload.NO_SPRIN_GAS_SIDIK = finalPayload.NO_SPRIN_GAS_SIDIK || noSprinGasSidik;
    finalPayload.no_sprin_gas_sidik = finalPayload.no_sprin_gas_sidik || noSprinGasSidik;
    finalPayload.TGL_SPRIN_GAS_SIDIK = tglSprinGasSidik;
    finalPayload.tgl_sprin_gas_sidik = tglSprinGasSidik;
    finalPayload.TANGGAL_SPRIN_GAS_SIDIK = tglSprinGasSidik;
    finalPayload.tanggal_sprin_gas_sidik = tglSprinGasSidik;

    finalPayload.NO_SPDP = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.NO_SPDP : '') || spdpVarianPayloadTags.NO_SPDP || finalPayload.NO_SPDP || '';
    finalPayload.no_spdp = finalPayload.NO_SPDP;
    finalPayload.TGL_SPDP = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.TGL_SPDP : '') || spdpVarianPayloadTags.TGL_SPDP || tglSpdp;
    finalPayload.tgl_spdp = finalPayload.TGL_SPDP;
    finalPayload.TANGGAL_SPDP = finalPayload.TGL_SPDP;
    finalPayload.tanggal_spdp = finalPayload.TGL_SPDP;

    finalPayload.TGL_P21_KN = tglP21Kn;
    finalPayload.tgl_p21_kn = tglP21Kn;

    // Root NO_SP_TAP_TSK / TGL_SP_TAP_TSK + seluruh alias (NO_TAP_TSK, NOMOR_TAP_TSK, NO_STAP_TSK, TGL_TAP_TSK, TANGGAL_TAP_TSK, TGL_STAP_TSK):
    // - Untuk korporasi (116, 120, 122): ambil dari spdpVarianPayloadTags / manual / arsip TAP perkara aktif
    // - Untuk tersangka orang (121, 059, & seluruh dokumen Kategori A/B): WAJIB terikat ketat pada resolver kanonik per tersangka; tidak pernah meminjam TAP tersangka lain
    const resolvedRootTapNo = isSpTap
      ? effectiveNomorSurat
      : hasDuplicateTapConflict
        ? ''
        : isCorporateSpdpTpl
          ? (spdpVarianPayloadTags.NO_SP_TAP_TSK || noSpTapTsk || '')
          : (activeSuspectTapDoc?.doc_number || (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.NO_SP_TAP_TSK : '') || manualNoSpTap || suspectNomorSpTap || '');
    const resolvedRootTapTgl = isSpTap
      ? tanggalSurat
      : hasDuplicateTapConflict
        ? ''
        : isCorporateSpdpTpl
          ? (spdpVarianPayloadTags.TGL_SP_TAP_TSK || tglSpTapTsk || '')
          : (activeSuspectTapDate ? formatTanggalIndonesia(activeSuspectTapDate) : ((rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.TGL_SP_TAP_TSK : '') || (manualTglSpTap ? formatTanggalIndonesia(manualTglSpTap) : '') || (suspectTanggalSpTap ? formatTanggalIndonesia(suspectTanggalSpTap) : '')));
    applyTapTskAliasKeys(finalPayload, resolvedRootTapNo, resolvedRootTapTgl, { preserveEmpty: true });

    finalPayload.TGL_SPRIN_KAP = tglSprinKap;
    finalPayload.tgl_sprin_kap = tglSprinKap;
    finalPayload.TANGGAL_SPRIN_KAP = tglSprinKap;
    finalPayload.tanggal_sprin_kap = tglSprinKap;

    finalPayload.NO_SPRIN_HAN = finalPayload.NO_SPRIN_HAN || effectiveNoSprinHan;
    finalPayload.no_sprin_han = finalPayload.NO_SPRIN_HAN;
    finalPayload.TGL_SPRIN_HAN = effectiveTglSprinHan;
    finalPayload.tgl_sprin_han = effectiveTglSprinHan;
    finalPayload.TANGGAL_SPRIN_HAN = effectiveTglSprinHan;
    finalPayload.tanggal_sprin_han = effectiveTglSprinHan;

    finalPayload.NO_PANJANG_HAN_KN = finalPayload.NO_PANJANG_HAN_KN || effectivePanjangHanKn;
    finalPayload.no_panjang_han_kn = finalPayload.NO_PANJANG_HAN_KN;
    finalPayload.TGL_PANJANG_HAN_KN = effectiveTglSprinHanKn;
    finalPayload.tgl_panjang_han_kn = effectiveTglSprinHanKn;
    finalPayload.PANJANG_HAN_KN = finalPayload.PANJANG_HAN_KN || effectivePanjangHanKn || '';
    finalPayload.panjang_han_kn = finalPayload.PANJANG_HAN_KN;

    finalPayload.NO_SPRIN_HAN_KN = finalPayload.NO_SPRIN_HAN_KN || effectiveNoSprinHanKn;
    finalPayload.no_sprin_han_kn = finalPayload.NO_SPRIN_HAN_KN;
    finalPayload.TGL_SPRIN_HAN_KN = effectiveTglSprinHanKn;
    finalPayload.tgl_sprin_han_kn = effectiveTglSprinHanKn;
    finalPayload.TANGGAL_SPRIN_HAN_KN = effectiveTglSprinHanKn;
    finalPayload.tanggal_sprin_han_kn = effectiveTglSprinHanKn;

    finalPayload.NO_SPRIN_HAN_PN_1 = finalPayload.NO_SPRIN_HAN_PN_1 || effectiveNoSprinHanPn1;
    finalPayload.no_sprin_han_pn_1 = finalPayload.NO_SPRIN_HAN_PN_1;
    finalPayload.NO_SPRIN_HAN_PN1 = finalPayload.NO_SPRIN_HAN_PN_1;
    finalPayload.no_sprin_han_pn1 = finalPayload.NO_SPRIN_HAN_PN_1;
    finalPayload.TGL_SPRIN_HAN_PN_1 = effectiveTglSprinHanPn1;
    finalPayload.tgl_sprin_han_pn_1 = effectiveTglSprinHanPn1;
    finalPayload.TANGGAL_SPRIN_HAN_PN_1 = effectiveTglSprinHanPn1;
    finalPayload.tanggal_sprin_han_pn_1 = effectiveTglSprinHanPn1;
    finalPayload.TGL_SPRIN_HAN_PN1 = effectiveTglSprinHanPn1;
    finalPayload.tgl_sprin_han_pn1 = effectiveTglSprinHanPn1;
    finalPayload.NO_TAP_HAN_PN_1 = finalPayload.NO_TAP_HAN_PN_1 || effectiveTapHanPn1;
    finalPayload.no_tap_han_pn_1 = finalPayload.NO_TAP_HAN_PN_1;
    finalPayload.TGL_TAP_HAN_PN_1 = effectiveTglSprinHanPn1;
    finalPayload.tgl_tap_han_pn_1 = effectiveTglSprinHanPn1;
    finalPayload.TAP_HAN_PN_1 = finalPayload.TAP_HAN_PN_1 || effectiveTapHanPn1 || '';
    finalPayload.tap_han_pn_1 = finalPayload.TAP_HAN_PN_1;

    finalPayload.NO_SPRIN_HAN_PN_2 = finalPayload.NO_SPRIN_HAN_PN_2 || effectiveNoSprinHanPn2;
    finalPayload.no_sprin_han_pn_2 = finalPayload.NO_SPRIN_HAN_PN_2;
    finalPayload.NO_SPRIN_HAN_PN2 = finalPayload.NO_SPRIN_HAN_PN_2;
    finalPayload.no_sprin_han_pn2 = finalPayload.NO_SPRIN_HAN_PN_2;
    finalPayload.TGL_SPRIN_HAN_PN_2 = effectiveTglSprinHanPn2;
    finalPayload.tgl_sprin_han_pn_2 = effectiveTglSprinHanPn2;
    finalPayload.TANGGAL_SPRIN_HAN_PN_2 = effectiveTglSprinHanPn2;
    finalPayload.tanggal_sprin_han_pn_2 = effectiveTglSprinHanPn2;
    finalPayload.TGL_SPRIN_HAN_PN2 = effectiveTglSprinHanPn2;
    finalPayload.tgl_sprin_han_pn2 = effectiveTglSprinHanPn2;
    finalPayload.NO_TAP_HAN_PN_2 = finalPayload.NO_TAP_HAN_PN_2 || effectiveTapHanPn2;
    finalPayload.no_tap_han_pn_2 = finalPayload.NO_TAP_HAN_PN_2;
    finalPayload.TGL_TAP_HAN_PN_2 = effectiveTglSprinHanPn2;
    finalPayload.tgl_tap_han_pn_2 = effectiveTglSprinHanPn2;
    finalPayload.TAP_HAN_PN_2 = finalPayload.TAP_HAN_PN_2 || effectiveTapHanPn2 || '';
    finalPayload.tap_han_pn_2 = finalPayload.TAP_HAN_PN_2;

    // Penegasan Tag Khusus Penangkapan (Huruf Besar & Kecil)
    finalPayload.HARI_KAP = hariKap;
    finalPayload.hari_kap = hariKap;
    finalPayload.TANGGAL_KAP = tglKap;
    finalPayload.tanggal_kap = tglKap;
    finalPayload.TGL_KAP = tglKap;
    finalPayload.tgl_kap = tglKap;
    finalPayload.BULAN_KAP = bulanKap;
    finalPayload.bulan_kap = bulanKap;
    finalPayload.TAHUN_KAP = tahunKap;
    finalPayload.tahun_kap = tahunKap;
    finalPayload.TERBILANG_TAHUN_KAP = terbilangTahunKap;
    finalPayload.terbilang_tahun_kap = terbilangTahunKap;
    finalPayload.TERBILANG_TAHUN_BA_KAP = terbilangTahunKap;
    finalPayload.terbilang_tahun_ba_kap = terbilangTahunKap;
    finalPayload.TAHUN_KAP_TERBILANG = terbilangTahunKap;
    finalPayload.tahun_kap_terbilang = terbilangTahunKap;
    finalPayload.JAM_KAP = jamKap;
    finalPayload.jam_kap = jamKap;
    if (waktuKap) {
      finalPayload.WAKTU_KAP = waktuKap;
      finalPayload.waktu_kap = waktuKap;
    }
    finalPayload.TEMPAT_KAP = tempatKap;
    finalPayload.tempat_kap = tempatKap;

    // Penegasan Masa Berlaku untuk semua jenis Sprin (SPRIN_SIDIK, SPRIN_GAS_SIDIK, SPRIN_SIDIK_TAMBAHAN, SPRIN_SITA, SPRIN_KAP, dll.)
    if (masaBerlaku) {
      [
        'MASA_BERLAKU',
        'MASA_BERLAKU_SURAT',
        'MASA_BERLAKU_SPRIN',
        'MASA_BERLAKU_SIDIK',
        'MASA_BERLAKU_SITA',
        'MASA_BERLAKU_KAP',
        'SPRIN_MASA_BERLAKU',
        'SPRIN_MASA_BERLAKU_KAP',
        'TANGGAL_BERLAKU',
        'TGL_BERLAKU',
        'TANGGAL_MASA_BERLAKU',
        'TGL_MASA_BERLAKU',
        'BERLAKU_SAMPAI',
        'BERLAKU_SD',
        'DOC_VALIDITY'
      ].forEach((mk) => {
        finalPayload[mk] = masaBerlaku;
        finalPayload[mk.toLowerCase()] = masaBerlaku;
      });
    }

    // Penegasan Status Pernikahan ({STATUS_KAWIN}, {STATUS_NIKAH}, {STATUS_PERNIKAHAN}) pada root payload
    if (statusKawin) {
      [
        'STATUS_KAWIN',
        'STATUS_NIKAH',
        'STATUS_PERNIKAHAN',
        'PERKAWINAN',
        'STATUS_KAWIN_TERSANGKA',
        'STATUS_NIKAH_TERSANGKA',
        'STATUS_PERNIKAHAN_TERSANGKA'
      ].forEach((sk) => {
        finalPayload[sk] = statusKawin;
        finalPayload[sk.toLowerCase()] = statusKawin;
      });
    }

    // Penegasan Tag Khusus Sprin Penahanan & Perpanjangan Penahanan (Huruf Besar & Kecil)
    [
      'MULAI_DITAHAN', 'TANGGAL_MULAI_DITAHAN', 'TANGGAL_MULAI_HAN', 'TGL_MULAI_HAN', 'SPRIN_MULAI_DITAHAN', 'MULAI_PERPANJANGAN'
    ].forEach((k) => {
      finalPayload[k] = tglMulaiHanFormatted;
      finalPayload[k.toLowerCase()] = tglMulaiHanFormatted;
    });
    [
      'AKHIR_DITAHAN', 'TANGGAL_AKHIR_DITAHAN', 'TANGGAL_AKHIR_HAN', 'TGL_AKHIR_HAN', 'SPRIN_AKHIR_DITAHAN', 'AKHIR_PERPANJANGAN'
    ].forEach((k) => {
      finalPayload[k] = tglAkhirHanFormatted;
      finalPayload[k.toLowerCase()] = tglAkhirHanFormatted;
    });
    finalPayload.LAMA_PENAHANAN = lamaPenahananText;
    finalPayload.lama_penahanan = lamaPenahananText;
    finalPayload.MASA_PENAHANAN = lamaPenahananText;
    finalPayload.masa_penahanan = lamaPenahananText;
    finalPayload.TANGGAL_AKHIR_HAN_PENYIDIK = tglAkhirHanPenyidikFormatted || tglAkhirHanFormatted;
    finalPayload.tanggal_akhir_han_penyidik = finalPayload.TANGGAL_AKHIR_HAN_PENYIDIK;
    finalPayload.TGL_AKHIR_HAN_PENYIDIK = finalPayload.TANGGAL_AKHIR_HAN_PENYIDIK;
    finalPayload.tgl_akhir_han_penyidik = finalPayload.TANGGAL_AKHIR_HAN_PENYIDIK;
    finalPayload.TGL_MULAI_JANG_HAN_PU = tglMulaiJangHanPuFormatted || tglMulaiHanFormatted;
    finalPayload.tgl_mulai_jang_han_pu = finalPayload.TGL_MULAI_JANG_HAN_PU;
    finalPayload.TANGGAL_MULAI_JANG_HAN_PU = finalPayload.TGL_MULAI_JANG_HAN_PU;
    finalPayload.tanggal_mulai_jang_han_pu = finalPayload.TGL_MULAI_JANG_HAN_PU;
    finalPayload.TGL_AKHIR_HAN_PU = tglAkhirHanPuFormatted || tglAkhirHanFormatted;
    finalPayload.tgl_akhir_han_pu = finalPayload.TGL_AKHIR_HAN_PU;
    finalPayload.TGL_AKHIR_JANG_HAN_PU = finalPayload.TGL_AKHIR_HAN_PU;
    finalPayload.tgl_akhir_jang_han_pu = finalPayload.TGL_AKHIR_HAN_PU;
    finalPayload.TANGGAL_AKHIR_HAN_PU = finalPayload.TGL_AKHIR_HAN_PU;
    finalPayload.tanggal_akhir_han_pu = finalPayload.TGL_AKHIR_HAN_PU;
    finalPayload.TGL_MULAI_JANG_HAN_PN1 = tglMulaiJangHanPn1Formatted || tglMulaiHanFormatted;
    finalPayload.tgl_mulai_jang_han_pn1 = finalPayload.TGL_MULAI_JANG_HAN_PN1;
    finalPayload.TGL_MULAI_JANG_HAN_PN_1 = finalPayload.TGL_MULAI_JANG_HAN_PN1;
    finalPayload.tgl_mulai_jang_han_pn_1 = finalPayload.TGL_MULAI_JANG_HAN_PN1;
    finalPayload.TANGGAL_MULAI_JANG_HAN_PN1 = finalPayload.TGL_MULAI_JANG_HAN_PN1;
    finalPayload.tanggal_mulai_jang_han_pn1 = finalPayload.TGL_MULAI_JANG_HAN_PN1;
    finalPayload.TGL_AKHIR_HAN_PN1 = tglAkhirHanPn1Formatted || tglAkhirHanFormatted;
    finalPayload.tgl_akhir_han_pn1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.TGL_AKHIR_HAN_PN_1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.tgl_akhir_han_pn_1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.TGL_AKHIR_JANG_HAN_PN1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.tgl_akhir_jang_han_pn1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.TANGGAL_AKHIR_HAN_PN1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.tanggal_akhir_han_pn1 = finalPayload.TGL_AKHIR_HAN_PN1;
    finalPayload.TGL_MULAI_JANG_HAN_PN2 = tglMulaiJangHanPn2Formatted || tglMulaiHanFormatted;
    finalPayload.tgl_mulai_jang_han_pn2 = finalPayload.TGL_MULAI_JANG_HAN_PN2;
    finalPayload.TGL_MULAI_JANG_HAN_PN_2 = finalPayload.TGL_MULAI_JANG_HAN_PN2;
    finalPayload.tgl_mulai_jang_han_pn_2 = finalPayload.TGL_MULAI_JANG_HAN_PN2;
    finalPayload.TANGGAL_MULAI_JANG_HAN_PN2 = finalPayload.TGL_MULAI_JANG_HAN_PN2;
    finalPayload.tanggal_mulai_jang_han_pn2 = finalPayload.TGL_MULAI_JANG_HAN_PN2;
    finalPayload.TGL_AKHIR_HAN_PN2 = tglAkhirHanPn2Formatted || tglAkhirHanFormatted;
    finalPayload.tgl_akhir_han_pn2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.TGL_AKHIR_HAN_PN_2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.tgl_akhir_han_pn_2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.TGL_AKHIR_JANG_HAN_PN2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.tgl_akhir_jang_han_pn2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.TANGGAL_AKHIR_HAN_PN2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.tanggal_akhir_han_pn2 = finalPayload.TGL_AKHIR_HAN_PN2;
    finalPayload.TEMPAT_HAN = tempatHan;
    finalPayload.tempat_han = tempatHan;
    finalPayload.TEMPAT_PENAHANAN = tempatHan;
    finalPayload.tempat_penahanan = tempatHan;
    finalPayload.TEMPAT_RUTAN_HAN = tempatHan;
    finalPayload.tempat_rutan_han = tempatHan;
    if (noSpglTsk) {
      finalPayload.NO_SPGL_TSK = noSpglTsk;
      finalPayload.no_spgl_tsk = noSpglTsk;
      finalPayload.NOMOR_SPGL_TSK = noSpglTsk;
      finalPayload.nomor_spgl_tsk = noSpglTsk;
    }
    if (tglSpglTsk) {
      finalPayload.TGL_SPGL_TSK = tglSpglTsk;
      finalPayload.tgl_spgl_tsk = tglSpglTsk;
      finalPayload.TANGGAL_SPGL_TSK = tglSpglTsk;
      finalPayload.tanggal_spgl_tsk = tglSpglTsk;
    }

    // Penegasan Tag Khusus BA Penahanan (Huruf Besar & Kecil)
    finalPayload.HARI_HAN = hariHan;
    finalPayload.hari_han = hariHan;
    finalPayload.HARI_BA_HAN = hariHan;
    finalPayload.hari_ba_han = hariHan;
    finalPayload.TANGGAL_HAN = tglHan;
    finalPayload.tanggal_han = tglHan;
    finalPayload.TANGGAL_BA_HAN = tglHan;
    finalPayload.tanggal_ba_han = tglHan;
    finalPayload.TGL_HAN = tglHan;
    finalPayload.tgl_han = tglHan;
    finalPayload.BULAN_HAN = bulanHan;
    finalPayload.bulan_han = bulanHan;
    finalPayload.BULAN_BA_HAN = bulanHan;
    finalPayload.bulan_ba_han = bulanHan;
    finalPayload.TAHUN_HAN = tahunHan;
    finalPayload.tahun_han = tahunHan;
    finalPayload.TAHUN_BA_HAN = tahunHan;
    finalPayload.tahun_ba_han = tahunHan;
    finalPayload.TERBILANG_TAHUN_HAN = terbilangTahunHan;
    finalPayload.terbilang_tahun_han = terbilangTahunHan;
    finalPayload.TERBILANG_TAHUN_BA_HAN = terbilangTahunHan;
    finalPayload.terbilang_tahun_ba_han = terbilangTahunHan;
    finalPayload.TAHUN_HAN_TERBILANG = terbilangTahunHan;
    finalPayload.tahun_han_terbilang = terbilangTahunHan;
    finalPayload.TAHUN_BA_HAN_TERBILANG = terbilangTahunHan;
    finalPayload.tahun_ba_han_terbilang = terbilangTahunHan;
    finalPayload.JAM_HAN = jamHan;
    finalPayload.jam_han = jamHan;
    finalPayload.JAM_BA_HAN = jamHan;
    finalPayload.jam_ba_han = jamHan;
    if (waktuHan) {
      finalPayload.WAKTU_HAN = waktuHan;
      finalPayload.waktu_han = waktuHan;
      finalPayload.WAKTU_PENAHANAN = waktuHan;
      finalPayload.waktu_penahanan = waktuHan;
    }

    // D. TAG RANTAI BERKAS PERKARA (SAMPUL BP, PENGANTAR TAHAP 1, PENGANTAR KEMBALI P-19, TAHAP 2)
    const isSampulBp = tplCode === 'SAMPUL_BERKAS_PERKARA' || tplCode === 'SAMPUL_BP' || tplName.includes('sampul berkas perkara');
    const isPengantarTahap1 = tplCode === 'PENGANTAR_BP_TAHAP1' || tplCode === 'PENGANTAR_TAHAP_1' || tplCode === 'PENGANTAR_TAHAP1';
    const isPengantarP19 = tplCode === 'PENGANTAR_BP_KEMBALI_P19' || tplCode === 'PENGANTAR_P19' || tplCode === 'PENGANTAR_KEMBALI_P19';
    const isPengantarTahap2 = tplCode === 'PENGANTAR_TAHAP2' || tplCode === 'PENGANTAR_TAHAP_2';

    // 1. Sampul Berkas Perkara -> alias {NOMOR_BERKAS_PERKARA}
    const nomorBerkasPerkara = (isSampulBp && effectiveNomorSurat)
      ? effectiveNomorSurat
      : (cleanInput.NOMOR_BERKAS_PERKARA || cleanInput.nomor_berkas_perkara || cleanInput.NO_BERKAS_PERKARA || cleanInput.no_berkas_perkara || activeCase?.nomor_berkas_perkara || activeCase?.no_berkas_perkara || activeCase?.no_bp || '');

    // 2. Pengantar BP Tahap I -> alias {NOMOR_PENGANTAR_TAHAP_1}, {NO_PENGANTAR_TAHAP_1}, {TANGGAL_PENGANTAR_TAHAP_1}
    const resolvedTahap1Arch = getDokumenRef(archivedDocs, ['PENGANTAR_BP_TAHAP1', 'PENGANTAR_TAHAP_1', 'PENGANTAR_TAHAP1', 'PENGANTAR_BP_TAHAP_1']);
    const nomorPengantarTahap1 = (isPengantarTahap1 && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        isValidOfficialDocNumber(cleanInput.NOMOR_PENGANTAR_TAHAP_1) ? cleanInput.NOMOR_PENGANTAR_TAHAP_1 : '',
        isValidOfficialDocNumber(cleanInput.nomor_pengantar_tahap_1) ? cleanInput.nomor_pengantar_tahap_1 : '',
        isValidOfficialDocNumber(cleanInput.NO_PENGANTAR_TAHAP_1) ? cleanInput.NO_PENGANTAR_TAHAP_1 : '',
        isValidOfficialDocNumber(cleanInput.no_pengantar_tahap_1) ? cleanInput.no_pengantar_tahap_1 : '',
        isValidOfficialDocNumber(cleanInput.NOMOR_PENGANTAR_TAHAP1) ? cleanInput.NOMOR_PENGANTAR_TAHAP1 : '',
        isValidOfficialDocNumber(cleanInput.nomor_pengantar_tahap1) ? cleanInput.nomor_pengantar_tahap1 : '',
        isValidOfficialDocNumber(cleanInput.NO_PENGANTAR_TAHAP1) ? cleanInput.NO_PENGANTAR_TAHAP1 : '',
        resolvedTahap1Arch.docNo,
        activeCase?.nomor_pengantar_tahap_1,
        activeCase?.no_pengantar_tahap_1
      );
    const rawTanggalPengantarTahap1 = (isPengantarTahap1 && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_TAHAP_1) ? cleanInput.TANGGAL_PENGANTAR_TAHAP_1 : '',
        !isPlaceholderVal(cleanInput.tanggal_pengantar_tahap_1) ? cleanInput.tanggal_pengantar_tahap_1 : '',
        !isPlaceholderVal(cleanInput.TGL_PENGANTAR_TAHAP_1) ? cleanInput.TGL_PENGANTAR_TAHAP_1 : '',
        !isPlaceholderVal(cleanInput.tgl_pengantar_tahap_1) ? cleanInput.tgl_pengantar_tahap_1 : '',
        !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_TAHAP1) ? cleanInput.TANGGAL_PENGANTAR_TAHAP1 : '',
        !isPlaceholderVal(cleanInput.TGL_PENGANTAR_TAHAP1) ? cleanInput.TGL_PENGANTAR_TAHAP1 : '',
        resolvedTahap1Arch.rawDate,
        activeCase?.tgl_pengantar_tahap_1
      );
    const tanggalPengantarTahap1 = resolvedTahap1Arch.formattedDate || formatTanggalIndonesia(rawTanggalPengantarTahap1) || '';

    // 3. Pengantar BP Kembali P-19 -> alias {NOMOR_PENGANTAR_KEMBALI_P19}, {TANGGAL_PENGANTAR_KEMBALI_P19}, & {SURAT_P19}
    const resolvedP19Archive = resolvePengantarKembaliP19FromArchive(archivedDocs, activeCase);
    const suratP19Ref = getDokumenRef(archivedDocs, ['SURAT_P19', 'P19_KN', 'P19']);
    const resolvedSuratP19 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.SURAT_P19) ? cleanInput.SURAT_P19 : '',
      !isPlaceholderVal(cleanInput.surat_p19) ? cleanInput.surat_p19 : '',
      !isPlaceholderVal(cleanInput.NO_SURAT_P19) ? cleanInput.NO_SURAT_P19 : '',
      !isPlaceholderVal(cleanInput.NOMOR_SURAT_P19) ? cleanInput.NOMOR_SURAT_P19 : '',
      !isPlaceholderVal(cleanInput.NO_P19_KN) ? cleanInput.NO_P19_KN : '',
      !isPlaceholderVal(resolvedP19Archive?.metaObj?.SURAT_P19) ? resolvedP19Archive.metaObj.SURAT_P19 : '',
      !isPlaceholderVal(resolvedP19Archive?.metaObj?.NO_SURAT_P19) ? resolvedP19Archive.metaObj.NO_SURAT_P19 : '',
      !isPlaceholderVal(resolvedP19Archive?.metaObj?.NO_P19_KN) ? resolvedP19Archive.metaObj.NO_P19_KN : '',
      suratP19Ref.docNo,
      activeCase?.surat_p19,
      activeCase?.references?.surat_p19
    );
    const manualNoP19 = pickNonEmpty(
      isValidOfficialDocNumber(cleanInput.NOMOR_PENGANTAR_KEMBALI_P19) ? cleanInput.NOMOR_PENGANTAR_KEMBALI_P19 : '',
      isValidOfficialDocNumber(cleanInput.nomor_pengantar_kembali_p19) ? cleanInput.nomor_pengantar_kembali_p19 : '',
      isValidOfficialDocNumber(cleanInput.NO_PENGANTAR_KEMBALI_P19) ? cleanInput.NO_PENGANTAR_KEMBALI_P19 : '',
      isValidOfficialDocNumber(cleanInput.no_pengantar_kembali_p19) ? cleanInput.no_pengantar_kembali_p19 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_PENGANTAR_TAHAP_1_P19) ? cleanInput.NOMOR_PENGANTAR_TAHAP_1_P19 : '',
      isValidOfficialDocNumber(cleanInput.NO_PENGANTAR_TAHAP_1_P19) ? cleanInput.NO_PENGANTAR_TAHAP_1_P19 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_PENGANTAR_P19) ? cleanInput.NOMOR_PENGANTAR_P19 : '',
      isValidOfficialDocNumber(cleanInput.NO_PENGANTAR_P19) ? cleanInput.NO_PENGANTAR_P19 : ''
    );
    const manualRawTglP19 = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_KEMBALI_P19) ? cleanInput.TANGGAL_PENGANTAR_KEMBALI_P19 : '',
      !isPlaceholderVal(cleanInput.tanggal_pengantar_kembali_p19) ? cleanInput.tanggal_pengantar_kembali_p19 : '',
      !isPlaceholderVal(cleanInput.TGL_PENGANTAR_KEMBALI_P19) ? cleanInput.TGL_PENGANTAR_KEMBALI_P19 : '',
      !isPlaceholderVal(cleanInput.tgl_pengantar_kembali_p19) ? cleanInput.tgl_pengantar_kembali_p19 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_TAHAP_1_P19) ? cleanInput.TANGGAL_PENGANTAR_TAHAP_1_P19 : '',
      !isPlaceholderVal(cleanInput.TGL_PENGANTAR_TAHAP_1_P19) ? cleanInput.TGL_PENGANTAR_TAHAP_1_P19 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_P19) ? cleanInput.TANGGAL_PENGANTAR_P19 : '',
      !isPlaceholderVal(cleanInput.TGL_PENGANTAR_P19) ? cleanInput.TGL_PENGANTAR_P19 : ''
    );
    const nomorPengantarKembaliP19 = (isPengantarP19 && effectiveNomorSurat)
      ? effectiveNomorSurat
      : (resolvedP19Archive.docNo || manualNoP19 || activeCase?.nomor_pengantar_kembali_p19 || activeCase?.no_pengantar_kembali_p19 || '');
    const rawTanggalPengantarKembaliP19 = (isPengantarP19 && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : (resolvedP19Archive.rawDocDate || manualRawTglP19 || activeCase?.tgl_pengantar_kembali_p19 || '');
    const tanggalPengantarKembaliP19 = resolvedP19Archive.formattedDocDate || formatTanggalIndonesia(rawTanggalPengantarKembaliP19) || '';

    // 4. Pengantar Tahap II -> alias {NOMOR_PENGANTAR_TAHAP_2} & {TANGGAL_PENGANTAR_TAHAP_2}
    const resolvedTahap2Arch = resolveLatestDocByPredicate(archivedDocs, (c, r) => c === 'PENGANTAR_TAHAP2' || r === 'PENGANTAR_TAHAP2' || r === 'PENGANTAR_TAHAP_2');
    const nomorPengantarTahap2 = (isPengantarTahap2 && effectiveNomorSurat)
      ? effectiveNomorSurat
      : pickNonEmpty(
        cleanInput.NOMOR_PENGANTAR_TAHAP_2,
        cleanInput.nomor_pengantar_tahap_2,
        cleanInput.NO_PENGANTAR_TAHAP_2,
        cleanInput.no_pengantar_tahap_2,
        cleanInput.NOMOR_PENGANTAR_TAHAP2,
        cleanInput.nomor_pengantar_tahap2,
        resolvedTahap2Arch.docNo,
        activeCase?.nomor_pengantar_tahap_2,
        activeCase?.no_pengantar_tahap_2
      );
    const rawTanggalPengantarTahap2 = (isPengantarTahap2 && effectiveTanggalSurat)
      ? effectiveTanggalSurat
      : pickNonEmpty(
        !isPlaceholderVal(cleanInput.TANGGAL_PENGANTAR_TAHAP_2) ? cleanInput.TANGGAL_PENGANTAR_TAHAP_2 : '',
        !isPlaceholderVal(cleanInput.tanggal_pengantar_tahap_2) ? cleanInput.tanggal_pengantar_tahap_2 : '',
        !isPlaceholderVal(cleanInput.TGL_PENGANTAR_TAHAP_2) ? cleanInput.TGL_PENGANTAR_TAHAP_2 : '',
        !isPlaceholderVal(cleanInput.tgl_pengantar_tahap_2) ? cleanInput.tgl_pengantar_tahap_2 : '',
        resolvedTahap2Arch.rawDocDate,
        activeCase?.tgl_pengantar_tahap_2
      );
    const tanggalPengantarTahap2 = resolvedTahap2Arch.formattedDocDate || formatTanggalIndonesia(rawTanggalPengantarTahap2) || '';

    // Registrasi Tag Rantai Berkas Perkara ke Payload
    finalPayload.NOMOR_BERKAS_PERKARA = nomorBerkasPerkara;
    finalPayload.nomor_berkas_perkara = nomorBerkasPerkara;
    finalPayload.NO_BERKAS_PERKARA = nomorBerkasPerkara;
    finalPayload.no_berkas_perkara = nomorBerkasPerkara;

    finalPayload.NOMOR_PENGANTAR_TAHAP_1 = nomorPengantarTahap1;
    finalPayload.nomor_pengantar_tahap_1 = nomorPengantarTahap1;
    finalPayload.NO_PENGANTAR_TAHAP_1 = nomorPengantarTahap1;
    finalPayload.no_pengantar_tahap_1 = nomorPengantarTahap1;
    finalPayload.NOMOR_PENGANTAR_TAHAP1 = nomorPengantarTahap1;
    finalPayload.nomor_pengantar_tahap1 = nomorPengantarTahap1;
    finalPayload.NO_PENGANTAR_TAHAP1 = nomorPengantarTahap1;
    finalPayload.no_pengantar_tahap1 = nomorPengantarTahap1;
    finalPayload.TANGGAL_PENGANTAR_TAHAP_1 = tanggalPengantarTahap1;
    finalPayload.tanggal_pengantar_tahap_1 = tanggalPengantarTahap1;
    finalPayload.TGL_PENGANTAR_TAHAP_1 = tanggalPengantarTahap1;
    finalPayload.tgl_pengantar_tahap_1 = tanggalPengantarTahap1;
    finalPayload.TANGGAL_PENGANTAR_TAHAP1 = tanggalPengantarTahap1;
    finalPayload.tanggal_pengantar_tahap1 = tanggalPengantarTahap1;
    finalPayload.TGL_PENGANTAR_TAHAP1 = tanggalPengantarTahap1;
    finalPayload.tgl_pengantar_tahap1 = tanggalPengantarTahap1;
    if (resolvedSuratP19) {
      finalPayload.SURAT_P19 = resolvedSuratP19;
      finalPayload.surat_p19 = resolvedSuratP19;
      finalPayload.NO_SURAT_P19 = resolvedSuratP19;
      finalPayload.no_surat_p19 = resolvedSuratP19;
      finalPayload.NOMOR_SURAT_P19 = resolvedSuratP19;
      finalPayload.nomor_surat_p19 = resolvedSuratP19;
      finalPayload.NO_P19_KN = resolvedSuratP19;
      finalPayload.no_p19_kn = resolvedSuratP19;
    }

    [
      'NOMOR_PENGANTAR_KEMBALI_P19',
      'NO_PENGANTAR_KEMBALI_P19',
      'NOMOR_PENGANTAR_TAHAP_1_P19',
      'NO_PENGANTAR_TAHAP_1_P19',
      'NOMOR_PENGANTAR_BP_KEMBALI_P19',
      'NO_PENGANTAR_BP_KEMBALI_P19',
      'NOMOR_PENGANTAR_P19',
      'NO_PENGANTAR_P19'
    ].forEach((k) => {
      finalPayload[k] = nomorPengantarKembaliP19;
      finalPayload[k.toLowerCase()] = nomorPengantarKembaliP19;
    });

    [
      'TANGGAL_PENGANTAR_KEMBALI_P19',
      'TGL_PENGANTAR_KEMBALI_P19',
      'TANGGAL_PENGANTAR_TAHAP_1_P19',
      'TGL_PENGANTAR_TAHAP_1_P19',
      'TANGGAL_PENGANTAR_BP_KEMBALI_P19',
      'TGL_PENGANTAR_BP_KEMBALI_P19',
      'TANGGAL_PENGANTAR_P19',
      'TGL_PENGANTAR_P19'
    ].forEach((k) => {
      finalPayload[k] = tanggalPengantarKembaliP19;
      finalPayload[k.toLowerCase()] = tanggalPengantarKembaliP19;
    });

    finalPayload.NOMOR_PENGANTAR_TAHAP_2 = nomorPengantarTahap2;
    finalPayload.nomor_pengantar_tahap_2 = nomorPengantarTahap2;
    finalPayload.NO_PENGANTAR_TAHAP_2 = nomorPengantarTahap2;
    finalPayload.no_pengantar_tahap_2 = nomorPengantarTahap2;
    finalPayload.NOMOR_PENGANTAR_TAHAP2 = nomorPengantarTahap2;
    finalPayload.nomor_pengantar_tahap2 = nomorPengantarTahap2;
    finalPayload.NO_PENGANTAR_TAHAP2 = nomorPengantarTahap2;
    finalPayload.no_pengantar_tahap2 = nomorPengantarTahap2;
    finalPayload.TANGGAL_PENGANTAR_TAHAP_2 = tanggalPengantarTahap2;
    finalPayload.tanggal_pengantar_tahap_2 = tanggalPengantarTahap2;
    finalPayload.TGL_PENGANTAR_TAHAP_2 = tanggalPengantarTahap2;
    finalPayload.tgl_pengantar_tahap_2 = tanggalPengantarTahap2;
    finalPayload.TANGGAL_PENGANTAR_TAHAP2 = tanggalPengantarTahap2;
    finalPayload.tanggal_pengantar_tahap2 = tanggalPengantarTahap2;
    finalPayload.TGL_PENGANTAR_TAHAP2 = tanggalPengantarTahap2;
    finalPayload.tgl_pengantar_tahap2 = tanggalPengantarTahap2;

    // Registrasi Tag Penyelidikan, Sidik Lanjutan, SP3, Keluar Han, & Rujukan S.Tap.Tsk
    finalPayload.NO_SPRIN_LIDIK = noSprinLidik;
    finalPayload.no_sprin_lidik = noSprinLidik;
    finalPayload.NOMOR_SPRIN_LIDIK = noSprinLidik;
    finalPayload.nomor_sprin_lidik = noSprinLidik;
    finalPayload.TGL_SPRIN_LIDIK = tglSprinLidik;
    finalPayload.tgl_sprin_lidik = tglSprinLidik;
    finalPayload.TANGGAL_SPRIN_LIDIK = tglSprinLidik;
    finalPayload.tanggal_sprin_lidik = tglSprinLidik;
    finalPayload.NO_SPRIN_GAS_LIDIK = noSprinGasLidik;
    finalPayload.no_sprin_gas_lidik = noSprinGasLidik;
    finalPayload.NOMOR_SPGAS_LIDIK = noSprinGasLidik;
    finalPayload.TGL_SPRIN_GAS_LIDIK = tglSprinGasLidik;
    finalPayload.tgl_sprin_gas_lidik = tglSprinGasLidik;
    finalPayload.TANGGAL_SPGAS_LIDIK = tglSprinGasLidik;
    finalPayload.NOMOR_LI = nomorLi;
    finalPayload.nomor_li = nomorLi;
    finalPayload.NO_LI = nomorLi;
    finalPayload.no_li = nomorLi;
    finalPayload.TANGGAL_LI = tanggalLi;
    finalPayload.tanggal_li = tanggalLi;
    finalPayload.TGL_LI = tanggalLi;
    finalPayload.tgl_li = tanggalLi;

    finalPayload.NO_SPRIN_SIDIK_LANJUTAN = spdpVarianPayloadTags.NO_SPRIN_SIDIK_LANJUTAN || noSprinSidikLanjutan;
    finalPayload.no_sprin_sidik_lanjutan = finalPayload.NO_SPRIN_SIDIK_LANJUTAN;
    finalPayload.TGL_SPRIN_SIDIK_LANJUTAN = spdpVarianPayloadTags.TGL_SPRIN_SIDIK_LANJUTAN || tglSprinSidikLanjutan;
    finalPayload.tgl_sprin_sidik_lanjutan = finalPayload.TGL_SPRIN_SIDIK_LANJUTAN;
    finalPayload.TANGGAL_SPRIN_SIDIK_LANJUTAN = finalPayload.TGL_SPRIN_SIDIK_LANJUTAN;
    finalPayload.NO_SPRIN_GAS_LANJUTAN = spdpVarianPayloadTags.NO_SPRIN_GAS_LANJUTAN || noSprinGasSidikLanjutan;
    finalPayload.no_sprin_gas_lanjutan = finalPayload.NO_SPRIN_GAS_LANJUTAN;
    finalPayload.TGL_SPRIN_GAS_LANJUTAN = spdpVarianPayloadTags.TGL_SPRIN_GAS_LANJUTAN || tglSprinGasSidikLanjutan;
    finalPayload.tgl_sprin_gas_lanjutan = finalPayload.TGL_SPRIN_GAS_LANJUTAN;
    finalPayload.NO_SPRIN_GAS_SIDIK_LANJUTAN = finalPayload.NO_SPRIN_GAS_LANJUTAN;
    finalPayload.no_sprin_gas_sidik_lanjutan = finalPayload.NO_SPRIN_GAS_LANJUTAN;
    finalPayload.TGL_SPRIN_GAS_SIDIK_LANJUTAN = finalPayload.TGL_SPRIN_GAS_LANJUTAN;
    finalPayload.tgl_sprin_gas_sidik_lanjutan = finalPayload.TGL_SPRIN_GAS_LANJUTAN;
    finalPayload.NO_SP_HENTI_SIDIK = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.NO_SP_HENTI_SIDIK : '') || spdpVarianPayloadTags.NO_SP_HENTI_SIDIK || noSpHentiSidik || penghentianRjPayloadTags.NO_SP_HENTI_SIDIK || '';
    finalPayload.no_sp_henti_sidik = finalPayload.NO_SP_HENTI_SIDIK;
    finalPayload.NOMOR_SP_HENTI_SIDIK = finalPayload.NO_SP_HENTI_SIDIK;
    finalPayload.TGL_SP_HENTI_SIDIK = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.TGL_SP_HENTI_SIDIK : '') || spdpVarianPayloadTags.TGL_SP_HENTI_SIDIK || tglSpHentiSidik || penghentianRjPayloadTags.TGL_SP_HENTI_SIDIK || '';
    finalPayload.tgl_sp_henti_sidik = finalPayload.TGL_SP_HENTI_SIDIK;
    finalPayload.TANGGAL_SP_HENTI_SIDIK = finalPayload.TGL_SP_HENTI_SIDIK;
    finalPayload.NO_TAP_HENTI_SIDIK = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.NO_TAP_HENTI_SIDIK : '') || spdpVarianPayloadTags.NO_TAP_HENTI_SIDIK || noTapHentiSidik || penghentianRjPayloadTags.NO_TAP_HENTI_SIDIK || '';
    finalPayload.no_tap_henti_sidik = finalPayload.NO_TAP_HENTI_SIDIK;
    finalPayload.NOMOR_TAP_HENTI_SIDIK = finalPayload.NO_TAP_HENTI_SIDIK;
    finalPayload.TGL_TAP_HENTI_SIDIK = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.TGL_TAP_HENTI_SIDIK : '') || spdpVarianPayloadTags.TGL_TAP_HENTI_SIDIK || tglTapHentiSidik || penghentianRjPayloadTags.TGL_TAP_HENTI_SIDIK || '';
    finalPayload.tgl_tap_henti_sidik = finalPayload.TGL_TAP_HENTI_SIDIK;
    finalPayload.TANGGAL_TAP_HENTI_SIDIK = finalPayload.TGL_TAP_HENTI_SIDIK;
    finalPayload.NO_TAP_CABUT_HENTI_SIDIK = spdpVarianPayloadTags.NO_TAP_CABUT_HENTI_SIDIK || penghentianRjPayloadTags.NO_TAP_CABUT_HENTI_SIDIK || '';
    finalPayload.no_tap_cabut_henti_sidik = finalPayload.NO_TAP_CABUT_HENTI_SIDIK;
    finalPayload.TGL_TAP_CABUT_HENTI_SIDIK = spdpVarianPayloadTags.TGL_TAP_CABUT_HENTI_SIDIK || penghentianRjPayloadTags.TGL_TAP_CABUT_HENTI_SIDIK || '';
    finalPayload.tgl_tap_cabut_henti_sidik = finalPayload.TGL_TAP_CABUT_HENTI_SIDIK;
    finalPayload.TANGGAL_TAP_CABUT_HENTI_SIDIK = finalPayload.TGL_TAP_CABUT_HENTI_SIDIK;
    finalPayload.NO_PUTUSAN_PRAPID = spdpVarianPayloadTags.NO_PUTUSAN_PRAPID || penghentianRjPayloadTags.NO_PUTUSAN_PRAPID || '';
    finalPayload.no_putusan_prapid = finalPayload.NO_PUTUSAN_PRAPID;
    finalPayload.TGL_PUTUSAN_PRAPID = spdpVarianPayloadTags.TGL_PUTUSAN_PRAPID || penghentianRjPayloadTags.TGL_PUTUSAN_PRAPID || '';
    finalPayload.tgl_putusan_prapid = finalPayload.TGL_PUTUSAN_PRAPID;
    finalPayload.TANGGAL_PUTUSAN_PRAPID = finalPayload.TGL_PUTUSAN_PRAPID;

    finalPayload.TANGGAL_RESUME = tanggalResume;
    finalPayload.tanggal_resume = tanggalResume;
    finalPayload.TGL_RESUME = tanggalResume;
    finalPayload.tgl_resume = tanggalResume;
    finalPayload.TANGGAL_GELAR_PERKARA = (rjSp3CfgPayload.isRjSp3Doc ? rjSp3PayloadTags.TANGGAL_GELAR_PERKARA : '') || tanggalGelarPerkara;
    finalPayload.tanggal_gelar_perkara = finalPayload.TANGGAL_GELAR_PERKARA;
    finalPayload.TGL_GELAR_PERKARA = finalPayload.TANGGAL_GELAR_PERKARA;
    finalPayload.tgl_gelar_perkara = finalPayload.TANGGAL_GELAR_PERKARA;

    finalPayload.LAMA_HARI_HAN = lamaHariHan;
    finalPayload.lama_hari_han = lamaHariHan;
    finalPayload.HARI_KELUAR_HAN = hariKeluarHan;
    finalPayload.hari_keluar_han = hariKeluarHan;
    finalPayload.TANGGAL_KELUAR_HAN = tglKeluarHan;
    finalPayload.tanggal_keluar_han = tglKeluarHan;
    finalPayload.TGL_KELUAR_HAN = tglKeluarHan;
    finalPayload.tgl_keluar_han = tglKeluarHan;
    finalPayload.BULAN_KELUAR_HAN = bulanKeluarHan;
    finalPayload.bulan_keluar_han = bulanKeluarHan;
    finalPayload.TAHUN_KELUAR_HAN = tahunKeluarHan;
    finalPayload.tahun_keluar_han = tahunKeluarHan;
    finalPayload.TERBILANG_TAHUN_KELUAR_HAN = terbilangTahunKeluarHan;
    finalPayload.terbilang_tahun_keluar_han = terbilangTahunKeluarHan;
    finalPayload.TANGGAL_LENGKAP_KELUAR_HAN = tglLengkapKeluarHan;
    finalPayload.tanggal_lengkap_keluar_han = tglLengkapKeluarHan;
    finalPayload.TEMPAT_KELUAR_HAN = tempatKeluarHan;
    finalPayload.tempat_keluar_han = tempatKeluarHan;

    finalPayload.NO_P21_KN = finalPayload.NO_P21_KN || noP21Kn;
    finalPayload.no_p21_kn = finalPayload.NO_P21_KN;
    finalPayload.NOMOR_P21_KN = finalPayload.NO_P21_KN;
    finalPayload.nomor_p21_kn = finalPayload.NO_P21_KN;
    finalPayload.SURAT_P21 = finalPayload.SURAT_P21 || finalPayload.NO_P21_KN;
    finalPayload.surat_p21 = finalPayload.SURAT_P21;
    finalPayload.NO_SURAT_P21 = finalPayload.NO_P21_KN;
    finalPayload.no_surat_p21 = finalPayload.NO_P21_KN;
    finalPayload.NOMOR_SURAT_P21 = finalPayload.NO_P21_KN;
    finalPayload.nomor_surat_p21 = finalPayload.NO_P21_KN;
    finalPayload.TGL_P21_KN = finalPayload.TGL_P21_KN || tglP21Kn;
    finalPayload.tgl_p21_kn = finalPayload.TGL_P21_KN;
    finalPayload.TANGGAL_P21_KN = finalPayload.TGL_P21_KN;
    finalPayload.tanggal_p21_kn = finalPayload.TGL_P21_KN;

    // Bangun array loop {#BARANG_BUKTI} & {DAFTAR_BARANG_BUKTI} dengan fallback 1 baris titik-titik bila kosong
    const rawEvidenceSourcesPayload = [
      ...(Array.isArray(arg1?.evidenceList) ? arg1.evidenceList : []),
      ...(Array.isArray(arg1?.case_evidence) ? arg1.case_evidence : []),
      ...(Array.isArray(activeCase?.lampiran_barang_bukti) ? activeCase.lampiran_barang_bukti : []),
      ...(Array.isArray(activeCase?.barang_bukti) ? activeCase.barang_bukti : []),
      ...(Array.isArray(activeCase?.case_evidence) ? activeCase.case_evidence : []),
      ...(Array.isArray(activeCase?.evidenceList) ? activeCase.evidenceList : []),
      ...(Array.isArray(activeCase?.references?.barang_bukti) ? activeCase.references.barang_bukti : []),
      ...(Array.isArray(cleanInput.BARANG_BUKTI) ? cleanInput.BARANG_BUKTI : []),
      ...(Array.isArray(cleanInput.barang_bukti) ? cleanInput.barang_bukti : [])
    ];
    const rawEvidenceTextPayload = pickNonEmpty(
      typeof cleanInput.DAFTAR_BARANG_BUKTI === 'string' ? cleanInput.DAFTAR_BARANG_BUKTI : '',
      typeof cleanInput.daftar_barang_bukti === 'string' ? cleanInput.daftar_barang_bukti : '',
      typeof cleanInput.BARANG_BUKTI === 'string' ? cleanInput.BARANG_BUKTI : '',
      typeof cleanInput.barang_bukti === 'string' ? cleanInput.barang_bukti : '',
      typeof activeCase?.barang_bukti === 'string' ? activeCase.barang_bukti : '',
      typeof activeCase?.daftar_barang_bukti === 'string' ? activeCase.daftar_barang_bukti : ''
    );
    const { list: normalizedBarangBuktiList, daftarString: normalizedDaftarBarangBukti } = buildNormalizedBarangBuktiList(
      rawEvidenceSourcesPayload,
      rawEvidenceTextPayload
    );
    finalPayload.BARANG_BUKTI = normalizedBarangBuktiList;
    finalPayload.barang_bukti = normalizedBarangBuktiList;
    finalPayload.BARANG_BUKTI_LIST = normalizedBarangBuktiList;
    finalPayload.barang_bukti_list = normalizedBarangBuktiList;
    if (!finalPayload.DAFTAR_BARANG_BUKTI || typeof finalPayload.DAFTAR_BARANG_BUKTI !== 'string') {
      finalPayload.DAFTAR_BARANG_BUKTI = normalizedDaftarBarangBukti;
      finalPayload.daftar_barang_bukti = normalizedDaftarBarangBukti;
    }

    // Uraian Perkara Sampul BP
    if (!finalPayload.URAIAN_PERKARA) {
      finalPayload.URAIAN_PERKARA = cleanInput.URAIAN_PERKARA || activeCase?.uraian_singkat || activeCase?.uraian_kejadian || 'Telah terjadi dugaan Tindak Pidana …........';
      finalPayload.uraian_perkara = finalPayload.URAIAN_PERKARA;
    }

    // E. OTOMATISASI TERBILANG TAHUN UNTUK SEMUA TAG TAHUN ({TERBILANG_TAHUN_*})
    // Mempertahankan helper terbilangAngka(tahun). Misal tahun diisi 2026 -> "dua ribu dua puluh enam"
    Object.keys(finalPayload).forEach((key) => {
      const upperKey = key.toUpperCase();
      if (upperKey === 'TAHUN' || upperKey.startsWith('TAHUN_') || upperKey.endsWith('_TAHUN')) {
        const yearVal = finalPayload[key];
        if (yearVal) {
          const terbilangStr = terbilangTahun(yearVal);
          if (terbilangStr) {
            let terbilangKey = '';
            if (upperKey === 'TAHUN') {
              terbilangKey = 'TERBILANG_TAHUN';
            } else if (upperKey.startsWith('TAHUN_')) {
              terbilangKey = `TERBILANG_${upperKey}`;
            } else if (upperKey.endsWith('_TAHUN')) {
              terbilangKey = `TERBILANG_${upperKey}`;
            }

            if (terbilangKey && !finalPayload[terbilangKey]) {
              finalPayload[terbilangKey] = terbilangStr;
              finalPayload[terbilangKey.toLowerCase()] = terbilangStr;
            }
          }
        }
      }
    });

    // Default umum TERBILANG_TAHUN jika belum diset
    if (!finalPayload.TERBILANG_TAHUN) {
      const yr = finalPayload.TAHUN_SURAT || finalPayload.TAHUN_BA || (tanggalSurat ? parseDateParts(tanggalSurat).tahun : '') || '2026';
      finalPayload.TERBILANG_TAHUN = terbilangTahun(yr) || 'dua ribu dua puluh enam';
      finalPayload.terbilang_tahun = finalPayload.TERBILANG_TAHUN;
    }

    // ==============================================================
    // INJEKSI ABSOLUT: LOOP DINAMIS {#TERSANGKA}, {#DASAR_TAP_TSK}, & TATA BAHASA TUNGGAL/JAMAK
    // ==============================================================
    const isIndividualLoopScoped =
      isIndividualSuspectTemplate(tplCode || canonicalTplCode, tplName) ||
      tplCode === 'SPDP_KORWAS_PPNS_TSK_ORANG';
    const effectiveSuspectsForFinalLoop = (() => {
      const selectedTskOnly = selectedSubjectsClean.filter(
        (s) => s && (s._category === 'TERSANGKA' || s.status === 'tersangka' || !s._category)
      );
      let sourceArr = tersangkaList;
      if (selectedTskOnly.length > 0 && !isSpglSaksiDoc && !isTerlaporDoc) {
        sourceArr = selectedTskOnly;
      } else if (activeSuspect && isIndividualLoopScoped && !isSpglSaksiDoc && !isTerlaporDoc) {
        sourceArr = [activeSuspect];
      }
      return deduplicateSubjectRecords(
        (Array.isArray(sourceArr) ? sourceArr : []).map(item => enrichSubjectWithPool(item, allKnownSubjectsPool)),
        'Tersangka'
      );
    })();

    populateIndexedSubjectGroup(finalPayload, effectiveSuspectsForFinalLoop, ['TSK', 'TERSANGKA'], allKnownSubjectsPool);
    const finalEnrichedSuspectsLoop = applyPerSuspectDocTags(finalPayload, effectiveSuspectsForFinalLoop, archivedDocs, activeCase);
    // Pastikan elemen loop {#TERSANGKA} menerima TAP terikat subjeknya (beserta seluruh alias nomor & tanggal)
    finalEnrichedSuspectsLoop.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      if (item.duplicateTapConflict) {
        applyTapTskAliasKeys(item, '', '', { includeGenericDocKeys: true, preserveEmpty: true });
        return;
      }
      let itemTapNo = item.NO_SP_TAP_TSK || '';
      let itemTapTgl = item.TGL_SP_TAP_TSK || '';
      if (!itemTapNo && finalEnrichedSuspectsLoop.length === 1 && manualNoSpTap && !activeSuspectTapDoc) {
        itemTapNo = manualNoSpTap;
      }
      if (!itemTapTgl && finalEnrichedSuspectsLoop.length === 1 && manualTglSpTap && !activeSuspectTapDoc) {
        itemTapTgl = formatTanggalIndonesia(manualTglSpTap);
      }
      applyTapTskAliasKeys(item, itemTapNo, itemTapTgl, { includeGenericDocKeys: true, preserveEmpty: true });
    });
    const loopDuplicateEntry = finalEnrichedSuspectsLoop.find((it) => it && it.duplicateTapConflict);
    if (hasDuplicateTapConflict || loopDuplicateEntry) {
      applyTapTskAliasKeys(finalPayload, '', '', { preserveEmpty: true });
      finalPayload.duplicateTapConflict = true;
      finalPayload.duplicateTapDocs = activeSuspectTapDoc?.duplicateTapDocs || loopDuplicateEntry?.duplicateTapDocs || [];
      finalPayload.duplicateTapMessage = activeSuspectTapDoc?.duplicateTapMessage || loopDuplicateEntry?.duplicateTapMessage || '';
    }
    // Sinkronkan juga root NO_SP_TAP_TSK/TGL_SP_TAP_TSK + seluruh alias untuk:
    // 1. 1 tersangka (individual maupun kolektif 1 tersangka) -> isi persis dari item[0]
    // 2. Kategori A multi-tersangka non-loop (mis. Sprin/Tap Penghentian Penyidikan 085/086/088/090/091) -> gabungkan unik agar tidak kosong
    const isNonLoopCategoryADoc =
      canonicalTplCode === 'SPRIN_PENGHENTIAN_PENYIDIKAN' ||
      canonicalTplCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' ||
      canonicalTplCode === 'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN' ||
      canonicalTplCode === 'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
      canonicalTplCode === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU';
    if (!hasDuplicateTapConflict && !loopDuplicateEntry && !isCorporateSpdpTpl && !isSpTap) {
      if (!finalPayload.NO_SP_TAP_TSK && finalEnrichedSuspectsLoop.length === 1 && finalEnrichedSuspectsLoop[0]?.NO_SP_TAP_TSK) {
        applyTapTskAliasKeys(
          finalPayload,
          finalEnrichedSuspectsLoop[0].NO_SP_TAP_TSK,
          finalEnrichedSuspectsLoop[0].TGL_SP_TAP_TSK || '',
          { preserveEmpty: true }
        );
      } else if (!finalPayload.NO_SP_TAP_TSK && isNonLoopCategoryADoc && finalEnrichedSuspectsLoop.length > 1) {
        const uniqNos = Array.from(new Set(finalEnrichedSuspectsLoop.map((it) => it?.NO_SP_TAP_TSK).filter(Boolean)));
        const uniqDates = Array.from(new Set(finalEnrichedSuspectsLoop.map((it) => it?.TGL_SP_TAP_TSK).filter(Boolean)));
        if (uniqNos.length > 0) {
          applyTapTskAliasKeys(finalPayload, uniqNos.join('; '), uniqDates.join('; '), { preserveEmpty: true });
        }
      }
    }
    finalPayload.TERSANGKA = finalEnrichedSuspectsLoop;
    finalPayload.tersangka = finalEnrichedSuspectsLoop;
    finalPayload.TERSANGKA_LIST = finalEnrichedSuspectsLoop;
    finalPayload.tersangka_list = finalEnrichedSuspectsLoop;
    finalPayload.DAFTAR_TERSANGKA = finalEnrichedSuspectsLoop;
    finalPayload.daftar_tersangka = finalEnrichedSuspectsLoop;
    // ==============================================================

    // ==============================================================
    // TANGGAL TERURAI UNIVERSAL (LP, RANTAI ARSIP, & SURAT AKTIF)
    // ==============================================================
    assignDecomposedDateTags(finalPayload, rawTanggalLp || tanggalLp, ['LP']);
    assignDecomposedDateTags(finalPayload, rawTglSprinLidik || tglSprinLidik, ['SPRIN_LIDIK', 'SP_LIDIK']);
    assignDecomposedDateTags(finalPayload, rawTglSprinGasLidik || tglSprinGasLidik, ['SPGAS_LIDIK', 'SPRIN_GAS_LIDIK', 'SP_GAS_LIDIK']);
    assignDecomposedDateTags(finalPayload, rawTanggalLi || tanggalLi, ['LI']);
    const effectiveSidikDateForSprin = spdpVarianCfgPayload.isLanjutan
      ? pickNonEmpty(
          cleanInput.TGL_SPRIN_SIDIK_LANJUTAN,
          cleanInput.tgl_sprin_sidik_lanjutan,
          spdpVarianPayloadTags.TGL_SPRIN_SIDIK_LANJUTAN,
          rawTglSprinSidik,
          tglSprinSidik
        )
      : (rawTglSprinSidik || tglSprinSidik);
    assignDecomposedDateTags(finalPayload, effectiveSidikDateForSprin, ['SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK']);
    assignDecomposedDateTags(finalPayload, spdpVarianPayloadTags.TGL_SPRIN_SIDIK_LANJUTAN || rawTglSprinSidikLanjutan || tglSprinSidikLanjutan, ['SPRIN_SIDIK_LANJUTAN', 'SP_SIDIK_LANJUTAN']);
    assignDecomposedDateTags(finalPayload, rawTglSpHentiSidik || tglSpHentiSidik, ['SP_HENTI_SIDIK']);
    assignDecomposedDateTags(finalPayload, rawTglTapHentiSidik || tglTapHentiSidik, ['TAP_HENTI_SIDIK']);
    assignDecomposedDateTags(finalPayload, rawTglSprinGasSidik || tglSprinGasSidik, ['SPGAS_SIDIK', 'SPRIN_GAS_SIDIK', 'SP_GAS_SIDIK', 'GAS_SIDIK']);
    assignDecomposedDateTags(finalPayload, rawTglSpdp || tglSpdp, ['SPDP', 'SPDP_TSK']);
    assignDecomposedDateTags(finalPayload, rawTglSpTapTsk || tglSpTapTsk, ['TAP_TSK', 'SP_TAP_TSK', 'SP_TAP']);
    assignDecomposedDateTags(finalPayload, rawTglSprinKap || tglSprinKap, ['SPRIN_KAP', 'SP_KAP']);
    assignDecomposedDateTags(finalPayload, rawTglSprinHan || tglSprinHan, ['SPRIN_HAN', 'SP_HAN']);
    assignDecomposedDateTags(finalPayload, rawTglKeluarHan || tglLengkapKeluarHan, ['SPRIN_KELUAR_HAN', 'SP_KELUAR_HAN']);

    // ==============================================================
    // PENEGASAN MUTLAK TANGGAL SURAT AKTIF (SINGLE SOURCE OF TRUTH)
    // Memastikan activeFormValues.TANGGAL_SURAT / docDate menimpa seluruh alias
    // tanggal surat aktif & alias tanggal milik template yang sedang aktif.
    // ==============================================================
    const formattedHeaderDate = formatTanggalSuratHeader(tanggalSurat);
    [
      'TANGGAL_SURAT', 'tanggal_surat',
      'TGL_SURAT', 'tgl_surat',
      'DOC_DATE', 'doc_date',
      'TANGGAL_NASKAH', 'tanggal_naskah',
      'TANGGAL_DOKUMEN', 'tanggal_dokumen'
    ].forEach((k) => {
      finalPayload[k] = tanggalSurat;
    });
    finalPayload.TANGGAL_SURAT_HEADER = formattedHeaderDate;
    finalPayload.tanggal_surat_header = formattedHeaderDate;

    assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, ['SURAT', 'DOC']);

    // Penegasan Tag Khusus Surat Panggilan Tersangka & Saksi (SPGL_TSK_1/2 & SPGL_SAKSI_1/2)
    finalPayload.HARI_PANGGILAN = hariPanggilan;
    finalPayload.hari_panggilan = hariPanggilan;
    finalPayload.TANGGAL_PANGGILAN = tanggalPanggilanFormatted;
    finalPayload.tanggal_panggilan = tanggalPanggilanFormatted;
    finalPayload.TGL_PANGGILAN = tanggalPanggilanFormatted;
    finalPayload.tgl_panggilan = tanggalPanggilanFormatted;
    finalPayload.JAM_PANGGILAN = jamPanggilanFormatted;
    finalPayload.jam_panggilan = jamPanggilanFormatted;
    finalPayload.TEMPAT_PANGGILAN = tempatPanggilan;
    finalPayload.tempat_panggilan = tempatPanggilan;
    if (menemuiSiapa) {
      finalPayload.MENEMUI_SIAPA = menemuiSiapa;
      finalPayload.menemui_siapa = menemuiSiapa;
    }
    const finalPemanggilRank =
      matchedPemanggilOfficer?.pangkat ||
      matchedPemanggilOfficer?.rank ||
      extractLeadingPangkatFromLabel(finalPayload.MENEMUI_SIAPA || menemuiSiapa) ||
      finalPayload.PENYIDIK_PENANGAN_PANGKAT ||
      finalPayload.PENYIDIK_PANGKAT ||
      '';
    const finalPemanggilJabPair = resolveJabatanPenyidikPair(
      finalPemanggilRank,
      matchedPemanggilOfficer?.jabatan || cleanInput.JABATAN_PEMANGGIL || finalPayload.PENYIDIK_PENANGAN_JABATAN
    );
    finalPayload.JABATAN_PEMANGGIL = finalPemanggilJabPair.titleCase;
    finalPayload.jabatan_pemanggil = finalPemanggilJabPair.titleCase;
    finalPayload.JABATAN_PEMANGGIL_UPPER = finalPemanggilJabPair.upperCase;
    finalPayload.jabatan_pemanggil_upper = finalPemanggilJabPair.upperCase;
    finalPayload.MENEMUI_JABATAN = finalPemanggilJabPair.titleCase;
    finalPayload.menemui_jabatan = finalPemanggilJabPair.titleCase;

    const finalEffectiveNoHp = noHpPenyidikPemanggil || finalPenanganNoHp || '';
    if (finalEffectiveNoHp) {
      finalPayload.NO_HP_PENYIDIK = finalEffectiveNoHp;
      finalPayload.no_hp_penyidik = finalEffectiveNoHp;
      finalPayload.HP_PENYIDIK = finalEffectiveNoHp;
      finalPayload.hp_penyidik = finalEffectiveNoHp;
      finalPayload.TELEPON_PENYIDIK = finalEffectiveNoHp;
      finalPayload.telepon_penyidik = finalEffectiveNoHp;
      finalPayload.NO_HP = finalEffectiveNoHp;
      finalPayload.no_hp = finalEffectiveNoHp;
    }

    // Kunci tanggal terurai surat aktif: {HARI_SURAT}, {TANGGAL_SURAT_HARI}, {TANGGAL_SURAT_BULAN}, {TANGGAL_SURAT_TAHUN}, {BULAN_SURAT}, {TAHUN_SURAT}
    if (parsedActiveDate?.hari) {
      finalPayload.HARI_SURAT = parsedActiveDate.hari;
      finalPayload.hari_surat = parsedActiveDate.hari;
    }
    if (parsedActiveDate?.tanggal) {
      const tglAngkaStr = String(parseInt(parsedActiveDate.tanggal, 10) || parsedActiveDate.tanggal);
      finalPayload.TANGGAL_ANGKA_SURAT = tglAngkaStr;
      finalPayload.tanggal_angka_surat = tglAngkaStr;
      finalPayload.TGL_ANGKA_SURAT = tglAngkaStr;
      finalPayload.tgl_angka_surat = tglAngkaStr;
      finalPayload.TANGGAL_SURAT_HARI = tglAngkaStr;
      finalPayload.tanggal_surat_hari = tglAngkaStr;
      finalPayload.TGL_SURAT_HARI = tglAngkaStr;
      finalPayload.tgl_surat_hari = tglAngkaStr;
    }
    if (parsedActiveDate?.bulan) {
      finalPayload.BULAN_SURAT = parsedActiveDate.bulan;
      finalPayload.bulan_surat = parsedActiveDate.bulan;
      finalPayload.BULAN_SURAT_UPPER = parsedActiveDate.bulan.toUpperCase();
      finalPayload.bulan_surat_upper = parsedActiveDate.bulan.toUpperCase();
      finalPayload.TANGGAL_SURAT_BULAN = parsedActiveDate.bulan;
      finalPayload.tanggal_surat_bulan = parsedActiveDate.bulan;
      finalPayload.TANGGAL_SURAT_BULAN_UPPER = parsedActiveDate.bulan.toUpperCase();
      finalPayload.tanggal_surat_bulan_upper = parsedActiveDate.bulan.toUpperCase();
      finalPayload.TGL_SURAT_BULAN = parsedActiveDate.bulan;
      finalPayload.tgl_surat_bulan = parsedActiveDate.bulan;
    }
    if (parsedActiveDate?.tahun) {
      finalPayload.TAHUN_SURAT = parsedActiveDate.tahun;
      finalPayload.tahun_surat = parsedActiveDate.tahun;
      finalPayload.TANGGAL_SURAT_TAHUN = parsedActiveDate.tahun;
      finalPayload.tanggal_surat_tahun = parsedActiveDate.tahun;
      finalPayload.TGL_SURAT_TAHUN = parsedActiveDate.tahun;
      finalPayload.tgl_surat_tahun = parsedActiveDate.tahun;
    }

    // Penegasan biodata Subjek Target untuk Surat Panggilan Saksi (SPGL_SAKSI_*) dan Surat Panggilan Tersangka (SPGL_TSK_*)
    const rawSaksiPoolForSpgl = [
      ...allSubjek.filter(s => s && s.status === 'saksi'),
      ...(Array.isArray(activeCase?.saksi_list) ? activeCase.saksi_list : []),
      ...(Array.isArray(activeCase?.references?.saksi_list) ? activeCase.references.saksi_list : []),
      ...(Array.isArray(activeCase?.saksi) ? activeCase.saksi : [])
    ];
    const saksiFallbackClean = deduplicateSubjectRecords(rawSaksiPoolForSpgl, 'Saksi');
    const targetSaksiListForSpgl = selectedSubjectsClean.length > 0 ? selectedSubjectsClean : saksiFallbackClean;

    if (targetSaksiListForSpgl.length > 0 && (isSpglSaksiDoc || (selectedSubjectsClean.length > 0 && selectedSubjectsClean[0]?._category === 'SAKSI'))) {
      const primarySaksi = normalizeSubjectRecord(enrichSubjectWithPool(targetSaksiListForSpgl[0], allKnownSubjectsPool), 0, 'Saksi');
      populateSubjectPrefixVariables(finalPayload, 'SAKSI', targetSaksiListForSpgl, primarySaksi);
      populateIndexedSubjectGroup(
        finalPayload,
        targetSaksiListForSpgl,
        tahap8CfgPayload.isTahap8Doc ? ['SUBJEK'] : ['SAKSI', 'SUBJEK'],
        allKnownSubjectsPool
      );
      if (primarySaksi) {
        const isPerson11SaksiEditor = !isSpglSaksiDoc && (
          tahap6CfgPayload.person11Suffix === 'SAKSI' ||
          tahap8CfgPayload.person11Suffix === 'SAKSI'
        );
        const keepEditedSaksiVal = (explicitKeys, fallbackVal) => {
          if (!isPerson11SaksiEditor) return fallbackVal || '';
          for (const ek of explicitKeys) {
            const v = cleanInput[ek] ?? cleanInput[ek.toLowerCase()];
            if (!isPlaceholderVal(v)) return String(v).trim();
          }
          return fallbackVal || '';
        };
        finalPayload.NAMA_SAKSI = keepEditedSaksiVal(['NAMA_SAKSI', 'SAKSI_NAMA'], primarySaksi.nama);
        finalPayload.nama_saksi = finalPayload.NAMA_SAKSI;
        finalPayload.SAKSI_NAMA = finalPayload.NAMA_SAKSI;
        finalPayload.saksi_nama = finalPayload.NAMA_SAKSI;
        finalPayload.NAMA_DIPANGGIL = finalPayload.NAMA_SAKSI;
        finalPayload.nama_dipanggil = finalPayload.NAMA_SAKSI;
        finalPayload.KERJA_SAKSI = keepEditedSaksiVal(['PEKERJAAN_SAKSI', 'KERJA_SAKSI', 'SAKSI_PEKERJAAN'], primarySaksi.pekerjaan);
        finalPayload.kerja_saksi = finalPayload.KERJA_SAKSI;
        finalPayload.PEKERJAAN_SAKSI = finalPayload.KERJA_SAKSI;
        finalPayload.pekerjaan_saksi = finalPayload.KERJA_SAKSI;
        finalPayload.SAKSI_PEKERJAAN = finalPayload.KERJA_SAKSI;
        finalPayload.saksi_pekerjaan = finalPayload.KERJA_SAKSI;
        finalPayload.ALAMAT_SAKSI = keepEditedSaksiVal(['ALAMAT_SAKSI', 'SAKSI_ALAMAT'], primarySaksi.alamat);
        finalPayload.alamat_saksi = finalPayload.ALAMAT_SAKSI;
        finalPayload.SAKSI_ALAMAT = finalPayload.ALAMAT_SAKSI;
        finalPayload.saksi_alamat = finalPayload.ALAMAT_SAKSI;
        finalPayload.TTL_SAKSI = keepEditedSaksiVal(['TTL_SAKSI', 'SAKSI_TTL'], primarySaksi.ttl);
        finalPayload.ttl_saksi = finalPayload.TTL_SAKSI;
        finalPayload.SAKSI_TTL = finalPayload.TTL_SAKSI;
        finalPayload.saksi_ttl = finalPayload.TTL_SAKSI;
        finalPayload.NIK_SAKSI = keepEditedSaksiVal(['NIK_SAKSI', 'SAKSI_NIK'], primarySaksi.nik);
        finalPayload.nik_saksi = finalPayload.NIK_SAKSI;
        finalPayload.SAKSI_NIK = finalPayload.NIK_SAKSI;
        finalPayload.saksi_nik = finalPayload.NIK_SAKSI;
        const saksi11FromPrimary = buildPerson11Tags(primarySaksi, 'SAKSI');
        Object.entries(saksi11FromPrimary).forEach(([sk, sv]) => {
          const editedVal = isPerson11SaksiEditor ? cleanInput[sk] ?? cleanInput[sk.toLowerCase()] : '';
          if (isPerson11SaksiEditor && !isPlaceholderVal(editedVal)) {
            const cleanEdited = String(editedVal).trim();
            finalPayload[sk] = cleanEdited;
            finalPayload[sk.toLowerCase()] = cleanEdited;
          } else if (sv && !isPlaceholderVal(sv)) {
            finalPayload[sk] = sv;
            finalPayload[sk.toLowerCase()] = sv;
          }
        });
      }
    }

    // Pada keluarga BA Hak (Tahap 8), slot *_SAKSI_1 & *_SAKSI_2 (serta permutasi SAKSI_1_* / SAKSI_2_*)
    // adalah 2 Saksi Pendamping BA (Personel Polri / Saksi Sipil), sehingga wajib dikunci ketat dari saksiBa1 & saksiBa2.
    if (tahap8CfgPayload.isTahap8Doc) {
      const assignCompanionWitness = (num, wObj) => {
        const setPair = (keyUpper, val) => {
          const strVal = String(val ?? '');
          finalPayload[keyUpper] = strVal;
          finalPayload[keyUpper.toLowerCase()] = strVal;
        };
        setPair(`NAMA_SAKSI_${num}`, wObj.nama);
        setPair(`SAKSI_${num}_NAMA`, wObj.nama);
        setPair(`SAKSI_NAMA_${num}`, wObj.nama);
        setPair(`NIK_SAKSI_${num}`, wObj.nik);
        setPair(`SAKSI_${num}_NIK`, wObj.nik);
        setPair(`TTL_SAKSI_${num}`, wObj.ttl);
        setPair(`SAKSI_${num}_TTL`, wObj.ttl);
        setPair(`PEKERJAAN_SAKSI_${num}`, wObj.pekerjaan);
        setPair(`SAKSI_${num}_PEKERJAAN`, wObj.pekerjaan);
        setPair(`KERJA_SAKSI_${num}`, wObj.pekerjaan);
        setPair(`SAKSI_${num}_KERJA`, wObj.pekerjaan);
        setPair(`KEWARGANEGARAAN_SAKSI_${num}`, wObj.kewarganegaraan);
        setPair(`SAKSI_${num}_KEWARGANEGARAAN`, wObj.kewarganegaraan);
        setPair(`AGAMA_SAKSI_${num}`, wObj.agama);
        setPair(`SAKSI_${num}_AGAMA`, wObj.agama);
        setPair(`ALAMAT_SAKSI_${num}`, wObj.alamat);
        setPair(`SAKSI_${num}_ALAMAT`, wObj.alamat);
        setPair(`JABATAN_SAKSI_${num}`, wObj.jabatan);
        setPair(`SAKSI_${num}_JABATAN`, wObj.jabatan);
      };
      assignCompanionWitness(1, saksiBa1);
      assignCompanionWitness(2, saksiBa2);
    }

    const targetTskListForSpgl = selectedSubjectsClean.length > 0
      ? selectedSubjectsClean
      : (effectiveSuspectsForFinalLoop.length > 0 ? effectiveSuspectsForFinalLoop : tersangkaList);
    if (targetTskListForSpgl.length > 0) {
      const primaryTskSpgl = normalizeSubjectRecord(enrichSubjectWithPool(targetTskListForSpgl[0], allKnownSubjectsPool), 0, 'Tersangka');
      if (primaryTskSpgl) {
        if (isSpglTskDoc || selectedSubjectsClean.length > 0) {
          const enrichedSourceForPrefix = finalEnrichedSuspectsLoop.length > 0 ? finalEnrichedSuspectsLoop : targetTskListForSpgl;
          populateSubjectPrefixVariables(finalPayload, 'TERSANGKA', enrichedSourceForPrefix, enrichedSourceForPrefix[0] || primaryTskSpgl);
          populateSubjectPrefixVariables(finalPayload, 'TSK', enrichedSourceForPrefix, enrichedSourceForPrefix[0] || primaryTskSpgl);
          // Anti-overwrite: pastikan array loop {#TERSANGKA} selalu mempertahankan hasil applyPerSuspectDocTags
          // (lengkap dengan NO_SP_TAP_TSK, TGL_SP_TAP_TSK, SPRIN_KAP, SPRIN_HAN, & seluruh alias S.Tap.Tsk)
          if (finalEnrichedSuspectsLoop.length > 0) {
            finalPayload.TERSANGKA = finalEnrichedSuspectsLoop;
            finalPayload.tersangka = finalEnrichedSuspectsLoop;
            finalPayload.TERSANGKA_LIST = finalEnrichedSuspectsLoop;
            finalPayload.tersangka_list = finalEnrichedSuspectsLoop;
            finalPayload.DAFTAR_TERSANGKA = finalEnrichedSuspectsLoop;
            finalPayload.daftar_tersangka = finalEnrichedSuspectsLoop;
          }
        }
        finalPayload.NAMA_TSK = primaryTskSpgl.nama || finalPayload.NAMA_TSK || '';
        finalPayload.nama_tsk = finalPayload.NAMA_TSK;
        finalPayload.NAMA_TERSANGKA = primaryTskSpgl.nama || finalPayload.NAMA_TERSANGKA || '';
        finalPayload.nama_tersangka = finalPayload.NAMA_TERSANGKA;
        finalPayload.KERJA_TSK = primaryTskSpgl.pekerjaan || finalPayload.KERJA_TSK || '';
        finalPayload.kerja_tsk = finalPayload.KERJA_TSK;
        finalPayload.PEKERJAAN_TSK = primaryTskSpgl.pekerjaan || finalPayload.PEKERJAAN_TSK || '';
        finalPayload.pekerjaan_tsk = finalPayload.PEKERJAAN_TSK;
        finalPayload.PEKERJAAN_TERSANGKA = primaryTskSpgl.pekerjaan || finalPayload.PEKERJAAN_TERSANGKA || '';
        finalPayload.pekerjaan_tersangka = finalPayload.PEKERJAAN_TERSANGKA;
        finalPayload.ALAMAT_TSK = primaryTskSpgl.alamat || finalPayload.ALAMAT_TSK || '';
        finalPayload.alamat_tsk = finalPayload.ALAMAT_TSK;
        finalPayload.ALAMAT_TERSANGKA = primaryTskSpgl.alamat || finalPayload.ALAMAT_TERSANGKA || '';
        finalPayload.alamat_tersangka = finalPayload.ALAMAT_TERSANGKA;
        if (isSpglTskDoc) {
          finalPayload.NAMA_DIPANGGIL = primaryTskSpgl.nama || '';
          finalPayload.nama_dipanggil = primaryTskSpgl.nama || '';
          finalPayload.PEKERJAAN = primaryTskSpgl.pekerjaan || finalPayload.PEKERJAAN || '';
          finalPayload.pekerjaan = finalPayload.PEKERJAAN;
          finalPayload.ALAMAT = primaryTskSpgl.alamat || finalPayload.ALAMAT || '';
          finalPayload.alamat = finalPayload.ALAMAT;
        }
      }
    }
    if (finalEffectiveNoHp) {
      finalPayload.NO_HP = finalEffectiveNoHp;
      finalPayload.no_hp = finalEffectiveNoHp;
    } else if (penanganNoHp) {
      finalPayload.NO_HP = penanganNoHp;
      finalPayload.no_hp = penanganNoHp;
    }
    if (!finalPayload.KERJA_TSK && finalPayload.PEKERJAAN) {
      finalPayload.KERJA_TSK = finalPayload.PEKERJAAN;
      finalPayload.kerja_tsk = finalPayload.PEKERJAAN;
    }
    if (!finalPayload.ALAMAT_TSK && finalPayload.ALAMAT) {
      finalPayload.ALAMAT_TSK = finalPayload.ALAMAT;
      finalPayload.alamat_tsk = finalPayload.ALAMAT;
    }

    // Default Tujuan & Alamat Surat Pemberitahuan Keluarga (10.3, 10.4, 13.1, 14.0, 14.1a, 14.3a, 14.5a)
    if (isFamilyNotificationTemplate(canonicalTplCode || tplCode, tplName)) {
      const targetNameForFamily = String(
        finalPayload.NAMA_TERSANGKA ||
        finalPayload.NAMA_TSK ||
        namaTersangka ||
        ''
      ).replace(/\s+dkk\.?$/i, '').trim();
      const targetAddrForFamily = String(
        finalPayload.ALAMAT_TERSANGKA ||
        finalPayload.ALAMAT_TSK ||
        finalPayload.ALAMAT ||
        alamat ||
        ''
      ).trim();
      const curTujuanFam = String(finalPayload.TUJUAN_SURAT || '').trim();
      if (!curTujuanFam || isPlaceholderVal(curTujuanFam) || /^KELUARGA TERSANGKA\s*\.+$/i.test(curTujuanFam)) {
        const autoTujuanFam = targetNameForFamily ? `KELUARGA TERSANGKA ${targetNameForFamily}` : 'KELUARGA TERSANGKA';
        finalPayload.TUJUAN_SURAT = autoTujuanFam;
        finalPayload.tujuan_surat = autoTujuanFam;
      }
      const curAlamatFam = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if ((!curAlamatFam || isPlaceholderVal(curAlamatFam) || /^tempat$/i.test(curAlamatFam)) && targetAddrForFamily) {
        finalPayload.ALAMAT_TUJUAN = targetAddrForFamily;
        finalPayload.alamat_tujuan = targetAddrForFamily;
      }
    }

    // Default Tujuan & Alamat Surat Permintaan Persetujuan / Izin Penggeledahan ke KPN (03 & 04)
    if (penggeledahanCfg.isKpnSurat) {
      const curTujuanKpn = String(finalPayload.TUJUAN_SURAT || '').trim();
      if (!curTujuanKpn || isPlaceholderVal(curTujuanKpn)) {
        finalPayload.TUJUAN_SURAT = 'KETUA PENGADILAN NEGERI KOLAKA';
        finalPayload.tujuan_surat = 'KETUA PENGADILAN NEGERI KOLAKA';
      }
      const curAlamatKpn = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if (!curAlamatKpn || isPlaceholderVal(curAlamatKpn) || /^tempat$/i.test(curAlamatKpn)) {
        finalPayload.ALAMAT_TUJUAN = 'Kolaka';
        finalPayload.alamat_tujuan = 'Kolaka';
      }
    }

    // Default Tujuan & Alamat Kelompok Tahap 6 (02, 03 RS; 08 Tsk; 09 & 10 Kajari)
    if (tahap6CfgPayload.isTahap6Doc) {
      const curTujuanT6 = String(finalPayload.TUJUAN_SURAT || '').trim();
      const curAlamatT6 = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if (tahap6CfgPayload.needsVisum) {
        if (!curTujuanT6 || isPlaceholderVal(curTujuanT6)) {
          const rsName = String(finalPayload.NAMA_RUMAH_SAKIT || '').trim();
          const defRsTujuan = rsName ? `DIREKTUR/KEPALA ${rsName.toUpperCase()}` : 'DIREKTUR/KEPALA RUMAH SAKIT ...';
          finalPayload.TUJUAN_SURAT = defRsTujuan;
          finalPayload.tujuan_surat = defRsTujuan;
        }
      } else if (tahap6CfgPayload.needsTapTskNotice === 'TSK') {
        const tskNameClean = String(finalPayload.NAMA_TERSANGKA || finalPayload.NAMA_TSK || namaTersangka || '').replace(/\s+dkk\.?$/i, '').trim();
        const tskAddrClean = String(finalPayload.ALAMAT_TERSANGKA || finalPayload.ALAMAT_TSK || finalPayload.ALAMAT || alamat || '').trim();
        if (!curTujuanT6 || isPlaceholderVal(curTujuanT6) || /^…+\.\s*\(SELAKU TERSANGKA\)$/i.test(curTujuanT6)) {
          const defTskTujuan = tskNameClean ? `${tskNameClean} Selaku Tersangka` : 'Selaku Tersangka';
          finalPayload.TUJUAN_SURAT = defTskTujuan;
          finalPayload.tujuan_surat = defTskTujuan;
        }
        if ((!curAlamatT6 || isPlaceholderVal(curAlamatT6) || /^tempat$/i.test(curAlamatT6)) && tskAddrClean) {
          finalPayload.ALAMAT_TUJUAN = tskAddrClean;
          finalPayload.alamat_tujuan = tskAddrClean;
        }
      } else if (tahap6CfgPayload.isKejaksaanSurat) {
        if (!curTujuanT6 || isPlaceholderVal(curTujuanT6)) {
          finalPayload.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
          finalPayload.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
        }
        if (!curAlamatT6 || isPlaceholderVal(curAlamatT6) || /^tempat$/i.test(curAlamatT6)) {
          finalPayload.ALAMAT_TUJUAN = 'Kolaka';
          finalPayload.alamat_tujuan = 'Kolaka';
        }
      }
    }

    if (rjSp3CfgPayload.isRjSp3Doc && rjSp3CfgPayload.isKejaksaanSurat) {
      const curTujuanRjKn = String(finalPayload.TUJUAN_SURAT || '').trim();
      if (!curTujuanRjKn || isPlaceholderVal(curTujuanRjKn)) {
        finalPayload.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
        finalPayload.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
      }
      const curAlamatRjKn = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if (!curAlamatRjKn || isPlaceholderVal(curAlamatRjKn) || /^tempat$/i.test(curAlamatRjKn)) {
        finalPayload.ALAMAT_TUJUAN = 'Kolaka';
        finalPayload.alamat_tujuan = 'Kolaka';
      }
    }

    // Default Tujuan Surat Permohonan Rawat Inap / Pengambilan Tahanan RS (14 & 17)
    if (pembantaranLanjutanCfgPayload.isHospitalSurat) {
      const curTujuanRs = String(finalPayload.TUJUAN_SURAT || '').trim();
      if (!curTujuanRs || /^(\.{2,}|\u2026+|-|null|undefined)$/i.test(curTujuanRs)) {
        finalPayload.TUJUAN_SURAT = 'DIREKTUR/KEPALA RUMAH SAKIT ...';
        finalPayload.tujuan_surat = 'DIREKTUR/KEPALA RUMAH SAKIT ...';
      }
      const curAlamatRs = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      const targetAddrRs = String(finalPayload.ALAMAT_RUMAH_SAKIT || '').trim();
      if ((!curAlamatRs || isPlaceholderVal(curAlamatRs) || /^tempat$/i.test(curAlamatRs)) && targetAddrRs) {
        finalPayload.ALAMAT_TUJUAN = targetAddrRs;
        finalPayload.alamat_tujuan = targetAddrRs;
      }
    }

    // Default Tujuan & Alamat Surat Pemberitahuan Penghentian Penyidikan ke PU / Kejaksaan (25 & 30)
    if (penghentianRjCfgPayload.isKejaksaanSurat) {
      const curTujuanPu = String(finalPayload.TUJUAN_SURAT || '').trim();
      if (!curTujuanPu || isPlaceholderVal(curTujuanPu)) {
        finalPayload.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
        finalPayload.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
      }
      const curAlamatPu = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if (!curAlamatPu || isPlaceholderVal(curAlamatPu) || /^tempat$/i.test(curAlamatPu)) {
        finalPayload.ALAMAT_TUJUAN = 'Kolaka';
        finalPayload.alamat_tujuan = 'Kolaka';
      }
    }

    // Default Tujuan & Alamat Kelompok Tahap 7 (02/03 SP2HP -> Pelapor; 05/09/11/15 Satker Lain)
    if (tahap7CfgPayload.isTahap7Doc) {
      const curTujuanT7 = String(finalPayload.TUJUAN_SURAT || '').trim();
      const curAlamatT7 = String(finalPayload.ALAMAT_TUJUAN || '').trim();
      if (tahap7CfgPayload.isPelaporSurat) {
        const pelNama = String(finalPayload.NAMA_PELAPOR || namaPelapor || activeCase?.nama_pelapor || activeCase?.pelapor_name || '').trim();
        const pelAlamat = String(finalPayload.ALAMAT_PELAPOR || activeCase?.pelapor_alamat || activeCase?.references?.pelapor_alamat || '').trim();
        if (!curTujuanT7 || isPlaceholderVal(curTujuanT7) || /\{NAMA_PELAPOR\}/i.test(curTujuanT7)) {
          const defPelTujuan = pelNama ? `${pelNama} (Pelapor)` : 'Pelapor';
          finalPayload.TUJUAN_SURAT = defPelTujuan;
          finalPayload.tujuan_surat = defPelTujuan;
        }
        if ((!curAlamatT7 || isPlaceholderVal(curAlamatT7) || /^tempat$/i.test(curAlamatT7)) && pelAlamat) {
          finalPayload.ALAMAT_TUJUAN = pelAlamat;
          finalPayload.alamat_tujuan = pelAlamat;
        }
      } else if (tahap7CfgPayload.isSatkerLainSurat) {
        if (!curTujuanT7 || isPlaceholderVal(curTujuanT7)) {
          finalPayload.TUJUAN_SURAT = 'PARA KAPOLDA / KAPOLRES JAJARAN';
          finalPayload.tujuan_surat = 'PARA KAPOLDA / KAPOLRES JAJARAN';
        }
        if (!curAlamatT7 || isPlaceholderVal(curAlamatT7)) {
          finalPayload.ALAMAT_TUJUAN = 'Tempat';
          finalPayload.alamat_tujuan = 'Tempat';
        }
      }
    }

    // Resolusi Per-Subjek Rujukan Surat Panggilan Ke-1 -> Surat Panggilan Ke-2 (Saksi & Tersangka)
    // Menimpa otomatis setiap nilai kosong/'' atau placeholder '......' di formValues
    const activeSaksiTargetForSpgl1 =
      (targetSaksiListForSpgl.length > 0 ? targetSaksiListForSpgl[0] : null) ||
      (finalPayload.NAMA_SAKSI ? { nama: finalPayload.NAMA_SAKSI } : null);
    const spglSaksi1Resolved = resolveFirstSummonsDocForSubject(archivedDocs, 'SAKSI', activeSaksiTargetForSpgl1, activeCase);
    const manualNoSpgilSaksi1 = pickNonEmpty(
      isValidOfficialDocNumber(cleanInput.NO_SPGIL_SAKSI_1) ? cleanInput.NO_SPGIL_SAKSI_1 : '',
      isValidOfficialDocNumber(cleanInput.NO_SPGL_SAKSI_1) ? cleanInput.NO_SPGL_SAKSI_1 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_SPGIL_SAKSI_1) ? cleanInput.NOMOR_SPGIL_SAKSI_1 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_PANGGILAN_SAKSI_1) ? cleanInput.NOMOR_PANGGILAN_SAKSI_1 : ''
    );
    const manualTglSpgilSaksi1Raw = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SPGIL_SAKSI_1) ? cleanInput.TGL_SPGIL_SAKSI_1 : '',
      !isPlaceholderVal(cleanInput.TGL_SPGL_SAKSI_1) ? cleanInput.TGL_SPGL_SAKSI_1 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SPGIL_SAKSI_1) ? cleanInput.TANGGAL_SPGIL_SAKSI_1 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_PANGGILAN_SAKSI_1) ? cleanInput.TANGGAL_PANGGILAN_SAKSI_1 : ''
    );
    const finalNoSpgilSaksi1 = spglSaksi1Resolved.docNo || manualNoSpgilSaksi1 || '';
    const finalRawTglSpgilSaksi1 = spglSaksi1Resolved.rawDocDate || manualTglSpgilSaksi1Raw || '';
    const finalFormattedTglSpgilSaksi1 = spglSaksi1Resolved.formattedDocDate || formatTanggalIndonesia(finalRawTglSpgilSaksi1) || '';
    if (finalNoSpgilSaksi1 || finalFormattedTglSpgilSaksi1) {
      assignFirstSummonsReferenceTags(
        finalPayload,
        'SAKSI',
        finalNoSpgilSaksi1,
        finalFormattedTglSpgilSaksi1,
        finalRawTglSpgilSaksi1,
        false
      );
    }

    const activeTskTargetForSpgl1 =
      (targetTskListForSpgl.length > 0 ? targetTskListForSpgl[0] : null) ||
      activeSuspect ||
      (finalPayload.NAMA_TERSANGKA || finalPayload.NAMA_TSK ? { nama: finalPayload.NAMA_TERSANGKA || finalPayload.NAMA_TSK } : null);
    const spglTsk1Resolved = resolveFirstSummonsDocForSubject(archivedDocs, 'TSK', activeTskTargetForSpgl1, activeCase);
    const manualNoSpgilTsk1 = pickNonEmpty(
      isValidOfficialDocNumber(cleanInput.NO_SPGIL_TSK_1) ? cleanInput.NO_SPGIL_TSK_1 : '',
      isValidOfficialDocNumber(cleanInput.NO_SPGL_TSK_1) ? cleanInput.NO_SPGL_TSK_1 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_SPGIL_TSK_1) ? cleanInput.NOMOR_SPGIL_TSK_1 : '',
      isValidOfficialDocNumber(cleanInput.NOMOR_PANGGILAN_TSK_1) ? cleanInput.NOMOR_PANGGILAN_TSK_1 : ''
    );
    const manualTglSpgilTsk1Raw = pickNonEmpty(
      !isPlaceholderVal(cleanInput.TGL_SPGIL_TSK_1) ? cleanInput.TGL_SPGIL_TSK_1 : '',
      !isPlaceholderVal(cleanInput.TGL_SPGL_TSK_1) ? cleanInput.TGL_SPGL_TSK_1 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_SPGIL_TSK_1) ? cleanInput.TANGGAL_SPGIL_TSK_1 : '',
      !isPlaceholderVal(cleanInput.TANGGAL_PANGGILAN_TSK_1) ? cleanInput.TANGGAL_PANGGILAN_TSK_1 : ''
    );
    const finalNoSpgilTsk1 = spglTsk1Resolved.docNo || manualNoSpgilTsk1 || '';
    const finalRawTglSpgilTsk1 = spglTsk1Resolved.rawDocDate || manualTglSpgilTsk1Raw || '';
    const finalFormattedTglSpgilTsk1 = spglTsk1Resolved.formattedDocDate || formatTanggalIndonesia(finalRawTglSpgilTsk1) || '';
    if (finalNoSpgilTsk1 || finalFormattedTglSpgilTsk1) {
      assignFirstSummonsReferenceTags(
        finalPayload,
        'TSK',
        finalNoSpgilTsk1,
        finalFormattedTglSpgilTsk1,
        finalRawTglSpgilTsk1,
        false
      );
    }

    // Resolusi Per-Subjek Rujukan Surat Panggilan Ke-2 (NO_SPGIL_SAKSI_2 / TGL_SPGIL_SAKSI_2 / NO_SPGIL_TSK_2 / TGL_SPGIL_TSK_2) untuk 005 & 006
    const spglSaksi2Resolved = resolveSecondSummonsDocForSubject(archivedDocs, 'SAKSI', activeSaksiTargetForSpgl1, activeCase);
    const finalNoSpgilSaksi2 = spglSaksi2Resolved.docNo || (isValidOfficialDocNumber(cleanInput.NO_SPGIL_SAKSI_2) ? cleanInput.NO_SPGIL_SAKSI_2 : '') || (isValidOfficialDocNumber(cleanInput.NO_SPGL_SAKSI_2) ? cleanInput.NO_SPGL_SAKSI_2 : '') || '';
    const finalRawTglSpgilSaksi2 = spglSaksi2Resolved.rawDocDate || (!isPlaceholderVal(cleanInput.TGL_SPGIL_SAKSI_2) ? cleanInput.TGL_SPGIL_SAKSI_2 : '') || (!isPlaceholderVal(cleanInput.TGL_SPGL_SAKSI_2) ? cleanInput.TGL_SPGL_SAKSI_2 : '') || '';
    const finalFmtTglSpgilSaksi2 = spglSaksi2Resolved.formattedDocDate || formatTanggalIndonesia(finalRawTglSpgilSaksi2) || '';
    if (finalNoSpgilSaksi2 || finalFmtTglSpgilSaksi2) {
      assignSecondSummonsReferenceTags(finalPayload, 'SAKSI', finalNoSpgilSaksi2, finalFmtTglSpgilSaksi2, finalRawTglSpgilSaksi2, false);
    }

    const spglTsk2Resolved = resolveSecondSummonsDocForSubject(archivedDocs, 'TSK', activeTskTargetForSpgl1, activeCase);
    const finalNoSpgilTsk2 = spglTsk2Resolved.docNo || (isValidOfficialDocNumber(cleanInput.NO_SPGIL_TSK_2) ? cleanInput.NO_SPGIL_TSK_2 : '') || (isValidOfficialDocNumber(cleanInput.NO_SPGL_TSK_2) ? cleanInput.NO_SPGL_TSK_2 : '') || '';
    const finalRawTglSpgilTsk2 = spglTsk2Resolved.rawDocDate || (!isPlaceholderVal(cleanInput.TGL_SPGIL_TSK_2) ? cleanInput.TGL_SPGIL_TSK_2 : '') || (!isPlaceholderVal(cleanInput.TGL_SPGL_TSK_2) ? cleanInput.TGL_SPGL_TSK_2 : '') || '';
    const finalFmtTglSpgilTsk2 = spglTsk2Resolved.formattedDocDate || formatTanggalIndonesia(finalRawTglSpgilTsk2) || '';
    if (finalNoSpgilTsk2 || finalFmtTglSpgilTsk2) {
      assignSecondSummonsReferenceTags(finalPayload, 'TSK', finalNoSpgilTsk2, finalFmtTglSpgilTsk2, finalRawTglSpgilTsk2, false);
    }

    // Pastikan NAMA_TERLAPOR selalu tersedia pada SPDP_KORWAS_PPNS_TANPA_TSK (123) tanpa menuntut tersangka
    if (tplCode === 'SPDP_KORWAS_PPNS_TANPA_TSK' || spdpVarianCfgPayload.isTanpaTersangka) {
      const resolvedTerlapor123 = pickNonEmpty(
        !isPlaceholderVal(cleanInput.NAMA_TERLAPOR) ? cleanInput.NAMA_TERLAPOR : '',
        !isPlaceholderVal(cleanInput.nama_terlapor) ? cleanInput.nama_terlapor : '',
        finalPayload.NAMA_TERLAPOR,
        terlaporList[0]?.nama,
        activeCase?.terlapor_name,
        activeCase?.terlapor
      );
      if (resolvedTerlapor123) {
        finalPayload.NAMA_TERLAPOR = resolvedTerlapor123;
        finalPayload.nama_terlapor = resolvedTerlapor123;
      }
    }

    // Alias tanggal milik dokumen/template yang sedang aktif (bukan arsip lama)
    if (canonicalTplCode && canonicalTplCode !== 'MINDIK') {
      const kLower = canonicalTplCode.toLowerCase();
      finalPayload[`TANGGAL_${canonicalTplCode}`] = tanggalSurat;
      finalPayload[`tanggal_${kLower}`] = tanggalSurat;
      finalPayload[`TGL_${canonicalTplCode}`] = tanggalSurat;
      finalPayload[`tgl_${kLower}`] = tanggalSurat;
      finalPayload[`${canonicalTplCode}_TANGGAL`] = tanggalSurat;
      finalPayload[`${kLower}_tanggal`] = tanggalSurat;
      finalPayload[`${canonicalTplCode}_TGL`] = tanggalSurat;
      finalPayload[`${kLower}_tgl`] = tanggalSurat;
      assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, [canonicalTplCode]);
    }
    const isInitialSpdpTpl =
      canonicalTplCode === 'SPDP_TSK' ||
      canonicalTplCode === 'SPDP_TERLAPOR' ||
      canonicalTplCode === 'SPDP_TANPA_TERSANGKA' ||
      canonicalTplCode === 'SPDP_LIDIK_ANON' ||
      canonicalTplCode === 'SPDP_ANONIM' ||
      canonicalTplCode === 'SPDP_KORPORASI' ||
      canonicalTplCode === 'SPDP';
    if (isInitialSpdpTpl) {
      [
        'TANGGAL_SPDP', 'tanggal_spdp',
        'TGL_SPDP', 'tgl_spdp',
        'SPDP_TANGGAL', 'spdp_tanggal',
        'SPDP_TGL', 'spdp_tgl'
      ].forEach((k) => {
        finalPayload[k] = tanggalSurat;
      });
      assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, ['SPDP', 'SPDP_TSK']);
    } else if (isSprinSidikDoc) {
      [
        'TANGGAL_SPRIN_SIDIK', 'tanggal_sprin_sidik',
        'TGL_SPRIN_SIDIK', 'tgl_sprin_sidik',
        'TANGGAL_SP_SIDIK', 'tanggal_sp_sidik',
        'TGL_SP_SIDIK', 'tgl_sp_sidik'
      ].forEach((k) => {
        finalPayload[k] = tanggalSurat;
      });
      assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, ['SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK']);
    } else if (isSprinGasSidikDoc) {
      [
        'TANGGAL_SPRIN_GAS_SIDIK', 'tanggal_sprin_gas_sidik',
        'TGL_SPRIN_GAS_SIDIK', 'tgl_sprin_gas_sidik',
        'TANGGAL_SPGAS_SIDIK', 'tanggal_spgas_sidik',
        'TGL_SPGAS_SIDIK', 'tgl_spgas_sidik',
        'TANGGAL_SP_GAS_SIDIK', 'tanggal_sp_gas_sidik',
        'TGL_SP_GAS_SIDIK', 'tgl_sp_gas_sidik'
      ].forEach((k) => {
        finalPayload[k] = tanggalSurat;
      });
      assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, ['SPGAS_SIDIK', 'SPRIN_GAS_SIDIK', 'SP_GAS_SIDIK', 'GAS_SIDIK']);
    } else if (isSpTap) {
      [
        'TANGGAL_TAP_TSK', 'tanggal_tap_tsk',
        'TGL_TAP_TSK', 'tgl_tap_tsk',
        'TANGGAL_SP_TAP_TSK', 'tanggal_sp_tap_tsk',
        'TGL_SP_TAP_TSK', 'tgl_sp_tap_tsk',
        'TANGGAL_SP_TAP', 'tanggal_sp_tap',
        'TGL_SP_TAP', 'tgl_sp_tap',
        'TANGGAL_PENETAPAN', 'tanggal_penetapan'
      ].forEach((k) => {
        finalPayload[k] = tanggalSurat;
      });
      assignDecomposedDateTags(finalPayload, effectiveTanggalSurat || tanggalSurat, ['TAP_TSK', 'SP_TAP_TSK', 'SP_TAP']);
    }

    // Jaga konsistensi penuh tag subjek terpilih / terlapor (11 field x 4 permutasi x slot 1..5, tag tunggal, & loop array)
    if (effectiveTargetTerlapor.length > 0 && (selectedSubjectsClean.length > 0 || isTerlaporDoc)) {
      const groupsToLock = isTerlaporDoc ? ['TERLAPOR', 'SUBJEK', 'TSK', 'TERSANGKA'] : ['TERLAPOR', 'SUBJEK'];
      populateSubjectPrefixVariables(finalPayload, 'TERLAPOR', effectiveTargetTerlapor, effectiveTargetTerlapor[0]);
      populateSubjectPrefixVariables(finalPayload, 'SUBJEK', effectiveTargetTerlapor, effectiveTargetTerlapor[0]);
      populateIndexedSubjectGroup(finalPayload, effectiveTargetTerlapor, groupsToLock, allKnownSubjectsPool);
      finalPayload.terlapor_list = finalPayload.TERLAPOR || [];
      finalPayload.subjek_list = finalPayload.SUBJEK || [];
      if (isTerlaporDoc) {
        applyPerSuspectDocTags(finalPayload, effectiveTargetTerlapor, archivedDocs);
        populateSubjectPrefixVariables(finalPayload, 'TERSANGKA', effectiveTargetTerlapor, effectiveTargetTerlapor[0]);
        const primaryTerlaporFinal = normalizeSubjectRecord(
          enrichSubjectWithPool(effectiveTargetTerlapor[0], allKnownSubjectsPool),
          0,
          'Terlapor'
        );
        if (primaryTerlaporFinal) {
          finalPayload.NAMA_TERSANGKA = primaryTerlaporFinal.nama || '';
          finalPayload.nama_tersangka = primaryTerlaporFinal.nama || '';
          finalPayload.NIK = primaryTerlaporFinal.nik || '';
          finalPayload.nik = primaryTerlaporFinal.nik || '';
          finalPayload.NO_IDENTITAS = primaryTerlaporFinal.nik || '';
          finalPayload.no_identitas = primaryTerlaporFinal.nik || '';
          finalPayload.NOMOR_IDENTITAS = primaryTerlaporFinal.nik || '';
          finalPayload.nomor_identitas = primaryTerlaporFinal.nik || '';
          finalPayload.KEWARGANEGARAAN = primaryTerlaporFinal.kewarganegaraan || 'Indonesia';
          finalPayload.kewarganegaraan = primaryTerlaporFinal.kewarganegaraan || 'Indonesia';
          finalPayload.JENIS_KELAMIN = primaryTerlaporFinal.jenis_kelamin || '';
          finalPayload.jenis_kelamin = primaryTerlaporFinal.jenis_kelamin || '';
          finalPayload.JK = primaryTerlaporFinal.jenis_kelamin || '';
          finalPayload.jk = primaryTerlaporFinal.jenis_kelamin || '';
          finalPayload.TEMPAT_LAHIR = primaryTerlaporFinal.tempat_lahir || '';
          finalPayload.tempat_lahir = primaryTerlaporFinal.tempat_lahir || '';
          finalPayload.TGL_LAHIR = primaryTerlaporFinal.tgl_lahir || '';
          finalPayload.tgl_lahir = primaryTerlaporFinal.tgl_lahir || '';
          finalPayload.TTL = primaryTerlaporFinal.ttl || '';
          finalPayload.ttl = primaryTerlaporFinal.ttl || '';
          finalPayload.TEMPAT_TANGGAL_LAHIR = primaryTerlaporFinal.ttl || '';
          finalPayload.tempat_tanggal_lahir = primaryTerlaporFinal.ttl || '';
          finalPayload.UMUR = primaryTerlaporFinal.umur || '';
          finalPayload.umur = primaryTerlaporFinal.umur || '';
          finalPayload.PEKERJAAN = primaryTerlaporFinal.pekerjaan || '';
          finalPayload.pekerjaan = primaryTerlaporFinal.pekerjaan || '';
          finalPayload.PENDIDIKAN = primaryTerlaporFinal.pendidikan || '';
          finalPayload.pendidikan = primaryTerlaporFinal.pendidikan || '';
          finalPayload.PENDIDIKAN_TERAKHIR = primaryTerlaporFinal.pendidikan || '';
          finalPayload.pendidikan_terakhir = primaryTerlaporFinal.pendidikan || '';
          finalPayload.AGAMA = primaryTerlaporFinal.agama || '';
          finalPayload.agama = primaryTerlaporFinal.agama || '';
          finalPayload.STATUS_KAWIN = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.status_kawin = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.STATUS_PERNIKAHAN = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.status_pernikahan = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.STATUS_NIKAH = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.status_nikah = primaryTerlaporFinal.status_pernikahan || '';
          finalPayload.ALAMAT = primaryTerlaporFinal.alamat || '';
          finalPayload.alamat = primaryTerlaporFinal.alamat || '';
          finalPayload.TEMPAT_TINGGAL = primaryTerlaporFinal.alamat || '';
          finalPayload.tempat_tinggal = primaryTerlaporFinal.alamat || '';
        }
      }
    }
    // ==============================================================
    // ATURAN KHUSUS AKHIRAN "Dkk" PADA PERIHAL SURAT PENGANTAR:
    // 1. Surat Pengantar BP Tahap I (PENGANTAR_BP_TAHAP1)
    // 2. Surat Pengantar BP Tahap I Kembali P-19 (PENGANTAR_BP_KEMBALI_P19)
    // 3. Surat Pengantar Pengiriman Tsk dan BB Tahap II (PENGANTAR_TAHAP2)
    // Di luar loop {#TERSANGKA}, {NAMA_TERSANGKA} / {TERSANGKA_NAMA} berisi "<Nama Tersangka 1> Dkk" bila jumlahTsk > 1.
    // Di dalam loop {#TERSANGKA}, item.NAMA_TERSANGKA dan item.NAMA tetap murni nama masing-masing tersangka tanpa "Dkk".
    // ==============================================================
    const tplTitleUpperForDkk = String(selectedTemplate?.title || selectedTemplate?.name || tplName || '').toUpperCase();
    const isBeritaAcaraTahap2ForDkk =
      canonicalTplCode === 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II' ||
      tplCode.includes('BERITA_ACARA') ||
      tplCode.startsWith('BA_') ||
      tplTitleUpperForDkk.includes('BERITA ACARA') ||
      /^BA\b/.test(tplTitleUpperForDkk);
    const isPengantarTahap2ForDkk =
      !isBeritaAcaraTahap2ForDkk && (
        canonicalTplCode === 'PENGANTAR_TAHAP2' ||
        tplCode.includes('TAHAP_2') ||
        tplCode.includes('TAHAP2') ||
        tplCode.includes('TSK_BB') ||
        tplCode.includes('TSK_DAN_BB') ||
        /\bTAHAP\s*(?:2|II)\b/.test(tplTitleUpperForDkk)
      );
    const isPengantarTahap1OrP19OrTahap2Doc =
      isPengantarTahap2ForDkk ||
      canonicalTplCode === 'PENGANTAR_BP_TAHAP1' ||
      canonicalTplCode === 'PENGANTAR_BP_KEMBALI_P19' ||
      tplCode.includes('PENGANTAR_TAHAP_1') ||
      tplCode.includes('PENGANTAR_TAHAP1') ||
      tplCode.includes('PENGANTAR_BP_TAHAP') ||
      tplCode.includes('PENGANTAR_P19') ||
      tplCode.includes('PENGANTAR_KEMBALI_P19') ||
      (tplTitleUpperForDkk.includes('PENGANTAR') && (
        /\bTAHAP\s*(?:1|I|2|II)\b/.test(tplTitleUpperForDkk) ||
        /\bP[-\s]?19\b/.test(tplTitleUpperForDkk)
      ));

    const jumlahTskFinal = finalEnrichedSuspectsLoop.length;
    const jumlahTerlaporFinal = Array.isArray(terlaporList) ? terlaporList.length : 0;
    finalPayload.IS_SINGLE_TSK = jumlahTskFinal === 1;
    finalPayload.is_single_tsk = jumlahTskFinal === 1;
    finalPayload.IS_MULTI_TSK = jumlahTskFinal > 1;
    finalPayload.is_multi_tsk = jumlahTskFinal > 1;
    finalPayload.IS_SINGLE_TERLAPOR = jumlahTerlaporFinal === 1;
    finalPayload.is_single_terlapor = jumlahTerlaporFinal === 1;
    finalPayload.IS_MULTI_TERLAPOR = jumlahTerlaporFinal > 1;
    finalPayload.is_multi_terlapor = jumlahTerlaporFinal > 1;
    const jumlahTskTerbilangStr = formatAngkaTerbilang(jumlahTskFinal || 1);
    const jumlahTerlaporTerbilangStr = formatAngkaTerbilang(jumlahTerlaporFinal || 1);
    finalPayload.JUMLAH_TERSANGKA_TERBILANG = jumlahTskTerbilangStr;
    finalPayload.jumlah_tersangka_terbilang = jumlahTskTerbilangStr;
    finalPayload.JUMLAH_TERLAPOR_TERBILANG = jumlahTerlaporTerbilangStr;
    finalPayload.jumlah_terlapor_terbilang = jumlahTerlaporTerbilangStr;

    const firstSuspectPureName = String(
      finalEnrichedSuspectsLoop[0]?.NAMA ||
      finalPayload.TSK_1_NAMA ||
      finalPayload.NAMA_TERSANGKA ||
      ''
    ).replace(/\s+dkk\.?$/i, '').trim();
    const namaTersangkaPerihal = (jumlahTskFinal > 1 && firstSuspectPureName)
      ? `${firstSuspectPureName} Dkk`
      : firstSuspectPureName;

    finalPayload.NAMA_TERSANGKA_DKK = namaTersangkaPerihal;
    finalPayload.nama_tersangka_dkk = namaTersangkaPerihal;
    finalPayload.NAMA_TERSANGKA_PERIHAL = namaTersangkaPerihal;
    finalPayload.nama_tersangka_perihal = namaTersangkaPerihal;

    if (isPengantarTahap1OrP19OrTahap2Doc && firstSuspectPureName) {
      finalPayload.NAMA_TERSANGKA = namaTersangkaPerihal;
      finalPayload.nama_tersangka = namaTersangkaPerihal;
      finalPayload.TERSANGKA_NAMA = namaTersangkaPerihal;
      finalPayload.tersangka_nama = namaTersangkaPerihal;
      finalPayload.NAMA_TSK = namaTersangkaPerihal;
      finalPayload.nama_tsk = namaTersangkaPerihal;

      ['PERIHAL', 'perihal', 'HAL', 'hal'].forEach((pKey) => {
        if (typeof finalPayload[pKey] === 'string' && finalPayload[pKey].trim() && jumlahTskFinal > 1) {
          const curPerihal = finalPayload[pKey];
          if (curPerihal.includes(firstSuspectPureName) && !/\bdkk\.?\b/i.test(curPerihal)) {
            finalPayload[pKey] = curPerihal.replace(firstSuspectPureName, namaTersangkaPerihal);
          }
        }
      });

      // Pastikan setiap elemen di dalam array loop {#TERSANGKA} tetap murni TANPA "Dkk"
      finalEnrichedSuspectsLoop.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const pureNm = String(item.NAMA || item.nama || '').replace(/\s+dkk\.?$/i, '').trim();
        item.nama = pureNm;
        item.NAMA = pureNm;
        item.nama_tersangka = pureNm;
        item.NAMA_TERSANGKA = pureNm;
        item.nama_tsk = pureNm;
        item.NAMA_TSK = pureNm;
      });
    }

    delete finalPayload.__SELECTED_SUBJECTS__;
    delete finalPayload.__selected_subjects__;

    // Bersihkan nilai null / undefined agar tidak merender teks 'null' atau 'undefined' di dokumen Word
    Object.keys(finalPayload).forEach((k) => {
      if (finalPayload[k] === null || finalPayload[k] === undefined || finalPayload[k] === 'null' || finalPayload[k] === 'undefined') {
        finalPayload[k] = '';
      }
    });

    // ==============================================================
    // SAPU JAGAT AKHIR: KUNCI MUTLAK TERBILANG_TAHUN_KAP & SELURUH TERBILANG_TAHUN_*
    // Memastikan nilai kosong "" dari formValues TIDAK PERNAH mengosongkan {TERBILANG_TAHUN_KAP}
    // maupun tag {TERBILANG_TAHUN_<SUFFIX>} lainnya.
    // ==============================================================
    const effectiveTahunKapFinal = String(finalPayload.TAHUN_KAP || finalPayload.tahun_kap || tahunKap || parsedActiveDate?.tahun || new Date().getFullYear()).trim();
    const computedTerbilangKapFinal = tahunKeTerbilang(Number(effectiveTahunKapFinal)) || terbilangTahunKap || tahunKeTerbilang(new Date().getFullYear());
    if (computedTerbilangKapFinal) {
      finalPayload.TERBILANG_TAHUN_KAP = computedTerbilangKapFinal;
      finalPayload.terbilang_tahun_kap = computedTerbilangKapFinal;
      finalPayload.TERBILANG_TAHUN_BA_KAP = computedTerbilangKapFinal;
      finalPayload.terbilang_tahun_ba_kap = computedTerbilangKapFinal;
      finalPayload.TAHUN_KAP_TERBILANG = computedTerbilangKapFinal;
      finalPayload.tahun_kap_terbilang = computedTerbilangKapFinal;
    }

    const effectiveTahunHanFinal = String(finalPayload.TAHUN_BA_HAN || finalPayload.TAHUN_HAN || finalPayload.tahun_han || tahunHan || parsedActiveDate?.tahun || new Date().getFullYear()).trim();
    const computedTerbilangHanFinal = tahunKeTerbilang(Number(effectiveTahunHanFinal)) || terbilangTahunHan || tahunKeTerbilang(new Date().getFullYear());
    if (computedTerbilangHanFinal) {
      finalPayload.TERBILANG_TAHUN_HAN = computedTerbilangHanFinal;
      finalPayload.terbilang_tahun_han = computedTerbilangHanFinal;
      finalPayload.TERBILANG_TAHUN_BA_HAN = computedTerbilangHanFinal;
      finalPayload.terbilang_tahun_ba_han = computedTerbilangHanFinal;
      finalPayload.TAHUN_HAN_TERBILANG = computedTerbilangHanFinal;
      finalPayload.tahun_han_terbilang = computedTerbilangHanFinal;
      finalPayload.TAHUN_BA_HAN_TERBILANG = computedTerbilangHanFinal;
      finalPayload.tahun_ba_han_terbilang = computedTerbilangHanFinal;
    }

    Object.keys(finalPayload).forEach((key) => {
      const upperKey = key.toUpperCase();
      if (upperKey === 'TAHUN' || upperKey.startsWith('TAHUN_') || upperKey.endsWith('_TAHUN')) {
        const yearVal = finalPayload[key];
        const yearMatch = String(yearVal || '').trim().match(/^(19\d{2}|20\d{2}|21\d{2})$/);
        if (yearMatch) {
          const terbilangStr = tahunKeTerbilang(Number(yearMatch[1]));
          if (terbilangStr) {
            const terbilangKey = upperKey === 'TAHUN' ? 'TERBILANG_TAHUN' : `TERBILANG_${upperKey}`;
            if (!finalPayload[terbilangKey] || String(finalPayload[terbilangKey]).trim() === '') {
              finalPayload[terbilangKey] = terbilangStr;
              finalPayload[terbilangKey.toLowerCase()] = terbilangStr;
            }
            if (upperKey.startsWith('TAHUN_')) {
              const altKey = `${upperKey}_TERBILANG`;
              if (!finalPayload[altKey] || String(finalPayload[altKey]).trim() === '') {
                finalPayload[altKey] = terbilangStr;
                finalPayload[altKey.toLowerCase()] = terbilangStr;
              }
            }
          }
        }
      }
    });

    const tujuanSuratTitleVal = toTitleCaseInstansi(finalPayload.TUJUAN_SURAT || finalPayload.tujuan_surat || '');
    finalPayload.TUJUAN_SURAT_TITLE = tujuanSuratTitleVal;
    finalPayload.tujuan_surat_title = tujuanSuratTitleVal;

    // Kunci nilai eksak modul Penyitaan S-17 (termasuk array BARANG_BUKTI_SITA / DAFTAR_BA_SITA & tanpa nomor S-17.1/S-17.2)
    if (penyitaanS17CfgPayload.isPenyitaanS17Doc) {
      Object.entries(penyitaanS17PayloadTags).forEach(([pk, pv]) => {
        if (pv !== undefined) {
          finalPayload[pk] = pv;
          finalPayload[pk.toLowerCase()] = pv;
        }
      });
      if (penyitaanS17CfgPayload.isNoNumber) {
        finalPayload.NOMOR_SURAT = '';
        finalPayload.nomor_surat = '';
        finalPayload.NO_SURAT = '';
        finalPayload.no_surat = '';
        finalPayload.DOC_NO = '';
        finalPayload.doc_no = '';
      }
    }

    return finalPayload;
  }

  /**
   * Backward-compatible adapter for existing calls to buildMindikVariables
   */
  export function buildMindikVariables(lpData = {}, formValues = {}, dynamicConfig = [], personnelList = [], options = {}) {
    const activeCase = { ...lpData };

    // Sync investigator fields 1-5 if not directly present on activeCase
    for (let i = 1; i <= 5; i++) {
      const keyNama = `penyidik_${i}_nama`;
      const keyPangkat = `penyidik_${i}_pangkat`;
      const keyNrp = `penyidik_${i}_nrp`;
      const keyJabatan = `penyidik_${i}_jabatan`;

      if (!activeCase[keyNama] && Array.isArray(lpData.investigators) && lpData.investigators[i - 1]) {
        const inv = lpData.investigators[i - 1];
        const found = (personnelList || []).find(p => p.id === inv.user_id || p.nrp === inv.nrp) || inv;
        activeCase[keyNama] = found.nama || inv.nama || '';
        activeCase[keyPangkat] = found.pangkat || inv.pangkat || '';
        activeCase[keyNrp] = found.nrp || inv.nrp || '';
        activeCase[keyJabatan] = found.jabatan || inv.jabatan || (i === 1 ? 'Kanit' : 'Penyidik Pembantu');
      }
    }

    // Sync Kasat Reskrim if not present
    if (!activeCase.kasat_nama) {
      const kasat = (personnelList || []).find(p => p.role === 'Kasat' || (p.jabatan || '').toUpperCase().includes('KASAT')) || (personnelList || [])[0];
      if (kasat) {
        activeCase.kasat_nama = kasat.nama || '';
        activeCase.kasat_pangkat = kasat.pangkat || '';
        activeCase.kasat_nrp = kasat.nrp || '';
      }
    }

    const activeSuspect = options.activeSuspect || lpData.activeSuspect || lpData.person || null;
    const suspectsList = options.suspectsList || lpData.suspectsList || (activeSuspect ? [activeSuspect] : []);
    const template = options.template || options.selectedTemplate || lpData.template || null;
    const activeVictim = options.activeVictim || options.selectedVictim || lpData.activeVictim || lpData.victims?.[0] || lpData.references?.victims?.[0] || null;
    const victimsList = options.victimsList || lpData.victimsList || lpData.victims || lpData.references?.victims || [];
    const docDate = options.docDate || '';
    const archivedDocs = Array.isArray(options.archivedDocs) ? options.archivedDocs : [];
    const selectedSubjects = Array.isArray(options.selectedSubjects) ? options.selectedSubjects : [];

    return buildMindikPayload({
      activeCase,
      activeSuspect,
      suspectsList,
      activeVictim,
      victimsList,
      formValues,
      template,
      docDate,
      archivedDocs,
      selectedSubjects,
      personnelList
    });
  }

  /**
   * Adapter fungsi kompatibilitas mundur
   */
  export function buildDocxDataMap({ caseData = {}, formValues = {}, personnelList = [], dynamicConfig = [] }) {
    return buildMindikVariables(caseData, formValues, dynamicConfig, personnelList);
  }

  /**
   * Replace placeholders like {nomor_lp}, {CASE_NO_LP}, {{pelapor_name}}, etc. in an HTML or text template string.
   * Strictly avoids rendering literal 'null' or 'undefined'.
   */
  export function replaceDynamicVariables(content = '', dataMap = {}) {
    if (!content || typeof content !== 'string') return '';

    return content.replace(/\{\{?\s*([a-zA-Z0-9_ -]+)\s*\}?\}/g, (match, rawKey) => {
      const key = rawKey.trim();
      if (!key) return '';

      // 1. Direct match
      if (dataMap[key] !== undefined && dataMap[key] !== null) {
        const val = String(dataMap[key]);
        return (val === 'null' || val === 'undefined') ? '' : val;
      }

      // 2. Uppercase match
      const upperKey = key.toUpperCase().replace(/\s+/g, '_');
      if (dataMap[upperKey] !== undefined && dataMap[upperKey] !== null) {
        const val = String(dataMap[upperKey]);
        return (val === 'null' || val === 'undefined') ? '' : val;
      }

      // 3. Lowercase match
      const lowerKey = key.toLowerCase().replace(/\s+/g, '_');
      if (dataMap[lowerKey] !== undefined && dataMap[lowerKey] !== null) {
        const val = String(dataMap[lowerKey]);
        return (val === 'null' || val === 'undefined') ? '' : val;
      }

      // 4. Case-insensitive key match in dataMap
      const foundKey = Object.keys(dataMap).find(k => k.toLowerCase() === lowerKey);
      if (foundKey && dataMap[foundKey] !== undefined && dataMap[foundKey] !== null) {
        const val = String(dataMap[foundKey]);
        return (val === 'null' || val === 'undefined') ? '' : val;
      }

      // Not found / empty -> return empty or strip, never 'null' or 'undefined'
      return '-';
    });
  }

  /**
   * Main function: Generate real .docx file from Supabase Storage template,
   * fill placeholders, and trigger browser download.
   */
  export async function generateAndDownloadDocx({
    template,
    caseData,
    activeCase,
    activeSuspect,
    suspectsList = [],
    activeVictim,
    victimsList = [],
    formValues = {},
    docDate = '',
    personnelList = [],
    archivedDocs = []
  }) {
    if (!template) {
      throw new Error('Template dokumen belum dipilih.');
    }
    const currentCase = activeCase || caseData;
    if (!currentCase) {
      throw new Error('Data berkas perkara belum dipilih.');
    }

    const docxRes = await generateDocxBlob({
      template,
      caseData: currentCase,
      activeCase: currentCase,
      activeSuspect,
      suspectsList,
      activeVictim,
      victimsList,
      formValues,
      docDate,
      personnelList,
      archivedDocs
    });

    if (!docxRes.hasPhysicalFile || !docxRes.blob) {
      throw new Error(docxRes.message || `Template '${template.title}' belum memiliki file .docx di Supabase Storage. Silakan upload file fisik di Template Studio.`);
    }

    // 7. Save file to client
    saveAs(docxRes.blob, docxRes.filename);

    return {
      success: true,
      filename: docxRes.filename,
      blob: docxRes.blob,
      dataMap: docxRes.dataMap
    };
  }

  /**
   * Generate processed .docx Blob directly from Supabase Storage with dynamic data injected.
   * Used by docx-preview to render the document in its native Word layout and for direct .docx download.
   */
  export async function generateDocxBlob({
    template,
    caseData,
    activeCase,
    activeSuspect,
    suspectsList = [],
    activeVictim,
    victimsList = [],
    formValues = {},
    docDate = '',
    personnelList = [],
    archivedDocs = []
  }) {
    if (!template) {
      throw new Error('Template dokumen belum dipilih.');
    }
    const currentCase = activeCase || caseData;
    if (!currentCase) {
      throw new Error('Data berkas perkara belum dipilih.');
    }

    // If no physical file on Supabase Storage
    if (!template.file_path) {
      return {
        hasPhysicalFile: false,
        blob: null,
        message: 'Template ini belum memiliki file master .docx di Supabase Storage.'
      };
    }

    // 1. Fetch .docx ArrayBuffer
    const arrayBuffer = await fetchDocxArrayBuffer(template.file_path);

    // 2. Load into PizZip & clean delimiters
    const zip = new PizZip(arrayBuffer);
    normalizeDocxXml(zip);

    // Normalisasi input tanggal surat aktif agar key lowercase/stale tidak pernah menimpa TANGGAL_SURAT / docDate
    const explicitActiveDocDate = String(
      docDate ||
      formValues?.TANGGAL_SURAT ||
      formValues?.DOC_DATE ||
      formValues?.TGL_SURAT ||
      formValues?.tanggal_surat ||
      formValues?.doc_date ||
      formValues?.tgl_surat ||
      ''
    ).trim();

    const normalizedFormValues = { ...(formValues || {}) };
    if (explicitActiveDocDate) {
      normalizedFormValues.TANGGAL_SURAT = explicitActiveDocDate;
      normalizedFormValues.tanggal_surat = explicitActiveDocDate;
      normalizedFormValues.DOC_DATE = explicitActiveDocDate;
      normalizedFormValues.doc_date = explicitActiveDocDate;
      normalizedFormValues.TGL_SURAT = explicitActiveDocDate;
      normalizedFormValues.tgl_surat = explicitActiveDocDate;
      delete normalizedFormValues.TANGGAL_SURAT_HEADER;
      delete normalizedFormValues.tanggal_surat_header;
      delete normalizedFormValues.TANGGAL_NASKAH;
      delete normalizedFormValues.tanggal_naskah;
      delete normalizedFormValues.TANGGAL_DOKUMEN;
      delete normalizedFormValues.tanggal_dokumen;
    }

    // 2b. Sinkronisasi rujukan dokumen induk dari arsip database
    await syncDataFromArchive(currentCase || caseData, suspectsList, normalizedFormValues);

    // 2c. Bangun konteks rantai universal dari arsip tanpa menimpa key generik surat aktif
    const rawTplCodeForBlob = String(template?.code || template?.template_code || '').toUpperCase().trim();
    const rawTplTitleForBlob = template?.title || template?.name || '';
    const tahap8CfgForBlob = getTahap8Config(rawTplCodeForBlob, rawTplTitleForBlob);
    const BA_HAK_COMPANION_WITNESS_KEY_RE = /^(?:(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN|NO_IDENTITAS|NOMOR_IDENTITAS|NO_KTP|NOMOR_KTP|IDENTITAS|TEMPAT_LAHIR|TANGGAL_LAHIR|TGL_LAHIR|TEMPAT_TANGGAL_LAHIR|TEMPAT_TGL_LAHIR|UMUR|USIA|JENIS_KELAMIN|JK|KELAMIN|WARGA_NEGARA|WN|PENDIDIKAN|PENDIDIKAN_TERAKHIR|STATUS_PERNIKAHAN|STATUS_KAWIN|STATUS_NIKAH|PERKAWINAN|TEMPAT_TINGGAL|KEDIAMAN|ALAMAT_TINGGAL|DOMISILI|NO_HP|KONTAK|ALIAS|NAMA_ALIAS|NAMA_LENGKAP)_SAKSI_[12]|SAKSI_[12]_(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN|NO_IDENTITAS|NOMOR_IDENTITAS|NO_KTP|NOMOR_KTP|IDENTITAS|TEMPAT_LAHIR|TANGGAL_LAHIR|TGL_LAHIR|TEMPAT_TANGGAL_LAHIR|TEMPAT_TGL_LAHIR|UMUR|USIA|JENIS_KELAMIN|JK|KELAMIN|WARGA_NEGARA|WN|PENDIDIKAN|PENDIDIKAN_TERAKHIR|STATUS_PERNIKAHAN|STATUS_KAWIN|STATUS_NIKAH|PERKAWINAN|TEMPAT_TINGGAL|KEDIAMAN|ALAMAT_TINGGAL|DOMISILI|NO_HP|KONTAK|ALIAS|NAMA_ALIAS|NAMA_LENGKAP)|SAKSI_(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN)_[12])$/i;

    const universalContext = await buildUniversalCaseContext(currentCase || caseData, {}, {
      archivedDocs: Array.isArray(archivedDocs) && archivedDocs.length > 0 ? archivedDocs : undefined,
      suspectsList,
      activeSuspect,
      activeVictim,
      victimsList,
      personnelList,
      templateCode: rawTplCodeForBlob,
      templateTitle: rawTplTitleForBlob
    });

    // 2d. Gabungkan universalContext dengan normalizedFormValues menggunakan mergeChainedWithForm
    //     agar buildMindikVariables menerima nilai rantai arsip + input aktif yang sedang diketik.
    //     Cegah kebocoran seluruh alias S.Tap.Tsk tingkat kasus dari universalContext ke template tersangka orang.
    const isCorpTplForBlob =
      rawTplCodeForBlob === 'SPDP_KORPORASI' ||
      rawTplCodeForBlob === 'SPDP_LANJUTAN_KORPORASI' ||
      rawTplCodeForBlob === 'SPDP_KORWAS_PPNS_TSK_KORPORASI';
    const sanitizedUniversalForMerge = { ...universalContext };
    if (!isCorpTplForBlob) {
      TAP_TSK_ROOT_ALIAS_KEYS.forEach((k) => { delete sanitizedUniversalForMerge[k]; });
    }
    if (tahap8CfgForBlob.isTahap8Doc) {
      Object.keys(sanitizedUniversalForMerge).forEach((uk) => {
        if (BA_HAK_COMPANION_WITNESS_KEY_RE.test(uk)) {
          delete sanitizedUniversalForMerge[uk];
        }
      });
    }
    const explicitSelectedSubjects = Array.isArray(normalizedFormValues.__SELECTED_SUBJECTS__)
      ? normalizedFormValues.__SELECTED_SUBJECTS__
      : [];
    const effectiveFormValues = mergeChainedWithForm(sanitizedUniversalForMerge, normalizedFormValues, { formatDatesForDocx: true });

    // 3. Build data map & gabungkan dengan universalContext (basePayload + universalContext + manual formValues)
    const baseDataMap = buildMindikVariables(currentCase, effectiveFormValues, template?.dynamic_fields, personnelList, {
      activeSuspect,
      suspectsList,
      activeVictim,
      victimsList,
      template,
      docDate: explicitActiveDocDate,
      archivedDocs: universalContext?._meta?.arsipDocs || [],
      selectedSubjects: explicitSelectedSubjects
    });
    const resolvedTerlaporList = baseDataMap.terlapor_list?.length
      ? baseDataMap.terlapor_list
      : (universalContext.TERLAPOR || []);
    const resolvedSubjekList = baseDataMap.subjek_list?.length
      ? baseDataMap.subjek_list
      : (universalContext.SUBJEK || []);
    const resolvedTersangkaList = baseDataMap.tersangka_list?.length
      ? baseDataMap.tersangka_list
      : (universalContext.TERSANGKA || []);

    const dataMap = mergeChainedWithForm(
      {
        ...sanitizedUniversalForMerge,
        ...baseDataMap,
        // Pastikan array rantai dinamis dan tag universal dari buildUniversalCaseContext selalu tersedia
        DAFTAR_DASAR_SURAT: universalContext.DAFTAR_DASAR_SURAT || [],
        daftar_dasar_surat: universalContext.daftar_dasar_surat || [],
        DAFTAR_BARANG_BUKTI: baseDataMap.DAFTAR_BARANG_BUKTI || universalContext.DAFTAR_BARANG_BUKTI || '',
        daftar_barang_bukti: baseDataMap.daftar_barang_bukti || universalContext.daftar_barang_bukti || '',
        BARANG_BUKTI: universalContext.BARANG_BUKTI || [],
        barang_bukti: universalContext.barang_bukti || [],
        PENYIDIK: baseDataMap.TIM_PENYIDIK?.length ? baseDataMap.TIM_PENYIDIK : (universalContext.PENYIDIK || []),
        penyidik: baseDataMap.tim_penyidik?.length ? baseDataMap.tim_penyidik : (universalContext.penyidik || []),
        SAKSI: universalContext.SAKSI || [],
        saksi: universalContext.saksi || [],
        TERLAPOR: resolvedTerlaporList,
        terlapor: resolvedTerlaporList,
        TERLAPOR_LIST: resolvedTerlaporList,
        terlapor_list: resolvedTerlaporList,
        SUBJEK: resolvedSubjekList,
        subjek: resolvedSubjekList,
        SUBJEK_LIST: resolvedSubjekList,
        subjek_list: resolvedSubjekList,
        TERSANGKA: resolvedTersangkaList,
        tersangka: resolvedTersangkaList,
        TERSANGKA_LIST: resolvedTersangkaList,
        tersangka_list: resolvedTersangkaList,
        PELAPOR: universalContext.PELAPOR || baseDataMap.korban_list || [],
        pelapor: universalContext.pelapor || baseDataMap.korban_list || [],
      },
      normalizedFormValues,
      { formatDatesForDocx: true }
    );
    // Salin seluruh kunci dinamis NOMOR_<KODE>, NO_<KODE>, TANGGAL_<KODE>, TGL_<KODE>, DASAR_<KODE>, BIODATA_*_LENGKAP, SAKSI_*, SUBJEK_*
    // tanpa menyentuh key generik surat aktif maupun alias nomor/tanggal milik template yang sedang di-generate
    const ACTIVE_SURAT_PROTECTED_KEYS = new Set([
      'NOMOR_SURAT', 'nomor_surat',
      'NO_SURAT', 'no_surat',
      'DOC_NO', 'doc_no',
      'NOMOR_SURAT_HEADER', 'nomor_surat_header',
      'TANGGAL_SURAT', 'tanggal_surat',
      'TGL_SURAT', 'tgl_surat',
      'DOC_DATE', 'doc_date',
      'TANGGAL_SURAT_HEADER', 'tanggal_surat_header',
      'TANGGAL_NASKAH', 'tanggal_naskah',
      'TANGGAL_DOKUMEN', 'tanggal_dokumen',
      'HARI_SURAT', 'hari_surat',
      'BULAN_SURAT', 'bulan_surat',
      'BULAN_SURAT_UPPER', 'bulan_surat_upper',
      'TAHUN_SURAT', 'tahun_surat',
      'TGL_ANGKA_SURAT', 'tgl_angka_surat',
      'TANGGAL_ANGKA_SURAT', 'tanggal_angka_surat',
      'TANGGAL_SURAT_HARI', 'tanggal_surat_hari',
      'TGL_SURAT_HARI', 'tgl_surat_hari',
      'TANGGAL_SURAT_BULAN', 'tanggal_surat_bulan',
      'TANGGAL_SURAT_BULAN_UPPER', 'tanggal_surat_bulan_upper',
      'TGL_SURAT_BULAN', 'tgl_surat_bulan',
      'TANGGAL_SURAT_TAHUN', 'tanggal_surat_tahun',
      'TGL_SURAT_TAHUN', 'tgl_surat_tahun',
      'TERBILANG_TAHUN_SURAT', 'terbilang_tahun_surat',
      'TANGGAL_TERURAI_SURAT', 'tanggal_terurai_surat',
      'HARI_DOC', 'hari_doc',
      'TGL_ANGKA_DOC', 'tgl_angka_doc',
      'TANGGAL_ANGKA_DOC', 'tanggal_angka_doc',
      'TANGGAL_DOC_HARI', 'tanggal_doc_hari',
      'TGL_DOC_HARI', 'tgl_doc_hari',
      'BULAN_DOC', 'bulan_doc',
      'BULAN_DOC_UPPER', 'bulan_doc_upper',
      'TANGGAL_DOC_BULAN', 'tanggal_doc_bulan',
      'TANGGAL_DOC_BULAN_UPPER', 'tanggal_doc_bulan_upper',
      'TGL_DOC_BULAN', 'tgl_doc_bulan',
      'TAHUN_DOC', 'tahun_doc',
      'TANGGAL_DOC_TAHUN', 'tanggal_doc_tahun',
      'TGL_DOC_TAHUN', 'tgl_doc_tahun',
      'TERBILANG_TAHUN_DOC', 'terbilang_tahun_doc',
      'TANGGAL_TERURAI_DOC', 'tanggal_terurai_doc',
      'MASA_BERLAKU', 'masa_berlaku',
      'MASA_BERLAKU_SURAT', 'masa_berlaku_surat',
      'MASA_BERLAKU_SPRIN', 'masa_berlaku_sprin',
      'MASA_BERLAKU_SIDIK', 'masa_berlaku_sidik',
      'MASA_BERLAKU_SITA', 'masa_berlaku_sita',
      'MASA_BERLAKU_KAP', 'masa_berlaku_kap',
      'SPRIN_MASA_BERLAKU', 'sprin_masa_berlaku',
      'SPRIN_MASA_BERLAKU_KAP', 'sprin_masa_berlaku_kap',
      'TANGGAL_BERLAKU', 'tanggal_berlaku',
      'TGL_BERLAKU', 'tgl_berlaku',
      'TANGGAL_MASA_BERLAKU', 'tanggal_masa_berlaku',
      'TGL_MASA_BERLAKU', 'tgl_masa_berlaku',
      'BERLAKU_SAMPAI', 'berlaku_sampai',
      'BERLAKU_SD', 'berlaku_sd',
      'DOC_VALIDITY', 'doc_validity'
    ]);
    Object.keys(sanitizedUniversalForMerge).forEach((uKey) => {
      if (ACTIVE_SURAT_PROTECTED_KEYS.has(uKey)) return;
      if (tahap8CfgForBlob.isTahap8Doc && BA_HAK_COMPANION_WITNESS_KEY_RE.test(uKey)) return;
      if (
        /^(TERLAPOR|SUBJEK|TSK|TERSANGKA)_?\d+_|_(TERLAPOR|SUBJEK|TSK|TERSANGKA)_?\d+$/i.test(uKey) &&
        (explicitSelectedSubjects.length > 0 || Object.prototype.hasOwnProperty.call(baseDataMap, uKey))
      ) {
        return;
      }
      if (dataMap[uKey] === undefined || dataMap[uKey] === '' || dataMap[uKey] === '-') {
        dataMap[uKey] = sanitizedUniversalForMerge[uKey];
      }
    });
    delete dataMap.__SELECTED_SUBJECTS__;
    delete dataMap.__selected_subjects__;

    // Kunci akhir tanggal surat aktif, masa berlaku, & atasan penandatangan agar selalu sama persis dengan baseDataMap
    const ACTIVE_DATE_KEYS_FROM_BASE = [
      'NOMOR_SURAT', 'nomor_surat',
      'NO_SURAT', 'no_surat',
      'DOC_NO', 'doc_no',
      'NOMOR_SURAT_HEADER', 'nomor_surat_header',
      'TUJUAN_SURAT', 'tujuan_surat',
      'TUJUAN_SURAT_TITLE', 'tujuan_surat_title',
      'ALAMAT_TUJUAN', 'alamat_tujuan',
      'NO_SPRIN_KAP', 'no_sprin_kap',
      'TGL_SPRIN_KAP', 'tgl_sprin_kap',
      'TANGGAL_SPRIN_KAP', 'tanggal_sprin_kap',
      'NO_SPRIN_LEPAS_KAP', 'no_sprin_lepas_kap',
      'NOMOR_SPRIN_LEPAS_KAP', 'nomor_sprin_lepas_kap',
      'TGL_SPRIN_LEPAS_KAP', 'tgl_sprin_lepas_kap',
      'TANGGAL_SPRIN_LEPAS_KAP', 'tanggal_sprin_lepas_kap',
      'HARI_LEPAS_KAP', 'hari_lepas_kap',
      'TANGGAL_LEPAS_KAP', 'tanggal_lepas_kap',
      'TGL_LEPAS_KAP', 'tgl_lepas_kap',
      'BULAN_LEPAS_KAP', 'bulan_lepas_kap',
      'TAHUN_LEPAS_KAP', 'tahun_lepas_kap',
      'TERBILANG_TAHUN_LEPAS_KAP', 'terbilang_tahun_lepas_kap',
      'JAM_LEPAS_KAP', 'jam_lepas_kap',
      'NAMA_SAKSI_1', 'nama_saksi_1',
      'TTL_SAKSI_1', 'ttl_saksi_1',
      'PEKERJAAN_SAKSI_1', 'pekerjaan_saksi_1',
      'KERJA_SAKSI_1', 'kerja_saksi_1',
      'KEWARGANEGARAAN_SAKSI_1', 'kewarganegaraan_saksi_1',
      'AGAMA_SAKSI_1', 'agama_saksi_1',
      'ALAMAT_SAKSI_1', 'alamat_saksi_1',
      'NAMA_SAKSI_2', 'nama_saksi_2',
      'TTL_SAKSI_2', 'ttl_saksi_2',
      'PEKERJAAN_SAKSI_2', 'pekerjaan_saksi_2',
      'KERJA_SAKSI_2', 'kerja_saksi_2',
      'KEWARGANEGARAAN_SAKSI_2', 'kewarganegaraan_saksi_2',
      'AGAMA_SAKSI_2', 'agama_saksi_2',
      'ALAMAT_SAKSI_2', 'alamat_saksi_2',
      'JABATAN_SAKSI_1', 'jabatan_saksi_1',
      'JABATAN_SAKSI_2', 'jabatan_saksi_2',
      'HARI_GELEDAH', 'hari_geledah',
      'TANGGAL_GELEDAH', 'tanggal_geledah',
      'BULAN_GELEDAH', 'bulan_geledah',
      'TAHUN_GELEDAH', 'tahun_geledah',
      'TERBILANG_TAHUN_GELEDAH', 'terbilang_tahun_geledah',
      'JAM_GELEDAH', 'jam_geledah',
      'LOKASI_GELEDAH', 'lokasi_geledah',
      'URAIAN_HASIL_GELEDAH', 'uraian_hasil_geledah',
      'NO_SPRIN_GELEDAH', 'no_sprin_geledah',
      'TGL_SPRIN_GELEDAH', 'tgl_sprin_geledah',
      'TGL_BA_GELEDAH', 'tgl_ba_geledah',
      'NO_SURAT_IZIN_GELEDAH', 'no_surat_izin_geledah',
      'TGL_SURAT_IZIN_GELEDAH', 'tgl_surat_izin_geledah',
      'NO_TAP_IZIN_GELEDAH', 'no_tap_izin_geledah',
      'TGL_TAP_IZIN_GELEDAH', 'tgl_tap_izin_geledah',
      'NAMA_PENGHUNI_GELEDAH', 'nama_penghuni_geledah',
      'NIK_PENGHUNI_GELEDAH', 'nik_penghuni_geledah',
      'TTL_PENGHUNI_GELEDAH', 'ttl_penghuni_geledah',
      'PEKERJAAN_PENGHUNI_GELEDAH', 'pekerjaan_penghuni_geledah',
      'KEWARGANEGARAAN_PENGHUNI_GELEDAH', 'kewarganegaraan_penghuni_geledah',
      'AGAMA_PENGHUNI_GELEDAH', 'agama_penghuni_geledah',
      'ALAMAT_PENGHUNI_GELEDAH', 'alamat_penghuni_geledah',
      ...PENANGGUHAN_ALIH_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...PEMBANTARAN_LANJUTAN_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...PENGHENTIAN_RJ_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...TAHAP_6_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...TAHAP_7_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...TAHAP_8_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      'NO_TAP_CABUT_HENTI_SIDIK', 'no_tap_cabut_henti_sidik',
      'TGL_TAP_CABUT_HENTI_SIDIK', 'tgl_tap_cabut_henti_sidik',
      'TANGGAL_TAP_CABUT_HENTI_SIDIK', 'tanggal_tap_cabut_henti_sidik',
      'NO_PUTUSAN_PRAPID', 'no_putusan_prapid',
      'TGL_PUTUSAN_PRAPID', 'tgl_putusan_prapid',
      'TANGGAL_PUTUSAN_PRAPID', 'tanggal_putusan_prapid',
      'HARI_HAN_PU', 'hari_han_pu',
      'TANGGAL_HAN_PU', 'tanggal_han_pu',
      'BULAN_HAN_PU', 'bulan_han_pu',
      'TAHUN_HAN_PU', 'tahun_han_pu',
      'TERBILANG_TAHUN_HAN_PU', 'terbilang_tahun_han_pu',
      'JAM_HAN_PU', 'jam_han_pu',
      'TEMPAT_HAN_PU', 'tempat_han_pu',
      'HARI_HAN_PN1', 'hari_han_pn1',
      'TANGGAL_HAN_PN1', 'tanggal_han_pn1',
      'BULAN_HAN_PN1', 'bulan_han_pn1',
      'TAHUN_HAN_PN1', 'tahun_han_pn1',
      'TERBILANG_TAHUN_HAN_PN1', 'terbilang_tahun_han_pn1',
      'JAM_HAN_PN1', 'jam_han_pn1',
      'TEMPAT_HAN_PN1', 'tempat_han_pn1',
      'HARI_HAN_PN2', 'hari_han_pn2',
      'TANGGAL_HAN_PN2', 'tanggal_han_pn2',
      'BULAN_HAN_PN2', 'bulan_han_pn2',
      'TAHUN_HAN_PN2', 'tahun_han_pn2',
      'TERBILANG_TAHUN_HAN_PN2', 'terbilang_tahun_han_pn2',
      'JAM_HAN_PN2', 'jam_han_pn2',
      'TEMPAT_HAN_PN2', 'tempat_han_pn2',
      'TEMPAT_AKHIR_HAN', 'tempat_akhir_han',
      'PANJANG_HAN_KN', 'panjang_han_kn',
      'NO_PANJANG_HAN_KN', 'no_panjang_han_kn',
      'TGL_PANJANG_HAN_KN', 'tgl_panjang_han_kn',
      'TANGGAL_PANJANG_HAN_KN', 'tanggal_panjang_han_kn',
      'NO_SPRIN_HAN_KN', 'no_sprin_han_kn',
      'TGL_SPRIN_HAN_KN', 'tgl_sprin_han_kn',
      'TAP_HAN_PN_1', 'tap_han_pn_1',
      'NO_TAP_HAN_PN_1', 'no_tap_han_pn_1',
      'TGL_TAP_HAN_PN_1', 'tgl_tap_han_pn_1',
      'TANGGAL_TAP_HAN_PN_1', 'tanggal_tap_han_pn_1',
      'NO_SPRIN_HAN_PN_1', 'no_sprin_han_pn_1',
      'TGL_SPRIN_HAN_PN_1', 'tgl_sprin_han_pn_1',
      'TAP_HAN_PN_2', 'tap_han_pn_2',
      'NO_TAP_HAN_PN_2', 'no_tap_han_pn_2',
      'TGL_TAP_HAN_PN_2', 'tgl_tap_han_pn_2',
      'TANGGAL_TAP_HAN_PN_2', 'tanggal_tap_han_pn_2',
      'NO_SPRIN_HAN_PN_2', 'no_sprin_han_pn_2',
      'NO_SPRIN_HAN_PN2', 'no_sprin_han_pn2',
      'TGL_SPRIN_HAN_PN_2', 'tgl_sprin_han_pn_2',
      'TGL_SPRIN_HAN_PN2', 'tgl_sprin_han_pn2',
      'NOMOR_PENGANTAR_TAHAP_1', 'nomor_pengantar_tahap_1',
      'NO_PENGANTAR_TAHAP_1', 'no_pengantar_tahap_1',
      'TANGGAL_PENGANTAR_TAHAP_1', 'tanggal_pengantar_tahap_1',
      'TGL_PENGANTAR_TAHAP_1', 'tgl_pengantar_tahap_1',
      'NOMOR_PENGANTAR_KEMBALI_P19', 'nomor_pengantar_kembali_p19',
      'NO_PENGANTAR_KEMBALI_P19', 'no_pengantar_kembali_p19',
      'TANGGAL_PENGANTAR_KEMBALI_P19', 'tanggal_pengantar_kembali_p19',
      'TGL_PENGANTAR_KEMBALI_P19', 'tgl_pengantar_kembali_p19',
      'SURAT_P19', 'surat_p19',
      'NO_SURAT_P19', 'no_surat_p19',
      'NOMOR_SURAT_P19', 'nomor_surat_p19',
      'NO_P19_KN', 'no_p19_kn',
      'NO_P21_KN', 'no_p21_kn',
      'SURAT_P21', 'surat_p21',
      'TGL_P21_KN', 'tgl_p21_kn',
      'TANGGAL_SURAT', 'tanggal_surat',
      'TGL_SURAT', 'tgl_surat',
      'DOC_DATE', 'doc_date',
      'TANGGAL_NASKAH', 'tanggal_naskah',
      'TANGGAL_DOKUMEN', 'tanggal_dokumen',
      'TANGGAL_SURAT_HEADER', 'tanggal_surat_header',
      'HARI_SURAT', 'hari_surat',
      'BULAN_SURAT', 'bulan_surat',
      'BULAN_SURAT_UPPER', 'bulan_surat_upper',
      'TAHUN_SURAT', 'tahun_surat',
      'TGL_ANGKA_SURAT', 'tgl_angka_surat',
      'TANGGAL_ANGKA_SURAT', 'tanggal_angka_surat',
      'TANGGAL_SURAT_HARI', 'tanggal_surat_hari',
      'TGL_SURAT_HARI', 'tgl_surat_hari',
      'TANGGAL_SURAT_BULAN', 'tanggal_surat_bulan',
      'TANGGAL_SURAT_BULAN_UPPER', 'tanggal_surat_bulan_upper',
      'TGL_SURAT_BULAN', 'tgl_surat_bulan',
      'TANGGAL_SURAT_TAHUN', 'tanggal_surat_tahun',
      'TGL_SURAT_TAHUN', 'tgl_surat_tahun',
      'TERBILANG_TAHUN_SURAT', 'terbilang_tahun_surat',
      'TANGGAL_TERURAI_SURAT', 'tanggal_terurai_surat',
      'HARI_DOC', 'hari_doc',
      'TGL_ANGKA_DOC', 'tgl_angka_doc',
      'TANGGAL_ANGKA_DOC', 'tanggal_angka_doc',
      'TANGGAL_DOC_HARI', 'tanggal_doc_hari',
      'TGL_DOC_HARI', 'tgl_doc_hari',
      'BULAN_DOC', 'bulan_doc',
      'BULAN_DOC_UPPER', 'bulan_doc_upper',
      'TANGGAL_DOC_BULAN', 'tanggal_doc_bulan',
      'TANGGAL_DOC_BULAN_UPPER', 'tanggal_doc_bulan_upper',
      'TGL_DOC_BULAN', 'tgl_doc_bulan',
      'TAHUN_DOC', 'tahun_doc',
      'TANGGAL_DOC_TAHUN', 'tanggal_doc_tahun',
      'TGL_DOC_TAHUN', 'tgl_doc_tahun',
      'TERBILANG_TAHUN_DOC', 'terbilang_tahun_doc',
      'TANGGAL_TERURAI_DOC', 'tanggal_terurai_doc',
      'HARI_KAP', 'hari_kap',
      'TANGGAL_KAP', 'tanggal_kap',
      'TGL_KAP', 'tgl_kap',
      'BULAN_KAP', 'bulan_kap',
      'TAHUN_KAP', 'tahun_kap',
      'TERBILANG_TAHUN_KAP', 'terbilang_tahun_kap',
      'TERBILANG_TAHUN_BA_KAP', 'terbilang_tahun_ba_kap',
      'TAHUN_KAP_TERBILANG', 'tahun_kap_terbilang',
      'JAM_KAP', 'jam_kap',
      'WAKTU_KAP', 'waktu_kap',
      'TEMPAT_KAP', 'tempat_kap',
      'MASA_BERLAKU', 'masa_berlaku',
      'MASA_BERLAKU_SURAT', 'masa_berlaku_surat',
      'MASA_BERLAKU_SPRIN', 'masa_berlaku_sprin',
      'MASA_BERLAKU_SIDIK', 'masa_berlaku_sidik',
      'MASA_BERLAKU_SITA', 'masa_berlaku_sita',
      'MASA_BERLAKU_KAP', 'masa_berlaku_kap',
      'SPRIN_MASA_BERLAKU', 'sprin_masa_berlaku',
      'SPRIN_MASA_BERLAKU_KAP', 'sprin_masa_berlaku_kap',
      'TANGGAL_BERLAKU', 'tanggal_berlaku',
      'TGL_BERLAKU', 'tgl_berlaku',
      'TANGGAL_MASA_BERLAKU', 'tanggal_masa_berlaku',
      'TGL_MASA_BERLAKU', 'tgl_masa_berlaku',
      'BERLAKU_SAMPAI', 'berlaku_sampai',
      'BERLAKU_SD', 'berlaku_sd',
      'DOC_VALIDITY', 'doc_validity',
      'ATASAN_NAMA', 'atasan_nama',
      'ATASAN_NRP', 'atasan_nrp',
      'ATASAN_JABATAN', 'atasan_jabatan',
      'KASAT_NAMA', 'kasat_nama',
      'KASAT_NRP', 'kasat_nrp',
      'KASAT_PANGKAT_NRP', 'kasat_pangkat_nrp',
      'PEMBERI_PERINTAH_NAMA', 'pemberi_perintah_nama',
      'PEMBERI_PERINTAH_PANGKAT', 'pemberi_perintah_pangkat',
      'PEMBERI_PERINTAH_NRP', 'pemberi_perintah_nrp',
      'PEMBERI_PERINTAH_PANGKAT_NRP', 'pemberi_perintah_pangkat_nrp',
      'STATUS_KAWIN', 'status_kawin',
      'STATUS_NIKAH', 'status_nikah',
      'STATUS_PERNIKAHAN', 'status_pernikahan',
      'STATUS_KAWIN_TERSANGKA', 'status_kawin_tersangka',
      'STATUS_NIKAH_TERSANGKA', 'status_nikah_tersangka',
      'STATUS_PERNIKAHAN_TERSANGKA', 'status_pernikahan_tersangka',
      'MULAI_DITAHAN', 'mulai_ditahan',
      'TANGGAL_MULAI_DITAHAN', 'tanggal_mulai_ditahan',
      'TANGGAL_MULAI_HAN', 'tanggal_mulai_han',
      'TGL_MULAI_HAN', 'tgl_mulai_han',
      'SPRIN_MULAI_DITAHAN', 'sprin_mulai_ditahan',
      'MULAI_PERPANJANGAN', 'mulai_perpanjangan',
      'AKHIR_DITAHAN', 'akhir_ditahan',
      'TANGGAL_AKHIR_DITAHAN', 'tanggal_akhir_ditahan',
      'TANGGAL_AKHIR_HAN', 'tanggal_akhir_han',
      'TGL_AKHIR_HAN', 'tgl_akhir_han',
      'SPRIN_AKHIR_DITAHAN', 'sprin_akhir_ditahan',
      'AKHIR_PERPANJANGAN', 'akhir_perpanjangan',
      'LAMA_PENAHANAN', 'lama_penahanan',
      'MASA_PENAHANAN', 'masa_penahanan',
      'TGL_AKHIR_HAN_PENYIDIK', 'tgl_akhir_han_penyidik',
      'TGL_MULAI_JANG_HAN_PU', 'tgl_mulai_jang_han_pu',
      'TGL_AKHIR_HAN_PU', 'tgl_akhir_han_pu',
      'TGL_MULAI_JANG_HAN_PN1', 'tgl_mulai_jang_han_pn1',
      'TGL_AKHIR_HAN_PN1', 'tgl_akhir_han_pn1',
      'TGL_MULAI_JANG_HAN_PN2', 'tgl_mulai_jang_han_pn2',
      'TGL_AKHIR_HAN_PN2', 'tgl_akhir_han_pn2',
      'TEMPAT_HAN', 'tempat_han',
      'TEMPAT_PENAHANAN', 'tempat_penahanan',
      'TEMPAT_RUTAN_HAN', 'tempat_rutan_han',
      'HARI_HAN', 'hari_han',
      'HARI_BA_HAN', 'hari_ba_han',
      'TANGGAL_HAN', 'tanggal_han',
      'TANGGAL_BA_HAN', 'tanggal_ba_han',
      'TGL_HAN', 'tgl_han',
      'BULAN_HAN', 'bulan_han',
      'BULAN_BA_HAN', 'bulan_ba_han',
      'TAHUN_HAN', 'tahun_han',
      'TAHUN_BA_HAN', 'tahun_ba_han',
      'TERBILANG_TAHUN_HAN', 'terbilang_tahun_han',
      'TERBILANG_TAHUN_BA_HAN', 'terbilang_tahun_ba_han',
      'TAHUN_HAN_TERBILANG', 'tahun_han_terbilang',
      'TAHUN_BA_HAN_TERBILANG', 'tahun_ba_han_terbilang',
      'JAM_HAN', 'jam_han',
      'JAM_BA_HAN', 'jam_ba_han',
      'WAKTU_HAN', 'waktu_han',
      'WAKTU_PENAHANAN', 'waktu_penahanan',
      'LAMA_HARI_HAN', 'lama_hari_han',
      'HARI_KELUAR_HAN', 'hari_keluar_han',
      'TANGGAL_KELUAR_HAN', 'tanggal_keluar_han',
      'TGL_KELUAR_HAN', 'tgl_keluar_han',
      'BULAN_KELUAR_HAN', 'bulan_keluar_han',
      'TAHUN_KELUAR_HAN', 'tahun_keluar_han',
      'TERBILANG_TAHUN_KELUAR_HAN', 'terbilang_tahun_keluar_han',
      'TANGGAL_LENGKAP_KELUAR_HAN', 'tanggal_lengkap_keluar_han',
      'TEMPAT_KELUAR_HAN', 'tempat_keluar_han',
      'NO_SPRIN_LIDIK', 'no_sprin_lidik',
      'TGL_SPRIN_LIDIK', 'tgl_sprin_lidik',
      'TANGGAL_SPRIN_LIDIK', 'tanggal_sprin_lidik',
      'NOMOR_LI', 'nomor_li',
      'NO_LI', 'no_li',
      'TANGGAL_LI', 'tanggal_li',
      'TGL_LI', 'tgl_li',
      'NO_SPRIN_SIDIK_LANJUTAN', 'no_sprin_sidik_lanjutan',
      'TGL_SPRIN_SIDIK_LANJUTAN', 'tgl_sprin_sidik_lanjutan',
      'TANGGAL_SPRIN_SIDIK_LANJUTAN', 'tanggal_sprin_sidik_lanjutan',
      'NO_SP_HENTI_SIDIK', 'no_sp_henti_sidik',
      'TGL_SP_HENTI_SIDIK', 'tgl_sp_henti_sidik',
      'NO_TAP_HENTI_SIDIK', 'no_tap_henti_sidik',
      'TGL_TAP_HENTI_SIDIK', 'tgl_tap_henti_sidik',
      'TANGGAL_RESUME', 'tanggal_resume',
      'TGL_RESUME', 'tgl_resume',
      'TANGGAL_GELAR_PERKARA', 'tanggal_gelar_perkara',
      'TGL_GELAR_PERKARA', 'tgl_gelar_perkara',
      'NO_PENGANTAR_TAHAP_2', 'no_pengantar_tahap_2',
      'NOMOR_PENGANTAR_TAHAP_2', 'nomor_pengantar_tahap_2',
      'TANGGAL_PENGANTAR_TAHAP_2', 'tanggal_pengantar_tahap_2',
      'TGL_PENGANTAR_TAHAP_2', 'tgl_pengantar_tahap_2',
      'HARI_PANGGILAN', 'hari_panggilan',
      'TANGGAL_PANGGILAN', 'tanggal_panggilan',
      'TGL_PANGGILAN', 'tgl_panggilan',
      'JAM_PANGGILAN', 'jam_panggilan',
      'TEMPAT_PANGGILAN', 'tempat_panggilan',
      'MENEMUI_SIAPA', 'menemui_siapa',
      'NO_HP_PENYIDIK', 'no_hp_penyidik',
      'HP_PENYIDIK', 'hp_penyidik',
      'TELEPON_PENYIDIK', 'telepon_penyidik',
      'NO_HP', 'no_hp',
      'NAMA_SAKSI', 'nama_saksi',
      'SAKSI_NAMA', 'saksi_nama',
      'KERJA_SAKSI', 'kerja_saksi',
      'PEKERJAAN_SAKSI', 'pekerjaan_saksi',
      'ALAMAT_SAKSI', 'alamat_saksi',
      'TTL_SAKSI', 'ttl_saksi',
      'NIK_SAKSI', 'nik_saksi',
      'NAMA_TSK', 'nama_tsk',
      'KERJA_TSK', 'kerja_tsk',
      'PEKERJAAN_TSK', 'pekerjaan_tsk',
      'ALAMAT_TSK', 'alamat_tsk',
      'NAMA_DIPANGGIL', 'nama_dipanggil',
      'ATASAN_PANGKAT', 'atasan_pangkat',
      'ATASAN_PANGKAT_LENGKAP', 'atasan_pangkat_lengkap',
      'ATASAN_PANGKAT_SINGKAT', 'atasan_pangkat_singkat',
      'ATASAN_PANGKAT_NRP', 'atasan_pangkat_nrp',
      'KASAT_PANGKAT', 'kasat_pangkat',
      'KASAT_PANGKAT_LENGKAP', 'kasat_pangkat_lengkap',
      'PEMBERI_PERINTAH_PANGKAT_LENGKAP', 'pemberi_perintah_pangkat_lengkap',
      'KAPOLRES_PANGKAT', 'kapolres_pangkat',
      'KAPOLRES_PANGKAT_LENGKAP', 'kapolres_pangkat_lengkap',
      'MENGETAHUI_PANGKAT', 'mengetahui_pangkat',
      'MENGETAHUI_PANGKAT_LENGKAP', 'mengetahui_pangkat_lengkap',
      'PENYIDIK_PANGKAT', 'penyidik_pangkat',
      'PENYIDIK_PANGKAT_LENGKAP', 'penyidik_pangkat_lengkap',
      'PENYIDIK_PANGKAT_SINGKAT', 'penyidik_pangkat_singkat',
      'PENYIDIK_PANGKAT_NRP', 'penyidik_pangkat_nrp',
      'YANG_MENERIMA_PERINTAH_PANGKAT', 'yang_menerima_perintah_pangkat',
      'YANG_MENERIMA_PERINTAH_PANGKAT_LENGKAP', 'yang_menerima_perintah_pangkat_lengkap',
      'YANG_MENERIMA_PERINTAH_PANGKAT_NRP', 'yang_menerima_perintah_pangkat_nrp',
      'PENERIMA_PERINTAH_PANGKAT', 'penerima_perintah_pangkat',
      'PENERIMA_PERINTAH_PANGKAT_LENGKAP', 'penerima_perintah_pangkat_lengkap',
      'PENERIMA_PERINTAH_PANGKAT_NRP', 'penerima_perintah_pangkat_nrp',
      'KANIT_PANGKAT', 'kanit_pangkat',
      'KANIT_PANGKAT_LENGKAP', 'kanit_pangkat_lengkap',
      'KANIT_PANGKAT_NRP', 'kanit_pangkat_nrp',
      'PENYIDIK_PENANGAN_NAMA', 'penyidik_penangan_nama',
      'PENYIDIK_PENANGAN_PANGKAT', 'penyidik_penangan_pangkat',
      'PENYIDIK_PENANGAN_PANGKAT_LENGKAP', 'penyidik_penangan_pangkat_lengkap',
      'PENYIDIK_PENANGAN_PANGKAT_SINGKAT', 'penyidik_penangan_pangkat_singkat',
      'PENYIDIK_PENANGAN_NRP', 'penyidik_penangan_nrp',
      'PENYIDIK_PENANGAN_JABATAN', 'penyidik_penangan_jabatan',
      'PENYIDIK_PENANGAN_PANGKAT_NRP', 'penyidik_penangan_pangkat_nrp',
      'PENYIDIK_PENANGAN_NO_HP', 'penyidik_penangan_no_hp',
      'NO_HP_PENYIDIK_PENANGAN', 'no_hp_penyidik_penangan',
      'PENYIDIK_PENANGAN_HP', 'penyidik_penangan_hp',
      'NO_SPDP', 'no_spdp',
      'TGL_SPDP', 'tgl_spdp',
      'NO_SPRIN_SIDIK', 'no_sprin_sidik',
      'TGL_SPRIN_SIDIK', 'tgl_sprin_sidik',
      'WAKTU_KEJADIAN', 'waktu_kejadian',
      'TEMPAT_KEJADIAN', 'tempat_kejadian',
      'PENYIDIK_1_PANGKAT_LENGKAP', 'penyidik_1_pangkat_lengkap',
      'PENYIDIK_2_PANGKAT_LENGKAP', 'penyidik_2_pangkat_lengkap',
      'PENYIDIK_3_PANGKAT_LENGKAP', 'penyidik_3_pangkat_lengkap',
      'PENYIDIK_4_PANGKAT_LENGKAP', 'penyidik_4_pangkat_lengkap',
      'PENYIDIK_5_PANGKAT_LENGKAP', 'penyidik_5_pangkat_lengkap',
      'HARI_SPRIN_SIDIK', 'hari_sprin_sidik',
      'TGL_ANGKA_SPRIN_SIDIK', 'tgl_angka_sprin_sidik',
      'TANGGAL_ANGKA_SPRIN_SIDIK', 'tanggal_angka_sprin_sidik',
      'BULAN_SPRIN_SIDIK', 'bulan_sprin_sidik',
      'TAHUN_SPRIN_SIDIK', 'tahun_sprin_sidik',
      'TERBILANG_TAHUN_SPRIN_SIDIK', 'terbilang_tahun_sprin_sidik',
      'NO_SPGIL_SAKSI_1', 'no_spgil_saksi_1',
      'TGL_SPGIL_SAKSI_1', 'tgl_spgil_saksi_1',
      'NO_SPGIL_SAKSI_2', 'no_spgil_saksi_2',
      'TGL_SPGIL_SAKSI_2', 'tgl_spgil_saksi_2',
      'NO_SPGIL_TSK_1', 'no_spgil_tsk_1',
      'TGL_SPGIL_TSK_1', 'tgl_spgil_tsk_1',
      'NO_SPGIL_TSK_2', 'no_spgil_tsk_2',
      'TGL_SPGIL_TSK_2', 'tgl_spgil_tsk_2',
      'NAMA_TERLAPOR', 'nama_terlapor',
      ...SPDP_KORWAS_EXTRA_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...SPDP_VARIAN_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...RJ_SP3_BATCH_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()]),
      ...PENYITAAN_S17_TAG_KEYS.flatMap((k) => [k, k.toLowerCase()])
    ];
    ACTIVE_DATE_KEYS_FROM_BASE.forEach((k) => {
      if (baseDataMap[k] !== undefined && baseDataMap[k] !== '') {
        dataMap[k] = baseDataMap[k];
      }
    });

    // Pada keluarga BA Hak (S-38.3), kunci ketat seluruh tag Saksi Pendamping 1 & 2 dari baseDataMap
    // (termasuk string kosong '') agar tidak pernah tertimpa data saksi perkara.
    if (tahap8CfgForBlob.isTahap8Doc) {
      [1, 2].forEach((slotNum) => {
        [
          `NAMA_SAKSI_${slotNum}`, `SAKSI_${slotNum}_NAMA`, `SAKSI_NAMA_${slotNum}`,
          `NIK_SAKSI_${slotNum}`, `SAKSI_${slotNum}_NIK`,
          `TTL_SAKSI_${slotNum}`, `SAKSI_${slotNum}_TTL`,
          `PEKERJAAN_SAKSI_${slotNum}`, `SAKSI_${slotNum}_PEKERJAAN`,
          `KERJA_SAKSI_${slotNum}`, `SAKSI_${slotNum}_KERJA`,
          `KEWARGANEGARAAN_SAKSI_${slotNum}`, `SAKSI_${slotNum}_KEWARGANEGARAAN`,
          `AGAMA_SAKSI_${slotNum}`, `SAKSI_${slotNum}_AGAMA`,
          `ALAMAT_SAKSI_${slotNum}`, `SAKSI_${slotNum}_ALAMAT`,
          `JABATAN_SAKSI_${slotNum}`, `SAKSI_${slotNum}_JABATAN`
        ].forEach((wk) => {
          const val = baseDataMap[wk] !== undefined ? String(baseDataMap[wk]) : '';
          dataMap[wk] = val;
          dataMap[wk.toLowerCase()] = val;
        });
      });
    }

    // Pastikan array loop S-17 (BARANG_BUKTI_SITA & DAFTAR_BA_SITA) dan bebas nomor S-17.1/S-17.2 terjaga utuh
    if (Array.isArray(baseDataMap.BARANG_BUKTI_SITA)) {
      dataMap.BARANG_BUKTI_SITA = baseDataMap.BARANG_BUKTI_SITA;
      dataMap.barang_bukti_sita = baseDataMap.BARANG_BUKTI_SITA;
    }
    if (Array.isArray(baseDataMap.DAFTAR_BA_SITA)) {
      dataMap.DAFTAR_BA_SITA = baseDataMap.DAFTAR_BA_SITA;
      dataMap.daftar_ba_sita = baseDataMap.DAFTAR_BA_SITA;
    }
    if (isPenyitaanNoNumberCode(rawTplCodeForBlob, template?.title || template?.name || '')) {
      dataMap.NOMOR_SURAT = '';
      dataMap.nomor_surat = '';
      dataMap.NO_SURAT = '';
      dataMap.no_surat = '';
      dataMap.DOC_NO = '';
      dataMap.doc_no = '';
    }

    // Kunci seluruh alias S.Tap.Tsk, rujukan multi-tersangka, & flag boolean tunggal/jamak persis dari baseDataMap
    // (termasuk string kosong bila tersangka aktif belum memiliki S.Tap.Tsk — 0 kebocoran silang!)
    [
      ...TAP_TSK_ROOT_ALIAS_KEYS,
      'RUJUKAN_TAP_TSK', 'rujukan_tap_tsk',
      'DAFTAR_TAP_TSK', 'daftar_tap_tsk',
      'PENETAPAN_TERSANGKA', 'penetapan_tersangka',
      'DASAR_TAP_TSK', 'dasar_tap_tsk',
      'IS_SINGLE_TSK', 'is_single_tsk',
      'IS_MULTI_TSK', 'is_multi_tsk',
      'IS_SINGLE_TERLAPOR', 'is_single_terlapor',
      'IS_MULTI_TERLAPOR', 'is_multi_terlapor'
    ].forEach((k) => {
      if (baseDataMap[k] !== undefined) {
        dataMap[k] = baseDataMap[k];
      }
    });
    for (let idxTap = 1; idxTap <= 6; idxTap++) {
      [
        `NO_TAP_TSK_${idxTap}`, `NOMOR_TAP_TSK_${idxTap}`,
        `NO_SP_TAP_TSK_${idxTap}`, `NOMOR_SP_TAP_TSK_${idxTap}`,
        `NO_STAP_TSK_${idxTap}`, `NOMOR_STAP_TSK_${idxTap}`,
        `TGL_TAP_TSK_${idxTap}`, `TANGGAL_TAP_TSK_${idxTap}`,
        `TGL_SP_TAP_TSK_${idxTap}`, `TANGGAL_SP_TAP_TSK_${idxTap}`,
        `TGL_STAP_TSK_${idxTap}`, `TANGGAL_STAP_TSK_${idxTap}`,
        `TSK_${idxTap}_NO_SP_TAP_TSK`, `TSK_${idxTap}_TGL_SP_TAP_TSK`,
        `TSK_${idxTap}_NO_TAP_TSK`, `TSK_${idxTap}_TGL_TAP_TSK`,
        `TSK_${idxTap}_NO_STAP_TSK`, `TSK_${idxTap}_TGL_STAP_TSK`
      ].forEach((ik) => {
        if (baseDataMap[ik] !== undefined) {
          dataMap[ik] = baseDataMap[ik];
          dataMap[ik.toLowerCase()] = baseDataMap[ik];
        }
      });
    }
    dataMap.TERSANGKA = resolvedTersangkaList;
    dataMap.tersangka = resolvedTersangkaList;
    dataMap.TERSANGKA_LIST = resolvedTersangkaList;
    dataMap.tersangka_list = resolvedTersangkaList;
    dataMap.DAFTAR_TERSANGKA = resolvedTersangkaList;
    dataMap.daftar_tersangka = resolvedTersangkaList;

    const finalTujuanTitle = toTitleCaseInstansi(dataMap.TUJUAN_SURAT || dataMap.tujuan_surat || '');
    dataMap.TUJUAN_SURAT_TITLE = finalTujuanTitle;
    dataMap.tujuan_surat_title = finalTujuanTitle;

    // 3a. Isolasi ketat kapitalisasi jabatan personel antara Surat Perintah (KAPITAL SEMUA) vs BA (Title Case)
    // tanpa mengubah NAMA, PANGKAT, maupun ATASAN_JABATAN, dan tanpa memutasi objek sumber.
    const jabatanDocModeBlob = classifyMindikJabatanDocument(rawTplCodeForBlob, rawTplTitleForBlob);
    const useTitleForTeamBlob = jabatanDocModeBlob.isPureBeritaAcara;
    const useUpperForAllBlob = jabatanDocModeBlob.isSuratPerintahOnly;

    const sprinTeamFlatKeys = [];
    for (let slot = 1; slot <= 10; slot++) {
      sprinTeamFlatKeys.push(`PENYIDIK_${slot}_JABATAN`, `JABATAN_PENYIDIK_${slot}`);
    }
    sprinTeamFlatKeys.forEach((jk) => {
      const low = jk.toLowerCase();
      const rawVal = baseDataMap[jk] ?? dataMap[jk] ?? dataMap[low] ?? '';
      if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
        const normVal = useTitleForTeamBlob
          ? formatJabatanPenyidikTitleCase(rawVal)
          : formatJabatanPenyidikUpperCase(rawVal);
        dataMap[jk] = normVal;
        dataMap[low] = normVal;
      }
    });

    const baNarrativeAndSignerKeys = [
      'PENYIDIK_JABATAN', 'JABATAN_PENYIDIK', 'PENYIDIK_BA_JABATAN',
      'PENYIDIK_PENANGAN_JABATAN', 'PENANDATANGAN_BA_JABATAN',
      'YANG_MENERIMA_PERINTAH_JABATAN', 'PENERIMA_PERINTAH_JABATAN', 'KANIT_JABATAN',
      'JABATAN_PEMANGGIL', 'MENEMUI_JABATAN'
    ];
    baNarrativeAndSignerKeys.forEach((jk) => {
      const low = jk.toLowerCase();
      const rawVal = baseDataMap[jk] ?? dataMap[jk] ?? dataMap[low] ?? '';
      if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
        const normVal = useUpperForAllBlob
          ? formatJabatanPenyidikUpperCase(rawVal)
          : formatJabatanPenyidikTitleCase(rawVal);
        dataMap[jk] = normVal;
        dataMap[low] = normVal;
      }
    });

    [
      'PENYIDIK', 'penyidik',
      'TIM_PENYIDIK', 'tim_penyidik',
      'PENYIDIK_LIST', 'penyidik_list',
      'PETUGAS_LIST', 'petugas_list',
      'INVESTIGATORS_LIST', 'investigators_list',
      'PERSONEL', 'personel',
      'ANGGOTA', 'anggota'
    ].forEach((arrKey) => {
      if (Array.isArray(dataMap[arrKey])) {
        dataMap[arrKey] = dataMap[arrKey].map((item) => {
          if (!item || typeof item !== 'object') return item;
          const rawItemJab = item.jabatan || item.JABATAN || item.jabatan_upper || item.jabatan_title || '';
          if (!String(rawItemJab).trim()) return item;
          const jTitle = formatJabatanPenyidikTitleCase(rawItemJab);
          const jUpper = formatJabatanPenyidikUpperCase(rawItemJab);
          const jEffective = useTitleForTeamBlob ? jTitle : jUpper;
          return {
            ...item,
            jabatan: jEffective,
            JABATAN: jEffective,
            jabatan_title: jTitle,
            JABATAN_TITLE: jTitle,
            jabatan_upper: jUpper,
            JABATAN_UPPER: jUpper
          };
        });
      }
    });

    // 3b. Hapus otomatis baris/paragraf/slot penyidik kosong (PENYIDIK_1..5) sebelum render
    cleanEmptyInvestigatorSlotsInDocxXml(zip, dataMap);

    // 4. Render placeholders
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => ''
    });

    doc.render(dataMap);

    // 4b. Rapatkan jarak akhir daftar penyidik ("Kepada :") ke "Untuk :" pasca-render (termasuk loop {#PENYIDIK})
    try {
      const renderedZip = doc.getZip();
      const docXmlFile = renderedZip?.file('word/document.xml');
      if (docXmlFile) {
        const renderedDocXml = docXmlFile.asText();
        const tightenedDocXml = tightenKepadaToUntukSpacingInXml(renderedDocXml);
        if (tightenedDocXml !== renderedDocXml) {
          renderedZip.file('word/document.xml', tightenedDocXml);
        }
      }
    } catch {
      // Abaikan jika post-render spacing tightening gagal agar unduhan tetap berjalan
    }

    // 5. Generate output Blob
    const outputBlob = doc.getZip().generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    const filename = resolveMindikDownloadFilenameFromContext({
      template,
      activeCase: currentCase,
      activeSuspect,
      suspectsList,
      activeVictim,
      formValues,
      dataMap,
      docDate
    });

    return {
      hasPhysicalFile: true,
      blob: outputBlob,
      filename,
      dataMap
    };
  }

  /**
   * Menyelesaikan nama file unduhan `.docx` standar secara terpusat dari konteks aktif
   * (dipakai oleh tombol Unduh di Generator Mindik maupun tombol Unduh di modal OfficialDocPreview).
   */
  export function resolveMindikDownloadFilenameFromContext({
    template = null,
    activeCase = null,
    activeSuspect = null,
    suspectsList = [],
    activeVictim = null,
    formValues = {},
    dataMap = {},
    docDate = ''
  } = {}) {
    const rawCode = String(template?.code || template?.template_code || '').toUpperCase().trim();
    const tplTitle = String(template?.title || template?.name || '').trim();
    const canonical = toCanonicalMindikCode(rawCode, tplTitle) || rawCode;

    const cleanVal = (...vals) => {
      for (const v of vals) {
        if (v === undefined || v === null) continue;
        const s = String(v).trim();
        if (s && s !== '-' && s !== 'null' && s !== 'undefined' && !/^(\.{2,}|\u2026+)$/.test(s)) {
          return s;
        }
      }
      return '';
    };

    const nomorLp = cleanVal(
      dataMap?.NOMOR_LP,
      formValues?.NOMOR_LP,
      activeCase?.nomor_lp,
      activeCase?.no_lp
    );
    const nomorSurat = cleanVal(
      dataMap?.NOMOR_SURAT,
      formValues?.NOMOR_SURAT,
      formValues?.DOC_NO,
      dataMap?.NO_SURAT
    );

    let targetSubjectName = '';
    let targetSubjectRole = '';
    let extraDateLabel = '';

    const firstSelectedSubj = Array.isArray(formValues?.__SELECTED_SUBJECTS__)
      ? formValues.__SELECTED_SUBJECTS__[0]
      : null;

    if (canonical === 'BA_PENYITAAN' || canonical === 'SURAT_TANDA_PENERIMAAN') {
      targetSubjectName = cleanVal(dataMap?.NAMA_PIHAK_SITA, formValues?.NAMA_PIHAK_SITA);
      targetSubjectRole = cleanVal(dataMap?.PERAN_PIHAK_SITA, formValues?.PERAN_PIHAK_SITA);
      if (canonical === 'BA_PENYITAAN') {
        extraDateLabel = cleanVal(
          formValues?.TANGGAL_SITA_ISO,
          formValues?.TANGGAL_BA_SITA_DATE,
          dataMap?.TANGGAL_SITA_LENGKAP,
          docDate,
          formValues?.TANGGAL_SURAT
        );
      }
    } else if (canonical.startsWith('BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_') || canonical === 'BA_PEMULIHAN_HAK') {
      if (canonical === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA') {
        targetSubjectName = cleanVal(dataMap?.NAMA_TERSANGKA, dataMap?.NAMA_PIHAK, formValues?.NAMA_TERSANGKA, formValues?.NAMA_PIHAK, activeSuspect?.nama);
        targetSubjectRole = 'Tersangka';
      } else if (canonical === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI') {
        targetSubjectName = cleanVal(dataMap?.NAMA_SAKSI, dataMap?.NAMA_PIHAK, formValues?.NAMA_SAKSI, formValues?.NAMA_PIHAK, firstSelectedSubj?.nama);
        targetSubjectRole = 'Saksi';
      } else if (canonical === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN') {
        targetSubjectName = cleanVal(dataMap?.NAMA_KORBAN, dataMap?.NAMA_PIHAK, formValues?.NAMA_KORBAN, formValues?.NAMA_PIHAK, activeVictim?.nama, firstSelectedSubj?.nama);
        targetSubjectRole = 'Korban';
      } else {
        targetSubjectName = cleanVal(
          dataMap?.NAMA_PIHAK,
          formValues?.NAMA_PIHAK,
          dataMap?.NAMA_SAKSI,
          dataMap?.NAMA_TERSANGKA,
          dataMap?.NAMA_KORBAN,
          firstSelectedSubj?.nama,
          activeSuspect?.nama
        );
        targetSubjectRole = cleanVal(dataMap?.STATUS_PIHAK_HAK, formValues?.STATUS_PIHAK_HAK);
      }
    } else if (
      canonical === 'SPDP_KORPORASI' ||
      canonical === 'SPDP_LANJUTAN_KORPORASI' ||
      canonical === 'SPDP_KORWAS_PPNS_TSK_KORPORASI'
    ) {
      targetSubjectName = cleanVal(dataMap?.NAMA_KORPORASI, formValues?.NAMA_KORPORASI);
      targetSubjectRole = 'Korporasi';
    } else if (
      canonical === 'SPDP_TSK' ||
      canonical === 'SPDP_LANJUTAN_TSK' ||
      canonical === 'SPDP_KORWAS_PPNS_TSK_ORANG'
    ) {
      const tskArr = Array.isArray(dataMap?.TERSANGKA) ? dataMap.TERSANGKA : [];
      const firstName = cleanVal(
        activeSuspect?.nama,
        activeSuspect?.nama_lengkap,
        tskArr[0]?.NAMA_TERSANGKA,
        tskArr[0]?.nama,
        dataMap?.NAMA_TERSANGKA,
        formValues?.NAMA_TERSANGKA,
        suspectsList?.[0]?.nama
      );
      const isMulti = Boolean(dataMap?.IS_MULTI_TSK) || tskArr.length > 1 || (!activeSuspect && Array.isArray(suspectsList) && suspectsList.length > 1);
      targetSubjectName = firstName
        ? (isMulti && !/\bDKK\b/i.test(firstName) ? `${firstName} DKK` : firstName)
        : '';
      targetSubjectRole = 'Tersangka';
    } else if (canonical === 'SPDP_TERLAPOR') {
      const trlArr = Array.isArray(dataMap?.TERLAPOR) ? dataMap.TERLAPOR : [];
      const firstName = cleanVal(
        trlArr[0]?.NAMA_TERLAPOR,
        trlArr[0]?.nama,
        dataMap?.NAMA_TERLAPOR,
        formValues?.NAMA_TERLAPOR,
        activeCase?.nama_terlapor,
        activeCase?.terlapor_name
      );
      const isMulti = Boolean(dataMap?.IS_MULTI_TERLAPOR) || trlArr.length > 1;
      targetSubjectName = firstName
        ? (isMulti && !/\bDKK\b/i.test(firstName) ? `${firstName} DKK` : firstName)
        : '';
      targetSubjectRole = 'Terlapor';
    } else if (
      canonical === 'SPGL_SAKSI_1' ||
      canonical === 'SPGL_SAKSI_2' ||
      canonical === 'SPRIN_BAWA_SAKSI_DAN_BA'
    ) {
      targetSubjectName = cleanVal(
        formValues?.NAMA_DIPANGGIL,
        formValues?.NAMA_SAKSI,
        dataMap?.NAMA_DIPANGGIL,
        dataMap?.NAMA_SAKSI,
        dataMap?.NAMA_YANG_DIPANGGIL,
        firstSelectedSubj?.nama
      );
      targetSubjectRole = 'Saksi';
    } else if (canonical === 'VER_LUKA' || canonical === 'VER_MAYAT' || canonical === 'VER_PSIKIATRIKUM') {
      targetSubjectName = cleanVal(
        activeVictim?.nama,
        formValues?.NAMA_KORBAN,
        dataMap?.NAMA_KORBAN,
        activeCase?.pelapor_name
      );
      targetSubjectRole = 'Korban';
    } else if (canonical === 'SURAT_UNDANGAN_KLARIFIKASI') {
      targetSubjectName = cleanVal(
        formValues?.NAMA_PIHAK,
        formValues?.NAMA_DIUNDANG,
        formValues?.NAMA_SAKSI,
        dataMap?.NAMA_PIHAK,
        dataMap?.NAMA_SAKSI,
        firstSelectedSubj?.nama
      );
    } else {
      targetSubjectName = cleanVal(
        activeSuspect?.nama,
        activeSuspect?.nama_lengkap,
        formValues?.NAMA_TERSANGKA,
        formValues?.NAMA_DIPANGGIL,
        dataMap?.NAMA_TERSANGKA,
        dataMap?.TERSANGKA?.[0]?.NAMA_TERSANGKA,
        suspectsList?.[0]?.nama
      );
      targetSubjectRole = targetSubjectName ? 'Tersangka' : '';
    }

    return buildMindikDownloadFilename({
      templateCode: canonical,
      templateTitle: tplTitle,
      nomorSurat,
      nomorLp,
      targetSubjectName,
      targetSubjectRole,
      extraDateLabel
    });
  }




