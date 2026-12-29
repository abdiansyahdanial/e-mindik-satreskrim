import {
  toCanonicalMindikCode,
  normalizeCanonicalTemplateCode,
  CHAIN_RULES,
  PREREQUISITE_LABELS,
  PREREQUISITE_SATISFIERS,
  isValidOfficialDocNumber,
  isNoNumberArchiveCode,
  getChainRuleForCode,
  getArchiveRowDocNumber,
  resolveLatestArchiveDoc
} from '../../constants/mindikChainRegistry.js';

export const MINDIK_CODES = {
  SPRIN_SIDIK: 'SPRIN_SIDIK',
  SPGAS_SIDIK: 'SPGAS_SIDIK',
  TAP_TSK: 'TAP_TSK',
  SP_TAP_TSK: 'TAP_TSK',
  SPDP: 'SPDP_TSK',
  SPRIN_HAN_DAN_BA: 'SPRIN_HAN_DAN_BA',
  SPRIN_KAP_DAN_BA: 'SPRIN_KAP_DAN_BA',
  PENGANTAR_BP_TAHAP1: 'PENGANTAR_BP_TAHAP1',
  PENGANTAR_BP_KEMBALI_P19: 'PENGANTAR_BP_KEMBALI_P19',
  PENGANTAR_TAHAP2: 'PENGANTAR_TAHAP2'
};

export { toCanonicalMindikCode, normalizeCanonicalTemplateCode, CHAIN_RULES, isValidOfficialDocNumber };

/**
 * Evaluasi prasyarat rantai formil KUHAP berbasis CHAIN_RULES dan kode kanonik.
 * Memastikan dokumen prasyarat benar-benar ada di activeCaseDocs (public.documents)
 * dan memiliki nomor surat dinas yang sah (bukan placeholder '....').
 */
export function checkPrerequisite(targetCode, caseItem, activeCaseDocs = [], targetTitle = '') {
  const rule = getChainRuleForCode(targetCode, targetTitle);
  const canonical = rule.canonicalCode;
  const safeDocs = Array.isArray(activeCaseDocs) ? activeCaseDocs : [];

  const isReqSatisfied = (reqKey) => {
    if (reqKey === 'LP') {
      return Boolean(caseItem && (caseItem.id || caseItem.nomor_lp || caseItem.no_lp));
    }

    const satisfierCodes = PREREQUISITE_SATISFIERS[reqKey] || [reqKey];
    const validDoc = resolveLatestArchiveDoc(safeDocs, satisfierCodes, false);
    if (validDoc) return true;

    // Cek apakah tersimpan di arsip perkara (dokumen tanpa nomor seperti BA_PENYITAAN langsung terpenuhi)
    const persistedDoc = resolveLatestArchiveDoc(safeDocs, satisfierCodes, true);
    if (persistedDoc) {
      if (isNoNumberArchiveCode(reqKey)) {
        return true;
      }
      const rawNo = getArchiveRowDocNumber(persistedDoc);
      const hasPlaceholderDots = /\.{3,}|\u2026|_{3,}/.test(String(rawNo || ''));
      const isPersistedRow = Boolean(persistedDoc.id && persistedDoc.created_at);
      if (isPersistedRow && !hasPlaceholderDots && Boolean(rawNo)) {
        return true;
      }
    }
    return false;
  };

  const missingPrerequisites = [];
  (rule.required || []).forEach((reqKey) => {
    if (!isReqSatisfied(reqKey)) {
      missingPrerequisites.push({
        code: reqKey,
        label: PREREQUISITE_LABELS[reqKey] || reqKey
      });
    }
  });

  const missingRecommended = [];
  (rule.recommended || []).forEach((recKey) => {
    if (!isReqSatisfied(recKey)) {
      missingRecommended.push({
        code: recKey,
        label: PREREQUISITE_LABELS[recKey] || recKey
      });
    }
  });

  if (missingPrerequisites.length > 0) {
    const firstMissing = missingPrerequisites[0];
    const missingNames = missingPrerequisites.map(m => m.label).join(', ');
    let badge = `Perlu ${firstMissing.code}`;
    if (firstMissing.code === 'SPRIN_SIDIK') badge = 'Perlu SP.Sidik';
    else if (firstMissing.code === 'TAP_TSK') badge = 'Perlu SP.Tap.Tsk';
    else if (firstMissing.code === 'SPDP') badge = 'Perlu SPDP';
    else if (firstMissing.code === 'SPRIN_HAN_DAN_BA') badge = 'Perlu SP.Han';
    else if (firstMissing.code === 'SPRIN_SITA_UMUM') badge = 'Perlu SP.Sita';
    else if (firstMissing.code === 'BA_PENYITAAN') badge = 'Perlu BA Sita';
    else if (firstMissing.code === 'LP') badge = 'Pilih LP';

    const needsOnlyNoNumber = missingPrerequisites.every((m) => isNoNumberArchiveCode(m.code));
    return {
      allowed: false,
      unlocked: false,
      isLocked: true,
      level: rule.level,
      canonicalCode: canonical,
      subjectMode: rule.subjectMode,
      missingPrerequisites,
      recommendedMissing: missingRecommended,
      badge,
      reason: needsOnlyNoNumber
        ? `Wajib membuat & menyimpan: ${missingNames} terlebih dahulu.`
        : `Wajib membuat & menyimpan dengan nomor surat resmi: ${missingNames} terlebih dahulu.`
    };
  }

  let infoNotice = '';
  let infoNoticeType = 'warning';
  if (canonical === 'SPRIN_HAN_DAN_BA' || canonical === 'SPRIN_HAN' || canonical === 'BA_HAN') {
    const hasSpKap = isReqSatisfied('SPRIN_KAP_DAN_BA');
    if (!hasSpKap) {
      const spglTskDoc = resolveLatestArchiveDoc(safeDocs, ['SPGL_TSK_1', 'SPGL_TSK_2', 'SPGL_TSK', 'SPRIN_BAWA_TSK_DAN_BA'], false);
      if (spglTskDoc) {
        const spglNo = getArchiveRowDocNumber(spglTskDoc);
        const spglDate = spglTskDoc.formatted_date || spglTskDoc.tgl_surat || '';
        infoNoticeType = 'success';
        infoNotice = `Dasar formil kehadiran tersangka terpenuhi melalui Surat Panggilan Tersangka Nomor: ${spglNo}${spglDate ? ` (${spglDate})` : ''} (SP.Kap tidak diperlukan apabila tersangka hadir memenuhi panggilan).`;
      } else {
        infoNoticeType = 'warning';
        infoNotice = 'Perhatian Formil KUHAP: SP.Kap belum diterbitkan. Apabila tersangka tidak ditangkap, wajib diterbitkan Surat Panggilan Tersangka terlebih dahulu karena tersangka yang hadir menghadap penyidik harus berdasarkan Surat Perintah Penangkapan atau Surat Panggilan Tersangka.';
      }
    }
  } else if (canonical === 'SPGL_SAKSI_2') {
    const spglSaksi1Doc = resolveLatestArchiveDoc(safeDocs, ['SPGL_SAKSI_1', 'SPGL_SAKSI'], false);
    if (spglSaksi1Doc) {
      const spgl1No = getArchiveRowDocNumber(spglSaksi1Doc);
      const spgl1Date = spglSaksi1Doc.formatted_date || spglSaksi1Doc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Panggilan Ke-1 terhubung otomatis: Nomor ${spgl1No}${spgl1Date ? `, tanggal ${spgl1Date}` : ''}.`;
    } else {
      infoNoticeType = 'warning';
      infoNotice = rule.recommendedNote || 'Surat Panggilan Saksi Ke-1 belum ditemukan di arsip perkara ini.';
    }
  } else if (canonical === 'SPGL_TSK_2') {
    const spglTsk1Doc = resolveLatestArchiveDoc(safeDocs, ['SPGL_TSK_1', 'SPGL_TSK'], false);
    if (spglTsk1Doc) {
      const spgl1No = getArchiveRowDocNumber(spglTsk1Doc);
      const spgl1Date = spglTsk1Doc.formatted_date || spglTsk1Doc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Panggilan Ke-1 terhubung otomatis: Nomor ${spgl1No}${spgl1Date ? `, tanggal ${spgl1Date}` : ''}.`;
    } else {
      infoNoticeType = 'warning';
      infoNotice = rule.recommendedNote || 'Surat Panggilan Tersangka Ke-1 belum ditemukan di arsip perkara ini.';
    }
  } else if (canonical === 'SPGAS_LIDIK') {
    const lidikDoc = resolveLatestArchiveDoc(safeDocs, ['SPRIN_LIDIK', 'SP_LIDIK'], false);
    if (lidikDoc) {
      const lNo = getArchiveRowDocNumber(lidikDoc);
      const lDate = lidikDoc.formatted_date || lidikDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Surat Perintah Penyelidikan (SP.Lidik) terhubung otomatis: Nomor ${lNo}${lDate ? `, tanggal ${lDate}` : ''}.`;
    } else {
      infoNoticeType = 'warning';
      infoNotice = 'Surat Perintah Penyelidikan (SP.Lidik) belum ditemukan di arsip perkara ini. Sebaiknya terbitkan SP.Lidik terlebih dahulu agar Nomor & Tanggal rujukan terisi otomatis.';
    }
  } else if (canonical === 'SPGAS_SIDIK_LANJUTAN') {
    const lanjutanDoc = resolveLatestArchiveDoc(safeDocs, ['SPRIN_SIDIK_LANJUTAN', 'SP_SIDIK_LANJUTAN'], false);
    if (lanjutanDoc) {
      const ljNo = getArchiveRowDocNumber(lanjutanDoc);
      const ljDate = lanjutanDoc.formatted_date || lanjutanDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan SP.Sidik.Lanjutan terhubung otomatis: Nomor ${ljNo}${ljDate ? `, tanggal ${ljDate}` : ''}.`;
    } else {
      infoNoticeType = 'warning';
      infoNotice = 'Surat Perintah Penyidikan Lanjutan belum ditemukan di arsip perkara ini. Sebaiknya terbitkan SP.Sidik.Lanjutan terlebih dahulu agar Nomor & Tanggal rujukan terisi otomatis.';
    }
  } else if (canonical === 'SPRIN_SIDIK_LANJUTAN') {
    const hentiDoc = resolveLatestArchiveDoc(safeDocs, [
      'SP_HENTI_SIDIK', 'SPRIN_HENTI_SIDIK', 'SP3',
      'SPRIN_PENGHENTIAN_PENYIDIKAN', '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
      'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU', '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
      'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF', '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
      'TAP_HENTI_SIDIK', 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN', '24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
      'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU', '29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
      'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ', '34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ',
      'SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN', '27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN'
    ], false);
    if (hentiDoc) {
      const hNo = getArchiveRowDocNumber(hentiDoc);
      const hDate = hentiDoc.formatted_date || hentiDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Penghentian Penyidikan terhubung otomatis: Nomor ${hNo}${hDate ? `, tanggal ${hDate}` : ''}.`;
    }
  } else if (
    canonical === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN' ||
    canonical === 'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU' ||
    canonical === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU' ||
    canonical === 'SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU' ||
    canonical === 'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ'
  ) {
    const spHentiDoc = resolveLatestArchiveDoc(safeDocs, [
      'SPRIN_PENGHENTIAN_PENYIDIKAN', '23_SPRIN_PENGHENTIAN_PENYIDIKAN',
      'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU', '28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
      'SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF', '33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF',
      'SP_HENTI_SIDIK', 'SPRIN_HENTI_SIDIK', 'SP3'
    ], false);
    if (spHentiDoc) {
      const sNo = getArchiveRowDocNumber(spHentiDoc);
      const sDate = spHentiDoc.formatted_date || spHentiDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Surat Perintah Penghentian Penyidikan terhubung otomatis: Nomor ${sNo}${sDate ? `, tanggal ${sDate}` : ''}.`;
    } else if (missingRecommended.length > 0) {
      infoNotice = rule.recommendedNote || `Opsional: ${missingRecommended.map(m => m.label).join(', ')} belum diterbitkan.`;
    }
  } else if (canonical === 'SPRIN_KELUAR_HAN') {
    const hanDoc = resolveLatestArchiveDoc(safeDocs, ['SPRIN_HAN_DAN_BA', 'SPRIN_HAN', 'SP_HAN'], false);
    if (hanDoc) {
      const hNo = getArchiveRowDocNumber(hanDoc);
      const hDate = hanDoc.formatted_date || hanDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Penahanan terhubung otomatis: Nomor ${hNo}${hDate ? `, tanggal ${hDate}` : ''} beserta seluruh riwayat perpanjangan penahanan.`;
    }
  } else if (canonical === 'BA_PENYITAAN') {
    const sitaDoc = resolveLatestArchiveDoc(safeDocs, ['SPRIN_SITA_UMUM', 'SPRIN_SITA', 'SP_SITA'], false);
    const baCount = safeDocs.filter((d) => toCanonicalMindikCode(d?.template_code || d?.code || '', d?.doc_title || d?.title || '') === 'BA_PENYITAAN').length;
    if (sitaDoc) {
      const sNo = getArchiveRowDocNumber(sitaDoc);
      const sDate = sitaDoc.formatted_date || sitaDoc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Terhubung ke SP.Sita: ${sNo}${sDate ? ` (${sDate})` : ''}. BA Penyitaan tercatat di perkara ini: ${baCount} arsip (dapat membuat BA baru berkali-kali di bawah 1 SP.Sita).`;
    }
  } else if (canonical === 'SURAT_TANDA_PENERIMAAN') {
    const baCount = safeDocs.filter((d) => toCanonicalMindikCode(d?.template_code || d?.code || '', d?.doc_title || d?.title || '') === 'BA_PENYITAAN').length;
    infoNoticeType = 'success';
    infoNotice = `Tersedia ${baCount} arsip BA Penyitaan (S-17.2) di perkara ini. Pilih BA Penyitaan sumber pada panel di bawah untuk mengisi STP (S-17.1) otomatis 1-ke-1.`;
  } else if (canonical === 'PERMOHONAN_PERSETUJUAN_SITA') {
    const sitaDoc = resolveLatestArchiveDoc(safeDocs, ['SPRIN_SITA_UMUM', 'SPRIN_SITA', 'SP_SITA'], false);
    const baCount = safeDocs.filter((d) => toCanonicalMindikCode(d?.template_code || d?.code || '', d?.doc_title || d?.title || '') === 'BA_PENYITAAN').length;
    const sNo = sitaDoc ? getArchiveRowDocNumber(sitaDoc) : '';
    infoNoticeType = 'success';
    infoNotice = `Terhubung ke SP.Sita ${sNo || '-'} dan ${baCount} arsip BA Penyitaan. Centang BA Sita yang akan dimintakan persetujuan ke KPN (perhatikan tenggat 5 hari KUHAP).`;
  } else if (canonical === 'PENGANTAR_BP_KEMBALI_P19') {
    const tahap1Doc = resolveLatestArchiveDoc(safeDocs, ['PENGANTAR_BP_TAHAP1', 'PENGANTAR_TAHAP_1', 'PENGANTAR_TAHAP1'], false);
    if (tahap1Doc) {
      const t1No = getArchiveRowDocNumber(tahap1Doc);
      const t1Date = tahap1Doc.formatted_date || tahap1Doc.tgl_surat || '';
      infoNoticeType = 'success';
      infoNotice = `Rujukan Surat Pengantar Berkas Perkara Tahap I terhubung otomatis: Nomor ${t1No}${t1Date ? `, tanggal ${t1Date}` : ''}.`;
    } else {
      infoNoticeType = 'warning';
      infoNotice = rule.recommendedNote || 'Surat Pengantar Berkas Perkara Tahap I sebelumnya belum ditemukan di arsip perkara ini.';
    }
  } else if (missingRecommended.length > 0) {
    infoNotice = rule.recommendedNote || `Opsional: ${missingRecommended.map(m => m.label).join(', ')} belum diterbitkan.`;
  }

  const badge = rule.level === 1 && (canonical === 'SPRIN_SIDIK' || canonical === 'SPRIN_SIDIK_MORE_5')
    ? 'Gerbang Utama'
    : 'Siap Diterbitkan';

  return {
    allowed: true,
    unlocked: true,
    isLocked: false,
    level: rule.level,
    canonicalCode: canonical,
    subjectMode: rule.subjectMode,
    missingPrerequisites: [],
    recommendedMissing: missingRecommended,
    infoNotice,
    infoNoticeType,
    badge,
    reason: ''
  };
}
