import React from 'react';
import { Scale, FileText, Users, CalendarClock, Handshake, Info } from 'lucide-react';
import MindikDatePicker from './MindikDatePicker';
import {
  toIsoDateString,
  getNamaHariIndonesia,
  parseDateParts
} from '../../services/mindikCoreUtils';

const labelStyle = {
  fontSize: '10.5px',
  fontWeight: 600,
  color: '#CBD5E1',
  marginBottom: '3px',
  display: 'block'
};

const inputStyle = {
  width: '100%',
  fontSize: '11.5px',
  padding: '6px 9px',
  background: '#11161F',
  borderColor: 'rgba(148, 163, 184, 0.24)',
  color: '#FFFFFF'
};

const cardStyle = {
  padding: '12px',
  borderRadius: '10px',
  background: '#0B0E14',
  border: '1px solid rgba(148, 163, 184, 0.22)',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px'
};

const chipBtnStyle = {
  fontSize: '10px',
  fontWeight: 700,
  padding: '3px 8px',
  borderRadius: '6px',
  border: '1px solid rgba(16, 185, 129, 0.38)',
  background: 'rgba(16, 185, 129, 0.12)',
  color: '#6EE7B7',
  cursor: 'pointer'
};

const PERDAMAIAN_SUGGESTIONS = [
  'Para Pihak sepakat menyelesaikan perkara secara damai dan kekeluargaan berdasarkan Keadilan Restoratif.',
  'Pihak Tersangka/Terlapor telah memenuhi pemulihan hak dan/atau kerugian kepada Pihak Pelapor/Korban serta berjanji tidak mengulangi perbuatannya.',
  'Pihak Pelapor/Korban dengan sukarela mencabut laporan polisi dan memohon penghentian proses penyidikan tanpa menuntut kembali di kemudian hari.'
];

/**
 * Panel Input Modular Paket 12 Dokumen RJ & SP3 Terverifikasi (Dark Tactical Crimson).
 * Seluruh tanggal memakai <MindikDatePicker compact />.
 */
export default function RjSp3FormPanel({
  rjSp3UiCfg,
  formValues,
  handleInputChange,
  currentCase
}) {
  if (!rjSp3UiCfg?.isRjSp3Doc) return null;

  const badgeMap = {
    '01_PEMBERITAHUAN_SP3_KN': { code: 'S-1.7 · Pemberitahuan SP3 KN (RJ)', title: 'Rujukan SPDP, Tap Tsk, SP3 & Tanggal Henti Sidik' },
    '02_MOHON_TAP_HENTI_RJ': { code: '02 · Mohon Penetapan Henti Sidik (RJ)', title: 'Rujukan Gelar, Kesepakatan RJ & Tanggal Mulai Henti Sidik' },
    '03_ND_PERSETUJUAN_GELAR_RJ': { code: '03 · ND Persetujuan Gelar RJ', title: 'Rujukan Kesepakatan Damai/RJ, Permohonan Para Pihak & Locus/Tempus' },
    '04_ND_UNDANGAN_GELAR_RJ': { code: '04 · ND Undangan Gelar RJ', title: 'Rujukan Disposisi Kapolres & Jadwal Pelaksanaan Gelar Perkara Khusus' },
    '05_ND_KIRIM_LHGP_RJ': { code: '05 · ND Pengiriman LHGP Khusus', title: 'Rujukan ND Undangan, LHGP Khusus & Ringkasan Hasil Gelar RJ' },
    '06_LHGP_KHUSUS_RJ': { code: '06 · LHGP Khusus RJ', title: 'Konfirmasi Dasar Laporan Hasil Gelar Perkara Khusus (RJ)' },
    '07_DISPOSISI_KAPOLRES_RJ': { code: '07 · Lembar Disposisi Kapolres', title: 'Tanggal & Catatan Disposisi Persetujuan Gelar Perkara Khusus RJ' },
    '08_SARAN_ABSEN_GELAR_RJ': { code: '08 · Saran Pendapat & Absen Gelar', title: 'Jadwal & Pimpinan Gelar Perkara Khusus' },
    '09_CABUT_LP_KORBAN': { code: '09 · Permohonan Henti & Cabut LP (Pelapor)', title: 'Identitas 10-Butir Pelapor/Korban & Alasan Pencabutan Laporan' },
    '10_MOHON_HENTI_TSK': { code: '10 · Permohonan Henti Perkara (Tersangka)', title: 'Identitas Pelapor, Tersangka & Rujukan Perdamaian' },
    '11_KESEPAKATAN_DAMAI': { code: '11 · Kesepakatan Damai Para Pihak', title: 'Identitas Para Pihak & Poin Kesepakatan Damai' },
    '12_KESEPAKATAN_RJ': { code: '12 · Kesepakatan Penyelesaian Perkara (RJ)', title: 'Identitas Para Pihak, Tanggal Kesepakatan RJ & Butir Penyelesaian' }
  };

  const badgeMeta = badgeMap[rjSp3UiCfg.subtype] || { code: 'RJ / SP3', title: 'Konfigurasi Dokumen RJ & SP3' };

  const handleGelarDateChange = (iso) => {
    handleInputChange('TANGGAL_GELAR_PERKARA', iso);
    handleInputChange('TGL_GELAR_PERKARA', iso);
    if (iso) {
      const hari = getNamaHariIndonesia(iso);
      if (hari) handleInputChange('HARI_GELAR_PERKARA', hari);
    }
  };

  const applyDamaiSuggestion = (text) => {
    if (!String(formValues.POIN_PERDAMAIAN_1 || '').trim()) {
      handleInputChange('POIN_PERDAMAIAN_1', text);
    } else if (!String(formValues.POIN_PERDAMAIAN_2 || '').trim()) {
      handleInputChange('POIN_PERDAMAIAN_2', text);
    } else {
      handleInputChange('POIN_PERDAMAIAN_3', text);
    }
  };

  // Preview tanggal mulai henti sidik terurai (untuk 01 & 02)
  const rawHentiSource = toIsoDateString(formValues.TGL_SP_HENTI_SIDIK) || toIsoDateString(formValues.TGL_TAP_HENTI_SIDIK) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
  const parsedHenti = rawHentiSource ? parseDateParts(rawHentiSource) : null;

  // Preview tanggal surat terurai (untuk 09-12)
  const rawSuratIso = toIsoDateString(formValues.TANGGAL_SURAT) || '';
  const parsedSurat = rawSuratIso ? parseDateParts(rawSuratIso) : null;

  const isLhgpOnlyDasar = rjSp3UiCfg.subtype === '06_LHGP_KHUSUS_RJ';

  return (
    <div style={{
      padding: '14px',
      borderRadius: '12px',
      background: '#161D2A',
      border: '1px solid rgba(255, 42, 42, 0.35)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      {/* Header Panel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {rjSp3UiCfg.needsPerdamaianPoin ? (
            <Handshake size={15} style={{ color: '#6EE7B7' }} />
          ) : rjSp3UiCfg.needsPelapor10 ? (
            <Users size={15} style={{ color: '#38BDF8' }} />
          ) : rjSp3UiCfg.group === 'GELAR_RJ' ? (
            <CalendarClock size={15} style={{ color: '#FDE68A' }} />
          ) : (
            <Scale size={15} style={{ color: '#FDA4AF' }} />
          )}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF' }}>{badgeMeta.title}</div>
            <div style={{ fontSize: '10px', color: '#94A3B8' }}>
              Terhubung otomatis ke arsip LP, SPDP, S.Tap Tsk, Pelapor &amp; jadwal gelar RJ
            </div>
          </div>
        </div>
        <span style={{
          fontSize: '10px',
          fontWeight: 800,
          padding: '3px 9px',
          borderRadius: '999px',
          background: 'rgba(255, 42, 42, 0.16)',
          border: '1px solid rgba(255, 42, 42, 0.4)',
          color: '#FDA4AF'
        }}>
          {badgeMeta.code}
        </span>
      </div>

      {/* KHUSUS 06_LHGP_KHUSUS_RJ: Hanya Dasar ND Undangan + Konfirmasi LP/Sprin Sidik */}
      {isLhgpOnlyDasar && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{
            ...cardStyle,
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.30)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Info size={15} style={{ color: '#38BDF8', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '11px', color: '#E2E8F0', lineHeight: 1.5 }}>
                Format <strong>Laporan Hasil Gelar Perkara Khusus (RJ)</strong> hanya memerlukan data <strong>DASAR</strong> (ND Undangan Gelar, LP, dan Sprin Sidik). Bagian <em>uraian pembahasan, pendapat peserta, dan kesimpulan</em> diisi manual langsung pada file <code>.docx</code> setelah diunduh.
              </div>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
              Dasar Laporan Hasil Gelar Perkara Khusus
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label style={labelStyle}>Nomor ND Undangan Gelar Perkara RJ</label>
                <input
                  type="text"
                  value={formValues.NO_ND_UNDANGAN_GELAR ?? ''}
                  onChange={(e) => handleInputChange('NO_ND_UNDANGAN_GELAR', e.target.value)}
                  placeholder="Auto dari arsip 04 ND Undangan Gelar..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal ND Undangan Gelar Perkara RJ</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_ND_UNDANGAN_GELAR) || ''}
                  onChange={(iso) => handleInputChange('TGL_ND_UNDANGAN_GELAR', iso)}
                />
              </div>
            </div>
            <div style={{
              marginTop: '4px',
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#11161F',
              border: '1px solid rgba(52, 211, 153, 0.25)',
              fontSize: '11px',
              color: '#CBD5E1',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}>
              <div>
                <span style={{ color: '#6EE7B7', fontWeight: 700 }}>✓ Dasar LP:</span>{' '}
                {currentCase?.nomor_lp || currentCase?.no_lp || formValues.NOMOR_LP || '(terisi otomatis dari perkara)'}{' '}
                {(formValues.TANGGAL_LP || currentCase?.tgl_lp) ? `— Tgl ${formValues.TANGGAL_LP || currentCase?.tgl_lp}` : ''}
              </div>
              <div>
                <span style={{ color: '#6EE7B7', fontWeight: 700 }}>✓ Dasar Sprin Sidik:</span>{' '}
                {formValues.NOMOR_SPRIN_SIDIK || currentCase?.no_sprin_sidik || '(terisi otomatis dari arsip SP.Sidik)'}{' '}
                {formValues.TGL_SPRIN_SIDIK ? `— Tgl ${formValues.TGL_SPRIN_SIDIK}` : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KELOMPOK 01 & 02: PEMBERITAHUAN SP3 KE KN & MOHON PENETAPAN HENTI SIDIK RJ */}
      {rjSp3UiCfg.needsHentiSidikRefs && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDA4AF', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={13} /> Rujukan Surat Perkara &amp; Penghentian Penyidikan (RJ)
            </div>
            {parsedHenti && parsedHenti.bulan && (
              <span style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '6px',
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#7DD3FC'
              }}>
                Tag Henti Sidik Terurai: {parsedHenti.tanggal} {parsedHenti.bulan} {parsedHenti.tahun}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label style={labelStyle}>Nomor SPDP</label>
              <input
                type="text"
                value={formValues.NO_SPDP ?? ''}
                onChange={(e) => handleInputChange('NO_SPDP', e.target.value)}
                placeholder="Auto dari arsip SPDP..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal SPDP</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_SPDP) || ''}
                onChange={(iso) => handleInputChange('TGL_SPDP', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Nomor S.Tap Tersangka</label>
              <input
                type="text"
                value={formValues.NO_SP_TAP_TSK ?? ''}
                onChange={(e) => handleInputChange('NO_SP_TAP_TSK', e.target.value)}
                placeholder="Auto dari arsip TAP_TSK..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal S.Tap Tersangka</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_SP_TAP_TSK) || ''}
                onChange={(iso) => handleInputChange('TGL_SP_TAP_TSK', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Nomor Pemberitahuan Tap Tsk</label>
              <input
                type="text"
                value={formValues.NO_PEMBERITAHUAN_TAP_TSK ?? ''}
                onChange={(e) => handleInputChange('NO_PEMBERITAHUAN_TAP_TSK', e.target.value)}
                placeholder="Auto dari arsip Pemberitahuan Tap Tsk..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal Pemberitahuan Tap Tsk</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_PEMBERITAHUAN_TAP_TSK) || ''}
                onChange={(iso) => handleInputChange('TGL_PEMBERITAHUAN_TAP_TSK', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Nomor S.Tap Penghentian Penyidikan (SP3)</label>
              <input
                type="text"
                value={formValues.NO_TAP_HENTI_SIDIK ?? ''}
                onChange={(e) => handleInputChange('NO_TAP_HENTI_SIDIK', e.target.value)}
                placeholder="Auto dari arsip S.Tap SP3 / RJ..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal S.Tap Penghentian Penyidikan</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_TAP_HENTI_SIDIK) || ''}
                onChange={(iso) => handleInputChange('TGL_TAP_HENTI_SIDIK', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Nomor Sprin Penghentian Penyidikan (SP3)</label>
              <input
                type="text"
                value={formValues.NO_SP_HENTI_SIDIK ?? ''}
                onChange={(e) => handleInputChange('NO_SP_HENTI_SIDIK', e.target.value)}
                placeholder="Auto dari arsip SP.Henti.Sidik..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal Mulai Henti Sidik (SP3)</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_SP_HENTI_SIDIK) || ''}
                onChange={(iso) => handleInputChange('TGL_SP_HENTI_SIDIK', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal Kesepakatan RJ</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_KESEPAKATAN_RJ) || ''}
                onChange={(iso) => handleInputChange('TGL_KESEPAKATAN_RJ', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>No. HP Penyidik Penanganan (Auto)</label>
              <input
                type="text"
                value={formValues.PENYIDIK_PENANGAN_NO_HP ?? ''}
                onChange={(e) => handleInputChange('PENYIDIK_PENANGAN_NO_HP', e.target.value)}
                placeholder="Auto dari Direktori Personel..."
                className="form-input"
                style={inputStyle}
              />
            </div>
            {rjSp3UiCfg.needsGelarUndanganOnly && (
              <>
                <div>
                  <label style={labelStyle}>Nomor ND Undangan Gelar Perkara</label>
                  <input
                    type="text"
                    value={formValues.NO_ND_UNDANGAN_GELAR ?? ''}
                    onChange={(e) => handleInputChange('NO_ND_UNDANGAN_GELAR', e.target.value)}
                    placeholder="Auto dari arsip 04 ND Undangan..."
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tanggal ND Undangan Gelar Perkara</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_ND_UNDANGAN_GELAR) || ''}
                    onChange={(iso) => handleInputChange('TGL_ND_UNDANGAN_GELAR', iso)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* NOTA DINAS, DISPOSISI & SARAN GELAR (03, 04, 05, 07, 08) */}
      {!isLhgpOnlyDasar && rjSp3UiCfg.group === 'GELAR_RJ' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Jadwal Gelar Perkara Khusus (04, 05, 07, 08) */}
          {rjSp3UiCfg.needsGelarSchedule && (
            <div style={cardStyle}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
                Jadwal &amp; Pimpinan Gelar Perkara Khusus (RJ)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label style={labelStyle}>Tanggal Gelar Perkara</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TANGGAL_GELAR_PERKARA) || ''}
                    onChange={handleGelarDateChange}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Hari Gelar Perkara</label>
                  <input
                    type="text"
                    value={formValues.HARI_GELAR_PERKARA ?? ''}
                    onChange={(e) => handleInputChange('HARI_GELAR_PERKARA', e.target.value)}
                    placeholder="Auto dari Tanggal Gelar"
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Jam Gelar Perkara</label>
                  <input
                    type="text"
                    value={formValues.JAM_GELAR_PERKARA ?? '11.00 WITA'}
                    onChange={(e) => handleInputChange('JAM_GELAR_PERKARA', e.target.value)}
                    placeholder="11.00 WITA"
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Pimpinan Gelar Perkara</label>
                  <input
                    type="text"
                    value={formValues.PIMPINAN_GELAR_PERKARA ?? 'Kasat Reskrim Polres Kolaka Timur'}
                    onChange={(e) => handleInputChange('PIMPINAN_GELAR_PERKARA', e.target.value)}
                    placeholder="Kasat Reskrim Polres Kolaka Timur"
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label style={labelStyle}>Tempat Gelar Perkara</label>
                  <input
                    type="text"
                    value={formValues.TEMPAT_GELAR_PERKARA ?? 'Ruangan Satreskrim Polres Kolaka Timur'}
                    onChange={(e) => handleInputChange('TEMPAT_GELAR_PERKARA', e.target.value)}
                    placeholder="Ruangan Satreskrim Polres Kolaka Timur"
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Disposisi Kapolres & Rujukan ND (04, 05, 07, 08) */}
          {(rjSp3UiCfg.needsDisposisi || rjSp3UiCfg.needsGelarUndanganOnly) && (
            <div style={cardStyle}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#38BDF8' }}>
                Rujukan Nota Dinas &amp; Disposisi Kapolres
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {rjSp3UiCfg.needsDisposisi && (
                  <div>
                    <label style={labelStyle}>Tanggal Disposisi Kapolres</label>
                    <MindikDatePicker
                      compact
                      value={toIsoDateString(formValues.TGL_DISPOSISI_KAPOLRES) || ''}
                      onChange={(iso) => handleInputChange('TGL_DISPOSISI_KAPOLRES', iso)}
                    />
                  </div>
                )}
                {rjSp3UiCfg.subtype === '07_DISPOSISI_KAPOLRES_RJ' && (
                  <>
                    <div>
                      <label style={labelStyle}>No. ND Persetujuan Gelar</label>
                      <input
                        type="text"
                        value={formValues.NO_ND_PERSETUJUAN_GELAR ?? ''}
                        onChange={(e) => handleInputChange('NO_ND_PERSETUJUAN_GELAR', e.target.value)}
                        placeholder="Auto dari arsip 03 ND Persetujuan..."
                        className="form-input"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Tgl. ND Persetujuan Gelar</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_ND_PERSETUJUAN_GELAR) || ''}
                        onChange={(iso) => handleInputChange('TGL_ND_PERSETUJUAN_GELAR', iso)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label style={labelStyle}>Isi / Catatan Disposisi Kapolres</label>
                      <textarea
                        rows={2}
                        value={formValues.ISI_DISPOSISI_KAPOLRES ?? ''}
                        onChange={(e) => handleInputChange('ISI_DISPOSISI_KAPOLRES', e.target.value)}
                        placeholder="ACC / Laksanakan gelar perkara khusus sesuai ketentuan..."
                        className="form-input"
                        style={{ ...inputStyle, resize: 'vertical' }}
                      />
                    </div>
                  </>
                )}
                {rjSp3UiCfg.needsGelarUndanganOnly && (
                  <>
                    <div>
                      <label style={labelStyle}>No. ND Undangan Gelar RJ</label>
                      <input
                        type="text"
                        value={formValues.NO_ND_UNDANGAN_GELAR ?? ''}
                        onChange={(e) => handleInputChange('NO_ND_UNDANGAN_GELAR', e.target.value)}
                        placeholder="Auto dari arsip 04 ND Undangan..."
                        className="form-input"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Tgl. ND Undangan Gelar RJ</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_ND_UNDANGAN_GELAR) || ''}
                        onChange={(iso) => handleInputChange('TGL_ND_UNDANGAN_GELAR', iso)}
                      />
                    </div>
                  </>
                )}
                {rjSp3UiCfg.subtype === '05_ND_KIRIM_LHGP_RJ' && (
                  <>
                    <div>
                      <label style={labelStyle}>Nomor LHGP Khusus RJ</label>
                      <input
                        type="text"
                        value={formValues.NO_LHGP_RJ ?? ''}
                        onChange={(e) => handleInputChange('NO_LHGP_RJ', e.target.value)}
                        placeholder="Auto dari arsip 06 LHGP Khusus..."
                        className="form-input"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Tanggal LHGP Khusus RJ</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_LHGP_RJ) || ''}
                        onChange={(iso) => handleInputChange('TGL_LHGP_RJ', iso)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label style={labelStyle}>Ringkasan Hasil Gelar Perkara Khusus RJ</label>
                      <textarea
                        rows={2}
                        value={formValues.HASIL_GELAR_RJ ?? ''}
                        onChange={(e) => handleInputChange('HASIL_GELAR_RJ', e.target.value)}
                        placeholder="Rekomendasi Penghentian Penyidikan melalui mekanisme Keadilan Restoratif..."
                        className="form-input"
                        style={{ ...inputStyle, resize: 'vertical' }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Rujukan Permohonan & Kesepakatan + Locus/Tempus (03 & 04) */}
          {rjSp3UiCfg.needsKesepakatanDates && (
            <div style={cardStyle}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#6EE7B7' }}>
                Rujukan Permohonan Para Pihak &amp; Tanggal Kesepakatan RJ
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label style={labelStyle}>Tgl. Kesepakatan Damai</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_KESEPAKATAN_DAMAI) || ''}
                    onChange={(iso) => handleInputChange('TGL_KESEPAKATAN_DAMAI', iso)}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tgl. Kesepakatan RJ</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_KESEPAKATAN_RJ) || ''}
                    onChange={(iso) => handleInputChange('TGL_KESEPAKATAN_RJ', iso)}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tgl. Permohonan Pelapor/Korban</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_PERMOHONAN_KORBAN) || ''}
                    onChange={(iso) => handleInputChange('TGL_PERMOHONAN_KORBAN', iso)}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tgl. Permohonan Tersangka</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_PERMOHONAN_TERSANGKA) || ''}
                    onChange={(iso) => handleInputChange('TGL_PERMOHONAN_TERSANGKA', iso)}
                  />
                </div>
                {rjSp3UiCfg.subtype === '03_ND_PERSETUJUAN_GELAR_RJ' && (
                  <>
                    <div>
                      <label style={labelStyle}>Tempat Kejadian (Locus)</label>
                      <input
                        type="text"
                        value={formValues.TEMPAT_KEJADIAN ?? ''}
                        onChange={(e) => handleInputChange('TEMPAT_KEJADIAN', e.target.value)}
                        placeholder="Auto dari LP / Berkas Perkara"
                        className="form-input"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Waktu Kejadian (Tempus)</label>
                      <input
                        type="text"
                        value={formValues.WAKTU_KEJADIAN ?? ''}
                        onChange={(e) => handleInputChange('WAKTU_KEJADIAN', e.target.value)}
                        placeholder="Auto dari LP / Berkas Perkara"
                        className="form-input"
                        style={inputStyle}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KELOMPOK 09, 10, 11, 12: 10-BUTIR PELAPOR & KESEPAKATAN PARA PIHAK */}
      {rjSp3UiCfg.needsPelapor10 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={13} /> Identitas 10-Butir Pelapor / Korban (Auto-Tarik dari Perkara &amp; Dumas)
              </div>
              {parsedSurat && parsedSurat.hari && (
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#6EE7B7'
                }}>
                  {parsedSurat.hari}, {parsedSurat.tanggal} {parsedSurat.bulan} {parsedSurat.tahun}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label style={labelStyle}>Nama Pelapor / Korban</label>
                <input
                  type="text"
                  value={formValues.NAMA_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('NAMA_PELAPOR', e.target.value)}
                  placeholder="Nama lengkap pelapor/korban"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>NIK Pelapor / Korban</label>
                <input
                  type="text"
                  value={formValues.NIK_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('NIK_PELAPOR', e.target.value)}
                  placeholder="16 digit NIK"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Jenis Kelamin</label>
                <select
                  value={formValues.JENIS_KELAMIN_PELAPOR ?? 'Perempuan'}
                  onChange={(e) => handleInputChange('JENIS_KELAMIN_PELAPOR', e.target.value)}
                  className="form-input"
                  style={inputStyle}
                >
                  <option value="Perempuan">Perempuan</option>
                  <option value="Laki-laki">Laki-laki</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Umur</label>
                <input
                  type="text"
                  value={formValues.UMUR_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('UMUR_PELAPOR', e.target.value)}
                  placeholder="Contoh: 36 Tahun"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tempat, Tanggal Lahir</label>
                <input
                  type="text"
                  value={formValues.TTL_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('TTL_PELAPOR', e.target.value)}
                  placeholder="Contoh: Kolaka, 12 Mei 1990"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Pekerjaan</label>
                <input
                  type="text"
                  value={formValues.PEKERJAAN_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('PEKERJAAN_PELAPOR', e.target.value)}
                  placeholder="Contoh: Wiraswasta / IRT / Petani"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Kewarganegaraan</label>
                <input
                  type="text"
                  value={formValues.KEWARGANEGARAAN_PELAPOR ?? 'Indonesia'}
                  onChange={(e) => handleInputChange('KEWARGANEGARAAN_PELAPOR', e.target.value)}
                  placeholder="Indonesia"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Pendidikan Terakhir</label>
                <input
                  type="text"
                  value={formValues.PENDIDIKAN_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('PENDIDIKAN_PELAPOR', e.target.value)}
                  placeholder="Contoh: SMA / S1"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Agama</label>
                <select
                  value={formValues.AGAMA_PELAPOR ?? 'Islam'}
                  onChange={(e) => handleInputChange('AGAMA_PELAPOR', e.target.value)}
                  className="form-input"
                  style={inputStyle}
                >
                  <option value="Islam">Islam</option>
                  <option value="Kristen Protestan">Kristen Protestan</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Alamat Lengkap</label>
                <input
                  type="text"
                  value={formValues.ALAMAT_PELAPOR ?? ''}
                  onChange={(e) => handleInputChange('ALAMAT_PELAPOR', e.target.value)}
                  placeholder="Alamat domisili sesuai KTP"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
              Detail Permohonan / Kesepakatan RJ
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {rjSp3UiCfg.needsPermohonanKorban && (
                <div>
                  <label style={labelStyle}>Tanggal Permohonan Pelapor/Korban</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_PERMOHONAN_KORBAN) || ''}
                    onChange={(iso) => handleInputChange('TGL_PERMOHONAN_KORBAN', iso)}
                  />
                </div>
              )}
              {rjSp3UiCfg.needsPermohonanTsk && (
                <div>
                  <label style={labelStyle}>Tanggal Permohonan Tersangka</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_PERMOHONAN_TERSANGKA) || ''}
                    onChange={(iso) => handleInputChange('TGL_PERMOHONAN_TERSANGKA', iso)}
                  />
                </div>
              )}
              {(rjSp3UiCfg.subtype === '11_KESEPAKATAN_DAMAI' || rjSp3UiCfg.subtype === '12_KESEPAKATAN_RJ' || rjSp3UiCfg.needsPermohonanTsk) && (
                <div>
                  <label style={labelStyle}>Tanggal Kesepakatan Damai</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_KESEPAKATAN_DAMAI) || ''}
                    onChange={(iso) => handleInputChange('TGL_KESEPAKATAN_DAMAI', iso)}
                  />
                </div>
              )}
              {(rjSp3UiCfg.subtype === '12_KESEPAKATAN_RJ' || rjSp3UiCfg.needsPermohonanTsk) && (
                <div>
                  <label style={labelStyle}>Tanggal Kesepakatan Penyelesaian RJ</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_KESEPAKATAN_RJ) || ''}
                    onChange={(iso) => handleInputChange('TGL_KESEPAKATAN_RJ', iso)}
                  />
                </div>
              )}
            </div>

            {rjSp3UiCfg.needsPermohonanKorban && (
              <div>
                <label style={labelStyle}>Alasan Permohonan Penghentian &amp; Pencabutan Laporan</label>
                <textarea
                  rows={2}
                  value={formValues.ALASAN_CABUT_LP_RJ ?? ''}
                  onChange={(e) => handleInputChange('ALASAN_CABUT_LP_RJ', e.target.value)}
                  placeholder="Alasan pencabutan laporan dan penyelesaian kekeluargaan..."
                  className="form-input"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            )}

            {rjSp3UiCfg.needsPermohonanTsk && (
              <div>
                <label style={labelStyle}>Alasan Permohonan Penghentian Proses Hukum (Tersangka)</label>
                <textarea
                  rows={2}
                  value={formValues.ALASAN_PERMOHONAN_TSK_RJ ?? ''}
                  onChange={(e) => handleInputChange('ALASAN_PERMOHONAN_TSK_RJ', e.target.value)}
                  placeholder="Alasan permohonan penghentian perkara oleh Tersangka..."
                  className="form-input"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            )}

            {rjSp3UiCfg.needsPerdamaianPoin && (
              <div style={{
                paddingTop: '8px',
                borderTop: '1px dashed rgba(148, 163, 184, 0.22)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#6EE7B7' }}>
                    Butir Kesepakatan Perdamaian / RJ (Opsional Butir 1–3)
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {PERDAMAIAN_SUGGESTIONS.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applyDamaiSuggestion(s)}
                        style={chipBtnStyle}
                        title={s}
                      >
                        + Butir {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                {[1, 2, 3].map((n) => (
                  <input
                    key={`damai_${n}`}
                    type="text"
                    value={formValues[`POIN_PERDAMAIAN_${n}`] ?? ''}
                    onChange={(e) => handleInputChange(`POIN_PERDAMAIAN_${n}`, e.target.value)}
                    placeholder={`Butir kesepakatan ke-${n}...`}
                    className="form-input"
                    style={inputStyle}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
