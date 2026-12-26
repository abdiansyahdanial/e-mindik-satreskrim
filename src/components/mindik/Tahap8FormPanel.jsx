import React from 'react';
import {
  toIsoDateString,
  buildWaktuBATags,
  TAHAP_8_STATUS_PIHAK_OPTIONS
} from '../../services/mindikGenerator';
import PersonIdentity11Form, { TwoWitnessBaCards } from './PersonIdentity11Form';
import { MindikDatePicker } from './MindikDatePicker';
import { MindikTimePicker } from './MindikTimePicker';

const BADGE_MAP_T8 = {
  '16_BA_HAK_TSK': 'S-38.3 · HAK TERSANGKA',
  '17_BA_HAK_SAKSI': 'S-38.3 · HAK SAKSI',
  '18_BA_HAK_KORBAN': 'S-38.3 · HAK KORBAN',
  '19_BA_HAK_DISABILITAS': 'S-38.3 · HAK DISABILITAS',
  '20_BA_HAK_PEREMPUAN': 'S-38.3 · HAK PEREMPUAN',
  '21_BA_HAK_LANSIA': 'S-38.3 · HAK LANSIA',
  '22_BA_PEMULIHAN_HAK': 'S-38.3 · PEMULIHAN HAK'
};

export default function Tahap8FormPanel({
  tahap8UiCfg,
  currentTemplate,
  formValues,
  handleInputChange,
  handleBatchInputChange,
  handleSelectSaksiBa,
  allCaseSubjects,
  activeSuspect,
  currentCase,
  lockedStatusPihak = ''
}) {
  if (!tahap8UiCfg?.isTahap8Doc) return null;

  const effBaDate = toIsoDateString(formValues.TANGGAL_BA_HAK_DATE) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
  const effBaTime = formValues.JAM_BA_HAK_TIME || '10:00';
  const previewBaTags = buildWaktuBATags(effBaDate, effBaTime, 'BA_HAK', formValues.TANGGAL_SURAT);

  const curStatusVal = String(formValues.STATUS_PIHAK_HAK || tahap8UiCfg.defaultStatusPihak || '');
  const isKnownStatus = TAHAP_8_STATUS_PIHAK_OPTIONS.includes(curStatusVal);
  const statusDropdownVal = curStatusVal === '' ? '' : (isKnownStatus ? curStatusVal : '__CUSTOM__');

  const partyFormConfigBySuffix = {
    SAKSI: {
      title: 'Identitas Saksi Penerima Pembacaan Hak (11 Butir)',
      badge: 'SAKSI',
      accentColor: 'rgba(56, 189, 248, 0.34)',
      subjectPool: allCaseSubjects?.saksi || [],
      poolLabel: '-- Pilih dari Saksi Perkara --'
    },
    KORBAN: {
      title: 'Identitas Korban Penerima Pembacaan Hak (11 Butir)',
      badge: 'KORBAN',
      accentColor: 'rgba(245, 158, 11, 0.34)',
      subjectPool: allCaseSubjects?.pelapor || [],
      poolLabel: '-- Pilih dari Pelapor / Korban Perkara --'
    },
    PIHAK: {
      title: 'Identitas Pihak Penerima Pembacaan Hak (11 Butir)',
      badge: tahap8UiCfg.subtype === '19_BA_HAK_DISABILITAS'
        ? 'PENYANDANG DISABILITAS'
        : tahap8UiCfg.subtype === '20_BA_HAK_PEREMPUAN'
          ? 'PEREMPUAN'
          : 'ORANG LANJUT USIA',
      accentColor: 'rgba(16, 185, 129, 0.34)',
      subjectPool: allCaseSubjects?.all || [],
      poolLabel: '-- Pilih dari Subjek Perkara --'
    }
  };
  const partyCfg = tahap8UiCfg.person11Suffix ? partyFormConfigBySuffix[tahap8UiCfg.person11Suffix] : null;

  return (
    <div
      style={{
        padding: '14px',
        borderRadius: '10px',
        background: '#161D2A',
        border: '1px solid rgba(16, 185, 129, 0.36)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
          Data Khusus {currentTemplate?.title || currentTemplate?.name || 'Berita Acara Hak'}
        </span>
        <span
          className="mono"
          style={{
            fontSize: '10px',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '999px',
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.36)',
            color: '#6EE7B7'
          }}
        >
          {BADGE_MAP_T8[tahap8UiCfg.subtype] || 'S-38.3 · BA HAK'}
        </span>
      </div>

      {/* Ringkasan Tersangka Aktif untuk dokumen per-tersangka (16 & 22) */}
      {tahap8UiCfg.perSuspect && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            background: '#0B0E14',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#FDA4AF', textTransform: 'uppercase' }}>
              Subjek Tersangka Aktif (Per-Suspect Locking)
            </span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF' }}>
              {activeSuspect?.nama || activeSuspect?.nama_lengkap || formValues.NAMA_TERSANGKA || 'Pilih Tersangka pada bar di atas'}
            </span>
          </div>
          {(activeSuspect?.nik || formValues.NIK) && (
            <span className="mono" style={{ fontSize: '11px', color: '#94A3B8' }}>
              NIK: {activeSuspect?.nik || formValues.NIK}
            </span>
          )}
        </div>
      )}

      {/* Waktu Berita Acara (BA_HAK) */}
      {tahap8UiCfg.needsWaktuBA && (
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#6EE7B7' }}>
            Waktu Berita Acara Pembacaan / Pemulihan Hak
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Tanggal Pelaksanaan BA
              </label>
              <MindikDatePicker
                compact
                value={effBaDate}
                onChange={(iso) => handleInputChange('TANGGAL_BA_HAK_DATE', iso)}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Jam (WITA)
              </label>
              <MindikTimePicker
                value={effBaTime}
                onChange={(t) => handleInputChange('JAM_BA_HAK_TIME', t)}
              />
            </div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: '8px', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.16)', fontSize: '11px', color: '#94A3B8' }}>
            Terurai:{' '}
            <strong style={{ color: '#FFFFFF' }}>
              Hari {previewBaTags.HARI_BA_HAK || '-'} tanggal {previewBaTags.TANGGAL_BA_HAK || '-'} bulan {previewBaTags.BULAN_BA_HAK || '-'} tahun {previewBaTags.TAHUN_BA_HAK || '-'} ({previewBaTags.TERBILANG_TAHUN_BA_HAK || '-'}), Pukul {previewBaTags.JAM_BA_HAK || '10.00'} WITA
            </strong>
          </div>
        </div>
      )}

      {/* Identitas Pihak 11-Butir + Pintasan 1-Klik untuk 17 (SAKSI), 18 (KORBAN), 19-21 (PIHAK) */}
      {partyCfg && (
        <PersonIdentity11Form
          suffix={tahap8UiCfg.person11Suffix}
          title={partyCfg.title}
          badge={partyCfg.badge}
          accentColor={partyCfg.accentColor}
          formValues={formValues}
          onChangeField={handleInputChange}
          onBatchPopulate={handleBatchInputChange}
          subjectPool={partyCfg.subjectPool}
          poolLabel={partyCfg.poolLabel}
          allCaseSubjects={allCaseSubjects}
          activeSuspect={activeSuspect}
          currentCase={currentCase}
        />
      )}

      {/* Rujukan Pemulihan Hak (khusus 22_BA_PEMULIHAN_HAK) */}
      {tahap8UiCfg.needsPemulihanHak && (
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(245, 158, 11, 0.28)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
            Rujukan Sprin Pemulihan Hak &amp; Putusan Praperadilan
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                No. Sprin Pemulihan Hak
              </label>
              <input
                type="text"
                value={formValues.NO_SPRIN_PULIH_HAK ?? ''}
                onChange={(e) => handleInputChange('NO_SPRIN_PULIH_HAK', e.target.value)}
                placeholder="Nomor Sprin Pemulihan Hak..."
                className="form-input"
                style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Tgl. Sprin Pemulihan Hak
              </label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_SPRIN_PULIH_HAK) || ''}
                onChange={(iso) => handleInputChange('TGL_SPRIN_PULIH_HAK', iso)}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                No. Putusan Praperadilan
              </label>
              <input
                type="text"
                value={formValues.NO_PUTUSAN_PRAPID ?? ''}
                onChange={(e) => handleInputChange('NO_PUTUSAN_PRAPID', e.target.value)}
                placeholder="Contoh: 01/Pid.Pra/2026/PN Kka"
                className="form-input"
                style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Tgl. Putusan Praperadilan
              </label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TGL_PUTUSAN_PRAPID) || ''}
                onChange={(iso) => handleInputChange('TGL_PUTUSAN_PRAPID', iso)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Status Pihak & Uraian Langkah Pemenuhan / Pemulihan Hak */}
      <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>
          Status Pihak &amp; Langkah Pemenuhan / Pemulihan Hak
        </div>
        <div>
          <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
            Status Pihak Penerima Hak {lockedStatusPihak ? '(Terkunci otomatis sesuai peran subjek)' : ''}
          </label>
          {lockedStatusPihak ? (
            <div
              style={{
                width: '100%',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '6px 10px',
                borderRadius: '6px',
                background: '#11161F',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#6EE7B7'
              }}
            >
              {lockedStatusPihak}
            </div>
          ) : (
            <>
              <select
                value={statusDropdownVal}
                onChange={(e) => {
                  const v = e.target.value;
                  handleInputChange('STATUS_PIHAK_HAK', v === '__CUSTOM__' ? '' : v);
                }}
                className="form-select"
                style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
              >
                <option value="">-- Pilih Status Pihak --</option>
                {TAHAP_8_STATUS_PIHAK_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
                <option value="__CUSTOM__">Ketik Manual...</option>
              </select>
              {statusDropdownVal === '__CUSTOM__' && (
                <input
                  type="text"
                  value={formValues.STATUS_PIHAK_HAK ?? ''}
                  onChange={(e) => handleInputChange('STATUS_PIHAK_HAK', e.target.value)}
                  placeholder="Ketik status pihak secara manual..."
                  className="form-input"
                  style={{ width: '100%', marginTop: '6px', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                />
              )}
            </>
          )}
        </div>
        <div>
          <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
            Uraian Langkah Pemenuhan / Pemulihan Hak
          </label>
          <textarea
            rows={3}
            value={formValues.URAIAN_PEMENUHAN_HAK ?? ''}
            onChange={(e) => handleInputChange('URAIAN_PEMENUHAN_HAK', e.target.value)}
            placeholder="Jelaskan langkah pemenuhan/pembacaan/pemulihan hak yang diberikan oleh Penyelidik/Penyidik/Penyidik Pembantu..."
            className="form-input"
            style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }}
          />
        </div>
      </div>

      {/* 2 Saksi Pendamping Berita Acara (termasuk NIK_SAKSI_1 & NIK_SAKSI_2) */}
      {tahap8UiCfg.needs2Saksi && (
        <TwoWitnessBaCards
          formValues={formValues}
          onChangeField={handleInputChange}
          onSelectCaseWitness={handleSelectSaksiBa}
          saksiPool={allCaseSubjects?.saksi || []}
          includeJabatan={false}
          cardTitlePrefix="Saksi Pendamping"
        />
      )}
    </div>
  );
}
