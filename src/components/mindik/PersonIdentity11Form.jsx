import React, { useMemo, useState } from 'react';
import { buildPerson11Tags, normalizeSubjectRecord } from '../../services/mindikGenerator';

const STANDARD_11_FIELDS = [
  { keyPrefix: 'NAMA', label: 'Nama Lengkap', type: 'text', placeholder: 'Nama lengkap sesuai KTP/identitas' },
  { keyPrefix: 'NIK', label: 'NIK / No. Identitas', type: 'text', placeholder: '16 digit NIK' },
  { keyPrefix: 'KEWARGANEGARAAN', label: 'Kewarganegaraan', type: 'text', placeholder: 'Indonesia' },
  {
    keyPrefix: 'JENIS_KELAMIN',
    label: 'Jenis Kelamin',
    type: 'select',
    options: ['Laki-laki', 'Perempuan']
  },
  { keyPrefix: 'TTL', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Contoh: Kolaka, 15 Agustus 1994' },
  { keyPrefix: 'UMUR', label: 'Umur', type: 'text', placeholder: 'Contoh: 32 Tahun' },
  { keyPrefix: 'PEKERJAAN', label: 'Pekerjaan', type: 'text', placeholder: 'Contoh: Wiraswasta / Petani / PNS' },
  { keyPrefix: 'PENDIDIKAN', label: 'Pendidikan Terakhir', type: 'text', placeholder: 'Contoh: SMA / S1' },
  { keyPrefix: 'AGAMA', label: 'Agama', type: 'text', placeholder: 'Islam / Kristen / Hindu / Buddha' },
  {
    keyPrefix: 'STATUS_KAWIN',
    label: 'Status Perkawinan',
    type: 'select',
    options: ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati']
  },
  { keyPrefix: 'ALAMAT', label: 'Alamat Lengkap', type: 'text', placeholder: 'Desa/Kelurahan, Kecamatan, Kabupaten', fullWidth: true }
];

function buildCasePelaporFallback(currentCase) {
  if (!currentCase || typeof currentCase !== 'object') return null;
  const refs = currentCase.references && typeof currentCase.references === 'object' ? currentCase.references : {};
  const t5 = refs.penghentianRj && typeof refs.penghentianRj === 'object' ? refs.penghentianRj : {};
  const nama = currentCase.nama_pelapor || currentCase.pelapor_name || currentCase.pelapor || '';
  if (!nama || nama === '-') return null;
  return {
    nama,
    nik: currentCase.pelapor_nik || refs.pelapor_nik || '',
    kewarganegaraan: currentCase.pelapor_kewarganegaraan || refs.pelapor_kewarganegaraan || 'Indonesia',
    jenis_kelamin: currentCase.pelapor_jk || currentCase.pelapor_jenis_kelamin || refs.pelapor_jk || t5.JENIS_KELAMIN_PELAPOR || '',
    ttl: currentCase.pelapor_ttl || refs.pelapor_ttl || t5.TTL_PELAPOR || '',
    umur: currentCase.pelapor_umur || refs.pelapor_umur || '',
    pekerjaan: currentCase.pelapor_pekerjaan || refs.pelapor_pekerjaan || t5.PEKERJAAN_PELAPOR || '',
    pendidikan: currentCase.pelapor_pendidikan || refs.pelapor_pendidikan || '',
    agama: currentCase.pelapor_agama || refs.pelapor_agama || 'Islam',
    status_kawin: currentCase.pelapor_status_kawin || currentCase.pelapor_status_pernikahan || refs.pelapor_status_kawin || '',
    alamat: currentCase.pelapor_alamat || refs.pelapor_alamat || t5.ALAMAT_PELAPOR || currentCase.locus || ''
  };
}

/**
 * Komponen form reusable untuk menginput 11 butir identitas pihak
 * ({NAMA/NIK/KEWARGANEGARAAN/JENIS_KELAMIN/TTL/UMUR/PEKERJAAN/PENDIDIKAN/AGAMA/STATUS_KAWIN/ALAMAT}_${suffix})
 * pada kelompok dokumen Tahap 6, 7, dan 8, dilengkapi bar pintas 1-klik "Salin Identitas Pihak".
 */
export default function PersonIdentity11Form({
  suffix = 'KORBAN',
  title = 'Identitas Pihak (11 Butir)',
  badge = '',
  accentColor = 'rgba(56, 189, 248, 0.32)',
  formValues = {},
  onChangeField,
  onBatchPopulate,
  subjectPool = [],
  poolLabel = '-- Pilih dari Data Perkara --',
  allCaseSubjects = null,
  activeSuspect = null,
  currentCase = null
}) {
  const [copyFeedback, setCopyFeedback] = useState('');
  const cleanSuffix = String(suffix || '').toUpperCase().trim();
  const safePool = useMemo(() => (Array.isArray(subjectPool) ? subjectPool : []), [subjectPool]);

  const resolvedPelaporSource = useMemo(() => {
    const fallbackCasePel = buildCasePelaporFallback(currentCase);
    const firstPoolPel = (Array.isArray(allCaseSubjects?.pelapor) && allCaseSubjects.pelapor[0]) || null;
    if (firstPoolPel && fallbackCasePel) {
      const merged = { ...fallbackCasePel };
      Object.entries(firstPoolPel).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim() !== '-') {
          merged[k] = v;
        }
      });
      return merged;
    }
    return firstPoolPel || fallbackCasePel || null;
  }, [allCaseSubjects, currentCase]);

  const resolvedSuspectSource = useMemo(() => {
    const tskList = Array.isArray(allCaseSubjects?.tersangka) ? allCaseSubjects.tersangka : [];
    const tlpList = Array.isArray(allCaseSubjects?.terlapor) ? allCaseSubjects.terlapor : [];
    const base = activeSuspect || tskList[0] || tlpList[0] || null;
    if (!base) return null;
    const baseId = base.id ? String(base.id).trim() : '';
    const baseName = String(base.nama || base.name || '').trim().toLowerCase();
    const enrichedMatch = [...tskList, ...tlpList].find((cand) => {
      if (!cand) return false;
      if (baseId && cand.id && String(cand.id).trim() === baseId) return true;
      const cName = String(cand.nama || cand.name || '').trim().toLowerCase();
      return Boolean(baseName && cName && cName === baseName);
    });
    if (!enrichedMatch) return base;
    const merged = { ...enrichedMatch };
    Object.entries(base).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim() !== '-') {
        merged[k] = v;
      }
    });
    return merged;
  }, [allCaseSubjects, activeSuspect]);

  const resolvedSaksiList = useMemo(() => {
    const fromSubjects = Array.isArray(allCaseSubjects?.saksi) ? allCaseSubjects.saksi : [];
    if (fromSubjects.length > 0) return fromSubjects;
    return safePool.filter((item) => item && (item._category === 'SAKSI' || item.status === 'saksi'));
  }, [allCaseSubjects, safePool]);

  const applyPersonSource = (rawPersonObj, sourceDesc) => {
    if (!rawPersonObj || typeof rawPersonObj !== 'object') return;
    const norm = normalizeSubjectRecord(rawPersonObj, 0, cleanSuffix) || rawPersonObj;
    const tags11 = buildPerson11Tags(norm, cleanSuffix);
    if (cleanSuffix === 'SAKSI') {
      tags11.SAKSI_NAMA = tags11.NAMA_SAKSI || '';
      tags11.KERJA_SAKSI = tags11.PEKERJAAN_SAKSI || '';
      tags11.SAKSI_PEKERJAAN = tags11.PEKERJAAN_SAKSI || '';
      tags11.SAKSI_ALAMAT = tags11.ALAMAT_SAKSI || '';
      tags11.SAKSI_TTL = tags11.TTL_SAKSI || '';
      tags11.SAKSI_NIK = tags11.NIK_SAKSI || '';
    }
    if (onBatchPopulate) {
      onBatchPopulate(tags11);
    } else if (onChangeField) {
      Object.entries(tags11).forEach(([k, v]) => onChangeField(k, v));
    }
    const personName = tags11[`NAMA_${cleanSuffix}`] || norm.nama || '';
    setCopyFeedback(personName ? `Disalin dari ${sourceDesc}: ${personName}` : `Disalin dari ${sourceDesc}`);
  };

  const handlePickFromPool = (uid, listSource, sourceDesc) => {
    if (!uid) return;
    const found = listSource.find((item) => String(item?._uid || item?.id || item?.nama || '') === String(uid));
    if (!found) return;
    applyPersonSource(found, sourceDesc);
  };

  const pelaporBtnTitle = resolvedPelaporSource?.nama
    ? `Salin identitas Pelapor (${resolvedPelaporSource.nama})`
    : 'Data pelapor belum tersedia di perkara aktif';
  const suspectBtnTitle = resolvedSuspectSource?.nama
    ? `Salin identitas Tersangka aktif (${resolvedSuspectSource.nama})`
    : 'Data tersangka aktif belum tersedia';

  return (
    <div
      style={{
        padding: '12px',
        borderRadius: '8px',
        background: '#0B0E14',
        border: `1px solid ${accentColor}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
            {title}
          </span>
          {badge && (
            <span
              className="mono"
              style={{
                fontSize: '9.5px',
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: '999px',
                background: 'rgba(148, 163, 184, 0.14)',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                color: '#CBD5E1'
              }}
            >
              {badge}
            </span>
          )}
        </div>

        {safePool.length > 0 && cleanSuffix === 'PENGUASA' && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) {
                handlePickFromPool(e.target.value, safePool, 'Subjek Perkara');
              }
            }}
            className="form-select"
            style={{
              fontSize: '11px',
              padding: '3px 8px',
              maxWidth: '220px',
              background: '#161D2A',
              borderColor: 'rgba(148, 163, 184, 0.3)',
              color: '#E2E8F0'
            }}
          >
            <option value="">{poolLabel}</option>
            {safePool.map((item, idx) => (
              <option key={item._uid || item.id || idx} value={item._uid || item.id || item.nama || ''}>
                {item.nama_lengkap || item.nama || `Pihak ${idx + 1}`}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Bar Pintas 1-Klik: Salin Identitas Pihak */}
      <div
        style={{
          padding: '8px 10px',
          borderRadius: '7px',
          background: '#11161F',
          border: '1px dashed rgba(148, 163, 184, 0.28)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '6px'
        }}
      >
        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginRight: '4px' }}>
          Salin Identitas Pihak:
        </span>
        <button
          type="button"
          disabled={!resolvedPelaporSource}
          title={pelaporBtnTitle}
          onClick={() => applyPersonSource(resolvedPelaporSource, 'Pelapor')}
          style={{
            fontSize: '10.5px',
            fontWeight: 700,
            padding: '4px 9px',
            borderRadius: '6px',
            border: '1px solid rgba(245, 158, 11, 0.42)',
            background: resolvedPelaporSource ? 'rgba(245, 158, 11, 0.14)' : 'rgba(30, 41, 59, 0.4)',
            color: resolvedPelaporSource ? '#FDE68A' : '#64748B',
            cursor: resolvedPelaporSource ? 'pointer' : 'not-allowed'
          }}
        >
          Salin dari Pelapor
        </button>

        <button
          type="button"
          disabled={!resolvedSuspectSource}
          title={suspectBtnTitle}
          onClick={() => applyPersonSource(resolvedSuspectSource, 'Tersangka Aktif')}
          style={{
            fontSize: '10.5px',
            fontWeight: 700,
            padding: '4px 9px',
            borderRadius: '6px',
            border: '1px solid rgba(244, 63, 94, 0.42)',
            background: resolvedSuspectSource ? 'rgba(244, 63, 94, 0.14)' : 'rgba(30, 41, 59, 0.4)',
            color: resolvedSuspectSource ? '#FDA4AF' : '#64748B',
            cursor: resolvedSuspectSource ? 'pointer' : 'not-allowed'
          }}
        >
          Salin dari Tersangka Aktif
        </button>

        <select
          value=""
          disabled={resolvedSaksiList.length === 0}
          onChange={(e) => {
            if (e.target.value) {
              handlePickFromPool(e.target.value, resolvedSaksiList, 'Daftar Saksi Perkara');
            }
          }}
          className="form-select"
          aria-label="Pilih dari Daftar Saksi Perkara"
          style={{
            fontSize: '10.5px',
            padding: '4px 8px',
            minWidth: '195px',
            maxWidth: '250px',
            background: '#161D2A',
            borderColor: 'rgba(56, 189, 248, 0.35)',
            color: resolvedSaksiList.length > 0 ? '#BAE6FD' : '#64748B'
          }}
        >
          <option value="">
            {resolvedSaksiList.length > 0
              ? '-- Pilih dari Daftar Saksi Perkara --'
              : '-- Belum Ada Saksi Perkara --'}
          </option>
          {resolvedSaksiList.map((sx, idx) => (
            <option key={sx._uid || sx.id || idx} value={sx._uid || sx.id || sx.nama || ''}>
              {sx.nama_lengkap || sx.nama || `Saksi ${idx + 1}`}
            </option>
          ))}
        </select>

        {copyFeedback && (
          <span style={{ fontSize: '10px', fontWeight: 600, color: '#6EE7B7', marginLeft: 'auto' }}>
            ✓ {copyFeedback}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {STANDARD_11_FIELDS.map((field) => {
          const fullKey = `${field.keyPrefix}_${cleanSuffix}`;
          const val = formValues[fullKey] ?? '';
          return (
            <div key={fullKey} className={field.fullWidth ? 'sm:col-span-2' : ''}>
              <label
                className="form-label"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  color: '#94A3B8',
                  marginBottom: '2px',
                  display: 'block'
                }}
              >
                {field.label}
              </label>

              {field.type === 'select' ? (
                <select
                  value={val}
                  onChange={(e) => onChangeField && onChangeField(fullKey, e.target.value)}
                  className="form-select"
                  style={{
                    width: '100%',
                    fontSize: '11.5px',
                    padding: '5px 8px',
                    background: '#11161F',
                    borderColor: 'rgba(148, 163, 184, 0.24)',
                    color: '#FFFFFF'
                  }}
                >
                  <option value="">-- Pilih --</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={val}
                  onChange={(e) => onChangeField && onChangeField(fullKey, e.target.value)}
                  placeholder={field.placeholder}
                  className="form-input"
                  style={{
                    width: '100%',
                    fontSize: '11.5px',
                    padding: '5px 8px',
                    background: '#11161F',
                    borderColor: 'rgba(148, 163, 184, 0.24)',
                    color: '#FFFFFF'
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Komponen reusable input / pemilih 2 Saksi Berita Acara
 * (termasuk NIK_SAKSI_1, NIK_SAKSI_2, & optional JABATAN_SAKSI_n).
 */
export function TwoWitnessBaCards({
  formValues = {},
  onChangeField,
  onSelectCaseWitness,
  saksiPool = [],
  includeJabatan = false,
  cardTitlePrefix = 'Saksi'
}) {
  const safeSaksiPool = Array.isArray(saksiPool) ? saksiPool : [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {[1, 2].map((slotNum) => {
        const fields = [
          { key: `NAMA_SAKSI_${slotNum}`, label: `Nama Saksi ${slotNum}`, ph: 'Nama lengkap saksi' },
          { key: `NIK_SAKSI_${slotNum}`, label: `NIK Saksi ${slotNum}`, ph: '16 digit NIK' },
          ...(includeJabatan
            ? [{ key: `JABATAN_SAKSI_${slotNum}`, label: `Jabatan Saksi ${slotNum}`, ph: 'Contoh: Kepala Lingkungan / Ketua RT / Polri' }]
            : []),
          { key: `TTL_SAKSI_${slotNum}`, label: 'Tempat / Tanggal Lahir', ph: 'Contoh: Kolaka, 12 Mei 1995' },
          { key: `PEKERJAAN_SAKSI_${slotNum}`, label: 'Pekerjaan', ph: 'Contoh: Polri / Wiraswasta' },
          { key: `KEWARGANEGARAAN_SAKSI_${slotNum}`, label: 'Kewarganegaraan', ph: 'Indonesia' },
          { key: `AGAMA_SAKSI_${slotNum}`, label: 'Agama', ph: 'Islam' },
          { key: `ALAMAT_SAKSI_${slotNum}`, label: 'Alamat', ph: 'Alamat lengkap domisili saksi' }
        ];

        return (
          <div
            key={slotNum}
            style={{
              padding: '12px',
              borderRadius: '8px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                {cardTitlePrefix} {slotNum} Berita Acara
              </span>
              {safeSaksiPool.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value && onSelectCaseWitness) {
                      onSelectCaseWitness(slotNum, e.target.value);
                    }
                  }}
                  className="form-select"
                  style={{ fontSize: '11px', padding: '2px 8px', maxWidth: '175px', background: '#161D2A', borderColor: 'rgba(148, 163, 184, 0.3)', color: '#E2E8F0' }}
                >
                  <option value="">-- Pilih dari Saksi Perkara --</option>
                  {safeSaksiPool.map((sx) => (
                    <option key={sx._uid || sx.id} value={sx._uid || sx.id}>
                      {sx.nama_lengkap || sx.nama}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {fields.map((sf) => (
              <div key={sf.key}>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>
                  {sf.label}
                </label>
                <input
                  type="text"
                  value={formValues[sf.key] ?? ''}
                  onChange={(e) => onChangeField && onChangeField(sf.key, e.target.value)}
                  placeholder={sf.ph}
                  className="form-input"
                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
