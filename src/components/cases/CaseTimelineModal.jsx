import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  Gauge,
  Layers,
  Play,
  Printer,
  ShieldAlert,
  UserCheck,
  X
} from 'lucide-react';
import {
  buildCaseTimelineEvents,
  computeSerpentineLayout,
  formatStepGapLabel
} from '../../utils/caseTimelineHelper';
import { formatTanggalIndonesia } from '../../services/mindikCoreUtils';
import CaseTimelinePdfPreviewModal from './CaseTimelinePdfPreviewModal';
import './CaseTimeline.css';

function formatSlaCompact(ev) {
  const dayPrefix = ev.dayFromLp >= 0 ? `H+${ev.dayFromLp}` : `H${ev.dayFromLp}`;
  if (!ev.sla || ev.sla === ev.dayFromLp || ev.sla === dayPrefix || ev.sla === 'Hari H') {
    return `${dayPrefix} • Tercatat`;
  }
  return `${dayPrefix} • ${ev.sla}`;
}

export default function CaseTimelineModal({
  isOpen,
  onClose,
  caseObj,
  documents = []
}) {
  const [scopeFilter, setScopeFilter] = useState('all');
  const [speed, setSpeed] = useState(1);
  const [animRunId, setAnimRunId] = useState(1);
  const [revealedCount, setRevealedCount] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [isDetailExpanded, setIsDetailExpanded] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);

  const stageScrollRef = useRef(null);
  const activePathRef = useRef(null);
  const laserOrbRef = useRef(null);
  const animFrameRef = useRef(null);
  const orbitFrameRef = useRef(null);

  const timelineData = useMemo(
    () => buildCaseTimelineEvents(caseObj, documents),
    [caseObj, documents]
  );

  // Filter alur berdasarkan tersangka tertentu + induk perkaranya
  const visibleEvents = useMemo(() => {
    const all = timelineData.events || [];
    if (scopeFilter === 'all') return all;
    const chosen = (timelineData.suspectsList || []).find((s) => s.key === scopeFilter);
    if (!chosen) return all;
    const targetNameUpper = chosen.nama.toUpperCase();
    return all.filter((ev) => {
      if (ev.isCaseLevel) return true;
      if (chosen.id && ev.suspectId && String(ev.suspectId) === String(chosen.id)) return true;
      if (ev.suspectName && ev.suspectName.toUpperCase() === targetNameUpper) return true;
      return false;
    });
  }, [timelineData.events, timelineData.suspectsList, scopeFilter]);

  const layout = useMemo(
    () =>
      computeSerpentineLayout(visibleEvents, {
        cols: 5,
        width: 1280,
        topY: 152,
        rowH: 186,
        xEdge: 28,
        xTurnInset: 68,
        startX: 180,
        endX: 1100,
        turnR: 40,
        bottomPadding: 44,
        entryX: 40,
        endStub: 66
      }),
    [visibleEvents]
  );

  // Reset filter, ringkaskan drawer, & putar ulang otomatis saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    setScopeFilter('all');
    setIsDetailExpanded(false);
    setIsPdfPreviewOpen(false);
    setAnimRunId((n) => n + 1);
  }, [isOpen, caseObj?.id]);

  // Sinkronkan node terpilih
  useEffect(() => {
    if (visibleEvents.length === 0) {
      setSelectedEventId(null);
      return;
    }
    if (!selectedEventId || !visibleEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(visibleEvents[visibleEvents.length - 1].id);
    }
  }, [visibleEvents, selectedEventId]);

  // Kunci scroll latar & tangani tombol Escape saat modal utama terbuka
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isPdfPreviewOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isPdfPreviewOpen, onClose]);

  // Siklus animasi utama React-safe: menggerakkan path, laser orb, & auto-follow scroll vertikal
  useEffect(() => {
    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (orbitFrameRef.current) {
      window.cancelAnimationFrame(orbitFrameRef.current);
      orbitFrameRef.current = null;
    }

    if (!isOpen || layout.nodes.length === 0 || !layout.pathD) {
      setRevealedCount(layout.nodes.length);
      return undefined;
    }

    setRevealedCount(0);
    if (stageScrollRef.current) {
      stageScrollRef.current.scrollTop = 0;
    }

    const startIntroAnimation = () => {
      const pathEl = activePathRef.current;
      const orbEl = laserOrbRef.current;
      let totalLen = 0;
      try {
        if (pathEl && typeof pathEl.getTotalLength === 'function') {
          totalLen = pathEl.getTotalLength();
        }
      } catch {
        totalLen = 0;
      }

      if (!pathEl || !orbEl || totalLen <= 0) {
        setRevealedCount(layout.nodes.length);
        return;
      }

      pathEl.style.strokeDasharray = `${totalLen}`;
      pathEl.style.strokeDashoffset = `${totalLen}`;
      orbEl.setAttribute('opacity', '1');

      const thresholds = layout.nodes.map(
        (_, idx) => (idx + 0.55) / (layout.nodes.length + 0.5)
      );
      const duration = Math.max(1600, layout.nodes.length * 290) / speed;
      const startTime = performance.now();
      let lastCount = 0;

      const startAmbientOrbit = () => {
        const orbitDuration = 7500;
        const orbitStart = performance.now();
        const orbitTick = (now2) => {
          const u = ((now2 - orbitStart) % orbitDuration) / orbitDuration;
          try {
            const pt2 = pathEl.getPointAtLength(u * totalLen);
            orbEl.setAttribute('transform', `translate(${pt2.x.toFixed(1)}, ${pt2.y.toFixed(1)})`);
          } catch {
            // abaikan bila DOM dilepas
          }
          orbitFrameRef.current = window.requestAnimationFrame(orbitTick);
        };
        orbitFrameRef.current = window.requestAnimationFrame(orbitTick);
      };

      const tick = (now) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        // easeInOutCubic
        const t =
          rawT < 0.5
            ? 4 * rawT * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        pathEl.style.strokeDashoffset = `${Math.max(0, totalLen - t * totalLen)}`;

        try {
          const pt = pathEl.getPointAtLength(t * totalLen);
          orbEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);

          // Auto-follow halus hanya bila kanvas memiliki >= 3 baris dan orb keluar dari area pandang
          const scroller = stageScrollRef.current;
          if (
            scroller &&
            layout.totalRows >= 3 &&
            scroller.scrollHeight > scroller.clientHeight + 12
          ) {
            const viewTop = scroller.scrollTop;
            const viewBottom = viewTop + scroller.clientHeight;
            if (pt.y > viewBottom - 56) {
              scroller.scrollTop = Math.min(
                scroller.scrollHeight - scroller.clientHeight,
                pt.y - scroller.clientHeight + 76
              );
            } else if (pt.y < viewTop + 42) {
              scroller.scrollTop = Math.max(0, pt.y - 62);
            }
          }
        } catch {
          // abaikan bila SVG belum siap
        }

        let nextCount = 0;
        while (nextCount < thresholds.length && t >= thresholds[nextCount]) {
          nextCount += 1;
        }
        if (nextCount > lastCount) {
          lastCount = nextCount;
          setRevealedCount(nextCount);
        }

        if (rawT < 1) {
          animFrameRef.current = window.requestAnimationFrame(tick);
        } else {
          pathEl.style.strokeDasharray = 'none';
          pathEl.style.strokeDashoffset = '0';
          if (lastCount < layout.nodes.length) {
            setRevealedCount(layout.nodes.length);
          }
          startAmbientOrbit();
        }
      };

      animFrameRef.current = window.requestAnimationFrame(tick);
    };

    animFrameRef.current = window.requestAnimationFrame(startIntroAnimation);

    return () => {
      if (animFrameRef.current) {
        window.cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (orbitFrameRef.current) {
        window.cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
    };
  }, [isOpen, animRunId, layout.pathD, layout.nodes, layout.totalRows, speed]);

  if (!isOpen || !caseObj) return null;

  const { kpi, suspectsList, lpDateIso, headerOfficer } = timelineData;
  const noLp = caseObj.nomor_lp || caseObj.no_lp || '-';
  const tindakPidana = caseObj.tindak_pidana || caseObj.perkara || 'Tindak Pidana Umum';
  const pasal = caseObj.pasal_uu || caseObj.pasal || caseObj.dasar_pasal_uu || '-';
  const pelapor = caseObj.nama_pelapor || caseObj.pelapor_name || '-';
  const penyidikUtama = headerOfficer || caseObj.penyidik_penangan_nama || caseObj.investigators?.[0]?.nama || '-';
  const tglLpDisplay = formatTanggalIndonesia(lpDateIso) || '-';

  const selectedIndex = Math.max(
    0,
    visibleEvents.findIndex((e) => e.id === selectedEventId)
  );
  const selectedEvent = visibleEvents[selectedIndex] || visibleEvents[0] || null;

  const activeFocusLabel =
    scopeFilter === 'all'
      ? 'Semua Alur'
      : `Fokus: ${suspectsList.find((s) => s.key === scopeFilter)?.nama || 'Tersangka'}`;

  const handleStep = (delta) => {
    if (visibleEvents.length === 0) return;
    const nextIdx = Math.max(0, Math.min(visibleEvents.length - 1, selectedIndex + delta));
    setSelectedEventId(visibleEvents[nextIdx].id);
    if (revealedCount < layout.nodes.length) {
      setRevealedCount(layout.nodes.length);
    }
  };

  return (
    <>
      <div
        className="ctl-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ctl-modal-title"
        onClick={onClose}
      >
        <div className="ctl-modal" onClick={(e) => e.stopPropagation()}>
          {/* HEADER EKSEKUTIF KOMPAK */}
          <div className="ctl-header">
            <div className="ctl-header-left">
              <div className="ctl-kicker-row">
                <span className="ctl-lp-pill">
                  <Activity size={11} />
                  {noLp}
                </span>
                <span className="ctl-meta-chip">Tgl LP: {tglLpDisplay}</span>
              </div>

              <h2 id="ctl-modal-title" className="ctl-title">
                TIMELINE PENANGANAN PERKARA — {String(tindakPidana).toUpperCase()}
              </h2>

              <div className="ctl-subtitle-row">
                <span className="ctl-subtitle-item" title={pasal}>
                  <strong>Pasal:</strong> {pasal}
                </span>
                <span className="ctl-subtitle-item" title={pelapor}>
                  <strong>Pelapor:</strong> {pelapor}
                </span>
                <span
                  className="ctl-subtitle-item"
                  title={
                    suspectsList.length > 0
                      ? suspectsList.map((s) => s.nama).join(', ')
                      : caseObj.nama_terlapor || caseObj.terlapor_name || '-'
                  }
                >
                  <strong>Tersangka/Terlapor:</strong>{' '}
                  {suspectsList.length > 0
                    ? suspectsList.map((s) => s.nama).join(', ')
                    : caseObj.nama_terlapor || caseObj.terlapor_name || '-'}
                </span>
                <span className="ctl-subtitle-item" title={penyidikUtama}>
                  <strong>Penyidik:</strong> {penyidikUtama}
                </span>
              </div>
            </div>

            <div className="ctl-header-actions">
              <button
                type="button"
                className="ctl-btn-replay"
                disabled={visibleEvents.length === 0}
                onClick={() => setAnimRunId((n) => n + 1)}
              >
                <Play size={12} />
                <span>Putar Animasi Alur</span>
              </button>

              <button
                type="button"
                className="ctl-btn-pdf"
                onClick={() => setIsPdfPreviewOpen(true)}
              >
                <Printer size={13} />
                <span>Pratinjau &amp; Unduh PDF Landscape (F4)</span>
              </button>

              <button
                type="button"
                className="ctl-btn-close"
                onClick={onClose}
                aria-label="Tutup modal timeline"
                title="Tutup (Esc)"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* 4 KARTU KPI PIMPINAN RAMPING */}
          <div className="ctl-kpi-grid">
            <div className="ctl-kpi-card">
              <div className="ctl-kpi-label">
                <Layers size={11} color="#fda4af" /> Tahap Berjalan
              </div>
              <div className="ctl-kpi-value ctl-tone-crimson">{kpi.activeStageLabel}</div>
              <div className="ctl-kpi-sub">{kpi.doneStagesCount} dari 6 tahap KUHAP terekam</div>
            </div>

            <div className="ctl-kpi-card">
              <div className="ctl-kpi-label">
                <FileText size={11} color="#ff2a2a" /> Tindakan Terekam
              </div>
              <div className="ctl-kpi-value">{visibleEvents.length} Dokumen</div>
              <div className="ctl-kpi-sub">Total arsip perkara: {kpi.totalDocs} dokumen</div>
            </div>

            <div className="ctl-kpi-card">
              <div className="ctl-kpi-label">
                <Clock size={11} color="#94a3b8" /> Durasi Penanganan
              </div>
              <div className="ctl-kpi-value">{kpi.durationDaysSinceLp}</div>
              <div className="ctl-kpi-sub">Terhitung sejak LP {tglLpDisplay}</div>
            </div>

            <div
              className={`ctl-kpi-card ${
                kpi.slaTone === 'warn' ? 'ctl-is-warn' : 'ctl-is-ok'
              }`}
            >
              <div className="ctl-kpi-label">
                {kpi.slaTone === 'warn' ? (
                  <ShieldAlert size={11} color="#f59e0b" />
                ) : (
                  <CheckCircle2 size={11} color="#10b981" />
                )}
                Monitor Batas Waktu (SLA)
              </div>
              <div
                className={`ctl-kpi-value ${
                  kpi.slaTone === 'warn' ? 'ctl-tone-amber' : 'ctl-tone-emerald'
                }`}
              >
                {kpi.slaHeadline}
              </div>
              <div className="ctl-kpi-sub">{kpi.slaSub}</div>
            </div>
          </div>

          {/* BAR KONTROL FILTER & PAPARAN */}
          <div className="ctl-controls-bar">
            <div className="ctl-filter-chips">
              <button
                type="button"
                className={`ctl-chip ${scopeFilter === 'all' ? 'ctl-is-active' : ''}`}
                onClick={() => {
                  setScopeFilter('all');
                  setAnimRunId((n) => n + 1);
                }}
              >
                Semua Alur ({timelineData.events.length})
              </button>

              {suspectsList.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`ctl-chip ${scopeFilter === s.key ? 'ctl-is-active' : ''}`}
                  onClick={() => {
                    setScopeFilter(s.key);
                    setAnimRunId((n) => n + 1);
                  }}
                >
                  <UserCheck size={11} />
                  <span>Fokus: {s.nama}</span>
                </button>
              ))}
            </div>

            <div className="ctl-nav-controls">
              <button
                type="button"
                className="ctl-nav-btn"
                disabled={visibleEvents.length === 0 || selectedIndex <= 0}
                onClick={() => handleStep(-1)}
              >
                <ChevronLeft size={12} />
                <span>Sebelumnya</span>
              </button>

              <button
                type="button"
                className="ctl-nav-btn"
                disabled={
                  visibleEvents.length === 0 || selectedIndex >= visibleEvents.length - 1
                }
                onClick={() => handleStep(1)}
              >
                <span>Berikutnya</span>
                <ChevronRight size={12} />
              </button>

              <button
                type="button"
                className={`ctl-nav-btn ${speed === 2 ? 'ctl-speed-active' : ''}`}
                onClick={() => {
                  setSpeed((s) => (s === 1 ? 2 : 1));
                  setAnimRunId((n) => n + 1);
                }}
                title="Ubah kecepatan animasi alur"
              >
                <Gauge size={12} />
                <span>Kecepatan: {speed}&times;</span>
              </button>
            </div>
          </div>

          {/* BODY: KANVAS JALUR BERBELOK UTAMA + DRAWER RINGKAS / DIPERLUAS */}
          <div className="ctl-body">
            {visibleEvents.length === 0 ? (
              <div className="ctl-empty-state">
                <AlertTriangle size={32} color="#f59e0b" />
                <div className="ctl-empty-title">
                  Belum ada dokumen Mindik yang terekam untuk perkara ini
                </div>
                <div className="ctl-empty-desc">
                  Terbitkan dokumen administrasi penyidikan melalui menu <strong>Generator Mindik</strong> pada perkara <strong>{noLp}</strong>. Setiap surat perintah, panggilan, penahanan, dan pelimpahan yang disimpan otomatis membentuk jalur timeline di sini.
                </div>
              </div>
            ) : (
              <>
                <div ref={stageScrollRef} className="ctl-stage-scroll">
                  <div
                    className="ctl-stage-canvas"
                    style={{ height: `${layout.height}px` }}
                  >
                    <svg
                      width="1280"
                      height={layout.height}
                      viewBox={`0 0 1280 ${layout.height}`}
                      className="ctl-road-svg"
                      role="img"
                      aria-label={`Visualisasi jalur berbelok timeline penanganan perkara ${noLp}`}
                    >
                      <defs>
                        <linearGradient id="ctlRoadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#ff3b3b" />
                          <stop offset="50%" stopColor="#dc2626" />
                          <stop offset="100%" stopColor="#f43f5e" />
                        </linearGradient>
                        <filter id="ctlRoadGlow" x="-30%" y="-30%" width="160%" height="160%">
                          <feDropShadow
                            dx="0"
                            dy="0"
                            stdDeviation="4"
                            floodColor="#ff2a2a"
                            floodOpacity="0.65"
                          />
                        </filter>
                      </defs>

                      {/* Lapisan 1: Rel Dasar Gelap */}
                      <path
                        d={layout.pathD}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Lapisan 2: Garis Tengah Putus-Putus */}
                      <path
                        d={layout.pathD}
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="2"
                        strokeDasharray="7 7"
                        strokeLinecap="round"
                      />

                      {/* Lapisan 3: Rel Crimson Beranimasi (dikontrol murni lewat ref DOM style) */}
                      <path
                        ref={activePathRef}
                        d={layout.pathD}
                        fill="none"
                        stroke="url(#ctlRoadGrad)"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#ctlRoadGlow)"
                      />

                      {/* Garis Putus-Putus Penghubung Pin ke Kartu */}
                      {layout.nodes.map((n) => (
                        <line
                          key={`stem-${n.item.id}`}
                          x1={n.x}
                          y1={n.y - 34}
                          x2={n.x}
                          y2={n.y - 46}
                          stroke="rgba(255, 42, 42, 0.55)"
                          strokeWidth="1.6"
                          strokeDasharray="3 3"
                        />
                      ))}

                      {/* Panah Arah Chevron + Label Rentang Waktu / Jam */}
                      {layout.nodes.map((b, idx) => {
                        if (idx === 0) return null;
                        const a = layout.nodes[idx - 1];
                        if (a.row !== b.row) return null;
                        const gapText = formatStepGapLabel(a.item, b.item);
                        const mx = (a.x + b.x) / 2;
                        const my = a.y;
                        return (
                          <g key={`conn-${b.item.id}`}>
                            <polyline
                              points={
                                b.dir === 1
                                  ? `${mx - 5},${my - 4.5} ${mx + 3},${my} ${mx - 5},${my + 4.5}`
                                  : `${mx + 5},${my - 4.5} ${mx - 3},${my} ${mx + 5},${my + 4.5}`
                              }
                              fill="none"
                              stroke="rgba(255,255,255,0.55)"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <text
                              x={mx}
                              y={my + 18}
                              textAnchor="middle"
                              fill="#94a3b8"
                              fontSize="9"
                              fontWeight="700"
                            >
                              {gapText}
                            </text>
                          </g>
                        );
                      })}

                      {/* Pil Jeda Waktu pada Belokan U-Turn (Antar Baris) */}
                      {(layout.turnArcs || []).map((turn) => {
                        if (!turn.fromNode || !turn.toNode) return null;
                        const gapTxt = formatStepGapLabel(turn.fromNode.item, turn.toNode.item);
                        const pillW = Math.max(58, Math.min(128, Math.round(gapTxt.length * 5.6 + 18)));
                        const rawPillX =
                          turn.side === 'right'
                            ? Math.min(1274 - pillW, turn.x - pillW / 2)
                            : Math.max(6, turn.x - pillW / 2);
                        const pillY = turn.y1 + 20;
                        return (
                          <g key={`uturn-gap-${turn.row}`}>
                            <rect
                              x={rawPillX}
                              y={pillY}
                              width={pillW}
                              height="16"
                              rx="8"
                              fill="#11151d"
                              stroke="rgba(255, 42, 42, 0.45)"
                              strokeWidth="1"
                            />
                            <text
                              x={rawPillX + pillW / 2}
                              y={pillY + 11}
                              textAnchor="middle"
                              fill="#fda4af"
                              fontSize="9"
                              fontWeight="700"
                            >
                              {gapTxt}
                            </text>
                          </g>
                        );
                      })}

                      {/* Penanda Awal LP MASUK */}
                      <g transform={`translate(40, ${layout.topY})`}>
                        <circle r="10" fill="#11151d" stroke="#ff2a2a" strokeWidth="2.5" />
                        <circle r="4" fill="#ff2a2a" />
                        <text
                          x="0"
                          y="24"
                          textAnchor="middle"
                          fill="#fda4af"
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          LP MASUK
                        </text>
                      </g>

                      {/* Penanda Akhir TERKINI */}
                      {layout.endPoint && (
                        <g transform={`translate(${layout.endPoint.x}, ${layout.endPoint.y})`}>
                          <circle r="10" fill="#ff2a2a" filter="url(#ctlRoadGlow)" />
                          <circle r="4" fill="#ffffff" />
                          <text
                            x="0"
                            y="24"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="9.5"
                            fontWeight="800"
                          >
                            TERKINI
                          </text>
                        </g>
                      )}

                      {/* Titik Cahaya Melaju (Laser Comet Orb) */}
                      <g ref={laserOrbRef} opacity="0">
                        <circle r="12" fill="rgba(255, 42, 42, 0.35)" />
                        <circle r="5.5" fill="#ffffff" filter="url(#ctlRoadGlow)" />
                      </g>
                    </svg>

                    {/* Overlay Pin Teardrop + Kartu Tahapan */}
                    {layout.nodes.map((n, idx) => {
                      const ev = n.item;
                      const isSel = selectedEvent && selectedEvent.id === ev.id;
                      const isVis = idx < revealedCount;
                      const pinColor =
                        ev.slaTone === 'warn'
                          ? '#f59e0b'
                          : isSel
                            ? '#ff2a2a'
                            : '#dc2626';
                      const isSuspectScope = ev.scope !== 'Induk Perkara';

                      return (
                        <React.Fragment key={ev.id}>
                          {/* Pin Teardrop Map-Pin 28x36 */}
                          <button
                            type="button"
                            className={`ctl-pin-btn ${isVis ? 'visible' : ''} ${isSel ? 'active' : ''}`}
                            style={{ left: `${n.x}px`, top: `${n.y - 2}px` }}
                            onClick={() => {
                              setSelectedEventId(ev.id);
                              if (revealedCount < layout.nodes.length) {
                                setRevealedCount(layout.nodes.length);
                              }
                            }}
                            aria-label={`Pilih pin ${ev.codeTag} ${ev.title}`}
                            title={`${ev.codeTag} — ${ev.title}`}
                          >
                            <svg width="28" height="36" viewBox="0 0 28 36" fill="none">
                              <path
                                d="M14 35C14 35 26 22.8 26 13.5C26 6.6 20.6 1 14 1C7.4 1 2 6.6 2 13.5C2 22.8 14 35 14 35Z"
                                fill={pinColor}
                                stroke="#ffffff"
                                strokeWidth="1.6"
                              />
                              <circle cx="14" cy="13" r="5" fill="#ffffff" />
                            </svg>
                            <span
                              className="ctl-pin-pulse"
                              style={{ background: pinColor }}
                            />
                          </button>

                          {/* Kartu Tahapan Clean & Sleek 212px */}
                          <button
                            type="button"
                            className={`ctl-m-card ${isVis ? 'visible' : ''} ${isSel ? 'active' : ''}`}
                            style={{ left: `${n.x}px`, top: `${n.y - 144}px` }}
                            onClick={() => {
                              setSelectedEventId(ev.id);
                              if (revealedCount < layout.nodes.length) {
                                setRevealedCount(layout.nodes.length);
                              }
                            }}
                          >
                            <div className="ctl-m-card-head">
                              <span className="ctl-m-step">{ev.codeTag}</span>
                              <span className="ctl-m-date">{ev.dateShortDisplay}</span>
                            </div>

                            <div className="ctl-m-title">{ev.title}</div>

                            <div className="ctl-m-docno">
                              {ev.doc_number !== '-' ? ev.doc_number : 'Tanpa No. Surat'}
                            </div>

                            <div className="ctl-m-foot">
                              <span
                                className={`ctl-m-scope ${isSuspectScope ? 'ctl-is-suspect' : ''}`}
                                title={ev.scope}
                              >
                                {ev.scope}
                              </span>
                              <span
                                className={`ctl-m-sla ${
                                  ev.slaTone === 'warn' ? 'ctl-tone-warn' : 'ctl-tone-ok'
                                }`}
                                title={ev.sla}
                              >
                                {formatSlaCompact(ev)}
                              </span>
                            </div>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* PANEL DETAIL BAWAH: MODE RINGKAS (DEFAULT) & MODE DIPERLUAS */}
                {selectedEvent && !isDetailExpanded && (
                  <div className="ctl-detail-drawer">
                    <div className="ctl-drawer-compact-left">
                      <div className="ctl-drawer-compact-top">
                        <span className="ctl-drawer-compact-badge">
                          #{String(selectedEvent.globalIndex).padStart(2, '0')} &bull;{' '}
                          {selectedEvent.code} &bull; {selectedEvent.stageTag}
                        </span>
                        <span className="ctl-drawer-compact-title" title={selectedEvent.title}>
                          {selectedEvent.title}
                        </span>
                      </div>
                      <div className="ctl-drawer-compact-sub">
                        <span className="ctl-drawer-compact-docno">{selectedEvent.doc_number}</span>
                        <span>&bull;</span>
                        <span className="ctl-drawer-compact-note" title={selectedEvent.slaDetail}>
                          {selectedEvent.slaDetail}
                        </span>
                      </div>
                    </div>

                    <div className="ctl-drawer-compact-chips">
                      <span className="ctl-info-pill ctl-pill-mono">
                        {selectedEvent.dateShortDisplay}
                        {selectedEvent.timeLabel ? ` • ${selectedEvent.timeLabel}` : ''}
                      </span>
                      <span className="ctl-info-pill ctl-pill-mono">
                        {selectedEvent.dayFromLp >= 0
                          ? `H+${selectedEvent.dayFromLp}`
                          : `H${selectedEvent.dayFromLp}`}
                      </span>
                      <span className="ctl-info-pill ctl-pill-clamp" title={selectedEvent.scope}>
                        {selectedEvent.scope}
                      </span>
                      <span className="ctl-info-pill ctl-pill-clamp" title={selectedEvent.officer}>
                        {selectedEvent.officer}
                      </span>
                      <span
                        className={`ctl-info-pill ctl-pill-mono ${
                          selectedEvent.slaTone === 'warn' ? 'ctl-tone-warn' : 'ctl-tone-ok'
                        }`}
                        title={
                          selectedEvent.deadline !== '-'
                            ? `${selectedEvent.sla} — ${selectedEvent.deadline}`
                            : selectedEvent.sla
                        }
                      >
                        {selectedEvent.sla}
                      </span>
                      {selectedEvent.fileUrl && (
                        <a
                          href={selectedEvent.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ctl-btn-archive-sm"
                        >
                          <ExternalLink size={11} />
                          <span>Buka Arsip</span>
                        </a>
                      )}
                      <button
                        type="button"
                        className="ctl-drawer-toggle-btn"
                        onClick={() => setIsDetailExpanded(true)}
                      >
                        <span>Detail</span>
                        <ChevronUp size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {selectedEvent && isDetailExpanded && (
                  <div className="ctl-detail-drawer-expanded">
                    <div className="ctl-det-left">
                      <div className="ctl-det-kicker-row">
                        <div className="ctl-det-kicker">
                          TAHAPAN #{String(selectedEvent.globalIndex).padStart(2, '0')} &bull;{' '}
                          {selectedEvent.stageTag} &bull; KODE {selectedEvent.code}
                        </div>
                        <button
                          type="button"
                          className="ctl-drawer-toggle-btn"
                          onClick={() => setIsDetailExpanded(false)}
                        >
                          <span>Ringkas</span>
                          <ChevronDown size={12} />
                        </button>
                      </div>
                      <h3 className="ctl-det-title">{selectedEvent.title}</h3>
                      <div className="ctl-det-docno">{selectedEvent.doc_number}</div>
                      <div className="ctl-det-note">{selectedEvent.slaDetail}</div>
                    </div>

                    <div className="ctl-det-right">
                      <div className="ctl-det-cell">
                        <span className="ctl-det-cell-lbl">TANGGAL &amp; WAKTU</span>
                        <span className="ctl-det-cell-val">
                          {selectedEvent.dateDisplay}
                          {selectedEvent.timeLabel ? ` (${selectedEvent.timeLabel})` : ''}
                        </span>
                      </div>

                      <div className="ctl-det-cell">
                        <span className="ctl-det-cell-lbl">JARAK SEJAK LP</span>
                        <span className="ctl-det-cell-val">
                          {selectedEvent.dayFromLp >= 0
                            ? `Hari ke-${selectedEvent.dayFromLp} (H+${selectedEvent.dayFromLp})`
                            : `H${selectedEvent.dayFromLp}`}
                        </span>
                      </div>

                      <div className="ctl-det-cell">
                        <span className="ctl-det-cell-lbl">SUBJEK / LINGKUP</span>
                        <span className="ctl-det-cell-val">{selectedEvent.scope}</span>
                      </div>

                      <div className="ctl-det-cell">
                        <span className="ctl-det-cell-lbl">PENYIDIK PELAKSANA</span>
                        <span className="ctl-det-cell-val">{selectedEvent.officer}</span>
                      </div>

                      <div className="ctl-det-cell ctl-det-full">
                        <div style={{ minWidth: 0 }}>
                          <span className="ctl-det-cell-lbl">
                            BATAS WAKTU HUKUM / EVALUASI SLA
                          </span>
                          <div
                            className={`ctl-det-cell-val ${
                              selectedEvent.slaTone === 'warn' ? 'ctl-tone-warn' : 'ctl-tone-ok'
                            }`}
                          >
                            {selectedEvent.sla}
                            {selectedEvent.deadline && selectedEvent.deadline !== '-'
                              ? ` — ${selectedEvent.deadline}`
                              : ''}
                          </div>
                        </div>

                        {selectedEvent.fileUrl && (
                          <a
                            href={selectedEvent.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ctl-btn-archive"
                          >
                            <ExternalLink size={13} />
                            <span>Buka Arsip .docx</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <CaseTimelinePdfPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        caseObj={caseObj}
        timelineData={timelineData}
        visibleEvents={visibleEvents}
        focusLabel={activeFocusLabel}
      />
    </>
  );
}
