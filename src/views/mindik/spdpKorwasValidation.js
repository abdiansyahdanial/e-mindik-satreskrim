export const KORWAS_CODES = new Set([
  'SPDP_KORWAS_PPNS_TSK_ORANG',
  'SPDP_KORWAS_PPNS_TSK_KORPORASI',
  'SPDP_KORWAS_PPNS_TANPA_TSK'
]);

export function isSpdpKorwasTemplate(template) {
  const code = String(template?.code || template?.template_code || '').trim().toUpperCase();
  return KORWAS_CODES.has(code);
}

// SATKER_PPNS wajib diisi pada ketiga varian SPDP Korwas PPNS (121, 122, 123),
// kecuali bila metadata template secara eksplisit menandainya is_required: false.
export function missingKorwasSatker(template, values) {
  const code = String(template?.code || template?.template_code || '').trim().toUpperCase();
  if (!KORWAS_CODES.has(code)) return false;
  const fields = Array.isArray(template?.dynamic_fields) ? template.dynamic_fields : [];
  const field = fields.find(f => String(f.field_key || f.key || '').trim().toUpperCase() === 'SATKER_PPNS');
  if (field && field.is_required === false) return false;
  return !String(values?.SATKER_PPNS || '').trim();
}

export function validateSpdpKorwasForm(template, values = {}) {
  const code = String(template?.code || template?.template_code || '').trim().toUpperCase();
  if (!KORWAS_CODES.has(code)) {
    return { valid: true, missingFields: [], message: '' };
  }
  const missingFields = [];
  if (missingKorwasSatker(template, values)) {
    missingFields.push('SATKER_PPNS');
  }
  if (missingFields.length > 0) {
    return {
      valid: false,
      missingFields,
      message: 'Lengkapi Satker PPNS sebelum menyimpan atau mengunduh dokumen.'
    };
  }
  return { valid: true, missingFields: [], message: '' };
}
