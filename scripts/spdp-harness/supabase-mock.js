// In-memory data only; this module never creates a network client.
import PizZip from 'pizzip';
import inventory from '../../docs/audit-mindik-tag-inventory.json';
import testMetadata from '../../docs/spdp-korwas-metadata-uji.json';
import { getMindikPreset, convertPresetToDynamicFields } from '../../src/constants/mindikPresets.js';

export const PENYITAAN_HARNESS_CASE_ID = 'UJI-SITA-01';
export const PENYITAAN_EMPTY_HARNESS_CASE_ID = 'UJI-SITA-00';
export const PENYITAAN_BA_1_ID = 'fixture-s17-ba-1';
export const PENYITAAN_BA_2_ID = 'fixture-s17-ba-2';

export const penyitaanHarnessPersonnel = [
  { id: 'pers-s17-kasat', nama: 'KASAT SINTETIS S17', pangkat: 'AKP', nrp: '78010001', jabatan: 'Kasat Reskrim', phone: '081100000001' },
  { id: 'pers-s17-penyidik', nama: 'PENYIDIK SINTETIS S17', pangkat: 'IPDA', nrp: '85020002', jabatan: 'Penyidik', phone: '081100000002' },
  { id: 'pers-s17-saksi-polri-1', nama: 'SAKSI POLRI SATU SINTETIS', pangkat: 'BRIPKA', nrp: '88030003', jabatan: 'Penyidik Pembantu', phone: '081100000003' },
  { id: 'pers-s17-saksi-polri-2', nama: 'SAKSI POLRI DUA SINTETIS', pangkat: 'BRIGADIR', nrp: '91040004', jabatan: 'Penyidik Pembantu', phone: '081100000004' }
];

export const penyitaanHarnessWitnesses = [
  {
    id: 'witness-v1-s17-0001-4000-8000-000000000001',
    nama: 'Saksi Alfa Penyitaan',
    nik: '7406000000000101',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    ttl: 'Kolaka Timur, 10 Januari 1989',
    pekerjaan: 'Petani',
    pendidikan: 'SMA',
    agama: 'Islam',
    alamat: 'Desa Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur'
  },
  {
    id: 'witness-v1-s17-0002-4000-8000-000000000002',
    nama: 'Saksi Beta Penyitaan',
    nik: '7406000000000102',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    ttl: 'Kendari, 22 Mei 1993',
    pekerjaan: 'Pedagang',
    pendidikan: 'S1',
    agama: 'Islam',
    alamat: 'Desa Rate-Rate, Kec. Tirawuta, Kab. Kolaka Timur'
  }
];

export const penyitaanHarnessSuspects = [
  {
    id: 'suspect-v1-s17-0001-4000-8000-000000000001',
    case_id: PENYITAAN_HARNESS_CASE_ID,
    nama: 'Tersangka Gamma Penyitaan',
    status: 'tersangka',
    nik: '7406000000000201',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    ttl: 'Kolaka, 14 April 1990',
    pekerjaan: 'Montir',
    pendidikan: 'SMK',
    agama: 'Islam',
    alamat: 'Desa Ladongi, Kec. Ladongi, Kab. Kolaka Timur'
  }
];

export const penyitaanHarnessVictims = [
  {
    id: 'victim-v1-s17-0001-4000-8000-000000000001',
    nama: 'Korban Delta Penyitaan',
    nik: '7406000000000301',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    ttl: 'Kolaka Timur, 03 Maret 1986',
    pekerjaan: 'Wiraswasta',
    pendidikan: 'SMA',
    agama: 'Islam',
    alamat: 'Desa Poli-Polia, Kec. Poli-Polia, Kab. Kolaka Timur'
  }
];

function buildSyntheticS17DocxBlob(code) {
  const xmlEscape = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const linesByCode = {
    BA_PENYITAAN: [
      'BERITA ACARA PENYITAAN (S-17.2)',
      'Pada hari ini {HARI_BA_SITA} tanggal {TANGGAL_BA_SITA} bulan {BULAN_BA_SITA} tahun {TAHUN_BA_SITA} ({TERBILANG_TAHUN_BA_SITA}) pukul {JAM_BA_SITA} WITA',
      'Penyidik Pelaksana: {PENYIDIK_PENANGAN_NAMA} | {PENYIDIK_PENANGAN_PANGKAT} / {PENYIDIK_PENANGAN_NRP} | jabatan selaku {PENYIDIK_PENANGAN_JABATAN}',
      'Dasar SP.Sita: {NO_SPRIN_SITA} tanggal {TGL_SPRIN_SITA} | TP: {TINDAK_PIDANA} ({DASAR_PASAL_UU}) di {TEMPAT_KEJADIAN} ({WAKTU_KEJADIAN})',
      'Lokasi Penyitaan: {LOKASI_SITA}',
      'Pihak ({PERAN_PIHAK_SITA}): {NAMA_PIHAK_SITA} | NIK: {NIK_PIHAK_SITA} | JK: {JK_PIHAK_SITA} | TTL: {TTL_PIHAK_SITA} | Kerja: {PEKERJAAN_PIHAK_SITA} | WN: {KEWARGANEGARAAN_PIHAK_SITA} | Pend: {PENDIDIKAN_PIHAK_SITA} | Agama: {AGAMA_PIHAK_SITA} | Alamat: {ALAMAT_PIHAK_SITA}',
      'Barang Bukti Disita:',
      '{#BARANG_BUKTI_SITA}',
      '{NO_BB}. {URAIAN_BARANG}',
      '{/BARANG_BUKTI_SITA}',
      'Saksi 1: {NAMA_SAKSI_1} | {PEKERJAAN_SAKSI_1} | {ALAMAT_SAKSI_1}',
      'Saksi 2: {NAMA_SAKSI_2} | {PEKERJAAN_SAKSI_2} | {ALAMAT_SAKSI_2}',
      'Ditetapkan di {TEMPAT_SURAT}, {TANGGAL_SITA_LENGKAP}'
    ],
    SURAT_TANDA_PENERIMAAN: [
      'SURAT TANDA PENERIMAAN (S-17.1)',
      'Dasar LP: {NOMOR_LP} tanggal {TANGGAL_LP} | Pelapor: {NAMA_PELAPOR} | Terlapor: {NAMA_TERLAPOR}',
      'Dasar SP.Sita: {NO_SPRIN_SITA} tanggal {TGL_SPRIN_SITA} | Penyidik: {PENYIDIK_PENANGAN_NAMA} ({PENYIDIK_PENANGAN_JABATAN})',
      'Diterima dari: {NAMA_PIHAK_SITA} ({NIK_PIHAK_SITA}) | {JK_PIHAK_SITA} | {TTL_PIHAK_SITA} | {PEKERJAAN_PIHAK_SITA} | {KEWARGANEGARAAN_PIHAK_SITA} | {PENDIDIKAN_PIHAK_SITA} | {AGAMA_PIHAK_SITA} | {ALAMAT_PIHAK_SITA}',
      'Barang Bukti:',
      '{#BARANG_BUKTI_SITA}',
      '{NO_BB}. {URAIAN_BARANG}',
      '{/BARANG_BUKTI_SITA}',
      'Saksi 1: {NAMA_SAKSI_1} ({PEKERJAAN_SAKSI_1}) - {ALAMAT_SAKSI_1}',
      'Saksi 2: {NAMA_SAKSI_2} ({PEKERJAAN_SAKSI_2}) - {ALAMAT_SAKSI_2}',
      '{TEMPAT_SURAT}, {TANGGAL_SURAT}'
    ],
    PERMOHONAN_PERSETUJUAN_SITA: [
      'SURAT PERMOHONAN PERSETUJUAN PENYITAAN (S-17.3)',
      'HEADER: {NOMOR_SURAT_HEADER} | {TANGGAL_SURAT_HEADER}',
      'Nomor: {NOMOR_SURAT}',
      '{TEMPAT_SURAT}, {TANGGAL_SURAT_UPPER}',
      'Kepada Yth: {TUJUAN_SURAT} di {ALAMAT_TUJUAN}',
      'Dasar LP: {NOMOR_LP} ({TANGGAL_LP}) | SP.Sidik: {NO_SPRIN_SIDIK} ({TGL_SPRIN_SIDIK}) | SPDP: {NO_SPDP} ({TGL_SPDP}) | SP.Sita: {NO_SPRIN_SITA} ({TGL_SPRIN_SITA}) | Resume: {TANGGAL_RESUME}',
      'Peristiwa: {TINDAK_PIDANA} ({DASAR_PASAL_UU}) di {TEMPAT_KEJADIAN} pada {WAKTU_KEJADIAN}',
      'Lokasi Penyitaan Gabungan: {GABUNGAN_LOKASI_SITA}',
      'Saksi Dasar: {NAMA_SAKSI_DASAR} | {NIK_SAKSI_DASAR} | {JK_SAKSI_DASAR} | {TTL_SAKSI_DASAR} | {PEKERJAAN_SAKSI_DASAR} | {KEWARGANEGARAAN_SAKSI_DASAR} | {PENDIDIKAN_SAKSI_DASAR} | {AGAMA_SAKSI_DASAR} | {ALAMAT_SAKSI_DASAR}',
      'Daftar BA Penyitaan:',
      '{#DAFTAR_BA_SITA}',
      '{NO_URUT_BA}. {PERAN_PIHAK_SITA}: {NAMA_PIHAK_SITA} ({TANGGAL_BA_SITA}) - {NIK_PIHAK_SITA} - {ALAMAT_PIHAK_SITA}',
      '{#BARANG_BUKTI_SITA}',
      '   {NO_BB}. {URAIAN_BARANG}',
      '{/BARANG_BUKTI_SITA}',
      '{/DAFTAR_BA_SITA}',
      'Kontak Penyidik: {PENYIDIK_PENANGAN_JABATAN} {PENYIDIK_PENANGAN_PANGKAT} {PENYIDIK_PENANGAN_NAMA} ({PENYIDIK_PENANGAN_NO_HP})',
      'Kasat Reskrim: {ATASAN_NAMA} ({ATASAN_PANGKAT} NRP {ATASAN_NRP})'
    ]
  };
  const lines = linesByCode[code] || [`TEMPLATE SINTETIS ${code}`];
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
  const bytes = zip.generate({ type: 'uint8array' });
  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

function extractSyntheticS17CodeFromPath(rawPath) {
  const s = String(rawPath || '').toUpperCase();
  if (s.includes('PERMOHONAN_PERSETUJUAN_SITA')) return 'PERMOHONAN_PERSETUJUAN_SITA';
  if (s.includes('SURAT_TANDA_PENERIMAAN')) return 'SURAT_TANDA_PENERIMAAN';
  if (s.includes('BA_PENYITAAN')) return 'BA_PENYITAAN';
  return null;
}

export const S383_HARNESS_CASE_ID = 'UJI-S383-01';
export const S383_HARNESS_SAKSI_A_ID = 'witness-v1-11111111-1111-4111-8111-11111111111a';
export const S383_HARNESS_SAKSI_B_ID = 'witness-v1-22222222-2222-4222-8222-22222222222b';
export const S383_HARNESS_SAKSI_C_ID = 'witness-v1-33333333-3333-4333-8333-33333333333c';
export const S383_HARNESS_TSK_D_ID = 'suspect-uji-s383-female';
export const S383_HARNESS_KORBAN_E_ID = 'victim-uji-s383-disab';

export const LIFECYCLE_HARNESS_CASE_ID = 'UJI-LIFECYCLE-01';
export const LIFECYCLE_TSK_1_ID = 'suspect-v1-aaaa1111-1111-4111-8111-111111111111';
export const LIFECYCLE_TSK_2_ID = 'suspect-v1-bbbb2222-2222-4222-8222-222222222222';
export const LIFECYCLE_TSK_3_ID = 'suspect-v1-cccc3333-3333-4333-8333-333333333333';

export const lifecycleHarnessSuspects = [
  {
    id: LIFECYCLE_TSK_1_ID,
    case_id: LIFECYCLE_HARNESS_CASE_ID,
    nama: 'Tersangka Satu Sintetis',
    status: 'tersangka',
    nik: '7405000000000037',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    tempat_lahir: 'Kolaka Timur',
    tgl_lahir: '1991-03-10',
    ttl: 'Kolaka Timur, 10 Maret 1991',
    umur: '35',
    pekerjaan: 'Wiraswasta',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_pernikahan: 'Kawin',
    alamat: 'Desa Satu, Kec. Tirawuta, Kab. Kolaka Timur'
  },
  {
    id: LIFECYCLE_TSK_2_ID,
    case_id: LIFECYCLE_HARNESS_CASE_ID,
    nama: 'Tersangka Dua Sintetis',
    status: 'tersangka',
    nik: '7405000000000038',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    tempat_lahir: 'Kendari',
    tgl_lahir: '1993-07-15',
    ttl: 'Kendari, 15 Juli 1993',
    umur: '33',
    pekerjaan: 'Karyawan',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_pernikahan: 'Belum Kawin',
    alamat: 'Desa Dua, Kec. Rate-Rate, Kab. Kolaka Timur'
  },
  {
    id: LIFECYCLE_TSK_3_ID,
    case_id: LIFECYCLE_HARNESS_CASE_ID,
    nama: 'Tersangka Tiga Menunggu',
    status: 'tersangka',
    nik: '7405000000000039',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    tempat_lahir: 'Kolaka',
    tgl_lahir: '1995-01-20',
    ttl: 'Kolaka, 20 Januari 1995',
    umur: '31',
    pekerjaan: 'Pedagang',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_pernikahan: 'Kawin',
    alamat: 'Desa Tiga, Kec. Ladongi, Kab. Kolaka Timur'
  }
];

export const s383HarnessWitnesses = [
  {
    id: S383_HARNESS_SAKSI_A_ID,
    nama: 'Saksi Alfa Perempuan',
    nik: '7401111111110001',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    is_lansia: false,
    is_disabilitas: false,
    ttl: 'Kolaka Timur, 12 Maret 1994',
    umur: '32 Tahun',
    pekerjaan: 'Guru Honorer',
    pendidikan: 'S1',
    agama: 'Islam',
    status_kawin: 'Kawin',
    alamat: 'Desa Alfa, Kec. Tirawuta, Kab. Kolaka Timur'
  },
  {
    id: S383_HARNESS_SAKSI_B_ID,
    nama: 'Saksi Beta Lansia Disabilitas',
    nik: '7402222222220002',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    is_lansia: true,
    is_disabilitas: true,
    ttl: 'Kendari, 20 Agustus 1958',
    umur: '67 Tahun',
    pekerjaan: 'Pensiunan',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_kawin: 'Kawin',
    alamat: 'Desa Beta, Kec. Rate-Rate, Kab. Kolaka Timur'
  },
  {
    id: S383_HARNESS_SAKSI_C_ID,
    nama: 'Saksi Citra Perempuan Lansia',
    nik: '7403333333330003',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    is_lansia: true,
    is_disabilitas: false,
    ttl: 'Kolaka, 05 Juni 1960',
    umur: '65 Tahun',
    pekerjaan: 'Ibu Rumah Tangga',
    pendidikan: 'SMP',
    agama: 'Islam',
    status_kawin: 'Kawin',
    alamat: 'Desa Citra, Kec. Lambandia, Kab. Kolaka Timur'
  }
];

export const s383HarnessSuspects = [
  {
    id: 'suspect-uji-s383',
    case_id: S383_HARNESS_CASE_ID,
    nama: 'Tersangka Gamma Sintetis',
    status: 'tersangka',
    nik: '7409999999990009',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Laki-laki',
    is_lansia: false,
    is_disabilitas: false,
    ttl: 'Kolaka Timur, 10 Januari 1990',
    umur: '36 Tahun',
    pekerjaan: 'Buruh',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_kawin: 'Kawin',
    alamat: 'Alamat Tersangka Gamma'
  },
  {
    id: S383_HARNESS_TSK_D_ID,
    case_id: S383_HARNESS_CASE_ID,
    nama: 'Tersangka Delta Perempuan',
    status: 'tersangka',
    nik: '7408888888880008',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    is_lansia: false,
    is_disabilitas: false,
    ttl: 'Kolaka Timur, 14 April 1992',
    umur: '34 Tahun',
    pekerjaan: 'Pedagang',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_kawin: 'Kawin',
    alamat: 'Desa Delta, Kec. Tirawuta, Kab. Kolaka Timur'
  }
];

export const s383HarnessVictims = [
  {
    id: S383_HARNESS_KORBAN_E_ID,
    nama: 'Korban Epsilon Disabilitas',
    nik: '7407777777770007',
    kewarganegaraan: 'Indonesia',
    jenis_kelamin: 'Perempuan',
    is_lansia: false,
    is_disabilitas: true,
    ttl: 'Kolaka Timur, 18 Juli 1995',
    umur: '30 Tahun',
    pekerjaan: 'Pengrajin',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_kawin: 'Belum Kawin',
    alamat: 'Desa Epsilon, Kec. Poli-Polia, Kab. Kolaka Timur'
  }
];

const harnessOriginBase = typeof window !== 'undefined' && window.location?.origin
  ? window.location.origin
  : 'http://127.0.0.1:5187';

const buildLocalDocxUrl = (code) => {
  const cleanCode = String(code || '').trim();
  const pathUrl = `/local-docx/${encodeURIComponent(cleanCode)}`;
  return `${harnessOriginBase}${pathUrl}`;
};

const syntheticS17Templates = [
  { code: 'BA_PENYITAAN', title: 'Berita Acara Penyitaan (S-17.2)', category: 'BERITA ACARA' },
  { code: 'SURAT_TANDA_PENERIMAAN', title: 'Surat Tanda Penerimaan (S-17.1)', category: 'BERITA ACARA' },
  { code: 'PERMOHONAN_PERSETUJUAN_SITA', title: 'Surat Permohonan Persetujuan Penyitaan ke KPN (S-17.3)', category: 'SURAT' }
].map((item, idx) => ({
  id: item.code,
  code: item.code,
  template_code: item.code,
  title: item.title,
  name: item.title,
  category: item.category,
  file_path: buildLocalDocxUrl(item.code),
  file_url: buildLocalDocxUrl(item.code),
  dynamic_fields: convertPresetToDynamicFields(getMindikPreset(item.code) || []),
  created_at: new Date(Date.UTC(2026, 4, 2, 0, idx, 0)).toISOString()
}));

export const mockDocumentTemplates = [
  ...inventory.map((rec, idx) => ({
    id: rec.kode,
    code: rec.kode,
    template_code: rec.kode,
    title: rec.judul || rec.kode,
    name: rec.judul || rec.kode,
    category: rec.kategori || 'SURAT',
    file_path: buildLocalDocxUrl(rec.kode),
    file_url: buildLocalDocxUrl(rec.kode),
    dynamic_fields:
      testMetadata.templates[rec.kode]?.dynamic_fields ||
      convertPresetToDynamicFields(getMindikPreset(rec.kode) || []),
    created_at: new Date(Date.UTC(2026, 4, 1, 0, idx, 0)).toISOString()
  })),
  ...syntheticS17Templates
];

const records = {
  documents: [
    {id:'fixture-sidik',case_id:'UJI-01',template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/UJI-17/V/2026/Reskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-05'},created_at:'2026-05-05T00:00:00Z'},
    {id:'fixture-tap-a',case_id:'UJI-01',template_code:'TAP_TSK',doc_number:'TAP-UJI-19',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-10',target_suspect_id:'suspect-a',target_suspect_name:'Tersangka Alfa Sintetis'},created_at:'2026-05-10T00:00:00Z'},
    {id:'fixture-tap-b',case_id:'UJI-01',template_code:'TAP_TSK',doc_number:'TAP-UJI-20',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-12',target_suspect_id:'suspect-b',target_suspect_name:'Tersangka Beta Sintetis'},created_at:'2026-05-12T00:00:00Z'},
    {id:'fixture-tap-other-case',case_id:'UJI-02',template_code:'TAP_TSK',doc_number:'TAP-UJI-99-BOCOR',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-15',target_suspect_id:'suspect-a',target_suspect_name:'Tersangka Alfa Sintetis'},created_at:'2026-05-15T00:00:00Z'},
    {id:'fixture-s383-sidik',case_id:S383_HARNESS_CASE_ID,template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/S383-01/V/2026/Reskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-06'},created_at:'2026-05-06T00:00:00Z'},
    {id:'fixture-s383-tap-gamma',case_id:S383_HARNESS_CASE_ID,template_code:'TAP_TSK',doc_number:'S.Tap.Tsk/S383-01/V/2026/Reskrim',doc_title:'Surat Ketetapan Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-07',target_suspect_id:'suspect-uji-s383',target_suspect_name:'Tersangka Gamma Sintetis'},created_at:'2026-05-07T00:00:00Z'},
    {id:'fixture-s383-tap-delta',case_id:S383_HARNESS_CASE_ID,template_code:'TAP_TSK',doc_number:'S.Tap.Tsk/S383-02/V/2026/Reskrim',doc_title:'Surat Ketetapan Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-07',target_suspect_id:S383_HARNESS_TSK_D_ID,target_suspect_name:'Tersangka Delta Perempuan'},created_at:'2026-05-07T00:05:00Z'},
    {id:'fixture-s383-hak-saksi-a',case_id:S383_HARNESS_CASE_ID,template_code:'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',doc_number:'',doc_title:'BA Pemberitahuan & Pembacaan Hak Saksi',meta_values:{NOMOR_SURAT:'',TANGGAL_SURAT:'2026-05-08',target_subject_id:S383_HARNESS_SAKSI_A_ID,target_subject_name:'Saksi Alfa Perempuan',STATUS_PIHAK_HAK:'Saksi'},created_at:'2026-05-08T00:00:00Z'},
    {id:'fixture-s383-hak-saksi-c',case_id:S383_HARNESS_CASE_ID,template_code:'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',doc_number:'',doc_title:'BA Pemberitahuan & Pembacaan Hak Saksi',meta_values:{NOMOR_SURAT:'',TANGGAL_SURAT:'2026-05-08',target_subject_id:S383_HARNESS_SAKSI_C_ID,target_subject_name:'Saksi Citra Perempuan Lansia',STATUS_PIHAK_HAK:'Saksi'},created_at:'2026-05-08T00:05:00Z'},
    {id:'fixture-s383-hak-tsk-d',case_id:S383_HARNESS_CASE_ID,template_code:'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',doc_number:'',doc_title:'BA Pemberitahuan & Pembacaan Hak Tersangka',meta_values:{NOMOR_SURAT:'',TANGGAL_SURAT:'2026-05-08',target_subject_id:S383_HARNESS_TSK_D_ID,target_suspect_id:S383_HARNESS_TSK_D_ID,target_subject_name:'Tersangka Delta Perempuan',STATUS_PIHAK_HAK:'Tersangka'},created_at:'2026-05-08T00:10:00Z'},
    {id:'fixture-lc-sidik',case_id:LIFECYCLE_HARNESS_CASE_ID,template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/36/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-10'},created_at:'2026-05-10T08:00:00Z'},
    {id:'fixture-lc-tap-37',case_id:LIFECYCLE_HARNESS_CASE_ID,template_code:'TAP_TSK',doc_number:'S.Tap.Tsk/37/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Ketetapan Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-11',target_subject_id:LIFECYCLE_TSK_1_ID,target_suspect_id:LIFECYCLE_TSK_1_ID,target_suspect_name:'Tersangka Satu Sintetis',target_subject_name:'Tersangka Satu Sintetis',NAMA_TERSANGKA:'Tersangka Satu Sintetis'},created_at:'2026-05-11T08:00:00Z'},
    {id:'fixture-lc-tap-38',case_id:LIFECYCLE_HARNESS_CASE_ID,template_code:'TAP_TSK',doc_number:'S.Tap.Tsk/38/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Ketetapan Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-11',target_subject_id:LIFECYCLE_TSK_2_ID,target_suspect_id:LIFECYCLE_TSK_2_ID,target_suspect_name:'Tersangka Dua Sintetis',target_subject_name:'Tersangka Dua Sintetis',NAMA_TERSANGKA:'Tersangka Dua Sintetis'},created_at:'2026-05-11T09:00:00Z'},
    {id:'fixture-s17-sidik',case_id:PENYITAAN_HARNESS_CASE_ID,template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/S17-01/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-01'},created_at:'2026-05-01T08:00:00Z'},
    {id:'fixture-s17-spdp',case_id:PENYITAAN_HARNESS_CASE_ID,template_code:'SPDP_TSK',doc_number:'B/S17-SPDP/V/RES.1.24./2026/Satreskrim',doc_title:'SPDP Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-02'},created_at:'2026-05-02T08:30:00Z'},
    {id:'fixture-s17-sprin-sita',case_id:PENYITAAN_HARNESS_CASE_ID,template_code:'SPRIN_SITA_UMUM',doc_number:'SP.Sita/S17-01/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Perintah Penyitaan',meta_values:{TANGGAL_SURAT:'2026-05-02'},created_at:'2026-05-02T09:00:00Z'},
    {id:'fixture-s17-empty-sidik',case_id:PENYITAAN_EMPTY_HARNESS_CASE_ID,template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/S17-00/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-01'},created_at:'2026-05-01T08:00:00Z'},
    {id:'fixture-s17-empty-sprin-sita',case_id:PENYITAAN_EMPTY_HARNESS_CASE_ID,template_code:'SPRIN_SITA_UMUM',doc_number:'SP.Sita/S17-00/V/RES.1.24./2026/Satreskrim',doc_title:'Surat Perintah Penyitaan',meta_values:{TANGGAL_SURAT:'2026-05-02'},created_at:'2026-05-02T09:00:00Z'},
    {
      id: PENYITAAN_BA_1_ID,
      case_id: PENYITAAN_HARNESS_CASE_ID,
      template_code: 'BA_PENYITAAN',
      doc_number: '',
      doc_title: 'Berita Acara Penyitaan (S-17.2)',
      meta_values: {
        NOMOR_SURAT: '',
        TANGGAL_SURAT: '2026-05-04',
        TANGGAL_SITA_ISO: '2026-05-04',
        JAM_BA_SITA: '10.30',
        LOKASI_SITA: 'Rumah Saksi Alfa, Desa Tirawuta',
        TEMPAT_SURAT: 'Tirawuta',
        PERAN_PIHAK_SITA: 'Saksi',
        NAMA_PIHAK_SITA: 'Saksi Alfa Penyitaan',
        NIK_PIHAK_SITA: '7406000000000101',
        JK_PIHAK_SITA: 'Laki-laki',
        TTL_PIHAK_SITA: 'Kolaka Timur, 10 Januari 1989',
        PEKERJAAN_PIHAK_SITA: 'Petani',
        KEWARGANEGARAAN_PIHAK_SITA: 'Indonesia',
        PENDIDIKAN_PIHAK_SITA: 'SMA',
        AGAMA_PIHAK_SITA: 'Islam',
        ALAMAT_PIHAK_SITA: 'Desa Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur',
        NAMA_SAKSI_1: 'BRIPKA SAKSI POLRI SATU SINTETIS',
        PEKERJAAN_SAKSI_1: 'Polri',
        ALAMAT_SAKSI_1: 'Aspolres Kolaka Timur',
        NAMA_SAKSI_2: 'Saksi Sipil Lapangan',
        PEKERJAAN_SAKSI_2: 'Wiraswasta',
        ALAMAT_SAKSI_2: 'Desa Tirawuta',
        BARANG_BUKTI_SITA: ['1 (satu) unit Handphone merk Contoh warna hitam', '1 (satu) buah flashdisk 32 GB'],
        penyitaan_meta: {
          ba_sita_id: PENYITAAN_BA_1_ID,
          tanggal_sita_iso: '2026-05-04',
          tanggal_sita_lengkap: '4 Mei 2026',
          jam_ba_sita: '10.30',
          lokasi_sita: 'Rumah Saksi Alfa, Desa Tirawuta',
          tempat_surat: 'Tirawuta',
          peran_pihak_sita: 'Saksi',
          pihak_sita: {
            nama: 'Saksi Alfa Penyitaan',
            nik: '7406000000000101',
            jenis_kelamin: 'Laki-laki',
            ttl: 'Kolaka Timur, 10 Januari 1989',
            pekerjaan: 'Petani',
            kewarganegaraan: 'Indonesia',
            pendidikan: 'SMA',
            agama: 'Islam',
            alamat: 'Desa Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur'
          },
          saksi_1: { tipe: 'polri', personel_id: 'pers-s17-saksi-polri-1', nama: 'BRIPKA SAKSI POLRI SATU SINTETIS', pekerjaan: 'Polri', alamat: 'Aspolres Kolaka Timur' },
          saksi_2: { tipe: 'sipil', personel_id: '', nama: 'Saksi Sipil Lapangan', pekerjaan: 'Wiraswasta', alamat: 'Desa Tirawuta' },
          barang_bukti_sita: ['1 (satu) unit Handphone merk Contoh warna hitam', '1 (satu) buah flashdisk 32 GB']
        }
      },
      created_at: '2026-05-04T10:30:00Z'
    },
    {
      id: PENYITAAN_BA_2_ID,
      case_id: PENYITAAN_HARNESS_CASE_ID,
      template_code: 'BA_PENYITAAN',
      doc_number: '',
      doc_title: 'Berita Acara Penyitaan (S-17.2)',
      meta_values: {
        NOMOR_SURAT: '',
        TANGGAL_SURAT: '2026-05-11',
        TANGGAL_SITA_ISO: '2026-05-11',
        JAM_BA_SITA: '14.00',
        LOKASI_SITA: 'Bengkel Desa Rate-Rate',
        TEMPAT_SURAT: 'Tirawuta',
        PERAN_PIHAK_SITA: 'Tersangka',
        NAMA_PIHAK_SITA: 'Tersangka Gamma Penyitaan',
        NIK_PIHAK_SITA: '7406000000000201',
        JK_PIHAK_SITA: 'Laki-laki',
        TTL_PIHAK_SITA: 'Kolaka, 14 April 1990',
        PEKERJAAN_PIHAK_SITA: 'Montir',
        KEWARGANEGARAAN_PIHAK_SITA: 'Indonesia',
        PENDIDIKAN_PIHAK_SITA: 'SMK',
        AGAMA_PIHAK_SITA: 'Islam',
        ALAMAT_PIHAK_SITA: 'Desa Ladongi, Kec. Ladongi, Kab. Kolaka Timur',
        NAMA_SAKSI_1: 'BRIPKA SAKSI POLRI SATU SINTETIS',
        PEKERJAAN_SAKSI_1: 'Polri',
        ALAMAT_SAKSI_1: 'Aspolres Kolaka Timur',
        NAMA_SAKSI_2: 'BRIGADIR SAKSI POLRI DUA SINTETIS',
        PEKERJAAN_SAKSI_2: 'Polri',
        ALAMAT_SAKSI_2: 'Aspolres Kolaka Timur',
        BARANG_BUKTI_SITA: ['1 (satu) buah kunci inggris ukuran 12 inci'],
        penyitaan_meta: {
          ba_sita_id: PENYITAAN_BA_2_ID,
          tanggal_sita_iso: '2026-05-11',
          tanggal_sita_lengkap: '11 Mei 2026',
          jam_ba_sita: '14.00',
          lokasi_sita: 'Bengkel Desa Rate-Rate',
          tempat_surat: 'Tirawuta',
          peran_pihak_sita: 'Tersangka',
          pihak_sita: {
            nama: 'Tersangka Gamma Penyitaan',
            nik: '7406000000000201',
            jenis_kelamin: 'Laki-laki',
            ttl: 'Kolaka, 14 April 1990',
            pekerjaan: 'Montir',
            kewarganegaraan: 'Indonesia',
            pendidikan: 'SMK',
            agama: 'Islam',
            alamat: 'Desa Ladongi, Kec. Ladongi, Kab. Kolaka Timur'
          },
          saksi_1: { tipe: 'polri', personel_id: 'pers-s17-saksi-polri-1', nama: 'BRIPKA SAKSI POLRI SATU SINTETIS', pekerjaan: 'Polri', alamat: 'Aspolres Kolaka Timur' },
          saksi_2: { tipe: 'polri', personel_id: 'pers-s17-saksi-polri-2', nama: 'BRIGADIR SAKSI POLRI DUA SINTETIS', pekerjaan: 'Polri', alamat: 'Aspolres Kolaka Timur' },
          barang_bukti_sita: ['1 (satu) buah kunci inggris ukuran 12 inci']
        }
      },
      created_at: '2026-05-11T14:00:00Z'
    }
  ],
  case_suspects:[
    {id:'suspect-a',case_id:'UJI-01',nama:'Tersangka Alfa Sintetis',status:'tersangka',nik:'7400000000000001',pekerjaan:'Wiraswasta',alamat:'Alamat Alfa Sintetis'},
    {id:'suspect-b',case_id:'UJI-01',nama:'Tersangka Beta Sintetis',status:'tersangka',nik:'7400000000000002',pekerjaan:'Karyawan',alamat:'Alamat Beta Sintetis'},
    ...s383HarnessSuspects.map((s) => ({ ...s })),
    ...lifecycleHarnessSuspects.map((s) => ({ ...s })),
    ...penyitaanHarnessSuspects.map((s) => ({ ...s }))
  ],
  cases:[
    {
      id: S383_HARNESS_CASE_ID,
      no_lp: 'LP/SINTETIS-S383/01/V/2026',
      tanggal_lp: '2026-05-05',
      references: {
        saksi_list: s383HarnessWitnesses.map((w) => ({ ...w })),
        tersangka_list: s383HarnessSuspects.map((s) => ({ ...s })),
        victims: s383HarnessVictims.map((v) => ({ ...v })),
        pelapor_list: s383HarnessVictims.map((v) => ({ ...v })),
        tahap8Case: { NAMA_PIHAK: 'Biodata Lama Bocor', NAMA_SAKSI: 'Biodata Lama Bocor' }
      }
    },
    {
      id: LIFECYCLE_HARNESS_CASE_ID,
      no_lp: 'LP/SINTETIS-MULTI/37/V/2026',
      tanggal_lp: '2026-05-09',
      nama_terlapor: '',
      terlapor_name: '',
      terlapor_list: [],
      references: {
        terlapor_list: [],
        tersangka_list: lifecycleHarnessSuspects.map((s) => ({ ...s }))
      }
    },
    {
      id: PENYITAAN_HARNESS_CASE_ID,
      no_lp: 'LP/B/S17/V/2026/SPKT/Polres Koltim',
      tanggal_lp: '2026-05-01',
      references: {
        saksi_list: penyitaanHarnessWitnesses.map((w) => ({ ...w })),
        tersangka_list: penyitaanHarnessSuspects.map((s) => ({ ...s })),
        victims: penyitaanHarnessVictims.map((v) => ({ ...v })),
        pelapor_list: penyitaanHarnessVictims.map((v) => ({ ...v }))
      }
    },
    {
      id: PENYITAAN_EMPTY_HARNESS_CASE_ID,
      no_lp: 'LP/B/S17-0/V/2026/SPKT/Polres Koltim',
      tanggal_lp: '2026-05-01',
      references: {
        saksi_list: penyitaanHarnessWitnesses.map((w) => ({ ...w })),
        tersangka_list: penyitaanHarnessSuspects.map((s) => ({ ...s })),
        victims: penyitaanHarnessVictims.map((v) => ({ ...v })),
        pelapor_list: penyitaanHarnessVictims.map((v) => ({ ...v }))
      }
    }
  ],
  document_templates: mockDocumentTemplates.map((t) => ({ ...t }))
};

const writeLog = [];
let simulatedFailureTable = null;
let simulatedFailureMessage = 'Simulasi kegagalan penyimpanan server tiruan.';

export function getMockWriteLog() {
  return [...writeLog];
}

export function resetMockWriteLog() {
  writeLog.length = 0;
}

export function setSimulatedMockWriteFailure(table, message = 'Simulasi kegagalan penyimpanan server tiruan.') {
  simulatedFailureTable = table || null;
  simulatedFailureMessage = message;
}

export function getMockRecordsSnapshot() {
  return {
    cases: records.cases.map((c) => structuredClone(c)),
    documents: records.documents.map((d) => structuredClone(d)),
    case_suspects: records.case_suspects.map((s) => structuredClone(s))
  };
}

function readFilterField(row, key) {
  if (typeof key === 'string' && key.includes('->>')) {
    const [col, jsonKey] = key.split('->>');
    const container = row?.[col];
    if (container && typeof container === 'object') {
      return container[jsonKey];
    }
    return undefined;
  }
  return row?.[key];
}

const blocked = () => Promise.resolve({data:null,error:{message:'Storage tiruan tidak mendukung penulisan'}});
const query = table => {
  let operation='read', values=[], filters=[], inFilters=[], orderSpec=null, one=false, limitCount=null;
  const execute = () => {
    const data = records[table] || (records[table] = []);
    if (operation !== 'read') {
      if (operation === 'delete') return {data:null,error:{message:'Hapus dinonaktifkan'}};
      if (simulatedFailureTable && simulatedFailureTable === table) {
        return { data: null, error: { message: simulatedFailureMessage } };
      }
      writeLog.push({ table, operation, values: structuredClone(values) });
      if (operation === 'update') {
        for (const item of data.filter(x => filters.every(([k,v]) => String(readFilterField(x, k)) === String(v)))) {
          Object.assign(item, values);
        }
      } else {
        for (const value of values) {
          const existing = data.find(x => x.id && x.id === value.id);
          if (existing) Object.assign(existing, value);
          else data.push(structuredClone(value));
        }
      }
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('spdp-mock-write',{detail:{table,operation,values:structuredClone(values)}}));
      return {data:operation === 'update' ? [] : values.map((v) => structuredClone(v)),error:null};
    }
    let matched = data.filter(x =>
      filters.every(([k,v]) => String(readFilterField(x, k)) === String(v)) &&
      inFilters.every(([k,arr]) => arr.map(String).includes(String(readFilterField(x, k))))
    );
    if (orderSpec) {
      const { col, asc } = orderSpec;
      matched = [...matched].sort((a, b) => {
        const av = a?.[col] ?? '';
        const bv = b?.[col] ?? '';
        return asc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }
    if (typeof limitCount === 'number' && limitCount >= 0) {
      matched = matched.slice(0, limitCount);
    }
    return {data:one ? (matched[0] ? structuredClone(matched[0]) : null) : matched.map(x => structuredClone(x)),error:null};
  };
  const q = {select:()=>q,eq:(k,v)=>(filters.push([k,v]),q),in:(k,arr)=>(inFilters.push([k,Array.isArray(arr)?arr:[arr]]),q),neq:()=>q,ilike:()=>q,or:()=>q,is:()=>q,order:(col,opts)=>(orderSpec={col,asc:opts?.ascending!==false},q),limit:(n)=>(limitCount=typeof n==='number'?n:null,q),maybeSingle:()=>{one=true;return Promise.resolve(execute())},single:()=>{one=true;return Promise.resolve(execute())},insert:v=>(operation='insert',values=Array.isArray(v)?v:[v],q),upsert:v=>(operation='upsert',values=Array.isArray(v)?v:[v],q),update:v=>(operation='update',values=v,q),delete:()=>(operation='delete',q),then:(ok,fail)=>Promise.resolve(execute()).then(ok,fail)};
  return q;
};
export const supabase = {
  from: query,
  storage: {
    from: () => ({
      download: (p) => {
        const s17Code = extractSyntheticS17CodeFromPath(p);
        if (s17Code) {
          return Promise.resolve({ data: buildSyntheticS17DocxBlob(s17Code), error: null });
        }
        return blocked();
      },
      upload: blocked,
      remove: blocked,
      createSignedUrl: (p) => {
        const str = String(p || '');
        if (/^(\/local-docx\/|https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/local-docx\/)/i.test(str)) {
          return Promise.resolve({ data: { signedUrl: str }, error: null });
        }
        return blocked();
      },
      getPublicUrl: (p) => {
        const str = String(p || '');
        const resolved = /^(\/|https?:\/\/)/i.test(str)
          ? str
          : (str ? buildLocalDocxUrl(str.replace(/\.docx$/i, '')) : '');
        return { data: { publicUrl: resolved } };
      }
    })
  },
  auth: { getSession: async () => ({ data: { session: null }, error: null }) },
  channel: () => ({ on() { return this; }, subscribe() { return this; } }),
  removeChannel() {}
};
export async function getSupabaseAuthHeaders() { return {}; }
