import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PizZip from 'pizzip';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function buildSyntheticDocxArrayBuffer(lines = []) {
  const xmlEscape = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const bodyXml = lines
    .map((line) => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(line)}</w:t></w:r></w:p>`)
    .join('');
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyXml}<w:sectPr/></w:body></w:document>`;
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;
  const zip = new PizZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('word/document.xml', documentXml);
  zip.file('word/_rels/document.xml.rels', docRelsXml);
  const u8 = zip.generate({ type: 'uint8array' });
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
}

async function extractDocxPlainTextFromBlob(blob) {
  const ab = await blob.arrayBuffer();
  const zip = new PizZip(ab);
  const xml = zip.file('word/document.xml')?.asText() || '';
  return xml.replace(/<w:p[^>]*>/g, '\n').replace(/<[^>]+>/g, '');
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
        name: 'mock-supabase-jabatan-filename-ssr',
        enforce: 'pre',
        resolveId(id) {
          if (/^(?:\.\.\/)+supabaseClient(?:\.js)?$/.test(id) || /supabaseClient(?:\.js)?$/.test(id)) {
            return path.resolve(rootDir, 'scripts/spdp-harness/supabase-mock.js');
          }
        }
      }
    ]
  });

  const originalFetch = globalThis.fetch;

  try {
    const core = await server.ssrLoadModule('/src/services/mindikCoreUtils.js');
    const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');

    const {
      formatJabatanPenyidikTitleCase,
      formatJabatanPenyidikUpperCase,
      classifyMindikJabatanDocument,
      extractShortLpLabel,
      extractShortDocNumber,
      buildMindikDownloadFilename
    } = core;

    const {
      buildUniversalCaseContext,
      buildMindikPayload,
      generateDocxBlob,
      resolveMindikDownloadFilenameFromContext
    } = gen;

    const lpFull37 = 'LP/B/37/XII/2026/SPKT/Polres Kolaka Timur/Polda Sulawesi Tenggara';
    const lpModelA2 = 'LP/A/2/V/2026/SPKT/Polres Koltim';
    const liFull14 = 'LI/14/IV/2026/Satreskrim';

    // =========================================================================
    // UJI 1 — HELPER formatJabatanPenyidikTitleCase, formatJabatanPenyidikUpperCase, & classifyMindikJabatanDocument
    // =========================================================================
    assert.equal(formatJabatanPenyidikTitleCase('PENYIDIK'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('penyidik'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('Penyidik'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('PENYIDIK PEMBANTU'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('penyidik pembantu'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('SELAKU PENYIDIK PEMBANTU'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('PENYELIDIK'), 'Penyelidik');
    assert.equal(formatJabatanPenyidikTitleCase('KANIT TIPIDTER'), 'Kanit Tipidter');
    assert.equal(formatJabatanPenyidikTitleCase('KANIT SPKT'), 'Kanit SPKT');
    assert.equal(formatJabatanPenyidikTitleCase(''), '');

    assert.equal(formatJabatanPenyidikUpperCase('Penyidik'), 'PENYIDIK');
    assert.equal(formatJabatanPenyidikUpperCase('Penyidik Pembantu'), 'PENYIDIK PEMBANTU');
    assert.equal(formatJabatanPenyidikUpperCase('Penyelidik'), 'PENYELIDIK');
    assert.equal(formatJabatanPenyidikUpperCase('Kanit Tipidter'), 'KANIT TIPIDTER');
    assert.equal(formatJabatanPenyidikUpperCase(''), '');

    // Klasifikasi 3 kategori mutlak
    for (const sprinCode of [
      'SPGAS_SIDIK_TAMBAHAN', 'SPGAS_SIDIK', 'SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5',
      'SPRIN_SIDIK_TAMBAHAN', 'SPRIN_SITA', 'SPRIN_SITA_UMUM', 'SPRIN_LIDIK',
      'SPGAS_LIDIK', 'SPGAS_KAP', 'SP_SIDIK', 'SP_LIDIK', 'SP_KAP', 'SP_HAN',
      'SP_SITA', 'SP_GLEDAH'
    ]) {
      const cls = classifyMindikJabatanDocument(sprinCode, '');
      assert.equal(cls.isSuratPerintahOnly, true, `${sprinCode} wajib isSuratPerintahOnly`);
      assert.equal(cls.isPureBeritaAcara, false, `${sprinCode} dilarang isPureBeritaAcara`);
      assert.equal(cls.isCombinedSprinAndBa, false, `${sprinCode} dilarang isCombinedSprinAndBa`);
    }

    for (const baCode of [
      'BA_PENYITAAN', 'SURAT_TANDA_PENERIMAAN', 'BA_CARI_SAKSI',
      'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
      'BA_PEMULIHAN_HAK', 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II', 'BAP_SAKSI'
    ]) {
      const cls = classifyMindikJabatanDocument(baCode, '');
      assert.equal(cls.isPureBeritaAcara, true, `${baCode} wajib isPureBeritaAcara`);
      assert.equal(cls.isSuratPerintahOnly, false, `${baCode} dilarang isSuratPerintahOnly`);
      assert.equal(cls.isCombinedSprinAndBa, false, `${baCode} dilarang isCombinedSprinAndBa`);
    }

    for (const combCode of [
      'SPRIN_HAN_DAN_BA', 'SPRIN_KAP_DAN_BA', 'SPRIN_LEPAS_KAP_DAN_BA',
      'SPRIN_BAWA_SAKSI_DAN_BA', 'SPRIN_BAWA_TSK_DAN_BA', 'SPRIN_BAWA_LEWAT_KAP',
      'SPRIN_BUNGKUS_SEGEL', 'SPRIN_KELUAR_HAN', 'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
      'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN'
    ]) {
      const cls = classifyMindikJabatanDocument(combCode, '');
      assert.equal(cls.isCombinedSprinAndBa, true, `${combCode} wajib isCombinedSprinAndBa`);
      assert.equal(cls.isSuratPerintahOnly, false, `${combCode} dilarang isSuratPerintahOnly`);
      assert.equal(cls.isPureBeritaAcara, false, `${combCode} dilarang isPureBeritaAcara`);
    }
    console.log('[PASS] Uji 1: Helper Title Case, Upper Case, & klasifikasi mutlak Sprin vs BA vs Gabungan');

    // =========================================================================
    // DATA PERKARA & PERSONEL SINTETIS (UJI ISOLASI + ANTI-MUTASI)
    // =========================================================================
    const sharedPersonnelPool = [
      { id: 'pers-1', nama: 'PENYIDIK PERWIRA SINTETIS', pangkat: 'IPDA', nrp: '85010001', jabatan: 'PENYIDIK', phone: '081100001111' },
      { id: 'pers-2', nama: 'PENYIDIK BINTARA SATU', pangkat: 'BRIPKA', nrp: '88020002', jabatan: 'PENYIDIK PEMBANTU', phone: '081100002222' },
      { id: 'pers-3', nama: 'PENYIDIK BINTARA DUA', pangkat: 'AIPDA', nrp: '87030003', jabatan: 'PENYIDIK PEMBANTU', phone: '081100003333' }
    ];
    const personnelSnapshotBefore = JSON.stringify(sharedPersonnelPool);

    const baseCase = {
      id: 'CASE-JAB-FN-01',
      no_lp: lpFull37,
      nomor_lp: lpFull37,
      tanggal_lp: '2026-04-10',
      tindak_pidana: 'Pencurian Sintetis',
      pasal_uu: 'Pasal 363 KUHP (Sintetis)',
      pelapor_name: 'Pelapor Sintetis',
      kasat_nama: 'KASAT RESKRIM SINTETIS',
      kasat_pangkat: 'AKP',
      kasat_nrp: '78010001',
      kasat_jabatan: 'KASAT RESKRIM',
      penyidik_1_nama: 'PENYIDIK PERWIRA SINTETIS',
      penyidik_1_pangkat: 'IPDA',
      penyidik_1_nrp: '85010001',
      penyidik_1_jabatan: 'PENYIDIK',
      penyidik_2_nama: 'PENYIDIK BINTARA SATU',
      penyidik_2_pangkat: 'BRIPKA',
      penyidik_2_nrp: '88020002',
      penyidik_2_jabatan: 'PENYIDIK PEMBANTU',
      penyidik_3_nama: 'PENYIDIK BINTARA DUA',
      penyidik_3_pangkat: 'AIPDA',
      penyidik_3_nrp: '87030003',
      penyidik_3_jabatan: 'PENYIDIK PEMBANTU',
      investigators: sharedPersonnelPool.map((p) => ({ ...p })),
      references: {}
    };
    const caseSnapshotBefore = JSON.stringify(baseCase);

    const suspectBudi = {
      id: 'suspect-v1-budi-0001',
      nama: 'BUDI SANTOSO',
      nik: '7407000000000011',
      pekerjaan: 'Wiraswasta',
      alamat: 'Desa Tirawuta',
      status: 'tersangka'
    };
    const suspectAndi = {
      id: 'suspect-v1-andi-0002',
      nama: 'ANDI PRATAMA',
      nik: '7407000000000012',
      pekerjaan: 'Karyawan',
      alamat: 'Desa Rate-Rate',
      status: 'tersangka'
    };

    // =========================================================================
    // UJI 2A — SURAT PERINTAH MURNI (SPGAS_SIDIK_TAMBAHAN, SPGAS_SIDIK, SPRIN_SIDIK, SPRIN_SITA, SPRIN_LIDIK, dll.)
    // WAJIB HURUF KAPITAL SEMUA (0 KEMUNCULAN "Penyidik" / "Penyidik Pembantu" TITLE CASE)
    // =========================================================================
    const ctxSprin = await buildUniversalCaseContext(baseCase, {}, {
      archivedDocs: [],
      personnelList: sharedPersonnelPool,
      templateCode: 'SPGAS_SIDIK_TAMBAHAN'
    });
    assert.equal(ctxSprin.PENYIDIK_1_JABATAN, 'PENYIDIK');
    assert.equal(ctxSprin.PENYIDIK_2_JABATAN, 'PENYIDIK PEMBANTU');
    assert.equal(ctxSprin.PENYIDIK_3_JABATAN, 'PENYIDIK PEMBANTU');
    assert.equal(ctxSprin.JABATAN_PENYIDIK_1, 'PENYIDIK');
    assert.equal(ctxSprin.JABATAN_PENYIDIK_2, 'PENYIDIK PEMBANTU');
    assert.equal(ctxSprin.PENYIDIK[0].jabatan, 'PENYIDIK');
    assert.equal(ctxSprin.PENYIDIK[1].jabatan, 'PENYIDIK PEMBANTU');
    assert.equal(ctxSprin.TIM_PENYIDIK[2].JABATAN, 'PENYIDIK PEMBANTU');
    assert.equal(ctxSprin.ATASAN_JABATAN, 'KASAT RESKRIM');

    for (const sprinTpl of [
      { code: 'SPGAS_SIDIK_TAMBAHAN', title: 'Surat Perintah Tugas Penyidikan Tambahan' },
      { code: 'SPGAS_SIDIK', title: 'Surat Perintah Tugas Penyidikan' },
      { code: 'SPRIN_SIDIK', title: 'Surat Perintah Penyidikan' },
      { code: 'SPRIN_SITA', title: 'Surat Perintah Penyitaan' },
      { code: 'SPRIN_SITA_UMUM', title: 'Surat Perintah Penyitaan Umum' },
      { code: 'SPRIN_LIDIK', title: 'Surat Perintah Penyelidikan' },
      { code: 'SPGAS_LIDIK', title: 'Surat Perintah Tugas Penyelidikan' },
      { code: 'SPGAS_KAP', title: 'Surat Perintah Tugas Penangkapan' },
      { code: 'SP_KAP', title: 'Surat Perintah Penangkapan' },
      { code: 'SP_HAN', title: 'Surat Perintah Penahanan' },
      { code: 'SP_GLEDAH', title: 'Surat Perintah Penggeledahan' }
    ]) {
      // Simulasikan formValues berisi Title Case (bocor dari UI/arsip) -> Sprin wajib tetap KAPITAL SEMUA
      const payload = buildMindikPayload({
        activeCase: baseCase,
        activeSuspect: suspectBudi,
        suspectsList: [suspectBudi, suspectAndi],
        archivedDocs: [],
        personnelList: sharedPersonnelPool,
        template: sprinTpl,
        formValues: {
          TANGGAL_SURAT: '2026-04-18',
          PENYIDIK_1_JABATAN: 'Penyidik',
          PENYIDIK_2_JABATAN: 'Penyidik Pembantu',
          PENYIDIK_3_JABATAN: 'Penyidik Pembantu',
          PENYIDIK_JABATAN: 'Penyidik',
          PENYIDIK_PENANGAN_JABATAN: 'Penyidik',
          ATASAN_JABATAN: 'KASAT RESKRIM'
        }
      });

      assert.equal(payload.PENYIDIK_1_JABATAN, 'PENYIDIK', `${sprinTpl.code}: PENYIDIK_1_JABATAN wajib "PENYIDIK"`);
      assert.equal(payload.penyidik_1_jabatan, 'PENYIDIK');
      assert.equal(payload.JABATAN_PENYIDIK_1, 'PENYIDIK');
      assert.equal(payload.PENYIDIK_2_JABATAN, 'PENYIDIK PEMBANTU', `${sprinTpl.code}: PENYIDIK_2_JABATAN wajib "PENYIDIK PEMBANTU"`);
      assert.equal(payload.penyidik_2_jabatan, 'PENYIDIK PEMBANTU');
      assert.equal(payload.JABATAN_PENYIDIK_2, 'PENYIDIK PEMBANTU');
      assert.equal(payload.PENYIDIK_3_JABATAN, 'PENYIDIK PEMBANTU');
      assert.equal(payload.PENYIDIK_JABATAN, 'PENYIDIK');
      assert.equal(payload.JABATAN_PENYIDIK, 'PENYIDIK');
      assert.equal(payload.PENYIDIK_PENANGAN_JABATAN, 'PENYIDIK');
      assert.equal(payload.ATASAN_JABATAN, 'KASAT RESKRIM');

      for (const arrKey of ['PENYIDIK', 'TIM_PENYIDIK', 'PERSONEL', 'ANGGOTA']) {
        assert.ok(Array.isArray(payload[arrKey]) && payload[arrKey].length >= 3, `${sprinTpl.code}: ${arrKey} harus array >= 3`);
        assert.equal(payload[arrKey][0].jabatan, 'PENYIDIK', `${sprinTpl.code}: ${arrKey}[0].jabatan wajib KAPITAL`);
        assert.equal(payload[arrKey][0].JABATAN, 'PENYIDIK');
        assert.equal(payload[arrKey][1].jabatan, 'PENYIDIK PEMBANTU', `${sprinTpl.code}: ${arrKey}[1].jabatan wajib KAPITAL`);
        assert.equal(payload[arrKey][1].JABATAN, 'PENYIDIK PEMBANTU');
        assert.equal(payload[arrKey][2].jabatan, 'PENYIDIK PEMBANTU');
        assert.notEqual(payload[arrKey][0].jabatan, 'Penyidik');
        assert.notEqual(payload[arrKey][1].jabatan, 'Penyidik Pembantu');
      }
    }

    // Verifikasi PENYELIDIK pada Surat Perintah Penyelidikan
    const payloadLidik = buildMindikPayload({
      activeCase: {
        ...baseCase,
        penyidik_1_jabatan: 'Penyelidik',
        penyidik_2_jabatan: 'Penyelidik'
      },
      archivedDocs: [],
      template: { code: 'SPRIN_LIDIK', title: 'Surat Perintah Penyelidikan' },
      formValues: {
        TANGGAL_SURAT: '2026-04-18',
        PENYIDIK_1_JABATAN: 'Penyelidik',
        PENYIDIK_2_JABATAN: 'Penyelidik'
      }
    });
    assert.equal(payloadLidik.PENYIDIK_1_JABATAN, 'PENYELIDIK');
    assert.equal(payloadLidik.PENYIDIK_2_JABATAN, 'PENYELIDIK');
    assert.equal(payloadLidik.PENYIDIK[0].jabatan, 'PENYELIDIK');
    console.log('[PASS] Uji 2A: Surat Perintah murni (SPGAS_SIDIK_TAMBAHAN, SPGAS_SIDIK, SPRIN_SIDIK, SPRIN_SITA, SPRIN_LIDIK, dll.) wajib KAPITAL SEMUA');

    // =========================================================================
    // UJI 2B — BERITA ACARA MURNI (BA_PENYITAAN, BA HAK S-38.3, BA_CARI_SAKSI, SURAT_TANDA_PENERIMAAN)
    // WAJIB TITLE CASE ("Penyidik" / "Penyidik Pembantu")
    // =========================================================================
    const ctxBa = await buildUniversalCaseContext(baseCase, {}, {
      archivedDocs: [],
      personnelList: sharedPersonnelPool,
      templateCode: 'BA_PENYITAAN'
    });
    assert.equal(ctxBa.PENYIDIK_1_JABATAN, 'Penyidik');
    assert.equal(ctxBa.PENYIDIK_2_JABATAN, 'Penyidik Pembantu');
    assert.equal(ctxBa.PENYIDIK_3_JABATAN, 'Penyidik Pembantu');
    assert.equal(ctxBa.PENYIDIK_JABATAN, 'Penyidik');
    assert.equal(ctxBa.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
    assert.equal(ctxBa.ATASAN_JABATAN, 'KASAT RESKRIM', 'ATASAN_JABATAN tidak boleh diubah kapitalisasinya');
    assert.equal(ctxBa.PENYIDIK_1_NAMA, 'PENYIDIK PERWIRA SINTETIS', 'NAMA tetap kapital');
    assert.equal(ctxBa.PENYIDIK_1_PANGKAT, 'IPDA', 'PANGKAT tetap kapital');
    assert.equal(ctxBa.PENYIDIK_2_PANGKAT, 'BRIPKA', 'PANGKAT tetap kapital');

    for (const baTpl of [
      { code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)' },
      { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)' },
      { code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', title: 'BA Pemberitahuan dan Pembacaan Hak Tersangka' },
      { code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', title: 'BA Pemberitahuan dan Pembacaan Hak Saksi' },
      { code: 'BA_CARI_SAKSI', title: 'Berita Acara Pencarian Saksi' },
      { code: 'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II', title: 'BA Penyerahan Tersangka dan Barang Bukti Tahap II' }
    ]) {
      const payload = buildMindikPayload({
        activeCase: baseCase,
        activeSuspect: suspectBudi,
        suspectsList: [suspectBudi, suspectAndi],
        archivedDocs: [],
        personnelList: sharedPersonnelPool,
        template: baTpl,
        formValues: {
          TANGGAL_SURAT: '2026-04-18',
          PENYIDIK_1_JABATAN: 'PENYIDIK',
          PENYIDIK_2_JABATAN: 'PENYIDIK PEMBANTU',
          PENYIDIK_3_JABATAN: 'PENYIDIK PEMBANTU',
          PENYIDIK_PENANGAN_JABATAN: 'PENYIDIK',
          ATASAN_JABATAN: 'KASAT RESKRIM',
          NAMA_PIHAK_SITA: 'RISKA'
        }
      });

      assert.equal(payload.PENYIDIK_1_JABATAN, 'Penyidik', `${baTpl.code}: PENYIDIK_1_JABATAN harus "Penyidik"`);
      assert.equal(payload.penyidik_1_jabatan, 'Penyidik');
      assert.equal(payload.PENYIDIK_2_JABATAN, 'Penyidik Pembantu', `${baTpl.code}: PENYIDIK_2_JABATAN harus "Penyidik Pembantu"`);
      assert.equal(payload.penyidik_2_jabatan, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK_3_JABATAN, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
      assert.equal(payload.PENYIDIK_JABATAN, 'Penyidik');
      assert.equal(payload.JABATAN_PENYIDIK, 'Penyidik');
      assert.equal(payload.PENYIDIK_BA_JABATAN, 'Penyidik');
      assert.equal(payload.PENANDATANGAN_BA_JABATAN, 'Penyidik');
      assert.equal(payload.ATASAN_JABATAN, 'KASAT RESKRIM', `${baTpl.code}: ATASAN_JABATAN wajib tetap "KASAT RESKRIM"`);
      assert.equal(payload.PENYIDIK_1_NAMA, 'PENYIDIK PERWIRA SINTETIS');
      assert.equal(payload.PENYIDIK_1_PANGKAT, 'IPDA');
      assert.equal(payload.PENYIDIK_2_PANGKAT, 'BRIPKA');

      assert.ok(Array.isArray(payload.PENYIDIK) && payload.PENYIDIK.length >= 3);
      assert.equal(payload.PENYIDIK[0].jabatan, 'Penyidik');
      assert.equal(payload.PENYIDIK[0].JABATAN, 'Penyidik');
      assert.equal(payload.PENYIDIK[1].jabatan, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK[1].JABATAN, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK[2].jabatan, 'Penyidik Pembantu');
    }
    console.log('[PASS] Uji 2B: Berita Acara murni (BA_PENYITAAN, STP, BA Hak S-38.3, BA Tahap II, BA Cari Saksi) tetap Title Case');

    // =========================================================================
    // UJI 2C — DOKUMEN GABUNGAN SPRIN + BA (SPRIN_*_DAN_BA, SPRIN_KELUAR_HAN, SPRIN_BUNGKUS_SEGEL)
    // PERSONEL SPRIN (DIPERINTAHKAN) WAJIB KAPITAL SEMUA, TAG KHUSUS BA WAJIB TITLE CASE
    // =========================================================================
    const ctxCombined = await buildUniversalCaseContext(baseCase, {}, {
      archivedDocs: [],
      personnelList: sharedPersonnelPool,
      templateCode: 'SPRIN_HAN_DAN_BA'
    });
    assert.equal(ctxCombined.PENYIDIK_1_JABATAN, 'PENYIDIK');
    assert.equal(ctxCombined.PENYIDIK_2_JABATAN, 'PENYIDIK PEMBANTU');
    assert.equal(ctxCombined.PENYIDIK[0].jabatan, 'PENYIDIK');
    assert.equal(ctxCombined.PENYIDIK[1].jabatan, 'PENYIDIK PEMBANTU');
    assert.equal(ctxCombined.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
    assert.equal(ctxCombined.PENYIDIK_JABATAN, 'Penyidik');
    assert.equal(ctxCombined.PENYIDIK_BA_JABATAN, 'Penyidik');

    for (const combTpl of [
      { code: 'SPRIN_HAN_DAN_BA', title: 'Sprin & BA Penahanan' },
      { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin & BA Penangkapan' },
      { code: 'SPRIN_BAWA_SAKSI_DAN_BA', title: 'Sprin & BA Membawa Saksi' },
      { code: 'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN', title: 'Sprin & BA Penggeledahan Badan/Pakaian' },
      { code: 'SPRIN_KELUAR_HAN', title: 'Sprin & BA Pengeluaran Tahanan' }
    ]) {
      const payload = buildMindikPayload({
        activeCase: baseCase,
        activeSuspect: suspectBudi,
        suspectsList: [suspectBudi, suspectAndi],
        archivedDocs: [],
        personnelList: sharedPersonnelPool,
        template: combTpl,
        formValues: {
          TANGGAL_SURAT: '2026-04-18',
          PENYIDIK_1_JABATAN: 'Penyidik',
          PENYIDIK_2_JABATAN: 'Penyidik Pembantu',
          PENYIDIK_3_JABATAN: 'Penyidik Pembantu',
          PENYIDIK_PENANGAN_JABATAN: 'PENYIDIK',
          ATASAN_JABATAN: 'KASAT RESKRIM'
        }
      });

      // Bagian Surat Perintah (DIPERINTAHKAN) -> KAPITAL SEMUA
      assert.equal(payload.PENYIDIK_1_JABATAN, 'PENYIDIK', `${combTpl.code}: PENYIDIK_1_JABATAN (Sprin) wajib KAPITAL`);
      assert.equal(payload.PENYIDIK_2_JABATAN, 'PENYIDIK PEMBANTU', `${combTpl.code}: PENYIDIK_2_JABATAN (Sprin) wajib KAPITAL`);
      assert.equal(payload.PENYIDIK_3_JABATAN, 'PENYIDIK PEMBANTU');
      assert.equal(payload.PENYIDIK[0].jabatan, 'PENYIDIK', `${combTpl.code}: PENYIDIK[0].jabatan wajib KAPITAL`);
      assert.equal(payload.PENYIDIK[0].JABATAN, 'PENYIDIK');
      assert.equal(payload.PENYIDIK[1].jabatan, 'PENYIDIK PEMBANTU', `${combTpl.code}: PENYIDIK[1].jabatan wajib KAPITAL`);
      assert.equal(payload.PENYIDIK[1].JABATAN, 'PENYIDIK PEMBANTU');
      assert.equal(payload.TIM_PENYIDIK[2].jabatan, 'PENYIDIK PEMBANTU');

      // Bagian BA (Penandatangan / Narasi BA) -> Title Case
      assert.equal(payload.PENANDATANGAN_BA_JABATAN, 'Penyidik', `${combTpl.code}: PENANDATANGAN_BA_JABATAN wajib Title Case`);
      assert.equal(payload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik', `${combTpl.code}: PENYIDIK_PENANGAN_JABATAN wajib Title Case`);
      assert.equal(payload.PENYIDIK_BA_JABATAN, 'Penyidik', `${combTpl.code}: PENYIDIK_BA_JABATAN wajib Title Case`);
      assert.equal(payload.PENYIDIK_JABATAN, 'Penyidik', `${combTpl.code}: PENYIDIK_JABATAN wajib Title Case`);
      assert.equal(payload.ATASAN_JABATAN, 'KASAT RESKRIM');
    }
    console.log('[PASS] Uji 2C: Dokumen gabungan SPRIN_*_DAN_BA (array personel Sprin KAPITAL SEMUA, tag BA Title Case)');

    // =========================================================================
    // UJI 2D — END-TO-END generateDocxBlob (UNZIP & PERIKSA XML RENDERED: SPGAS_SIDIK_TAMBAHAN, BA_PENYITAAN, SPRIN_HAN_DAN_BA)
    // =========================================================================
    const syntheticDocsByUrl = {
      'http://synthetic.local/SPGAS_SIDIK_TAMBAHAN.docx': buildSyntheticDocxArrayBuffer([
        'SURAT PERINTAH TUGAS PENYIDIKAN TAMBAHAN',
        'DIPERINTAHKAN',
        'Kepada:',
        '1. {PENYIDIK_1_NAMA} | {PENYIDIK_1_PANGKAT} / {PENYIDIK_1_NRP} | Jabatan: {PENYIDIK_1_JABATAN}',
        '2. {PENYIDIK_2_NAMA} | {PENYIDIK_2_PANGKAT} / {PENYIDIK_2_NRP} | Jabatan: {PENYIDIK_2_JABATAN}',
        '3. {PENYIDIK_3_NAMA} | {PENYIDIK_3_PANGKAT} / {PENYIDIK_3_NRP} | Jabatan: {PENYIDIK_3_JABATAN}',
        'LOOP TIM:',
        '{#PENYIDIK}',
        '{no}. {nama} - {pangkat} - {jabatan}',
        '{/PENYIDIK}'
      ]),
      'http://synthetic.local/SPRIN_HAN_DAN_BA.docx': buildSyntheticDocxArrayBuffer([
        'SURAT PERINTAH PENAHANAN',
        'DIPERINTAHKAN',
        'Kepada:',
        '1. {PENYIDIK_1_NAMA} | {PENYIDIK_1_JABATAN}',
        '2. {PENYIDIK_2_NAMA} | {PENYIDIK_2_JABATAN}',
        '{#TIM_PENYIDIK}',
        'TIM {no}: {nama} ({JABATAN})',
        '{/TIM_PENYIDIK}',
        '--- BATAS BERITA ACARA PENAHANAN ---',
        'Yang Membuat Berita Acara Selaku: {PENANDATANGAN_BA_JABATAN}',
        'Penyidik Penangan: {PENYIDIK_PENANGAN_JABATAN}'
      ])
    };

    globalThis.fetch = async (url, opts) => {
      const key = String(url || '');
      if (syntheticDocsByUrl[key]) {
        const ab = syntheticDocsByUrl[key];
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => ab.slice(0)
        };
      }
      return originalFetch(url, opts);
    };

    // 1. End-to-end SPGAS_SIDIK_TAMBAHAN -> 0 kemunculan Title Case "Penyidik" / "Penyidik Pembantu"
    const spgasBlobRes = await generateDocxBlob({
      template: {
        code: 'SPGAS_SIDIK_TAMBAHAN',
        title: 'Surat Perintah Tugas Penyidikan Tambahan',
        file_path: 'http://synthetic.local/SPGAS_SIDIK_TAMBAHAN.docx'
      },
      activeCase: baseCase,
      personnelList: sharedPersonnelPool,
      docDate: '2026-04-18',
      formValues: {
        TANGGAL_SURAT: '2026-04-18',
        NOMOR_SURAT: 'SP.Gas.Sidik/51/IV/RES.1.8/2026/Satreskrim',
        PENYIDIK_1_JABATAN: 'Penyidik',
        PENYIDIK_2_JABATAN: 'Penyidik Pembantu',
        PENYIDIK_3_JABATAN: 'Penyidik Pembantu'
      }
    });
    assert.equal(spgasBlobRes.hasPhysicalFile, true);
    assert.equal(spgasBlobRes.dataMap.PENYIDIK_1_JABATAN, 'PENYIDIK');
    assert.equal(spgasBlobRes.dataMap.PENYIDIK_2_JABATAN, 'PENYIDIK PEMBANTU');
    assert.equal(spgasBlobRes.dataMap.PENYIDIK[0].jabatan, 'PENYIDIK');
    assert.equal(spgasBlobRes.dataMap.PENYIDIK[1].jabatan, 'PENYIDIK PEMBANTU');
    const spgasRenderedText = await extractDocxPlainTextFromBlob(spgasBlobRes.blob);
    assert.ok(spgasRenderedText.includes('Jabatan: PENYIDIK'), 'SPGAS_SIDIK_TAMBAHAN wajib merender PENYIDIK kapital');
    assert.ok(spgasRenderedText.includes('Jabatan: PENYIDIK PEMBANTU'), 'SPGAS_SIDIK_TAMBAHAN wajib merender PENYIDIK PEMBANTU kapital');
    assert.ok(!/\bPenyidik\b/.test(spgasRenderedText), `SPGAS_SIDIK_TAMBAHAN dilarang mengandung Title Case "Penyidik": ${spgasRenderedText}`);
    assert.ok(!/Penyidik Pembantu/.test(spgasRenderedText), `SPGAS_SIDIK_TAMBAHAN dilarang mengandung Title Case "Penyidik Pembantu": ${spgasRenderedText}`);

    // 2. End-to-end BA_PENYITAAN -> Title Case + nama file standar
    const baBlobRes = await generateDocxBlob({
      template: {
        code: 'BA_PENYITAAN',
        title: 'Berita Acara Penyitaan (S-17.2)',
        file_path: 'templates/BA_PENYITAAN.docx'
      },
      activeCase: baseCase,
      personnelList: sharedPersonnelPool,
      docDate: '2026-04-18',
      formValues: {
        TANGGAL_SITA_ISO: '2026-04-18',
        TANGGAL_SURAT: '2026-04-18',
        NAMA_PIHAK_SITA: 'RISKA',
        PENYIDIK_1_JABATAN: 'PENYIDIK',
        PENYIDIK_2_JABATAN: 'PENYIDIK PEMBANTU',
        BARANG_BUKTI_SITA: ['1 (satu) unit ponsel sintetis']
      }
    });
    assert.equal(baBlobRes.hasPhysicalFile, true);
    assert.equal(baBlobRes.dataMap.PENYIDIK_1_JABATAN, 'Penyidik');
    assert.equal(baBlobRes.dataMap.PENYIDIK_2_JABATAN, 'Penyidik Pembantu');
    assert.equal(baBlobRes.dataMap.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
    assert.equal(baBlobRes.filename, 'BA SITA RISKA 18 APR LP 37.docx');

    // 3. End-to-end SPRIN_HAN_DAN_BA -> Blok Sprin KAPITAL SEMUA, blok BA Title Case
    const combBlobRes = await generateDocxBlob({
      template: {
        code: 'SPRIN_HAN_DAN_BA',
        title: 'Sprin & BA Penahanan',
        file_path: 'http://synthetic.local/SPRIN_HAN_DAN_BA.docx'
      },
      activeCase: baseCase,
      activeSuspect: suspectBudi,
      suspectsList: [suspectBudi, suspectAndi],
      personnelList: sharedPersonnelPool,
      docDate: '2026-04-18',
      formValues: {
        TANGGAL_SURAT: '2026-04-18',
        PENYIDIK_1_JABATAN: 'Penyidik',
        PENYIDIK_2_JABATAN: 'Penyidik Pembantu',
        PENYIDIK_PENANGAN_JABATAN: 'PENYIDIK'
      }
    });
    assert.equal(combBlobRes.hasPhysicalFile, true);
    const combRenderedText = await extractDocxPlainTextFromBlob(combBlobRes.blob);
    const [sprinPart, baPart] = combRenderedText.split('--- BATAS BERITA ACARA PENAHANAN ---');
    assert.ok(sprinPart.includes('| PENYIDIK'), 'Blok Sprin wajib berisi PENYIDIK kapital');
    assert.ok(sprinPart.includes('| PENYIDIK PEMBANTU'), 'Blok Sprin wajib berisi PENYIDIK PEMBANTU kapital');
    assert.ok(sprinPart.includes('(PENYIDIK PEMBANTU)'), 'Loop TIM_PENYIDIK pada Sprin wajib KAPITAL');
    assert.ok(!/\bPenyidik\b/.test(sprinPart), `Blok Sprin gabungan dilarang berisi Title Case "Penyidik": ${sprinPart}`);
    assert.ok(baPart.includes('Selaku: Penyidik'), 'Blok BA pada dokumen gabungan wajib Title Case "Penyidik"');
    assert.ok(baPart.includes('Penyidik Penangan: Penyidik'), 'PENYIDIK_PENANGAN_JABATAN pada blok BA wajib Title Case');
    assert.equal(combBlobRes.filename, 'SP HAN TSK BUDI SANTOSO LP 37.docx');

    // 4. Verifikasi anti-mutasi data master personel & activeCase
    assert.equal(JSON.stringify(sharedPersonnelPool), personnelSnapshotBefore, 'sharedPersonnelPool dilarang termutasi');
    assert.equal(JSON.stringify(baseCase), caseSnapshotBefore, 'baseCase dilarang termutasi');
    console.log('[PASS] Uji 2D: End-to-end generateDocxBlob (.docx XML) SPGAS_SIDIK_TAMBAHAN + BA_PENYITAAN + SPRIN_HAN_DAN_BA + anti-mutasi lulus');

    // =========================================================================
    // UJI 3 — EKSTRAKSI LP SINGKAT & NOMOR SURAT SINGKAT
    // =========================================================================
    assert.equal(extractShortLpLabel(lpFull37), 'LP 37');
    assert.equal(extractShortLpLabel(lpModelA2), 'LP 2');
    assert.equal(extractShortLpLabel(liFull14), 'LI 14');
    assert.equal(extractShortLpLabel('LP/B/07/V/2026/SPKT'), 'LP 7');

    assert.equal(extractShortDocNumber('SP.Sidik/50/XII/RES.1.8/2026/Satreskrim'), '50');
    assert.equal(extractShortDocNumber('B/11.a/IV/RES.1.11./2026/Satreskrim'), '11.a');
    assert.equal(extractShortDocNumber('B/11a/IV/RES.1.11./2026/Satreskrim'), '11a');
    assert.equal(extractShortDocNumber('B/SP2HP/15/V/RES.1.24./2026/Satreskrim'), '15');
    assert.equal(extractShortDocNumber('SP.Sidik/..../V/RES.1.24./2026/Satreskrim'), '');
    console.log('[PASS] Uji 3: extractShortLpLabel & extractShortDocNumber');

    // =========================================================================
    // UJI 4 — STANDAR NAMA FILE UNDUHAN .DOCX (OBJEK ORANG & UMUM)
    // =========================================================================
    const exactCases = [
      // Objek orang — contoh wajib persis
      [
        { templateCode: 'SPRIN_HAN_DAN_BA', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SP HAN TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_KAP_DAN_BA', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SP KAP TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'TAP_TSK', targetSubjectName: 'ANDI PRATAMA', nomorLp: lpFull37 },
        'SP TAP TSK ANDI PRATAMA LP 37.docx'
      ],
      [
        { templateCode: 'PEMBERITAHUAN_TAP_TSK', targetSubjectName: 'ANDI PRATAMA', nomorLp: lpFull37 },
        'PEMBERITAHUAN TAP TSK ANDI PRATAMA LP 37.docx'
      ],
      [
        { templateCode: 'PEMBERITAHUAN_TAP_TSK_JPU', targetSubjectName: 'ANDI PRATAMA', nomorLp: lpFull37 },
        'PEMBERITAHUAN TAP TSK JPU ANDI PRATAMA LP 37.docx'
      ],
      [
        { templateCode: 'SPDP_TSK', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SPDP TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'SPDP_TSK', targetSubjectName: 'BUDI SANTOSO DKK', nomorLp: lpFull37 },
        'SPDP TSK BUDI SANTOSO DKK LP 37.docx'
      ],
      [
        { templateCode: 'SPGL_SAKSI_1', targetSubjectName: 'SITI AMINAH', nomorLp: lpFull37 },
        'SPGL 1 SAKSI SITI AMINAH LP 37.docx'
      ],
      [
        { templateCode: 'SPGL_SAKSI_2', targetSubjectName: 'SITI AMINAH', nomorLp: lpFull37 },
        'SPGL 2 SAKSI SITI AMINAH LP 37.docx'
      ],
      [
        { templateCode: 'SPGL_TSK_1', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SPGL 1 TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'SPGL_TSK_2', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SPGL 2 TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_BAWA_SAKSI_DAN_BA', targetSubjectName: 'SITI AMINAH', nomorLp: lpFull37 },
        'SP BAWA SAKSI SITI AMINAH LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_BAWA_TSK_DAN_BA', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SP BAWA TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'BA HAK TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', targetSubjectName: 'SITI AMINAH', nomorLp: lpFull37 },
        'BA HAK SAKSI SITI AMINAH LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN', targetSubjectName: 'RISKA', nomorLp: lpFull37 },
        'BA HAK PEREMPUAN RISKA LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA', targetSubjectName: 'RAHMAN', nomorLp: lpFull37 },
        'BA HAK LANSIA RAHMAN LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS', targetSubjectName: 'DONI', nomorLp: lpFull37 },
        'BA HAK DISABILITAS DONI LP 37.docx'
      ],
      [
        { templateCode: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN', targetSubjectName: 'HENDRA', nomorLp: lpFull37 },
        'BA HAK KORBAN HENDRA LP 37.docx'
      ],
      [
        { templateCode: 'BA_PENYITAAN', targetSubjectName: 'RISKA', extraDateLabel: '2026-04-18', nomorLp: lpFull37 },
        'BA SITA RISKA 18 APR LP 37.docx'
      ],
      [
        { templateCode: 'BA_PENYITAAN', targetSubjectName: 'RISKA', nomorLp: lpFull37 },
        'BA SITA RISKA LP 37.docx'
      ],
      [
        { templateCode: 'SURAT_TANDA_PENERIMAAN', targetSubjectName: 'RISKA', nomorLp: lpFull37 },
        'STP RISKA LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_PANJANG_HAN_40_KN_DAN_BA', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SP PANJANG HAN PU TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_KELUAR_HAN', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'SP KELUAR HAN TSK BUDI SANTOSO LP 37.docx'
      ],
      [
        { templateCode: 'DAFTAR_PENCARIAN_ORANG_DPO', targetSubjectName: 'BUDI SANTOSO', nomorLp: lpFull37 },
        'DPO TSK BUDI SANTOSO LP 37.docx'
      ],

      // Mindik umum — contoh wajib persis
      [
        { templateCode: 'SPRIN_SIDIK', nomorSurat: 'SP.Sidik/50/XII/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP SIDIK NOMOR 50 LP 37.docx'
      ],
      [
        { templateCode: 'SPGAS_SIDIK', nomorSurat: 'SP.Gas.Sidik/50/XII/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP GAS SIDIK NOMOR 50 LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_LIDIK', nomorSurat: 'SP.Lidik/12/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP LIDIK NOMOR 12 LP 37.docx'
      ],
      [
        { templateCode: 'SPGAS_LIDIK', nomorSurat: 'SP.Gas.Lidik/12/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP GAS LIDIK NOMOR 12 LP 37.docx'
      ],
      [
        { templateCode: 'SPRIN_SITA_UMUM', nomorSurat: 'SP.Sita/11/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP SITA NOMOR 11 LP 37.docx'
      ],
      [
        { templateCode: 'PERMOHONAN_PERSETUJUAN_SITA', nomorSurat: 'B/11a/IV/RES.1.11./2026/Satreskrim', nomorLp: lpFull37 },
        'MOHON SETUJU SITA KPN NOMOR 11a LP 37.docx'
      ],
      [
        { templateCode: 'SP2HP_PENYIDIKAN', nomorSurat: 'B/SP2HP/15/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'SP2HP SIDIK NOMOR 15 LP 37.docx'
      ],
      [
        { templateCode: 'SP2HP_PENYELIDIKAN', nomorSurat: 'B/SP2HP/15/IV/RES.1.8/2026/Satreskrim', nomorLp: liFull14 },
        'SP2HP LIDIK NOMOR 15 LI 14.docx'
      ],
      [
        { templateCode: 'PENGANTAR_BP_TAHAP1', nomorSurat: 'B/20/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'PENGANTAR TAHAP 1 NOMOR 20 LP 37.docx'
      ],
      [
        { templateCode: 'PENGANTAR_TAHAP2', nomorSurat: 'B/21/IV/RES.1.8/2026/Satreskrim', nomorLp: lpFull37 },
        'PENGANTAR TAHAP 2 NOMOR 21 LP 37.docx'
      ],
      [
        { templateCode: 'SAMPUL_BERKAS_PERKARA', nomorSurat: '', nomorLp: lpFull37 },
        'SAMPUL BERKAS PERKARA LP 37.docx'
      ]
    ];

    for (const [input, expected] of exactCases) {
      const actual = buildMindikDownloadFilename(input);
      assert.equal(actual, expected, `Filename mismatch untuk ${input.templateCode}`);
      assert.ok(!/[\\/:*?"<>|]/.test(actual), `Karakter ilegal Windows pada ${actual}`);
      assert.ok(!actual.includes('_'), `Tidak boleh memakai underscore panjang pada ${actual}`);
    }

    // 2 tersangka berbeda pada LP 37 -> 2 nama file berbeda (anti bentrok "(1)")
    const fnBudi = resolveMindikDownloadFilenameFromContext({
      template: { code: 'SPRIN_HAN_DAN_BA', title: 'Sprin & BA Penahanan' },
      activeCase: baseCase,
      activeSuspect: suspectBudi,
      suspectsList: [suspectBudi, suspectAndi]
    });
    const fnAndi = resolveMindikDownloadFilenameFromContext({
      template: { code: 'SPRIN_HAN_DAN_BA', title: 'Sprin & BA Penahanan' },
      activeCase: baseCase,
      activeSuspect: suspectAndi,
      suspectsList: [suspectBudi, suspectAndi]
    });
    assert.equal(fnBudi, 'SP HAN TSK BUDI SANTOSO LP 37.docx');
    assert.equal(fnAndi, 'SP HAN TSK ANDI PRATAMA LP 37.docx');
    assert.notEqual(fnBudi, fnAndi);

    // 2 BA Penyitaan dari pihak sama pada tanggal berbeda -> anti bentrok
    const fnSita1 = buildMindikDownloadFilename({
      templateCode: 'BA_PENYITAAN',
      targetSubjectName: 'RISKA',
      extraDateLabel: '2026-04-18',
      nomorLp: lpFull37
    });
    const fnSita2 = buildMindikDownloadFilename({
      templateCode: 'BA_PENYITAAN',
      targetSubjectName: 'RISKA',
      extraDateLabel: '2026-04-20',
      nomorLp: lpFull37
    });
    assert.notEqual(fnSita1, fnSita2);

    // SPDP_TSK multi-tersangka otomatis memakai DKK
    const fnSpdpMulti = resolveMindikDownloadFilenameFromContext({
      template: { code: 'SPDP_TSK', title: 'SPDP Tersangka' },
      activeCase: baseCase,
      suspectsList: [suspectBudi, suspectAndi],
      dataMap: {
        NOMOR_LP: lpFull37,
        IS_MULTI_TSK: true,
        TERSANGKA: [{ NAMA_TERSANGKA: 'BUDI SANTOSO' }, { NAMA_TERSANGKA: 'ANDI PRATAMA' }]
      }
    });
    assert.equal(fnSpdpMulti, 'SPDP TSK BUDI SANTOSO DKK LP 37.docx');

    // Sanitasi karakter ilegal Windows + pemotongan nama panjang (<= 35 karakter)
    const fnSanitized = buildMindikDownloadFilename({
      templateCode: 'TAP_TSK',
      targetSubjectName: 'MUHAMMAD: ABDUL/RAHMAN*SAPUTRA?PRATAMA<NUGROHO>WIJAYA',
      nomorLp: lpFull37
    });
    assert.ok(!/[\\/:*?"<>|]/.test(fnSanitized), 'Karakter ilegal Windows wajib dibersihkan');
    assert.ok(fnSanitized.startsWith('SP TAP TSK ') && fnSanitized.endsWith(' LP 37.docx'));
    assert.ok(fnSanitized.length <= 65, `Nama file terlalu panjang: ${fnSanitized}`);

    console.log(`[PASS] Uji 4: ${exactCases.length} pola penamaan file, anti-bentrok multi-tersangka & multi-BA, DKK, dan sanitasi Windows lulus`);
    console.log('\nSEMUA UJI ISOLASI JABATAN SURAT PERINTAH VS BA & PENAMAAN FILE UNDUHAN LULUS (7/7 SKENARIO, 0 ERROR).');
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
}

run().catch((err) => {
  console.error('[FAIL] test-ba-jabatan-and-filename:', err);
  process.exit(1);
});
