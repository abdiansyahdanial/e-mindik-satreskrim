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

function buildMinimalSyntheticDocxBuffer(paragraphTexts = []) {
  const zip = new PizZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  const bodyXml = paragraphTexts
    .map((p) => `<w:p><w:r><w:t xml:space="preserve">${p}</w:t></w:r></w:p>`)
    .join('');
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${bodyXml}</w:body>
</w:document>`
  );
  return zip.generate({ type: 'nodebuffer' });
}

function renderDocxFromBuffer(buf, dataMap, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml) {
  const zip = new PizZip(buf);
  normalizeDocxXml(zip);
  cleanEmptyInvestigatorSlotsInDocxXml(zip, dataMap);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => ''
  });
  doc.render(dataMap);
  return extractXmlText(doc.getZip());
}

function tryRenderMasterDocx(kode, dataMap, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml) {
  const rec = inventory.find((r) => r.kode === kode);
  if (!rec) return null;
  const target = path.resolve(MASTER_ROOT, rec.file_relatif);
  try {
    if (!fs.existsSync(target)) return null;
    const buf = fs.readFileSync(target);
    return renderDocxFromBuffer(buf, dataMap, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
  } catch {
    return null;
  }
}

const server = await createServer({
  root: PROJECT_ROOT,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
  resolve: {
    alias: {
      [path.resolve(PROJECT_ROOT, 'src/supabaseClient.js')]: path.resolve(
        PROJECT_ROOT,
        'scripts/spdp-harness/supabase-mock.js'
      )
    }
  }
});

try {
  const gen = await server.ssrLoadModule('/src/services/mindikGenerator.js');
  const {
    createSuspectId,
    extractRawUuidFromSuspectId,
    resolveSuspectTapTskInfo,
    buildCaseTapTskMap,
    isTapTskDocument,
    buildMindikPayload,
    generateDocxBlob,
    normalizeDocxXml,
    cleanEmptyInvestigatorSlotsInDocxXml
  } = gen;

  const misbaId = createSuspectId();
  const rijalId = createSuspectId();
  const unestablishedId = createSuspectId();

  const misba = {
    id: misbaId,
    nama: 'MISBA Bin NAWIR AWING',
    nik: '7405010101900001',
    tempat_lahir: 'Kolaka Timur',
    tgl_lahir: '1990-01-01',
    jenis_kelamin: 'Laki-laki',
    kewarganegaraan: 'Indonesia',
    agama: 'Islam',
    pekerjaan: 'Petani',
    pendidikan: 'SMA',
    status_pernikahan: 'Kawin',
    alamat: 'Desa Tirawuta, Kab. Kolaka Timur',
    status: 'tersangka'
  };
  const rijal = {
    id: rijalId,
    nama: 'MUH. RIJAL Alias RIJAL Bin MANSUR',
    nik: '7405020202920002',
    tempat_lahir: 'Kolaka',
    tgl_lahir: '1992-02-02',
    jenis_kelamin: 'Laki-laki',
    kewarganegaraan: 'Indonesia',
    agama: 'Islam',
    pekerjaan: 'Wiraswasta',
    pendidikan: 'SMA',
    status_pernikahan: 'Belum Kawin',
    alamat: 'Desa Rate-Rate, Kab. Kolaka Timur',
    status: 'tersangka'
  };
  const suspectNoTap = {
    id: unestablishedId,
    nama: 'CALON TERSANGKA TANPA TAP',
    nik: '7405030303950003',
    status: 'tersangka'
  };

  const TAP_MISBA_NO = 'S.Tap.Tsk/41/XII/RES.1.24./2026/Satreskrim';
  const TAP_MISBA_ISO = '2026-12-28';
  const TAP_MISBA_INDO = '28 Desember 2026';

  const TAP_RIJAL_NO = 'S.Tap.Tsk/42/XII/RES.1.24./2026/Satreskrim';
  const TAP_RIJAL_ISO = '2026-12-29';
  const TAP_RIJAL_INDO = '29 Desember 2026';

  const activeCase = {
    id: 'CASE-STAP-SYNC-01',
    no_lp: 'LP/B/41/XII/2026/SPKT/Polres Koltim',
    nomor_lp: 'LP/B/41/XII/2026/SPKT/Polres Koltim',
    tanggal_lp: '2026-12-20',
    tindak_pidana: 'Pengeroyokan Sintetis',
    pasal_uu: 'Pasal 170 KUHP',
    pelapor_name: 'Pelapor Uji Sintetis',
    nama_pelapor: 'Pelapor Uji Sintetis',
    locus: 'Kec. Tirawuta, Kab. Kolaka Timur',
    tempus: '20 Desember 2026, Pukul 21.00 WITA',
    kasat_nama: 'KASAT UJI SINTETIS',
    kasat_pangkat: 'AKP',
    kasat_nrp: '77112233',
    penyidik_1_nama: 'PENYIDIK UJI SINTETIS',
    penyidik_1_pangkat: 'IPDA',
    penyidik_1_nrp: '88445566',
    penyidik_1_jabatan: 'Penyidik',
    tersangka_list: [misba, rijal],
    references: {
      terlapor_list: [],
      tersangka_list: [misba, rijal]
    }
  };

  const sprinSidik = {
    id: 'doc-sync-sidik',
    case_id: activeCase.id,
    template_code: 'SPRIN_SIDIK',
    doc_number: 'SP.Sidik/41/XII/RES.1.24./2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-12-21' },
    created_at: '2026-12-21T08:00:00Z'
  };
  const spgasSidik = {
    id: 'doc-sync-gas-sidik',
    case_id: activeCase.id,
    template_code: 'SPGAS_SIDIK',
    doc_number: 'SP.Gas.Sidik/41/XII/RES.1.24./2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-12-21' },
    created_at: '2026-12-21T09:00:00Z'
  };
  const tapMisbaDoc = {
    id: 'doc-sync-tap-misba',
    case_id: activeCase.id,
    template_code: 'TAP_TSK',
    doc_number: TAP_MISBA_NO,
    doc_title: 'Surat Ketetapan Penetapan Tersangka',
    meta_values: {
      TANGGAL_SURAT: TAP_MISBA_ISO,
      target_subject_id: misbaId,
      target_suspect_id: misbaId,
      target_suspect_name: misba.nama,
      NAMA_TERSANGKA: misba.nama
    },
    created_at: '2026-12-28T08:00:00Z'
  };
  const tapRijalDoc = {
    id: 'doc-sync-tap-rijal',
    case_id: activeCase.id,
    template_code: 'S_TAP_TSK',
    doc_number: TAP_RIJAL_NO,
    doc_title: 'Surat Ketetapan Penetapan Tersangka',
    meta_values: {
      TANGGAL_SURAT: TAP_RIJAL_ISO,
      target_subject_id: extractRawUuidFromSuspectId(rijalId),
      target_suspect_id: rijalId,
      target_suspect_name: rijal.nama,
      NAMA_TERSANGKA: rijal.nama
    },
    created_at: '2026-12-29T08:00:00Z'
  };

  const spdpAwalDoc = {
    id: 'doc-sync-spdp-awal',
    case_id: activeCase.id,
    template_code: 'SPDP_TSK',
    doc_number: 'B/SPDP/40/XII/RES.1.24./2026/Satreskrim',
    meta_values: { TANGGAL_SURAT: '2026-12-22' },
    created_at: '2026-12-22T08:00:00Z'
  };
  const baseDocs = [sprinSidik, spgasSidik, spdpAwalDoc, tapMisbaDoc, tapRijalDoc];
  const baseForm = {
    NOMOR_SURAT: 'B/SPDP/41/XII/RES.1.24./2026/Satreskrim',
    TANGGAL_SURAT: '2026-12-30',
    TEMPAT_SURAT: 'Tirawuta',
    TUJUAN_SURAT: 'KEPALA KEJAKSAAN NEGERI KOLAKA',
    ALAMAT_TUJUAN: 'Kolaka',
    SATKER_PPNS: 'PPNS Uji Sintetis',
    NO_SURAT_P20: 'B-20/P.3.12/Eoh.1/12/2026',
    TGL_SURAT_P20: '2026-12-27'
  };

  // =========================================================================
  // 1. UJI RESOLVER KANONIK & buildCaseTapTskMap
  // =========================================================================
  {
    const mapRes = buildCaseTapTskMap([misba, rijal], baseDocs, activeCase, {});
    assert.equal(mapRes.allResolved, true);
    assert.equal(mapRes.resolvedCount, 2);
    assert.equal(mapRes.missingCount, 0);
    assert.equal(mapRes.conflictCount, 0);
    assert.equal(mapRes.list[0].docNo, TAP_MISBA_NO);
    assert.equal(mapRes.list[0].formattedDate, TAP_MISBA_INDO);
    assert.equal(mapRes.list[1].docNo, TAP_RIJAL_NO);
    assert.equal(mapRes.list[1].formattedDate, TAP_RIJAL_INDO);
    console.log('PASS [1] Resolver kanonik buildCaseTapTskMap memetakan MISBA & MUH. RIJAL secara presisi.');
  }

  // =========================================================================
  // 2. UJI KATEGORI A — SELURUH 19 DOKUMEN MULTI-TERSANGKA (TERMASUK SPDP_TSK)
  // =========================================================================
  const CATEGORY_A_LOOP_CODES = [
    'SPDP_TSK',
    'PENGIRIMAN_KEMBALI_SPDP_P20',
    'SPDP_LANJUTAN_TSK',
    'MINTA_PANJANG_HAN_40_KN',
    'MINTA_PANJANG_HAN_30_KPN1',
    'MINTA_PANJANG_HAN_30_KPN2',
    'PENGANTAR_BP_KEMBALI_P19',
    'PENGANTAR_BP_TAHAP1',
    'PENGANTAR_TAHAP2',
    'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU',
    'SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU',
    'PEMBERITAHUAN_SP3_KE_KN',
    'PERMOHONAN_TAP_HENTI_SIDIK_RJ'
  ];
  const CATEGORY_A_NON_LOOP_CODES = [
    'SPRIN_PENGHENTIAN_PENYIDIKAN',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN',
    'SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU',
    'SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU'
  ];

  const syntheticMultiDocxBuf = buildMinimalSyntheticDocxBuffer([
    '{#TERSANGKA}Surat Ketetapan Penetapan Tersangka atas nama {NAMA_TERSANGKA} ({NAMA}) Nomor : {NO_SP_TAP_TSK}, tanggal {TGL_SP_TAP_TSK}, alias {NO_TAP_TSK}/{NOMOR_TAP_TSK}/{NO_STAP_TSK}/{NOMOR_STAP_TSK}/{NOMOR_SURAT} tgl {TGL_TAP_TSK}/{TANGGAL_TAP_TSK}/{TGL_STAP_TSK}/{TANGGAL_STAP_TSK}/{TANGGAL_SURAT}{/TERSANGKA}',
    'INDEX1: {NO_TAP_TSK_1} | {TGL_TAP_TSK_1} | {NO_STAP_TSK_1} | {TGL_STAP_TSK_1}',
    'INDEX2: {NO_TAP_TSK_2} | {TGL_TAP_TSK_2} | {NO_STAP_TSK_2} | {TGL_STAP_TSK_2}',
    'RUJUKAN: {RUJUKAN_TAP_TSK}'
  ]);

  let masterRenderedCount = 0;
  for (const code of CATEGORY_A_LOOP_CODES) {
    const payload = buildMindikPayload({
      activeCase,
      activeSuspect: null,
      suspectsList: [misba, rijal],
      template: { code, title: code },
      formValues: baseForm,
      archivedDocs: baseDocs
    });

    assert.equal(payload.TERSANGKA.length, 2, `${code}: harus punya 2 tersangka`);
    const item0 = payload.TERSANGKA[0];
    const item1 = payload.TERSANGKA[1];

    // Verifikasi seluruh alias pada item 0 (MISBA) & item 1 (MUH. RIJAL)
    for (const keyNo of ['NO_SP_TAP_TSK', 'NO_TAP_TSK', 'NOMOR_TAP_TSK', 'NO_STAP_TSK', 'NOMOR_STAP_TSK', 'NOMOR_SURAT']) {
      assert.equal(item0[keyNo], TAP_MISBA_NO, `${code}: item[0].${keyNo}`);
      assert.equal(item1[keyNo], TAP_RIJAL_NO, `${code}: item[1].${keyNo}`);
    }
    for (const keyTgl of ['TGL_SP_TAP_TSK', 'TGL_TAP_TSK', 'TANGGAL_TAP_TSK', 'TGL_STAP_TSK', 'TANGGAL_STAP_TSK', 'TANGGAL_SURAT']) {
      assert.equal(item0[keyTgl], TAP_MISBA_INDO, `${code}: item[0].${keyTgl}`);
      assert.equal(item1[keyTgl], TAP_RIJAL_INDO, `${code}: item[1].${keyTgl}`);
    }
    assert.equal(payload.NO_TAP_TSK_1, TAP_MISBA_NO, `${code}: NO_TAP_TSK_1`);
    assert.equal(payload.TGL_TAP_TSK_1, TAP_MISBA_INDO, `${code}: TGL_TAP_TSK_1`);
    assert.equal(payload.NO_TAP_TSK_2, TAP_RIJAL_NO, `${code}: NO_TAP_TSK_2`);
    assert.equal(payload.TGL_TAP_TSK_2, TAP_RIJAL_INDO, `${code}: TGL_TAP_TSK_2`);
    assert.ok(payload.RUJUKAN_TAP_TSK.includes(TAP_MISBA_NO) && payload.RUJUKAN_TAP_TSK.includes(TAP_RIJAL_NO), `${code}: RUJUKAN_TAP_TSK`);

    const synText = renderDocxFromBuffer(syntheticMultiDocxBuf, payload, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(synText), `${code}: ditemukan "Nomor : , tanggal ," pada render sintetik`);
    assert.ok(synText.includes(`${misba.nama}`) && synText.includes(TAP_MISBA_NO) && synText.includes(TAP_MISBA_INDO), `${code}: render sintetik wajib memuat TAP MISBA`);
    assert.ok(synText.includes(`${rijal.nama}`) && synText.includes(TAP_RIJAL_NO) && synText.includes(TAP_RIJAL_INDO), `${code}: render sintetik wajib memuat TAP RIJAL`);

    const masterText = tryRenderMasterDocx(code, payload, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    if (masterText !== null) {
      masterRenderedCount++;
      const tapLines = masterText
        .split('\n')
        .filter((line) => /Penetapan\s+Tersangka|Ketetapan\s+Tersangka/i.test(line));
      for (const line of tapLines) {
        assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(line), `${code} (master .docx): ditemukan "Nomor : , tanggal ," pada baris S.Tap.Tsk: "${line}"`);
      }
      if (code === 'SPDP_TSK') {
        assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(masterText), `SPDP_TSK (master .docx): tidak boleh ada "Nomor : , tanggal ,"`);
      }
      if (code !== 'PERMOHONAN_TAP_HENTI_SIDIK_RJ') {
        assert.ok(masterText.includes(TAP_MISBA_NO), `${code} (master .docx): harus memuat ${TAP_MISBA_NO}`);
        assert.ok(masterText.includes(TAP_MISBA_INDO), `${code} (master .docx): harus memuat ${TAP_MISBA_INDO}`);
        assert.ok(masterText.includes(TAP_RIJAL_NO), `${code} (master .docx): harus memuat ${TAP_RIJAL_NO}`);
        assert.ok(masterText.includes(TAP_RIJAL_INDO), `${code} (master .docx): harus memuat ${TAP_RIJAL_INDO}`);
      }
    }
  }

  for (const code of CATEGORY_A_NON_LOOP_CODES) {
    const payload = buildMindikPayload({
      activeCase,
      activeSuspect: null,
      suspectsList: [misba, rijal],
      template: { code, title: code },
      formValues: baseForm,
      archivedDocs: baseDocs
    });
    assert.ok(payload.NO_SP_TAP_TSK.includes(TAP_MISBA_NO) && payload.NO_SP_TAP_TSK.includes(TAP_RIJAL_NO), `${code}: root NO_SP_TAP_TSK harus memuat kedua nomor`);
    assert.ok(payload.TGL_SP_TAP_TSK.includes(TAP_MISBA_INDO) && payload.TGL_SP_TAP_TSK.includes(TAP_RIJAL_INDO), `${code}: root TGL_SP_TAP_TSK harus memuat kedua tanggal`);
    const masterText = tryRenderMasterDocx(code, payload, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
    if (masterText !== null) {
      masterRenderedCount++;
      assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(masterText), `${code} (master .docx): ditemukan "Nomor : , tanggal ,"`);
      assert.ok(masterText.includes(TAP_MISBA_NO) && masterText.includes(TAP_RIJAL_NO), `${code} (master .docx): harus memuat kedua nomor TAP`);
    }
  }

  // SPDP_KORWAS_PPNS_TSK_ORANG (terikat pada tersangka aktif, juga diuji pergantian 1 -> 2)
  {
    const pKorwas1 = buildMindikPayload({
      activeCase,
      activeSuspect: misba,
      suspectsList: [misba, rijal],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS Orang' },
      formValues: baseForm,
      archivedDocs: baseDocs
    });
    assert.equal(pKorwas1.NO_SP_TAP_TSK, TAP_MISBA_NO);
    assert.equal(pKorwas1.TGL_SP_TAP_TSK, TAP_MISBA_INDO);
    const pKorwas2 = buildMindikPayload({
      activeCase,
      activeSuspect: rijal,
      suspectsList: [misba, rijal],
      template: { code: 'SPDP_KORWAS_PPNS_TSK_ORANG', title: 'SPDP Korwas PPNS Orang' },
      formValues: baseForm,
      archivedDocs: baseDocs
    });
    assert.equal(pKorwas2.NO_SP_TAP_TSK, TAP_RIJAL_NO);
    assert.equal(pKorwas2.TGL_SP_TAP_TSK, TAP_RIJAL_INDO);
  }
  console.log(`PASS [2] Kategori A (${CATEGORY_A_LOOP_CODES.length + CATEGORY_A_NON_LOOP_CODES.length + 1} dokumen, ${masterRenderedCount} master .docx terverifikasi): 0 "Nomor : , tanggal ,", semua alias & indeks tepat.`);

  // =========================================================================
  // 3. UJI KATEGORI B — SELURUH 38 DOKUMEN INDIVIDUAL PER-TERSANGKA
  //    Target = MISBA -> ganti ke MUH. RIJAL (simulasi formValues basi MISBA!) -> ganti ke tanpa TAP
  // =========================================================================
  const CATEGORY_B_CODES = [
    'SPRIN_BAWA_TSK_DAN_BA',
    'SPRIN_BAWA_LEWAT_KAP',
    'PEMBERITAHUAN_TAP_TSK',
    'PEMBERITAHUAN_TAP_TSK_JPU',
    'SPRIN_KAP_DAN_BA',
    'SPGAS_KAP',
    'SPRIN_LEPAS_KAP_DAN_BA',
    'SPRIN_HAN_DAN_BA',
    'SPRIN_PANJANG_HAN_40_KN_DAN_BA',
    'SPRIN_PANJANG_HAN_30_KPN1_DAN_BA',
    'SPRIN_PANJANG_HAN_30_KPN2_DAN_BA',
    'SPRIN_KELUAR_HAN',
    'SPGL_TSK_1',
    'SPGL_TSK_2',
    'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
    'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
    'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
    'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
    'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
    'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
    'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
    'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
    'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
    'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
    'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
    'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
    'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
    'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
    'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
    'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
    'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
    'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
    'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
    'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
    'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
    'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
    'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
    'DAFTAR_PENCARIAN_ORANG_DPO'
  ];

  const ALL_ROOT_NO_ALIASES = ['NO_SP_TAP_TSK', 'NO_TAP_TSK', 'NOMOR_TAP_TSK', 'NO_STAP_TSK', 'NOMOR_STAP_TSK'];
  const ALL_ROOT_TGL_ALIASES = ['TGL_SP_TAP_TSK', 'TGL_TAP_TSK', 'TANGGAL_TAP_TSK', 'TGL_STAP_TSK', 'TANGGAL_STAP_TSK'];

  for (const code of CATEGORY_B_CODES) {
    // 3a. Target = MISBA
    const pMisba = buildMindikPayload({
      activeCase,
      activeSuspect: misba,
      suspectsList: [misba, rijal],
      template: { code, title: code },
      formValues: baseForm,
      archivedDocs: baseDocs
    });
    for (const k of ALL_ROOT_NO_ALIASES) {
      assert.equal(pMisba[k], TAP_MISBA_NO, `${code} [MISBA].${k}`);
    }
    for (const k of ALL_ROOT_TGL_ALIASES) {
      assert.equal(pMisba[k], TAP_MISBA_INDO, `${code} [MISBA].${k}`);
    }
    assert.equal(pMisba.TERSANGKA.length, 1, `${code} [MISBA]: loop TERSANGKA harus terisolasi 1 orang`);
    assert.equal(pMisba.TERSANGKA[0].NO_SP_TAP_TSK, TAP_MISBA_NO);
    assert.equal(pMisba.TERSANGKA[0].TGL_SP_TAP_TSK, TAP_MISBA_INDO);

    // 3b. Ganti target ke MUH. RIJAL (simulasikan formValues masih membawa nilai basi MISBA!)
    const staleFormFromMisba = {
      ...baseForm,
      NO_SP_TAP_TSK: TAP_MISBA_NO,
      no_sp_tap_tsk: TAP_MISBA_NO,
      NO_TAP_TSK: TAP_MISBA_NO,
      TGL_SP_TAP_TSK: TAP_MISBA_INDO,
      tgl_sp_tap_tsk: TAP_MISBA_INDO
    };
    const pRijal = buildMindikPayload({
      activeCase,
      activeSuspect: rijal,
      suspectsList: [misba, rijal],
      template: { code, title: code },
      formValues: staleFormFromMisba,
      archivedDocs: baseDocs
    });
    for (const k of ALL_ROOT_NO_ALIASES) {
      assert.equal(pRijal[k], TAP_RIJAL_NO, `${code} [RIJAL].${k} tidak boleh membocorkan TAP MISBA`);
    }
    for (const k of ALL_ROOT_TGL_ALIASES) {
      assert.equal(pRijal[k], TAP_RIJAL_INDO, `${code} [RIJAL].${k} tidak boleh membocorkan tgl MISBA`);
    }
    assert.equal(pRijal.TERSANGKA.length, 1);
    assert.equal(pRijal.TERSANGKA[0].NO_SP_TAP_TSK, TAP_RIJAL_NO);
    assert.equal(pRijal.TERSANGKA[0].TGL_SP_TAP_TSK, TAP_RIJAL_INDO);

    // 3c. Ganti target ke Tersangka tanpa TAP (sambil membawa formValues basi MISBA -> WAJIB kosong '', 0 kebocoran!)
    const pNoTap = buildMindikPayload({
      activeCase: { ...activeCase, tersangka_list: [misba, rijal, suspectNoTap] },
      activeSuspect: suspectNoTap,
      suspectsList: [misba, rijal, suspectNoTap],
      template: { code, title: code },
      formValues: staleFormFromMisba,
      archivedDocs: baseDocs
    });
    for (const k of ALL_ROOT_NO_ALIASES) {
      assert.equal(pNoTap[k], '', `${code} [TANPA TAP].${k} wajib kosong tanpa kebocoran silang`);
    }
    for (const k of ALL_ROOT_TGL_ALIASES) {
      assert.equal(pNoTap[k], '', `${code} [TANPA TAP].${k} wajib kosong tanpa kebocoran silang`);
    }
  }
  console.log(`PASS [3] Kategori B (${CATEGORY_B_CODES.length} dokumen individual): pindah MISBA -> MUH. RIJAL -> Tanpa TAP 100% sinkron, 0 kebocoran silang.`);

  // =========================================================================
  // 4. UJI FORMAT ARSIP LEGACY (STAP_TSK, S-4, judul, form_values, stale ter-* ID, NIK, nama dasar unik, 1-tersangka fallback)
  // =========================================================================
  {
    const legacyCase = {
      ...activeCase,
      id: 'CASE-LEGACY-TAP-01',
      tersangka_list: [misba, rijal],
      references: { terlapor_list: [], tersangka_list: [misba, rijal] }
    };

    // Legacy doc 1: kode 'STAP_TSK', nomor di form_values.NO_STAP_TSK, tanggal di metadata.tanggal_surat,
    // ID target stale 'ter-1710000001-1' (ID Terlapor lama!), cocok via NIK eksak & nama dasar 'MISBA'
    const legacyDocMisba = {
      id: 'doc-leg-misba',
      case_id: legacyCase.id,
      template_code: 'STAP_TSK',
      doc_number: 'S.Tap/..../XII/2026', // placeholder di root -> harus fallback ke form_values!
      metadata: {
        tanggal_surat: '2026-12-28',
        target_subject_id: 'ter-1710000001-1',
        target_suspect_nik: misba.nik
      },
      form_values: {
        NO_STAP_TSK: TAP_MISBA_NO,
        NAMA_TERSANGKA: '  misba  '
      },
      created_at: '2026-12-28T08:00:00Z'
    };

    // Legacy doc 2: kode 'S-4' / judul 'Penetapan Tersangka', nomor di document_number, tanggal di form_values.TGL_TAP_TSK,
    // tanpa ID, nama memakai 'Als.' & spasi berlebih ('  MUH.   RIJAL  Als.  RIJAL Bin MANSUR ')
    const legacyDocRijal = {
      id: 'doc-leg-rijal',
      case_id: legacyCase.id,
      template_code: 'S-4',
      doc_title: 'Surat Ketetapan Penetapan Tersangka',
      document_number: TAP_RIJAL_NO,
      form_values: {
        TGL_TAP_TSK: '2026-12-29',
        NAMA_TERSANGKA: '  MUH.   RIJAL  Als.  RIJAL Bin MANSUR '
      },
      created_at: '2026-12-29T08:00:00Z'
    };

    // Legacy doc 3: kode kosong tapi judul 'Penetapan Tersangka' (tes pengenalan judul)
    assert.equal(isTapTskDocument({ template_code: '', doc_title: 'Surat Penetapan Tersangka' }), true);
    assert.equal(isTapTskDocument({ template_code: 'S-4', doc_title: '' }), true);
    assert.equal(isTapTskDocument({ template_code: 'STAP_TSK', doc_title: '' }), true);
    assert.equal(isTapTskDocument({ template_code: 'S-4.1', doc_title: 'Pemberitahuan Penetapan Tersangka' }), false);
    assert.equal(isTapTskDocument({ template_code: 'S-4.3', doc_title: 'Pencabutan Penetapan Tersangka' }), false);

    const legDocs = [sprinSidik, spgasSidik, legacyDocMisba, legacyDocRijal];
    const legMap = buildCaseTapTskMap([misba, rijal], legDocs, legacyCase, {});
    assert.equal(legMap.allResolved, true);
    assert.equal(legMap.list[0].docNo, TAP_MISBA_NO, 'Legacy MISBA via STAP_TSK + form_values.NO_STAP_TSK + stale ter-id/NIK');
    assert.equal(legMap.list[0].formattedDate, TAP_MISBA_INDO);
    assert.equal(legMap.list[1].docNo, TAP_RIJAL_NO, 'Legacy RIJAL via S-4 + document_number + nama Als./spasi');
    assert.equal(legMap.list[1].formattedDate, TAP_RIJAL_INDO);

    // Uji SPDP_TSK dengan arsip legacy di atas
    const legSpdp = buildMindikPayload({
      activeCase: legacyCase,
      suspectsList: [misba, rijal],
      template: { code: 'SPDP_TSK', title: 'SPDP tersangka' },
      formValues: baseForm,
      archivedDocs: legDocs
    });
    assert.equal(legSpdp.TERSANGKA[0].NO_SP_TAP_TSK, TAP_MISBA_NO);
    assert.equal(legSpdp.TERSANGKA[0].TGL_SP_TAP_TSK, TAP_MISBA_INDO);
    assert.equal(legSpdp.TERSANGKA[1].NO_SP_TAP_TSK, TAP_RIJAL_NO);
    assert.equal(legSpdp.TERSANGKA[1].TGL_SP_TAP_TSK, TAP_RIJAL_INDO);

    // Uji Prioritas 4a: fallback properti tap_tsk_no / tap_tsk_tgl pada objek tersangka
    const propSuspect = { id: createSuspectId(), nama: 'Tersangka Properti', tap_tsk_no: 'S.Tap.Tsk/99/XII/2026', tap_tsk_tgl: '2026-12-30' };
    const propRes = resolveSuspectTapTskInfo(propSuspect, [], { id: 'CASE-PROP-01', tersangka_list: [propSuspect] }, {});
    assert.equal(propRes.found, true);
    assert.equal(propRes.source, 'suspect_prop');
    assert.equal(propRes.docNo, 'S.Tap.Tsk/99/XII/2026');
    assert.equal(propRes.formattedDate, '30 Desember 2026');

    // Uji Prioritas 4b: arsip tunggal tanpa ID/nama target HANYA berlaku pada perkara 1 tersangka
    const singleLegacyDoc = {
      id: 'doc-single-legacy',
      case_id: 'CASE-SINGLE-01',
      template_code: 'TAP_TSK',
      doc_number: 'S.Tap.Tsk/77/XII/2026',
      tanggal_surat: '2026-12-25',
      created_at: '2026-12-25T08:00:00Z'
    };
    const singleCase = { id: 'CASE-SINGLE-01', tersangka_list: [misba] };
    const singleRes = resolveSuspectTapTskInfo(misba, [singleLegacyDoc], singleCase, {});
    assert.equal(singleRes.found, true);
    assert.equal(singleRes.source, 'single_case_legacy');
    assert.equal(singleRes.docNo, 'S.Tap.Tsk/77/XII/2026');
    assert.equal(singleRes.formattedDate, '25 Desember 2026');

    // Pada perkara 2 tersangka, arsip tanpa ID/nama target TIDAK BOLEH jatuh ke salah satu tersangka
    const twoCase = { id: 'CASE-SINGLE-01', tersangka_list: [misba, rijal] };
    const twoRes = resolveSuspectTapTskInfo(misba, [singleLegacyDoc], twoCase, {});
    assert.equal(twoRes.found, false, 'Perkara 2 tersangka tidak boleh fallback buta ke arsip tanpa ID/nama');

    console.log('PASS [4] Format arsip legacy (STAP_TSK, S-4, judul, form_values, stale ID, NIK, nama Als./dasar unik, 1-tsk fallback) lulus.');
  }

  // =========================================================================
  // 5. UJI E2E generateDocxBlob (SPDP_TSK multi-tersangka & SP.Kap individual + anti-overwrite)
  // =========================================================================
  {
    const spdpSynBuf = buildMinimalSyntheticDocxBuffer([
      '{#TERSANGKA}{NO}. {NAMA_TERSANGKA} — Nomor : {NO_SP_TAP_TSK}, tanggal {TGL_SP_TAP_TSK}, alias {NO_TAP_TSK} ({TANGGAL_TAP_TSK}){/TERSANGKA}'
    ]);
    const kapSynBuf = buildMinimalSyntheticDocxBuffer([
      'Tersangka: {NAMA_TERSANGKA} — S.Tap.Tsk Nomor : {NO_SP_TAP_TSK}, tanggal {TGL_SP_TAP_TSK} | {NO_TAP_TSK} | {TGL_TAP_TSK} | {NO_STAP_TSK} | {TGL_STAP_TSK}'
    ]);

    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      const u = String(url);
      const buf = u.includes('SPDP_TSK') ? spdpSynBuf : kapSynBuf;
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
      };
    };
    try {
      // 5a. E2E SPDP_TSK dengan 2 tersangka + __SELECTED_SUBJECTS__ (reproduksi tepat alur UI MindikGeneratorView!)
      //     sekaligus menguji anti-overwrite kunci kosong & lowercase basi
      const blobSpdp = await generateDocxBlob({
        template: { code: 'SPDP_TSK', title: 'SPDP Tersangka', file_path: 'http://127.0.0.1:5199/SPDP_TSK.docx' },
        activeCase,
        activeSuspect: misba,
        suspectsList: [misba, rijal],
        formValues: {
          ...baseForm,
          no_sp_tap_tsk: '',
          tgl_sp_tap_tsk: '',
          __SELECTED_SUBJECTS__: [
            { ...misba, _category: 'TERSANGKA' },
            { ...rijal, _category: 'TERSANGKA' }
          ]
        },
        archivedDocs: baseDocs
      });
      assert.equal(blobSpdp.hasPhysicalFile, true);
      const spdpXmlText = extractXmlText(new PizZip(Buffer.from(await blobSpdp.blob.arrayBuffer())));
      assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(spdpXmlText), `E2E SPDP_TSK tidak boleh memuat "Nomor : , tanggal ,": ${spdpXmlText}`);
      assert.ok(spdpXmlText.includes(`MISBA Bin NAWIR AWING`) && spdpXmlText.includes(TAP_MISBA_NO) && spdpXmlText.includes(TAP_MISBA_INDO));
      assert.ok(spdpXmlText.includes(`MUH. RIJAL Alias RIJAL Bin MANSUR`) && spdpXmlText.includes(TAP_RIJAL_NO) && spdpXmlText.includes(TAP_RIJAL_INDO));

      // 5a-2. Uji SPDP_TSK via buildMindikPayload dengan __SELECTED_SUBJECTS__ + render master .docx asli
      const spdpWithSelected = buildMindikPayload({
        activeCase,
        activeSuspect: misba,
        suspectsList: [misba, rijal],
        template: { code: 'SPDP_TSK', title: 'SPDP Tersangka' },
        formValues: {
          ...baseForm,
          __SELECTED_SUBJECTS__: [
            { ...misba, _category: 'TERSANGKA' },
            { ...rijal, _category: 'TERSANGKA' }
          ]
        },
        archivedDocs: baseDocs
      });
      assert.equal(spdpWithSelected.TERSANGKA.length, 2);
      assert.equal(spdpWithSelected.TERSANGKA[0].NO_SP_TAP_TSK, TAP_MISBA_NO);
      assert.equal(spdpWithSelected.TERSANGKA[0].TGL_SP_TAP_TSK, TAP_MISBA_INDO);
      assert.equal(spdpWithSelected.TERSANGKA[1].NO_SP_TAP_TSK, TAP_RIJAL_NO);
      assert.equal(spdpWithSelected.TERSANGKA[1].TGL_SP_TAP_TSK, TAP_RIJAL_INDO);
      const spdpMasterSelectedText = tryRenderMasterDocx('SPDP_TSK', spdpWithSelected, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml);
      if (spdpMasterSelectedText !== null) {
        assert.ok(!/Nomor\s*:\s*,\s*tanggal\s*,/i.test(spdpMasterSelectedText), 'Master SPDP_TSK dengan __SELECTED_SUBJECTS__ tidak boleh mencetak "Nomor : , tanggal ,"');
        assert.ok(spdpMasterSelectedText.includes(TAP_MISBA_NO) && spdpMasterSelectedText.includes(TAP_MISBA_INDO));
        assert.ok(spdpMasterSelectedText.includes(TAP_RIJAL_NO) && spdpMasterSelectedText.includes(TAP_RIJAL_INDO));
      }

      // 5b. E2E SP.Kap target = MUH. RIJAL walau formValues membawa nilai basi milik MISBA
      const blobKapRijal = await generateDocxBlob({
        template: { code: 'SPRIN_KAP_DAN_BA', title: 'Sprin Kap dan BA', file_path: 'http://127.0.0.1:5199/SPRIN_KAP.docx' },
        activeCase,
        activeSuspect: rijal,
        suspectsList: [misba, rijal],
        formValues: { ...baseForm, NO_SP_TAP_TSK: TAP_MISBA_NO, TGL_SP_TAP_TSK: TAP_MISBA_INDO },
        archivedDocs: baseDocs
      });
      const kapXmlText = extractXmlText(new PizZip(Buffer.from(await blobKapRijal.blob.arrayBuffer())));
      assert.ok(kapXmlText.includes(TAP_RIJAL_NO) && kapXmlText.includes(TAP_RIJAL_INDO), `E2E SP.Kap Rijal harus memuat TAP Rijal: ${kapXmlText}`);
      assert.ok(!kapXmlText.includes(TAP_MISBA_NO), `E2E SP.Kap Rijal tidak boleh bocor TAP Misba: ${kapXmlText}`);
    } finally {
      globalThis.fetch = origFetch;
    }
    console.log('PASS [5] E2E generateDocxBlob (SPDP_TSK multi-tersangka & SP.Kap individual + anti-overwrite): 0 "Nomor : , tanggal ,", 0 kebocoran silang.');
  }

  console.log('\nSEMUA 5 SKENARIO UJI SINKRONISASI S.TAP.TSK LINTAS MINDIK LULUS (PASS).');
} finally {
  await server.close();
}
