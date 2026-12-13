import { supabase } from '../supabaseClient.js';
import { toCanonicalMindikCode } from '../constants/mindikChainRegistry.js';

const DELETED_KEY = 'emindik_deleted_template_codes';

export const getDeletedTemplateCodes = () => {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const markTemplateAsDeleted = (template) => {
  if (!template) return;
  try {
    const deleted = getDeletedTemplateCodes();
    const toAdd = [];
    if (template.code && !deleted.includes(template.code)) toAdd.push(template.code);
    if (template.id && !deleted.includes(String(template.id))) toAdd.push(String(template.id));
    if (toAdd.length > 0) {
      localStorage.setItem(DELETED_KEY, JSON.stringify([...deleted, ...toAdd]));
    }
  } catch (e) {
    console.warn('Failed to mark template as deleted in storage:', e);
  }
};

/**
 * Ekstrak path storage dari file_path atau file_url Supabase.
 * Contoh:
 * - "https://.../storage/v1/object/public/templates/mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 * - "mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 * - "/templates/mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 */
export const extractStoragePath = (filePathOrUrl) => {
  if (!filePathOrUrl) return null;
  let str = String(filePathOrUrl).trim();
  
  if (str.includes('/templates/')) {
    str = str.split('/templates/').pop();
  } else if (str.includes('/docx-templates/')) {
    str = str.split('/docx-templates/').pop();
  }
  
  // Bersihkan query string dan leading slash serta decode URI
  str = str.split('?')[0].replace(/^\/+/, '');
  try {
    str = decodeURIComponent(str);
  } catch (e) {}
  return str || null;
};

/**
 * Menghapus fisik file di Supabase Storage bucket 'templates' secara aman.
 */
export const removeStorageFileSafely = async (filePathOrUrl) => {
  const storagePath = extractStoragePath(filePathOrUrl);
  if (!storagePath) return false;

  try {
    const { error } = await supabase.storage.from('templates').remove([storagePath]);
    if (error) {
      console.warn(`Gagal menghapus file dari storage (${storagePath}):`, error.message);
    }
    return true;
  } catch (err) {
    console.warn('Error saat remove file storage (diabaikan agar proses tetap lanjut):', err);
    return false;
  }
};

/**
 * Menghapus template secara menyeluruh:
 * 1. Ambil URL/path dan hapus fisik file di Supabase Storage bucket 'templates'.
 * 2. Hapus baris di tabel 'document_templates' (by id and by code).
 * 3. Tetap melanjutkan proses database meskipun file di storage sudah tidak ada.
 */
export const deleteTemplateFromSupabase = async (template) => {
  if (!template) return;

  // 1. Ambil path storage dari file_url atau file_path
  const targetPath = template.file_url || template.file_path;
  if (targetPath) {
    await removeStorageFileSafely(targetPath);
  }
  // Cek juga file_path jika berbeda dari file_url
  if (template.file_path && template.file_path !== targetPath) {
    await removeStorageFileSafely(template.file_path);
  }

  // 2. Remove row from document_templates if numeric ID
  const isNumericId = typeof template.id === 'number' || /^\d+$/.test(String(template.id));
  if (isNumericId) {
    const { error } = await supabase
      .from('document_templates')
      .delete()
      .eq('id', template.id);

    if (error) {
      console.warn('Supabase delete by ID notice:', error.message);
    }
  }

  // Delete by code as well to guarantee removal in Supabase table
  if (template.code) {
    try {
      await supabase
        .from('document_templates')
        .delete()
        .eq('code', template.code);
    } catch (codeErr) {
      console.warn('Supabase delete by code notice:', codeErr);
    }
  }

  // 3. Mark as deleted so mock data does not re-inject
  markTemplateAsDeleted(template);
};

/**
 * DAFTAR LENGKAP 24 KODE TEMPLATE PERORANGAN (WAJIB DROPDOWN TERSANGKA)
 */
export const INDIVIDUAL_TSK_DOCS = [
  'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  '01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  'S-6.6',
  'S-6.7',
  'SPRIN_BAWA_TSK_DAN_BA',
  'SP_TAP_TSK',
  'PEMBERITAHUAN_TAP_TSK_KE_TSK',
  'PEMBERITAHUAN_TAP_TSK_KE_JPU',
  'SPDP_TSK',
  'SPRIN_KAP_DAN_BA',
  'SPRIN_GAS_KAP',
  'SPGAS_KAP',
  '10.1_SPRIN_TUGAS_PENANGKAPAN',
  'SPRIN_BAWA_TSK_LEWAT_MASA_KAP',
  'BA_BERITAHU_HAK_TSK',
  'SPRIN_LEPAS_KAP_DAN_BA',
  '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  '10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  '10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  '13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  'SPRIN_HAN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  '14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_40_HARI_KN',
  'SPRIN_PERPANJANG_HAN_40_HARI_KN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  '14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_30_HARI_1_KPN',
  'SPRIN_PERPANJANG_HAN_30_HARI_1_KPN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  '14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_30_HARI_2_KPN',
  'SPRIN_PERPANJANG_HAN_30_HARI_2_KPN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  '14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  'SPRIN_KELUAR_HAN_DAN_BA',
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
  'PENGANTAR_BP_TAHAP_1',
  'TANDA_TERIMA_BP_TAHAP_1',
  'PENGANTAR_BP_KEMBALI_P19',
  'TANDA_TERIMA_KEMBALI_BP_P19',
  'PENGANTAR_KIRIM_TSK_BB_TAHAP_2',
  'BA_KIRIM_TSK_BB_TAHAP_2',
  'DAFTAR_PENCARIAN_ORANG_DPO',
  '04_DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23',
  'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  'S-23.1',
  'BERITA_ACARA_PENCARIAN_ORANG_DPO',
  '06_BERITA_ACARA_PENCARIAN_ORANG_DPO',
  'S-23.2',
  'BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  '07_BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  'S-23.3',
  'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23.5',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  '09_SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  'S-23.6',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  'BA_PEMULIHAN_HAK',
  '22_BA_PEMULIHAN_HAK'
];

const CANONICAL_INDIVIDUAL_TSK_SET = new Set(
  INDIVIDUAL_TSK_DOCS.map((c) => toCanonicalMindikCode(c))
);

/**
 * Evaluasi apakah template termasuk dalam whitelist dokumen perorangan
 */
export const isIndividualSuspectDoc = (template) => {
  if (!template) return false;
  const code = (typeof template === 'string' ? template : (template.code || template.template_code || '')).toUpperCase().trim();
  const title = (typeof template === 'object' ? (template.title || template.name || '') : '');
  const canon = toCanonicalMindikCode(code, title);
  return INDIVIDUAL_TSK_DOCS.includes(code) || CANONICAL_INDIVIDUAL_TSK_SET.has(canon);
};

/**
 * Konfigurasi Dokumen Induk Perkara (Universal Auto-Sync Parent Document Reference).
 * Dokumen induk perkara baru di masa mendatang cukup didaftarkan kodenya di sini.
 */
export const PARENT_CASE_DOCS = {
  'SPRIN_SIDIK': {
    targetNoCol: 'no_sprin_sidik',
    targetTglCol: 'tgl_sprin_sidik',
    label: 'Surat Perintah Penyidikan',
    noTags: ['NO_SPRIN_SIDIK', 'NOMOR_SPRIN_SIDIK'],
    tglTags: ['TGL_SPRIN_SIDIK', 'TANGGAL_SPRIN_SIDIK']
  },
  'SPRIN_GAS_SIDIK': {
    targetNoCol: 'no_sprin_gas_sidik',
    targetTglCol: 'tgl_sprin_gas_sidik',
    label: 'Surat Perintah Tugas Penyidikan',
    noTags: ['NO_SPRIN_GAS_SIDIK', 'NOMOR_SPRIN_GAS_SIDIK'],
    tglTags: ['TGL_SPRIN_GAS_SIDIK', 'TANGGAL_SPRIN_GAS_SIDIK']
  }
};

/**
 * Evaluasi konfigurasi dokumen induk perkara aktif
 */
export const getParentDocConfig = (template) => {
  if (!template) return null;
  const rawCode = (typeof template === 'string' ? template : (template.code || '')).toUpperCase().trim();
  if (PARENT_CASE_DOCS[rawCode]) return PARENT_CASE_DOCS[rawCode];
  if ((rawCode === 'SPRIN_TUGAS_PENYIDIKAN' || rawCode.includes('GAS_SIDIK')) && !rawCode.includes('TAMBAHAN') && !rawCode.includes('LANJUTAN')) return PARENT_CASE_DOCS['SPRIN_GAS_SIDIK'];
  if (rawCode.includes('SIDIK') && !rawCode.includes('GAS') && !rawCode.includes('TUGAS') && !rawCode.includes('TAMBAHAN') && !rawCode.includes('LANJUTAN')) return PARENT_CASE_DOCS['SPRIN_SIDIK'];
  return null;
};

