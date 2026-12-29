import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PizZip from 'pizzip';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function extractXmlTextFromDocxUint8(uint8) {
  const zip = new PizZip(uint8);
  const xml = zip.file('word/document.xml')?.asText() || '';
  return xml.replace(/<[^>]+>/g, '');
}

async function run() {
  const server = await createServer({
    root: rootDir,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    plugins: [
      {
        name: 'mock-supabase-s17-ssr',
        enforce: 'pre',
        resolveId(id) {
          if (/^(?:\.\.\/)+supabaseClient(?:\.js)?$/.test(id) || /supabaseClient(?:\.js)?$/.test(id)) {
            return path.resolve(rootDir, 'scripts/spdp-harness/supabase-mock.js');
          }
        }
      }
    ]
  });

  try {
    const mockDb = await server.ssrLoadModule('/scripts/spdp-harness/supabase-mock.js');
    const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');
    const helpers = await server.ssrLoadModule('/src/services/mindikStagesHelpers.js');
    const chain = await server.ssrLoadModule('/src/constants/mindikChainRegistry.js');
    const prereq = await server.ssrLoadModule('/src/views/mindik/mindikPrerequisites.js');
    const tree = await server.ssrLoadModule('/src/components/mindikTree/mindikTreeConfig.js');
    const presets = await server.ssrLoadModule('/src/constants/mindikPresets.js');

    const {
      buildUniversalCaseContext,
      buildMindikPayload,
      generateDocxBlob,
      requiresAtasanSigner,
      checkMissingAtasanSigner
    } = gen;

    const {
      PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
      PENYITAAN_POLRI_DEFAULT_ALAMAT,
      stripLeadingEvidenceNumber,
      formatGabunganLokasiSita,
      evaluateBaSitaDeadline,
      extractCaseBaSitaList,
      getSubmittedBaSitaIds,
      buildPenyitaanArchiveMeta,
      resolveActualPeranPihakSita
    } = helpers;

    const { normalizeCanonicalTemplateCode, isNoNumberArchiveCode } = chain;
    const { checkPrerequisite } = prereq;
    const { MINDIK_TREE_STAGES, evaluateTreeDocStatus } = tree;
    const { getMindikPreset } = presets;

    const assertNoForbiddenWords = (text, ctxLabel) => {
      const s = String(text || '');
      assert.ok(
        !/\b(presisi|roadmap|supabase|disahkan|sahkan)\b/i.test(s),
        `${ctxLabel}: ditemukan kata terlarang pada "${s}"`
      );
      assert.ok(!/\bsah\b/i.test(s), `${ctxLabel}: ditemukan kata terlarang "sah" pada "${s}"`);
    };

    // Data uji 100% sintetis
    const baseCase = {
      id: 'CASE-S17-UJI-01',
      no_lp: 'LP/B/12/V/2026/SPKT/Polres Koltim',
      nomor_lp: 'LP/B/12/V/2026/SPKT/Polres Koltim',
      tanggal_lp: '2026-05-01',
      tindak_pidana: 'Pencurian Sintetis S-17',
      pasal_uu: 'Pasal 363 KUHP (Sintetis)',
      pelapor_name: 'Korban Sintetis S17',
      nama_pelapor: 'Korban Sintetis S17',
      locus: 'Desa Tirawuta, Kab. Kolaka Timur',
      tempus: '01 Mei 2026, Pukul 08.00 WITA',
      sprin_loc: 'Tirawuta',
      kasat_nama: 'KASAT SINTETIS S17',
      kasat_pangkat: 'AKP',
      kasat_nrp: '78010001',
      penyidik_1_nama: 'PENYIDIK SINTETIS S17',
      penyidik_1_pangkat: 'IPDA',
      penyidik_1_nrp: '85020002',
      penyidik_1_jabatan: 'PENYIDIK',
      penyidik_1_hp: '081277889900',
      tersangka_list: [{ id: 'suspect-v1-s17-1', nama: 'Tersangka Satu Sita', status: 'tersangka' }],
      references: {}
    };

    const spdpDoc = {
      id: 'doc-s17-spdp',
      case_id: baseCase.id,
      template_code: 'SPDP_TSK',
      doc_number: 'B/21/V/RES.1.24./2026/Satreskrim',
      doc_title: 'SPDP Tersangka',
      meta_values: { TANGGAL_SURAT: '2026-05-02' },
      created_at: '2026-05-02T08:30:00Z'
    };

    const sprinSidikDoc = {
      id: 'doc-s17-sidik',
      case_id: baseCase.id,
      template_code: 'SPRIN_SIDIK',
      doc_number: 'SP.Sidik/12/V/RES.1.24./2026/Satreskrim',
      doc_title: 'Surat Perintah Penyidikan',
      meta_values: { TANGGAL_SURAT: '2026-05-01' },
      created_at: '2026-05-01T08:00:00Z'
    };

    const sprinSitaDoc = {
      id: 'doc-s17-sprin-sita',
      case_id: baseCase.id,
      template_code: 'SPRIN_SITA_UMUM',
      doc_number: 'SP.Sita/12/V/RES.1.24./2026/Satreskrim',
      doc_title: 'Surat Perintah Penyitaan',
      meta_values: { TANGGAL_SURAT: '2026-05-02' },
      created_at: '2026-05-02T09:00:00Z'
    };

    const saksi1Pihak = {
      nama: 'Saksi Satu Sita',
      nik: '7407000000000001',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kolaka Timur, 04 Januari 1990',
      pekerjaan: 'Petani',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMA',
      agama: 'Islam',
      alamat: 'Desa Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur'
    };

    const saksi2Pihak = {
      nama: 'Saksi Dua Sita',
      nik: '7407000000000002',
      jenis_kelamin: 'Perempuan',
      ttl: 'Kendari, 18 Maret 1992',
      pekerjaan: 'Pedagang',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'S1',
      agama: 'Islam',
      alamat: 'Desa Ladongi, Kec. Ladongi, Kab. Kolaka Timur'
    };

    const tsk1Pihak = {
      nama: 'Tersangka Satu Sita',
      nik: '7407000000000003',
      jenis_kelamin: 'Laki-laki',
      ttl: 'Kolaka, 21 Juni 1988',
      pekerjaan: 'Montir',
      kewarganegaraan: 'Indonesia',
      pendidikan: 'SMK',
      agama: 'Islam',
      alamat: 'Desa Poli-Polia, Kec. Poli-Polia, Kab. Kolaka Timur'
    };

    const makeBaArchive = ({ id, tanggalIso, jam, lokasi, peran, pihak, saksi1, saksi2, bbList, createdAt }) => {
      const formLike = {
        TANGGAL_SITA_ISO: tanggalIso,
        TANGGAL_SURAT: tanggalIso,
        JAM_BA_SITA: jam,
        LOKASI_SITA: lokasi,
        TEMPAT_SURAT: 'Tirawuta',
        PERAN_PIHAK_SITA: peran,
        NAMA_PIHAK_SITA: pihak.nama,
        NIK_PIHAK_SITA: pihak.nik,
        JK_PIHAK_SITA: pihak.jenis_kelamin,
        TTL_PIHAK_SITA: pihak.ttl,
        PEKERJAAN_PIHAK_SITA: pihak.pekerjaan,
        KEWARGANEGARAAN_PIHAK_SITA: pihak.kewarganegaraan,
        PENDIDIKAN_PIHAK_SITA: pihak.pendidikan,
        AGAMA_PIHAK_SITA: pihak.agama,
        ALAMAT_PIHAK_SITA: pihak.alamat,
        SAKSI_1_TIPE: saksi1.tipe,
        SAKSI_1_PERSONEL_ID: saksi1.personel_id || '',
        NAMA_SAKSI_1: saksi1.nama,
        PEKERJAAN_SAKSI_1: saksi1.pekerjaan,
        ALAMAT_SAKSI_1: saksi1.alamat,
        SAKSI_2_TIPE: saksi2.tipe,
        SAKSI_2_PERSONEL_ID: saksi2.personel_id || '',
        NAMA_SAKSI_2: saksi2.nama,
        PEKERJAAN_SAKSI_2: saksi2.pekerjaan,
        ALAMAT_SAKSI_2: saksi2.alamat,
        BARANG_BUKTI_SITA: bbList
      };
      const meta = buildPenyitaanArchiveMeta({
        canonicalCode: 'BA_PENYITAAN',
        docId: id,
        formValues: formLike,
        activeCase: baseCase
      });
      return {
        id,
        case_id: baseCase.id,
        template_code: 'BA_PENYITAAN',
        doc_number: '',
        doc_title: 'Berita Acara Penyitaan (S-17.2)',
        meta_values: {
          ...formLike,
          NOMOR_SURAT: '',
          penyitaan_meta: meta
        },
        created_at: createdAt
      };
    };

    const sPolri1 = {
      tipe: 'polri',
      personel_id: 'pers-s17-polri-1',
      nama: 'BRIPKA SAKSI POLRI SATU',
      pekerjaan: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
      alamat: PENYITAAN_POLRI_DEFAULT_ALAMAT
    };
    const sPolri2 = {
      tipe: 'polri',
      personel_id: 'pers-s17-polri-2',
      nama: 'BRIGADIR SAKSI POLRI DUA',
      pekerjaan: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
      alamat: PENYITAAN_POLRI_DEFAULT_ALAMAT
    };
    const sSipil1 = {
      tipe: 'sipil',
      nama: 'Saksi Sipil Pertama',
      pekerjaan: 'Wiraswasta',
      alamat: 'Desa Tirawuta'
    };
    const sSipil2 = {
      tipe: 'sipil',
      nama: 'Saksi Sipil Kedua',
      pekerjaan: 'Buruh Harian',
      alamat: 'Desa Ladongi'
    };

    // 4 BA Penyitaan: BA #1 & BA #2 dari SUBJEK SAMA (Saksi 1) pada tanggal berbeda!
    const ba1Doc = makeBaArchive({
      id: 'ba-sita-1',
      tanggalIso: '2026-05-04',
      jam: '09:15',
      lokasi: 'Rumah Saksi Satu, Desa Tirawuta',
      peran: 'Saksi',
      pihak: saksi1Pihak,
      saksi1: sPolri1,
      saksi2: sSipil1,
      bbList: ['1. 1 (satu) unit Handphone merk Contoh warna hitam', '2) 1 (satu) buah flashdisk 32 GB warna biru'],
      createdAt: '2026-05-04T09:15:00Z'
    });
    const ba2Doc = makeBaArchive({
      id: 'ba-sita-2',
      tanggalIso: '2026-05-06',
      jam: '11.00',
      lokasi: 'Gudang Saksi Satu, Desa Rate-Rate',
      peran: 'Saksi',
      pihak: saksi1Pihak,
      saksi1: sPolri1,
      saksi2: sPolri2,
      bbList: ['1. 1 (satu) buah buku nota penjualan', '2. 2 (dua) lembar kwitansi transfer'],
      createdAt: '2026-05-06T11:00:00Z'
    });
    const ba3Doc = makeBaArchive({
      id: 'ba-sita-3',
      tanggalIso: '2026-05-07',
      jam: '13:30',
      lokasi: 'Toko Saksi Dua, Kec. Ladongi',
      peran: 'Saksi',
      pihak: saksi2Pihak,
      saksi1: sSipil1,
      saksi2: sSipil2,
      bbList: ['1. 1 (satu) unit CCTV merk Contoh', '2. 1 (satu) buah DVR kapasitas 1 TB', '3. 1 (satu) buah kabel HDMI'],
      createdAt: '2026-05-07T13:30:00Z'
    });
    const ba4Doc = makeBaArchive({
      id: 'ba-sita-4',
      tanggalIso: '2026-05-07',
      jam: '16:00',
      lokasi: 'Bengkel Tersangka, Kec. Poli-Polia',
      peran: 'Tersangka',
      pihak: tsk1Pihak,
      saksi1: sPolri2,
      saksi2: sSipil2,
      bbList: ['1. 1 (satu) buah kunci inggris ukuran 12 inci'],
      createdAt: '2026-05-07T16:00:00Z'
    });

    // =========================================================================
    // UJI 1 — ANTI-TIMPA NO_SPRIN_SITA, NORMALISASI KODE, PRASYARAT & POHON
    // =========================================================================
    {
      assert.equal(normalizeCanonicalTemplateCode('BA_SITA'), 'BA_PENYITAAN');
      assert.equal(normalizeCanonicalTemplateCode('BERITA_ACARA_PENYITAAN'), 'BA_PENYITAAN');
      assert.equal(normalizeCanonicalTemplateCode('S17_2'), 'BA_PENYITAAN');
      assert.equal(normalizeCanonicalTemplateCode('STP'), 'SURAT_TANDA_PENERIMAAN');
      assert.equal(normalizeCanonicalTemplateCode('STP_BARANG_BUKTI'), 'SURAT_TANDA_PENERIMAAN');
      assert.equal(normalizeCanonicalTemplateCode('S17_1'), 'SURAT_TANDA_PENERIMAAN');
      assert.equal(normalizeCanonicalTemplateCode('MOHON_PERSETUJUAN_SITA_KPN'), 'PERMOHONAN_PERSETUJUAN_SITA');
      assert.equal(normalizeCanonicalTemplateCode('S17_3'), 'PERMOHONAN_PERSETUJUAN_SITA');

      assert.equal(isNoNumberArchiveCode('BA_PENYITAAN'), true);
      assert.equal(isNoNumberArchiveCode('SURAT_TANDA_PENERIMAAN'), true);
      assert.equal(isNoNumberArchiveCode('PERMOHONAN_PERSETUJUAN_SITA'), false);

      // Pastikan preset terdaftar untuk ketiga kode
      assert.ok(Array.isArray(getMindikPreset('BA_PENYITAAN')) && getMindikPreset('BA_PENYITAAN').length > 0);
      assert.ok(Array.isArray(getMindikPreset('SURAT_TANDA_PENERIMAAN')) && getMindikPreset('SURAT_TANDA_PENERIMAAN').length > 0);
      assert.ok(Array.isArray(getMindikPreset('PERMOHONAN_PERSETUJUAN_SITA')) && getMindikPreset('PERMOHONAN_PERSETUJUAN_SITA').length > 0);

      // Dokumen Sita lanjutan yang lebih baru TIDAK BOLEH menimpa NO_SPRIN_SITA / TGL_SPRIN_SITA
      const fakeLaterPersetujuan = {
        id: 'doc-later-kpn',
        case_id: baseCase.id,
        template_code: 'PERMOHONAN_PERSETUJUAN_SITA',
        doc_number: 'B/999/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Permohonan Persetujuan Penyitaan ke KPN',
        meta_values: { TANGGAL_SURAT: '2026-05-09' },
        created_at: '2026-05-09T12:00:00Z'
      };
      const fakeLaterIzin = {
        id: 'doc-later-izin',
        case_id: baseCase.id,
        template_code: 'IZIN_SITA_PN',
        doc_number: 'B/888/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Permohonan Izin Penyitaan PN',
        meta_values: { TANGGAL_SURAT: '2026-05-10' },
        created_at: '2026-05-10T12:00:00Z'
      };

      const docsWithNewerSita = [sprinSidikDoc, sprinSitaDoc, ba1Doc, ba2Doc, ba3Doc, fakeLaterPersetujuan, fakeLaterIzin];
      const ctxGeneric = await buildUniversalCaseContext(
        { ...baseCase, documents: docsWithNewerSita },
        {},
        { archivedDocs: docsWithNewerSita, templateCode: 'SAMPUL_BERKAS_PERKARA' }
      );
      assert.equal(
        ctxGeneric.NO_SPRIN_SITA,
        'SP.Sita/12/V/RES.1.24./2026/Satreskrim',
        'NO_SPRIN_SITA (generic context) wajib tetap merujuk SPRIN_SITA_UMUM dan tidak boleh tertimpa BA/Persetujuan/Izin'
      );
      assert.equal(ctxGeneric.TGL_SPRIN_SITA, '2 Mei 2026', 'TGL_SPRIN_SITA (generic context) wajib tetap 2 Mei 2026');

      const ctx = await buildUniversalCaseContext(
        { ...baseCase, documents: docsWithNewerSita },
        {},
        { archivedDocs: docsWithNewerSita, templateCode: 'BA_PENYITAAN' }
      );
      assert.equal(
        ctx.NO_SPRIN_SITA,
        'SP.Sita/12/V/RES.1.24./2026/Satreskrim',
        'NO_SPRIN_SITA wajib tetap merujuk SPRIN_SITA_UMUM dan tidak boleh tertimpa BA/Persetujuan/Izin'
      );
      assert.equal(ctx.TGL_SPRIN_SITA, '2 Mei 2026', 'TGL_SPRIN_SITA wajib tetap 2 Mei 2026');

      // Cek prasyarat: tanpa SPRIN_SITA_UMUM -> BA_PENYITAAN terblokir
      const prBaNoSp = checkPrerequisite('BA_PENYITAAN', baseCase, [sprinSidikDoc]);
      assert.equal(prBaNoSp.allowed, false, 'BA_PENYITAAN harus terblokir bila SPRIN_SITA_UMUM belum dibuat');
      assert.equal(prBaNoSp.badge, 'Perlu SP.Sita');
      assertNoForbiddenWords(prBaNoSp.reason, 'prBaNoSp.reason');

      // Dengan SPRIN_SITA_UMUM -> BA_PENYITAAN terbuka, STP & Persetujuan KPN masih terblokir (belum ada BA)
      const prBaOk = checkPrerequisite('BA_PENYITAAN', baseCase, [sprinSidikDoc, sprinSitaDoc]);
      assert.equal(prBaOk.allowed, true, 'BA_PENYITAAN harus terbuka setelah SPRIN_SITA_UMUM');
      assertNoForbiddenWords(prBaOk.infoNotice, 'prBaOk.infoNotice');

      const prStpBlocked = checkPrerequisite('SURAT_TANDA_PENERIMAAN', baseCase, [sprinSidikDoc, sprinSitaDoc]);
      assert.equal(prStpBlocked.allowed, false, 'STP harus terblokir bila belum ada BA_PENYITAAN');
      assert.equal(prStpBlocked.badge, 'Perlu BA Sita');
      assertNoForbiddenWords(prStpBlocked.reason, 'prStpBlocked.reason');

      const prKpnBlocked = checkPrerequisite('PERMOHONAN_PERSETUJUAN_SITA', baseCase, [sprinSidikDoc, sprinSitaDoc]);
      assert.equal(prKpnBlocked.allowed, false, 'Permohonan Persetujuan KPN harus terblokir bila belum ada BA_PENYITAAN');

      // Dengan BA_PENYITAAN tanpa nomor (doc_number === '') -> STP dan Persetujuan KPN terbuka!
      const prStpOk = checkPrerequisite('SURAT_TANDA_PENERIMAAN', baseCase, [sprinSidikDoc, sprinSitaDoc, ba1Doc]);
      assert.equal(prStpOk.allowed, true, 'STP harus terbuka setelah ada BA_PENYITAAN tanpa nomor');
      assertNoForbiddenWords(prStpOk.infoNotice, 'prStpOk.infoNotice');

      const prKpnOk = checkPrerequisite('PERMOHONAN_PERSETUJUAN_SITA', baseCase, [sprinSidikDoc, sprinSitaDoc, ba1Doc]);
      assert.equal(prKpnOk.allowed, true, 'Permohonan Persetujuan KPN harus terbuka setelah ada BA_PENYITAAN tanpa nomor');
      assertNoForbiddenWords(prKpnOk.infoNotice, 'prKpnOk.infoNotice');

      // Cek Pohon Mindik Tahap 3 -> BRANCH_3_PENYITAAN berisi 3 kode S-17 tepat setelah SPRIN_SITA_UMUM
      const tahap3 = MINDIK_TREE_STAGES.find((st) => st.id === 'STAGE_3_PANGGIL_GELEDAH_SITA');
      const sitaBranch = tahap3?.branches?.find((b) => b.id === 'BRANCH_3_PENYITAAN');
      assert.ok(sitaBranch, 'BRANCH_3_PENYITAAN harus ada di STAGE_3_PANGGIL_GELEDAH_SITA');
      const codesInBranch = sitaBranch.docs.map((d) => d.code);
      const idxSpSita = codesInBranch.indexOf('SPRIN_SITA_UMUM');
      assert.ok(idxSpSita >= 0, 'SPRIN_SITA_UMUM harus ada di BRANCH_3_PENYITAAN');
      assert.equal(codesInBranch[idxSpSita + 1], 'BA_PENYITAAN');
      assert.equal(codesInBranch[idxSpSita + 2], 'SURAT_TANDA_PENERIMAAN');
      assert.equal(codesInBranch[idxSpSita + 3], 'PERMOHONAN_PERSETUJUAN_SITA');
      sitaBranch.docs.forEach((d) => {
        assertNoForbiddenWords(d.shortTitle, `tree:${d.code}`);
        assertNoForbiddenWords(d.badge, `tree-badge:${d.code}`);
      });

      // Evaluasi status pohon untuk BA_PENYITAAN tanpa nomor -> harus terbaca isCreated=true
      const baNode = sitaBranch.docs.find((d) => d.code === 'BA_PENYITAAN');
      const baTreeEval = evaluateTreeDocStatus({
        node: baNode,
        activeCaseDocs: [sprinSidikDoc, sprinSitaDoc, ba1Doc],
        currentCase: baseCase
      });
      assert.equal(baTreeEval.isCreated, true, 'BA_PENYITAAN tanpa nomor wajib terbaca isCreated=true di pohon');
      assert.equal(baTreeEval.isUnlocked, true);
      const stpNode = sitaBranch.docs.find((d) => d.code === 'SURAT_TANDA_PENERIMAAN');
      const stpTreeEval = evaluateTreeDocStatus({
        node: stpNode,
        activeCaseDocs: [sprinSidikDoc, sprinSitaDoc, ba1Doc],
        currentCase: baseCase
      });
      assert.equal(stpTreeEval.isCreated, false);
      assert.equal(stpTreeEval.prerequisitesMet, true, 'SURAT_TANDA_PENERIMAAN wajib prerequisitesMet=true setelah ada BA_PENYITAAN');
      assert.equal(stpTreeEval.isUnlocked, true);

      console.log('[PASS] Uji 1: Anti-timpa NO_SPRIN_SITA, normalisasi kode S-17, prasyarat tanpa nomor & Pohon Mindik Tahap 3');
    }

    // =========================================================================
    // UJI 2 — MULTI-BA DARI SUBJEK SAMA & BERBEDA (BA_PENYITAAN S-17.2)
    // =========================================================================
    {
      assert.equal(stripLeadingEvidenceNumber('1. 1 (satu) unit HP'), '1 (satu) unit HP');
      assert.equal(stripLeadingEvidenceNumber('2) 1 (satu) buah flashdisk'), '1 (satu) buah flashdisk');
      assert.equal(stripLeadingEvidenceNumber('1 (satu) unit motor'), '1 (satu) unit motor');

      const all4Bas = extractCaseBaSitaList([sprinSidikDoc, sprinSitaDoc, ba1Doc, ba2Doc, ba3Doc, ba4Doc], baseCase);
      assert.equal(all4Bas.length, 4, 'Semua 4 BA Penyitaan (termasuk 2 BA dari Saksi 1) wajib terekstrak utuh');
      assert.deepEqual(
        all4Bas.map((b) => b.ba_sita_id),
        ['ba-sita-1', 'ba-sita-2', 'ba-sita-3', 'ba-sita-4']
      );
      assert.equal(all4Bas[0].pihak_sita.nama, 'Saksi Satu Sita');
      assert.equal(all4Bas[1].pihak_sita.nama, 'Saksi Satu Sita');
      assert.notEqual(all4Bas[0].tanggal_sita_iso, all4Bas[1].tanggal_sita_iso);
      assert.deepEqual(all4Bas[0].barang_bukti_sita, [
        '1 (satu) unit Handphone merk Contoh warna hitam',
        '1 (satu) buah flashdisk 32 GB warna biru'
      ]);

      const ba1Payload = buildMindikPayload({
        activeCase: { ...baseCase, documents: [sprinSidikDoc, sprinSitaDoc] },
        archivedDocs: [sprinSidikDoc, sprinSitaDoc],
        template: { code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)' },
        formValues: {
          NOMOR_SURAT: 'NOMOR-YANG-HARUS-DIKOSONGKAN',
          TANGGAL_SITA_ISO: '2026-05-04',
          TANGGAL_SURAT: '2026-05-04',
          JAM_BA_SITA: '09:15',
          LOKASI_SITA: 'Rumah Saksi Satu, Desa Tirawuta',
          TEMPAT_SURAT: 'Tirawuta',
          PERAN_PIHAK_SITA: 'Saksi',
          NAMA_PIHAK_SITA: saksi1Pihak.nama,
          NIK_PIHAK_SITA: saksi1Pihak.nik,
          JK_PIHAK_SITA: saksi1Pihak.jenis_kelamin,
          TTL_PIHAK_SITA: saksi1Pihak.ttl,
          PEKERJAAN_PIHAK_SITA: saksi1Pihak.pekerjaan,
          KEWARGANEGARAAN_PIHAK_SITA: saksi1Pihak.kewarganegaraan,
          PENDIDIKAN_PIHAK_SITA: saksi1Pihak.pendidikan,
          AGAMA_PIHAK_SITA: saksi1Pihak.agama,
          ALAMAT_PIHAK_SITA: saksi1Pihak.alamat,
          NAMA_SAKSI_1: sPolri1.nama,
          PEKERJAAN_SAKSI_1: sPolri1.pekerjaan,
          ALAMAT_SAKSI_1: sPolri1.alamat,
          NAMA_SAKSI_2: sSipil1.nama,
          PEKERJAAN_SAKSI_2: sSipil1.pekerjaan,
          ALAMAT_SAKSI_2: sSipil1.alamat,
          BARANG_BUKTI_SITA: ['1. 1 (satu) unit Handphone merk Contoh warna hitam', '2) 1 (satu) buah flashdisk 32 GB warna biru']
        }
      });

      assert.equal(ba1Payload.NOMOR_SURAT, '', 'BA_PENYITAAN tidak boleh memiliki NOMOR_SURAT');
      assert.equal(ba1Payload.NO_SURAT, '');
      assert.equal(ba1Payload.NO_SPRIN_SITA, 'SP.Sita/12/V/RES.1.24./2026/Satreskrim');
      assert.equal(ba1Payload.TGL_SPRIN_SITA, '2 Mei 2026');
      assert.equal(ba1Payload.HARI_BA_SITA, 'Senin');
      assert.equal(ba1Payload.TANGGAL_BA_SITA, '4');
      assert.equal(ba1Payload.BULAN_BA_SITA, 'Mei');
      assert.equal(ba1Payload.TAHUN_BA_SITA, '2026');
      assert.equal(ba1Payload.TERBILANG_TAHUN_BA_SITA, 'dua ribu dua puluh enam');
      assert.equal(ba1Payload.TANGGAL_SITA_LENGKAP, '4 Mei 2026');
      assert.equal(ba1Payload.JAM_BA_SITA, '09.15');
      assert.equal(ba1Payload.LOKASI_SITA, 'Rumah Saksi Satu, Desa Tirawuta');
      assert.equal(ba1Payload.TEMPAT_SURAT, 'Tirawuta');
      assert.equal(ba1Payload.NAMA_PIHAK_SITA, 'Saksi Satu Sita');
      assert.equal(ba1Payload.NIK_PIHAK_SITA, '7407000000000001');
      assert.equal(ba1Payload.PEKERJAAN_SAKSI_1, 'Polri');
      assert.equal(ba1Payload.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur');
      assert.equal(ba1Payload.NAMA_SAKSI_2, 'Saksi Sipil Pertama');
      assert.equal(ba1Payload.PEKERJAAN_SAKSI_2, 'Wiraswasta');
      assert.equal(ba1Payload.BARANG_BUKTI_SITA.length, 2);
      assert.deepEqual(
        ba1Payload.BARANG_BUKTI_SITA.map((x) => ({ NO_BB: x.NO_BB, URAIAN_BARANG: x.URAIAN_BARANG })),
        [
          { NO_BB: 1, URAIAN_BARANG: '1 (satu) unit Handphone merk Contoh warna hitam' },
          { NO_BB: 2, URAIAN_BARANG: '1 (satu) buah flashdisk 32 GB warna biru' }
        ]
      );
      assert.equal(ba1Payload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik', 'S-17.2 PENYIDIK_PENANGAN_JABATAN wajib Title Case "Penyidik"');

      // Override Penyidik Pelaksana Bintara -> PENYIDIK_PENANGAN_JABATAN wajib "Penyidik Pembantu"
      const baBintaraPayload = buildMindikPayload({
        activeCase: { ...baseCase, documents: [sprinSidikDoc, sprinSitaDoc] },
        archivedDocs: [sprinSidikDoc, sprinSitaDoc],
        template: { code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)' },
        formValues: {
          TANGGAL_SITA_ISO: '2026-05-05',
          TANGGAL_SURAT: '2026-05-05',
          PENYIDIK_PENANGAN_NAMA: 'PELAKSANA BINTARA SINTETIS',
          PENYIDIK_PENANGAN_PANGKAT: 'BRIPKA',
          PENYIDIK_PENANGAN_NRP: '88030003',
          PENYIDIK_PENANGAN_JABATAN: 'PENYIDIK PEMBANTU',
          NAMA_PIHAK_SITA: saksi1Pihak.nama,
          BARANG_BUKTI_SITA: ['1 (satu) unit gawai sintetis']
        }
      });
      assert.equal(baBintaraPayload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik Pembantu', 'S-17.2 pelaksana Bintara wajib "Penyidik Pembantu"');
      assert.equal(requiresAtasanSigner({ code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)' }), false);

      console.log('[PASS] Uji 2: Multi-BA Penyitaan (4 BA termasuk subjek sama), auto-fill Polri/Sipil, strip nomor BB, & tanpa NOMOR_SURAT');
    }

    // =========================================================================
    // UJI 3 — WARISAN 1-KE-1 KE SURAT_TANDA_PENERIMAAN (S-17.1)
    // =========================================================================
    {
      const docsWithAll4Ba = [sprinSidikDoc, sprinSitaDoc, ba1Doc, ba2Doc, ba3Doc, ba4Doc];
      const stpPayload = buildMindikPayload({
        activeCase: { ...baseCase, documents: docsWithAll4Ba },
        archivedDocs: docsWithAll4Ba,
        template: { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' },
        formValues: {
          NOMOR_SURAT: 'HARUS-KOSONG',
          SOURCE_BA_SITA_ID: 'ba-sita-2',
          TANGGAL_SURAT: '2026-05-06',
          TEMPAT_SURAT: 'Tirawuta'
        }
      });

      assert.equal(stpPayload.NOMOR_SURAT, '', 'STP wajib tanpa NOMOR_SURAT');
      assert.equal(stpPayload.NO_SPRIN_SITA, 'SP.Sita/12/V/RES.1.24./2026/Satreskrim');
      assert.equal(stpPayload.TGL_SPRIN_SITA, '2 Mei 2026');
      assert.equal(stpPayload.NAMA_PIHAK_SITA, 'Saksi Satu Sita');
      assert.equal(stpPayload.NIK_PIHAK_SITA, '7407000000000001');
      assert.equal(stpPayload.NAMA_SAKSI_1, 'BRIPKA SAKSI POLRI SATU');
      assert.equal(stpPayload.PEKERJAAN_SAKSI_1, 'Polri');
      assert.equal(stpPayload.ALAMAT_SAKSI_1, 'Aspolres Kolaka Timur');
      assert.equal(stpPayload.NAMA_SAKSI_2, 'BRIGADIR SAKSI POLRI DUA');
      assert.equal(stpPayload.PEKERJAAN_SAKSI_2, 'Polri');
      assert.equal(stpPayload.ALAMAT_SAKSI_2, 'Aspolres Kolaka Timur');
      assert.deepEqual(
        stpPayload.BARANG_BUKTI_SITA.map((x) => ({ NO_BB: x.NO_BB, URAIAN_BARANG: x.URAIAN_BARANG })),
        [
          { NO_BB: 1, URAIAN_BARANG: '1 (satu) buah buku nota penjualan' },
          { NO_BB: 2, URAIAN_BARANG: '2 (dua) lembar kwitansi transfer' }
        ],
        'STP wajib mewarisi tepat 1-ke-1 barang bukti BA #2 tanpa tercampur BA #1/#3/#4'
      );
      assert.equal(stpPayload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik', 'S-17.1 PENYIDIK_PENANGAN_JABATAN wajib Title Case');
      assert.equal(stpPayload.NAMA_TERLAPOR, 'Tersangka Satu Sita', 'S-17.1 NAMA_TERLAPOR wajib fallback ke tersangka aktif bila ada');
      const stpDalamLidikPayload = buildMindikPayload({
        activeCase: { ...baseCase, tersangka_list: [], terlapor_list: [], nama_terlapor: '', terlapor_name: '', documents: docsWithAll4Ba },
        archivedDocs: docsWithAll4Ba,
        template: { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' },
        formValues: { SOURCE_BA_SITA_ID: 'ba-sita-2', TANGGAL_SURAT: '2026-05-06' }
      });
      assert.equal(stpDalamLidikPayload.NAMA_TERLAPOR, 'dalam penyelidikan', 'S-17.1 NAMA_TERLAPOR wajib fallback "dalam penyelidikan" bila kosong');
      assert.equal(
        requiresAtasanSigner({ code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' }),
        false,
        'STP ditandatangani penyidik & pihak, bukan wajib Atasan'
      );

      console.log('[PASS] Uji 3: Warisan 1-ke-1 SURAT_TANDA_PENERIMAAN (S-17.1) dari BA #2 bebas kontaminasi');
    }

    // =========================================================================
    // UJI 4 — BUNDEL MULTI-BA PERMOHONAN PERSETUJUAN SITA (S-17.3) & 5 HARI KUHAP
    // =========================================================================
    {
      // Cek format gabungan lokasi baku Bahasa Indonesia
      assert.equal(formatGabunganLokasiSita(['Lokasi A']), 'Lokasi A');
      assert.equal(formatGabunganLokasiSita(['Lokasi A', 'Lokasi B']), 'Lokasi A dan Lokasi B');
      assert.equal(formatGabunganLokasiSita(['Lokasi A', 'Lokasi B', 'Lokasi C']), 'Lokasi A, Lokasi B, dan Lokasi C');
      assert.equal(formatGabunganLokasiSita(['Lokasi A', 'lokasi a', 'Lokasi B']), 'Lokasi A dan Lokasi B');

      // Cek kalkulator tenggat 5 hari KUHAP (status ON_TIME, DUE_TODAY, OVERDUE)
      const d0 = evaluateBaSitaDeadline('2026-05-04', '2026-05-04');
      assert.equal(d0.status, 'ON_TIME');
      assert.equal(d0.elapsedDays, 0);
      assert.equal(d0.remainingDays, 5);
      assertNoForbiddenWords(d0.label, 'd0.label');

      const d4 = evaluateBaSitaDeadline('2026-05-04', '2026-05-08');
      assert.equal(d4.status, 'ON_TIME');
      assert.equal(d4.remainingDays, 1);
      assertNoForbiddenWords(d4.label, 'd4.label');

      const d5 = evaluateBaSitaDeadline('2026-05-04', '2026-05-09');
      assert.equal(d5.status, 'DUE_TODAY');
      assert.equal(d5.remainingDays, 0);
      assertNoForbiddenWords(d5.label, 'd5.label');

      const d6 = evaluateBaSitaDeadline('2026-05-04', '2026-05-10');
      assert.equal(d6.status, 'OVERDUE');
      assert.equal(d6.overdueDays, 1);
      assertNoForbiddenWords(d6.label, 'd6.label');

      const d8 = evaluateBaSitaDeadline('2026-05-04', '2026-05-12');
      assert.equal(d8.status, 'OVERDUE');
      assert.equal(d8.overdueDays, 3);
      assertNoForbiddenWords(d8.label, 'd8.label');

      // Bundel BA #1 (Saksi 1, 2 BB) + BA #3 (Saksi 2, 3 BB) + BA #4 (Tersangka 1, 1 BB)
      const docsWithAll4Ba = [sprinSidikDoc, spdpDoc, sprinSitaDoc, ba1Doc, ba2Doc, ba3Doc, ba4Doc];
      const kpnFormValues = {
        NOMOR_SURAT: 'B/45/V/RES.1.24./2026/Satreskrim/Polres Koltim',
        TANGGAL_SURAT: '2026-05-09',
        TANGGAL_RESUME: '2026-05-08',
        TEMPAT_SURAT: 'Tirawuta',
        TUJUAN_SURAT: 'KETUA PENGADILAN NEGERI KOLAKA',
        ALAMAT_TUJUAN: 'Kolaka',
        PENYIDIK_PENANGAN_NO_HP: '081277889900',
        SELECTED_BA_SITA_IDS: ['ba-sita-1', 'ba-sita-3', 'ba-sita-4'],
        NAMA_SAKSI_DASAR: saksi1Pihak.nama,
        NIK_SAKSI_DASAR: saksi1Pihak.nik,
        JK_SAKSI_DASAR: saksi1Pihak.jenis_kelamin,
        TTL_SAKSI_DASAR: saksi1Pihak.ttl,
        PEKERJAAN_SAKSI_DASAR: saksi1Pihak.pekerjaan,
        KEWARGANEGARAAN_SAKSI_DASAR: saksi1Pihak.kewarganegaraan,
        PENDIDIKAN_SAKSI_DASAR: saksi1Pihak.pendidikan,
        AGAMA_SAKSI_DASAR: saksi1Pihak.agama,
        ALAMAT_SAKSI_DASAR: saksi1Pihak.alamat
      };

      const kpnPayload = buildMindikPayload({
        activeCase: { ...baseCase, documents: docsWithAll4Ba },
        archivedDocs: docsWithAll4Ba,
        template: { code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)' },
        formValues: kpnFormValues
      });

      assert.equal(kpnPayload.NOMOR_SURAT, 'B/45/V/RES.1.24./2026/Satreskrim/Polres Koltim');
      assert.equal(kpnPayload.NOMOR_SURAT_HEADER, 'B/45/V/RES.1.24./2026/SATRESKRIM', 'S-17.3 NOMOR_SURAT_HEADER wajib kapital format kop');
      assert.equal(kpnPayload.TANGGAL_SURAT_HEADER, '9 MEI 2026', 'S-17.3 TANGGAL_SURAT_HEADER wajib tanggal panjang kapital');
      assert.equal(kpnPayload.TANGGAL_SURAT_UPPER, '9 MEI 2026');
      assert.equal(kpnPayload.NO_SPRIN_SIDIK, 'SP.Sidik/12/V/RES.1.24./2026/Satreskrim');
      assert.equal(kpnPayload.TGL_SPRIN_SIDIK, '1 Mei 2026');
      assert.equal(kpnPayload.NO_SPDP, 'B/21/V/RES.1.24./2026/Satreskrim');
      assert.equal(kpnPayload.TGL_SPDP, '2 Mei 2026');
      assert.equal(kpnPayload.NO_SPRIN_SITA, 'SP.Sita/12/V/RES.1.24./2026/Satreskrim');
      assert.equal(kpnPayload.TGL_SPRIN_SITA, '2 Mei 2026');
      assert.equal(kpnPayload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik', 'S-17.3 PENYIDIK_PENANGAN_JABATAN wajib Title Case');
      assert.equal(kpnPayload.PENYIDIK_PENANGAN_NO_HP, '081277889900');
      assert.equal(kpnPayload.TANGGAL_RESUME, '8 Mei 2026');
      assert.equal(kpnPayload.TUJUAN_SURAT, 'KETUA PENGADILAN NEGERI KOLAKA');
      assert.equal(kpnPayload.ALAMAT_TUJUAN, 'Kolaka');
      assert.equal(
        kpnPayload.GABUNGAN_LOKASI_SITA,
        'Rumah Saksi Satu, Desa Tirawuta, Toko Saksi Dua, Kec. Ladongi, dan Bengkel Tersangka, Kec. Poli-Polia'
      );
      assert.equal(kpnPayload.NAMA_SAKSI_DASAR, 'Saksi Satu Sita');
      assert.equal(kpnPayload.NIK_SAKSI_DASAR, '7407000000000001');

      assert.equal(Array.isArray(kpnPayload.DAFTAR_BA_SITA), true);
      assert.equal(kpnPayload.DAFTAR_BA_SITA.length, 3, 'DAFTAR_BA_SITA wajib berisi tepat 3 blok BA terpilih');
      assert.deepEqual(
        kpnPayload.DAFTAR_BA_SITA.map((r) => ({
          no: r.NO_URUT_BA,
          peran: r.PERAN_PIHAK_SITA,
          nama: r.NAMA_PIHAK_SITA,
          tgl: r.TANGGAL_BA_SITA,
          bbNos: r.BARANG_BUKTI_SITA.map((b) => b.NO_BB)
        })),
        [
          { no: 1, peran: 'Saksi', nama: 'Saksi Satu Sita', tgl: '4 Mei 2026', bbNos: [1, 2] },
          { no: 2, peran: 'Saksi', nama: 'Saksi Dua Sita', tgl: '7 Mei 2026', bbNos: [1, 2, 3] },
          { no: 3, peran: 'Tersangka', nama: 'Tersangka Satu Sita', tgl: '7 Mei 2026', bbNos: [1] }
        ]
      );

      // Penandatangan wajib valid (tanpa nama fiktif "Wahyu Hidayat, S.H.")
      assert.equal(
        requiresAtasanSigner({ code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)' }),
        true
      );
      assert.equal(kpnPayload.ATASAN_NAMA, 'KASAT SINTETIS S17');
      assert.ok(!JSON.stringify(kpnPayload).includes('Wahyu Hidayat'), 'Tidak boleh ada fallback pejabat fiktif');
      const missingSignerCheck = checkMissingAtasanSigner({
        template: { code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)' },
        activeCase: { ...baseCase, kasat_nama: '', kasat_pangkat: '', kasat_nrp: '' },
        formValues: {}
      });
      assert.equal(missingSignerCheck.missing, true, 'Penandatangan kosong wajib diblokir untuk PERMOHONAN_PERSETUJUAN_SITA');

      // Cek pelacakan BA yang sudah pernah diajukan
      const kpnMeta = buildPenyitaanArchiveMeta({
        canonicalCode: 'PERMOHONAN_PERSETUJUAN_SITA',
        docId: 'doc-kpn-1',
        formValues: kpnFormValues,
        activeCaseDocs: docsWithAll4Ba,
        activeCase: baseCase
      });
      const kpnArchiveDoc = {
        id: 'doc-kpn-1',
        case_id: baseCase.id,
        template_code: 'PERMOHONAN_PERSETUJUAN_SITA',
        doc_number: 'B/45/V/RES.1.24./2026/Satreskrim',
        doc_title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)',
        meta_values: {
          TANGGAL_SURAT: '2026-05-09',
          selected_ba_sita_ids: kpnMeta.selected_ba_sita_ids,
          penyitaan_meta: kpnMeta
        },
        created_at: '2026-05-09T10:00:00Z'
      };
      const subInfo = getSubmittedBaSitaIds([...docsWithAll4Ba, kpnArchiveDoc], baseCase);
      assert.equal(subInfo.submittedIds.has('ba-sita-1'), true);
      assert.equal(subInfo.submittedIds.has('ba-sita-3'), true);
      assert.equal(subInfo.submittedIds.has('ba-sita-4'), true);
      assert.equal(subInfo.submittedIds.has('ba-sita-2'), false, 'BA #2 belum dipilih sehingga statusnya harus Belum Diajukan');
      assert.equal(subInfo.submittedMap.get('ba-sita-1')?.docNo, 'B/45/V/RES.1.24./2026/Satreskrim');

      console.log('[PASS] Uji 4: Bundel Multi-BA PERMOHONAN_PERSETUJUAN_SITA (S-17.3), gabungan lokasi, tenggat 5 hari KUHAP & pelacakan pengajuan');
    }

    // =========================================================================
    // UJI 5 — RENDER IN-MEMORY WORD XML (.docx) TANPA TULIS FILE KE REPO
    // =========================================================================
    {
      const docsWithAll4Ba = [sprinSidikDoc, spdpDoc, sprinSitaDoc, ba1Doc, ba2Doc, ba3Doc, ba4Doc];
      await mockDb.supabase.from('documents').insert(docsWithAll4Ba);
      const caseWithDocs = { ...baseCase, documents: docsWithAll4Ba };

      // 5a. Render BA_PENYITAAN (S-17.2)
      const baRes = await generateDocxBlob({
        template: {
          code: 'BA_PENYITAAN',
          title: 'Berita Acara Penyitaan (S-17.2)',
          file_path: 'templates/BA_PENYITAAN.docx'
        },
        caseData: caseWithDocs,
        activeCase: caseWithDocs,
        docDate: '2026-05-04',
        formValues: {
          TANGGAL_SITA_ISO: '2026-05-04',
          TANGGAL_SURAT: '2026-05-04',
          JAM_BA_SITA: '09:15',
          LOKASI_SITA: 'Rumah Saksi Satu, Desa Tirawuta',
          TEMPAT_SURAT: 'Tirawuta',
          PERAN_PIHAK_SITA: 'Saksi',
          NAMA_PIHAK_SITA: saksi1Pihak.nama,
          NIK_PIHAK_SITA: saksi1Pihak.nik,
          JK_PIHAK_SITA: saksi1Pihak.jenis_kelamin,
          TTL_PIHAK_SITA: saksi1Pihak.ttl,
          PEKERJAAN_PIHAK_SITA: saksi1Pihak.pekerjaan,
          KEWARGANEGARAAN_PIHAK_SITA: saksi1Pihak.kewarganegaraan,
          PENDIDIKAN_PIHAK_SITA: saksi1Pihak.pendidikan,
          AGAMA_PIHAK_SITA: saksi1Pihak.agama,
          ALAMAT_PIHAK_SITA: saksi1Pihak.alamat,
          NAMA_SAKSI_1: sPolri1.nama,
          PEKERJAAN_SAKSI_1: sPolri1.pekerjaan,
          ALAMAT_SAKSI_1: sPolri1.alamat,
          NAMA_SAKSI_2: sSipil1.nama,
          PEKERJAAN_SAKSI_2: sSipil1.pekerjaan,
          ALAMAT_SAKSI_2: sSipil1.alamat,
          BARANG_BUKTI_SITA: ['1. 1 (satu) unit Handphone merk Contoh warna hitam', '2. 1 (satu) buah flashdisk 32 GB warna biru']
        }
      });
      assert.equal(baRes.hasPhysicalFile, true);
      const baXmlText = extractXmlTextFromDocxUint8(new Uint8Array(await baRes.blob.arrayBuffer()));
      assert.ok(!/\{[A-Z0-9_#/]+\}/.test(baXmlText), `BA_PENYITAAN tidak boleh menyisakan tag mentah: ${baXmlText}`);
      assert.ok(baXmlText.includes('SP.Sita/12/V/RES.1.24./2026/Satreskrim'));
      assert.ok(baXmlText.includes('1. 1 (satu) unit Handphone merk Contoh warna hitam'));
      assert.ok(baXmlText.includes('2. 1 (satu) buah flashdisk 32 GB warna biru'));
      assert.ok(baXmlText.includes('BRIPKA SAKSI POLRI SATU'));
      assert.ok(baXmlText.includes('Aspolres Kolaka Timur'));

      // 5b. Render SURAT_TANDA_PENERIMAAN (S-17.1) dari BA #2
      const stpRes = await generateDocxBlob({
        template: {
          code: 'SURAT_TANDA_PENERIMAAN',
          title: 'Surat Tanda Penerimaan (S-17.1)',
          file_path: 'templates/SURAT_TANDA_PENERIMAAN.docx'
        },
        caseData: caseWithDocs,
        activeCase: caseWithDocs,
        docDate: '2026-05-06',
        formValues: {
          SOURCE_BA_SITA_ID: 'ba-sita-2',
          TANGGAL_SURAT: '2026-05-06',
          TEMPAT_SURAT: 'Tirawuta'
        }
      });
      assert.equal(stpRes.hasPhysicalFile, true);
      const stpXmlText = extractXmlTextFromDocxUint8(new Uint8Array(await stpRes.blob.arrayBuffer()));
      assert.ok(!/\{[A-Z0-9_#/]+\}/.test(stpXmlText), `STP tidak boleh menyisakan tag mentah: ${stpXmlText}`);
      assert.ok(stpXmlText.includes('1. 1 (satu) buah buku nota penjualan'));
      assert.ok(stpXmlText.includes('2. 2 (dua) lembar kwitansi transfer'));
      assert.ok(!stpXmlText.includes('flashdisk'), 'STP BA #2 tidak boleh memuat BB dari BA #1');

      // 5c. Render PERMOHONAN_PERSETUJUAN_SITA (S-17.3) nested loop {#DAFTAR_BA_SITA} -> {#BARANG_BUKTI_SITA}
      const kpnRes = await generateDocxBlob({
        template: {
          code: 'PERMOHONAN_PERSETUJUAN_SITA',
          title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)',
          file_path: 'templates/PERMOHONAN_PERSETUJUAN_SITA.docx'
        },
        caseData: caseWithDocs,
        activeCase: caseWithDocs,
        docDate: '2026-05-09',
        formValues: {
          NOMOR_SURAT: 'B/45/V/RES.1.24./2026/Satreskrim',
          TANGGAL_SURAT: '2026-05-09',
          TANGGAL_RESUME: '2026-05-08',
          TEMPAT_SURAT: 'Tirawuta',
          TUJUAN_SURAT: 'KETUA PENGADILAN NEGERI KOLAKA',
          ALAMAT_TUJUAN: 'Kolaka',
          SELECTED_BA_SITA_IDS: ['ba-sita-1', 'ba-sita-3', 'ba-sita-4'],
          NAMA_SAKSI_DASAR: saksi1Pihak.nama,
          NIK_SAKSI_DASAR: saksi1Pihak.nik,
          JK_SAKSI_DASAR: saksi1Pihak.jenis_kelamin,
          TTL_SAKSI_DASAR: saksi1Pihak.ttl,
          PEKERJAAN_SAKSI_DASAR: saksi1Pihak.pekerjaan,
          KEWARGANEGARAAN_SAKSI_DASAR: saksi1Pihak.kewarganegaraan,
          PENDIDIKAN_SAKSI_DASAR: saksi1Pihak.pendidikan,
          AGAMA_SAKSI_DASAR: saksi1Pihak.agama,
          ALAMAT_SAKSI_DASAR: saksi1Pihak.alamat
        }
      });
      assert.equal(kpnRes.hasPhysicalFile, true);
      const kpnXmlText = extractXmlTextFromDocxUint8(new Uint8Array(await kpnRes.blob.arrayBuffer()));
      assert.ok(!/\{[A-Z0-9_#/]+\}/.test(kpnXmlText), `Permohonan KPN tidak boleh menyisakan tag mentah: ${kpnXmlText}`);
      assert.ok(kpnXmlText.includes('HEADER: B/45/V/RES.1.24./2026/SATRESKRIM | 9 MEI 2026'));
      assert.ok(kpnXmlText.includes('9 MEI 2026'));
      assert.ok(kpnXmlText.includes('SP.Sidik/12/V/RES.1.24./2026/Satreskrim'));
      assert.ok(kpnXmlText.includes('B/21/V/RES.1.24./2026/Satreskrim'));
      assert.ok(kpnXmlText.includes('Kontak Penyidik: Penyidik IPDA PENYIDIK SINTETIS S17 (081277889900)'));
      assert.ok(kpnXmlText.includes('Rumah Saksi Satu, Desa Tirawuta, Toko Saksi Dua, Kec. Ladongi, dan Bengkel Tersangka, Kec. Poli-Polia'));
      assert.ok(kpnXmlText.includes('1. Saksi: Saksi Satu Sita (4 Mei 2026)'));
      assert.ok(kpnXmlText.includes('2. Saksi: Saksi Dua Sita (7 Mei 2026)'));
      assert.ok(kpnXmlText.includes('3. Tersangka: Tersangka Satu Sita (7 Mei 2026)'));
      assert.ok(kpnXmlText.includes('3. 1 (satu) buah kabel HDMI'));
      assert.ok(kpnXmlText.includes('1. 1 (satu) buah kunci inggris ukuran 12 inci'));
      assert.ok(kpnXmlText.includes('KASAT SINTETIS S17'));

      console.log('[PASS] Uji 5: Render Word XML in-memory S-17.2, S-17.1 & S-17.3 (termasuk NOMOR_SURAT_HEADER, TANGGAL_SURAT_HEADER, nested loop) 0 tag tersisa');
    }

    // =========================================================================
    // UJI 6 — SKENARIO 0 ARSIP BA PENYITAAN (ANTI-CRASH & PESAN JELAS)
    // =========================================================================
    {
      const docsZeroBa = [sprinSidikDoc, sprinSitaDoc];
      assert.deepEqual(extractCaseBaSitaList(docsZeroBa, baseCase), []);
      const subZero = getSubmittedBaSitaIds(docsZeroBa, baseCase);
      assert.equal(subZero.submittedIds.size, 0);

      const prStpZero = checkPrerequisite('SURAT_TANDA_PENERIMAAN', baseCase, docsZeroBa);
      assert.equal(prStpZero.allowed, false);
      assertNoForbiddenWords(prStpZero.reason, 'prStpZero.reason');

      const prKpnZero = checkPrerequisite('PERMOHONAN_PERSETUJUAN_SITA', baseCase, docsZeroBa);
      assert.equal(prKpnZero.allowed, false);
      assertNoForbiddenWords(prKpnZero.reason, 'prKpnZero.reason');

      const stpZeroPayload = buildMindikPayload({
        activeCase: { ...baseCase, documents: docsZeroBa },
        archivedDocs: docsZeroBa,
        template: { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' },
        formValues: { TANGGAL_SURAT: '2026-05-09' }
      });
      assert.equal(stpZeroPayload.NOMOR_SURAT, '');
      assert.equal(stpZeroPayload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');

      const kpnZeroPayload = buildMindikPayload({
        activeCase: { ...baseCase, documents: docsZeroBa },
        archivedDocs: docsZeroBa,
        template: { code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)' },
        formValues: { NOMOR_SURAT: 'B/46/V/RES.1.24./2026/Satreskrim', TANGGAL_SURAT: '2026-05-09' }
      });
      assert.deepEqual(kpnZeroPayload.DAFTAR_BA_SITA, []);
      assert.equal(kpnZeroPayload.NOMOR_SURAT_HEADER, 'B/46/V/RES.1.24./2026/SATRESKRIM');
      assert.equal(kpnZeroPayload.TANGGAL_SURAT_HEADER, '9 MEI 2026');
      assert.equal(kpnZeroPayload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');

      console.log('[PASS] Uji 6: Skenario 0 arsip BA Penyitaan (prasyarat & payload STP/S-17.3 bebas crash)');
    }

    // =========================================================================
    // UJI 7 — RESOLUSI PERAN AKTUAL PIHAK SITA (2 TERSANGKA + 1 SAKSI, ARSIP BA LAMA)
    // =========================================================================
    {
      const tskA = {
        id: 'suspect-v1-s17-u7-1',
        nama: 'Tersangka Pertama Uji',
        nik: '7407111111110001',
        status: 'tersangka'
      };
      const tskB = {
        id: 'suspect-v1-s17-u7-2',
        nama: 'Tersangka Kedua Uji',
        nik: '7407111111110002',
        status: 'tersangka'
      };
      const saksiU7 = {
        id: 'saksi-s17-u7-1',
        nama: 'Saksi Netral Uji',
        nik: '7407111111110003',
        status: 'saksi'
      };
      const korbanU7 = {
        id: 'korban-s17-u7-1',
        nama: 'Pelapor Korban Uji',
        nik: '7407111111110004',
        status: 'pelapor'
      };

      const case2Tsk1Saksi = {
        ...baseCase,
        id: 'CASE-S17-UJI-07',
        pelapor_name: korbanU7.nama,
        nama_pelapor: korbanU7.nama,
        tersangka_list: [tskA, tskB],
        saksi_list: [saksiU7],
        pelapor_list: [korbanU7],
        references: {
          tersangka_list: [tskA, tskB],
          saksi_list: [saksiU7],
          pelapor_list: [korbanU7]
        }
      };

      // Verifikasi langsung helper resolveActualPeranPihakSita (id, nik eksak, nama ternormalisasi, valid peran, pelapor, fallback)
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: 'Saksi', pihak_sita: { id: 'suspect-v1-s17-u7-2', nama: 'Nama Berbeda Total' } },
          case2Tsk1Saksi
        ),
        'Tersangka',
        'Kecocokan ID tersangka wajib mengembalikan Tersangka meski arsip menyimpan Saksi'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: 'Saksi', pihak_sita: { nik: '7407111111110002', nama: 'Nama Berbeda NIK Sama' } },
          case2Tsk1Saksi
        ),
        'Tersangka',
        'Kecocokan NIK eksak tersangka wajib mengembalikan Tersangka meski arsip menyimpan Saksi'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: 'Saksi', pihak_sita: { nama: '  tersangka   PERTAMA  uji  ' } },
          case2Tsk1Saksi
        ),
        'Tersangka',
        'Kecocokan nama ternormalisasi (trim + lowercase + collapse spaces) wajib mengembalikan Tersangka'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: 'Korban', pihak_sita: { nama: 'Pihak Korban Lain' } },
          case2Tsk1Saksi
        ),
        'Korban',
        'Bukan tersangka dengan peran_pihak_sita valid Korban wajib dipertahankan'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: '', pihak_sita: { nama: 'pelapor   korban uji' } },
          case2Tsk1Saksi
        ),
        'Korban',
        'Bukan tersangka tanpa peran tersimpan yang cocok daftar Pelapor/Korban wajib mengembalikan Korban'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: 'Saksi', pihak_sita: { nama: saksiU7.nama, nik: saksiU7.nik } },
          case2Tsk1Saksi
        ),
        'Saksi',
        'Saksi pada perkara wajib tetap Saksi'
      );
      assert.equal(
        resolveActualPeranPihakSita(
          { peran_pihak_sita: '', pihak_sita: { nama: 'Orang Asing Tidak Terdaftar' } },
          case2Tsk1Saksi
        ),
        'Saksi',
        'Fallback terakhir wajib Saksi'
      );

      const sprinSidikU7 = { ...sprinSidikDoc, id: 'doc-u7-sidik', case_id: case2Tsk1Saksi.id };
      const spdpU7 = { ...spdpDoc, id: 'doc-u7-spdp', case_id: case2Tsk1Saksi.id };
      const sprinSitaU7 = { ...sprinSitaDoc, id: 'doc-u7-sprin-sita', case_id: case2Tsk1Saksi.id };

      // 3 Arsip BA Sita lama: ketiganya tersimpan dengan label lama 'Saksi'
      const legacyBaTsk1 = {
        id: 'ba-u7-tsk-1',
        case_id: case2Tsk1Saksi.id,
        template_code: 'BA_PENYITAAN',
        doc_number: '',
        doc_title: 'Berita Acara Penyitaan (S-17.2)',
        meta_values: {
          TANGGAL_SITA_ISO: '2026-05-04',
          TANGGAL_SURAT: '2026-05-04',
          PERAN_PIHAK_SITA: 'Saksi',
          NAMA_PIHAK_SITA: '  tersangka   PERTAMA  uji ',
          penyitaan_meta: {
            ba_sita_id: 'ba-u7-tsk-1',
            tanggal_sita_iso: '2026-05-04',
            tanggal_sita_lengkap: '4 Mei 2026',
            jam_ba_sita: '09.00',
            lokasi_sita: 'Rumah Tersangka Pertama',
            tempat_surat: 'Tirawuta',
            peran_pihak_sita: 'Saksi',
            pihak_sita: {
              nama: '  tersangka   PERTAMA  uji ',
              nik: '',
              jenis_kelamin: 'Laki-laki',
              ttl: 'Kolaka Timur, 01 Januari 1990',
              pekerjaan: 'Swasta',
              kewarganegaraan: 'Indonesia',
              pendidikan: 'SMA',
              agama: 'Islam',
              alamat: 'Desa Tirawuta'
            },
            saksi_1: sPolri1,
            saksi_2: sPolri2,
            barang_bukti_sita: ['1 (satu) unit ponsel milik Tersangka Pertama']
          }
        },
        created_at: '2026-05-04T09:00:00Z'
      };

      const legacyBaTsk2 = {
        id: 'ba-u7-tsk-2',
        case_id: case2Tsk1Saksi.id,
        template_code: 'BA_PENYITAAN',
        doc_number: '',
        doc_title: 'Berita Acara Penyitaan (S-17.2)',
        meta_values: {
          TANGGAL_SITA_ISO: '2026-05-05',
          TANGGAL_SURAT: '2026-05-05',
          PERAN_PIHAK_SITA: 'Saksi',
          NAMA_PIHAK_SITA: tskB.nama,
          NIK_PIHAK_SITA: tskB.nik,
          penyitaan_meta: {
            ba_sita_id: 'ba-u7-tsk-2',
            tanggal_sita_iso: '2026-05-05',
            tanggal_sita_lengkap: '5 Mei 2026',
            jam_ba_sita: '10.30',
            lokasi_sita: 'Rumah Tersangka Kedua',
            tempat_surat: 'Tirawuta',
            peran_pihak_sita: 'Saksi',
            pihak_sita: {
              id: tskB.id,
              nama: tskB.nama,
              nik: tskB.nik,
              jenis_kelamin: 'Laki-laki',
              ttl: 'Kolaka Timur, 02 Februari 1991',
              pekerjaan: 'Petani',
              kewarganegaraan: 'Indonesia',
              pendidikan: 'SMA',
              agama: 'Islam',
              alamat: 'Desa Ladongi'
            },
            saksi_1: sPolri1,
            saksi_2: sSipil1,
            barang_bukti_sita: ['1 (satu) bilah parang milik Tersangka Kedua']
          }
        },
        created_at: '2026-05-05T10:30:00Z'
      };

      const legacyBaSaksi = {
        id: 'ba-u7-saksi-1',
        case_id: case2Tsk1Saksi.id,
        template_code: 'BA_PENYITAAN',
        doc_number: '',
        doc_title: 'Berita Acara Penyitaan (S-17.2)',
        meta_values: {
          TANGGAL_SITA_ISO: '2026-05-06',
          TANGGAL_SURAT: '2026-05-06',
          PERAN_PIHAK_SITA: 'Saksi',
          NAMA_PIHAK_SITA: saksiU7.nama,
          NIK_PIHAK_SITA: saksiU7.nik,
          penyitaan_meta: {
            ba_sita_id: 'ba-u7-saksi-1',
            tanggal_sita_iso: '2026-05-06',
            tanggal_sita_lengkap: '6 Mei 2026',
            jam_ba_sita: '13.00',
            lokasi_sita: 'Toko Saksi Netral',
            tempat_surat: 'Tirawuta',
            peran_pihak_sita: 'Saksi',
            pihak_sita: {
              nama: saksiU7.nama,
              nik: saksiU7.nik,
              jenis_kelamin: 'Laki-laki',
              ttl: 'Kendari, 03 Maret 1992',
              pekerjaan: 'Pedagang',
              kewarganegaraan: 'Indonesia',
              pendidikan: 'S1',
              agama: 'Islam',
              alamat: 'Desa Rate-Rate'
            },
            saksi_1: sPolri1,
            saksi_2: sSipil2,
            barang_bukti_sita: ['1 (satu) lembar nota pembelian dari Saksi']
          }
        },
        created_at: '2026-05-06T13:00:00Z'
      };

      const docsU7 = [sprinSidikU7, spdpU7, sprinSitaU7, legacyBaTsk1, legacyBaTsk2, legacyBaSaksi];

      // Payload S-17.3 wajib menyelesaikan peran kedua tersangka -> 'Tersangka' dan saksi -> 'Saksi'
      const kpnU7Payload = buildMindikPayload({
        activeCase: { ...case2Tsk1Saksi, documents: docsU7 },
        archivedDocs: docsU7,
        template: { code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)' },
        formValues: {
          NOMOR_SURAT: 'B/77/V/RES.1.24./2026/Satreskrim',
          TANGGAL_SURAT: '2026-05-08',
          TANGGAL_RESUME: '2026-05-08',
          TEMPAT_SURAT: 'Tirawuta',
          TUJUAN_SURAT: 'KETUA PENGADILAN NEGERI KOLAKA',
          ALAMAT_TUJUAN: 'Kolaka',
          SELECTED_BA_SITA_IDS: ['ba-u7-tsk-1', 'ba-u7-tsk-2', 'ba-u7-saksi-1']
        }
      });

      assert.equal(kpnU7Payload.DAFTAR_BA_SITA.length, 3, 'DAFTAR_BA_SITA U7 wajib memuat 3 blok BA');
      assert.deepEqual(
        kpnU7Payload.DAFTAR_BA_SITA.map((r) => ({
          ba_sita_id: r.ba_sita_id,
          PERAN_PIHAK_SITA: r.PERAN_PIHAK_SITA,
          peran_pihak_sita: r.peran_pihak_sita
        })),
        [
          { ba_sita_id: 'ba-u7-tsk-1', PERAN_PIHAK_SITA: 'Tersangka', peran_pihak_sita: 'Tersangka' },
          { ba_sita_id: 'ba-u7-tsk-2', PERAN_PIHAK_SITA: 'Tersangka', peran_pihak_sita: 'Tersangka' },
          { ba_sita_id: 'ba-u7-saksi-1', PERAN_PIHAK_SITA: 'Saksi', peran_pihak_sita: 'Saksi' }
        ],
        'S-17.3 wajib mencetak PERAN_PIHAK_SITA === "Tersangka" untuk kedua tersangka (meski arsip BA lama menyimpan "Saksi") dan "Saksi" untuk saksi'
      );

      // STP dari arsip BA lama milik Tersangka juga otomatis menyelesaikan peran ke 'Tersangka'
      const stpU7Payload = buildMindikPayload({
        activeCase: { ...case2Tsk1Saksi, documents: docsU7 },
        archivedDocs: docsU7,
        template: { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' },
        formValues: { SOURCE_BA_SITA_ID: 'ba-u7-tsk-1', TANGGAL_SURAT: '2026-05-04' }
      });
      assert.equal(stpU7Payload.PERAN_PIHAK_SITA, 'Tersangka', 'S-17.1 dari arsip BA lama milik tersangka wajib berstatus Tersangka');

      // Render in-memory XML S-17.3 memastikan hasil cetak memuat Tersangka untuk kedua tersangka dan Saksi untuk saksi
      await mockDb.supabase.from('documents').insert(docsU7);
      const kpnU7DocRes = await generateDocxBlob({
        template: {
          code: 'PERMOHONAN_PERSETUJUAN_SITA',
          title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)',
          file_path: 'templates/PERMOHONAN_PERSETUJUAN_SITA.docx'
        },
        caseData: { ...case2Tsk1Saksi, documents: docsU7 },
        activeCase: { ...case2Tsk1Saksi, documents: docsU7 },
        docDate: '2026-05-08',
        formValues: {
          NOMOR_SURAT: 'B/77/V/RES.1.24./2026/Satreskrim',
          TANGGAL_SURAT: '2026-05-08',
          TANGGAL_RESUME: '2026-05-08',
          TEMPAT_SURAT: 'Tirawuta',
          TUJUAN_SURAT: 'KETUA PENGADILAN NEGERI KOLAKA',
          ALAMAT_TUJUAN: 'Kolaka',
          SELECTED_BA_SITA_IDS: ['ba-u7-tsk-1', 'ba-u7-tsk-2', 'ba-u7-saksi-1']
        }
      });
      const kpnU7Xml = extractXmlTextFromDocxUint8(new Uint8Array(await kpnU7DocRes.blob.arrayBuffer()));
      assert.ok(!/\{[A-Z0-9_#/]+\}/.test(kpnU7Xml), 'XML S-17.3 U7 tidak boleh menyisakan tag mentah');
      assert.ok(kpnU7Xml.includes('1. Tersangka: tersangka   PERTAMA  uji (4 Mei 2026)'), `Blok 1 wajib Tersangka: ${kpnU7Xml}`);
      assert.ok(kpnU7Xml.includes('2. Tersangka: Tersangka Kedua Uji (5 Mei 2026)'), `Blok 2 wajib Tersangka: ${kpnU7Xml}`);
      assert.ok(kpnU7Xml.includes('3. Saksi: Saksi Netral Uji (6 Mei 2026)'), `Blok 3 wajib Saksi: ${kpnU7Xml}`);

      console.log('[PASS] Uji 7: Resolusi peran aktual pihak sita pada perkara 2 Tersangka + 1 Saksi (arsip BA lama tersimpan Saksi -> tercetak Tersangka)');
    }

    console.log('\nSEMUA UJI ALUR PENYITAAN TERPADU S-17 LULUS (7/7 SKENARIO, 0 ERROR).');
  } finally {
    await server.close();
  }
}

run().catch((err) => {
  console.error('[FAIL] test-penyitaan-s17-flow:', err);
  process.exit(1);
});
