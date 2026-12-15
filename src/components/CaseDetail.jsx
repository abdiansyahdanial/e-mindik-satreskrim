import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ShieldAlert, 
  User, 
  MapPin, 
  Calendar, 
  Users, 
  FileSignature,
  UserPlus,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Briefcase,
  Home,
  Edit3,
  Trash2,
  UserCheck,
  Info,
  Compass
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { getPersonnelById } from '../data/mockPersonnel';
import CaseEditModal from './CaseEditModal';
import CaseHandlingGuideModal from './cases/CaseHandlingGuideModal';
import {
  HANDLING_GUIDE_STORAGE_PREFIX,
  readCaseHandlingGuideState,
  persistCaseHandlingGuide,
  computeGuideProgress
} from '../utils/caseHandlingGuideHelper';
import { formatTanggalIndonesia } from '../utils/mindikGenerator';

export default function CaseDetail({ 
  caseItem, 
  onClose, 
  onGenerateDocForCase, 
  onUpdateCase,
  caseDocuments = [],
  personnel = [],
  fetchCaseDetail,
  loadData
}) {
  const [suspects, setSuspects] = useState([]);
  const [isLoadingSuspects, setIsLoadingSuspects] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSuspect, setEditingSuspect] = useState(null);
  const [formData, setFormData] = useState({
    nama: '',
    nik: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    tgl_lahir: '',
    umur: '',
    jenis_kelamin: 'Laki-laki',
    pekerjaan: '',
    kewarganegaraan: 'Indonesia',
    pendidikan: 'SMA',
    agama: 'Islam',
    status_pernikahan: 'Kawin',
    alamat: '',
    status: 'tersangka',
    nomor_sp_tap: '',
    tanggal_sp_tap: ''
  });
  const [subjekTab, setSubjekTab] = useState('all'); // 'all' | 'tersangka' | 'terlapor'
  const [submittingSuspect, setSubmittingSuspect] = useState(false);
  const [notice, setNotice] = useState(null);
  const [guideStatus, setGuideStatus] = useState(() => readCaseHandlingGuideState(caseItem).status);
  const [guideData, setGuideData] = useState(() => readCaseHandlingGuideState(caseItem).data);
  const [guideModalMode, setGuideModalMode] = useState(null);
  const promptedCaseIdRef = useRef(null);

  // Form penambahan subjek terlapor baru (status awal formil murni terlapor)
  const defaultSuspectForm = {
    nama: '',
    nik: '',
    jenis_kelamin: 'Laki-laki',
    tempat_lahir: 'Kolaka Timur',
    tgl_lahir: '1990-01-01',
    umur: '36',
    agama: 'Islam',
    pekerjaan: 'Wiraswasta',
    kewarganegaraan: 'Indonesia',
    pendidikan: 'SMA',
    status_pernikahan: 'Kawin',
    alamat: caseItem?.locus || '',
    kontak: '',
    status: 'terlapor', // Formil murni terlapor
    nomor_sp_tap: null,
    tanggal_sp_tap: null,
    no_sp_tap_tsk: null,
    tgl_sp_tap_tsk: null
  };

  const [suspectForm, setSuspectForm] = useState(defaultSuspectForm);

  const resetSuspectForm = () => {
    setSuspectForm({
      ...defaultSuspectForm,
      nama: '',
      status: 'terlapor',
    });
  };

  // Fetch suspects from Supabase
  const fetchSuspects = async () => {
    if (!caseItem?.id) return;
    setIsLoadingSuspects(true);
    try {
      const { data, error } = await supabase
        .from('case_suspects')
        .select('*')
        .eq('case_id', caseItem.id)
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        setSuspects(data);
      } else {
        // Fallback 1: Jika ada terlapor_list di caseItem
        if (Array.isArray(caseItem.terlapor_list) && caseItem.terlapor_list.length > 0) {
          const mapped = caseItem.terlapor_list.map((t, idx) => ({
            id: t.id || `terlapor-${idx + 1}`,
            case_id: caseItem.id,
            nama: t.nama || 'Tanpa Nama',
            nik: t.nik || '-',
            jenis_kelamin: t.jenis_kelamin || 'Laki-laki',
            tempat_lahir: t.tempat_lahir || 'Kolaka Timur',
            tgl_lahir: t.tgl_lahir || '',
            umur: t.umur ? String(t.umur) : '30',
            agama: t.agama || 'Islam',
            pekerjaan: t.pekerjaan || 'Swasta',
            kewarganegaraan: t.kewarganegaraan || 'Indonesia',
            pendidikan: t.pendidikan || 'SMA',
            status_pernikahan: t.status_pernikahan || 'Kawin',
            alamat: t.alamat || caseItem.locus || '',
            kontak: t.kontak || '',
            status: t.status || 'terlapor',
            no_sp_tap_tsk: t.no_sp_tap_tsk || null,
            nomor_sp_tap: t.nomor_sp_tap || null,
            tanggal_sp_tap: t.tanggal_sp_tap || null,
            tgl_sp_tap_tsk: t.tgl_sp_tap_tsk || null,
          }));
          setSuspects(mapped);
        } else if (caseItem.person && caseItem.person.nama && caseItem.person.nama !== 'Dalam Penyelidikan') {
          // Fallback 2: gunakan data person legacy di caseItem jika ada
          const fallbackSuspect = {
            id: 'legacy-suspect-1',
            case_id: caseItem.id,
            nama: caseItem.person.nama,
            nik: caseItem.person.nik || '-',
            jenis_kelamin: caseItem.person.gender || 'Laki-laki',
            tempat_lahir: (caseItem.person.pob_dob || '').split(',')[0] || 'Kolaka Timur',
            tgl_lahir: (caseItem.person.pob_dob || '').split(',')[1]?.trim() || '',
            umur: caseItem.person.umur || '30',
            agama: caseItem.person.agama || 'Islam',
            pekerjaan: caseItem.person.pekerjaan || 'Swasta',
            kewarganegaraan: caseItem.person.kewarganegaraan || 'Indonesia',
            pendidikan: caseItem.person.pendidikan || 'SMA',
            status_pernikahan: caseItem.person.marital_status || 'Kawin',
            alamat: caseItem.person.alamat || caseItem.locus,
            status: 'tersangka',
            nomor_sp_tap: caseItem.references?.no_sp_tap_tsk || '',
            tanggal_sp_tap: caseItem.references?.tgl_sp_tap_tsk || '',
            no_sp_tap_tsk: caseItem.references?.no_sp_tap_tsk || '',
            tgl_sp_tap_tsk: caseItem.references?.tgl_sp_tap_tsk || '',
            no_sprin_kap: caseItem.references?.no_sprin_kap || '',
            no_sprin_han: caseItem.references?.no_sprin_han || '',
          };
          setSuspects([fallbackSuspect]);
        } else {
          setSuspects([]);
        }
      }
    } catch (err) {
      console.warn('Error loading suspects:', err);
    } finally {
      setIsLoadingSuspects(false);
    }
  };

  useEffect(() => {
    fetchSuspects();
  }, [caseItem?.id]);

  // Sinkronisasi Hibrida 2-Pintu Panduan Alur Penanganan Perkara (KUHAP 2025)
  useEffect(() => {
    if (!caseItem?.id) return;
    const saved = readCaseHandlingGuideState(caseItem);
    setGuideStatus(saved.status);
    setGuideData(saved.data);

    if (promptedCaseIdRef.current !== caseItem.id) {
      promptedCaseIdRef.current = caseItem.id;
      if (saved.status === null) {
        setGuideModalMode('prompt');
      } else {
        setGuideModalMode(null);
      }
    }
  }, [caseItem?.id, caseItem?.references?.handling_guide_status]);

  const handleDismissHandlingGuide = async () => {
    setGuideStatus('dismissed');
    setGuideData(null);
    setGuideModalMode(null);
    await persistCaseHandlingGuide(
      caseItem,
      { status: 'dismissed', data: null },
      onUpdateCase
    );
  };

  const handleSaveHandlingGuide = async (nextData, { syncRemote = true } = {}) => {
    setGuideStatus('active');
    setGuideData(nextData);
    if (!syncRemote) {
      if (caseItem?.id && typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.setItem(
            `${HANDLING_GUIDE_STORAGE_PREFIX}${caseItem.id}`,
            JSON.stringify({
              handling_guide_status: 'active',
              handling_guide_data: nextData,
              updated_at: new Date().toISOString()
            })
          );
        } catch {
          // Abaikan bila penyimpanan lokal penuh
        }
      }
      return;
    }
    await persistCaseHandlingGuide(
      caseItem,
      { status: 'active', data: nextData },
      onUpdateCase
    );
  };

  const handleCloseHandlingGuide = () => {
    if (guideStatus === 'active' && guideData) {
      persistCaseHandlingGuide(
        caseItem,
        { status: 'active', data: guideData },
        onUpdateCase
      );
    }
    setGuideModalMode(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSuspectForm((prev) => {
      const updated = { ...prev, [name]: value };
      // Sinkronisasi alias no_sp_tap_tsk <-> nomor_sp_tap
      if (name === 'nomor_sp_tap') updated.no_sp_tap_tsk = value;
      if (name === 'no_sp_tap_tsk') updated.nomor_sp_tap = value;
      if (name === 'tanggal_sp_tap') updated.tgl_sp_tap_tsk = value;
      if (name === 'tgl_sp_tap_tsk') updated.tanggal_sp_tap = value;

      // Hitung umur otomatis jika tgl_lahir diubah
      if (name === 'tgl_lahir' && value) {
        const birthYear = new Date(value).getFullYear();
        if (!isNaN(birthYear)) {
          const currentYear = new Date().getFullYear();
          updated.umur = String(Math.max(1, currentYear - birthYear));
        }
      }
      return updated;
    });
  };

  const handleAddSuspect = async (e) => {
    e.preventDefault();
    if (!suspectForm.nama?.trim()) {
      alert('Nama subjek terlapor wajib diisi.');
      return;
    }

    setSubmittingSuspect(true);
    setNotice(null);

    // Payload bersih sesuai skema tabel public.case_suspects di Supabase
    let insertPayload = {
      case_id: caseItem.id,
      nama: suspectForm.nama.trim(),
      nik: suspectForm.nik?.trim() || '-',
      tempat_lahir: suspectForm.tempat_lahir?.trim() || null,
      tgl_lahir: suspectForm.tgl_lahir ? suspectForm.tgl_lahir : null,
      umur: suspectForm.umur ? String(suspectForm.umur).trim() : null,
      jenis_kelamin: suspectForm.jenis_kelamin || 'Laki-laki',
      agama: suspectForm.agama || 'Islam',
      pekerjaan: suspectForm.pekerjaan?.trim() || 'Swasta',
      kewarganegaraan: suspectForm.kewarganegaraan?.trim() || 'Indonesia',
      pendidikan: suspectForm.pendidikan || 'SMA',
      status_pernikahan: suspectForm.status_pernikahan || 'Kawin',
      alamat: suspectForm.alamat?.trim() || null,
      status: 'terlapor', // Murni terlapor (huruf kecil sesuai skema DB)
      nomor_sp_tap: null,
      no_sp_tap_tsk: null,
      tanggal_sp_tap: null,
      tgl_sp_tap_tsk: null,
      created_at: new Date().toISOString()
    };

    try {
      // 1. Simpan ke tabel case_suspects di Supabase
      let { data, error } = await supabase
        .from('case_suspects')
        .insert([insertPayload])
        .select();

      // Retry defensif jika kolom tertentu belum termigrasi di database klien
      if (error && error.message && error.message.includes("Could not find the '")) {
        const match = error.message.match(/Could not find the '([^']+)' column/);
        if (match && match[1]) {
          console.warn(`Menghapus kolom '${match[1]}' dan mengulang insert...`);
          delete insertPayload[match[1]];
          const retry = await supabase
            .from('case_suspects')
            .insert([insertPayload])
            .select();
          data = retry.data;
          error = retry.error;
        }
      }

      // 2. Simpan juga ke array terlapor_list pada tabel cases agar data tersimpan ganda
      const newTerlaporItem = {
        id: data?.[0]?.id || `terlapor-${Date.now()}`,
        ...insertPayload,
        kontak: suspectForm.kontak?.trim() || ''
      };

      const currentTerlaporList = Array.isArray(caseItem.terlapor_list) ? [...caseItem.terlapor_list] : [];
      const updatedTerlaporList = [...currentTerlaporList, newTerlaporItem];

      try {
        await supabase
          .from('cases')
          .update({ terlapor_list: updatedTerlaporList })
          .eq('id', caseItem.id);
      } catch (casesErr) {
        console.warn('Update cases.terlapor_list notice:', casesErr);
      }

      if (onUpdateCase && caseItem) {
        onUpdateCase({
          ...caseItem,
          terlapor_list: updatedTerlaporList
        });
      }

      if (error) {
        console.warn('Notice case_suspects insert:', error.message);
        // Tetap masukkan ke local state agar pengguna tidak kehilangan data
        setSuspects((prev) => [...prev, newTerlaporItem]);
        setNotice({
          type: 'success',
          message: `Terlapor '${insertPayload.nama}' berhasil ditambahkan ke berkas perkara!`
        });
      } else {
        const savedSuspect = data?.[0] || newTerlaporItem;
        setSuspects((prev) => [...prev, savedSuspect]);
        setNotice({
          type: 'success',
          message: `Berhasil! Terlapor '${insertPayload.nama}' berhasil disimpan ke database.`
        });
      }

      setIsModalOpen(false);
      resetSuspectForm();
    } catch (err) {
      console.error('Error adding suspect:', err);
      alert(`Gagal menambahkan: ${err.message}`);
    } finally {
      setSubmittingSuspect(false);
    }
  };

  const handleOpenEditSuspect = (suspect) => {
    setEditingSuspect(suspect);
    setFormData({
      nama: suspect.nama || '',
      nik: suspect.nik || '',
      tempat_lahir: suspect.tempat_lahir || '',
      tanggal_lahir: suspect.tanggal_lahir || suspect.tgl_lahir || '',
      tgl_lahir: suspect.tanggal_lahir || suspect.tgl_lahir || '',
      umur: suspect.umur || '',
      jenis_kelamin: suspect.jenis_kelamin || 'Laki-laki',
      pekerjaan: suspect.pekerjaan || '',
      kewarganegaraan: suspect.kewarganegaraan || 'Indonesia',
      pendidikan: suspect.pendidikan || 'SMA',
      agama: suspect.agama || 'Islam',
      status_pernikahan: suspect.status_pernikahan || 'Kawin',
      alamat: suspect.alamat || '',
      kontak: suspect.kontak || suspect.phone || suspect.no_hp || '',
      status: suspect.status || 'terlapor',
      nomor_sp_tap: suspect.nomor_sp_tap || suspect.no_sp_tap_tsk || '',
      tanggal_sp_tap: suspect.tanggal_sp_tap || suspect.tgl_sp_tap_tsk || ''
    });
  };

  const handlePromoteToSuspect = (subject) => {
    // Alur formil: Pengguna diarahkan langsung ke Modul Generate Dokumen (SP.Tap TSK)
    if (typeof onGenerateDocForCase === 'function') {
      onGenerateDocForCase(caseItem, 'SP_TAP_TSK', subject.id);
    }
  };

  const handleUpdateSuspect = async (suspectId) => {
    try {
      if (!formData.nama?.trim()) {
        alert('Nama subjek wajib diisi.');
        return;
      }

      setSubmittingSuspect(true);
      const birthDate = formData.tanggal_lahir || formData.tgl_lahir || null;

      const payload = {
        nama: formData.nama.trim(),
        nik: formData.nik?.trim() || '-',
        tempat_lahir: formData.tempat_lahir?.trim() || '',
        tgl_lahir: birthDate ? birthDate : null,
        umur: formData.umur ? String(formData.umur).trim() : null,
        jenis_kelamin: formData.jenis_kelamin || 'Laki-laki',
        pekerjaan: formData.pekerjaan?.trim() || '',
        kewarganegaraan: formData.kewarganegaraan?.trim() || 'Indonesia',
        pendidikan: formData.pendidikan || 'SMA',
        agama: formData.agama || 'Islam',
        status_pernikahan: formData.status_pernikahan || 'Kawin',
        alamat: formData.alamat?.trim() || '',
        kontak: formData.kontak?.trim() || '',
        status: editingSuspect?.status || 'terlapor',
        status_subjek: editingSuspect?.status || 'terlapor',
        nomor_sp_tap: editingSuspect?.nomor_sp_tap || editingSuspect?.no_sp_tap_tsk || null,
        no_sp_tap_tsk: editingSuspect?.no_sp_tap_tsk || editingSuspect?.nomor_sp_tap || null,
        tanggal_sp_tap: editingSuspect?.tanggal_sp_tap || editingSuspect?.tgl_sp_tap_tsk || null,
        tgl_sp_tap_tsk: editingSuspect?.tgl_sp_tap_tsk || editingSuspect?.tanggal_sp_tap || null,
        urutan_tersangka: editingSuspect?.urutan_tersangka || null,
        status_tersangka_label: editingSuspect?.status_tersangka_label || null,
      };

      const isRealId = suspectId && !String(suspectId).startsWith('legacy-') && !String(suspectId).startsWith('suspect-');

      if (isRealId) {
        let updatePayload = { ...payload };
        let { error } = await supabase
          .from('case_suspects')
          .update(updatePayload)
          .eq('id', suspectId);

        // Fallback jika ada kolom yang tidak ditemukan di schema cache
        if (error && error.message && error.message.includes("Could not find the '")) {
          const match = error.message.match(/Could not find the '([^']+)' column/);
          if (match && match[1]) {
            delete updatePayload[match[1]];
            const retry = await supabase
              .from('case_suspects')
              .update(updatePayload)
              .eq('id', suspectId);
            error = retry.error;
          }
        }

        if (error) throw error;
      } else {
        const insertPayload = {
          ...payload,
          case_id: caseItem.id,
          created_at: new Date().toISOString()
        };
        const { error } = await supabase
          .from('case_suspects')
          .insert([insertPayload]);
        
        if (error) throw error;
      }

      // Muat ulang data tersangka dan perkara agar UI langsung ter-update
      await fetchSuspects();

      if (typeof fetchCaseDetail === 'function') {
        await fetchCaseDetail();
      } else if (typeof loadData === 'function') {
        await loadData();
      }

      if (onUpdateCase && caseItem) {
        const updatedRef = {
          ...(caseItem.references || {}),
          no_sp_tap_tsk: payload.no_sp_tap_tsk,
          tgl_sp_tap_tsk: payload.tanggal_sp_tap
        };
        onUpdateCase({
          ...caseItem,
          references: updatedRef
        });
      }

      const isTsk = editingSuspect?.status === 'tersangka';
      setNotice({
        type: 'success',
        message: `Data ${isTsk ? 'Tersangka' : 'Terlapor'} '${payload.nama}' berhasil diperbarui!`
      });

      setEditingSuspect(null);
    } catch (err) {
      console.error("Gagal update data tersangka:", err);
      alert(`Gagal menyimpan perubahan: ${err.message}`);
    } finally {
      setSubmittingSuspect(false);
    }
  };

  const handleSaveEditSuspect = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (editingSuspect) {
      await handleUpdateSuspect(editingSuspect.id);
    }
  };

  const handleDeleteSuspect = async (subject) => {
    const isTsk = subject.status === 'tersangka';
    if (!window.confirm(`Apakah Anda yakin ingin menghapus data ${isTsk ? 'Tersangka' : 'Terlapor'} '${subject.nama}' dari berkas perkara ini?`)) return;

    try {
      const isRealId = subject.id && !String(subject.id).startsWith('legacy-') && !String(subject.id).startsWith('suspect-');
      if (isRealId) {
        await supabase.from('case_suspects').delete().eq('id', subject.id);
      }

      const updatedList = (caseItem.terlapor_list || []).filter(t => t.id !== subject.id && t.nama !== subject.nama);
      try {
        await supabase.from('cases').update({ terlapor_list: updatedList }).eq('id', caseItem.id);
      } catch (cErr) {
        console.warn('Sync delete to cases.terlapor_list notice:', cErr);
      }
      if (onUpdateCase && caseItem) {
        onUpdateCase({ ...caseItem, terlapor_list: updatedList });
      }

      setSuspects((prev) => prev.filter((s) => s.id !== subject.id));
      setNotice({
        type: 'success',
        message: `Data '${subject.nama}' berhasil dihapus dari berkas perkara!`
      });
    } catch (err) {
      console.error('Error deleting subject:', err);
      alert(`Gagal menghapus: ${err.message}`);
    }
  };

  if (!caseItem) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '920px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(255, 42, 42, 0.12)',
              border: '1px solid rgba(255, 42, 42, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <ShieldAlert size={22} color="#FF2A2A" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-neutral" style={{ background: '#FFFFFF', color: '#0B0E14', fontWeight: 700 }}>{caseItem.status?.toUpperCase() || 'ACTIVE'}</span>
                <span className="mono" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {caseItem.nomor_lp || caseItem.no_lp}
                </span>
              </div>
              <h3 style={{ margin: '4px 0 0', fontSize: '17px', fontWeight: 700 }}>
                {caseItem.tindak_pidana} ({caseItem.dasar_pasal_uu || caseItem.pasal_uu})
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {(() => {
              const prog = computeGuideProgress(guideData);
              if (guideStatus === 'active') {
                return (
                  <button
                    type="button"
                    onClick={() => setGuideModalMode(guideData?.steps?.length > 0 ? 'viewer' : 'setup')}
                    className="btn btn-sm"
                    style={{
                      gap: '6px',
                      fontSize: '12px',
                      padding: '6px 12px',
                      background: 'rgba(255, 42, 42, 0.16)',
                      border: '1px solid rgba(255, 42, 42, 0.5)',
                      color: '#FDA4AF',
                      fontWeight: 700
                    }}
                    title="Buka Panduan Alur & Ambang Batas Penanganan Perkara (KUHAP 2025)"
                  >
                    <Compass size={14} color="#FF3B3B" />
                    <span>Panduan Alur ({prog.completedCount}/{prog.totalCount} Selesai)</span>
                  </button>
                );
              }
              return (
                <button
                  type="button"
                  onClick={() => setGuideModalMode('setup')}
                  className="btn btn-secondary btn-sm"
                  style={{ gap: '6px', fontSize: '12px', padding: '6px 11px' }}
                  title="Buat Panduan Alur Cepat 1 Hari (KUHAP 2025)"
                >
                  <Compass size={14} color="#94A3B8" />
                  <span>+ Panduan Alur Cepat</span>
                </button>
              );
            })()}

            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="btn btn-secondary btn-sm"
              style={{ gap: '6px', fontSize: '12px', padding: '6px 12px' }}
              title="Edit Data Berkas Perkara"
            >
              <Edit3 size={14} color="#FF3B3B" />
              <span>Edit Perkara</span>
            </button>

            <button 
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '6px',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxHeight: '76vh', overflowY: 'auto' }}>
          {notice && (
            <div style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: notice.type === 'success' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${notice.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'}`,
              color: '#FFF',
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <CheckCircle2 size={16} color={notice.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'} />
              <span>{notice.message}</span>
            </div>
          )}

          {/* Locus & Tempus Info Box */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
            padding: '14px',
            background: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-glass)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <MapPin size={16} color="#FF3B3B" style={{ marginTop: '3px' }} />
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Tempat Kejadian (Locus Delicti)
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>
                  {caseItem.locus}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <Calendar size={16} color="#FF3B3B" style={{ marginTop: '3px' }} />
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Waktu Kejadian (Tempus Delicti)
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>
                  {caseItem.tempus}
                </div>
              </div>
            </div>
          </div>

          {/* Pelapor Info */}
          <div style={{
            padding: '14px 16px',
            background: 'rgba(19, 29, 53, 0.4)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <User size={18} color="#60A5FA" />
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#60A5FA', textTransform: 'uppercase' }}>
                  Pelapor / Saksi Korban
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, marginTop: '2px' }}>
                  {caseItem.nama_pelapor || caseItem.pelapor_name}
                </div>
              </div>
            </div>

            <div>
              <span className="badge badge-blue" style={{ fontSize: '11px' }}>
                Terlapor Terdaftar: {caseItem.nama_terlapor || caseItem.terlapor_name || '-'}
              </span>
            </div>
          </div>

          {/* SECTION IDENTITAS KORBAN / SAKSI KORBAN */}
          {(() => {
            const registeredVictims = Array.isArray(caseItem.victims)
              ? caseItem.victims
              : (Array.isArray(caseItem.references?.victims) ? caseItem.references.victims : []);

            return (
              <div style={{
                padding: '14px 16px',
                background: 'rgba(168, 85, 247, 0.05)',
                border: '1px solid rgba(168, 85, 247, 0.25)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <UserCheck size={18} color="#C084FC" />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#C084FC', textTransform: 'uppercase' }}>
                        Daftar Identitas Korban ({registeredVictims.length > 0 ? registeredVictims.length : '1 Default'})
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {registeredVictims.length > 0
                          ? 'Data korban tersimpan lengkap untuk dokumen VER & Perlindungan Hak Korban'
                          : 'Belum ada korban spesifik; generator otomatis merujuk ke data Pelapor'}
                      </div>
                    </div>
                  </div>
                  {registeredVictims.length > 0 && (
                    <span style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#E9D5FF',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                    }}>
                      {registeredVictims.length} Korban Terdaftar
                    </span>
                  )}
                </div>

                {registeredVictims.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px', marginTop: '4px' }}>
                    {registeredVictims.map((vic, vIdx) => (
                      <div
                        key={vic.id || vIdx}
                        style={{
                          padding: '10px 12px',
                          background: 'rgba(15, 23, 42, 0.6)',
                          border: '1px solid rgba(168, 85, 247, 0.2)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, color: '#F3E8FF' }}>
                            {vIdx + 1}. {vic.nama || 'Tanpa Nama'}
                          </span>
                          {vIdx === 0 && (
                            <span style={{ fontSize: '10px', color: '#86EFAC', background: 'rgba(34, 197, 94, 0.15)', padding: '1px 5px', borderRadius: '4px' }}>
                              Utama
                            </span>
                          )}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                          NIK: <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{vic.nik || '-'}</span> | {vic.jenis_kelamin || 'Laki-laki'} | {vic.umur ? `${vic.umur} Thn` : '-'}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                          Pekerjaan: {vic.pekerjaan || '-'} | Agama: {vic.agama || '-'}
                        </div>
                        {vic.alamat && (
                          <div style={{ color: 'var(--text-muted)', fontSize: '10.5px', marginTop: '2px' }}>
                            Alamat: {vic.alamat}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', padding: '4px 0' }}>
                    Korban otomatis disinkronkan ke Pelapor: <strong>{caseItem.nama_pelapor || caseItem.pelapor_name}</strong>. Untuk menambah atau mengubah 10 data identitas korban, klik tombol "Edit Perkara".
                  </div>
                )}
              </div>
            );
          })()}

          {/* SECTION MANAJEMEN SUBJEK PERKARA (TERLAPOR & TERSANGKA) */}
          {(() => {
            const tersangkaCount = suspects.filter(s => (s.status === 'tersangka' || !s.status)).length;
            const terlaporCount = suspects.filter(s => s.status === 'terlapor').length;
            const filteredSubjects = suspects.filter(s => {
              if (subjekTab === 'tersangka') return s.status === 'tersangka' || !s.status;
              if (subjekTab === 'terlapor') return s.status === 'terlapor';
              return true;
            });

            return (
              <div style={{
                padding: '16px',
                background: 'rgba(239, 68, 68, 0.03)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldAlert size={18} color="var(--accent-red)" />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-red)', textTransform: 'uppercase' }}>
                        Manajemen Subjek Perkara ({suspects.length})
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        Identitas yuridis Terlapor. Penetapan status Tersangka resmi dilakukan melalui modul Generate Dokumen.
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        resetSuspectForm();
                        setIsModalOpen(true);
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{
                        borderColor: 'rgba(255, 42, 42, 0.4)',
                        color: '#FF3B3B',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <UserPlus size={14} />
                      <span>+ Tambah Terlapor</span>
                    </button>
                  </div>
                </div>

                {/* Filter Tabs Subjek */}
                <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid rgba(148, 163, 184, 0.14)', paddingBottom: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setSubjekTab('all')}
                    className={`btn btn-xs ${subjekTab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '11px', borderRadius: '20px', padding: '3px 10px' }}
                  >
                    Semua Subjek ({suspects.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjekTab('tersangka')}
                    className={`btn btn-xs ${subjekTab === 'tersangka' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ 
                      fontSize: '11px', 
                      borderRadius: '20px', 
                      padding: '3px 10px',
                      background: subjekTab === 'tersangka' ? 'var(--accent-red)' : undefined
                    }}
                  >
                    Tersangka Resmi ({tersangkaCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjekTab('terlapor')}
                    className={`btn btn-xs ${subjekTab === 'terlapor' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ 
                      fontSize: '11px', 
                      borderRadius: '20px', 
                      padding: '3px 10px',
                      borderColor: subjekTab === 'terlapor' ? '#FF2A2A' : undefined,
                      color: subjekTab === 'terlapor' ? '#FFF' : undefined,
                      background: subjekTab === 'terlapor' ? '#FF2A2A' : undefined
                    }}
                  >
                    Terlapor ({terlaporCount})
                  </button>
                </div>

                {filteredSubjects.length === 0 ? (
                  <div style={{
                    padding: '24px',
                    textAlign: 'center',
                    background: 'rgba(15, 23, 42, 0.6)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed rgba(239, 68, 68, 0.25)',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px'
                  }}>
                    <ShieldAlert size={28} color="var(--accent-red)" style={{ margin: '0 auto 8px', opacity: 0.6 }} />
                    <div>
                      {subjekTab === 'tersangka' 
                        ? 'Belum ada pihak yang ditetapkan sebagai tersangka pada perkara ini.'
                        : subjekTab === 'terlapor'
                        ? 'Belum ada data Terlapor yang tercatat.'
                        : 'Belum ada subjek perkara (terlapor) yang tercatat.'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Gunakan tombol <strong>"+ Tambah Terlapor"</strong> di atas untuk menambahkan.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {filteredSubjects.map((s, idx) => {
                      const isTsk = (s.status === 'tersangka' || !s.status);
                      const spTapNum = s.nomor_sp_tap || s.no_sp_tap_tsk;
                      const spTapDate = s.tanggal_sp_tap || s.tgl_sp_tap_tsk;

                      return (
                        <div 
                          key={s.id || idx}
                          style={{
                            padding: '14px',
                            background: 'rgba(15, 23, 42, 0.7)',
                            border: isTsk ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
                            borderRadius: 'var(--radius-md)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                              <span 
                                className={`badge ${isTsk ? 'badge-red' : 'badge-amber'}`} 
                                style={{ fontSize: '11px', fontWeight: 700 }}
                              >
                                {isTsk ? `TERSANGKA ${idx + 1}` : `TERLAPOR ${idx + 1}`}
                              </span>
                              <span style={{ fontSize: '14px', fontWeight: 700, color: '#FFF' }}>
                                {s.nama}
                              </span>
                              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                (NIK: {s.nik || '-'})
                              </span>
                            </div>

                            {/* Tombol aksi promote / edit / delete */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {!isTsk ? (
                                <button
                                  type="button"
                                  onClick={() => handlePromoteToSuspect(s)}
                                  className="btn btn-xs"
                                  style={{
                                    background: 'rgba(255, 42, 42, 0.14)',
                                    border: '1px solid rgba(255, 42, 42, 0.45)',
                                    color: '#FF3B3B',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600
                                  }}
                                  title="Terbitkan Surat Penetapan Tersangka untuk Terlapor ini"
                                >
                                  <FileCheck2 size={13} />
                                  <span>Tetapkan Tersangka (SP.Tap TSK)</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onGenerateDocForCase && onGenerateDocForCase(caseItem, 'SP_TAP_TSK', s.id)}
                                  className="btn btn-xs"
                                  style={{
                                    background: 'rgba(59, 130, 246, 0.15)',
                                    border: '1px solid rgba(59, 130, 246, 0.4)',
                                    color: '#60A5FA',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    fontSize: '11px'
                                  }}
                                  title="Lihat atau Ralat Dokumen SP.Tap TSK"
                                >
                                  <FileCheck2 size={13} />
                                  <span>Ralat / Cetak SP.Tap</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleOpenEditSuspect(s)}
                                className="btn btn-secondary btn-xs"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 8px',
                                  fontSize: '11px'
                                }}
                                title="Edit Identitas & Data SP.TAP"
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteSuspect(s)}
                                className="btn btn-secondary btn-xs"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 8px',
                                  fontSize: '11px',
                                  color: 'var(--accent-red)',
                                  borderColor: 'rgba(239, 68, 68, 0.3)'
                                }}
                                title="Hapus Data Subjek"
                              >
                                <Trash2 size={13} />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>

                          {/* Info SP.TAP untuk Tersangka */}
                          {isTsk && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              background: 'rgba(239, 68, 68, 0.08)',
                              padding: '6px 10px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid rgba(239, 68, 68, 0.15)',
                              fontSize: '11px'
                            }}>
                              <span style={{ color: 'var(--accent-red)', fontWeight: 700 }}>SP.TAP.TSK:</span>
                              <span className="mono badge badge-purple" style={{ fontSize: '11px' }}>
                                {spTapNum || 'Belum diisi'}
                              </span>
                              {spTapDate && (
                                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                                  Tgl: {spTapDate}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Detail Yuridis */}
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '6px 16px',
                            fontSize: '11.5px',
                            color: 'var(--text-secondary)',
                            background: 'rgba(0, 0, 0, 0.2)',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-sm)'
                          }}>
                            <div>TTL: <strong style={{ color: '#FFF' }}>{s.tempat_lahir || '-'}, {s.tgl_lahir || '-'}</strong> ({s.umur ? (String(s.umur).includes('Tahun') ? s.umur : `${s.umur} Thn`) : '-'})</div>
                            <div>Jenis Kelamin: <strong style={{ color: '#FFF' }}>{s.jenis_kelamin || 'Laki-laki'}</strong></div>
                            <div>Agama: <strong style={{ color: '#FFF' }}>{s.agama || 'Islam'}</strong></div>
                            <div>Pekerjaan: <strong style={{ color: '#FFF' }}>{s.pekerjaan || '-'}</strong></div>
                            <div>Pendidikan: <strong style={{ color: '#FFF' }}>{s.pendidikan || 'SMA'}</strong></div>
                            <div>Status Kawin: <strong style={{ color: '#FFF' }}>{s.status_pernikahan || '-'}</strong></div>
                            <div style={{ gridColumn: '1 / -1' }}>Alamat: <strong style={{ color: '#FFF' }}>{s.alamat || '-'}</strong></div>
                          </div>

                          {/* Riwayat Rantai Surat Perorangan jika Tersangka */}
                          {isTsk && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '11px' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Rantai Surat Perorangan:</span>
                              {s.no_sprin_kap && (
                                <span className="badge badge-amber mono" title="Nomor SP.KAP">
                                  SP.KAP: {s.no_sprin_kap}
                                </span>
                              )}
                              {s.no_sprin_han && (
                                <span className="badge badge-red mono" title="Nomor SP.HAN">
                                  SP.HAN: {s.no_sprin_han}
                                </span>
                              )}
                              {s.no_panjang_han_kn && (
                                <span className="badge badge-blue mono" title="Perpanjangan Tahanan Kejaksaan">
                                  PANJANG.HAN: {s.no_panjang_han_kn}
                                </span>
                              )}
                              {!s.no_sprin_kap && !s.no_sprin_han && (
                                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                  Belum diterbitkan penangkapan/penahanan
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Pejabat & Tim Penyidik Penanggung Jawab */}
          <div style={{
            padding: '14px 16px',
            background: 'rgba(17, 22, 31, 0.72)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={16} color="#FF3B3B" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#FF3B3B', textTransform: 'uppercase' }}>
                Pejabat & Tim Penyidik Penanggung Jawab
              </span>
            </div>

            {/* Kasat Reskrim */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 12px',
                background: 'rgba(255, 42, 42, 0.12)',
                border: '1px solid rgba(255, 42, 42, 0.4)',
                borderRadius: 'var(--radius-md)',
              }}>
                <span className="badge badge-neutral" style={{ fontSize: '10px', background: '#FFFFFF', color: '#0B0E14', fontWeight: 700 }}>
                  KASAT RESKRIM
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#FFF' }}>
                  {caseItem.kasat_nama || 'Belum diisi'}
                </span>
                {caseItem.kasat_pangkat && (
                  <span className="mono" style={{ fontSize: '11px', color: '#FF6B6B' }}>
                    ({caseItem.kasat_pangkat} / NRP: {caseItem.kasat_nrp || '-'})
                  </span>
                )}
              </div>
            </div>

            {/* Tim Penyidik 1 s.d. 5 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {(() => {
                const invList = Array.isArray(caseItem.investigators) ? caseItem.investigators : [];
                let activePenanganSlot = 1;
                if (caseItem.penyidik_penangan_index) {
                  activePenanganSlot = Number(caseItem.penyidik_penangan_index);
                } else if (caseItem.references?.penyidik_penangan_index) {
                  activePenanganSlot = Number(caseItem.references.penyidik_penangan_index);
                } else if (caseItem.references?.penyidik_penangan?.index) {
                  activePenanganSlot = Number(caseItem.references.penyidik_penangan.index);
                } else if (caseItem.penyidik_penangan?.index) {
                  activePenanganSlot = Number(caseItem.penyidik_penangan.index);
                } else if (invList.length > 0) {
                  const found = invList.find((i) => i.is_penangan === true || i.is_penangan === 'true' || i.is_penangan === 1);
                  if (found) activePenanganSlot = Number(found.role_order) || (invList.indexOf(found) + 1);
                }

                return [1, 2, 3, 4, 5].map((slot) => {
                  const invItem = invList.find((i) => Number(i.role_order) === slot);
                  const nama = caseItem[`penyidik_${slot}_nama`] || invItem?.nama;
                  const pangkat = caseItem[`penyidik_${slot}_pangkat`] || invItem?.pangkat;
                  const nrp = caseItem[`penyidik_${slot}_nrp`] || invItem?.nrp;
                  const jabatan = caseItem[`penyidik_${slot}_jabatan`] || invItem?.jabatan;

                  const isPenangan = slot === activePenanganSlot;

                  if (!nama) return null;

                return (
                  <div key={slot} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 12px',
                    background: slot === 1 ? 'rgba(255, 42, 42, 0.1)' : 'var(--bg-elevated)',
                    border: slot === 1 ? '1px solid rgba(255, 42, 42, 0.4)' : '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                  }}>
                    <span className={slot === 1 ? 'badge badge-green' : 'badge badge-gray'} style={{ fontSize: '10px' }}>
                      {slot === 1 ? 'Kanit / P1' : `Penyidik ${slot}`}
                    </span>
                    {isPenangan && (
                      <span className="badge" style={{ fontSize: '9.5px', background: 'rgba(255, 42, 42, 0.16)', border: '1px solid #FF2A2A', color: '#FF3B3B' }}>
                        Penyidik Penangan
                      </span>
                    )}
                    <span style={{ fontSize: '13px', fontWeight: 500 }}>
                      {nama}
                    </span>
                    <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      ({pangkat || '-'} {nrp ? `NRP: ${nrp}` : ''})
                    </span>
                    {jabatan && (
                      <span style={{ fontSize: '10px', color: '#CBD5E1' }}>
                        [{jabatan}]
                      </span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>

          {/* Riwayat Dokumen Mindik Terkait */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase' }}>
                Dokumen Administrasi Penyidikan ({caseDocuments.length})
              </div>
              <button
                onClick={() => {
                  onClose();
                  onGenerateDocForCase(caseItem);
                }}
                className="btn btn-primary btn-sm"
              >
                <FileSignature size={14} />
                <span>+ Buat Dokumen untuk Perkara Ini</span>
              </button>
            </div>

            {caseDocuments.length === 0 ? (
              <div style={{
                padding: '20px',
                textAlign: 'center',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-secondary)',
                fontSize: '13px',
              }}>
                Belum ada dokumen yang digenerate untuk perkara ini.
              </div>
            ) : (
              <div className="table-container">
                <table className="tactical-table">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Dokumen</th>
                      <th>Nomor Surat</th>
                      <th>Tanggal Dikeluarkan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {caseDocuments.map((doc) => (
                      <tr key={doc.id}>
                        <td>
                          <span className="badge badge-cyan mono">{doc.template_code}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{doc.doc_title}</td>
                        <td className="mono">{doc.doc_number || '-'}</td>
                        <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                          {doc.created_at}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <button onClick={onClose} className="btn btn-secondary btn-sm">
            Tutup
          </button>
          <button 
            onClick={() => {
              onClose();
              onGenerateDocForCase(caseItem);
            }} 
            className="btn btn-primary btn-sm"
          >
            <FileSignature size={14} />
            <span>Generate Mindik Sekarang</span>
          </button>
        </div>
      </div>

      {/* MODAL INPUT SUBJEK BARU (TERLAPOR ATAU TERSANGKA) */}
      {isModalOpen && (
        <div 
          className="modal-backdrop" 
          style={{ zIndex: 1100 }}
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            className="modal-content" 
            style={{ 
              maxWidth: '680px', 
              border: suspectForm.status === 'terlapor' ? '1px solid #FF2A2A' : '1px solid var(--accent-red)' 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: suspectForm.status === 'terlapor' ? 'rgba(255, 42, 42, 0.14)' : 'rgba(255, 42, 42, 0.18)',
                  border: suspectForm.status === 'terlapor' ? '1px solid #FF2A2A' : '1px solid var(--accent-red)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {suspectForm.status === 'terlapor' ? <User size={18} color="#FF3B3B" /> : <UserPlus size={18} color="var(--accent-red)" />}
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', margin: 0, fontWeight: 700 }}>
                    {suspectForm.status === 'terlapor' ? 'Tambah Data Terlapor' : 'Penetapan Tersangka Baru (SP.TAP.TSK)'}
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Input identitas yuridis untuk perkara {caseItem.nomor_lp || caseItem.no_lp}
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSuspect}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '68vh', overflowY: 'auto' }}>
                {/* Status Formil: Terlapor */}
                <div style={{
                  padding: '10px 14px',
                  background: 'rgba(255, 42, 42, 0.1)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid rgba(255, 42, 42, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <Info size={16} color="#FF3B3B" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: '12px', color: '#CBD5E1' }}>
                    Status awal pihak yang ditambahkan adalah <strong>Terlapor</strong>. Penerbitan status Tersangka dan penomoran resmi <strong>SP.Tap TSK</strong> diterbitkan melalui modul Generate Dokumen.
                  </div>
                </div>

                {/* Nama Lengkap & NIK */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      Nama Lengkap <span style={{ color: 'var(--accent-red)' }}>*</span>
                    </label>
                    <input
                      type="text"
                      name="nama"
                      value={suspectForm.nama}
                      onChange={handleInputChange}
                      placeholder="Nama lengkap sesuai identitas..."
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      NIK (Nomor Induk Kependudukan)
                    </label>
                    <input
                      type="text"
                      name="nik"
                      value={suspectForm.nik}
                      onChange={handleInputChange}
                      placeholder="16 digit NIK..."
                      className="form-input mono"
                    />
                  </div>
                </div>

                {/* TTL, Umur, Jenis Kelamin */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Tempat Lahir</label>
                    <input
                      type="text"
                      name="tempat_lahir"
                      value={suspectForm.tempat_lahir}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Tanggal Lahir</label>
                    <input
                      type="date"
                      name="tgl_lahir"
                      value={suspectForm.tgl_lahir}
                      onChange={handleInputChange}
                      className="form-input mono"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Umur (Thn)</label>
                    <input
                      type="text"
                      name="umur"
                      value={suspectForm.umur}
                      onChange={handleInputChange}
                      placeholder="35"
                      className="form-input mono"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Jenis Kelamin</label>
                    <select
                      name="jenis_kelamin"
                      value={suspectForm.jenis_kelamin}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                </div>

                {/* Agama, Pekerjaan, Kewarganegaraan */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Agama</label>
                    <select
                      name="agama"
                      value={suspectForm.agama}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Pekerjaan</label>
                    <input
                      type="text"
                      name="pekerjaan"
                      value={suspectForm.pekerjaan}
                      onChange={handleInputChange}
                      placeholder="Petani / Swasta..."
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Kewarganegaraan</label>
                    <input
                      type="text"
                      name="kewarganegaraan"
                      value={suspectForm.kewarganegaraan}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>
                </div>

                {/* Pendidikan & Status Perkawinan */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Pendidikan Terakhir</label>
                    <select
                      name="pendidikan"
                      value={suspectForm.pendidikan}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA / Sederajat</option>
                      <option value="D3">Diploma (D3)</option>
                      <option value="S1">Sarjana (S1)</option>
                      <option value="S2">Magister (S2)</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Status Pernikahan</label>
                    <select
                      name="status_pernikahan"
                      value={suspectForm.status_pernikahan}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="Belum Kawin">Belum Kawin</option>
                      <option value="Kawin">Kawin</option>
                      <option value="Cerai Hidup">Cerai Hidup</option>
                      <option value="Cerai Mati">Cerai Mati</option>
                    </select>
                  </div>
                </div>

                {/* Alamat Lengkap */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Alamat Tempat Tinggal Lengkap</label>
                  <textarea
                    name="alamat"
                    value={suspectForm.alamat}
                    onChange={handleInputChange}
                    placeholder="Alamat domisili lengkap..."
                    className="form-textarea"
                    style={{ minHeight: '60px' }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-sm">
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={submittingSuspect} 
                  className="btn btn-primary btn-sm" 
                  style={{ background: '#D97706', borderColor: '#D97706' }}
                >
                  <UserPlus size={14} />
                  <span>
                    {submittingSuspect ? 'Menyimpan...' : 'Simpan Data Terlapor'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT DATA SUBJEK (TERLAPOR ATAU TERSANGKA) */}
      {editingSuspect && (
        <div 
          className="modal-backdrop" 
          style={{ zIndex: 1100 }}
          onClick={() => setEditingSuspect(null)}
        >
          <div 
            className="modal-content" 
            style={{ 
              maxWidth: '680px', 
              border: formData.status === 'terlapor' ? '1px solid #FF2A2A' : '1px solid var(--accent-red)' 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: formData.status === 'terlapor' ? 'rgba(255, 42, 42, 0.14)' : 'rgba(255, 42, 42, 0.18)',
                  border: formData.status === 'terlapor' ? '1px solid #FF2A2A' : '1px solid var(--accent-red)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Edit3 size={18} color={formData.status === 'terlapor' ? '#FF3B3B' : 'var(--accent-red)'} />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', margin: 0, fontWeight: 700 }}>
                    {formData.status === 'terlapor' ? 'Edit Data Terlapor' : 'Edit Data Tersangka (SP.TAP.TSK)'}
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Perbarui identitas yuridis subjek perkara
                  </div>
                </div>
              </div>

              <button 
                type="button"
                onClick={() => setEditingSuspect(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEditSuspect}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '68vh', overflowY: 'auto' }}>
                {/* Status Switcher */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>
                    Status Yuridis Subjek <span style={{ color: 'var(--accent-red)' }}>*</span>
                  </label>
                  {/* Status Formil & Informasi SP.Tap TSK */}
                {editingSuspect?.status === 'tersangka' || editingSuspect?.nomor_sp_tap || editingSuspect?.no_sp_tap_tsk ? (
                  <div style={{
                    padding: '12px 14px',
                    background: 'rgba(255, 42, 42, 0.1)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(255, 42, 42, 0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge badge-red" style={{ fontSize: '10.5px', fontWeight: 700 }}>
                        {editingSuspect.status_tersangka_label || 'TERSANGKA RESMI'}
                      </span>
                      <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: '#FFF' }}>
                        SP.Tap: {editingSuspect.nomor_sp_tap || editingSuspect.no_sp_tap_tsk || '-'}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        (Tgl: {editingSuspect.tanggal_sp_tap || editingSuspect.tgl_sp_tap_tsk || '-'})
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      Penomoran dan tanggal penetapan tersangka bersifat resmi. Untuk merevisi atau merinci ralat SP.Tap Tsk, silakan buka menu <strong>Generate Dokumen (SP.Tap TSK)</strong>.
                    </div>
                  </div>
                ) : (
                  <div style={{
                    padding: '10px 14px',
                    background: 'rgba(255, 42, 42, 0.1)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(255, 42, 42, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <Info size={16} color="#FF3B3B" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: '12px', color: '#CBD5E1' }}>
                      Status Formil: <strong>Terlapor</strong>. Penetapan status Tersangka beserta penomoran resmi dilakukan melalui modul <strong>Generate Dokumen (SP.Tap TSK)</strong>.
                    </div>
                  </div>
                )}
                </div>

                {/* Nama & NIK */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      Nama Lengkap <span style={{ color: 'var(--accent-red)' }}>*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.nama}
                      onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                      placeholder="Nama lengkap sesuai identitas..."
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">NIK (Nomor Induk Kependudukan)</label>
                    <input
                      type="text"
                      value={formData.nik}
                      onChange={(e) => setFormData(prev => ({ ...prev, nik: e.target.value }))}
                      placeholder="16 digit NIK..."
                      className="form-input mono"
                    />
                  </div>
                </div>

                {/* TTL, Umur, Jenis Kelamin */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Tempat Lahir</label>
                    <input
                      type="text"
                      value={formData.tempat_lahir}
                      onChange={(e) => setFormData(prev => ({ ...prev, tempat_lahir: e.target.value }))}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Tanggal Lahir</label>
                    <input
                      type="date"
                      value={formData.tanggal_lahir || formData.tgl_lahir || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        const birthYear = new Date(val).getFullYear();
                        const currentYear = new Date().getFullYear();
                        const calculatedAge = !isNaN(birthYear) ? String(Math.max(1, currentYear - birthYear)) : formData.umur;
                        setFormData(prev => ({ ...prev, tanggal_lahir: val, tgl_lahir: val, umur: calculatedAge }));
                      }}
                      className="form-input mono"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Umur (Thn)</label>
                    <input
                      type="text"
                      value={formData.umur}
                      onChange={(e) => setFormData(prev => ({ ...prev, umur: e.target.value }))}
                      className="form-input mono"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Jenis Kelamin</label>
                    <select
                      value={formData.jenis_kelamin || 'Laki-laki'}
                      onChange={(e) => setFormData(prev => ({ ...prev, jenis_kelamin: e.target.value }))}
                      className="form-select"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                </div>

                {/* Agama, Pekerjaan, Kewarganegaraan */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Agama</label>
                    <select
                      value={formData.agama || 'Islam'}
                      onChange={(e) => setFormData(prev => ({ ...prev, agama: e.target.value }))}
                      className="form-select"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Pekerjaan</label>
                    <input
                      type="text"
                      value={formData.pekerjaan}
                      onChange={(e) => setFormData(prev => ({ ...prev, pekerjaan: e.target.value }))}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Kewarganegaraan</label>
                    <input
                      type="text"
                      value={formData.kewarganegaraan || 'Indonesia'}
                      onChange={(e) => setFormData(prev => ({ ...prev, kewarganegaraan: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                </div>

                {/* Pendidikan & Status Nikah */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Pendidikan Terakhir</label>
                    <select
                      value={formData.pendidikan || 'SMA'}
                      onChange={(e) => setFormData(prev => ({ ...prev, pendidikan: e.target.value }))}
                      className="form-select"
                    >
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA / Sederajat</option>
                      <option value="D3">Diploma (D3)</option>
                      <option value="S1">Sarjana (S1)</option>
                      <option value="S2">Magister (S2)</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Status Pernikahan</label>
                    <select
                      value={formData.status_pernikahan || 'Kawin'}
                      onChange={(e) => setFormData(prev => ({ ...prev, status_pernikahan: e.target.value }))}
                      className="form-select"
                    >
                      <option value="Belum Kawin">Belum Kawin</option>
                      <option value="Kawin">Kawin</option>
                      <option value="Cerai Hidup">Cerai Hidup</option>
                      <option value="Cerai Mati">Cerai Mati</option>
                    </select>
                  </div>
                </div>

                {/* Alamat */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Alamat Tempat Tinggal Lengkap</label>
                  <textarea
                    value={formData.alamat}
                    onChange={(e) => setFormData(prev => ({ ...prev, alamat: e.target.value }))}
                    className="form-textarea"
                    style={{ minHeight: '60px' }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setEditingSuspect(null)} className="btn btn-secondary btn-sm">
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={submittingSuspect} 
                  className="btn btn-primary btn-sm" 
                  style={{ background: formData.status === 'terlapor' ? '#D97706' : 'var(--accent-red)' }}
                >
                  <FileCheck2 size={14} />
                  <span>{submittingSuspect ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Berkas Perkara */}
      {isEditModalOpen && (
        <CaseEditModal
          isOpen={isEditModalOpen}
          caseItem={caseItem}
          personnel={personnel}
          onClose={() => setIsEditModalOpen(false)}
          onSaveSuccess={(updated) => {
            if (onUpdateCase) onUpdateCase(updated);
            setIsEditModalOpen(false);
          }}
        />
      )}

      {/* Modal Panduan Alur & Ambang Batas Penanganan Perkara (Hibrida 2-Pintu KUHAP 2025) */}
      {guideModalMode && (
        <CaseHandlingGuideModal
          isOpen={Boolean(guideModalMode)}
          mode={guideModalMode}
          caseItem={caseItem}
          suspects={suspects}
          guideData={guideData}
          onClose={handleCloseHandlingGuide}
          onDismissPrompt={handleDismissHandlingGuide}
          onChangeMode={(nextMode) => setGuideModalMode(nextMode)}
          onSaveGuideData={handleSaveHandlingGuide}
        />
      )}
    </div>
  );
}
