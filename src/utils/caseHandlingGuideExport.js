import PizZip from 'pizzip';
import fileSaver from 'file-saver';
import { formatTanggalIndonesia, toIsoDateString } from '../services/mindikCoreUtils.js';
import {
  GUIDE_SCENARIOS,
  computeKuhapDeadlines,
  computeGuideProgress,
  normalizeClockHHMM
} from './caseHandlingGuideHelper.js';

const saveAs = fileSaver.saveAs || fileSaver;

const SHORT_BULAN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

// Lebar konten F4 Portrait (12240 - 680*2 = 10880 twips)
const DOC_PAGE_WIDTH = 12240;
const DOC_PAGE_HEIGHT = 18720;
const DOC_MARGIN_X = 680;
const DOC_MARGIN_Y = 624;
const DOC_CONTENT_WIDTH = DOC_PAGE_WIDTH - DOC_MARGIN_X * 2; // 10880
const TABLE_COL_WIDTHS = [440, 1480, 2020, 2360, 760, 2540, 1280]; // sum = 10880

/**
 * Escape karakter khusus XML + bersihkan karakter kontrol ilegal OOXML.
 */
export function escapeXml(raw) {
  const cleaned = Array.from(String(raw ?? ''))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join('');
  return cleaned
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatStepDateShort(dateIso) {
  const iso = toIsoDateString(dateIso);
  if (!iso) return dateIso || '-';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateIso;
  const monthIdx = parseInt(m[2], 10) - 1;
  return `${parseInt(m[3], 10)} ${SHORT_BULAN[monthIdx] || m[2]} ${m[1]}`;
}

function formatStepClockDisplay(step) {
  const dateLabel = formatStepDateShort(step?.date);
  const startClock = normalizeClockHHMM(step?.time, '08:00', false);
  const endClock = step?.endTime ? normalizeClockHHMM(step.endTime, '', true) : '';
  const tz = step?.timezone || 'WITA';
  const clockLabel = endClock ? `${startClock} – ${endClock} ${tz}` : `${startClock} ${tz}`;
  return { dateLabel, clockLabel };
}

function extractExportMetadata(caseItem = {}, guideData = {}) {
  const noLp = caseItem?.nomor_lp || caseItem?.no_lp || '-';
  const pidanaCore = caseItem?.tindak_pidana || caseItem?.perkara || 'Tindak Pidana Umum';
  const pasalCore = caseItem?.dasar_pasal_uu || caseItem?.pasal_uu || caseItem?.pasal || '';
  const tindakPidana = pasalCore ? `${pidanaCore} (${pasalCore})` : pidanaCore;
  const pelapor = caseItem?.nama_pelapor || caseItem?.pelapor_name || '-';
  const terlapor =
    guideData?.suspectName ||
    caseItem?.nama_terlapor ||
    caseItem?.terlapor_name ||
    caseItem?.person?.nama ||
    '-';
  const invList = Array.isArray(caseItem?.investigators) ? caseItem.investigators : [];
  const penyidik =
    caseItem?.penyidik_penangan_nama ||
    caseItem?.penyidik_1_nama ||
    invList[0]?.nama ||
    '-';

  const scenarioObj = GUIDE_SCENARIOS[guideData?.scenario] || GUIDE_SCENARIOS.SERAHAN_1_HARI;
  const startIndo = formatTanggalIndonesia(guideData?.startDateIso) || '-';
  const startClock = normalizeClockHHMM(guideData?.startTime, '08:00', false);
  const t0Label = `${startIndo}, pukul ${startClock} WITA`;
  const printedAt = formatTanggalIndonesia(new Date()) || '-';
  const deadlines = computeKuhapDeadlines(guideData?.steps || [], guideData);
  const progress = computeGuideProgress(guideData);

  return {
    noLp,
    tindakPidana,
    pelapor,
    terlapor,
    penyidik,
    scenarioLabel: scenarioObj.label,
    t0Label,
    printedAt,
    deadlines,
    progress
  };
}

function groupStepsByPhase(steps = []) {
  const groups = [];
  let current = null;
  (Array.isArray(steps) ? steps : []).forEach((st) => {
    if (!st) return;
    const key = st.phaseTitle || st.phase || 'TAHAP PELAKSANAAN';
    if (!current || current.phaseTitle !== key) {
      current = { phase: st.phase || '', phaseTitle: key, rows: [] };
      groups.push(current);
    }
    current.rows.push(st);
  });
  return groups;
}

function buildSafeFilenameLp(noLp) {
  const clean = String(noLp || 'Perkara')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return clean || 'Perkara';
}

/* ============================================================================
 * 1. BUILDER DOCX OOXML F4 PORTRAIT (MURNI VIA PIZZIP)
 * ============================================================================ */

function xmlRun(text, { bold = false, italic = false, size = 16, color = '0F172A' } = {}) {
  return `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${bold ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function xmlParagraph(runsXml, { align = 'left', before = 0, after = 40, line = 240 } = {}) {
  return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/><w:jc w:val="${align}"/></w:pPr>${runsXml}</w:p>`;
}

function xmlBordersBlock(borderColor = 'CBD5E1', sz = 4) {
  return `<w:tcBorders>
    <w:top w:val="single" w:sz="${sz}" w:space="0" w:color="${borderColor}"/>
    <w:left w:val="single" w:sz="${sz}" w:space="0" w:color="${borderColor}"/>
    <w:bottom w:val="single" w:sz="${sz}" w:space="0" w:color="${borderColor}"/>
    <w:right w:val="single" w:sz="${sz}" w:space="0" w:color="${borderColor}"/>
  </w:tcBorders>`;
}

function xmlCellMargins(top = 75, bottom = 75, left = 95, right = 95) {
  return `<w:tcMar>
    <w:top w:w="${top}" w:type="dxa"/>
    <w:bottom w:w="${bottom}" w:type="dxa"/>
    <w:left w:w="${left}" w:type="dxa"/>
    <w:right w:w="${right}" w:type="dxa"/>
  </w:tcMar>`;
}

function xmlCell(paragraphsXml, width, {
  fill = '',
  borderColor = 'CBD5E1',
  borderSz = 4,
  vAlign = 'top',
  gridSpan = 1,
  margins = [70, 70, 90, 90]
} = {}) {
  return `<w:tc>
    <w:tcPr>
      <w:tcW w:w="${width}" w:type="dxa"/>
      ${gridSpan > 1 ? `<w:gridSpan w:val="${gridSpan}"/>` : ''}
      ${xmlBordersBlock(borderColor, borderSz)}
      ${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}
      ${xmlCellMargins(margins[0], margins[1], margins[2], margins[3])}
      <w:vAlign w:val="${vAlign}"/>
    </w:tcPr>
    ${paragraphsXml}
  </w:tc>`;
}

function buildStepsTableXml(steps = [], tableTitle = '') {
  const groups = groupStepsByPhase(steps);
  const gridColsXml = TABLE_COL_WIDTHS.map((w) => `<w:gridCol w:w="${w}"/>`).join('');

  const headers = [
    { text: 'No', align: 'center' },
    { text: 'Tanggal & Jam', align: 'center' },
    { text: 'Tahap & Kegiatan', align: 'left' },
    { text: 'Output Mindik & Kode', align: 'left' },
    { text: 'Cetak', align: 'center' },
    { text: 'Aturan & Batas KUHAP 2025', align: 'left' },
    { text: 'Ceklis / Ket.', align: 'center' }
  ];

  const headerRowXml = `<w:tr>
    <w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>
    ${headers
      .map((h, i) =>
        xmlCell(
          xmlParagraph(xmlRun(h.text, { bold: true, size: 15, color: 'FFFFFF' }), { align: h.align, before: 20, after: 20 }),
          TABLE_COL_WIDTHS[i],
          { fill: '1E293B', borderColor: '334155', vAlign: 'center', margins: [85, 85, 80, 80] }
        )
      )
      .join('')}
  </w:tr>`;

  const bodyRowsXml = groups
    .map((grp) => {
      const phaseRowXml = `<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        ${xmlCell(
          xmlParagraph(xmlRun(grp.phaseTitle, { bold: true, size: 15, color: '991B1B' }), { before: 15, after: 15 }),
          DOC_CONTENT_WIDTH,
          { fill: 'FEE2E2', borderColor: 'FCA5A5', vAlign: 'center', gridSpan: 7, margins: [60, 60, 100, 100] }
        )}
      </w:tr>`;

      const dataRowsXml = grp.rows
        .map((st, rowIdx) => {
          const { dateLabel, clockLabel } = formatStepClockDisplay(st);
          const zebraFill = st.completed ? 'ECFDF5' : (rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF');
          const statusLabel = st.completed ? '[v] Selesai' : '[ ] Belum';
          const statusColor = st.completed ? '047857' : '475569';

          const col1 = xmlCell(
            xmlParagraph(xmlRun(String(st.order || ''), { bold: true, size: 16, color: '0F172A' }), { align: 'center', after: 10 }),
            TABLE_COL_WIDTHS[0],
            { fill: zebraFill }
          );

          const col2 = xmlCell(
            xmlParagraph(xmlRun(dateLabel, { bold: true, size: 15, color: '0F172A' }), { align: 'center', after: 15 }) +
              xmlParagraph(xmlRun(clockLabel, { size: 14, color: '991B1B', bold: true }), { align: 'center', after: 10 }),
            TABLE_COL_WIDTHS[1],
            { fill: zebraFill }
          );

          const col3 = xmlCell(
            xmlParagraph(xmlRun(st.activity || '-', { bold: true, size: 15, color: '0F172A' }), { after: 15 }),
            TABLE_COL_WIDTHS[2],
            { fill: zebraFill }
          );

          const col4 = xmlCell(
            xmlParagraph(xmlRun(st.outputsText || '-', { size: 14.5, color: '1E293B' }), { after: 10 }),
            TABLE_COL_WIDTHS[3],
            { fill: zebraFill }
          );

          const col5 = xmlCell(
            xmlParagraph(xmlRun(st.copies || '-', { bold: true, size: 14.5, color: '334155' }), { align: 'center', after: 10 }),
            TABLE_COL_WIDTHS[4],
            { fill: zebraFill }
          );

          const col6 = xmlCell(
            xmlParagraph(xmlRun(st.kuhapRule || '-', { size: 14, color: '334155' }), { after: 10 }),
            TABLE_COL_WIDTHS[5],
            { fill: zebraFill }
          );

          const col7Content =
            xmlParagraph(xmlRun(statusLabel, { bold: true, size: 14.5, color: statusColor }), { align: 'center', after: st.notes ? 20 : 10 }) +
            (st.notes ? xmlParagraph(xmlRun(st.notes, { italic: true, size: 13.5, color: '475569' }), { align: 'left', after: 10 }) : '');

          const col7 = xmlCell(col7Content, TABLE_COL_WIDTHS[6], { fill: zebraFill });

          return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${col1}${col2}${col3}${col4}${col5}${col6}${col7}</w:tr>`;
        })
        .join('');

      return phaseRowXml + dataRowsXml;
    })
    .join('');

  const headingXml = tableTitle
    ? xmlParagraph(xmlRun(tableTitle, { bold: true, size: 19, color: '991B1B' }), { before: 140, after: 60 })
    : '';

  return `${headingXml}<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${DOC_CONTENT_WIDTH}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
    </w:tblPr>
    <w:tblGrid>${gridColsXml}</w:tblGrid>
    ${headerRowXml}
    ${bodyRowsXml}
  </w:tbl>`;
}

/**
 * Merakit Blob file Word (.docx) F4 Portrait secara murni dengan PizZip.
 */
export function buildCaseHandlingGuideDocxBlob(caseItem = {}, guideData = {}) {
  const meta = extractExportMetadata(caseItem, guideData);
  const safeLp = buildSafeFilenameLp(meta.noLp);
  const filename = `Panduan_Alur_Penanganan_${safeLp}.docx`;

  // Tabel Metadata Perkara (4 kolom = 1820 + 3620 + 1820 + 3620 = 10880)
  const metaCols = [1820, 3620, 1820, 3620];
  const makeMetaRow = (l1, v1, l2, v2) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>
    ${xmlCell(xmlParagraph(xmlRun(l1, { bold: true, size: 14.5, color: '334155' }), { after: 10 }), metaCols[0], { fill: 'F1F5F9', margins: [55, 55, 80, 80] })}
    ${xmlCell(xmlParagraph(xmlRun(v1, { bold: true, size: 14.5, color: '0F172A' }), { after: 10 }), metaCols[1], { fill: 'FFFFFF', margins: [55, 55, 80, 80] })}
    ${xmlCell(xmlParagraph(xmlRun(l2, { bold: true, size: 14.5, color: '334155' }), { after: 10 }), metaCols[2], { fill: 'F1F5F9', margins: [55, 55, 80, 80] })}
    ${xmlCell(xmlParagraph(xmlRun(v2, { bold: true, size: 14.5, color: '0F172A' }), { after: 10 }), metaCols[3], { fill: 'FFFFFF', margins: [55, 55, 80, 80] })}
  </w:tr>`;

  const metadataTableXml = `<w:tbl>
    <w:tblPr><w:tblW w:w="${DOC_CONTENT_WIDTH}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr>
    <w:tblGrid>${metaCols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    ${makeMetaRow('Nomor LP', meta.noLp, 'Mulai (T0)', meta.t0Label)}
    ${makeMetaRow('Perkara / Pasal', meta.tindakPidana, 'Penyidik Penangan', meta.penyidik)}
    ${makeMetaRow('Pelapor / Korban', meta.pelapor, 'Terlapor / Tersangka', meta.terlapor)}
    ${makeMetaRow('Progres Ceklis', `${meta.progress.completedCount} / ${meta.progress.totalCount} Langkah (${meta.progress.percent}%)`, 'Tanggal Cetak', meta.printedAt)}
  </w:tbl>`;

  // 4 Kotak Ambang Batas KUHAP 2025 (2720 * 4 = 10880)
  const dlWidth = 2720;
  const dlList = [
    meta.deadlines.batasKap24Jam,
    meta.deadlines.batasTembusanKeluarga,
    meta.deadlines.batasPersetujuanSitaPn,
    meta.deadlines.batasSpdpDanHan20Hari
  ];
  const deadlinesTableXml = `<w:tbl>
    <w:tblPr><w:tblW w:w="${DOC_CONTENT_WIDTH}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr>
    <w:tblGrid>${dlList.map(() => `<w:gridCol w:w="${dlWidth}"/>`).join('')}</w:tblGrid>
    <w:tr><w:trPr><w:cantSplit/></w:trPr>
      ${dlList
        .map((dl) =>
          xmlCell(
            xmlParagraph(xmlRun(dl.title.toUpperCase(), { bold: true, size: 13, color: '991B1B' }), { after: 25 }) +
              xmlParagraph(xmlRun(dl.value || '-', { bold: true, size: 15, color: '7F1D1D' }), { after: 25 }) +
              xmlParagraph(xmlRun(dl.subtitle || '', { size: 13, color: '475569' }), { after: 10 }),
            dlWidth,
            { fill: 'FEF2F2', borderColor: 'F87171', borderSz: 6, margins: [70, 70, 85, 85] }
          )
        )
        .join('')}
    </w:tr>
  </w:tbl>`;

  const mainTableXml = buildStepsTableXml(guideData?.steps || [], '');

  const extraBlocks = Array.isArray(guideData?.extraBlocks) ? guideData.extraBlocks : [];
  const extraTablesXml = extraBlocks
    .map((blk, i) =>
      buildStepsTableXml(
        blk?.steps || [],
        `TAMBAHAN TERSANGKA #${i + 1}: ${blk?.suspectName || 'Tersangka Baru'}`
      )
    )
    .join('');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${xmlParagraph(xmlRun('PANDUAN ALUR & AMBANG BATAS PENANGANAN PERKARA (KUHAP 2025)', { bold: true, size: 22, color: '0F172A' }), { align: 'center', after: 30 })}
    ${xmlParagraph(xmlRun(`Skenario: ${meta.scenarioLabel} | Satreskrim Polres Kolaka Timur`, { bold: true, size: 16, color: '991B1B' }), { align: 'center', after: 100 })}
    ${metadataTableXml}
    ${xmlParagraph('', { before: 40, after: 40 })}
    ${deadlinesTableXml}
    ${xmlParagraph('', { before: 40, after: 40 })}
    ${mainTableXml}
    ${extraTablesXml}
    <w:sectPr>
      <w:pgSz w:w="${DOC_PAGE_WIDTH}" w:h="${DOC_PAGE_HEIGHT}"/>
      <w:pgMar w:top="${DOC_MARGIN_Y}" w:right="${DOC_MARGIN_X}" w:bottom="${DOC_MARGIN_Y}" w:left="${DOC_MARGIN_X}" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>
        <w:sz w:val="16"/>
        <w:szCs w:val="16"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="20" w:line="220" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`;

  const zip = new PizZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', rootRelsXml);
  zip.file('word/_rels/document.xml.rels', docRelsXml);
  zip.file('word/styles.xml', stylesXml);
  zip.file('word/document.xml', documentXml);

  const blob = zip.generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE'
  });

  return { blob, filename, zip };
}

/**
 * Mengunduh langsung file .docx F4 Portrait Panduan Alur Penanganan Perkara.
 */
export function exportCaseHandlingGuideDocx(caseItem = {}, guideData = {}) {
  const { blob, filename } = buildCaseHandlingGuideDocxBlob(caseItem, guideData);
  saveAs(blob, filename);
  return { filename };
}

/* ============================================================================
 * 2. BUILDER PDF F4 PORTRAIT (POPUP + HIDDEN IFRAME FALLBACK)
 * ============================================================================ */

function renderHtmlTableSection(steps = [], heading = '') {
  const groups = groupStepsByPhase(steps);
  const rowsHtml = groups
    .map((grp) => {
      const phaseTr = `<tr class="phase-row"><td colspan="7">${escapeHtml(grp.phaseTitle)}</td></tr>`;
      const stepTrs = grp.rows
        .map((st, idx) => {
          const { dateLabel, clockLabel } = formatStepClockDisplay(st);
          const rowClass = st.completed ? 'is-done' : (idx % 2 === 1 ? 'is-alt' : '');
          const statusTxt = st.completed ? '&#10003; Selesai' : '&#9744; Belum';
          const statusCls = st.completed ? 'st-done' : 'st-pending';
          return `<tr class="${rowClass}">
            <td class="col-no">${escapeHtml(st.order)}</td>
            <td class="col-dt">
              <div class="dt-date">${escapeHtml(dateLabel)}</div>
              <div class="dt-clock">${escapeHtml(clockLabel)}</div>
            </td>
            <td class="col-act"><strong>${escapeHtml(st.activity || '-')}</strong></td>
            <td class="col-out">${escapeHtml(st.outputsText || '-')}</td>
            <td class="col-copy">${escapeHtml(st.copies || '-')}</td>
            <td class="col-rule">${escapeHtml(st.kuhapRule || '-')}</td>
            <td class="col-check">
              <div class="${statusCls}">${statusTxt}</div>
              ${st.notes ? `<div class="st-note">${escapeHtml(st.notes)}</div>` : ''}
            </td>
          </tr>`;
        })
        .join('');
      return phaseTr + stepTrs;
    })
    .join('');

  return `${heading ? `<h2 class="section-heading">${escapeHtml(heading)}</h2>` : ''}
  <table class="guide-table">
    <thead>
      <tr>
        <th style="width: 4%; text-align: center;">No</th>
        <th style="width: 14%; text-align: center;">Tanggal &amp; Jam</th>
        <th style="width: 18%;">Tahap &amp; Kegiatan</th>
        <th style="width: 22%;">Output Mindik &amp; Kode</th>
        <th style="width: 7%; text-align: center;">Cetak</th>
        <th style="width: 23%;">Aturan &amp; Batas KUHAP 2025</th>
        <th style="width: 12%; text-align: center;">Ceklis / Ket.</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>`;
}

/**
 * Menghasilkan HTML siap-cetak F4 Portrait (8.5 x 13 inci).
 */
export function generateCaseHandlingGuidePdfHtml(caseItem = {}, guideData = {}) {
  const meta = extractExportMetadata(caseItem, guideData);
  const dlList = [
    meta.deadlines.batasKap24Jam,
    meta.deadlines.batasTembusanKeluarga,
    meta.deadlines.batasPersetujuanSitaPn,
    meta.deadlines.batasSpdpDanHan20Hari
  ];
  const extraBlocks = Array.isArray(guideData?.extraBlocks) ? guideData.extraBlocks : [];

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Panduan Alur Penanganan Perkara - ${escapeHtml(meta.noLp)}</title>
  <style>
    @page { size: 8.5in 13in portrait; margin: 9mm 10mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.5pt;
      line-height: 1.32;
    }
    .doc-header {
      text-align: center;
      margin-bottom: 8px;
      border-bottom: 2px solid #991b1b;
      padding-bottom: 6px;
    }
    .doc-title {
      margin: 0;
      font-size: 12.5pt;
      font-weight: 800;
      letter-spacing: 0.02em;
      color: #0f172a;
    }
    .doc-subtitle {
      margin: 2px 0 0;
      font-size: 8.5pt;
      font-weight: 700;
      color: #991b1b;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
      font-size: 8pt;
    }
    .meta-table td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      vertical-align: top;
    }
    .meta-label {
      width: 16%;
      background: #f1f5f9;
      font-weight: 700;
      color: #334155;
    }
    .meta-val {
      width: 34%;
      font-weight: 700;
      color: #0f172a;
    }
    .deadline-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 9px;
    }
    .deadline-card {
      border: 1.5px solid #f87171;
      background: #fef2f2;
      border-radius: 5px;
      padding: 5px 6px;
    }
    .deadline-title {
      font-size: 7pt;
      font-weight: 800;
      text-transform: uppercase;
      color: #991b1b;
      margin-bottom: 2px;
    }
    .deadline-val {
      font-size: 8pt;
      font-weight: 800;
      color: #7f1d1d;
      margin-bottom: 2px;
    }
    .deadline-sub {
      font-size: 6.8pt;
      color: #475569;
    }
    .guide-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.8pt;
      margin-bottom: 10px;
    }
    .guide-table thead {
      display: table-header-group;
    }
    .guide-table th {
      background: #1e293b;
      color: #ffffff;
      border: 1px solid #334155;
      padding: 5px 5px;
      font-size: 7.6pt;
      text-align: left;
    }
    .guide-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .guide-table td {
      border: 1px solid #cbd5e1;
      padding: 4px 5px;
      vertical-align: top;
    }
    .guide-table tr.phase-row td {
      background: #fee2e2;
      border-color: #fca5a5;
      color: #991b1b;
      font-weight: 800;
      font-size: 7.8pt;
      padding: 4px 7px;
    }
    .guide-table tr.is-alt td {
      background: #f8fafc;
    }
    .guide-table tr.is-done td {
      background: #ecfdf5;
    }
    .col-no { text-align: center; font-weight: 700; }
    .col-dt { text-align: center; }
    .dt-date { font-weight: 700; color: #0f172a; }
    .dt-clock { font-weight: 700; color: #991b1b; font-size: 7.3pt; }
    .col-copy { text-align: center; font-weight: 700; color: #334155; }
    .col-check { text-align: center; }
    .st-done { font-weight: 700; color: #047857; }
    .st-pending { font-weight: 700; color: #475569; }
    .st-note { margin-top: 2px; font-style: italic; color: #475569; text-align: left; font-size: 7.2pt; }
    .section-heading {
      margin: 10px 0 4px;
      font-size: 9.5pt;
      font-weight: 800;
      color: #991b1b;
      text-transform: uppercase;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1 class="doc-title">PANDUAN ALUR &amp; AMBANG BATAS PENANGANAN PERKARA (KUHAP 2025)</h1>
    <p class="doc-subtitle">Skenario: ${escapeHtml(meta.scenarioLabel)} | Satreskrim Polres Kolaka Timur</p>
  </div>

  <table class="meta-table">
    <tbody>
      <tr>
        <td class="meta-label">Nomor LP</td>
        <td class="meta-val">${escapeHtml(meta.noLp)}</td>
        <td class="meta-label">Mulai (T0)</td>
        <td class="meta-val">${escapeHtml(meta.t0Label)}</td>
      </tr>
      <tr>
        <td class="meta-label">Perkara / Pasal</td>
        <td class="meta-val">${escapeHtml(meta.tindakPidana)}</td>
        <td class="meta-label">Penyidik Penangan</td>
        <td class="meta-val">${escapeHtml(meta.penyidik)}</td>
      </tr>
      <tr>
        <td class="meta-label">Pelapor / Korban</td>
        <td class="meta-val">${escapeHtml(meta.pelapor)}</td>
        <td class="meta-label">Terlapor / Tersangka</td>
        <td class="meta-val">${escapeHtml(meta.terlapor)}</td>
      </tr>
      <tr>
        <td class="meta-label">Progres Ceklis</td>
        <td class="meta-val">${meta.progress.completedCount} / ${meta.progress.totalCount} Langkah (${meta.progress.percent}%)</td>
        <td class="meta-label">Tanggal Cetak</td>
        <td class="meta-val">${escapeHtml(meta.printedAt)}</td>
      </tr>
    </tbody>
  </table>

  <div class="deadline-grid">
    ${dlList
      .map(
        (dl) => `<div class="deadline-card">
          <div class="deadline-title">${escapeHtml(dl.title)}</div>
          <div class="deadline-val">${escapeHtml(dl.value || '-')}</div>
          <div class="deadline-sub">${escapeHtml(dl.subtitle || '')}</div>
        </div>`
      )
      .join('')}
  </div>

  ${renderHtmlTableSection(guideData?.steps || [], '')}
  ${extraBlocks
    .map((blk, i) =>
      renderHtmlTableSection(
        blk?.steps || [],
        `TAMBAHAN TERSANGKA #${i + 1}: ${blk?.suspectName || 'Tersangka Baru'}`
      )
    )
    .join('')}
</body>
</html>`;
}

/**
 * Memicu dialog cetak / simpan PDF F4 Portrait (window.open dengan fallback hidden iframe).
 */
export function exportCaseHandlingGuidePdf(caseItem = {}, guideData = {}) {
  const htmlContent = generateCaseHandlingGuidePdfHtml(caseItem, guideData);
  const noLp = caseItem?.nomor_lp || caseItem?.no_lp || 'Perkara';
  const docTitle = `Panduan Alur Penanganan Perkara - ${noLp}`;

  try {
    const printWindow = window.open('', '_blank', 'width=940,height=1020');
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
    console.warn('Popup cetak diblokir, beralih ke fallback iframe:', err);
  }

  try {
    const iframe = document.createElement('iframe');
    iframe.title = 'Cetak Panduan Alur Penanganan Perkara';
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
    console.error('Gagal mencetak PDF Panduan Alur:', fallbackErr);
    alert('Gagal memicu dialog cetak PDF.');
  }
}
