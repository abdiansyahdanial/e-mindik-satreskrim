import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const PROJECT_ROOT = process.cwd();
const MASTER_ROOT = 'D:\\Format tamplate mindik input website';
const SNAPSHOT_PATH = path.join(MASTER_ROOT, 'prod-templates-snapshot.json');
const DIFF_PATH = path.join(PROJECT_ROOT, 'docs', 'audit-122-dynamic-fields-diff.json');
const OUT_DIR = path.join(MASTER_ROOT, 'sql-update-prod');

if (!fs.existsSync(SNAPSHOT_PATH)) {
  throw new Error(`Snapshot Production tidak ditemukan: ${SNAPSHOT_PATH}`);
}

const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
const diffReport = JSON.parse(fs.readFileSync(DIFF_PATH, 'utf8'));

const snapByCode = new Map(snapshot.map((r) => [String(r.code || '').trim(), r]));
const diffByNomor = new Map(diffReport.templates.map((t) => [String(t.nomor).trim(), t]));

const P1_NOMORS = ['121', '122', '123', '105', '047', '049', '050'];
// 039 (id=166, SPRIN_PANJANG_HAN_40_KN_DAN_BA) sengaja DITAHAN dari P2 hasil verifikasi Langkah 0:
// TEMPAT_HAN_PU belum masuk isAutoChainedReferenceField di MindikGeneratorView.jsx sehingga mengubah
// TEMPAT_HAN -> TEMPAT_HAN_PU tanpa perubahan src/ akan memunculkan input duplikat tidak tersinkron
// di Field Tambahan dan berisiko menutupi input TEMPAT_PENAHANAN pada panel penahanan.
const P2_SAFE_NOMORS = ['002', '003', '004', '005', '006', '101', '102', '103', '108'];
const P2_HELD_NOMORS = ['039'];

const KORWAS_DEFAULTS = {
  NOMOR_SURAT: 'B/SPDP/..../I/RES.0.0./2026/Satreskrim',
  TANGGAL_SURAT: '',
  TEMPAT_SURAT: 'Tirawuta',
  TUJUAN_SURAT: 'KEPALA KEJAKSAAN NEGERI KOLAKA',
  ALAMAT_TUJUAN: 'Kolaka',
  SATKER_PPNS: '',
  NO_AKTA_PENDIRIAN_KORPORASI: '',
  TEMPAT_TGL_PENDIRIAN_KORPORASI: ''
};

const EXPECTED_FIELD_KEYS = ['id', 'field_key', 'field_type', 'field_label', 'is_required', 'default_value'];

function normalizeFieldShape(field, fallbackId, isKorwas) {
  const key = String(field.field_key || '').trim();
  const defaultVal =
    field.default_value !== undefined && field.default_value !== null && String(field.default_value) !== ''
      ? String(field.default_value)
      : (isKorwas && Object.prototype.hasOwnProperty.call(KORWAS_DEFAULTS, key)
          ? KORWAS_DEFAULTS[key]
          : String(field.default_value ?? ''));
  return {
    id: typeof field.id === 'number' ? field.id : fallbackId,
    field_key: key,
    field_type: String(field.field_type || 'text'),
    field_label: String(field.field_label || key),
    is_required: Boolean(field.is_required),
    default_value: defaultVal
  };
}

function escapeSqlLiteral(str) {
  return String(str).replace(/'/g, "''");
}

function toJsonbLiteral(obj) {
  const jsonStr = JSON.stringify(obj);
  // Pastikan JSON valid saat di-parse ulang
  JSON.parse(jsonStr);
  return `'${escapeSqlLiteral(jsonStr)}'::jsonb`;
}

function buildRowPlan(nomor, baseSyntheticId) {
  const diffItem = diffByNomor.get(nomor);
  if (!diffItem) throw new Error(`Nomor CSV ${nomor} tidak ditemukan di audit-122-dynamic-fields-diff.json`);
  const snapRow = snapByCode.get(diffItem.kode);
  if (!snapRow) throw new Error(`Kode ${diffItem.kode} tidak ditemukan di prod-templates-snapshot.json`);

  const isKorwas = ['121', '122', '123'].includes(nomor);
  const oldFields = Array.isArray(snapRow.dynamic_fields) ? snapRow.dynamic_fields : [];
  const newFields = (diffItem.field_usulan || []).map((f, idx) =>
    normalizeFieldShape(f, baseSyntheticId + idx + 1, isKorwas)
  );

  // Verifikasi setiap objek field baru mengikuti tepat 6 key Production
  for (const nf of newFields) {
    assert.deepEqual(Object.keys(nf), EXPECTED_FIELD_KEYS, `Struktur 6 key tidak sesuai pada ${nomor}:${diffItem.kode}`);
    assert.equal(typeof nf.id, 'number', `id field harus numerik pada ${nomor}:${diffItem.kode}`);
  }

  // Untuk baris yang hanya ubah default_value (105, 047, 049, 050) atau rename 1 key (101, 102, 103),
  // pastikan id field eksisting 100% dipertahankan.
  if (['105', '047', '049', '050', '101', '102', '103'].includes(nomor)) {
    const oldIds = oldFields.map((f) => f.id);
    const newIds = newFields.map((f) => f.id);
    assert.deepEqual(newIds, oldIds, `ID field eksisting harus dipertahankan pada ${nomor}:${diffItem.kode}`);
  }

  return {
    nomor,
    id: snapRow.id,
    code: snapRow.code,
    title: snapRow.title,
    oldFields,
    newFields,
    findings: diffItem.temuan_diff_production || []
  };
}

function buildUpdateTransactionSql({ title, subtitle, rows, extraComments = [] }) {
  const expectedCount = rows.length;
  const lines = [
    `-- ============================================================================`,
    `-- ${title}`,
    `-- ${subtitle}`,
    `-- Sumber verifikasi: prod-templates-snapshot.json & audit-122-dynamic-fields-diff.json`,
    `-- Dibuat: ${new Date().toISOString()}`,
    `-- Keamanan: transaksi atomik BEGIN..COMMIT, kunci ganda (id + code),`,
    `--           stale guard (dynamic_fields::jsonb = nilai_lama), dan ASSERT jumlah baris = ${expectedCount}.`,
    ...extraComments.map((c) => `-- ${c}`),
    `-- ============================================================================`,
    ``,
    `BEGIN;`,
    ``,
    `DO $$`,
    `DECLARE`,
    `  v_updated_total integer := 0;`,
    `  v_row_count integer := 0;`,
    `BEGIN`
  ];

  for (const r of rows) {
    lines.push(``);
    lines.push(`  -- [${r.nomor}] id=${r.id} | ${r.code} (${r.oldFields.length} -> ${r.newFields.length} fields)`);
    for (const f of r.findings) {
      lines.push(`  -- Catatan: ${f.replace(/\r?\n/g, ' ')}`);
    }
    lines.push(`  UPDATE public.document_templates`);
    lines.push(`  SET dynamic_fields = ${toJsonbLiteral(r.newFields)}`);
    lines.push(`  WHERE id = ${r.id}`);
    lines.push(`    AND code = '${escapeSqlLiteral(r.code)}'`);
    lines.push(`    AND dynamic_fields::jsonb = ${toJsonbLiteral(r.oldFields)};`);
    lines.push(`  GET DIAGNOSTICS v_row_count = ROW_COUNT;`);
    lines.push(`  IF v_row_count <> 1 THEN`);
    lines.push(`    RAISE EXCEPTION 'Stale guard gagal pada [${r.nomor}] id=${r.id} code=${escapeSqlLiteral(r.code)} (terdampak=%). Seluruh transaksi dibatalkan.', v_row_count;`);
    lines.push(`  END IF;`);
    lines.push(`  v_updated_total := v_updated_total + v_row_count;`);
  }

  lines.push(``);
  lines.push(`  IF v_updated_total <> ${expectedCount} THEN`);
  lines.push(`    RAISE EXCEPTION 'Total baris terdampak tidak sesuai: aktual=%, diharapkan=${expectedCount}. Transaksi dibatalkan.', v_updated_total;`);
  lines.push(`  END IF;`);
  lines.push(`  RAISE NOTICE 'BERHASIL: % baris public.document_templates diperbarui secara atomik.', v_updated_total;`);
  lines.push(`END $$;`);
  lines.push(``);
  lines.push(`COMMIT;`);
  lines.push(``);
  return lines.join('\n');
}

function buildRollbackSql(p1Rows, p2Rows) {
  const allRows = [...p1Rows, ...p2Rows];
  const expectedCount = allRows.length;
  const lines = [
    `-- ============================================================================`,
    `-- ROLLBACK UTUH METADATA PRODUCTION (P1: ${p1Rows.length} KODE + P2 AMAN: ${p2Rows.length} KODE = ${expectedCount} BARIS)`,
    `-- Sumber pemulihan persis: prod-templates-snapshot.json`,
    `-- Catatan: Nomor 039 (id=166, SPRIN_PANJANG_HAN_40_KN_DAN_BA) tidak diubah pada P2`,
    `--          sehingga tidak memerlukan rollback.`,
    `-- ============================================================================`,
    ``,
    `BEGIN;`,
    ``,
    `DO $$`,
    `DECLARE`,
    `  v_restored_total integer := 0;`,
    `  v_row_count integer := 0;`,
    `BEGIN`
  ];

  const emitSection = (label, sectionRows) => {
    lines.push(``);
    lines.push(`  -- ---- ${label} (${sectionRows.length} baris) ----`);
    for (const r of sectionRows) {
      lines.push(`  -- [${r.nomor}] id=${r.id} | ${r.code} (kembalikan ke ${r.oldFields.length} field snapshot semula)`);
      lines.push(`  UPDATE public.document_templates`);
      lines.push(`  SET dynamic_fields = ${toJsonbLiteral(r.oldFields)}`);
      lines.push(`  WHERE id = ${r.id}`);
      lines.push(`    AND code = '${escapeSqlLiteral(r.code)}';`);
      lines.push(`  GET DIAGNOSTICS v_row_count = ROW_COUNT;`);
      lines.push(`  IF v_row_count <> 1 THEN`);
      lines.push(`    RAISE EXCEPTION 'Rollback gagal menemukan baris [${r.nomor}] id=${r.id} code=${escapeSqlLiteral(r.code)} (rows=%).', v_row_count;`);
      lines.push(`  END IF;`);
      lines.push(`  v_restored_total := v_restored_total + v_row_count;`);
    }
  };

  emitSection('BAGIAN 1: ROLLBACK P1 WAJIB', p1Rows);
  emitSection('BAGIAN 2: ROLLBACK P2 PERAPIAN AMAN', p2Rows);

  lines.push(``);
  lines.push(`  IF v_restored_total <> ${expectedCount} THEN`);
  lines.push(`    RAISE EXCEPTION 'Total baris rollback tidak sesuai: aktual=%, diharapkan=${expectedCount}.', v_restored_total;`);
  lines.push(`  END IF;`);
  lines.push(`  RAISE NOTICE 'ROLLBACK BERHASIL: % baris dikembalikan persis ke snapshot awal.', v_restored_total;`);
  lines.push(`END $$;`);
  lines.push(``);
  lines.push(`COMMIT;`);
  lines.push(``);
  return lines.join('\n');
}

function buildVerifySelectSql(p1Rows, p2Rows, heldRows) {
  const allIds = [...p1Rows, ...p2Rows, ...heldRows].map((r) => r.id);
  const p1Ids = p1Rows.map((r) => r.id).join(', ');
  const p2Ids = p2Rows.map((r) => r.id).join(', ');
  const heldIds = heldRows.map((r) => r.id).join(', ');

  return [
    `-- ============================================================================`,
    `-- QUERY VERIFIKASI READ-ONLY PASCA-EKSEKUSI P1 & P2 (0 PERUBAHAN DATA)`,
    `-- Memeriksa 7 baris P1, 9 baris P2 aman, dan konfirmasi 1 baris P2 ditahan (039 id=166).`,
    `-- ============================================================================`,
    ``,
    `SELECT`,
    `  id,`,
    `  code,`,
    `  CASE`,
    `    WHEN id IN (${p1Ids}) THEN 'P1_WAJIB'`,
    `    WHEN id IN (${p2Ids}) THEN 'P2_PERAPIAN_AMAN'`,
    `    WHEN id IN (${heldIds}) THEN 'P2_DITAHAN_TIDAK_DIUBAH'`,
    `    ELSE 'LAINNYA'`,
    `  END AS kelompok,`,
    `  jsonb_array_length(dynamic_fields::jsonb) AS jumlah_field,`,
    `  (`,
    `    SELECT string_agg(elem->>'field_key', ', ')`,
    `    FROM jsonb_array_elements(dynamic_fields::jsonb) AS elem`,
    `  ) AS daftar_field_key,`,
    `  (`,
    `    SELECT elem->>'default_value'`,
    `    FROM jsonb_array_elements(dynamic_fields::jsonb) AS elem`,
    `    WHERE elem->>'field_key' = 'TUJUAN_SURAT'`,
    `    LIMIT 1`,
    `  ) AS default_tujuan_surat,`,
    `  (`,
    `    SELECT elem->>'default_value'`,
    `    FROM jsonb_array_elements(dynamic_fields::jsonb) AS elem`,
    `    WHERE elem->>'field_key' = 'TEMPAT_HAN'`,
    `    LIMIT 1`,
    `  ) AS default_tempat_han,`,
    `  md5(dynamic_fields::jsonb::text) AS dynamic_fields_md5`,
    `FROM public.document_templates`,
    `WHERE id IN (${allIds.join(', ')})`,
    `ORDER BY`,
    `  CASE`,
    `    WHEN id IN (${p1Ids}) THEN 1`,
    `    WHEN id IN (${p2Ids}) THEN 2`,
    `    ELSE 3`,
    `  END,`,
    `  id ASC;`,
    ``
  ].join('\n');
}

function validateGeneratedSql(filePath, expectedUpdates) {
  const sql = fs.readFileSync(filePath, 'utf8');
  const jsonbMatches = [...sql.matchAll(/'((?:[^']|'')*)'::jsonb/g)];
  assert.ok(jsonbMatches.length > 0, `${path.basename(filePath)} harus mengandung literal ::jsonb`);
  for (const m of jsonbMatches) {
    const rawInside = m[1];
    // Pastikan tidak ada kutip tunggal ganjil/tak ter-escape di dalam literal
    const strippedDoubles = rawInside.replace(/''/g, '');
    assert.ok(!strippedDoubles.includes("'"), `Ditemukan kutip tunggal tak ter-escape di ${path.basename(filePath)}`);
    const unescaped = rawInside.replace(/''/g, "'");
    const parsed = JSON.parse(unescaped);
    assert.ok(Array.isArray(parsed), `JSONB harus berupa array pada ${path.basename(filePath)}`);
  }
  const updateCount = (sql.match(/\bUPDATE\s+public\.document_templates\b/g) || []).length;
  assert.equal(updateCount, expectedUpdates, `Jumlah UPDATE pada ${path.basename(filePath)} harus ${expectedUpdates}`);
  assert.ok(sql.includes('BEGIN;') && sql.includes('COMMIT;'), `${path.basename(filePath)} harus dibungkus BEGIN..COMMIT`);
  return { file: filePath, updateCount, jsonbLiteralsValidated: jsonbMatches.length };
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const p1Rows = P1_NOMORS.map((n, i) => buildRowPlan(n, 1798200100000 + i * 100));
const p2Rows = P2_SAFE_NOMORS.map((n, i) => buildRowPlan(n, 1798200200000 + i * 100));
const heldRows = P2_HELD_NOMORS.map((n, i) => buildRowPlan(n, 1798200300000 + i * 100));

const p1Path = path.join(OUT_DIR, '01_update_p1_wajib_7_kode.sql');
const p2Path = path.join(OUT_DIR, '02_update_p2_perapian_10_kode.sql');
const rbPath = path.join(OUT_DIR, '99_rollback_p1_p2_17_kode.sql');
const verPath = path.join(OUT_DIR, '00_verify_after_update.sql');

fs.writeFileSync(
  p1Path,
  buildUpdateTransactionSql({
    title: 'MIGRASI METADATA PRODUCTION — P1 WAJIB (7 KODE)',
    subtitle: 'Kode: 121, 122, 123 (isi dynamic_fields kosong) + 105, 047, 049, 050 (koreksi default_value)',
    rows: p1Rows
  }),
  'utf8'
);

fs.writeFileSync(
  p2Path,
  buildUpdateTransactionSql({
    title: 'MIGRASI METADATA PRODUCTION — P2 PERAPIAN AMAN (9 KODE; 039 DITAHAN)',
    subtitle: 'Kode aman: 002, 003, 004, 005, 006, 101, 102, 103, 108',
    rows: p2Rows,
    extraComments: [
      'KEPUTUSAN LANGKAH 0: 039 (id=166, SPRIN_PANJANG_HAN_40_KN_DAN_BA) SENGAJA DIKELUARKAN dari file ini.',
      'Alasan: TEMPAT_HAN_PU tidak terdaftar di isAutoChainedReferenceField (MindikGeneratorView.jsx),',
      'sehingga mengubah TEMPAT_HAN -> TEMPAT_HAN_PU akan memunculkan input duplikat tidak tersinkron di Field Tambahan.'
    ]
  }),
  'utf8'
);

fs.writeFileSync(rbPath, buildRollbackSql(p1Rows, p2Rows), 'utf8');
fs.writeFileSync(verPath, buildVerifySelectSql(p1Rows, p2Rows, heldRows), 'utf8');

const validations = [
  validateGeneratedSql(p1Path, p1Rows.length),
  validateGeneratedSql(p2Path, p2Rows.length),
  validateGeneratedSql(rbPath, p1Rows.length + p2Rows.length)
];

const verifySqlText = fs.readFileSync(verPath, 'utf8');
assert.ok(!/\b(UPDATE|INSERT|DELETE)\b/i.test(verifySqlText), '00_verify_after_update.sql wajib murni SELECT read-only');

console.log(JSON.stringify({
  outDir: OUT_DIR,
  p1Count: p1Rows.length,
  p2SafeCount: p2Rows.length,
  p2Held: heldRows.map((r) => `${r.nomor}:${r.code} (id=${r.id})`),
  rollbackCount: p1Rows.length + p2Rows.length,
  validations,
  verifySqlReadOnly: true
}, null, 2));
