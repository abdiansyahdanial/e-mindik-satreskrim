import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import PizZip from 'pizzip';
import { createServer } from 'vite';

const PROJECT_ROOT = process.cwd();
const MASTER_ROOT = 'D:\\Format tamplate mindik input website';
const inventory = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'audit-mindik-tag-inventory.json'), 'utf8')
);

function decodeXmlEntities(str) {
  return str.replace(/&#x([\da-f]+);|&#(\d+);|&(amp|lt|gt|quot|apos);/gi, (_, h, d, n) =>
    h
      ? String.fromCodePoint(parseInt(h, 16))
      : d
        ? String.fromCodePoint(Number(d))
        : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[n.toLowerCase()]
  );
}

function extractXmlTextFromBuffer(buf) {
  const zip = new PizZip(buf);
  const parts = Object.keys(zip.files).filter((p) =>
    /^word\/(document|header\d+|footer\d+)\.xml$/.test(p)
  );
  let out = '';
  for (const part of parts) {
    const xml = zip.file(part).asText();
    for (const para of xml.matchAll(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)) {
      let line = '';
      for (const t of para[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)) {
        line += decodeXmlEntities(t[1]);
      }
      if (line.trim()) out += line + '\n';
    }
  }
  return out;
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    keys() { return [...store.keys()]; }
  };
}

// Intercept /local-docx/<code> in-memory so generateDocxBlob reads master .docx read-only
// from MASTER_ROOT with zero network requests and zero files written to the repository.
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const urlStr = String(url || '');
  const match = urlStr.match(/\/local-docx\/([^/?#]+)/i);
  if (match) {
    const code = decodeURIComponent(match[1]);
    const rec = inventory.find((r) => r.kode === code);
    if (!rec) {
      return new Response('Master template tidak ditemukan', { status: 404 });
    }
    const target = path.resolve(MASTER_ROOT, rec.file_relatif);
    if (!target.toLowerCase().startsWith(MASTER_ROOT.toLowerCase() + path.sep)) {
      return new Response('Akses ditolak', { status: 403 });
    }
    const fileBuf = fs.readFileSync(target);
    return new Response(fileBuf, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      }
    });
  }
  return originalFetch(url, init);
};

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [
    {
      name: 'mock-supabase-s383-ssr',
      enforce: 'pre',
      resolveId(id) {
        if (/^(?:\.\.\/)+supabaseClient(?:\.js)?$/.test(id)) {
          return path.join(PROJECT_ROOT, 'scripts', 'spdp-harness', 'supabase-mock.js');
        }
      }
    }
  ]
});

try {
  const mockDb = await server.ssrLoadModule('/scripts/spdp-harness/supabase-mock.js');
  const witnessSvc = await server.ssrLoadModule('/src/services/witnessIdentity.js');
  const syncSvc = await server.ssrLoadModule('/src/services/localDataSyncService.js');
  const stages = await server.ssrLoadModule('/src/services/mindikStagesHelpers.js');
  const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');

  const {
    supabase,
    S383_HARNESS_CASE_ID,
    S383_HARNESS_SAKSI_A_ID,
    S383_HARNESS_SAKSI_B_ID,
    s383HarnessWitnesses,
    s383HarnessSuspects,
    s383HarnessVictims,
    getMockWriteLog,
    resetMockWriteLog,
    setSimulatedMockWriteFailure,
    getMockRecordsSnapshot
  } = mockDb;

  const {
    BA_HAK_TERSANGKA_CODE,
    S383_WITNESS_ROLE_CODE,
    BA_HAK_KORBAN_CODE,
    BA_HAK_DISABILITAS_CODE,
    S383_WOMEN_RIGHTS_CODE,
    BA_HAK_LANSIA_CODE,
    isBaHakNoNumberCode,
    getApplicableRightsDocsForSubject,
    buildS383WitnessFormState,
    buildBaHakSubjectFormState,
    buildS383IsolatedCaseForRender,
    readS383WitnessDraft,
    writeS383WitnessDraft,
    verifyS383ActionGuard,
    verifyBaHakActionGuard
  } = witnessSvc;

  const { upsertDocumentToSupabaseSafe } = syncSvc;
  const { buildPerson11Tags, getTahap8Config, isBaHakDoc, PENYITAAN_POLRI_DEFAULT_PEKERJAAN, PENYITAAN_POLRI_DEFAULT_ALAMAT } = stages;
  const { generateDocxBlob, buildWaktuBATags, buildMindikPayload } = gen;
  const treeMod = await server.ssrLoadModule('/src/components/mindikTree/mindikTreeConfig.js');
  const presetsMod = await server.ssrLoadModule('/src/constants/mindikPresets.js');
  const { MINDIK_TREE_STAGES } = treeMod;
  const { MINDIK_PRESETS } = presetsMod;

  const saksiA = s383HarnessWitnesses[0]; // Perempuan (punya 028)
  const saksiB = s383HarnessWitnesses[1]; // Laki-laki + Lansia + Disabilitas (belum 028)
  const saksiC = s383HarnessWitnesses[2]; // Perempuan + Lansia (punya 028)
  const tskD = s383HarnessSuspects[1];    // Tersangka Perempuan (punya 027)
  const korbanE = s383HarnessVictims[0];  // Korban Perempuan + Disabilitas (belum 029)

  const syntheticCase = {
    id: S383_HARNESS_CASE_ID,
    no_lp: 'LP/SINTETIS-S383/01/V/2026',
    nomor_lp: 'LP/SINTETIS-S383/01/V/2026',
    tanggal_lp: '2026-05-05',
    tindak_pidana: 'Tindak pidana uji S-38.3',
    pasal_uu: 'Pasal 143 KUHAP 2025 (Sintetis)',
    pelapor_name: korbanE.nama,
    terlapor_name: 'Tersangka Gamma Sintetis',
    tersangka_list: s383HarnessSuspects,
    saksi_list: s383HarnessWitnesses,
    victims: s383HarnessVictims,
    kasat_nama: 'KASAT SINTETIS ALFA',
    kasat_pangkat: 'AKP',
    kasat_nrp: '12345001',
    penyidik_1_nama: 'PENYIDIK SINTETIS BETA',
    penyidik_1_pangkat: 'IPDA',
    penyidik_1_nrp: '12345002',
    penyidik_1_jabatan: 'Penyidik',
    investigators: [],
    references: {
      saksi_list: s383HarnessWitnesses,
      tersangka_list: s383HarnessSuspects,
      victims: s383HarnessVictims,
      pelapor_list: s383HarnessVictims,
      tahap8Case: {
        NAMA_PIHAK: 'Biodata Lama Bocor',
        NAMA_SAKSI: 'Biodata Lama Bocor',
        URAIAN_PEMENUHAN_HAK: 'Uraian Lama Bocor'
      }
    },
    status: 'active'
  };

  const makeTemplate = (code, title) => ({
    id: `tpl-${code}`,
    code,
    title,
    category: 'BERITA ACARA',
    file_path: `http://127.0.0.1:5187/local-docx/${code}`
  });

  const companionWitnessFields = {
    NAMA_SAKSI_1: 'Pendamping Satu Sintetis',
    NIK_SAKSI_1: '7405000000000001',
    TTL_SAKSI_1: 'Kolaka, 01 Januari 1990',
    PEKERJAAN_SAKSI_1: 'PNS',
    KEWARGANEGARAAN_SAKSI_1: 'Indonesia',
    AGAMA_SAKSI_1: 'Islam',
    ALAMAT_SAKSI_1: 'Jl. Pendamping 1',
    JABATAN_SAKSI_1: 'Staf',
    NAMA_SAKSI_2: 'Pendamping Dua Sintetis',
    NIK_SAKSI_2: '7405000000000002',
    TTL_SAKSI_2: 'Kolaka, 02 Februari 1991',
    PEKERJAAN_SAKSI_2: 'Pegawai',
    KEWARGANEGARAAN_SAKSI_2: 'Indonesia',
    AGAMA_SAKSI_2: 'Islam',
    ALAMAT_SAKSI_2: 'Jl. Pendamping 2',
    JABATAN_SAKSI_2: 'Staf'
  };

  const results = [];
  const storage = createMemoryStorage();

  async function attemptSaveBaHak({ caseObj, templateCode, subject, role = 'Saksi', formValues, isCurrent = () => true }) {
    assert.equal(isBaHakNoNumberCode(templateCode), true, `${templateCode} harus bebas NOMOR_SURAT`);
    const guard = await verifyBaHakActionGuard({
      client: supabase,
      caseId: caseObj.id,
      templateCode,
      subjectId: subject?.id || '',
      role,
      formValues,
      buildPerson11TagsFn: buildPerson11Tags,
      isCurrent
    });
    if (!guard.ok) {
      return { ok: false, stage: 'guard', reason: guard.reason };
    }
    const verifiedSubj = guard.subject || guard.witness;
    const payload = {
      id: `doc-${templateCode}-${verifiedSubj.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      case_id: String(caseObj.id),
      template_code: templateCode,
      doc_title: `Arsip ${templateCode}`,
      doc_number: '',
      meta_values: {
        ...formValues,
        NOMOR_SURAT: '',
        TANGGAL_SURAT: '2026-05-09',
        target_subject_id: verifiedSubj.id,
        target_subject_name: verifiedSubj.nama,
        target_subject: verifiedSubj.nama,
        target_subject_role: role,
        STATUS_PIHAK_HAK: role,
        ...(role === 'Saksi' ? buildPerson11Tags({ ...verifiedSubj, _category: 'SAKSI' }, 'SAKSI') : {}),
        ...(role === 'Korban' ? buildPerson11Tags({ ...verifiedSubj, _category: 'PELAPOR' }, 'KORBAN') : {}),
        ...buildPerson11Tags({ ...verifiedSubj, _category: role.toUpperCase() }, 'PIHAK')
      },
      created_at: new Date().toISOString()
    };
    const upsertRes = await upsertDocumentToSupabaseSafe(payload, caseObj, { requireCaseId: true });
    if (!upsertRes.success || !upsertRes.data) {
      return {
        ok: false,
        stage: 'server_save',
        reason: `BA Hak belum tersimpan di server: ${upsertRes.error?.message || 'server tidak mengembalikan arsip tersimpan.'}`
      };
    }
    return { ok: true, savedDoc: upsertRes.data };
  }

  // =========================================================================
  // UJI 1: Saksi A (031 Tanpa Nomor) — Lulus, 2 Arsip Terpisah & Word XML 0 Kebocoran
  // =========================================================================
  resetMockWriteLog();
  const formA031 = {
    ...buildS383WitnessFormState({
      previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
      witness: saksiA,
      caseId: syntheticCase.id,
      templateCode: S383_WOMEN_RIGHTS_CODE,
      buildPerson11TagsFn: buildPerson11Tags,
      storage
    }),
    ...buildWaktuBATags('2026-05-09', '10:00', 'BA_HAK', '2026-05-09'),
    URAIAN_PEMENUHAN_HAK: 'Penyidik membacakan hak khusus perempuan kepada Saksi Alfa Perempuan.',
    ...companionWitnessFields
  };
  assert.equal(formA031.NOMOR_SURAT, '', 'BA Hak 031 wajib tanpa NOMOR_SURAT');

  const saveA031 = await attemptSaveBaHak({
    caseObj: syntheticCase,
    templateCode: S383_WOMEN_RIGHTS_CODE,
    subject: saksiA,
    role: 'Saksi',
    formValues: formA031
  });
  assert.equal(saveA031.ok, true, `Simpan 031 Saksi A tanpa nomor harus lulus: ${saveA031.reason || ''}`);
  const writesForA = getMockWriteLog().filter((w) => w.table === 'documents');
  assert.equal(writesForA.length, 1);
  assert.equal(saveA031.savedDoc.meta_values.NOMOR_SURAT, '');
  assert.equal(/BA\.Hak/i.test(String(saveA031.savedDoc.doc_number || '')), false, 'Tidak boleh ada nomor fiktif BA.Hak.*');
  assert.equal(saveA031.savedDoc.case_id, S383_HARNESS_CASE_ID);
  assert.equal(saveA031.savedDoc.template_code, S383_WOMEN_RIGHTS_CODE);
  assert.equal(saveA031.savedDoc.meta_values.target_subject_id, S383_HARNESS_SAKSI_A_ID);
  assert.equal(saveA031.savedDoc.meta_values.STATUS_PIHAK_HAK, 'Saksi');

  const isolatedCaseForA = buildS383IsolatedCaseForRender(syntheticCase);
  const blobResA = await generateDocxBlob({
    template: makeTemplate(S383_WOMEN_RIGHTS_CODE, 'BA pemberitahuan dan pembacaan hak perempuan'),
    caseData: isolatedCaseForA,
    activeCase: isolatedCaseForA,
    activeSuspect: null,
    suspectsList: [],
    formValues: formA031,
    docDate: '2026-05-09',
    personnelList: []
  });
  assert.equal(blobResA.hasPhysicalFile, true);
  const xmlTextA = extractXmlTextFromBuffer(Buffer.from(await blobResA.blob.arrayBuffer()));
  const leftoverTagsA = [...xmlTextA.matchAll(/\{[A-Z0-9_#/]+\}/g)].map((m) => m[0]);

  assert.equal(xmlTextA.includes('Saksi Alfa Perempuan'), true);
  assert.equal(xmlTextA.includes('7401111111110001'), true);
  assert.equal(xmlTextA.includes('Saksi'), true);
  assert.equal(/BA\.Hak/i.test(xmlTextA), false, 'XML Word tidak boleh berisi nomor fiktif BA.Hak.*');
  assert.equal(xmlTextA.includes('Saksi Beta Lansia Disabilitas'), false);
  assert.equal(xmlTextA.includes('Tersangka Gamma Sintetis'), false);
  assert.equal(xmlTextA.includes('Biodata Lama Bocor'), false);
  assert.equal(leftoverTagsA.length, 0, `0 sisa tag: ${leftoverTagsA.join(', ')}`);

  results.push(
    `PASS UJI 1 (Saksi A 031 Tanpa Nomor): LULUS | tulis documents=${writesForA.length} | NOMOR_SURAT="" | Word XML: Saksi A hadir, 0 nomor fiktif, 0 kebocoran, 0 sisa tag`
  );

  // =========================================================================
  // UJI 2: Saksi B (Lansia+Disabilitas, belum 028) — Ditolak Tanpa Tulis (0 writes)
  // =========================================================================
  resetMockWriteLog();
  const formB032 = buildS383WitnessFormState({
    previousValues: formA031,
    witness: saksiB,
    caseId: syntheticCase.id,
    templateCode: BA_HAK_LANSIA_CODE,
    buildPerson11TagsFn: buildPerson11Tags,
    storage
  });
  const saveB032 = await attemptSaveBaHak({
    caseObj: syntheticCase,
    templateCode: BA_HAK_LANSIA_CODE,
    subject: saksiB,
    role: 'Saksi',
    formValues: formB032
  });
  const dlGuardB = await verifyBaHakActionGuard({
    client: supabase, caseId: syntheticCase.id, templateCode: BA_HAK_DISABILITAS_CODE,
    subjectId: saksiB.id, role: 'Saksi', formValues: formB032,
    buildPerson11TagsFn: buildPerson11Tags, isCurrent: () => true
  });
  const writesForB = getMockWriteLog().filter((w) => w.table === 'documents');

  assert.equal(saveB032.ok, false);
  assert.match(saveB032.reason, /Terbitkan dan simpan BA Hak Saksi/);
  assert.equal(dlGuardB.ok, false);
  assert.equal(writesForB.length, 0);

  results.push(
    `PASS UJI 2 (Saksi B Lansia+Disabilitas Belum 028): LULUS | Simpan 032=DITOLAK, Unduh 030=DITOLAK | tulis documents=${writesForB.length}`
  );

  // =========================================================================
  // UJI 3: Gagal Simpan BA Peran (028) untuk Saksi B — Tidak Dianggap Sukses & Tambahan Tetap Ditolak
  // =========================================================================
  resetMockWriteLog();
  const formB028 = buildS383WitnessFormState({
    previousValues: {},
    witness: saksiB,
    caseId: syntheticCase.id,
    templateCode: S383_WITNESS_ROLE_CODE,
    buildPerson11TagsFn: buildPerson11Tags,
    storage
  });
  setSimulatedMockWriteFailure('documents', 'Simulasi error server saat menyimpan BA Hak Saksi');
  const failedSaveB028 = await attemptSaveBaHak({
    caseObj: syntheticCase,
    templateCode: S383_WITNESS_ROLE_CODE,
    subject: saksiB,
    role: 'Saksi',
    formValues: formB028
  });
  setSimulatedMockWriteFailure(null);

  assert.equal(failedSaveB028.ok, false);
  assert.equal(failedSaveB028.stage, 'server_save');
  const docsB = getMockRecordsSnapshot().documents.filter(
    (d) => d.case_id === S383_HARNESS_CASE_ID && d.meta_values?.target_subject_id === S383_HARNESS_SAKSI_B_ID
  );
  assert.equal(docsB.length, 0);

  results.push(
    `PASS UJI 3 (Gagal Simpan BA Peran 028): LULUS | simpan 028 gagal ditolak | arsip B tersimpan=0`
  );

  // =========================================================================
  // UJI 4: Pergantian Target di Tengah Pemeriksaan (A -> B in-flight)
  // =========================================================================
  resetMockWriteLog();
  let activeId = saksiA.id;
  const pendingInFlight = attemptSaveBaHak({
    caseObj: syntheticCase,
    templateCode: S383_WOMEN_RIGHTS_CODE,
    subject: saksiA,
    role: 'Saksi',
    formValues: formA031,
    isCurrent: () => activeId === saksiA.id
  });
  activeId = saksiB.id;
  const inFlightRes = await pendingInFlight;
  const writesInFlight = getMockWriteLog().filter((w) => w.table === 'documents');

  assert.equal(inFlightRes.ok, false);
  assert.match(inFlightRes.reason, /berubah/);
  assert.equal(writesInFlight.length, 0);

  results.push(
    `PASS UJI 4 (Target Berubah In-Flight A->B): LULUS | status=DITOLAK | tulis documents=${writesInFlight.length}`
  );

  // =========================================================================
  // UJI 5: Isolasi Draft & Anti-Biodata Lama + Kombinasi Dinamis Perempuan/Lansia/Disabilitas
  // =========================================================================
  const draftStorage = createMemoryStorage();
  writeS383WitnessDraft(draftStorage, syntheticCase.id, saksiA.id, S383_WITNESS_ROLE_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Uraian Khusus A-028',
    NAMA_SAKSI: 'Biodata Terlarang'
  });
  writeS383WitnessDraft(draftStorage, syntheticCase.id, saksiA.id, S383_WOMEN_RIGHTS_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Uraian Khusus A-031'
  });
  writeS383WitnessDraft(draftStorage, syntheticCase.id, saksiB.id, S383_WITNESS_ROLE_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Uraian Khusus B-028'
  });

  const witnessBSparse = { ...saksiB, pekerjaan: '', pendidikan: '' };
  const stateA028 = buildS383WitnessFormState({
    previousValues: { NAMA_PIHAK: 'Biodata Lama Bocor', NOMOR_SURAT: 'BA.Hak.Saksi/..../2026' },
    witness: saksiA,
    caseId: syntheticCase.id,
    templateCode: S383_WITNESS_ROLE_CODE,
    buildPerson11TagsFn: buildPerson11Tags,
    storage: draftStorage
  });
  const stateB028 = buildS383WitnessFormState({
    previousValues: stateA028,
    witness: witnessBSparse,
    caseId: syntheticCase.id,
    templateCode: S383_WITNESS_ROLE_CODE,
    buildPerson11TagsFn: buildPerson11Tags,
    storage: draftStorage
  });

  assert.equal(stateA028.NOMOR_SURAT, '');
  assert.equal(stateA028.URAIAN_PEMENUHAN_HAK, 'Uraian Khusus A-028');
  assert.equal(stateB028.URAIAN_PEMENUHAN_HAK, 'Uraian Khusus B-028');
  assert.equal(stateB028.PEKERJAAN_SAKSI, '');
  assert.equal(stateB028.PENDIDIKAN_PIHAK, '');
  assert.equal(readS383WitnessDraft(draftStorage, syntheticCase.id, saksiA.id, S383_WITNESS_ROLE_CODE).NAMA_SAKSI, undefined);

  // Verifikasi resolver hak dinamis + render Word XML 032 (Lansia untuk Saksi Citra) & 031 (Perempuan untuk Tersangka Delta) & 030 (Disabilitas untuk Korban Epsilon)
  assert.deepEqual(
    getApplicableRightsDocsForSubject(saksiC, 'Saksi').map((d) => d.code),
    [S383_WITNESS_ROLE_CODE, S383_WOMEN_RIGHTS_CODE, BA_HAK_LANSIA_CODE]
  );
  assert.deepEqual(
    getApplicableRightsDocsForSubject(tskD, 'Tersangka').map((d) => d.code),
    [BA_HAK_TERSANGKA_CODE, S383_WOMEN_RIGHTS_CODE]
  );
  assert.deepEqual(
    getApplicableRightsDocsForSubject(korbanE, 'Korban').map((d) => d.code),
    [BA_HAK_KORBAN_CODE, S383_WOMEN_RIGHTS_CODE, BA_HAK_DISABILITAS_CODE]
  );

  // Render Word XML 032 (Lansia) untuk Saksi Citra (STATUS_PIHAK_HAK = 'Saksi') tanpa nomor
  const formC032 = {
    ...buildBaHakSubjectFormState({
      previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
      subject: saksiC,
      role: 'Saksi',
      caseId: syntheticCase.id,
      templateCode: BA_HAK_LANSIA_CODE,
      buildPerson11TagsFn: buildPerson11Tags,
      storage: draftStorage
    }),
    ...buildWaktuBATags('2026-05-09', '11:00', 'BA_HAK', '2026-05-09'),
    URAIAN_PEMENUHAN_HAK: 'Pembacaan hak lansia bagi Saksi Citra Perempuan Lansia.',
    ...companionWitnessFields
  };
  const saveC032 = await attemptSaveBaHak({
    caseObj: syntheticCase, templateCode: BA_HAK_LANSIA_CODE, subject: saksiC, role: 'Saksi', formValues: formC032
  });
  assert.equal(saveC032.ok, true);
  const blobC032 = await generateDocxBlob({
    template: makeTemplate(BA_HAK_LANSIA_CODE, 'BA pemberitahuan dan pembacaan hak orang lanjut usia'),
    caseData: isolatedCaseForA, activeCase: isolatedCaseForA, activeSuspect: null, suspectsList: [],
    formValues: formC032, docDate: '2026-05-09', personnelList: []
  });
  const xmlC032 = extractXmlTextFromBuffer(Buffer.from(await blobC032.blob.arrayBuffer()));
  assert.equal(xmlC032.includes('Saksi Citra Perempuan Lansia'), true);
  assert.equal([...xmlC032.matchAll(/\{[A-Z0-9_#/]+\}/g)].length, 0);

  // Render Word XML 031 (Perempuan) untuk Tersangka Delta (STATUS_PIHAK_HAK = 'Tersangka') tanpa nomor
  const formD031 = {
    ...buildBaHakSubjectFormState({
      previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
      subject: tskD,
      role: 'Tersangka',
      caseId: syntheticCase.id,
      templateCode: S383_WOMEN_RIGHTS_CODE,
      buildPerson11TagsFn: buildPerson11Tags,
      storage: draftStorage
    }),
    ...buildWaktuBATags('2026-05-09', '13:00', 'BA_HAK', '2026-05-09'),
    URAIAN_PEMENUHAN_HAK: 'Pembacaan hak perempuan bagi Tersangka Delta Perempuan.',
    ...companionWitnessFields
  };
  const saveD031 = await attemptSaveBaHak({
    caseObj: syntheticCase, templateCode: S383_WOMEN_RIGHTS_CODE, subject: tskD, role: 'Tersangka', formValues: formD031
  });
  assert.equal(saveD031.ok, true);
  const blobD031 = await generateDocxBlob({
    template: makeTemplate(S383_WOMEN_RIGHTS_CODE, 'BA pemberitahuan dan pembacaan hak perempuan'),
    caseData: isolatedCaseForA, activeCase: isolatedCaseForA, activeSuspect: null, suspectsList: [],
    formValues: formD031, docDate: '2026-05-09', personnelList: []
  });
  const xmlD031 = extractXmlTextFromBuffer(Buffer.from(await blobD031.blob.arrayBuffer()));
  assert.equal(xmlD031.includes('Tersangka Delta Perempuan'), true);
  assert.equal(xmlD031.includes('Tersangka'), true);
  assert.equal([...xmlD031.matchAll(/\{[A-Z0-9_#/]+\}/g)].length, 0);

  results.push(
    `PASS UJI 5 (Isolasi Draft + Kombinasi Perempuan/Lansia/Disabilitas Tanpa Nomor): LULUS | kunci draft=${draftStorage.keys().length} | 032 Saksi Citra (Lansia) & 031 Tersangka Delta (Perempuan) lulus simpan & Word XML 0 sisa tag`
  );

  // =========================================================================
  // UJI 6: Pemuatan Ulang 2 Arsip Saksi A & Guard Pratinjau onBeforeFinalOutput
  // =========================================================================
  const { data: reloadedDocs, error: reloadErr } = await supabase
    .from('documents')
    .select('*')
    .eq('case_id', S383_HARNESS_CASE_ID);
  assert.equal(reloadErr, null);

  const witnessADocs = (reloadedDocs || []).filter(
    (d) => d.meta_values?.target_subject_id === S383_HARNESS_SAKSI_A_ID
  );
  const docA028 = witnessADocs.find((d) => d.template_code === S383_WITNESS_ROLE_CODE);
  const docA031 = witnessADocs.find((d) => d.template_code === S383_WOMEN_RIGHTS_CODE);

  assert.equal(witnessADocs.length, 2);
  assert.ok(docA028 && docA031);
  assert.notEqual(docA028.id, docA031.id);
  assert.notEqual(docA028.template_code, docA031.template_code);
  assert.equal(docA028.case_id, docA031.case_id);
  assert.equal(docA028.meta_values.target_subject_id, docA031.meta_values.target_subject_id);

  const previewGuardA = await verifyS383ActionGuard({
    client: supabase, caseId: syntheticCase.id, templateCode: S383_WOMEN_RIGHTS_CODE,
    witnessId: saksiA.id, formValues: formA031, buildPerson11TagsFn: buildPerson11Tags, isCurrent: () => true
  });
  const previewGuardB = await verifyBaHakActionGuard({
    client: supabase, caseId: syntheticCase.id, templateCode: BA_HAK_LANSIA_CODE,
    subjectId: saksiB.id, role: 'Saksi', formValues: formB032, buildPerson11TagsFn: buildPerson11Tags, isCurrent: () => true
  });
  const previewGuardTampered = await verifyS383ActionGuard({
    client: supabase, caseId: syntheticCase.id, templateCode: S383_WOMEN_RIGHTS_CODE,
    witnessId: saksiA.id, formValues: { ...formA031, STATUS_PIHAK_HAK: 'Korban' }, buildPerson11TagsFn: buildPerson11Tags, isCurrent: () => true
  });

  assert.equal(previewGuardA.ok, true);
  assert.equal(previewGuardB.ok, false);
  assert.equal(previewGuardTampered.ok, false);

  results.push(
    `PASS UJI 6 (Reload 2 Arsip A & Guard Pratinjau): LULUS | arsip A dimuat ulang=${witnessADocs.length} ([028, 031], case_id=${docA028.case_id}, target_subject_id=${docA028.meta_values.target_subject_id}) | onBeforeFinalOutput: A=LULUS, B=DIBLOKIR, status-diubah=DIBLOKIR`
  );

  // =========================================================================
  // UJI 7: Jalur Unduh Lengkap Seluruh 7 Kode BA Hak (027-033) Tanpa Nomor
  // =========================================================================
  const prereqMod = await server.ssrLoadModule('/src/views/mindik/mindikPrerequisites.js');
  const { data: allMockTpls } = await supabase.from('document_templates').select('*');
  const { data: latestDocsForDownload } = await supabase.from('documents').select('*').eq('case_id', S383_HARNESS_CASE_ID);
  const { checkMissingAtasanSigner, validateSuspectTapRules } = gen;

  const downloadChecks = [
    [BA_HAK_TERSANGKA_CODE, tskD, 'Tersangka'],
    [S383_WITNESS_ROLE_CODE, saksiA, 'Saksi'],
    [BA_HAK_KORBAN_CODE, korbanE, 'Korban'],
    [BA_HAK_DISABILITAS_CODE, saksiA, 'Saksi'],
    [S383_WOMEN_RIGHTS_CODE, saksiA, 'Saksi'],
    [BA_HAK_LANSIA_CODE, saksiC, 'Saksi'],
    ['BA_PEMULIHAN_HAK', tskD, 'Tersangka']
  ];

  for (const [dlCode, dlSubj, dlRole] of downloadChecks) {
    const dlTpl = allMockTpls.find((t) => t.code === dlCode);
    assert.ok(dlTpl && dlTpl.file_path, `Template ${dlCode} wajib memiliki file_path`);
    const pr = prereqMod.checkPrerequisite(dlCode, syntheticCase, latestDocsForDownload);
    assert.equal(pr.allowed, true, `Prasyarat ${dlCode} harus lolos: ${pr.reason || ''}`);
    const atasanRes = checkMissingAtasanSigner({
      template: dlTpl, formValues: {}, activeCase: syntheticCase, personnelList: [], archivedDocs: latestDocsForDownload
    });
    assert.equal(atasanRes.missing, false, `Atasan guard tidak boleh memblokir ${dlCode}`);
    const tapRes = validateSuspectTapRules({
      template: dlTpl, activeCase: syntheticCase, archivedDocs: latestDocsForDownload, targetSuspects: [dlSubj]
    });
    assert.equal(tapRes.blocked, false, `TAP guard tidak boleh memblokir ${dlCode}`);

    const dlForm = {
      ...buildBaHakSubjectFormState({
        previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
        subject: dlSubj,
        role: dlRole,
        caseId: syntheticCase.id,
        templateCode: dlCode,
        buildPerson11TagsFn: buildPerson11Tags,
        storage: draftStorage
      }),
      ...buildWaktuBATags('2026-05-09', '10:00', 'BA_HAK', '2026-05-09'),
      URAIAN_PEMENUHAN_HAK: `Uji unduh ${dlCode} tanpa nomor surat.`,
      ...companionWitnessFields
    };
    const guardDl = await verifyBaHakActionGuard({
      client: supabase,
      caseId: syntheticCase.id,
      templateCode: dlCode,
      subjectId: dlSubj.id,
      role: dlRole,
      formValues: dlForm,
      buildPerson11TagsFn: buildPerson11Tags,
      isCurrent: () => true
    });
    assert.equal(guardDl.ok, true, `Guard unduh ${dlCode} harus lolos: ${guardDl.reason || ''}`);

    const isTskDoc = dlCode === BA_HAK_TERSANGKA_CODE || dlCode === 'BA_PEMULIHAN_HAK';
    const renderCase = buildS383IsolatedCaseForRender(syntheticCase, { keepSuspect: isTskDoc ? dlSubj : null });
    const blobOut = await generateDocxBlob({
      template: dlTpl,
      caseData: renderCase,
      activeCase: renderCase,
      activeSuspect: isTskDoc ? dlSubj : null,
      suspectsList: isTskDoc ? [dlSubj] : [],
      formValues: dlForm,
      docDate: '2026-05-09',
      personnelList: []
    });
    assert.equal(blobOut.hasPhysicalFile, true, `Render ${dlCode} harus menghasilkan berkas fisik`);
    assert.ok(blobOut.blob && blobOut.blob.size > 0, `Blob ${dlCode} harus non-kosong`);
    assert.ok(blobOut.filename && blobOut.filename.endsWith('.docx'), `Filename ${dlCode} harus berakhiran .docx`);
  }

  results.push(
    `PASS UJI 7 (Jalur Unduh 7/7 Kode BA Hak 027-033): LULUS | seluruh 027-033 lolos prereq + signer + TAP + guard + generateDocxBlob (size > 0, .docx valid tanpa NOMOR_SURAT)`
  );

  // =========================================================================
  // UJI 8: Pembersihan Pohon Mindik, 3 Field Saksi (Polri vs Sipil), & Bebas URAIAN_PEMENUHAN_HAK
  // =========================================================================
  {
    // 8a. Tidak ada lagi node BA Hak (Lama) / (Format Awal) di seluruh Pohon Mindik
    const allTreeNodes = [];
    for (const st of MINDIK_TREE_STAGES) {
      for (const rd of st.rootDocs || []) allTreeNodes.push({ stage: st.id, branch: 'root', ...rd });
      for (const br of st.branches || []) {
        for (const d of br.docs || []) allTreeNodes.push({ stage: st.id, branch: br.id, ...d });
      }
    }
    const legacyNodes = allTreeNodes.filter((n) =>
      /\((lama|format awal)\)/i.test(`${n.badge || ''} ${n.shortTitle || ''}`) ||
      ['HAK_SAKSI', 'HAK_KORBAN', 'HAK_PEREMPUAN', 'BA_HAK_TSK'].includes(n.code)
    );
    assert.deepEqual(legacyNodes, [], `Tidak boleh ada node BA Hak (Lama)/(Format Awal) tersisa di Pohon Mindik: ${JSON.stringify(legacyNodes)}`);

    const stage3 = MINDIK_TREE_STAGES.find((st) => st.id === 'STAGE_3_PANGGIL_GELEDAH_SITA');
    const branchHak = stage3?.branches?.find((b) => b.id === 'BRANCH_3_PEMENUHAN_PEMULIHAN_HAK');
    assert.ok(branchHak, 'Cabang BRANCH_3_PEMENUHAN_PEMULIHAN_HAK harus tersedia di Tahap 3');
    assert.equal(branchHak.docs.length, 6, 'Cabang BA Pemenuhan & Pemulihan Hak wajib berisi tepat 6 dokumen bersih');

    // 8b. Tidak ada field URAIAN_PEMENUHAN_HAK pada MINDIK_PRESETS untuk ke-7 BA Hak
    const baHakPresetCodes = [
      BA_HAK_TERSANGKA_CODE,
      S383_WITNESS_ROLE_CODE,
      BA_HAK_KORBAN_CODE,
      BA_HAK_DISABILITAS_CODE,
      S383_WOMEN_RIGHTS_CODE,
      BA_HAK_LANSIA_CODE,
      'BA_PEMULIHAN_HAK'
    ];
    for (const code of baHakPresetCodes) {
      const cfgT8 = getTahap8Config(code);
      assert.equal(cfgT8.isTahap8Doc, true, `${code} wajib terdeteksi oleh getTahap8Config`);
      assert.equal(cfgT8.needs2Saksi, true, `${code} wajib menampilkan 2 saksi pendamping`);
      const presetFields = MINDIK_PRESETS[code] || [];
      assert.equal(
        presetFields.some((f) => String(f.tag || '').toUpperCase() === 'URAIAN_PEMENUHAN_HAK'),
        false,
        `Preset ${code} tidak boleh lagi menampilkan field URAIAN_PEMENUHAN_HAK`
      );
    }
    // Alias BA Hak Tersangka tetap terdeteksi
    assert.equal(getTahap8Config('BA_HAK_TSK').isTahap8Doc, true);
    assert.equal(getTahap8Config('BA_HAK_TSK').needs2Saksi, true);

    // 8c. Payload BA Hak 17-21 lulus penuh tanpa URAIAN_PEMENUHAN_HAK & hanya 3 field saksi (Polri vs Sipil)
    const saksi3FieldPolriDanSipil = {
      SAKSI_1_TIPE: 'polri',
      SAKSI_1_PERSONEL_ID: 'pers-polri-u8-1',
      NAMA_SAKSI_1: 'BRIPKA SAKSI POLRI SATU',
      PEKERJAAN_SAKSI_1: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
      ALAMAT_SAKSI_1: PENYITAAN_POLRI_DEFAULT_ALAMAT,
      SAKSI_2_TIPE: 'sipil',
      SAKSI_2_PERSONEL_ID: '',
      NAMA_SAKSI_2: 'Warga Saksi Sipil Dua',
      PEKERJAAN_SAKSI_2: 'Wiraswasta',
      ALAMAT_SAKSI_2: 'Desa Tirawuta, Kab. Kolaka Timur'
    };

    const baHak17To21Checks = [
      [S383_WITNESS_ROLE_CODE, saksiA, 'Saksi'],
      [BA_HAK_KORBAN_CODE, korbanE, 'Korban'],
      [BA_HAK_DISABILITAS_CODE, saksiA, 'Saksi'],
      [S383_WOMEN_RIGHTS_CODE, saksiA, 'Saksi'],
      [BA_HAK_LANSIA_CODE, saksiC, 'Saksi']
    ];

    for (const [hakCode, hakSubj, hakRole] of baHak17To21Checks) {
      const formNoUraian = {
        ...buildBaHakSubjectFormState({
          previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
          subject: hakSubj,
          role: hakRole,
          caseId: syntheticCase.id,
          templateCode: hakCode,
          buildPerson11TagsFn: buildPerson11Tags,
          storage: createMemoryStorage()
        }),
        ...buildWaktuBATags('2026-05-09', '10:00', 'BA_HAK', '2026-05-09'),
        ...saksi3FieldPolriDanSipil
      };
      delete formNoUraian.URAIAN_PEMENUHAN_HAK;

      const guardNoUraian = await verifyBaHakActionGuard({
        client: supabase,
        caseId: syntheticCase.id,
        templateCode: hakCode,
        subjectId: hakSubj.id,
        role: hakRole,
        formValues: formNoUraian,
        buildPerson11TagsFn: buildPerson11Tags,
        isCurrent: () => true
      });
      assert.equal(guardNoUraian.ok, true, `Guard ${hakCode} wajib lolos tanpa URAIAN_PEMENUHAN_HAK: ${guardNoUraian.reason || ''}`);

      const payload = buildMindikPayload({
        activeCase: syntheticCase,
        archivedDocs: latestDocsForDownload,
        template: { code: hakCode, title: `BA Hak ${hakCode}` },
        formValues: formNoUraian
      });

      assert.equal(payload.NAMA_SAKSI_1, 'BRIPKA SAKSI POLRI SATU');
      assert.equal(payload.PEKERJAAN_SAKSI_1, 'Polri');
      assert.equal(payload.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur');
      assert.equal(payload.NAMA_SAKSI_2, 'Warga Saksi Sipil Dua');
      assert.equal(payload.PEKERJAAN_SAKSI_2, 'Wiraswasta');
      assert.equal(payload.ALAMAT_SAKSI_2, 'Desa Tirawuta, Kab. Kolaka Timur');

      // Field saksi non-3-isian dan URAIAN_PEMENUHAN_HAK wajib bersih (string kosong '', tidak undefined, tidak bocor NIK saksi lain)
      for (const hiddenKey of [
        'NIK_SAKSI_1', 'TTL_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'JABATAN_SAKSI_1',
        'NIK_SAKSI_2', 'TTL_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'JABATAN_SAKSI_2',
        'URAIAN_PEMENUHAN_HAK'
      ]) {
        assert.notEqual(payload[hiddenKey], undefined, `${hakCode}: ${hiddenKey} tidak boleh undefined`);
        assert.equal(typeof payload[hiddenKey], 'string', `${hakCode}: ${hiddenKey} harus bertipe string`);
      }
      assert.equal(payload.NIK_SAKSI_1, '', `${hakCode}: NIK_SAKSI_1 tidak boleh membocorkan NIK saksi perkara saat mode Polri 3-field`);
      assert.equal(payload.NIK_SAKSI_2, '', `${hakCode}: NIK_SAKSI_2 tidak boleh membocorkan NIK saksi perkara saat mode Sipil 3-field`);

      // Render in-memory .docx tanpa URAIAN_PEMENUHAN_HAK dan hanya 3 field saksi
      const dlTpl = allMockTpls.find((t) => t.code === hakCode);
      const renderCase = buildS383IsolatedCaseForRender(syntheticCase);
      const blobNoUraian = await generateDocxBlob({
        template: dlTpl,
        caseData: renderCase,
        activeCase: renderCase,
        activeSuspect: null,
        suspectsList: [],
        formValues: formNoUraian,
        docDate: '2026-05-09',
        personnelList: []
      });
      assert.equal(blobNoUraian.hasPhysicalFile, true);
      const xmlNoUraian = extractXmlTextFromBuffer(Buffer.from(await blobNoUraian.blob.arrayBuffer()));
      assert.equal(xmlNoUraian.includes('BRIPKA SAKSI POLRI SATU'), true, `${hakCode}: nama Saksi 1 Polri wajib tercetak`);
      assert.equal(xmlNoUraian.includes('Aspolres Kolaka Timur'), true, `${hakCode}: alamat Saksi 1 Polri wajib tercetak`);
      assert.equal(xmlNoUraian.includes('Warga Saksi Sipil Dua'), true, `${hakCode}: nama Saksi 2 Sipil wajib tercetak`);
      assert.equal(xmlNoUraian.includes('undefined'), false, `${hakCode}: XML tidak boleh mengandung "undefined"`);
      assert.equal([...xmlNoUraian.matchAll(/\{[A-Z0-9_#/]+\}/g)].length, 0, `${hakCode}: 0 tag mentah tersisa`);
    }

    results.push(
      'PASS UJI 8 (Pohon Mindik Bersih 6 Node, 3-Field Saksi Polri/Sipil & Bebas URAIAN_PEMENUHAN_HAK 17-21): LULUS | 0 node (Lama)/(Format Awal), 0 undefined, 0 tag tersisa'
    );
  }

  // =========================================================================
  // UJI 9: Reproduksi Kasus Nyata (1 Saksi fdgndgn + 2 Korban RAHMA/RESKY + 2 Tersangka)
  //        Anti-Overwrite Saksi 1 & 2 pada Preview & .docx untuk Seluruh 7 BA Hak + Alias
  // =========================================================================
  {
    // 9a. isBaHakDoc mengenali seluruh 7 kode BA Hak beserta seluruh aliasnya (menyembunyikan pemilih subjek generik)
    const allBaHakCodesAndAliases = [
      BA_HAK_TERSANGKA_CODE,
      '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
      'BA_HAK_TSK',
      'BA_BERITAHU_HAK_TSK',
      S383_WITNESS_ROLE_CODE,
      '17_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
      'HAK_SAKSI',
      BA_HAK_KORBAN_CODE,
      '18_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN',
      'HAK_KORBAN',
      BA_HAK_DISABILITAS_CODE,
      '19_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS',
      S383_WOMEN_RIGHTS_CODE,
      '20_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN',
      'HAK_PEREMPUAN',
      BA_HAK_LANSIA_CODE,
      '21_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA',
      'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_LANSIA',
      'BA_PEMULIHAN_HAK',
      '22_BA_PEMULIHAN_HAK',
      'BA_PEMULIHAN_HAK_PASCA_PRAPERADILAN'
    ];
    for (const c of allBaHakCodesAndAliases) {
      assert.equal(isBaHakDoc(c), true, `isBaHakDoc("${c}") wajib true agar pemilih subjek generik disembunyikan`);
    }
    for (const nonHak of ['SPRIN_SIDIK', 'BA_PENYITAAN', 'SPRIN_KAP_DAN_BA', 'SPDP_TSK']) {
      assert.equal(isBaHakDoc(nonHak), false, `isBaHakDoc("${nonHak}") wajib false`);
    }

    // 9b. Perkara reproduksi nyata: 1 Saksi (fdgndgn), 2 Korban (RAHMA Perempuan, RESKY), 2 Tersangka
    const reproSaksi = {
      id: 'witness-v1-99999999-9999-4999-8999-999999999991',
      nama: 'fdgndgn',
      nik: '7407999999990001',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kolaka Timur, 01 Januari 1995',
      pekerjaan: 'Wiraswasta',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      alamat: 'Desa Nelombu Kecamatan Mowewe Kabupaten Kolaka Timur',
      status: 'saksi'
    };
    const reproKorbanRahma = {
      id: 'vic-repro-rahma',
      nama: 'RAHMA',
      nik: '7407999999990002',
      jenis_kelamin: 'Perempuan',
      ttl: 'Tirawuta, 09 Januari 2009',
      umur: '17',
      pekerjaan: 'Pelajar',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      status_kawin: 'Belum Kawin',
      alamat: 'Desa Tirawuta, Kab. Kolaka Timur',
      status: 'korban'
    };
    const reproKorbanResky = {
      id: 'vic-repro-resky',
      nama: 'RESKY',
      nik: '7407999999990003',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kolaka, 12 Februari 2000',
      pekerjaan: 'Mahasiswa',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      alamat: 'Desa Rate-Rate, Kab. Kolaka Timur',
      status: 'korban'
    };
    const reproTsk1 = {
      id: 'suspect-v1-99999999-9999-4999-8999-999999999901',
      nama: 'Tersangka Repro Satu',
      nik: '7407999999990004',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kendari, 05 Mei 1990',
      pekerjaan: 'Swasta',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      alamat: 'Desa Ladongi, Kab. Kolaka Timur',
      status: 'tersangka'
    };
    const reproTsk2 = {
      id: 'suspect-v1-99999999-9999-4999-8999-999999999902',
      nama: 'Tersangka Repro Dua',
      nik: '7407999999990005',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kolaka, 07 Juli 1992',
      pekerjaan: 'Petani',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      alamat: 'Desa Poli-Polia, Kab. Kolaka Timur',
      status: 'tersangka'
    };

    const reproCase = {
      ...syntheticCase,
      id: 'CASE-REPRO-BA-HAK-01',
      pelapor_name: reproKorbanRahma.nama,
      nama_pelapor: reproKorbanRahma.nama,
      saksi_list: [reproSaksi],
      saksi: [reproSaksi],
      victims: [reproKorbanRahma, reproKorbanResky],
      pelapor_list: [reproKorbanRahma, reproKorbanResky],
      tersangka_list: [reproTsk1, reproTsk2],
      references: {
        saksi_list: [reproSaksi],
        saksi: [reproSaksi],
        victims: [reproKorbanRahma, reproKorbanResky],
        pelapor_list: [reproKorbanRahma, reproKorbanResky],
        tersangka_list: [reproTsk1, reproTsk2]
      }
    };

    // Sertakan pula stale lowercase keys dari template sebelumnya untuk membuktikan anti-overwrite 100%
    const reproPolriCompanion = {
      SAKSI_1_TIPE: 'polri',
      SAKSI_1_PERSONEL_ID: 'pers-gabriel',
      NAMA_SAKSI_1: 'GABRIEL BAYU KURNIAWAN',
      PEKERJAAN_SAKSI_1: 'Polri',
      ALAMAT_SAKSI_1: 'Aspolres Kolaka Timur',
      // Simulasi stale lowercase keys dari template sebelumnya yang pernah memicu overwrite fdgndgn
      nama_saksi_1: 'fdgndgn',
      pekerjaan_saksi_1: 'Wiraswasta',
      alamat_saksi_1: 'Desa Nelombu Kecamatan Mowewe Kabupaten Kolaka Timur',
      SAKSI_2_TIPE: 'polri',
      SAKSI_2_PERSONEL_ID: 'pers-ashar',
      NAMA_SAKSI_2: 'MUH. ASHAR, S.H.',
      PEKERJAAN_SAKSI_2: 'Polri',
      ALAMAT_SAKSI_2: 'Aspolres Kolaka Timur'
    };

    const all7ReproScenarios = [
      [BA_HAK_TERSANGKA_CODE, reproTsk1, 'Tersangka'],
      [S383_WITNESS_ROLE_CODE, reproSaksi, 'Saksi'],
      [BA_HAK_KORBAN_CODE, reproKorbanRahma, 'Korban'],
      [BA_HAK_DISABILITAS_CODE, reproKorbanRahma, 'Korban'],
      [S383_WOMEN_RIGHTS_CODE, reproKorbanRahma, 'Korban'],
      [BA_HAK_LANSIA_CODE, reproKorbanRahma, 'Korban'],
      ['BA_PEMULIHAN_HAK', reproTsk1, 'Tersangka']
    ];

    for (const [rCode, rSubj, rRole] of all7ReproScenarios) {
      const baseForm = {
        ...buildBaHakSubjectFormState({
          previousValues: {
            TANGGAL_SURAT: '2026-05-09',
            TEMPAT_SURAT: 'Tirawuta',
            nama_saksi_1: 'fdgndgn',
            pekerjaan_saksi_1: 'Wiraswasta',
            alamat_saksi_1: 'Desa Nelombu Kecamatan Mowewe Kabupaten Kolaka Timur'
          },
          subject: rSubj,
          role: rRole,
          caseId: reproCase.id,
          templateCode: rCode,
          buildPerson11TagsFn: buildPerson11Tags,
          storage: createMemoryStorage()
        }),
        ...buildWaktuBATags('2026-05-09', '10:00', 'BA_HAK', '2026-05-09'),
        ...reproPolriCompanion
      };

      // 1) Payload pratinjau langsung (buildMindikPayload)
      const previewPayload = buildMindikPayload({
        activeCase: reproCase,
        activeSuspect: rRole === 'Tersangka' ? rSubj : null,
        suspectsList: [reproTsk1, reproTsk2, reproSaksi],
        archivedDocs: [],
        template: { code: rCode, title: `BA Hak ${rCode}` },
        formValues: baseForm
      });
      assert.equal(previewPayload.NAMA_SAKSI_1, 'GABRIEL BAYU KURNIAWAN', `${rCode}: preview NAMA_SAKSI_1 wajib GABRIEL`);
      assert.equal(previewPayload.PEKERJAAN_SAKSI_1, 'Polri', `${rCode}: preview PEKERJAAN_SAKSI_1 wajib Polri`);
      assert.equal(previewPayload.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur', `${rCode}: preview ALAMAT_SAKSI_1 wajib Aspolres`);
      assert.equal(previewPayload.NAMA_SAKSI_2, 'MUH. ASHAR, S.H.', `${rCode}: preview NAMA_SAKSI_2 wajib MUH. ASHAR`);
      assert.equal(previewPayload.PEKERJAAN_SAKSI_2, 'Polri');
      assert.equal(previewPayload.ALAMAT_SAKSI_2, 'Aspolres Kolaka Timur');
      assert.notEqual(previewPayload.NAMA_SAKSI_1, 'fdgndgn');
      assert.notEqual(previewPayload.PEKERJAAN_SAKSI_1, 'Wiraswasta');
      assert.equal(String(previewPayload.ALAMAT_SAKSI_1).includes('Desa Nelombu'), false);
      if (rCode === S383_WITNESS_ROLE_CODE) {
        assert.equal(previewPayload.NAMA_SAKSI, 'fdgndgn', '17_BA_HAK_SAKSI: pihak penerima hak tetap terpisah dari Saksi Pendamping 1');
      }

      // 2) Render penuh generateDocxBlob (jalur OfficialDocPreview & unduh .docx)
      const dlTpl = allMockTpls.find((t) => t.code === rCode);
      const blobRes = await generateDocxBlob({
        template: dlTpl,
        caseData: reproCase,
        activeCase: reproCase,
        activeSuspect: rRole === 'Tersangka' ? rSubj : null,
        suspectsList: rRole === 'Tersangka' ? [rSubj] : [],
        formValues: baseForm,
        docDate: '2026-05-09',
        personnelList: []
      });
      assert.equal(blobRes.dataMap.NAMA_SAKSI_1, 'GABRIEL BAYU KURNIAWAN', `${rCode}: dataMap NAMA_SAKSI_1 wajib GABRIEL`);
      assert.equal(blobRes.dataMap.PEKERJAAN_SAKSI_1, 'Polri');
      assert.equal(blobRes.dataMap.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur');
      assert.equal(blobRes.dataMap.NAMA_SAKSI_2, 'MUH. ASHAR, S.H.');
      assert.equal(blobRes.dataMap.PEKERJAAN_SAKSI_2, 'Polri');
      assert.equal(blobRes.dataMap.ALAMAT_SAKSI_2, 'Aspolres Kolaka Timur');

      const xmlOut = extractXmlTextFromBuffer(Buffer.from(await blobRes.blob.arrayBuffer()));
      assert.equal(xmlOut.includes('GABRIEL BAYU KURNIAWAN'), true, `${rCode}: XML wajib memuat GABRIEL BAYU KURNIAWAN`);
      assert.equal(xmlOut.includes('MUH. ASHAR, S.H.'), true, `${rCode}: XML wajib memuat MUH. ASHAR, S.H.`);
      assert.equal([...xmlOut.matchAll(/\{[A-Z0-9_#/]+\}/g)].length, 0, `${rCode}: XML wajib 0 sisa tag`);
      if (rCode !== S383_WITNESS_ROLE_CODE) {
        assert.equal(xmlOut.includes('fdgndgn'), false, `${rCode}: XML tidak boleh membocorkan saksi perkara fdgndgn`);
        assert.equal(xmlOut.includes('Desa Nelombu'), false, `${rCode}: XML tidak boleh membocorkan alamat saksi perkara`);
      }
    }

    // 9c. Uji kombinasi Saksi 1 = Saksi Sipil manual & Saksi 2 = Personel Polri + perpindahan Polri -> Sipil bebas bocor
    const sipilAfterPolriForm = {
      ...buildBaHakSubjectFormState({
        previousValues: { TANGGAL_SURAT: '2026-05-09', TEMPAT_SURAT: 'Tirawuta' },
        subject: reproKorbanRahma,
        role: 'Korban',
        caseId: reproCase.id,
        templateCode: BA_HAK_KORBAN_CODE,
        buildPerson11TagsFn: buildPerson11Tags,
        storage: createMemoryStorage()
      }),
      ...buildWaktuBATags('2026-05-09', '11:00', 'BA_HAK', '2026-05-09'),
      SAKSI_1_TIPE: 'sipil',
      SAKSI_1_PERSONEL_ID: '',
      NAMA_SAKSI_1: 'Saksi Sipil Manual Satu',
      PEKERJAAN_SAKSI_1: 'Petani',
      ALAMAT_SAKSI_1: 'Desa Rate-Rate, Kab. Kolaka Timur',
      SAKSI_2_TIPE: 'polri',
      SAKSI_2_PERSONEL_ID: 'pers-ashar',
      NAMA_SAKSI_2: 'MUH. ASHAR, S.H.',
      PEKERJAAN_SAKSI_2: 'Polri',
      ALAMAT_SAKSI_2: 'Aspolres Kolaka Timur'
    };
    const korbTpl = allMockTpls.find((t) => t.code === BA_HAK_KORBAN_CODE);
    const mixedRes = await generateDocxBlob({
      template: korbTpl,
      caseData: reproCase,
      activeCase: reproCase,
      activeSuspect: null,
      suspectsList: [],
      formValues: sipilAfterPolriForm,
      docDate: '2026-05-09',
      personnelList: []
    });
    assert.equal(mixedRes.dataMap.NAMA_SAKSI_1, 'Saksi Sipil Manual Satu');
    assert.equal(mixedRes.dataMap.PEKERJAAN_SAKSI_1, 'Petani');
    assert.equal(mixedRes.dataMap.ALAMAT_SAKSI_1, 'Desa Rate-Rate, Kab. Kolaka Timur');
    assert.notEqual(mixedRes.dataMap.PEKERJAAN_SAKSI_1, 'Polri');
    assert.notEqual(mixedRes.dataMap.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur');
    assert.equal(mixedRes.dataMap.NAMA_SAKSI_2, 'MUH. ASHAR, S.H.');
    assert.equal(mixedRes.dataMap.PEKERJAAN_SAKSI_2, 'Polri');
    assert.equal(mixedRes.dataMap.ALAMAT_SAKSI_2, 'Aspolres Kolaka Timur');

    // Simulasi perpindahan Polri -> Sipil tanpa mengisi manual pekerjaan/alamat: wajib kosong (tidak menempel Polri/Aspolres)
    const switchToSipilBlankForm = {
      ...sipilAfterPolriForm,
      SAKSI_1_TIPE: 'sipil',
      SAKSI_1_PERSONEL_ID: '',
      NAMA_SAKSI_1: 'Warga Baru Sipil',
      PEKERJAAN_SAKSI_1: '',
      ALAMAT_SAKSI_1: ''
    };
    const blankSipilRes = await generateDocxBlob({
      template: korbTpl,
      caseData: reproCase,
      activeCase: reproCase,
      activeSuspect: null,
      suspectsList: [],
      formValues: switchToSipilBlankForm,
      docDate: '2026-05-09',
      personnelList: []
    });
    assert.equal(blankSipilRes.dataMap.NAMA_SAKSI_1, 'Warga Baru Sipil');
    assert.equal(blankSipilRes.dataMap.PEKERJAAN_SAKSI_1, '');
    assert.equal(blankSipilRes.dataMap.ALAMAT_SAKSI_1, '');
    assert.equal(blankSipilRes.dataMap.NAMA_SAKSI_1.includes('fdgndgn'), false);

    results.push(
      'PASS UJI 9 (Reproduksi Nyata 1 Saksi fdgndgn + 2 Korban RAHMA/RESKY + 2 Tersangka pada 7/7 BA Hak + Alias): LULUS | 0 overwrite Saksi 1/2 di preview & .docx, mode Sipil+Polri & switch Polri->Sipil bersih'
    );
  }

  console.log('\n=== RINGKASAN MATRIKS UJI S-38.3 & BA HAK DINAMIS (NON-PRODUCTION) ===');
  for (const line of results) {
    console.log(line);
  }
} finally {
  globalThis.fetch = originalFetch;
  await server.close();
}
