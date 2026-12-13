import React from 'react';
import {
  toIsoDateString,
  formatTanggalIndonesia,
  parseDateParts,
  formatJamPolri,
  buildWaktuBATags,
  TAHAP_7_STATUS_DIUNDANG_OPTIONS,
  TAHAP_7_ALASAN_CABUT_DPO_OPTIONS
} from '../../services/mindikGenerator';
import PersonIdentity11Form, { TwoWitnessBaCards } from './PersonIdentity11Form';

export default function Tahap7FormPanel({
  tahap7UiCfg,
  currentTemplate,
  formValues,
  handleInputChange,
  handleBatchInputChange,
  handleSelectSaksiBa,
  allCaseSubjects,
  activeSuspect,
  currentCase
}) {
  if (!tahap7UiCfg?.isTahap7Doc) return null;

  return (
    <>
      {tahap7UiCfg.isTahap7Doc && (() => {
                    const badgeMapT7 = {
                      '01_KLARIFIKASI': 'A.6 · KLARIFIKASI',
                      '02_SP2HP_LIDIK': 'S-51.1 · SP2HP LIDIK',
                      '03_SP2HP_SIDIK': 'S-51.1 · SP2HP SIDIK',
                      '04_DPO': 'S-23 · DPO',
                      '05_BANTUAN_DPO': 'S-23.1 · BANTUAN DPO',
                      '06_BA_CARI_DPO': 'S-23.2 · BA CARI DPO',
                      '07_BA_SERAH_DIRI': 'S-23.3 · SERAH DIRI',
                      '08_CABUT_DPO': 'S-23.5 · CABUT DPO',
                      '09_BERITAHU_CABUT_DPO': 'S-23.6 · INFO CABUT DPO',
                      '10_DPB': 'S-24 · DPB',
                      '11_BANTUAN_DPB': 'S-24.1 · BANTUAN DPB',
                      '12_BA_CARI_DPB': 'S-24.2 · BA CARI DPB',
                      '13_BA_SERAH_DPB': 'S-24.3 · SERAH BARANG DPB',
                      '14_CABUT_DPB': 'S-24.4 · CABUT DPB',
                      '15_BERITAHU_CABUT_DPB': 'S-24.5 · INFO CABUT DPB'
                    };
                    const t7BaSuf = tahap7UiCfg.baSuffix;
                    const effT7BaDate = t7BaSuf ? (toIsoDateString(formValues[`TANGGAL_${t7BaSuf}_DATE`]) || toIsoDateString(formValues.TANGGAL_SURAT) || '') : '';
                    const effT7BaTime = t7BaSuf ? (formValues[`JAM_${t7BaSuf}_TIME`] || '10:00') : '10:00';
                    const previewT7BaTags = t7BaSuf ? buildWaktuBATags(effT7BaDate, effT7BaTime, t7BaSuf, formValues.TANGGAL_SURAT) : {};
                    const effKlarifDate = toIsoDateString(formValues.TANGGAL_KLARIFIKASI_DATE || formValues.TANGGAL_KLARIFIKASI) || '';
                    const effKlarifTime = formValues.JAM_KLARIFIKASI_TIME || '09:00';
                    const parsedKlarifUi = effKlarifDate ? parseDateParts(effKlarifDate) : { hari: '', tanggalLengkap: '' };
                    const curAlasanCabutDpo = String(formValues.ALASAN_CABUT_DPO || '');
                    const isKnownAlasanCabutDpo = TAHAP_7_ALASAN_CABUT_DPO_OPTIONS.includes(curAlasanCabutDpo);
                    const alasanCabutDropdownVal = curAlasanCabutDpo === '' ? '' : (isKnownAlasanCabutDpo ? curAlasanCabutDpo : '__CUSTOM__');

                    return (
                      <div style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: '#161D2A',
                        border: '1px solid rgba(244, 63, 94, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                            Data Khusus {currentTemplate?.title || currentTemplate?.name || 'Tahap 7'}
                          </span>
                          <span className="mono" style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'rgba(244, 63, 94, 0.14)',
                            border: '1px solid rgba(244, 63, 94, 0.35)',
                            color: '#FDA4AF'
                          }}>
                            {badgeMapT7[tahap7UiCfg.subtype] || 'TAHAP 7'}
                          </span>
                        </div>

                        {/* 01. Surat Undangan Klarifikasi */}
                        {tahap7UiCfg.needsKlarifikasi && (
                          <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDA4AF' }}>Jadwal &amp; Pihak Undangan Klarifikasi (A.6)</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Status Pihak Diundang</label>
                                <select
                                  value={formValues.STATUS_DIUNDANG ?? 'Pelapor'}
                                  onChange={(e) => handleInputChange('STATUS_DIUNDANG', e.target.value)}
                                  className="form-select"
                                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                                >
                                  {TAHAP_7_STATUS_DIUNDANG_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat Klarifikasi</label>
                                <input type="text" value={formValues.TEMPAT_KLARIFIKASI ?? ''} onChange={(e) => handleInputChange('TEMPAT_KLARIFIKASI', e.target.value)} placeholder="Ruang Unit Idik Satreskrim Polres Kolaka Timur" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Klarifikasi</label>
                                <input type="date" value={effKlarifDate} onChange={(e) => handleInputChange('TANGGAL_KLARIFIKASI_DATE', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam Klarifikasi (WITA)</label>
                                <input type="time" value={effKlarifTime} onChange={(e) => handleInputChange('JAM_KLARIFIKASI_TIME', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                            </div>
                            <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                              Jadwal tercetak:{' '}
                              <strong style={{ color: '#FFFFFF' }}>
                                Hari {parsedKlarifUi.hari || '-'}, {effKlarifDate ? formatTanggalIndonesia(effKlarifDate) : '-'}, Pukul {formatJamPolri(effKlarifTime) || '09.00'} WITA
                              </strong>
                            </div>
                            <div>
                              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Dokumen / Berkas yang Diminta Dibawa</label>
                              <textarea rows={2} value={formValues.DOKUMEN_DIBAWA_KLARIFIKASI ?? ''} onChange={(e) => handleInputChange('DOKUMEN_DIBAWA_KLARIFIKASI', e.target.value)} placeholder="Contoh: KTP asli, bukti transaksi/kwitansi, dokumen kepemilikan terkait..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                            </div>
                          </div>
                        )}

                        {/* 02. SP2HP Penyelidikan */}
                        {tahap7UiCfg.needsSp2hpLidik && (
                          <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>Perkembangan Penyelidikan &amp; Rencana Tindak Lanjut (SP2HP Lidik)</div>
                            {[1, 2, 3].map((n) => (
                              <input key={`pl_${n}`} type="text" value={formValues[`PERKEMBANGAN_LIDIK_${n}`] ?? ''} onChange={(e) => handleInputChange(`PERKEMBANGAN_LIDIK_${n}`, e.target.value)} placeholder={`Perkembangan hasil penyelidikan butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                            ))}
                            {[1, 2, 3].map((n) => (
                              <input key={`rl_${n}`} type="text" value={formValues[`RTL_LIDIK_${n}`] ?? ''} onChange={(e) => handleInputChange(`RTL_LIDIK_${n}`, e.target.value)} placeholder={`Rencana tindak lanjut penyelidikan butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                            ))}
                          </div>
                        )}

                        {/* 03. SP2HP Penyidikan */}
                        {tahap7UiCfg.needsSp2hpSidik && (
                          <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>Perkembangan Penyidikan &amp; Rencana Tindak Lanjut (SP2HP Sidik)</div>
                            {[1, 2, 3].map((n) => (
                              <input key={`ps_${n}`} type="text" value={formValues[`PERKEMBANGAN_SIDIK_${n}`] ?? ''} onChange={(e) => handleInputChange(`PERKEMBANGAN_SIDIK_${n}`, e.target.value)} placeholder={`Perkembangan hasil penyidikan butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                            ))}
                            {[1, 2, 3].map((n) => (
                              <input key={`rs_${n}`} type="text" value={formValues[`RTL_SIDIK_${n}`] ?? ''} onChange={(e) => handleInputChange(`RTL_SIDIK_${n}`, e.target.value)} placeholder={`Rencana tindak lanjut penyidikan butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                            ))}
                          </div>
                        )}

                        {/* 04 - 09. Kelompok DPO (Persist per-Tersangka) */}
                        {tahap7UiCfg.isDpoGroup && (
                          <>
                            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(244, 63, 94, 0.28)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDA4AF' }}>Rujukan &amp; Identitas Ciri-Ciri DPO (Tersimpan Per Tersangka)</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {tahap7UiCfg.subtype !== '04_DPO' && (
                                  <>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor DPO Induk</label>
                                      <input type="text" value={formValues.NO_DPO ?? ''} onChange={(e) => handleInputChange('NO_DPO', e.target.value)} placeholder="Otomatis dari arsip DPO tersangka" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal DPO Induk</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_DPO) || ''} onChange={(e) => handleInputChange('TGL_DPO', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                  </>
                                )}
                                {tahap7UiCfg.subtype === '09_BERITAHU_CABUT_DPO' && (
                                  <>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Pencabutan DPO</label>
                                      <input type="text" value={formValues.NO_CABUT_DPO ?? ''} onChange={(e) => handleInputChange('NO_CABUT_DPO', e.target.value)} placeholder="Otomatis dari arsip 08" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Pencabutan DPO</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_CABUT_DPO) || ''} onChange={(e) => handleInputChange('TGL_CABUT_DPO', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Bantuan DPO</label>
                                      <input type="text" value={formValues.NO_SURAT_BANTUAN_DPO ?? ''} onChange={(e) => handleInputChange('NO_SURAT_BANTUAN_DPO', e.target.value)} placeholder="Otomatis dari arsip 05" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Bantuan DPO</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_SURAT_BANTUAN_DPO) || ''} onChange={(e) => handleInputChange('TGL_SURAT_BANTUAN_DPO', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                  </>
                                )}
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Instansi Peminta Bantuan DPO</label>
                                  <input type="text" value={formValues.INSTANSI_PEMINTA_DPO ?? ''} onChange={(e) => handleInputChange('INSTANSI_PEMINTA_DPO', e.target.value)} placeholder="Satreskrim Polres Kolaka Timur / Satker Peminta" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Peminta DPO</label>
                                  <input type="text" value={formValues.NO_SURAT_PEMINTA_DPO ?? ''} onChange={(e) => handleInputChange('NO_SURAT_PEMINTA_DPO', e.target.value)} placeholder="Nomor surat permohonan" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Peminta DPO</label>
                                  <input type="date" value={toIsoDateString(formValues.TGL_SURAT_PEMINTA_DPO) || ''} onChange={(e) => handleInputChange('TGL_SURAT_PEMINTA_DPO', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. HP / Kontak Petugas / DPO</label>
                                  <input type="text" value={formValues.KONTAK_DPO ?? ''} onChange={(e) => handleInputChange('KONTAK_DPO', e.target.value)} placeholder="Kontak yang dapat dihubungi" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Register Tindak Pidana (Reg.TP)</label>
                                  <input type="text" value={formValues.NO_REG_TP_DPO ?? ''} onChange={(e) => handleInputChange('NO_REG_TP_DPO', e.target.value)} placeholder="Nomor register TP / DPO" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Rumus Sidik Jari (Dactiloscopy)</label>
                                  <input type="text" value={formValues.RUMUS_DACTILOSCOPY_DPO ?? ''} onChange={(e) => handleInputChange('RUMUS_DACTILOSCOPY_DPO', e.target.value)} placeholder="Rumus Dactiloscopy / Inafis" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Riwayat Hukuman / Perkara Sebelumnya</label>
                                <input type="text" value={formValues.RIWAYAT_HUKUM_DPO ?? ''} onChange={(e) => handleInputChange('RIWAYAT_HUKUM_DPO', e.target.value)} placeholder="Residivis / belum pernah dihukum / catatan kriminal" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Ciri-Ciri Khusus DPO (Tinggi, Kulit, Rambut, Tanda Lahir/Tato)</label>
                                <textarea rows={2} value={formValues.CIRI_KHUSUS_DPO ?? ''} onChange={(e) => handleInputChange('CIRI_KHUSUS_DPO', e.target.value)} placeholder="Contoh: Tinggi ±168 cm, kulit sawo matang, rambut ikal, bekas luka pelipis kanan..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Keterangan Lain-Lain DPO</label>
                                <input type="text" value={formValues.KET_LAIN_DPO ?? ''} onChange={(e) => handleInputChange('KET_LAIN_DPO', e.target.value)} placeholder="Alamat kerabat, kebiasaan, wilayah pelarian yang dicurigai" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                            </div>

                            {tahap7UiCfg.needsCariDpo && (
                              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#FDE68A', display: 'block' }}>Uraian Pelaksanaan Pencarian Orang (DPO)</label>
                                <textarea rows={2} value={formValues.URAIAN_CARI_DPO ?? ''} onChange={(e) => handleInputChange('URAIAN_CARI_DPO', e.target.value)} placeholder="Uraikan lokasi penyisiran, pemeriksaan keluarga/alamat, serta hasil pencarian..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                              </div>
                            )}

                            {tahap7UiCfg.needsSerahDiriDpo && (
                              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#A7F3D0' }}>Data Penyerahan Diri DPO</div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Kondisi Fisik Saat Menyerahkan Diri</label>
                                  <input type="text" value={formValues.KONDISI_FISIK_SERAH_DIRI ?? 'sehat jasmani dan rohani'} onChange={(e) => handleInputChange('KONDISI_FISIK_SERAH_DIRI', e.target.value)} placeholder="sehat jasmani dan rohani" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Kronologis Penyerahan Diri</label>
                                  <textarea rows={2} value={formValues.URAIAN_SERAH_DIRI ?? ''} onChange={(e) => handleInputChange('URAIAN_SERAH_DIRI', e.target.value)} placeholder="Uraikan kronologis kedatangan/penyerahan diri tersangka DPO di Mako..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                                </div>
                              </div>
                            )}

                            {tahap7UiCfg.needsCabutDpo && (
                              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>Alasan Pencabutan DPO</div>
                                <select
                                  value={alasanCabutDropdownVal}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v !== '__CUSTOM__') handleInputChange('ALASAN_CABUT_DPO', v);
                                  }}
                                  className="form-select"
                                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                                >
                                  <option value="">-- Pilih Alasan Pencabutan DPO --</option>
                                  {TAHAP_7_ALASAN_CABUT_DPO_OPTIONS.map((al) => (
                                    <option key={al} value={al}>{al}</option>
                                  ))}
                                  <option value="__CUSTOM__">-- Ketik Manual / Alasan Lain --</option>
                                </select>
                                <input type="text" value={formValues.ALASAN_CABUT_DPO ?? ''} onChange={(e) => handleInputChange('ALASAN_CABUT_DPO', e.target.value)} placeholder="telah tertangkap / menyerahkan diri / diserahkan / demi hukum" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                            )}
                          </>
                        )}

                        {/* 10 - 15. Kelompok DPB (15 Spesifikasi Barang + Rujukan + Kondisi) */}
                        {tahap7UiCfg.isDpbGroup && (
                          <>
                            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(56, 189, 248, 0.28)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>Rujukan &amp; 15 Spesifikasi Barang DPB (Tersimpan Otomatis Di Perkara)</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {tahap7UiCfg.subtype !== '10_DPB' && (
                                  <>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor DPB Induk</label>
                                      <input type="text" value={formValues.NO_DPB ?? ''} onChange={(e) => handleInputChange('NO_DPB', e.target.value)} placeholder="Otomatis dari arsip 10 DPB" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal DPB Induk</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_DPB) || ''} onChange={(e) => handleInputChange('TGL_DPB', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                  </>
                                )}
                                {tahap7UiCfg.subtype === '15_BERITAHU_CABUT_DPB' && (
                                  <>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Pencabutan DPB (14)</label>
                                      <input type="text" value={formValues.NO_CABUT_DPB ?? ''} onChange={(e) => handleInputChange('NO_CABUT_DPB', e.target.value)} placeholder="Otomatis dari arsip 14" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Pencabutan DPB</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_CABUT_DPB) || ''} onChange={(e) => handleInputChange('TGL_CABUT_DPB', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Bantuan DPB (11)</label>
                                      <input type="text" value={formValues.NO_SURAT_BANTUAN_DPB ?? ''} onChange={(e) => handleInputChange('NO_SURAT_BANTUAN_DPB', e.target.value)} placeholder="Otomatis dari arsip 11" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                    <div>
                                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Bantuan DPB</label>
                                      <input type="date" value={toIsoDateString(formValues.TGL_SURAT_BANTUAN_DPB) || ''} onChange={(e) => handleInputChange('TGL_SURAT_BANTUAN_DPB', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                    </div>
                                  </>
                                )}
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Penetapan Sita PN (Rujukan)</label>
                                  <input type="text" value={formValues.NO_TAP_SITA_DPB ?? ''} onChange={(e) => handleInputChange('NO_TAP_SITA_DPB', e.target.value)} placeholder="Otomatis / nomor Tap Sita" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Penetapan Sita PN</label>
                                  <input type="date" value={toIsoDateString(formValues.TGL_TAP_SITA_DPB) || ''} onChange={(e) => handleInputChange('TGL_TAP_SITA_DPB', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nama / Jenis Barang DPB</label>
                                  <input type="text" value={formValues.NAMA_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('NAMA_BARANG_DPB', e.target.value)} placeholder="Contoh: 1 unit Sepeda Motor Honda CRF" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jumlah Barang</label>
                                  <input type="text" value={formValues.JUMLAH_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('JUMLAH_BARANG_DPB', e.target.value)} placeholder="Contoh: 1 (satu) unit" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Merk / Tipe Barang</label>
                                  <input type="text" value={formValues.MERK_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('MERK_BARANG_DPB', e.target.value)} placeholder="Merk / tipe" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Warna Barang</label>
                                  <input type="text" value={formValues.WARNA_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('WARNA_BARANG_DPB', e.target.value)} placeholder="Hitam / Merah / Silver" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tahun Pembuatan</label>
                                  <input type="text" value={formValues.TAHUN_BUAT_DPB ?? ''} onChange={(e) => handleInputChange('TAHUN_BUAT_DPB', e.target.value)} placeholder="Contoh: 2024" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat Pembuatan / Perakitan</label>
                                  <input type="text" value={formValues.TEMPAT_BUAT_DPB ?? ''} onChange={(e) => handleInputChange('TEMPAT_BUAT_DPB', e.target.value)} placeholder="Indonesia / Jepang / dll." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Taksiran Harga Barang</label>
                                  <input type="text" value={formValues.TAKSIRAN_HARGA_DPB ?? ''} onChange={(e) => handleInputChange('TAKSIRAN_HARGA_DPB', e.target.value)} placeholder="Contoh: Rp 25.000.000,-" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor Seri</label>
                                  <input type="text" value={formValues.NO_SERI_DPB ?? ''} onChange={(e) => handleInputChange('NO_SERI_DPB', e.target.value)} placeholder="Serial number" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor IMEI (HP/Elektronik)</label>
                                  <input type="text" value={formValues.NO_IMEI_DPB ?? ''} onChange={(e) => handleInputChange('NO_IMEI_DPB', e.target.value)} placeholder="IMEI 1 / IMEI 2" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor Rangka (Kendaraan)</label>
                                  <input type="text" value={formValues.NO_RANGKA_DPB ?? ''} onChange={(e) => handleInputChange('NO_RANGKA_DPB', e.target.value)} placeholder="Nomor rangka" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor Mesin (Kendaraan)</label>
                                  <input type="text" value={formValues.NO_MESIN_DPB ?? ''} onChange={(e) => handleInputChange('NO_MESIN_DPB', e.target.value)} placeholder="Nomor mesin" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanda Khusus Barang</label>
                                  <input type="text" value={formValues.TANDA_KHUSUS_DPB ?? ''} onChange={(e) => handleInputChange('TANDA_KHUSUS_DPB', e.target.value)} placeholder="Stiker, goresan, nopol, modifikasi" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Kondisi Barang Terkini</label>
                                  <input type="text" value={formValues.KONDISI_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('KONDISI_BARANG_DPB', e.target.value)} placeholder="Baik / utuh / rusak ringan / dalam penguasaan" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Ciri-Ciri Fisik Barang</label>
                                <input type="text" value={formValues.CIRI_BARANG_DPB ?? ''} onChange={(e) => handleInputChange('CIRI_BARANG_DPB', e.target.value)} placeholder="Detail fisik / spesifikasi khusus" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Cara Hilangnya / Keadaan Terakhir</label>
                                  <input type="text" value={formValues.CARA_HILANG_DPB ?? ''} onChange={(e) => handleInputChange('CARA_HILANG_DPB', e.target.value)} placeholder="Diduga dibawa pelaku / digelapkan / dicuri" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Keterangan Tambahan Barang</label>
                                  <input type="text" value={formValues.KET_TAMBAHAN_DPB ?? ''} onChange={(e) => handleInputChange('KET_TAMBAHAN_DPB', e.target.value)} placeholder="Nomor BPKB/STNK atau keterangan tambahan" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                                </div>
                              </div>
                            </div>

                            {tahap7UiCfg.needsCariDpb && (
                              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#FDE68A', display: 'block' }}>Uraian Pelaksanaan Pencarian Barang (DPB)</label>
                                <textarea rows={2} value={formValues.URAIAN_CARI_DPB ?? ''} onChange={(e) => handleInputChange('URAIAN_CARI_DPB', e.target.value)} placeholder="Uraikan pencarian fisik/penelusuran lokasi barang DPB..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                              </div>
                            )}

                            {tahap7UiCfg.needsSerahDpb && (
                              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#A7F3D0' }}>Rincian &amp; Uraian Penyerahan Barang DPB (S-24.3)</div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Rincian Barang yang Diserahkan</label>
                                  <textarea rows={2} value={formValues.RINCIAN_BARANG_SERAH_DPB ?? ''} onChange={(e) => handleInputChange('RINCIAN_BARANG_SERAH_DPB', e.target.value)} placeholder="Rincian barang beserta identitas/ciri saat diserahkan..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pelaksanaan Penyerahan Barang DPB</label>
                                  <textarea rows={2} value={formValues.URAIAN_SERAH_DPB ?? ''} onChange={(e) => handleInputChange('URAIAN_SERAH_DPB', e.target.value)} placeholder="Uraikan kronologis penyerahan barang dari penguasa kepada penyidik..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                                </div>
                              </div>
                            )}

                            {tahap7UiCfg.needsPenguasaBarang && (
                              <PersonIdentity11Form
                                suffix="PENGUASA"
                                title="Identitas Penguasa Barang yang Menyerahkan (11 Butir)"
                                badge="PENGUASA BARANG"
                                accentColor="rgba(52, 211, 153, 0.34)"
                                formValues={formValues}
                                onChangeField={handleInputChange}
                                onBatchPopulate={handleBatchInputChange}
                                subjectPool={[...allCaseSubjects.saksi, ...allCaseSubjects.terlapor, ...allCaseSubjects.tersangka]}
                                poolLabel="-- Salin Identitas dari Subjek Perkara (Opsional) --"
                                allCaseSubjects={allCaseSubjects}
                                activeSuspect={activeSuspect}
                                currentCase={currentCase}
                              />
                            )}
                          </>
                        )}

                        {/* Waktu BA Reusable untuk 06, 07, 12, dan 13 */}
                        {tahap7UiCfg.needsWaktuBA && t7BaSuf && (
                          <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>
                              Waktu Berita Acara ({t7BaSuf.replace(/_/g, ' ')})
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Pelaksanaan BA</label>
                                <input type="date" value={effT7BaDate} onChange={(e) => handleInputChange(`TANGGAL_${t7BaSuf}_DATE`, e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                              <div>
                                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam (WITA)</label>
                                <input type="time" value={effT7BaTime} onChange={(e) => handleInputChange(`JAM_${t7BaSuf}_TIME`, e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                              </div>
                            </div>
                            <div style={{ padding: '8px 10px', borderRadius: '8px', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.16)', fontSize: '11px', color: '#94A3B8' }}>
                              Terurai:{' '}
                              <strong style={{ color: '#FFFFFF' }}>
                                Hari {previewT7BaTags[`HARI_${t7BaSuf}`] || '-'} tanggal {previewT7BaTags[`TANGGAL_${t7BaSuf}`] || '-'} bulan {previewT7BaTags[`BULAN_${t7BaSuf}`] || '-'} tahun {previewT7BaTags[`TAHUN_${t7BaSuf}`] || '-'} ({previewT7BaTags[`TERBILANG_TAHUN_${t7BaSuf}`] || '-'}), Pukul {previewT7BaTags[`JAM_${t7BaSuf}`] || '10.00'} WITA
                              </strong>
                            </div>
                          </div>
                        )}

                        {/* 2 Saksi BA untuk 06, 07, 12, dan 13 */}
                        {tahap7UiCfg.needs2Saksi && (
                          <TwoWitnessBaCards
                            formValues={formValues}
                            onChangeField={handleInputChange}
                            onSelectCaseWitness={handleSelectSaksiBa}
                            saksiPool={allCaseSubjects.saksi}
                            includeJabatan={false}
                            cardTitlePrefix="Saksi"
                          />
                        )}
                      </div>
                    );
                  })()}
    </>
  );
}
