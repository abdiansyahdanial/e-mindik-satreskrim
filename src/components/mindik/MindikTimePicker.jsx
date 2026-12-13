import React, { useState, useEffect, useRef, useLayoutEffect, useCallback, useId } from 'react';
import ReactDOM from 'react-dom';
import { Clock } from 'lucide-react';
import './MindikDateTime.css';

const QUICK_TIME_CHIPS = ['08:00', '10:00', '14:00', '16:00', '20:00', '23:00'];
const TIMEZONE_OPTIONS = ['WITA', 'WIB', 'WIT'];

function parseTimeString(rawVal, defaultHour = 9, defaultMin = 0) {
  if (!rawVal) {
    return { hour: defaultHour, minute: defaultMin, hadDot: false };
  }
  const str = String(rawVal).replace(/\s*(WITA|WIB|WIT)\s*$/i, '').trim();
  const match = str.match(/^(\d{1,2})([:.])(\d{2})/);
  if (!match) {
    return { hour: defaultHour, minute: defaultMin, hadDot: str.includes('.') };
  }
  const h = Math.max(0, Math.min(23, parseInt(match[1], 10)));
  const m = Math.max(0, Math.min(59, parseInt(match[3], 10)));
  return { hour: h, minute: m, hadDot: match[2] === '.' };
}

function formatTimeParts(hour, minute, separator = ':') {
  return `${String(hour).padStart(2, '0')}${separator}${String(minute).padStart(2, '0')}`;
}

function computeClockPopoverCoords(anchorEl, popWidth, popHeightEstimate) {
  if (!anchorEl || typeof window === 'undefined') {
    return { top: 80, left: 24 };
  }
  const rect = anchorEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 12;

  let top = rect.bottom + 6;
  if (top + popHeightEstimate > vh - pad && rect.top - popHeightEstimate - 6 >= pad) {
    top = rect.top - popHeightEstimate - 6;
  } else {
    top = Math.min(Math.max(pad, top), Math.max(pad, vh - popHeightEstimate - pad));
  }

  let left = rect.left;
  if (left + popWidth > vw - pad) {
    left = Math.max(pad, vw - popWidth - pad);
  }
  left = Math.max(pad, left);
  return { top, left };
}

/**
 * Pemilih Jam Taktis 24-Jam dengan Dial Radial SVG Interaktif (menggantikan <input type="time">).
 */
export function MindikTimePicker({
  value = '09:00',
  onChange,
  outputFormat = 'colon',
  timezone = 'WITA',
  onTimezoneChange,
  showTimezone = false,
  label = '',
  disabled = false,
  className = ''
}) {
  const glowFilterId = useId();
  const parsedProp = parseTimeString(value);
  const sep = outputFormat === 'dot'
    ? '.'
    : outputFormat === 'colon'
      ? ':'
      : (parsedProp.hadDot ? '.' : ':');

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 100, left: 24 });
  const [mode, setMode] = useState('hour'); // 'hour' | 'minute'
  const [draftHour, setDraftHour] = useState(parsedProp.hour);
  const [draftMinute, setDraftMinute] = useState(parsedProp.minute);
  const [draftTz, setDraftTz] = useState(timezone || 'WITA');
  const [isDragging, setIsDragging] = useState(false);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const svgRef = useRef(null);

  const openClock = () => {
    if (disabled) return;
    const p = parseTimeString(value);
    setDraftHour(p.hour);
    setDraftMinute(p.minute);
    setDraftTz(timezone || 'WITA');
    setMode('hour');
    setCoords(computeClockPopoverCoords(triggerRef.current, 336, 480));
    setIsOpen(true);
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    const reposition = () => {
      const popH = popoverRef.current?.offsetHeight || 480;
      const popW = popoverRef.current?.offsetWidth || 336;
      setCoords(computeClockPopoverCoords(triggerRef.current, popW, popH));
    };
    reposition();
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        setIsOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || popoverRef.current?.contains(e.target)) {
        return;
      }
      setIsOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onPointerDown, true);
    };
  }, [isOpen]);

  const updateFromPointer = useCallback((clientX, clientY) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy) * (268 / rect.width);

    // Sudut 0 deg = jam 12 (atas), searah jarum jam
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (mode === 'hour') {
      const slot = Math.round(deg / 30) % 12; // 0..11
      const isInner = dist < 86;
      if (isInner) {
        setDraftHour(slot === 0 ? 0 : slot + 12);
      } else {
        setDraftHour(slot === 0 ? 12 : slot);
      }
    } else {
      const m = Math.round(deg / 6) % 60;
      setDraftMinute(m);
    }
  }, [mode]);

  const handleSvgPointerDown = (e) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan jika browser/lingkungan uji tidak mendukung setPointerCapture
    }
    setIsDragging(true);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleSvgPointerMove = (e) => {
    if (!isDragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleSvgPointerUp = (e) => {
    if (!isDragging) return;
    updateFromPointer(e.clientX, e.clientY);
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Abaikan
    }
    if (mode === 'hour') {
      setMode('minute');
    }
  };

  const stepHour = (delta) => {
    setDraftHour((h) => (h + delta + 24) % 24);
  };

  const stepMinute = (delta) => {
    setDraftMinute((m) => (m + delta + 60) % 60);
  };

  const handleApplyTime = () => {
    const out = formatTimeParts(draftHour, draftMinute, sep);
    if (showTimezone && onTimezoneChange && draftTz !== timezone) {
      onTimezoneChange(draftTz);
    }
    if (onChange) onChange(out);
    setIsOpen(false);
  };

  // Geometri dial 268x268 (center = 134, 134)
  const CENTER = 134;
  const OUTER_R = 104;
  const INNER_R = 68;

  const isInnerHour = draftHour === 0 || draftHour >= 13;
  const activeHandR = mode === 'hour' ? (isInnerHour ? INNER_R : OUTER_R) : OUTER_R;
  const activeAngleDeg = mode === 'hour'
    ? (draftHour % 12) * 30
    : draftMinute * 6;
  const activeRad = ((activeAngleDeg - 90) * Math.PI) / 180;
  const handX = CENTER + activeHandR * Math.cos(activeRad);
  const handY = CENTER + activeHandR * Math.sin(activeRad);

  const outerHours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const innerHours = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const minuteLabels = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const hasExplicitValue = Boolean(value && String(value).trim());
  const triggerDisplay = hasExplicitValue ? formatTimeParts(parsedProp.hour, parsedProp.minute, sep) : 'Pilih jam...';
  const draftDisplayColon = formatTimeParts(draftHour, draftMinute, ':');

  return (
    <div className={`mdtp-scope mdtp-field ${className}`}>
      {label && <span className="mdtp-field-label">{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openClock())}
        className={`mdtp-trigger ${isOpen ? 'is-open' : ''}`}
        title={hasExplicitValue ? `Waktu: ${triggerDisplay} ${timezone || 'WITA'}` : 'Pilih jam pelaksanaan'}
      >
        <span className="mdtp-trigger-main">
          <span className="mdtp-trigger-icon">
            <Clock size={13} />
          </span>
          <span className={`mdtp-trigger-text ${hasExplicitValue ? 'is-mono' : 'is-placeholder'}`}>
            {triggerDisplay}
          </span>
        </span>
        <span className="mdtp-tz-tag">{timezone || 'WITA'}</span>
      </button>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div className="mdtp-backdrop" onClick={() => setIsOpen(false)} />
          <div
            ref={popoverRef}
            className="mdtp-popover is-time"
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Digital */}
            <div className="mdtp-head">
              <div className="mdtp-head-top">
                <span className="mdtp-head-eyebrow">
                  {mode === 'hour' ? 'PILIH JAM (24H)' : 'PILIH MENIT (00–59)'}
                </span>
                {showTimezone ? (
                  <div className="mdtp-tz-pills">
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <button
                        key={tz}
                        type="button"
                        className={`mdtp-tz-btn ${draftTz === tz ? 'is-active' : ''}`}
                        onClick={() => setDraftTz(tz)}
                      >
                        {tz}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="mdtp-tz-tag">{timezone || 'WITA'}</span>
                )}
              </div>

              <div className="mdtp-time-display">
                <div className="mdtp-time-digits">
                  <button
                    type="button"
                    className={`mdtp-time-seg ${mode === 'hour' ? 'is-active' : ''}`}
                    onClick={() => setMode('hour')}
                    title="Pilih Jam"
                  >
                    {String(draftHour).padStart(2, '0')}
                  </button>
                  <span className="mdtp-time-colon">:</span>
                  <button
                    type="button"
                    className={`mdtp-time-seg ${mode === 'minute' ? 'is-active' : ''}`}
                    onClick={() => setMode('minute')}
                    title="Pilih Menit"
                  >
                    {String(draftMinute).padStart(2, '0')}
                  </button>
                </div>
                <span style={{ fontSize: '10.5px', color: '#94a3b8', textAlign: 'right', lineHeight: 1.35 }}>
                  Klik / geser dial<br />24-jam presisi
                </span>
              </div>
            </div>

            {/* Body Dial SVG + Stepper + Chips */}
            <div className="mdtp-body">
              <div className="mdtp-clock-wrap">
                <svg
                  ref={svgRef}
                  viewBox="0 0 268 268"
                  className="mdtp-clock-svg"
                  onPointerDown={handleSvgPointerDown}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                >
                  <defs>
                    <filter id={glowFilterId} x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#ff2a2a" floodOpacity="0.85" />
                    </filter>
                  </defs>

                  {/* Outer Bezel */}
                  <circle cx={CENTER} cy={CENTER} r="130" fill="#0b0e14" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
                  <circle cx={CENTER} cy={CENTER} r="126" fill="none" stroke="rgba(255,42,42,0.14)" strokeWidth="1" />

                  {/* Inner 24h Ring Dashed Guide */}
                  {mode === 'hour' && (
                    <circle
                      cx={CENTER}
                      cy={CENTER}
                      r={INNER_R}
                      fill="none"
                      stroke="rgba(148,163,184,0.18)"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                    />
                  )}

                  {/* 60 Subtle Ticks */}
                  {Array.from({ length: 60 }, (_, i) => {
                    const a = ((i * 6 - 90) * Math.PI) / 180;
                    const isMajor = i % 5 === 0;
                    const r1 = isMajor ? 119 : 122;
                    const r2 = 125;
                    return (
                      <line
                        key={i}
                        x1={CENTER + r1 * Math.cos(a)}
                        y1={CENTER + r1 * Math.sin(a)}
                        x2={CENTER + r2 * Math.cos(a)}
                        y2={CENTER + r2 * Math.sin(a)}
                        stroke={isMajor ? 'rgba(253, 164, 175, 0.5)' : 'rgba(148, 163, 184, 0.2)'}
                        strokeWidth={isMajor ? 1.5 : 1}
                      />
                    );
                  })}

                  {/* Glowing Clock Hand */}
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={handX}
                    y2={handY}
                    stroke="#ff2a2a"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    filter={`url(#${glowFilterId})`}
                  />
                  <circle cx={handX} cy={handY} r="15" fill="rgba(255,42,42,0.28)" stroke="#ff3b3b" strokeWidth="1.5" filter={`url(#${glowFilterId})`} />
                  <circle cx={CENTER} cy={CENTER} r="4.5" fill="#ff2a2a" />

                  {/* Dial Numbers */}
                  {mode === 'hour' ? (
                    <>
                      {outerHours.map((hVal, idx) => {
                        const a = ((idx * 30 - 90) * Math.PI) / 180;
                        const x = CENTER + OUTER_R * Math.cos(a);
                        const y = CENTER + OUTER_R * Math.sin(a);
                        const active = draftHour === hVal;
                        return (
                          <text
                            key={`oh-${hVal}`}
                            x={x}
                            y={y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={active ? '#ffffff' : '#e2e8f0'}
                            fontSize="12"
                            fontWeight={active ? '800' : '600'}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {String(hVal).padStart(2, '0')}
                          </text>
                        );
                      })}
                      {innerHours.map((hVal, idx) => {
                        const a = ((idx * 30 - 90) * Math.PI) / 180;
                        const x = CENTER + INNER_R * Math.cos(a);
                        const y = CENTER + INNER_R * Math.sin(a);
                        const active = draftHour === hVal;
                        return (
                          <text
                            key={`ih-${hVal}`}
                            x={x}
                            y={y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={active ? '#ffffff' : '#94a3b8'}
                            fontSize="10.5"
                            fontWeight={active ? '800' : '600'}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {String(hVal).padStart(2, '0')}
                          </text>
                        );
                      })}
                    </>
                  ) : (
                    minuteLabels.map((mVal, idx) => {
                      const a = ((idx * 30 - 90) * Math.PI) / 180;
                      const x = CENTER + OUTER_R * Math.cos(a);
                      const y = CENTER + OUTER_R * Math.sin(a);
                      const active = draftMinute === mVal;
                      return (
                        <text
                          key={`min-${mVal}`}
                          x={x}
                          y={y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={active ? '#ffffff' : '#e2e8f0'}
                          fontSize="12"
                          fontWeight={active ? '800' : '600'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {String(mVal).padStart(2, '0')}
                        </text>
                      );
                    })
                  )}
                </svg>

                {/* Tombol Stepper Presisi */}
                <div className="mdtp-stepper-row">
                  <button type="button" className="mdtp-step-btn" onClick={() => stepHour(-1)}>−1 Jam</button>
                  <button type="button" className="mdtp-step-btn" onClick={() => stepMinute(-5)}>−5 Mnt</button>
                  <button type="button" className="mdtp-step-btn" onClick={() => stepMinute(-1)}>−1</button>
                  <button type="button" className="mdtp-step-btn" onClick={() => stepMinute(1)}>+1</button>
                  <button type="button" className="mdtp-step-btn" onClick={() => stepMinute(5)}>+5 Mnt</button>
                  <button type="button" className="mdtp-step-btn" onClick={() => stepHour(1)}>+1 Jam</button>
                </div>

                {/* Chip Waktu Cepat */}
                <div className="mdtp-preset-chips">
                  <button
                    type="button"
                    className="mdtp-chip-btn"
                    onClick={() => {
                      const now = new Date();
                      setDraftHour(now.getHours());
                      setDraftMinute(now.getMinutes());
                    }}
                  >
                    Sekarang
                  </button>
                  {QUICK_TIME_CHIPS.map((qt) => (
                    <button
                      key={qt}
                      type="button"
                      className={`mdtp-chip-btn ${draftDisplayColon === qt ? 'is-active' : ''}`}
                      onClick={() => {
                        const p = parseTimeString(qt);
                        setDraftHour(p.hour);
                        setDraftMinute(p.minute);
                      }}
                    >
                      {qt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mdtp-foot">
              <span className="mdtp-foot-summary" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatTimeParts(draftHour, draftMinute, sep)} {showTimezone ? draftTz : (timezone || 'WITA')}
              </span>
              <div className="mdtp-foot-actions">
                <button type="button" className="mdtp-btn-ghost" onClick={() => setIsOpen(false)}>
                  Batal
                </button>
                <button type="button" className="mdtp-btn-primary" onClick={handleApplyTime}>
                  Terapkan Jam
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

export default MindikTimePicker;
