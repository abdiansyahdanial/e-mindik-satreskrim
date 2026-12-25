// IDs with this namespace are created once when a witness is added to a case.
// Legacy IDs, including positional IDs, require an explicit verification flow.
const WITNESS_ID_PATTERN = /^witness-v1-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

// Read the case and role document directly from the server; local case state and
// local archive entries are deliberately not evidence of a successful save.
export async function verifyWitnessRoleArchive(client, caseId, witnessId) {
  if (!caseId || !hasVerifiedWitnessId({ id: witnessId })) {
    return { ok: false, reason: 'Pilih saksi dengan ID permanen pada perkara aktif.' };
  }
  try {
    const caseResult = await client.from('cases').select('id,references').eq('id', caseId).maybeSingle();
    if (caseResult.error || !caseResult.data || String(caseResult.data.id) !== String(caseId)) {
      return { ok: false, reason: 'Data perkara pada server tidak dapat diverifikasi.' };
    }
    const witness = findVerifiedWitness(caseResult.data.references?.saksi_list, witnessId);
    if (!witness) return { ok: false, reason: 'Saksi tidak ditemukan secara unik pada perkara di server.' };
    const result = await client.from('documents')
      .select('id,case_id,template_code,meta_values')
      .eq('case_id', caseId)
      .eq('template_code', 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI')
      .eq('meta_values->>target_subject_id', witnessId)
      .limit(1);
    if (result.error) return { ok: false, reason: 'Arsip BA Hak Saksi di server tidak dapat diverifikasi.' };
    const found = (result.data || []).some((doc) => doc.id && String(doc.case_id) === String(caseId)
      && doc.template_code === 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI'
      && doc.meta_values?.target_subject_id === witnessId);
    return found
      ? { ok: true, witness }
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
