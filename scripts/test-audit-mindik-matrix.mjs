import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { createServer } from 'vite';

const PROJECT_ROOT = process.cwd();
const MASTER_ROOT = 'D:\\Format tamplate mindik input website';
const inventory = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'audit-mindik-tag-inventory.json'), 'utf8')
);
const testMetadata = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'spdp-korwas-metadata-uji.json'), 'utf8')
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

function extractXmlText(zip) {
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

function renderLocalMasterDocx(kode, dataMap, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml) {
  const rec = inventory.find((r) => r.kode === kode);
  if (!rec) throw new Error(`Kode ${kode} tidak ada di inventaris`);
  const target = path.resolve(MASTER_ROOT, rec.file_relatif);
  if (!target.toLowerCase().startsWith(MASTER_ROOT.toLowerCase() + path.sep)) {
    throw new Error(`Path di luar direktori sumber: ${target}`);
  }
  const buf = fs.readFileSync(target);
  const zip = new PizZip(buf);
  normalizeDocxXml(zip);
  cleanEmptyInvestigatorSlotsInDocxXml(zip, dataMap);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => ''
  });
  doc.render(dataMap);
  const text = extractXmlText(doc.getZip());
  const leftoverTags = [...text.matchAll(/\{[A-Z0-9_#/]+\}/g)].map((m) => m[0]);
  return { rec, text, leftoverTags };
}

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [
    {
      name: 'mock-supabase-ssr',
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
  const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');
  const val = await server.ssrLoadModule('/src/views/mindik/spdpKorwasValidation.js');
  const prereq = await server.ssrLoadModule('/src/views/mindik/mindikPrerequisites.js');

  const {
    buildMindikPayload,
    generateDocxBlob,
    normalizeDocxXml,
    cleanEmptyInvestigatorSlotsInDocxXml,
    checkMissingAtasanSigner,
    validateSuspectTapRules,
    getIssuedDocumentForSuspect,
    resolvePerSuspectDocuments
  } = gen;
  const mockSupa = await server.ssrLoadModule('/scripts/spdp-harness/supabase-mock.js');
  const { supabase: mockSupabase } = mockSupa;
  const { missingKorwasSatker, validateSpdpKorwasForm } = val;
  const { checkPrerequisite } = prereq;

  const suspectA = {
    id: 'suspect-a',
    nama: 'Tersangka Alfa Sintetis',
    status: 'tersangka',
    nik: '7400000000000001',
    tempat_lahir: 'Kota Alfa',
    tgl_lahir: '1990-01-15',
    jenis_kelamin: 'Laki-laki',
    kewarganegaraan: 'Indonesia',
    agama: 'Islam',
    pekerjaan: 'Wiraswasta Alfa',
    pendidikan: 'SMA',
    status_pernikahan: 'Kawin',
    alamat: 'Jl. Alfa Sintetis No. 10'
  };
  const suspectB = {
    id: 'suspect-b',
    nama: 'Tersangka Beta Sintetis',
    status: 'tersangka',
    nik: '7400000000000002',
    tempat_lahir: 'Kota Beta',
    tgl_lahir: '1992-03-20',
    jenis_kelamin: 'Laki-laki',
    kewarganegaraan: 'Indonesia',
    agama: 'Islam',
    pekerjaan: 'Karyawan Beta',
    pendidikan: 'S1',
    status_pernikahan: 'Belum Kawin',
    alamat: 'Jl. Beta Sintetis No. 20'
  };
  const witness1 = {
    id: 'saksi-a',
    nama: 'Saksi Gamma Sintetis',
    status: 'saksi',
    pekerjaan: 'Petani Sintetis',
    alamat: 'Jl. Gamma Sintetis No. 5'
  };
  const terlapor1 = {
    id: 'terlapor-1',
    nama: 'Terlapor Delta Sintetis',
    status: 'terlapor',
    nik: '7400000000000010',
    pekerjaan: 'Pedagang',
    alamat: 'Jl. Delta Sintetis No. 3'
  };
  const terlapor2 = {
    id: 'terlapor-2',
    nama: 'Terlapor Epsilon Sintetis',
    status: 'terlapor',
    nik: '7400000000000011',
    pekerjaan: 'Sopir',
    alamat: 'Jl. Epsilon Sintetis No. 4'
  };

  const baseCaseUji01 = {
    id: 'UJI-01',
    no_lp: 'LP/B/01/V/2026/SPKT/Polres Koltim',
    tanggal_lp: '2026-05-02',
    tindak_pidana: 'Tindak Pidana Sintetis Pengujian',
    pasal_uu: 'Pasal 100 UU Sintetis',
    pelapor_name: 'Pelapor Sintetis Satu',
    terlapor_name: 'Terlapor Delta Sintetis',
    terlapor_list: [terlapor1],
    tersangka_list: [suspectA, suspectB],
    saksi_list: [witness1],
    kasat_nama: 'KASAT SINTETIS ALFA',
    kasat_pangkat: 'AKP',
    kasat_nrp: '12345001',
    penyidik_1_nama: 'PENYIDIK SINTETIS BETA',
    penyidik_1_pangkat: 'IPDA',
    penyidik_1_nrp: '12345002',
    penyidik_1_jabatan: 'Penyidik',
    penyidik_1_no_hp: '081100009999',
    barang_bukti: '1 (satu) unit Barang Bukti Alfa Sintetis\n1 (satu) berkas Dokumen Beta Sintetis',
    references: {}
  };

  const tapA = {
    id: 'doc-tap-a',
    case_id: 'UJI-01',
    template_code: 'TAP_TSK',
    doc_number: 'TAP-UJI-19',
    doc_title: 'Surat Ketetapan Penetapan Tersangka',
    meta_values: {
      TANGGAL_SURAT: '2026-05-10',
      target_suspect_id: 'suspect-a',
      target_suspect_name: 'Tersangka Alfa Sintetis'
    },
    created_at: '2026-05-10T08:00:00Z'
  };
  const tapB = {
    id: 'doc-tap-b',
    case_id: 'UJI-01',
    template_code: 'TAP_TSK',
    doc_number: 'TAP-UJI-20',
    doc_title: 'Surat Ketetapan Penetapan Tersangka',
    meta_values: {
      TANGGAL_SURAT: '2026-05-12',
      target_suspect_id: 'suspect-b',
      target_suspect_name: 'Tersangka Beta Sintetis'
    },
    created_at: '2026-05-12T08:00:00Z'
  };
  const tapOtherCase = {
    id: 'doc-tap-other',
    case_id: 'UJI-02',
    template_code: 'TAP_TSK',
    doc_number: 'TAP-UJI-99-BOCOR',
    doc_title: 'Surat Ketetapan Penetapan Tersangka',
    meta_values: {
      TANGGAL_SURAT: '2026-05-15',
      target_suspect_id: 'suspect-a',
      target_suspect_name: 'Tersangka Alfa Sintetis'
    },
    created_at: '2026-05-15T08:00:00Z'
  };
  const sprinSidik = {
    id: 'doc-sidik',
    case_id: 'UJI-01',
    template_code: 'SPRIN_SIDIK',
    doc_number: 'SP.Sidik/17/V/RES.1.24./2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-05' },
    created_at: '2026-05-05T08:00:00Z'
  };
  const spgasSidik = {
    id: 'doc-gas-sidik',
    case_id: 'UJI-01',
    template_code: 'SPGAS_SIDIK',
    doc_number: 'SP.Gas.Sidik/18/V/RES.1.24./2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-05' },
    created_at: '2026-05-05T09:00:00Z'
  };
  const spglSaksi1 = {
    id: 'doc-spgl-saksi-1',
    case_id: 'UJI-01',
    template_code: 'SPGL_SAKSI_1',
    doc_number: 'S.Pgl/01/V/2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-06', NAMA_SAKSI: 'Saksi Gamma Sintetis' },
    created_at: '2026-05-06T08:00:00Z'
  };
  const spglSaksi2 = {
    id: 'doc-spgl-saksi-2',
    case_id: 'UJI-01',
    template_code: 'SPGL_SAKSI_2',
    doc_number: 'S.Pgl/02/V/2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-08', NAMA_SAKSI: 'Saksi Gamma Sintetis' },
    created_at: '2026-05-08T08:00:00Z'
  };
  const spglTsk1 = {
    id: 'doc-spgl-tsk-1',
    case_id: 'UJI-01',
    template_code: 'SPGL_TSK_1',
    doc_number: 'S.Pgl/11/V/2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-11', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' },
    created_at: '2026-05-11T08:00:00Z'
  };
  const spglTsk2 = {
    id: 'doc-spgl-tsk-2',
    case_id: 'UJI-01',
    template_code: 'SPGL_TSK_2',
    doc_number: 'S.Pgl/12/V/2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-05-13', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' },
    created_at: '2026-05-13T08:00:00Z'
  };

  const baseForm = {
    NOMOR_SURAT: 'B/UJI-01/V/RES.1.24./2026/Satreskrim',
    TANGGAL_SURAT: '2026-05-14',
    TEMPAT_SURAT: 'Tirawuta',
    TUJUAN_SURAT: 'KEPALA KEJAKSAAN NEGERI KOLAKA',
    ALAMAT_TUJUAN: 'Kolaka',
    SATKER_PPNS: 'PPNS Dinas Kehutanan Sintetis'
  };

  const results = [];
  const testedCodes = new Set();

  // KASUS A: UJI-01, Tersangka A, TAP-UJI-19 tanggal 10 Mei 2026 (121)
  {
    const payloadA = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA, suspectB],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapA, tapB]
    });
    assert.equal(payloadA.NO_SP_TAP_TSK, 'TAP-UJI-19');
    assert.equal(payloadA.TGL_SP_TAP_TSK, '10 Mei 2026');
    assert.equal(payloadA.TERSANGKA.length, 1);
    assert.equal(payloadA.TERSANGKA[0].NO_SP_TAP_TSK, 'TAP-UJI-19');
    assert.equal(payloadA.TERSANGKA[0].TGL_SP_TAP_TSK, '10 Mei 2026');
    const renderedA = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_ORANG', payloadA, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_KORWAS_PPNS_TSK_ORANG');
    assert.ok(renderedA.text.includes('TAP-UJI-19'), 'Word A harus memuat TAP-UJI-19');
    assert.ok(renderedA.text.includes('10 Mei 2026'), 'Word A harus memuat 10 Mei 2026');
    assert.ok(renderedA.text.includes('PPNS Dinas Kehutanan Sintetis'), 'Word A harus memuat SATKER_PPNS');
    assert.ok(!renderedA.text.includes('TAP-UJI-20'), 'Word A tidak boleh memuat TAP-UJI-20');
    assert.equal(renderedA.leftoverTags.length, 0, `Leftover tags 121A: ${renderedA.leftoverTags}`);
    results.push('KASUS A (121 - Tersangka A / TAP-UJI-19 / 10 Mei 2026): LULUS (payload + Word XML)');
  }

  // KASUS B: UJI-01, Tersangka B, TAP-UJI-20 tanggal 12 Mei 2026 (121)
  {
    const payloadB = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectB,
      suspectsList: [suspectA, suspectB],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapA, tapB]
    });
    assert.equal(payloadB.NO_SP_TAP_TSK, 'TAP-UJI-20');
    assert.equal(payloadB.TGL_SP_TAP_TSK, '12 Mei 2026');
    assert.equal(payloadB.TERSANGKA.length, 1);
    assert.equal(payloadB.TERSANGKA[0].NO_SP_TAP_TSK, 'TAP-UJI-20');
    assert.equal(payloadB.TERSANGKA[0].TGL_SP_TAP_TSK, '12 Mei 2026');
    const renderedB = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_ORANG', payloadB, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    assert.ok(renderedB.text.includes('TAP-UJI-20'), 'Word B harus memuat TAP-UJI-20');
    assert.ok(renderedB.text.includes('12 Mei 2026'), 'Word B harus memuat 12 Mei 2026');
    assert.ok(!renderedB.text.includes('TAP-UJI-19'), 'Word B tidak boleh menyisakan TAP-UJI-19');
    assert.ok(!renderedB.text.includes('Tersangka Alfa Sintetis'), 'Word B tidak boleh menyisakan nama Tersangka A');
    results.push('KASUS B (121 - Tersangka B / TAP-UJI-20 / 12 Mei 2026, 0 sisa A): LULUS (payload + Word XML)');
  }

  // KASUS URUTAN: Tukar urutan arsip & daftar subjek lalu pilih A
  {
    const payloadSwapped = buildMindikPayload({
      activeCase: { ...baseCaseUji01, tersangka_list: [suspectB, suspectA] },
      activeSuspect: suspectA,
      suspectsList: [suspectB, suspectA],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [tapB, spgasSidik, sprinSidik, tapA]
    });
    assert.equal(payloadSwapped.NO_SP_TAP_TSK, 'TAP-UJI-19');
    assert.equal(payloadSwapped.TGL_SP_TAP_TSK, '10 Mei 2026');
    assert.equal(payloadSwapped.TERSANGKA[0].NO_SP_TAP_TSK, 'TAP-UJI-19');
    results.push('KASUS URUTAN (tukar urutan arsip & subjek -> pilih A tetap TAP-UJI-19): LULUS');
  }

  // KASUS TANPA PASANGAN: Hanya TAP B tersedia saat A aktif
  {
    const payloadUnpaired = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA, suspectB],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapB]
    });
    assert.equal(payloadUnpaired.NO_SP_TAP_TSK, '');
    assert.equal(payloadUnpaired.TGL_SP_TAP_TSK, '');
    assert.equal(payloadUnpaired.TERSANGKA[0].NO_SP_TAP_TSK, '');
    const renderedUnpaired = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_ORANG', payloadUnpaired, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    assert.ok(!renderedUnpaired.text.includes('TAP-UJI-20'), 'Tidak boleh meminjam TAP B saat A aktif');
    const prereqStatus = checkPrerequisite('SPDP_KORWAS_PPNS_TSK_ORANG', [sprinSidik, spgasSidik, tapB], baseCaseUji01, suspectA);
    results.push(`KASUS TANPA PASANGAN (A aktif, hanya TAP B -> kosong, tidak meminjam B; prereq allowed=${prereqStatus.allowed}, reason="${prereqStatus.reason || '-'}"): LULUS`);
  }

  // KASUS BEDA PERKARA: Arsip A hanya ada di UJI-02
  {
    const payloadCrossCase = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapOtherCase]
    });
    assert.equal(payloadCrossCase.NO_SP_TAP_TSK, '');
    assert.equal(payloadCrossCase.TERSANGKA[0].NO_SP_TAP_TSK, '');
    const renderedCross = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_ORANG', payloadCrossCase, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    assert.ok(!renderedCross.text.includes('TAP-UJI-99-BOCOR'), 'TAP dari UJI-02 tidak boleh bocor ke UJI-01');
    results.push('KASUS BEDA PERKARA (TAP UJI-02 tidak bocor ke UJI-01): LULUS (payload + Word XML)');
  }

  // KASUS PENANDATANGAN: dengan pejabat sintetis vs tanpa sumber pejabat (WAJIB kosong & 0 "Wahyu Hidayat", validator memblokir)
  {
    const payloadSigner = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapA]
    });
    assert.equal(payloadSigner.ATASAN_NAMA, 'KASAT SINTETIS ALFA');
    const noSignerCase = { ...baseCaseUji01, kasat_nama: '', kasat_pangkat: '', kasat_nrp: '' };
    const tpl121 = { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS dengan tersangka orang', category: 'SURAT' };
    const payloadNoSigner = buildMindikPayload({
      activeCase: noSignerCase,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: tpl121,
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapA]
    });
    assert.equal(payloadNoSigner.ATASAN_NAMA, '');
    assert.equal(payloadNoSigner.ATASAN_PANGKAT, '');
    assert.equal(payloadNoSigner.ATASAN_NRP, '');
    assert.ok(!JSON.stringify(payloadNoSigner).includes('Wahyu Hidayat'), 'Payload tidak boleh memuat Wahyu Hidayat');
    assert.ok(!JSON.stringify(payloadNoSigner).includes('78120567'), 'Payload tidak boleh memuat 78120567');
    const renderedNoSigner = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_ORANG', payloadNoSigner, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    assert.ok(!renderedNoSigner.text.includes('Wahyu Hidayat'), 'Word XML tidak boleh memuat Wahyu Hidayat');
    assert.ok(!renderedNoSigner.text.includes('78120567'), 'Word XML tidak boleh memuat 78120567');
    const signerCheckEmpty = checkMissingAtasanSigner({
      template: tpl121,
      formValues: baseForm,
      activeCase: noSignerCase,
      personnelList: [],
      archivedDocs: [sprinSidik, spgasSidik, tapA]
    });
    assert.equal(signerCheckEmpty.missing, true);
    assert.equal(
      signerCheckEmpty.message,
      'Pejabat penandatangan belum dipilih atau data personel atasan kosong. Pilih pejabat penandatangan terlebih dahulu sebelum menyimpan atau mengunduh dokumen.'
    );
    const signerCheckValid = checkMissingAtasanSigner({
      template: tpl121,
      formValues: baseForm,
      activeCase: baseCaseUji01,
      personnelList: [],
      archivedDocs: [sprinSidik, spgasSidik, tapA]
    });
    assert.equal(signerCheckValid.missing, false);
    results.push('KASUS PENANDATANGAN KOSONG (ATASAN_NAMA="", 0 "Wahyu Hidayat"/"78120567" di payload & Word XML, validator blokir): LULUS');
  }

  // KASUS ATURAN KERAS TAP_TSK: (1) Blokir terbit TAP_TSK ke-2 untuk Tersangka A; (2) Pengecualian S-4.3; (3) Blokir anomali >1 arsip TAP_TSK pada dokumen turunan
  {
    // 1. Blokir penerbitan TAP_TSK ke-2 untuk Tersangka A yang sudah punya TAP-UJI-19
    const blockSecondTap = validateSuspectTapRules({
      template: { code: 'TAP_TSK', title: 'Surat ketetapan penetapan tersangka' },
      activeCase: baseCaseUji01,
      archivedDocs: [sprinSidik, tapA],
      targetSuspects: [suspectA]
    });
    assert.equal(blockSecondTap.blocked, true);
    assert.equal(blockSecondTap.reasonCode, 'EXISTING_ACTIVE_TAP_TSK');
    assert.ok(blockSecondTap.message.includes('TAP-UJI-19') && blockSecondTap.message.includes('10 Mei 2026'));
    assert.ok(blockSecondTap.message.includes('Satu tersangka dalam satu perkara tidak boleh memiliki lebih dari satu TAP_TSK.'));

    // 1b. Pengecualian sah: jika ada arsip Pencabutan Penetapan Tersangka (S-4.3) lebih baru, penerbitan baru diizinkan
    const revokeTapA = {
      id: 'doc-revoke-a',
      case_id: 'UJI-01',
      template_code: 'S-4.3',
      doc_number: 'S.Tap.Cabut/01/V/2026',
      doc_title: 'Surat Ketetapan Pencabutan Penetapan Tersangka',
      meta_values: { TANGGAL_SURAT: '2026-05-11', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' },
      created_at: '2026-05-11T10:00:00Z'
    };
    const allowAfterRevoke = validateSuspectTapRules({
      template: { code: 'TAP_TSK', title: 'Surat ketetapan penetapan tersangka' },
      activeCase: baseCaseUji01,
      archivedDocs: [sprinSidik, tapA, revokeTapA],
      targetSuspects: [suspectA]
    });
    assert.equal(allowAfterRevoke.blocked, false);

    // 2. Simulasi anomali 2 arsip TAP_TSK aktif untuk Tersangka A pada dokumen turunan (121 & 059)
    const tapADup = {
      id: 'doc-tap-a-dup',
      case_id: 'UJI-01',
      template_code: 'TAP_TSK',
      doc_number: 'TAP-UJI-19-DUP',
      doc_title: 'Surat Ketetapan Penetapan Tersangka',
      meta_values: { TANGGAL_SURAT: '2026-05-13', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' },
      created_at: '2026-05-13T09:00:00Z'
    };
    const issuedCheck = getIssuedDocumentForSuspect([sprinSidik, tapA, tapADup], 'TAP_TSK', suspectA, '', baseCaseUji01);
    assert.equal(issuedCheck?.duplicateTapConflict, true);
    assert.equal(issuedCheck?.doc_number, '');
    assert.equal(issuedCheck?.duplicateTapDocs?.length, 2);

    const resolvedArr = resolvePerSuspectDocuments([suspectA], [sprinSidik, tapA, tapADup], 'TAP_TSK', baseCaseUji01);
    assert.equal(resolvedArr[0]?.duplicateTapConflict, true);
    assert.equal(resolvedArr[0]?.docNo, '');

    for (const downstreamCode of ['SPDP_KORWAS_PPNS_TSK_ORANG', 'SPDP_TSK']) {
      const ruleCheck = validateSuspectTapRules({
        template: { code: downstreamCode, title: downstreamCode },
        activeCase: baseCaseUji01,
        archivedDocs: [sprinSidik, tapA, tapADup],
        targetSuspects: [suspectA]
      });
      assert.equal(ruleCheck.blocked, true, `${downstreamCode} harus terblokir saat anomali 2 TAP`);
      assert.equal(ruleCheck.duplicateTapConflict, true);
      assert.equal(ruleCheck.duplicateTapDocs.length, 2);

      const payloadConflict = buildMindikPayload({
        activeCase: baseCaseUji01,
        activeSuspect: suspectA,
        suspectsList: [suspectA],
        template: { code: downstreamCode, title: downstreamCode },
        formValues: baseForm,
        archivedDocs: [sprinSidik, spgasSidik, tapA, tapADup]
      });
      assert.equal(payloadConflict.duplicateTapConflict, true);
      assert.equal(payloadConflict.NO_SP_TAP_TSK, '');
      assert.equal(payloadConflict.TERSANGKA[0].NO_SP_TAP_TSK, '');
      const renderedConflict = renderLocalMasterDocx(downstreamCode, payloadConflict, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
      assert.ok(!renderedConflict.text.includes('TAP-UJI-19'), `${downstreamCode} tidak boleh diam-diam memilih TAP-UJI-19 saat konflik`);
      assert.ok(!renderedConflict.text.includes('TAP-UJI-19-DUP'), `${downstreamCode} tidak boleh diam-diam memilih TAP-UJI-19-DUP saat konflik`);
    }
    results.push('KASUS ATURAN KERAS TAP_TSK (blokir TAP ke-2, izin pasca S-4.3, blokir anomali >1 TAP pada 121 & 059): LULUS');
  }

  // KASUS KORPORASI (122)
  {
    const form122 = {
      ...baseForm,
      NAMA_KORPORASI: 'PT Korporasi Sintetis Jaya',
      JENIS_KORPORASI: 'PT',
      NO_AKTA_PENDIRIAN_KORPORASI: 'Akta Notaris No. 88/Sintetis',
      TEMPAT_TGL_PENDIRIAN_KORPORASI: 'Kendari, 14 April 2020',
      TEMPAT_KEDUDUKAN_KORPORASI: 'Tirawuta, Kolaka Timur',
      KEBANGSAAN_KORPORASI: 'Indonesia',
      BENTUK_USAHA_KORPORASI: 'Pertambangan Sintetis',
      PENANGGUNG_JAWAB_KORPORASI: 'Direktur Sintetis Omega',
      NO_SP_TAP_TSK: 'S.Tap/Korp-01/V/2026',
      TGL_SP_TAP_TSK: '2026-05-11'
    };
    const payload122 = buildMindikPayload({
      activeCase: baseCaseUji01,
      template: { code: 'SPDP_KORWAS_PPNS_TSK_KORPORASI', title: 'SPDP Korwas PPNS dengan tersangka korporasi' },
      formValues: form122,
      archivedDocs: [sprinSidik, spgasSidik]
    });
    assert.equal(payload122.NO_AKTA_PENDIRIAN_KORPORASI, 'Akta Notaris No. 88/Sintetis');
    assert.equal(payload122.TEMPAT_TGL_PENDIRIAN_KORPORASI, 'Kendari, 14 April 2020');
    assert.equal(payload122.NO_SP_TAP_TSK, 'S.Tap/Korp-01/V/2026');
    const rendered122 = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TSK_KORPORASI', payload122, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_KORWAS_PPNS_TSK_KORPORASI');
    assert.ok(rendered122.text.includes('Akta Notaris No. 88/Sintetis'));
    assert.ok(rendered122.text.includes('Kendari, 14 April 2020'));
    assert.ok(rendered122.text.includes('PT Korporasi Sintetis Jaya'));
    assert.ok(rendered122.text.includes('S.Tap/Korp-01/V/2026'));
    assert.equal(rendered122.leftoverTags.length, 0, `Leftover tags 122: ${rendered122.leftoverTags}`);
    results.push('KASUS KORPORASI (122 - 8 butir termasuk 2 tag akta terpisah + TAP root + SATKER_PPNS): LULUS (payload + Word XML)');
  }

  // KASUS TANPA TERSANGKA (123)
  {
    const payload123 = buildMindikPayload({
      activeCase: { ...baseCaseUji01, tersangka_list: [] },
      suspectsList: [],
      template: { code: 'SPDP_KORWAS_PPNS_TANPA_TSK', title: 'SPDP Korwas PPNS tanpa tersangka' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik]
    });
    assert.equal(payload123.NAMA_TERLAPOR, 'Terlapor Delta Sintetis');
    const rendered123 = renderLocalMasterDocx('SPDP_KORWAS_PPNS_TANPA_TSK', payload123, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_KORWAS_PPNS_TANPA_TSK');
    const occurrences = (rendered123.text.match(/Terlapor Delta Sintetis/g) || []).length;
    assert.ok(occurrences >= 2, `123 harus memuat NAMA_TERLAPOR di paragraf 2 & tembusan (ditemukan ${occurrences}x)`);
    assert.ok(rendered123.text.includes('PPNS Dinas Kehutanan Sintetis'));
    assert.equal(rendered123.leftoverTags.length, 0, `Leftover tags 123: ${rendered123.leftoverTags}`);
    results.push(`KASUS TANPA TERSANGKA (123 - NAMA_TERLAPOR muncul ${occurrences}x tanpa menuntut tersangka): LULUS (payload + Word XML)`);
  }

  // KASUS VALIDASI SATKER_PPNS WAJIB (121, 122, 123)
  {
    for (const korwasCode of ['SPDP_KORWAS_PPNS_TSK_ORANG', 'SPDP_KORWAS_PPNS_TSK_KORPORASI', 'SPDP_KORWAS_PPNS_TANPA_TSK']) {
      const tplObj = { code: korwasCode, dynamic_fields: testMetadata.templates[korwasCode].dynamic_fields };
      assert.equal(missingKorwasSatker(tplObj, { ...baseForm, SATKER_PPNS: '' }), true);
      assert.equal(validateSpdpKorwasForm(tplObj, { ...baseForm, SATKER_PPNS: '   ' }).valid, false);
      assert.equal(validateSpdpKorwasForm(tplObj, baseForm).valid, true);
    }
    results.push('KASUS VALIDASI SATKER_PPNS (121, 122, 123 kosong tertahan, terisi lulus): LULUS');
  }

  // KASUS PEMBANDING (059, 116, 117 + sampel keluarga TAP-in-loop: 009, 038, 049, 087, 098, 104)
  {
    // 059: 2 tersangka masing-masing dengan TAP berbeda
    const payload059 = buildMindikPayload({
      activeCase: baseCaseUji01,
      suspectsList: [suspectA, suspectB],
      template: { code: 'SPDP_TSK', title: 'SPDP tersangka' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik, tapA, tapB]
    });
    assert.equal(payload059.IS_MULTI_TSK, true);
    assert.equal(payload059.TERSANGKA[0].NO_SP_TAP_TSK, 'TAP-UJI-19');
    assert.equal(payload059.TERSANGKA[1].NO_SP_TAP_TSK, 'TAP-UJI-20');
    const r059 = renderLocalMasterDocx('SPDP_TSK', payload059, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_TSK');
    assert.ok(r059.text.includes('TAP-UJI-19') && r059.text.includes('TAP-UJI-20'));
    assert.equal(r059.leftoverTags.length, 0, `Leftover 059: ${r059.leftoverTags}`);

    // 116: Korporasi gabungan TEMPAT_TGL_AKTA_KORPORASI
    const payload116 = buildMindikPayload({
      activeCase: baseCaseUji01,
      template: { code: 'SPDP_KORPORASI', title: 'SPDP dengan tersangka korporasi' },
      formValues: {
        ...baseForm,
        NAMA_KORPORASI: 'PT Pembanding 116',
        JENIS_KORPORASI: 'PT',
        TEMPAT_TGL_AKTA_KORPORASI: 'Kendari, 10 Januari 2019 (Akta No. 07)',
        TEMPAT_KEDUDUKAN_KORPORASI: 'Kolaka Timur',
        KEBANGSAAN_KORPORASI: 'Indonesia',
        BENTUK_USAHA_KORPORASI: 'Perkebunan',
        PENANGGUNG_JAWAB_KORPORASI: 'Direktur Pembanding',
        NO_SP_TAP_TSK: 'S.Tap/116/V/2026',
        TGL_SP_TAP_TSK: '2026-05-10'
      },
      archivedDocs: [sprinSidik, spgasSidik]
    });
    const r116 = renderLocalMasterDocx('SPDP_KORPORASI', payload116, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_KORPORASI');
    assert.ok(r116.text.includes('Kendari, 10 Januari 2019 (Akta No. 07)'));
    assert.ok(r116.text.includes('S.Tap/116/V/2026'));
    assert.equal(r116.leftoverTags.length, 0, `Leftover 116: ${r116.leftoverTags}`);

    // 117: Tanpa tersangka
    const payload117 = buildMindikPayload({
      activeCase: { ...baseCaseUji01, tersangka_list: [] },
      suspectsList: [],
      template: { code: 'SPDP_TANPA_TERSANGKA', title: 'SPDP tanpa tersangka dalam lidik' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, spgasSidik]
    });
    const r117 = renderLocalMasterDocx('SPDP_TANPA_TERSANGKA', payload117, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_TANPA_TERSANGKA');
    assert.equal(r117.leftoverTags.length, 0, `Leftover 117: ${r117.leftoverTags}`);

    // 120: SPDP Lanjutan Korporasi (pastikan TEMPAT_TGL_AKTA_KORPORASI tetap utuh)
    const payload120 = buildMindikPayload({
      activeCase: baseCaseUji01,
      template: { code: 'SPDP_LANJUTAN_KORPORASI', title: 'SPDP penyidikan lanjutan tersangka korporasi' },
      formValues: {
        ...baseForm,
        NAMA_KORPORASI: 'PT Pembanding 120',
        TEMPAT_TGL_AKTA_KORPORASI: 'Makassar, 5 Maret 2018 (Akta No. 22)',
        NO_SP_TAP_TSK: 'S.Tap/120/V/2026',
        TGL_SP_TAP_TSK: '2026-05-10'
      },
      archivedDocs: [sprinSidik, spgasSidik]
    });
    const r120 = renderLocalMasterDocx('SPDP_LANJUTAN_KORPORASI', payload120, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPDP_LANJUTAN_KORPORASI');
    assert.ok(r120.text.includes('Makassar, 5 Maret 2018 (Akta No. 22)'));

    // Sampel lintas keluarga TAP-in-loop (009, 038, 049, 087, 098, 104)
    for (const sampleCode of [
      'PEMBERITAHUAN_TAP_TSK_JPU',
      'MINTA_PANJANG_HAN_40_KN',
      'PENGANTAR_BP_TAHAP1',
      'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU',
      'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
      'PEMBERITAHUAN_SP3_KE_KN'
    ]) {
      const pSample = buildMindikPayload({
        activeCase: baseCaseUji01,
        activeSuspect: suspectA,
        suspectsList: [suspectA, suspectB],
        template: { code: sampleCode, title: sampleCode },
        formValues: baseForm,
        archivedDocs: [sprinSidik, spgasSidik, tapA, tapB]
      });
      const rSample = renderLocalMasterDocx(sampleCode, pSample, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
      testedCodes.add(sampleCode);
      assert.ok(rSample.text.includes('TAP-UJI-19'), `${sampleCode} harus memuat TAP-UJI-19 dalam loop`);
      assert.equal(rSample.leftoverTags.length, 0, `Leftover ${sampleCode}: ${rSample.leftoverTags}`);
    }
    results.push('KASUS PEMBANDING & TAP-IN-LOOP (059, 116, 117, 120, 009, 038, 049, 087, 098, 104): 0 REGRESI, LULUS');
  }

  // TUGAS 2.1: Alias SPGIL (005, 006, 055, 056), ALAMAT_TSK/KERJA_TSK (054, 056), TERLAPOR 0/1/>1 (060), BARANG_BUKTI 0/1/>1 (001, 011, 050), Tanggal Surat 115
  {
    const p005 = buildMindikPayload({
      activeCase: baseCaseUji01,
      template: { code: 'SPRIN_BAWA_SAKSI_DAN_BA', title: 'Sprin dan BA membawa saksi' },
      formValues: { ...baseForm, NAMA_SAKSI: 'Saksi Gamma Sintetis' },
      archivedDocs: [sprinSidik, spglSaksi1, spglSaksi2]
    });
    assert.equal(p005.NO_SPGIL_SAKSI_1, 'S.Pgl/01/V/2026/Satreskrim');
    assert.equal(p005.NO_SPGIL_SAKSI_2, 'S.Pgl/02/V/2026/Satreskrim');
    const r005 = renderLocalMasterDocx('SPRIN_BAWA_SAKSI_DAN_BA', p005, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPRIN_BAWA_SAKSI_DAN_BA');
    assert.ok(r005.text.includes('S.Pgl/01/V/2026/Satreskrim') && r005.text.includes('S.Pgl/02/V/2026/Satreskrim'));

    const p006 = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SPRIN_BAWA_TSK_DAN_BA', title: 'Sprin dan BA membawa tersangka' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, tapA, spglTsk1, spglTsk2]
    });
    assert.equal(p006.NO_SPGIL_TSK_1, 'S.Pgl/11/V/2026/Satreskrim');
    assert.equal(p006.NO_SPGIL_TSK_2, 'S.Pgl/12/V/2026/Satreskrim');
    const r006 = renderLocalMasterDocx('SPRIN_BAWA_TSK_DAN_BA', p006, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPRIN_BAWA_TSK_DAN_BA');
    assert.ok(r006.text.includes('S.Pgl/11/V/2026/Satreskrim') && r006.text.includes('S.Pgl/12/V/2026/Satreskrim'));

    const p055 = buildMindikPayload({
      activeCase: baseCaseUji01,
      template: { code: 'SPGL_SAKSI_2', title: 'Surat panggilan saksi ke-2' },
      formValues: { ...baseForm, NAMA_SAKSI: 'Saksi Gamma Sintetis' },
      archivedDocs: [sprinSidik, spglSaksi1]
    });
    assert.equal(p055.NO_SPGIL_SAKSI_1, 'S.Pgl/01/V/2026/Satreskrim');
    const r055 = renderLocalMasterDocx('SPGL_SAKSI_2', p055, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPGL_SAKSI_2');
    assert.ok(r055.text.includes('S.Pgl/01/V/2026/Satreskrim'));

    const p054 = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SPGL_TSK_1', title: 'Surat panggilan tersangka ke-1' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, tapA]
    });
    assert.equal(p054.ALAMAT_TSK, 'Jl. Alfa Sintetis No. 10');
    assert.equal(p054.KERJA_TSK, 'Wiraswasta Alfa');
    const r054 = renderLocalMasterDocx('SPGL_TSK_1', p054, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPGL_TSK_1');
    assert.ok(r054.text.includes('Jl. Alfa Sintetis No. 10') && r054.text.includes('Wiraswasta Alfa'));

    const p056 = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SPGL_TSK_2', title: 'Surat panggilan tersangka ke-2' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, tapA, spglTsk1]
    });
    assert.equal(p056.NO_SPGIL_TSK_1, 'S.Pgl/11/V/2026/Satreskrim');
    assert.equal(p056.ALAMAT_TSK, 'Jl. Alfa Sintetis No. 10');
    assert.equal(p056.KERJA_TSK, 'Wiraswasta Alfa');
    const r056 = renderLocalMasterDocx('SPGL_TSK_2', p056, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SPGL_TSK_2');
    assert.ok(r056.text.includes('S.Pgl/11/V/2026/Satreskrim') && r056.text.includes('Wiraswasta Alfa'));

    // 060 TERLAPOR 0, 1, >1
    for (const [label, list] of [['0', []], ['1', [terlapor1]], ['2', [terlapor1, terlapor2]]]) {
      const p060 = buildMindikPayload({
        activeCase: { ...baseCaseUji01, terlapor_list: list, terlapor_name: list[0]?.nama || '', tersangka_list: [] },
        suspectsList: list,
        template: { code: 'SPDP_TERLAPOR', title: 'SPDP terlapor' },
        formValues: baseForm,
        archivedDocs: [sprinSidik, spgasSidik]
      });
      assert.equal(p060.TERLAPOR.length, list.length, `060 TERLAPOR count for ${label}`);
      renderLocalMasterDocx('SPDP_TERLAPOR', p060, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    }
    testedCodes.add('SPDP_TERLAPOR');

    // 001, 011, 050 BARANG_BUKTI 0 (fallback 1 baris titik-titik), 1, >1
    for (const bbCode of ['BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II', 'SPRIN_BUNGKUS_SEGEL', 'PENGANTAR_TAHAP2']) {
      for (const bbStr of ['', '1 (satu) unit BB Tunggal', '1 (satu) unit BB Satu\n1 (satu) berkas BB Dua']) {
        const pBb = buildMindikPayload({
          activeCase: { ...baseCaseUji01, barang_bukti: bbStr },
          suspectsList: [suspectA],
          template: { code: bbCode, title: bbCode },
          formValues: baseForm,
          archivedDocs: [sprinSidik, tapA]
        });
        const expectedLen = bbStr ? bbStr.split('\n').length : 1;
        assert.equal((pBb.BARANG_BUKTI || []).length, expectedLen, `${bbCode} BARANG_BUKTI len`);
        if (!bbStr) {
          assert.ok(String(pBb.BARANG_BUKTI[0].NAMA_BARANG_BUKTI || '').includes('...'), `${bbCode} 0-item fallback titik-titik`);
        }
        renderLocalMasterDocx(bbCode, pBb, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
      }
      testedCodes.add(bbCode);
    }

    // 115 Tanggal surat terurai (HARI_SURAT, TGL_ANGKA_SURAT, BULAN_SURAT, TAHUN_SURAT)
    const p115 = buildMindikPayload({
      activeCase: baseCaseUji01,
      activeSuspect: suspectA,
      suspectsList: [suspectA],
      template: { code: 'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ', title: 'Surat kesepakatan penyelesaian perkara RJ' },
      formValues: baseForm,
      archivedDocs: [sprinSidik, tapA]
    });
    assert.equal(p115.HARI_SURAT, 'Kamis');
    assert.equal(p115.TGL_ANGKA_SURAT, '14');
    assert.equal(p115.BULAN_SURAT, 'Mei');
    assert.equal(p115.TAHUN_SURAT, '2026');
    const r115 = renderLocalMasterDocx('SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ', p115, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    testedCodes.add('SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ');
    assert.ok(r115.text.includes('Kamis') && r115.text.includes('14') && r115.text.includes('Mei') && r115.text.includes('2026'));

    results.push('TUGAS 2.1 (SPGIL 005/006/055/056, ALAMAT_TSK/KERJA_TSK 054/056, TERLAPOR 060 [0/1/2], BARANG_BUKTI 001/011/050 [0/1/2], TANGGAL 115): LULUS');
  }

  // KASUS E2E generateDocxBlob (Stages 1-7 lengkap dengan fetch lokal & mock Supabase) + SIMPAN TIRUAN & BACA ULANG
  {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      const u = String(url);
      if (u.startsWith('http://127.0.0.1:5187/local-docx/')) {
        const code = decodeURIComponent(u.replace('http://127.0.0.1:5187/local-docx/', ''));
        const rec = inventory.find((r) => r.kode === code);
        if (!rec) return { ok: false, status: 404 };
        const buf = fs.readFileSync(path.resolve(MASTER_ROOT, rec.file_relatif));
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
        };
      }
      throw new Error(`Akses jaringan eksternal diblokir di uji lokal: ${u}`);
    };
    try {
      // E2E 121 Tersangka A -> TAP-UJI-19, bukan TAP-UJI-20 / TAP-UJI-99-BOCOR (meskipun mock DB punya ketiganya!)
      const blobResA = await generateDocxBlob({
        template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS Orang', file_path: 'http://127.0.0.1:5187/local-docx/SPDP_KORWAS_PPNS_TSK_ORANG' },
        activeCase: baseCaseUji01,
        activeSuspect: suspectA,
        suspectsList: [suspectA, suspectB],
        formValues: baseForm
      });
      assert.equal(blobResA.hasPhysicalFile, true);
      const abA = await blobResA.blob.arrayBuffer();
      const xmlTextA = extractXmlText(new PizZip(Buffer.from(abA)));
      assert.ok(xmlTextA.includes('TAP-UJI-19') && xmlTextA.includes('10 Mei 2026'), 'E2E Blob A harus memuat TAP-UJI-19 & 10 Mei 2026');
      assert.ok(!xmlTextA.includes('TAP-UJI-20') && !xmlTextA.includes('TAP-UJI-99-BOCOR'), 'E2E Blob A tidak boleh bocor TAP B atau UJI-02');

      // E2E 121 Tersangka B -> TAP-UJI-20, 0 sisa A
      const blobResB = await generateDocxBlob({
        template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS Orang', file_path: 'http://127.0.0.1:5187/local-docx/SPDP_KORWAS_PPNS_TSK_ORANG' },
        activeCase: baseCaseUji01,
        activeSuspect: suspectB,
        suspectsList: [suspectA, suspectB],
        formValues: baseForm
      });
      const abB = await blobResB.blob.arrayBuffer();
      const xmlTextB = extractXmlText(new PizZip(Buffer.from(abB)));
      assert.ok(xmlTextB.includes('TAP-UJI-20') && xmlTextB.includes('12 Mei 2026'), 'E2E Blob B harus memuat TAP-UJI-20 & 12 Mei 2026');
      assert.ok(!xmlTextB.includes('TAP-UJI-19') && !xmlTextB.includes('Tersangka Alfa Sintetis'), 'E2E Blob B tidak boleh menyisakan data A');

      // Simpan tiruan ke mock Supabase & baca ulang (persistensi memori, tidak bertahan pasca-refresh browser)
      const savePayload = {
        id: 'mock-save-121-a',
        case_id: 'UJI-01',
        template_code: 'SPDP_KORWAS_PPNS_TSK_ORANG',
        doc_number: baseForm.NOMOR_SURAT,
        doc_title: 'SPDP Korwas PPNS dengan tersangka orang',
        meta_values: { ...baseForm, target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' },
        created_at: '2026-05-14T10:00:00Z'
      };
      const ins = await mockSupabase.from('documents').insert([savePayload]);
      assert.equal(ins.error, null);
      const reread = await mockSupabase.from('documents').select('*').eq('case_id', 'UJI-01');
      assert.equal(reread.error, null);
      const foundSaved = reread.data.find((d) => d.id === 'mock-save-121-a');
      assert.ok(foundSaved && foundSaved.doc_number === baseForm.NOMOR_SURAT, 'Baca ulang dokumen tersimpan di memori tiruan harus cocok');
      results.push('KASUS E2E generateDocxBlob (121 A/B via mock DB + isolasi UJI-02) & SIMPAN/BACA ULANG TIRUAN: LULUS (catatan: mock memori tidak persisten pasca-refresh)');
    } finally {
      globalThis.fetch = origFetch;
    }
  }

  console.log('\n=== RINGKASAN MATRIKS UJI SINTETIS ===');
  for (const line of results) console.log('PASS:', line);
  console.log(`Total kode unik diuji render Word langsung pada skrip ini: ${testedCodes.size}`);
  console.log('Kode diuji:', [...testedCodes].sort().join(', '));
} finally {
  await server.close();
}
