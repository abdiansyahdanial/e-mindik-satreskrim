import React, { useEffect, useMemo, useRef } from 'react';
import {
  ChevronRight,
  Check,
  Lock,
  Search,
  X,
  Users,
  FileText,
  Sparkles,
  Unlock,
  CornerDownRight
} from 'lucide-react';
import {
  toCanonicalMindikCode
} from '../../constants/mindikChainRegistry';
import {
  INDIVIDUAL_SUSPECT_TEMPLATES,
  getIssuedDocumentForSuspect
} from '../../services/mindikGenerator';
import { triggerMtreeClickSpark } from './mindikTreeConfig';

/**
 * Menghitung jumlah dokumen individual (per-tersangka) yang sudah dibuat untuk seorang tersangka.
 */
function countIssuedDocsForSuspect(activeCaseDocs, suspect) {
  if (!suspect || !Array.isArray(activeCaseDocs) || activeCaseDocs.length === 0) return 0;
  let total = 0;
  INDIVIDUAL_SUSPECT_TEMPLATES.forEach((code) => {
    if (getIssuedDocumentForSuspect(activeCaseDocs, code, suspect)) {
      total += 1;
    }
  });
  return total;
}

/**
 * Bar Switcher Tersangka (Per-Suspect Locking) di atas Pohon Mindik.
 */
export function MindikSuspectSwitcher({
  suspects = [],
  selectedSuspectId = '',
  activeCaseDocs = [],
  onSelectSuspect
}) {
  const suspectEntries = useMemo(() => {
    const safeList = Array.isArray(suspects) ? suspects : [];
    return safeList.map((subj, idx) => ({
      subj,
      idx,
      docCount: countIssuedDocsForSuspect(activeCaseDocs, subj)
    }));
  }, [suspects, activeCaseDocs]);

  if (suspectEntries.length === 0) return null;

  return (
    <div className="mtree-suspect-bar" aria-label="Pemilih Tersangka Aktif">
      <div className="mtree-suspect-bar-head">
        <span className="mtree-suspect-bar-label">
          <Users size={14} style={{ color: '#FF3B3B' }} />
          Subjek Tersangka Aktif (Per-Suspect Locking)
        </span>
        <span className="mtree-suspect-bar-hint">
          Klik chip tersangka untuk melihat & membuat dokumen khusus tersangka tersebut
        </span>
      </div>

      <div className="mtree-suspect-chips">
        {suspectEntries.map(({ subj, idx, docCount }) => {
          const isActive =
            String(selectedSuspectId || '') === String(subj.id || subj._uid || '') ||
            (idx === 0 && !selectedSuspectId);
          const displayName = subj.nama || subj.nama_lengkap || subj.name || `Tersangka ${idx + 1}`;
          return (
            <button
              key={subj.id || subj._uid || `${displayName}-${idx}`}
              type="button"
              className={`mtree-suspect-chip ${isActive ? 'is-active' : ''}`}
              onClick={(e) => {
                triggerMtreeClickSpark(e);
                if (onSelectSuspect) onSelectSuspect(subj);
              }}
            >
              <span className="mtree-spark-clip" aria-hidden="true" />
              <span className="mtree-suspect-chip-index">Tsk {idx + 1}:</span>
              <span>{displayName}</span>
              <span className={`mtree-suspect-chip-count ${docCount === 0 ? 'is-zero' : ''}`}>
                {docCount} dok
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Node Dokumen tunggal di dalam cabang / tahap Pohon Mindik.
 */
function MindikDocNode({
  doc,
  isSelected,
  isRecentlyClicked,
  isRecentlyDone,
  onSelect
}) {
  const stateClasses = [
    'mtree-doc-card',
    doc.isCreated ? 'is-created' : '',
    isSelected ? 'is-active' : '',
    !doc.isUnlocked ? 'is-locked' : '',
    isRecentlyClicked ? 'mtree-pijar-click' : '',
    isRecentlyDone ? 'mtree-pijar-done' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={[
        'mtree-doc-node',
        doc.isCreated ? 'is-created' : '',
        isSelected ? 'is-active' : ''
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className={stateClasses}
        onClick={(e) => {
          triggerMtreeClickSpark(e);
          onSelect(doc);
        }}
        title={!doc.isUnlocked && doc.missingHint ? doc.missingHint : doc.title}
      >
        <span className="mtree-spark-clip" aria-hidden="true" />

        <div className="mtree-doc-main">
          <div className="mtree-doc-top">
            <span className="mtree-doc-code-badge">{doc.badge || doc.canonicalCode}</span>
            <span className="mtree-doc-title">{doc.shortTitle || doc.title}</span>
          </div>

          {doc.isCreated && doc.docNumber ? (
            <div className="mtree-doc-subline">
              <FileText size={11} style={{ color: '#34D399' }} />
              <span>No: {doc.docNumber}</span>
            </div>
          ) : !doc.isUnlocked && doc.missingHint ? (
            <div className="mtree-doc-subline is-lock-hint">
              <Lock size={11} />
              <span>{doc.missingHint}</span>
            </div>
          ) : doc.perSuspect ? (
            <div className="mtree-doc-subline">
              <span>Dokumen individual per tersangka</span>
            </div>
          ) : null}
        </div>

        <span
          className={`mtree-doc-status-pill ${
            doc.isCreated ? 'is-created' : doc.isUnlocked ? 'is-ready' : 'is-locked'
          }`}
        >
          {doc.isCreated ? (
            <>
              <Check size={12} /> Dibuat
            </>
          ) : doc.isUnlocked ? (
            <>
              <Sparkles size={11} /> Buat
            </>
          ) : (
            <>
              <Lock size={11} /> Terkunci
            </>
          )}
        </span>
      </button>
    </div>
  );
}

/**
 * Pohon Mindik Akordeon Progresif 2 Tingkat (Kolom Kiri).
 */
export default function MindikTreePanel({
  stages = [],
  selectedTemplateCode = '',
  activeCanonicalCode = '',
  openStageId = '',
  openBranchId = '',
  onToggleStage,
  onToggleBranch,
  onSelectDoc,
  searchQuery = '',
  onSearchChange,
  unlockAllPrerequisites = false,
  onToggleUnlockAll,
  recentlyOpenedStageId = '',
  recentlyOpenedBranchId = '',
  recentlyClickedDocCode = '',
  recentlyDoneDocCode = '',
  isLoadingTemplates = false
}) {
  const normalizedSelectedCanonical = useMemo(
    () => activeCanonicalCode || toCanonicalMindikCode(selectedTemplateCode, ''),
    [activeCanonicalCode, selectedTemplateCode]
  );

  const isDocActive = (doc) => {
    const rawSel = String(selectedTemplateCode || '').toUpperCase().trim();
    const docRaw = String(doc.selectCode || doc.code || '').toUpperCase().trim();
    return (
      (normalizedSelectedCanonical && doc.canonicalCode === normalizedSelectedCanonical) ||
      (rawSel && docRaw === rawSel)
    );
  };

  const isForceSearchOpen = String(searchQuery || '').trim().length > 0;

  return (
    <div className="mtree-col-tree">
      {/* Strip Pencarian Cepat & Toggle Prasyarat */}
      <div className="mtree-strip">
        <div className="mtree-search-wrap">
          <Search size={14} className="mtree-search-icon" />
          <input
            type="text"
            className="mtree-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            placeholder="Cari template dokumen (misal SP.Sidik, S-9, P-19)..."
            aria-label="Cari template dokumen Mindik"
          />
          {searchQuery ? (
            <button
              type="button"
              className="mtree-search-clear"
              onClick={() => onSearchChange && onSearchChange('')}
              aria-label="Hapus pencarian"
            >
              <X size={13} />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          className={`mtree-unlock-toggle ${unlockAllPrerequisites ? 'is-on' : ''}`}
          onClick={(e) => {
            triggerMtreeClickSpark(e);
            if (onToggleUnlockAll) onToggleUnlockAll();
          }}
          aria-pressed={unlockAllPrerequisites}
          title="Aktifkan untuk membuka seluruh prasyarat (berguna bagi perkara lama)"
        >
          {unlockAllPrerequisites ? <Unlock size={13} /> : <Lock size={13} />}
          <span>Buka Semua Prasyarat</span>
          <span className="mtree-toggle-pill" aria-hidden="true">
            <span className="mtree-toggle-knob" />
          </span>
        </button>
      </div>

      {/* Daftar 6 Tahap Pohon Mindik */}
      {isLoadingTemplates ? (
        <div className="mtree-empty-search">
          Memuat daftar format dokumen Mindik...
        </div>
      ) : stages.length === 0 ? (
        <div className="mtree-empty-search">
          Tidak ada dokumen yang cocok dengan kata kunci <strong>"{searchQuery}"</strong>.
        </div>
      ) : (
        <div className="mtree-stages">
          {stages.map((stage) => {
            const isStageOpen = isForceSearchOpen ? true : openStageId === stage.id;
            const stagePanelId = `mtree-stage-panel-${stage.id}`;
            const isStageSweeping = recentlyOpenedStageId === stage.id;

            return (
              <section
                key={stage.id}
                className={[
                  'mtree-stage-card',
                  isStageOpen ? 'is-open' : '',
                  !stage.isUnlocked ? 'is-locked-stage' : '',
                  isStageSweeping ? 'mtree-pijar-open' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="mtree-spark-clip" aria-hidden="true" />

                <button
                  type="button"
                  className="mtree-stage-trigger"
                  aria-expanded={isStageOpen}
                  aria-controls={stagePanelId}
                  onClick={(e) => {
                    triggerMtreeClickSpark(e);
                    if (onToggleStage) onToggleStage(stage);
                  }}
                >
                  <span className="mtree-spark-clip" aria-hidden="true" />

                  <div className="mtree-stage-left">
                    <span className={`mtree-chevron ${isStageOpen ? 'is-open' : ''}`}>
                      <ChevronRight size={16} />
                    </span>
                    <span className="mtree-stage-badge-num">{stage.stageNumber}</span>
                    <div className="mtree-stage-meta">
                      <span className="mtree-stage-title">{stage.title}</span>
                      <span className="mtree-stage-subtitle">{stage.subtitle}</span>
                    </div>
                  </div>

                  <div className="mtree-stage-right">
                    <span className={`mtree-scope-pill ${stage.perSuspect ? 'is-per-suspect' : ''}`}>
                      {stage.scopeLabel}
                    </span>
                    <span className={`mtree-count-pill ${stage.createdCount > 0 ? 'has-docs' : ''}`}>
                      {stage.createdCount}/{stage.totalCount} Dibuat
                    </span>
                  </div>
                </button>

                <div
                  id={stagePanelId}
                  className={`mtree-collapse ${isStageOpen ? 'is-open' : ''}`}
                  aria-hidden={!isStageOpen}
                >
                  <div className="mtree-collapse-inner">
                    <div className="mtree-stage-body">
                      {!stage.isUnlocked && stage.lockHint ? (
                        <div className="mtree-stage-lock-banner">
                          <Lock size={14} />
                          <span>{stage.lockHint}</span>
                        </div>
                      ) : null}

                      {/* Dokumen Induk Level Tahap */}
                      {stage.visibleRootDocs && stage.visibleRootDocs.length > 0 ? (
                        <div className="mtree-doc-list">
                          {stage.visibleRootDocs.map((doc) => (
                            <MindikDocNode
                              key={`${stage.id}-${doc.code}`}
                              doc={doc}
                              isSelected={isDocActive(doc)}
                              isRecentlyClicked={recentlyClickedDocCode === doc.canonicalCode}
                              isRecentlyDone={recentlyDoneDocCode === doc.canonicalCode}
                              onSelect={onSelectDoc}
                            />
                          ))}
                        </div>
                      ) : null}

                      {/* Sub-Cabang Tingkat 2 (Exclusive Auto-Collapse) */}
                      {stage.visibleBranches && stage.visibleBranches.length > 0 ? (
                        <div className="mtree-branches">
                          {stage.visibleBranches.map((branch) => {
                            const isBranchOpen = isForceSearchOpen
                              ? true
                              : openBranchId === branch.id;
                            const branchPanelId = `mtree-branch-panel-${branch.id}`;
                            const isBranchSweeping = recentlyOpenedBranchId === branch.id;

                            return (
                              <div
                                key={branch.id}
                                className={[
                                  'mtree-branch-card',
                                  isBranchOpen ? 'is-open' : '',
                                  isBranchSweeping ? 'mtree-pijar-open' : ''
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                <span className="mtree-spark-clip" aria-hidden="true" />

                                <button
                                  type="button"
                                  className="mtree-branch-trigger"
                                  aria-expanded={isBranchOpen}
                                  aria-controls={branchPanelId}
                                  onClick={(e) => {
                                    triggerMtreeClickSpark(e);
                                    if (onToggleBranch) onToggleBranch(branch, stage);
                                  }}
                                >
                                  <span className="mtree-spark-clip" aria-hidden="true" />

                                  <div className="mtree-branch-left">
                                    <span className={`mtree-chevron ${isBranchOpen ? 'is-open' : ''}`}>
                                      <ChevronRight size={15} />
                                    </span>
                                    <div className="mtree-branch-title-wrap">
                                      <span className="mtree-branch-title">{branch.title}</span>
                                      <span className="mtree-branch-subtitle">{branch.subtitle}</span>
                                    </div>
                                  </div>

                                  <span className={`mtree-count-pill ${branch.createdCount > 0 ? 'has-docs' : ''}`}>
                                    {branch.createdCount}/{branch.totalCount} Dibuat
                                  </span>
                                </button>

                                <div
                                  id={branchPanelId}
                                  className={`mtree-collapse ${isBranchOpen ? 'is-open' : ''}`}
                                  aria-hidden={!isBranchOpen}
                                >
                                  <div className="mtree-collapse-inner">
                                    <div className="mtree-branch-body">
                                      {!branch.isUnlocked && branch.unlockHint ? (
                                        <div className="mtree-stage-lock-banner">
                                          <Lock size={13} />
                                          <span>{branch.unlockHint}</span>
                                        </div>
                                      ) : null}

                                      <div className="mtree-doc-list">
                                        {branch.visibleDocs.map((doc) => (
                                          <MindikDocNode
                                            key={`${branch.id}-${doc.code}`}
                                            doc={doc}
                                            isSelected={isDocActive(doc)}
                                            isRecentlyClicked={recentlyClickedDocCode === doc.canonicalCode}
                                            isRecentlyDone={recentlyDoneDocCode === doc.canonicalCode}
                                            onSelect={onSelectDoc}
                                          />
                                        ))}
                                      </div>

                                      {branch.hiddenCount > 0 ? (
                                        <div className="mtree-progressive-hint">
                                          <CornerDownRight size={13} style={{ color: '#FCA5A5', flexShrink: 0 }} />
                                          <span>
                                            +{branch.hiddenCount} dokumen lanjutan akan muncul otomatis setelah dokumen di atas dibuat.
                                          </span>
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Wrapper Kolom Kanan (Desktop Sticky >=960px vs Mobile Native Bottom Sheet <960px).
 * Menggunakan native <dialog> showModal() sesuai modern-web-guidance tanpa role/aria-modal/trap manual.
 */
export function MindikInspectorContainer({
  isMobile = false,
  isOpen = false,
  pauseDialog = false,
  title = 'Form Dokumen Mindik',
  onClose,
  children
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!isMobile || !dialogEl) return;

    const shouldBeOpen = Boolean(isOpen && !pauseDialog);
    if (shouldBeOpen && !dialogEl.open) {
      try {
        dialogEl.showModal();
      } catch {
        // Abaikan jika browser memanggil showModal sebelum attach penuh
      }
    } else if (!shouldBeOpen && dialogEl.open) {
      dialogEl.close();
    }
  }, [isMobile, isOpen, pauseDialog]);

  if (!isMobile) {
    return (
      <div className="mtree-col-inspector">
        <div className="mtree-inspector-shell">{children}</div>
      </div>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="mtree-mobile-dialog"
      onClose={() => {
        if (!pauseDialog && onClose) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && onClose) {
          onClose();
        }
      }}
    >
      <div className="mtree-mobile-dialog-head">
        <span className="mtree-mobile-dialog-title">{title}</span>
        <button
          type="button"
          className="mtree-mobile-dialog-close"
          onClick={() => onClose && onClose()}
        >
          <X size={14} /> Tutup
        </button>
      </div>
      <div className="mtree-mobile-dialog-body">
        <div className="mtree-inspector-shell">{children}</div>
      </div>
    </dialog>
  );
}

