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

  try {
    const core = await server.ssrLoadModule('/src/services/mindikCoreUtils.js');
    const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');

    const {
      formatJabatanPenyidikTitleCase,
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
    // UJI 1 — HELPER formatJabatanPenyidikTitleCase
    // =========================================================================
    assert.equal(formatJabatanPenyidikTitleCase('PENYIDIK'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('penyidik'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('Penyidik'), 'Penyidik');
    assert.equal(formatJabatanPenyidikTitleCase('PENYIDIK PEMBANTU'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('penyidik pembantu'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('SELAKU PENYIDIK PEMBANTU'), 'Penyidik Pembantu');
    assert.equal(formatJabatanPenyidikTitleCase('KANIT TIPIDTER'), 'Kanit Tipidter');
    assert.equal(formatJabatanPenyidikTitleCase('KANIT SPKT'), 'Kanit SPKT');
    assert.equal(formatJabatanPenyidikTitleCase(''), '');
    console.log('[PASS] Uji 1: formatJabatanPenyidikTitleCase (Penyidik, Penyidik Pembantu, & Title Case umum)');

    // =========================================================================
    // UJI 2 — NORMALISASI JABATAN PENYIDIK PADA PAYLOAD BA (SPRIN_HAN_DAN_BA, SPRIN_KAP_DAN_BA, BA_PENYITAAN)
    // =========================================================================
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
      references: {}
    };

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

    const ctx = await buildUniversalCaseContext(baseCase, {}, { archivedDocs: [], templateCode: 'SPRIN_HAN_DAN_BA' });
    assert.equal(ctx.PENYIDIK_1_JABATAN, 'Penyidik');
    assert.equal(ctx.PENYIDIK_2_JABATAN, 'Penyidik Pembantu');
    assert.equal(ctx.PENYIDIK_3_JABATAN, 'Penyidik Pembantu');
    assert.equal(ctx.PENYIDIK_JABATAN, 'Penyidik');
    assert.equal(ctx.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
    assert.equal(ctx.ATASAN_JABATAN, 'KASAT RESKRIM', 'ATASAN_JABATAN tidak boleh diubah kapitalisasinya');
    assert.equal(ctx.PENYIDIK_1_NAMA, 'PENYIDIK PERWIRA SINTETIS', 'NAMA tetap kapital');
    assert.equal(ctx.PENYIDIK_1_PANGKAT, 'IPDA', 'PANGKAT tetap kapital');
    assert.equal(ctx.PENYIDIK_2_PANGKAT, 'BRIPKA', 'PANGKAT tetap kapital');

    for (const tpl of [
      { code: 'SPRIN_HAN_DAN_BA', title: 'Sprin & BA Penahanan' },
      { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin & BA Penangkapan' },
      { code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)' }
    ]) {
      const payload = buildMindikPayload({
        activeCase: baseCase,
        activeSuspect: suspectBudi,
        suspectsList: [suspectBudi, suspectAndi],
        archivedDocs: [],
        template: tpl,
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

      assert.equal(payload.PENYIDIK_1_JABATAN, 'Penyidik', `${tpl.code}: PENYIDIK_1_JABATAN harus "Penyidik"`);
      assert.equal(payload.penyidik_1_jabatan, 'Penyidik');
      assert.equal(payload.PENYIDIK_2_JABATAN, 'Penyidik Pembantu', `${tpl.code}: PENYIDIK_2_JABATAN harus "Penyidik Pembantu"`);
      assert.equal(payload.penyidik_2_jabatan, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK_3_JABATAN, 'Penyidik Pembantu');
      assert.equal(payload.PENYIDIK_PENANGAN_JABATAN, 'Penyidik');
      assert.equal(payload.PENYIDIK_JABATAN, 'Penyidik');
      assert.equal(payload.JABATAN_PENYIDIK, 'Penyidik');
      assert.equal(payload.PENYIDIK_BA_JABATAN, 'Penyidik');
      assert.equal(payload.PENANDATANGAN_BA_JABATAN, 'Penyidik');
      assert.equal(payload.ATASAN_JABATAN, 'KASAT RESKRIM', `${tpl.code}: ATASAN_JABATAN wajib tetap "KASAT RESKRIM"`);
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

    // Verifikasi end-to-end melalui generateDocxBlob untuk BA_PENYITAAN
    const baBlobRes = await generateDocxBlob({
      template: {
        code: 'BA_PENYITAAN',
        title: 'Berita Acara Penyitaan (S-17.2)',
        file_path: 'templates/BA_PENYITAAN.docx'
      },
      activeCase: baseCase,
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
    assert.equal(baBlobRes.filename, 'BA SITA RISKA 18 APR LP 37.docx');
    console.log('[PASS] Uji 2: Payload & generateDocxBlob BA (SPRIN_HAN_DAN_BA, SPRIN_KAP_DAN_BA, BA_PENYITAAN) jabatan Title Case + NAMA/PANGKAT/ATASAN utuh');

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
    console.log('\nSEMUA UJI NORMALISASI JABATAN BA & PENAMAAN FILE UNDUHAN LULUS (4/4 SKENARIO, 0 ERROR).');
  } finally {
    await server.close();
  }
}

run().catch((err) => {
  console.error('[FAIL] test-ba-jabatan-and-filename:', err);
  process.exit(1);
});
