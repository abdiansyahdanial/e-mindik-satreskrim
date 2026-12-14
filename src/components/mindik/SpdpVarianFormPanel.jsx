import React from 'react';
import { Building2, ShieldAlert, Send, RotateCcw } from 'lucide-react';
import MindikDatePicker from './MindikDatePicker';
import {
  toIsoDateString,
  getNamaHariIndonesia,
  parseDateParts
} from '../../services/mindikCoreUtils';

const JENIS_KORPORASI_CHIPS = ['PT', 'CV', 'Firma', 'Koperasi', 'Yayasan'];

const PERKEMBANGAN_SPDP_SUGGESTIONS = [
  'Telah dilakukan pemeriksaan terhadap Pelapor dan Saksi-saksi.',
  'Telah dilakukan penyitaan dan pemeriksaan barang bukti.',
  'Telah dilakukan gelar perkara untuk menentukan status hukum perkara.'
];

const RTL_SPDP_SUGGESTIONS = [
  'Melengkapi pemeriksaan saksi ahli / saksi tambahan.',
  'Melakukan pemeriksaan terhadap Terlapor / Tersangka.',
  'Melakukan koordinasi dan pengiriman berkas perkara Tahap I ke Kejaksaan Negeri Kolaka.'
];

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
  border: '1px solid rgba(255, 42, 42, 0.38)',
  background: 'rgba(255, 42, 42, 0.12)',
  color: '#FDA4AF',
  cursor: 'pointer'
};

/**
 * Panel Input Kondisional untuk 5 Varian Template SPDP:
 * 1. SPDP_KORPORASI (S-2)
 * 2. SPDP_TANPA_TERSANGKA (S-2.1)
 * 3. PENGIRIMAN_KEMBALI_SPDP_P20 (S-2.2)
 * 4. SPDP_LANJUTAN_TSK (S-2.3)
 * 5. SPDP_LANJUTAN_KORPORASI (S-2.3)
 */
export default function SpdpVarianFormPanel({
  spdpVarianUiCfg,
  formValues,
  handleInputChange,
  currentCase
}) {
  if (!spdpVarianUiCfg?.isSpdpVarianDoc) return null;

  const badgeMap = {
    SPDP_KORPORASI: { code: 'S-2 · Korporasi', label: 'Identitas Subjek Hukum Korporasi & Ketetapan' },
    SPDP_TANPA_TERSANGKA: { code: 'S-2.1 · Tanpa Tersangka', label: 'SPDP Dalam Penyelidikan / Identitas Tersangka Belum Diketahui' },
    PENGIRIMAN_KEMBALI_SPDP_P20: { code: 'S-2.2 · Kirim Kembali P-20', label: 'Rujukan SPDP Awal, P-20 Kejari, Perkembangan & RTL' },
    SPDP_LANJUTAN_TSK: { code: 'S-2.3 · SPDP Lanjutan', label: 'Penyidikan Lanjutan Pasca Putusan Praperadilan' },
    SPDP_LANJUTAN_KORPORASI: { code: 'S-2.3 · SPDP Lanjutan Korporasi', label: 'Identitas Korporasi & Penyidikan Lanjutan Pasca Praperadilan' }
  };

  const badgeMeta = badgeMap[spdpVarianUiCfg.subtype] || { code: 'SPDP Varian', label: 'Konfigurasi Varian SPDP' };

  const rawSpdpIso = toIsoDateString(formValues.TGL_SPDP) || toIsoDateString(currentCase?.tgl_spdp) || '';
  const computedHariSpdpLama = formValues.HARI_SPDP_LAMA || (rawSpdpIso ? getNamaHariIndonesia(rawSpdpIso) : '');

  const rawSprinSidikLanjutanIso = toIsoDateString(formValues.TGL_SPRIN_SIDIK_LANJUTAN) || '';
  const parsedSprinLanjutan = rawSprinSidikLanjutanIso ? parseDateParts(rawSprinSidikLanjutanIso) : null;

  const handleTglSpdpChange = (iso) => {
    handleInputChange('TGL_SPDP', iso);
    if (iso) {
      const hariIndo = getNamaHariIndonesia(iso);
      if (hariIndo) {
        handleInputChange('HARI_SPDP_LAMA', hariIndo);
      }
    }
  };

  const applySuggestionIntoNextSlot = (prefix, text) => {
    const k1 = `${prefix}_1`;
    const k2 = `${prefix}_2`;
    const k3 = `${prefix}_3`;
    if (!String(formValues[k1] || '').trim()) {
      handleInputChange(k1, text);
    } else if (!String(formValues[k2] || '').trim()) {
      handleInputChange(k2, text);
    } else {
      handleInputChange(k3, text);
    }
  };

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
          {spdpVarianUiCfg.needsKorporasi ? (
            <Building2 size={15} style={{ color: '#FDA4AF' }} />
          ) : spdpVarianUiCfg.isP20 ? (
            <Send size={15} style={{ color: '#FDE68A' }} />
          ) : spdpVarianUiCfg.isLanjutan ? (
            <RotateCcw size={15} style={{ color: '#38BDF8' }} />
          ) : (
            <ShieldAlert size={15} style={{ color: '#FDE68A' }} />
          )}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF' }}>{badgeMeta.label}</div>
            <div style={{ fontSize: '10px', color: '#94A3B8' }}>
              Terhubung otomatis dengan rantai data Berkas Perkara &amp; generator `.docx`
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

      {/* S-2.1: Info Banner Tanpa Tersangka */}
      {spdpVarianUiCfg.isTanpaTersangka && (
        <div style={{
          ...cardStyle,
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.32)'
        }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#FDE68A' }}>
            Mode SPDP Tanpa Tersangka (Identitas Tersangka Dalam Lidik)
          </div>
          <div style={{ fontSize: '11px', color: '#CBD5E1', lineHeight: 1.5 }}>
            Digunakan apabila penyidikan telah dimulai dan Surat Perintah Penyidikan telah diterbitkan, namun identitas Tersangka belum diketahui. Seluruh 28 tag standar SPDP (LP, Sprin Sidik, Tim Penyidik, Uraian Perkara, Pasal, Penandatangan) ditarik otomatis dari perkara aktif tanpa memerlukan input daftar Tersangka.
          </div>
        </div>
      )}

      {/* BLOK A: Korporasi (7 Tag + SP Tap Tsk bila S-2) */}
      {spdpVarianUiCfg.needsKorporasi && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDA4AF' }}>
              Identitas Subjek Hukum Korporasi (7 Tag Otomatis Tersimpan di Perkara)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '10px', color: '#94A3B8' }}>Jenis cepat:</span>
              {JENIS_KORPORASI_CHIPS.map((chip) => {
                const active = String(formValues.JENIS_KORPORASI || '').trim().toUpperCase() === chip.toUpperCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleInputChange('JENIS_KORPORASI', chip)}
                    style={{
                      ...chipBtnStyle,
                      background: active ? 'rgba(255, 42, 42, 0.34)' : chipBtnStyle.background,
                      borderColor: active ? '#FF2A2A' : chipBtnStyle.border,
                      color: active ? '#FFFFFF' : chipBtnStyle.color
                    }}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label style={labelStyle}>Nama Korporasi</label>
              <input
                type="text"
                value={formValues.NAMA_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('NAMA_KORPORASI', e.target.value)}
                placeholder="Contoh: PT Sawit Makmur Sejahtera"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Jenis Badan Hukum Korporasi</label>
              <input
                type="text"
                value={formValues.JENIS_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('JENIS_KORPORASI', e.target.value)}
                placeholder="PT / CV / Firma / Koperasi / Yayasan"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tempat &amp; Tanggal Akta Pendirian</label>
              <input
                type="text"
                value={formValues.TEMPAT_TGL_AKTA_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('TEMPAT_TGL_AKTA_KORPORASI', e.target.value)}
                placeholder="Contoh: Kendari, 12 Mei 2018 (Akta No. 14)"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tempat Kedudukan / Domisili Korporasi</label>
              <input
                type="text"
                value={formValues.TEMPAT_KEDUDUKAN_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('TEMPAT_KEDUDUKAN_KORPORASI', e.target.value)}
                placeholder="Contoh: Jl. Poros Tirawuta, Kab. Kolaka Timur"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Kebangsaan Korporasi</label>
              <input
                type="text"
                value={formValues.KEBANGSAAN_KORPORASI ?? 'Indonesia'}
                onChange={(e) => handleInputChange('KEBANGSAAN_KORPORASI', e.target.value)}
                placeholder="Indonesia"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Bentuk Kegiatan Usaha</label>
              <input
                type="text"
                value={formValues.BENTUK_USAHA_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('BENTUK_USAHA_KORPORASI', e.target.value)}
                placeholder="Contoh: Perkebunan Kelapa Sawit / Pertambangan"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div className="sm:col-span-2">
              <label style={labelStyle}>Pengurus / Penanggung Jawab Korporasi</label>
              <input
                type="text"
                value={formValues.PENANGGUNG_JAWAB_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('PENANGGUNG_JAWAB_KORPORASI', e.target.value)}
                placeholder="Nama & jabatan pengurus/direktur yang bertanggung jawab"
                className="form-input"
                style={inputStyle}
              />
            </div>
          </div>

          {spdpVarianUiCfg.needsSpTapTsk && (
            <div style={{
              marginTop: '4px',
              paddingTop: '10px',
              borderTop: '1px dashed rgba(148, 163, 184, 0.22)'
            }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#FDE68A', marginBottom: '6px' }}>
                Surat Ketetapan Tersangka Korporasi (Opsional / Auto-Tarik dari Tap Tsk)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label style={labelStyle}>Nomor SP Tap Tersangka Korporasi</label>
                  <input
                    type="text"
                    value={formValues.NO_SP_TAP_TSK ?? ''}
                    onChange={(e) => handleInputChange('NO_SP_TAP_TSK', e.target.value)}
                    placeholder="Contoh: S.Tap/..../IV/RES.1.24./2026/Satreskrim"
                    className="form-input"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tanggal SP Tap Tersangka Korporasi</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_SP_TAP_TSK) || ''}
                    onChange={(iso) => handleInputChange('TGL_SP_TAP_TSK', iso)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BLOK B: Pengiriman Kembali SPDP Setelah P-20 (S-2.2) */}
      {spdpVarianUiCfg.needsP20 && (
        <div style={cardStyle}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
            1. Rujukan SPDP Sebelumnya &amp; Surat P-20 Kejaksaan
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label style={labelStyle}>Nomor SPDP Awal</label>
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
              <label style={labelStyle}>Tanggal SPDP Awal</label>
              <MindikDatePicker
                compact
                value={rawSpdpIso}
                onChange={handleTglSpdpChange}
              />
            </div>
            <div>
              <label style={labelStyle}>Hari Terbit SPDP Awal</label>
              <input
                type="text"
                value={computedHariSpdpLama}
                onChange={(e) => handleInputChange('HARI_SPDP_LAMA', e.target.value)}
                placeholder="Otomatis dari Tgl SPDP"
                className="form-input"
                style={inputStyle}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label style={labelStyle}>Nomor Surat P-20 Kejari</label>
              <input
                type="text"
                value={formValues.NO_SURAT_P20 ?? ''}
                onChange={(e) => handleInputChange('NO_SURAT_P20', e.target.value)}
                placeholder="Contoh: B-..../P.3.12/Eoh.1/2026"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Tanggal Surat P-20 Kejari</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_SURAT_P20) || ''}
                onChange={(iso) => handleInputChange('TGL_SURAT_P20', iso)}
              />
            </div>
            <div>
              <label style={labelStyle}>Tempat Kejadian (Locus Delicti)</label>
              <input
                type="text"
                value={formValues.TEMPAT_KEJADIAN ?? ''}
                onChange={(e) => handleInputChange('TEMPAT_KEJADIAN', e.target.value)}
                placeholder="Auto dari data LP / Berkas Perkara"
                className="form-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Waktu Kejadian (Tempus Delicti)</label>
              <input
                type="text"
                value={formValues.WAKTU_KEJADIAN ?? ''}
                onChange={(e) => handleInputChange('WAKTU_KEJADIAN', e.target.value)}
                placeholder="Contoh: Hari Senin tanggal ... sekitar pukul ... WITA"
                className="form-input"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Perkembangan Penyidikan 1..3 */}
          <div style={{
            paddingTop: '8px',
            borderTop: '1px dashed rgba(148, 163, 184, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#38BDF8' }}>
                2. Perkembangan Penyidikan yang Telah Dilakukan (Butir 1–3)
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {PERKEMBANGAN_SPDP_SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applySuggestionIntoNextSlot('PERKEMBANGAN_SPDP', s)}
                    style={chipBtnStyle}
                    title={s}
                  >
                    + Contoh {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            {[1, 2, 3].map((n) => (
              <input
                key={`pkb_${n}`}
                type="text"
                value={formValues[`PERKEMBANGAN_SPDP_${n}`] ?? ''}
                onChange={(e) => handleInputChange(`PERKEMBANGAN_SPDP_${n}`, e.target.value)}
                placeholder={`Perkembangan penyidikan butir ${n}...`}
                className="form-input"
                style={inputStyle}
              />
            ))}
          </div>

          {/* Rencana Tindak Lanjut 1..3 */}
          <div style={{
            paddingTop: '8px',
            borderTop: '1px dashed rgba(148, 163, 184, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#10B981' }}>
                3. Rencana Tindak Lanjut / RTL (Butir 1–3)
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {RTL_SPDP_SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applySuggestionIntoNextSlot('RTL_SPDP', s)}
                    style={{
                      ...chipBtnStyle,
                      border: '1px solid rgba(16, 185, 129, 0.38)',
                      background: 'rgba(16, 185, 129, 0.12)',
                      color: '#6EE7B7'
                    }}
                    title={s}
                  >
                    + Contoh RTL {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            {[1, 2, 3].map((n) => (
              <input
                key={`rtl_${n}`}
                type="text"
                value={formValues[`RTL_SPDP_${n}`] ?? ''}
                onChange={(e) => handleInputChange(`RTL_SPDP_${n}`, e.target.value)}
                placeholder={`Rencana tindak lanjut butir ${n}...`}
                className="form-input"
                style={inputStyle}
              />
            ))}
          </div>
        </div>
      )}

      {/* BLOK C: SPDP Lanjutan Pasca Praperadilan (S-2.3 Tersangka & Korporasi) */}
      {spdpVarianUiCfg.needsLanjutan && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Sub-Grup 1: SPDP Awal & Penghentian Sebelumnya */}
          <div style={cardStyle}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
              1. Rujukan SPDP Awal &amp; Penghentian Penyidikan (SP3) Sebelumnya
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label style={labelStyle}>Nomor SPDP Awal</label>
                <input
                  type="text"
                  value={formValues.NO_SPDP ?? ''}
                  onChange={(e) => handleInputChange('NO_SPDP', e.target.value)}
                  placeholder="Auto dari arsip SPDP awal..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal SPDP Awal</label>
                <MindikDatePicker
                  compact
                  value={rawSpdpIso}
                  onChange={(iso) => handleInputChange('TGL_SPDP', iso)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nomor S.Tap Penghentian Penyidikan</label>
                <input
                  type="text"
                  value={formValues.NO_TAP_HENTI_SIDIK ?? ''}
                  onChange={(e) => handleInputChange('NO_TAP_HENTI_SIDIK', e.target.value)}
                  placeholder="Auto dari arsip S-1.6..."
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
                <label style={labelStyle}>Nomor SP Penghentian Penyidikan (SP3)</label>
                <input
                  type="text"
                  value={formValues.NO_SP_HENTI_SIDIK ?? ''}
                  onChange={(e) => handleInputChange('NO_SP_HENTI_SIDIK', e.target.value)}
                  placeholder="Auto dari arsip S-1.5..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal SP Penghentian Penyidikan</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_SP_HENTI_SIDIK) || ''}
                  onChange={(iso) => handleInputChange('TGL_SP_HENTI_SIDIK', iso)}
                />
              </div>
            </div>
          </div>

          {/* Sub-Grup 2: Putusan Praperadilan */}
          <div style={cardStyle}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDA4AF' }}>
              2. Rujukan Putusan Praperadilan Pengadilan Negeri
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label style={labelStyle}>Nama Pengadilan Negeri</label>
                <input
                  type="text"
                  value={formValues.NAMA_PN ?? 'Kolaka'}
                  onChange={(e) => handleInputChange('NAMA_PN', e.target.value)}
                  placeholder="Kolaka"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Nomor Putusan Praperadilan</label>
                <input
                  type="text"
                  value={formValues.NO_PUTUSAN_PRAPID ?? ''}
                  onChange={(e) => handleInputChange('NO_PUTUSAN_PRAPID', e.target.value)}
                  placeholder="Contoh: 1/Pid.Pra/2026/PN Klk"
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal Putusan Praperadilan</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_PUTUSAN_PRAPID) || ''}
                  onChange={(iso) => handleInputChange('TGL_PUTUSAN_PRAPID', iso)}
                />
              </div>
            </div>
          </div>

          {/* Sub-Grup 3: Pencabutan SP3 & Sprin Sidik Lanjutan */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#38BDF8' }}>
                3. Pencabutan Penghentian &amp; Sprin Penyidikan Lanjutan
              </span>
              {parsedSprinLanjutan && parsedSprinLanjutan.hari && (
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(56, 189, 248, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  color: '#7DD3FC'
                }}>
                  Tag Terurai: {parsedSprinLanjutan.hari}, {parsedSprinLanjutan.tanggal} {parsedSprinLanjutan.bulan} {parsedSprinLanjutan.tahun}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label style={labelStyle}>Nomor S.Tap Pencabutan Henti Sidik</label>
                <input
                  type="text"
                  value={formValues.NO_TAP_CABUT_HENTI_SIDIK ?? ''}
                  onChange={(e) => handleInputChange('NO_TAP_CABUT_HENTI_SIDIK', e.target.value)}
                  placeholder="Auto dari arsip S-1.9..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal S.Tap Pencabutan Henti Sidik</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_TAP_CABUT_HENTI_SIDIK) || ''}
                  onChange={(iso) => handleInputChange('TGL_TAP_CABUT_HENTI_SIDIK', iso)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nomor SP Pencabutan Henti Sidik</label>
                <input
                  type="text"
                  value={formValues.NO_SP_CABUT_HENTI_SIDIK ?? ''}
                  onChange={(e) => handleInputChange('NO_SP_CABUT_HENTI_SIDIK', e.target.value)}
                  placeholder="Auto dari arsip S-1.8..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal SP Pencabutan Henti Sidik</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_SP_CABUT_HENTI_SIDIK) || ''}
                  onChange={(iso) => handleInputChange('TGL_SP_CABUT_HENTI_SIDIK', iso)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nomor Sprin Penyidikan Lanjutan</label>
                <input
                  type="text"
                  value={formValues.NO_SPRIN_SIDIK_LANJUTAN ?? ''}
                  onChange={(e) => handleInputChange('NO_SPRIN_SIDIK_LANJUTAN', e.target.value)}
                  placeholder="Auto dari arsip Sprin Sidik Lanjutan..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal Sprin Penyidikan Lanjutan</label>
                <MindikDatePicker
                  compact
                  value={rawSprinSidikLanjutanIso}
                  onChange={(iso) => handleInputChange('TGL_SPRIN_SIDIK_LANJUTAN', iso)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nomor Sprin Tugas Lanjutan</label>
                <input
                  type="text"
                  value={formValues.NO_SPRIN_GAS_LANJUTAN ?? ''}
                  onChange={(e) => handleInputChange('NO_SPRIN_GAS_LANJUTAN', e.target.value)}
                  placeholder="Auto dari arsip SP.Gas Sidik Lanjutan..."
                  className="form-input"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tanggal Sprin Tugas Lanjutan</label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_SPRIN_GAS_LANJUTAN) || ''}
                  onChange={(iso) => handleInputChange('TGL_SPRIN_GAS_LANJUTAN', iso)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
