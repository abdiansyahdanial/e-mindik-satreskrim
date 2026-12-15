import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Clock,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Printer,
  RotateCcw,
  UserPlus,
  Trash2,
  CheckSquare,
  Square,
  SlidersHorizontal
} from 'lucide-react';
import { MindikDatePicker } from '../mindik/MindikDatePicker';
import { MindikTimePicker } from '../mindik/MindikTimePicker';
import {
  GUIDE_SCENARIOS,
  GUIDE_SCENARIO_LIST,
  getLocalTodayIso,
  normalizeClockHHMM,
  buildScenarioGuideData,
  createExtraSuspectBlock,
  computeKuhapDeadlines,
  validateGuideStepSequence,
  computeGuideProgress
} from '../../utils/caseHandlingGuideHelper';
import {
  exportCaseHandlingGuideDocx,
  exportCaseHandlingGuidePdf
} from '../../utils/caseHandlingGuideExport';
import './CaseHandlingGuide.css';

function groupStepsByPhase(steps = []) {
  const groups = [];
  let current = null;
  (Array.isArray(steps) ? steps : []).forEach((st) => {
    if (!st) return;
    const key = st.phaseTitle || st.phase || 'TAHAP PELAKSANAAN';
    if (!current || current.phaseTitle !== key) {
      current = { phaseTitle: key, rows: [] };
      groups.push(current);
    }
    current.rows.push(st);
  });
  return groups;
}

export default function CaseHandlingGuideModal({
  isOpen = false,
  mode = 'prompt', // 'prompt' | 'setup' | 'viewer'
  caseItem = null,
  suspects = [],
  guideData = null,
  onClose,
  onDismissPrompt,
  onChangeMode,
  onSaveGuideData
}) {
  const overlayRef = useRef(null);
  const modalRef = useRef(null);
  const primaryActionRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const pointerDownOutsideRef = useRef(false);

  const defaultSuspectName = useMemo(() => {
    if (guideData?.suspectName) return guideData.suspectName;
    if (Array.isArray(suspects) && suspects.length > 0) {
      return suspects.map((s) => s?.nama).filter(Boolean).join(', ');
    }
    return caseItem?.nama_terlapor || caseItem?.terlapor_name || caseItem?.person?.nama || '';
  }, [guideData?.suspectName, suspects, caseItem]);

  // State Setup Kilat (10 Detik)
  const [setupDateIso, setSetupDateIso] = useState(
    guideData?.startDateIso || getLocalTodayIso()
  );
  const [setupTime, setSetupTime] = useState(
    guideData?.startTime || '08:00'
  );
  const [setupScenario, setSetupScenario] = useState(
    guideData?.scenario || 'SERAHAN_1_HARI'
  );
  const [setupWitnessCount, setSetupWitnessCount] = useState(
    guideData?.witnessCount || 2
  );
  const [setupSuspectName, setSetupSuspectName] = useState(defaultSuspectName);

  // State Tambah Blok Tersangka Baru
  const [showExtraDrawer, setShowExtraDrawer] = useState(false);
  const [extraName, setExtraName] = useState('');
  const [extraDateIso, setExtraDateIso] = useState(getLocalTodayIso());
  const [extraTime, setExtraTime] = useState('08:00');
  const [exportNotice, setExportNotice] = useState('');

  const switchToSetup = () => {
    setSetupDateIso(guideData?.startDateIso || getLocalTodayIso());
    setSetupTime(guideData?.startTime || '08:00');
    setSetupScenario(guideData?.scenario || 'SERAHAN_1_HARI');
    setSetupWitnessCount(guideData?.witnessCount || 2);
    setSetupSuspectName(defaultSuspectName);
    setExportNotice('');
    setShowExtraDrawer(false);
    if (onChangeMode) onChangeMode('setup');
  };

  // Manajemen fokus & Escape keyboard untuk custom dialog
  useEffect(() => {
    if (!isOpen) return;
    lastFocusedRef.current = document.activeElement;

    const timerId = window.setTimeout(() => {
      if (primaryActionRef.current && typeof primaryActionRef.current.focus === 'function') {
        primaryActionRef.current.focus();
      } else if (modalRef.current && typeof modalRef.current.focus === 'function') {
        modalRef.current.focus();
      }
    }, 20);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (document.querySelector('.mdtp-popover')) {
          return;
        }
        e.stopPropagation();
        if (onClose) onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('keydown', handleKeyDown, true);
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
        try {
          lastFocusedRef.current.focus();
        } catch {
          // Abaikan bila elemen pemanggil sudah dilepas
        }
      }
    };
  }, [isOpen, mode, onClose]);

  const activeGuide = guideData || null;
  const deadlines = useMemo(
    () => computeKuhapDeadlines(activeGuide?.steps || [], activeGuide || {}),
    [activeGuide]
  );
  const validation = useMemo(
    () =>
      validateGuideStepSequence(
        activeGuide?.steps || [],
        activeGuide?.scenario || 'SERAHAN_1_HARI',
        activeGuide?.extraBlocks || []
      ),
    [activeGuide]
  );
  const progress = useMemo(() => computeGuideProgress(activeGuide), [activeGuide]);

  if (!isOpen || !caseItem) return null;

  const noLp = caseItem.nomor_lp || caseItem.no_lp || '-';
  const tindakPidana = caseItem.tindak_pidana || caseItem.perkara || 'Tindak Pidana Umum';
  const titleId = `chg-title-${caseItem.id || 'case'}`;

  const handleGenerateGuide = (e) => {
    if (e) e.preventDefault();
    const generated = buildScenarioGuideData({
      scenario: setupScenario,
      startDateIso: setupDateIso,
      startTime: setupTime,
      witnessCount: setupWitnessCount,
      suspectName: setupSuspectName,
      existingSteps: guideData?.scenario === setupScenario ? (guideData?.steps || []) : []
    });
    if (Array.isArray(guideData?.extraBlocks) && guideData.extraBlocks.length > 0) {
      generated.extraBlocks = guideData.extraBlocks;
    }
    if (onSaveGuideData) {
      onSaveGuideData(generated, { syncRemote: true });
    }
    if (onChangeMode) {
      onChangeMode('viewer');
    }
  };

  const commitGuideUpdate = (nextGuide, syncRemote = true) => {
    if (!nextGuide) return;
    const payload = {
      ...nextGuide,
      updatedAt: new Date().toISOString()
    };
    if (onSaveGuideData) {
      onSaveGuideData(payload, { syncRemote });
    }
  };

  const handleStepFieldChange = (blockId, stepId, field, value, syncRemote = true) => {
    if (!activeGuide) return;
    const mapStep = (st) => {
      if (st.id !== stepId) return st;
      const updated = { ...st, [field]: value };
      if (field === 'completed') {
        updated.completedAt = value ? new Date().toISOString() : '';
      }
      return updated;
    };

    if (!blockId) {
      const nextSteps = (activeGuide.steps || []).map(mapStep);
      commitGuideUpdate({ ...activeGuide, steps: nextSteps }, syncRemote);
    } else {
      const nextExtras = (activeGuide.extraBlocks || []).map((blk) => {
        if (blk.id !== blockId) return blk;
        return { ...blk, steps: (blk.steps || []).map(mapStep) };
      });
      commitGuideUpdate({ ...activeGuide, extraBlocks: nextExtras }, syncRemote);
    }
  };

  const handleTimeBlurSanitize = (blockId, stepId, rawVal) => {
    const clean = normalizeClockHHMM(rawVal, '', true);
    if (clean && clean !== rawVal) {
      handleStepFieldChange(blockId, stepId, 'time', clean, true);
    } else if (activeGuide) {
      commitGuideUpdate(activeGuide, true);
    }
  };

  const handleAddExtraSuspectBlock = (e) => {
    e.preventDefault();
    if (!activeGuide) return;
    const cleanName = String(extraName || '').trim() || `Tersangka Tambahan #${(activeGuide.extraBlocks?.length || 0) + 1}`;
    const newBlock = createExtraSuspectBlock(
      cleanName,
      extraDateIso,
      extraTime,
      (activeGuide.extraBlocks?.length || 0) + 1
    );
    const nextGuide = {
      ...activeGuide,
      extraBlocks: [...(activeGuide.extraBlocks || []), newBlock]
    };
    commitGuideUpdate(nextGuide, true);
    setExtraName('');
    setShowExtraDrawer(false);
  };

  const handleDeleteExtraBlock = (blockId) => {
    if (!activeGuide) return;
    const nextExtras = (activeGuide.extraBlocks || []).filter((b) => b.id !== blockId);
    commitGuideUpdate({ ...activeGuide, extraBlocks: nextExtras }, true);
  };

  const handleExportWord = () => {
    if (!activeGuide) return;
    const res = exportCaseHandlingGuideDocx(caseItem, activeGuide);
    setExportNotice(`Dokumen Word (${res.filename}) berhasil diunduh dalam ukuran F4 Portrait.`);
  };

  const handleExportPdf = () => {
    if (!activeGuide) return;
    exportCaseHandlingGuidePdf(caseItem, activeGuide);
    setExportNotice('Dialog cetak / simpan PDF ukuran F4 Portrait telah dibuka.');
  };

  const renderInteractiveStepsTable = (stepsList = [], blockId = null, blockCaption = '') => {
    const groups = groupStepsByPhase(stepsList);
    const captionId = `chg-caption-${blockId || 'main'}`;
    return (
      <div
        className="chg-table-wrap"
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
      >
        <table className="chg-table">
          <caption id={captionId}>{blockCaption}</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: '48px', textAlign: 'center' }}>No</th>
              <th scope="col" style={{ width: '175px' }}>Tanggal &amp; Jam</th>
              <th scope="col" style={{ width: '210px' }}>Tahap &amp; Kegiatan</th>
              <th scope="col" style={{ width: '235px' }}>Output Mindik &amp; Kode</th>
              <th scope="col" style={{ width: '92px' }}>Cetak</th>
              <th scope="col" style={{ width: '250px' }}>Aturan &amp; Batas KUHAP 2025</th>
              <th scope="col" style={{ width: '170px' }}>Ceklis / Ket.</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((grp) => (
              <React.Fragment key={grp.phaseTitle}>
                <tr className="chg-phase-row">
                  <td colSpan={7}>{grp.phaseTitle}</td>
                </tr>
                {grp.rows.map((st) => {
                  const rowIssues = validation.issuesByStepId[st.id] || [];
                  const hasError = rowIssues.some((iss) => iss.severity === 'error');
                  const hasWarning = !hasError && rowIssues.some((iss) => iss.severity === 'warning');
                  const rowClasses = [
                    'chg-step-row',
                    st.completed ? 'is-completed' : '',
                    hasError ? 'has-error' : '',
                    hasWarning ? 'has-warning' : ''
                  ].filter(Boolean).join(' ');

                  return (
                    <tr key={st.id} className={rowClasses}>
                      <td data-label="No" style={{ textAlign: 'center', fontWeight: 800 }}>
                        {st.order}
                      </td>
                      <td data-label="Tanggal & Jam">
                        <div className="chg-dt-stack">
                          <MindikDatePicker
                            compact
                            allowClear={false}
                            value={st.date || ''}
                            onChange={(isoVal) =>
                              handleStepFieldChange(blockId, st.id, 'date', isoVal, true)
                            }
                            placeholder="Tanggal..."
                          />
                          <div className="chg-time-row">
                            <input
                              type="text"
                              className="chg-input chg-input--mono chg-input--compact"
                              aria-label={`Jam langkah ${st.order}`}
                              value={st.time || ''}
                              maxLength={5}
                              placeholder="JJ:MM"
                              onChange={(e) =>
                                handleStepFieldChange(blockId, st.id, 'time', e.target.value, false)
                              }
                              onBlur={(e) =>
                                handleTimeBlurSanitize(blockId, st.id, e.target.value)
                              }
                            />
                            <span className="chg-tz-badge">{st.timezone || 'WITA'}</span>
                          </div>
                          {st.endTime && (
                            <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                              Selesai est. {st.endTime} {st.timezone || 'WITA'}
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-label="Tahap & Kegiatan">
                        <div style={{ fontWeight: 700, color: '#ffffff', lineHeight: 1.35 }}>
                          {st.activity}
                        </div>
                        {rowIssues.map((iss, idx) => (
                          <div
                            key={`${st.id}-iss-${idx}`}
                            className={iss.severity === 'error' ? 'chg-row-error-badge' : 'chg-row-warn-badge'}
                          >
                            {iss.severity === 'error' ? 'Bentrok: ' : 'Peringatan: '}
                            {iss.message}
                          </div>
                        ))}
                      </td>
                      <td data-label="Output Mindik & Kode">
                        <textarea
                          className="chg-input chg-input--compact"
                          rows={2}
                          aria-label={`Output Mindik langkah ${st.order}`}
                          value={st.outputsText || ''}
                          onChange={(e) =>
                            handleStepFieldChange(blockId, st.id, 'outputsText', e.target.value, false)
                          }
                          onBlur={() => commitGuideUpdate(activeGuide, true)}
                          style={{ resize: 'vertical', lineHeight: 1.35 }}
                        />
                      </td>
                      <td data-label="Cetak">
                        <input
                          type="text"
                          className="chg-input chg-input--mono chg-input--compact"
                          aria-label={`Jumlah cetak langkah ${st.order}`}
                          value={st.copies || ''}
                          onChange={(e) =>
                            handleStepFieldChange(blockId, st.id, 'copies', e.target.value, false)
                          }
                          onBlur={() => commitGuideUpdate(activeGuide, true)}
                        />
                      </td>
                      <td data-label="Aturan & Batas KUHAP 2025">
                        <div style={{ fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.4 }}>
                          {st.kuhapRule}
                        </div>
                      </td>
                      <td data-label="Ceklis / Ket.">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <button
                            type="button"
                            className={`chg-check-btn ${st.completed ? 'is-done' : ''}`}
                            aria-pressed={Boolean(st.completed)}
                            onClick={() =>
                              handleStepFieldChange(blockId, st.id, 'completed', !st.completed, true)
                            }
                          >
                            {st.completed ? <CheckSquare size={14} /> : <Square size={14} />}
                            <span>{st.completed ? 'Selesai' : 'Tandai'}</span>
                          </button>
                          <input
                            type="text"
                            className="chg-input chg-input--compact"
                            aria-label={`Catatan langkah ${st.order}`}
                            placeholder="Catatan / No. Surat..."
                            value={st.notes || ''}
                            onChange={(e) =>
                              handleStepFieldChange(blockId, st.id, 'notes', e.target.value, false)
                            }
                            onBlur={() => commitGuideUpdate(activeGuide, true)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const modalSizeClass =
    mode === 'prompt'
      ? 'chg-modal--prompt'
      : mode === 'setup'
        ? 'chg-modal--setup'
        : 'chg-modal--viewer';

  return (
    <div
      ref={overlayRef}
      className="chg-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onPointerDown={(e) => {
        pointerDownOutsideRef.current = e.target === overlayRef.current;
      }}
      onPointerUp={(e) => {
        if (pointerDownOutsideRef.current && e.target === overlayRef.current && onClose) {
          onClose();
        }
        pointerDownOutsideRef.current = false;
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`chg-modal ${modalSizeClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="chg-header">
          <div className="chg-header-left">
            <div className="chg-icon-box" aria-hidden="true">
              <Clock size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="chg-kicker-row">
                <span className="chg-lp-pill">{noLp}</span>
                {mode === 'viewer' && (
                  <span className="chg-progress-pill">
                    <CheckCircle2 size={12} />
                    <span>
                      {progress.completedCount}/{progress.totalCount} Selesai ({progress.percent}%)
                    </span>
                  </span>
                )}
              </div>
              <h1 id={titleId} className="chg-title">
                {mode === 'prompt'
                  ? 'Panduan Alur Penanganan Perkara (KUHAP 2025)'
                  : mode === 'setup'
                    ? 'Susun Panduan Alur Cepat KUHAP 2025'
                    : 'Panduan Alur & Ambang Batas Penanganan Perkara (KUHAP 2025)'}
              </h1>
              <p className="chg-subtitle">
                {mode === 'viewer' && activeGuide
                  ? `${GUIDE_SCENARIOS[activeGuide.scenario]?.label || ''} • ${tindakPidana}`
                  : tindakPidana}
              </p>
            </div>
          </div>

          <div className="chg-header-actions">
            {mode === 'viewer' && activeGuide && (
              <>
                <button
                  type="button"
                  className="chg-btn chg-btn--primary"
                  onClick={handleExportWord}
                >
                  <FileDown size={14} />
                  <span>Unduh Word (.docx F4)</span>
                </button>
                <button
                  type="button"
                  className="chg-btn chg-btn--emerald"
                  onClick={handleExportPdf}
                >
                  <Printer size={14} />
                  <span>Cetak / Unduh PDF (F4)</span>
                </button>
                <button
                  type="button"
                  className="chg-btn chg-btn--secondary"
                  onClick={switchToSetup}
                >
                  <RotateCcw size={13} />
                  <span>Atur Ulang / Ganti Skenario</span>
                </button>
              </>
            )}

            <button
              type="button"
              className="chg-close-btn"
              aria-label="Tutup modal panduan alur"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* BODY BY MODE */}
        {mode === 'prompt' && (
          <>
            <div className="chg-body">
              <div className="chg-prompt-box">
                <p style={{ margin: 0 }}>
                  Apakah perkara ini memerlukan panduan jadwal tindakan 1 hari beserta pengingat
                  ambang batas KUHAP 2025 (misal serahan tim lapangan / tangkap tangan)?
                </p>
                <p className="chg-prompt-note">
                  Pilihan ini hanya ditanyakan 1 kali untuk perkara ini. Apabila nanti diperlukan,
                  Anda tetap dapat membukanya melalui tombol di header detail perkara.
                </p>
              </div>
            </div>
            <div className="chg-footer">
              <button
                type="button"
                className="chg-btn chg-btn--secondary"
                onClick={() => onDismissPrompt && onDismissPrompt()}
              >
                Tidak, Tahapan Normal
              </button>
              <button
                ref={primaryActionRef}
                type="button"
                className="chg-btn chg-btn--primary"
                onClick={switchToSetup}
              >
                <SlidersHorizontal size={14} />
                <span>Ya, Buat Panduan Alur Cepat</span>
              </button>
            </div>
          </>
        )}

        {mode === 'setup' && (
          <form onSubmit={handleGenerateGuide} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', overflow: 'hidden' }}>
            <div className="chg-body">
              <div className="chg-setup-grid">
                <div className="chg-field-group">
                  <label className="chg-field-label">Tanggal Mulai (T0)</label>
                  <MindikDatePicker
                    compact
                    allowClear={false}
                    value={setupDateIso}
                    onChange={(iso) => setSetupDateIso(iso || getLocalTodayIso())}
                    placeholder="Pilih tanggal T0..."
                  />
                </div>

                <div className="chg-field-group">
                  <label className="chg-field-label">Jam Mulai (T0)</label>
                  <MindikTimePicker
                    value={setupTime}
                    onChange={(val) => setSetupTime(val || '08:00')}
                    timezone="WITA"
                  />
                </div>

                <div className="chg-field-group">
                  <label htmlFor="chg-witness-count" className="chg-field-label">
                    Jumlah Saksi (Min. 2)
                  </label>
                  <input
                    id="chg-witness-count"
                    type="number"
                    min={2}
                    max={10}
                    className="chg-input chg-input--mono"
                    value={setupWitnessCount}
                    onChange={(e) => setSetupWitnessCount(Math.max(2, Math.min(10, Number(e.target.value) || 2)))}
                  />
                </div>

                <div className="chg-field-group">
                  <label htmlFor="chg-suspect-name" className="chg-field-label">
                    Nama Tersangka / Subjek
                  </label>
                  <input
                    id="chg-suspect-name"
                    type="text"
                    className="chg-input"
                    placeholder="Nama tersangka..."
                    value={setupSuspectName}
                    onChange={(e) => setSetupSuspectName(e.target.value)}
                  />
                </div>
              </div>

              <div className="chg-field-group">
                <span className="chg-field-label">Pilih 1 dari 3 Skenario Penanganan KUHAP 2025</span>
                <div className="chg-scenarios-list" role="radiogroup" aria-label="Pilih skenario panduan alur">
                  {GUIDE_SCENARIO_LIST.map((sc) => {
                    const selected = setupScenario === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`chg-scenario-card ${selected ? 'is-selected' : ''}`}
                        onClick={() => setSetupScenario(sc.id)}
                      >
                        <div className="chg-scenario-top">
                          <span className="chg-scenario-title">{sc.label}</span>
                          <span className="chg-scenario-badge">{sc.badge}</span>
                        </div>
                        <div className="chg-scenario-desc">{sc.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="chg-footer">
              <button
                type="button"
                className="chg-btn chg-btn--secondary"
                onClick={() => {
                  if (guideData?.steps?.length > 0 && onChangeMode) {
                    onChangeMode('viewer');
                  } else if (onClose) {
                    onClose();
                  }
                }}
              >
                {guideData?.steps?.length > 0 ? 'Kembali ke Tabel Panduan' : 'Batal'}
              </button>
              <button
                ref={primaryActionRef}
                type="submit"
                className="chg-btn chg-btn--primary"
              >
                <CheckCircle2 size={14} />
                <span>Susun Panduan Otomatis</span>
              </button>
            </div>
          </form>
        )}

        {mode === 'viewer' && activeGuide && (
          <>
            <div className="chg-body">
              {exportNotice && (
                <div
                  role="status"
                  style={{
                    padding: '9px 12px',
                    borderRadius: '9px',
                    background: 'rgba(16, 185, 129, 0.14)',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    color: '#a7f3d0',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <span>{exportNotice}</span>
                  <button
                    type="button"
                    className="chg-close-btn"
                    style={{ width: '24px', height: '24px' }}
                    aria-label="Tutup pemberitahuan ekspor"
                    onClick={() => setExportNotice('')}
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              {/* 4 Kartu Ambang Batas KUHAP 2025 */}
              <div className="chg-deadlines-grid">
                {[
                  deadlines.batasKap24Jam,
                  deadlines.batasTembusanKeluarga,
                  deadlines.batasPersetujuanSitaPn,
                  deadlines.batasSpdpDanHan20Hari
                ].map((card) => {
                  const statusCls =
                    card.status === 'danger'
                      ? 'is-danger'
                      : card.status === 'warn'
                        ? 'is-warn'
                        : card.status === 'ok'
                          ? 'is-ok'
                          : '';
                  return (
                    <div key={card.key} className={`chg-deadline-card ${statusCls}`}>
                      <div className="chg-deadline-label">{card.title}</div>
                      <div className="chg-deadline-val">{card.value}</div>
                      <div className="chg-deadline-sub">{card.subtitle}</div>
                    </div>
                  );
                })}
              </div>

              {/* Banner Peringatan Bentrok Urutan Hukum */}
              {validation.issues.length > 0 && (
                <div className="chg-validation-banner" role="alert">
                  <div className="chg-validation-title">
                    <AlertTriangle size={16} />
                    <span>
                      Deteksi {validation.errorCount} Bentrok Urutan / Batas Waktu &amp;{' '}
                      {validation.warningCount} Peringatan KUHAP 2025:
                    </span>
                  </div>
                  <ul className="chg-validation-list">
                    {validation.issues.slice(0, 5).map((iss, i) => (
                      <li key={`${iss.ruleCode}-${i}`}>{iss.message}</li>
                    ))}
                    {validation.issues.length > 5 && (
                      <li>...dan {validation.issues.length - 5} catatan urutan lainnya di tabel bawah.</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Toolbar Tambah Blok Tersangka Baru */}
              <div className="chg-toolbar">
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                  Ubah tanggal, jam (`JJ:MM`), rangkap, ceklis, atau catatan langsung di baris untuk menyinkronkan jadwal perkara.
                </div>
                <button
                  type="button"
                  className="chg-btn chg-btn--danger-soft"
                  onClick={() => setShowExtraDrawer((prev) => !prev)}
                >
                  <UserPlus size={14} />
                  <span>+ Tambah Blok Tersangka Baru</span>
                </button>
              </div>

              {showExtraDrawer && (
                <form className="chg-extra-drawer" onSubmit={handleAddExtraSuspectBlock}>
                  <div className="chg-field-group">
                    <label htmlFor="chg-extra-name" className="chg-field-label">
                      Nama Tersangka Baru
                    </label>
                    <input
                      id="chg-extra-name"
                      type="text"
                      className="chg-input chg-input--compact"
                      placeholder="Contoh: Bahrul Bin Ahmad"
                      value={extraName}
                      onChange={(e) => setExtraName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="chg-field-group">
                    <label className="chg-field-label">Tanggal Mulai</label>
                    <MindikDatePicker
                      compact
                      allowClear={false}
                      value={extraDateIso}
                      onChange={(iso) => setExtraDateIso(iso || getLocalTodayIso())}
                    />
                  </div>
                  <div className="chg-field-group">
                    <label className="chg-field-label">Jam Mulai</label>
                    <MindikTimePicker
                      value={extraTime}
                      onChange={(val) => setExtraTime(val || '08:00')}
                      timezone="WITA"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="submit" className="chg-btn chg-btn--primary">
                      Tambahkan Blok
                    </button>
                    <button
                      type="button"
                      className="chg-btn chg-btn--secondary"
                      onClick={() => setShowExtraDrawer(false)}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {/* Tabel Utama Fase A-E */}
              {renderInteractiveStepsTable(
                activeGuide.steps || [],
                null,
                `Jadwal Utama — ${GUIDE_SCENARIOS[activeGuide.scenario]?.shortLabel || 'KUHAP 2025'}`
              )}

              {/* Blok Pengembangan Tersangka Tambahan */}
              {Array.isArray(activeGuide.extraBlocks) &&
                activeGuide.extraBlocks.map((blk, bIdx) => (
                  <div key={blk.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: '#fda4af' }}>
                        <ShieldAlert size={15} />
                        <span>
                          BLOK PENGEMBANGAN TERSANGKA #{bIdx + 1}: {blk.suspectName}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="chg-btn chg-btn--danger-soft"
                        style={{ minBlockSize: '28px', padding: '3px 10px', fontSize: '11px' }}
                        onClick={() => handleDeleteExtraBlock(blk.id)}
                      >
                        <Trash2 size={12} />
                        <span>Hapus Blok</span>
                      </button>
                    </div>
                    {renderInteractiveStepsTable(
                      blk.steps || [],
                      blk.id,
                      `Pengembangan Tersangka #${bIdx + 1}: ${blk.suspectName}`
                    )}
                  </div>
                ))}
            </div>

            <div className="chg-footer">
              <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                Data panduan &amp; ceklis tersimpan otomatis pada berkas perkara.
              </div>
              <button
                ref={primaryActionRef}
                type="button"
                className="chg-btn chg-btn--secondary"
                onClick={onClose}
              >
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
