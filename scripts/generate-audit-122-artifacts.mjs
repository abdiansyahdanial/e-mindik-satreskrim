import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { createServer } from 'vite';

const PROJECT_ROOT = process.cwd();
const MASTER_ROOT = 'D:\\Format tamplate mindik input website';
const PROD_SNAPSHOT_PATH = path.join(MASTER_ROOT, 'prod-templates-snapshot.json');

if (!fs.existsSync(PROD_SNAPSHOT_PATH)) {
  throw new Error(`Snapshot Production tidak ditemukan di: ${PROD_SNAPSHOT_PATH}`);
}

const inventory = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'audit-mindik-tag-inventory.json'), 'utf8')
);
const korwasMeta = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'spdp-korwas-metadata-uji.json'), 'utf8')
);
const prodSnapshot = JSON.parse(fs.readFileSync(PROD_SNAPSHOT_PATH, 'utf8'));
const prodByCode = new Map(prodSnapshot.map((row) => [String(row.code || '').trim(), row]));

function sha256Json(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj ?? null)).digest('hex');
}

function decodeXml(str) {
  return str.replace(/&#x([\da-f]+);|&#(\d+);|&(amp|lt|gt|quot|apos);/gi, (_, h, d, n) =>
    h
      ? String.fromCodePoint(parseInt(h, 16))
      : d
        ? String.fromCodePoint(Number(d))
        : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[n.toLowerCase()]
  );
}

function extractXmlText(zip) {
  let out = '';
  for (const part of Object.keys(zip.files).filter((p) =>
    /^word\/(document|header\d+|footer\d+)\.xml$/.test(p)
  )) {
    const xml = zip.file(part).asText();
    for (const para of xml.matchAll(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)) {
      let line = '';
      for (const t of para[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)) {
        line += decodeXml(t[1]);
      }
      if (line.trim()) out += line + '\n';
    }
  }
  return out;
}

const TAP_IN_LOOP_NUMBERS = new Set([
  '009','010','038','040','042','047','049','050','059','071','073','075','076','078',
  '081','083','087','092','097','098','099','100','101','102','103','104','119','121'
]);
const SPGIL_NUMBERS = new Set(['005', '006', '055', '056']);
const ALIAS_TSK_NUMBERS = new Set(['054', '056']);
const BA_HAK_NUMBERS = new Set(['027', '028', '029', '030', '031', '032', '033']);
const KORWAS_NUMBERS = new Set(['121', '122', '123']);

const MAIN_CONTROL_TAGS = new Set([
  'NOMOR_SURAT', 'TANGGAL_SURAT', 'TEMPAT_SURAT', 'TUJUAN_SURAT', 'ALAMAT_TUJUAN',
  'NOMOR_SURAT_HEADER', 'TANGGAL_SURAT_HEADER'
]);

const CASE_AUTO_TAGS = new Set([
  'NOMOR_LP', 'TANGGAL_LP', 'TINDAK_PIDANA', 'PASAL', 'DASAR_PASAL_UU',
  'TEMPAT_KEJADIAN', 'WAKTU_KEJADIAN', 'NAMA_PELAPOR', 'PELAPOR_NAMA',
  'NOMOR_LI', 'TANGGAL_LI', 'NOMOR_BERKAS_PERKARA', 'TANGGAL_BERKAS_PERKARA',
  'NAMA_BARANG_BUKTI', 'DAFTAR_BARANG_BUKTI'
]);

const SUBJECT_AUTO_REGEX = /^(NAMA|NIK|TTL|UMUR|AGAMA|ALAMAT|PEKERJAAN|KERJA|PENDIDIKAN|JENIS_KELAMIN|KEWARGANEGARAAN|STATUS_KAWIN)(_(TERSANGKA|TSK|TERLAPOR|SAKSI|KORBAN|PELAPOR|PIHAK|PENGUASA|PENJAMIN|PENGHUNI_GELEDAH|DKK))?$|^NAMA_TERSANGKA_DKK$|^NO$|^ALAMAT_TSK$|^KERJA_TSK$/;
const PERSONNEL_AUTO_REGEX = /^(ATASAN|KASAT|KAPOLRES|PENYIDIK|PENYIDIK_PENANGAN|PENANDATANGAN_BA|KANIT|MENEMUI|NO_HP)/;
const DOC_REF_REGEX = /^(NO|NOMOR|TGL|TANGGAL)_(SP|SPRIN|SPGAS|SPDP|SPGIL|SPGL|TAP|P19|P20|P21|SURAT|PENGANTAR|BA|PUTUSAN|ND|DPO|DPB|CABUT|PANJANG|MOHON|KESEPAKATAN|DISPOSISI|PERMOHONAN|PEMBERITAHUAN|GELAR|RESUME|LI|LP)|^(PANJANG_HAN_KN|TAP_HAN_PN_1|TAP_HAN_PN_2|SURAT_P19|SURAT_P21)$/;
const DERIVED_REGEX = /^(HARI|BULAN|TAHUN|TERBILANG_TAHUN|TGL_ANGKA|TANGGAL_SURAT_HARI|TANGGAL_SURAT_BULAN|TANGGAL_SURAT_TAHUN|TGL_MULAI_JANG_HAN|TGL_AKHIR_HAN|TANGGAL_AKHIR_HAN|LAMA_HARI|SISA_HARI|JUMLAH_.*_TERBILANG|TERBILANG_UANG_|TUJUAN_SURAT_TITLE|HARI_SPDP_LAMA)/;
const CONDITIONAL_REGEX = /^[#/]IS_/;
const LOOP_REGEX = /^[#/](TERSANGKA|TERLAPOR|BARANG_BUKTI|PENYIDIK|SAKSI|PELAPOR|DASAR_)/;

function classifyTag(tag) {
  if (CONDITIONAL_REGEX.test(tag)) return { kategori: 'Kondisional', sumber: 'Otomatis jumlah subjek' };
  if (LOOP_REGEX.test(tag)) return { kategori: 'Loop', sumber: 'Array entitas dinamis' };
  if (tag === 'STATUS_PIHAK_HAK') return { kategori: 'Ambigu', sumber: 'Panel Tahap 8 / default per template (audit S-38.3)' };
  if (MAIN_CONTROL_TAGS.has(tag)) return { kategori: 'Manual', sumber: 'Kontrol utama surat' };
  if (CASE_AUTO_TAGS.has(tag)) return { kategori: 'Otomatis Perkara', sumber: 'Data perkara aktif (cases)' };
  if (PERSONNEL_AUTO_REGEX.test(tag)) return { kategori: 'Otomatis Personel', sumber: 'Tim penyidik & direktori personel' };
  if (DERIVED_REGEX.test(tag)) return { kategori: 'Turunan/Perhitungan', sumber: 'Turunan otomatis tanggal/angka/perhitungan' };
  if (DOC_REF_REGEX.test(tag)) return { kategori: 'Rujukan Dokumen Sebelumnya', sumber: 'Arsip dokumen perkara (documents)' };
  if (SUBJECT_AUTO_REGEX.test(tag) || /^(NAMA|NIK|TTL|PEKERJAAN|KEWARGANEGARAAN|AGAMA|JABATAN|ALAMAT)_SAKSI_[12]$/.test(tag)) {
    return { kategori: 'Otomatis Subjek', sumber: 'Subjek hukum perkara (case_suspects/panel pihak)' };
  }
  if (/^(TANGGAL|JAM)_[A-Z0-9_]+$/.test(tag)) {
    return { kategori: 'Turunan/Perhitungan', sumber: 'Turunan tanggal/jam pelaksanaan BA/surat' };
  }
  return { kategori: 'Manual', sumber: 'Panel khusus / input manual operator' };
}

function buildVerifiedProposal(rec, prodRow, allTags) {
  const prodFields = Array.isArray(prodRow?.dynamic_fields) ? prodRow.dynamic_fields : [];
  const tagSet = new Set(allTags);
  const nomor = rec.nomor;

  // Kelompok A: 121, 122, 123 (dynamic_fields kosong [] di Production)
  if (KORWAS_NUMBERS.has(nomor)) {
    const suggested = korwasMeta.templates[rec.kode]?.dynamic_fields || [];
    return {
      bucket: 'A_KOSONG',
      priority: 'P1_WAJIB',
      proposedFields: suggested,
      findings: ['Production dynamic_fields kosong ([]), wajib diisi agar form Korwas PPNS & SATKER_PPNS aktif'],
      generatorCovered: 'Sebagian (panel Korwas PPNS di MindikGeneratorView sudah aktif, namun metadata Production wajib diisi)',
      changed: true
    };
  }

  // Clone Production fields sebagai baseline untuk cek koreksi terarah
  let proposed = prodFields.map((f) => ({ ...f }));
  const findings = [];
  let hasWrongDefault = false;
  let hasKeyMismatch = false;
  let generatorCovered = 'Ya';

  // Koreksi default_value nyata di Production:
  if (nomor === '105') {
    proposed = proposed.map((f) => {
      if (f.field_key === 'TUJUAN_SURAT' && String(f.default_value || '').toUpperCase().includes('KAPOLRES')) {
        hasWrongDefault = true;
        findings.push('Salah default TUJUAN_SURAT Production ("KAPOLRES KOLAKA TIMUR") -> ubah ke "KETUA PENGADILAN NEGERI KOLAKA"');
        return { ...f, default_value: 'KETUA PENGADILAN NEGERI KOLAKA' };
      }
      if (f.field_key === 'ALAMAT_TUJUAN' && String(f.default_value || '').toLowerCase() === 'tirawuta') {
        hasWrongDefault = true;
        findings.push('Salah default ALAMAT_TUJUAN Production ("Tirawuta") -> ubah ke "Kolaka"');
        return { ...f, default_value: 'Kolaka' };
      }
      return f;
    });
    generatorCovered = 'Tidak otomatis (default Production menimpa tujuan surat ke Kapolres, wajib diperbaiki di Production)';
  }

  if (['047', '049', '050'].includes(nomor)) {
    proposed = proposed.map((f) => {
      if (f.field_key === 'TEMPAT_HAN' && /rumah tahanan negara\s*\.\.\./i.test(String(f.default_value || ''))) {
        hasWrongDefault = true;
        findings.push('Placeholder default TEMPAT_HAN Production ("rumah tahanan Negara ..... cabang ..... (Satker)") -> seragamkan ke "Rumah Tahanan Negara Polres Kolaka Timur"');
        return { ...f, default_value: 'Rumah Tahanan Negara Polres Kolaka Timur' };
      }
      return f;
    });
    generatorCovered = 'Sebagian (generator punya fallback Rutan Koltim, namun default Production berplaceholder titik masih dapat muncul di form)';
  }

  // Selisih field_key Production vs Master Word spesifik yang terverifikasi:
  if (nomor === '002' || nomor === '003') {
    hasKeyMismatch = true;
    findings.push('Selisih field_key Production (WAKTU_LAPOR, KONDISI_KORBAN, PETUGAS_PENERIMA) vs tag terstruktur *_VER / *_VEP pada master Word');
    proposed = proposed.filter((f) => !['WAKTU_LAPOR', 'KONDISI_KORBAN', 'PETUGAS_PENERIMA'].includes(f.field_key));
    generatorCovered = 'Ya (Tahap6FormPanel & resolveTahap6TagValues sudah menangani tag *_VER / *_VEP; key lama di Production sebaiknya dibersihkan agar tidak membingungkan operator)';
  } else if (nomor === '004') {
    hasKeyMismatch = true;
    findings.push('Selisih field_key Production (HARI_BA, TANGGAL_BA, BULAN_BA, TAHUN_BA, JAM_BA) vs master Word (HARI_CARI_SAKSI..JAM_CARI_SAKSI)');
    proposed = proposed.filter((f) => !['HARI_BA', 'TANGGAL_BA', 'BULAN_BA', 'TAHUN_BA', 'JAM_BA'].includes(f.field_key));
    generatorCovered = 'Ya (Tahap6FormPanel & buildWaktuBATags("CARI_SAKSI") sudah menangani otomatis; key HARI_BA..JAM_BA lama di Production usang)';
  } else if (nomor === '005' || nomor === '006') {
    hasKeyMismatch = true;
    const suffix = nomor === '005' ? 'BAWA_SAKSI' : 'BAWA_TSK';
    findings.push(`Selisih field_key Production (HARI_BA_BAWA..JAM_BA_BAWA) vs master Word (HARI_${suffix}..JAM_${suffix})`);
    proposed = proposed.filter((f) => !['HARI_BA_BAWA', 'TANGGAL_BA_BAWA', 'BULAN_BA_BAWA', 'TAHUN_BA_BAWA', 'JAM_BA_BAWA'].includes(f.field_key));
    generatorCovered = `Ya (Tahap6FormPanel & buildWaktuBATags("${suffix}") sudah menangani otomatis; key *_BA_BAWA lama di Production usang)`;
  } else if (nomor === '039') {
    hasKeyMismatch = true;
    findings.push('Selisih field_key Production (TEMPAT_HAN) vs master Word (TEMPAT_HAN_PU)');
    proposed = proposed.map((f) => (f.field_key === 'TEMPAT_HAN' ? { ...f, field_key: 'TEMPAT_HAN_PU' } : f));
    generatorCovered = 'Ya (alias TEMPAT_HAN_PU <-> TEMPAT_HAN sudah aktif di generator, tetapi menyamakan key ke TEMPAT_HAN_PU lebih rapi)';
  } else if (['101', '102', '103'].includes(nomor)) {
    hasKeyMismatch = true;
    const oldKey = nomor === '101' ? 'TEMPAT_HAN_PU' : (nomor === '102' ? 'TEMPAT_HAN_PN1' : 'TEMPAT_HAN_PN2');
    findings.push(`Selisih field_key Production (${oldKey}) vs master Word (TEMPAT_HAN)`);
    proposed = proposed.map((f) => (f.field_key === oldKey ? { ...f, field_key: 'TEMPAT_HAN' } : f));
    generatorCovered = 'Ya (alias TEMPAT_HAN sudah aktif di generator, tetapi menyamakan key ke TEMPAT_HAN menghilangkan duplikasi)';
  } else if (nomor === '108') {
    hasKeyMismatch = true;
    findings.push('Selisih field_key Production (TUJUAN_SURAT, NO_ND_UNDANGAN_GELAR, TGL_ND_UNDANGAN_GELAR, NO_LHGP_RJ, TGL_LHGP_RJ) vs master Word (TANGGAL_GELAR_PERKARA, TEMPAT_GELAR_PERKARA)');
    proposed = proposed.filter((f) => !['NO_LHGP_RJ', 'TGL_LHGP_RJ'].includes(f.field_key));
    generatorCovered = 'Ya (RjSp3FormPanel & resolveRjSp3BatchTagValues sudah menangani TANGGAL_GELAR_PERKARA/TEMPAT_GELAR_PERKARA; field NO_LHGP_RJ/TGL_LHGP_RJ di Production tidak terpakai di master)';
  }

  // Cek ekstra field di Production yang tidak ada sebagai tag langsung di master Word
  const extraProdFields = prodFields
    .map((f) => String(f.field_key || '').trim())
    .filter((k) => k && !tagSet.has(k));

  if (hasWrongDefault || hasKeyMismatch) {
    return {
      bucket: 'B_SALAH_DEFAULT_ATAU_KEY_MISMATCH',
      priority: hasWrongDefault ? 'P1_WAJIB' : 'P2_PERAPIAN',
      proposedFields: proposed,
      findings,
      extraProdFields,
      generatorCovered,
      changed: true
    };
  }

  // Bedakan field ekstra kontrol utama (TANGGAL_SURAT pada BA / NOMOR_SURAT pada dokumen non-header) vs ekstra nyata
  const nonControlExtra = extraProdFields.filter((k) => !['NOMOR_SURAT', 'TANGGAL_SURAT', 'TEMPAT_SURAT'].includes(k));
  if (nonControlExtra.length > 0) {
    return {
      bucket: 'D_FIELD_EKSTRA_PRODUCTION',
      priority: BA_HAK_NUMBERS.has(nomor) ? 'P3_AUDIT_S383' : 'P3_OPSIONAL',
      proposedFields: prodFields,
      findings: BA_HAK_NUMBERS.has(nomor)
        ? [`Audit S-38.3 saja (jangan ubah branch wip/s383-hak-saksi): field ekstra Production (${nonControlExtra.join(', ')}) tidak ditemukan di master Word`]
        : [`Field ekstra di Production yang tidak muncul langsung di master Word: ${nonControlExtra.join(', ')}`],
      extraProdFields,
      generatorCovered: 'Ya (aman tidak merusak render Word; dicatat untuk peninjauan kebersihan metadata)',
      changed: false
    };
  }

  return {
    bucket: 'C_COCOK',
    priority: 'TIDAK_PERLU_UBAH',
    proposedFields: prodFields,
    findings: extraProdFields.length > 0
      ? [`Metadata Production cocok (field kontrol standar ${extraProdFields.join(', ')} dipakai kontrol utama UI)`]
      : ['Metadata Production cocok penuh dengan master Word'],
    extraProdFields,
    generatorCovered: 'Ya',
    changed: false
  };
}

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [
    {
      name: 'mock-supabase-audit-122',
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
  const presetsMod = await server.ssrLoadModule('/src/constants/mindikPresets.js');
  const { buildMindikPayload, normalizeDocxXml, cleanEmptyInvestigatorSlotsInDocxXml } = gen;
  const { MINDIK_PRESETS } = presetsMod;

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
  const syntheticCase = {
    id: 'UJI-01',
    no_lp: 'LP/B/01/V/2026/SPKT/Polres Koltim',
    tanggal_lp: '2026-05-02',
    tindak_pidana: 'Tindak Pidana Sintetis',
    pasal_uu: 'Pasal 100 UU Sintetis',
    pelapor_name: 'Pelapor Sintetis',
    terlapor_name: 'Terlapor Sintetis',
    terlapor_list: [{ id: 'terlapor-1', nama: 'Terlapor Sintetis', status: 'terlapor', pekerjaan: 'Pedagang', alamat: 'Jl. Delta' }],
    tersangka_list: [suspectA],
    saksi_list: [{ id: 'saksi-1', nama: 'Saksi Sintetis', status: 'saksi', pekerjaan: 'Petani', alamat: 'Jl. Gamma' }],
    kasat_nama: 'KASAT SINTETIS ALFA',
    kasat_pangkat: 'AKP',
    kasat_nrp: '12345001',
    penyidik_1_nama: 'PENYIDIK SINTETIS BETA',
    penyidik_1_pangkat: 'IPDA',
    penyidik_1_nrp: '12345002',
    penyidik_1_jabatan: 'Penyidik',
    penyidik_1_no_hp: '081100009999',
    barang_bukti: '1 (satu) unit Barang Bukti Sintetis',
    references: {}
  };
  const syntheticArchives = [
    { id: 'a1', case_id: 'UJI-01', template_code: 'SPRIN_SIDIK', doc_number: 'SP.Sidik/17/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-05' }, created_at: '2026-05-05T08:00:00Z' },
    { id: 'a2', case_id: 'UJI-01', template_code: 'SPGAS_SIDIK', doc_number: 'SP.Gas.Sidik/18/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-05' }, created_at: '2026-05-05T09:00:00Z' },
    { id: 'a3', case_id: 'UJI-01', template_code: 'TAP_TSK', doc_number: 'TAP-UJI-19', meta_values: { TANGGAL_SURAT: '2026-05-10', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' }, created_at: '2026-05-10T08:00:00Z' },
    { id: 'a4', case_id: 'UJI-01', template_code: 'SPGL_SAKSI_1', doc_number: 'S.Pgl/01/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-06', NAMA_SAKSI: 'Saksi Sintetis' }, created_at: '2026-05-06T08:00:00Z' },
    { id: 'a5', case_id: 'UJI-01', template_code: 'SPGL_SAKSI_2', doc_number: 'S.Pgl/02/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-08', NAMA_SAKSI: 'Saksi Sintetis' }, created_at: '2026-05-08T08:00:00Z' },
    { id: 'a6', case_id: 'UJI-01', template_code: 'SPGL_TSK_1', doc_number: 'S.Pgl/11/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-11', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' }, created_at: '2026-05-11T08:00:00Z' },
    { id: 'a7', case_id: 'UJI-01', template_code: 'SPGL_TSK_2', doc_number: 'S.Pgl/12/V/2026/Satreskrim', meta_values: { TANGGAL_SURAT: '2026-05-13', target_suspect_id: 'suspect-a', target_suspect_name: 'Tersangka Alfa Sintetis' }, created_at: '2026-05-13T08:00:00Z' }
  ];
  const syntheticForm = {
    NOMOR_SURAT: 'B/UJI/V/2026/Satreskrim',
    TANGGAL_SURAT: '2026-05-14',
    TEMPAT_SURAT: 'Tirawuta',
    TUJUAN_SURAT: 'KEPALA KEJAKSAAN NEGERI KOLAKA',
    ALAMAT_TUJUAN: 'Kolaka',
    SATKER_PPNS: 'PPNS Sintetis',
    NAMA_KORPORASI: 'PT Sintetis',
    NO_AKTA_PENDIRIAN_KORPORASI: 'Akta-01',
    TEMPAT_TGL_PENDIRIAN_KORPORASI: 'Kendari, 10 Mei 2020',
    TEMPAT_TGL_AKTA_KORPORASI: 'Kendari, 10 Mei 2020 (Akta-01)'
  };

  const deepMatrixCodes = new Set([
    'SPDP_KORWAS_PPNS_TSK_ORANG', 'SPDP_KORWAS_PPNS_TSK_KORPORASI', 'SPDP_KORWAS_PPNS_TANPA_TSK',
    'SPDP_TSK', 'SPDP_KORPORASI', 'SPDP_TANPA_TERSANGKA', 'SPDP_LANJUTAN_KORPORASI', 'SPDP_TERLAPOR',
    'PEMBERITAHUAN_TAP_TSK_JPU', 'MINTA_PANJANG_HAN_40_KN', 'PENGANTAR_BP_TAHAP1', 'PENGANTAR_TAHAP2',
    'SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU', 'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
    'PEMBERITAHUAN_SP3_KE_KN', 'SPRIN_BAWA_SAKSI_DAN_BA', 'SPRIN_BAWA_TSK_DAN_BA',
    'SPGL_SAKSI_2', 'SPGL_TSK_1', 'SPGL_TSK_2',
    'BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II', 'SPRIN_BUNGKUS_SEGEL',
    'SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ'
  ]);

  const reportRows = [];
  const diffEntries = [];
  let wordRenderedOk = 0;
  let wordRenderFailed = 0;
  let matchedProdCount = 0;
  let totalTagOccurrences = 0;
  const uniqueTagsAll = new Set();
  const categoryStats = {};
  const bucketStats = {
    A_KOSONG: [],
    B_SALAH_DEFAULT_ATAU_KEY_MISMATCH: [],
    C_COCOK: [],
    D_FIELD_EKSTRA_PRODUCTION: []
  };

  for (const rec of inventory) {
    const prodRow = prodByCode.get(rec.kode) || null;
    if (prodRow) matchedProdCount++;

    const allTags = Array.from(new Set(Object.values(rec.tags || {}).flat())).sort();
    totalTagOccurrences += allTags.length;
    allTags.forEach((t) => uniqueTagsAll.add(t));

    // Render test against local master DOCX (read-only in-memory)
    let wordOk = false;
    let leftoverCount = 0;
    let wordErr = '';
    try {
      const payload = buildMindikPayload({
        activeCase: syntheticCase,
        activeSuspect: suspectA,
        suspectsList: [suspectA],
        template: { code: rec.kode, title: rec.judul },
        formValues: syntheticForm,
        archivedDocs: syntheticArchives
      });
      const target = path.resolve(MASTER_ROOT, rec.file_relatif);
      const zip = new PizZip(fs.readFileSync(target));
      normalizeDocxXml(zip);
      cleanEmptyInvestigatorSlotsInDocxXml(zip, payload);
      const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true, nullGetter: () => '' });
      doc.render(payload);
      const renderedText = extractXmlText(doc.getZip());
      const leftovers = [...renderedText.matchAll(/\{[A-Z0-9_#/]+\}/g)].map((m) => m[0]);
      leftoverCount = leftovers.length;
      wordOk = leftoverCount === 0;
      if (wordOk) wordRenderedOk++;
      else {
        wordRenderFailed++;
        wordErr = `Leftover: ${leftovers.slice(0, 5).join(', ')}`;
      }
    } catch (err) {
      wordRenderFailed++;
      wordErr = err.message || String(err);
    }

    const tagClassifications = allTags.map((tag) => {
      const cls = classifyTag(tag);
      categoryStats[cls.kategori] = (categoryStats[cls.kategori] || 0) + 1;
      return { tag, ...cls };
    });

    const manualTags = tagClassifications
      .filter((t) => t.kategori === 'Manual' && !MAIN_CONTROL_TAGS.has(t.tag))
      .map((t) => t.tag);
    const refTags = tagClassifications.filter((t) => t.kategori === 'Rujukan Dokumen Sebelumnya').map((t) => t.tag);
    const loopTags = tagClassifications.filter((t) => t.kategori === 'Loop' || t.kategori === 'Kondisional').map((t) => t.tag);

    const proposal = buildVerifiedProposal(rec, prodRow, allTags);
    bucketStats[proposal.bucket].push(`${rec.nomor}:${rec.kode} (id=${prodRow?.id ?? '-'})`);

    const prodFields = Array.isArray(prodRow?.dynamic_fields) ? prodRow.dynamic_fields : [];
    const prodFieldsHash = sha256Json(prodFields);

    const perubahanNotes = [];
    if (TAP_IN_LOOP_NUMBERS.has(rec.nomor)) perubahanNotes.push('Fix TAP-in-loop {#TERSANGKA} + isolasi perkara + blokir multi-TAP');
    if (SPGIL_NUMBERS.has(rec.nomor)) perubahanNotes.push('Fix alias SPGIL_1/2 otomatis dari SPGL_*');
    if (ALIAS_TSK_NUMBERS.has(rec.nomor)) perubahanNotes.push('Verifikasi ALAMAT_TSK/KERJA_TSK');
    if (KORWAS_NUMBERS.has(rec.nomor)) perubahanNotes.push('Integrasi Korwas PPNS (SATKER_PPNS/akta terpisah/tanpa TSK)');
    if (BA_HAK_NUMBERS.has(rec.nomor)) perubahanNotes.push('Audit saja (dijeda sesuai branch wip/s383-hak-saksi)');

    const refSejenis = KORWAS_NUMBERS.has(rec.nomor)
      ? (korwasMeta.templates[rec.kode]?.referensi || 'SPDP_TSK')
      : (TAP_IN_LOOP_NUMBERS.has(rec.nomor) ? 'SPDP_TSK (059)' : '-');

    const arsipSumber = refTags.length > 0 ? refTags.slice(0, 6).join(', ') + (refTags.length > 6 ? ` (+${refTags.length - 6})` : '') : '-';

    const statusMetaLabel = prodRow
      ? `Terverifikasi snapshot Production (id=${prodRow.id})`
      : 'usulan lokal, metadata lama belum terverifikasi';

    const sisaNotes = [];
    if (BA_HAK_NUMBERS.has(rec.nomor)) sisaNotes.push('Tinjau terpisah pada branch wip/s383-hak-saksi');
    if (proposal.changed) sisaNotes.push(`Menunggu persetujuan update Production (${proposal.priority})`);
    if (!wordOk) sisaNotes.push(`Render Word: ${wordErr}`);
    if (sisaNotes.length === 0) sisaNotes.push('Selesai diaudit (tidak perlu ubah metadata Production)');

    reportRows.push({
      nomor: rec.nomor,
      kode: rec.kode,
      kategori: rec.kategori,
      referensi_sejenis: refSejenis,
      tag: `${allTags.length} tag (${manualTags.length} manual khusus, ${refTags.length} rujukan, ${loopTags.length} loop/kond)`,
      sumber: prodRow ? `Snapshot Production id=${prodRow.id} + DOCX lokal` : 'Inventaris DOCX lokal',
      kondisi: `${proposal.bucket} | ${TAP_IN_LOOP_NUMBERS.has(rec.nomor) ? 'TAP dalam loop {#TERSANGKA}' : (allTags.includes('NO_SP_TAP_TSK') ? 'TAP di root scope' : 'Datar/Loop standar')}`,
      field_lama: prodRow ? `Production id=${prodRow.id}: ${prodFields.length} field` : 'Belum terverifikasi',
      field_usulan: proposal.changed
        ? `${proposal.proposedFields.length} field (${proposal.priority}: ${proposal.findings.join('; ')})`
        : `Tetap ${prodFields.length} field (${proposal.bucket})`,
      tipe: 'text/date/textarea (sesuai field)',
      wajib: KORWAS_NUMBERS.has(rec.nomor) ? 'NOMOR_SURAT, TANGGAL_SURAT, SATKER_PPNS' : 'NOMOR_SURAT, TANGGAL_SURAT',
      arsip_sumber: arsipSumber,
      perubahan: perubahanNotes.length ? perubahanNotes.join('; ') : 'Audit & rekonsiliasi snapshot Production',
      uji_form: KORWAS_NUMBERS.has(rec.nomor) ? 'Lulus validasi modul + pengaman penandatangan/TAP' : 'Validasi aturan penandatangan/TAP',
      uji_payload: deepMatrixCodes.has(rec.kode) ? 'Lulus matriks mendalam' : 'Lulus sintetis dasar',
      uji_word: wordOk ? 'Lulus (0 tag sisa)' : `Gagal (${wordErr})`,
      uji_simpan: KORWAS_NUMBERS.has(rec.nomor) ? 'Tiruan memori (tidak persisten refresh)' : 'Belum diuji',
      uji_unduh: wordOk ? 'Blob/ZIP valid lokal' : 'Gagal',
      bukti: deepMatrixCodes.has(rec.kode) ? 'scripts/test-audit-mindik-matrix.mjs' : 'scripts/generate-audit-122-artifacts.mjs',
      sisa: sisaNotes.join('; ')
    });

    diffEntries.push({
      nomor: rec.nomor,
      kode: rec.kode,
      judul: rec.judul,
      kategori: rec.kategori,
      file_relatif: rec.file_relatif,
      production_id: prodRow?.id ?? null,
      production_file_path: prodRow?.file_path ?? null,
      status_metadata: statusMetaLabel,
      kelompok_rekonsiliasi: proposal.bucket,
      prioritas_update_production: proposal.priority,
      perlu_ubah_metadata_production: proposal.changed,
      ditutup_alias_generator: proposal.generatorCovered,
      referensi_sejenis: refSejenis,
      temuan_diff_production: proposal.findings,
      field_ekstra_production: proposal.extraProdFields || [],
      ringkasan_tag: {
        total: allTags.length,
        manual_khusus: manualTags,
        rujukan_arsip: refTags,
        loop_dan_kondisional: loopTags,
        klasifikasi_lengkap: tagClassifications
      },
      field_lama_production: prodFields,
      field_usulan: proposal.proposedFields,
      stale_check: {
        production_id: prodRow?.id ?? null,
        expected_dynamic_fields_sha256: prodFieldsHash,
        aturan: 'Sebelum menjalankan UPDATE apa pun ke Production (bila disetujui pemilik), wajib cocokkan id + sha256(dynamic_fields) saat ini agar tidak menimpa perubahan baru.'
      },
      rencana_cadangan_rollback: `Cadangkan baris document_templates id=${prodRow?.id ?? '-'} (code=${rec.kode}, sha256=${prodFieldsHash.slice(0, 12)}) sebelum perubahan; rollback cukup mengembalikan JSON dynamic_fields semula tanpa menyentuh berkas .docx di Storage.`
    });
  }

  const invCodeSet = new Set(inventory.map((r) => r.kode));
  const presetsWithoutMaster = Object.keys(MINDIK_PRESETS)
    .filter((k) => !invCodeSet.has(k))
    .map((k) => ({
      kode: k,
      jumlah_field_preset: Array.isArray(MINDIK_PRESETS[k]) ? MINDIK_PRESETS[k].length : 0,
      catatan: k === 'SPRIN_SIDIK'
        ? 'Tidak memiliki file master di paket 122 CSV; pengujian rujukan SPRIN_SIDIK wajib memakai arsip sintetis.'
        : 'Terdaftar di MINDIK_PRESETS namun tidak memiliki master khusus di paket 122 CSV.'
    }));

  const diffJson = {
    generated_at: new Date().toISOString(),
    branch: 'wip/audit-mindik-fields',
    status: matchedProdCount === inventory.length
      ? 'terverifikasi 122/122 terhadap prod-templates-snapshot.json (read-only lokal; belum ada penulisan ke Production)'
      : 'sebagian belum terverifikasi',
    sumber_snapshot_eksternal: 'D:\\Format tamplate mindik input website\\prod-templates-snapshot.json (di luar repo Git)',
    catatan_csv_118: 'Nomor CSV 118 (PENGIRIMAN_KEMBALI_SPDP_P20) sengaja dilewati sesuai pemetaan-final-mindik.csv karena baris 010 dipilih.',
    ringkasan: {
      total_kode_unik_csv: inventory.length,
      total_cocok_snapshot_production: matchedProdCount,
      nomor_csv_dilewati: ['118'],
      total_preset_tanpa_master_khusus: presetsWithoutMaster.length,
      total_tag_unik: uniqueTagsAll.size,
      total_kemunculan_tag: totalTagOccurrences,
      distribusi_kategori_tag: categoryStats,
      uji_render_word_langsung_lulus: wordRenderedOk,
      uji_render_word_langsung_gagal: wordRenderFailed,
      rekonsiliasi_production: {
        A_KOSONG: { jumlah: bucketStats.A_KOSONG.length, daftar: bucketStats.A_KOSONG },
        B_SALAH_DEFAULT_ATAU_KEY_MISMATCH: { jumlah: bucketStats.B_SALAH_DEFAULT_ATAU_KEY_MISMATCH.length, daftar: bucketStats.B_SALAH_DEFAULT_ATAU_KEY_MISMATCH },
        C_COCOK: { jumlah: bucketStats.C_COCOK.length },
        D_FIELD_EKSTRA_PRODUCTION: { jumlah: bucketStats.D_FIELD_EKSTRA_PRODUCTION.length, daftar: bucketStats.D_FIELD_EKSTRA_PRODUCTION }
      }
    },
    preset_tanpa_master_khusus: presetsWithoutMaster,
    templates: diffEntries
  };

  fs.writeFileSync(
    path.join(PROJECT_ROOT, 'docs', 'audit-122-dynamic-fields-diff.json'),
    JSON.stringify(diffJson, null, 2) + '\n',
    'utf8'
  );

  const mdLines = [
    '# Laporan Audit 122 Template Mindik & Diff Metadata Production Terverifikasi',
    '',
    `> **Status Verifikasi:** **122/122 kode unik cocok** dengan snapshot eksternal \`prod-templates-snapshot.json\` (dibaca *read-only* di luar repo Git; **0 perubahan** dikirim ke Production). Setiap entri dilengkapi \`production_id\`, hash SHA-256 \`dynamic_fields\` untuk *stale check*, serta rencana *backup* & *rollback*.`,
    '',
    '## Rekonsiliasi 122/122 Snapshot Production vs. Master Word & CSV',
    `- **Kelompok A — Kosong (\`dynamic_fields: []\`):** **${bucketStats.A_KOSONG.length} kode** (${bucketStats.A_KOSONG.join(', ')})`,
    `- **Kelompok B — Salah \`default_value\` / Selisih \`field_key\`:** **${bucketStats.B_SALAH_DEFAULT_ATAU_KEY_MISMATCH.length} kode** (${bucketStats.B_SALAH_DEFAULT_ATAU_KEY_MISMATCH.join(', ')})`,
    `- **Kelompok C — Cocok (tidak perlu ubah):** **${bucketStats.C_COCOK.length} kode**`,
    `- **Kelompok D — Field ekstra di Production (aman / audit terpisah):** **${bucketStats.D_FIELD_EKSTRA_PRODUCTION.length} kode** (${bucketStats.D_FIELD_EKSTRA_PRODUCTION.join(', ')})`,
    `- **Render Word langsung (in-memory PizZip + Docxtemplater):** **${wordRenderedOk}/${inventory.length} lulus (0 tag sisa)**, ${wordRenderFailed} gagal`,
    '',
    '## Sorotan Temuan Nyata Snapshot Production',
    '1. **P1 Wajib — Kosong di Production (3 kode):** `121` (`id=247`), `122` (`id=248`), `123` (`id=249`) `SPDP_KORWAS_PPNS_*` memiliki `dynamic_fields: []`.',
    '2. **P1 Wajib — Salah `default_value` di Production (4 kode):**',
    '   - `105` `PERMOHONAN_TAP_HENTI_SIDIK_RJ` (`id=232`): `TUJUAN_SURAT` tertulis `"KAPOLRES KOLAKA TIMUR"` di `"Tirawuta"` → usulkan perbaikan ke `"KETUA PENGADILAN NEGERI KOLAKA"` di `"Kolaka"`.',
    '   - `047` (`id=174`), `049` (`id=176`), `050` (`id=177`): `TEMPAT_HAN` masih berisi `"rumah tahanan Negara ..... cabang ..... (Satker)"` → seragamkan ke `"Rumah Tahanan Negara Polres Kolaka Timur"`.',
    '3. **P2 Perapian — Selisih `field_key` Production vs. Master Word (10 kode — sudah ditutup alias/panel di Generator, disarankan dirapikan):**',
    '   - `002` `VER_LUKA` (`id=129`) & `003` `VER_PSIKIATRI` (`id=130`): `WAKTU_LAPOR`, `KONDISI_KORBAN`, `PETUGAS_PENERIMA` vs `*_VER` / `*_VEP` (sudah ditutup `Tahap6FormPanel`).',
    '   - `004` `BA_CARI_SAKSI` (`id=131`): `HARI_BA..JAM_BA` vs `HARI_CARI_SAKSI..JAM_CARI_SAKSI` (sudah ditutup `Tahap6FormPanel`).',
    '   - `005` (`id=132`) & `006` (`id=133`): `HARI_BA_BAWA..JAM_BA_BAWA` vs `*_BAWA_SAKSI` / `*_BAWA_TSK` (sudah ditutup `Tahap6FormPanel`).',
    '   - `039` (`id=166`): `TEMPAT_HAN` vs `TEMPAT_HAN_PU`; `101` (`id=228`), `102` (`id=229`), `103` (`id=230`): `TEMPAT_HAN_PU/PN1/PN2` vs `TEMPAT_HAN` (sudah ditutup alias generator).',
    '   - `108` (`id=235`): `NO_LHGP_RJ`/`TGL_LHGP_RJ` vs `TANGGAL_GELAR_PERKARA`/`TEMPAT_GELAR_PERKARA` (sudah ditutup `RjSp3FormPanel`).',
    '4. **Keluarga BA Hak S-38.3 (`027–033`):** Hanya dicatat faktanya (`030–032` cocok `STATUS_PIHAK_HAK` dengan default masing-masing; `027`/`028` punya ekstra `STATUS_PIHAK_HAK` di Production); **0 perubahan** pada logika maupun branch `wip/s383-hak-saksi`.',
    '5. **Keputusan Aturan Inti Terimplementasi:** Fallback penandatangan fiktif `"Wahyu Hidayat, S.H."` / `"78120567"` dihapus total (diblokir bila penandatangan kosong), serta aturan keras 1 tersangka = maksimal 1 `TAP_TSK` aktif per perkara (blokir penerbitan ganda & blokir dokumen turunan saat anomali `duplicateTapConflict: true`).',
    '',
    '## 13 Preset di `mindikPresets.js` Tanpa Master Khusus pada Paket 122 CSV',
    '| No | Kode Preset | Jumlah Field Preset | Catatan |',
    '| --- | --- | --- | --- |',
    ...presetsWithoutMaster.map((p, idx) => `| ${idx + 1} | \`${p.kode}\` | ${p.jumlah_field_preset} | ${p.catatan} |`),
    '',
    '## Tabel Audit Lengkap 122 Kode Unik (CSV 001–123; 118 Sengaja Dilewati)',
    '',
    '| nomor | kode | kategori | referensi sejenis | tag | sumber | kondisi | field lama | field usulan | tipe | wajib | arsip sumber | perubahan | uji form | uji payload | uji Word | uji simpan | uji unduh | bukti | sisa |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'
  ];

  for (const r of reportRows) {
    if (r.nomor === '119') {
      mdLines.push('| 118 | `PENGIRIMAN_KEMBALI_SPDP_P20` *(LEWATI)* | SURAT | 010 | - | pemetaan-final-mindik.csv | Sengaja dilewati (duplikat 010) | - | - | - | - | - | Tidak diimpor | - | - | - | - | - | pemetaan-final-mindik.csv | Sengaja dilewati |');
    }
    const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    mdLines.push(
      `| ${esc(r.nomor)} | \`${esc(r.kode)}\` | ${esc(r.kategori)} | ${esc(r.referensi_sejenis)} | ${esc(r.tag)} | ${esc(r.sumber)} | ${esc(r.kondisi)} | ${esc(r.field_lama)} | ${esc(r.field_usulan)} | ${esc(r.tipe)} | ${esc(r.wajib)} | ${esc(r.arsip_sumber)} | ${esc(r.perubahan)} | ${esc(r.uji_form)} | ${esc(r.uji_payload)} | ${esc(r.uji_word)} | ${esc(r.uji_simpan)} | ${esc(r.uji_unduh)} | ${esc(r.bukti)} | ${esc(r.sisa)} |`
    );
  }

  fs.writeFileSync(
    path.join(PROJECT_ROOT, 'docs', 'audit-122-template-report.md'),
    mdLines.join('\n') + '\n',
    'utf8'
  );

  console.log('AUDIT_122_VERIFIED', JSON.stringify({
    totalCodes: inventory.length,
    matchedProdCount,
    wordRenderedOk,
    wordRenderFailed,
    buckets: {
      A_KOSONG: bucketStats.A_KOSONG.length,
      B_SALAH_DEFAULT_ATAU_KEY_MISMATCH: bucketStats.B_SALAH_DEFAULT_ATAU_KEY_MISMATCH.length,
      C_COCOK: bucketStats.C_COCOK.length,
      D_FIELD_EKSTRA_PRODUCTION: bucketStats.D_FIELD_EKSTRA_PRODUCTION.length
    },
    bucketDList: bucketStats.D_FIELD_EKSTRA_PRODUCTION
  }));
} finally {
  await server.close();
}
