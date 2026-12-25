const KORWAS_CODES = new Set([
  'SPDP_KORWAS_PPNS_TSK_ORANG',
  'SPDP_KORWAS_PPNS_TSK_KORPORASI',
  'SPDP_KORWAS_PPNS_TANPA_TSK'
]);

// Only this field has a confirmed manual source in the local test metadata.
export function missingKorwasSatker(template, values) {
  const code = String(template?.code || template?.template_code || '').trim().toUpperCase();
  if (!KORWAS_CODES.has(code)) return false;
  const field = (template?.dynamic_fields || []).find(f => String(f.field_key || f.key || '').trim().toUpperCase() === 'SATKER_PPNS');
  return Boolean(field?.is_required && !String(values?.SATKER_PPNS || '').trim());
}
