import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import MindikGeneratorView from '../../src/views/mindik/MindikGeneratorView.jsx';
import '../../src/index.css';
import '../../src/App.css';
import '../../src/views/mindik/MindikTree.css';
import testMetadata from '../../docs/spdp-korwas-metadata-uji.json';
import inventory from '../../docs/audit-mindik-tag-inventory.json';
import {getMindikPreset, convertPresetToDynamicFields} from '../../src/constants/mindikPresets.js';

const codes = ['SPDP_KORWAS_PPNS_TSK_ORANG','SPDP_KORWAS_PPNS_TSK_KORPORASI','SPDP_KORWAS_PPNS_TANPA_TSK','SPDP_TSK'];
const templates = codes.map(code => ({id:code, code, title:inventory.find(x => x.kode === code)?.judul || code, category:'SURAT', file_path:`http://127.0.0.1:5187/local-docx/${code}`, dynamic_fields:testMetadata.templates[code]?.dynamic_fields || convertPresetToDynamicFields(getMindikPreset(code) || [])}));
const testCase = {id:'synthetic-case', no_lp:'LP/SINTETIS/2026', tanggal_lp:'2026-01-02', tindak_pidana:'Tindak pidana sintetis', pasal_uu:'Pasal sintetis', pelapor_name:'Pelapor Sintetis', terlapor_name:'Terlapor Sintetis', terlapor_list:[{nama:'Terlapor Sintetis',status:'terlapor'}], tersangka_list:[{id:'synthetic-suspect',nama:'Tersangka Sintetis',status:'tersangka'}], kasat_nama:'KASAT SINTETIS ALFA',kasat_pangkat:'AKP',kasat_nrp:'12345001',penyidik_1_nama:'PENYIDIK SINTETIS BETA',penyidik_1_pangkat:'IPDA',penyidik_1_nrp:'12345002',penyidik_1_jabatan:'Penyidik',investigators:[], references:{}, status:'active'};
function App() { const [code,setCode]=useState(codes[0]); const selected = templates.find(t=>t.code===code); return <><div style={{padding:12,background:'#fff',color:'#000'}}><strong>UJI TERISOLASI — Supabase Production dinonaktifkan</strong><label> Varian <select value={code} onChange={e=>setCode(e.target.value)}>{codes.map(c=><option key={c}>{c}</option>)}</select></label></div><MindikGeneratorView key={code} cases={[testCase]} initialCase={testCase} initialTemplate={selected} templates={templates} userRole="super_admin" /></>; }
createRoot(document.getElementById('root')).render(<App />);
