/**
 * Utility re-export to provide consistent imports across src/utils/mindikGenerator.js
 * and src/services/mindikGenerator.js
 */
export * from '../services/mindikGenerator.js';
export { 
  buildMindikPayload, 
  buildMindikVariables, 
  buildDocxDataMap, 
  formatTanggalIndonesia,
  toIsoDateString,
  normalizeTemplateCode,
  mergeChainedWithForm,
  formatNomorSuratHeader,
  formatTanggalSuratHeader,
  MAP_PANGKAT_LENGKAP,
  expandPangkatPolri,
  cleanEmptyInvestigatorSlotsInDocxXml,
  tightenKepadaToUntukSpacingInXml,
  normalizeSignatureBlockInXml,
  formatPangkatLengkap,
  toPangkatLengkap,
  toPangkatSingkat,
  formatPangkatSingkat,
  getPenyidikPenangan,
  getNamaHariIndonesia,
  terbilang,
  terbilangAngka,
  terbilangTahun,
  parseDateParts,
  hitungTanggalAkhirPenahanan,
  formatWaktuJam,
  NAMA_HARI_INDONESIA,
  NAMA_BULAN_INDONESIA
} from '../services/mindikGenerator.js';

