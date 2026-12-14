import {
  isDocumentLinkedToCase,
  toCanonicalMindikCode,
  getArchiveRowDocNumber
} from '../constants/mindikChainRegistry.js';
import {
  toIsoDateString,
  formatTanggalIndonesia,
  addDaysToIsoDate
} from '../services/mindikCoreUtils.js';
import { MINDIK_TREE_STAGES } from '../components/mindikTree/mindikTreeConfig.js';

export const STAGE_LABELS = {
  1: 'Tahap 1 — Penyelidikan',
  2: 'Tahap 2 — Penyidikan & Tap Tsk',
  3: 'Tahap 3 — Pemanggilan, Sita & Geledah',
  4: 'Tahap 4 — Penangkapan',
  5: 'Tahap 5 — Penahanan',
  6: 'Tahap 6 — Pemberkasan / SP3 / RJ'
};

export const STAGE_SHORT_LABELS = {
  1: 'Lidik',
  2: 'Sidik & Tap Tsk',
  3: 'Panggil / Sita',
  4: 'Tangkap',
  5: 'Tahan',
  6: 'Berkas / Henti'
};

// Bangun peta kode kanonik -> nomor tahap (1..6) & badge ringkas dari MINDIK_TREE_STAGES
const CODE_TO_STAGE = {};
const CODE_TO_BADGE = {};

for (const stage of MINDIK_TREE_STAGES) {
  const stageNum = stage.stageNumber || 2;
  for (const doc of stage.rootDocs || []) {
    if (doc?.code) {
      const canon = toCanonicalMindikCode(doc.code);
      CODE_TO_STAGE[doc.code] = stageNum;
      CODE_TO_STAGE[canon] = stageNum;
      if (doc.badge) {
        CODE_TO_BADGE[doc.code] = doc.badge;
        CODE_TO_BADGE[canon] = doc.badge;
      }
    }
  }
  for (const branch of stage.branches || []) {
    for (const doc of branch.docs || []) {
      if (doc?.code) {
        const canon = toCanonicalMindikCode(doc.code);
        CODE_TO_STAGE[doc.code] = stageNum;
        CODE_TO_STAGE[canon] = stageNum;
        if (doc.badge) {
          CODE_TO_BADGE[doc.code] = doc.badge;
          CODE_TO_BADGE[canon] = doc.badge;
        }
      }
    }
  }
}

function parseMetaValuesSafe(doc) {
  if (!doc || typeof doc !== 'object') return {};
  const raw = doc.meta_values ?? doc.metadata ?? {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? raw : {};
}

function diffIsoDays(fromIso, toIso) {
  if (!fromIso || !toIso) return null;
  const m1 = String(fromIso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = String(toIso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return null;
  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.round((t2 - t1) / 86400000);
}

function resolveStageForDoc(canonCode, rawCode, title) {
  if (canonCode && CODE_TO_STAGE[canonCode]) {
    return CODE_TO_STAGE[canonCode];
  }
  if (rawCode && CODE_TO_STAGE[rawCode]) {
    return CODE_TO_STAGE[rawCode];
  }
  const text = `${canonCode} ${rawCode} ${title}`.toUpperCase();

  // Stage 6: Pemberkasan / Penghentian / SP3 / RJ Sidik
  if (
    /TAHAP_?[12I]|P19|P-19|SAMPUL|TANDA_TERIMA|PENGANTAR.*(BP|TAHAP|P19|KEMBALI)|HENTI_SIDIK|PENGHENTIAN_PENYIDIKAN|SP3|GELAR_BERSAMA_PU|KESEPAKATAN_DAMAI|KESEPAKATAN_PENYELESAIAN|DISPOSISI_KAPOLRES|SARAN_PENDAPAT_ABSEN|LHGP|GELAR_PERKARA_KHUSUS|GELAR_RJ|CABUT_LP|PERMOHONAN_PENGHENTIAN|PERMOHONAN_TAP_HENTI|PEMBERITAHUAN_SP3/.test(text)
  ) {
    return 6;
  }
  // Stage 1: Penyelidikan & RJ Lidik
  if (
    (/LIDIK|KLARIFIKASI|PENGHENTIAN_PENYELIDIKAN/.test(text)) &&
    !/SPDP/.test(text)
  ) {
    return 1;
  }
  // Stage 5: Penahanan, Perpanjangan, Pembantaran, Penangguhan, Pengeluaran
  if (
    /SPRIN_HAN|PERPANJANGAN_HAN|PANJANG_HAN|PENANGGUHAN|CABUT_TANGGUH|PENGALIHAN_JENIS|PEMBANTARAN|RAWAT_INAP|PENAHANAN_LANJUTAN|KELUAR_HAN|PENGELUARAN_TAHANAN|MELARIKAN_DIRI/.test(text)
  ) {
    return 5;
  }
  // Stage 4: Penangkapan & turunannya
  if (
    /SPRIN_KAP|SPGAS_KAP|PENANGKAPAN|PELEPASAN_KAP|LEPAS_KAP|LEWAT_KAP|GELEDAH_BADAN|PENGGELEDAHAN_BADAN/.test(text)
  ) {
    return 4;
  }
  // Stage 3: Pemanggilan, Membawa, Visum, Geledah Rumah, Sita, DPO, DPB, BA Hak non-Tsk
  if (
    /SPGL_|PANGGIL|BAWA_SAKSI|CARI_SAKSI|BAWA_TSK|VISUM|VER_|VEP|GELEDAH|SITA|BUNGKUS_SEGEL|TITIP_RAWAT|DPO|DPB|PEMBACAAN_HAK|PEMULIHAN_HAK|HAK_SAKSI|HAK_KORBAN|HAK_PEREMPUAN|HAK_DISABILITAS|HAK_LANSIA/.test(text)
  ) {
    return 3;
  }
  // Stage 2: Dasar Penyidikan & Penetapan Tersangka
  if (/SIDIK|SPDP|TAP_TSK|PENETAPAN_TERSANGKA|SP2HP/.test(text)) {
    return 2;
  }
  return 2;
}

function resolveDisplayCodeBadge(canonCode, rawCode, title) {
  if (canonCode && CODE_TO_BADGE[canonCode]) {
    return CODE_TO_BADGE[canonCode];
  }
  const text = `${canonCode} ${rawCode} ${title}`.toUpperCase();
  if (/SPRIN_SIDIK_TAMBAHAN/.test(text)) return 'S-1.3';
  if (/SPGAS_SIDIK_TAMBAHAN/.test(text)) return 'S-1.4';
  if (/SPRIN_SIDIK/.test(text)) return 'S-1';
  if (/SPGAS_SIDIK/.test(text)) return 'S-1.2';
  if (/SPDP_LANJUTAN/.test(text)) return 'S-2.3';
  if (/KEMBALI_SPDP_P20|SPDP.*P20|SPDP.*P-20/.test(text)) return 'S-2.2';
  if (/SPDP_TERLAPOR|SPDP_TANPA_TERSANGKA/.test(text)) return 'S-2.1';
  if (/SPDP/.test(text)) return 'S-2';
  if (/PEMBERITAHUAN_TAP_TSK/.test(text)) return 'S-4.1';
  if (/TAP_TSK|PENETAPAN_TERSANGKA/.test(text)) return 'S-4';
  if (/SPRIN_KAP/.test(text)) return 'S-6';
  if (/SPRIN_HAN/.test(text)) return 'S-7';
  if (/40_KN|HAN_PU|PU/.test(text) && /PANJANG/.test(text)) return 'S-8';
  if (/KPN1|PN1|PN_1/.test(text) && /PANJANG/.test(text)) return 'S-8.5';
  if (/KPN2|PN2|PN_2/.test(text) && /PANJANG/.test(text)) return 'S-8.9';
  if (/SITA/.test(text)) return 'SP.Sita';
  if (/SPGL_SAKSI/.test(text)) return '5.1/5.2';
  if (/SPGL_TSK/.test(text)) return '5.1/5.2';
  if (rawCode && rawCode.length <= 16) return rawCode;
  if (canonCode) return canonCode.slice(0, 16);
  return 'MINDIK';
}

const BULAN_SINGKAT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

function formatShortIndoDate(isoStr) {
  const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return formatTanggalIndonesia(isoStr) || '-';
  const day = Number(m[3]);
  const monthIdx = Number(m[2]) - 1;
  const mon = BULAN_SINGKAT_ID[monthIdx] || m[2];
  return `${day} ${mon} ${m[1]}`;
}

function isPlaceholderTimeStr(val) {
  if (val === null || val === undefined) return true;
  const trimmed = String(val).trim();
  if (!trimmed) return true;
  // Tolak nilai tanpa digit (misal '.......', '..... WIB', '----', '...')
  if (!/\d/.test(trimmed)) return true;
  if (/^[.\s\u2026_\-:]+$/.test(trimmed)) return true;
  return false;
}

const EXPLICIT_TIME_KEYS = [
  'JAM_KAP', 'JAM_HAN', 'JAM_BA', 'JAM_SURAT', 'JAM_LEPAS_KAP',
  'JAM_HAN_PU', 'JAM_HAN_PN1', 'JAM_HAN_PN2', 'JAM_GELEDAH',
  'JAM_TANGGUH_HAN', 'JAM_CABUT_TANGGUH', 'JAM_ALIH_HAN',
  'JAM_BANTAR_HAN', 'JAM_CABUT_BANTAR', 'JAM_HAN_LANJUTAN',
  'JAM_HAN_LANJUT', 'JAM_KABUR', 'JAM_TAHAP_2', 'JAM_CARI_SAKSI',
  'JAM_BAWA_SAKSI', 'JAM_BAWA_TSK', 'JAM_BAWA_HADAP', 'JAM_BUNGKUS_BB',
  'JAM_CARI_DPO', 'JAM_SERAH_DIRI', 'JAM_SERAH_DIRI_DPO',
  'JAM_CARI_DPB', 'JAM_SERAH_DPB', 'JAM_BA_HAK', 'JAM_KLARIFIKASI',
  'JAM_LAPOR_VER', 'JAM_BAWA', 'WAKTU_MULAI', 'JAM_MULAI', 'JAM', 'jam', 'jam_ba'
];

function parseExplicitHourMinute(val) {
  if (isPlaceholderTimeStr(val)) return null;
  const raw = String(val).trim();
  const m = raw.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  // Tolak nilai default kosong/tidak terisi '00:00' atau '00.00'
  if (hours === 0 && minutes === 0) return null;
  return {
    hours,
    minutes,
    totalMinutes: hours * 60 + minutes,
    hhmm: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  };
}

/**
 * Mengekstrak jam pelaksanaan eksplisit dari meta_values / properti dokumen Mindik.
 * Menandai hasExplicitTime=true HANYA jika jam dokumen/BA benar-benar tercatat (bukan fallback created_at).
 */
export function extractDocumentTime(doc = {}, mvOverride = null) {
  const mv = mvOverride && typeof mvOverride === 'object' ? mvOverride : parseMetaValuesSafe(doc);
  const dynamicKeys = Object.keys(mv).filter(
    (k) => /^JAM_/i.test(k) || /_JAM$/i.test(k) || /WAKTU_BA/i.test(k)
  );
  const orderedKeys = [...new Set([...EXPLICIT_TIME_KEYS, ...dynamicKeys])];

  for (const key of orderedKeys) {
    const rawVal = mv[key] ?? mv[`${key}_TIME`] ?? doc[key];
    const parsed = parseExplicitHourMinute(rawVal);
    if (parsed) {
      const tz = String(mv.ZONA_WAKTU || mv.TIMEZONE || 'WITA').trim();
      return {
        hasExplicitTime: true,
        timeMinutes: parsed.totalMinutes,
        timeLabel: `${parsed.hhmm} ${tz}`
      };
    }
  }

  // Fallback aman hanya untuk tampilan drawer (tidak dihitung sebagai hasExplicitTime)
  if (doc?.created_at) {
    const d = new Date(doc.created_at);
    if (!Number.isNaN(d.getTime())) {
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return {
        hasExplicitTime: false,
        timeMinutes: null,
        timeLabel: `${hh}:${mm} WITA`
      };
    }
  }

  return {
    hasExplicitTime: false,
    timeMinutes: null,
    timeLabel: ''
  };
}

/**
 * Memformat label rentang waktu antar dua tindakan berurutan (mendukung selisih jam/menit di hari yang sama & lintas tengah malam).
 */
export function formatStepGapLabel(prevEv, currEv) {
  if (!prevEv || !currEv) return 'awal alur';
  const gapDays = diffIsoDays(prevEv.dateIso, currEv.dateIso);
  if (gapDays === null) return 'hari sama';

  const bothHaveTime =
    Boolean(prevEv.hasExplicitTime) &&
    Boolean(currEv.hasExplicitTime) &&
    typeof prevEv.timeMinutes === 'number' &&
    typeof currEv.timeMinutes === 'number';

  if (gapDays === 0) {
    if (bothHaveTime) {
      const diffMin = Math.abs(currEv.timeMinutes - prevEv.timeMinutes);
      if (diffMin === 0) return 'hari sama';
      if (diffMin < 60) return `hari sama (${diffMin} mnt)`;
      if (diffMin % 60 === 0) return `hari sama (${diffMin / 60} jam)`;
      return `hari sama (${Math.floor(diffMin / 60)}j ${diffMin % 60}m)`;
    }
    return 'hari sama';
  }

  if (gapDays === 1 && bothHaveTime) {
    const totalMin = 1440 - prevEv.timeMinutes + currEv.timeMinutes;
    if (totalMin > 0 && totalMin < 1440) {
      if (totalMin % 60 === 0) return `+1 hr (${totalMin / 60} jam)`;
      return `+1 hr (${Math.floor(totalMin / 60)}j ${totalMin % 60}m)`;
    }
    return '+1 hr';
  }

  if (gapDays > 0) return `+${gapDays} hr`;
  return `${gapDays} hr`;
}

function isPerSuspectDocument(canonCode, mv) {
  if (mv?.target_suspect_id || mv?.target_suspect_name || mv?.SELECTED_SUSPECT_ID) {
    return true;
  }
  return /TAP_TSK|PEMBERITAHUAN_TAP_TSK|SPGL_TSK|BAWA_TSK|SPRIN_KAP|SPGAS_KAP|LEPAS_KAP|PENANGKAPAN_KELUARGA|GELEDAH_BADAN|SPRIN_HAN|PENAHANAN_KELUARGA|PANJANG_HAN|TANGGUH|ALIH_JENIS|BANTAR|RAWAT_INAP|PENAHANAN_LANJUTAN|KELUAR_HAN|MELARIKAN_DIRI|DPO|BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA|BA_PEMULIHAN_HAK|BA_HAK_TSK/.test(
    canonCode
  );
}

function collectCaseSuspects(caseObj) {
  if (!caseObj || typeof caseObj !== 'object') return [];
  const rawPools = [
    ...(Array.isArray(caseObj.suspects) ? caseObj.suspects : []),
    ...(Array.isArray(caseObj.tersangka_list) ? caseObj.tersangka_list : []),
    ...(Array.isArray(caseObj.terlapor_list) ? caseObj.terlapor_list : []),
    ...(Array.isArray(caseObj.references?.tersangka_list) ? caseObj.references.tersangka_list : []),
    ...(Array.isArray(caseObj.references?.terlapor_list) ? caseObj.references.terlapor_list : [])
  ];
  const seen = new Map();
  for (const s of rawPools) {
    if (!s || typeof s !== 'object') continue;
    const nama = String(s.nama || s.nama_lengkap || s.name || '').trim();
    if (!nama || /^dalam\s*(lidik|penyelidikan)$/i.test(nama)) continue;
    const key = s.id ? `id:${s.id}` : `name:${nama.toUpperCase()}`;
    if (!seen.has(key)) {
      seen.set(key, {
        id: s.id ? String(s.id) : '',
        key,
        nama,
        status: s.status || 'tersangka',
        nik: s.nik || ''
      });
    }
  }
  return Array.from(seen.values());
}

/**
 * Bangun daftar kronologis tindakan Mindik untuk sebuah perkara beserta KPI dan status SLA.
 */
export function buildCaseTimelineEvents(caseObj, allDocuments = [], nowDate = new Date()) {
  if (!caseObj) {
    return {
      events: [],
      suspectsList: [],
      kpi: {
        activeStageLabel: 'Belum Dimulai',
        doneStagesCount: 0,
        totalDocs: 0,
        durationDaysSinceLp: '0 Hari',
        slaHeadline: 'Belum Ada Tindakan',
        slaSub: 'Belum ada dokumen Mindik terekam',
        slaTone: 'ok'
      }
    };
  }

  const suspectsList = collectCaseSuspects(caseObj);
  const safeDocs = Array.isArray(allDocuments) ? allDocuments : [];
  const todayIso = toIsoDateString(nowDate) || toIsoDateString(new Date());
  const lpDateIso =
    toIsoDateString(
      caseObj.tanggal_lp ||
        caseObj.tgl_lp ||
        caseObj.sprin_date ||
        caseObj.created_at
    ) || todayIso;

  // Deduplikasi arsip dokumen yang tertaut ke perkara ini
  const linkedMap = new Map();
  for (const doc of safeDocs) {
    if (!doc || typeof doc !== 'object') continue;
    if (!isDocumentLinkedToCase(doc, caseObj)) continue;
    const dedupKey = doc.id ? String(doc.id) : `${doc.template_code || ''}:${doc.doc_number || ''}:${doc.created_at || ''}`;
    if (!linkedMap.has(dedupKey)) {
      linkedMap.set(dedupKey, doc);
    }
  }
  const linkedDocs = Array.from(linkedMap.values());

  // Cari tanggal SP.Sidik sebagai pembanding aturan 7 hari SPDP
  let sprinSidikDateIso = toIsoDateString(caseObj.sprin_date || caseObj.references?.tgl_sprin_sidik || '');
  for (const d of linkedDocs) {
    const mv = parseMetaValuesSafe(d);
    const canon = toCanonicalMindikCode(d.template_code || mv.canonical_code || '', d.doc_title || '');
    if (canon === 'SPRIN_SIDIK' || canon === 'SPRIN_SIDIK_MORE_5') {
      const dIso = toIsoDateString(mv.tgl_surat || mv.TANGGAL_SURAT || d.tgl_surat || d.created_at);
      if (dIso && (!sprinSidikDateIso || dIso < sprinSidikDateIso)) {
        sprinSidikDateIso = dIso;
      }
    }
  }
  if (!sprinSidikDateIso) {
    sprinSidikDateIso = lpDateIso;
  }

  const rawEvents = linkedDocs.map((doc, rawIdx) => {
    const mv = parseMetaValuesSafe(doc);
    const rawCode = String(doc.template_code || doc.code || mv.template_code || mv.canonical_code || '').trim();
    const title = String(doc.doc_title || doc.title || mv.doc_title || rawCode || 'Dokumen Mindik').trim();
    const canon = toCanonicalMindikCode(rawCode, title);
    const stage = resolveStageForDoc(canon, rawCode, title);
    const codeBadge = resolveDisplayCodeBadge(canon, rawCode, title);
    const docNumber = getArchiveRowDocNumber(doc) || doc.doc_number || mv.NOMOR_SURAT || '-';

    const dateIso =
      toIsoDateString(
        mv.tgl_surat ||
          mv.TANGGAL_SURAT ||
          doc.tgl_surat ||
          doc.tanggal_surat ||
          doc.created_at
      ) || todayIso;

    const dateDisplay = formatTanggalIndonesia(dateIso) || dateIso;
    const dateShortDisplay = formatShortIndoDate(dateIso);
    const { hasExplicitTime, timeMinutes, timeLabel } = extractDocumentTime(doc, mv);
    const createdTs = doc.created_at ? new Date(doc.created_at).getTime() : 0;

    const isPerSuspect = isPerSuspectDocument(canon, mv);
    const rawSuspectName = String(
      mv.target_suspect_name ||
        mv.NAMA_TERSANGKA_TUNGGAL ||
        (isPerSuspect ? mv.NAMA_TERSANGKA : '') ||
        ''
    ).replace(/\s+Dkk$/i, '').trim();
    const rawSuspectId = String(mv.target_suspect_id || mv.SELECTED_SUSPECT_ID || '').trim();
    const scope = isPerSuspect && rawSuspectName ? rawSuspectName : 'Induk Perkara';

    const officer = String(
      mv.PENYIDIK_PENANGAN_NAMA ||
        mv.PENYIDIK_1_NAMA ||
        mv.PENYIDIK_NAMA ||
        caseObj.penyidik_penangan_nama ||
        caseObj.investigators?.[0]?.nama ||
        '-'
    ).trim() || '-';

    const dayFromLp = diffIsoDays(lpDateIso, dateIso) ?? 0;

    // Evaluasi SLA & batas waktu
    let deadline = '-';
    let sla = dayFromLp === 0 ? 'Hari H' : dayFromLp > 0 ? `H+${dayFromLp}` : `H${dayFromLp}`;
    let slaTone = 'ok';
    let slaDetail = `Diterbitkan ${dayFromLp === 0 ? 'pada hari LP' : `${Math.abs(dayFromLp)} hari ${dayFromLp >= 0 ? 'setelah' : 'sebelum'} LP`}.`;

    const upperAll = `${canon} ${rawCode} ${title}`.toUpperCase();

    if (/SPRIN_KAP|PENANGKAPAN/.test(upperAll) && !/LEPAS|KELUARGA/.test(upperAll)) {
      const startKap = toIsoDateString(mv.TANGGAL_MULAI_KAP || mv.TANGGAL_PENANGKAPAN || dateIso) || dateIso;
      const endKap =
        toIsoDateString(mv.MASA_BERLAKU || mv.TANGGAL_AKHIR_KAP || mv.TANGGAL_BERLAKU) ||
        addDaysToIsoDate(startKap, 1);
      deadline = `${formatTanggalIndonesia(startKap)} s.d. ${formatTanggalIndonesia(endKap)}`;
      sla = '1×24 Jam KUHAP';
      slaTone = 'ok';
      slaDetail = `Batas penangkapan 1×24 jam berlaku s.d. ${formatTanggalIndonesia(endKap)}.`;
    } else if (/PANJANG_HAN|SPRIN_HAN/.test(upperAll) && !/MINTA_|KELUARGA/.test(upperAll)) {
      let endHanIso = '';
      let durLabel = '20 Hari';
      if (/PN2|KPN2|PN_2/.test(upperAll)) {
        endHanIso = toIsoDateString(mv.TGL_AKHIR_HAN_PN2 || mv.TANGGAL_AKHIR_HAN || mv.MASA_BERLAKU);
        if (!endHanIso) {
          const st = toIsoDateString(mv.TGL_MULAI_JANG_HAN_PN2 || dateIso) || dateIso;
          endHanIso = addDaysToIsoDate(st, 29);
        }
        durLabel = '30 Hari KPN 2';
      } else if (/PN1|KPN1|PN_1/.test(upperAll)) {
        endHanIso = toIsoDateString(mv.TGL_AKHIR_HAN_PN1 || mv.TANGGAL_AKHIR_HAN || mv.MASA_BERLAKU);
        if (!endHanIso) {
          const st = toIsoDateString(mv.TGL_MULAI_JANG_HAN_PN1 || dateIso) || dateIso;
          endHanIso = addDaysToIsoDate(st, 29);
        }
        durLabel = '30 Hari KPN 1';
      } else if (/40_KN|HAN_PU|PU/.test(upperAll)) {
        endHanIso = toIsoDateString(mv.TGL_AKHIR_HAN_PU || mv.TANGGAL_AKHIR_HAN || mv.MASA_BERLAKU);
        if (!endHanIso) {
          const st = toIsoDateString(mv.TGL_MULAI_JANG_HAN_PU || dateIso) || dateIso;
          endHanIso = addDaysToIsoDate(st, 39);
        }
        durLabel = '40 Hari PU';
      } else {
        endHanIso = toIsoDateString(mv.TANGGAL_AKHIR_HAN || mv.TANGGAL_AKHIR_HAN_PENYIDIK || mv.MASA_BERLAKU);
        if (!endHanIso) {
          const st = toIsoDateString(mv.TANGGAL_MULAI_HAN || dateIso) || dateIso;
          endHanIso = addDaysToIsoDate(st, 19);
        }
        durLabel = '20 Hari Penyidik';
      }

      if (endHanIso) {
        deadline = `s.d. ${formatTanggalIndonesia(endHanIso)}`;
        const remDays = diffIsoDays(todayIso, endHanIso);
        if (remDays !== null) {
          if (remDays < 0) {
            sla = 'Melewati Batas';
            slaTone = 'warn';
            slaDetail = `Masa penahanan (${durLabel}) berakhir ${Math.abs(remDays)} hari lalu (${formatTanggalIndonesia(endHanIso)}).`;
          } else if (remDays <= 7) {
            sla = `Sisa ${remDays} Hari!`;
            slaTone = 'warn';
            slaDetail = `Segera proses perpanjangan/pelimpahan — masa ${durLabel} tersisa ${remDays} hari (${formatTanggalIndonesia(endHanIso)}).`;
          } else {
            sla = `Sisa ${remDays} Hari`;
            slaTone = 'ok';
            slaDetail = `Masa penahanan (${durLabel}) berlaku aman s.d. ${formatTanggalIndonesia(endHanIso)}.`;
          }
        }
      }
    } else if (/SPDP/.test(upperAll) && !/KEMBALI|P20|P-20|LANJUTAN/.test(upperAll)) {
      const spdpLag = Math.max(0, diffIsoDays(sprinSidikDateIso, dateIso) ?? 0);
      deadline = `Maks 7 Hr SP.Sidik (${formatTanggalIndonesia(addDaysToIsoDate(sprinSidikDateIso, 7))})`;
      if (spdpLag <= 7) {
        sla = `SPDP +${spdpLag} Hr (<=7 Hr)`;
        slaTone = 'ok';
        slaDetail = `SPDP dikirim ${spdpLag} hari setelah SP.Sidik (memenuhi ketentuan <= 7 hari KUHAP).`;
      } else {
        sla = `SPDP +${spdpLag} Hr (>7 Hr)`;
        slaTone = 'warn';
        slaDetail = `SPDP diterbitkan ${spdpLag} hari setelah SP.Sidik (melebihi ambang 7 hari KUHAP).`;
      }
    }

    return {
      id: doc.id ? String(doc.id) : `tl-${rawIdx}-${canon}`,
      code: codeBadge,
      canonicalCode: canon,
      stage,
      stageLabel: STAGE_LABELS[stage] || STAGE_LABELS[2],
      stageTag: `T${stage} • ${(STAGE_SHORT_LABELS[stage] || 'MINDIK').toUpperCase()}`,
      title,
      doc_number: docNumber,
      dateIso,
      dateDisplay,
      dateShortDisplay,
      hasExplicitTime,
      timeMinutes,
      timeLabel,
      scope,
      isCaseLevel: scope === 'Induk Perkara',
      suspectId: rawSuspectId,
      suspectName: rawSuspectName,
      officer,
      deadline,
      sla,
      slaTone,
      slaDetail,
      dayFromLp,
      createdTs: Number.isNaN(createdTs) ? 0 : createdTs,
      fileUrl: doc.file_url || doc.docx_url || null
    };
  });

  // Urutkan kronologis terlama -> terbaru (prioritaskan jam eksplisit pada tanggal sama)
  rawEvents.sort((a, b) => {
    if (a.dateIso !== b.dateIso) return a.dateIso < b.dateIso ? -1 : 1;
    if (a.hasExplicitTime && b.hasExplicitTime && a.timeMinutes !== b.timeMinutes) {
      return a.timeMinutes - b.timeMinutes;
    }
    if (a.createdTs !== b.createdTs) return a.createdTs - b.createdTs;
    if (a.stage !== b.stage) return a.stage - b.stage;
    return a.title.localeCompare(b.title);
  });

  const events = rawEvents.map((ev, idx) => {
    const prev = idx > 0 ? rawEvents[idx - 1] : null;
    const gapFromPrev = idx === 0 ? 'awal alur' : formatStepGapLabel(prev, ev);
    return {
      ...ev,
      globalIndex: idx + 1,
      codeTag: `#${String(idx + 1).padStart(2, '0')} · ${ev.code}`,
      gapFromPrev
    };
  });

  // Hitung ringkasan KPI pimpinan
  const uniqueStages = new Set(events.map((e) => e.stage));
  const highestStage = events.length > 0 ? Math.max(...events.map((e) => e.stage)) : 0;
  const activeStageLabel = highestStage ? STAGE_LABELS[highestStage] : 'Belum Dimulai';
  const durationDaysNum = Math.max(0, diffIsoDays(lpDateIso, todayIso) ?? 0);

  const warnEvents = events.filter((e) => e.slaTone === 'warn');
  let slaHeadline = 'Tepat Waktu';
  let slaSub = events.length > 0 ? 'Seluruh batas waktu terkendali' : 'Menunggu penerbitan dokumen pertama';
  let slaTone = 'ok';

  if (warnEvents.length > 0) {
    // Prioritaskan peringatan penahanan yang paling akhir
    const hanWarn = [...warnEvents].reverse().find((e) => /PANJANG_HAN|SPRIN_HAN/.test(e.canonicalCode));
    const chosenWarn = hanWarn || warnEvents[warnEvents.length - 1];
    slaHeadline = chosenWarn.sla;
    slaSub = `${chosenWarn.code} • ${chosenWarn.scope}`;
    slaTone = 'warn';
  } else if (events.length > 0) {
    const latestHanOk = [...events].reverse().find((e) => /PANJANG_HAN|SPRIN_HAN/.test(e.canonicalCode));
    if (latestHanOk) {
      slaHeadline = latestHanOk.sla;
      slaSub = `Penahanan ${latestHanOk.deadline}`;
    }
  }

  const headerOfficer =
    String(
      caseObj.penyidik_penangan_nama ||
        caseObj.penyidik_penangan ||
        caseObj.investigators?.[0]?.nama ||
        caseObj.investigators?.[0]?.name ||
        events.find((e) => e.officer && e.officer !== '-')?.officer ||
        '-'
    ).trim() || '-';

  return {
    events,
    suspectsList,
    lpDateIso,
    headerOfficer,
    kpi: {
      activeStageLabel,
      doneStagesCount: uniqueStages.size,
      totalDocs: events.length,
      durationDaysSinceLp: `${durationDaysNum} Hari`,
      slaHeadline,
      slaSub,
      slaTone
    }
  };
}

/**
 * Menghitung koordinat S-curve berbelok (serpentine) untuk daftar node timeline.
 * Baris genap: Kiri -> Kanan, Baris ganjil: Kanan -> Kiri.
 */
export function computeSerpentineLayout(
  items = [],
  {
    cols = 5,
    width = 1280,
    topY = 178,
    rowH = 212,
    xEdge = 28,
    xTurnInset = 68,
    startX = 180,
    endX = 1100,
    turnR = 40,
    bottomPadding = 58,
    entryX = null,
    endStub = 0
  } = {}
) {
  const safeItems = Array.isArray(items) ? items : [];
  const safeCols = Math.max(1, cols);
  if (safeItems.length === 0) {
    return {
      nodes: [],
      pathD: '',
      startPoint: null,
      endPoint: null,
      totalRows: 0,
      svgWidth: width,
      svgHeight: topY + bottomPadding,
      turnArcs: []
    };
  }

  const colStep = safeCols > 1 ? (endX - startX) / (safeCols - 1) : 0;
  const totalRows = Math.ceil(safeItems.length / safeCols);
  const rTurn = Math.min(turnR, Math.max(12, Math.floor(rowH / 2) - 4));
  const rightTurnX = Math.max(endX + 40, width - xEdge);
  const leftTurnX = Math.min(startX - 40, xEdge);

  const nodes = safeItems.map((item, idx) => {
    const row = Math.floor(idx / safeCols);
    const colInRow = idx % safeCols;
    const isEvenRow = row % 2 === 0;
    const visCol = isEvenRow ? colInRow : safeCols - 1 - colInRow;
    const x = safeCols === 1 ? (startX + endX) / 2 : startX + visCol * colStep;
    const y = topY + row * rowH;

    return {
      item,
      localIndex: idx,
      row,
      col: colInRow,
      visCol,
      isEvenRow,
      dir: isEvenRow ? 1 : -1,
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1))
    };
  });

  // Susun path SVG kontinu melewati seluruh baris & belokan U-turn mulus
  const startEntryX =
    typeof entryX === 'number'
      ? entryX
      : Math.max(xEdge + 8, nodes[0].x - Math.min(58, xTurnInset));
  const parts = [`M ${startEntryX} ${nodes[0].y}`];
  const turnArcs = [];

  for (let row = 0; row < totalRows; row++) {
    const isEvenRow = row % 2 === 0;
    const rowNodes = nodes.filter((n) => n.row === row);
    const rowY = topY + row * rowH;
    const lastNodeInRow = rowNodes[rowNodes.length - 1];
    const hasNextRow = row < totalRows - 1;

    if (!hasNextRow) {
      const stopX =
        endStub > 0
          ? isEvenRow
            ? Math.min(width - xEdge - 8, lastNodeInRow.x + endStub)
            : Math.max(xEdge + 8, lastNodeInRow.x - endStub)
          : lastNodeInRow.x;
      parts.push(`L ${stopX} ${rowY}`);
      break;
    }

    const nextRowY = topY + (row + 1) * rowH;
    if (isEvenRow) {
      // Kiri -> Kanan lalu U-turn kanan turun ke baris berikutnya
      parts.push(`L ${rightTurnX - rTurn} ${rowY}`);
      parts.push(`Q ${rightTurnX} ${rowY} ${rightTurnX} ${rowY + rTurn}`);
      parts.push(`L ${rightTurnX} ${nextRowY - rTurn}`);
      parts.push(`Q ${rightTurnX} ${nextRowY} ${rightTurnX - rTurn} ${nextRowY}`);
      turnArcs.push({
        row,
        side: 'right',
        x: rightTurnX,
        y1: rowY,
        y2: nextRowY,
        midY: Number(((rowY + nextRowY) / 2).toFixed(1)),
        fromNode: lastNodeInRow,
        toNode: nodes.find((n) => n.row === row + 1 && n.col === 0) || null
      });
    } else {
      // Kanan -> Kiri lalu U-turn kiri turun ke baris berikutnya
      parts.push(`L ${leftTurnX + rTurn} ${rowY}`);
      parts.push(`Q ${leftTurnX} ${rowY} ${leftTurnX} ${rowY + rTurn}`);
      parts.push(`L ${leftTurnX} ${nextRowY - rTurn}`);
      parts.push(`Q ${leftTurnX} ${nextRowY} ${leftTurnX + rTurn} ${nextRowY}`);
      turnArcs.push({
        row,
        side: 'left',
        x: leftTurnX,
        y1: rowY,
        y2: nextRowY,
        midY: Number(((rowY + nextRowY) / 2).toFixed(1)),
        fromNode: lastNodeInRow,
        toNode: nodes.find((n) => n.row === row + 1 && n.col === 0) || null
      });
    }
  }

  const lastNode = nodes[nodes.length - 1];
  const finalEndX =
    endStub > 0
      ? lastNode.isEvenRow
        ? Math.min(width - xEdge - 8, lastNode.x + endStub)
        : Math.max(xEdge + 8, lastNode.x - endStub)
      : lastNode.x;
  const svgHeight = topY + (totalRows - 1) * rowH + bottomPadding;

  return {
    nodes,
    pathD: parts.join(' '),
    startPoint: { x: startEntryX, y: nodes[0].y },
    endPoint: { x: Number(finalEndX.toFixed(1)), y: lastNode.y },
    topY,
    totalRows,
    svgWidth: width,
    svgHeight,
    height: svgHeight,
    turnArcs
  };
}

/**
 * Memecah daftar peristiwa timeline menjadi halaman-halaman PDF Landscape F4
 * (maksimal 15 tindakan / 3 baris x 5 kolom per halaman) tanpa kehilangan indeks global.
 */
export function paginateTimelineForPdf(events = [], maxPerPage = 15) {
  const safeEvents = Array.isArray(events) ? events : [];
  const cap = Math.max(1, maxPerPage);

  if (safeEvents.length === 0) {
    return [
      {
        pageNumber: 1,
        totalPages: 1,
        isFirstPage: true,
        isLastPage: true,
        items: []
      }
    ];
  }

  const totalPages = Math.ceil(safeEvents.length / cap);
  const pages = [];

  for (let p = 0; p < totalPages; p++) {
    const slice = safeEvents.slice(p * cap, (p + 1) * cap).map((ev, localIdx) => ({
      ...ev,
      globalIndex: ev.globalIndex || p * cap + localIdx + 1
    }));
    pages.push({
      pageNumber: p + 1,
      totalPages,
      isFirstPage: p === 0,
      isLastPage: p === totalPages - 1,
      items: slice
    });
  }

  return pages;
}
