import React, { useEffect, useMemo } from 'react';
import { Plus, Trash2, Shield, User, FileCheck2, Clock, AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  toIsoDateString,
  formatTanggalIndonesia,
  formatJamPolri,
  buildWaktuBATags,
  formatJabatanPenyidikTitleCase,
  resolveJabatanPenyidikByPangkat,
  normalizeSubjectRecord,
  extractCaseBaSitaList,
  getSubmittedBaSitaIds,
  evaluateBaSitaDeadline,
  formatGabunganLokasiSita,
  stripLeadingEvidenceNumber,
  PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
  PENYITAAN_POLRI_DEFAULT_ALAMAT
} from '../../services/mindikGenerator';
import { MindikDatePicker } from './MindikDatePicker';
import { MindikTimePicker } from './MindikTimePicker';

const PIHAK_9_FIELDS = [
  { key: 'NAMA', label: 'Nama Lengkap', type: 'text', placeholder: 'Nama lengkap sesuai identitas' },
  { key: 'NIK', label: 'NIK / No. Identitas', type: 'text', placeholder: '16 digit NIK' },
  { key: 'JK', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
  { key: 'TTL', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Contoh: Kolaka Timur, 12 Mei 1992' },
  { key: 'PEKERJAAN', label: 'Pekerjaan', type: 'text', placeholder: 'Contoh: Petani / Wiraswasta / Karyawan' },
  { key: 'KEWARGANEGARAAN', label: 'Kewarganegaraan', type: 'text', placeholder: 'Indonesia' },
  { key: 'PENDIDIKAN', label: 'Pendidikan Terakhir', type: 'text', placeholder: 'Contoh: SMA / S1' },
  { key: 'AGAMA', label: 'Agama', type: 'text', placeholder: 'Islam / Kristen / Hindu / Buddha' },
  { key: 'ALAMAT', label: 'Alamat Lengkap', type: 'text', placeholder: 'Desa/Kelurahan, Kecamatan, Kabupaten', fullWidth: true }
];

function extractSubjectTo9Map(subj, suffix) {
  if (!subj || typeof subj !== 'object') return {};
  const norm = normalizeSubjectRecord(subj, 0, 'Subjek') || subj;
  const s = String(suffix || 'PIHAK_SITA').toUpperCase();
  return {
    [`NAMA_${s}`]: norm.nama || subj.nama || '',
    [`NIK_${s}`]: norm.nik && norm.nik !== '-' ? norm.nik : (subj.nik || ''),
    [`JK_${s}`]: norm.jenis_kelamin || subj.jenis_kelamin || 'Laki-laki',
    [`TTL_${s}`]: norm.ttl || subj.ttl || '',
    [`PEKERJAAN_${s}`]: norm.pekerjaan || subj.pekerjaan || '',
    [`KEWARGANEGARAAN_${s}`]: norm.kewarganegaraan || subj.kewarganegaraan || 'Indonesia',
    [`PENDIDIKAN_${s}`]: norm.pendidikan || subj.pendidikan || '',
    [`AGAMA_${s}`]: norm.agama || subj.agama || 'Islam',
    [`ALAMAT_${s}`]: norm.alamat || subj.alamat || ''
  };
}

function normalizeSubjectMatchName(val) {
  const s = String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s;
}

function normalizeSubjectMatchNik(val) {
  const s = String(val || '').trim();
  return (!s || s === '-' || s === 'null' || s === 'undefined') ? '' : s;
}

function isSubjectInCategoryList(subj, list = []) {
  if (!subj || typeof subj !== 'object' || !Array.isArray(list) || list.length === 0) return false;
  const sUid = String(subj._uid || '').trim();
  const sId = String(subj.id || '').trim();
  const sNik = normalizeSubjectMatchNik(subj.nik || subj.no_identitas);
  const sName = normalizeSubjectMatchName(subj.nama || subj.nama_lengkap || subj.name);
  return list.some((item) => {
    if (!item || typeof item !== 'object') return false;
    if (item === subj) return true;
    if (sUid && item._uid && String(item._uid).trim() === sUid) return true;
    if (sId && item.id && String(item.id).trim() === sId) return true;
    const iNik = normalizeSubjectMatchNik(item.nik || item.no_identitas);
    if (sNik && iNik && sNik === iNik) return true;
    const iName = normalizeSubjectMatchName(item.nama || item.nama_lengkap || item.name);
    if (sName && iName && sName === iName) return true;
    return false;
  });
}

function resolveSubjectPeranSita(subj, allCaseSubjects = {}) {
  if (!subj || typeof subj !== 'object') return 'Saksi';
  const cat = String(subj._category || '').toUpperCase().trim();
  const status = String(subj.status || '').toLowerCase().trim();
  const catLabel = String(subj._categoryLabel || '').toLowerCase().trim();

  if (
    isSubjectInCategoryList(subj, allCaseSubjects.tersangka) ||
    cat === 'TERSANGKA' ||
    status === 'tersangka' ||
    catLabel === 'tersangka'
  ) {
    return 'Tersangka';
  }
  if (
    isSubjectInCategoryList(subj, allCaseSubjects.pelapor) ||
    cat === 'PELAPOR' ||
    cat === 'KORBAN' ||
    status === 'pelapor' ||
    status === 'korban' ||
    catLabel.includes('pelapor') ||
    catLabel.includes('korban')
  ) {
    return 'Korban';
  }
  if (
    isSubjectInCategoryList(subj, allCaseSubjects.saksi) ||
    cat === 'SAKSI' ||
    status === 'saksi' ||
    catLabel === 'saksi'
  ) {
    return 'Saksi';
  }
  return 'Saksi';
}

function getSubjectRoleBadgeLabel(subj, allCaseSubjects = {}) {
  const resolvedRole = resolveSubjectPeranSita(subj, allCaseSubjects);
  const cat = String(subj?._category || '').toUpperCase().trim();
  if (resolvedRole === 'Saksi' && (cat === 'TERLAPOR' || isSubjectInCategoryList(subj, allCaseSubjects.terlapor))) {
    return 'Terlapor';
  }
  return resolvedRole;
}

function buildSubjectDropdownPool(roleSubjectPool = [], allCaseSubjects = {}) {
  const candidates = [
    ...(Array.isArray(roleSubjectPool) ? roleSubjectPool : []),
    ...(Array.isArray(allCaseSubjects.tersangka) ? allCaseSubjects.tersangka : []),
    ...(Array.isArray(allCaseSubjects.terlapor) ? allCaseSubjects.terlapor : []),
    ...(Array.isArray(allCaseSubjects.saksi) ? allCaseSubjects.saksi : []),
    ...(Array.isArray(allCaseSubjects.pelapor) ? allCaseSubjects.pelapor : []),
    ...(Array.isArray(allCaseSubjects.all) ? allCaseSubjects.all : [])
  ];
  const deduped = [];
  const seenUids = new Set();
  const seenRefs = new Set();
  candidates.forEach((subj) => {
    if (!subj || typeof subj !== 'object') return;
    if (seenRefs.has(subj)) return;
    const uid = String(subj._uid || '').trim();
    if (uid && seenUids.has(uid)) return;
    seenRefs.add(subj);
    if (uid) seenUids.add(uid);
    deduped.push(subj);
  });
  return deduped;
}

function normalizeEvidenceRowsForForm(rawVal) {
  if (Array.isArray(rawVal)) {
    const mapped = rawVal.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        return String(item.URAIAN_BARANG || item.uraian_barang || item.uraian || item.nama || '');
      }
      return '';
    });
    return mapped.length > 0 ? mapped : [''];
  }
  if (typeof rawVal === 'string' && rawVal.trim()) {
    const lines = rawVal.split(/\r?\n/);
    return lines.length > 0 ? lines : [''];
  }
  return [''];
}

function getDeadlineBadgeStyle(status) {
  if (status === 'OVERDUE') {
    return {
      background: 'rgba(239, 68, 68, 0.16)',
      border: '1px solid rgba(239, 68, 68, 0.45)',
      color: '#FCA5A5'
    };
  }
  if (status === 'DUE_TODAY') {
    return {
      background: 'rgba(245, 158, 11, 0.16)',
      border: '1px solid rgba(245, 158, 11, 0.45)',
      color: '#FDE68A'
    };
  }
  return {
    background: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.42)',
    color: '#6EE7B7'
  };
}

export default function PenyitaanFormPanel({
  penyitaanUiCfg,
  currentTemplate,
  currentCase,
  activeCaseDocs = [],
  allCaseSubjects = { pelapor: [], saksi: [], terlapor: [], tersangka: [], all: [] },
  directoryInvestigatorsList = [],
  formValues = {},
  handleInputChange,
  handleBatchInputChange
}) {
  const isDocActive = Boolean(penyitaanUiCfg?.isPenyitaanS17Doc);
  const baSitaList = useMemo(
    () => extractCaseBaSitaList(activeCaseDocs, currentCase),
    [activeCaseDocs, currentCase]
  );
  const submittedInfo = useMemo(
    () => getSubmittedBaSitaIds(activeCaseDocs, currentCase),
    [activeCaseDocs, currentCase]
  );

  // Auto-pilih arsip BA Penyitaan terbaru saat membuka STP (S-17.1) bila belum terpilih
  useEffect(() => {
    if (!penyitaanUiCfg?.isStp || baSitaList.length === 0) return;
    const currentSrcId = String(formValues.SOURCE_BA_SITA_ID || '').trim();
    const matched = baSitaList.find((b) => b.ba_sita_id === currentSrcId || b.doc_id === currentSrcId);
    if (!matched) {
      const latest = baSitaList[baSitaList.length - 1];
      if (!latest) return;
      handleBatchInputChange({
        SOURCE_BA_SITA_ID: latest.ba_sita_id,
        TANGGAL_SURAT: latest.tanggal_sita_iso || formValues.TANGGAL_SURAT || '',
        TEMPAT_SURAT: latest.tempat_surat || formValues.TEMPAT_SURAT || 'Tirawuta',
        LOKASI_SITA: latest.lokasi_sita || '',
        PERAN_PIHAK_SITA: latest.peran_pihak_sita || 'Saksi',
        NAMA_PIHAK_SITA: latest.pihak_sita.nama,
        NIK_PIHAK_SITA: latest.pihak_sita.nik,
        JK_PIHAK_SITA: latest.pihak_sita.jenis_kelamin,
        TTL_PIHAK_SITA: latest.pihak_sita.ttl,
        PEKERJAAN_PIHAK_SITA: latest.pihak_sita.pekerjaan,
        KEWARGANEGARAAN_PIHAK_SITA: latest.pihak_sita.kewarganegaraan,
        PENDIDIKAN_PIHAK_SITA: latest.pihak_sita.pendidikan,
        AGAMA_PIHAK_SITA: latest.pihak_sita.agama,
        ALAMAT_PIHAK_SITA: latest.pihak_sita.alamat,
        NAMA_SAKSI_1: latest.saksi_1.nama,
        PEKERJAAN_SAKSI_1: latest.saksi_1.pekerjaan,
        ALAMAT_SAKSI_1: latest.saksi_1.alamat,
        NAMA_SAKSI_2: latest.saksi_2.nama,
        PEKERJAAN_SAKSI_2: latest.saksi_2.pekerjaan,
        ALAMAT_SAKSI_2: latest.saksi_2.alamat,
        ...(latest.penyidik_pelaksana?.nama ? {
          PENYIDIK_PENANGAN_ID: latest.penyidik_pelaksana.id || '',
          PENYIDIK_PENANGAN_NAMA: latest.penyidik_pelaksana.nama,
          PENYIDIK_PENANGAN_PANGKAT: latest.penyidik_pelaksana.pangkat || '',
          PENYIDIK_PENANGAN_NRP: latest.penyidik_pelaksana.nrp || '',
          PENYIDIK_PENANGAN_JABATAN: formatJabatanPenyidikTitleCase(latest.penyidik_pelaksana.jabatan || ''),
          PENYIDIK_PENANGAN_NO_HP: latest.penyidik_pelaksana.no_hp || ''
        } : {}),
        BARANG_BUKTI_SITA: [...latest.barang_bukti_sita]
      });
    }
  }, [penyitaanUiCfg?.isStp, baSitaList, formValues.SOURCE_BA_SITA_ID]);

  // Auto-centang BA Penyitaan yang belum diajukan saat membuka S-17.3 bila state belum diinisialisasi
  useEffect(() => {
    if (!penyitaanUiCfg?.isPersetujuanKpn || baSitaList.length === 0) return;
    if (Array.isArray(formValues.SELECTED_BA_SITA_IDS)) return;
    const unsubmittedIds = baSitaList
      .filter((b) => !submittedInfo.submittedIds.has(b.ba_sita_id))
      .map((b) => b.ba_sita_id);
    const defaultIds = unsubmittedIds.length > 0 ? unsubmittedIds : [baSitaList[baSitaList.length - 1].ba_sita_id];
    const firstBa = baSitaList.find((b) => defaultIds.includes(b.ba_sita_id)) || baSitaList[0];
    const patch = {
      SELECTED_BA_SITA_IDS: defaultIds
    };
    if (!formValues.NAMA_SAKSI_DASAR && firstBa?.pihak_sita?.nama) {
      patch.NAMA_SAKSI_DASAR = firstBa.pihak_sita.nama;
      patch.NIK_SAKSI_DASAR = firstBa.pihak_sita.nik;
      patch.JK_SAKSI_DASAR = firstBa.pihak_sita.jenis_kelamin;
      patch.TTL_SAKSI_DASAR = firstBa.pihak_sita.ttl;
      patch.PEKERJAAN_SAKSI_DASAR = firstBa.pihak_sita.pekerjaan;
      patch.KEWARGANEGARAAN_SAKSI_DASAR = firstBa.pihak_sita.kewarganegaraan;
      patch.PENDIDIKAN_SAKSI_DASAR = firstBa.pihak_sita.pendidikan;
      patch.AGAMA_SAKSI_DASAR = firstBa.pihak_sita.agama;
      patch.ALAMAT_SAKSI_DASAR = firstBa.pihak_sita.alamat;
    }
    handleBatchInputChange(patch);
  }, [penyitaanUiCfg?.isPersetujuanKpn, baSitaList, submittedInfo.submittedIds, formValues.SELECTED_BA_SITA_IDS]);

  if (!isDocActive) return null;

  const inputStyle = {
    width: '100%',
    fontSize: '11.5px',
    padding: '5px 8px',
    background: '#11161F',
    borderColor: 'rgba(148, 163, 184, 0.24)',
    color: '#FFFFFF'
  };

  // ===========================================================================
  // MODE 1: BA_PENYITAAN (S-17.2)
  // ===========================================================================
  if (penyitaanUiCfg.isBaPenyitaan) {
    const peranAktif = formValues.PERAN_PIHAK_SITA || 'Saksi';
    const roleSubjectPool =
      peranAktif === 'Tersangka'
        ? [...(allCaseSubjects.tersangka || []), ...(allCaseSubjects.terlapor || [])]
        : peranAktif === 'Korban'
          ? (allCaseSubjects.pelapor || [])
          : (allCaseSubjects.saksi || []);
    const subjectDropdownPool = buildSubjectDropdownPool(roleSubjectPool, allCaseSubjects);

    const effSitaIso = toIsoDateString(formValues.TANGGAL_SITA_ISO || formValues.TANGGAL_SURAT) || '';
    const effJamSita = formValues.JAM_BA_SITA || '10.00';
    const waktuPreview = buildWaktuBATags(effSitaIso, effJamSita, 'BA_SITA', formValues.TANGGAL_SURAT);
    const bbRows = normalizeEvidenceRowsForForm(formValues.BARANG_BUKTI_SITA);
    const nonEmptyBbCount = bbRows.filter((r) => stripLeadingEvidenceNumber(r).length > 0).length;

    const handleResetForNewBa = () => {
      handleBatchInputChange({
        PERAN_PIHAK_SITA: 'Saksi',
        PIHAK_SITA_ID: '',
        NAMA_PIHAK_SITA: '',
        NIK_PIHAK_SITA: '',
        JK_PIHAK_SITA: 'Laki-laki',
        TTL_PIHAK_SITA: '',
        PEKERJAAN_PIHAK_SITA: '',
        KEWARGANEGARAAN_PIHAK_SITA: 'Indonesia',
        PENDIDIKAN_PIHAK_SITA: '',
        AGAMA_PIHAK_SITA: 'Islam',
        ALAMAT_PIHAK_SITA: '',
        LOKASI_SITA: currentCase?.locus || '',
        BARANG_BUKTI_SITA: [''],
        SAKSI_1_TIPE: 'polri',
        SAKSI_1_PERSONEL_ID: '',
        NAMA_SAKSI_1: '',
        PEKERJAAN_SAKSI_1: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
        ALAMAT_SAKSI_1: PENYITAAN_POLRI_DEFAULT_ALAMAT,
        SAKSI_2_TIPE: 'polri',
        SAKSI_2_PERSONEL_ID: '',
        NAMA_SAKSI_2: '',
        PEKERJAAN_SAKSI_2: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
        ALAMAT_SAKSI_2: PENYITAAN_POLRI_DEFAULT_ALAMAT
      });
    };

    const selectedPelaksanaInv =
      directoryInvestigatorsList.find((inv) => String(inv.id) === String(formValues.PENYIDIK_PENANGAN_ID || '')) ||
      directoryInvestigatorsList.find(
        (inv) =>
          (formValues.PENYIDIK_PENANGAN_NRP && inv.nrp && String(inv.nrp) === String(formValues.PENYIDIK_PENANGAN_NRP)) ||
          (formValues.PENYIDIK_PENANGAN_NAMA && inv.nama && inv.nama.toLowerCase() === String(formValues.PENYIDIK_PENANGAN_NAMA).trim().toLowerCase())
      ) ||
      directoryInvestigatorsList[0] ||
      null;

    const handleSelectPelaksanaOfficer = (selId) => {
      const inv = directoryInvestigatorsList.find((p) => String(p.id) === String(selId));
      if (!inv) {
        handleInputChange('PENYIDIK_PENANGAN_ID', '');
        return;
      }
      const jabTitle = formatJabatanPenyidikTitleCase(
        resolveJabatanPenyidikByPangkat(inv.pangkatSingkat || inv.pangkat, inv.jabatan)
      );
      handleBatchInputChange({
        PENYIDIK_PENANGAN_ID: String(inv.id),
        PENYIDIK_PENANGAN_NAMA: inv.nama || '',
        PENYIDIK_PENANGAN_PANGKAT: inv.pangkatSingkat || inv.pangkat || '',
        PENYIDIK_PENANGAN_NRP: inv.nrp || '',
        PENYIDIK_PENANGAN_JABATAN: jabTitle,
        PENYIDIK_PENANGAN_NO_HP: inv.phone || formValues.PENYIDIK_PENANGAN_NO_HP || ''
      });
    };

    const handleUpdateBbRow = (rowIdx, val) => {
      const next = [...bbRows];
      next[rowIdx] = val;
      handleInputChange('BARANG_BUKTI_SITA', next);
    };

    const handleAddBbRow = () => {
      handleInputChange('BARANG_BUKTI_SITA', [...bbRows, '']);
    };

    const handleRemoveBbRow = (rowIdx) => {
      const next = bbRows.filter((_, i) => i !== rowIdx);
      handleInputChange('BARANG_BUKTI_SITA', next.length > 0 ? next : ['']);
    };

    const renderWitnessCard = (slotNum) => {
      const tipeKey = `SAKSI_${slotNum}_TIPE`;
      const personelIdKey = `SAKSI_${slotNum}_PERSONEL_ID`;
      const namaKey = `NAMA_SAKSI_${slotNum}`;
      const kerjaKey = `PEKERJAAN_SAKSI_${slotNum}`;
      const alamatKey = `ALAMAT_SAKSI_${slotNum}`;
      const tipe = String(formValues[tipeKey] || 'polri').toLowerCase();
      const isPolri = tipe === 'polri';

      return (
        <div
          key={slotNum}
          style={{
            padding: '11px',
            borderRadius: '8px',
            background: '#0B0E14',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF' }}>
              Saksi Penyitaan {slotNum}
            </span>
            <div style={{ display: 'inline-flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(148, 163, 184, 0.28)' }}>
              <button
                type="button"
                onClick={() =>
                  handleBatchInputChange({
                    [tipeKey]: 'polri',
                    [kerjaKey]: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
                    [alamatKey]: PENYITAAN_POLRI_DEFAULT_ALAMAT
                  })
                }
                style={{
                  padding: '3px 10px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: isPolri ? '#FF2A2A' : '#11161F',
                  color: isPolri ? '#FFFFFF' : '#94A3B8'
                }}
              >
                <Shield size={11} />
                <span>Personel Polri</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleBatchInputChange({
                    [tipeKey]: 'sipil',
                    [personelIdKey]: '',
                    ...(formValues[kerjaKey] === PENYITAAN_POLRI_DEFAULT_PEKERJAAN ? { [kerjaKey]: '' } : {}),
                    ...(formValues[alamatKey] === PENYITAAN_POLRI_DEFAULT_ALAMAT ? { [alamatKey]: '' } : {})
                  })
                }
                style={{
                  padding: '3px 10px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: !isPolri ? '#FF2A2A' : '#11161F',
                  color: !isPolri ? '#FFFFFF' : '#94A3B8'
                }}
              >
                <User size={11} />
                <span>Saksi Sipil</span>
              </button>
            </div>
          </div>

          {isPolri ? (
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Pilih Personel Polri ({directoryInvestigatorsList.length} terdaftar)
              </label>
              <select
                className="form-input"
                style={inputStyle}
                value={formValues[personelIdKey] || ''}
                onChange={(e) => {
                  const selId = e.target.value;
                  const inv = directoryInvestigatorsList.find((p) => String(p.id) === String(selId));
                  if (!inv) {
                    handleInputChange(personelIdKey, '');
                    return;
                  }
                  handleBatchInputChange({
                    [tipeKey]: 'polri',
                    [personelIdKey]: String(inv.id),
                    [namaKey]: inv.nama || inv.fullLabel || '',
                    [kerjaKey]: PENYITAAN_POLRI_DEFAULT_PEKERJAAN,
                    [alamatKey]: PENYITAAN_POLRI_DEFAULT_ALAMAT
                  });
                }}
              >
                <option value="">-- Pilih Personel Polri dari Direktori --</option>
                {directoryInvestigatorsList.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.fullLabel || inv.nama}{inv.nrp ? ` (NRP ${inv.nrp})` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Isi Cepat dari Saksi Berkas Perkara (Opsional)
              </label>
              <select
                className="form-input"
                style={inputStyle}
                value=""
                onChange={(e) => {
                  const idx = parseInt(e.target.value, 10);
                  const list = [...(allCaseSubjects.saksi || []), ...(allCaseSubjects.pelapor || [])];
                  const chosen = list[idx];
                  if (!chosen) return;
                  handleBatchInputChange({
                    [tipeKey]: 'sipil',
                    [namaKey]: chosen.nama || '',
                    [kerjaKey]: chosen.pekerjaan || '',
                    [alamatKey]: chosen.alamat || ''
                  });
                }}
              >
                <option value="">-- Pilih Saksi Sipil dari Perkara atau ketik manual --</option>
                {[...(allCaseSubjects.saksi || []), ...(allCaseSubjects.pelapor || [])].map((s, idx) => (
                  <option key={s._uid || idx} value={idx}>
                    {s.nama} ({s._categoryLabel || 'Saksi'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="form-label" style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Nama Saksi {slotNum}</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues[namaKey] ?? ''}
                onChange={(e) => handleInputChange(namaKey, e.target.value)}
                placeholder={`Nama lengkap Saksi ${slotNum}`}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Pekerjaan</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues[kerjaKey] ?? ''}
                onChange={(e) => handleInputChange(kerjaKey, e.target.value)}
                placeholder={isPolri ? PENYITAAN_POLRI_DEFAULT_PEKERJAAN : 'Pekerjaan saksi'}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Alamat</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues[alamatKey] ?? ''}
                onChange={(e) => handleInputChange(alamatKey, e.target.value)}
                placeholder={isPolri ? PENYITAAN_POLRI_DEFAULT_ALAMAT : 'Alamat saksi'}
              />
            </div>
          </div>
        </div>
      );
    };

    return (
      <div
        style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(255, 42, 42, 0.38)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              Berita Acara Penyitaan ({currentTemplate?.title || 'S-17.2'})
            </span>
            <span className="mono" style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(255, 42, 42, 0.16)', border: '1px solid rgba(255, 42, 42, 0.42)', color: '#FCA5A5' }}>
              S-17.2 • Multi-BA
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetForNewBa}
            style={{
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '10.5px',
              fontWeight: 700,
              cursor: 'pointer',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.32)',
              color: '#CBD5E1',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <RotateCcw size={11} />
            <span>Buat BA Sita Baru (Reset Form)</span>
          </button>
        </div>

        {/* Rujukan SPRIN_SITA_UMUM + Daftar Ringkas Arsip BA Penyitaan Perkara Ini */}
        <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '11px', color: '#CBD5E1', display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between' }}>
            <span>
              Rujukan SP.Sita Umum:{' '}
              <strong className="mono" style={{ color: '#6EE7B7' }}>{formValues.NO_SPRIN_SITA || '(otomatis dari arsip SPRIN_SITA_UMUM)'}</strong>
              {formValues.TGL_SPRIN_SITA ? ` (${formValues.TGL_SPRIN_SITA})` : ''}
            </span>
            <span style={{ color: '#94A3B8' }}>
              Arsip BA Sita di perkara ini: <strong style={{ color: '#FFFFFF' }}>{baSitaList.length}</strong>
            </span>
          </div>
          {baSitaList.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
              {baSitaList.map((ba) => (
                <span
                  key={ba.ba_sita_id}
                  style={{
                    fontSize: '10px',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: 'rgba(148, 163, 184, 0.12)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#CBD5E1'
                  }}
                >
                  BA #{ba.urutan}: <strong>{ba.pihak_sita.nama || '-'}</strong> ({ba.peran_pihak_sita}) • {ba.tanggal_sita_lengkap || '-'} • {ba.barang_bukti_sita.length} BB
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bagian 1: Identitas Pihak yang Menguasai Barang Bukti (9 Butir) */}
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
              1. Identitas Pihak yang Menguasai Barang Bukti (9 Butir)
            </span>
            <div style={{ display: 'inline-flex', gap: '5px' }}>
              {['Saksi', 'Tersangka', 'Korban'].map((roleOpt) => {
                const active = peranAktif === roleOpt;
                return (
                  <button
                    key={roleOpt}
                    type="button"
                    onClick={() => handleInputChange('PERAN_PIHAK_SITA', roleOpt)}
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: active ? '#FF2A2A' : '#11161F',
                      color: active ? '#FFFFFF' : '#CBD5E1',
                      border: active ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.25)'
                    }}
                  >
                    {roleOpt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
              Isi Cepat dari Subjek Berkas Perkara (Peran aktif: {peranAktif}) — atau ketik manual di bawah
            </label>
            <select
              className="form-input"
              style={inputStyle}
              value=""
              onChange={(e) => {
                const idx = parseInt(e.target.value, 10);
                const chosen = subjectDropdownPool[idx];
                if (!chosen) return;
                const resolvedPeran = resolveSubjectPeranSita(chosen, allCaseSubjects);
                handleBatchInputChange({
                  PERAN_PIHAK_SITA: resolvedPeran,
                  PIHAK_SITA_ID: chosen.id ? String(chosen.id) : '',
                  ...extractSubjectTo9Map(chosen, 'PIHAK_SITA')
                });
              }}
            >
              <option value="">-- Pilih Subjek dari Berkas Perkara (otomatis setel peran) --</option>
              {subjectDropdownPool.map((subj, idx) => {
                const roleBadge = getSubjectRoleBadgeLabel(subj, allCaseSubjects);
                return (
                  <option key={subj._uid || idx} value={idx}>
                    [{roleBadge}] {subj.nama}{subj.nik && subj.nik !== '-' ? ` • NIK ${subj.nik}` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {PIHAK_9_FIELDS.map((f) => {
              const fieldKey = `${f.key}_PIHAK_SITA`;
              return (
                <div key={fieldKey} className={f.fullWidth ? 'sm:col-span-2 lg:col-span-3' : ''}>
                  <label className="form-label" style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px', display: 'block' }}>
                    {f.label}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      className="form-input"
                      style={inputStyle}
                      value={formValues[fieldKey] ?? f.options[0]}
                      onChange={(e) => handleInputChange(fieldKey, e.target.value)}
                    >
                      {f.options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="form-input"
                      style={inputStyle}
                      value={formValues[fieldKey] ?? ''}
                      onChange={(e) => handleInputChange(fieldKey, e.target.value)}
                      placeholder={f.placeholder}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bagian 2: Waktu, Lokasi & Penyidik Pelaksana */}
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#FCA5A5' }}>2. Waktu, Lokasi &amp; Penyidik Pelaksana</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Penyitaan</label>
              <MindikDatePicker
                compact
                value={effSitaIso}
                onChange={(iso) =>
                  handleBatchInputChange({
                    TANGGAL_SITA_ISO: iso,
                    TANGGAL_SURAT: iso
                  })
                }
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jam Penyitaan (WITA)</label>
              <MindikTimePicker
                value={effJamSita}
                onChange={(t) => handleInputChange('JAM_BA_SITA', formatJamPolri(t) || t)}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Kota Penutupan BA</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues.TEMPAT_SURAT ?? 'Tirawuta'}
                onChange={(e) => handleInputChange('TEMPAT_SURAT', e.target.value)}
                placeholder="Tirawuta"
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Lokasi Penyitaan</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues.LOKASI_SITA ?? ''}
                onChange={(e) => handleInputChange('LOKASI_SITA', e.target.value)}
                placeholder="Contoh: Ruang Satreskrim Polres Koltim"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" style={{ marginTop: '2px' }}>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                Penyidik / Penyidik Pembantu Pelaksana ({directoryInvestigatorsList.length} personel)
              </label>
              <select
                className="form-input"
                style={inputStyle}
                value={selectedPelaksanaInv?.id || ''}
                onChange={(e) => handleSelectPelaksanaOfficer(e.target.value)}
              >
                <option value="">-- Gunakan Penyidik Penangan Perkara --</option>
                {directoryInvestigatorsList.map((inv) => {
                  const invJab = formatJabatanPenyidikTitleCase(
                    resolveJabatanPenyidikByPangkat(inv.pangkatSingkat || inv.pangkat, inv.jabatan)
                  );
                  return (
                    <option key={inv.id} value={inv.id}>
                      {inv.fullLabel || inv.nama}{inv.nrp ? ` • NRP ${inv.nrp}` : ''} ({invJab})
                    </option>
                  );
                })}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', fontSize: '11px', color: '#CBD5E1', padding: '6px 10px', borderRadius: '6px', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
              <div>
                <strong>Pelaksana:</strong> {formValues.PENYIDIK_PENANGAN_NAMA || selectedPelaksanaInv?.nama || '-'} ({formValues.PENYIDIK_PENANGAN_PANGKAT || selectedPelaksanaInv?.pangkatSingkat || '-'} / NRP {formValues.PENYIDIK_PENANGAN_NRP || selectedPelaksanaInv?.nrp || '-'})
              </div>
              <div style={{ color: '#6EE7B7', fontSize: '10.5px' }}>
                Jabatan di BA: <strong>{formatJabatanPenyidikTitleCase(formValues.PENYIDIK_PENANGAN_JABATAN || resolveJabatanPenyidikByPangkat(selectedPelaksanaInv?.pangkatSingkat || '', selectedPelaksanaInv?.jabatan || 'Penyidik'))}</strong>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#94A3B8' }}>
            Terurai di BA:{' '}
            <strong style={{ color: '#FFFFFF' }}>
              Hari {waktuPreview.HARI_BA_SITA || '-'} tanggal {waktuPreview.TANGGAL_BA_SITA || '-'} {waktuPreview.BULAN_BA_SITA || '-'} {waktuPreview.TAHUN_BA_SITA || '-'} ({waktuPreview.TERBILANG_TAHUN_BA_SITA || '-'}), Pukul {waktuPreview.JAM_BA_SITA || '10.00'} WITA
            </strong>
          </div>
        </div>

        {/* Bagian 3: Daftar Barang Bukti Khusus BA Ini */}
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#6EE7B7' }}>
                3. Daftar Barang Bukti yang Disita ({nonEmptyBbCount} item)
              </span>
              <div style={{ fontSize: '10px', color: '#94A3B8' }}>
                Ketik uraian tanpa angka di depan (penomoran 1., 2., ... otomatis oleh Word).
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddBbRow}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '10.5px',
                fontWeight: 700,
                cursor: 'pointer',
                background: 'rgba(16, 185, 129, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.42)',
                color: '#6EE7B7',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Plus size={12} />
              <span>Tambah Barang Bukti</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {bbRows.map((rowVal, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="mono" style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', minWidth: '22px' }}>
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  className="form-input"
                  style={{ ...inputStyle, flex: 1 }}
                  value={rowVal}
                  onChange={(e) => handleUpdateBbRow(idx, e.target.value)}
                  placeholder="Contoh: 1 (satu) unit handphone merek ... warna ... beserta kartu SIM"
                />
                {bbRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveBbRow(idx)}
                    style={{
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(255, 42, 42, 0.35)',
                      background: 'rgba(255, 42, 42, 0.12)',
                      color: '#FCA5A5',
                      cursor: 'pointer'
                    }}
                    title="Hapus baris barang bukti"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {nonEmptyBbCount === 0 && (
            <div style={{ fontSize: '10.5px', color: '#FDE68A', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <AlertTriangle size={12} color="#F59E0B" />
              <span>Isi minimal 1 uraian barang bukti sebelum menyimpan atau mengunduh BA Penyitaan.</span>
            </div>
          )}
        </div>

        {/* Bagian 4: Saksi Penyitaan 1 & 2 (Personel Polri vs Saksi Sipil) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#CBD5E1' }}>
            4. Saksi Penyitaan (Saksi 1 &amp; Saksi 2)
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {renderWitnessCard(1)}
            {renderWitnessCard(2)}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MODE 2: SURAT_TANDA_PENERIMAAN (S-17.1)
  // ===========================================================================
  if (penyitaanUiCfg.isStp) {
    const selectedSrcId = String(formValues.SOURCE_BA_SITA_ID || '').trim();
    const selectedBa =
      baSitaList.find((b) => b.ba_sita_id === selectedSrcId || b.doc_id === selectedSrcId) ||
      baSitaList[baSitaList.length - 1] ||
      null;

    const handleSelectSourceBa = (baId) => {
      const ba = baSitaList.find((b) => b.ba_sita_id === baId || b.doc_id === baId);
      if (!ba) return;
      handleBatchInputChange({
        SOURCE_BA_SITA_ID: ba.ba_sita_id,
        TANGGAL_SURAT: ba.tanggal_sita_iso || formValues.TANGGAL_SURAT || '',
        TEMPAT_SURAT: ba.tempat_surat || formValues.TEMPAT_SURAT || 'Tirawuta',
        LOKASI_SITA: ba.lokasi_sita || '',
        PERAN_PIHAK_SITA: ba.peran_pihak_sita || 'Saksi',
        NAMA_PIHAK_SITA: ba.pihak_sita.nama,
        NIK_PIHAK_SITA: ba.pihak_sita.nik,
        JK_PIHAK_SITA: ba.pihak_sita.jenis_kelamin,
        TTL_PIHAK_SITA: ba.pihak_sita.ttl,
        PEKERJAAN_PIHAK_SITA: ba.pihak_sita.pekerjaan,
        KEWARGANEGARAAN_PIHAK_SITA: ba.pihak_sita.kewarganegaraan,
        PENDIDIKAN_PIHAK_SITA: ba.pihak_sita.pendidikan,
        AGAMA_PIHAK_SITA: ba.pihak_sita.agama,
        ALAMAT_PIHAK_SITA: ba.pihak_sita.alamat,
        NAMA_SAKSI_1: ba.saksi_1.nama,
        PEKERJAAN_SAKSI_1: ba.saksi_1.pekerjaan,
        ALAMAT_SAKSI_1: ba.saksi_1.alamat,
        NAMA_SAKSI_2: ba.saksi_2.nama,
        PEKERJAAN_SAKSI_2: ba.saksi_2.pekerjaan,
        ALAMAT_SAKSI_2: ba.saksi_2.alamat,
        ...(ba.penyidik_pelaksana?.nama ? {
          PENYIDIK_PENANGAN_ID: ba.penyidik_pelaksana.id || '',
          PENYIDIK_PENANGAN_NAMA: ba.penyidik_pelaksana.nama,
          PENYIDIK_PENANGAN_PANGKAT: ba.penyidik_pelaksana.pangkat || '',
          PENYIDIK_PENANGAN_NRP: ba.penyidik_pelaksana.nrp || '',
          PENYIDIK_PENANGAN_JABATAN: formatJabatanPenyidikTitleCase(ba.penyidik_pelaksana.jabatan || ''),
          PENYIDIK_PENANGAN_NO_HP: ba.penyidik_pelaksana.no_hp || ''
        } : {}),
        BARANG_BUKTI_SITA: [...ba.barang_bukti_sita]
      });
    };

    return (
      <div
        style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(16, 185, 129, 0.38)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Surat Tanda Penerimaan Barang Bukti (S-17.1)
          </span>
          <span className="mono" style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.16)', border: '1px solid rgba(16, 185, 129, 0.42)', color: '#6EE7B7' }}>
            S-17.1 • Warisan 1-ke-1 dari BA Sita
          </span>
        </div>

        {baSitaList.length === 0 ? (
          <div style={{ padding: '12px 14px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.42)', display: 'flex', alignItems: 'flex-start', gap: '9px', fontSize: '11.5px', color: '#FDE68A', lineHeight: 1.5 }}>
            <AlertTriangle size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>
              <strong>Belum Ada Arsip BA Penyitaan (S-17.2):</strong>
              <div>Buat dan simpan minimal 1 arsip BA Penyitaan (S-17.2) terlebih dahulu agar data pihak, saksi, dan barang bukti dapat ditarik otomatis ke STP.</div>
            </div>
          </div>
        ) : (
        <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#6EE7B7', marginBottom: '4px', display: 'block' }}>
              Pilih Arsip BA Penyitaan Sumber ({baSitaList.length} tersedia)
            </label>
            <select
              className="form-input"
              style={inputStyle}
              value={selectedBa?.ba_sita_id || ''}
              onChange={(e) => handleSelectSourceBa(e.target.value)}
            >
              {baSitaList.map((ba) => (
                <option key={ba.ba_sita_id} value={ba.ba_sita_id}>
                  BA #{ba.urutan} — {ba.pihak_sita.nama || '-'} ({ba.peran_pihak_sita}) • {ba.tanggal_sita_lengkap || '-'} • {ba.barang_bukti_sita.length} item BB
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Surat Tanda Penerimaan</label>
              <MindikDatePicker
                compact
                value={toIsoDateString(formValues.TANGGAL_SURAT || selectedBa?.tanggal_sita_iso) || ''}
                onChange={(iso) => handleInputChange('TANGGAL_SURAT', iso)}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '10.5px', color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat Dikeluarkan</label>
              <input
                type="text"
                className="form-input"
                style={inputStyle}
                value={formValues.TEMPAT_SURAT ?? selectedBa?.tempat_surat ?? 'Tirawuta'}
                onChange={(e) => handleInputChange('TEMPAT_SURAT', e.target.value)}
                placeholder="Tirawuta"
              />
            </div>
          </div>

          {selectedBa && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#11161F', border: '1px solid rgba(16, 185, 129, 0.28)', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', color: '#CBD5E1' }}>
              <div style={{ fontWeight: 800, color: '#6EE7B7', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileCheck2 size={13} />
                <span>Ringkasan Otomatis dari BA #{selectedBa.urutan} ({selectedBa.tanggal_sita_lengkap || '-'})</span>
              </div>
              <div>
                <strong>Pihak yang Menyerahkan ({selectedBa.peran_pihak_sita}):</strong> {selectedBa.pihak_sita.nama || '-'} • NIK: {selectedBa.pihak_sita.nik || '-'} • {selectedBa.pihak_sita.alamat || '-'}
              </div>
              <div>
                <strong>Penyidik Penerima:</strong>{' '}
                {selectedBa.penyidik_pelaksana?.nama || formValues.PENYIDIK_PENANGAN_NAMA || currentCase?.penyidik_1_nama || '-'}{' '}
                ({formatJabatanPenyidikTitleCase(selectedBa.penyidik_pelaksana?.jabatan || formValues.PENYIDIK_PENANGAN_JABATAN || 'Penyidik')})
              </div>
              <div>
                <strong>Saksi 1:</strong> {selectedBa.saksi_1.nama || '-'} ({selectedBa.saksi_1.pekerjaan || '-'}, {selectedBa.saksi_1.alamat || '-'}) |{' '}
                <strong>Saksi 2:</strong> {selectedBa.saksi_2.nama || '-'} ({selectedBa.saksi_2.pekerjaan || '-'}, {selectedBa.saksi_2.alamat || '-'})
              </div>
              <div>
                <strong>Barang Bukti ({selectedBa.barang_bukti_sita.length} item):</strong>
                <ol style={{ margin: '4px 0 0 18px', padding: 0, color: '#FFFFFF' }}>
                  {selectedBa.barang_bukti_sita.map((bb, idx) => (
                    <li key={idx} style={{ marginBottom: '2px' }}>{bb}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // MODE 3: PERMOHONAN_PERSETUJUAN_SITA (S-17.3) — Multi-BA & Tenggat 5 Hari KUHAP
  // ===========================================================================
  const selectedIds = Array.isArray(formValues.SELECTED_BA_SITA_IDS) ? formValues.SELECTED_BA_SITA_IDS : [];
  const selectedBaObjects = baSitaList.filter((ba) => selectedIds.includes(ba.ba_sita_id));
  const totalSelectedBb = selectedBaObjects.reduce((acc, b) => acc + (b.barang_bukti_sita?.length || 0), 0);
  const gabunganLokasiPreview = formatGabunganLokasiSita(selectedBaObjects.map((b) => b.lokasi_sita));
  const refDateIso = toIsoDateString(formValues.TANGGAL_SURAT) || new Date().toISOString().split('T')[0];

  const toggleBaSelection = (baId) => {
    const exists = selectedIds.includes(baId);
    const nextIds = exists ? selectedIds.filter((id) => id !== baId) : [...selectedIds, baId];
    handleInputChange('SELECTED_BA_SITA_IDS', nextIds);
  };

  const selectAllUnsubmitted = () => {
    const ids = baSitaList.filter((b) => !submittedInfo.submittedIds.has(b.ba_sita_id)).map((b) => b.ba_sita_id);
    handleInputChange('SELECTED_BA_SITA_IDS', ids.length > 0 ? ids : baSitaList.map((b) => b.ba_sita_id));
  };

  const saksiDasarPool = [
    ...(allCaseSubjects.saksi || []),
    ...(allCaseSubjects.pelapor || []),
    ...(allCaseSubjects.tersangka || [])
  ];

  return (
    <div
      style={{
        padding: '14px',
        borderRadius: '10px',
        background: '#161D2A',
        border: '1px solid rgba(245, 158, 11, 0.42)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
          Permohonan Persetujuan Penyitaan ke KPN (S-17.3)
        </span>
        <span className="mono" style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.45)', color: '#FDE68A' }}>
          S-17.3 • Multi-BA • Tenggat 5 Hari KUHAP
        </span>
      </div>

      {/* Multi-Checkbox Daftar Arsip BA Penyitaan */}
      {baSitaList.length === 0 ? (
        <div style={{ padding: '12px 14px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.42)', display: 'flex', alignItems: 'flex-start', gap: '9px', fontSize: '11.5px', color: '#FDE68A', lineHeight: 1.5 }}>
          <AlertTriangle size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />
          <div>
            <strong>Belum Ada Arsip BA Penyitaan (S-17.2):</strong>
            <div>Buat dan simpan minimal 1 arsip BA Penyitaan (S-17.2) terlebih dahulu sebelum mengajukan Permohonan Persetujuan Penyitaan ke KPN (tenggat 5 hari KUHAP).</div>
          </div>
        </div>
      ) : (
      <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
            Pilih Arsip BA Penyitaan yang Dimintakan Persetujuan ({selectedBaObjects.length}/{baSitaList.length} dicentang)
          </span>
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button
              type="button"
              onClick={selectAllUnsubmitted}
              style={{ padding: '3px 9px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.3)', color: '#CBD5E1' }}
            >
              Pilih Semua yang Belum Diajukan
            </button>
            <button
              type="button"
              onClick={() => handleInputChange('SELECTED_BA_SITA_IDS', baSitaList.map((b) => b.ba_sita_id))}
              style={{ padding: '3px 9px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.3)', color: '#CBD5E1' }}
            >
              Pilih Semua
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          {baSitaList.map((ba) => {
            const isChecked = selectedIds.includes(ba.ba_sita_id);
            const deadline = evaluateBaSitaDeadline(ba.tanggal_sita_iso, refDateIso);
            const deadlineStyle = getDeadlineBadgeStyle(deadline.status);
            const prevSubmission = submittedInfo.submittedMap.get(ba.ba_sita_id) || null;

            return (
              <label
                key={ba.ba_sita_id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '9px 11px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: isChecked ? 'rgba(255, 42, 42, 0.12)' : '#11161F',
                  border: isChecked ? '1px solid rgba(255, 42, 42, 0.55)' : '1px solid rgba(148, 163, 184, 0.2)'
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleBaSelection(ba.ba_sita_id)}
                  style={{ accentColor: '#FF2A2A', marginTop: '3px', cursor: 'pointer' }}
                />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#FFFFFF' }}>
                      BA #{ba.urutan} — {ba.pihak_sita.nama || '-'}{' '}
                      <span style={{ fontSize: '10px', fontWeight: 600, color: '#94A3B8' }}>({ba.peran_pihak_sita})</span>
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          ...deadlineStyle,
                          fontSize: '9.5px',
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: '999px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                      >
                        <Clock size={10} />
                        <span>{deadline.label}</span>
                      </span>
                      {prevSubmission ? (
                        <span style={{ fontSize: '9.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.38)', color: '#6EE7B7', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <CheckCircle2 size={10} />
                          <span>Sudah Diajukan di Surat No. {prevSubmission.docNo || '-'}</span>
                        </span>
                      ) : (
                        <span style={{ fontSize: '9.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.15)', border: '1px solid rgba(148, 163, 184, 0.3)', color: '#CBD5E1' }}>
                          Belum Diajukan
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>
                    Tgl Sita: <strong style={{ color: '#CBD5E1' }}>{ba.tanggal_sita_lengkap || '-'}</strong> • Lokasi: <strong style={{ color: '#CBD5E1' }}>{ba.lokasi_sita || '-'}</strong> • <strong style={{ color: '#6EE7B7' }}>{ba.barang_bukti_sita.length} Barang Bukti</strong>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {selectedBaObjects.length === 0 ? (
          <div style={{ fontSize: '11px', color: '#FCA5A5', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={13} color="#FF2A2A" />
            <span>Centang minimal 1 arsip BA Penyitaan sebelum menyimpan atau mengunduh Surat Permohonan Persetujuan Penyitaan.</span>
          </div>
        ) : (
          <div style={{ padding: '8px 10px', borderRadius: '7px', background: '#11161F', border: '1px solid rgba(148, 163, 184, 0.2)', fontSize: '11px', color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div>
              <strong>Ringkasan Bundel:</strong> {selectedBaObjects.length} BA Penyitaan terpilih • Total {totalSelectedBb} item Barang Bukti
            </div>
            <div>
              <strong>Gabungan Lokasi Sita (otomatis):</strong> <span style={{ color: '#FFFFFF' }}>{gabunganLokasiPreview || '-'}</span>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Tanggal Resume, Kontak Penyidik & Saksi Dasar Pemeriksaan (9 Butir) */}
      <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
              Tanggal Resume / Laporan Singkat
            </label>
            <MindikDatePicker
              compact
              value={toIsoDateString(formValues.TANGGAL_RESUME || formValues.TANGGAL_SURAT) || ''}
              onChange={(iso) => handleInputChange('TANGGAL_RESUME', iso)}
            />
          </div>
          <div>
            <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
              No. HP Penyidik Penangan (Koordinasi KPN)
            </label>
            <input
              type="text"
              className="form-input"
              style={inputStyle}
              value={
                formValues.PENYIDIK_PENANGAN_NO_HP ??
                directoryInvestigatorsList.find((inv) => inv.phone)?.phone ??
                ''
              }
              onChange={(e) => handleInputChange('PENYIDIK_PENANGAN_NO_HP', e.target.value)}
              placeholder="Contoh: 0812xxxxxxxx"
            />
          </div>
          <div>
            <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 700, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
              Isi Cepat Saksi Dasar Pemeriksaan (9 Butir)
            </label>
            <select
              className="form-input"
              style={inputStyle}
              value=""
              onChange={(e) => {
                const rawVal = e.target.value;
                if (rawVal === '__FIRST_BA__' && selectedBaObjects[0]?.pihak_sita) {
                  const p = selectedBaObjects[0].pihak_sita;
                  handleBatchInputChange({
                    NAMA_SAKSI_DASAR: p.nama,
                    NIK_SAKSI_DASAR: p.nik,
                    JK_SAKSI_DASAR: p.jenis_kelamin,
                    TTL_SAKSI_DASAR: p.ttl,
                    PEKERJAAN_SAKSI_DASAR: p.pekerjaan,
                    KEWARGANEGARAAN_SAKSI_DASAR: p.kewarganegaraan,
                    PENDIDIKAN_SAKSI_DASAR: p.pendidikan,
                    AGAMA_SAKSI_DASAR: p.agama,
                    ALAMAT_SAKSI_DASAR: p.alamat
                  });
                  return;
                }
                const idx = parseInt(rawVal, 10);
                const chosen = saksiDasarPool[idx];
                if (!chosen) return;
                handleBatchInputChange(extractSubjectTo9Map(chosen, 'SAKSI_DASAR'));
              }}
            >
              <option value="">-- Pilih Saksi Dasar dari Perkara atau BA Pertama --</option>
              {selectedBaObjects[0]?.pihak_sita?.nama && (
                <option value="__FIRST_BA__">
                  Gunakan Pihak dari BA Terpilih Pertama ({selectedBaObjects[0].pihak_sita.nama})
                </option>
              )}
              {saksiDasarPool.map((subj, idx) => {
                const roleBadge = getSubjectRoleBadgeLabel(subj, allCaseSubjects);
                return (
                  <option key={subj._uid || idx} value={idx}>
                    [{roleBadge}] {subj.nama}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PIHAK_9_FIELDS.map((f) => {
            const fieldKey = `${f.key}_SAKSI_DASAR`;
            return (
              <div key={fieldKey} className={f.fullWidth ? 'sm:col-span-2 lg:col-span-3' : ''}>
                <label className="form-label" style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px', display: 'block' }}>
                  {f.label} (Saksi Dasar)
                </label>
                {f.type === 'select' ? (
                  <select
                    className="form-input"
                    style={inputStyle}
                    value={formValues[fieldKey] ?? f.options[0]}
                    onChange={(e) => handleInputChange(fieldKey, e.target.value)}
                  >
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="form-input"
                    style={inputStyle}
                    value={formValues[fieldKey] ?? ''}
                    onChange={(e) => handleInputChange(fieldKey, e.target.value)}
                    placeholder={f.placeholder}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
