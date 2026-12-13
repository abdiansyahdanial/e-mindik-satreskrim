import React from 'react';
import {
  toIsoDateString,
  parseDateParts,
  buildWaktuBATags
} from '../../services/mindikGenerator';
import PersonIdentity11Form, { TwoWitnessBaCards } from './PersonIdentity11Form';

export default function Tahap6FormPanel({
  tahap6UiCfg,
  currentTemplate,
  formValues,
  handleInputChange,
  handleBatchInputChange,
  handleSelectSaksiBa,
  allCaseSubjects,
  activeSuspect,
  currentCase
}) {
  if (!tahap6UiCfg?.isTahap6Doc || tahap6UiCfg?.needsTapTskNotice) return null;

  return (
    <>
      {tahap6UiCfg.isTahap6Doc && !tahap6UiCfg.needsTapTskNotice && (() => {
      const badgeMapT6 = {
        '01_BA_TAHAP_2': 'S-50.4',
        '02_VER_LUKA': 'S-48 (VER)',
        '03_VER_PSIKIATRI': 'S-48 (VEP)',
        '04_BA_CARI_SAKSI': 'S-5.16',
        '05_BAWA_SAKSI': 'S-5.2 & S-5.3',
        '06_BAWA_TSK': 'S-5.7 & S-5.8',
        '07_BAWA_HADAP': 'S-5.14 & S-5.15',
        '10_SPDP_P20': 'S-2.2 (P-20)',
        '11_BUNGKUS_SEGEL_BB': 'S-17.7 & S-17.8'
      };
      const t6BaSuf = tahap6UiCfg.baSuffix;
      const effT6BaDate = t6BaSuf ? (toIsoDateString(formValues[`TANGGAL_${t6BaSuf}_DATE`]) || toIsoDateString(formValues.TANGGAL_SURAT) || '') : '';
      const effT6BaTime = t6BaSuf ? (formValues[`JAM_${t6BaSuf}_TIME`] || '10:00') : '10:00';
      const previewT6BaTags = t6BaSuf ? buildWaktuBATags(effT6BaDate, effT6BaTime, t6BaSuf, formValues.TANGGAL_SURAT) : {};
      const parsedVerLapor = formValues.TANGGAL_LAPOR_VER_DATE ? parseDateParts(formValues.TANGGAL_LAPOR_VER_DATE) : null;
      const parsedVerTemu = formValues.TANGGAL_TEMU_VER_DATE ? parseDateParts(formValues.TANGGAL_TEMU_VER_DATE) : null;

      return (
        <div style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Data Khusus {currentTemplate?.title || currentTemplate?.name || 'Dokumen'}
            </span>
            <span className="mono" style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(56, 189, 248, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#7DD3FC'
            }}>
              {badgeMapT6[tahap6UiCfg.subtype] || 'TAHAP 6'}
            </span>
          </div>

          {/* Waktu BA Reusable untuk 01, 04, 05, 06, 07, 11 */}
          {tahap6UiCfg.needsWaktuBA && t6BaSuf && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>
                Waktu Berita Acara ({t6BaSuf.replace(/_/g, ' ')})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Pelaksanaan BA</label>
                  <input type="date" value={effT6BaDate} onChange={(e) => handleInputChange(`TANGGAL_${t6BaSuf}_DATE`, e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam (WITA)</label>
                  <input type="time" value={effT6BaTime} onChange={(e) => handleInputChange(`JAM_${t6BaSuf}_TIME`, e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                Terurai: <strong style={{ color: '#FFFFFF' }}>
                  Hari {previewT6BaTags[`HARI_${t6BaSuf}`] || '-'} tgl {previewT6BaTags[`TANGGAL_${t6BaSuf}`] || '-'} {previewT6BaTags[`BULAN_${t6BaSuf}`] || '-'} {previewT6BaTags[`TAHUN_${t6BaSuf}`] || '-'} ({previewT6BaTags[`TERBILANG_TAHUN_${t6BaSuf}`] || '-'}), Pukul {previewT6BaTags[`JAM_${t6BaSuf}`] || '10.00'} WITA
                </strong>
              </div>
            </div>
          )}

          {/* 01. BA Penyerahan Tsk & BB Tahap II */}
          {tahap6UiCfg.needsTahap2BA && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
                Rujukan P-21, Jaksa Penerima &amp; Lokasi Penyerahan Tahap II
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat P-21 Kejari</label>
                  <input type="text" value={formValues.NO_P21_KN ?? ''} onChange={(e) => handleInputChange('NO_P21_KN', e.target.value)} placeholder="Otomatis dari arsip atau manual" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat P-21 Kejari</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_P21_KN) || ''} onChange={(e) => handleInputChange('TGL_P21_KN', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nama Jaksa Penerima</label>
                  <input type="text" value={formValues.NAMA_JAKSA_PENERIMA ?? ''} onChange={(e) => handleInputChange('NAMA_JAKSA_PENERIMA', e.target.value)} placeholder="Nama Jaksa Penuntut Umum penerima" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Pangkat / Jabatan Jaksa</label>
                  <input type="text" value={formValues.PANGKAT_JABATAN_JAKSA ?? ''} onChange={(e) => handleInputChange('PANGKAT_JABATAN_JAKSA', e.target.value)} placeholder="Contoh: Jaksa Pratama / NRP..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat Penyerahan Tahap II</label>
                  <input type="text" value={formValues.TEMPAT_TAHAP_2 ?? 'Kolaka'} onChange={(e) => handleInputChange('TEMPAT_TAHAP_2', e.target.value)} placeholder="Kolaka" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
            </div>
          )}

          {/* 02 & 03. Visum et Repertum / Psikiatrikum */}
          {tahap6UiCfg.needsVisum && (
            <>
              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>Rumah Sakit / Fasilitas Kesehatan Tujuan</div>
                <input type="text" value={formValues.NAMA_RUMAH_SAKIT ?? ''} onChange={(e) => handleInputChange('NAMA_RUMAH_SAKIT', e.target.value)} placeholder="Contoh: RSUD Kab. Kolaka Timur / Rumah Sakit Bhayangkara" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
              </div>

              <PersonIdentity11Form
                suffix="KORBAN"
                title="Identitas Korban (11 Butir)"
                badge="KORBAN"
                accentColor="rgba(245, 158, 11, 0.34)"
                formValues={formValues}
                onChangeField={handleInputChange}
                onBatchPopulate={handleBatchInputChange}
                subjectPool={allCaseSubjects.pelapor}
                poolLabel="-- Pilih dari Pelapor / Korban Perkara --"
                allCaseSubjects={allCaseSubjects}
                activeSuspect={activeSuspect}
                currentCase={currentCase}
              />

              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>Waktu Pelaporan &amp; Penemuan Korban</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Lapor / Pengaduan</label>
                    <input type="date" value={toIsoDateString(formValues.TANGGAL_LAPOR_VER_DATE) || ''} onChange={(e) => handleInputChange('TANGGAL_LAPOR_VER_DATE', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    {parsedVerLapor?.hari && <span style={{ fontSize: '10px', color: '#94A3B8' }}>Hari {parsedVerLapor.hari}</span>}
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam Lapor (WITA)</label>
                    <input type="time" value={formValues.JAM_LAPOR_VER_TIME ?? ''} onChange={(e) => handleInputChange('JAM_LAPOR_VER_TIME', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Pihak Penemu / Pelapor</label>
                    <input type="text" value={formValues.PIHAK_PENEMU_VER ?? ''} onChange={(e) => handleInputChange('PIHAK_PENEMU_VER', e.target.value)} placeholder="Nama keluarga/penemu korban" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Ditemukan / Kejadian</label>
                    <input type="date" value={toIsoDateString(formValues.TANGGAL_TEMU_VER_DATE) || ''} onChange={(e) => handleInputChange('TANGGAL_TEMU_VER_DATE', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    {parsedVerTemu?.hari && <span style={{ fontSize: '10px', color: '#94A3B8' }}>Hari {parsedVerTemu.hari}</span>}
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam Ditemukan (WITA)</label>
                    <input type="time" value={formValues.JAM_TEMU_VER_TIME ?? ''} onChange={(e) => handleInputChange('JAM_TEMU_VER_TIME', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Lokasi Ditemukan</label>
                    <input type="text" value={formValues.LOKASI_TEMU_VER ?? ''} onChange={(e) => handleInputChange('LOKASI_TEMU_VER', e.target.value)} placeholder="TKP / tempat ditemukan" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                    {tahap6UiCfg.visumType === 'LUKA' ? 'Uraian Luka Fisik Korban' : 'Uraian Kondisi Psikis / Kejiwaan Korban'}
                  </label>
                  <textarea
                    rows={2}
                    value={(tahap6UiCfg.visumType === 'LUKA' ? formValues.URAIAN_LUKA_VER : formValues.URAIAN_PSIKIS_VEP) ?? ''}
                    onChange={(e) => handleInputChange(tahap6UiCfg.visumType === 'LUKA' ? 'URAIAN_LUKA_VER' : 'URAIAN_PSIKIS_VEP', e.target.value)}
                    placeholder={tahap6UiCfg.visumType === 'LUKA' ? 'Jelaskan kondisi luka fisik, memar, lecet, dll.' : 'Jelaskan indikasi gangguan psikis / trauma / kondisi kejiwaan'}
                    className="form-input"
                    style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }}
                  />
                </div>
              </div>
            </>
          )}

          {/* 04 & 05. Identitas 11-Butir Saksi */}
          {(tahap6UiCfg.needsCariSaksi || tahap6UiCfg.needsBawaSaksi) && (
            <PersonIdentity11Form
              suffix="SAKSI"
              title="Identitas Saksi Yang Dicari / Dibawa (11 Butir)"
              badge="SAKSI"
              accentColor="rgba(56, 189, 248, 0.34)"
              formValues={formValues}
              onChangeField={handleInputChange}
              onBatchPopulate={handleBatchInputChange}
              subjectPool={allCaseSubjects.saksi}
              poolLabel="-- Pilih dari Saksi Perkara --"
              allCaseSubjects={allCaseSubjects}
              activeSuspect={activeSuspect}
              currentCase={currentCase}
            />
          )}

          {/* 04. Pencarian Saksi */}
          {tahap6UiCfg.needsCariSaksi && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>Rujukan Panggilan / Membawa &amp; Upaya Pencarian Saksi</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. SP Panggilan Saksi Ke-2</label>
                  <input type="text" value={formValues.NO_SPGIL_SAKSI_2 ?? ''} onChange={(e) => handleInputChange('NO_SPGIL_SAKSI_2', e.target.value)} placeholder="Otomatis dari arsip atau manual" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. SP Panggilan Saksi Ke-2</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SPGIL_SAKSI_2) || ''} onChange={(e) => handleInputChange('TGL_SPGIL_SAKSI_2', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Membawa Saksi (05)</label>
                  <input type="text" value={formValues.NO_SPRIN_BAWA_SAKSI ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_BAWA_SAKSI', e.target.value)} placeholder="Otomatis dari arsip 05 atau manual" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Membawa Saksi</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SPRIN_BAWA_SAKSI) || ''} onChange={(e) => handleInputChange('TGL_SPRIN_BAWA_SAKSI', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              <input type="text" value={formValues.CARA_CARI_SAKSI_1 ?? ''} onChange={(e) => handleInputChange('CARA_CARI_SAKSI_1', e.target.value)} placeholder="Upaya pencarian ke-1 (mis. mendatangi alamat domisili & RT/RW)" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
              <input type="text" value={formValues.CARA_CARI_SAKSI_2 ?? ''} onChange={(e) => handleInputChange('CARA_CARI_SAKSI_2', e.target.value)} placeholder="Upaya pencarian ke-2 (mis. berkoordinasi dengan pemerintah desa/keluarga)" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
              <textarea rows={2} value={formValues.ALASAN_SAKSI_TIDAK_DITEMUKAN ?? ''} onChange={(e) => handleInputChange('ALASAN_SAKSI_TIDAK_DITEMUKAN', e.target.value)} placeholder="Alasan/keterangan saksi tidak ditemukan di lokasi..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
            </div>
          )}

          {/* 05. Sprin & BA Membawa Saksi */}
          {tahap6UiCfg.needsBawaSaksi && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. SP Panggilan Saksi Ke-2</label>
                  <input type="text" value={formValues.NO_SPGIL_SAKSI_2 ?? ''} onChange={(e) => handleInputChange('NO_SPGIL_SAKSI_2', e.target.value)} placeholder="Otomatis dari arsip Panggilan Ke-2" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. SP Panggilan Saksi Ke-2</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SPGIL_SAKSI_2) || ''} onChange={(e) => handleInputChange('TGL_SPGIL_SAKSI_2', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pelaksanaan Membawa Saksi</label>
              <textarea rows={2} value={formValues.URAIAN_BAWA_SAKSI ?? ''} onChange={(e) => handleInputChange('URAIAN_BAWA_SAKSI', e.target.value)} placeholder="Uraikan kronologis pelaksanaan membawa saksi menghadap penyidik..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
            </div>
          )}

          {/* 06. Sprin & BA Membawa Tersangka */}
          {tahap6UiCfg.needsBawaTsk && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. SP Panggilan Tersangka Ke-2</label>
                  <input type="text" value={formValues.NO_SPGIL_TSK_2 ?? ''} onChange={(e) => handleInputChange('NO_SPGIL_TSK_2', e.target.value)} placeholder="Otomatis dari arsip Panggilan Tsk Ke-2" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. SP Panggilan Tersangka Ke-2</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SPGIL_TSK_2) || ''} onChange={(e) => handleInputChange('TGL_SPGIL_TSK_2', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pelaksanaan Membawa Tersangka</label>
              <textarea rows={2} value={formValues.URAIAN_BAWA_TSK ?? ''} onChange={(e) => handleInputChange('URAIAN_BAWA_TSK', e.target.value)} placeholder="Uraikan kronologis pelaksanaan membawa tersangka menghadap penyidik..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
            </div>
          )}

          {/* 07. Sprin & BA Membawa Tsk Lewat Waktu Penangkapan */}
          {tahap6UiCfg.needsBawaHadap && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                Rujukan SP.Kap: <strong style={{ color: '#FFFFFF' }}>{formValues.NO_SPRIN_KAP || '(otomatis dari arsip Penangkapan)'}</strong>
              </div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pelaksanaan Membawa / Menghadapkan Tersangka</label>
              <textarea rows={2} value={formValues.URAIAN_BAWA_HADAP ?? ''} onChange={(e) => handleInputChange('URAIAN_BAWA_HADAP', e.target.value)} placeholder="Uraikan kronologis membawa tersangka setelah lewat waktu penangkapan..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
            </div>
          )}

          {/* 10. Pengiriman Kembali SPDP Setelah P-20 */}
          {tahap6UiCfg.needsSpdpP20 && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>Surat P-20 Kejaksaan, Perkembangan &amp; Rencana Tindak Lanjut (RTL)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor Surat P-20 Kejari</label>
                  <input type="text" value={formValues.NO_SURAT_P20 ?? ''} onChange={(e) => handleInputChange('NO_SURAT_P20', e.target.value)} placeholder="Contoh: B-..../P.3.12/Eoh.1/..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Surat P-20 Kejari</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SURAT_P20) || ''} onChange={(e) => handleInputChange('TGL_SURAT_P20', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              {[1, 2, 3].map((n) => (
                <input key={`p_${n}`} type="text" value={formValues[`PERKEMBANGAN_SPDP_${n}`] ?? ''} onChange={(e) => handleInputChange(`PERKEMBANGAN_SPDP_${n}`, e.target.value)} placeholder={`Perkembangan penyidikan butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
              ))}
              {[1, 2, 3].map((n) => (
                <input key={`r_${n}`} type="text" value={formValues[`RTL_SPDP_${n}`] ?? ''} onChange={(e) => handleInputChange(`RTL_SPDP_${n}`, e.target.value)} placeholder={`Rencana tindak lanjut butir ${n}...`} className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
              ))}
            </div>
          )}

          {/* 11. Bungkus & Segel BB */}
          {tahap6UiCfg.needsBungkusSegel && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>Rujukan Penyitaan &amp; Pembungkusan/Penyegelan Barang Bukti</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Penetapan Izin Sita KPN</label>
                  <input type="text" value={formValues.NO_TAP_SITA ?? ''} onChange={(e) => handleInputChange('NO_TAP_SITA', e.target.value)} placeholder="Nomor Penetapan Sita PN" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Penetapan Sita KPN</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_TAP_SITA) || ''} onChange={(e) => handleInputChange('TGL_TAP_SITA', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Penyitaan Umum</label>
                  <input type="text" value={formValues.NO_SPRIN_SITA ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_SITA', e.target.value)} placeholder="Otomatis dari arsip Sprin Sita" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Penyitaan</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_SPRIN_SITA) || ''} onChange={(e) => handleInputChange('TGL_SPRIN_SITA', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. BA Penyitaan</label>
                  <input type="date" value={toIsoDateString(formValues.TGL_BA_SITA) || ''} onChange={(e) => handleInputChange('TGL_BA_SITA', e.target.value)} className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nama Pemilik / Penguasa BB</label>
                  <input type="text" value={formValues.NAMA_PEMILIK_BB ?? ''} onChange={(e) => handleInputChange('NAMA_PEMILIK_BB', e.target.value)} placeholder="Nama pemilik / pihak tempat BB disita" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Cara Pembungkusan &amp; Penyegelan Barang Bukti</label>
              <textarea rows={2} value={formValues.URAIAN_BUNGKUS_SEGEL_BB ?? ''} onChange={(e) => handleInputChange('URAIAN_BUNGKUS_SEGEL_BB', e.target.value)} placeholder="Uraikan cara membungkus, menyegel dengan lak/tali, dan label barang bukti..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
            </div>
          )}

          {/* 2 Saksi BA (termasuk NIK_SAKSI_1 & NIK_SAKSI_2) untuk 01, 04, dan 11 */}
          {tahap6UiCfg.needs2Saksi && (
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
