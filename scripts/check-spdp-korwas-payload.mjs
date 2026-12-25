import { createServer } from 'vite';
import assert from 'node:assert/strict';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { buildMindikPayload } = await server.ssrLoadModule('/src/services/mindikGenerator.js');
  const templates = ['SPDP_KORWAS_PPNS_TSK_ORANG', 'SPDP_KORWAS_PPNS_TSK_KORPORASI', 'SPDP_KORWAS_PPNS_TANPA_TSK', 'SPDP_TSK'];
  for (const code of templates) {
    const payload = buildMindikPayload({
      activeCase: { no_lp: 'LP/SINTETIS/001', tindak_pidana: 'Perkara sintetis', terlapor_name: 'Terlapor Sintetis' },
      template: { code, title: code },
      formValues: { NOMOR_SURAT: 'B/SINTETIS/01', TANGGAL_SURAT: '2026-03-04', TEMPAT_SURAT: 'Tirawuta', TUJUAN_SURAT: 'Penerima Sintetis', ALAMAT_TUJUAN: 'Alamat Sintetis', SATKER_PPNS: 'Satker Sintetis', NO_AKTA_PENDIRIAN_KORPORASI: 'AKTA-SINTETIS', TEMPAT_TGL_PENDIRIAN_KORPORASI: 'Kota Sintetis, 4 Maret 2020' },
      suspectsList: [], archivedDocs: []
    });
    const keys = ['NOMOR_SURAT','TANGGAL_SURAT','TEMPAT_SURAT','TUJUAN_SURAT','ALAMAT_TUJUAN','SATKER_PPNS','NO_AKTA_PENDIRIAN_KORPORASI','TEMPAT_TGL_PENDIRIAN_KORPORASI','NAMA_TERLAPOR'];
    console.log(code, JSON.stringify(Object.fromEntries(keys.map(k => [k, payload[k] ?? null]))));
  }
  const suspect = {id:'suspect-a', nama:'Subjek Alfa'};
  const doc = {id:'tap-a', template_code:'TAP_TSK',doc_number:'TAP-UJI-19',meta_values:{TANGGAL_SURAT:'2026-02-19',target_suspect_id:'suspect-a',target_suspect_name:'Subjek Alfa'},created_at:'2026-02-19T00:00:00Z'};
  const input = {activeCase:{},activeSuspect:suspect,template:{code:'SPDP_KORWAS_PPNS_TSK_ORANG'},formValues:{},archivedDocs:[doc]};
  const withArchive = buildMindikPayload(input);
  assert.equal(withArchive.NO_SP_TAP_TSK,'TAP-UJI-19');
  assert.equal(withArchive.TGL_SP_TAP_TSK,'19 Februari 2026');
  const wrongSubject = buildMindikPayload({...input,activeSuspect:{id:'suspect-b',nama:'Subjek Beta'}});
  assert.notEqual(wrongSubject.NO_SP_TAP_TSK,'TAP-UJI-19');
  console.log('Rujukan TAP untuk subjek yang cocok dan subjek berbeda: lulus.');
} finally { await server.close(); }
