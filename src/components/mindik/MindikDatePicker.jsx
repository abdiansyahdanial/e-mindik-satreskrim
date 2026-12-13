import React, { useState, useEffect, useRef, useLayoutEffect, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import './MindikDateTime.css';

const BULAN_INDO = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const BULAN_SINGKAT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const HARI_PENUH = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_GRID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const RANGE_PRESET_META = {
  tangkap: {
    offsetDays: 1,
    badge: '1 × 24 JAM',
    note: 'Penangkapan 1 × 24 jam (KUHAP): tanggal berakhir otomatis H+1 dari tanggal mulai.'
  },
  tahan20: {
    offsetDays: 19,
    badge: '20 HARI',
    note: 'Penahanan Penyidik 20 hari inklusif (tanggal mulai dihitung sebagai hari ke-1).'
  },
  pu40: {
    offsetDays: 39,
    badge: '40 HARI',
    note: 'Perpanjangan Penuntut Umum 40 hari inklusif (otomatis lintas bulan/tahun).'
  },
  pn30: {
    offsetDays: 29,
    badge: '30 HARI',
    note: 'Perpanjangan Ketua Pengadilan Negeri 30 hari inklusif.'
  },
  custom: {
    offsetDays: null,
    badge: 'RENTANG BEBAS',
    note: 'Pilih tanggal mulai (klik pertama) lalu tanggal berakhir (klik kedua).'
  }
};

function parseIsoParts(val) {
  if (!val) return null;
  const s = String(val).trim();
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { year: y, month: m - 1, day: d };
    }
  }
  const indoMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (indoMatch) {
    const d = Number(indoMatch[1]);
    const monStr = indoMatch[2].toLowerCase();
    const y = Number(indoMatch[3]);
    const mIdx = BULAN_INDO.findIndex((b) => b.toLowerCase() === monStr);
    if (mIdx >= 0 && d >= 1 && d <= 31) {
      return { year: y, month: mIdx, day: d };
    }
  }
  return null;
}

function toIsoSafe(val) {
  const p = parseIsoParts(val);
  if (!p) return '';
  return `${String(p.year).padStart(4, '0')}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function makeLocalNoonDate(year, month, day) {
  return new Date(year, month, day, 12, 0, 0);
}

function dateToIso(dt) {
  const y = String(dt.getFullYear()).padStart(4, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoSafe(isoStr, deltaDays) {
  const p = parseIsoParts(isoStr);
  if (!p) return '';
  const dt = makeLocalNoonDate(p.year, p.month, p.day + Number(deltaDays || 0));
  return dateToIso(dt);
}

export function countInclusiveDaysIso(startIso, endIso) {
  const ps = parseIsoParts(startIso);
  const pe = parseIsoParts(endIso);
  if (!ps || !pe) return 0;
  const ds = makeLocalNoonDate(ps.year, ps.month, ps.day);
  const de = makeLocalNoonDate(pe.year, pe.month, pe.day);
  const diff = Math.round((de.getTime() - ds.getTime()) / 86400000);
  return diff >= 0 ? diff + 1 : 0;
}

function formatShortIndoDate(isoStr) {
  const p = parseIsoParts(isoStr);
  if (!p) return '';
  return `${p.day} ${BULAN_SINGKAT[p.month]} ${p.year}`;
}

function formatFullIndoDate(isoStr) {
  const p = parseIsoParts(isoStr);
  if (!p) return '';
  const dt = makeLocalNoonDate(p.year, p.month, p.day);
  return `${HARI_PENUH[dt.getDay()]}, ${p.day} ${BULAN_INDO[p.month]} ${p.year}`;
}

function getTodayIso() {
  const now = new Date();
  return dateToIso(makeLocalNoonDate(now.getFullYear(), now.getMonth(), now.getDate()));
}

function buildCalendarCells(viewYear, viewMonth) {
  const firstOfMonth = makeLocalNoonDate(viewYear, viewMonth, 1);
  const startOffset = firstOfMonth.getDay(); // 0 = Minggu
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = makeLocalNoonDate(viewYear, viewMonth, 1 - startOffset + i);
    const iso = dateToIso(dt);
    cells.push({
      iso,
      dayNum: dt.getDate(),
      dayOfWeek: dt.getDay(),
      isCurrentMonth: dt.getMonth() === viewMonth && dt.getFullYear() === viewYear
    });
  }
  return cells;
}

function computePopoverCoords(anchorEl, popWidth, popHeightEstimate) {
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

function CalendarNavHeader({
  eyebrow,
  viewYear,
  viewMonth,
  onChangeMonthYear,
  onJumpToday,
  extraContent = null
}) {
  const yearOptions = useMemo(() => {
    const arr = [];
    for (let y = 2020; y <= 2035; y++) arr.push(y);
    return arr;
  }, []);

  const stepMonth = (delta) => {
    const dt = makeLocalNoonDate(viewYear, viewMonth + delta, 1);
    onChangeMonthYear(dt.getFullYear(), dt.getMonth());
  };

  return (
    <div className="mdtp-head">
      <div className="mdtp-head-top">
        <span className="mdtp-head-eyebrow">{eyebrow}</span>
        <button type="button" className="mdtp-today-btn" onClick={onJumpToday}>
          Hari Ini
        </button>
      </div>
      <div className="mdtp-head-nav">
        <button
          type="button"
          className="mdtp-nav-btn"
          aria-label="Bulan sebelumnya"
          onClick={() => stepMonth(-1)}
        >
          <ChevronLeft size={14} />
        </button>
        <div className="mdtp-select-group">
          <select
            aria-label="Pilih bulan"
            className="mdtp-select is-month"
            value={viewMonth}
            onChange={(e) => onChangeMonthYear(viewYear, Number(e.target.value))}
          >
            {BULAN_INDO.map((name, idx) => (
              <option key={name} value={idx}>{name}</option>
            ))}
          </select>
          <select
            aria-label="Pilih tahun"
            className="mdtp-select is-year"
            value={viewYear}
            onChange={(e) => onChangeMonthYear(Number(e.target.value), viewMonth)}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="mdtp-nav-btn"
          aria-label="Bulan berikutnya"
          onClick={() => stepMonth(1)}
        >
          <ChevronRight size={14} />
        </button>
      </div>
      {extraContent}
    </div>
  );
}

/**
 * Pemilih Tanggal Tunggal Dark Luxury Crimson (menggantikan <input type="date"> bawaan browser).
 * Selalu mengembalikan nilai string format ISO 'YYYY-MM-DD' atau ''.
 */
export function MindikDatePicker({
  value = '',
  onChange,
  label = '',
  placeholder = 'Pilih tanggal...',
  disabled = false,
  minDate = '',
  maxDate = '',
  className = '',
  compact = false,
  invalid = false,
  allowClear = true
}) {
  const selectedIso = toIsoSafe(value);
  const minIso = toIsoSafe(minDate);
  const maxIso = toIsoSafe(maxDate);
  const todayIso = getTodayIso();

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 100, left: 24 });
  const [glowIso, setGlowIso] = useState('');

  const initParts = parseIsoParts(selectedIso) || parseIsoParts(todayIso);
  const [viewYear, setViewYear] = useState(initParts.year);
  const [viewMonth, setViewMonth] = useState(initParts.month);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const openPicker = () => {
    if (disabled) return;
    const p = parseIsoParts(selectedIso) || parseIsoParts(getTodayIso());
    setViewYear(p.year);
    setViewMonth(p.month);
    setCoords(computePopoverCoords(triggerRef.current, 332, 392));
    setIsOpen(true);
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    const reposition = () => {
      const popH = popoverRef.current?.offsetHeight || 392;
      const popW = popoverRef.current?.offsetWidth || 332;
      setCoords(computePopoverCoords(triggerRef.current, popW, popH));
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

  const cells = useMemo(() => buildCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const handleSelectIso = useCallback((iso) => {
    setGlowIso(iso);
    if (onChange) onChange(iso);
    setTimeout(() => {
      setIsOpen(false);
      setGlowIso('');
    }, 140);
  }, [onChange]);

  const handleJumpToday = () => {
    const p = parseIsoParts(todayIso);
    setViewYear(p.year);
    setViewMonth(p.month);
    const blockedByMin = minIso && todayIso < minIso;
    const blockedByMax = maxIso && todayIso > maxIso;
    if (!blockedByMin && !blockedByMax && onChange) {
      setGlowIso(todayIso);
      onChange(todayIso);
    }
  };

  const displayText = selectedIso
    ? (compact ? formatShortIndoDate(selectedIso) : formatFullIndoDate(selectedIso))
    : placeholder;

  return (
    <div className={`mdtp-scope mdtp-field ${className}`}>
      {label && <span className="mdtp-field-label">{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openPicker())}
        className={`mdtp-trigger ${isOpen ? 'is-open' : ''} ${invalid ? 'is-invalid' : ''}`}
        title={selectedIso ? formatFullIndoDate(selectedIso) : placeholder}
      >
        <span className="mdtp-trigger-main">
          <span className="mdtp-trigger-icon">
            <Calendar size={13} />
          </span>
          <span className={`mdtp-trigger-text ${selectedIso ? '' : 'is-placeholder'}`}>
            {displayText}
          </span>
        </span>
      </button>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div className="mdtp-backdrop" onClick={() => setIsOpen(false)} />
          <div
            ref={popoverRef}
            className="mdtp-popover"
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <CalendarNavHeader
              eyebrow="KALENDER MINDIK POLRI"
              viewYear={viewYear}
              viewMonth={viewMonth}
              onChangeMonthYear={(y, m) => {
                setViewYear(y);
                setViewMonth(m);
              }}
              onJumpToday={handleJumpToday}
            />

            <div className="mdtp-body">
              <div className="mdtp-weekdays">
                {HARI_GRID.map((dName, i) => (
                  <div key={dName} className={`mdtp-weekday ${i === 0 ? 'is-sun' : ''}`}>
                    {dName}
                  </div>
                ))}
              </div>
              <div className="mdtp-days-grid">
                {cells.map((cell) => {
                  const isSelected = Boolean(selectedIso && cell.iso === selectedIso);
                  const isToday = cell.iso === todayIso;
                  const isDisabled = Boolean((minIso && cell.iso < minIso) || (maxIso && cell.iso > maxIso));
                  return (
                    <div key={cell.iso} className="mdtp-day-cell">
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleSelectIso(cell.iso)}
                        className={[
                          'mdtp-day-btn',
                          cell.dayOfWeek === 0 ? 'is-sun' : '',
                          !cell.isCurrentMonth ? 'is-outside' : '',
                          isToday ? 'is-today' : '',
                          isSelected ? 'is-selected' : '',
                          glowIso === cell.iso ? 'is-glow' : ''
                        ].filter(Boolean).join(' ')}
                      >
                        {cell.dayNum}
                        {isToday && <span className="mdtp-day-dot" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mdtp-foot">
              <span className="mdtp-foot-summary" title={selectedIso ? formatFullIndoDate(selectedIso) : 'Belum dipilih'}>
                {selectedIso ? formatFullIndoDate(selectedIso) : 'Belum ada tanggal'}
              </span>
              <div className="mdtp-foot-actions">
                {allowClear && selectedIso && (
                  <button
                    type="button"
                    className="mdtp-btn-ghost"
                    onClick={() => {
                      if (onChange) onChange('');
                      setIsOpen(false);
                    }}
                  >
                    Kosongkan
                  </button>
                )}
                <button
                  type="button"
                  className="mdtp-btn-ghost"
                  onClick={() => setIsOpen(false)}
                >
                  Tutup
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

/**
 * Pemilih Rentang Tanggal Otomatis KUHAP & Rentang Bebas (Dual-Box Check-in / Check-out).
 */
export function MindikDateRangePicker({
  startValue = '',
  endValue = '',
  onRangeChange,
  preset = 'custom',
  startLabel = 'Mulai',
  endLabel = 'Berakhir',
  disabled = false,
  className = ''
}) {
  const startIsoProp = toIsoSafe(startValue);
  const endIsoProp = toIsoSafe(endValue);
  const todayIso = getTodayIso();
  const presetMeta = RANGE_PRESET_META[preset] || RANGE_PRESET_META.custom;

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 100, left: 24 });
  const [draftStart, setDraftStart] = useState(startIsoProp);
  const [draftEnd, setDraftEnd] = useState(endIsoProp);
  const [glowIso, setGlowIso] = useState('');

  const initParts = parseIsoParts(startIsoProp) || parseIsoParts(todayIso);
  const [viewYear, setViewYear] = useState(initParts.year);
  const [viewMonth, setViewMonth] = useState(initParts.month);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const openRangePicker = () => {
    if (disabled) return;
    const sIso = startIsoProp;
    let eIso = endIsoProp;
    if (sIso && !eIso && presetMeta.offsetDays !== null) {
      eIso = addDaysIsoSafe(sIso, presetMeta.offsetDays);
    }
    setDraftStart(sIso);
    setDraftEnd(eIso);
    const p = parseIsoParts(sIso) || parseIsoParts(getTodayIso());
    setViewYear(p.year);
    setViewMonth(p.month);
    setCoords(computePopoverCoords(triggerRef.current, 356, 480));
    setIsOpen(true);
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    const reposition = () => {
      const popH = popoverRef.current?.offsetHeight || 480;
      const popW = popoverRef.current?.offsetWidth || 356;
      setCoords(computePopoverCoords(triggerRef.current, popW, popH));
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

  const cells = useMemo(() => buildCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const handleCellClick = (iso) => {
    setGlowIso(iso);
    setTimeout(() => setGlowIso(''), 400);

    if (presetMeta.offsetDays !== null) {
      const nextEnd = addDaysIsoSafe(iso, presetMeta.offsetDays);
      setDraftStart(iso);
      setDraftEnd(nextEnd);
      return;
    }

    // Mode Custom: 2-klik (Mulai -> Berakhir)
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(iso);
      setDraftEnd('');
    } else if (iso < draftStart) {
      setDraftStart(iso);
      setDraftEnd('');
    } else {
      setDraftEnd(iso);
    }
  };

  const jumpToIso = (iso) => {
    const p = parseIsoParts(iso);
    if (!p) return;
    setViewYear(p.year);
    setViewMonth(p.month);
  };

  const handleJumpToday = () => {
    jumpToIso(todayIso);
  };

  const handleApplyRange = () => {
    const finalStart = draftStart || '';
    let finalEnd = draftEnd || '';
    if (finalStart && !finalEnd && presetMeta.offsetDays !== null) {
      finalEnd = addDaysIsoSafe(finalStart, presetMeta.offsetDays);
    } else if (finalStart && !finalEnd) {
      finalEnd = finalStart;
    }
    if (onRangeChange) {
      onRangeChange(finalStart, finalEnd);
    }
    setIsOpen(false);
  };

  const triggerDaysCount = countInclusiveDaysIso(startIsoProp, endIsoProp);
  const triggerBadgeText = preset === 'custom'
    ? (triggerDaysCount > 0 ? `${triggerDaysCount} HARI` : presetMeta.badge)
    : presetMeta.badge;

  const draftDaysCount = countInclusiveDaysIso(draftStart, draftEnd);
  const draftBadgeText = preset === 'custom'
    ? (draftDaysCount > 0 ? `${draftDaysCount} HARI` : 'PILIH RENTANG')
    : presetMeta.badge;

  return (
    <div className={`mdtp-scope mdtp-field ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openRangePicker())}
        className={`mdtp-range-trigger ${isOpen ? 'is-open' : ''}`}
      >
        <div className="mdtp-range-box">
          <span className="mdtp-range-box-kicker">{startLabel}</span>
          <span className={`mdtp-range-box-val ${startIsoProp ? '' : 'is-empty'}`}>
            {startIsoProp ? formatShortIndoDate(startIsoProp) : 'Pilih mulai...'}
          </span>
        </div>

        <div className="mdtp-range-mid">
          <span className="mdtp-duration-badge">{triggerBadgeText}</span>
          <ArrowRight size={13} color="#fda4af" />
        </div>

        <div className="mdtp-range-box is-end">
          <span className="mdtp-range-box-kicker">{endLabel}</span>
          <span className={`mdtp-range-box-val ${endIsoProp ? '' : 'is-empty'}`}>
            {endIsoProp ? formatShortIndoDate(endIsoProp) : 'Pilih akhir...'}
          </span>
        </div>
      </button>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div className="mdtp-backdrop" onClick={() => setIsOpen(false)} />
          <div
            ref={popoverRef}
            className="mdtp-popover is-range"
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <CalendarNavHeader
              eyebrow={`RENTANG KUHAP • ${draftBadgeText}`}
              viewYear={viewYear}
              viewMonth={viewMonth}
              onChangeMonthYear={(y, m) => {
                setViewYear(y);
                setViewMonth(m);
              }}
              onJumpToday={handleJumpToday}
              extraContent={(
                <div className="mdtp-range-pill-bar">
                  <div className="mdtp-range-pill-dates">
                    <span>{draftStart ? formatShortIndoDate(draftStart) : '—'}</span>
                    <ArrowRight size={11} color="#ff3b3b" />
                    <span>{draftEnd ? formatShortIndoDate(draftEnd) : '—'}</span>
                  </div>
                  <span className="mdtp-duration-badge">{draftBadgeText}</span>
                </div>
              )}
            />

            <div className="mdtp-body">
              <div className="mdtp-weekdays">
                {HARI_GRID.map((dName, i) => (
                  <div key={dName} className={`mdtp-weekday ${i === 0 ? 'is-sun' : ''}`}>
                    {dName}
                  </div>
                ))}
              </div>

              <div className="mdtp-days-grid">
                {cells.map((cell) => {
                  const isStart = Boolean(draftStart && cell.iso === draftStart);
                  const isEnd = Boolean(draftEnd && cell.iso === draftEnd);
                  const isBetween = Boolean(draftStart && draftEnd && cell.iso > draftStart && cell.iso < draftEnd);
                  const isSelected = isStart || isEnd;
                  const isToday = cell.iso === todayIso;

                  return (
                    <div
                      key={cell.iso}
                      className={[
                        'mdtp-day-cell',
                        isStart ? 'range-start' : '',
                        isEnd ? 'range-end' : '',
                        isBetween ? 'in-range' : ''
                      ].filter(Boolean).join(' ')}
                    >
                      <button
                        type="button"
                        onClick={() => handleCellClick(cell.iso)}
                        className={[
                          'mdtp-day-btn',
                          cell.dayOfWeek === 0 ? 'is-sun' : '',
                          !cell.isCurrentMonth ? 'is-outside' : '',
                          isToday ? 'is-today' : '',
                          isSelected ? 'is-selected' : '',
                          glowIso === cell.iso ? 'is-glow' : ''
                        ].filter(Boolean).join(' ')}
                      >
                        {cell.dayNum}
                        {isToday && <span className="mdtp-day-dot" />}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Kotak Lompat ke Bulan Mulai / Berakhir */}
              <div className="mdtp-jump-grid">
                <button
                  type="button"
                  className="mdtp-jump-btn"
                  onClick={() => jumpToIso(draftStart)}
                  title="Lompat kalender ke tanggal mulai"
                >
                  <span className="mdtp-jump-lbl">{startLabel}</span>
                  <span className="mdtp-jump-val">{draftStart ? formatShortIndoDate(draftStart) : '-'}</span>
                </button>
                <button
                  type="button"
                  className="mdtp-jump-btn is-end"
                  onClick={() => jumpToIso(draftEnd)}
                  title="Lompat kalender ke tanggal berakhir"
                >
                  <span className="mdtp-jump-lbl" style={{ color: '#6ee7b7' }}>{endLabel}</span>
                  <span className="mdtp-jump-val">{draftEnd ? formatShortIndoDate(draftEnd) : '-'}</span>
                </button>
              </div>

              <div className="mdtp-rule-note">{presetMeta.note}</div>
            </div>

            <div className="mdtp-foot">
              <span className="mdtp-foot-summary">
                {draftStart && draftEnd
                  ? `${formatShortIndoDate(draftStart)} – ${formatShortIndoDate(draftEnd)}`
                  : 'Klik tanggal mulai'}
              </span>
              <div className="mdtp-foot-actions">
                <button
                  type="button"
                  className="mdtp-btn-ghost"
                  onClick={() => setIsOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="mdtp-btn-primary"
                  onClick={handleApplyRange}
                >
                  Terapkan Rentang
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

export default MindikDatePicker;
