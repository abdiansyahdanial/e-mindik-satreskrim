import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Download, 
  Printer, 
  CheckCircle2, 
  RefreshCw, 
  FileText, 
  AlertCircle
} from 'lucide-react';
import { saveAs } from 'file-saver';
import { renderAsync } from 'docx-preview';
import { generateDocxBlob, resolveMindikDownloadFilenameFromContext } from '../services/mindikGenerator';
import { supabase } from '../supabaseClient';

const EMPTY_OBJECT = {};
const EMPTY_ARRAY = [];

export default function OfficialDocPreview({
  selectedCase,
  caseData,
  template,
  formValues = EMPTY_OBJECT,
  docDate = '',
  personnel = EMPTY_ARRAY,
  personnelList = EMPTY_ARRAY,
  activeSuspect = null,
  suspectsList = EMPTY_ARRAY,
  activeVictim = null,
  victimsList = EMPTY_ARRAY,
  archivedDocs = EMPTY_ARRAY,
  onSaveArchive,
  onBeforeFinalOutput,
  isSaved = false
}) {
  const [generatedDocxBlob, setGeneratedDocxBlob] = useState(null);
  const [generatedFilename, setGeneratedFilename] = useState('');
  const [viewerUrl, setViewerUrl] = useState(null);
  const [useLocalFallback, setUseLocalFallback] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRendered, setIsRendered] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState(null);
  const [downloadNoticeType, setDownloadNoticeType] = useState('success');
  const [errorMsg, setErrorMsg] = useState(null);

  const previewContainerRef = useRef(null);
  const iframeRef = useRef(null);
  const lastUploadedKeyRef = useRef(null);
  const requestSeqRef = useRef(0);
  const activeTempPathRef = useRef(null);

  const currentCase = selectedCase || caseData;
  const effectivePersonnelList = (Array.isArray(personnelList) && personnelList.length > 0)
    ? personnelList
    : (Array.isArray(personnel) ? personnel : EMPTY_ARRAY);

  const effectiveDocDate = docDate
    || formValues?.TANGGAL_SURAT
    || formValues?.DOC_DATE
    || formValues?.TGL_SURAT
    || formValues?.tanggal_surat
    || formValues?.doc_date
    || formValues?.tgl_surat
    || '';

  // Kunci dependensi primitif berbasis string JSON untuk mencegah infinite upload/render loop
  const renderKey = useMemo(() => {
    try {
      return JSON.stringify({
        templateId: template?.id || template?.code || template?.file_path || '',
        caseId: currentCase?.id || currentCase?.nomor_lp || currentCase?.no_lp || '',
        activeSuspectId: activeSuspect?.id || activeSuspect?.nama || '',
        activeVictimId: activeVictim?.id || activeVictim?.nama || '',
        docDate: effectiveDocDate,
        formValues,
        personnelList: effectivePersonnelList,
        suspectsList,
        archivedDocsSignature: Array.isArray(archivedDocs)
          ? archivedDocs.map((d) => `${d?.id || ''}:${d?.template_code || ''}:${d?.doc_number || ''}`).join('|')
          : ''
      });
    } catch {
      return `${template?.code || ''}_${currentCase?.id || ''}_${activeSuspect?.id || ''}_${effectiveDocDate}_fallback`;
    }
  }, [
    template?.id,
    template?.code,
    template?.file_path,
    currentCase?.id,
    currentCase?.nomor_lp,
    currentCase?.no_lp,
    activeSuspect?.id,
    activeSuspect?.nama,
    activeVictim?.id,
    activeVictim?.nama,
    effectiveDocDate,
    formValues,
    effectivePersonnelList,
    suspectsList,
    archivedDocs
  ]);

  // Helper hapus file sementara di bucket 'templates'
  const removeTempPreviewFile = (tempPath) => {
    if (!tempPath) return;
    supabase.storage
      .from('templates')
      .remove([tempPath])
      .catch((err) => {
        console.warn('Auto-cleanup temp preview notice:', err?.message || err);
      });
  };

  // Auto-cleanup file sementara saat modal pratinjau ditutup / komponen unmount
  useEffect(() => {
    return () => {
      if (activeTempPathRef.current) {
        const pathToCleanup = activeTempPathRef.current;
        activeTempPathRef.current = null;
        removeTempPreviewFile(pathToCleanup);
      }
    };
  }, []);

  useEffect(() => {
    const handleBeforePrint = () => {
      document.body.classList.add('printing-mindik-docx');
    };
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-mindik-docx');
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-mindik-docx');
    };
  }, []);

  const renderLocalDocxFallback = async (docxBlob) => {
    if (!previewContainerRef.current || !docxBlob) return;
    previewContainerRef.current.innerHTML = '';
    await renderAsync(docxBlob, previewContainerRef.current, null, {
      className: 'docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      experimental: true,
      trimXmlDeclaration: true,
      useBase64URL: true
    });
  };

  useEffect(() => {
    if (!template || !currentCase) {
      if (previewContainerRef.current) {
        previewContainerRef.current.innerHTML = '';
      }
      lastUploadedKeyRef.current = null;
      setGeneratedDocxBlob(null);
      setViewerUrl(null);
      setUseLocalFallback(false);
      setIsRendered(false);
      setIsLoading(false);
      return;
    }

    // Jika renderKey sama dengan yang sudah berhasil dirender, pastikan loading tidak tertahan
    if (lastUploadedKeyRef.current === renderKey) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const reqId = ++requestSeqRef.current;
    const isStale = () => !isMounted || requestSeqRef.current !== reqId;
    const isIsolatedLocalSource = typeof template?.file_path === 'string' && (
      /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(template.file_path) ||
      /^\/local-docx\//i.test(template.file_path)
    );

    setIsLoading(true);
    setErrorMsg(null);
    setGeneratedDocxBlob(null);
    setIsRendered(false);

    async function processAndUploadPreview() {
      try {
        // Tahap 1-7: Fetch master, baca arsip, susun konteks, render Docxtemplater, buat Blob
        const syncedFormValues = effectiveDocDate
          ? {
              ...formValues,
              TANGGAL_SURAT: effectiveDocDate,
              tanggal_surat: effectiveDocDate,
              DOC_DATE: effectiveDocDate,
              doc_date: effectiveDocDate,
              TGL_SURAT: effectiveDocDate,
              tgl_surat: effectiveDocDate
            }
          : formValues;
        const res = await generateDocxBlob({
          template,
          caseData: currentCase,
          activeCase: currentCase,
          activeSuspect,
          suspectsList,
          activeVictim,
          victimsList,
          formValues: syncedFormValues,
          docDate: effectiveDocDate,
          personnelList: effectivePersonnelList,
          archivedDocs
        });

        if (isStale()) return;

        if (!res?.hasPhysicalFile || !res?.blob) {
          throw new Error(
            res?.message ||
            `Template '${template.title || template.code || 'Dokumen'}' belum memiliki file master .docx di Supabase Storage.`
          );
        }

        const fallbackUnifiedName = resolveMindikDownloadFilenameFromContext({
          template,
          activeCase: currentCase,
          activeSuspect,
          suspectsList,
          activeVictim,
          formValues: syncedFormValues,
          dataMap: res?.dataMap || {},
          docDate: effectiveDocDate
        });
        const docxFilename = (res.filename || fallbackUnifiedName).replace(/\.pdf$/i, '.docx');
        setGeneratedDocxBlob(res.blob);
        setGeneratedFilename(docxFilename);

        // Tahap 8a: Render lokal via docx-preview untuk cetak langsung & fallback instan
        try {
          await renderLocalDocxFallback(res.blob);
        } catch (localRenderErr) {
          console.warn('Local docx-preview preparation notice:', localRenderErr);
        }

        if (isStale()) return;

        // Tahap 8b: Untuk sumber master lokal terisolasi (harness uji), JANGAN unggah ke bucket publik atau panggil penampil eksternal
        let officeEmbedSuccess = false;
        if (!isIsolatedLocalSource) {
          try {
            const tempPath = `temp-previews/preview_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.docx`;
            const { error: uploadError } = await supabase.storage
              .from('templates')
              .upload(tempPath, res.blob, {
                contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                upsert: true
              });

            if (uploadError) {
              throw uploadError;
            }

            if (isStale()) {
              removeTempPreviewFile(tempPath);
              return;
            }

            // Bersihkan file sementara sebelumnya jika ada
            if (activeTempPathRef.current && activeTempPathRef.current !== tempPath) {
              removeTempPreviewFile(activeTempPathRef.current);
            }
            activeTempPathRef.current = tempPath;

            // Ambil Signed URL (600 detik) atau Public URL dari bucket 'templates'
            let fileUrl = null;
            const { data: signedData, error: signedErr } = await supabase.storage
              .from('templates')
              .createSignedUrl(tempPath, 600);

            if (!signedErr && signedData?.signedUrl) {
              fileUrl = signedData.signedUrl;
            } else {
              const { data: publicData } = supabase.storage
                .from('templates')
                .getPublicUrl(tempPath);
              fileUrl = publicData?.publicUrl || null;
            }

            if (fileUrl) {
              const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
              setViewerUrl(officeViewerUrl);
              setUseLocalFallback(false);
              officeEmbedSuccess = true;
            }
          } catch (uploadOrUrlErr) {
            console.warn('Upload pratinjau sementara ke bucket templates gagal, beralih ke fallback docx-preview lokal:', uploadOrUrlErr);
          }
        }

        if (isStale()) return;

        // Fallback otomatis ke docx-preview lokal jika sumber lokal atau upload gagal
        if (!officeEmbedSuccess) {
          setViewerUrl(null);
          setUseLocalFallback(true);
        }

        lastUploadedKeyRef.current = renderKey;
        setIsRendered(true);
      } catch (err) {
        if (isStale()) return;
        console.error('Official .docx preview error:', err);
        lastUploadedKeyRef.current = null;
        setIsRendered(false);
        setErrorMsg(err.message || 'Gagal memuat pratinjau dokumen .docx asli dari Supabase Storage.');
      } finally {
        if (!isStale()) {
          setIsLoading(false);
        }
      }
    }

    processAndUploadPreview();

    return () => {
      isMounted = false;
    };
  }, [renderKey]);

  const triggerBrowserBlobDownload = (blob, filename) => {
    try {
      saveAs(blob, filename);
      return;
    } catch {
      // Fallback ke anchor download standar browser bila saveAs gagal.
    }
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  };

  const evaluateBeforeFinalOutput = async () => {
    if (!onBeforeFinalOutput) return { ok: true, reason: '' };
    const result = await onBeforeFinalOutput();
    if (result && typeof result === 'object') {
      return {
        ok: Boolean(result.ok),
        reason: String(result.reason || '')
      };
    }
    return { ok: Boolean(result), reason: '' };
  };

  const handleDownloadDocx = async () => {
    if (!generatedDocxBlob) return;
    const blobToSave = generatedDocxBlob;
    const filenameToSave = generatedFilename;
    const activeReqId = requestSeqRef.current;
    setIsDownloading(true);
    try {
      const guard = await evaluateBeforeFinalOutput();
      if (!guard.ok) {
        setDownloadNoticeType('warning');
        setDownloadNotice(
          guard.reason || 'Tindakan dibatalkan: identitas atau prasyarat arsip belum dapat diverifikasi.'
        );
        return;
      }
      if (requestSeqRef.current !== activeReqId) {
        setDownloadNoticeType('warning');
        setDownloadNotice('Target pratinjau berubah; ulangi pengunduhan setelah pratinjau selesai dimuat.');
        return;
      }
      const fallbackName = resolveMindikDownloadFilenameFromContext({
        template,
        activeCase: currentCase,
        activeSuspect,
        suspectsList,
        activeVictim,
        formValues,
        docDate: effectiveDocDate
      });
      const rawName = (filenameToSave || fallbackName).replace(/\.pdf$/i, '.docx');
      const targetName = rawName.toLowerCase().endsWith('.docx') ? rawName : `${rawName}.docx`;
      triggerBrowserBlobDownload(blobToSave, targetName);
      setDownloadNoticeType('success');
      setDownloadNotice(`Berkas '${targetName}' berhasil diunduh!`);
      setTimeout(() => setDownloadNotice(null), 4000);
    } catch (err) {
      setDownloadNoticeType('error');
      setDownloadNotice(`Gagal mengunduh berkas: ${err.message || 'Terjadi kesalahan saat mengunduh.'}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = async () => {
    const activeReqId = requestSeqRef.current;
    const guard = await evaluateBeforeFinalOutput();
    if (!guard.ok) {
      setDownloadNoticeType('warning');
      setDownloadNotice(
        guard.reason || 'Cetak dibatalkan: identitas atau prasyarat arsip belum dapat diverifikasi.'
      );
      return;
    }
    if (requestSeqRef.current !== activeReqId) {
      setDownloadNoticeType('warning');
      setDownloadNotice('Target pratinjau berubah; ulangi cetak setelah pratinjau selesai dimuat.');
      return;
    }
    document.body.classList.add('printing-mindik-docx');
    window.print();
  };

  return (
    <div
      className="official-doc-preview-root"
      style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0b1120', color: '#f8fafc' }}
    >
      {/* Action Header */}
      <div
        className="official-doc-toolbar no-print"
        style={{
          padding: '12px 20px',
          borderBottom: '1px solid #1e293b',
          background: '#0f172a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, background: '#1e293b', color: '#94a3b8', padding: '3px 8px', borderRadius: '4px' }}>
            {template?.code || 'MINDIK'}
          </span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9' }}>
            {template?.title || template?.name}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleDownloadDocx}
            disabled={isLoading || !generatedDocxBlob}
            className="btn btn-primary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, padding: '6px 14px' }}
          >
            {isDownloading ? <RefreshCw className="animate-spin" size={13} /> : <Download size={13} />}
            <span>Unduh .docx</span>
          </button>

          {onSaveArchive && (
            <button
              type="button"
              onClick={onSaveArchive}
              disabled={isLoading}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px' }}
            >
              <CheckCircle2 color={isSaved ? '#FF2A2A' : 'currentColor'} size={13} />
              <span>{isSaved ? 'Tersimpan' : 'Simpan Arsip'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            disabled={isLoading || !isRendered}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px' }}
          >
            <Printer size={13} />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {downloadNotice && (
        <div
          className="no-print"
          role="alert"
          style={{
            padding: '10px 16px',
            background: downloadNoticeType === 'success'
              ? 'rgba(16, 185, 129, 0.16)'
              : (downloadNoticeType === 'warning' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 42, 42, 0.18)'),
            borderBottom: `1px solid ${downloadNoticeType === 'success'
              ? 'rgba(16, 185, 129, 0.45)'
              : (downloadNoticeType === 'warning' ? 'rgba(245, 158, 11, 0.5)' : 'rgba(255, 42, 42, 0.45)')}`,
            color: downloadNoticeType === 'success'
              ? '#D1FAE5'
              : (downloadNoticeType === 'warning' ? '#FDE68A' : '#FECACA'),
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          {downloadNoticeType === 'success'
            ? <CheckCircle2 size={15} color="#10B981" style={{ flexShrink: 0 }} />
            : <AlertCircle size={15} color={downloadNoticeType === 'warning' ? '#F59E0B' : '#FF2A2A'} style={{ flexShrink: 0 }} />}
          <span>{downloadNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          className="no-print"
          style={{ padding: '12px 16px', background: 'rgba(255, 42, 42, 0.16)', borderBottom: '1px solid rgba(255, 42, 42, 0.45)', color: '#CBD5E1', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <AlertCircle size={16} color="#FF2A2A" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Body Viewer */}
      <div
        className="official-doc-preview-body"
        style={{ flex: 1, position: 'relative', overflow: 'auto', background: '#1e293b', minHeight: '480px' }}
      >
        {isLoading === true ? (
          <div
            className="no-print"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 10,
              background: 'rgba(15, 23, 42, 0.92)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '400px'
            }}
          >
            <RefreshCw size={32} className="animate-spin" style={{ color: '#FF2A2A', margin: '0 auto 12px' }} />
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF' }}>Memproses Template .docx Baku dari Supabase Storage...</div>
            <div style={{ fontSize: '11px', color: 'rgba(203, 213, 225, 0.6)', marginTop: '4px' }}>Menginjeksi variabel perkara &amp; menyiapkan Microsoft Office Online Viewer</div>
          </div>
        ) : null}

        {/* Microsoft Office Online Viewer Iframe */}
        {!isLoading && viewerUrl && !useLocalFallback && (
          <div className="no-print" style={{ padding: '16px', width: '100%' }}>
            <iframe
              ref={iframeRef}
              src={viewerUrl}
              title="Microsoft Office Online Viewer"
              onError={() => setUseLocalFallback(true)}
              style={{
                width: '100%',
                height: '78vh',
                border: 'none',
                borderRadius: '8px',
                background: '#ffffff'
              }}
            />
          </div>
        )}

        {/* Fallback Otomatis & Kontainer Cetak: Native docx-preview */}
        <div
          ref={previewContainerRef}
          className="docx-preview-container"
          style={{
            backgroundColor: '#1e293b',
            display: (!isLoading && (useLocalFallback || !viewerUrl) && isRendered) ? 'flex' : 'none'
          }}
        />

        {!isLoading && !isRendered && errorMsg && (
          <div
            className="no-print"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '450px', padding: '30px', textAlign: 'center' }}
          >
            <div style={{ width: '64px', height: '64px', borderRadius: '12px', background: 'rgba(255, 42, 42, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <FileText color="#FF2A2A" size={32} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc', margin: '0 0 8px' }}>
              Gagal Memuat Pratinjau Dokumen
            </h3>
            <p style={{ fontSize: '12px', color: '#94a3b8', maxWidth: '460px', margin: '0 0 20px', lineHeight: 1.6 }}>
              {errorMsg}
            </p>
            {generatedDocxBlob && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={handleDownloadDocx}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 700 }}
                >
                  <Download size={15} />
                  <span>Buka / Unduh File Asli (.docx)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
