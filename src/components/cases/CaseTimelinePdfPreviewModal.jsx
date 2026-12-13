import React, { useEffect, useMemo, useState } from 'react';
import { Printer, X, Moon, Sun, FileText } from 'lucide-react';
import {
  generateCaseTimelinePdfHtml,
  printCaseTimelinePdf
} from '../../utils/caseTimelinePdfGenerator';
import { paginateTimelineForPdf } from '../../utils/caseTimelineHelper';
import './CaseTimeline.css';

export default function CaseTimelinePdfPreviewModal({
  isOpen,
  onClose,
  caseObj,
  timelineData,
  visibleEvents = [],
  focusLabel = 'Semua Alur'
}) {
  const [pdfTheme, setPdfTheme] = useState('dark');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  const pages = useMemo(() => paginateTimelineForPdf(visibleEvents, 15), [visibleEvents]);

  const previewHtml = useMemo(() => {
    if (!isOpen || !caseObj) return '';
    return generateCaseTimelinePdfHtml(caseObj, timelineData, {
      theme: pdfTheme,
      focusLabel,
      events: visibleEvents
    });
  }, [isOpen, caseObj, timelineData, pdfTheme, focusLabel, visibleEvents]);

  if (!isOpen || !caseObj) return null;

  const noLp = caseObj.nomor_lp || caseObj.no_lp || '-';

  return (
    <div
      className="ctl-pdf-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ctl-pdf-preview-title"
      onClick={onClose}
    >
      <div className="ctl-pdf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ctl-pdf-toolbar">
          <div className="ctl-pdf-title-group">
            <FileText size={16} color="#ff2a2a" />
            <span id="ctl-pdf-preview-title" className="ctl-pdf-title">
              Pratinjau Cetak PDF Landscape F4 (13&quot; &times; 8.5&quot;) — {noLp}
            </span>
            <span className="ctl-pdf-page-pill">
              {pages.length} Halaman F4 &bull; {visibleEvents.length} Tindakan
            </span>
          </div>

          <div className="ctl-pdf-controls">
            <div className="ctl-theme-toggle" role="group" aria-label="Pilih tema cetak PDF">
              <button
                type="button"
                className={`ctl-theme-opt ${pdfTheme === 'dark' ? 'ctl-is-active' : ''}`}
                onClick={() => setPdfTheme('dark')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Moon size={12} /> Dark Executive
                </span>
              </button>
              <button
                type="button"
                className={`ctl-theme-opt ${pdfTheme === 'light' ? 'ctl-is-active' : ''}`}
                onClick={() => setPdfTheme('light')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sun size={12} /> Light (Hemat Tinta)
                </span>
              </button>
            </div>

            <button
              type="button"
              className="ctl-btn-pdf"
              onClick={() =>
                printCaseTimelinePdf(caseObj, timelineData, {
                  theme: pdfTheme,
                  focusLabel,
                  events: visibleEvents
                })
              }
            >
              <Printer size={14} />
              <span>Cetak / Simpan PDF (F4 Landscape)</span>
            </button>

            <button
              type="button"
              className="ctl-btn-close"
              onClick={onClose}
              aria-label="Tutup pratinjau PDF"
              title="Tutup (Esc)"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="ctl-pdf-frame-wrap">
          <iframe
            title={`Pratinjau PDF Timeline Penanganan Perkara ${noLp}`}
            srcDoc={previewHtml}
            className="ctl-pdf-iframe"
          />
        </div>
      </div>
    </div>
  );
}
