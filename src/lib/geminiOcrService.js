import { getSupabaseAuthHeaders } from '../supabaseClient.js';

/**
 * Pembersih karakter strip (-) atau placeholder kosong dari dokumen fisik
 * agar tidak membingungkan parser ataupun mengotori form input
 * @param {any} val
 * @returns {string}
 */
export const sanitizeField = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (
    str === '-' ||
    str === '--' ||
    str === '---' ||
    str === '-/-' ||
    str.toLowerCase() === 'null' ||
    str.toLowerCase() === 'undefined' ||
    str.toLowerCase() === 'n/a' ||
    str.toLowerCase() === 'nihil'
  ) {
    return '';
  }
  return str;
};

/**
 * Helper untuk me-resize dan mengompresi gambar menggunakan HTMLCanvasElement di browser.
 * Membatasi dimensi gambar (max width/height) ke 1200 piksel dengan menjaga aspek rasio,
 * dan mengekspor gambar via canvas.toDataURL('image/jpeg', 0.75).
 *
 * @param {Blob|File} imageFile - File gambar atau Blob
 * @param {number} [maxDimension=1200] - Batas ukuran maksimal sisi terpanjang
 * @param {number} [quality=0.75] - Kualitas kompresi JPEG (0.0 - 1.0)
 * @returns {Promise<{ base64: string, mimeType: string }>}
 */
export const resizeImageFile = (imageFile, maxDimension = 1200, quality = 0.75) => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return reject(new Error('HTMLCanvasElement tidak tersedia di lingkungan non-browser.'));
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(imageFile);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Gagal menginisialisasi 2D context canvas.');
        }

        // Aktifkan image smoothing untuk hasil resize berkualitas tinggi
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const parts = dataUrl.split(',');
        resolve({
          base64: parts[1],
          mimeType: 'image/jpeg',
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memuat berkas gambar ke elemen Image untuk di-resize.'));
    };

    img.src = objectUrl;
  });
};

/**
 * Konversi berkas gambar (File, Blob, ArrayBuffer, Buffer, atau data URL) menjadi base64 string
 * Mendukung otomatisasi resize via canvas untuk File/Blob sebelum di-encode.
 * @param {File|Blob|ArrayBuffer|string} imageFile
 * @returns {Promise<{ base64: string, mimeType: string }>}
 */
export const convertImageToBase64 = async (imageFile) => {
  if (!imageFile) {
    throw new Error('Berkas gambar tidak ditemukan atau kosong.');
  }

  // Jika input sudah berupa string base64 / data URL
  if (typeof imageFile === 'string') {
    if (imageFile.startsWith('data:')) {
      const parts = imageFile.split(',');
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      return { base64: parts[1], mimeType };
    }
    return { base64: imageFile, mimeType: 'image/jpeg' };
  }

  // Jika input berupa File atau Blob (Browser environment)
  if (typeof Blob !== 'undefined' && imageFile instanceof Blob) {
    // 1. Upayakan kompresi & resize ke maks 1200px / JPEG 0.75 terlebih dahulu via canvas
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        return await resizeImageFile(imageFile, 1200, 0.75);
      } catch (resizeErr) {
        console.warn('[OCR Resizer] Gagal resize canvas, fallback ke FileReader asli:', resizeErr);
      }
    }

    // 2. Fallback via FileReader asli jika canvas resize gagal atau di lingkungan non-DOM
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          const result = reader.result;
          const parts = result.split(',');
          const mimeMatch = parts[0].match(/:(.*?);/);
          const mimeType = mimeMatch ? mimeMatch[1] : imageFile.type || 'image/jpeg';
          resolve({ base64: parts[1], mimeType });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Gagal membaca file citra gambar.'));
      reader.readAsDataURL(imageFile);
    });
  }

  // Jika input berupa Buffer (Node.js environment untuk unit testing)
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(imageFile)) {
    return {
      base64: imageFile.toString('base64'),
      mimeType: 'image/jpeg',
    };
  }

  // Jika input berupa ArrayBuffer
  if (imageFile instanceof ArrayBuffer) {
    const uint8 = new Uint8Array(imageFile);
    let binary = '';
    for (let i = 0; i < uint8.length; i++) {
      binary += String.fromCharCode(uint8[i]);
    }
    const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
    return { base64: b64, mimeType: 'image/jpeg' };
  }

  throw new Error('Tipe data berkas tidak didukung untuk pemindaian OCR.');
};




/**
 * Pindai lembar berkas fisik surat pengaduan / LP via Serverless Endpoint (/api/ocr-scan).
 * Mendukung berkas tunggal (File) maupun multi-halaman (File[] / Blob[]).
 *
 * @param {File|File[]|Blob|Blob[]|string|string[]} files - Berkas tunggal atau array berkas multi-halaman
 * @param {Object} [options={}] - Konfigurasi tambahan
 * @returns {Promise<{
 *   success: boolean,
 *   data: Object|null,
 *   mappedForm?: Object|null,
 *   modelUsed?: string,
 *   pagesProcessed?: number,
 *   error: string|null
 * }>}
 */
export async function scanSuratPengaduan(files, options = {}) {
  // 1. Normalisasi input (berkas tunggal maupun array multi-halaman)
  if (!files) {
    return {
      success: false,
      data: null,
      error: 'Berkas foto surat pengaduan belum dipilih.',
    };
  }

  let fileList = [];
  if (Array.isArray(files)) {
    fileList = files;
  } else if (typeof files[Symbol.iterator] === 'function' && typeof files !== 'string') {
    fileList = Array.from(files);
  } else {
    fileList = [files];
  }

  // Filter berkas valid
  fileList = fileList.filter(Boolean);

  if (fileList.length === 0) {
    return {
      success: false,
      data: null,
      error: 'Berkas foto surat pengaduan tidak valid atau kosong.',
    };
  }

  try {
    // 2. Konversi seluruh file gambar menjadi array payload { mimeType, base64Data } atau { mimeType, url } (fallback anti-CORS R2)
    const images = await Promise.all(
      fileList.map(async (file, index) => {
        try {
          // Dukungan string HTTP(S) URL langsung
          if (typeof file === 'string' && /^https?:\/\//i.test(file.trim())) {
            return {
              mimeType: 'image/jpeg',
              url: file.trim(),
            };
          }

          // Dukungan objek fallback anti-CORS ({ url, mimeType }) atau objek pembungkus { file, remoteUrl }
          const isBinaryObject =
            (typeof Blob !== 'undefined' && file instanceof Blob) ||
            file instanceof ArrayBuffer ||
            (typeof Buffer !== 'undefined' && Buffer.isBuffer(file));

          if (file && typeof file === 'object' && !isBinaryObject) {
            if (file.file && typeof Blob !== 'undefined' && file.file instanceof Blob) {
              const { base64, mimeType } = await convertImageToBase64(file.file);
              return {
                mimeType: mimeType || file.mimeType || 'image/jpeg',
                base64Data: base64,
              };
            }
            if (typeof file.base64Data === 'string' && file.base64Data) {
              return {
                mimeType: file.mimeType || file.type || 'image/jpeg',
                base64Data: file.base64Data,
              };
            }
            const candidateUrl = String(file.url || file.remoteUrl || file.fileUrl || file.previewUrl || '').trim();
            if (/^data:/i.test(candidateUrl)) {
              const { base64, mimeType } = await convertImageToBase64(candidateUrl);
              return {
                mimeType: mimeType || file.mimeType || 'image/jpeg',
                base64Data: base64,
              };
            }
            if (/^https?:\/\//i.test(candidateUrl)) {
              return {
                mimeType: file.mimeType || file.type || 'image/jpeg',
                url: candidateUrl,
              };
            }
          }

          const { base64, mimeType } = await convertImageToBase64(file);
          return {
            mimeType: mimeType || 'image/jpeg',
            base64Data: base64,
          };
        } catch (convErr) {
          throw new Error(`Gagal mengonversi lembar ke-${index + 1}: ${convErr.message}`);
        }
      })
    );

    // 3. Kirim request POST ke endpoint backend serverless (/api/ocr-scan)
    const endpointUrl = options.endpoint || '/api/ocr-scan';
    const headers = await getSupabaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ images }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const is429 = response.status === 429 || errJson.isRateLimit;
      const errorMsg = is429
        ? (errJson.error || 'Batas kuota token pemindaian AI (Rate Limit 429) tercapai. Harap tunggu sekitar 30 detik sebelum mencoba kembali atau lanjutkan dengan Input Manual.')
        : (errJson.error || `Server OCR mengembalikan status HTTP ${response.status}`);
      
      const customErr = new Error(errorMsg);
      customErr.isRateLimit = is429;
      customErr.status = response.status;
      throw customErr;
    }

    const resJson = await response.json();
    if (!resJson.success || !resJson.data) {
      throw new Error(resJson.error || 'Server OCR tidak mengembalikan data hasil ekstraksi.');
    }

    const parsedData = resJson.data;

    // 4. Normalisasi skema data (Mendukung skema flat maupun nested)
    const normalizedData = {
      nomor_surat: sanitizeField(parsedData.nomor_surat || parsedData.no_surat || parsedData.perkara?.nomor_surat),
      tanggal_surat: sanitizeField(parsedData.tanggal_surat || parsedData.tgl_surat || parsedData.perkara?.tanggal_surat),
      pelapor_nama: sanitizeField(parsedData.pelapor_nama || parsedData.pelapor?.nama_lengkap || parsedData.pelapor?.nama),
      pelapor_nik: sanitizeField(parsedData.pelapor_nik || parsedData.pelapor?.nik),
      pelapor_ttl: sanitizeField(parsedData.pelapor_ttl || parsedData.pelapor?.ttl || parsedData.pelapor?.tempat_tanggal_lahir || (parsedData.pelapor?.tempat_lahir ? `${parsedData.pelapor.tempat_lahir}, ${parsedData.pelapor.tgl_lahir || ''}` : '')),
      pelapor_tempat_tanggal_lahir: sanitizeField(parsedData.pelapor_ttl || parsedData.pelapor?.ttl || parsedData.pelapor?.tempat_tanggal_lahir || (parsedData.pelapor?.tempat_lahir ? `${parsedData.pelapor.tempat_lahir}, ${parsedData.pelapor.tgl_lahir || ''}` : '')),
      pelapor_pekerjaan: sanitizeField(parsedData.pelapor_pekerjaan || parsedData.pelapor?.pekerjaan),
      pelapor_agama: sanitizeField(parsedData.pelapor_agama || parsedData.pelapor?.agama) || 'Islam',
      pelapor_alamat: sanitizeField(parsedData.pelapor_alamat || parsedData.pelapor?.alamat),
      pelapor_kontak: sanitizeField(parsedData.pelapor_kontak || parsedData.pelapor?.telepon || parsedData.pelapor?.kontak || parsedData.pelapor?.no_hp),

      terlapor_list: Array.isArray(parsedData.terlapor_list)
        ? parsedData.terlapor_list.map((t, idx) => ({
            nama: sanitizeField(t.nama),
            nik: sanitizeField(t.nik),
            ttl: sanitizeField(t.ttl),
            pekerjaan: sanitizeField(t.pekerjaan),
            agama: sanitizeField(t.agama) || 'Islam',
            alamat: sanitizeField(t.alamat),
            kontak: sanitizeField(t.kontak || t.telepon || t.no_hp),
            role_label: t.role_label || (idx === 0 ? 'Terlapor Utama' : `Terlapor Tambahan ${idx}`),
          }))
        : Array.isArray(parsedData.terlapor)
        ? parsedData.terlapor.map((t, idx) => ({
            nama: sanitizeField(t.nama),
            nik: sanitizeField(t.nik),
            ttl: sanitizeField(t.ttl),
            pekerjaan: sanitizeField(t.pekerjaan),
            agama: sanitizeField(t.agama) || 'Islam',
            alamat: sanitizeField(t.alamat),
            kontak: sanitizeField(t.kontak || t.telepon || t.no_hp),
            role_label: t.role_label || (idx === 0 ? 'Terlapor Utama' : `Terlapor Tambahan ${idx}`),
          }))
        : parsedData.terlapor && typeof parsedData.terlapor === 'object'
        ? [{
            nama: sanitizeField(parsedData.terlapor.nama),
            nik: sanitizeField(parsedData.terlapor.nik),
            ttl: sanitizeField(parsedData.terlapor.ttl),
            pekerjaan: sanitizeField(parsedData.terlapor.pekerjaan),
            agama: sanitizeField(parsedData.terlapor.agama) || 'Islam',
            alamat: sanitizeField(parsedData.terlapor.alamat),
            kontak: sanitizeField(parsedData.terlapor.kontak || parsedData.terlapor.telepon),
            role_label: 'Terlapor Utama',
          }]
        : [],

      saksi_list: Array.isArray(parsedData.saksi_list)
        ? parsedData.saksi_list.map((s, idx) => ({
            nama: sanitizeField(s.nama),
            nik: sanitizeField(s.nik),
            ttl: sanitizeField(s.ttl || s.tgl_lahir),
            pekerjaan: sanitizeField(s.pekerjaan),
            agama: sanitizeField(s.agama) || 'Islam',
            alamat: sanitizeField(s.alamat),
            kontak: sanitizeField(s.kontak || s.telepon || s.no_hp),
            role_label: s.role_label || (idx === 0 ? 'Saksi Fakta' : idx === 1 ? 'Saksi Terkait' : `Saksi ${idx + 1}`),
          }))
        : Array.isArray(parsedData.saksi)
        ? parsedData.saksi.map((s, idx) => ({
            nama: sanitizeField(s.nama),
            nik: sanitizeField(s.nik),
            ttl: sanitizeField(s.ttl || s.tgl_lahir),
            pekerjaan: sanitizeField(s.pekerjaan),
            agama: sanitizeField(s.agama) || 'Islam',
            alamat: sanitizeField(s.alamat),
            kontak: sanitizeField(s.kontak || s.telepon || s.no_hp),
            role_label: s.role_label || (idx === 0 ? 'Saksi Fakta' : idx === 1 ? 'Saksi Terkait' : `Saksi ${idx + 1}`),
          }))
        : [],

      // Normalisasi defensif Peristiwa & Dugaan Pasal Pidana (Mendukung key ringkas & standar)
      pidana: sanitizeField(
        parsedData.pidana ||
        parsedData.tindak_pidana ||
        parsedData.dugaan_tindak_pidana ||
        parsedData.peristiwa?.pidana ||
        parsedData.peristiwa?.tindak_pidana ||
        parsedData.perkara?.tindak_pidana
      ),
      tindak_pidana: sanitizeField(
        parsedData.pidana ||
        parsedData.tindak_pidana ||
        parsedData.dugaan_tindak_pidana ||
        parsedData.peristiwa?.pidana ||
        parsedData.peristiwa?.tindak_pidana ||
        parsedData.perkara?.tindak_pidana
      ),
      dugaan_tindak_pidana: sanitizeField(
        parsedData.pidana ||
        parsedData.dugaan_tindak_pidana ||
        parsedData.tindak_pidana ||
        parsedData.peristiwa?.pidana ||
        parsedData.peristiwa?.dugaan_tindak_pidana ||
        parsedData.perkara?.tindak_pidana
      ),
      pasal: sanitizeField(
        parsedData.pasal ||
        parsedData.dugaan_pasal ||
        parsedData.pasal_disangkakan ||
        parsedData.peristiwa?.pasal ||
        parsedData.peristiwa?.dugaan_pasal ||
        parsedData.peristiwa?.pasal_disangkakan ||
        parsedData.perkara?.pasal
      ),
      dugaan_pasal: sanitizeField(
        parsedData.dugaan_pasal ||
        parsedData.pasal ||
        parsedData.pasal_disangkakan ||
        parsedData.peristiwa?.dugaan_pasal ||
        parsedData.peristiwa?.pasal ||
        parsedData.perkara?.dugaan_pasal
      ),
      pasal_disangkakan: sanitizeField(
        parsedData.pasal_disangkakan ||
        parsedData.pasal ||
        parsedData.dugaan_pasal ||
        parsedData.peristiwa?.pasal_disangkakan ||
        parsedData.peristiwa?.pasal ||
        parsedData.perkara?.pasal_disangkakan
      ),
      waktu: sanitizeField(
        parsedData.waktu ||
        parsedData.tempus_delicti ||
        parsedData.waktu_kejadian ||
        parsedData.peristiwa?.waktu ||
        parsedData.peristiwa?.tempus_delicti ||
        parsedData.perkara?.tempus_delicti
      ),
      tempus_delicti: sanitizeField(
        parsedData.waktu ||
        parsedData.tempus_delicti ||
        parsedData.waktu_kejadian ||
        parsedData.peristiwa?.waktu ||
        parsedData.peristiwa?.tempus_delicti ||
        parsedData.perkara?.tempus_delicti
      ),
      waktu_kejadian: sanitizeField(
        parsedData.waktu ||
        parsedData.waktu_kejadian ||
        parsedData.tempus_delicti ||
        parsedData.peristiwa?.waktu ||
        parsedData.peristiwa?.waktu_kejadian ||
        parsedData.perkara?.waktu_kejadian
      ),
      tkp: sanitizeField(
        parsedData.tkp ||
        parsedData.locus_delicti ||
        parsedData.tempat_kejadian ||
        parsedData.peristiwa?.tkp ||
        parsedData.peristiwa?.locus_delicti ||
        parsedData.perkara?.locus_delicti
      ),
      locus_delicti: sanitizeField(
        parsedData.tkp ||
        parsedData.locus_delicti ||
        parsedData.tempat_kejadian ||
        parsedData.peristiwa?.tkp ||
        parsedData.peristiwa?.locus_delicti ||
        parsedData.perkara?.locus_delicti
      ),
      tempat_kejadian: sanitizeField(
        parsedData.tkp ||
        parsedData.tempat_kejadian ||
        parsedData.locus_delicti ||
        parsedData.peristiwa?.tkp ||
        parsedData.peristiwa?.tempat_kejadian ||
        parsedData.perkara?.tempat_kejadian
      ),
      uraian: sanitizeField(
        parsedData.uraian ||
        parsedData.uraian_kejadian ||
        parsedData.ringkasan_posisi_kasus ||
        parsedData.kronologis ||
        parsedData.ringkasan_kasus ||
        parsedData.peristiwa?.uraian ||
        parsedData.peristiwa?.uraian_kejadian ||
        parsedData.perkara?.uraian_kejadian
      ),
      uraian_kejadian: sanitizeField(
        parsedData.uraian ||
        parsedData.uraian_kejadian ||
        parsedData.ringkasan_posisi_kasus ||
        parsedData.kronologis ||
        parsedData.ringkasan_kasus ||
        parsedData.peristiwa?.uraian ||
        parsedData.peristiwa?.uraian_kejadian ||
        parsedData.perkara?.uraian_kejadian
      ),
      peristiwa: parsedData.peristiwa || null,
    };

    // 5. Mapping langsung ke state struktur Dumas
    const mappedForm = mapOcrResultToDumasForm(normalizedData);

    return {
      success: true,
      data: normalizedData,
      mappedForm,
      modelUsed: resJson.modelUsed || 'serverless-ocr',
      pagesProcessed: images.length,
      error: null,
    };
  } catch (err) {
    console.error('[OCR Client] Error pemindaian surat pengaduan:', err);

    let friendlyMessage = 'Gagal memindai dokumen. Pastikan foto dokumen tegak, tidak buram, dan teks dapat terbaca.';
    const rawMsg = err.message || '';

    if (rawMsg.includes('API_KEY') || rawMsg.includes('403') || rawMsg.includes('UNAUTHENTICATED')) {
      friendlyMessage = 'Kredensial API OCR belum dikonfigurasi di server atau kuota habis.';
    } else if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')) {
      friendlyMessage = 'Layanan Smart OCR sedang mengalami lonjakan beban. Silakan ulangi dalam beberapa detik.';
    } else if (rawMsg.includes('NetworkError') || rawMsg.includes('Failed to fetch')) {
      friendlyMessage = 'Gagal terhubung ke endpoint backend OCR. Pastikan server dev atau backend aktif.';
    } else if (rawMsg) {
      friendlyMessage = rawMsg;
    }

    return {
      success: false,
      data: null,
      mappedForm: null,
      error: friendlyMessage,
    };
  }
}

/**
 * Helper untuk memetakan hasil OCR ke struktur form state DumasFormView
 * @param {Object} ocrData
 * @returns {Object}
 */
export function mapOcrResultToDumasForm(ocrData) {
  if (!ocrData) return null;

  // 1. Ekstrak Pelapor
  const rawPelapor = ocrData.pelapor || {};
  const pelaporTtlValue = sanitizeField(ocrData.pelapor_ttl || ocrData.pelapor_tempat_tanggal_lahir || rawPelapor.ttl || rawPelapor.tempat_tanggal_lahir || (rawPelapor.tempat_lahir ? `${rawPelapor.tempat_lahir}, ${rawPelapor.tgl_lahir || rawPelapor.tanggal_lahir || ''}` : ''));
  const mappedPelapor = {
    nama: sanitizeField(ocrData.pelapor_nama || rawPelapor.nama_lengkap || rawPelapor.nama),
    nik: sanitizeField(ocrData.pelapor_nik || rawPelapor.nik),
    ttl: pelaporTtlValue,
    tempat_tanggal_lahir: pelaporTtlValue,
    pekerjaan: sanitizeField(ocrData.pelapor_pekerjaan || rawPelapor.pekerjaan),
    agama: sanitizeField(ocrData.pelapor_agama || rawPelapor.agama) || 'Islam',
    alamat: sanitizeField(ocrData.pelapor_alamat || rawPelapor.alamat),
    kontak: sanitizeField(ocrData.pelapor_kontak || rawPelapor.no_hp || rawPelapor.kontak),
  };

  // 2. Ekstrak Saksi-Saksi
  const rawSaksi = ocrData.saksi_list || ocrData.saksi || [];
  const validSaksi = Array.isArray(rawSaksi)
    ? rawSaksi.filter((s) => s && (s.nama || s.alamat || s.pekerjaan || s.kontak))
    : [];

  const mappedSaksiList =
    validSaksi.length > 0
      ? validSaksi.map((s, idx) => ({
          id: `saksi-ocr-${idx + 1}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          nama: sanitizeField(s.nama),
          nik: sanitizeField(s.nik),
          ttl: sanitizeField(s.ttl),
          pekerjaan: sanitizeField(s.pekerjaan),
          agama: sanitizeField(s.agama) || 'Islam',
          alamat: sanitizeField(s.alamat),
          kontak: sanitizeField(s.kontak || s.no_hp),
          role_label: idx === 0 ? 'Saksi Fakta' : idx === 1 ? 'Saksi Terkait' : `Saksi ${idx + 1}`,
        }))
      : [
          {
            id: `saksi-1-${Date.now()}`,
            nama: '',
            nik: '',
            ttl: '',
            pekerjaan: '',
            agama: 'Islam',
            alamat: '',
            kontak: '',
            role_label: 'Saksi Fakta',
          },
        ];

  // 3. Ekstrak Terlapor
  const rawTerlapor = ocrData.terlapor_list || ocrData.terlapor || [];
  const validTerlapor = Array.isArray(rawTerlapor)
    ? rawTerlapor.filter((t) => t && (t.nama || t.alamat || t.pekerjaan || t.kontak))
    : [];

  const mappedTerlaporList =
    validTerlapor.length > 0
      ? validTerlapor.map((t, idx) => ({
          id: `terlapor-ocr-${idx + 1}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          nama: sanitizeField(t.nama),
          nik: sanitizeField(t.nik),
          ttl: sanitizeField(t.ttl),
          pekerjaan: sanitizeField(t.pekerjaan),
          agama: sanitizeField(t.agama) || 'Islam',
          alamat: sanitizeField(t.alamat),
          kontak: sanitizeField(t.kontak || t.no_hp),
          role_label: idx === 0 ? 'Terlapor Utama' : `Terlapor Tambahan ${idx}`,
        }))
      : [
          {
            id: `terlapor-1-${Date.now()}`,
            nama: '',
            nik: '',
            ttl: '',
            pekerjaan: '',
            agama: 'Islam',
            alamat: '',
            kontak: '',
            role_label: 'Terlapor Utama',
          },
        ];

  // 4. Ekstrak Perkara & Delik
  const rawPerkara = ocrData.peristiwa || ocrData.perkara || {};
  const tPidana = sanitizeField(ocrData.pidana || ocrData.tindak_pidana || ocrData.dugaan_tindak_pidana || rawPerkara.pidana || rawPerkara.tindak_pidana || rawPerkara.dugaan_tindak_pidana);
  const pSal = sanitizeField(ocrData.pasal || ocrData.dugaan_pasal || ocrData.pasal_disangkakan || rawPerkara.pasal || rawPerkara.dugaan_pasal || rawPerkara.pasal_disangkakan);
  const tEmpus = sanitizeField(ocrData.waktu || ocrData.tempus_delicti || ocrData.waktu_kejadian || rawPerkara.waktu || rawPerkara.tempus_delicti || rawPerkara.waktu_kejadian);
  const lOcus = sanitizeField(ocrData.tkp || ocrData.locus_delicti || ocrData.tempat_kejadian || rawPerkara.tkp || rawPerkara.locus_delicti || rawPerkara.tempat_kejadian);
  const uRaian = sanitizeField(ocrData.uraian || ocrData.uraian_kejadian || ocrData.ringkasan_posisi_kasus || ocrData.ringkasan_kasus || ocrData.kronologis || rawPerkara.uraian || rawPerkara.uraian_kejadian || rawPerkara.kronologis);

  const mappedCaseInfo = {
    nomor_surat: sanitizeField(ocrData.nomor_surat || rawPerkara.nomor_surat),
    tanggal_surat: sanitizeField(ocrData.tanggal_surat || rawPerkara.tanggal_surat),
    pidana: tPidana,
    tindak_pidana: tPidana,
    dugaan_tindak_pidana: tPidana,
    pasal: pSal,
    dugaan_pasal: pSal,
    pasal_disangkakan: pSal,
    waktu: tEmpus,
    tempus_delicti: tEmpus,
    waktu_kejadian: tEmpus,
    tkp: lOcus,
    locus_delicti: lOcus,
    tempat_kejadian: lOcus,
    uraian: uRaian,
    uraian_kejadian: uRaian,
    ringkasan_posisi_kasus: uRaian,
    kronologis: uRaian,
  };

  return {
    pelapor: mappedPelapor,
    saksiList: mappedSaksiList,
    terlaporList: mappedTerlaporList,
    caseInfo: mappedCaseInfo,
    peristiwa: mappedCaseInfo,
    rawExtracted: ocrData,
  };
}

export default {
  scanSuratPengaduan,
  mapOcrResultToDumasForm,
  convertImageToBase64,
  resizeImageFile,
  sanitizeField,
};
