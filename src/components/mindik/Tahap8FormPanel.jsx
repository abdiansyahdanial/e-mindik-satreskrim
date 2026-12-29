import React from 'react';
import {
  toIsoDateString,
  buildWaktuBATags
} from '../../services/mindikGenerator';
import { isFemaleSubject } from '../../services/witnessIdentity';
import { toCanonicalMindikCode } from '../../constants/mindikChainRegistry';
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

const SUBJECT_PICKER_LABEL_MAP = {
  '16_BA_HAK_TSK': 'Pilih Tersangka',
  '17_BA_HAK_SAKSI': 'Pilih Saksi',
  '18_BA_HAK_KORBAN': 'Pilih Korban',
  '19_BA_HAK_DISABILITAS': 'Pilih Pihak (Penyandang Disabilitas)',
  '20_BA_HAK_PEREMPUAN': 'Pilih Pihak (Perempuan)',
  '21_BA_HAK_LANSIA': 'Pilih Pihak (Lansia)',
  '22_BA_PEMULIHAN_HAK': 'Pilih Tersangka / Pihak'
};

export default function Tahap8FormPanel({
  tahap8UiCfg,
  currentTemplate,
  formValues,
  handleInputChange,
  handleBatchInputChange,
  handleSelectSaksiBa,
  allCaseSubjects,
  directoryInvestigatorsList = [],
  activeSuspect,
  currentCase,
  lockedStatusPihak = '',
  // Props pemilih subjek tunggal BA Hak (16-22 + alias)
  isSubjectFlow = false,
  isAdditionalRightsDoc = false,
  activeRole = 'Saksi',
  onRoleSwitch,
  subjectPool = [],
  selectedSubject = null,
  onSelectSubject,
  applicableDocs = [],
  activeCanonicalCode = '',
  activeCaseDocs = [],
  onSelectTemplateCode,
  autoHandoffNotice = ''
}) {
  if (!tahap8UiCfg?.isTahap8Doc) return null;

  const effBaDate = toIsoDateString(formValues.TANGGAL_BA_HAK_DATE) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
  const effBaTime = formValues.JAM_BA_HAK_TIME || '10:00';
  const previewBaTags = buildWaktuBATags(effBaDate, effBaTime, 'BA_HAK', formValues.TANGGAL_SURAT);

  const pickerLabel = SUBJECT_PICKER_LABEL_MAP[tahap8UiCfg.subtype] || 'Pilih Pihak';
  const effectiveStatusLabel = String(
    lockedStatusPihak ||
    (isSubjectFlow ? activeRole : '') ||
    formValues.STATUS_PIHAK_HAK ||
    tahap8UiCfg.defaultStatusPihak ||
    'Tersangka'
  ).trim();

  const effectivePool = isSubjectFlow
    ? (Array.isArray(subjectPool) ? subjectPool : [])
    : (
        Array.isArray(allCaseSubjects?.tersangka) && allCaseSubjects.tersangka.length > 0
          ? allCaseSubjects.tersangka
          : (Array.isArray(allCaseSubjects?.all) ? allCaseSubjects.all : [])
      );

  const currentSelectedId = isSubjectFlow
    ? (selectedSubject?.id ? String(selectedSubject.id) : '')
    : (activeSuspect?._uid || activeSuspect?.id ? String(activeSuspect._uid || activeSuspect.id) : '');

  const partyFormConfigBySuffix = {
    SAKSI: {
      title: 'Identitas Saksi',
      badge: effectiveStatusLabel || 'Saksi',
      accentColor: 'rgba(56, 189, 248, 0.34)',
      subjectPool: allCaseSubjects?.saksi || [],
      poolLabel: '-- Pilih Saksi --'
    },
    KORBAN: {
      title: 'Identitas Korban',
      badge: effectiveStatusLabel || 'Korban',
      accentColor: 'rgba(245, 158, 11, 0.34)',
      subjectPool: allCaseSubjects?.pelapor || [],
      poolLabel: '-- Pilih Korban --'
    },
    PIHAK: {
      title: 'Identitas Pihak',
      badge: effectiveStatusLabel || (
        tahap8UiCfg.subtype === '19_BA_HAK_DISABILITAS'
          ? 'Penyandang Disabilitas'
          : tahap8UiCfg.subtype === '20_BA_HAK_PEREMPUAN'
            ? 'Perempuan'
            : 'Lansia'
      ),
      accentColor: 'rgba(16, 185, 129, 0.34)',
      subjectPool: allCaseSubjects?.all || [],
      poolLabel: '-- Pilih Pihak --'
    }
  };
  const partyCfg = tahap8UiCfg.person11Suffix ? partyFormConfigBySuffix[tahap8UiCfg.person11Suffix] : null;

  const suspectSummaryObj = isSubjectFlow ? selectedSubject : activeSuspect;
  const suspectSummaryNama = suspectSummaryObj?.nama || suspectSummaryObj?.nama_lengkap || formValues.NAMA_TERSANGKA || '';
  const suspectSummaryNik = suspectSummaryObj?.nik || formValues.NIK || '';
  const suspectSummaryTtl = suspectSummaryObj?.ttl || formValues.TTL || '';
  const suspectSummaryAlamat = suspectSummaryObj?.alamat || formValues.ALAMAT || '';

  const compactInputStyle = {
    width: '100%',
    fontSize: '11.5px',
    padding: '5px 8px',
    background: '#11161F',
    borderColor: 'rgba(148, 163, 184, 0.24)',
    color: '#FFFFFF'
  };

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
          {currentTemplate?.title || currentTemplate?.name || 'Berita Acara Hak'}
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

      {/* ================================================================= */}
      {/* BLOK 1 — PIHAK PENERIMA HAK (PEMILIH SUBJEK TUNGGAL + RINGKASAN)  */}
      {/* ================================================================= */}
      <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '9px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A', textTransform: 'uppercase' }}>
            1. Pihak Penerima Hak
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {isSubjectFlow && isAdditionalRightsDoc && onRoleSwitch && (
              <div style={{ display: 'inline-flex', gap: '4px' }}>
                {['Saksi', 'Tersangka', 'Korban'].map((roleOpt) => {
                  const isActiveRole = activeRole === roleOpt;
                  return (
                    <button
                      key={roleOpt}
                      type="button"
                      onClick={() => onRoleSwitch(roleOpt)}
                      style={{
                        padding: '2px 9px',
                        borderRadius: '999px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: isActiveRole ? '#FF2A2A' : '#11161F',
                        color: isActiveRole ? '#FFFFFF' : '#CBD5E1',
                        border: isActiveRole ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.26)'
                      }}
                    >
                      {roleOpt}
                    </button>
                  );
                })}
              </div>
            )}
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
              Status: {effectiveStatusLabel}
            </span>
          </div>
        </div>

        {/* 1 Pemilih Subjek Tunggal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="s383-witness" style={{ fontSize: '11px', fontWeight: 700, color: '#CBD5E1' }}>
            {pickerLabel}
          </label>
          <select
            id="s383-witness"
            value={currentSelectedId}
            onChange={(event) => onSelectSubject && onSelectSubject(event.target.value)}
            className="form-select"
            style={compactInputStyle}
          >
            <option value="">-- {pickerLabel} --</option>
            {effectivePool.map((item, idx) => {
              const optVal = isSubjectFlow
                ? String(item.id || '')
                : String(item._uid || item.id || idx);
              const tags = [
                isFemaleSubject(item) ? 'Perempuan' : null,
                item.is_lansia ? 'Lansia' : null,
                item.is_disabilitas ? 'Disabilitas' : null
              ].filter(Boolean);
              const roleSuffix = isSubjectFlow ? activeRole : (item._categoryLabel || 'Tersangka');
              return (
                <option key={optVal || idx} value={optVal}>
                  {item.nama || item.nama_lengkap || item.name || optVal} — {roleSuffix}{tags.length > 0 ? ` (${tags.join(', ')})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* 1 Baris Ringkas Chip Navigasi BA Hak Terkait */}
        {isSubjectFlow && selectedSubject && applicableDocs.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#94A3B8' }}>
              BA Hak Terkait:
            </span>
            {applicableDocs.map((docItem) => {
              const isCurrentDoc = activeCanonicalCode === docItem.code;
              const isArchivedForSubj = (activeCaseDocs || []).some((d) => {
                const c = toCanonicalMindikCode(d.template_code || d.code || '', d.doc_title || '');
                const meta = d.meta_values || {};
                const sid = String(selectedSubject.id);
                return c === docItem.code && (
                  String(meta.target_subject_id || '') === sid ||
                  (activeRole === 'Tersangka' && String(meta.target_suspect_id || '') === sid)
                );
              });
              return (
                <button
                  key={docItem.code}
                  type="button"
                  onClick={() => onSelectTemplateCode && onSelectTemplateCode(docItem.code)}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: isCurrentDoc
                      ? 'rgba(255, 42, 42, 0.20)'
                      : (isArchivedForSubj ? 'rgba(16, 185, 129, 0.14)' : '#161D2A'),
                    color: '#FFFFFF',
                    border: isCurrentDoc
                      ? '1px solid #FF2A2A'
                      : (isArchivedForSubj ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(148, 163, 184, 0.28)')
                  }}
                >
                  <span>{docItem.label}</span>
                  {isArchivedForSubj && !isCurrentDoc && (
                    <span style={{ fontSize: '9.5px', color: '#6EE7B7' }}>✓</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {autoHandoffNotice && (
          <div style={{ fontSize: '11px', color: '#FDE68A', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: '6px', padding: '6px 10px' }}>
            {autoHandoffNotice}
          </div>
        )}

        {/* Ringkasan Biodata Pihak + Tombol Ubah Biodata (17-21) atau Ringkasan Tersangka (16 & 22) */}
        {partyCfg ? (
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
            collapsibleSummary={true}
          />
        ) : (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#11161F',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF' }}>
              {suspectSummaryNama || 'Belum dipilih'}
            </span>
            <div style={{ fontSize: '11px', color: '#94A3B8', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <span>NIK: <strong style={{ color: '#CBD5E1' }}>{suspectSummaryNik || '-'}</strong></span>
              <span>TTL: <strong style={{ color: '#CBD5E1' }}>{suspectSummaryTtl || '-'}</strong></span>
            </div>
            <div style={{ fontSize: '11px', color: '#94A3B8' }}>
              Alamat: <strong style={{ color: '#CBD5E1' }}>{suspectSummaryAlamat || '-'}</strong>
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* BLOK 2 — WAKTU, TEMPAT & DASAR                                    */}
      {/* ================================================================= */}
      {tahap8UiCfg.needsWaktuBA && (
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#6EE7B7', textTransform: 'uppercase' }}>
            2. Waktu, Tempat &amp; Dasar
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Tanggal BA
              </label>
              <MindikDatePicker
                compact
                value={effBaDate}
                onChange={(iso) => {
                  const waktuTags = buildWaktuBATags(iso, effBaTime, 'BA_HAK', iso);
                  if (handleBatchInputChange) {
                    handleBatchInputChange({
                      TANGGAL_BA_HAK_DATE: iso,
                      TANGGAL_SURAT: iso,
                      tanggal_surat: iso,
                      DOC_DATE: iso,
                      doc_date: iso,
                      TGL_SURAT: iso,
                      tgl_surat: iso,
                      ...waktuTags
                    });
                  } else {
                    handleInputChange('TANGGAL_BA_HAK_DATE', iso);
                    handleInputChange('TANGGAL_SURAT', iso);
                  }
                }}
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
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Kota Penutupan
              </label>
              <input
                type="text"
                value={formValues.TEMPAT_SURAT ?? currentCase?.sprin_loc ?? 'Tirawuta'}
                onChange={(e) => handleInputChange('TEMPAT_SURAT', e.target.value)}
                placeholder="Tirawuta"
                className="form-input"
                style={compactInputStyle}
              />
            </div>
          </div>

          <div style={{ padding: '7px 10px', borderRadius: '7px', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.16)', fontSize: '11px', color: '#94A3B8' }}>
            Terurai:{' '}
            <strong style={{ color: '#FFFFFF' }}>
              Hari {previewBaTags.HARI_BA_HAK || '-'} tanggal {previewBaTags.TANGGAL_BA_HAK || '-'} bulan {previewBaTags.BULAN_BA_HAK || '-'} tahun {previewBaTags.TAHUN_BA_HAK || '-'} ({previewBaTags.TERBILANG_TAHUN_BA_HAK || '-'}), Pukul {previewBaTags.JAM_BA_HAK || '10.00'} WITA
            </strong>
          </div>

          {/* Rujukan Pemulihan Hak (khusus 22_BA_PEMULIHAN_HAK) */}
          {tahap8UiCfg.needsPemulihanHak && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" style={{ paddingTop: '6px', borderTop: '1px solid rgba(245, 158, 11, 0.22)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#FDE68A', marginBottom: '2px', display: 'block' }}>
                  No. Sprin Pemulihan Hak
                </label>
                <input
                  type="text"
                  value={formValues.NO_SPRIN_PULIH_HAK ?? ''}
                  onChange={(e) => handleInputChange('NO_SPRIN_PULIH_HAK', e.target.value)}
                  placeholder="Nomor Sprin Pemulihan Hak..."
                  className="form-input"
                  style={compactInputStyle}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#FDE68A', marginBottom: '2px', display: 'block' }}>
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
                  style={compactInputStyle}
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
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* BLOK 3 — SAKSI PENDAMPING (1 & 2)                                 */}
      {/* ================================================================= */}
      {tahap8UiCfg.needs2Saksi && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#CBD5E1', textTransform: 'uppercase' }}>
            3. Saksi Pendamping (1 &amp; 2)
          </div>
          <TwoWitnessBaCards
            formValues={formValues}
            onChangeField={handleInputChange}
            onBatchChange={handleBatchInputChange}
            onSelectCaseWitness={handleSelectSaksiBa}
            saksiPool={allCaseSubjects?.saksi || []}
            allCaseSubjects={allCaseSubjects}
            directoryInvestigatorsList={directoryInvestigatorsList}
            includeJabatan={false}
            cardTitlePrefix="Saksi"
            mode="polri-sipil-3fields"
            compactThreeFields={true}
          />
        </div>
      )}
    </div>
  );
}
