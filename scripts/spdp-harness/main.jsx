import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MindikGeneratorView from '../../src/views/mindik/MindikGeneratorView.jsx';
import '../../src/index.css';
import '../../src/App.css';
import '../../src/views/mindik/MindikTree.css';
import testMetadata from '../../docs/spdp-korwas-metadata-uji.json';
import inventory from '../../docs/audit-mindik-tag-inventory.json';
import { getMindikPreset, convertPresetToDynamicFields } from '../../src/constants/mindikPresets.js';
import {
  S383_HARNESS_CASE_ID,
  s383HarnessWitnesses,
  s383HarnessSuspects,
  s383HarnessVictims,
  LIFECYCLE_HARNESS_CASE_ID,
  lifecycleHarnessSuspects,
  PENYITAAN_HARNESS_CASE_ID,
  PENYITAAN_EMPTY_HARNESS_CASE_ID,
  penyitaanHarnessPersonnel,
  penyitaanHarnessWitnesses,
  penyitaanHarnessSuspects,
  penyitaanHarnessVictims,
  mockDocumentTemplates,
  setSimulatedMockWriteFailure
} from './supabase-mock.js';

const spdpCodes = [
  'SPDP_KORWAS_PPNS_TSK_ORANG',
  'SPDP_KORWAS_PPNS_TSK_KORPORASI',
  'SPDP_KORWAS_PPNS_TANPA_TSK',
  'SPDP_TSK',
  'SPDP_KORPORASI',
  'SPDP_TANPA_TERSANGKA'
];

const s383Codes = [
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS',
  'BA_PEMULIHAN_HAK'
];

const lifecycleCodes = [
  'TAP_TSK',
  'SPDP_TSK',
  'SPRIN_KAP_DAN_BA',
  'SPRIN_HAN_DAN_BA',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA'
];

const penyitaanCodes = [
  'SPRIN_SITA_UMUM',
  'BA_PENYITAAN',
  'SURAT_TANDA_PENERIMAAN',
  'PERMOHONAN_PERSETUJUAN_SITA'
];

const originBase = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:5187';
const buildTemplates = (list, category) =>
  list.map((code) => ({
    id: code,
    code,
    template_code: code,
    title:
      inventory.find((x) => x.kode === code)?.judul ||
      mockDocumentTemplates.find((x) => x.code === code)?.title ||
      code,
    name:
      inventory.find((x) => x.kode === code)?.judul ||
      mockDocumentTemplates.find((x) => x.code === code)?.name ||
      code,
    category,
    file_path: `${originBase}/local-docx/${code}`,
    file_url: `${originBase}/local-docx/${code}`,
    dynamic_fields:
      testMetadata.templates[code]?.dynamic_fields ||
      convertPresetToDynamicFields(getMindikPreset(code) || [])
  }));

const spdpTemplates = buildTemplates(spdpCodes, 'SURAT');
const s383Templates = buildTemplates(s383Codes, 'BERITA ACARA');
const lifecycleTemplates = buildTemplates(lifecycleCodes, 'SURAT PERINTAH');
const penyitaanTemplates = buildTemplates(penyitaanCodes, 'BERITA ACARA');
const allHarnessTemplates = (() => {
  const byCode = new Map();
  for (const tpl of [...mockDocumentTemplates, ...spdpTemplates, ...s383Templates, ...lifecycleTemplates, ...penyitaanTemplates]) {
    if (tpl?.code) byCode.set(tpl.code, tpl);
  }
  return Array.from(byCode.values());
})();

const spdpTestCase = {
  id: 'UJI-01',
  no_lp: 'LP/SINTETIS/01/V/2026',
  tanggal_lp: '2026-05-02',
  tindak_pidana: 'Tindak pidana sintetis',
  pasal_uu: 'Pasal 1 UU Sintetis',
  pelapor_name: 'Pelapor Sintetis',
  terlapor_name: 'Terlapor Sintetis',
  terlapor_list: [{ id: 'terlapor-a', nama: 'Terlapor Sintetis', status: 'terlapor' }],
  tersangka_list: [
    { id: 'suspect-a', nama: 'Tersangka Alfa Sintetis', status: 'tersangka', nik: '7400000000000001', pekerjaan: 'Wiraswasta', alamat: 'Alamat Alfa Sintetis' },
    { id: 'suspect-b', nama: 'Tersangka Beta Sintetis', status: 'tersangka', nik: '7400000000000002', pekerjaan: 'Karyawan', alamat: 'Alamat Beta Sintetis' }
  ],
  kasat_nama: 'KASAT SINTETIS ALFA',
  kasat_pangkat: 'AKP',
  kasat_nrp: '12345001',
  penyidik_1_nama: 'PENYIDIK SINTETIS BETA',
  penyidik_1_pangkat: 'IPDA',
  penyidik_1_nrp: '12345002',
  penyidik_1_jabatan: 'Penyidik',
  investigators: [],
  references: {},
  status: 'active'
};

const s383TestCase = {
  id: S383_HARNESS_CASE_ID,
  no_lp: 'LP/SINTETIS-S383/01/V/2026',
  tanggal_lp: '2026-05-05',
  tindak_pidana: 'Tindak pidana uji S-38.3',
  pasal_uu: 'Pasal 143 KUHAP 2025 (Sintetis)',
  pelapor_name: 'Korban Epsilon Disabilitas',
  terlapor_name: 'Tersangka Gamma Sintetis',
  tersangka_list: s383HarnessSuspects,
  saksi_list: s383HarnessWitnesses,
  victims: s383HarnessVictims,
  pelapor_list: s383HarnessVictims,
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
    tahap8Case: { NAMA_PIHAK: 'Biodata Lama Bocor', NAMA_SAKSI: 'Biodata Lama Bocor' }
  },
  status: 'active'
};

const lifecycleTestCase = {
  id: LIFECYCLE_HARNESS_CASE_ID,
  no_lp: 'LP/SINTETIS-MULTI/37/V/2026',
  tanggal_lp: '2026-05-09',
  tindak_pidana: 'Tindak pidana uji multi-tersangka & TAP_TSK',
  pasal_uu: 'Pasal 170 KUHP (Sintetis)',
  pelapor_name: 'Pelapor Sintetis Multi',
  nama_terlapor: '',
  terlapor_name: '',
  terlapor_list: [],
  tersangka_list: lifecycleHarnessSuspects,
  kasat_nama: 'KASAT SINTETIS ALFA',
  kasat_pangkat: 'AKP',
  kasat_nrp: '12345001',
  penyidik_1_nama: 'PENYIDIK SINTETIS BETA',
  penyidik_1_pangkat: 'IPDA',
  penyidik_1_nrp: '12345002',
  penyidik_1_jabatan: 'Penyidik',
  investigators: [],
  references: {
    terlapor_list: [],
    tersangka_list: lifecycleHarnessSuspects
  },
  status: 'active'
};

const penyitaanTestCase = {
  id: PENYITAAN_HARNESS_CASE_ID,
  no_lp: 'LP/B/S17/V/2026/SPKT/Polres Koltim',
  tanggal_lp: '2026-05-01',
  tindak_pidana: 'Pencurian dengan Pemberatan (Sintetis S-17)',
  pasal_uu: 'Pasal 363 KUHP (Sintetis)',
  pelapor_name: 'Korban Delta Penyitaan',
  terlapor_name: 'Tersangka Gamma Penyitaan',
  locus: 'Desa Tirawuta, Kab. Kolaka Timur',
  tempus: '01 Mei 2026, Pukul 09.00 WITA',
  tersangka_list: penyitaanHarnessSuspects,
  saksi_list: penyitaanHarnessWitnesses,
  victims: penyitaanHarnessVictims,
  pelapor_list: penyitaanHarnessVictims,
  kasat_nama: 'KASAT SINTETIS S17',
  kasat_pangkat: 'AKP',
  kasat_nrp: '78010001',
  penyidik_1_nama: 'PENYIDIK SINTETIS S17',
  penyidik_1_pangkat: 'IPDA',
  penyidik_1_nrp: '85020002',
  penyidik_1_jabatan: 'Penyidik',
  investigators: penyitaanHarnessPersonnel.slice(1),
  references: {
    saksi_list: penyitaanHarnessWitnesses,
    tersangka_list: penyitaanHarnessSuspects,
    victims: penyitaanHarnessVictims,
    pelapor_list: penyitaanHarnessVictims
  },
  status: 'active'
};

const penyitaanEmptyTestCase = {
  ...penyitaanTestCase,
  id: PENYITAAN_EMPTY_HARNESS_CASE_ID,
  no_lp: 'LP/B/S17-0/V/2026/SPKT/Polres Koltim',
  tindak_pidana: 'Pencurian Sintetis (0 BA Sita)'
};

function App() {
  const [mode, setMode] = useState('spdp');
  const [spdpCode, setSpdpCode] = useState(spdpCodes[0]);
  const [s383Code, setS383Code] = useState(s383Codes[0]);
  const [lifecycleCode, setLifecycleCode] = useState(lifecycleCodes[0]);
  const [penyitaanCode, setPenyitaanCode] = useState('BA_PENYITAAN');
  const [penyitaanScenario, setPenyitaanScenario] = useState('multi');
  const [failDocsWrite, setFailDocsWrite] = useState(false);
  const [writeCount, setWriteCount] = useState(0);

  useEffect(() => {
    const onWrite = (evt) => {
      if (evt?.detail?.table === 'documents') {
        setWriteCount((c) => c + 1);
      }
    };
    window.addEventListener('spdp-mock-write', onWrite);
    return () => window.removeEventListener('spdp-mock-write', onWrite);
  }, []);

  const toggleFailDocs = (checked) => {
    setFailDocsWrite(checked);
    setSimulatedMockWriteFailure(checked ? 'documents' : null);
  };

  const isS383 = mode === 's383';
  const isLifecycle = mode === 'lifecycle';
  const isPenyitaan = mode === 'penyitaan';
  const activeTemplates = isS383
    ? s383Templates
    : (isLifecycle ? lifecycleTemplates : (isPenyitaan ? penyitaanTemplates : spdpTemplates));
  const activeCase = isS383
    ? s383TestCase
    : (isLifecycle
      ? lifecycleTestCase
      : (isPenyitaan
        ? (penyitaanScenario === 'empty' ? penyitaanEmptyTestCase : penyitaanTestCase)
        : spdpTestCase));
  const activeCode = isS383
    ? s383Code
    : (isLifecycle ? lifecycleCode : (isPenyitaan ? penyitaanCode : spdpCode));
  const activeCodes = isS383
    ? s383Codes
    : (isLifecycle ? lifecycleCodes : (isPenyitaan ? penyitaanCodes : spdpCodes));
  const selected = activeTemplates.find((t) => t.code === activeCode) || activeTemplates[0];

  return (
    <>
      <div style={{ padding: 12, background: '#11161F', color: '#F8FAFC', borderBottom: '1px solid #334155', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <strong>UJI TERISOLASI — Server Tiruan Lokal Aktif</strong>
        <button
          type="button"
          onClick={() => setMode('spdp')}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #475569', background: mode === 'spdp' ? '#FF2A2A' : '#1E293B', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Uji SPDP Korwas PPNS
        </button>
        <button
          type="button"
          onClick={() => setMode('s383')}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #475569', background: isS383 ? '#FF2A2A' : '#1E293B', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Uji S-38.3 (BA Hak Tanpa Nomor &amp; Kerentanan)
        </button>
        <button
          type="button"
          onClick={() => setMode('lifecycle')}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #475569', background: isLifecycle ? '#FF2A2A' : '#1E293B', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Uji Multi-Tersangka &amp; Siklus TAP_TSK
        </button>
        <button
          type="button"
          onClick={() => setMode('penyitaan')}
          style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #475569', background: isPenyitaan ? '#FF2A2A' : '#1E293B', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Uji Penyitaan S-17
        </button>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span>Varian</span>
          <select
            value={activeCode}
            onChange={(e) => {
              if (isS383) setS383Code(e.target.value);
              else if (isLifecycle) setLifecycleCode(e.target.value);
              else if (isPenyitaan) setPenyitaanCode(e.target.value);
              else setSpdpCode(e.target.value);
            }}
            style={{ background: '#0B0E14', color: '#fff', border: '1px solid #475569', borderRadius: 4, padding: '3px 6px' }}
          >
            {activeCodes.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        {isPenyitaan && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setPenyitaanScenario('multi')}
              style={{ padding: '3px 8px', borderRadius: 5, border: '1px solid #475569', background: penyitaanScenario === 'multi' ? '#10B981' : '#1E293B', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
            >
              Skenario Multi-BA (2 BA)
            </button>
            <button
              type="button"
              onClick={() => setPenyitaanScenario('empty')}
              style={{ padding: '3px 8px', borderRadius: 5, border: '1px solid #475569', background: penyitaanScenario === 'empty' ? '#F59E0B' : '#1E293B', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
            >
              Skenario 0 BA Sita
            </button>
            <span style={{ fontSize: 12, color: '#94A3B8' }}>
              {penyitaanScenario === 'empty'
                ? '1 SP.Sita + 0 BA Penyitaan + 4 Personel Polri'
                : '1 SP.Sita + 1 SPDP + 2 BA Penyitaan (4 Mei & 11 Mei 2026) + 4 Personel Polri'}{' '}
              • Tulis: <strong style={{ color: '#fff' }}>{writeCount}</strong>
            </span>
          </div>
        )}
        {isLifecycle && (
          <span style={{ fontSize: 12, color: '#94A3B8' }}>
            2 Tersangka Resmi (S.Tap.Tsk/37 &amp; S.Tap.Tsk/38) + 1 Tersangka Menunggu S.Tap.Tsk. Terlapor: 0.
          </span>
        )}
        {isS383 && (
          <>
            <span style={{ fontSize: 12, color: '#94A3B8' }}>
              Subjek: Saksi Alfa (Perempuan, punya 028), Saksi Beta (Lansia+Disabilitas, belum 028), Saksi Citra (Perempuan+Lansia, punya 028), Tersangka Delta (Perempuan, punya 027), Korban Epsilon (Perempuan+Disabilitas). Tulis: <strong style={{ color: '#fff' }}>{writeCount}</strong>
            </span>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#FDE68A' }}>
              <input type="checkbox" checked={failDocsWrite} onChange={(e) => toggleFailDocs(e.target.checked)} />
              <span>Simulasi Gagal Simpan Arsip</span>
            </label>
          </>
        )}
      </div>
      <MindikGeneratorView
        key={`${mode}_${isPenyitaan ? penyitaanScenario : 'std'}_${activeCode}`}
        cases={[activeCase]}
        personnel={isPenyitaan ? penyitaanHarnessPersonnel : []}
        initialCase={activeCase}
        initialTemplate={selected}
        templates={allHarnessTemplates}
        userRole="super_admin"
      />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
