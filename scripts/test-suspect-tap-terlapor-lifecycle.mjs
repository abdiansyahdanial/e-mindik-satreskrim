import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function run() {
  const server = await createServer({
    root: rootDir,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
    appType: 'custom',
    resolve: {
      alias: {
        [path.resolve(rootDir, 'src/supabaseClient.js')]: path.resolve(
          rootDir,
          'scripts/spdp-harness/supabase-mock.js'
        )
      }
    }
  });

  try {
    const core = await server.ssrLoadModule('/src/services/mindikCoreUtils.js');
    const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');

    const {
      SUSPECT_ID_PREFIX,
      createSuspectId,
      ensurePermanentSuspectId,
      extractRawUuidFromSuspectId,
      inspectSuspectActiveTapDocs,
      getSuspectTapStatus,
      resolvePerSuspectDocuments,
      hydrateCaseTerlaporList,
      hydrateCaseTersangkaList,
      resolveCaseTerlaporFallback,
      transferTerlaporToTersangkaState,
      buildCaseSubjectsSavePayload
    } = core;

    const {
      validateSuspectTapRules,
      getIssuedDocumentForSuspect,
      buildMindikPayload
    } = gen;

    const assertNoForbiddenWords = (text, ctxLabel) => {
      const s = String(text || '');
      assert.ok(!/\b(presisi|roadmap|supabase|disahkan|sahkan)\b/i.test(s), `${ctxLabel}: ditemukan kata terlarang pada "${s}"`);
      assert.ok(!/\bsah\b/i.test(s), `${ctxLabel}: ditemukan kata terlarang "sah" pada "${s}"`);
    };

    const sprinSidik = {
      id: 'doc-lc-sidik-01',
      case_id: 'CASE-LC-01',
      template_code: 'SPRIN_SIDIK',
      doc_number: 'SP.Sidik/36/V/RES.1.24./2026/Satreskrim',
      doc_title: 'Surat Perintah Penyidikan',
      meta_values: { TANGGAL_SURAT: '2026-05-10' },
      created_at: '2026-05-10T08:00:00Z'
    };

    const baseCase = {
      id: 'CASE-LC-01',
      no_lp: 'LP/B/37/V/2026/SPKT/Polres Koltim',
      nomor_lp: 'LP/B/37/V/2026/SPKT/Polres Koltim',
      tanggal_lp: '2026-05-09',
      tindak_pidana: 'Pengeroyokan Sintetis',
      pasal_uu: 'Pasal 170 KUHP (Sintetis)',
      pelapor_name: 'Pelapor Sintetis LC',
      nama_pelapor: 'Pelapor Sintetis LC',
      locus: 'Desa Tirawuta Sintetis',
      tempus: '09 Mei 2026, Pukul 10.00 WITA',
      kasat_nama: 'KASAT SINTETIS LC',
      kasat_pangkat: 'AKP',
      kasat_nrp: '77001122',
      penyidik_1_nama: 'PENYIDIK SINTETIS LC',
      penyidik_1_pangkat: 'IPDA',
      penyidik_1_nrp: '88003344',
      penyidik_1_jabatan: 'Penyidik',
      references: {}
    };

    // =========================================================================
    // SKENARIO 1 — MULTI-TERSANGKA (2 & 3 ORANG) DENGAN TAP_TSK MASING-MASING
    // =========================================================================
    {
      const tsk1Id = createSuspectId();
      const tsk2Id = createSuspectId();
      const tsk3Id = createSuspectId();
      assert.ok(tsk1Id.startsWith(SUSPECT_ID_PREFIX) && tsk2Id.startsWith(SUSPECT_ID_PREFIX) && tsk3Id.startsWith(SUSPECT_ID_PREFIX));
      assert.notEqual(tsk1Id, tsk2Id);
      assert.equal(ensurePermanentSuspectId(tsk1Id), tsk1Id, 'ID permanen tidak boleh berubah saat diedit');
      assert.ok(extractRawUuidFromSuspectId(tsk1Id), 'UUID mentah wajib terekstrak dari suspect-v1-<uuid>');

      const tsk1 = {
        id: tsk1Id,
        nama: 'Tersangka Satu Sintetis',
        nik: '7405000000000037',
        pekerjaan: 'Wiraswasta',
        alamat: 'Alamat Satu Sintetis',
        status: 'tersangka'
      };
      const tsk2 = {
        id: tsk2Id,
        nama: 'Tersangka Dua Sintetis',
        nik: '7405000000000038',
        pekerjaan: 'Karyawan',
        alamat: 'Alamat Dua Sintetis',
        status: 'tersangka'
      };
      const tsk3 = {
        id: tsk3Id,
        nama: 'Tersangka Tiga Sintetis',
        nik: '7405000000000039',
        pekerjaan: 'Pedagang',
        alamat: 'Alamat Tiga Sintetis',
        status: 'tersangka'
      };

      // Arsip TAP 37 untuk Tersangka 1, dan TAP 38 untuk Tersangka 2 (termasuk uji kebocoran nama usang
      // NAMA_TERSANGKA milik Tersangka 1 di metadata TAP 38 — Prioritas 1 ID eksak WAJIB mengisolasinya!)
      const tap37 = {
        id: 'doc-tap-37',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Ketetapan Penetapan Tersangka',
        meta_values: {
          TANGGAL_SURAT: '2026-05-11',
          target_subject_id: tsk1Id,
          target_suspect_id: tsk1Id,
          target_suspect_name: tsk1.nama,
          NAMA_TERSANGKA: tsk1.nama
        },
        created_at: '2026-05-11T08:00:00Z'
      };
      const tap38 = {
        id: 'doc-tap-38',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Ketetapan Penetapan Tersangka',
        meta_values: {
          TANGGAL_SURAT: '2026-05-12',
          target_subject_id: extractRawUuidFromSuspectId(tsk2Id), // uji ekuivalensi UUID mentah case_suspects <-> suspect-v1-<uuid>
          target_suspect_id: tsk2Id,
          target_suspect_name: tsk2.nama,
          NAMA_TERSANGKA: tsk1.nama // sengaja disuntikkan nama usang Tsk 1 untuk menguji eksklusivitas Prioritas 1
        },
        created_at: '2026-05-12T08:00:00Z'
      };

      const docs2 = [sprinSidik, tap37, tap38];
      const case2 = { ...baseCase, tersangka_list: [tsk1, tsk2], references: { terlapor_list: [], tersangka_list: [tsk1, tsk2] } };

      const insp1 = inspectSuspectActiveTapDocs(docs2, tsk1, case2);
      const insp2 = inspectSuspectActiveTapDocs(docs2, tsk2, case2);
      assert.equal(insp1.duplicateTapConflict, false, 'Tersangka 1 tidak boleh kena false-positive duplikat');
      assert.equal(insp2.duplicateTapConflict, false, 'Tersangka 2 tidak boleh kena false-positive duplikat');
      assert.equal(insp1.existingTap?.docNo, 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim');
      assert.equal(insp2.existingTap?.docNo, 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim');

      const resolved2 = resolvePerSuspectDocuments([tsk1, tsk2], docs2, 'TAP_TSK', case2);
      assert.equal(resolved2[0].docNo, 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim');
      assert.equal(resolved2[1].docNo, 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim');
      assert.equal(resolved2[0].duplicateTapConflict, false);
      assert.equal(resolved2[1].duplicateTapConflict, false);

      // Seluruh dokumen turunan untuk Tsk 1, Tsk 2, dan kolektif [Tsk 1, Tsk 2] wajib lulus tanpa blokir
      const downstreamTemplates = [
        { code: 'SPDP_TSK', title: 'SPDP Tersangka' },
        { code: 'SPRIN_KAP_DAN_BA', title: 'Surat Perintah Penangkapan dan BA' },
        { code: 'SPRIN_HAN_DAN_BA', title: 'Surat Perintah Penahanan dan BA' },
        { code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', title: 'BA Pemberitahuan & Pembacaan Hak Tersangka' }
      ];
      for (const tpl of downstreamTemplates) {
        const res1 = validateSuspectTapRules({ template: tpl, activeCase: case2, archivedDocs: docs2, targetSuspects: [tsk1] });
        const res2 = validateSuspectTapRules({ template: tpl, activeCase: case2, archivedDocs: docs2, targetSuspects: [tsk2] });
        const resBoth = validateSuspectTapRules({ template: tpl, activeCase: case2, archivedDocs: docs2, targetSuspects: [tsk1, tsk2] });
        assert.equal(res1.blocked, false, `${tpl.code} untuk Tsk 1 harus lolos: ${res1.message}`);
        assert.equal(res2.blocked, false, `${tpl.code} untuk Tsk 2 harus lolos: ${res2.message}`);
        assert.equal(resBoth.blocked, false, `${tpl.code} kolektif 2 Tsk harus lolos: ${resBoth.message}`);
      }

      // Payload SPDP kolektif 2 tersangka memetakan TAP masing-masing secara presisi
      const spdpPayload2 = buildMindikPayload({
        activeCase: case2,
        activeSuspect: tsk1,
        suspectsList: [tsk1, tsk2],
        template: { code: 'SPDP_TSK', title: 'SPDP Tersangka' },
        formValues: { NOMOR_SURAT: 'B/37/V/2026/Satreskrim', TANGGAL_SURAT: '2026-05-13' },
        archivedDocs: docs2
      });
      assert.equal(spdpPayload2.TSK_1_NO_SP_TAP_TSK, 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim');
      assert.equal(spdpPayload2.TSK_2_NO_SP_TAP_TSK, 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim');

      // Uji 3 tersangka: penerbitan TAP_TSK untuk Tsk 3 wajib LOLOS walau Tsk 1 & Tsk 2 sudah punya TAP_TSK
      const case3 = { ...baseCase, tersangka_list: [tsk1, tsk2, tsk3], references: { terlapor_list: [], tersangka_list: [tsk1, tsk2, tsk3] } };
      const allowTap3 = validateSuspectTapRules({
        template: { code: 'TAP_TSK', title: 'Surat Ketetapan Penetapan Tersangka' },
        activeCase: case3,
        archivedDocs: docs2,
        targetSuspects: [tsk3]
      });
      assert.equal(allowTap3.blocked, false, `Terbit TAP_TSK untuk Tsk 3 wajib lolos: ${allowTap3.message}`);

      const tap39 = {
        id: 'doc-tap-39',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/39/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Ketetapan Penetapan Tersangka',
        meta_values: {
          TANGGAL_SURAT: '2026-05-13',
          target_subject_id: tsk3Id,
          target_suspect_id: tsk3Id,
          target_suspect_name: tsk3.nama,
          NAMA_TERSANGKA: tsk3.nama
        },
        created_at: '2026-05-13T08:00:00Z'
      };
      const docs3 = [...docs2, tap39];
      const resolved3 = resolvePerSuspectDocuments([tsk1, tsk2, tsk3], docs3, 'TAP_TSK', case3);
      assert.equal(resolved3[0].docNo, 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim');
      assert.equal(resolved3[1].docNo, 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim');
      assert.equal(resolved3[2].docNo, 'S.Tap.Tsk/39/V/RES.1.24./2026/Satreskrim');
      const spdp3Check = validateSuspectTapRules({
        template: { code: 'SPDP_TSK', title: 'SPDP Tersangka' },
        activeCase: case3,
        archivedDocs: docs3,
        targetSuspects: [tsk1, tsk2, tsk3]
      });
      assert.equal(spdp3Check.blocked, false, 'SPDP kolektif 3 tersangka wajib lolos tanpa anomali duplikat');
      console.log('PASS [Skenario 1] Multi-Tersangka 2 & 3 orang: 0 false-positive duplikat, TAP 37/38/39 terpisah ketat per ID, seluruh turunan lolos.');
    }

    // =========================================================================
    // SKENARIO 2 — KOMPATIBILITAS ARSIP LAMA TANPA target_subject_id
    // =========================================================================
    {
      const legacyTsk1 = { id: createSuspectId(), nama: 'Tersangka Satu', status: 'tersangka' };
      const legacyTsk2 = { id: createSuspectId(), nama: 'Tersangka Dua', status: 'tersangka' };
      const legacyCase = { ...baseCase, tersangka_list: [legacyTsk1, legacyTsk2] };

      const legacyTap1 = {
        id: 'doc-legacy-tap-1',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/101/IV/RES.1.24./2026/Satreskrim',
        form_data: {
          TANGGAL_SURAT: '2026-04-10',
          NAMA_TERSANGKA: '  tersangka   satu '
        },
        created_at: '2026-04-10T08:00:00Z'
      };
      const legacyTap2 = {
        id: 'doc-legacy-tap-2',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/102/IV/RES.1.24./2026/Satreskrim',
        meta_values: {
          TANGGAL_SURAT: '2026-04-11',
          target_suspect_name: 'TERSANGKA DUA'
        },
        created_at: '2026-04-11T08:00:00Z'
      };
      const legacyTapUnrelated = {
        id: 'doc-legacy-tap-3-unrelated',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/103/IV/RES.1.24./2026/Satreskrim',
        meta_values: {
          TANGGAL_SURAT: '2026-04-12',
          NAMA_TERSANGKA: 'Nama Tidak Cocok Lain'
        },
        created_at: '2026-04-12T08:00:00Z'
      };

      const legacyDocs = [sprinSidik, legacyTap1, legacyTap2, legacyTapUnrelated];
      const inspL1 = inspectSuspectActiveTapDocs(legacyDocs, legacyTsk1, legacyCase);
      const inspL2 = inspectSuspectActiveTapDocs(legacyDocs, legacyTsk2, legacyCase);
      assert.equal(inspL1.duplicateTapConflict, false);
      assert.equal(inspL2.duplicateTapConflict, false);
      assert.equal(inspL1.existingTap?.docNo, 'S.Tap.Tsk/101/IV/RES.1.24./2026/Satreskrim');
      assert.equal(inspL2.existingTap?.docNo, 'S.Tap.Tsk/102/IV/RES.1.24./2026/Satreskrim');

      // Tersangka ke-3 tanpa nama cocok tidak boleh menarik arsip tak bertuan (larangan fallback buta)
      const legacyTsk3 = { id: createSuspectId(), nama: 'Tersangka Tiga Baru', status: 'tersangka' };
      const resLegacy3 = resolvePerSuspectDocuments([legacyTsk1, legacyTsk2, legacyTsk3], legacyDocs, 'TAP_TSK', legacyCase);
      assert.equal(resLegacy3[0].docNo, 'S.Tap.Tsk/101/IV/RES.1.24./2026/Satreskrim');
      assert.equal(resLegacy3[1].docNo, 'S.Tap.Tsk/102/IV/RES.1.24./2026/Satreskrim');
      assert.equal(resLegacy3[2].docNo, '', 'Tersangka 3 tidak boleh menarik arsip tanpa kecocokan nama/ID (larangan fallback buta)');
      console.log('PASS [Skenario 2] Kompatibilitas arsip lama tanpa target_subject_id: nama eksak tertaut presisi, 0 false-positive & 0 fallback buta.');
    }

    // =========================================================================
    // SKENARIO 3 — DUPLIKAT SEJATI (2 TAP_TSK PADA 1 TERSANGKA YANG SAMA) WAJIB DIBLOKIR
    // =========================================================================
    {
      const tsk1 = { id: createSuspectId(), nama: 'Tersangka Duplikat Sintetis', status: 'tersangka' };
      const tsk2 = { id: createSuspectId(), nama: 'Tersangka Normal Sintetis', status: 'tersangka' };
      const dupCase = { ...baseCase, tersangka_list: [tsk1, tsk2] };

      const tap1a = {
        id: 'doc-dup-1a',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim',
        meta_values: { TANGGAL_SURAT: '2026-05-11', target_subject_id: tsk1.id, target_suspect_name: tsk1.nama },
        created_at: '2026-05-11T08:00:00Z'
      };
      const tap1b = {
        id: 'doc-dup-1b',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/37B/V/RES.1.24./2026/Satreskrim',
        meta_values: { TANGGAL_SURAT: '2026-05-12', target_subject_id: tsk1.id, target_suspect_name: tsk1.nama },
        created_at: '2026-05-12T08:00:00Z'
      };
      const tap2 = {
        id: 'doc-normal-2',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim',
        meta_values: { TANGGAL_SURAT: '2026-05-12', target_subject_id: tsk2.id, target_suspect_name: tsk2.nama },
        created_at: '2026-05-12T09:00:00Z'
      };

      const dupDocs = [sprinSidik, tap1a, tap1b, tap2];
      const guardDupTsk1 = validateSuspectTapRules({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA' },
        activeCase: dupCase,
        archivedDocs: dupDocs,
        targetSuspects: [tsk1]
      });
      assert.equal(guardDupTsk1.blocked, true, 'Duplikat sejati 2 TAP_TSK pada Tsk 1 WAJIB diblokir');
      assert.equal(guardDupTsk1.reasonCode, 'DUPLICATE_TAP_CONFLICT');
      assert.equal(guardDupTsk1.duplicateTapConflict, true);
      assert.equal(guardDupTsk1.duplicateTapDocs.length, 2);
      assertNoForbiddenWords(guardDupTsk1.message, 'guardDupTsk1');

      const issuedConflict = getIssuedDocumentForSuspect(dupDocs, 'TAP_TSK', tsk1, '', dupCase);
      assert.equal(issuedConflict?.duplicateTapConflict, true);

      // Tersangka 2 yang normal (1 TAP_TSK) tidak boleh ikut kena blokir duplikat milik Tersangka 1
      const guardNormalTsk2 = validateSuspectTapRules({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA' },
        activeCase: dupCase,
        archivedDocs: dupDocs,
        targetSuspects: [tsk2]
      });
      assert.equal(guardNormalTsk2.blocked, false, 'Tersangka 2 normal tidak boleh terblokir oleh duplikat Tersangka 1');
      console.log('PASS [Skenario 3] Duplikat sejati 2 TAP_TSK pada 1 tersangka tetap diblokir (DUPLICATE_TAP_CONFLICT), tersangka lain tetap normal.');
    }

    // =========================================================================
    // SKENARIO 4 — HAPUS TERLAPOR PERMANEN (0 KEBANGKITAN SETELAH SIMPAN & MUAT ULANG)
    // =========================================================================
    {
      const initialTerlapor = [
        { id: 'ter-101', nama: 'Terlapor Hapus Satu', nik: '7405000000000101', alamat: 'Jl. Hapus 1', status: 'terlapor' },
        { id: 'ter-102', nama: 'Terlapor Hapus Dua', nik: '7405000000000102', alamat: 'Jl. Hapus 2', status: 'terlapor' }
      ];

      // 4a. Hapus 1 terlapor -> simpan -> muat ulang
      const afterRemoveOne = initialTerlapor.filter((_, i) => i !== 0);
      const savePayloadOne = buildCaseSubjectsSavePayload({
        terlaporList: afterRemoveOne,
        tersangkaList: [],
        locus: baseCase.locus
      });
      assert.equal(savePayloadOne.cleanedTerlapor.length, 1);
      assert.equal(savePayloadOne.nama_terlapor, 'Terlapor Hapus Dua');

      // 4b. Hapus seluruh terlapor -> simpan -> simulasi re-hydrate dengan sisa kolom lama & baris stale DB
      const savePayloadEmpty = buildCaseSubjectsSavePayload({
        terlaporList: [],
        tersangkaList: [],
        locus: baseCase.locus
      });
      assert.deepEqual(savePayloadEmpty.cleanedTerlapor, []);
      assert.equal(savePayloadEmpty.nama_terlapor, '', 'Scalar nama_terlapor wajib kosong "" saat terlapor_list []');
      assert.equal(savePayloadEmpty.terlapor_name, '', 'Scalar terlapor_name wajib kosong "" saat terlapor_list []');
      assert.deepEqual(savePayloadEmpty.person, {});

      const persistedCaseAfterDeleteAll = {
        ...baseCase,
        nama_terlapor: savePayloadEmpty.nama_terlapor,
        terlapor_name: savePayloadEmpty.terlapor_name,
        terlapor_list: savePayloadEmpty.cleanedTerlapor,
        person: savePayloadEmpty.person,
        references: {
          terlapor_list: savePayloadEmpty.cleanedTerlapor,
          tersangka_list: savePayloadEmpty.cleanedTersangka
        }
      };

      // Bahkan jika baris lama masih ada di argumen dbSuspects atau kolom top-level terlapor_list lama masih menempel,
      // references.terlapor_list = [] WAJIB menang dan menghasilkan [] (0 kebangkitan data)
      const staleLegacyReloadCase = {
        ...persistedCaseAfterDeleteAll,
        nama_terlapor: 'Terlapor Hapus Satu',
        terlapor_name: 'Terlapor Hapus Satu',
        terlapor_list: initialTerlapor,
        person: { nama: 'Terlapor Hapus Satu', status: 'terlapor' }
      };
      const rehydratedTerlapor = hydrateCaseTerlaporList(staleLegacyReloadCase, initialTerlapor);
      const fallbackTerlapor = resolveCaseTerlaporFallback(initialTerlapor, staleLegacyReloadCase, staleLegacyReloadCase.references);
      assert.deepEqual(rehydratedTerlapor, [], 'Muat ulang setelah hapus seluruh terlapor WAJIB tetap []');
      assert.deepEqual(fallbackTerlapor, [], 'resolveCaseTerlaporFallback tidak boleh membangkitkan terlapor yang sudah dihapus');
      console.log('PASS [Skenario 4] Hapus Terlapor permanen: terlapor_list tetap [] & scalar kosong "" setelah simpan dan muat ulang (0 kebangkitan).');
    }

    // =========================================================================
    // SKENARIO 5 — ALIH TERLAPOR -> TERSANGKA + SIKLUS STATUS MENUNGGU -> RESMI
    // =========================================================================
    {
      const terlaporX = {
        id: 'ter-x-01',
        nama: 'Terlapor X Dialihkan',
        alias: 'X',
        nik: '7405000000000501',
        tempat_lahir: 'Tirawuta',
        tanggal_lahir: '1959-04-12',
        tgl_lahir: '1959-04-12',
        ttl: 'Tirawuta, 1959-04-12',
        umur: '67',
        jenis_kelamin: 'Perempuan',
        is_lansia: true,
        is_disabilitas: true,
        kewarganegaraan: 'Indonesia',
        agama: 'Islam',
        pekerjaan: 'Petani',
        pendidikan: 'SMA',
        status_pernikahan: 'Kawin',
        status_kawin: 'Kawin',
        alamat: 'Desa X, Kec. Tirawuta',
        no_hp: '081200000501',
        kontak: '081200000501',
        status: 'terlapor'
      };
      const tsk2Waiting = {
        id: createSuspectId(),
        nama: 'Tersangka Kedua Belum TAP',
        nik: '7405000000000502',
        status: 'tersangka'
      };

      // 5a. Alihkan Terlapor X ke Daftar Tersangka
      const transferRes = transferTerlaporToTersangkaState([terlaporX], [tsk2Waiting], 0);
      assert.equal(transferRes.ok, true);
      assert.equal(transferRes.nextTerlaporList.length, 0, 'Terlapor X wajib hilang 100% dari daftar Terlapor');
      assert.equal(transferRes.nextTersangkaList.length, 2);
      const tskX = transferRes.transferredSuspect;
      assert.ok(tskX.id.startsWith(SUSPECT_ID_PREFIX), 'Tersangka hasil alih wajib punya ID permanen suspect-v1-<uuid>');
      assert.notEqual(tskX.id, tsk2Waiting.id);
      assert.equal(tskX.nama, 'Terlapor X Dialihkan');
      assert.equal(tskX.nik, '7405000000000501');
      assert.equal(tskX.is_lansia, true, 'Atribut is_lansia wajib ikut berpindah');
      assert.equal(tskX.is_disabilitas, true, 'Atribut is_disabilitas wajib ikut berpindah');
      assert.equal(tskX.nomor_sp_tap, null, 'Belum boleh memiliki nomor S.Tap.Tsk saat baru dialihkan');

      // Simpan & muat ulang setelah alih
      const saveAfterTransfer = buildCaseSubjectsSavePayload({
        terlaporList: transferRes.nextTerlaporList,
        tersangkaList: transferRes.nextTersangkaList,
        locus: baseCase.locus
      });
      assert.equal(saveAfterTransfer.nama_terlapor, '');
      assert.equal(saveAfterTransfer.terlapor_name, '');
      const caseAfterTransfer = {
        ...baseCase,
        nama_terlapor: saveAfterTransfer.nama_terlapor,
        terlapor_name: saveAfterTransfer.terlapor_name,
        terlapor_list: saveAfterTransfer.cleanedTerlapor,
        tersangka_list: saveAfterTransfer.cleanedTersangka,
        references: {
          terlapor_list: saveAfterTransfer.cleanedTerlapor,
          tersangka_list: saveAfterTransfer.cleanedTersangka
        }
      };
      assert.deepEqual(hydrateCaseTerlaporList(caseAfterTransfer, [terlaporX]), [], 'Terlapor X tidak boleh bangkit kembali');
      assert.equal(hydrateCaseTersangkaList(caseAfterTransfer, []).length, 2);

      // 5b. Status awal konsisten "Menunggu S.Tap.Tsk" & SP.Kap terkunci sebelum TAP_TSK miliknya terbit
      const statusBeforeTapX = getSuspectTapStatus(tskX, [sprinSidik], caseAfterTransfer);
      const statusBeforeTap2 = getSuspectTapStatus(tsk2Waiting, [sprinSidik], caseAfterTransfer);
      assert.equal(statusBeforeTapX.statusCode, 'WAITING_TAP_TSK');
      assert.equal(statusBeforeTapX.badgeLabel, 'Menunggu S.Tap.Tsk');
      assert.equal(statusBeforeTap2.badgeLabel, 'Menunggu S.Tap.Tsk');
      assertNoForbiddenWords(statusBeforeTapX.badgeLabel, 'statusBeforeTapX.badgeLabel');
      assertNoForbiddenWords(statusBeforeTapX.message, 'statusBeforeTapX.message');

      const kapBlockedBefore = validateSuspectTapRules({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA' },
        activeCase: caseAfterTransfer,
        archivedDocs: [sprinSidik],
        targetSuspects: [tskX]
      });
      assert.equal(kapBlockedBefore.blocked, true, 'SP.Kap untuk Terlapor X (Menunggu S.Tap.Tsk) WAJIB terkunci');
      assert.equal(kapBlockedBefore.reasonCode, 'MISSING_SUSPECT_TAP_TSK');
      assertNoForbiddenWords(kapBlockedBefore.message, 'kapBlockedBefore.message');

      // 5c. Terbitkan TAP_TSK khusus untuk tskX -> status otomatis menjadi "Tersangka Resmi (Terbit S.Tap.Tsk)"
      //     dan SP.Kap terbuka khusus untuk tskX, sedangkan tsk2Waiting TETAP "Menunggu S.Tap.Tsk" & terkunci!
      const tapForTskX = {
        id: 'doc-tap-40-tskx',
        case_id: 'CASE-LC-01',
        template_code: 'TAP_TSK',
        doc_number: 'S.Tap.Tsk/40/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Ketetapan Penetapan Tersangka',
        meta_values: {
          TANGGAL_SURAT: '2026-05-14',
          target_subject_id: tskX.id,
          target_suspect_id: tskX.id,
          target_suspect_name: tskX.nama,
          NAMA_TERSANGKA: tskX.nama
        },
        created_at: '2026-05-14T08:00:00Z'
      };
      const docsAfterTapX = [sprinSidik, tapForTskX];

      const statusAfterTapX = getSuspectTapStatus(tskX, docsAfterTapX, caseAfterTransfer);
      const statusStillWaiting2 = getSuspectTapStatus(tsk2Waiting, docsAfterTapX, caseAfterTransfer);
      assert.equal(statusAfterTapX.statusCode, 'ESTABLISHED');
      assert.equal(statusAfterTapX.hasActiveTap, true);
      assert.equal(statusAfterTapX.badgeLabel, 'Tersangka Resmi (Terbit S.Tap.Tsk)');
      assert.equal(statusAfterTapX.tapDocNo, 'S.Tap.Tsk/40/V/RES.1.24./2026/Satreskrim');
      assert.equal(statusAfterTapX.tapDocDate, '14 Mei 2026');
      assertNoForbiddenWords(statusAfterTapX.badgeLabel, 'statusAfterTapX.badgeLabel');

      assert.equal(statusStillWaiting2.statusCode, 'WAITING_TAP_TSK');
      assert.equal(statusStillWaiting2.hasActiveTap, false);
      assert.equal(statusStillWaiting2.badgeLabel, 'Menunggu S.Tap.Tsk');

      const kapUnlockedX = validateSuspectTapRules({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA' },
        activeCase: caseAfterTransfer,
        archivedDocs: docsAfterTapX,
        targetSuspects: [tskX]
      });
      assert.equal(kapUnlockedX.blocked, false, 'SP.Kap untuk tskX WAJIB terbuka setelah TAP_TSK miliknya tersimpan');

      const kapStillBlocked2 = validateSuspectTapRules({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA' },
        activeCase: caseAfterTransfer,
        archivedDocs: docsAfterTapX,
        targetSuspects: [tsk2Waiting]
      });
      assert.equal(kapStillBlocked2.blocked, true, 'SP.Kap untuk Tersangka 2 (belum punya TAP_TSK) WAJIB tetap terkunci meski tskX sudah punya TAP_TSK');
      assert.equal(kapStillBlocked2.reasonCode, 'MISSING_SUSPECT_TAP_TSK');

      const baHakTskUnlockedX = validateSuspectTapRules({
        template: { code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', title: 'BA Hak Tersangka' },
        activeCase: caseAfterTransfer,
        archivedDocs: docsAfterTapX,
        targetSuspects: [tskX]
      });
      const baHakTskBlocked2 = validateSuspectTapRules({
        template: { code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', title: 'BA Hak Tersangka' },
        activeCase: caseAfterTransfer,
        archivedDocs: docsAfterTapX,
        targetSuspects: [tsk2Waiting]
      });
      assert.equal(baHakTskUnlockedX.blocked, false);
      assert.equal(baHakTskBlocked2.blocked, true);

      console.log('PASS [Skenario 5] Alih Terlapor -> Tersangka + siklus status: 0 salinan terlapor, Menunggu S.Tap.Tsk (SP.Kap terkunci) -> Tersangka Resmi (Terbit S.Tap.Tsk) (SP.Kap terbuka khusus pemiliknya, Tsk 2 tetap Menunggu S.Tap.Tsk).');
    }

    console.log('\nSEMUA 5 SKENARIO UJI REGRESI LIFECYCLE TERSANGKA / TAP_TSK / TERLAPOR LULUS (PASS).');
  } finally {
    await server.close();
  }
}

run().catch((err) => {
  console.error('GAGAL UJI REGRESI LIFECYCLE:', err);
  process.exit(1);
});
