import { supabase } from '../supabaseClient.js';
import {
  formatTanggalIndonesia,
  toIsoDateString,
  addDaysToIsoDate
} from '../services/mindikCoreUtils.js';

export const HANDLING_GUIDE_STORAGE_PREFIX = 'emindik_handling_guide_';

export const GUIDE_SCENARIOS = {
  SERAHAN_1_HARI: {
    id: 'SERAHAN_1_HARI',
    label: 'Penanganan Cepat 1 Hari — Serahan Tim Lapangan',
    shortLabel: 'Serahan 1 Hari',
    badge: '12 Langkah • Fase A–E',
    description:
      'Alur serahan tim lapangan sejak LP & Lidik, Gelar Naik Sidik, minimal 2 BAP Saksi, Gelar Tap Tersangka, SP.Kap & Geledah, Hak & BAP Tersangka, SP.Han (<24 jam), hingga SPDP & Persetujuan Sita PN.'
  },
  TERTANGKAP_TANGAN: {
    id: 'TERTANGKAP_TANGAN',
    label: 'Tertangkap Tangan — Pasal 95 ayat (4) KUHAP 2025',
    shortLabel: 'Tertangkap Tangan',
    badge: 'Pasal 95(4) • Tanpa SP.Kap Awal',
    description:
      'Prosedur tertangkap tangan: Pengamanan & BA Tangkap di TKP (T0), Geledah & Sita BB di TKP, LP Model A, SP.Sidik, Min. 2 BAP Saksi, S.Tap Tsk (tanpa gelar wajib), Hak & BAP Tsk, SP.Han (<24 jam), SPDP & Persetujuan Sita.'
  },
  TAMBAHAN_TERSANGKA: {
    id: 'TAMBAHAN_TERSANGKA',
    label: 'Tambahan / Pengembangan Tersangka Baru',
    shortLabel: 'Pengembangan Tsk',
    badge: '7 Langkah • Blok Tsk Baru',
    description:
      'Blok alur pengembangan tersangka baru pada perkara berjalan: BAP Saksi/Terlapor Tambahan, Gelar Tap Tsk, S.Tap Tsk & S-4.1, SP.Kap & Geledah, Hak & BAP Tsk, SP.Han, hingga pemberitahuan susulan ke PU.'
  }
};

export const GUIDE_SCENARIO_LIST = Object.values(GUIDE_SCENARIOS);

const SHORT_BULAN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Mengambil tanggal hari ini format ISO lokal 'YYYY-MM-DD'.
 */
export function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalisasi string jam ke 'HH:MM'. Mengembalikan '' bila tidak valid saat strict=true.
 */
export function normalizeClockHHMM(rawTime, fallback = '08:00', strict = false) {
  const s = String(rawTime || '')
    .replace(/\s*(WITA|WIB|WIT)\s*$/i, '')
    .trim();
  const m = s.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!m) return strict ? '' : fallback;
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (isNaN(hh) || isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return strict ? '' : fallback;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Konversi tanggal ISO ('YYYY-MM-DD') & jam ('HH:MM') ke Date lokal tanpa bias UTC.
 */
export function parseLocalDateTime(dateIso, timeStr = '08:00') {
  const iso = toIsoDateString(dateIso) || getLocalTodayIso();
  const mDate = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const hhmm = normalizeClockHHMM(timeStr, '08:00', false);
  const [hh, mm] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (!mDate) return new Date();
  return new Date(
    parseInt(mDate[1], 10),
    parseInt(mDate[2], 10) - 1,
    parseInt(mDate[3], 10),
    hh,
    mm,
    0,
    0
  );
}

/**
 * Mengekstrak parts tanggal & waktu dari objek Date lokal.
 */
export function formatDateObjParts(dt) {
  if (!(dt instanceof Date) || isNaN(dt.getTime())) {
    return formatDateObjParts(new Date());
  }
  const y = dt.getFullYear();
  const mNum = dt.getMonth() + 1;
  const dNum = dt.getDate();
  const hh = dt.getHours();
  const mm = dt.getMinutes();
  const dateIso = `${y}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
  const time = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const shortDate = `${dNum} ${SHORT_BULAN[mNum - 1] || ''} ${y}`;
  const fullIndo = formatTanggalIndonesia(dateIso) || shortDate;
  return {
    date: dt,
    ts: dt.getTime(),
    dateIso,
    time,
    hour: hh,
    minute: mm,
    shortDate,
    fullIndo,
    displayShort: `${shortDate}, ${time} WITA`,
    displayFull: `${fullIndo}, ${time} WITA`
  };
}

function addMinutesToDate(dt, minutes) {
  return new Date(dt.getTime() + Number(minutes || 0) * 60000);
}

/**
 * Menjaga waktu Hak & BAP Tersangka minimal pukul 09.00 pagi bila penangkapan terjadi dini hari (00:00–05:59).
 */
function computeRightsAndBapDateTime(kapDate) {
  const plus6Hours = addMinutesToDate(kapDate, 6 * 60);
  const kapHour = kapDate.getHours();
  if (kapHour >= 0 && kapHour < 6 && plus6Hours.getHours() < 9) {
    const nineAm = new Date(
      kapDate.getFullYear(),
      kapDate.getMonth(),
      kapDate.getDate(),
      9,
      0,
      0,
      0
    );
    if (nineAm.getTime() > plus6Hours.getTime()) {
      return nineAm;
    }
  }
  return plus6Hours;
}

/**
 * Menjaga waktu Penahanan (+4 jam setelah BAP Tsk) agar ketat < T_kap + 20 jam.
 */
function computeDetentionDateTime(kapDate, bapTskDate) {
  const ideal = addMinutesToDate(bapTskDate, 4 * 60);
  const strictCap = addMinutesToDate(kapDate, 19 * 60 + 45);
  if (ideal.getTime() <= strictCap.getTime()) {
    return ideal;
  }
  // Pertahankan minimal +30 menit sesudah BAP bila jarak sangat sempit
  const minAfterBap = addMinutesToDate(bapTskDate, 30);
  return strictCap.getTime() >= minAfterBap.getTime() ? strictCap : minAfterBap;
}

/**
 * Menentukan pukul 08:00 pagi hari berikutnya setelah langkah terakhir agar urutan kronologis selalu valid.
 */
function computeNextMorning0800(t0Date, prevDate) {
  const dayAfterT0 = new Date(
    t0Date.getFullYear(),
    t0Date.getMonth(),
    t0Date.getDate() + 1,
    8,
    0,
    0,
    0
  );
  if (dayAfterT0.getTime() > prevDate.getTime()) {
    return dayAfterT0;
  }
  const dayAfterPrev = new Date(
    prevDate.getFullYear(),
    prevDate.getMonth(),
    prevDate.getDate() + 1,
    8,
    0,
    0,
    0
  );
  return dayAfterPrev;
}

function buildWitnessOutputsList(prefix, witnessCount) {
  const count = Math.max(2, Math.min(10, Number(witnessCount) || 2));
  const list = [];
  for (let i = 1; i <= count; i += 1) {
    list.push(`${prefix} ${i}`);
  }
  return list;
}

/**
 * Menyusun array 7 langkah blok Pengembangan / Tambahan Tersangka Baru.
 */
export function createExtraSuspectBlock(
  suspectName = 'Tersangka Baru',
  startDateIso = getLocalTodayIso(),
  startTime = '08:00',
  blockIndex = 1
) {
  const cleanName = String(suspectName || 'Tersangka Baru').trim() || 'Tersangka Baru';
  const cleanIso = toIsoDateString(startDateIso) || getLocalTodayIso();
  const cleanTime = normalizeClockHHMM(startTime, '08:00', false);
  const t0 = parseLocalDateTime(cleanIso, cleanTime);

  const t1 = t0;
  const t2 = addMinutesToDate(t1, 45);
  const t3 = addMinutesToDate(t2, 15);
  const t4 = addMinutesToDate(t3, 15); // T_kap
  const t5 = computeRightsAndBapDateTime(t4);
  const t6 = computeDetentionDateTime(t4, t5);
  const t7 = computeNextMorning0800(t0, t6);

  const prefix = `extra-${Date.now()}-${blockIndex}`;
  const blockLabel = `PENGEMBANGAN TSK (${cleanName.toUpperCase()})`;

  const makeStep = (order, dt, stepType, activity, outputsText, copies, kuhapRule) => {
    const p = formatDateObjParts(dt);
    return {
      id: `${prefix}-s${order}`,
      order,
      blockType: 'extra_suspect',
      phase: 'DEV',
      phaseTitle: blockLabel,
      stepType,
      date: p.dateIso,
      time: p.time,
      endTime: '',
      timezone: 'WITA',
      activity,
      outputsText,
      copies,
      kuhapRule,
      notes: '',
      completed: false,
      completedAt: ''
    };
  };

  return {
    id: prefix,
    suspectName: cleanName,
    startDateIso: cleanIso,
    startTime: cleanTime,
    steps: [
      makeStep(
        1,
        t1,
        'EXTRA_BAP_SAKSI',
        `BAP Saksi & Terlapor Tambahan (${cleanName})`,
        'BAP Saksi Tambahan, BAP Terlapor/Konfrontasi',
        '3 Rkp',
        'Pemenuhan minimal 2 alat bukti keterlibatan tersangka baru sebelum Gelar Tap Tsk.'
      ),
      makeStep(
        2,
        t2,
        'EXTRA_GELAR_TAP_TSK',
        `Gelar Perkara Penetapan Tersangka (${cleanName})`,
        'LHGP Penetapan Tersangka Tambahan',
        '1 Rkp',
        'Wajib dilaksanakan setelah BAP Saksi tambahan sebelum menerbitkan S.Tap Tsk.'
      ),
      makeStep(
        3,
        t3,
        'EXTRA_TAP_TSK',
        `Penetapan & Pemberitahuan Tersangka (${cleanName})`,
        'S.Tap Tsk (S-4), Pemberitahuan Tap Tsk (S-4.1)',
        '6 / 3 Rkp',
        'Pemberitahuan S-4.1 kepada Tersangka dan Penuntut Umum wajib <= 1 hari.'
      ),
      makeStep(
        4,
        t4,
        'EXTRA_KAP_GELEDAH',
        `Penangkapan, Geledah Badan & Tembusan Keluarga (${cleanName})`,
        'SP.Kap (S-6), BA Penangkapan (S-6.3), SP.Dah & BA Geledah Badan (S-6.6/6.7), Pemberitahuan Keluarga (S-6.8)',
        '7 / 3 Rkp',
        'Batas penangkapan 1x24 jam; BA Geledah <= 2 hari; tembusan keluarga wajib <= 1x24 jam.'
      ),
      makeStep(
        5,
        t5,
        'EXTRA_HAK_BAP_TSK',
        `Pemenuhan Hak Tersangka, PH, BAP Tsk & CCTV (${cleanName})`,
        'BA Hak Tsk Pasal 142 (S-38.3), Penunjukan/BA Tolak PH, BAP Tsk, BA CCTV Pasal 30 (S-38.3)',
        '3 Rkp',
        'Wajib membacakan 17 hak tersangka dan menawarkan pendampingan Advokat sebelum BAP Tsk.'
      ),
      makeStep(
        6,
        t6,
        'EXTRA_HAN',
        `Penahanan & Tembusan Keluarga (${cleanName})`,
        'SP.Han (S-7), BA Penahanan, Pemberitahuan Penahanan Keluarga (S-7.4/S-7.5)',
        '10 / 3 Rkp',
        'Wajib terbit sebelum 1x24 jam penangkapan berakhir; keluarga <= 1x24 jam; masa penahanan Penyidik 20 hari.'
      ),
      makeStep(
        7,
        t7,
        'EXTRA_SPDP_PU',
        `Pemberitahuan Susulan / SPDP ke PU (${cleanName})`,
        'SPDP Susulan / Surat Pemberitahuan Tersangka Baru ke PU (S-2)',
        '8 / 3 Rkp',
        'Pengiriman pemberitahuan susulan/SPDP ke Penuntut Umum (<= 7 hari apabila SPDP baru).'
      )
    ]
  };
}

/**
 * Generator jadwal otomatis 3 skenario panduan alur KUHAP 2025.
 */
export function buildScenarioGuideData({
  scenario = 'SERAHAN_1_HARI',
  startDateIso = getLocalTodayIso(),
  startTime = '08:00',
  witnessCount = 2,
  suspectName = '',
  existingSteps = []
} = {}) {
  const cleanScenario = GUIDE_SCENARIOS[scenario] ? scenario : 'SERAHAN_1_HARI';
  const cleanIso = toIsoDateString(startDateIso) || getLocalTodayIso();
  const cleanTime = normalizeClockHHMM(startTime, '08:00', false);
  const wCount = Math.max(2, Math.min(10, Number(witnessCount) || 2));
  const cleanSuspect = String(suspectName || '').trim();
  const t0 = parseLocalDateTime(cleanIso, cleanTime);

  const prevStateByType = new Map();
  if (Array.isArray(existingSteps)) {
    existingSteps.forEach((st) => {
      if (st?.stepType) {
        prevStateByType.set(st.stepType, {
          completed: Boolean(st.completed),
          completedAt: st.completedAt || '',
          notes: st.notes || ''
        });
      }
    });
  }

  const createStep = ({
    order,
    phase,
    phaseTitle,
    stepType,
    dt,
    endDt = null,
    activity,
    outputsText,
    copies,
    kuhapRule
  }) => {
    const startP = formatDateObjParts(dt);
    const endP = endDt ? formatDateObjParts(endDt) : null;
    const prevMeta = prevStateByType.get(stepType);
    return {
      id: `step-${cleanScenario.toLowerCase()}-${order}`,
      order,
      blockType: 'main',
      phase,
      phaseTitle,
      stepType,
      date: startP.dateIso,
      time: startP.time,
      endTime: endP ? endP.time : '',
      timezone: 'WITA',
      activity,
      outputsText,
      copies,
      kuhapRule,
      notes: prevMeta?.notes || '',
      completed: prevMeta?.completed || false,
      completedAt: prevMeta?.completedAt || ''
    };
  };

  let steps = [];
  const witnessBapList = buildWitnessOutputsList('BAP Saksi', wCount).join(', ');
  const witnessBaiList = buildWitnessOutputsList('BAI Saksi', wCount).join(', ');

  if (cleanScenario === 'SERAHAN_1_HARI') {
    const t1 = t0;
    const t2Start = addMinutesToDate(t1, 15);
    const t2End = addMinutesToDate(t1, (wCount + 1) * 30);
    const t3 = addMinutesToDate(t2End, 45);
    const t4 = addMinutesToDate(t3, 10);
    const t5 = addMinutesToDate(t4, 10);
    const t6 = addMinutesToDate(t5, 15);
    const t7 = addMinutesToDate(t6, 15);
    const t8 = addMinutesToDate(t7, 15); // T_kap
    const t9 = addMinutesToDate(t8, 15);
    const t10 = computeRightsAndBapDateTime(t8); // T_bap_tsk
    const t11 = computeDetentionDateTime(t8, t10);
    const t12 = computeNextMorning0800(t0, t11);

    steps = [
      createStep({
        order: 1,
        phase: 'A',
        phaseTitle: 'FASE A — LP & PENYELIDIKAN AWAL',
        stepType: 'LP_LIDIK',
        dt: t1,
        activity: 'Penerimaan LP & Administrasi Lidik',
        outputsText: 'LP Model A/B, SP.Lidik (A.5), SP.Gas Lidik',
        copies: '8 / 2 Rkp',
        kuhapRule: 'Penomoran LP & penerbitan SP.Lidik / SP.Gas Lidik sebagai dasar tindakan penyelidikan.'
      }),
      createStep({
        order: 2,
        phase: 'A',
        phaseTitle: 'FASE A — LP & PENYELIDIKAN AWAL',
        stepType: 'KLARIFIKASI_LIDIK',
        dt: t2Start,
        endDt: t2End,
        activity: `Klarifikasi / Interogasi Awal (${wCount} Saksi + Terlapor)`,
        outputsText: `${witnessBaiList}, BAI Terlapor`,
        copies: '1 Rkp',
        kuhapRule: 'Pengumpulan keterangan awal dalam rangka menemukan peristiwa pidana.'
      }),
      createStep({
        order: 3,
        phase: 'B',
        phaseTitle: 'FASE B — NAIK SIDIK & PEMENUHAN >= 2 ALAT BUKTI',
        stepType: 'GELAR_NAIK_SIDIK',
        dt: t3,
        activity: 'Gelar Perkara Naik Sidik',
        outputsText: 'LHGP Naik Sidik',
        copies: '1 Rkp',
        kuhapRule: 'Wajib dilaksanakan sebelum penerbitan SP.Sidik untuk menentukan status ke penyidikan.'
      }),
      createStep({
        order: 4,
        phase: 'B',
        phaseTitle: 'FASE B — NAIK SIDIK & PEMENUHAN >= 2 ALAT BUKTI',
        stepType: 'SIDIK_SITA',
        dt: t4,
        activity: 'Administrasi Penyidikan & Perintah Sita',
        outputsText: 'SP.Sidik (S-1), SP.Gas Sidik (S-1.2), SP.Sita (S-16)',
        copies: '4 Rkp',
        kuhapRule: 'Mulai hitung batas pengiriman SPDP <= 7 hari kepada Penuntut Umum.'
      }),
      createStep({
        order: 5,
        phase: 'B',
        phaseTitle: 'FASE B — NAIK SIDIK & PEMENUHAN >= 2 ALAT BUKTI',
        stepType: 'BAP_SAKSI_SITA',
        dt: t5,
        activity: `BAP Saksi (Minimal 2 Orang) & Penyitaan BB Awal`,
        outputsText: `${witnessBapList}, BA Sita & Tanda Terima BB`,
        copies: '3–4 Rkp',
        kuhapRule: 'Wajib tuntas SEBELUM Gelar Tap Tsk sebagai pemenuhan >= 2 alat bukti; mulai hitung Persetujuan Sita PN <= 5 hari.'
      }),
      createStep({
        order: 6,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA, PENANGKAPAN & GELEDAH BADAN',
        stepType: 'GELAR_TAP_TSK',
        dt: t6,
        activity: 'Gelar Perkara Penetapan Tersangka',
        outputsText: 'LHGP Tap Tsk',
        copies: '1 Rkp',
        kuhapRule: 'Wajib dilaksanakan setelah minimal 2 alat bukti terpenuhi dan sebelum S.Tap Tsk terbit.'
      }),
      createStep({
        order: 7,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA, PENANGKAPAN & GELEDAH BADAN',
        stepType: 'TAP_TSK',
        dt: t7,
        activity: `Penetapan & Pemberitahuan Tersangka${cleanSuspect ? ` (${cleanSuspect})` : ''}`,
        outputsText: 'S.Tap Tsk (S-4), Pemberitahuan Tap Tsk (S-4.1)',
        copies: '6 / 3 Rkp',
        kuhapRule: 'Pemberitahuan S-4.1 kepada Tersangka & Penuntut Umum wajib paling lambat <= 1 hari.'
      }),
      createStep({
        order: 8,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA, PENANGKAPAN & GELEDAH BADAN',
        stepType: 'KAP_GELEDAH',
        dt: t8,
        activity: 'Penangkapan & Penggeledahan Badan',
        outputsText: 'SP.Kap (S-6), BA Penangkapan (S-6.3), SP.Dah & BA Geledah Badan (S-6.6/6.7)',
        copies: '7 / 3 Rkp',
        kuhapRule: 'Batas waktu penangkapan 1x24 jam (mulai dihitung); BA Geledah wajib selesai <= 2 hari.'
      }),
      createStep({
        order: 9,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA, PENANGKAPAN & GELEDAH BADAN',
        stepType: 'TEMBUSAN_KAP_KELUARGA',
        dt: t9,
        activity: 'Tembusan Penangkapan ke Keluarga',
        outputsText: 'Surat Pemberitahuan Penangkapan ke Keluarga (S-6.8)',
        copies: '3 Rkp',
        kuhapRule: 'Wajib diserahkan <= 1x24 jam terhitung sejak penangkapan dilaksanakan.'
      }),
      createStep({
        order: 10,
        phase: 'D',
        phaseTitle: 'FASE D — HAK TERSANGKA, BAP TERSANGKA & PENAHANAN',
        stepType: 'HAK_BAP_TSK',
        dt: t10,
        activity: 'Pemenuhan Hak Tersangka, PH, BAP Tsk & CCTV',
        outputsText: 'BA Hak Tsk Pasal 142 (S-38.3), Penunjukan/BA Tolak PH, BAP Tsk, BA CCTV Pasal 30 (S-38.3)',
        copies: '3 Rkp',
        kuhapRule: 'Wajib membacakan 17 hak & menawarkan Advokat/Penasihat Hukum sebelum pemeriksaan BAP Tsk.'
      }),
      createStep({
        order: 11,
        phase: 'D',
        phaseTitle: 'FASE D — HAK TERSANGKA, BAP TERSANGKA & PENAHANAN',
        stepType: 'SP_HAN',
        dt: t11,
        activity: 'Penahanan & Tembusan Keluarga',
        outputsText: 'SP.Han (S-7), BA Penahanan, Pemberitahuan Penahanan ke Keluarga (S-7.4/S-7.5)',
        copies: '10 / 3 Rkp',
        kuhapRule: 'Wajib sebelum 1x24 jam Kap berakhir; pemberitahuan keluarga <= 1x24 jam; masa Han Penyidik 20 hari.'
      }),
      createStep({
        order: 12,
        phase: 'E',
        phaseTitle: 'FASE E — TINDAK LANJUT AMBANG BATAS HARI',
        stepType: 'SPDP_SITA_PN',
        dt: t12,
        activity: 'Pengiriman SPDP & Permohonan Persetujuan Sita PN',
        outputsText: 'SPDP (S-2), Permintaan Persetujuan Sita KPN (S-17.3)',
        copies: '8 / 3 Rkp',
        kuhapRule: 'SPDP <= 7 hari dari SP.Sidik; Permohonan Persetujuan Sita PN <= 5 hari dari BA Sita.'
      })
    ];
  } else if (cleanScenario === 'TERTANGKAP_TANGAN') {
    const t1 = t0; // T_kap
    const t2 = addMinutesToDate(t1, 15);
    const t3 = addMinutesToDate(t2, 30);
    const t4 = addMinutesToDate(t3, 15);
    const t5Start = addMinutesToDate(t4, 15);
    const t5End = addMinutesToDate(t5Start, wCount * 30);
    const t6 = addMinutesToDate(t5End, 15);
    const t7 = addMinutesToDate(t6, 15);
    const t8 = computeRightsAndBapDateTime(t1); // T0 + 6 jam (min 09.00)
    const t9 = computeDetentionDateTime(t1, t8);
    const t10 = computeNextMorning0800(t0, t9);

    steps = [
      createStep({
        order: 1,
        phase: 'A',
        phaseTitle: 'FASE A — PENGAMANAN TERTANGKAP TANGAN & LP MODEL A',
        stepType: 'KAP_TERTANGKAP_TANGAN',
        dt: t1,
        activity: `Pengamanan & BA Penangkapan Tertangkap Tangan${cleanSuspect ? ` (${cleanSuspect})` : ''}`,
        outputsText: 'BA Penangkapan Tertangkap Tangan (Tanpa SP.Kap Awal)',
        copies: '7 / 3 Rkp',
        kuhapRule: 'Pasal 95 ayat (4) KUHAP 2025: tanpa SP.Kap awal; batas 1x24 jam dihitung sejak pengamanan T0.'
      }),
      createStep({
        order: 2,
        phase: 'A',
        phaseTitle: 'FASE A — PENGAMANAN TERTANGKAP TANGAN & LP MODEL A',
        stepType: 'GELEDAH_SITA_TKP',
        dt: t2,
        activity: 'Geledah Badan & BA Penemuan / Sita BB di TKP',
        outputsText: 'BA Geledah Badan/Pakaian, BA Penemuan & Penyitaan BB di TKP',
        copies: '3 Rkp',
        kuhapRule: 'BA Geledah <= 2 hari; mulai hitung batas Persetujuan Sita PN <= 5 hari.'
      }),
      createStep({
        order: 3,
        phase: 'A',
        phaseTitle: 'FASE A — PENGAMANAN TERTANGKAP TANGAN & LP MODEL A',
        stepType: 'LP_MODEL_A',
        dt: t3,
        activity: 'Pembuatan Laporan Polisi Model A',
        outputsText: 'LP Model A',
        copies: '8 / 2 Rkp',
        kuhapRule: 'Penerbitan LP Model A sebagai laporan temuan langsung oleh petugas/penyidik.'
      }),
      createStep({
        order: 4,
        phase: 'B',
        phaseTitle: 'FASE B — ADMINISTRASI PENYIDIKAN & >= 2 ALAT BUKTI',
        stepType: 'SIDIK_SITA',
        dt: t4,
        activity: 'Administrasi Penyidikan & Penyitaan',
        outputsText: 'SP.Sidik (S-1), SP.Gas Sidik (S-1.2), SP.Sita (S-16)',
        copies: '4 Rkp',
        kuhapRule: 'Mulai hitung pengiriman SPDP <= 7 hari ke Penuntut Umum.'
      }),
      createStep({
        order: 5,
        phase: 'B',
        phaseTitle: 'FASE B — ADMINISTRASI PENYIDIKAN & >= 2 ALAT BUKTI',
        stepType: 'BAP_SAKSI_SITA',
        dt: t5Start,
        endDt: t5End,
        activity: `BAP Saksi (Minimal 2 Orang) & BA Penyitaan BB`,
        outputsText: `${witnessBapList}, BA Sita & Tanda Terima BB`,
        copies: '3–4 Rkp',
        kuhapRule: 'Pemenuhan >= 2 alat bukti; Persetujuan Sita PN wajib diajukan <= 5 hari.'
      }),
      createStep({
        order: 6,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA & TEMBUSAN KELUARGA',
        stepType: 'TAP_TSK',
        dt: t6,
        activity: 'Penetapan & Pemberitahuan Tersangka (Tanpa Gelar Wajib)',
        outputsText: 'S.Tap Tsk (S-4), Pemberitahuan Tap Tsk (S-4.1)',
        copies: '6 / 3 Rkp',
        kuhapRule: 'Pada tertangkap tangan tidak diwajibkan gelar sebelum Tap Tsk; S-4.1 ke Tsk & PU wajib <= 1 hari.'
      }),
      createStep({
        order: 7,
        phase: 'C',
        phaseTitle: 'FASE C — PENETAPAN TERSANGKA & TEMBUSAN KELUARGA',
        stepType: 'TEMBUSAN_KAP_KELUARGA',
        dt: t7,
        activity: 'Tembusan Penangkapan ke Keluarga',
        outputsText: 'Surat Pemberitahuan Penangkapan ke Keluarga (S-6.8)',
        copies: '3 Rkp',
        kuhapRule: 'Wajib diserahkan <= 1x24 jam terhitung sejak penangkapan T0.'
      }),
      createStep({
        order: 8,
        phase: 'D',
        phaseTitle: 'FASE D — HAK TERSANGKA, BAP TERSANGKA & PENAHANAN',
        stepType: 'HAK_BAP_TSK',
        dt: t8,
        activity: 'Pemenuhan Hak Tersangka, PH, BAP Tsk & CCTV',
        outputsText: 'BA Hak Tsk Pasal 142 (S-38.3), Penunjukan/BA Tolak PH, BAP Tsk, BA CCTV Pasal 30 (S-38.3)',
        copies: '3 Rkp',
        kuhapRule: 'Wajib membacakan 17 hak & menawarkan Advokat sebelum BAP Tersangka.'
      }),
      createStep({
        order: 9,
        phase: 'D',
        phaseTitle: 'FASE D — HAK TERSANGKA, BAP TERSANGKA & PENAHANAN',
        stepType: 'SP_HAN',
        dt: t9,
        activity: 'Penahanan & Tembusan Keluarga',
        outputsText: 'SP.Han (S-7), BA Penahanan, Pemberitahuan Penahanan ke Keluarga (S-7.4/S-7.5)',
        copies: '10 / 3 Rkp',
        kuhapRule: 'Wajib < 1x24 jam dari T0; tembusan keluarga <= 1x24 jam; masa penahanan Penyidik 20 hari.'
      }),
      createStep({
        order: 10,
        phase: 'E',
        phaseTitle: 'FASE E — TINDAK LANJUT AMBANG BATAS HARI',
        stepType: 'SPDP_SITA_PN',
        dt: t10,
        activity: 'Pengiriman SPDP & Permohonan Persetujuan Sita PN',
        outputsText: 'SPDP (S-2), Permintaan Persetujuan Sita KPN (S-17.3)',
        copies: '8 / 3 Rkp',
        kuhapRule: 'SPDP <= 7 hari dari SP.Sidik; Persetujuan Sita PN <= 5 hari dari BA Sita.'
      })
    ];
  } else {
    // TAMBAHAN_TERSANGKA
    const extra = createExtraSuspectBlock(cleanSuspect || 'Tersangka Baru', cleanIso, cleanTime, 0);
    steps = extra.steps.map((st, idx) => ({
      ...st,
      id: `step-tambahan_tersangka-${idx + 1}`,
      blockType: 'main'
    }));
  }

  return {
    scenario: cleanScenario,
    startDateIso: cleanIso,
    startTime: cleanTime,
    witnessCount: wCount,
    suspectName: cleanSuspect,
    steps,
    extraBlocks: [],
    updatedAt: new Date().toISOString()
  };
}

/**
 * Mengumpulkan seluruh langkah (utama + blok tambahan) dalam format datar terkelompok untuk kalkulasi.
 */
function flattenAllGuideSteps(steps = [], extraBlocks = []) {
  const main = Array.isArray(steps) ? steps : [];
  const extras = Array.isArray(extraBlocks)
    ? extraBlocks.flatMap((blk) => (Array.isArray(blk?.steps) ? blk.steps : []))
    : [];
  return [...main, ...extras];
}

/**
 * Kalkulator 4 Ambang Batas Wajib KUHAP 2025 dari jadwal tindakan aktif.
 */
export function computeKuhapDeadlines(steps = [], guideData = {}) {
  const safeSteps = Array.isArray(steps) ? steps : [];
  const extraBlocks = Array.isArray(guideData?.extraBlocks) ? guideData.extraBlocks : [];
  const allSteps = flattenAllGuideSteps(safeSteps, extraBlocks);

  const findFirst = (types) => allSteps.find((s) => s && types.includes(s.stepType)) || null;

  const kapStep = findFirst(['KAP_GELEDAH', 'KAP_TERTANGKAP_TANGAN', 'EXTRA_KAP_GELEDAH']);
  const tapStep = findFirst(['TAP_TSK', 'EXTRA_TAP_TSK']);
  const hanStep = findFirst(['SP_HAN', 'EXTRA_HAN']);
  const baSitaStep = findFirst(['BAP_SAKSI_SITA', 'GELEDAH_SITA_TKP']);
  const sidikStep = findFirst(['SIDIK_SITA']);

  // 1. Batas 1x24 Jam Penangkapan
  let batasKap24Value = '-';
  let batasKapSub = 'Menunggu waktu penangkapan';
  let batasKapStatus = 'neutral';
  if (kapStep?.date && normalizeClockHHMM(kapStep.time, '', true)) {
    const kapDt = parseLocalDateTime(kapStep.date, kapStep.time);
    const limitDt = addMinutesToDate(kapDt, 24 * 60);
    const lp = formatDateObjParts(limitDt);
    batasKap24Value = lp.displayFull;

    if (hanStep?.date && normalizeClockHHMM(hanStep.time, '', true)) {
      const hanDt = parseLocalDateTime(hanStep.date, hanStep.time);
      const diffHours = (hanDt.getTime() - kapDt.getTime()) / 3600000;
      if (diffHours < 0) {
        batasKapSub = 'Bentrok: SP.Han lebih awal dari Penangkapan';
        batasKapStatus = 'danger';
      } else if (diffHours > 24) {
        batasKapSub = `TERLAMPAUI: SP.Han +${diffHours.toFixed(1)} jam (> 24 jam)`;
        batasKapStatus = 'danger';
      } else if (diffHours > 20) {
        batasKapSub = `Mepet: SP.Han pada +${diffHours.toFixed(1)} jam (< 24 jam)`;
        batasKapStatus = 'warn';
      } else {
        batasKapSub = `Aman: SP.Han direncanakan +${diffHours.toFixed(1)} jam dari tangkap`;
        batasKapStatus = 'ok';
      }
    } else {
      batasKapSub = 'Maksimal 24 jam sejak penangkapan (T_kap + 24 jam)';
      batasKapStatus = 'info';
    }
  }

  // 2. Batas Tembusan Keluarga & S-4.1
  let batasKeluargaValue = '-';
  const keluargaLines = [];
  if (tapStep?.date) {
    const tapPlus1Iso = addDaysToIsoDate(toIsoDateString(tapStep.date), 1);
    const tapPlus1Str = formatTanggalIndonesia(tapPlus1Iso) || tapPlus1Iso;
    keluargaLines.push(`S-4.1 <= ${tapPlus1Str}`);
  }
  if (kapStep?.date && normalizeClockHHMM(kapStep.time, '', true)) {
    const kelKap = formatDateObjParts(addMinutesToDate(parseLocalDateTime(kapStep.date, kapStep.time), 24 * 60));
    keluargaLines.push(`Kel. Kap <= ${kelKap.shortDate} ${kelKap.time}`);
  }
  if (hanStep?.date && normalizeClockHHMM(hanStep.time, '', true)) {
    const kelHan = formatDateObjParts(addMinutesToDate(parseLocalDateTime(hanStep.date, hanStep.time), 24 * 60));
    keluargaLines.push(`Kel. Han <= ${kelHan.shortDate} ${kelHan.time}`);
  }
  if (keluargaLines.length > 0) {
    batasKeluargaValue = keluargaLines[0];
  }
  const batasKeluargaSub = keluargaLines.length > 1
    ? keluargaLines.slice(1).join(' | ')
    : 'S-4.1 ke Tsk/PU <= 1 hr; keluarga Kap/Han <= 1x24 jam';

  // 3. Batas Persetujuan Sita PN (T_ba_sita + 5 hari)
  let batasSitaValue = 'Tidak ada penyitaan di blok';
  let batasSitaSub = 'Batas pengajuan persetujuan penyitaan KPN <= 5 hari';
  if (baSitaStep?.date) {
    const baIso = toIsoDateString(baSitaStep.date);
    const sitaLimitIso = addDaysToIsoDate(baIso, 5);
    batasSitaValue = formatTanggalIndonesia(sitaLimitIso) || sitaLimitIso;
    batasSitaSub = `Hitung +5 hari dari BA Sita (${formatTanggalIndonesia(baIso) || baIso})`;
  }

  // 4. Batas SPDP (7 Hari) & Akhir Penahanan Penyidik 20 Hari (+19 hari inklusif)
  let batasSpdpIso = '';
  let batasSpdpStr = '-';
  if (sidikStep?.date) {
    batasSpdpIso = addDaysToIsoDate(toIsoDateString(sidikStep.date), 7);
    batasSpdpStr = formatTanggalIndonesia(batasSpdpIso) || batasSpdpIso;
  }
  let batasHan20Iso = '';
  let batasHan20Str = '-';
  if (hanStep?.date) {
    batasHan20Iso = addDaysToIsoDate(toIsoDateString(hanStep.date), 19);
    batasHan20Str = formatTanggalIndonesia(batasHan20Iso) || batasHan20Iso;
  }

  let batasSpdpHanValue = '-';
  if (sidikStep?.date && hanStep?.date) {
    batasSpdpHanValue = `SPDP: ${batasSpdpStr}`;
  } else if (hanStep?.date) {
    batasSpdpHanValue = `Han 20 Hr: ${batasHan20Str}`;
  } else if (sidikStep?.date) {
    batasSpdpHanValue = `SPDP: ${batasSpdpStr}`;
  }

  const batasSpdpHanSub = hanStep?.date
    ? `Akhir Han 20 Hr: ${batasHan20Str} (inklusif hr ke-1)`
    : 'SPDP <= 7 hr dr SP.Sidik; Han Penyidik 20 hr';

  return {
    batasKap24Jam: {
      key: 'batasKap24Jam',
      title: 'Batas 1x24 Jam Penangkapan',
      value: batasKap24Value,
      subtitle: batasKapSub,
      status: batasKapStatus
    },
    batasTembusanKeluarga: {
      key: 'batasTembusanKeluarga',
      title: 'Batas Tembusan Keluarga & S-4.1',
      value: batasKeluargaValue,
      subtitle: batasKeluargaSub,
      lines: keluargaLines,
      status: 'info'
    },
    batasPersetujuanSitaPn: {
      key: 'batasPersetujuanSitaPn',
      title: 'Batas Persetujuan Sita PN (5 Hr)',
      value: batasSitaValue,
      subtitle: batasSitaSub,
      status: 'info'
    },
    batasSpdpDanHan20Hari: {
      key: 'batasSpdpDanHan20Hari',
      title: 'Batas SPDP (7 Hr) & Han 20 Hr',
      value: batasSpdpHanValue,
      subtitle: batasSpdpHanSub,
      spdpDeadlineStr: batasSpdpStr,
      spdpDeadlineIso: batasSpdpIso,
      han20DeadlineStr: batasHan20Str,
      han20DeadlineIso: batasHan20Iso,
      status: 'info'
    }
  };
}

/**
 * Validator urutan kronologis & aturan hukum KUHAP 2025.
 * Mendeteksi bentrok jam/tanggal akibat edit manual maupun pelanggaran urutan wajib.
 */
export function validateGuideStepSequence(steps = [], scenario = 'SERAHAN_1_HARI', extraBlocks = []) {
  const issues = [];
  const issuesByStepId = {};

  const pushIssue = (stepId, severity, ruleCode, message, relatedStepId = '') => {
    const item = { stepId, relatedStepId, severity, ruleCode, message };
    issues.push(item);
    if (stepId) {
      if (!issuesByStepId[stepId]) issuesByStepId[stepId] = [];
      issuesByStepId[stepId].push(item);
    }
  };

  const inspectBlock = (blockSteps, blockScenario) => {
    if (!Array.isArray(blockSteps) || blockSteps.length === 0) return;

    const byType = new Map();
    const tsMap = new Map();

    blockSteps.forEach((st) => {
      if (!st) return;
      const iso = toIsoDateString(st.date);
      const hhmm = normalizeClockHHMM(st.time, '', true);
      if (!iso || !hhmm) {
        pushIssue(
          st.id,
          'error',
          'INVALID_DATETIME',
          'Format tanggal atau jam (JJ:MM) tidak valid.'
        );
        return;
      }
      const ts = parseLocalDateTime(iso, hhmm).getTime();
      tsMap.set(st.id, ts);
      if (st.stepType) {
        byType.set(st.stepType, { step: st, ts, iso, hhmm });
      }
    });

    // Cek monoton urutan langkah di dalam blok yang sama
    for (let i = 1; i < blockSteps.length; i += 1) {
      const prev = blockSteps[i - 1];
      const curr = blockSteps[i];
      const prevTs = tsMap.get(prev?.id);
      const currTs = tsMap.get(curr?.id);
      if (prevTs !== undefined && currTs !== undefined && currTs < prevTs) {
        pushIssue(
          curr.id,
          'error',
          'CHRONOLOGY_REVERSED',
          `Waktu langkah #${curr.order || i + 1} (${curr.time}) mendahului langkah #${prev.order || i} (${prev.time}).`,
          prev.id
        );
      }
    }

    const assertAfter = (laterType, earlierType, ruleCode, msg) => {
      const later = byType.get(laterType);
      const earlier = byType.get(earlierType);
      if (later && earlier && later.ts < earlier.ts) {
        pushIssue(later.step.id, 'error', ruleCode, msg, earlier.step.id);
      }
    };

    if (blockScenario === 'SERAHAN_1_HARI') {
      assertAfter('SIDIK_SITA', 'LP_LIDIK', 'SIDIK_BEFORE_LP', 'SP.Sidik tidak boleh lebih awal dari Penerimaan LP.');
      assertAfter('SIDIK_SITA', 'GELAR_NAIK_SIDIK', 'SIDIK_BEFORE_GELAR', 'SP.Sidik wajib diterbitkan setelah Gelar Perkara Naik Sidik.');
      assertAfter('GELAR_TAP_TSK', 'BAP_SAKSI_SITA', 'GELAR_TSK_BEFORE_BAP', 'Gelar Tap Tsk wajib sesudah minimal 2 BAP Saksi & BA Sita selesai.');
      assertAfter('TAP_TSK', 'GELAR_TAP_TSK', 'TAP_BEFORE_GELAR', 'S.Tap Tsk wajib terbit setelah Gelar Perkara Tap Tsk.');
      assertAfter('KAP_GELEDAH', 'TAP_TSK', 'KAP_BEFORE_TAP', 'Pada non-tertangkap tangan, SP.Kap tidak boleh lebih awal dari S.Tap Tsk.');
      assertAfter('TEMBUSAN_KAP_KELUARGA', 'KAP_GELEDAH', 'KEL_KAP_BEFORE_KAP', 'Pemberitahuan keluarga penangkapan tidak boleh lebih awal dari penangkapan.');
      assertAfter('HAK_BAP_TSK', 'KAP_GELEDAH', 'BAP_TSK_BEFORE_KAP', 'Pemenuhan Hak & BAP Tsk tidak boleh lebih awal dari Penangkapan (SP.Kap).');
      assertAfter('SP_HAN', 'HAK_BAP_TSK', 'HAN_BEFORE_BAP_TSK', 'SP.Han wajib diterbitkan setelah Pemenuhan Hak & BAP Tersangka.');
      assertAfter('SP_HAN', 'KAP_GELEDAH', 'HAN_BEFORE_KAP', 'SP.Han tidak boleh lebih awal dari Penangkapan (SP.Kap).');
      assertAfter('SPDP_SITA_PN', 'SIDIK_SITA', 'SPDP_BEFORE_SIDIK', 'Pengiriman SPDP tidak boleh lebih awal dari SP.Sidik.');

      const kap = byType.get('KAP_GELEDAH');
      const han = byType.get('SP_HAN');
      const kelKap = byType.get('TEMBUSAN_KAP_KELUARGA');
      if (kap && han) {
        const diffHours = (han.ts - kap.ts) / 3600000;
        if (diffHours > 24) {
          pushIssue(
            han.step.id,
            'error',
            'HAN_EXCEEDS_24H',
            `SP.Han melampaui batas 1x24 jam Penangkapan (+${diffHours.toFixed(1)} jam)!`,
            kap.step.id
          );
        } else if (diffHours > 20) {
          pushIssue(
            han.step.id,
            'warning',
            'HAN_NEAR_24H',
            `SP.Han mendekati batas 1x24 jam (+${diffHours.toFixed(1)} jam dari SP.Kap).`,
            kap.step.id
          );
        }
      }
      if (kap && kelKap && (kelKap.ts - kap.ts) / 3600000 > 24) {
        pushIssue(
          kelKap.step.id,
          'error',
          'KEL_KAP_EXCEEDS_24H',
          'Tembusan Penangkapan ke Keluarga melebihi 1x24 jam sejak SP.Kap.',
          kap.step.id
        );
      }

      const sidik = byType.get('SIDIK_SITA');
      const spdp = byType.get('SPDP_SITA_PN');
      if (sidik && spdp && (spdp.ts - sidik.ts) / 86400000 > 7) {
        pushIssue(
          spdp.step.id,
          'error',
          'SPDP_EXCEEDS_7D',
          'Pengiriman SPDP melebihi ambang batas 7 hari dari SP.Sidik.',
          sidik.step.id
        );
      }
      const baSita = byType.get('BAP_SAKSI_SITA');
      if (baSita && spdp && (spdp.ts - baSita.ts) / 86400000 > 5) {
        pushIssue(
          spdp.step.id,
          'error',
          'SITA_EXCEEDS_5D',
          'Permohonan Persetujuan Sita PN melebihi batas 5 hari dari BA Sita.',
          baSita.step.id
        );
      }
    } else if (blockScenario === 'TERTANGKAP_TANGAN') {
      assertAfter('GELEDAH_SITA_TKP', 'KAP_TERTANGKAP_TANGAN', 'GELEDAH_BEFORE_KAP', 'Geledah di TKP tidak boleh mendahului pengamanan awal T0.');
      assertAfter('LP_MODEL_A', 'KAP_TERTANGKAP_TANGAN', 'LP_BEFORE_T0', 'LP Model A dicatat setelah pengamanan di TKP.');
      assertAfter('SIDIK_SITA', 'LP_MODEL_A', 'SIDIK_BEFORE_LP', 'SP.Sidik tidak boleh lebih awal dari LP Model A.');
      assertAfter('TAP_TSK', 'BAP_SAKSI_SITA', 'TAP_BEFORE_BAP', 'S.Tap Tsk wajib sesudah minimal 2 BAP Saksi terpenuhi.');
      assertAfter('HAK_BAP_TSK', 'TAP_TSK', 'BAP_TSK_BEFORE_TAP', 'BAP Tersangka tidak boleh lebih awal dari S.Tap Tsk.');
      assertAfter('SP_HAN', 'HAK_BAP_TSK', 'HAN_BEFORE_BAP_TSK', 'SP.Han wajib setelah Pemenuhan Hak & BAP Tersangka.');
      assertAfter('SPDP_SITA_PN', 'SIDIK_SITA', 'SPDP_BEFORE_SIDIK', 'SPDP tidak boleh lebih awal dari SP.Sidik.');

      const kap = byType.get('KAP_TERTANGKAP_TANGAN');
      const han = byType.get('SP_HAN');
      if (kap && han) {
        const diffHours = (han.ts - kap.ts) / 3600000;
        if (diffHours > 24) {
          pushIssue(han.step.id, 'error', 'HAN_EXCEEDS_24H', `SP.Han melampaui batas 1x24 jam sejak T0 (+${diffHours.toFixed(1)} jam)!`, kap.step.id);
        } else if (diffHours > 20) {
          pushIssue(han.step.id, 'warning', 'HAN_NEAR_24H', `SP.Han mendekati batas 1x24 jam (+${diffHours.toFixed(1)} jam dari T0).`, kap.step.id);
        }
      }
    } else {
      // TAMBAHAN_TERSANGKA / extra block
      assertAfter('EXTRA_GELAR_TAP_TSK', 'EXTRA_BAP_SAKSI', 'EXTRA_GELAR_BEFORE_BAP', 'Gelar Tap Tsk wajib sesudah BAP Saksi/Terlapor tambahan.');
      assertAfter('EXTRA_TAP_TSK', 'EXTRA_GELAR_TAP_TSK', 'EXTRA_TAP_BEFORE_GELAR', 'S.Tap Tsk wajib terbit setelah Gelar Tap Tsk.');
      assertAfter('EXTRA_KAP_GELEDAH', 'EXTRA_TAP_TSK', 'EXTRA_KAP_BEFORE_TAP', 'SP.Kap tidak boleh lebih awal dari S.Tap Tsk.');
      assertAfter('EXTRA_HAK_BAP_TSK', 'EXTRA_KAP_GELEDAH', 'EXTRA_BAP_BEFORE_KAP', 'Hak & BAP Tsk tidak boleh lebih awal dari Penangkapan.');
      assertAfter('EXTRA_HAN', 'EXTRA_HAK_BAP_TSK', 'EXTRA_HAN_BEFORE_BAP', 'SP.Han wajib setelah Hak & BAP Tersangka.');
      assertAfter('EXTRA_SPDP_PU', 'EXTRA_TAP_TSK', 'EXTRA_SPDP_BEFORE_TAP', 'Pemberitahuan susulan ke PU tidak boleh lebih awal dari S.Tap Tsk.');

      const kap = byType.get('EXTRA_KAP_GELEDAH');
      const han = byType.get('EXTRA_HAN');
      if (kap && han) {
        const diffHours = (han.ts - kap.ts) / 3600000;
        if (diffHours > 24) {
          pushIssue(han.step.id, 'error', 'EXTRA_HAN_EXCEEDS_24H', `SP.Han blok tambahan melebihi batas 1x24 jam Penangkapan (+${diffHours.toFixed(1)} jam)!`, kap.step.id);
        } else if (diffHours > 20) {
          pushIssue(han.step.id, 'warning', 'EXTRA_HAN_NEAR_24H', `SP.Han blok tambahan mendekati 1x24 jam (+${diffHours.toFixed(1)} jam).`, kap.step.id);
        }
      }
    }
  };

  inspectBlock(steps, scenario);
  if (Array.isArray(extraBlocks)) {
    extraBlocks.forEach((blk) => {
      inspectBlock(blk?.steps || [], 'TAMBAHAN_TERSANGKA');
    });
  }

  return {
    isValid: issues.filter((i) => i.severity === 'error').length === 0,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    issues,
    issuesByStepId
  };
}

/**
 * Menghitung ringkasan progres ceklis dari seluruh langkah aktif + blok tambahan.
 */
export function computeGuideProgress(guideData) {
  if (!guideData || typeof guideData !== 'object') {
    return { completedCount: 0, totalCount: 0, percent: 0 };
  }
  const allSteps = flattenAllGuideSteps(guideData.steps, guideData.extraBlocks);
  const totalCount = allSteps.length;
  const completedCount = allSteps.filter((s) => Boolean(s?.completed)).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent };
}

/**
 * Membaca status dan data panduan penanganan perkara dari caseItem.references dengan fallback localStorage.
 */
export function readCaseHandlingGuideState(caseItem) {
  if (!caseItem || typeof caseItem !== 'object') {
    return { status: null, data: null };
  }

  const refs = caseItem.references && typeof caseItem.references === 'object' ? caseItem.references : {};
  let localPayload = null;
  if (caseItem.id && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(`${HANDLING_GUIDE_STORAGE_PREFIX}${caseItem.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          localPayload = parsed;
        }
      }
    } catch {
      // Abaikan kegagalan parsing cache lokal
    }
  }

  const rawStatus = refs.handling_guide_status ?? localPayload?.handling_guide_status ?? null;
  const status = rawStatus === 'active' || rawStatus === 'dismissed' ? rawStatus : null;
  const data = refs.handling_guide_data || localPayload?.handling_guide_data || null;

  return { status, data };
}

/**
 * Menyimpan status & data panduan ke references perkara (React state, penyimpanan lokal, dan tabel cases).
 */
export async function persistCaseHandlingGuide(caseItem, { status, data } = {}, onUpdateCase) {
  if (!caseItem) return { ok: false, nextRefs: {} };

  const prevRefs = caseItem.references && typeof caseItem.references === 'object' ? caseItem.references : {};
  const nextStatus = status === 'active' || status === 'dismissed' ? status : null;
  const nextData = data !== undefined ? data : (prevRefs.handling_guide_data ?? null);

  const nextRefs = {
    ...prevRefs,
    handling_guide_status: nextStatus,
    handling_guide_data: nextData
  };

  if (caseItem.id && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        `${HANDLING_GUIDE_STORAGE_PREFIX}${caseItem.id}`,
        JSON.stringify({
          handling_guide_status: nextStatus,
          handling_guide_data: nextData,
          updated_at: new Date().toISOString()
        })
      );
    } catch {
      // Abaikan bila kuota penyimpanan lokal penuh
    }
  }

  if (typeof onUpdateCase === 'function') {
    try {
      onUpdateCase(
        {
          ...caseItem,
          references: nextRefs
        },
        { silent: true, skipRemoteReferencesSync: true }
      );
    } catch {
      onUpdateCase({
        ...caseItem,
        references: nextRefs
      });
    }
  }

  if (caseItem.id) {
    try {
      const { error } = await supabase
        .from('cases')
        .update({ references: nextRefs })
        .eq('id', caseItem.id);
      if (error) {
        console.warn('Notice menyimpan handling_guide ke basis data:', error.message);
        return { ok: false, nextRefs };
      }
      return { ok: true, nextRefs };
    } catch (err) {
      console.warn('Notice menyimpan handling_guide:', err);
      return { ok: false, nextRefs };
    }
  }

  return { ok: true, nextRefs };
}
