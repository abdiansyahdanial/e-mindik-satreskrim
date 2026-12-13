import {
  computeSerpentineLayout,
  formatStepGapLabel,
  paginateTimelineForPdf
} from './caseTimelineHelper.js';
import { formatTanggalIndonesia } from '../services/mindikCoreUtils.js';

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(str, maxLen = 28) {
  const s = String(str ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return '-';
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

function wrapTwoLines(str, maxPerLine = 26) {
  const s = String(str ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return ['-'];
  if (s.length <= maxPerLine) return [s];

  const words = s.split(' ');
  let line1 = '';
  let i = 0;
  while (i < words.length) {
    const next = line1 ? `${line1} ${words[i]}` : words[i];
    if (next.length <= maxPerLine) {
      line1 = next;
      i += 1;
    } else {
      break;
    }
  }
  if (!line1) {
    line1 = s.slice(0, maxPerLine);
    return [line1, truncateText(s.slice(maxPerLine), maxPerLine)];
  }
  const rest = words.slice(i).join(' ').trim();
  if (!rest) return [line1];
  return [line1, truncateText(rest, maxPerLine)];
}

function buildThemePalette(theme) {
  if (theme === 'light') {
    return {
      isLight: true,
      pageBg: '#ffffff',
      headerBg: '#f8fafc',
      headerBorder: '#e2e8f0',
      textPrimary: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      scopeSuspect: '#b45309',
      accent: '#dc2626',
      accentSoft: '#fef2f2',
      accentBorder: '#fca5a5',
      kpiBg: '#f8fafc',
      kpiBorder: '#cbd5e1',
      trackBase: '#e2e8f0',
      trackCenter: '#94a3b8',
      trackActive: '#dc2626',
      cardBg: '#ffffff',
      cardBorder: '#cbd5e1',
      cardActiveBg: '#fff5f5',
      cardActiveBorder: '#dc2626',
      cardHairline: '#e2e8f0',
      chevronStroke: '#dc2626',
      pinFill: '#dc2626',
      pinWarnFill: '#d97706',
      pinStroke: '#ffffff',
      stemStroke: 'rgba(220, 38, 38, 0.48)',
      okText: '#047857',
      okBg: '#ecfdf5',
      warnText: '#b45309',
      warnBg: '#fef3c7',
      footerBg: '#f8fafc',
      footerBorder: '#e2e8f0'
    };
  }

  return {
    isLight: false,
    pageBg: '#0c1017',
    headerBg: '#111622',
    headerBorder: 'rgba(255, 42, 42, 0.34)',
    textPrimary: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    scopeSuspect: '#fde68a',
    accent: '#ff2a2a',
    accentSoft: 'rgba(255, 42, 42, 0.16)',
    accentBorder: 'rgba(255, 42, 42, 0.42)',
    kpiBg: '#121826',
    kpiBorder: 'rgba(148, 163, 184, 0.22)',
    trackBase: 'rgba(255, 255, 255, 0.08)',
    trackCenter: 'rgba(255, 255, 255, 0.18)',
    trackActive: '#ff2a2a',
    cardBg: '#121722',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    cardActiveBg: '#1b141a',
    cardActiveBorder: 'rgba(255, 42, 42, 0.55)',
    cardHairline: 'rgba(255, 255, 255, 0.08)',
    chevronStroke: 'rgba(255, 255, 255, 0.58)',
    pinFill: '#dc2626',
    pinWarnFill: '#f59e0b',
    pinStroke: '#ffffff',
    stemStroke: 'rgba(255, 42, 42, 0.52)',
    okText: '#6ee7b7',
    okBg: 'rgba(16, 185, 129, 0.16)',
    warnText: '#fcd34d',
    warnBg: 'rgba(245, 158, 11, 0.16)',
    footerBg: '#111622',
    footerBorder: 'rgba(148, 163, 184, 0.18)'
  };
}

function renderPdfSvgForPage(page, pal, svgGradId) {
  const pageItems = page.items || [];
  if (pageItems.length === 0) {
    return `
      <div style="border: 1px dashed ${pal.cardBorder}; border-radius: 12px; padding: 54px 24px; text-align: center; color: ${pal.textMuted}; font-size: 12px;">
        Belum ada dokumen Mindik yang terekam untuk perkara ini.
      </div>
    `;
  }

  const W = 1126;
  const cols = pageItems.length <= 4 ? Math.max(4, pageItems.length) : 5;
  const layout = computeSerpentineLayout(pageItems, {
    cols,
    width: W,
    topY: 132,
    rowH: 176,
    xEdge: 24,
    xTurnInset: 60,
    startX: 152,
    endX: 974,
    turnR: 34,
    bottomPadding: 38,
    entryX: page.isFirstPage ? 38 : null,
    endStub: page.isLastPage ? 46 : 0
  });

  const H = layout.svgHeight;
  const cardW = 186;
  const cardH = 86;

  // Bangun node, kartu 4-baris clean, teardrop map-pin, dan chevron antar node
  const nodeMarkup = layout.nodes
    .map((node, idx) => {
      const ev = node.item;
      const isWarn = ev.slaTone === 'warn';
      const isLatestNode = page.isLastPage && idx === layout.nodes.length - 1;
      const cx = Number((node.x - cardW / 2).toFixed(1));
      const cy = Number((node.y - 122).toFixed(1));
      const stemBottomY = Number((node.y - 30).toFixed(1));
      const stemTopY = cy + cardH;

      const stepBadgeText = `#${String(ev.globalIndex).padStart(2, '0')} · ${truncateText(ev.code, 10)}`;
      const shortDateText = truncateText(ev.dateShortDisplay || ev.dateDisplay, 14);
      const titleLines = wrapTwoLines(ev.title, 25);
      const docNoStr = truncateText(ev.doc_number && ev.doc_number !== '-' ? ev.doc_number : 'Tanpa No. Surat', 28);
      const isSuspectScope = ev.scope && ev.scope !== 'Induk Perkara';
      const scopeText = truncateText(ev.scope || 'Induk Perkara', 15);
      const dayPrefix = ev.dayFromLp >= 0 ? `H+${ev.dayFromLp}` : `H${ev.dayFromLp}`;
      const slaRaw = !ev.sla || ev.sla === dayPrefix || ev.sla === 'Hari H' ? 'Tercatat' : ev.sla;
      const slaStr = truncateText(`${dayPrefix} · ${slaRaw}`, 18);

      const cardStroke = isLatestNode ? pal.cardActiveBorder : pal.cardBorder;
      const cardFill = isLatestNode ? pal.cardActiveBg : pal.cardBg;
      const pinColor = isWarn ? pal.pinWarnFill : isLatestNode ? pal.accent : pal.pinFill;
      const slaFill = isWarn ? pal.warnBg : pal.okBg;
      const slaColor = isWarn ? pal.warnText : pal.okText;

      // Label jeda antar node (termasuk selisih jam/menit di hari sama) + chevron putih pada jalur
      const prevNode = idx > 0 ? layout.nodes[idx - 1] : null;
      let connectorMarkup = '';
      if (prevNode && prevNode.row === node.row) {
        const gapTxt = formatStepGapLabel(prevNode.item, ev);
        const midX = Number(((prevNode.x + node.x) / 2).toFixed(1));
        const pts =
          node.dir >= 0
            ? `${midX - 4},${node.y - 3.5} ${midX + 3},${node.y} ${midX - 4},${node.y + 3.5}`
            : `${midX + 4},${node.y - 3.5} ${midX - 3},${node.y} ${midX + 4},${node.y + 3.5}`;
        connectorMarkup = `
          <polyline points="${pts}" fill="none" stroke="${pal.chevronStroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          <text x="${midX}" y="${node.y + 16}" text-anchor="middle" font-size="8" font-weight="700" font-family="ui-monospace, monospace" fill="${pal.textMuted}">${escapeXml(gapTxt)}</text>
        `;
      }

      // Teardrop Map-Pin 24x31 berpusat di (node.x, node.y - 2)
      const pinTopLeftX = Number((node.x - 12).toFixed(1));
      const pinTopLeftY = Number((node.y - 33).toFixed(1));

      return `
        ${connectorMarkup}
        <line x1="${node.x}" y1="${stemTopY}" x2="${node.x}" y2="${stemBottomY}" stroke="${pal.stemStroke}" stroke-width="1.3" stroke-dasharray="2.5 2.5" />
        <rect x="${cx}" y="${cy}" width="${cardW}" height="${cardH}" rx="10" fill="${cardFill}" stroke="${cardStroke}" stroke-width="${isLatestNode ? '1.5' : '1.1'}" />

        <rect x="${cx + 7}" y="${cy + 6}" width="78" height="14" rx="7" fill="${pal.accentSoft}" stroke="${pal.accentBorder}" stroke-width="0.8" />
        <text x="${cx + 12}" y="${cy + 15.5}" font-size="8" font-weight="800" font-family="ui-monospace, monospace" fill="${pal.isLight ? pal.accent : '#fda4af'}">${escapeXml(stepBadgeText)}</text>
        <text x="${cx + cardW - 7}" y="${cy + 15.5}" text-anchor="end" font-size="8" font-family="ui-monospace, monospace" fill="${pal.textMuted}">${escapeXml(shortDateText)}</text>

        <text x="${cx + 7}" y="${cy + 31.5}" font-size="9.5" font-weight="800" font-family="sans-serif" fill="${pal.textPrimary}">${escapeXml(titleLines[0])}</text>
        ${titleLines[1] ? `<text x="${cx + 7}" y="${cy + 43}" font-size="9.2" font-weight="700" font-family="sans-serif" fill="${pal.textPrimary}">${escapeXml(titleLines[1])}</text>` : ''}
        <text x="${cx + 7}" y="${cy + 56.5}" font-size="8" font-family="ui-monospace, monospace" fill="${pal.textMuted}">${escapeXml(docNoStr)}</text>

        <line x1="${cx + 7}" y1="${cy + 64}" x2="${cx + cardW - 7}" y2="${cy + 64}" stroke="${pal.cardHairline}" stroke-width="1" />
        <text x="${cx + 7}" y="${cy + 77}" font-size="7.8" font-weight="700" font-family="sans-serif" fill="${isSuspectScope ? pal.scopeSuspect : pal.textMuted}">${escapeXml(scopeText)}</text>
        <rect x="${cx + cardW - 93}" y="${cy + 68}" width="86" height="12.5" rx="6" fill="${slaFill}" />
        <text x="${cx + cardW - 50}" y="${cy + 76.8}" text-anchor="middle" font-size="7.5" font-weight="700" font-family="ui-monospace, monospace" fill="${slaColor}">${escapeXml(slaStr)}</text>

        <circle cx="${node.x}" cy="${node.y}" r="5" fill="${pinColor}" opacity="0.35" />
        <g transform="translate(${pinTopLeftX}, ${pinTopLeftY}) scale(0.857)">
          <path d="M14 35C14 35 26 22.8 26 13.5C26 6.6 20.6 1 14 1C7.4 1 2 6.6 2 13.5C2 22.8 14 35 14 35Z" fill="${pinColor}" stroke="${pal.pinStroke}" stroke-width="1.6" />
          <circle cx="14" cy="13" r="5" fill="#ffffff" />
        </g>
      `;
    })
    .join('');

  const lpStartBadge = page.isFirstPage
    ? `
      <g transform="translate(38, ${layout.topY})">
        <circle r="8" fill="${pal.isLight ? '#ffffff' : '#11151d'}" stroke="${pal.accent}" stroke-width="2.2" />
        <circle r="3.2" fill="${pal.accent}" />
        <text x="0" y="20" text-anchor="middle" font-size="8" font-weight="800" fill="${pal.isLight ? pal.accent : '#fda4af'}">LP MASUK</text>
      </g>
    `
    : '';

  const contStartBadge = !page.isFirstPage && layout.startPoint
    ? `
      <rect x="6" y="${layout.startPoint.y - 11}" width="114" height="19" rx="9" fill="${pal.accentSoft}" stroke="${pal.accentBorder}" stroke-width="1" />
      <text x="63" y="${layout.startPoint.y + 1.5}" text-anchor="middle" font-size="8.2" font-weight="700" font-family="ui-monospace, monospace" fill="${pal.accent}">&#8592; LANJUTAN HAL. ${page.pageNumber - 1}</text>
    `
    : '';

  const endNode = layout.nodes[layout.nodes.length - 1];
  const terkiniMarker = page.isLastPage && layout.endPoint
    ? `
      <g transform="translate(${layout.endPoint.x}, ${layout.endPoint.y})">
        <circle r="8" fill="${pal.accent}" />
        <circle r="3.2" fill="#ffffff" />
        <text x="0" y="20" text-anchor="middle" font-size="8" font-weight="800" fill="${pal.textPrimary}">TERKINI</text>
      </g>
    `
    : '';

  const contEndBadge = !page.isLastPage && endNode
    ? `
      <rect x="${Math.min(W - 122, endNode.x + 14)}" y="${endNode.y - 10}" width="114" height="19" rx="9" fill="${pal.accentSoft}" stroke="${pal.accentBorder}" stroke-width="1" />
      <text x="${Math.min(W - 65, endNode.x + 71)}" y="${endNode.y + 2.5}" text-anchor="middle" font-size="8.2" font-weight="700" font-family="ui-monospace, monospace" fill="${pal.accent}">LANJUT HAL. ${page.pageNumber + 1} &#8594;</text>
    `
    : '';

  const uTurnGapMarkup = (layout.turnArcs || [])
    .map((turn) => {
      if (!turn.fromNode || !turn.toNode) return '';
      const gapTxt = formatStepGapLabel(turn.fromNode.item, turn.toNode.item);
      const pillW = Math.max(52, Math.min(116, Math.round(gapTxt.length * 5.2 + 16)));
      const pillX =
        turn.side === 'right'
          ? Math.min(W - 6 - pillW, turn.x - pillW / 2)
          : Math.max(6, turn.x - pillW / 2);
      const pillY = turn.y1 + 22;
      return `
        <rect x="${pillX}" y="${pillY}" width="${pillW}" height="14" rx="7" fill="${pal.isLight ? '#ffffff' : '#11151d'}" stroke="${pal.accentBorder}" stroke-width="0.9" />
        <text x="${pillX + pillW / 2}" y="${pillY + 9.8}" text-anchor="middle" font-size="7.8" font-weight="700" font-family="ui-monospace, monospace" fill="${pal.isLight ? pal.accent : '#fda4af'}">${escapeXml(gapTxt)}</text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block; height:auto; max-height: 148mm;" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${svgGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#ff3b3b" />
          <stop offset="50%" stop-color="#dc2626" />
          <stop offset="100%" stop-color="${pal.isLight ? '#991b1b' : '#f43f5e'}" />
        </linearGradient>
      </defs>
      <path d="${layout.pathD}" fill="none" stroke="${pal.trackBase}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${layout.pathD}" fill="none" stroke="${pal.trackCenter}" stroke-width="1.6" stroke-dasharray="6 6" stroke-linecap="round" />
      <path d="${layout.pathD}" fill="none" stroke="url(#${svgGradId})" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
      ${lpStartBadge}
      ${contStartBadge}
      ${nodeMarkup}
      ${uTurnGapMarkup}
      ${terkiniMarker}
      ${contEndBadge}
    </svg>
  `;
}

/**
 * Menghasilkan HTML siap cetak F4 Landscape (13in x 8.5in) untuk Timeline Penanganan Perkara.
 * Tanpa kop surat formal, paginasi maksimal 15 item per halaman, tema Dark Executive / Light.
 */
export function generateCaseTimelinePdfHtml(caseObj = {}, timelineResult = {}, options = {}) {
  const {
    theme = 'dark',
    focusLabel = 'Semua Alur',
    events: overrideEvents = null
  } = options;

  const pal = buildThemePalette(theme);
  const events = Array.isArray(overrideEvents)
    ? overrideEvents
    : Array.isArray(timelineResult.events)
      ? timelineResult.events
      : [];
  const kpi = timelineResult.kpi || {
    activeStageLabel: 'Belum Dimulai',
    doneStagesCount: 0,
    totalDocs: events.length,
    durationDaysSinceLp: '0 Hari',
    slaHeadline: 'Tepat Waktu',
    slaSub: '-',
    slaTone: 'ok'
  };

  const noLp = caseObj?.nomor_lp || caseObj?.no_lp || '-';
  const tindakPidana = (caseObj?.tindak_pidana || caseObj?.perkara || 'Tindak Pidana Umum').toUpperCase();
  const pasal = caseObj?.pasal_uu || caseObj?.pasal || caseObj?.dasar_pasal_uu || '-';
  const tkp = caseObj?.locus || caseObj?.tkp || caseObj?.tempat_kejadian || '-';
  const pelapor = caseObj?.nama_pelapor || caseObj?.pelapor_name || '-';
  const suspectsStr = (timelineResult.suspectsList || []).map((s) => s.nama).join(', ') || caseObj?.nama_terlapor || caseObj?.terlapor_name || '-';
  const penyidik =
    timelineResult.headerOfficer ||
    caseObj?.penyidik_penangan_nama ||
    caseObj?.investigators?.[0]?.nama ||
    '-';
  const tglLpDisplay = formatTanggalIndonesia(timelineResult.lpDateIso || caseObj?.tanggal_lp || caseObj?.created_at) || '-';
  const printedAt = formatTanggalIndonesia(new Date()) || '';

  const pages = paginateTimelineForPdf(events, 15);

  const pagesHtml = pages
    .map((page) => {
      const gradId = `ctlPdfGrad_${page.pageNumber}`;
      const svgMarkup = renderPdfSvgForPage(page, pal, gradId);

      const headerHtml = page.isFirstPage
        ? `
          <div style="background: ${pal.headerBg}; border: 1px solid ${pal.headerBorder}; border-radius: 10px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 14px;">
            <div style="min-width: 0; flex: 1;">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span style="font-family: ui-monospace, monospace; font-size: 9.5px; font-weight: 700; letter-spacing: 0.08em; color: ${pal.accent}; background: ${pal.accentSoft}; border: 1px solid ${pal.accentBorder}; padding: 2px 8px; border-radius: 999px;">
                  ${escapeXml(noLp)}
                </span>
                <span style="font-size: 9px; color: ${pal.textMuted}; font-family: ui-monospace, monospace;">
                  Tgl LP: ${escapeXml(tglLpDisplay)} • Filter: ${escapeXml(focusLabel)}
                </span>
              </div>
              <h1 style="margin: 5px 0 3px 0; font-size: 15px; font-weight: 800; letter-spacing: 0.03em; color: ${pal.textPrimary};">
                TIMELINE PENANGANAN PERKARA — ${escapeXml(truncateText(tindakPidana, 64))}
              </h1>
              <div style="font-size: 9.5px; color: ${pal.textSecondary};">
                <strong>Pasal:</strong> ${escapeXml(truncateText(pasal, 62))} &nbsp;•&nbsp; <strong>TKP:</strong> ${escapeXml(truncateText(tkp, 48))}
              </div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(4, minmax(112px, 1fr)); gap: 7px; flex-shrink: 0;">
              <div style="background: ${pal.kpiBg}; border: 1px solid ${pal.kpiBorder}; border-radius: 8px; padding: 6px 8px;">
                <div style="font-size: 7.8px; text-transform: uppercase; letter-spacing: 0.06em; color: ${pal.textMuted}; font-weight: 700;">Tahap Berjalan</div>
                <div style="font-size: 10.5px; font-weight: 800; color: ${pal.textPrimary}; margin-top: 2px;">${escapeXml(truncateText(kpi.activeStageLabel, 22))}</div>
                <div style="font-size: 8px; color: ${pal.textMuted};">${kpi.doneStagesCount} dari 6 tahap</div>
              </div>
              <div style="background: ${pal.kpiBg}; border: 1px solid ${pal.kpiBorder}; border-radius: 8px; padding: 6px 8px;">
                <div style="font-size: 7.8px; text-transform: uppercase; letter-spacing: 0.06em; color: ${pal.textMuted}; font-weight: 700;">Tindakan Terekam</div>
                <div style="font-size: 10.5px; font-weight: 800; color: ${pal.accent}; margin-top: 2px;">${events.length} Dokumen</div>
                <div style="font-size: 8px; color: ${pal.textMuted};">Kronologis berurut</div>
              </div>
              <div style="background: ${pal.kpiBg}; border: 1px solid ${pal.kpiBorder}; border-radius: 8px; padding: 6px 8px;">
                <div style="font-size: 7.8px; text-transform: uppercase; letter-spacing: 0.06em; color: ${pal.textMuted}; font-weight: 700;">Durasi Sejak LP</div>
                <div style="font-size: 10.5px; font-weight: 800; color: ${pal.textPrimary}; margin-top: 2px;">${escapeXml(kpi.durationDaysSinceLp)}</div>
                <div style="font-size: 8px; color: ${pal.textMuted};">Sejak ${escapeXml(tglLpDisplay)}</div>
              </div>
              <div style="background: ${pal.kpiBg}; border: 1px solid ${kpi.slaTone === 'warn' ? pal.cardWarnBorder : pal.kpiBorder}; border-radius: 8px; padding: 6px 8px;">
                <div style="font-size: 7.8px; text-transform: uppercase; letter-spacing: 0.06em; color: ${pal.textMuted}; font-weight: 700;">Monitor SLA</div>
                <div style="font-size: 10.5px; font-weight: 800; color: ${kpi.slaTone === 'warn' ? pal.warnText : pal.okText}; margin-top: 2px;">${escapeXml(truncateText(kpi.slaHeadline, 20))}</div>
                <div style="font-size: 8px; color: ${pal.textMuted};">${escapeXml(truncateText(kpi.slaSub, 24))}</div>
              </div>
            </div>
          </div>
        `
        : `
          <div style="background: ${pal.headerBg}; border: 1px solid ${pal.headerBorder}; border-radius: 8px; padding: 7px 14px; display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.04em; color: ${pal.textPrimary};">
              LANJUTAN TIMELINE PENANGANAN PERKARA — <span style="color: ${pal.accent}; font-family: ui-monospace, monospace;">${escapeXml(noLp)}</span>
            </div>
            <div style="font-size: 9.5px; font-family: ui-monospace, monospace; color: ${pal.textMuted};">
              Tindakan #${String(page.items[0]?.globalIndex || 1).padStart(2, '0')} s.d. #${String(page.items[page.items.length - 1]?.globalIndex || 1).padStart(2, '0')} • Halaman ${page.pageNumber} dari ${page.totalPages}
            </div>
          </div>
        `;

      const breakStyle = page.isLastPage
        ? ''
        : 'page-break-after: always; break-after: page;';

      return `
        <div class="pdf-page" style="background: ${pal.pageBg}; color: ${pal.textPrimary}; width: 100%; min-height: 194mm; padding: 6mm 7mm; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; ${breakStyle}">
          ${headerHtml}
          <div style="flex: 1; display: flex; align-items: center; justify-content: center;">
            ${svgMarkup}
          </div>
          <div style="background: ${pal.footerBg}; border: 1px solid ${pal.footerBorder}; border-radius: 8px; padding: 6px 12px; display: flex; justify-content: space-between; align-items: center; font-size: 8.8px; color: ${pal.textSecondary}; gap: 12px;">
            <div style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <strong>Pelapor:</strong> ${escapeXml(truncateText(pelapor, 28))} &nbsp;•&nbsp;
              <strong>Tersangka / Terlapor:</strong> ${escapeXml(truncateText(suspectsStr, 36))} &nbsp;•&nbsp;
              <strong>Penyidik Penangan:</strong> ${escapeXml(truncateText(penyidik, 30))}
            </div>
            <div style="font-family: ui-monospace, monospace; color: ${pal.textMuted}; flex-shrink: 0;">
              Dicetak ${escapeXml(printedAt)} | Halaman ${page.pageNumber} dari ${page.totalPages}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Timeline Penanganan Perkara - ${escapeXml(noLp)}</title>
  <style>
    @page { size: 13in 8.5in landscape; margin: 7mm 9mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: ${pal.pageBg};
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    @media print {
      body { background: ${pal.pageBg}; }
      .pdf-page { margin: 0; }
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;
}

/**
 * Memicu dialog cetak / simpan PDF Landscape F4 menggunakan window.open dengan fallback hidden iframe.
 */
export function printCaseTimelinePdf(caseObj, timelineResult, options = {}) {
  const htmlContent = generateCaseTimelinePdfHtml(caseObj, timelineResult, options);
  const noLp = caseObj?.nomor_lp || caseObj?.no_lp || 'Perkara';
  const docTitle = `Timeline Penanganan Perkara - ${noLp}`;

  try {
    const printWindow = window.open('', '_blank', 'width=1240,height=860');
    if (printWindow && printWindow.document) {
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.document.title = docTitle;
      printWindow.focus();
      setTimeout(() => {
        try {
          printWindow.document.title = docTitle;
          printWindow.print();
        } catch (err) {
          console.warn('Gagal memicu printWindow.print:', err);
        }
      }, 450);
      return;
    }
  } catch (err) {
    console.warn('Popup print diblokir, beralih ke hidden iframe fallback:', err);
  }

  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(htmlContent);
    doc.title = docTitle;
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe);
        }
      }, 3000);
    }, 450);
  } catch (fallbackErr) {
    console.error('Gagal mencetak PDF Timeline Penanganan Perkara:', fallbackErr);
    alert('Gagal memicu dialog cetak PDF.');
  }
}
