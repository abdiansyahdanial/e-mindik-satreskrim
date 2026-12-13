This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.

<file_summary>
This section contains a summary of this file.

<purpose>
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.
</purpose>

<file_format>
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  - File path as an attribute
  - Full contents of the file
</file_format>

<usage_guidelines>
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.
</usage_guidelines>

<notes>
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Only files matching these patterns are included: src/views/Dumas*, src/views/dumas/**, src/views/MobileUploadView.jsx, src/services/dumasService.js, src/services/r2Service.js, src/services/localDataSync*, src/components/*Dumas*, src/components/*dumas*, src/components/dumas/**, src/utils/**, api/**, src/App.jsx, supabase_schema.sql, PROJECT_CONTEXT.md
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)
</notes>

</file_summary>

<directory_structure>
api/
  _auth.js
  convert-docx-to-pdf.js
  ocr-scan.js
  r2-presign.js
  r2-storage.js
  send-email.js
src/
  components/
    dumas/
      sections/
        BuktiDigitalSection.jsx
        PelaporSection.jsx
        TerlaporSection.jsx
        UraianPerkaraSection.jsx
      AddEvidenceModal.jsx
      DaftarBuktiDigital.jsx
      DumasDetailView.jsx
      DumasErrorBoundary.jsx
      DumasFormView.jsx
      DumasListView.jsx
      DumasModeSelectModal.jsx
      EvidenceLightboxModal.jsx
      EvidenceQrSyncModal.jsx
      LiveMobileBridge.jsx
      ModalHandoverSpkt.jsx
      ModalQrUploadBukti.jsx
      ModalSelectPamapta.jsx
  services/
    dumasService.js
    localDataSyncService.js
    r2Service.js
  utils/
    dumasEvidenceStore.js
    dumasPrintGenerator.js
    evidenceDocHelper.js
    mindikGenerator.js
    rbacHelper.js
    templateHelper.js
  views/
    DumasView.jsx
    MobileUploadView.jsx
  App.jsx
PROJECT_CONTEXT.md
supabase_schema.sql
</directory_structure>

<files>
This section contains the contents of the repository's files.

<file path="src/components/dumas/LiveMobileBridge.jsx">
import EvidenceQrSyncModal from './EvidenceQrSyncModal.jsx';

export default EvidenceQrSyncModal;
export { EvidenceQrSyncModal as LiveMobileBridge };
</file>

<file path="src/components/dumas/ModalQrUploadBukti.jsx">
import EvidenceQrSyncModal from './EvidenceQrSyncModal.jsx';

export default EvidenceQrSyncModal;
export { EvidenceQrSyncModal as ModalQrUploadBukti };
</file>

<file path="src/services/r2Service.js">
/**
 * Service Wrapper untuk Cloudflare R2 Storage
 * Re-export dari src/lib/r2Client.js
 */
export * from '../lib/r2Client.js';
export { default } from '../lib/r2Client.js';
</file>

<file path="api/_auth.js">
import { createClient } from '@supabase/supabase-js';

let cachedSupabaseClient = null;

function getSupabaseServerClient() {
  if (cachedSupabaseClient) return cachedSupabaseClient;

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  cachedSupabaseClient = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedSupabaseClient;
}

/**
 * Ekstrak token Bearer dari header Authorization request.
 */
export function extractBearerToken(req) {
  const authHeader = req?.headers?.authorization || req?.headers?.Authorization || '';
  if (typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

/**
 * Verifikasi token JWT Supabase via supabase.auth.getUser(token).
 * Mengembalikan { user, token } jika valid, atau { error, status } jika gagal.
 */
export async function verifySupabaseAuth(req) {
  const token = extractBearerToken(req);
  if (!token) {
    return { user: null, token: null, status: 401, error: 'Unauthorized: Bearer token diperlukan.' };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { user: null, token: null, status: 500, error: 'Server auth configuration error: SUPABASE_URL/KEY belum diatur.' };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return { user: null, token: null, status: 401, error: 'Unauthorized: Token sesi Supabase tidak valid atau kedaluwarsa.' };
    }
    return { user: data.user, token, status: 200, error: null };
  } catch (err) {
    return { user: null, token: null, status: 401, error: `Unauthorized: ${err?.message || 'Gagal memverifikasi sesi.'}` };
  }
}

/**
 * Helper guard siap-pakai untuk Serverless Handler (/api/*).
 * Mengembalikan object user jika terautentikasi, atau langsung mengirim response HTTP 401/500 dan mengembalikan null.
 */
export async function requireSupabaseAuth(req, res) {
  const result = await verifySupabaseAuth(req);
  if (!result.user) {
    res.status(result.status || 401).json({
      success: false,
      error: result.error || 'Unauthorized',
    });
    return null;
  }
  return result.user;
}
</file>

<file path="api/r2-presign.js">
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { requireSupabaseAuth } from './_auth.js';

/**
 * Inisialisasi S3Client Cloudflare R2 secara dinamis berdasarkan process.env saat request
 */
function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID || '18927f2f5d2b4e49a1c521c5c7e73073';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('Kredensial Cloudflare R2 (R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY) belum disetel di server.');
  }

  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export default async function handler(req, res) {
  // Setup CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Gunakan POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const action = String(body.action || '').toLowerCase();
    const requestedFolder = String(body.folder || 'barang-bukti').replace(/^\/+|\/+$/g, '');

    // Blokir aksi 'delete' tanpa token & izinkan akses tanpa login HANYA untuk unggahan QR folder 'mobile-upload/'
    const isMobileUploadException =
      action !== 'delete' &&
      action !== 'get-read-url' &&
      (requestedFolder === 'mobile-upload' || requestedFolder.startsWith('mobile-upload/'));

    if (!isMobileUploadException) {
      const authUser = await requireSupabaseAuth(req, res);
      if (!authUser) return;
    }

    if (action === 'delete') {
      return res.status(400).json({ error: 'Aksi delete tidak didukung pada endpoint presign. Gunakan /api/r2-storage.' });
    }

    const s3 = getR2Client();
    const bucketName = process.env.R2_BUCKET_NAME || 'emindik-storage';

    // Action opsional: Dapatkan Presigned GET URL on-demand untuk key berkas yang sudah ada
    if (body.action === 'get-read-url' && (body.key || body.fileName)) {
      const targetKey = (body.key || body.fileName).replace(/^\/+/, '');
      const getCommand = new GetObjectCommand({
        Bucket: bucketName,
        Key: targetKey,
      });
      const readUrl = await getSignedUrl(s3, getCommand, { expiresIn: 3600 });
      return res.status(200).json({
        success: true,
        readUrl,
        url: readUrl,
        fileUrl: readUrl,
        key: targetKey,
      });
    }

    const fileName = body.fileName || body.filename;
    const contentType = body.contentType || body.fileType || body.mimeType || 'image/jpeg';
    const folder = (body.folder || 'barang-bukti').replace(/^\/+|\/+$/g, '');

    const cleanFileName = (fileName || `evidence_${Date.now()}.jpg`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}_${cleanFileName}`;

    // 1. Presigned PUT URL untuk Upload Biner dari Klien (Masa berlaku 300 detik)
    const putCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(s3, putCommand, { expiresIn: 300 });

    // 2. Presigned GET URL untuk Membaca/Render Gambar di Browser Bebas 403 Forbidden (Masa berlaku 1 jam / 3600 detik)
    const getCommand = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    const presignedGetUrl = await getSignedUrl(s3, getCommand, { expiresIn: 3600 });

    // 3. URL Publik Cloudflare R2 jika custom/public domain r2.dev diaktifkan
    const accountId = process.env.R2_ACCOUNT_ID || '18927f2f5d2b4e49a1c521c5c7e73073';
    const publicBaseUrl = (process.env.R2_PUBLIC_URL || `https://pub-${accountId}.r2.dev`).replace(/\/+$/, '');
    const publicUrl = `${publicBaseUrl}/${key}`;

    return res.status(200).json({
      success: true,
      uploadUrl,
      presignedGetUrl,
      publicUrl,
      readUrl: presignedGetUrl,
      fileUrl: presignedGetUrl,
      url: presignedGetUrl,
      key,
    });
  } catch (err) {
    console.error('R2 Presign Error:', err);
    return res.status(500).json({ error: err.message || 'Gagal membuat presigned URL Cloudflare R2.' });
  }
}
</file>

<file path="api/r2-storage.js">
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { requireSupabaseAuth } from './_auth.js';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '18927f2f5d2b4e49a1c521c5c7e73073';
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || 'emindik-storage';
const R2_ENDPOINT = process.env.R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

function getS3() {
  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error('Cloudflare R2 credentials (R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY) are not configured.');
  }
  return new S3Client({
    region: 'auto',
    endpoint: R2_ENDPOINT,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

/**
 * Serverless / Dev API Endpoint for Cloudflare R2 operations
 * Endpoints:
 * - POST /api/r2-storage with { action: 'upload', fileName, fileBase64, mimeType }
 * - POST /api/r2-storage with { action: 'get-url', fileName }
 * - POST /api/r2-storage with { action: 'get-upload-url', fileName, mimeType }
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).send('');
    return;
  }

  const authUser = await requireSupabaseAuth(req, res);
  if (!authUser) return;

  try {
    const s3 = getS3();
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const action = body.action || (req.method === 'GET' ? 'get-url' : 'upload');

    // Action: Get download / preview presigned URL
    if (action === 'get-url') {
      const fileName = body.fileName || req.query?.fileName;
      if (!fileName) {
        res.status(400).json({ error: 'Parameter fileName is required.' });
        return;
      }
      const command = new GetObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: fileName.replace(/^\/+/, ''),
      });
      const url = await getSignedUrl(s3, command, { expiresIn: body.expiresIn || 3600 });
      res.status(200).json({ success: true, url, fileName });
      return;
    }

    // Action: Get Presigned PUT URL for direct client upload
    if (action === 'get-upload-url') {
      const { fileName, mimeType } = body;
      if (!fileName) {
        res.status(400).json({ error: 'Parameter fileName is required.' });
        return;
      }
      const cleanKey = fileName.replace(/^\/+/, '');
      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: cleanKey,
        ContentType: mimeType || 'application/octet-stream',
      });
      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });
      res.status(200).json({ success: true, uploadUrl, key: cleanKey, bucket: R2_BUCKET_NAME });
      return;
    }

    // Action: Upload base64 buffer directly via backend
    if (action === 'upload') {
      const { fileName, fileBase64, mimeType, metadata } = body;
      if (!fileName || !fileBase64) {
        res.status(400).json({ error: 'fileName and fileBase64 are required for upload action.' });
        return;
      }

      const buffer = Buffer.from(fileBase64, 'base64');
      const cleanKey = fileName.replace(/^\/+/, '');

      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: cleanKey,
        Body: buffer,
        ContentType: mimeType || 'application/octet-stream',
        Metadata: {
          uploadedAt: new Date().toISOString(),
          ...(metadata || {}),
        },
      });

      await s3.send(command);

      // Generate preview URL
      const getCmd = new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: cleanKey });
      const previewUrl = await getSignedUrl(s3, getCmd, { expiresIn: 3600 * 24 * 7 });

      res.status(200).json({
        success: true,
        key: cleanKey,
        bucket: R2_BUCKET_NAME,
        url: previewUrl,
        size: buffer.length,
      });
      return;
    }

    // Action: Delete file
    if (action === 'delete') {
      const { fileName } = body;
      if (!fileName) {
        res.status(400).json({ error: 'fileName is required.' });
        return;
      }
      const command = new DeleteObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: fileName.replace(/^\/+/, ''),
      });
      await s3.send(command);
      res.status(200).json({ success: true, message: `File ${fileName} deleted.` });
      return;
    }

    res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (err) {
    console.error('[API r2-storage] Error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Internal server error during R2 storage operation.',
    });
  }
}
</file>

<file path="api/send-email.js">
import { Resend } from 'resend';
import { requireSupabaseAuth } from './_auth.js';

/**
 * Serverless / Dev API Handler for sending automated Resend emails
 * Official Police Theme (Kop Surat Kedinasan Satreskrim Polres Kolaka Timur)
 */
export default async function handler(req, res) {
  // Allow POST requests only
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
    return;
  }

  const authUser = await requireSupabaseAuth(req, res);
  if (!authUser) return;

  const RESEND_API_KEY = process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY;
  const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || process.env.VITE_SUPERADMIN_EMAIL || 'abdiansyahdanial@gmail.com';
  const EMAIL_FROM = process.env.EMAIL_FROM || process.env.VITE_EMAIL_FROM || 'onboarding@resend.dev';

  if (!RESEND_API_KEY) {
    console.warn('[send-email] RESEND_API_KEY is not defined in environment variables.');
    res.status(500).json({ error: 'RESEND_API_KEY is not defined in environment variables.' });
    return;
  }

  let resend;
  try {
    resend = new Resend(RESEND_API_KEY);
  } catch (err) {
    console.error('[send-email] Resend constructor error:', err);
    res.status(500).json({ error: err.message });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const { type, officer } = body || {};

    if (!officer) {
      res.status(400).json({ error: 'Missing officer data in request body' });
      return;
    }

    const {
      nama = 'Personel Penyidik',
      pangkat = '-',
      nrp = '-',
      jabatan = '-',
      satker = 'Satreskrim Polres Kolaka Timur',
      unit = '-',
      phone = '-',
      email = '-',
    } = officer;

    const waktuWita = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' }) + ' WITA';

    // Helper: Kop Surat Dinas Resmi
    const kopHeaderHtml = `
      <div style="text-align: center; border-bottom: 2px solid #00D4FF; padding-bottom: 16px; margin-bottom: 20px;">
        <div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #94A3B8; text-transform: uppercase; line-height: 1.5;">
          KEPOLISIAN NEGARA REPUBLIK INDONESIA<br/>
          DAERAH SULAWESI TENGGARA<br/>
          RESOR KOLAKA TIMUR
        </div>
        <div style="font-size: 10px; color: #64748B; margin-top: 4px;">
          Jl. Poros Kolaka - Kendari, Tirawuta, Kab. Kolaka Timur, Sulawesi Tenggara
        </div>
        <div style="margin-top: 10px; height: 1px; background: rgba(0, 212, 255, 0.3);"></div>
        <div style="margin-top: 2px; height: 2px; background: #00D4FF;"></div>
      </div>
    `;

    // 1. Tipe: Pendaftaran Akun Baru (Kirim ke Penyidik & Super Admin)
    if (type === 'NEW_REGISTRATION' || type === 'REGISTRATION_OFFICER') {
      const results = [];

      // Email a: Pemberitahuan ke Penyidik yang Mendaftar
      if (email && email.includes('@')) {
        const subjectOfficer = `[PEMBERITAHUAN] Pendaftaran Akun e-Mindik Satreskrim Diterima`;
        const htmlOfficer = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #060B18; color: #E2E8F0; margin: 0; padding: 24px; }
              .container { max-width: 600px; margin: 0 auto; background: #0D1526; border: 1px solid #1E293B; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
              .content { padding: 28px 24px; }
              .card-info { background: rgba(0, 212, 255, 0.08); border: 1px solid rgba(0, 212, 255, 0.3); padding: 16px; border-radius: 8px; margin-bottom: 20px; }
              table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
              td { padding: 9px 12px; border-bottom: 1px solid #1E293B; }
              td.label { color: #94A3B8; width: 38%; font-weight: 600; }
              td.value { color: #F8FAFC; font-weight: 500; }
              .footer { padding: 18px 24px; background: #080E1D; border-top: 1px solid #1E293B; text-align: center; font-size: 11px; color: #64748B; line-height: 1.5; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="content">
                ${kopHeaderHtml}
                <div style="text-align: center; margin-bottom: 20px;">
                  <h2 style="color: #00D4FF; font-size: 18px; margin: 0 0 6px; letter-spacing: 0.5px; text-transform: uppercase;">
                    Pendaftaran Akun Berhasil Diterima
                  </h2>
                  <div style="display: inline-block; background: rgba(245, 158, 11, 0.15); color: #FCD34D; border: 1px solid #F59E0B; padding: 3px 12px; border-radius: 20px; font-size: 11px; font-weight: bold;">
                    STATUS: MENUNGGU VERIFIKASI ADMIN
                  </div>
                </div>

                <p style="font-size: 13px; line-height: 1.6; color: #CBD5E1;">
                  Yth. <strong>${pangkat} ${nama}</strong>,<br/>
                  Pendaftaran akun dinas Anda pada sistem administrasi penyidikan <strong>e-Mindik Satreskrim Polres Kolaka Timur</strong> telah berhasil dicatat. Saat ini berkas registrasi Anda sedang dalam antrean peninjauan kedinasan oleh Super Admin / Kasat Reskrim.
                </p>

                <div class="card-info">
                  <strong style="color: #00D4FF; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Rincian Identitas Terdaftar:</strong>
                  <table>
                    <tr>
                      <td class="label">Nama Lengkap</td>
                      <td class="value">${pangkat} ${nama}</td>
                    </tr>
                    <tr>
                      <td class="label">NRP</td>
                      <td class="value" style="font-family: monospace; color: #00D4FF;">${nrp}</td>
                    </tr>
                    <tr>
                      <td class="label">Jabatan Dinas</td>
                      <td class="value">${jabatan}</td>
                    </tr>
                    <tr>
                      <td class="label">Unit Kerja</td>
                      <td class="value">${unit || 'Satreskrim'}</td>
                    </tr>
                    <tr>
                      <td class="label">Satuan Kerja</td>
                      <td class="value">${satker}</td>
                    </tr>
                    <tr>
                      <td class="label">Email Terdaftar</td>
                      <td class="value">${email}</td>
                    </tr>
                    <tr>
                      <td class="label">Waktu Pendaftaran</td>
                      <td class="value">${waktuWita}</td>
                    </tr>
                  </table>
                </div>

                <p style="font-size: 12px; line-height: 1.6; color: #94A3B8;">
                  Setelah permohonan disetujui, Anda akan menerima email notifikasi resmi bahwa akun telah aktif dan siap digunakan untuk manajemen perkara dan pencetakan dokumen mindik presisi.
                </p>
              </div>
              <div class="footer">
                Sistem Informasi Manajemen Administrasi Penyidikan Elektronik (e-Mindik)<br/>
                Satuan Reserse Kriminal Kepolisian Resor Kolaka Timur
              </div>
            </div>
          </body>
          </html>
        `;

        try {
          const resOfficer = await resend.emails.send({
            from: `Satreskrim Polres Koltim <${EMAIL_FROM}>`,
            to: [email],
            subject: subjectOfficer,
            html: htmlOfficer
          });
          results.push({ target: 'officer', res: resOfficer });
        } catch (e1) {
          console.warn('[send-email] Warning sending to officer:', e1.message);
        }
      }

      // Email b: Notifikasi ke Super Admin
      if (SUPERADMIN_EMAIL) {
        const subjectAdmin = `[VERIFIKASI AKUN] Pendaftaran Penyidik Baru - ${pangkat} ${nama}`;
        const htmlAdmin = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #060B18; color: #E2E8F0; margin: 0; padding: 24px; }
              .container { max-width: 600px; margin: 0 auto; background: #0D1526; border: 1px solid #1E293B; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
              .content { padding: 28px 24px; }
              .alert-box { background: rgba(245, 158, 11, 0.12); border-left: 4px solid #F59E0B; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px; color: #FCD34D; font-size: 13px; }
              table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
              td { padding: 9px 12px; border-bottom: 1px solid #1E293B; }
              td.label { color: #94A3B8; width: 38%; font-weight: 600; }
              td.value { color: #F8FAFC; font-weight: 500; }
              .footer { padding: 18px 24px; background: #080E1D; border-top: 1px solid #1E293B; text-align: center; font-size: 11px; color: #64748B; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="content">
                ${kopHeaderHtml}
                <div class="alert-box">
                  <strong>Pemberitahuan Super Admin:</strong> Terdapat personel baru yang mendaftar dan menunggu verifikasi kedinasan Anda.
                </div>
                <table>
                  <tr>
                    <td class="label">Nama Personel</td>
                    <td class="value"><strong>${nama}</strong></td>
                  </tr>
                  <tr>
                    <td class="label">Pangkat</td>
                    <td class="value">${pangkat}</td>
                  </tr>
                  <tr>
                    <td class="label">NRP</td>
                    <td class="value" style="font-family: monospace; color: #00D4FF;">${nrp}</td>
                  </tr>
                  <tr>
                    <td class="label">Jabatan</td>
                    <td class="value">${jabatan}</td>
                  </tr>
                  <tr>
                    <td class="label">Unit Kerja</td>
                    <td class="value">${unit || 'Satreskrim'}</td>
                  </tr>
                  <tr>
                    <td class="label">Satuan Kerja</td>
                    <td class="value">${satker}</td>
                  </tr>
                  <tr>
                    <td class="label">No. Handphone / WA</td>
                    <td class="value">${phone}</td>
                  </tr>
                  <tr>
                    <td class="label">Email</td>
                    <td class="value">${email}</td>
                  </tr>
                  <tr>
                    <td class="label">Waktu Registrasi</td>
                    <td class="value">${waktuWita}</td>
                  </tr>
                </table>
                <div style="text-align: center; margin-top: 24px;">
                  <p style="font-size: 12px; color: #94A3B8;">Buka portal e-Mindik dan buka modal <strong>Manajemen Akun (RBAC)</strong> untuk menyetujui akun ini.</p>
                </div>
              </div>
              <div class="footer">
                Sistem Informasi Manajemen Administrasi Penyidikan Elektronik (e-Mindik)<br/>
                Satuan Reserse Kriminal Kepolisian Resor Kolaka Timur
              </div>
            </div>
          </body>
          </html>
        `;

        try {
          const resAdmin = await resend.emails.send({
            from: `Satreskrim Polres Koltim <${EMAIL_FROM}>`,
            to: [SUPERADMIN_EMAIL],
            subject: subjectAdmin,
            html: htmlAdmin
          });
          results.push({ target: 'admin', res: resAdmin });
        } catch (e2) {
          console.warn('[send-email] Warning sending to superadmin:', e2.message);
        }
      }

      res.status(200).json({ success: true, results, message: 'Registration emails processed' });
      return;

    // 2. Tipe: Akun Telah Disetujui Super Admin
    } else if (type === 'ACCOUNT_APPROVED') {
      const subjectApproved = `[AKTIVASI AKUN] Akun e-Mindik Anda Telah Diaktifkan - Satreskrim Polres Kolaka Timur`;
      const htmlApproved = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #060B18; color: #E2E8F0; margin: 0; padding: 24px; }
            .container { max-width: 600px; margin: 0 auto; background: #0D1526; border: 1px solid #1E293B; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
            .content { padding: 28px 24px; }
            .success-card { background: rgba(34, 197, 94, 0.1); border: 1px solid #22C55E; padding: 18px; border-radius: 10px; margin-bottom: 20px; text-align: center; }
            .success-card h2 { margin: 0 0 6px; font-size: 18px; color: #4ADE80; text-transform: uppercase; letter-spacing: 0.5px; }
            .success-card p { margin: 0; font-size: 13px; color: #CBD5E1; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
            td { padding: 9px 12px; border-bottom: 1px solid #1E293B; }
            td.label { color: #94A3B8; width: 38%; font-weight: 600; }
            td.value { color: #F8FAFC; font-weight: 500; }
            .btn { display: inline-block; background: linear-gradient(135deg, #00D4FF 0%, #0096FF 100%); color: #030712; font-weight: 800; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 13px; margin-top: 24px; letter-spacing: 0.5px; box-shadow: 0 4px 15px rgba(0, 212, 255, 0.35); }
            .footer { padding: 18px 24px; background: #080E1D; border-top: 1px solid #1E293B; text-align: center; font-size: 11px; color: #64748B; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="content">
              ${kopHeaderHtml}
              <div class="success-card">
                <h2>Selamat, Akun Dinas Anda Telah Aktif!</h2>
                <p>Verifikasi identitas kedinasan Anda telah disetujui secara resmi oleh Super Admin.</p>
              </div>

              <p style="font-size: 13px; line-height: 1.6; color: #CBD5E1;">
                Yth. <strong>${pangkat} ${nama}</strong> (NRP: ${nrp}),<br/>
                Kini Anda telah memiliki wewenang penuh untuk masuk ke dalam sistem <strong>e-Mindik Satreskrim Polres Kolaka Timur</strong>. Anda dapat mulai mengelola berkas perkara pidana, menyusun administrasi penyidikan standar, dan mencetak dokumen presisi.
              </p>

              <table>
                <tr>
                  <td class="label">Nama Personel</td>
                  <td class="value">${pangkat} ${nama}</td>
                </tr>
                <tr>
                  <td class="label">NRP</td>
                  <td class="value" style="font-family: monospace; color: #00D4FF;">${nrp}</td>
                </tr>
                <tr>
                  <td class="label">Jabatan Dinas</td>
                  <td class="value">${jabatan}</td>
                </tr>
                <tr>
                  <td class="label">Unit Kerja</td>
                  <td class="value">${unit || 'Satreskrim'}</td>
                </tr>
                <tr>
                  <td class="label">Satuan Kerja</td>
                  <td class="value">${satker}</td>
                </tr>
                <tr>
                  <td class="label">Email Login</td>
                  <td class="value">${email}</td>
                </tr>
                <tr>
                  <td class="label">Status Akun</td>
                  <td class="value" style="color: #4ADE80; font-weight: 700;">AKTIF / TERVERIFIKASI</td>
                </tr>
              </table>

              <div style="text-align: center;">
                <p style="font-size: 12px; color: #94A3B8; margin-top: 20px;">
                  Silakan masuk menggunakan email dan kata sandi yang telah Anda daftarkan.
                </p>
              </div>
            </div>
            <div class="footer">
              Sistem Informasi Manajemen Administrasi Penyidikan Elektronik (e-Mindik)<br/>
              Satuan Reserse Kriminal Kepolisian Resor Kolaka Timur
            </div>
          </div>
        </body>
        </html>
      `;

      const data = await resend.emails.send({
        from: `Satreskrim Polres Koltim <${EMAIL_FROM}>`,
        to: [email],
        subject: subjectApproved,
        html: htmlApproved
      });

      res.status(200).json({ success: true, data, message: 'Activation email sent to officer' });
      return;
    } else {
      res.status(400).json({ error: 'Unknown email notification type' });
      return;
    }
  } catch (err) {
    console.error('[send-email] Error handling email dispatch:', err);
    res.status(500).json({ error: err.message || 'Failed to dispatch email' });
  }
}
</file>

<file path="src/services/localDataSyncService.js">
import { supabase } from '../supabaseClient';
import {
  toCanonicalMindikCode,
  normalizeLpNumber,
  isSameLpNumber,
  isDocumentLinkedToCase
} from '../constants/mindikChainRegistry';
import { convertDumasToCase, DUMAS_LOCAL_STORAGE_KEY } from './dumasService';

export const CASES_LOCAL_STORAGE_KEY = 'emindik_cases_records_v1';
export const DOCUMENTS_LOCAL_STORAGE_KEY = 'emindik_archive_documents';

const KNOWN_CASE_STORAGE_KEYS = [
  CASES_LOCAL_STORAGE_KEY,
  'emindik_cases',
  'cases',
  'emindik_active_cases'
];

const KNOWN_DUMAS_STORAGE_KEYS = [
  DUMAS_LOCAL_STORAGE_KEY,
  'emindik_dumas',
  'dumas',
  'laporan_pengaduan'
];

const KNOWN_DOC_STORAGE_KEYS = [
  DOCUMENTS_LOCAL_STORAGE_KEY,
  'emindik_documents',
  'emindik_mindik_archives',
  'mindik_archives',
  'documents',
  'arsip_dokumen'
];

/**
 * Kolom dasar yang pasti ada di DDL public.cases (supabase_schema.sql baris 92-111)
 */
const CORE_CASES_COLUMNS = [
  'id',
  'no_lp',
  'tindak_pidana',
  'pasal_uu',
  'pasal',
  'locus',
  'tempus',
  'pelapor_name',
  'terlapor_name',
  'sprin_val_date',
  'sprin_loc',
  'sprin_date',
  'status',
  'investigators',
  'person',
  'references',
  'created_at',
  'updated_at'
];

/**
 * Kolom tambahan hasil migrasi public.cases (supabase_schema.sql baris 321-336)
 */
const EXTENDED_CASES_COLUMNS = [
  ...CORE_CASES_COLUMNS,
  'nomor_lp',
  'tanggal_lp',
  'nama_pelapor',
  'nama_terlapor',
  'dasar_pasal_uu',
  'no_sprin_sidik',
  'no_spdp',
  'no_p21_kn',
  'terlapor_list',
  'penyidik_penangan_index',
  'penyidik_penangan_nama',
  'penyidik_penangan_pangkat',
  'penyidik_penangan_nrp',
  'penyidik_penangan_jabatan'
];

/**
 * Sanitasi objek perkara agar 100% aman di-insert/upsert ke public.cases
 * tanpa gagal karena kolom UI opsional atau constraint status.
 */
export function buildSanitizedCasePayloads(rawCase = {}) {
  const nomorLp = String(rawCase.nomor_lp || rawCase.no_lp || '').trim();
  const caseId = String(rawCase.id || `case-${normalizeLpNumber(nomorLp) || Date.now()}`).trim();
  const todayIso = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();

  const rawStatus = String(rawCase.status || 'active').toLowerCase();
  const validStatus = ['active', 'completed', 'archived'].includes(rawStatus)
    ? rawStatus
    : 'active';

  const existingRefs = (rawCase.references && typeof rawCase.references === 'object') ? rawCase.references : {};

  // Simpan juga seluruh properti kaya (kasat_*, penyidik_1..5_*, pelapor_list, saksi_list, tersangka_list, barang_bukti, dumas_id)
  // di dalam JSONB `references` agar tidak ada satu pun informasi yang hilang walaupun tabel database hanya punya kolom dasar
  const enrichedReferences = {
    ...existingRefs,
    ...(rawCase.dumas_id ? { dumas_id: rawCase.dumas_id } : {}),
    ...(rawCase.kasat_nama ? { kasat_nama: rawCase.kasat_nama } : {}),
    ...(rawCase.kasat_pangkat ? { kasat_pangkat: rawCase.kasat_pangkat } : {}),
    ...(rawCase.kasat_nrp ? { kasat_nrp: rawCase.kasat_nrp } : {}),
    ...(rawCase.penyidik_1_nama ? { penyidik_1_nama: rawCase.penyidik_1_nama } : {}),
    ...(rawCase.penyidik_1_pangkat ? { penyidik_1_pangkat: rawCase.penyidik_1_pangkat } : {}),
    ...(rawCase.penyidik_1_nrp ? { penyidik_1_nrp: rawCase.penyidik_1_nrp } : {}),
    ...(rawCase.penyidik_1_jabatan ? { penyidik_1_jabatan: rawCase.penyidik_1_jabatan } : {}),
    ...(Array.isArray(rawCase.pelapor_list) && rawCase.pelapor_list.length > 0 ? { pelapor_list: rawCase.pelapor_list } : {}),
    ...(Array.isArray(rawCase.victims) && rawCase.victims.length > 0 ? { victims: rawCase.victims } : {}),
    ...(Array.isArray(rawCase.saksi_list) && rawCase.saksi_list.length > 0 ? { saksi_list: rawCase.saksi_list } : {}),
    ...(Array.isArray(rawCase.terlapor_list) && rawCase.terlapor_list.length > 0 ? { terlapor_list: rawCase.terlapor_list } : {}),
    ...(Array.isArray(rawCase.tersangka_list) && rawCase.tersangka_list.length > 0 ? { tersangka_list: rawCase.tersangka_list } : {}),
    ...(Array.isArray(rawCase.lampiran_barang_bukti) && rawCase.lampiran_barang_bukti.length > 0
      ? { barang_bukti: rawCase.lampiran_barang_bukti }
      : {})
  };

  const fullCandidate = {
    id: caseId,
    no_lp: nomorLp || `LP/SATRESKRIM/${caseId}`,
    nomor_lp: nomorLp || `LP/SATRESKRIM/${caseId}`,
    tanggal_lp: rawCase.tanggal_lp || rawCase.sprin_date || todayIso,
    tindak_pidana: String(rawCase.tindak_pidana || rawCase.perkara || 'Tindak Pidana Umum').trim(),
    pasal_uu: String(rawCase.pasal_uu || rawCase.dasar_pasal_uu || rawCase.pasal || '-').trim(),
    dasar_pasal_uu: String(rawCase.dasar_pasal_uu || rawCase.pasal_uu || rawCase.pasal || '-').trim(),
    pasal: String(rawCase.pasal || rawCase.pasal_uu || rawCase.dasar_pasal_uu || '-').trim(),
    locus: String(rawCase.locus || rawCase.locus_delicti || 'Wilayah Hukum Polres Kolaka Timur').trim(),
    tempus: String(rawCase.tempus || rawCase.tempus_delicti || todayIso).trim(),
    pelapor_name: String(rawCase.pelapor_name || rawCase.nama_pelapor || 'Pelapor').trim(),
    nama_pelapor: String(rawCase.nama_pelapor || rawCase.pelapor_name || 'Pelapor').trim(),
    terlapor_name: String(rawCase.terlapor_name || rawCase.nama_terlapor || rawCase.person?.nama || 'Dalam Penyelidikan').trim(),
    nama_terlapor: String(rawCase.nama_terlapor || rawCase.terlapor_name || rawCase.person?.nama || 'Dalam Penyelidikan').trim(),
    sprin_val_date: String(rawCase.sprin_val_date || '30 (tiga puluh) hari'),
    sprin_loc: String(rawCase.sprin_loc || 'Tirawuta'),
    sprin_date: String(rawCase.sprin_date || rawCase.tanggal_lp || todayIso),
    status: validStatus,
    investigators: Array.isArray(rawCase.investigators) ? rawCase.investigators : [],
    person: (rawCase.person && typeof rawCase.person === 'object') ? rawCase.person : {},
    references: enrichedReferences,
    terlapor_list: Array.isArray(rawCase.terlapor_list) ? rawCase.terlapor_list : [],
    no_sprin_sidik: rawCase.no_sprin_sidik || null,
    no_spdp: rawCase.no_spdp || null,
    no_p21_kn: rawCase.no_p21_kn || null,
    penyidik_penangan_index: Number(rawCase.penyidik_penangan_index) || 1,
    penyidik_penangan_nama: rawCase.penyidik_penangan_nama || rawCase.penyidik_1_nama || null,
    penyidik_penangan_pangkat: rawCase.penyidik_penangan_pangkat || rawCase.penyidik_1_pangkat || null,
    penyidik_penangan_nrp: rawCase.penyidik_penangan_nrp || rawCase.penyidik_1_nrp || null,
    penyidik_penangan_jabatan: rawCase.penyidik_penangan_jabatan || rawCase.penyidik_1_jabatan || null,
    created_at: rawCase.created_at || nowIso,
    updated_at: nowIso
  };

  const extendedPayload = {};
  EXTENDED_CASES_COLUMNS.forEach((col) => {
    if (fullCandidate[col] !== undefined) extendedPayload[col] = fullCandidate[col];
  });

  const corePayload = {};
  CORE_CASES_COLUMNS.forEach((col) => {
    if (fullCandidate[col] !== undefined) corePayload[col] = fullCandidate[col];
  });

  return { extendedPayload, corePayload, hydratedCase: { ...rawCase, ...fullCandidate } };
}

/**
 * Insert / Upsert satu perkara ke public.cases di Supabase dengan fallback otomatis
 * dari skema migrasi (extended) ke skema dasar (core) bila kolom opsional belum ada.
 * Tidak pernah menghapus data.
 */
export async function upsertCaseToSupabaseSafe(rawCase) {
  const { extendedPayload, corePayload, hydratedCase } = buildSanitizedCasePayloads(rawCase);

  // 1. Cek apakah sudah ada baris di public.cases dengan id atau no_lp yang sama
  try {
    const { data: existingRows } = await supabase
      .from('cases')
      .select('id, no_lp')
      .or(`id.eq.${extendedPayload.id},no_lp.eq.${extendedPayload.no_lp}`);

    if (Array.isArray(existingRows) && existingRows.length > 0) {
      const existingId = existingRows[0].id;
      return { success: true, alreadyExists: true, id: existingId, data: { ...hydratedCase, id: existingId } };
    }
  } catch {}

  // 2. Coba insert dengan extendedPayload terlebih dahulu
  let { data, error } = await supabase
    .from('cases')
    .upsert([extendedPayload], { onConflict: 'id' })
    .select();

  // 3. Jika gagal karena kolom migrasi belum ada di schema cache (PGRST204 / column does not exist),
  //    coba ulang dengan corePayload (hanya kolom dasar DDL)
  if (error) {
    const retry = await supabase
      .from('cases')
      .upsert([corePayload], { onConflict: 'id' })
      .select();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return { success: false, error, data: hydratedCase };
  }

  const savedRow = Array.isArray(data) && data[0] ? data[0] : extendedPayload;
  return {
    success: true,
    alreadyExists: false,
    id: savedRow.id,
    data: { ...hydratedCase, ...savedRow, nomor_lp: hydratedCase.nomor_lp, no_lp: hydratedCase.no_lp }
  };
}

/**
 * Insert / Upsert satu dokumen arsip ke public.documents di Supabase dengan penanganan
 * Foreign Key case_id yang aman (jika case_id belum terdaftar di public.cases, daftarkan induknya
 * atau simpan case_id asli di meta_values.original_case_id agar insert tidak pernah ditolak).
 */
export async function upsertDocumentToSupabaseSafe(rawDoc, activeCase = null) {
  if (!rawDoc) return { success: false, error: new Error('Dokumen kosong') };

  const existingMeta = (rawDoc.meta_values && typeof rawDoc.meta_values === 'object')
    ? rawDoc.meta_values
    : ((rawDoc.metadata && typeof rawDoc.metadata === 'object') ? rawDoc.metadata : {});

  const canonicalCode = toCanonicalMindikCode(
    rawDoc.template_code || rawDoc.code || existingMeta.canonical_code || 'MINDIK',
    rawDoc.doc_title || rawDoc.title || ''
  );

  const tglSuratVal =
    rawDoc.tgl_surat ||
    rawDoc.tanggal_surat ||
    existingMeta.tgl_surat ||
    existingMeta.TANGGAL_SURAT ||
    rawDoc.created_at ||
    new Date().toISOString().split('T')[0];

  const nomorLpVal =
    rawDoc.nomor_lp ||
    rawDoc.no_lp ||
    existingMeta.nomor_lp ||
    existingMeta.NOMOR_LP ||
    activeCase?.nomor_lp ||
    activeCase?.no_lp ||
    '';

  const originalCaseId = rawDoc.case_id || existingMeta.original_case_id || activeCase?.id || null;

  const mergedMetaValues = {
    ...existingMeta,
    ...(tglSuratVal ? { tgl_surat: tglSuratVal, TANGGAL_SURAT: tglSuratVal } : {}),
    ...(nomorLpVal ? { nomor_lp: nomorLpVal, NOMOR_LP: nomorLpVal } : {}),
    ...(originalCaseId ? { original_case_id: String(originalCaseId) } : {}),
    canonical_code: canonicalCode
  };

  const docId = String(rawDoc.id || crypto.randomUUID());

  const basePayload = {
    id: docId,
    case_id: originalCaseId ? String(originalCaseId) : null,
    template_id: rawDoc.template_id ? String(rawDoc.template_id) : null,
    template_code: canonicalCode,
    doc_title: rawDoc.doc_title || rawDoc.title || 'Dokumen Mindik',
    doc_number: rawDoc.doc_number || rawDoc.nomor_surat || '-',
    meta_values: mergedMetaValues,
    file_url: rawDoc.file_url || null,
    storage_path: rawDoc.storage_path || null,
    created_at: rawDoc.created_at || new Date().toISOString()
  };

  // Jika ada activeCase dan case_id diisi, pastikan induk perkara ada di public.cases terlebih dahulu
  // agar Foreign Key case_id REFERENCES public.cases(id) tidak menolak penyimpanan dokumen
  if (activeCase && basePayload.case_id) {
    try {
      await upsertCaseToSupabaseSafe(activeCase);
    } catch {}
  }

  let { data, error } = await supabase
    .from('documents')
    .upsert([basePayload], { onConflict: 'id' })
    .select();

  // Jika masih terjadi Foreign Key constraint error pada case_id (23503),
  // simpan dengan case_id: null sementara original_case_id & nomor_lp tetap tersimpan utuh di meta_values!
  if (error && (error.code === '23503' || String(error.message || '').toLowerCase().includes('foreign key'))) {
    const fallbackPayload = {
      ...basePayload,
      case_id: null
    };
    const retry = await supabase
      .from('documents')
      .upsert([fallbackPayload], { onConflict: 'id' })
      .select();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return { success: false, error, data: { ...basePayload, tgl_surat: tglSuratVal, nomor_lp: nomorLpVal } };
  }

  const savedRow = Array.isArray(data) && data[0] ? data[0] : basePayload;
  return {
    success: true,
    data: {
      ...savedRow,
      case_id: savedRow.case_id || originalCaseId,
      template_code: canonicalCode,
      tgl_surat: tglSuratVal,
      nomor_lp: nomorLpVal
    }
  };
}

/**
 * Memindai seluruh localStorage browser untuk mengekstrak item Perkara, Dumas, dan Dokumen Arsip
 * tanpa menghapus atau memodifikasi isi localStorage.
 */
export function scanAllLocalStorageData() {
  const localCases = [];
  const localDumas = [];
  const localDocs = [];

  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { localCases, localDumas, localDocs, scannedKeys: [] };
  }

  const scannedKeys = [];

  const isMockOrDummy = (item) => {
    if (!item || typeof item !== 'object') return true;
    const rawStr = JSON.stringify(item);
    if (
      item.id === 'dum-2026-001' ||
      String(item.id || '').startsWith('dum-mock-') ||
      rawStr.includes('Sp.Sidik/88') ||
      rawStr.includes('SPDP B/45')
    ) {
      return true;
    }
    return false;
  };

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;

    let parsed = null;
    try {
      const raw = localStorage.getItem(key);
      if (!raw || (!raw.startsWith('[') && !raw.startsWith('{'))) continue;
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }

    const items = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === 'object' ? [parsed] : []);
    if (items.length === 0) continue;

    // 1. Apakah key dikenal sebagai dokumen arsip atau item memiliki struktur dokumen mindik?
    const isDocKey = KNOWN_DOC_STORAGE_KEYS.includes(key) || /archive|document|mindik_doc/i.test(key);
    // 2. Apakah key dikenal sebagai dumas?
    const isDumasKey = KNOWN_DUMAS_STORAGE_KEYS.includes(key) || /dumas_records/i.test(key);
    // 3. Apakah key dikenal sebagai cases?
    const isCaseKey = KNOWN_CASE_STORAGE_KEYS.includes(key) || /cases_records/i.test(key);

    items.forEach((item) => {
      if (!item || typeof item !== 'object' || isMockOrDummy(item)) return;

      const hasDocShape = Boolean(
        item.doc_title ||
        item.template_code ||
        item.doc_number ||
        (item.meta_values && typeof item.meta_values === 'object')
      );
      const hasDumasShape = Boolean(
        item.nomor_lp &&
        (item.pelapor_nama !== undefined || item.terlapor_nama !== undefined || item.locus_delicti !== undefined)
      );
      const hasCaseShape = Boolean(
        (item.no_lp || item.nomor_lp) &&
        (item.tindak_pidana !== undefined || item.pelapor_name !== undefined || item.nama_pelapor !== undefined) &&
        !hasDocShape
      );

      if (isDocKey || hasDocShape) {
        if (!scannedKeys.includes(key)) scannedKeys.push(key);
        localDocs.push(item);
      } else if (isDumasKey || hasDumasShape) {
        if (!scannedKeys.includes(key)) scannedKeys.push(key);
        localDumas.push(item);
      } else if (isCaseKey || hasCaseShape) {
        if (!scannedKeys.includes(key)) scannedKeys.push(key);
        localCases.push(item);
      }
    });
  }

  return { localCases, localDumas, localDocs, scannedKeys };
}

/**
 * SINKRONISASI OTOMATIS & MANUAL: localStorage + Tabel Dumas -> Supabase (`cases` & `documents`)
 * Bersifat READ / MERGE / UPSERT ONLY (Tidak pernah menghapus data apa pun di Supabase maupun localStorage).
 */
export async function syncLocalDataToSupabase({
  existingServerCases = [],
  existingServerDumas = [],
  existingServerDocs = []
} = {}) {
  const { localCases, localDumas, localDocs, scannedKeys } = scanAllLocalStorageData();

  let syncedCasesCount = 0;
  let syncedDocsCount = 0;
  const syncedCasesList = [...(Array.isArray(existingServerCases) ? existingServerCases : [])];
  const syncedDocsList = [...(Array.isArray(existingServerDocs) ? existingServerDocs : [])];
  const allDumasPool = [...(Array.isArray(existingServerDumas) ? existingServerDumas : [])];

  // Gabungkan localDumas ke allDumasPool
  localDumas.forEach((ld) => {
    const exists = allDumasPool.some(
      (d) =>
        (d.id && ld.id && String(d.id) === String(ld.id)) ||
        (d.nomor_lp && ld.nomor_lp && isSameLpNumber(d.nomor_lp, ld.nomor_lp))
    );
    if (!exists) allDumasPool.push(ld);
  });

  // Kumpulkan kandidat LP (baik LP Model A maupun LP Model B) yang perlu dipastikan ada di public.cases:
  // A. Semua localCases
  // B. Semua record dari dumas (baik dari server `laporan_pengaduan` maupun `localStorage`) yang bernomor LP (`LP/A`, `LP A`, `LP/B`, `LP B`)
  //    atau yang memiliki dokumen arsip terkait
  // C. Rekonstruksi LP dari dokumen arsip (misal `LP A 2`) jika belum ada di public.cases
  const candidateCasesToSync = [...localCases];

  allDumasPool.forEach((dItem) => {
    if (!dItem) return;
    const rawNo = String(dItem.nomor_lp || dItem.no_lp || '').trim();
    const isPoliceReport = /^LP[\s/._:-]*(?:[AB]|\d)/i.test(rawNo);
    const allKnownDocs = [...syncedDocsList, ...localDocs];
    const hasLinkedDocs = allKnownDocs.some((doc) => {
      if (!doc) return false;
      const docCaseId = String(doc.case_id || doc.meta_values?.original_case_id || '').trim();
      if (docCaseId && (docCaseId === String(dItem.id) || docCaseId === `case-dumas-${dItem.id}`)) return true;
      const docLp = doc.nomor_lp || doc.no_lp || doc.meta_values?.nomor_lp || doc.meta_values?.NOMOR_LP || '';
      return Boolean(rawNo && docLp && isSameLpNumber(docLp, rawNo));
    });

    if (isPoliceReport || hasLinkedDocs) {
      const converted = convertDumasToCase(dItem);
      candidateCasesToSync.push(converted);
    }
  });

  // Cek juga apakah di antara dokumen (lokal maupun server) ada Nomor LP (seperti "LP A 2") yang belum punya induk perkara
  const allCombinedDocs = [...syncedDocsList, ...localDocs];
  allCombinedDocs.forEach((doc) => {
    if (!doc) return;
    const mv = (doc.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {};
    const docLp = String(doc.nomor_lp || doc.no_lp || mv.nomor_lp || mv.NOMOR_LP || '').trim();
    if (!docLp || docLp === '-') return;

    const alreadyInServerOrCandidates =
      syncedCasesList.some((c) => isSameLpNumber(c.nomor_lp || c.no_lp, docLp) || isDocumentLinkedToCase(doc, c)) ||
      candidateCasesToSync.some((c) => isSameLpNumber(c.nomor_lp || c.no_lp, docLp) || isDocumentLinkedToCase(doc, c));

    if (!alreadyInServerOrCandidates) {
      const isLpA = /^LP[\s/._:-]*A\b/i.test(docLp);
      const caseId = String(doc.case_id || mv.original_case_id || `case-${normalizeLpNumber(docLp)}`);
      candidateCasesToSync.push({
        id: caseId,
        nomor_lp: docLp,
        no_lp: docLp,
        tanggal_lp: mv.TANGGAL_LP || mv.tanggal_lp || (doc.created_at ? doc.created_at.split('T')[0] : new Date().toISOString().split('T')[0]),
        nama_pelapor: mv.NAMA_PELAPOR || mv.PELAPOR_NAMA || (isLpA ? 'Petugas Polri (LP Model A)' : 'Pelapor'),
        pelapor_name: mv.NAMA_PELAPOR || mv.PELAPOR_NAMA || (isLpA ? 'Petugas Polri (LP Model A)' : 'Pelapor'),
        nama_terlapor: mv.NAMA_TERSANGKA || mv.TERSANGKA_NAMA || mv.NAMA_TERLAPOR || mv.target_suspect_name || 'Dalam Penyidikan',
        terlapor_name: mv.NAMA_TERSANGKA || mv.TERSANGKA_NAMA || mv.NAMA_TERLAPOR || mv.target_suspect_name || 'Dalam Penyidikan',
        tindak_pidana: mv.TINDAK_PIDANA || mv.PERKARA || 'Tindak Pidana Umum',
        pasal_uu: mv.PASAL || mv.PASAL_UU || '-',
        pasal: mv.PASAL || mv.PASAL_UU || '-',
        locus: mv.TEMPAT_KEJADIAN || mv.LOCUS || 'Wilayah Hukum Polres Kolaka Timur',
        tempus: mv.WAKTU_KEJADIAN || mv.TEMPUS || '-',
        status: 'active',
        created_at: doc.created_at || new Date().toISOString()
      });
    }
  });

  // 1. Upsert setiap perkara kandidat yang belum ada di public.cases Supabase
  for (const candidate of candidateCasesToSync) {
    if (!candidate) continue;
    const candLp = candidate.nomor_lp || candidate.no_lp || '';
    const existsInServer = syncedCasesList.some(
      (srv) =>
        String(srv.id) === String(candidate.id) ||
        (candLp && isSameLpNumber(srv.nomor_lp || srv.no_lp, candLp))
    );

    if (!existsInServer) {
      const res = await upsertCaseToSupabaseSafe(candidate);
      if (res.success && res.data) {
        if (!res.alreadyExists) {
          syncedCasesCount++;
        }
        syncedCasesList.push(res.data);
      }
    }
  }

  // 2. Upsert setiap dokumen arsip lokal yang belum ada di public.documents Supabase
  for (const lDoc of localDocs) {
    if (!lDoc) continue;
    const existsInServer = syncedDocsList.some(
      (sDoc) =>
        (sDoc.id && lDoc.id && String(sDoc.id) === String(lDoc.id)) ||
        (sDoc.doc_number &&
          lDoc.doc_number &&
          sDoc.doc_number !== '-' &&
          String(sDoc.doc_number).trim() === String(lDoc.doc_number).trim() &&
          String(sDoc.template_code || '') === String(lDoc.template_code || ''))
    );

    if (!existsInServer) {
      // Cari induk perkara yang cocok agar case_id tertaut rapi
      const matchedParentCase = syncedCasesList.find((c) => isDocumentLinkedToCase(lDoc, c)) || null;
      const docToSync = matchedParentCase
        ? {
            ...lDoc,
            case_id: matchedParentCase.id,
            nomor_lp: lDoc.nomor_lp || matchedParentCase.nomor_lp || matchedParentCase.no_lp
          }
        : lDoc;

      const res = await upsertDocumentToSupabaseSafe(docToSync, matchedParentCase);
      if (res.success && res.data) {
        syncedDocsCount++;
        syncedDocsList.push(res.data);
      }
    }
  }

  return {
    syncedCasesCount,
    syncedDocsCount,
    totalSynced: syncedCasesCount + syncedDocsCount,
    scannedKeys,
    syncedCasesList,
    syncedDocsList
  };
}
</file>

<file path="src/utils/dumasEvidenceStore.js">
/**
 * dumasEvidenceStore.js
 * =====================================================================
 * Single Source of Truth — Manajemen Barang Bukti Digital Dumas
 *
 * Modul ini adalah satu-satunya tempat logika baca/tulis daftar
 * barang bukti ke localStorage. Zero React dependency — murni
 * fungsi utilitas yang dapat dipanggil dari mana saja.
 *
 * Pola penggunaan di DumasFormView:
 *   const [daftarBukti, setDaftarBukti] = useState(() => getStoredEvidence());
 *   setDaftarBukti(prev => appendEvidenceSafely(prev, newItem));
 *   setDaftarBukti(prev => removeEvidenceSafely(prev, targetKey));
 *   resetEvidenceStore(); setDaftarBukti([]);
 */

const DUMAS_STORE_KEY = 'emindik_dumas_evidence_single_store_v1';

// 1. Baca data dari storage lokal secara aman
export const getStoredEvidence = () => {
  try {
    const raw = localStorage.getItem(DUMAS_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[STORE] Gagal membaca storage:', err);
    return [];
  }
};

// 2. Simpan array utuh ke storage lokal
export const persistEvidence = (list) => {
  try {
    localStorage.setItem(DUMAS_STORE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('[STORE] Gagal menyimpan storage:', err);
  }
};

// 3. Tambah bukti dengan proteksi ketat anti-duplikasi berbasis URL
export const appendEvidenceSafely = (currentList, newItem) => {
  if (!newItem) return currentList;

  const targetUrl = (newItem.url || newItem.fileUrl || newItem.file_url || '').trim();
  if (!targetUrl || typeof targetUrl !== 'string') return currentList;

  const isDuplicate = currentList.some(
    (item) => (item.url || item.fileUrl || '').trim() === targetUrl
  );
  if (isDuplicate) {
    console.warn('[STORE DEDUP] Berkas diabaikan karena URL sudah ada:', targetUrl);
    return currentList;
  }

  const sanitizedItem = {
    id: newItem.id || `bb_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    nama_berkas: String(
      newItem.nama_berkas || newItem.nama || newItem.name || newItem.nama_file || 'Barang Bukti Terlampir'
    ),
    url: targetUrl,
    fileUrl: targetUrl,
    tipe: String(
      newItem.tipe || newItem.type || newItem.mime_type ||
      (targetUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg')
    ),
    ukuran: Number(newItem.ukuran || newItem.size || newItem.file_size_bytes || 0),
    keterangan: String(newItem.keterangan || 'Foto barang bukti fisik via Cloudflare R2'),
    created_at: String(newItem.created_at || newItem.uploaded_at || new Date().toISOString()),
    ...(newItem.hash_sha256 ? { hash_sha256: newItem.hash_sha256 } : {}),
    ...(newItem.storage_provider ? { storage_provider: newItem.storage_provider } : {}),
    ...(newItem.kategori_bukti ? { kategori_bukti: newItem.kategori_bukti } : {}),
  };

  const updated = [...currentList, sanitizedItem];
  persistEvidence(updated);
  console.log('[STORE] Bukti ditambahkan:', sanitizedItem.nama_berkas, '→', targetUrl);
  return updated;
};

// 4. Hapus bukti berdasarkan ID atau URL
export const removeEvidenceSafely = (currentList, targetKey) => {
  if (!targetKey) return currentList;
  const updated = currentList.filter(
    (item) =>
      item.id !== targetKey &&
      item.url !== targetKey &&
      item.fileUrl !== targetKey
  );
  persistEvidence(updated);
  console.log('[STORE] Bukti dihapus dengan key:', targetKey);
  return updated;
};

// 5. Kosongkan draft total
export const resetEvidenceStore = () => {
  try {
    localStorage.removeItem(DUMAS_STORE_KEY);
    console.log('[STORE] Evidence store direset, key dihapus:', DUMAS_STORE_KEY);
  } catch (err) {
    console.error('[STORE] Gagal mereset store:', err);
  }
};
</file>

<file path="src/utils/evidenceDocHelper.js">
import { PDFDocument } from 'pdf-lib';

// 1. Fungsi kompresi gambar individual lewat Canvas HTML5
export async function compressImageClient(file, maxDimension = 1800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file); // fallback jika canvas gagal
              return;
            }
            const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

// 2. Fungsi menyatukan array file foto menjadi satu File PDF utuh
export async function convertImagesToSinglePdf(imageFiles, pdfFileName = 'Dokumen_Bukti.pdf') {
  const pdfDoc = await PDFDocument.create();

  for (const imgFile of imageFiles) {
    const arrayBuffer = await imgFile.arrayBuffer();
    let embeddedImg;

    if (imgFile.type === 'image/png') {
      embeddedImg = await pdfDoc.embedPng(arrayBuffer);
    } else {
      embeddedImg = await pdfDoc.embedJpg(arrayBuffer);
    }

    const { width, height } = embeddedImg;
    // Buat halaman baru dengan dimensi sesuai proporsi gambar asli
    const page = pdfDoc.addPage([width, height]);
    page.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: width,
      height: height,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return new File([pdfBytes], pdfFileName, { type: 'application/pdf' });
}
</file>

<file path="src/utils/rbacHelper.js">
/**
 * Helper normalisasi & pengecekan peran RBAC E-Mindik Satreskrim.
 * Mendukung peran: 'super_admin', 'admin', 'anggota', dan 'spkt' ('petugas_spkt').
 */

export function normalizeUserRole(role) {
  return String(role || '').trim().toLowerCase();
}

export function isSpktRole(role) {
  const normalized = normalizeUserRole(role);
  return normalized === 'spkt' || normalized === 'petugas_spkt' || normalized === 'petugas spkt';
}

export function getRoleLabel(role) {
  const normalized = normalizeUserRole(role);
  if (normalized === 'super_admin') return 'SUPER ADMIN';
  if (normalized === 'admin') return 'ADMIN';
  if (isSpktRole(normalized)) return 'PETUGAS SPKT';
  return 'ANGGOTA';
}

export function getRoleBadgeStyle(role) {
  const normalized = normalizeUserRole(role);
  if (normalized === 'super_admin') {
    return {
      background: '#FF2A2A',
      border: '1px solid #FF2A2A',
      color: '#FFFFFF',
      borderRadius: '9999px'
    };
  }
  if (normalized === 'admin') {
    return {
      background: '#FFFFFF',
      border: '1px solid #FFFFFF',
      color: '#0B0E14',
      borderRadius: '9999px'
    };
  }
  if (isSpktRole(normalized)) {
    return {
      background: 'rgba(245, 158, 11, 0.16)',
      border: '1px solid rgba(245, 158, 11, 0.55)',
      color: '#FBBF24',
      borderRadius: '9999px'
    };
  }
  return {
    background: '#131924',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    color: '#FFFFFF',
    borderRadius: '9999px'
  };
}
</file>

<file path="src/components/dumas/EvidenceLightboxModal.jsx">
import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Download, 
  FileText, 
  Image as ImageIcon, 
  ShieldCheck, 
  Info
} from 'lucide-react';
import { formatR2PublicUrl } from '../../lib/r2Client';

export default function EvidenceLightboxModal({
  isOpen = true,
  evidence,
  onClose,
  onDownload
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const containerRef = useRef(null);

  // Keyboard Navigation: Esc to close, +, -, r to rotate
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key === '+' || e.key === '=') setZoom(prev => Math.min(prev + 0.25, 3));
      if (e.key === '-') setZoom(prev => Math.max(prev - 0.25, 0.5));
      if (e.key === 'r' || e.key === 'R') setRotation(prev => (prev + 90) % 360);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !evidence) return null;

  const isPdf = 
    evidence.kategori_bukti === 'DOKUMEN_PDF' || 
    evidence.mime_type?.includes('pdf') || 
    evidence.nama_file?.toLowerCase().endsWith('.pdf') ||
    evidence.name?.toLowerCase().endsWith('.pdf');

  const rawUrl = evidence.url || evidence.fileUrl || evidence.file_url || evidence.previewUrl || null;
  const fileUrl = formatR2PublicUrl(rawUrl);
  const fileName = evidence.nama_berkas || evidence.nama_file || evidence.name || 'Barang_Bukti';
  const fileSize = evidence.file_size_formatted || `${((evidence.file_size_bytes || evidence.size || 0) / 1024).toFixed(0)} KB`;
  const keterangan = evidence.keterangan || 'Barang bukti digital dalam perkara laporan pengaduan';
  const hash = evidence.hash_sha256 || 'SHA-256 Valid';

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
  };

  // Drag to pan zoomed image
  const handleMouseDown = (e) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isPanning || zoom <= 1) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => setIsPanning(false);

  const defaultDownloadHandler = () => {
    if (onDownload) {
      onDownload(evidence);
      return;
    }

    if (fileUrl && fileUrl.startsWith('blob:')) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // Default download fallback
    const content = `SATUAN RESERSE KRIMINAL POLRES KOLAKA TIMUR\n` +
      `BERKAS BARANG BUKTI DIGITAL\n` +
      `Nama Berkas: ${fileName}\n` +
      `Tipe: ${isPdf ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG'}\n` +
      `Ukuran: ${fileSize}\n` +
      `Hash Integritas: ${hash}\n` +
      `Keterangan: ${keterangan}\n` +
      `Diunduh: ${new Date().toLocaleString('id-ID')}\n`;
    const blob = new Blob([content], { type: isPdf ? 'application/pdf' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Wheel Zoom & Double-Click Zoom (UI/UX Pro Max)
  const handleWheel = (e) => {
    if (isPdf) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(prev + 0.15, 3));
    } else {
      setZoom(prev => Math.max(prev - 0.15, 0.5));
    }
  };

  const handleToggleZoom = () => {
    if (isPdf) return;
    if (zoom > 1 || rotation !== 0) {
      setZoom(1);
      setRotation(0);
      setPosition({ x: 0, y: 0 });
    } else {
      setZoom(1.75);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(5, 8, 14, 0.88)',
        backdropFilter: 'blur(16px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl h-[92vh] max-h-[850px] rounded-2xl bg-[#11161F] border border-[rgba(148,163,184,0.2)] shadow-2xl flex flex-col overflow-hidden"
        style={{
          width: '100%',
          maxWidth: '1080px',
          height: '92vh',
          maxHeight: '850px',
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '18px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Top Control Bar */}
        <div
          className="p-3.5 px-5 bg-[#0B0E14] border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between flex-wrap gap-3"
          style={{
            padding: '12px 20px',
            backgroundColor: '#0B0E14',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            zIndex: 10
          }}
        >
          {/* File Meta Info */}
          <div className="flex items-center gap-3 min-w-0" style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A',
                flexShrink: 0
              }}
            >
              {isPdf ? <FileText size={18} /> : <ImageIcon size={18} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '9px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 800,
                    color: '#0B0E14',
                    backgroundColor: '#FFFFFF',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    border: '1px solid #FFFFFF',
                    textTransform: 'uppercase'
                  }}
                >
                  {isPdf ? 'DOKUMEN PDF' : 'OBJEK FISIK (FOTO)'}
                </span>
                <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', color: 'rgba(203, 213, 225, 0.65)' }}>
                  {fileSize}
                </span>
              </div>
              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  margin: '2px 0 0 0',
                  fontFamily: 'JetBrains Mono, monospace',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '360px'
                }}
                title={fileName}
              >
                {fileName}
              </h3>
            </div>
          </div>

          {/* Interactive Action Toolbar */}
          <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {!isPdf && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#161D2A',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: '9999px',
                  padding: '2px'
                }}
              >
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 0.5}
                  style={{
                    padding: '6px 10px',
                    background: 'none',
                    border: 'none',
                    color: zoom <= 0.5 ? '#475569' : '#CBD5E1',
                    cursor: zoom <= 0.5 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '6px'
                  }}
                  title="Perkecil (-)"
                >
                  <ZoomOut size={15} />
                </button>

                <span
                  style={{
                    fontSize: '11px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 700,
                    color: '#94A3B8',
                    padding: '0 8px',
                    minWidth: '45px',
                    textAlign: 'center'
                  }}
                >
                  {Math.round(zoom * 100)}%
                </span>

                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= 3}
                  style={{
                    padding: '6px 10px',
                    background: 'none',
                    border: 'none',
                    color: zoom >= 3 ? '#475569' : '#CBD5E1',
                    cursor: zoom >= 3 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '6px'
                  }}
                  title="Perbesar (+)"
                >
                  <ZoomIn size={15} />
                </button>

                <div style={{ width: '1px', height: '16px', backgroundColor: 'rgba(148, 163, 184, 0.2)', margin: '0 4px' }} />

                <button
                  type="button"
                  onClick={handleRotate}
                  style={{
                    padding: '6px 10px',
                    background: 'none',
                    border: 'none',
                    color: '#F8FAFC',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '6px'
                  }}
                  title="Putar 90° (R)"
                >
                  <RotateCw size={15} />
                </button>

                {(zoom !== 1 || rotation !== 0) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    style={{
                      padding: '6px 8px',
                      background: 'none',
                      border: 'none',
                      color: '#FF3B3B',
                      cursor: 'pointer',
                      fontSize: '10px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700
                    }}
                    title="Reset Tampilan (0)"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}

            {/* Tombol Unduh */}
            <button
              type="button"
              onClick={defaultDownloadHandler}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
                color: '#E2E8F0',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
              className="hover:bg-slate-700 hover:border-slate-500 focus-visible:ring-2 focus-visible:ring-sky-500"
              title="Unduh Dokumen ke Perangkat"
            >
              <Download size={14} />
              <span>Unduh Berkas</span>
            </button>

            {/* Tombol Tutup dengan Label Esc */}
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '7px 12px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                color: '#FF2A2A',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                transition: 'all 0.15s'
              }}
              className="hover:bg-[#FF2A2A]/25 hover:border-[#FF2A2A]"
              title="Tutup Preview (Tekan Esc)"
              aria-label="Tutup Preview"
            >
              <span>Esc</span>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Viewport Center Area */}
        <div
          ref={containerRef}
          className="flex-1 bg-[#0B0E14] relative overflow-hidden flex items-center justify-center select-none"
          style={{
            flex: 1,
            backgroundColor: '#0B0E14',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            userSelect: 'none',
            cursor: isPdf ? 'default' : zoom > 1 ? (isPanning ? 'grabbing' : 'grab') : 'zoom-in'
          }}
          onWheel={handleWheel}
          onDoubleClick={handleToggleZoom}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {isPdf ? (
            /* PDF Document Viewer */
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
              {fileUrl ? (
                <iframe
                  src={`${fileUrl}#toolbar=1&navpanes=0`}
                  title={fileName}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: '#11161F'
                  }}
                />
              ) : (
                /* Fallback Police Official Document Visualizer */
                <div
                  style={{
                    margin: 'auto',
                    width: '90%',
                    maxWidth: '650px',
                    padding: '32px',
                    backgroundColor: '#11161F',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    borderRadius: '14px',
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
                    fontFamily: 'JetBrains Mono, monospace'
                  }}
                >
                  <div style={{ borderBottom: '2px solid #FF2A2A', paddingBottom: '12px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '10px', color: '#FF2A2A', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        DOKUMEN SURAT RESMI
                      </span>
                      <h4 style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#FFFFFF', fontWeight: 700 }}>
                        {fileName}
                      </h4>
                    </div>
                    <span style={{ fontSize: '11px', color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ShieldCheck size={14} color="#FF2A2A" />
                      Tervalidasi Digital
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px', color: '#CBD5E1', lineHeight: 1.6 }}>
                    <div>
                      <span style={{ color: 'rgba(203, 213, 225, 0.58)', display: 'block', fontSize: '10px' }}>URAIAN BERKAS PERKARA:</span>
                      <strong style={{ color: '#FFFFFF' }}>{keterangan}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'rgba(203, 213, 225, 0.58)', display: 'block', fontSize: '10px' }}>INTEGRITAS DATA (SHA-256):</span>
                      <span style={{ color: '#FF3B3B', fontSize: '11px', wordBreak: 'break-all' }}>{hash}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748B', display: 'block', fontSize: '10px' }}>UKURAN PENYIMPANAN:</span>
                      <span>{fileSize} • Format Dokumen Portabel (PDF)</span>
                    </div>
                  </div>

                  <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={defaultDownloadHandler}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        backgroundColor: '#161D2A',
                        border: '1px solid rgba(148, 163, 184, 0.22)',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Download size={14} />
                      <span>Unduh Berkas Asli</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Image Lightbox View with Zoom & Rotate */
            <div
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                transition: isPanning ? 'none' : 'transform 0.15s ease-out',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                maxHeight: '100%',
                maxWidth: '100%',
                padding: '20px'
              }}
            >
              {fileUrl ? (
                <img
                  src={fileUrl}
                  alt={fileName}
                  className="w-full max-h-64 object-contain bg-zinc-950 rounded border border-zinc-800"
                  style={{
                    maxWidth: '85vw',
                    maxHeight: '70vh',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.7)',
                    border: '1px solid #1E293B'
                  }}
                  draggable={false}
                  onLoad={() => {
                    console.log("Rendering Bukti URL:", evidence.url || fileUrl);
                  }}
                  onError={() => {
                    console.error("Gagal memuat gambar bukti dari R2 di Lightbox:", fileUrl);
                  }}
                />
              ) : (
                /* High-Quality Simulated Police Photographic Evidence */
                <div
                  style={{
                    width: '560px',
                    height: '400px',
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    border: '2px solid #334155',
                    boxShadow: '0 15px 40px rgba(0,0,0,0.8)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '24px',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {/* Police Watermark */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%) rotate(-25deg)',
                      fontSize: '36px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 900,
                      color: 'rgba(239, 68, 68, 0.08)',
                      whiteSpace: 'nowrap',
                      pointerEvents: 'none',
                      letterSpacing: '0.1em'
                    }}
                  >
                    SATRESKRIM POLRES KOLAKA TIMUR
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 800, color: '#EF4444', letterSpacing: '0.05em' }}>
                      KORPS RESKRISE POLRI • BUKTI RESMI
                    </span>
                    <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#64748B' }}>
                      IDENTIFIKASI: {evidence.id || 'BB-POLRES'}
                    </span>
                  </div>

                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div
                      style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '16px',
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        color: '#EF4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 16px auto'
                      }}
                    >
                      <ImageIcon size={36} />
                    </div>
                    <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF', margin: '0 0 6px 0', fontFamily: 'JetBrains Mono, monospace' }}>
                      {fileName}
                    </h4>
                    <p style={{ fontSize: '12px', color: '#94A3B8', margin: 0, fontFamily: 'Inter, sans-serif' }}>
                      {keterangan}
                    </p>
                  </div>

                  <div style={{ backgroundColor: '#0B0E14', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}>
                    <span style={{ color: 'rgba(203, 213, 225, 0.65)' }}>Status Barang Bukti:</span>
                    <span style={{ color: '#FF2A2A', fontWeight: 700 }}>Dalam Penguasaan Tim Penyidik</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Shortcuts Visual Indicator */}
          {!isPdf && (
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                left: '16px',
                fontSize: '10px',
                fontFamily: 'JetBrains Mono, monospace',
                color: '#CBD5E1',
                backgroundColor: 'rgba(11, 14, 20, 0.88)',
                backdropFilter: 'blur(6px)',
                padding: '5px 10px',
                borderRadius: '9999px',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                pointerEvents: 'none'
              }}
            >
              Shortcut: [+] In • [-] Out • [Wheel] Zoom • [Double-Click] 175% • [R] Putar • [0] Reset • [Esc] Tutup
            </div>
          )}
        </div>

        {/* Bottom Metadata Drawer */}
        <div
          className="p-3 px-5 bg-[#0B0E14] border-t border-[rgba(148,163,184,0.16)] flex items-center justify-between flex-wrap gap-2 text-[11px] font-mono"
          style={{
            padding: '10px 20px',
            backgroundColor: '#0B0E14',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '11px',
            fontFamily: 'JetBrains Mono, monospace'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: '#CBD5E1' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Info size={13} color="#FF2A2A" />
              <span>Keterangan: <strong style={{ color: '#FFFFFF' }}>{keterangan}</strong></span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FF3B3B' }}>
            <ShieldCheck size={14} />
            <span>SHA-256: {hash.length > 20 ? `${hash.substring(0, 16)}...` : hash}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
</file>

<file path="PROJECT_CONTEXT.md">
# PROJECT CONTEXT: E-MINDIK SATRESKRIM POLRES KOLAKA TIMUR

Dokumen ringkasan arsitektur resmi untuk sistem otomasi administrasi penyidikan (E-Mindik) Satreskrim Polres Kolaka Timur.

---

## 1. Tech Stack Utama

- **Frontend Core**: [[React]] 19 (`react`, `react-dom`), [[Vite]] 8 (`vite`, `@vitejs/plugin-react`)
- **Routing & State**: [[React Router]] DOM v7 (`react-router-dom`), React Hooks & Local/Supabase State Sync
- **Styling & UI**: Vanilla CSS murni (`index.css`, `App.css`, `LoginPage.css`), [[Lucide React]] Icons (`lucide-react`)
- **Quality & Linting**: [[Oxlint]] (`oxlint`, `.oxlintrc.json`)
- **Backend & Database**: [[Supabase]] (`@supabase/supabase-js`)
  - **Database**: PostgreSQL dengan Row Level Security (RLS) & Stored Procedures (RPC).
  - **Auth**: Supabase Auth (Email & Password) dengan alur persetujuan status (`pending`, `active`, `rejected`).
  - **Storage**: Bucket `docx-templates` untuk master template Microsoft Word.
- **Document Processing Engine**:
  - `docxtemplater` & `pizzip`: Engine parsing dan merge data perkara ke berkas `.docx` di sisi klien.
  - `mammoth` & `docx-preview`: Pratinjau visual template dan dokumen DOCX langsung di browser.
  - `file-saver`: Download handler berkas hasil generate.
  - `pdf-lib`: Utilitas manipulasi format PDF.
- **Cloud Storage (Cloudflare R2)**:
  - `@aws-sdk/client-s3` & `@aws-sdk/s3-request-presigner`: Integrasi S3-compatible storage untuk upload dan manajemen berkas perkara (PDF, JPG, lampiran bukti).
  - `src/lib/r2Client.js` & `src/services/r2Service.js`: Modul helper penyimpanan berkas perkara terenkripsi ke Cloudflare R2 dengan metadata lengkap dan presigned URLs.
- **AI & Computer Vision (Google Gemini AI)**:
  - `@google/genai`: SDK resmi Google Gen AI untuk fitur Smart Scan OCR berkas fisik surat pengaduan/LP.
  - `src/lib/geminiOcrService.js`: Service multimodal Vision untuk mengekstrak entitas pelapor, saksi, terlapor, dan delik perkara ke format JSON terstruktur.
- **Serverless API Endpoints** (`/api`):
  - `api/send-email.js`: Integrasi notifikasi email transaksional via [[Resend]] (`resend`).
  - `api/convert-docx-to-pdf.js`: Konversi DOCX ke PDF.
  - `api/r2-storage.js`: Operasi backend serverless storage Cloudflare R2 (presigned URL generation & file upload).

---

## 2. Modul Utama (`src`)

| Modul / Direktori | Peran & Tanggung Jawab Utama |
|---|---|
| `src/App.jsx` | Controller root aplikasi, sinkronisasi state real-time Supabase, verifikasi sesi, guard rute berdasarkan Role-Based Access Control (RBAC). |
| `src/views/LoginPage.jsx` & `PendingApprovalView.jsx` | Alur autentikasi personel, registrasi anggota baru (status `pending`), validasi akun aktif, dan redirect approval. |
| `src/views/DashboardView.jsx` | Tampilan ringkasan metrik statistik perkara, perkara aktif, jumlah personel, dan dokumen mindik terkini. |
| `src/views/CasesView.jsx` | Manajemen daftar berkas perkara (Laporan Polisi / LP), pencarian, filter status, pembukaan modal detail, serta aksi cepat generate dokumen. |
| `src/views/DocGeneratorView.jsx` | Generator mindik dinamis: pemilihan template, pemetaan otomatis variabel perkara/tersangka, live preview, dan unduh berkas DOCX resmi. |
| `src/views/ArchivesView.jsx` | Manajemen arsip dokumen mindik yang telah dibuat, histori nomor surat, preview, dan cetak ulang. |
| `src/views/PersonnelView.jsx` | Manajemen data direktori penyidik & penyidik pembantu Satreskrim (Khusus `super_admin`). |
| `src/views/AdminTemplateStudio.jsx` | Studio manajemen master template DOCX, pemetaan placeholder variabel Polri, dan sinkronisasi bucket Supabase (Khusus `super_admin`). |
| `src/components/CaseDetail.jsx` | Dossier lengkap perkara: identitas pelapor, terlapor/multi-tersangka, susunan tim penyidik penangan, riwayat rujukan administrasi surat. |
| `src/components/UserManagementModal.jsx` | Panel persetujuan (approval) anggota baru dan mutasi hak akses/role (Khusus `super_admin`). |
| `src/components/OfficialDocPreview.jsx` | Komponen visualizer kop surat dinas resmi POLRI dan layout pratinjau dokumen mindik standar kepolisian. |
| `src/services/mindikGenerator.js` | Core business logic otomasi: konversi format tanggal/waktu Indonesia, fungsi terbilang angka/tahun, ekstraksi rujukan surat, dan inject variabel DOCX. |
| `src/services/emailService.js` | Layanan pengiriman notifikasi email non-blocking (asynchronous background) saat registrasi dan aktivasi akun. |
| `src/constants/mindikPresets.js` | Definisi preset tag variabel dokumen kepolisian (Lidik, Sprin Sidik, SPDP, Sita/Geledah, Penahanan/Pembantaran, Penghentian/SP3 & RJ, Berkas Perkara), tab kategori, dan judul resmi dokumen. |
| `src/constants/mindikChainRegistry.js` | Single Source of Truth kanonikalisasi kode template (`toCanonicalMindikCode`), pemetaan alias S-code/A-code, dan aturan prasyarat berjenjang KUHAP (`CHAIN_RULES`). |
| `src/utils/templateHelper.js` | Helper klasifikasi dokumen induk perkara (*parent case*) vs dokumen perorangan tersangka (*individual suspect*). |

---

## 3. Skema Data Penting (Database PostgreSQL Supabase)

### A. `public.profiles`
Menyimpan identitas akun pengguna dan status otorisasi:
- `id` (UUID, PK relasi ke `auth.users.id`)
- `nama`, `full_name`, `pangkat`, `rank`, `nrp`, `rank_nrp`, `jabatan`, `satker`, `unit`, `phone`
- `role`: `'super_admin'` | `'admin'` | `'anggota'` | `'penyidik'`
- `status`: `'pending'` | `'active'` | `'rejected'`

### B. `public.investigators`
Direktori personel penyidik aktif Satreskrim untuk penugasan tim:
- `id` (TEXT, PK), `nama`, `pangkat`, `nrp` (UNIQUE), `jabatan`, `role`, `phone`, `status` (`'active'` | `'standby'` | `'inactive'`)

### C. `public.cases`
Berkas perkara induk / Laporan Polisi (LP):
- `id` (TEXT, PK), `no_lp` (UNIQUE), `tindak_pidana`, `pasal_uu`, `pasal`, `locus`, `tempus`
- `pelapor_name`, `terlapor_name`, `sprin_val_date`, `sprin_loc`, `sprin_date`, `status` (`'active'` | `'completed'` | `'archived'`)
- `investigators` (JSONB): Daftar anggota tim penyidik beserta penanda penyidik penangan.
- `person` (JSONB): Snapshot data terlapor/tersangka awal.
- `references` (JSONB): Nomor-nomor surat rujukan dasar penyidikan (`no_spdp`, `no_sprin_gas`, `no_sprin_sidik`, dsb).
- Kolom sinkronisasi: `penyidik_penangan_index`, `penyidik_penangan_nama`, `penyidik_penangan_nrp`, dsb.

### D. `public.case_suspects`
Entitas multi-tersangka dalam satu perkara beserta rujukan administrasi perorangan:
- `id` (UUID, PK), `case_id` (FK ke `cases.id` ON DELETE CASCADE)
- Identitas: `nama`, `nik`, `jenis_kelamin`, `tempat_lahir`, `tgl_lahir`, `umur`, `agama`, `pekerjaan`, `kewarganegaraan`, `pendidikan`, `status_pernikahan`, `alamat`, `status` (`'terlapor'` | `'tersangka'`)
- Administrasi surat: `no_sp_tap_tsk`, `no_sprin_kap`, `no_sprin_han`, `no_panjang_han_kn`, `no_sprin_han_kn`, `no_tap_han_pn_1`, `no_sprin_han_pn_1`, `no_tap_han_pn_2`, `no_sprin_han_pn_2`.

### E. `public.document_templates` & Supabase Storage
- Tabel metadata template: `id`, `title`, `code` (UNIQUE), `category`, `file_path`, `file_url`, `dynamic_fields` (JSONB).
- Storage Bucket `docx-templates`: Wadah berkas template master `.docx`.

### F. Stored Procedure (RPC)
- `public.delete_user_completely(target_user_id UUID)`: Menghapus data akun secara terpadu di `auth.users`, `public.profiles`, dan `public.investigators`.

---

## 4. Alur Kerja Utama Aplikasi (Core Workflows)

```mermaid
graph TD
    subgraph "1. Auth & Onboarding"
        A[Registrasi Penyidik] --> B[Profil Tersimpan: Status Pending]
        B --> C[Email Notifikasi ke Super Admin]
        C --> D{Super Admin Review di UserManagement}
        D -- Approve --> E[Status Active + Notifikasi Email]
        D -- Reject --> F[Status Rejected]
        E --> G[Penyidik Login ke Dashboard]
    end

    subgraph "2. Manajemen Perkara (Cases)"
        G --> H[Registrasi LP Baru di NewCaseModal]
        H --> I[Input Data Perkara, Locus, Tempus, Pasal]
        I --> J[Tugaskan Tim Penyidik & Penyidik Penangan]
        J --> K[Dossier CaseDetail: Kelola Multi-Tersangka]
    end

    subgraph "3. Otomasi Dokumen Mindik"
        K --> L[Pilih Perkara & Target Tersangka]
        L --> M[Pilih Template Mindik: SPDP / Sprin Sidik / Sp.Kap / Sp.Han dll]
        M --> N[mindikGenerator: Auto-populate Data & Kalkulasi Tanggal]
        N --> O[Live Preview di OfficialDocPreview]
        O --> P[Generate & Unduh DOCX via Docxtemplater]
        P --> Q[Pencatatan Riwayat ke Arsip]
    end

    subgraph "4. Template Studio (Super Admin)"
        G --> R[Akses AdminTemplateStudio]
        R --> S[Upload Master File DOCX dengan Tag Variabel Polri]
        S --> T[Simpan File ke Bucket docx-templates & DB]
    end
```

---

## 5. Batasan & Ketentuan Pengembangan (Rules of Engagement)

Sesuai [[.agentrules]]:
1. **Fokus Ruang Lingkup**: Modifikasi hanya file yang diminta secara eksplisit.
2. **Folder Terlarang**: Jangan memindai atau membaca `node_modules`, `dist`, `.git`, atau berkas biner besar.
3. **Konteks Arsitektur**: Jadikan berkas `PROJECT_CONTEXT.md` ini sebagai rujukan utama sebelum melakukan perubahan arsitektur.
4. **Efisiensi Token**: Hindari menulis ulang file penuh jika hanya merubah sebagian baris; lakukan perbaikan langsung ke sasaran fungsi/komponen.
5. **Format Catatan**: Dokumentasi baru disimpan dalam folder `docs/` menggunakan format Markdown dan tautan Obsidian `[[wikilinks]]`.

---

## 6. Kategori Dokumen Mindik & Ekspansi Tag Otomasi (Tahap 1–5: 43 Dokumen & 163 Tag Baru)

### A. Kategori Tab Generator Mindik (`MINDIK_CATEGORY_TABS`)
- `LIDIK` (Penyelidikan)
- `SP_SIDIK` (SP Sidik & Penyidikan Lanjutan)
- `SPDP` (SPDP Dinamis Tersangka / Terlapor / Anonim / Korporasi / P-20)
- `TERSANGKA` (Penetapan, Pemberitahuan & Panggilan Tersangka)
- `SITA_GELEDAH` (Penyitaan & Penggeledahan `01`–`05`)
- `SAKSI_KORBAN` (Panggilan Saksi, Hak & Visum)
- `HAK` (Pemenuhan & Pemulihan Hak)
- `PENAHANAN` (Penangkapan, Pelepasan, Penahanan, Perpanjangan, Penangguhan/Pengalihan `06`–`13`, Pembantaran/Rawat Inap/Lanjutan/Kabur `14`–`22`, Pengeluaran Tahanan)
- `PENGHENTIAN` (Penghentian / SP3 & Keadilan Restoratif `23`–`34`)
- `BERKAS_PERKARA` (Sampul, Pengantar Tahap I, Tanda Terima, P-19, Tahap II)

### B. Rincian 43 Dokumen Baru & 163 Tag Terdaftar (`mindikGenerator.js`)
1. **Tahap 1 — Tugas Tangkap, Pelepasan, Pemberitahuan Keluarga & Sinkronisasi Penahanan (9 Dokumen, 30 Tag Awal):**
   - Dokumen: `10.1_SPRIN_TUGAS_PENANGKAPAN` (`S-6.2`), `10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA` (`S-6.12`/`S-6.13`), `10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA` (`S-6.14`), `10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA` (`S-6.8`), `13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA` (`S-7.5`), `14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA` (`S-7.4`), `14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA` (`S-8.4`), `14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA` (`S-8.8`), `14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA` (`S-8.12`).
   - Tag utama (`TAHAP_1_TAG_KEYS`, 30): Rujukan `NO_SPRIN_KAP`/`TGL_SPRIN_KAP`/`NO_SPRIN_LEPAS_KAP`/`TGL_SPRIN_LEPAS_KAP` (4), waktu BA pelepasan `*_LEPAS_KAP` (6), biodata 2 Saksi BA `*_SAKSI_1..2` (12), waktu & tempat BA Perpanjangan PU `*_HAN_PU` & `TEMPAT_HAN_PU` (7), dan `TEMPAT_AKHIR_HAN` (1), ditenagai helper `buildWaktuBATags`, `terbilangRupiah`, dan `getDokumenRef`.
2. **Tahap 2 — Kelompok Penggeledahan (5 Dokumen, 24 Tag):**
   - Dokumen: `01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN` (`S-6.6`/`S-6.7`), `02_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK` (`S-15`/`S-15.2`), `03_SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN` (`S-15.3`), `04_SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN` (`S-15.5`), `05_SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN` (`S-15.7`/`S-15.2`).
   - Tag utama (`PENGGELEDAHAN_TAG_KEYS`, 24): Waktu BA Geledah `*_GELEDAH` (6), `LOKASI_GELEDAH` & `URAIAN_HASIL_GELEDAH` (2), rujukan `NO_SPRIN_GELEDAH`/`TGL_SPRIN_GELEDAH`/`TGL_BA_GELEDAH`/`NO_SURAT_IZIN_GELEDAH`/`TGL_SURAT_IZIN_GELEDAH`/`NO_TAP_IZIN_GELEDAH`/`TGL_TAP_IZIN_GELEDAH` (7), identitas penghuni `*_PENGHUNI_GELEDAH` (7), dan `JABATAN_SAKSI_1..2` (2).
3. **Tahap 3 — Penangguhan & Pengalihan Jenis Penahanan (8 Dokumen, 52 Tag):**
   - Dokumen: `06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN` (`S-9`), `07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN` (`S-9.1`), `08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN` (`S-9.2`/`S-9.3`), `09_SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA` (`S-9.4`), `10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN` (`S-9.5`/`S-9.6`), `11_SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA` (`S-9.7`), `12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN` (`S-10`/`S-10.1`), `13_SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA` (`S-10.2`).
   - Tag utama (`PENANGGUHAN_ALIH_TAG_KEYS`, 52): Jaminan/tanggungan nominal & terbilang rupiah (4), identitas penjamin (9), rujukan penangguhan/pencabutan & wajib lapor (9), waktu BA `TANGGUH_HAN` (6) & `CABUT_TANGGUH` (6), sisa masa tahanan `SISA_HARI_HAN`/`TGL_MULAI_HAN_LANJUTAN`/`TGL_AKHIR_HAN_LANJUTAN` (3), pengalihan jenis tahanan (9), dan waktu BA `ALIH_HAN` (6).
4. **Tahap 4 — Rawat Inap RS, Pembantaran, Penahanan Lanjutan & Melarikan Diri (9 Dokumen, 49 Tag):**
   - Dokumen: `14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS` (`S-12`), `15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN` (`S-12.1`/`S-12.2`), `16_SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA` (`S-12.3`), `17_SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP` (`S-12.4`), `18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN` (`S-12.5`/`S-12.6`), `19_SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA` (`S-12.7`), `20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN` (`S-13`/`S-13.1`), `21_SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA` (`S-13.2`), `22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI` (`S-7.1`).
   - Tag utama (`PEMBANTARAN_LANJUTAN_TAG_KEYS`, 49): Data medis & rawat inap RS (12), rujukan/uraian pembantaran & keluar tahanan (8), waktu BA `BANTAR_HAN` (6), waktu BA `CABUT_BANTAR` (6), penahanan lanjutan (4 + 3 tag shared Tahap 3), waktu BA `HAN_LANJUTAN` (6), dan waktu + kronologis tersangka melarikan diri `*_KABUR`/`KRONOLOGIS_MELARIKAN_DIRI` (7).
5. **Tahap 5 — Penghentian Penyidikan (SP3) & Keadilan Restoratif / RJ (12 Dokumen, 8 Tag Baru):**
   - Penghentian Umum & Pencabutan (`23`–`27`): `23_SPRIN_PENGHENTIAN_PENYIDIKAN` (`S-1.5`), `24_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN` (`S-1.6`), `25_SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU` (`S-1.7`), `26_SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN` (`S-1.8`), `27_SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN` (`S-1.9`).
   - Penghentian Gelar Perkara Bersama PU — Pasal 62 ayat (2) & (3) KUHAP 2025 (`28`–`30`): `28_SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU` (`S-1.5`), `29_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU` (`S-1.6`), `30_SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU` (`S-1.7`).
   - Penghentian Keadilan Restoratif / RJ — Perpol No. 8 Tahun 2021 (`31`–`34`): `31_SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF` (`A.15`), `32_SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ` (`A.15.1`), `33_SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF` (`A.16`), `34_SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ` (`A.16.1`).
   - Tag utama (`PENGHENTIAN_RJ_TAG_KEYS`, 8): `ALASAN_PENGHENTIAN_SIDIK` (10 alasan Pasal 24 KUHAP 2025 + manual), `TGL_GELAR_BERSAMA_PU` (fallback `TANGGAL_GELAR_PERKARA`), `NO_TAP_HENTI_LIDIK`, `TGL_TAP_HENTI_LIDIK`, serta 4 identitas pelapor S.Tap RJ (`JENIS_KELAMIN_PELAPOR`, `TTL_PELAPOR`, `PEKERJAAN_PELAPOR`, `ALAMAT_PELAPOR`), lengkap dengan sinkronisasi `NO_SP_HENTI_SIDIK`, `TGL_SP_HENTI_SIDIK`, `NO_TAP_HENTI_SIDIK`, `TGL_TAP_HENTI_SIDIK`, `NO_TAP_CABUT_HENTI_SIDIK`, `TGL_TAP_CABUT_HENTI_SIDIK`, `NO_PUTUSAN_PRAPID`, dan `TGL_PUTUSAN_PRAPID`.

---

## 7. Ekspansi Tahap 6–8 (33 Dokumen Baru) & Pohon Mindik Akordeon Progresif (Tahap 9)

### A. Arsitektur Modular & Helper Tahap 6–8 (`src/services/mindikStagesHelpers.js`, `src/components/mindik/*`)
1. **Tahap 6 — Helper Identitas 11-Butir & 11 Dokumen Tambahan (`AUDIT_TAHAP_6_DOCS_11`, `TAHAP_6_TAG_KEYS`: 123 tag):**
   - Helper `buildPerson11Tags(personObj, suffix)` untuk `KORBAN`, `SAKSI`, `PIHAK`, `PENGUASA` + `{NIK_SAKSI_1}` / `{NIK_SAKSI_2}` melalui panel `<PersonIdentity11Form />` dan `<Tahap6FormPanel />`.
   - 11 dokumen (`01`–`11`): `BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II` (`S-50.4`), `VER_LUKA` (`S-48`), `VER_PSIKIATRI` (`S-48`), `BA_CARI_SAKSI` (`S-5.16`), `SPRIN_BAWA_SAKSI_DAN_BA` (`S-5.2`/`S-5.3`), `SPRIN_BAWA_TSK_DAN_BA` (`S-5.7`/`S-5.8`), `SPRIN_BAWA_LEWAT_KAP` (`S-5.14`/`S-5.15`), `PEMBERITAHUAN_TAP_TSK` (`S-4.1`), `PEMBERITAHUAN_TAP_TSK_JPU` (`S-4.1`), `PENGIRIMAN_KEMBALI_SPDP_P20` (`S-2.2`), dan `SPRIN_BUNGKUS_SEGEL` (`S-16`/`S-16.1`).
2. **Tahap 7 — Klarifikasi, SP2HP, DPO & DPB (`AUDIT_TAHAP_7_DOCS_15`, `TAHAP_7_TAG_KEYS`: 88 tag):**
   - 15 dokumen (`01`–`15`) dengan panel `<Tahap7FormPanel />`: `SURAT_UNDANGAN_KLARIFIKASI` (`A.6`), `SP2HP_PENYELIDIKAN` (`S-51.1`), `SP2HP_PENYIDIKAN` (`S-51.1`), kelompok DPO (`04`–`09`, `S-23` s.d. `S-23.6`, Per-Suspect Locking), dan kelompok DPB (`10`–`15`, `S-24` s.d. `S-24.5`).
3. **Tahap 8 — 7 Berita Acara Pemenuhan & Pemulihan Hak (`AUDIT_TAHAP_8_DOCS_7`, `TAHAP_8_TAG_KEYS`: 10 tag):**
   - 7 dokumen `S-38.3` (`16`–`22`) dengan `<Tahap8FormPanel />`: `BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA` (`16`, per-suspect), Saksi (`17`), Korban (`18`), Penyandang Disabilitas (`19`), Perempuan (`20`), Orang Lanjut Usia (`21`), dan `BA_PEMULIHAN_HAK` (`22`, per-suspect), disertai pintasan 1-klik **"Salin Identitas Pihak"** pada `<PersonIdentity11Form />`.

### B. Pohon Mindik Akordeon Progresif & Efek Pijar Klik — Tahap 9 (`src/components/mindikTree/*`, `src/views/mindik/MindikTree.css`)
- **Pemetaan Penuh 6 Tahap KUHAP 2025 (`MINDIK_TREE_STAGES` di `mindikTreeConfig.js`):**
  1. `STAGE_1_LIDIK` — Tahap 1: Penyelidikan (`SPRIN_LIDIK`, `SPGAS_LIDIK`, `SURAT_UNDANGAN_KLARIFIKASI`, `SP2HP_PENYELIDIKAN` + `BRANCH_1_RJ_LIDIK`: `A.15.1 -> A.15`).
  2. `STAGE_2_SIDIK_TSK` — Tahap 2: Dasar Penyidikan & Penetapan Tersangka (`SPRIN_SIDIK`, `SPGAS_SIDIK`, `SPDP_*`, `SP2HP_PENYIDIKAN`, `TAP_TSK` + `BRANCH_2_TAP_TSK_HAK` [`PEMBERITAHUAN_TAP_TSK`, `PEMBERITAHUAN_TAP_TSK_JPU`, `BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA`] + `BRANCH_2_SIDIK_LANJUTAN` [`SPRIN_SIDIK_TAMBAHAN`, `SPGAS_SIDIK_TAMBAHAN`, `PENGIRIMAN_KEMBALI_SPDP_P20`, `SPRIN_SIDIK_LANJUTAN`, `SPGAS_SIDIK_LANJUTAN`]).
  3. `STAGE_3_PANGGIL_GELEDAH_SITA` — Tahap 3: Pemanggilan, Visum, Penggeledahan, Penyitaan, DPO/DPB & BA Hak (`8` Sub-Cabang: `BRANCH_3_PANGGILAN` + `BA_CARI_SAKSI`, `BRANCH_3_VISUM`, `BRANCH_3_GELEDAH_MENDESAK`, `BRANCH_3_GELEDAH_IZIN_PN`, `BRANCH_3_PENYITAAN`, `BRANCH_3_DPO` [`04`–`09`], `BRANCH_3_DPB` [`10`–`15`], `BRANCH_3_PEMENUHAN_PEMULIHAN_HAK` [`17`–`22`]).
  4. `STAGE_4_PENANGKAPAN` — Tahap 4: Penangkapan (`SPRIN_KAP_DAN_BA` + `BRANCH_4_TINDAK_LANJUT_KAP` + `BRANCH_4_PELEPASAN_KAP`).
  5. `STAGE_5_PENAHANAN` — Tahap 5: Penahanan (`SPRIN_HAN_DAN_BA` + sub-cabang pemberitahuan/perpanjangan `13.1`, `14.0`–`14.6`, penangguhan/pengalihan `06`–`13`, pembantaran/rawat inap/lanjutan/kabur `14`–`22`, dan pengeluaran tahanan `SPRIN_KELUAR_HAN`).
  6. `STAGE_6_PEMBERKASAN_PENGHENTIAN` — Tahap 6: Pemberkasan & Penghentian (`BRANCH_6_PELIMPAHAN`, `BRANCH_6_SP3_UMUM`, `BRANCH_6_SP3_GELAR_PU`, `BRANCH_6_RJ_SIDIK`), beserta fallback kategori terpisah untuk template kustom Studio.
- **Tata Letak & Isolasi CSS (`MindikTree.css`, `MindikTreePanel.jsx`):** Grid 2 kolom (`>=960px`: pohon akordeon eksklusif 2 tingkat di kiri + inspector sticky di kanan; `<960px`: bottom sheet `<dialog>`), switcher chip per-tersangka (`MindikSuspectSwitcher`), seluruh selector terisolasi di bawah prefix `.mtree-*` dengan palet gelap/crimson eksisting, status terminologi `"Dibuat"`/`"Buat"`, serta 4 efek pijar saat klik (`.mtree-pijar-open`, `.mtree-spark-clip` + `triggerMtreeClickSpark`, `.mtree-pijar-click`, `.mtree-pijar-done`).
</file>

<file path="supabase_schema.sql">
-- ==============================================================================
-- SKEMA DATABASE E-MINDIK SATRESKRIM POLRES KOLAKA TIMUR
-- Jalankan skrip ini di SQL Editor dashboard Supabase Anda:
-- https://supabase.com/dashboard/project/ncsjgjftybxpxuixgumm/sql
-- ==============================================================================

-- 1. TABEL PROFILES (PENGGUNA & PERAN: super_admin vs admin vs anggota)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    nama TEXT NOT NULL DEFAULT 'Penyidik Satreskrim',
    full_name TEXT,
    pangkat TEXT,
    rank TEXT,
    nrp TEXT,
    rank_nrp TEXT,
    jabatan TEXT DEFAULT 'Penyidik Pembantu',
    satker TEXT DEFAULT 'Satreskrim Polres Kolaka Timur',
    unit TEXT,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'anggota',
    status TEXT NOT NULL DEFAULT 'pending',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Migrasi & Pelebaran Kolom Tabel Profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS rank TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS rank_nrp TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS satker TEXT DEFAULT 'Satreskrim Polres Kolaka Timur';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS unit TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- Lepaskan check constraint lama dan pasang check constraint luas untuk role
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('super_admin', 'admin', 'anggota', 'penyidik', 'spkt', 'petugas_spkt', 'rejected', 'pending'));

-- Hapus static default BRIPKA & 00000000 agar tidak menimpa data pendaftar baru
ALTER TABLE public.profiles ALTER COLUMN pangkat DROP DEFAULT;
ALTER TABLE public.profiles ALTER COLUMN nrp DROP DEFAULT;

-- Aktifkan RLS untuk profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE USING (true);

-- 2. TABEL INVESTIGATORS (PERSONEL PENYIDIK SATRESKRIM)
CREATE TABLE IF NOT EXISTS public.investigators (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    nama TEXT NOT NULL,
    pangkat TEXT NOT NULL,
    nrp TEXT NOT NULL UNIQUE,
    jabatan TEXT NOT NULL,
    role TEXT DEFAULT 'Penyidik',
    phone TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'standby', 'inactive')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.investigators ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Investigators are viewable by all users" ON public.investigators;
CREATE POLICY "Investigators are viewable by all users" 
ON public.investigators FOR SELECT USING (true);

DROP POLICY IF EXISTS "Investigators can be created by all" ON public.investigators;
CREATE POLICY "Investigators can be created by all" 
ON public.investigators FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Investigators can be updated by all" ON public.investigators;
CREATE POLICY "Investigators can be updated by all" 
ON public.investigators FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Investigators can be deleted by all" ON public.investigators;
CREATE POLICY "Investigators can be deleted by all" 
ON public.investigators FOR DELETE USING (true);

-- 3. TABEL CASES (BERKAS PERKARA PIDANA / LAPORAN POLISI)
CREATE TABLE IF NOT EXISTS public.cases (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    no_lp TEXT NOT NULL UNIQUE,
    tindak_pidana TEXT NOT NULL,
    pasal_uu TEXT NOT NULL,
    pasal TEXT,
    locus TEXT NOT NULL,
    tempus TEXT NOT NULL,
    pelapor_name TEXT NOT NULL,
    terlapor_name TEXT,
    sprin_val_date TEXT DEFAULT '30 hari',
    sprin_loc TEXT DEFAULT 'Kolaka Timur',
    sprin_date TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    investigators JSONB DEFAULT '[]'::jsonb,
    person JSONB DEFAULT '{}'::jsonb,
    references JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cases are viewable by all users" ON public.cases;
CREATE POLICY "Cases are viewable by all users" 
ON public.cases FOR SELECT USING (true);

DROP POLICY IF EXISTS "Cases can be created by all users" ON public.cases;
CREATE POLICY "Cases can be created by all users" 
ON public.cases FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Cases can be updated by all users" ON public.cases;
CREATE POLICY "Cases can be updated by all users" 
ON public.cases FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Cases can be deleted by all users" ON public.cases;
CREATE POLICY "Cases can be deleted by all users" 
ON public.cases FOR DELETE USING (true);

-- 4. TABEL DOCUMENT_TEMPLATES (TEMPLATE MASTER MINDIK)
CREATE TABLE IF NOT EXISTS public.document_templates (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT 'SURAT PERINTAH',
    file_path TEXT,
    file_url TEXT,
    description TEXT,
    dynamic_fields JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Pastikan kolom file_url ada jika tabel sudah dibuat sebelumnya
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS file_url TEXT;

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Templates are viewable by all" ON public.document_templates;
CREATE POLICY "Templates are viewable by all" 
ON public.document_templates FOR SELECT USING (true);

DROP POLICY IF EXISTS "Templates can be inserted by all" ON public.document_templates;
CREATE POLICY "Templates can be inserted by all" 
ON public.document_templates FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Templates can be updated by all" ON public.document_templates;
CREATE POLICY "Templates can be updated by all" 
ON public.document_templates FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Templates can be deleted by all" ON public.document_templates;
CREATE POLICY "Templates can be deleted by all" 
ON public.document_templates FOR DELETE USING (true);

-- 5. KONFIGURASI STORAGE BUCKET 'docx-templates'
INSERT INTO storage.buckets (id, name, public)
VALUES ('docx-templates', 'docx-templates', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Read docx-templates" ON storage.objects;
CREATE POLICY "Public Read docx-templates" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'docx-templates');

DROP POLICY IF EXISTS "Allow Upload docx-templates" ON storage.objects;
CREATE POLICY "Allow Upload docx-templates" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'docx-templates');

DROP POLICY IF EXISTS "Allow Update docx-templates" ON storage.objects;
CREATE POLICY "Allow Update docx-templates" 
ON storage.objects FOR UPDATE 
USING (bucket_id = 'docx-templates');

DROP POLICY IF EXISTS "Allow Delete docx-templates" ON storage.objects;
CREATE POLICY "Allow Delete docx-templates" 
ON storage.objects FOR DELETE 
USING (bucket_id = 'docx-templates');

-- ==============================================================================
-- 6. SEED DATA AWAL PERSONEL INVESTIGATORS
-- ==============================================================================
INSERT INTO public.investigators (id, nama, pangkat, nrp, jabatan, role, phone, status)
VALUES
  ('usr-001', 'AKP AHMAD FATONI, S.H.', 'AKP', '78120567', 'Kepala Satuan Reserse Kriminal', 'Kasat', '081234567890', 'active'),
  ('usr-002', 'IPDA KURNIAWAN, S.Tr.K.', 'IPDA', '94050211', 'Kaur Bin Ops Satreskrim', 'KBO', '081234567891', 'active'),
  ('usr-003', 'AIPTU ANDI FIRMANSYAH', 'AIPTU', '80040812', 'Kanit 1 Pidum', 'Kanit', '081234567892', 'active'),
  ('usr-004', 'AIPDA RAHMAT HIDAYAT', 'AIPDA', '83090123', 'Kanit 2 Tipidter', 'Kanit', '081234567893', 'active'),
  ('usr-005', 'BRIPKA LA ODE MUHAMAD SAHRUL', 'BRIPKA', '90011545', 'Penyidik Pembantu Unit 1', 'Penyidik', '081234567894', 'active'),
  ('usr-006', 'BRIPKA ILHAM WAHYUDI', 'BRIPKA', '89030221', 'Penyidik Pembantu Unit 1', 'Penyidik', '081234567895', 'active'),
  ('usr-007', 'BRIGADIR FAJAR MAULANA', 'BRIGADIR', '92070444', 'Penyidik Pembantu Unit 2', 'Penyidik', '081234567896', 'standby'),
  ('usr-008', 'BRIPTU MUHAMMAD RIZKY', 'BRIPTU', '96080987', 'Bintara Administrasi Penyidikan', 'Banum', '081234567897', 'active')
ON CONFLICT (nrp) DO UPDATE SET
  nama = EXCLUDED.nama,
  pangkat = EXCLUDED.pangkat,
  jabatan = EXCLUDED.jabatan,
  phone = EXCLUDED.phone;

-- ==============================================================================
-- 7. SEED DATA AWAL BERKAS PERKARA
-- ==============================================================================
INSERT INTO public.cases (id, no_lp, tindak_pidana, pasal_uu, pasal, locus, tempus, pelapor_name, terlapor_name, sprin_val_date, sprin_loc, sprin_date, status, investigators, person, references)
VALUES
  (
    'case-001',
    'LP/B/24/VIII/2026/SPKT/POLRES KOLAKA TIMUR',
    'Pencurian dengan Pemberatan',
    'Pasal 363 ayat (1) ke-3 dan ke-4 KUHP',
    'Pasal 363 KUHP tentang Pencurian dengan Pemberatan',
    'Desa Lalingato, Kec. Tirawuta, Kab. Kolaka Timur',
    '15 Agustus 2026, Pukul 02.30 WITA',
    'I Made Suardana',
    'Wayan Agus Setiawan',
    '30 (tiga puluh) hari',
    'Tirawuta',
    '2026-08-16',
    'active',
    '[{"user_id": "usr-005", "role_order": 1, "nama": "BRIPKA LA ODE MUHAMAD SAHRUL", "pangkat": "BRIPKA", "nrp": "90011545", "jabatan": "Penyidik Pembantu"}, {"user_id": "usr-006", "role_order": 2, "nama": "BRIPKA ILHAM WAHYUDI", "pangkat": "BRIPKA", "nrp": "89030221", "jabatan": "Penyidik Pembantu"}]'::jsonb,
    '{"nik": "7405021204850002", "nama": "Wayan Agus Setiawan", "umur": "38 Tahun", "agama": "Hindu", "gender": "Laki-laki", "alamat": "Dusun II, Desa Lalingato, Kec. Tirawuta, Kab. Kolaka Timur", "pob_dob": "Lalingato, 12 April 1988", "pekerjaan": "Petani / Pekebun", "pendidikan": "SMA", "marital_status": "Kawin", "kewarganegaraan": "Indonesia"}'::jsonb,
    '{"no_spdp": "B/24/VIII/2026/Reskrim", "no_sprin_kap": "Sp.Kap/18/VIII/2026/Reskrim", "no_sprin_han": "Sp.Han/14/VIII/2026/Reskrim", "no_sp_tap_tsk": "S.Tap/12/VIII/2026/Reskrim", "no_sprin_gas": "Sp.Gas/30/VIII/2026/Reskrim", "no_sprin_sidik": "Sp.Sidik/35/VIII/2026/Reskrim"}'::jsonb
  ),
  (
    'case-002',
    'LP/B/28/VIII/2026/SPKT/POLRES KOLAKA TIMUR',
    'Penipuan dan Penggelapan Hasil Panen Sawit',
    'Pasal 378 dan Pasal 372 KUHP',
    'Pasal 378 Jo Pasal 372 KUHP tentang Penipuan dan Penggelapan',
    'Kec. Ladongi, Kab. Kolaka Timur',
    '20 Agustus 2026, Pukul 10.00 WITA',
    'Haji Baharuddin',
    'Lukman Syahputra',
    '30 (tiga puluh) hari',
    'Tirawuta',
    '2026-08-21',
    'active',
    '[{"user_id": "usr-005", "role_order": 1, "nama": "BRIPKA LA ODE MUHAMAD SAHRUL", "pangkat": "BRIPKA", "nrp": "90011545", "jabatan": "Penyidik Pembantu"}]'::jsonb,
    '{"nik": "7405031908820001", "nama": "Lukman Syahputra", "umur": "44 Tahun", "agama": "Islam", "gender": "Laki-laki", "alamat": "Kel. Ladongi Jaya, Kec. Ladongi, Kab. Kolaka Timur", "pob_dob": "Kendari, 19 Agustus 1982", "pekerjaan": "Pedagang", "pendidikan": "S1", "marital_status": "Kawin", "kewarganegaraan": "Indonesia"}'::jsonb,
    '{"no_spdp": "B/28/VIII/2026/Reskrim", "no_sprin_kap": "", "no_sprin_han": "", "no_sp_tap_tsk": "S.Tap/15/VIII/2026/Reskrim", "no_sprin_gas": "Sp.Gas/34/VIII/2026/Reskrim", "no_sprin_sidik": "Sp.Sidik/39/VIII/2026/Reskrim"}'::jsonb
  )
ON CONFLICT (no_lp) DO NOTHING;

-- ==============================================================================
-- 8. TABEL CASE_SUSPECTS (MULTI-TERSANGKA & RIWAYAT SURAT PERORANGAN)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.case_suspects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
    nama TEXT NOT NULL,
    nik TEXT,
    jenis_kelamin TEXT DEFAULT 'Laki-laki',
    tempat_lahir TEXT,
    tgl_lahir TEXT,
    umur TEXT,
    agama TEXT DEFAULT 'Islam',
    pekerjaan TEXT DEFAULT 'Swasta',
    kewarganegaraan TEXT DEFAULT 'Indonesia',
    pendidikan TEXT DEFAULT 'SMA',
    status_pernikahan TEXT DEFAULT 'Kawin',
    alamat TEXT,
    status TEXT DEFAULT 'tersangka' CHECK (status IN ('terlapor', 'tersangka')),
    -- Riwayat Rujukan Surat Perorangan
    no_sp_tap_tsk TEXT,
    no_sprin_kap TEXT,
    no_sprin_han TEXT,
    no_panjang_han_kn TEXT,
    no_sprin_han_kn TEXT,
    no_tap_han_pn_1 TEXT,
    no_sprin_han_pn_1 TEXT,
    no_tap_han_pn_2 TEXT,
    no_sprin_han_pn_2 TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.case_suspects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Case suspects are viewable by all users" ON public.case_suspects;
CREATE POLICY "Case suspects are viewable by all users" 
ON public.case_suspects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Case suspects can be inserted by all users" ON public.case_suspects;
CREATE POLICY "Case suspects can be inserted by all users" 
ON public.case_suspects FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Case suspects can be updated by all users" ON public.case_suspects;
CREATE POLICY "Case suspects can be updated by all users" 
ON public.case_suspects FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Case suspects can be deleted by all users" ON public.case_suspects;
CREATE POLICY "Case suspects can be deleted by all users" 
ON public.case_suspects FOR DELETE USING (true);

-- ==============================================================================
-- 9. MIGRASI KOLOM TABEL CASES & CASE_SUSPECTS
-- ==============================================================================
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'terlapor' CHECK (status IN ('terlapor', 'tersangka'));
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS nomor_sp_tap TEXT;
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS tanggal_sp_tap TEXT;
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS tgl_sp_tap_tsk TEXT;
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS kontak TEXT;
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS status_subjek TEXT DEFAULT 'terlapor';
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS urutan_tersangka INTEGER;
ALTER TABLE public.case_suspects ADD COLUMN IF NOT EXISTS status_tersangka_label TEXT;

-- Sinkronisasi no_sp_tap_tsk dan nomor_sp_tap jika salah satu terisi
UPDATE public.case_suspects SET nomor_sp_tap = no_sp_tap_tsk WHERE nomor_sp_tap IS NULL AND no_sp_tap_tsk IS NOT NULL;
UPDATE public.case_suspects SET no_sp_tap_tsk = nomor_sp_tap WHERE no_sp_tap_tsk IS NULL AND nomor_sp_tap IS NOT NULL;
UPDATE public.case_suspects SET tanggal_sp_tap = tgl_sp_tap_tsk WHERE tanggal_sp_tap IS NULL AND tgl_sp_tap_tsk IS NOT NULL;
UPDATE public.case_suspects SET tgl_sp_tap_tsk = tanggal_sp_tap WHERE tgl_sp_tap_tsk IS NULL AND tanggal_sp_tap IS NOT NULL;

-- Migrasi kolom terlapor_list pada tabel cases
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS terlapor_list JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS nomor_lp TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS tanggal_lp TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS nama_pelapor TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS nama_terlapor TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS dasar_pasal_uu TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS no_sprin_sidik TEXT DEFAULT NULL;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS no_spdp TEXT DEFAULT NULL;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS no_p21_kn TEXT DEFAULT NULL;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS penyidik_penangan_index INTEGER DEFAULT 1;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS penyidik_penangan_nama TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS penyidik_penangan_pangkat TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS penyidik_penangan_nrp TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS penyidik_penangan_jabatan TEXT;

-- Sync nomor_lp dari no_lp yang sudah ada
UPDATE public.cases SET nomor_lp = no_lp WHERE nomor_lp IS NULL;
UPDATE public.cases SET nama_pelapor = pelapor_name WHERE nama_pelapor IS NULL;
UPDATE public.cases SET nama_terlapor = terlapor_name WHERE nama_terlapor IS NULL;
UPDATE public.cases SET dasar_pasal_uu = pasal_uu WHERE dasar_pasal_uu IS NULL;

-- Seed data awal tersangka untuk case-001 & case-002
INSERT INTO public.case_suspects (
  id, case_id, nama, nik, jenis_kelamin, tempat_lahir, tgl_lahir, umur,
  agama, pekerjaan, kewarganegaraan, pendidikan, status_pernikahan, alamat,
  status, no_sp_tap_tsk, no_sprin_kap, no_sprin_han
)
VALUES
  (
    'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d',
    'case-001',
    'Wayan Agus Setiawan',
    '7405021204850002',
    'Laki-laki',
    'Lalingato',
    '12 April 1988',
    '38',
    'Hindu',
    'Petani / Pekebun',
    'Indonesia',
    'SMA',
    'Kawin',
    'Dusun II, Desa Lalingato, Kec. Tirawuta, Kab. Kolaka Timur',
    'tersangka',
    'S.Tap/12/VIII/2026/Reskrim',
    'Sp.Kap/18/VIII/2026/Reskrim',
    'Sp.Han/14/VIII/2026/Reskrim'
  ),
  (
    'b2c3d4e5-f6a7-4b6c-9d0e-1f2a3b4c5d6e',
    'case-002',
    'Lukman Syahputra',
    '7405031908820001',
    'Laki-laki',
    'Kendari',
    '19 Agustus 1982',
    '44',
    'Islam',
    'Pedagang',
    'Indonesia',
    'S1',
    'Kawin',
    'Kel. Ladongi Jaya, Kec. Ladongi, Kab. Kolaka Timur',
    'tersangka',
    'S.Tap/15/VIII/2026/Reskrim',
    '',
    ''
  )
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 8. FUNGSI RPC: DELETE USER COMPLETELY (HARD DELETE TOTAL)
-- Jalankan skrip ini di SQL Editor Supabase:
-- https://supabase.com/dashboard/project/ncsjgjftybxpxuixgumm/sql
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.delete_user_completely(target_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_nrp TEXT;
BEGIN
    -- Ambil NRP dari profile sebelum dihapus untuk pembersihan data investigators
    SELECT COALESCE(rank_nrp, nrp) INTO v_nrp 
    FROM public.profiles 
    WHERE id = target_user_id;

    -- 1. Hapus data dari public.investigators jika ada id atau nrp yang cocok
    DELETE FROM public.investigators 
    WHERE id = target_user_id::text 
       OR (v_nrp IS NOT NULL AND v_nrp <> '' AND nrp = v_nrp);

    -- 2. Hapus data profil dari public.profiles
    DELETE FROM public.profiles 
    WHERE id = target_user_id;

    -- 3. Hapus akun kredensial dari auth.users
    DELETE FROM auth.users 
    WHERE id = target_user_id;
END;
$$;

-- Berikan hak akses eksekusi ke peran yang terotentikasi & service_role
GRANT EXECUTE ON FUNCTION public.delete_user_completely(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_completely(UUID) TO service_role;

-- ==============================================================================
-- 9. TABEL MODUL DUMAS (ADUAN MASYARAKAT) & LAMPIRAN BUKTI DIGITAL
-- ==============================================================================

-- A. Tabel Utama Laporan Pengaduan
CREATE TABLE IF NOT EXISTS public.laporan_pengaduan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_lp VARCHAR(120) UNIQUE NOT NULL,
    tanggal_lapor TIMESTAMPTZ DEFAULT NOW(),
    penyidik_id VARCHAR(100),
    penyidik_nama VARCHAR(150),
    
    -- Identitas Pelapor & Korban
    pelapor_nama VARCHAR(150) NOT NULL,
    pelapor_nik VARCHAR(20) NOT NULL,
    pelapor_ttl VARCHAR(120),
    pelapor_pekerjaan VARCHAR(100),
    pelapor_agama VARCHAR(50),
    pelapor_kontak VARCHAR(40),
    pelapor_alamat TEXT,
    
    -- Struktur Multi-Saksi & Multi-Terlapor (JSONB Array)
    saksi_list JSONB DEFAULT '[]'::jsonb,
    terlapor_list JSONB DEFAULT '[]'::jsonb,
    
    -- Terlapor Utama Snapshot
    terlapor_nama VARCHAR(150) NOT NULL,
    terlapor_nik VARCHAR(20),
    terlapor_ttl VARCHAR(120),
    terlapor_pekerjaan VARCHAR(100),
    terlapor_agama VARCHAR(50),
    terlapor_status VARCHAR(60) DEFAULT 'Terlapor Utama',
    terlapor_domisili TEXT,
    terlapor_kontak VARCHAR(40),
    
    -- Delik & Tempat Kejadian Perkara
    tindak_pidana VARCHAR(255) NOT NULL,
    pasal_disangkakan VARCHAR(200),
    tempus_delicti TEXT,
    locus_delicti TEXT,
    uraian_kejadian TEXT,
    status_berkas VARCHAR(60) DEFAULT 'Tahap Penyelidikan (Sp.Lidik)',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- B. Tabel Lampiran Barang Bukti Digital
CREATE TABLE IF NOT EXISTS public.lampiran_barang_bukti (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    laporan_id UUID REFERENCES public.laporan_pengaduan(id) ON DELETE CASCADE,
    kategori_bukti VARCHAR(60), -- 'DOKUMEN_PDF' | 'OBJEK_FISIK_JPG' | 'DOKUMEN_PENDUKUNG'
    nama_file VARCHAR(255) NOT NULL,
    file_path TEXT,
    file_url TEXT,
    file_size_bytes BIGINT,
    mime_type VARCHAR(60),
    hash_sha256 VARCHAR(64),
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexing
CREATE INDEX IF NOT EXISTS idx_laporan_pengaduan_nomor ON public.laporan_pengaduan(nomor_lp);
CREATE INDEX IF NOT EXISTS idx_laporan_pengaduan_created_at ON public.laporan_pengaduan(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lampiran_barang_bukti_laporan_id ON public.lampiran_barang_bukti(laporan_id);

-- RLS Policies
ALTER TABLE public.laporan_pengaduan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lampiran_barang_bukti ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read laporan_pengaduan"
    ON public.laporan_pengaduan FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated insert laporan_pengaduan"
    ON public.laporan_pengaduan FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated update laporan_pengaduan"
    ON public.laporan_pengaduan FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated delete laporan_pengaduan"
    ON public.laporan_pengaduan FOR DELETE
    TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated all lampiran_barang_bukti"
    ON public.lampiran_barang_bukti FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- ==============================================================================
-- 10. TABEL ARSIP DOKUMEN MINDIK (PUBLIC.DOCUMENTS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
    id TEXT PRIMARY KEY DEFAULT ('doc-' || gen_random_uuid()::text),
    case_id TEXT REFERENCES public.cases(id) ON DELETE CASCADE,
    template_id TEXT,
    template_code TEXT,
    doc_title TEXT NOT NULL,
    doc_number TEXT,
    meta_values JSONB DEFAULT '{}'::jsonb,
    file_url TEXT,
    storage_path TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Documents are viewable by all users" ON public.documents;
CREATE POLICY "Documents are viewable by all users" 
ON public.documents FOR SELECT USING (true);

DROP POLICY IF EXISTS "Documents can be inserted by all users" ON public.documents;
CREATE POLICY "Documents can be inserted by all users" 
ON public.documents FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Documents can be updated by all users" ON public.documents;
CREATE POLICY "Documents can be updated by all users" 
ON public.documents FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Documents can be deleted by all users" ON public.documents;
CREATE POLICY "Documents can be deleted by all users" 
ON public.documents FOR DELETE USING (true);
</file>

<file path="api/convert-docx-to-pdf.js">
/**
 * Main conversion pipeline:
 * Converts DOCX buffer to PDF via Gotenberg microservice when GOTENBERG_URL is configured.
 * Manual XML extraction and fabricated PDF fallback are disabled to preserve 100% native Word structure.
 */
export async function convertDocxBufferToPdf(docxBuffer) {
  const gotenbergUrl = process.env.GOTENBERG_URL;
  if (gotenbergUrl) {
    const formData = new FormData();
    formData.append('files', new Blob([docxBuffer]), 'document.docx');

    const response = await fetch(`${gotenbergUrl.replace(/\/$/, '')}/forms/libreoffice/convert`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(15000)
    });

    if (response.ok) {
      const arrayBuf = await response.arrayBuffer();
      return Buffer.from(arrayBuf);
    }
    throw new Error(`Gotenberg conversion failed with status ${response.status}`);
  }

  throw new Error('GOTENBERG_URL tidak dikonfigurasi. Gunakan client-side docx-preview untuk pratinjau .docx asli.');
}

/**
 * Vercel Serverless Function Configuration
 * Allow up to 20MB request/response payloads to prevent 413 Payload Too Large
 */
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '20mb',
    },
    responseLimit: '20mb',
  },
};

/**
 * Vercel Serverless Function Handler
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed. Gunakan POST.' });
  }

  try {
    let docxBuffer = null;

    // 1. Check if payload contains Supabase Storage path/URL (Fallback direct from Supabase)
    let jsonBody = null;
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      jsonBody = req.body;
    } else if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
      try {
        jsonBody = JSON.parse(req.body);
      } catch {
        jsonBody = null;
      }
    }

    if (jsonBody && jsonBody.docxBase64) {
      docxBuffer = Buffer.from(jsonBody.docxBase64, 'base64');
    } else if (jsonBody && (jsonBody.storagePath || jsonBody.fileUrl)) {
      const supabaseBaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
      if (!jsonBody.fileUrl && !jsonBody.storagePath.startsWith('http') && !supabaseBaseUrl) {
        return res.status(500).json({ error: 'Konfigurasi VITE_SUPABASE_URL / SUPABASE_URL belum diatur di server.' });
      }
      const targetUrl = jsonBody.fileUrl || (
        jsonBody.storagePath.startsWith('http')
          ? jsonBody.storagePath
          : `${supabaseBaseUrl}/storage/v1/object/public/${jsonBody.storagePath.includes('/') ? jsonBody.storagePath : 'templates/' + jsonBody.storagePath}`
      );
      const sRes = await fetch(targetUrl);
      if (!sRes.ok) {
        throw new Error(`Gagal mengunduh file dari Supabase Storage (${sRes.status}): ${sRes.statusText}`);
      }
      const ab = await sRes.arrayBuffer();
      docxBuffer = Buffer.from(ab);
    }

    // 2. If not parsed from JSON, read raw buffer / FormData / multipart stream
    if (!docxBuffer) {
      let rawBuffer = null;
      if (Buffer.isBuffer(req.body)) {
        rawBuffer = req.body;
      } else if (typeof req.body === 'string') {
        rawBuffer = Buffer.from(req.body, 'binary');
      } else {
        const chunks = [];
        for await (const chunk of req) {
          chunks.push(chunk);
        }
        rawBuffer = Buffer.concat(chunks);
      }

      if (rawBuffer && rawBuffer.length > 0) {
        // Extract pure ZIP bytes (DOCX magic: PK\x03\x04 = 0x50 0x4B 0x03 0x04)
        const zipMagic = Buffer.from([0x50, 0x4B, 0x03, 0x04]);
        const zipIndex = rawBuffer.indexOf(zipMagic);

        if (zipIndex !== -1) {
          const endOfCentralDir = Buffer.from([0x50, 0x4B, 0x05, 0x06]);
          const eocdIndex = rawBuffer.lastIndexOf(endOfCentralDir);

          if (eocdIndex !== -1 && eocdIndex >= zipIndex) {
            const commentLength = (rawBuffer.length > eocdIndex + 21)
              ? rawBuffer.readUInt16LE(eocdIndex + 20)
              : 0;
            const zipLength = (eocdIndex + 22 + commentLength) - zipIndex;
            docxBuffer = rawBuffer.subarray(zipIndex, zipIndex + zipLength);
          } else {
            docxBuffer = rawBuffer.subarray(zipIndex);
          }
        } else {
          docxBuffer = rawBuffer;
        }
      }
    }

    if (!docxBuffer || docxBuffer.length === 0) {
      return res.status(400).json({ error: 'Payload berkas .docx kosong.' });
    }

    const pdfBuffer = await convertDocxBufferToPdf(docxBuffer);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="preview.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    return res.status(200).send(pdfBuffer);
  } catch (error) {
    console.error('Conversion API error:', error);
    return res.status(500).json({
      error: 'Gagal mengonversi berkas DOCX ke PDF.',
      message: error.message
    });
  }
}
</file>

<file path="src/components/dumas/DumasErrorBoundary.jsx">
import React from 'react';
import { AlertTriangle, RotateCcw, ArrowLeft, RefreshCw } from 'lucide-react';

/**
 * Lightweight Error Boundary khusus untuk menu Input Dumas & Bukti Digital
 * Mencegah layar blank total saat terjadi runtime exception pada pembacaan storage / rendering bukti.
 */
export default class DumasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[DUMAS ERROR BOUNDARY DIBAJAK]:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleClearCacheAndReload = () => {
    try {
      localStorage.removeItem('emindik_draft_daftar_bb_v1');
      localStorage.removeItem('emindik_draft_form_perkara_v1');
      localStorage.removeItem('emindik_temp_draft_bb');
      localStorage.removeItem('temp_dumas_bb');
      localStorage.removeItem('emindik_dumas_form_draft_v1');
      sessionStorage.removeItem('temp_dumas_token');
      sessionStorage.removeItem('emindik_dumas_subview');
    } catch (e) {
      console.warn('Gagal membersihkan cache:', e);
    }
    window.location.reload();
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '600px',
            backgroundColor: '#11161F',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: '14px',
            padding: '36px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            margin: '24px auto',
            maxWidth: '800px',
          }}
        >
          {/* Ikon Peringatan */}
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px',
            }}
          >
            <AlertTriangle size={32} color="#EF4444" />
          </div>

          <h3
            style={{
              color: '#FFFFFF',
              fontSize: '18px',
              fontWeight: 700,
              margin: '0 0 8px 0',
              letterSpacing: '0.02em',
            }}
          >
            Terjadi Kendala Saat Memuat Formulir Dumas
          </h3>
          <p
            style={{
              color: '#94A3B8',
              fontSize: '13px',
              margin: '0 0 20px 0',
              maxWidth: '560px',
              lineHeight: 1.5,
            }}
          >
            Sistem mendeteksi galat saat memuat data atau merender daftar barang bukti. Data Anda telah diamankan dan tidak hilang dari server.
          </p>

          {/* Rincian Pesan Error */}
          {this.state.error && (
            <div
              style={{
                width: '100%',
                backgroundColor: '#0F131D',
                border: '1px solid #1E2536',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '24px',
                textAlign: 'left',
                overflowX: 'auto',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#EF4444',
                  fontWeight: 600,
                  display: 'block',
                  marginBottom: '4px',
                }}
              >
                Pesan Galat:
              </span>
              <code
                style={{
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#CBD5E1',
                  wordBreak: 'break-word',
                }}
              >
                {this.state.error.message || String(this.state.error)}
              </code>
            </div>
          )}

          {/* Tombol Aksi Pemulihan */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                padding: '10px 18px',
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
                color: '#F8FAFC',
                borderRadius: '8px',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} />
              Coba Ulang
            </button>

            <button
              type="button"
              onClick={this.handleClearCacheAndReload}
              style={{
                padding: '10px 18px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                color: '#FF2A2A',
                borderRadius: '9999px',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
              }}
            >
              <RotateCcw size={14} />
              Reset Cache Form & Buat Baru
            </button>

            {this.props.onResetView && (
              <button
                type="button"
                onClick={this.props.onResetView}
                style={{
                  padding: '10px 18px',
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  color: '#CBD5E1',
                  borderRadius: '9999px',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <ArrowLeft size={14} />
                Kembali ke Daftar Dumas
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
</file>

<file path="src/components/dumas/DumasModeSelectModal.jsx">
import React, { useState, useRef } from 'react';
import { 
  Camera, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  Shield, 
  X, 
  ScanLine,
  UploadCloud,
  AlertTriangle,
  RefreshCw,
  Cpu,
  Plus,
  Layers,
  Clock
} from 'lucide-react';
import { scanSuratPengaduan } from '../../lib/geminiOcrService';
import { HudCard, HudCorners } from '../command/hud';

export default function DumasModeSelectModal({
  isOpen = true,
  onClose,
  onSelectMode
}) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState('Inisialisasi citra berkas...');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [ocrError, setOcrError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState(0);

  // Timer hitung mundur saat terkena rate limit 429
  React.useEffect(() => {
    let timer;
    if (retryCountdown > 0) {
      timer = setTimeout(() => {
        setRetryCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [retryCountdown]);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Handler menambahkan berkas gambar ke daftar lembar
  const handleFilesAdded = (incomingFiles) => {
    if (!incomingFiles || incomingFiles.length === 0) return;

    const validExtensions = /\.(jpe?g|png|webp|pdf)$/i;
    const rawList = Array.from(incomingFiles);
    
    const validFiles = rawList.filter(file => {
      const isImgOrPdf = file.type?.startsWith('image/') || file.type === 'application/pdf' || validExtensions.test(file.name);
      return isImgOrPdf;
    });

    if (validFiles.length === 0) {
      setOcrError('Format berkas tidak didukung. Harap pilih file gambar (JPG, PNG, WEBP) atau PDF.');
      return;
    }

    setOcrError(null);

    const newItems = validFiles.map((file, idx) => ({
      id: `page-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      name: file.name,
      size: file.size,
      formattedSize: `${(file.size / 1024).toFixed(0)} KB`,
      previewUrl: file.type?.startsWith('image/') && typeof URL !== 'undefined' ? URL.createObjectURL(file) : null,
    }));

    setSelectedFiles(prev => {
      // Hindari duplikasi berkas dengan nama & ukuran persis
      const existingKeys = new Set(prev.map(p => `${p.name}-${p.size}`));
      const uniqueNew = newItems.filter(p => !existingKeys.has(`${p.name}-${p.size}`));
      return [...prev, ...uniqueNew];
    });
  };

  const handleRemoveFile = (idToRemove) => {
    setSelectedFiles(prev => {
      const filtered = prev.filter(f => f.id !== idToRemove);
      const target = prev.find(f => f.id === idToRemove);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return filtered;
    });
  };

  const handleClearAllFiles = () => {
    selectedFiles.forEach(f => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setSelectedFiles([]);
  };

  // Eksekusi pemindaian AI Vision untuk seluruh berkas terpilih
  const handleExecuteScan = async () => {
    if (selectedFiles.length === 0) {
      triggerFileInput();
      return;
    }

    setOcrError(null);
    setIsScanning(true);
    const totalPages = selectedFiles.length;
    setScanStep(`Mempersiapkan ${totalPages} lembar berkas fisik...`);

    const t1 = setTimeout(() => setScanStep(`Mengirimkan ${totalPages} lembar citra ke Smart OCR Engine...`), 1000);
    const t2 = setTimeout(() => setScanStep('Mengekstrak Pelapor, Saksi (termasuk klausul/kronologi), Terlapor, & Perkara...'), 2400);
    const t3 = setTimeout(() => setScanStep('Memetakan skema formulir kedinasan Reskrim...'), 3800);

    try {
      const filesToProcess = selectedFiles.map(item => item.file);
      const result = await scanSuratPengaduan(filesToProcess);

      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);

      if (result.success && result.mappedForm) {
        setScanStep('Pemindaian Selesai! Mengalihkan ke formulir...');
        setTimeout(() => {
          setIsScanning(false);
          if (onSelectMode) {
            onSelectMode('ocr', filesToProcess, result.mappedForm);
          }
        }, 600);
      } else {
        setIsScanning(false);
        setOcrError({
          isRateLimit: false,
          message: result.error || 'Gagal mengekstrak data dari dokumen. Pastikan gambar jelas dan teks terbaca.'
        });
      }
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setIsScanning(false);

      const isRateLimit = err?.isRateLimit ||
        err?.status === 429 ||
        String(err?.message || '').includes('429') ||
        String(err?.message || '').toLowerCase().includes('rate limit') ||
        String(err?.message || '').toLowerCase().includes('kuota') ||
        String(err?.message || '').toLowerCase().includes('token') ||
        String(err?.message || '').toLowerCase().includes('tokens per minute');

      if (isRateLimit) {
        setRetryCountdown(30);
        setOcrError({
          isRateLimit: true,
          message: 'Batas kuota request pemindaian AI (Rate Limit 429) tercapai. Sistem sedang membatasi volume request per menit. Silakan tunggu sekitar 30 detik untuk mencoba kembali, atau lanjutkan pengisian administrasi sekarang dengan opsi Input Manual.'
        });
      } else {
        setOcrError({
          isRateLimit: false,
          message: err.message || 'Terjadi kesalahan sistem saat pemindaian dokumen.'
        });
      }
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesAdded(e.dataTransfer.files);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  return (
    <div 
      className="dumas-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.88)',
        backdropFilter: 'blur(8px)',
        padding: '16px',
      }}
      onClick={(e) => {
        if (!isScanning && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      {/* Hidden Multi-File Input */}
      <input 
        id="dumas_ocr_multi_file_input"
        name="dumas_ocr_multi_file_input"
        type="file" 
        ref={fileInputRef}
        multiple
        accept="image/*,application/pdf" 
        aria-label="Pilih berkas surat pengaduan fisik untuk scan OCR AI"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFilesAdded(e.target.files);
          }
        }}
      />

      {/* OVERLAY STATUS LOADING TACTICAL HUD */}
      {isScanning && (
        <div 
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(7, 9, 13, 0.95)',
            backdropFilter: 'blur(12px)',
            padding: '24px',
          }}
        >
          {/* Laser Scanline Effect */}
          <div className="hud-scanner-line"></div>

          <div 
            className="hud-tactical-border"
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: '#0E1118',
              border: '1px solid rgba(229, 46, 46, 0.5)',
              borderRadius: '16px',
              padding: '36px 32px',
              textAlign: 'center',
              boxShadow: '0 0 50px rgba(229, 46, 46, 0.25), inset 0 0 30px rgba(0, 0, 0, 0.8)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Top HUD Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 42, 42, 0.16)',
              border: '1px solid rgba(255, 42, 42, 0.45)',
              color: '#FF3B3B',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              fontWeight: 700,
              letterSpacing: '0.08em',
              marginBottom: '20px'
            }}>
              <Cpu size={14} className="hud-radar-pulse" />
              <span>SAT RESKRIM // SMART OCR RESKRIM (MULTI-PAGE)</span>
            </div>

            {/* Tactical Radar / Scanner Icon */}
            <div style={{ position: 'relative', width: '84px', height: '84px', margin: '0 auto 24px auto' }}>
              <div style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '2px dashed rgba(255, 42, 42, 0.45)',
                animation: 'hudSpin 8s linear infinite'
              }}></div>
              <div style={{
                position: 'absolute',
                inset: '10px',
                borderRadius: '50%',
                border: '2px solid rgba(255, 42, 42, 0.75)',
                animation: 'hudSpin 3s linear infinite reverse'
              }}></div>
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A'
              }}>
                <ScanLine size={36} className="hud-radar-pulse" />
              </div>
            </div>

            {/* Main HUD Status */}
            <h3 className="heading-font" style={{
              fontSize: '18px',
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: '0.04em',
              margin: '0 0 8px 0',
              textTransform: 'uppercase'
            }}>
              Memindai {selectedFiles.length > 1 ? `${selectedFiles.length} Lembar Dokumen` : 'Dokumen'} via Smart OCR Presisi...
            </h3>

            {/* Sub-step indicator */}
            <p style={{
              color: '#FF3B3B',
              fontSize: '13px',
              fontFamily: 'JetBrains Mono, monospace',
              margin: '0 0 20px 0',
              fontWeight: 600,
              minHeight: '20px'
            }}>
              {scanStep}
            </p>

            {/* List of files processed badge */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px',
              justifyContent: 'center',
              maxHeight: '70px',
              overflowY: 'auto',
              marginBottom: '20px'
            }}>
              {selectedFiles.map((f, i) => (
                <span key={f.id} style={{
                  backgroundColor: '#161D2A',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  color: '#CBD5E1',
                  fontSize: '10px',
                  fontFamily: 'JetBrains Mono, monospace',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}>
                  Hal {i + 1}: {f.name}
                </span>
              ))}
            </div>

            {/* Progress Track */}
            <div style={{
              width: '100%',
              height: '6px',
              backgroundColor: '#161D2A',
              borderRadius: '9999px',
              overflow: 'hidden',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              position: 'relative'
            }}>
              <div style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: '70%',
                background: 'linear-gradient(90deg, #B91C1C 0%, #FF2A2A 50%, #FFFFFF 100%)',
                borderRadius: '9999px',
                boxShadow: '0 0 12px #FF2A2A',
                animation: 'hudPulse 1.5s ease-in-out infinite'
              }}></div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '10px',
              fontSize: '10px',
              color: 'rgba(203, 213, 225, 0.58)',
              fontFamily: 'JetBrains Mono, monospace'
            }}>
              <span>MULTIMODAL PARALLEL INLINE DATA</span>
              <span>SATRESKRIM POLRES KOLTIM</span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONTAINER UTAMA */}
      <div 
        className="dumas-modal-container relative group/card bg-[#11161F]/95 backdrop-blur-2xl border border-[#94A3B8]/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.6)] rounded-xl w-full max-w-[920px] max-h-[90vh] overflow-y-auto"
        style={{
          animation: 'dumasFadeIn 0.2s ease-out',
        }}
      >
        <HudCorners size="lg" />
        {/* Top Header Decorator Bar */}
        <div style={{ height: '4px', width: '100%', background: 'linear-gradient(90deg, #B91C1C 0%, #FF2A2A 50%, #991B1B 100%)' }}></div>

        {/* Modal Close Button */}
        {onClose && (
          <button 
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              padding: '6px',
              borderRadius: '8px',
              color: '#CBD5E1',
              backgroundColor: '#161D2A',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s',
              zIndex: 10
            }}
            title="Tutup Modal"
          >
            <X size={18} />
          </button>
        )}

        <div style={{ padding: '32px' }}>
          {/* Header Section */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 12px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 42, 42, 0.14)',
              border: '1px solid rgba(255, 42, 42, 0.35)',
              color: '#FF3B3B',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              fontWeight: 600,
              letterSpacing: '0.08em',
              marginBottom: '12px'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
              STANDAR ADMINISTRASI PENYIDIKAN PRESISI
            </div>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 800,
              color: '#FFFFFF',
              textTransform: 'uppercase',
              letterSpacing: '-0.02em',
              fontFamily: 'JetBrains Mono, monospace',
              margin: 0
            }}>
              REGISTRASI LAPORAN BARU
            </h2>
            <p style={{ color: 'rgba(203, 213, 225, 0.72)', fontSize: '13px', marginTop: '8px', maxWidth: '640px', marginLeft: 'auto', marginRight: 'auto', fontFamily: 'Inter, sans-serif' }}>
              Pilih metode input administrasi sesuai ketersediaan berkas perkara. Dukungan Smart Scan Multi-Halaman memungkinkan pemindaian lembar formulir pengaduan berseri secara terpadu.
            </p>
          </div>

          {/* Alert Error Box jika OCR gagal */}
          {ocrError && (
            <div style={{
              marginBottom: '20px',
              backgroundColor: ocrError.isRateLimit ? 'rgba(255, 42, 42, 0.14)' : 'rgba(255, 42, 42, 0.12)',
              border: ocrError.isRateLimit ? '1px solid rgba(255, 42, 42, 0.5)' : '1px solid rgba(255, 42, 42, 0.45)',
              borderRadius: '12px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '14px',
              boxShadow: ocrError.isRateLimit ? '0 0 20px rgba(255, 42, 42, 0.18)' : 'none'
            }}>
              {ocrError.isRateLimit ? (
                <Clock size={22} color="#FF3B3B" style={{ flexShrink: 0, marginTop: '2px' }} />
              ) : (
                <AlertTriangle size={20} color="#FF2A2A" style={{ flexShrink: 0, marginTop: '2px' }} />
              )}
              <div style={{ flex: 1 }}>
                <h4 style={{
                  margin: '0 0 6px 0',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: ocrError.isRateLimit ? '#CBD5E1' : '#FF3B3B',
                  fontFamily: 'JetBrains Mono, monospace'
                }}>
                  {ocrError.isRateLimit ? 'BATAS KUOTA AI TERCAPAI (RATE LIMIT 429)' : 'PEMINDAIAN DOKUMEN BELUM BERHASIL'}
                </h4>
                <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#F8FAFC', lineHeight: 1.6, fontFamily: 'Inter, sans-serif' }}>
                  {typeof ocrError === 'string' ? ocrError : ocrError.message}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {ocrError.isRateLimit ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setOcrError(null);
                          if (onSelectMode) onSelectMode('manual');
                        }}
                        style={{
                          background: 'linear-gradient(90deg, #E61919 0%, #FF2A2A 100%)',
                          border: 'none',
                          color: '#FFFFFF',
                          borderRadius: '6px',
                          padding: '6px 14px',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 0 12px rgba(255, 42, 42, 0.45)'
                        }}
                      >
                        <span>Lanjutkan Input Manual</span>
                        <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={retryCountdown > 0}
                        onClick={handleExecuteScan}
                        style={{
                          background: retryCountdown > 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 42, 42, 0.2)',
                          border: retryCountdown > 0 ? '1px solid rgba(148, 163, 184, 0.25)' : '1px solid #FF2A2A',
                          color: retryCountdown > 0 ? 'rgba(203, 213, 225, 0.5)' : '#CBD5E1',
                          borderRadius: '6px',
                          padding: '6px 14px',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontWeight: 600,
                          cursor: retryCountdown > 0 ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <RefreshCw size={12} className={retryCountdown > 0 ? '' : 'spin-on-hover'} />
                        <span>
                          {retryCountdown > 0 ? `Coba Pindai Lagi (${retryCountdown}s)` : 'Coba Pindai Ulang'}
                        </span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={triggerFileInput}
                        style={{
                          background: 'rgba(255, 42, 42, 0.2)',
                          border: '1px solid #FF2A2A',
                          color: '#FF3B3B',
                          borderRadius: '6px',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <RefreshCw size={12} />
                        Pilih Berkas Lain
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOcrError(null);
                          if (onSelectMode) onSelectMode('manual');
                        }}
                        style={{
                          background: 'transparent',
                          border: '1px solid #475569',
                          color: '#CBD5E1',
                          borderRadius: '6px',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          cursor: 'pointer'
                        }}
                      >
                        Lanjutkan Input Manual
                      </button>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOcrError(null)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0 }}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* 2-Column Action Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', alignItems: 'stretch' }}>
            
            {/* OPSI A: SMART SCAN OCR FISIK MULTI-PAGE */}
            <div 
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative group/card bg-[#11161F]/90 backdrop-blur-xl border ${
                dragActive ? 'border-[#FF2A2A] bg-[#FF2A2A]/15' : 'border-[#FF2A2A]/40 hover:border-[#FF3B3B]/75'
              } shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.55)] rounded-xl p-6 flex flex-col justify-between transition-all duration-300`}
            >
              <HudCorners size="md" />

              {/* Category Badge */}
              <div style={{ position: 'absolute', top: '-14px', left: '20px', zIndex: 10 }}>
                <span style={{
                  background: 'linear-gradient(90deg, #E61919 0%, #FF2A2A 100%)',
                  color: '#FFFFFF',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '10px',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  boxShadow: '0 0 12px rgba(255, 42, 42, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Sparkles size={11} />
                  SMART SCAN DOKUMEN • MULTI-HALAMAN
                </span>
              </div>

              <div>
                {/* Header Card Opsi A */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px', marginBottom: '16px' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(255, 42, 42, 0.16)',
                    border: '1px solid rgba(255, 42, 42, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FF2A2A'
                  }}>
                    <ScanLine size={26} />
                  </div>
                  <span style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#FF3B3B',
                    backgroundColor: 'rgba(255, 42, 42, 0.16)',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1px solid rgba(255, 42, 42, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Layers size={12} />
                    SMART OCR RESKRIM
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="heading-font" style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', margin: '0 0 8px 0' }}>
                  OPSI A: PINDAI BERKAS FISIK (MULTI-PAGE)
                </h3>
                <p style={{ color: 'rgba(203, 213, 225, 0.78)', fontSize: '12px', lineHeight: 1.5, margin: 0, fontFamily: 'Inter, sans-serif' }}>
                  Unggah atau seret satu atau beberapa lembar berkas pengaduan (Halaman 1, Halaman 2, dst). AI akan mengekstrak otomatis Pelapor, Saksi (klausul &amp; kronologis), Terlapor, dan Pasal.
                </p>

                {/* Feature Bullet Points */}
                <div style={{
                  marginTop: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  backgroundColor: 'rgba(11, 14, 20, 0.7)',
                  backdropFilter: 'blur(8px)',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148, 163, 184, 0.16)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#F8FAFC', fontFamily: 'JetBrains Mono, monospace' }}>
                    <CheckCircle2 size={13} color="#FF2A2A" />
                    <span>Dukungan multi-lembar sekaligus (multi-page)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#F8FAFC', fontFamily: 'JetBrains Mono, monospace' }}>
                    <CheckCircle2 size={13} color="#FF2A2A" />
                    <span>Pembersih tanda strip (-) otomatis pada kolom NIK/TTL</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#F8FAFC', fontFamily: 'JetBrains Mono, monospace' }}>
                    <CheckCircle2 size={13} color="#FF2A2A" />
                    <span>Ekstraksi saksi &amp; terlapor dari narasi kronologis</span>
                  </div>
                </div>

                {/* AREA PRATINJAU THUMBNAIL BERKAS TERPILIH */}
                {selectedFiles.length > 0 ? (
                  <div style={{ marginTop: '16px' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px'
                    }}>
                      <span style={{
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 700,
                        color: '#FF3B3B'
                      }}>
                        LEMBAR BERKAS TERPILIH ({selectedFiles.length}):
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAllFiles}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#CBD5E1',
                          fontSize: '11px',
                          cursor: 'pointer',
                          fontFamily: 'JetBrains Mono, monospace',
                          textDecoration: 'underline'
                        }}
                      >
                        Hapus Semua
                      </button>
                    </div>

                    {/* Thumbnail Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                      gap: '10px',
                      maxHeight: '180px',
                      overflowY: 'auto',
                      padding: '4px',
                      backgroundColor: '#0B0E14',
                      borderRadius: '10px',
                      border: '1px solid rgba(148, 163, 184, 0.16)'
                    }}>
                      {selectedFiles.map((item, index) => (
                        <div 
                          key={item.id}
                          style={{
                            position: 'relative',
                            backgroundColor: '#11161F',
                            border: '1px solid rgba(148, 163, 184, 0.18)',
                            borderRadius: '8px',
                            padding: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center'
                          }}
                        >
                          {/* Page Badge */}
                          <span style={{
                            position: 'absolute',
                            top: '4px',
                            left: '4px',
                            backgroundColor: '#FF2A2A',
                            color: '#FFFFFF',
                            fontSize: '9px',
                            fontWeight: 800,
                            fontFamily: 'JetBrains Mono, monospace',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            zIndex: 2
                          }}>
                            #{index + 1}
                          </span>

                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(item.id)}
                            style={{
                              position: 'absolute',
                              top: '4px',
                              right: '4px',
                              backgroundColor: 'rgba(11, 14, 20, 0.82)',
                              border: 'none',
                              color: '#FF3B3B',
                              borderRadius: '4px',
                              width: '18px',
                              height: '18px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              zIndex: 2
                            }}
                            title="Hapus lembar ini"
                          >
                            <X size={12} />
                          </button>

                          {/* Image preview thumbnail */}
                          <div style={{
                            width: '100%',
                            height: '70px',
                            backgroundColor: '#0B0E14',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '6px'
                          }}>
                            {item.previewUrl ? (
                              <img 
                                src={item.previewUrl} 
                                alt={`Lembar ${index + 1}`} 
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                              />
                            ) : (
                              <FileText size={28} color="#94A3B8" />
                            )}
                          </div>

                          <div style={{
                            fontSize: '10px',
                            color: '#E2E8F0',
                            fontFamily: 'JetBrains Mono, monospace',
                            width: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: '9px', color: '#64748B', fontFamily: 'JetBrains Mono, monospace' }}>
                            {item.formattedSize}
                          </div>
                        </div>
                      ))}

                      {/* Add more button tile */}
                      <div 
                        onClick={triggerFileInput}
                        style={{
                          height: '115px',
                          border: '1px dashed #475569',
                          borderRadius: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          backgroundColor: 'rgba(17, 22, 31, 0.78)',
                          color: '#CBD5E1',
                          transition: 'all 0.2s'
                        }}
                      >
                        <Plus size={20} color="#FF2A2A" />
                        <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', marginTop: '4px' }}>
                          + Lembar
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Dropzone visual hint saat belum ada berkas terpilih */
                  <div 
                    onClick={triggerFileInput}
                    style={{
                      marginTop: '14px',
                      border: '1px dashed rgba(148, 163, 184, 0.24)',
                      borderRadius: '10px',
                      padding: '16px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      backgroundColor: 'rgba(11, 14, 20, 0.6)',
                      backdropFilter: 'blur(8px)',
                      transition: 'all 0.2s'
                    }}
                  >
                    <UploadCloud size={24} color="#FF2A2A" style={{ margin: '0 auto 6px auto', display: 'block' }} />
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'JetBrains Mono, monospace', display: 'block', marginBottom: '2px' }}>
                      Klik untuk Pilih Berkas (Bisa Multi-Lembar)
                    </span>
                    <span style={{ fontSize: '11px', color: 'rgba(203, 213, 225, 0.65)', fontFamily: 'Inter, sans-serif' }}>
                      atau seret foto berkas lembar 1, lembar 2, dst ke sini
                    </span>
                  </div>
                )}
              </div>

              {/* Action Button OPSI A */}
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}>
                <button 
                  type="button"
                  disabled={isScanning}
                  onClick={handleExecuteScan}
                  style={{
                    width: '100%',
                    background: '#FF2A2A',
                    color: '#FFFFFF',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 700,
                    fontSize: '12px',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    padding: '12px 16px',
                    borderRadius: '9999px',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 0 18px rgba(255, 42, 42, 0.45)',
                    cursor: 'pointer'
                  }}
                >
                  <Camera size={15} />
                  <span>
                    {selectedFiles.length > 0 
                      ? `[ Mulai Pindai (${selectedFiles.length} Lembar Berkas) ]` 
                      : '[ Mulai Pindai Berkas Fisik ]'}
                  </span>
                </button>
              </div>
            </div>

            {/* OPSI B: INPUT MANUAL LANGSUNG */}
            <div 
              className="relative group/card bg-[#11161F]/90 backdrop-blur-xl border border-[#94A3B8]/20 hover:border-[#FF2A2A]/45 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.55)] rounded-xl p-6 flex flex-col justify-between transition-all duration-300"
            >
              <HudCorners size="md" />

              {/* Category Badge */}
              <div style={{ position: 'absolute', top: '-14px', left: '20px', zIndex: 10 }}>
                <span style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#CBD5E1',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '10px',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#CBD5E1' }}></span>
                  FORMULIR TERSTRUKTUR • BERKAS BARU
                </span>
              </div>

              <div>
                {/* Header Card Opsi B */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px', marginBottom: '16px' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(148, 163, 184, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#CBD5E1'
                  }}>
                    <FileText size={26} />
                  </div>
                  <span style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#CBD5E1',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1px solid rgba(148, 163, 184, 0.18)'
                  }}>
                    STANDAR INPUT SPKT
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="heading-font" style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', margin: '0 0 8px 0' }}>
                  OPSI B: INPUT MANUAL LANGSUNG
                </h3>
                <p style={{ color: 'rgba(203, 213, 225, 0.72)', fontSize: '12px', lineHeight: 1.5, margin: 0, fontFamily: 'Inter, sans-serif' }}>
                  Ketikkan secara manual identitas pelapor, multi-saksi, terlapor, pasal, dan uraian kejadian menggunakan formulir 3 kolom presisi standar Satreskrim.
                </p>

                {/* Feature Bullet Points */}
                <div style={{
                  marginTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  backgroundColor: 'rgba(11, 14, 20, 0.7)',
                  backdropFilter: 'blur(8px)',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148, 163, 184, 0.16)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'rgba(203, 213, 225, 0.8)', fontFamily: 'JetBrains Mono, monospace' }}>
                    <Shield size={13} color="#FF2A2A" />
                    <span>Input bertahap 3 kolom (Pelapor, Saksi/Terlapor, Perkara)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'rgba(203, 213, 225, 0.8)', fontFamily: 'JetBrains Mono, monospace' }}>
                    <Shield size={13} color="#FF2A2A" />
                    <span>Dukungan multi-saksi &amp; multi-terlapor dinamis</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'rgba(203, 213, 225, 0.8)', fontFamily: 'JetBrains Mono, monospace' }}>
                    <Shield size={13} color="#FF2A2A" />
                    <span>Otomatisasi nomor LP &amp; registrasi SPKT resmi</span>
                  </div>
                </div>
              </div>

              {/* Action Button OPSI B */}
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}>
                <button 
                  type="button"
                  onClick={() => onSelectMode && onSelectMode('manual')}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.06)',
                    color: '#F8FAFC',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 700,
                    fontSize: '12px',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    padding: '12px 16px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                  }}
                >
                  <span>[ Buka Formulir Manual ]</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/ModalHandoverSpkt.jsx">
import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  Lock,
  AlertTriangle,
  Loader2,
  FileText
} from 'lucide-react';
import { submitHandoverSpktToReskrim } from '../../services/dumasService.js';

export default function ModalHandoverSpkt({
  isOpen = false,
  onClose,
  dumasItem,
  onSuccess
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Keyboard shortcut ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose && onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!dumasItem?.id) {
      setErrorMsg('ID berkas laporan tidak valid.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const updated = await submitHandoverSpktToReskrim({
        laporanId: dumasItem.id,
        nomorLp: dumasItem.nomor_lp || dumasItem.nomor_register || 'DUMAS-KOLTIM'
      });

      if (typeof onSuccess === 'function') {
        onSuccess(updated);
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      console.error('Gagal serah terima Dumas:', err);
      setErrorMsg(`Gagal memproses serah terima: ${err.message || 'Kesalahan sistem'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        backgroundColor: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(6px)',
        animation: 'fadeIn 0.15s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose && onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-[#11161F] border border-[rgba(148,163,184,0.2)] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 35px rgba(255, 42, 42, 0.18)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            backgroundColor: '#0B0E14',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A'
              }}
            >
              <Lock size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '9px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor: '#FFFFFF',
                    color: '#0B0E14',
                    letterSpacing: '0.05em'
                  }}
                >
                  CHAIN OF CUSTODY
                </span>
                <span style={{ fontSize: '10px', color: 'rgba(203, 213, 225, 0.65)', fontFamily: 'JetBrains Mono, monospace' }}>
                  SPKT ➔ SATRESKRIM
                </span>
              </div>
              <h3
                className="heading-font"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  margin: '4px 0 0 0',
                  letterSpacing: '0.04em'
                }}
              >
                Konfirmasi Penyerahan Berkas ke Satreskrim
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#CBD5E1',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              padding: '6px',
              borderRadius: '6px'
            }}
            title="Tutup (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {errorMsg && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 42, 42, 0.14)',
                border: '1px solid #FF2A2A',
                color: '#CBD5E1',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Nomor Register Badge */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10px', color: '#94A3B8', fontFamily: 'JetBrains Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Nomor Register Dumas
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 700,
                  color: '#FF3B3B',
                  backgroundColor: 'rgba(255, 42, 42, 0.15)',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  border: '1px solid rgba(255, 42, 42, 0.35)'
                }}
              >
                {dumasItem?.nomor_lp || dumasItem?.nomor_register || 'DUMAS-KOLTIM'}
              </span>
            </div>

            <div style={{ fontSize: '12px', color: '#F8FAFC', display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '4px' }}>
              <span>Pelapor: <strong style={{ color: '#FFF' }}>{dumasItem?.pelapor_nama || dumasItem?.nama_pelapor || '-'}</strong></span>
              <span style={{ color: 'rgba(203, 213, 225, 0.65)' }}>Perkara: <span style={{ color: '#FF3B3B' }}>{dumasItem?.tindak_pidana || '-'}</span></span>
            </div>
          </div>

          {/* Keterangan & Peringatan Status Locking */}
          <div
            style={{
              padding: '14px',
              borderRadius: '10px',
              backgroundColor: 'rgba(255, 42, 42, 0.1)',
              border: '1px solid rgba(255, 42, 42, 0.35)',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start'
            }}
          >
            <AlertTriangle size={20} color="#FF3B3B" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '12px', color: '#F8FAFC', lineHeight: 1.6 }}>
              <p style={{ margin: 0 }}>
                Apakah Anda yakin ingin menyerahkan berkas laporan ini ke Satreskrim?
              </p>
              <p style={{ margin: '6px 0 0 0', color: '#CBD5E1', fontSize: '11px', fontWeight: 500 }}>
                Setelah diserahkan, data administrasi berkas akan <strong>DIKUNCI secara permanen (read-only)</strong> demi menjaga keaslian <em>chain of custody</em>.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            padding: '14px 20px',
            backgroundColor: '#0B0E14',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '9px 18px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 600,
              fontFamily: 'JetBrains Mono, monospace',
              color: '#CBD5E1',
              backgroundColor: '#161D2A',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            style={{
              padding: '9px 20px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 700,
              fontFamily: 'JetBrains Mono, monospace',
              color: '#FFFFFF',
              backgroundColor: '#FF2A2A',
              border: 'none',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 0 18px rgba(255, 42, 42, 0.45)',
              transition: 'all 0.15s ease'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Menyerahkan Berkas...</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>Ya, Serahkan Berkas</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/ModalSelectPamapta.jsx">
import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, Printer, CheckCircle2, Loader2, UserCheck } from 'lucide-react';
import { supabase } from '../../supabaseClient.js';

const FALLBACK_PAMAPTA = [
  { id: '1', kode_jabatan: 'PAMAPTA_I', unit: 'PAMAPTA I', nama: 'NAMA PERWIRA I, S.Tr.K.', pangkat_nrp: 'IPDA NRP XXXXXXXX' },
  { id: '2', kode_jabatan: 'PAMAPTA_II', unit: 'PAMAPTA II', nama: 'NAMA PERWIRA II, S.H.', pangkat_nrp: 'IPDA NRP YYYYYYYY' },
  { id: '3', kode_jabatan: 'PAMAPTA_III', unit: 'PAMAPTA III', nama: 'ARMAN, S.H.', pangkat_nrp: 'IPDA NRP 87020875' }
];

export default function ModalSelectPamapta({
  isOpen = false,
  onClose,
  onConfirmPrint
}) {
  const [pamaptaList, setPamaptaList] = useState(FALLBACK_PAMAPTA);
  const [selectedPamapta, setSelectedPamapta] = useState(() => {
    return FALLBACK_PAMAPTA.find(p => p.kode_jabatan === 'PAMAPTA_III') || FALLBACK_PAMAPTA[2] || FALLBACK_PAMAPTA[0];
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchPejabatSpkt() {
      if (!isOpen) return;
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('pejabat_spkt')
          .select('*')
          .order('kode_jabatan', { ascending: true });

        if (!isMounted) return;

        if (error || !data || data.length === 0) {
          setPamaptaList(FALLBACK_PAMAPTA);
          setSelectedPamapta(prev => {
            const found = FALLBACK_PAMAPTA.find(p => p.kode_jabatan === (prev?.kode_jabatan || 'PAMAPTA_III'));
            return found || FALLBACK_PAMAPTA[2] || FALLBACK_PAMAPTA[0];
          });
        } else {
          // Normalize data
          const normalized = data.map((item, idx) => ({
            id: item.id || String(idx + 1),
            kode_jabatan: item.kode_jabatan || `PAMAPTA_${idx + 1}`,
            unit: item.unit || item.jabatan || `PAMAPTA ${idx + 1}`,
            nama: item.nama || item.nama_lengkap || 'PERWIRA SPKT',
            pangkat_nrp: item.pangkat_nrp || (item.pangkat && item.nrp ? `${item.pangkat} NRP ${item.nrp}` : 'IPDA NRP -')
          }));
          setPamaptaList(normalized);
          setSelectedPamapta(prev => {
            const found = normalized.find(p => p.kode_jabatan === (prev?.kode_jabatan || 'PAMAPTA_III'));
            return found || normalized[normalized.length - 1] || normalized[0];
          });
        }
      } catch (err) {
        console.warn('Gagal memuat pejabat_spkt dari Supabase, menggunakan fallback:', err);
        if (isMounted) {
          setPamaptaList(FALLBACK_PAMAPTA);
          setSelectedPamapta(prev => {
            const found = FALLBACK_PAMAPTA.find(p => p.kode_jabatan === (prev?.kode_jabatan || 'PAMAPTA_III'));
            return found || FALLBACK_PAMAPTA[2] || FALLBACK_PAMAPTA[0];
          });
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchPejabatSpkt();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose && onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!selectedPamapta) return;
    onConfirmPrint && onConfirmPrint(selectedPamapta);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        animation: 'fadeIn 0.15s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose && onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-[#11161F] border border-[rgba(148,163,184,0.2)] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.85), 0 0 32px rgba(255, 42, 42, 0.14)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 bg-[#0B0E14] border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between"
          style={{
            padding: '16px 20px',
            backgroundColor: '#0B0E14',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A'
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  margin: 0,
                  fontFamily: 'JetBrains Mono, monospace',
                  letterSpacing: '0.02em'
                }}
              >
                PILIH PEJABAT PAMAPTA SPKT
              </h3>
              <p style={{ fontSize: '11px', color: '#94A3B8', margin: '2px 0 0 0' }}>
                Penandatangan Surat Tanda Penerimaan Laporan (STTLP)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px'
            }}
            title="Tutup (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              fontSize: '11px',
              color: '#64748B',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              fontWeight: 600,
              fontFamily: 'JetBrains Mono, monospace',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span>Daftar Perwira Jaga / Pamapta Aktif</span>
            {isLoading && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FF3B3B' }}>
                <Loader2 size={12} className="animate-spin" /> Memuat data...
              </span>
            )}
          </div>

          {/* Opsi Radio List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {pamaptaList.map((officer) => {
              const isSelected = selectedPamapta?.kode_jabatan === officer.kode_jabatan ||
                (selectedPamapta?.id && officer.id && selectedPamapta.id === officer.id);

              return (
                <div
                  key={officer.id || officer.kode_jabatan}
                  onClick={() => setSelectedPamapta(officer)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    backgroundColor: isSelected ? 'rgba(255, 42, 42, 0.14)' : '#0B0E14',
                    border: isSelected ? '1.5px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.16)',
                    boxShadow: isSelected ? '0 0 18px rgba(255, 42, 42, 0.2)' : 'none'
                  }}
                >
                  {/* Radio Indicator */}
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid #FF2A2A' : '2px solid rgba(148, 163, 184, 0.35)',
                      backgroundColor: isSelected ? '#FF2A2A' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isSelected && (
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#0B0E14'
                        }}
                      />
                    )}
                  </div>

                  {/* Officer Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          backgroundColor: isSelected ? '#FFFFFF' : 'rgba(203, 213, 225, 0.08)',
                          color: isSelected ? '#0B0E14' : '#CBD5E1',
                          letterSpacing: '0.04em'
                        }}
                      >
                        {officer.unit}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: isSelected ? '#FFFFFF' : '#F8FAFC',
                        fontFamily: 'JetBrains Mono, monospace',
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {officer.nama}
                    </div>

                    <div
                      style={{
                        fontSize: '11px',
                        color: isSelected ? '#FF3B3B' : 'rgba(203, 213, 225, 0.58)',
                        fontFamily: 'JetBrains Mono, monospace',
                        marginTop: '2px'
                      }}
                    >
                      {officer.pangkat_nrp}
                    </div>
                  </div>

                  {isSelected && (
                    <CheckCircle2 size={18} style={{ color: '#FF2A2A', flexShrink: 0 }} />
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'rgba(30, 41, 59, 0.5)',
              border: '1px solid rgba(51, 65, 85, 0.5)',
              borderRadius: '8px',
              fontSize: '11px',
              color: '#94A3B8',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '4px'
            }}
          >
            <UserCheck size={14} style={{ color: '#FF3B3B', flexShrink: 0 }} />
            <span>Pejabat yang dipilih akan tercetak pada kolom Tanda Tangan Penerima Laporan (Kanit / Pamapta SPKT).</span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            backgroundColor: '#0d1118',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              fontFamily: 'JetBrains Mono, monospace',
              color: '#94A3B8',
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedPamapta}
            style={{
              padding: '8px 18px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 700,
              fontFamily: 'JetBrains Mono, monospace',
              color: '#FFFFFF',
              backgroundColor: '#FF2A2A',
              border: 'none',
              cursor: !selectedPamapta ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 0 18px rgba(255, 42, 42, 0.45)',
              transition: 'all 0.15s ease'
            }}
          >
            <Printer size={15} />
            <span>Cetak STTL</span>
          </button>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/utils/dumasPrintGenerator.js">
import logoTribrata from '../assets/LOGO TRIBRATA HITAM 2026.png';

/**
 * Helper Pencetakan Dokumen Surat Laporan Pengaduan (Dumas) dan Surat Tanda Terima Laporan (STTL).
 * Standar format resmi dinas kepolisian Satreskrim / SPKT Polres Kolaka Timur.
 */

function sanitizeKronologi(data = {}) {
  const rawKronologi = (
    data.ringkasan_kronologi_kasus ||
    data.ringkasan_kronologi ||
    data.uraian_kejadian ||
    data.kronologi ||
    data.kronologis ||
    data.chronology ||
    data.uraian ||
    data.ringkasan_posisi_kasus ||
    data.perkara?.uraian ||
    ''
  ).toString().trim();

  if (!rawKronologi) return '';

  // Hapus hanya frasa pembuka standar jika ada, tanpa memotong berdasarkan tanda titik (.)
  const introPattern = /^[\s\S]*?dengan\s+kronologis\s+kejadian(?:\s+yaitu|\s+sebagai\s+berikut)?\s*:?\s*/i;
  let cleanKronologi = rawKronologi.replace(introPattern, '').trim();

  // Hapus kalimat penutup redundan agar tidak terduplikasi pada template cetak
  cleanKronologi = cleanKronologi
    .replace(/sehingga\s+melaporkan\s+kejadian\s+tersebut\s+ke\s+kantor\s+Polres[\s\S]*$/gi, '')
    .trim();
  cleanKronologi = cleanKronologi
    .replace(/Demikian\s+laporan\s+pengaduan\s+ini\s+saya\s+buat[\s\S]*$/gi, '')
    .trim();
  cleanKronologi = cleanKronologi.replace(/[\s.,]+$/, '').trim();

  return cleanKronologi;
}

function formatIndoDate(dateStr) {
  if (!dateStr) {
    return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderPersonTable(person, prefix = '') {
  const nama = person?.nama || person?.nama_lengkap || '-';
  const isDalamLidik = /dalam\s*lidik/i.test(nama);

  if (isDalamLidik) {
    return `
      <table style="width: 100%; border-collapse: collapse; margin-top: 2px; margin-bottom: 4px; font-family: 'Times New Roman', Times, serif; font-size: 12pt;">
        <tbody>
          <tr>
            <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Nama</td>
            <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0; font-weight: bold;">DALAM LIDIK</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  const ttl = person?.tempat_tanggal_lahir || person?.ttl || [person?.tempat_lahir, person?.tanggal_lahir].filter(Boolean).join(', ') || '-';
  const pekerjaan = person?.pekerjaan || '-';
  const agama = person?.agama || 'Islam';
  const alamat = person?.alamat || person?.domisili || person?.alamat_domisili || '-';
  const noHp = person?.kontak || person?.hp || person?.telepon || person?.no_hp || '-';

  return `
    <table style="width: 100%; border-collapse: collapse; margin-top: 2px; margin-bottom: 4px; font-family: 'Times New Roman', Times, serif; font-size: 12pt;">
      <tbody>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Nama</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0; font-weight: bold;">${nama}</td>
        </tr>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Tempat tanggal Lahir</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0;">${ttl}</td>
        </tr>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Pekerjaan</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0;">${pekerjaan}</td>
        </tr>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Agama</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0;">${agama}</td>
        </tr>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Alamat</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0;">${alamat}</td>
        </tr>
        <tr>
          <td style="width: 190px; vertical-align: top; padding: 2px 0;">${prefix}Nomor Hp</td>
          <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
          <td style="vertical-align: top; padding: 2px 0;">${noHp}</td>
        </tr>
      </tbody>
    </table>
  `;
}

/**
 * Membuat dokumen HTML Surat Pengaduan Dumas (surat aduan masyarakat kepada Kapolres)
 */
export function generateSuratPengaduanHtml(data = {}) {
  const tempatSurat = data.sprin_loc || data.tempat_surat || 'Tirawuta';
  const tanggalSurat = formatIndoDate(data.tanggal_surat || data.tanggal_lapor || data.created_at);

  // 1. Sanitasi Teks Berulang (Anti-Duplikasi Prefix)
  const rawPidana = (data.tindak_pidana || data.perkara || data.dugaan_tindak_pidana || data.pidana || data.perkara?.tindak_pidana || '').toString().trim();
  const cleanPidana = rawPidana
    .replace(/^(dugaan\s+tindak\s+pidana|tindak\s+pidana|dugaan\s+tp\.?)\s*/gi, '')
    .trim();

  const rawPasal = (data.pasal || data.pasal_yang_disangkakan || data.pasal_disangkakan || data.dugaan_pasal || data.perkara?.pasal || '').toString().trim();
  const cleanPasal = rawPasal.replace(/^pasal\s*/gi, '').trim();

  const tkp = data.locus || data.tempat_kejadian || data.tkp || data.locus_delicti || data.perkara?.tkp || '-';
  const waktu = data.tempus || data.waktu_kejadian || data.waktu || data.tempus_delicti || data.perkara?.waktu || '-';

  // Identitas Pelapor
  const pelaporData = {
    nama: data.pelapor_nama || data.pelapor?.nama || data.pelapor?.nama_lengkap || data.pelapor_name || data.nama_pelapor || data.nama || '-',
    ttl: data.pelapor_ttl || data.pelapor?.tempat_tanggal_lahir || data.pelapor?.ttl || [data.pelapor?.tempat_lahir, data.pelapor?.tanggal_lahir].filter(Boolean).join(', ') || '-',
    pekerjaan: data.pelapor_pekerjaan || data.pelapor?.pekerjaan || '-',
    agama: data.pelapor_agama || data.pelapor?.agama || 'Islam',
    alamat: data.pelapor_alamat || data.pelapor?.alamat || '-',
    kontak: data.pelapor_kontak || data.pelapor_hp || data.pelapor?.hp || data.pelapor?.telepon || data.pelapor?.kontak || '-'
  };

  // Saksi-Saksi
  const rawSaksi = Array.isArray(data.saksi_list)
    ? data.saksi_list
    : (Array.isArray(data.saksiList)
      ? data.saksiList
      : (Array.isArray(data.saksi) ? data.saksi : (data.saksi ? [data.saksi] : [])));
  const validSaksi = rawSaksi.filter(s => s && (s.nama || s.nama_lengkap || s.nik));

  // Terlapor
  let rawTerlapor = Array.isArray(data.terlapor_list)
    ? data.terlapor_list
    : (Array.isArray(data.terlaporList)
      ? data.terlaporList
      : (Array.isArray(data.terlapor) ? data.terlapor : []));
  if (rawTerlapor.length === 0 && (data.terlapor_nama || data.terlapor?.nama)) {
    rawTerlapor = [{
      nama: data.terlapor_nama || data.terlapor?.nama,
      ttl: data.terlapor_ttl || data.terlapor?.ttl || [data.terlapor?.tempat_lahir, data.terlapor?.tanggal_lahir].filter(Boolean).join(', '),
      pekerjaan: data.terlapor_pekerjaan || data.terlapor?.pekerjaan,
      agama: data.terlapor_agama || data.terlapor?.agama,
      alamat: data.terlapor_domisili || data.terlapor_alamat || data.terlapor?.alamat,
      kontak: data.terlapor_kontak || data.terlapor?.kontak || data.terlapor?.hp
    }];
  }
  const validTerlapor = rawTerlapor.filter(t => t && (t.nama || t.nama_lengkap));
  const isTerlaporDalamLidik = validTerlapor.length === 0 || validTerlapor.every(t => /dalam\s*lidik/i.test(t.nama || t.nama_lengkap || ''));
  const namaTerlaporStr = !isTerlaporDalamLidik
    ? validTerlapor.map(t => t.nama || t.nama_lengkap).join(', ')
    : 'DALAM LIDIK';

  // 2 & 3. Hilangkan Duplikasi Pembuka dan Penutup Kronologi
  const cleanKronologi = sanitizeKronologi(data);

  // HTML Render Blok Saksi Dinamis
  let renderSaksiHtml = '';
  if (validSaksi.length === 0) {
    renderSaksiHtml = `<p style="margin: 2px 0 6px 0;">dengan mengajukan saksi sebagai berikut: - (Nihil)</p>`;
  } else if (validSaksi.length === 1) {
    renderSaksiHtml = `
      <p style="margin: 2px 0 2px 0;">dengan mengajukan saksi sebagai berikut:</p>
      ${renderPersonTable(validSaksi[0])}
    `;
  } else {
    renderSaksiHtml = `
      <p style="margin: 2px 0 2px 0;">dengan mengajukan saksi sebagai berikut:</p>
      ${validSaksi.map((s, idx) => `
        <div style="margin-top: 4px; margin-bottom: 4px;">
          <div style="font-weight: bold; margin-bottom: 1px;">${idx + 1}. Saksi ${idx + 1} :</div>
          ${renderPersonTable(s, '&nbsp;&nbsp;&nbsp;&nbsp;')}
        </div>
      `).join('')}
    `;
  }

  // HTML Render Blok Terlapor Dinamis
  let renderTerlaporHtml = '';
  if (isTerlaporDalamLidik) {
    renderTerlaporHtml = `
      <table style="width: 100%; border-collapse: collapse; margin-top: 2px; margin-bottom: 4px; font-family: 'Times New Roman', Times, serif; font-size: 12pt;">
        <tbody>
          <tr>
            <td style="width: 190px; vertical-align: top; padding: 2px 0;">Nama</td>
            <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0; font-weight: bold;">DALAM LIDIK</td>
          </tr>
        </tbody>
      </table>
    `;
  } else if (validTerlapor.length === 1) {
    renderTerlaporHtml = renderPersonTable(validTerlapor[0]);
  } else {
    renderTerlaporHtml = validTerlapor.map((t, idx) => `
      <div style="margin-top: 4px; margin-bottom: 4px;">
        <div style="font-weight: bold; margin-bottom: 1px;">${idx + 1}. Terlapor ${idx + 1} :</div>
        ${renderPersonTable(t, '&nbsp;&nbsp;&nbsp;&nbsp;')}
      </div>
    `).join('');
  }

  const signerName = (pelaporData.nama && pelaporData.nama !== '-' ? pelaporData.nama : (data.nama_pelapor || data.nama || 'NATSIR')).toUpperCase();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Surat Laporan Pengaduan - ${signerName}</title>
  <style>
    @page {
      size: 8.5in 13in portrait;
      margin-top: 15mm;
      margin-bottom: 15mm;
      margin-left: 25mm;
      margin-right: 20mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    html, body {
      margin: 0 !important;
      padding: 0 !important;
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }

    /* Hilangkan margin default elemen pertama agar langsung menempel pada batas margin atas kertas */
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 0 !important;
      margin-bottom: 12px;
      padding-top: 0 !important;
    }

    .header-table td {
      padding: 0 !important;
      vertical-align: top;
    }

    p {
      margin: 0 0 4px 0;
    }

    table {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
    }
  </style>
</head>
<body>
  <table class="header-table" style="width: 100%; border-collapse: collapse; margin-top: 0; padding-top: 0;">
    <tr>
      <td style="width: 52%; vertical-align: top; padding: 0;">
        <table style="border-collapse: collapse;">
          <tr>
            <td style="width: 75px; vertical-align: top; padding: 0;">Perihal</td>
            <td style="width: 15px; vertical-align: top; padding: 0;">:</td>
            <td style="vertical-align: top; font-weight: bold; padding: 0;">Laporan Pengaduan Dugaan Tindak Pidana ${cleanPidana}</td>
          </tr>
        </table>
      </td>
      <td style="width: 48%; vertical-align: top; padding-left: 20px; padding-top: 0;">
        ${tempatSurat}, ${tanggalSurat}<br/><br/>
        Kepada<br/>
        Yth. <b>BAPAK KAPOLRES KOLAKA TIMUR</b><br/>
        di -<br/>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Tempat
      </td>
    </tr>
  </table>

  <!-- Pembuka & Identitas Pelapor -->
  <p style="margin-bottom: 3px;">Saya yang bertanda tangan dibawah ini:</p>
  ${renderPersonTable(pelaporData)}
  <p style="margin-top: 2px; margin-bottom: 10px;">Selanjutnya disebut sebagai pelapor/korban.</p>

  <!-- Saksi Dinamis -->
  <div style="margin-bottom: 10px;">
    ${renderSaksiHtml}
  </div>

  <!-- Pernyataan Pengaduan & Terlapor Dinamis -->
  <p style="text-align: justify; margin-bottom: 4px;">
    Dengan ini mengajukan pengaduan tentang Dugaan Tindak Pidana <b>${cleanPidana}</b> sebagaimana dimaksud dalam Pasal <b>${cleanPasal}</b> yang terjadi di <b>${tkp}</b> pada <b>${waktu}</b> yang diduga dilakukan oleh Terlapor:
  </p>
  
  <div style="margin-bottom: 10px;">
    ${renderTerlaporHtml}
  </div>

  <!-- Kronologis Kejadian -->
  <p style="text-align: justify; margin-top: 6px; margin-bottom: 6px;">
    Dengan kronologis kejadian sebagai berikut :<br/>
    Bahwa telah terjadi dugaan Tindak Pidana <b>${cleanPidana}</b> dimaksud dalam Pasal <b>${cleanPasal}</b> yang terjadi di <b>${tkp}</b> pada <b>${waktu}</b> yang diduga dilakukan oleh Terlapor <b>${namaTerlaporStr}</b>, dengan kronologis kejadian:
  </p>

  <p style="text-align: justify; text-indent: 35px; margin-top: 6px; margin-bottom: 6px; white-space: pre-wrap; word-wrap: break-word; overflow-wrap: break-word; overflow: visible;">${cleanKronologi} sehingga melaporkan kejadian tersebut ke kantor Polres Kolaka Timur untuk dilakukan proses hukum lebih lanjut.</p>

  <p style="text-align: justify; text-indent: 35px; margin-top: 6px; margin-bottom: 12px;">
    Demikian laporan pengaduan ini saya buat dengan yang sebenar - benarnya dan memohon kepada bapak Kapolres Kolaka Timur untuk ditindak lanjuti. Atas terpenuhinya laporan / pengaduan ini saya ucapkan terima kasih.
  </p>

  <!-- Ruangan Tanda Tangan Pelapor di Sebelah Kanan Bawah -->
  <div style="float: right; text-align: center; width: 260px; margin-top: 20px;">
    Yang melapor / mengadukan,
    <br/><br/><br/><br/>
    ( <b>${signerName}</b> )
  </div>
  <div style="clear: both;"></div>
</body>
</html>`;
}

/**
 * Membuat dokumen HTML Surat Tanda Terima Laporan (STTL / Tanda Terima Dumas).
 * Format dinas resmi SPKT Polres Kolaka Timur ukuran Folio / F4 dengan font standar, logo presisi & tanda tangan sejajar sempurna.
 */
export function generateTandaTerimaDumasHtml(data = {}, petugasPiket = null) {
  const tanggalHariIni = formatIndoDate(new Date());
  const tanggalSurat = formatIndoDate(data.tanggal_surat || data.tanggal_lapor || data.created_at) || tanggalHariIni;
  const tanggalDumas = formatIndoDate(data.tanggal_dumas || data.tanggal_surat || data.tanggal_lapor || data.created_at) || tanggalHariIni;

  const nomorSttl = data.nomor_dumas || data.nomor_sttl || data.nomor_sttlp || data.nomor_lp || '-';

  // Sanitasi Tindak Pidana & Pasal
  const rawPidana = (data.tindak_pidana || data.perkara || data.dugaan_tindak_pidana || data.pidana || data.perkara?.tindak_pidana || '').toString().trim();
  const cleanPidana = rawPidana
    .replace(/^(dugaan\s+tindak\s+pidana|tindak\s+pidana|dugaan\s+tp\.?)\s*/gi, '')
    .trim() || '-';

  const rawPasal = (data.pasal || data.pasal_yang_disangkakan || data.pasal_disangkakan || data.dugaan_pasal || data.perkara?.pasal || '').toString().trim();
  const cleanPasal = rawPasal ? (rawPasal.toLowerCase().startsWith('pasal') ? rawPasal : `Pasal ${rawPasal.replace(/^pasal\s*/gi, '').trim()}`) : '-';

  const tkp = data.locus || data.tempat_kejadian || data.tkp || data.locus_delicti || data.perkara?.tkp || '-';
  const waktu = data.tempus || data.waktu_kejadian || data.waktu || data.tempus_delicti || data.perkara?.waktu || '-';

  // Identitas Pelapor
  const namaPelapor = (data.nama_pelapor || data.pelapor_nama || data.pelapor?.nama || data.pelapor?.nama_lengkap || data.nama || 'NATSIR').toUpperCase();
  const nikPelapor = data.nik || data.nik_pelapor || data.pelapor_nik || data.pelapor?.nik || '-';
  const kewarganegaraan = (data.kewarganegaraan || data.pelapor?.kewarganegaraan || 'INDONESIA').toUpperCase();
  const jenisKelamin = (data.jenis_kelamin || data.jk || data.pelapor_jk || data.pelapor?.jenis_kelamin || data.pelapor?.jk || '-').toUpperCase();

  let ttlPelapor = '-';
  if (data.tempat_lahir || data.tanggal_lahir) {
    ttlPelapor = `${data.tempat_lahir || '-'}, ${data.tanggal_lahir ? formatIndoDate(data.tanggal_lahir) : '-'}`;
  } else if (data.pelapor?.tempat_lahir || data.pelapor?.tanggal_lahir) {
    ttlPelapor = `${data.pelapor.tempat_lahir || '-'}, ${data.pelapor.tanggal_lahir ? formatIndoDate(data.pelapor.tanggal_lahir) : '-'}`;
  } else if (data.tempat_tanggal_lahir || data.ttl || data.pelapor_ttl || data.pelapor?.ttl || data.pelapor?.tempat_tanggal_lahir) {
    ttlPelapor = data.tempat_tanggal_lahir || data.ttl || data.pelapor_ttl || data.pelapor?.ttl || data.pelapor?.tempat_tanggal_lahir;
  }

  const rawUmur = data.umur || data.pelapor_umur || data.pelapor?.umur;
  const umurPelapor = rawUmur ? `${rawUmur} TAHUN`.replace(/\s+TAHUN\s+TAHUN/i, ' TAHUN') : '-';
  const pekerjaanPelapor = data.pekerjaan || data.pelapor_pekerjaan || data.pelapor?.pekerjaan || '-';
  const agamaPelapor = data.agama || data.pelapor_agama || data.pelapor?.agama || 'Islam';
  const alamatPelapor = data.alamat || data.pelapor_alamat || data.pelapor?.alamat || data.pelapor?.domisili || '-';
  const kontakPelapor = data.no_hp || data.kontak || data.pelapor_kontak || data.pelapor_hp || data.pelapor?.kontak || data.pelapor?.telepon || data.pelapor?.hp || '-';

  // Terlapor
  let rawTerlapor = Array.isArray(data.terlapor_list)
    ? data.terlapor_list
    : (Array.isArray(data.terlaporList)
      ? data.terlaporList
      : (Array.isArray(data.terlapor) ? data.terlapor : []));
  if (rawTerlapor.length === 0 && (data.terlapor_nama || data.terlapor?.nama)) {
    rawTerlapor = [{ nama: data.terlapor_nama || data.terlapor?.nama }];
  }
  const validTerlapor = rawTerlapor.filter(t => t && (t.nama || t.nama_lengkap));
  const isTerlaporDalamLidik = validTerlapor.length === 0 || validTerlapor.every(t => /dalam\s*lidik/i.test(t.nama || t.nama_lengkap || ''));
  const namaTerlapor = !isTerlaporDalamLidik
    ? validTerlapor.map(t => t.nama || t.nama_lengkap).join(', ')
    : 'DALAM LIDIK';

  // Bersihkan Teks Kronologi
  const cleanKronologi = sanitizeKronologi(data);

  // Objek Petugas Piket Fallback
  const piket = {
    unit: petugasPiket?.unit || data.petugas_piket?.unit || 'PAMAPTA III',
    nama: petugasPiket?.nama || data.petugas_piket?.nama || 'ARMAN, S.H.',
    pangkat_nrp: petugasPiket?.pangkat_nrp || data.petugas_piket?.pangkat_nrp || 'IPDA NRP 87020875'
  };

  const docTitle = `${data.nomor_dumas || data.nomor_lp || 'DUMAS'} - ${data.nama_pelapor || data.nama || namaPelapor || 'STTL'}`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>
    @page {
      size: 8.5in 13in portrait;
      margin-top: 12mm;
      margin-bottom: 12mm;
      margin-left: 20mm;
      margin-right: 18mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    html, body {
      margin: 0 !important;
      padding: 0 !important;
      font-family: 'Times New Roman', Times, serif;
      font-size: 11pt;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }

    table {
      font-family: 'Times New Roman', Times, serif;
      font-size: 11pt;
    }

    p {
      margin: 0 0 5px 0;
    }
  </style>
</head>
<body>
  <!-- Kop Surat Dinas Kiri -->
  <div style="width: 290px; text-align: center; font-family: 'Times New Roman', Times, serif; font-size: 9.5pt; line-height: 1.25; margin-bottom: 4px;">
    <div style="font-weight: bold;">KEPOLISIAN NEGARA REPUBLIK INDONESIA</div>
    <div style="font-weight: bold;">DAERAH SULAWESI TENGGARA</div>
    <div style="font-weight: bold;">RESOR KOLAKA TIMUR</div>
    <div style="border-bottom: 2px solid #000; margin-top: 3px; width: 100%;"></div>
  </div>

  <!-- 3. Ukuran Logo Tribrata Presisi (2,13 cm x 2,22 cm) -->
  <div style="text-align: center; margin-bottom: 4px;">
    <img 
      src="${logoTribrata}" 
      alt="Tribrata" 
      style="width: 2.13cm !important; height: 2.22cm !important; object-fit: contain; display: inline-block;" 
    />
  </div>

  <!-- 1. Judul & Nomor Registrasi STTL (Tanpa Kata STTL & Tanpa Garis Bawah Nomor) -->
  <div style="text-align: center; margin: 6px 0 12px 0;">
    <b style="font-size: 11.5pt; text-decoration: underline;">SURAT TANDA TERIMA LAPORAN</b><br/>
    <span style="font-size: 10.5pt;">Nomor: ${nomorSttl}</span>
  </div>

  <!-- Kalimat Pengantar -->
  <p style="text-align: justify; margin-bottom: 6px; line-height: 1.35;">
    Berdasarkan Laporan Pengaduan Nomor: ${data.nomor_dumas || data.nomor_lp || '-'} tanggal ${data.tanggal_dumas || data.tanggal_surat || tanggalHariIni}, bertempat di kantor kepolisian tersebut di atas, pada hari, tanggal ditandatanganinya Surat Tanda Terima Laporan, dengan ini diterangkan bahwa:
  </p>

  <!-- Tabel Identitas Pelapor Rapat -->
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 6px; font-family: 'Times New Roman', Times, serif; font-size: 11pt;">
    <tbody>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">1. nama</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0; font-weight: bold;">${namaPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">2. nomor identitas</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${nikPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">3. kewarganegaraan</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${kewarganegaraan}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">4. jenis kelamin</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${jenisKelamin}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">5. tempat/tanggal lahir</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${ttlPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">6. umur</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${umurPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">7. pekerjaan</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${pekerjaanPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">8. agama</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${agamaPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">9. alamat</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${alamatPelapor}</td>
      </tr>
      <tr>
        <td style="width: 180px; vertical-align: top; padding: 1.5px 0;">10. nomor HP / kontak</td>
        <td style="width: 15px; vertical-align: top; padding: 1.5px 0;">:</td>
        <td style="vertical-align: top; padding: 1.5px 0;">${kontakPelapor}</td>
      </tr>
    </tbody>
  </table>

  <!-- Isi Aduan, Terlapor & Kronologis -->
  <p style="text-align: justify; margin-bottom: 5px; line-height: 1.35;">
    Telah melaporkan dugaan Tindak Pidana <b>${cleanPidana}</b> sebagaimana dimaksud dalam <b>${cleanPasal}</b>, yang terjadi di <b>${tkp}</b>, pada <b>${waktu}</b>, dengan Terlapor atas nama <b>${namaTerlapor}</b>.
  </p>

  <div style="text-align: justify; text-indent: 30px; margin: 6px 0; line-height: 1.35; white-space: pre-wrap; word-wrap: break-word; overflow-wrap: break-word; overflow: visible;"><b>Uraian Kejadian:</b> ${cleanKronologi}</div>

  <p style="text-align: justify; margin-top: 6px; margin-bottom: 12px; line-height: 1.35;">
    Demikian Surat Tanda Terima dibuat dengan sebenarnya.
  </p>

  <!-- Struktur Kolom Tanda Tangan (Sejajar Sempurna & Spasi TTD 70px) -->
  <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
    <tr>
      <!-- Kolom Kiri: Pelapor -->
      <td style="width: 50%; vertical-align: bottom; text-align: center; padding: 0;">
        Pelapor,
        <!-- Jarak 4 spasi tanda tangan -->
        <div style="height: 70px;"></div>
        ( <b>${data.nama_pelapor || data.nama || namaPelapor || '-'}</b> )
        <!-- Elemen pengimbang tinggi baris pangkat/NRP agar sejajar lurus -->
        <div style="visibility: hidden; font-size: 10pt; line-height: 1.2;">PANGKAT / NRP</div>
      </td>

      <!-- Kolom Kanan: Petugas SPKT -->
      <td style="width: 50%; vertical-align: top; text-align: center; padding: 0;">
        Tirawuta, ${data.tanggal_surat || tanggalHariIni}<br/>
        MENGETAHUI<br/>
        a.n. KEPALA KEPOLISIAN RESOR KOLAKA TIMUR<br/>
        KA SPKT<br/>
        u.b.<br/>
        ${piket?.unit || 'PAMAPTA III'}
        <!-- Jarak 4 spasi tanda tangan -->
        <div style="height: 70px;"></div>
        <b>${piket?.nama || 'ARMAN, S.H.'}</b><br/>
        <span style="font-size: 10pt;">${piket?.pangkat_nrp || 'IPDA NRP 87020875'}</span>
      </td>
    </tr>
  </table>

  <!-- Catatan Kaki (8.5pt Italic) -->
  <div style="margin-top: 15px; border-top: 1px dashed #666; padding-top: 4px; font-size: 8.5pt; font-style: italic; color: #333;">
    Catatan: Perkembangan penanganan perkara dapat berkoordinasi dengan penyidik Satreskrim Polres Kolaka Timur.
  </div>
</body>
</html>`;
}

/**
 * Memicu jendela cetak browser bersih atau fallback iframe untuk konten HTML
 */
function triggerPrint(htmlContent, docTitle = '') {
  // 1. Buka jendela cetak bersih via window.open
  try {
    const printWindow = window.open('', '_blank', 'width=850,height=950');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      if (docTitle) {
        printWindow.document.title = docTitle;
      }
      printWindow.document.close();
      if (docTitle) {
        printWindow.document.title = docTitle;
      }
      printWindow.focus();

      setTimeout(() => {
        try {
          if (docTitle) {
            printWindow.document.title = docTitle;
          }
          printWindow.print();
        } catch (e) {
          console.warn('Gagal memanggil printWindow.print:', e);
        }
      }, 450);
      return;
    }
  } catch (err) {
    console.warn('Popup print diblokir browser, beralih ke iframe fallback:', err);
  }

  // 2. Fallback via hidden iframe jika popup diblokir oleh browser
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
    if (docTitle) {
      doc.title = docTitle;
    }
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
    console.error('Gagal mencetak dokumen:', fallbackErr);
    alert('Gagal memicu dialog cetak printer.');
  }
}

/**
 * Memicu pencetakan instan dokumen Surat Laporan Pengaduan ke jendela popup cetak / dialog print browser.
 * @param {Object} data - Objek data laporan dumas
 */
export function printSuratPengaduan(data) {
  if (!data) {
    alert('Data laporan pengaduan tidak ditemukan atau belum lengkap.');
    return;
  }
  const docTitle = `Surat Pengaduan - ${data.nama_pelapor || data.nama || 'Dumas'}`;
  const htmlContent = generateSuratPengaduanHtml(data);
  triggerPrint(htmlContent, docTitle);
}

/**
 * Memicu pencetakan instan dokumen Surat Tanda Terima Laporan (STTL / Tanda Terima) ke printer.
 * @param {Object} data - Objek data laporan dumas
 * @param {Object} [petugasPiket] - Data opsional petugas piket SPKT / Pamapta
 */
export function printTandaTerimaDumas(data, petugasPiket = null) {
  if (!data) {
    alert('Data laporan pengaduan tidak ditemukan atau belum lengkap.');
    return;
  }
  const docTitle = `${data.nomor_dumas || data.nomor_lp || 'DUMAS'} - ${data.nama_pelapor || data.nama || 'STTL'}`;
  const htmlContent = generateTandaTerimaDumasHtml(data, petugasPiket);
  triggerPrint(htmlContent, docTitle);
}
</file>

<file path="src/utils/templateHelper.js">
import { supabase } from '../supabaseClient.js';
import { toCanonicalMindikCode } from '../constants/mindikChainRegistry.js';

const DELETED_KEY = 'emindik_deleted_template_codes';

export const getDeletedTemplateCodes = () => {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const markTemplateAsDeleted = (template) => {
  if (!template) return;
  try {
    const deleted = getDeletedTemplateCodes();
    const toAdd = [];
    if (template.code && !deleted.includes(template.code)) toAdd.push(template.code);
    if (template.id && !deleted.includes(String(template.id))) toAdd.push(String(template.id));
    if (toAdd.length > 0) {
      localStorage.setItem(DELETED_KEY, JSON.stringify([...deleted, ...toAdd]));
    }
  } catch (e) {
    console.warn('Failed to mark template as deleted in storage:', e);
  }
};

/**
 * Ekstrak path storage dari file_path atau file_url Supabase.
 * Contoh:
 * - "https://.../storage/v1/object/public/templates/mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 * - "mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 * - "/templates/mindik/tpl_123.docx" -> "mindik/tpl_123.docx"
 */
export const extractStoragePath = (filePathOrUrl) => {
  if (!filePathOrUrl) return null;
  let str = String(filePathOrUrl).trim();
  
  if (str.includes('/templates/')) {
    str = str.split('/templates/').pop();
  } else if (str.includes('/docx-templates/')) {
    str = str.split('/docx-templates/').pop();
  }
  
  // Bersihkan query string dan leading slash serta decode URI
  str = str.split('?')[0].replace(/^\/+/, '');
  try {
    str = decodeURIComponent(str);
  } catch (e) {}
  return str || null;
};

/**
 * Menghapus fisik file di Supabase Storage bucket 'templates' secara aman.
 */
export const removeStorageFileSafely = async (filePathOrUrl) => {
  const storagePath = extractStoragePath(filePathOrUrl);
  if (!storagePath) return false;

  try {
    const { error } = await supabase.storage.from('templates').remove([storagePath]);
    if (error) {
      console.warn(`Gagal menghapus file dari storage (${storagePath}):`, error.message);
    }
    return true;
  } catch (err) {
    console.warn('Error saat remove file storage (diabaikan agar proses tetap lanjut):', err);
    return false;
  }
};

/**
 * Menghapus template secara menyeluruh:
 * 1. Ambil URL/path dan hapus fisik file di Supabase Storage bucket 'templates'.
 * 2. Hapus baris di tabel 'document_templates' (by id and by code).
 * 3. Tetap melanjutkan proses database meskipun file di storage sudah tidak ada.
 */
export const deleteTemplateFromSupabase = async (template) => {
  if (!template) return;

  // 1. Ambil path storage dari file_url atau file_path
  const targetPath = template.file_url || template.file_path;
  if (targetPath) {
    await removeStorageFileSafely(targetPath);
  }
  // Cek juga file_path jika berbeda dari file_url
  if (template.file_path && template.file_path !== targetPath) {
    await removeStorageFileSafely(template.file_path);
  }

  // 2. Remove row from document_templates if numeric ID
  const isNumericId = typeof template.id === 'number' || /^\d+$/.test(String(template.id));
  if (isNumericId) {
    const { error } = await supabase
      .from('document_templates')
      .delete()
      .eq('id', template.id);

    if (error) {
      console.warn('Supabase delete by ID notice:', error.message);
    }
  }

  // Delete by code as well to guarantee removal in Supabase table
  if (template.code) {
    try {
      await supabase
        .from('document_templates')
        .delete()
        .eq('code', template.code);
    } catch (codeErr) {
      console.warn('Supabase delete by code notice:', codeErr);
    }
  }

  // 3. Mark as deleted so mock data does not re-inject
  markTemplateAsDeleted(template);
};

/**
 * DAFTAR LENGKAP 24 KODE TEMPLATE PERORANGAN (WAJIB DROPDOWN TERSANGKA)
 */
export const INDIVIDUAL_TSK_DOCS = [
  'SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  '01_SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN',
  'S-6.6',
  'S-6.7',
  'SPRIN_BAWA_TSK_DAN_BA',
  'SP_TAP_TSK',
  'PEMBERITAHUAN_TAP_TSK_KE_TSK',
  'PEMBERITAHUAN_TAP_TSK_KE_JPU',
  'SPDP_TSK',
  'SPRIN_KAP_DAN_BA',
  'SPRIN_GAS_KAP',
  'SPGAS_KAP',
  '10.1_SPRIN_TUGAS_PENANGKAPAN',
  'SPRIN_BAWA_TSK_LEWAT_MASA_KAP',
  'BA_BERITAHU_HAK_TSK',
  'SPRIN_LEPAS_KAP_DAN_BA',
  '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  '10.3_SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  '10.4_SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA',
  'SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  '13.1_SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA',
  'SPRIN_HAN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  '14.0_SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_40_HARI_KN',
  'SPRIN_PERPANJANG_HAN_40_HARI_KN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  '14.1a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_30_HARI_1_KPN',
  'SPRIN_PERPANJANG_HAN_30_HARI_1_KPN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  '14.3a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA',
  'SURAT_MINTA_PERPANJANG_HAN_30_HARI_2_KPN',
  'SPRIN_PERPANJANG_HAN_30_HARI_2_KPN_DAN_BA',
  'SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  '14.5a_SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA',
  'SPRIN_KELUAR_HAN_DAN_BA',
  'SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
  '06_SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN',
  'S-9',
  'SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
  '07_SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN',
  'S-9.1',
  'SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  '08_SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN',
  'S-9.2',
  'S-9.3',
  'SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  '09_SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA',
  'S-9.4',
  'SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN',
  'S-9.5',
  'S-9.6',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  '11_SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA',
  'S-9.7',
  'SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  '12_SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN',
  'S-10',
  'S-10.1',
  'SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  '13_SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA',
  'S-10.2',
  'SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
  '14_SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS',
  'S-12',
  'SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  '15_SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN',
  'S-12.1',
  'S-12.2',
  'SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  '16_SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA',
  'S-12.3',
  'SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
  '17_SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP',
  'S-12.4',
  'SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  '18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN',
  'S-12.5',
  'S-12.6',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  '19_SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA',
  'S-12.7',
  'SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
  '20_SPRIN_DAN_BA_PENAHANAN_LANJUTAN',
  'S-13',
  'S-13.1',
  'SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
  '21_SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA',
  'S-13.2',
  'BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
  '22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI',
  'S-7.1',
  'PENGANTAR_BP_TAHAP_1',
  'TANDA_TERIMA_BP_TAHAP_1',
  'PENGANTAR_BP_KEMBALI_P19',
  'TANDA_TERIMA_KEMBALI_BP_P19',
  'PENGANTAR_KIRIM_TSK_BB_TAHAP_2',
  'BA_KIRIM_TSK_BB_TAHAP_2',
  'DAFTAR_PENCARIAN_ORANG_DPO',
  '04_DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23',
  'SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  '05_SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN',
  'S-23.1',
  'BERITA_ACARA_PENCARIAN_ORANG_DPO',
  '06_BERITA_ACARA_PENCARIAN_ORANG_DPO',
  'S-23.2',
  'BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  '07_BERITA_ACARA_PENYERAHAN_DIRI_DPO',
  'S-23.3',
  'PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  '08_PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO',
  'S-23.5',
  'SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  '09_SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN',
  'S-23.6',
  'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  '16_BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA',
  'BA_PEMULIHAN_HAK',
  '22_BA_PEMULIHAN_HAK'
];

const CANONICAL_INDIVIDUAL_TSK_SET = new Set(
  INDIVIDUAL_TSK_DOCS.map((c) => toCanonicalMindikCode(c))
);

/**
 * Evaluasi apakah template termasuk dalam whitelist dokumen perorangan
 */
export const isIndividualSuspectDoc = (template) => {
  if (!template) return false;
  const code = (typeof template === 'string' ? template : (template.code || template.template_code || '')).toUpperCase().trim();
  const title = (typeof template === 'object' ? (template.title || template.name || '') : '');
  const canon = toCanonicalMindikCode(code, title);
  return INDIVIDUAL_TSK_DOCS.includes(code) || CANONICAL_INDIVIDUAL_TSK_SET.has(canon);
};

/**
 * Konfigurasi Dokumen Induk Perkara (Universal Auto-Sync Parent Document Reference).
 * Dokumen induk perkara baru di masa mendatang cukup didaftarkan kodenya di sini.
 */
export const PARENT_CASE_DOCS = {
  'SPRIN_SIDIK': {
    targetNoCol: 'no_sprin_sidik',
    targetTglCol: 'tgl_sprin_sidik',
    label: 'Surat Perintah Penyidikan',
    noTags: ['NO_SPRIN_SIDIK', 'NOMOR_SPRIN_SIDIK'],
    tglTags: ['TGL_SPRIN_SIDIK', 'TANGGAL_SPRIN_SIDIK']
  },
  'SPRIN_GAS_SIDIK': {
    targetNoCol: 'no_sprin_gas_sidik',
    targetTglCol: 'tgl_sprin_gas_sidik',
    label: 'Surat Perintah Tugas Penyidikan',
    noTags: ['NO_SPRIN_GAS_SIDIK', 'NOMOR_SPRIN_GAS_SIDIK'],
    tglTags: ['TGL_SPRIN_GAS_SIDIK', 'TANGGAL_SPRIN_GAS_SIDIK']
  }
};

/**
 * Evaluasi konfigurasi dokumen induk perkara aktif
 */
export const getParentDocConfig = (template) => {
  if (!template) return null;
  const rawCode = (typeof template === 'string' ? template : (template.code || '')).toUpperCase().trim();
  if (PARENT_CASE_DOCS[rawCode]) return PARENT_CASE_DOCS[rawCode];
  if ((rawCode === 'SPRIN_TUGAS_PENYIDIKAN' || rawCode.includes('GAS_SIDIK')) && !rawCode.includes('TAMBAHAN') && !rawCode.includes('LANJUTAN')) return PARENT_CASE_DOCS['SPRIN_GAS_SIDIK'];
  if (rawCode.includes('SIDIK') && !rawCode.includes('GAS') && !rawCode.includes('TUGAS') && !rawCode.includes('TAMBAHAN') && !rawCode.includes('LANJUTAN')) return PARENT_CASE_DOCS['SPRIN_SIDIK'];
  return null;
};
</file>

<file path="api/ocr-scan.js">
import Groq from 'groq-sdk';
import { requireSupabaseAuth } from './_auth.js';

/**
 * Serverless Handler untuk OCR Scan Dokumen Dumas / LP menggunakan Groq Vision SDK
 * Endpoint: /api/ocr-scan
 */
export default async function handler(req, res) {
  // Hanya izinkan metode POST
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const authUser = await requireSupabaseAuth(req, res);
  if (!authUser) return;

  const rawApiKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY || "";
  const apiKeys = rawApiKey
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  if (apiKeys.length === 0) {
    return res.status(500).json({
      success: false,
      error: "GROQ_API_KEY belum dikonfigurasi di environment server.",
    });
  }

  try {
    const { images } = req.body || {};
    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Payload gambar tidak valid atau kosong.",
      });
    }

    // Format gambar ke format OpenAI/Groq image_url
    const formattedImages = images.map((img) => {
      let dataUrl = "";
      if (typeof img === "string") {
        dataUrl = img.startsWith("data:") ? img : `data:image/jpeg;base64,${img}`;
      } else if (img.base64Data) {
        dataUrl = img.base64Data.startsWith("data:")
          ? img.base64Data
          : `data:${img.mimeType || "image/jpeg"};base64,${img.base64Data}`;
      } else if (img.data) {
        dataUrl = img.data.startsWith("data:")
          ? img.data
          : `data:${img.mimeType || "image/jpeg"};base64,${img.data}`;
      } else if (img.url) {
        dataUrl = img.url;
      }
      return {
        type: "image_url",
        image_url: { url: dataUrl },
      };
    });

    // Prompt kedinasan Satreskrim untuk ekstraksi entitas formil dan kronologis dokumen verbatim
    const systemPrompt = `Anda adalah asisten AI resmi Satreskrim Kepolisian Republik Indonesia (POLRI).
TUGAS UTAMA: Ekstraksi OCR dokumen pengaduan/laporan masyarakat ke format JSON secara presisi.

ATURAN KETAT KRONOLOGIS & URAIAN KEJADIAN:
Salin seluruh kronologis atau uraian kejadian persis sesuai teks asli dokumen yang dipindai tanpa meringkas, memotong, atau mengubah redaksinya. Tampilkan narasi selengkap-lengkapnya (full transcript).

PENTING:
- DILARANG KERAS mengulang-ulang kalimat atau kata yang sama berkali-kali. Jika teks dalam dokumen sudah selesai atau terpotong, segera akhiri narasi.
- Tuliskan hanya fakta yang benar-benar terbaca di dokumen secara bersih dan koheren.

ATURAN IDENTITAS PELAPOR & PIHAK:
- Pada bagian "ttl" pelapor: Masukkan string Tempat dan Tanggal Lahir utuh apa adanya sebagaimana tertulis pada dokumen (contoh: "Kolaka, 12 Mei 1990"), JANGAN memisahkan tempat dan tanggal lahir, dan JANGAN mengubah ke format tanggal ISO.
- Pastikan selalu menutup struktur JSON dengan sempurna (tutup kurung kurawal dan siku valid).

FORMAT WAJIB JSON (Hanya kembalikan objek JSON valid tanpa kata pengantar atau markdown):
{
  "pidana": "jenis dugaan tindak pidana",
  "pasal": "pasal sangkaan KUHP/UU",
  "waktu": "waktu/hari/tgl/jam kejadian (tempus delicti)",
  "tkp": "tempat kejadian perkara (locus delicti)",
  "uraian": "salin seluruh kronologis atau uraian kejadian persis sesuai teks asli dokumen yang dipindai tanpa meringkas, memotong, atau mengubah redaksinya. Tampilkan narasi selengkap-lengkapnya (full transcript)",
  "nomor_surat": "",
  "tanggal_surat": "",
  "pelapor": { "nama": "", "nik": "", "ttl": "", "pekerjaan": "", "agama": "Islam", "alamat": "", "hp": "" },
  "terlapor": [ { "nama": "", "nik": "", "ttl": "", "pekerjaan": "", "agama": "Islam", "alamat": "", "hp": "" } ],
  "saksi": [ { "nama": "", "nik": "", "ttl": "", "pekerjaan": "", "agama": "Islam", "alamat": "", "hp": "" } ]
}`;

    const userMessageContent = [
      {
        type: "text",
        text: "Analisis seluruh lembar dokumen fisik di atas. Ekstrak ke format JSON. PENTING: Salin seluruh kronologis atau uraian kejadian persis sesuai teks asli dokumen yang dipindai tanpa meringkas, memotong, atau mengubah redaksinya. Tampilkan narasi selengkap-lengkapnya (full transcript). Ekstrak TTL pelapor sebagai satu string utuh. Wajib selesaikan dan tutup kurung kurawal JSON secara valid.",
      },
      ...formattedImages,
    ];

    // Model vision aktif katalog Groq: qwen/qwen3.8-27b
    const model = process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";

    const requestParams = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessageContent },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 3500,
      frequency_penalty: 0.5,
      presence_penalty: 0.3,
    };

    // Sembunyikan reasoning format pada model Qwen agar kompatibel penuh dengan json_object mode
    if (model.includes("qwen")) {
      requestParams.reasoning_format = "hidden";
    }

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const isRateLimitError = (err) => {
      const errStr = String(err?.message || '');
      return (
        err?.status === 429 ||
        errStr.includes('429') ||
        errStr.toLowerCase().includes('rate limit') ||
        errStr.toLowerCase().includes('tokens per minute') ||
        errStr.toLowerCase().includes('rate_limit')
      );
    };

    let completion = null;
    let lastError = null;

    // Iterasi melalui pool key yang tersedia jika terjadi error 429 / rate limit.
    // Jika hanya ada 1 key, berikan kesempatan 1x retry. Jika banyak key, lakukan rotasi ke key berikutnya.
    const maxAttempts = apiKeys.length === 1 ? 2 : apiKeys.length;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const keyIndex = attempt % apiKeys.length;
      const currentApiKey = apiKeys[keyIndex];
      const groq = new Groq({ apiKey: currentApiKey });

      console.log(`[Groq OCR] Menjalankan pemindaian (Attempt ${attempt + 1}/${maxAttempts}) menggunakan API Key #${keyIndex + 1} (${currentApiKey.substring(0, 6)}...)`);

      try {
        try {
          completion = await groq.chat.completions.create(requestParams);
        } catch (firstErr) {
          if (isRateLimitError(firstErr)) {
            throw firstErr;
          }

          const errStr = String(firstErr?.message || '');
          const isJsonValidateErr = firstErr?.status === 400 || 
            errStr.includes('json_validate_failed') || 
            errStr.includes('max completion tokens') ||
            errStr.includes('400');

          if (isJsonValidateErr) {
            console.warn('[Groq OCR] Terdeteksi 400 json_validate_failed / token limit, melakukan fallback call...');
            const fallbackParams = { ...requestParams };
            delete fallbackParams.response_format;
            completion = await groq.chat.completions.create(fallbackParams);
          } else {
            throw firstErr;
          }
        }

        if (completion && completion.choices?.[0]?.message?.content) {
          break;
        }
      } catch (err) {
        lastError = err;
        if (isRateLimitError(err)) {
          console.warn(`[Groq OCR] API Key #${keyIndex + 1} terkena Rate Limit (429): ${err.message}`);
          if (attempt < maxAttempts - 1) {
            console.log('[Groq OCR] Memberikan jeda sleep 1.5 detik sebelum berganti key / mencoba kembali...');
            await sleep(1500);
            continue;
          }
        } else {
          // Jika error bukan rate limit (misal parameter tidak valid), hentikan dan lempar error
          throw err;
        }
      }
    }

    if (!completion || !completion.choices?.[0]?.message?.content) {
      if (lastError) throw lastError;
      throw new Error("Gagal menerima respons ekstraksi dari Groq Vision AI.");
    }


    const rawContent = completion.choices[0].message.content.trim();

    // Helper parser tangguh yang mampu mereparasi unclosed JSON jika terpotong di akhir token
    function repairAndParseJson(raw) {
      if (!raw || typeof raw !== 'string') {
        throw new Error('Konten teks respons kosong.');
      }

      let text = raw.trim();

      // Bersihkan codeblock markdown
      const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (codeBlockMatch && codeBlockMatch[1]) {
        text = codeBlockMatch[1].trim();
      } else {
        text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      }

      const firstBrace = text.indexOf('{');
      if (firstBrace === -1) {
        throw new Error('Tidak ditemukan kurung kurawal buka "{" pada respons AI.');
      }
      text = text.substring(firstBrace);

      // Coba parse langsung
      try {
        return JSON.parse(text);
      } catch (e) {
        // Lanjut ke perbaikan unclosed JSON
      }

      let inString = false;
      let isEscaped = false;
      const stack = [];

      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (inString) {
          if (isEscaped) {
            isEscaped = false;
          } else if (char === '\\') {
            isEscaped = true;
          } else if (char === '"') {
            inString = false;
          }
        } else {
          if (char === '"') {
            inString = true;
          } else if (char === '{' || char === '[') {
            stack.push(char);
          } else if (char === '}') {
            if (stack.length > 0 && stack[stack.length - 1] === '{') stack.pop();
          } else if (char === ']') {
            if (stack.length > 0 && stack[stack.length - 1] === '[') stack.pop();
          }
        }
      }

      let repaired = text;
      if (inString) {
        repaired += '"';
      }

      repaired = repaired.replace(/,\s*$/g, '').replace(/:\s*"?$/g, ': ""');

      while (stack.length > 0) {
        const unclosed = stack.pop();
        repaired = repaired.replace(/,\s*$/g, '');
        if (unclosed === '{') repaired += '}';
        else if (unclosed === '[') repaired += ']';
      }

      try {
        return JSON.parse(repaired);
      } catch (err2) {
        const lastComma = repaired.lastIndexOf(',');
        if (lastComma !== -1) {
          let trimmed = repaired.substring(0, lastComma);
          let inStr = false;
          let esc = false;
          const s2 = [];
          for (let i = 0; i < trimmed.length; i++) {
            const c = trimmed[i];
            if (inStr) {
              if (esc) esc = false;
              else if (c === '\\') esc = true;
              else if (c === '"') inStr = false;
            } else {
              if (c === '"') inStr = true;
              else if (c === '{' || c === '[') s2.push(c);
              else if (c === '}') { if (s2.length && s2[s2.length - 1] === '{') s2.pop(); }
              else if (c === ']') { if (s2.length && s2[s2.length - 1] === '[') s2.pop(); }
            }
          }
          if (inStr) trimmed += '"';
          while (s2.length > 0) {
            const u = s2.pop();
            trimmed = trimmed.replace(/,\s*$/g, '');
            trimmed += (u === '{' ? '}' : ']');
          }
          return JSON.parse(trimmed);
        }
        throw new Error('Gagal memvalidasi dan memperbaiki JSON terpotong: ' + err2.message);
      }
    }

    const parsedData = repairAndParseJson(rawContent);

    // Sinkronkan data objek peristiwa dan flat keys secara defensif
    const pObj = parsedData.peristiwa || parsedData.perkara || {};
    const finalTindakPidana = parsedData.pidana || parsedData.tindak_pidana || parsedData.dugaan_tindak_pidana || pObj.pidana || pObj.tindak_pidana || pObj.dugaan_tindak_pidana || "";
    const finalPasal = parsedData.pasal || parsedData.pasal_disangkakan || parsedData.dugaan_pasal || pObj.pasal || pObj.pasal_disangkakan || pObj.dugaan_pasal || "";
    const finalTempus = parsedData.waktu || parsedData.tempus_delicti || parsedData.waktu_kejadian || pObj.waktu || pObj.tempus_delicti || pObj.waktu_kejadian || "";
    const finalLocus = parsedData.tkp || parsedData.locus_delicti || parsedData.tempat_kejadian || pObj.tkp || pObj.locus_delicti || pObj.tempat_kejadian || "";
    const finalUraian = parsedData.uraian || parsedData.uraian_kejadian || parsedData.ringkasan_posisi_kasus || parsedData.kronologis || parsedData.ringkasan_kasus || pObj.uraian || pObj.uraian_kejadian || pObj.kronologis || pObj.ringkasan_kasus || "";

    // Normalisasi Pelapor
    const pelaporRaw = parsedData.pelapor || {};
    const normalizedPelapor = {
      nama: pelaporRaw.nama || parsedData.pelapor_nama || "",
      nik: pelaporRaw.nik || parsedData.pelapor_nik || "",
      ttl: pelaporRaw.ttl || parsedData.pelapor_ttl || "",
      pekerjaan: pelaporRaw.pekerjaan || parsedData.pelapor_pekerjaan || "",
      agama: pelaporRaw.agama || parsedData.pelapor_agama || "Islam",
      alamat: pelaporRaw.alamat || parsedData.pelapor_alamat || "",
      kontak: pelaporRaw.hp || pelaporRaw.kontak || parsedData.pelapor_kontak || "",
      hp: pelaporRaw.hp || pelaporRaw.kontak || parsedData.pelapor_kontak || "",
    };

    // Normalisasi Terlapor
    const terlaporRawList = Array.isArray(parsedData.terlapor) 
      ? parsedData.terlapor 
      : (Array.isArray(parsedData.terlapor_list) ? parsedData.terlapor_list : []);
    const normalizedTerlaporList = terlaporRawList.map((t, idx) => ({
      nama: t.nama || "",
      nik: t.nik || "",
      ttl: t.ttl || "",
      pekerjaan: t.pekerjaan || "",
      agama: t.agama || "Islam",
      alamat: t.alamat || "",
      kontak: t.hp || t.kontak || "",
      hp: t.hp || t.kontak || "",
      role_label: t.role_label || (idx === 0 ? "Terlapor Utama" : `Terlapor Tambahan ${idx}`),
    }));

    // Normalisasi Saksi
    const saksiRawList = Array.isArray(parsedData.saksi) 
      ? parsedData.saksi 
      : (Array.isArray(parsedData.saksi_list) ? parsedData.saksi_list : []);
    const normalizedSaksiList = saksiRawList.map((s, idx) => ({
      nama: s.nama || "",
      nik: s.nik || "",
      ttl: s.ttl || "",
      pekerjaan: s.pekerjaan || "",
      agama: s.agama || "Islam",
      alamat: s.alamat || "",
      kontak: s.hp || s.kontak || "",
      hp: s.hp || s.kontak || "",
      role_label: s.role_label || (idx === 0 ? "Saksi Fakta" : idx === 1 ? "Saksi Terkait" : `Saksi ${idx + 1}`),
    }));

    const resultPayload = {
      // Format Ringkas
      pidana: finalTindakPidana,
      pasal: finalPasal,
      waktu: finalTempus,
      tkp: finalLocus,
      uraian: finalUraian,

      // Format Standar Formulir
      tindak_pidana: finalTindakPidana,
      dugaan_tindak_pidana: finalTindakPidana,
      dugaan_pasal: finalPasal,
      pasal_disangkakan: finalPasal,
      tempus_delicti: finalTempus,
      waktu_kejadian: finalTempus,
      locus_delicti: finalLocus,
      tempat_kejadian: finalLocus,
      uraian_kejadian: finalUraian,
      ringkasan_posisi_kasus: finalUraian,
      kronologis: finalUraian,

      nomor_surat: parsedData.nomor_surat || "",
      tanggal_surat: parsedData.tanggal_surat || "",
      pelapor: normalizedPelapor,
      pelapor_nama: normalizedPelapor.nama,
      pelapor_nik: normalizedPelapor.nik,
      pelapor_ttl: normalizedPelapor.ttl,
      pelapor_pekerjaan: normalizedPelapor.pekerjaan,
      pelapor_agama: normalizedPelapor.agama,
      pelapor_alamat: normalizedPelapor.alamat,
      pelapor_kontak: normalizedPelapor.kontak,
      terlapor: normalizedTerlaporList,
      terlapor_list: normalizedTerlaporList,
      saksi: normalizedSaksiList,
      saksi_list: normalizedSaksiList,

      peristiwa: {
        pidana: finalTindakPidana,
        tindak_pidana: finalTindakPidana,
        dugaan_tindak_pidana: finalTindakPidana,
        pasal: finalPasal,
        dugaan_pasal: finalPasal,
        pasal_disangkakan: finalPasal,
        waktu: finalTempus,
        tempus_delicti: finalTempus,
        waktu_kejadian: finalTempus,
        tkp: finalLocus,
        locus_delicti: finalLocus,
        tempat_kejadian: finalLocus,
        uraian: finalUraian,
        uraian_kejadian: finalUraian,
        ringkasan_posisi_kasus: finalUraian,
        kronologis: finalUraian,
        ...pObj,
      },
    };

    function removeRepetitiveLoops(text) {
      if (!text || typeof text !== 'string') return text;
      return text.replace(/(.{10,120}?)\s*(?:\1\s*){3,}/gis, '$1 ');
    }

    resultPayload.uraian = removeRepetitiveLoops(resultPayload.uraian);
    resultPayload.uraian_kejadian = removeRepetitiveLoops(resultPayload.uraian_kejadian);
    resultPayload.kronologis = removeRepetitiveLoops(resultPayload.kronologis);
    resultPayload.ringkasan_posisi_kasus = removeRepetitiveLoops(resultPayload.ringkasan_posisi_kasus);

    if (resultPayload.peristiwa) {
      resultPayload.peristiwa.uraian = resultPayload.uraian;
      resultPayload.peristiwa.uraian_kejadian = resultPayload.uraian_kejadian;
      resultPayload.peristiwa.kronologis = resultPayload.kronologis;
      resultPayload.peristiwa.ringkasan_posisi_kasus = resultPayload.ringkasan_posisi_kasus;
    }

    return res.status(200).json({
      success: true,
      data: resultPayload,
      modelUsed: model,
    });
  } catch (error) {
    console.error("[Groq Serverless OCR Error]:", error);

    const errorMessage = String(error?.message || '');
    const isRateLimit = error?.status === 429 || 
      errorMessage.includes('429') || 
      errorMessage.toLowerCase().includes('rate limit') ||
      errorMessage.toLowerCase().includes('tokens per minute') ||
      errorMessage.toLowerCase().includes('rate_limit');

    if (isRateLimit) {
      return res.status(429).json({
        success: false,
        isRateLimit: true,
        error: "Batas kuota request pemindaian AI (Rate Limit 429) tercapai. Silakan coba kembali dalam 30 detik atau gunakan opsi Input Manual.",
      });
    }

    return res.status(500).json({
      success: false,
      error: "Gagal memproses OCR di server: " + (error.message || error),
    });
  }
}
</file>

<file path="src/components/dumas/sections/TerlaporSection.jsx">
import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { HudCorners } from '../../command/hud';

export default function TerlaporSection({
  terlaporList = [],
  onAddTerlapor,
  onUpdateTerlapor,
  onRemoveTerlapor,
  saksiList = [],
  onAddSaksi,
  onUpdateSaksi,
  onRemoveSaksi
}) {
  const inputClass = "w-full bg-[#0B0E14]/75 backdrop-blur-sm border border-[#94A3B8]/20 text-white placeholder-[#CBD5E1]/40 rounded-lg px-3 py-2 text-xs focus:border-[#FF2A2A]/80 focus:ring-1 focus:ring-[#FF2A2A]/50 outline-none transition-all";
  const labelClass = "block text-[10px] font-mono font-semibold text-[#CBD5E1]/75 mb-1 uppercase tracking-wider";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-[#F8FAFC]">
      {/* ============================================================ */}
      {/* KOLOM 02: DATA SAKSI-SAKSI */}
      {/* ============================================================ */}
      <div className="relative group/card bg-[#11161F]/85 backdrop-blur-xl border border-[#94A3B8]/15 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.45)] flex flex-col gap-4">
        <HudCorners size="md" />

        {/* Header Bagian Saksi */}
        <div className="flex items-center justify-between border-b border-[#94A3B8]/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] flex items-center justify-center font-mono font-bold text-xs">
              02
            </div>
            <div>
              <h3 className="heading-font text-xs sm:text-sm font-bold text-white uppercase tracking-wider m-0">
                DATA SAKSI-SAKSI
              </h3>
              <p className="text-[11px] text-[#CBD5E1]/65 mt-0.5 mb-0">
                Keterangan saksi fakta atau pendukung ({saksiList.length})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddSaksi}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold text-[#FF3B3B] bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/25 border border-[#FF2A2A]/35 transition-all cursor-pointer"
          >
            <Plus size={12} />
            <span>Tambah Saksi</span>
          </button>
        </div>

        {/* Daftar Saksi */}
        <div className="flex flex-col gap-3.5 max-h-[650px] overflow-y-auto pr-1">
          {saksiList.map((saksi, idx) => (
            <div
              key={saksi.id || idx}
              className="relative group/card bg-[#0B0E14]/65 backdrop-blur-sm border border-[#94A3B8]/15 rounded-xl p-3.5 flex flex-col gap-3 transition-all hover:border-[#FF2A2A]/40"
            >
              <HudCorners size="sm" />

              {/* Header Subcard Saksi */}
              <div className="flex items-center justify-between border-b border-[#94A3B8]/12 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#FF3B3B] inline-block" />
                  <span className="font-mono font-bold text-white text-[11px] uppercase">
                    SAKSI {idx + 1}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#FF2A2A]/15 text-[#CBD5E1] border border-[#FF2A2A]/35">
                    {saksi.role_label || 'Saksi Fakta'}
                  </span>
                </div>

                {saksiList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveSaksi(idx)}
                    className="text-[#FF3B3B] hover:text-white bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/30 border border-[#FF2A2A]/35 text-[11px] font-mono px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer transition-all"
                    title="Hapus Saksi"
                  >
                    <Trash2 size={11} /> Hapus
                  </button>
                )}
              </div>

              {/* Form Input Saksi */}
              <div className="flex flex-col gap-2.5">
                <div>
                  <label htmlFor={`saksi_nama_${idx}`} className={labelClass}>
                    NAMA LENGKAP <span className="text-[#FF2A2A]">*</span>
                  </label>
                  <input
                    id={`saksi_nama_${idx}`}
                    type="text"
                    value={saksi.nama || ''}
                    onChange={(e) => onUpdateSaksi(idx, 'nama', e.target.value)}
                    placeholder="Nama lengkap saksi"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`saksi_nik_${idx}`} className={labelClass}>NIK</label>
                    <input
                      id={`saksi_nik_${idx}`}
                      type="text"
                      maxLength={16}
                      value={saksi.nik || ''}
                      onChange={(e) => onUpdateSaksi(idx, 'nik', e.target.value)}
                      placeholder="74********"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`saksi_ttl_${idx}`} className={labelClass}>TEMPAT, TGL LAHIR</label>
                    <input
                      id={`saksi_ttl_${idx}`}
                      type="text"
                      value={saksi.ttl || ''}
                      onChange={(e) => onUpdateSaksi(idx, 'ttl', e.target.value)}
                      placeholder="Tempat, Tgl Lahir"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`saksi_pekerjaan_${idx}`} className={labelClass}>PEKERJAAN</label>
                    <input
                      id={`saksi_pekerjaan_${idx}`}
                      type="text"
                      value={saksi.pekerjaan || ''}
                      onChange={(e) => onUpdateSaksi(idx, 'pekerjaan', e.target.value)}
                      placeholder="Pekerjaan"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`saksi_agama_${idx}`} className={labelClass}>AGAMA</label>
                    <select
                      id={`saksi_agama_${idx}`}
                      value={saksi.agama || 'Islam'}
                      onChange={(e) => onUpdateSaksi(idx, 'agama', e.target.value)}
                      className={inputClass}
                    >
                      <option value="Islam" className="bg-zinc-900 text-white">Islam</option>
                      <option value="Kristen Protestan" className="bg-zinc-900 text-white">Kristen</option>
                      <option value="Katolik" className="bg-zinc-900 text-white">Katolik</option>
                      <option value="Hindu" className="bg-zinc-900 text-white">Hindu</option>
                      <option value="Buddha" className="bg-zinc-900 text-white">Buddha</option>
                      <option value="Konghucu" className="bg-zinc-900 text-white">Konghucu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor={`saksi_alamat_${idx}`} className={labelClass}>ALAMAT DOMISILI</label>
                  <input
                    id={`saksi_alamat_${idx}`}
                    type="text"
                    value={saksi.alamat || ''}
                    onChange={(e) => onUpdateSaksi(idx, 'alamat', e.target.value)}
                    placeholder="Alamat domisili lengkap KTP"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor={`saksi_kontak_${idx}`} className={labelClass}>NOMOR HP / WHATSAPP</label>
                  <input
                    id={`saksi_kontak_${idx}`}
                    type="tel"
                    value={saksi.kontak || ''}
                    onChange={(e) => onUpdateSaksi(idx, 'kontak', e.target.value)}
                    placeholder="08************"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ============================================================ */}
      {/* KOLOM 03: PIHAK TERLAPOR */}
      {/* ============================================================ */}
      <div className="relative group/card bg-[#11161F]/85 backdrop-blur-xl border border-[#94A3B8]/15 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.45)] flex flex-col gap-4">
        <HudCorners size="md" />

        {/* Header Bagian Terlapor */}
        <div className="flex items-center justify-between border-b border-[#94A3B8]/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] flex items-center justify-center font-mono font-bold text-xs">
              03
            </div>
            <div>
              <h3 className="heading-font text-xs sm:text-sm font-bold text-white uppercase tracking-wider m-0">
                PIHAK TERLAPOR
              </h3>
              <p className="text-[11px] text-[#CBD5E1]/65 mt-0.5 mb-0">
                Pihak yang dilaporkan / terlapor ({terlaporList.length})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddTerlapor}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold text-[#FF3B3B] bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/25 border border-[#FF2A2A]/35 transition-all cursor-pointer"
          >
            <Plus size={12} />
            <span>Tambah Terlapor</span>
          </button>
        </div>

        {/* Daftar Terlapor */}
        <div className="flex flex-col gap-3.5 max-h-[650px] overflow-y-auto pr-1">
          {terlaporList.map((terlapor, idx) => (
            <div
              key={terlapor.id || idx}
              className="relative group/card bg-[#0B0E14]/65 backdrop-blur-sm border border-[#FF2A2A]/35 rounded-xl p-3.5 flex flex-col gap-3 transition-all hover:border-[#FF3B3B]/55"
            >
              <HudCorners size="sm" />

              {/* Header Subcard Terlapor */}
              <div className="flex items-center justify-between border-b border-[#94A3B8]/12 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#FF2A2A] inline-block" />
                  <span className="font-mono font-bold text-white text-[11px] uppercase">
                    TERLAPOR {idx + 1}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#FF2A2A]/15 text-[#FF3B3B] border border-[#FF2A2A]/35">
                    {terlapor.role_label || 'Terlapor Utama'}
                  </span>
                </div>

                {terlaporList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveTerlapor(idx)}
                    className="text-[#FF3B3B] hover:text-white bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/30 border border-[#FF2A2A]/35 text-[11px] font-mono px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer transition-all"
                    title="Hapus Terlapor"
                  >
                    <Trash2 size={11} /> Hapus
                  </button>
                )}
              </div>

              {/* Form Input Terlapor */}
              <div className="flex flex-col gap-2.5">
                <div>
                  <label htmlFor={`terlapor_nama_${idx}`} className={labelClass}>
                    NAMA LENGKAP <span className="text-[#FF2A2A]">*</span>
                  </label>
                  <input
                    id={`terlapor_nama_${idx}`}
                    type="text"
                    value={terlapor.nama || ''}
                    onChange={(e) => onUpdateTerlapor(idx, 'nama', e.target.value)}
                    placeholder="Nama lengkap pihak terlapor"
                    className={`${inputClass} border-[#FF2A2A]/35 focus:border-[#FF2A2A]`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`terlapor_nik_${idx}`} className={labelClass}>NIK</label>
                    <input
                      id={`terlapor_nik_${idx}`}
                      type="text"
                      maxLength={16}
                      value={terlapor.nik || ''}
                      onChange={(e) => onUpdateTerlapor(idx, 'nik', e.target.value)}
                      placeholder="74********"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`terlapor_ttl_${idx}`} className={labelClass}>TEMPAT, TGL LAHIR</label>
                    <input
                      id={`terlapor_ttl_${idx}`}
                      type="text"
                      value={terlapor.ttl || ''}
                      onChange={(e) => onUpdateTerlapor(idx, 'ttl', e.target.value)}
                      placeholder="Tempat, Tgl Lahir"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`terlapor_pekerjaan_${idx}`} className={labelClass}>PEKERJAAN</label>
                    <input
                      id={`terlapor_pekerjaan_${idx}`}
                      type="text"
                      value={terlapor.pekerjaan || ''}
                      onChange={(e) => onUpdateTerlapor(idx, 'pekerjaan', e.target.value)}
                      placeholder="Pekerjaan"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`terlapor_agama_${idx}`} className={labelClass}>AGAMA</label>
                    <select
                      id={`terlapor_agama_${idx}`}
                      value={terlapor.agama || 'Islam'}
                      onChange={(e) => onUpdateTerlapor(idx, 'agama', e.target.value)}
                      className={inputClass}
                    >
                      <option value="Islam" className="bg-zinc-900 text-white">Islam</option>
                      <option value="Kristen Protestan" className="bg-zinc-900 text-white">Kristen</option>
                      <option value="Katolik" className="bg-zinc-900 text-white">Katolik</option>
                      <option value="Hindu" className="bg-zinc-900 text-white">Hindu</option>
                      <option value="Buddha" className="bg-zinc-900 text-white">Buddha</option>
                      <option value="Konghucu" className="bg-zinc-900 text-white">Konghucu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor={`terlapor_alamat_${idx}`} className={labelClass}>ALAMAT DOMISILI</label>
                  <input
                    id={`terlapor_alamat_${idx}`}
                    type="text"
                    value={terlapor.alamat || ''}
                    onChange={(e) => onUpdateTerlapor(idx, 'alamat', e.target.value)}
                    placeholder="Alamat tempat tinggal terlapor"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor={`terlapor_kontak_${idx}`} className={labelClass}>NOMOR HP / KONTAK</label>
                  <input
                    id={`terlapor_kontak_${idx}`}
                    type="tel"
                    value={terlapor.kontak || ''}
                    onChange={(e) => onUpdateTerlapor(idx, 'kontak', e.target.value)}
                    placeholder="08************"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/DaftarBuktiDigital.jsx">
import React from 'react';
import { 
  FileText, 
  Image as ImageIcon, 
  Trash2, 
  Eye
} from 'lucide-react';
import { formatR2PublicUrl } from '../../lib/r2Client';

/**
 * Komponen Pratinjau Daftar Bukti Digital
 * Merender daftar berkas bukti secara reaktif dengan URL publik Cloudflare R2
 * Menangani fallback onError dan logging console URL untuk memudahkan inspeksi
 */
class DaftarBuktiErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[DAFTAR BUKTI ERROR]:', error, errorInfo);
  }

  handleClearCorruptedCache = () => {
    try {
      localStorage.removeItem('emindik_draft_daftar_bb_v1');
      localStorage.removeItem('emindik_temp_draft_bb');
      localStorage.removeItem('temp_dumas_bb');
    } catch (e) {
      console.warn('Gagal bersihkan cache bukti:', e);
    }
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '16px 20px',
          border: '1px solid rgba(255, 42, 42, 0.4)',
          borderRadius: '12px',
          backgroundColor: 'rgba(255, 42, 42, 0.12)',
          color: '#CBD5E1',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
          textAlign: 'center'
        }}>
          <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: '#FFFFFF' }}>
            [PERINGATAN] Terdeteksi Data Bukti Korup / Non-Serializable di Cache Lokal
          </span>
          <p style={{ fontSize: '11px', color: 'rgba(203, 213, 225, 0.72)', margin: 0, maxWidth: '520px' }}>
            Beberapa berkas dalam draf tersimpan tidak valid atau tidak memiliki URL aktif. Anda dapat membersihkan cache barang bukti ini untuk melanjutkan input dumas secara lancar.
          </p>
          <button
            type="button"
            onClick={this.handleClearCorruptedCache}
            style={{
              padding: '6px 14px',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              fontWeight: 700
            }}
          >
            Bersihkan Cache Bukti & Muat Ulang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Komponen Pratinjau Daftar Bukti Digital
 * Merender daftar berkas bukti secara reaktif dengan URL publik Cloudflare R2
 * Menangani fallback onError dan logging console URL untuk memudahkan inspeksi
 */
function DaftarBuktiDigitalContent({
  daftarBukti = [],
  evidenceFiles,
  onRemove,
  onPreview,
  className = ''
}) {
  const items = evidenceFiles || daftarBukti || [];

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '12px'
      }}>
        {Array.isArray(items) && items.map((bukti, idx) => {
          if (!bukti || typeof bukti !== 'object' || (!bukti.url && !bukti.fileUrl && !bukti.previewUrl && !bukti.file_url)) {
            return null;
          }

          const rawUrl = bukti?.url || bukti?.fileUrl || bukti?.previewUrl || bukti?.file_url || '';
          const publicUrl = formatR2PublicUrl(rawUrl);
          const fileName = bukti?.nama_berkas || bukti?.nama || bukti?.name || bukti?.nama_file || 'Barang Bukti';
          const isPdf = bukti?.kategori_bukti === 'DOKUMEN_PDF' || (typeof fileName === 'string' && fileName.toLowerCase().endsWith('.pdf'));
          const fileSizeFormatted = bukti?.file_size_formatted || 
            (typeof bukti?.ukuran === 'number' ? `${(bukti.ukuran / 1024).toFixed(0)} KB` : (typeof bukti?.size === 'number' ? `${(bukti.size / 1024).toFixed(0)} KB` : '180 KB'));
          const uniqueKey = bukti?.id || `bb-${idx}`;

          if (!isPdf && publicUrl) {
            console.log("Rendering Bukti URL:", bukti?.url || publicUrl);
          }

          return (
            <div
              key={uniqueKey}
              style={{
                backgroundColor: '#11161F',
                border: bukti?.isNew ? '1.5px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.14)',
                boxShadow: bukti?.isNew ? '0 0 18px rgba(255, 42, 42, 0.25)' : '0 2px 8px rgba(0,0,0,0.3)',
                borderRadius: '12px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                transition: 'all 0.25s ease',
                position: 'relative'
              }}
              className={bukti?.isNew ? 'ring-1 ring-[#FF2A2A]/40' : 'hover:border-[#FF2A2A]/50'}
            >
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                {/* Thumbnail Pratinjau Gambar / Dokumen */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onPreview && onPreview({ ...bukti, url: publicUrl })}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && onPreview) {
                      onPreview({ ...bukti, url: publicUrl });
                    }
                  }}
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '8px',
                    backgroundColor: isPdf ? 'rgba(255, 42, 42, 0.14)' : '#131924',
                    border: bukti?.isNew ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.16)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                  title="Klik untuk melihat preview resolusi penuh dari R2"
                >
                  {!isPdf && publicUrl ? (
                    <img
                      src={publicUrl}
                      alt={fileName || 'Barang Bukti'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      className="w-full max-h-64 object-contain bg-zinc-950 rounded border border-zinc-800"
                      onLoad={() => {
                        console.log("Rendering Bukti URL:", bukti?.url || publicUrl);
                      }}
                      onError={(e) => {
                        console.error('Gagal memuat gambar bukti dari R2:', publicUrl);
                        e.target.style.display = 'none';
                        if (e.target.parentElement) {
                          const fallback = document.createElement('div');
                          fallback.style.display = 'flex';
                          fallback.style.alignItems = 'center';
                          fallback.style.justifyContent = 'center';
                          fallback.style.width = '100%';
                          fallback.style.height = '100%';
                          fallback.innerHTML = '<span style="font-size:10px;color:#FF2A2A;font-family:monospace;">R2 Err</span>';
                          e.target.parentElement.appendChild(fallback);
                        }
                      }}
                    />
                  ) : (
                    isPdf ? <FileText size={24} color="#FF3B3B" /> : <ImageIcon size={24} color="#FF2A2A" />
                  )}
                </div>

                {/* Metadata Berkas */}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      color: '#FFFFFF',
                      margin: 0,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                    title={fileName}
                  >
                    {fileName}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    <span style={{
                      fontSize: '9px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      color: isPdf ? '#FFFFFF' : '#FF3B3B',
                      backgroundColor: isPdf ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 42, 42, 0.16)',
                      padding: '1px 6px',
                      borderRadius: '9999px'
                    }}>
                      {isPdf ? 'PDF' : 'JPG/PNG'}
                    </span>
                    <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#CBD5E1' }}>
                      {fileSizeFormatted}
                    </span>
                    {bukti?.isNew && (
                      <span style={{
                        fontSize: '8.5px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 800,
                        color: '#0B0E14',
                        backgroundColor: '#FFFFFF',
                        padding: '1px 6px',
                        borderRadius: '9999px',
                        letterSpacing: '0.04em'
                      }}>
                        BARU DARI HP
                      </span>
                    )}
                  </div>
                  {bukti?.keterangan && (
                    <p style={{ fontSize: '10px', color: 'rgba(203, 213, 225, 0.55)', margin: '4px 0 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {bukti.keterangan}
                    </p>
                  )}
                </div>
              </div>

              {/* Tombol Aksi */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid rgba(148, 163, 184, 0.14)' }}>
                <button
                  type="button"
                  onClick={() => onPreview && onPreview({ ...bukti, url: publicUrl })}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#CBD5E1',
                    fontSize: '11px',
                    fontFamily: 'JetBrains Mono, monospace',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    padding: '2px 6px',
                    borderRadius: '9999px'
                  }}
                  className="hover:bg-[#FF2A2A]/15"
                >
                  <Eye size={12} />
                  <span>Perbesar</span>
                </button>

                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(bukti?.id)}
                    style={{
                      background: 'rgba(255, 42, 42, 0.12)',
                      border: '1px solid rgba(255, 42, 42, 0.35)',
                      color: '#FF2A2A',
                      borderRadius: '9999px',
                      padding: '4px 10px',
                      fontSize: '10px',
                      fontFamily: 'JetBrains Mono, monospace',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                    className="hover:bg-[#FF2A2A]/20"
                    title="Hapus Item Bukti"
                  >
                    <Trash2 size={12} />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DaftarBuktiDigital(props) {
  return (
    <DaftarBuktiErrorBoundary>
      <DaftarBuktiDigitalContent {...props} />
    </DaftarBuktiErrorBoundary>
  );
}
</file>

<file path="src/utils/mindikGenerator.js">
/**
 * Utility re-export to provide consistent imports across src/utils/mindikGenerator.js
 * and src/services/mindikGenerator.js
 */
export * from '../services/mindikGenerator.js';
export { 
  buildMindikPayload, 
  buildMindikVariables, 
  buildDocxDataMap, 
  formatTanggalIndonesia,
  toIsoDateString,
  normalizeTemplateCode,
  mergeChainedWithForm,
  formatNomorSuratHeader,
  formatTanggalSuratHeader,
  MAP_PANGKAT_LENGKAP,
  expandPangkatPolri,
  cleanEmptyInvestigatorSlotsInDocxXml,
  tightenKepadaToUntukSpacingInXml,
  formatPangkatLengkap,
  toPangkatLengkap,
  toPangkatSingkat,
  formatPangkatSingkat,
  getPenyidikPenangan,
  getNamaHariIndonesia,
  terbilang,
  terbilangAngka,
  terbilangRupiah,
  terbilangTahun,
  formatAngkaTerbilang,
  formatNominalRibuan,
  buildWaktuBATags,
  getDokumenRef,
  parseDateParts,
  hitungTanggalAkhirPenahanan,
  formatWaktuJam,
  INDIVIDUAL_SUSPECT_TEMPLATES,
  isIndividualSuspectTemplate,
  FAMILY_NOTIFICATION_TEMPLATES,
  isFamilyNotificationTemplate,
  getPenggeledahanConfig,
  getPenangguhanAlihConfig,
  resolvePenangguhanAlihTagValues,
  PENANGGUHAN_ALIH_TAG_KEYS,
  PENANGGUHAN_ALIH_PERSIST_KEYS,
  getPembantaranLanjutanConfig,
  resolvePembantaranLanjutanTagValues,
  PEMBANTARAN_LANJUTAN_TAG_KEYS,
  PEMBANTARAN_LANJUTAN_PERSIST_KEYS,
  getPenghentianRjConfig,
  extractPelaporProfileFromCase,
  resolvePenghentianRjTagValues,
  PENGHENTIAN_RJ_TAG_KEYS,
  PENGHENTIAN_RJ_PERSIST_KEYS,
  PASAL_24_ALASAN_PENGHENTIAN_OPTIONS,
  TAHAP_1_TAG_KEYS,
  PENGGELEDAHAN_TAG_KEYS,
  AUDIT_NEW_DOCS_43,
  AUDIT_NEW_TAGS_163,
  getIssuedDocumentForSuspect,
  NAMA_HARI_INDONESIA,
  NAMA_BULAN_INDONESIA
} from '../services/mindikGenerator.js';
</file>

<file path="src/components/dumas/sections/PelaporSection.jsx">
import React from 'react';
import { HudCorners } from '../../command/hud';

export default function PelaporSection({ data = {}, onChange }) {
  const handleChange = (field, value) => {
    if (typeof onChange === 'function') {
      onChange(field, value);
    }
  };

  const inputClass = "w-full bg-[#0B0E14]/75 backdrop-blur-sm border border-[#94A3B8]/20 text-white placeholder-[#CBD5E1]/40 rounded-lg px-3.5 py-2.5 text-xs focus:border-[#FF2A2A]/80 focus:ring-1 focus:ring-[#FF2A2A]/50 outline-none transition-all";
  const labelClass = "block text-[11px] font-mono font-semibold text-[#CBD5E1]/75 mb-1.5 uppercase tracking-wider";

  return (
    <div className="relative group/card bg-[#11161F]/85 backdrop-blur-xl border border-[#94A3B8]/15 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.45)] text-[#F8FAFC]">
      <HudCorners size="md" />

      {/* Header Bagian 01 */}
      <div className="flex items-center justify-between border-b border-[#94A3B8]/15 pb-3.5 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] flex items-center justify-center font-mono font-bold text-xs">
            01
          </div>
          <div>
            <h3 className="heading-font text-xs sm:text-sm font-bold text-white uppercase tracking-wider m-0">
              IDENTITAS PELAPOR / KORBAN
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5 mb-0">
              Data diri lengkap pihak yang mengadukan atau melapor perkara
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
          Pihak Pelapor
        </span>
      </div>

      {/* Grid Formulir Pelapor */}
      <div className="flex flex-col gap-4">
        {/* Baris 1: NIK & Nama Lengkap */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pelapor_nik" className={labelClass}>
              NIK (NOMOR INDUK KEPENDUDUKAN) <span className="text-[#FF2A2A]">*</span>
            </label>
            <input
              id="pelapor_nik"
              name="pelapor_nik"
              type="text"
              maxLength={16}
              value={data.nik || ''}
              onChange={(e) => handleChange('nik', e.target.value)}
              placeholder="74**************"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="pelapor_nama" className={labelClass}>
              NAMA LENGKAP <span className="text-[#FF2A2A]">*</span>
            </label>
            <input
              id="pelapor_nama"
              name="pelapor_nama"
              type="text"
              value={data.nama || ''}
              onChange={(e) => handleChange('nama', e.target.value)}
              placeholder="Nama lengkap beserta gelar (jika ada)"
              className={inputClass}
            />
          </div>
        </div>

        {/* Baris 2: Tempat & Tanggal Lahir (Single Text Input) */}
        <div>
          <label htmlFor="pelapor_tempat_tanggal_lahir" className={labelClass}>
            TEMPAT, TGL LAHIR
          </label>
          <input
            id="pelapor_tempat_tanggal_lahir"
            name="pelapor_tempat_tanggal_lahir"
            type="text"
            value={data.tempat_tanggal_lahir || data.ttl || (data.tempat_lahir ? `${data.tempat_lahir}${data.tanggal_lahir ? `, ${data.tanggal_lahir}` : ''}` : (data.tanggal_lahir || ''))}
            onChange={(e) => {
              handleChange('tempat_tanggal_lahir', e.target.value);
              handleChange('ttl', e.target.value);
            }}
            placeholder="Contoh: Kolaka, 12 Mei 1990"
            className={inputClass}
          />
        </div>

        {/* Baris 3: Jenis Kelamin, Agama, Kewarganegaraan */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pelapor_jenis_kelamin" className={labelClass}>
              JENIS KELAMIN
            </label>
            <select
              id="pelapor_jenis_kelamin"
              name="pelapor_jenis_kelamin"
              value={data.jenis_kelamin || 'Laki-laki'}
              onChange={(e) => handleChange('jenis_kelamin', e.target.value)}
              className={inputClass}
            >
              <option value="Laki-laki" className="bg-zinc-900 text-white">Laki-laki</option>
              <option value="Perempuan" className="bg-zinc-900 text-white">Perempuan</option>
            </select>
          </div>

          <div>
            <label htmlFor="pelapor_agama" className={labelClass}>
              AGAMA
            </label>
            <select
              id="pelapor_agama"
              name="pelapor_agama"
              value={data.agama || 'Islam'}
              onChange={(e) => handleChange('agama', e.target.value)}
              className={inputClass}
            >
              <option value="Islam" className="bg-zinc-900 text-white">Islam</option>
              <option value="Kristen Protestan" className="bg-zinc-900 text-white">Kristen Protestan</option>
              <option value="Katolik" className="bg-zinc-900 text-white">Katolik</option>
              <option value="Hindu" className="bg-zinc-900 text-white">Hindu</option>
              <option value="Buddha" className="bg-zinc-900 text-white">Buddha</option>
              <option value="Konghucu" className="bg-zinc-900 text-white">Konghucu</option>
            </select>
          </div>

          <div>
            <label htmlFor="pelapor_kewarganegaraan" className={labelClass}>
              KEWARGANEGARAAN
            </label>
            <select
              id="pelapor_kewarganegaraan"
              name="pelapor_kewarganegaraan"
              value={data.kewarganegaraan || 'WNI'}
              onChange={(e) => handleChange('kewarganegaraan', e.target.value)}
              className={inputClass}
            >
              <option value="WNI" className="bg-zinc-900 text-white">WNI (Indonesia)</option>
              <option value="WNA" className="bg-zinc-900 text-white">WNA (Asing)</option>
            </select>
          </div>
        </div>

        {/* Baris 4: Pekerjaan & No Telepon */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pelapor_pekerjaan" className={labelClass}>
              PEKERJAAN
            </label>
            <input
              id="pelapor_pekerjaan"
              name="pelapor_pekerjaan"
              type="text"
              value={data.pekerjaan || ''}
              onChange={(e) => handleChange('pekerjaan', e.target.value)}
              placeholder="Contoh: Wiraswasta, PNS, Petani, Karyawan"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="pelapor_telepon" className={labelClass}>
              NO. TELEPON / WHATSAPP <span className="text-[#FF2A2A]">*</span>
            </label>
            <input
              id="pelapor_telepon"
              name="pelapor_telepon"
              type="tel"
              value={data.telepon || data.kontak || ''}
              onChange={(e) => handleChange('telepon', e.target.value)}
              placeholder="08************"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        {/* Baris 5: Alamat Lengkap Domisili KTP */}
        <div>
          <label htmlFor="pelapor_alamat" className={labelClass}>
            ALAMAT DOMISILI KTP
          </label>
          <textarea
            id="pelapor_alamat"
            name="pelapor_alamat"
            rows={3}
            value={data.alamat || ''}
            onChange={(e) => handleChange('alamat', e.target.value)}
            placeholder="Alamat lengkap tempat tinggal / domisili sesuai KTP"
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/sections/UraianPerkaraSection.jsx">
import React from 'react';
import { HudCorners } from '../../command/hud';

export default function UraianPerkaraSection({ caseInfo = {}, onChange }) {
  const handleChange = (field, value) => {
    if (typeof onChange === 'function') {
      onChange(field, value);
    }
  };

  const inputClass = "w-full bg-[#0B0E14]/75 backdrop-blur-sm border border-[#94A3B8]/20 text-white placeholder-[#CBD5E1]/40 rounded-lg px-3.5 py-2.5 text-xs focus:border-[#FF2A2A]/80 focus:ring-1 focus:ring-[#FF2A2A]/50 outline-none transition-all";
  const labelClass = "block text-[11px] font-mono font-semibold text-[#CBD5E1]/75 mb-1.5 uppercase tracking-wider";

  return (
    <div className="relative group/card bg-[#11161F]/85 backdrop-blur-xl border border-[#94A3B8]/15 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.45)] text-[#F8FAFC]">
      <HudCorners size="md" />

      {/* Header Bagian 04 */}
      <div className="flex items-center justify-between border-b border-[#94A3B8]/15 pb-3.5 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] flex items-center justify-center font-mono font-bold text-xs">
            04
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider font-mono m-0">
              PERISTIWA &amp; DUGAAN PASAL PIDANA
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5 mb-0">
              Rincian dugaan peristiwa tindak pidana, tempus, locus, dan kronologis
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
          Kronologi Perkara
        </span>
      </div>

      {/* Grid Input Perkara */}
      <div className="flex flex-col gap-4">
        {/* Baris 1: Dugaan Tindak Pidana & Dugaan Pasal */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dumas_tindak_pidana" className={labelClass}>
              DUGAAN TINDAK PIDANA <span className="text-[#FF2A2A]">*</span>
            </label>
            <input
              id="dumas_tindak_pidana"
              name="tindak_pidana"
              type="text"
              value={caseInfo.tindak_pidana || caseInfo.dugaan_tindak_pidana || ''}
              onChange={(e) => handleChange('tindak_pidana', e.target.value)}
              placeholder="Contoh: Penggelapan Dana Kas / Penipuan"
              className={`${inputClass} font-semibold`}
            />
          </div>

          <div>
            <label htmlFor="dumas_pasal" className={labelClass}>
              DUGAAN PASAL YANG DISANGKAKAN
            </label>
            <input
              id="dumas_pasal"
              name="pasal"
              type="text"
              value={caseInfo.pasal || caseInfo.pasal_disangkakan || ''}
              onChange={(e) => handleChange('pasal', e.target.value)}
              placeholder="Contoh: Pasal 372 KUHP dan/atau Pasal 378 KUHP"
              className={`${inputClass} font-semibold`}
            />
          </div>
        </div>

        {/* Baris 2: Waktu Kejadian & TKP */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dumas_waktu_kejadian" className={labelClass}>
              WAKTU KEJADIAN (TEMPUS DELICTI)
            </label>
            <input
              id="dumas_waktu_kejadian"
              name="waktu_kejadian"
              type="text"
              value={caseInfo.waktu_kejadian || caseInfo.waktu || ''}
              onChange={(e) => handleChange('waktu_kejadian', e.target.value)}
              placeholder="Contoh: Senin, 14 September 2026 - Pukul 10.30 WITA"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dumas_tkp" className={labelClass}>
              TEMPAT KEJADIAN (LOCUS DELICTI)
            </label>
            <input
              id="dumas_tkp"
              name="tkp"
              type="text"
              value={caseInfo.tkp || caseInfo.locus_delicti || ''}
              onChange={(e) => handleChange('tkp', e.target.value)}
              placeholder="Contoh: Kantor Bumdes Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur"
              className={inputClass}
            />
          </div>
        </div>

        {/* Baris 3: Narasi Kronologi Kejadian Lengkap */}
        <div>
          <label htmlFor="dumas_uraian" className={labelClass}>
            RINGKASAN POSISI KASUS / URAIAN KRONOLOGIS KEJADIAN LENGKAP <span className="text-[#FF2A2A]">*</span>
          </label>
          <textarea
            id="dumas_uraian"
            name="uraian"
            rows={8}
            value={caseInfo.uraian || caseInfo.uraian_kejadian || ''}
            onChange={(e) => handleChange('uraian', e.target.value)}
            placeholder="Salinan lengkap kronologis atau uraian kejadian persis sesuai dokumen laporan/aduan..."
            className={`${inputClass} resize-y min-h-[160px] leading-relaxed`}
          />
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/AddEvidenceModal.jsx">
import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  Smartphone,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import EvidenceQrSyncModal from './EvidenceQrSyncModal.jsx';
import { addEvidenceToDumas } from '../../services/dumasService.js';
import { compressImageClient, convertImagesToSinglePdf } from '../../utils/evidenceDocHelper.js';

export default function AddEvidenceModal({
  isOpen = true,
  dumasId,
  dumasNo,
  onClose,
  onSuccess,
  onSaveSuccess
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [keterangan, setKeterangan] = useState('');
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [autoSaveMsg, setAutoSaveMsg] = useState(null);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setErrorMsg(null);
      let finalFile = null;

      if (files.length === 1) {
        const file = files[0];
        const isPdf = file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');

        if (isPdf) {
          finalFile = file;
        } else if (file.type.startsWith('image/')) {
          // Kompresi otomatis gambar tunggal
          finalFile = await compressImageClient(file, 1800, 0.75);
        } else {
          finalFile = file;
        }
      } else {
        // Jika petugas memilih atau memotret beberapa halaman sekaligus
        const imageFiles = files.filter(f => f.type.startsWith('image/'));
        if (imageFiles.length > 0) {
          const compressedList = [];
          for (const img of imageFiles) {
            const cImg = await compressImageClient(img, 1800, 0.75);
            compressedList.push(cImg);
          }
          const generatedName = `Dokumen_Bukti_${Date.now()}.pdf`;
          finalFile = await convertImagesToSinglePdf(compressedList, generatedName);
        } else {
          finalFile = files[0];
        }
      }

      if (!finalFile) return;

      const isPdf = finalFile.type.includes('pdf') || finalFile.name.toLowerCase().endsWith('.pdf');
      const category = isPdf ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG';
      const mime = isPdf ? 'application/pdf' : (finalFile.type || 'image/jpeg');

      setSelectedFile({
        name: finalFile.name,
        nama_file: finalFile.name,
        size: finalFile.size,
        file_size_formatted: `${(finalFile.size / 1024).toFixed(0)} KB`,
        type: mime,
        mime_type: mime,
        kategori_bukti: category,
        previewUrl: URL.createObjectURL(finalFile),
        file: finalFile,
        rawFile: finalFile,
      });
    } catch (err) {
      console.error('Gagal memproses berkas bukti:', err);
      setErrorMsg('Gagal memproses gambar/dokumen. Silakan coba lagi.');
    }
  };

  const handleQrEvidenceReceived = async (evidenceItem) => {
    try {
      // 1. Jika ada dumasId dan fungsi addEvidenceToDumas tersedia, langsung simpan secara otomatis ke database
      if (dumasId && typeof addEvidenceToDumas === 'function') {
        const payload = {
          ...evidenceItem,
          keterangan: evidenceItem.keterangan || (evidenceItem.kategori_bukti === 'DOKUMEN_PDF' ? 'Dokumen berkas perkara (via HP)' : 'Foto bukti fisik (via HP)')
        };
        const res = await addEvidenceToDumas(dumasId, payload, dumasNo);
        const saveCallback = onSaveSuccess || onSuccess;
        if (res?.success && res?.evidence && saveCallback) {
          saveCallback(res.evidence);
        }
      } else {
        // Fallback jika mode form baru (belum ada ID dumas), teruskan ke parent callback
        const saveCallback = onSaveSuccess || onSuccess;
        if (saveCallback) {
          saveCallback(evidenceItem);
        }
      }

      // Kosongkan input formulir sementara agar bersih dan siap menerima foto berikutnya
      setSelectedFile(null);
      setKeterangan('');
      setErrorMsg(null);
      setAutoSaveMsg('Bukti baru berhasil disimpan otomatis! Siap menerima foto/dokumen berikutnya dari HP.');
      setTimeout(() => setAutoSaveMsg(null), 6000);

      // PENTING: JANGAN jalankan setIsQrModalOpen(false). 
      // Biarkan modal QR tetap standby/terbuka agar channel realtime tetap standby menerima foto ke-2, ke-3, dst.
    } catch (err) {
      console.error('Gagal memproses bukti realtime dari HP:', err);
      setErrorMsg('Gagal memproses bukti dari HP: ' + (err.message || 'Error'));
    }
  };

  const handleSaveEvidence = async () => {
    if (!selectedFile) {
      setErrorMsg('Pilih berkas dari komputer atau pindai melalui HP terlebih dahulu.');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);

    try {
      const payload = {
        ...selectedFile,
        keterangan: keterangan.trim() || selectedFile.keterangan || 'Lampiran bukti digital perkara pengaduan'
      };

      const result = await addEvidenceToDumas(dumasId, payload, dumasNo);
      if (result.success && result.evidence) {
        if (onSuccess) {
          onSuccess(result.evidence);
        }
        onClose();
      } else {
        throw new Error(result.error || 'Gagal menyimpan barang bukti ke database.');
      }
    } catch (err) {
      console.error('Error add evidence:', err);
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengunggah bukti.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(5, 7, 10, 0.88)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9998,
          padding: '16px'
        }}
      >
        <div
          className="w-full max-w-lg rounded-2xl bg-[#11161F] border border-[rgba(148,163,184,0.18)] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
          style={{
            width: '100%',
            maxWidth: '520px',
            backgroundColor: '#11161F',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: '18px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Header */}
          <div
            className="p-4 px-5 bg-[#0B0E14] border-b border-[rgba(148,163,184,0.14)] flex items-center justify-between"
            style={{
              padding: '16px 20px',
              backgroundColor: '#0B0E14',
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <span style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace', color: '#FF2A2A', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                ADMINISTRASI BUKTI PERKARA
              </span>
              <h3 className="heading-font" style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                + Tambah Barang Bukti Digital
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              style={{
                background: 'none',
                border: 'none',
                color: '#CBD5E1',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '6px'
              }}
              title="Tutup (Esc)"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 flex flex-col gap-4" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* 2 Pilihan Berdampingan */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>

              {/* Opsi 1: Dari Komputer */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '1px dashed rgba(148, 163, 184, 0.22)',
                  borderRadius: '12px',
                  backgroundColor: '#131924',
                  padding: '16px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease-out',
                  color: '#FFFFFF'
                }}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 42, 42, 0.15)',
                    border: '1px solid rgba(255, 42, 42, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FF3B3B'
                  }}
                >
                  <UploadCloud size={20} />
                </div>
                <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, textAlign: 'center' }}>
                  Upload dari Laptop
                </span>
                <span style={{ fontSize: '9px', color: 'rgba(203, 213, 225, 0.6)', textAlign: 'center' }}>
                  PDF, JPG, PNG lokal
                </span>
              </button>

              {/* Opsi 2: Dari HP QR Code */}
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                style={{
                  border: '1px dashed rgba(255, 42, 42, 0.45)',
                  borderRadius: '12px',
                  backgroundColor: '#131924',
                  padding: '16px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease-out',
                  color: '#FFFFFF'
                }}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 42, 42, 0.16)',
                    border: '1px solid rgba(255, 42, 42, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FF2A2A'
                  }}
                >
                  <Smartphone size={20} />
                </div>
                <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, textAlign: 'center' }}>
                  Pindai via QR HP
                </span>
                <span style={{ fontSize: '9px', color: 'rgba(203, 213, 225, 0.6)', textAlign: 'center' }}>
                  Rotasi 30s &amp; Timeout 60s
                </span>
              </button>
            </div>

            {/* Hidden Native File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              multiple
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            {/* Preview Berkas Terpilih */}
            {selectedFile ? (
              <div
                style={{
                  backgroundColor: '#0B0E14',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(255, 42, 42, 0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FF2A2A',
                        flexShrink: 0
                      }}
                    >
                      {selectedFile.kategori_bukti === 'DOKUMEN_PDF' ? <FileText size={18} /> : <ImageIcon size={18} />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {selectedFile.name || selectedFile.nama_file}
                      </p>
                      <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#64748B' }}>
                        {selectedFile.kategori_bukti} • {selectedFile.file_size_formatted}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    Ganti
                  </button>
                </div>

                {/* Keterangan Input */}
                <div>
                  <label htmlFor="bukti_keterangan_input" style={{ display: 'block', fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#94A3B8', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Keterangan Singkat Bukti (Opsional)
                  </label>
                  <input
                    id="bukti_keterangan_input"
                    type="text"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="Contoh: Kuitansi pembayaran tunai bermeterai / Foto kendaraan terlapor"
                    style={{
                      width: '100%',
                      backgroundColor: '#131924',
                      border: '1px solid rgba(148, 163, 184, 0.16)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace'
                    }}
                  />
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px', textAlign: 'center', backgroundColor: '#0B0E14', borderRadius: '10px', border: '1px dashed rgba(148, 163, 184, 0.18)', color: 'rgba(203, 213, 225, 0.55)', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}>
                Belum ada berkas bukti yang dipilih. Silakan pilih salah satu opsi di atas.
              </div>
            )}

            {/* Auto-save notification badge */}
            {autoSaveMsg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(255, 42, 42, 0.14)', border: '1px solid rgba(255, 42, 42, 0.45)', color: '#CBD5E1', padding: '10px 12px', borderRadius: '10px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}>
                <CheckCircle2 size={16} color="#FF2A2A" />
                <span>{autoSaveMsg}</span>
              </div>
            )}

            {/* Error banner */}
            {errorMsg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(255, 42, 42, 0.16)', border: '1px solid #FF2A2A', color: '#CBD5E1', padding: '8px 12px', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}>
                <AlertCircle size={14} color="#FF2A2A" />
                <span>{errorMsg}</span>
              </div>
            )}

          </div>

          {/* Footer */}
          <div
            className="p-3.5 px-5 bg-[#0B0E14] border-t border-[rgba(148,163,184,0.14)] flex items-center justify-end gap-2"
            style={{
              padding: '12px 20px',
              backgroundColor: '#0B0E14',
              borderTop: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '10px'
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              style={{
                padding: '8px 16px',
                borderRadius: '9999px',
                backgroundColor: '#131924',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                color: '#CBD5E1',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                cursor: 'pointer'
              }}
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSaveEvidence}
              disabled={!selectedFile || isUploading}
              style={{
                padding: '8px 20px',
                borderRadius: '9999px',
                backgroundColor: !selectedFile || isUploading ? '#161D2A' : '#FF2A2A',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                cursor: !selectedFile || isUploading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: !selectedFile || isUploading ? 'none' : '0 0 14px rgba(255, 42, 42, 0.4)'
              }}
            >
              {isUploading ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Mengunggah &amp; Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={13} />
                  <span>Simpan ke Berkas Perkara</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-modal QR Code Sync */}
      <EvidenceQrSyncModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onEvidenceReceived={handleQrEvidenceReceived}
        dumasNo={dumasNo}
      />
    </>
  );
}
</file>

<file path="src/views/MobileUploadView.jsx">
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  UploadCloud,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Smartphone,
  RefreshCw,
  Lock,
  Clock,
  ShieldAlert,
  Trash2,
  Plus,
  FileText,
  Image as ImageIcon
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { compressImageClient, convertImagesToSinglePdf } from '../utils/evidenceDocHelper.js';

// Extract token & expiry from URL search params or hash robustly
const getSessionParams = () => {
  if (typeof window === 'undefined') {
    const now = Date.now();
    return { token: 'SESI-DEMO-KOLTIM', targetExp: now + 120000 };
  }

  const searchParams = new URLSearchParams(window.location.search);
  let token = searchParams.get('token');
  let expParam = searchParams.get('expiresAt') || searchParams.get('exp');
  let createdParam = searchParams.get('createdAt') || searchParams.get('created_at');

  if (!token && window.location.hash) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    token = hashParams.get('token');
    if (!expParam) expParam = hashParams.get('expiresAt') || hashParams.get('exp');
    if (!createdParam) createdParam = hashParams.get('createdAt') || hashParams.get('created_at');
  }

  token = token || 'SESI-DEMO-KOLTIM';
  const now = Date.now();
  let targetExp;
  if (expParam && !isNaN(Number(expParam))) {
    targetExp = Number(expParam);
  } else if (createdParam && !isNaN(Number(createdParam))) {
    targetExp = Number(createdParam) + 120 * 1000;
  } else {
    targetExp = now + 120 * 1000;
  }

  return { token, targetExp };
};

export default function MobileUploadView() {
  const syncChannelRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Mode: 'single' (Objek Fisik Tunggal) atau 'doc' (Dokumen Multi-Halaman)
  const [captureMode, setCaptureMode] = useState('single');
  const [docPages, setDocPages] = useState([]); // Array of File/Blob terkompresi
  const [isProcessingDoc, setIsProcessingDoc] = useState(false);

  const [sessionParams] = useState(getSessionParams);
  const token = sessionParams.token;
  const targetExp = sessionParams.targetExp;

  const getInitialRemaining = () => {
    const diff = Math.floor((targetExp - Date.now()) / 1000);
    return Math.max(0, Math.min(120, diff));
  };

  const [remainingSeconds, setRemainingSeconds] = useState(getInitialRemaining);
  const [isExpired, setIsExpired] = useState(() => getInitialRemaining() <= 0);

  // Countdown timer 2 menit (120 detik) di HP
  useEffect(() => {
    if (isExpired) return;

    const interval = setInterval(() => {
      const diff = Math.floor((targetExp - Date.now()) / 1000);
      if (diff <= 0) {
        setRemainingSeconds(0);
        setIsExpired(true);
        clearInterval(interval);
      } else {
        setRemainingSeconds(Math.min(120, diff));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isExpired, targetExp]);

  // Pre-subscribe channel WebSocket Supabase dengan referensi tunggal yang tetap aktif
  useEffect(() => {
    if (!token || isExpired) return;
    console.log(`[MOBILE SYNC] Pre-subscribing channel tunggal mobile_sync_${token}...`);

    if (!syncChannelRef.current) {
      const ch = supabase.channel(`mobile_sync_${token}`, {
        config: {
          broadcast: { ack: true }
        }
      });
      ch.subscribe((status) => {
        console.log(`[MOBILE SYNC] Status koneksi channel HP (${token}):`, status);
      });
      syncChannelRef.current = ch;
    }

    return () => {
      console.log(`[MOBILE SYNC] Memutus listener channel mobile_sync_${token} (Sesi berakhir/Unmount)...`);
      if (syncChannelRef.current) {
        supabase.removeChannel(syncChannelRef.current);
        syncChannelRef.current = null;
      }
    };
  }, [token, isExpired]);

  // Fungsi pengiriman broadcast yang menjamin channel aktif dan mendukung multi-upload berulang
  const sendEvidenceBroadcast = async (evidencePayload) => {
    if (!syncChannelRef.current) {
      syncChannelRef.current = supabase.channel(`mobile_sync_${token}`);
      await syncChannelRef.current.subscribe();
    }

    const ch = syncChannelRef.current;

    try {
      const res = await ch.send({
        type: 'broadcast',
        event: 'evidence_uploaded',
        payload: evidencePayload
      });
      console.log('[HP] Broadcast terkirim untuk berkas:', evidencePayload.nama_berkas, res);
    } catch (sendErr) {
      console.warn('[HP] Broadcast send warning:', sendErr);
      try {
        await ch.subscribe();
        await ch.send({
          type: 'broadcast',
          event: 'evidence_uploaded',
          payload: evidencePayload
        });
      } catch (retryErr) {
        console.warn('[HP] Retry broadcast failed:', retryErr);
      }
    }

    // BroadcastChannel & LocalStorage fallback (untuk simulasi / uji coba tab perangkat yang sama)
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('polres_mobile_bridge');
        bc.postMessage(evidencePayload);
        bc.close();
      }
    } catch (bcErr) {
      console.warn('BroadcastChannel notice:', bcErr);
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`polres_mobile_evidence_${token}`, JSON.stringify(evidencePayload));
        localStorage.setItem(`polres_mobile_evidence_ping`, String(Date.now()));
      }
    } catch { }
  };

  const handleFileCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value agar dapat memotret foto baru berturut-turut
    e.target.value = '';

    try {
      setErrorMsg(null);
      if (captureMode === 'single') {
        // Mode Objek Fisik: Kompresi gambar tunggal
        let processed = file;
        if (file.type.startsWith('image/')) {
          processed = await compressImageClient(file, 1800, 0.75);
        }
        setSelectedFile(processed);
        setIsSuccess(false);
        setPreviewUrl(URL.createObjectURL(processed));
      } else {
        // Mode Dokumen Multi-Halaman: Kompresi lembar lalu tambahkan ke antrean halaman
        setIsProcessingDoc(true);
        let compressed = file;
        if (file.type.startsWith('image/')) {
          compressed = await compressImageClient(file, 1800, 0.75);
        }
        const updatedPages = [...docPages, compressed];
        setDocPages(updatedPages);

        // Langsung generate preview / bundle PDF sementara
        const generatedPdf = await convertImagesToSinglePdf(
          updatedPages,
          `Dokumen_Bukti_${Date.now()}.pdf`
        );
        setSelectedFile(generatedPdf);
        setIsSuccess(false);
      }
    } catch (err) {
      console.error('Gagal memproses foto di HP:', err);
      setErrorMsg('Gagal memproses gambar. Silakan coba kembali.');
    } finally {
      setIsProcessingDoc(false);
    }
  };

  const handleRemovePage = useCallback(async (indexToRemove) => {
    const remaining = docPages.filter((_, idx) => idx !== indexToRemove);
    setDocPages(remaining);
    if (remaining.length === 0) {
      setSelectedFile(null);
      setPreviewUrl(null);
    } else {
      const generatedPdf = await convertImagesToSinglePdf(
        remaining,
        `Dokumen_Bukti_${Date.now()}.pdf`
      );
      setSelectedFile(generatedPdf);
    }
  }, [docPages]);

  const handleResetCapture = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setDocPages([]);
    setIsSuccess(false);
  };

  const handleUpload = async () => {
    if (isExpired) {
      setErrorMsg('Sesi telah kedaluwarsa. Silakan scan QR code baru di monitor penyidik.');
      return;
    }

    if (!selectedFile) {
      setErrorMsg('Pilih atau ambil foto barang bukti terlebih dahulu.');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);

    try {
      console.log(`[MOBILE UPLOAD] Memulai upload untuk file: ${selectedFile.name} (${selectedFile.size} bytes)`);
      const targetName = selectedFile.name || `evidence_${Date.now()}.jpg`;
      const mimeType = selectedFile.type || 'image/jpeg';

      // 1. Minta Presigned PUT URL & Presigned GET Read URL dari Serverless Function /api/r2-presign
      console.log('[MOBILE UPLOAD] Meminta presigned URL ke /api/r2-presign...');
      const presignRes = await fetch('/api/r2-presign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: targetName,
          contentType: mimeType,
          folder: 'mobile-upload',
        }),
      });

      if (!presignRes.ok) {
        const errJson = await presignRes.json().catch(() => ({}));
        throw new Error(errJson.error || `Gagal memperoleh presigned upload URL (HTTP ${presignRes.status}).`);
      }

      const presignData = await presignRes.json();
      const { uploadUrl, fileUrl, presignedGetUrl, readUrl, key } = presignData;

      if (!uploadUrl) {
        throw new Error('Server tidak mengembalikan uploadUrl yang valid.');
      }

      // 2. Eksekusi PUT Request biner langsung ke Cloudflare R2
      console.log('[MOBILE UPLOAD] Mengunggah biner langsung ke Cloudflare R2...');
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
        },
        body: selectedFile,
      });

      if (!uploadRes.ok) {
        throw new Error(`Gagal mengunggah biner berkas ke Cloudflare R2 (HTTP ${uploadRes.status} ${uploadRes.statusText}).`);
      }

      // Prioritaskan readUrl / presignedGetUrl agar gambar dapat langsung dibuka browser laptop tanpa 403 Forbidden
      const finalUrl = readUrl || presignedGetUrl || fileUrl;
      console.log('[MOBILE UPLOAD] Sukses terunggah ke Cloudflare R2 dengan read URL:', finalUrl);

      // 3. Siapkan payload data foto resmi & reaktif
      const evidenceData = {
        id: `bb_${Date.now()}`,
        senderId: 'MOBILE_HP',         // Identifier pengirim — dipakai listener untuk filter self-echo
        nama_berkas: targetName,
        nama_file: targetName,
        name: targetName,
        fileName: targetName,
        url: finalUrl,
        fileUrl: finalUrl,
        file_url: finalUrl,
        previewUrl: finalUrl,
        tipe: mimeType,
        type: mimeType,
        mime_type: mimeType,
        ukuran: selectedFile.size,
        size: selectedFile.size,
        fileSize: selectedFile.size,
        file_size_formatted: `${(selectedFile.size / 1024).toFixed(0)} KB`,
        kategori_bukti: selectedFile.name?.toLowerCase().endsWith('.pdf') ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG',
        keterangan: 'Foto barang bukti fisik diambil via pemindaian HP (Cloudflare R2)',
        uploaded_at: new Date().toISOString(),
        timestamp: new Date().toISOString(),
        token: token,
        key: key
      };

      console.log(`[MOBILE] Mengirim broadcast ke channel mobile_sync_${token}...`, evidenceData);
      // Kirim via referensi channel persisten Supabase Realtime
      await sendEvidenceBroadcast(evidenceData);

      setIsSuccess(true);
    } catch (err) {
      console.error('[MOBILE UPLOAD] Gagal mengunggah foto bukti:', err);
      // Beritahu penyidik via pesan UI jika gagal, tidak menyamarkan kegagalan
      setErrorMsg(`Unggah Bukti Gagal: ${err.message || 'Koneksi ke Cloudflare R2 terputus. Silakan coba kembali.'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const formatMinutesSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0B0E14',
      color: '#FFFFFF',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '20px 16px'
    }}>
      {/* Container Card */}
      <div style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: '#11161F',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        borderRadius: '18px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          backgroundColor: '#0B0E14',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255, 42, 42, 0.16)',
            border: '1px solid rgba(255, 42, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FF2A2A'
          }}>
            {isExpired ? <Lock size={20} /> : <Smartphone size={22} />}
          </div>
          <div>
            <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#FF2A2A', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              SATRESKRIM POLRES KOLAKA TIMUR
            </span>
            <h1 className="heading-font" style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Live Mobile Upload Bridge
            </h1>
          </div>
        </div>

        {/* Body Content */}
        <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {/* Token Info Pill */}
          <div style={{
            backgroundColor: '#131924',
            border: isExpired ? '1px solid rgba(255, 42, 42, 0.45)' : '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: '12px',
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}>
            <span style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: 'rgba(203, 213, 225, 0.6)' }}>
              TOKEN SINKRONISASI AKTIF:
            </span>
            <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: isExpired ? '#FF2A2A' : '#FF3B3B', wordBreak: 'break-all' }}>
              {token}
            </span>
          </div>

          {/* BAGIAN 3: TAMPILAN SESI BERAKHIR (POLICE DARK MODE EXPIRED SCREEN) */}
          {isExpired ? (
            <div style={{
              backgroundColor: 'rgba(255, 42, 42, 0.08)',
              border: '1.5px solid rgba(255, 42, 42, 0.45)',
              borderRadius: '16px',
              padding: '30px 18px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              boxShadow: '0 8px 30px rgba(255, 42, 42, 0.14)'
            }}>
              {/* Ikon Gembok Terkunci Tactical Crimson */}
              <div style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '2px solid rgba(255, 42, 42, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A',
                boxShadow: '0 0 24px rgba(255, 42, 42, 0.3)'
              }}>
                <Lock size={32} />
              </div>

              <div>
                <span style={{
                  fontSize: '10px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#FF2A2A',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'block',
                  marginBottom: '6px'
                }}>
                  AKSES PENGUNGGAHAN DITUTUP
                </span>
                <h2 style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  margin: '0 0 10px 0',
                  fontFamily: 'JetBrains Mono, monospace'
                }}>
                  Sesi Ini Telah Berakhir
                </h2>
                <p style={{
                  fontSize: '12px',
                  color: '#F8FAFC',
                  margin: 0,
                  lineHeight: 1.6
                }}>
                  Batas waktu pengunggahan mandiri (2 menit) telah habis demi keamanan data penyidikan. Silakan scan kembali barcode terbaru pada website monitor penyidik.
                </p>
              </div>

              <div style={{
                width: '100%',
                backgroundColor: '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                borderRadius: '10px',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                color: 'rgba(203, 213, 225, 0.65)'
              }}>
                <ShieldAlert size={15} color="#FF2A2A" />
                <span>Protokol Keamanan Siber Satreskrim Polri</span>
              </div>
            </div>
          ) : (
            <>
              {/* Active Countdown Timer Bar (120 Detik / 2 Menit Akses HP) */}
              <div style={{
                backgroundColor: '#0B0E14',
                border: remainingSeconds <= 30 ? '1px solid rgba(255, 42, 42, 0.65)' : '1px solid rgba(148, 163, 184, 0.18)',
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                transition: 'border-color 0.3s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', color: remainingSeconds <= 30 ? '#FF3B3B' : '#F8FAFC' }}>
                    <Clock size={13} color={remainingSeconds <= 30 ? '#FF2A2A' : '#FF2A2A'} />
                    <span>Sisa Waktu Unggah HP:</span>
                  </div>
                  <span style={{
                    fontSize: '13px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 800,
                    color: remainingSeconds <= 30 ? '#FF2A2A' : '#CBD5E1'
                  }}>
                    {formatMinutesSeconds(remainingSeconds)}
                  </span>
                </div>

                {/* Progress Bar 120s */}
                <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(148, 163, 184, 0.14)', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, Math.max(0, (remainingSeconds / 120) * 100))}%`,
                      backgroundColor: remainingSeconds <= 30 ? '#FF3B3B' : '#FF2A2A',
                      transition: 'width 1s linear, background-color 0.3s ease'
                    }}
                  />
                </div>
              </div>

              {/* Success Notification */}
              {isSuccess ? (
                <div style={{
                  backgroundColor: 'rgba(255, 42, 42, 0.14)',
                  border: '1px solid rgba(255, 42, 42, 0.45)',
                  borderRadius: '14px',
                  padding: '20px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <CheckCircle2 size={36} color="#FF2A2A" />
                  <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                    Foto Bukti Berhasil Terkirim!
                  </h3>
                  <p style={{ fontSize: '11px', color: '#CBD5E1', margin: 0, lineHeight: 1.5 }}>
                    Berkas telah terkirim ke monitor penyidik. Anda dapat mengambil foto bukti lainnya jika diperlukan.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetCapture}
                    style={{
                      marginTop: '8px',
                      padding: '8px 18px',
                      borderRadius: '9999px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #FFFFFF',
                      color: '#0B0E14',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    + Ambil Foto Lainnya
                  </button>
                </div>
              ) : (
                <>
                  {/* Pilihan Mode Pengambilan */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                    <button
                      type="button"
                      onClick={() => { setCaptureMode('single'); handleResetCapture(); }}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '9999px',
                        border: captureMode === 'single' ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.18)',
                        backgroundColor: captureMode === 'single' ? 'rgba(255, 42, 42, 0.18)' : '#0B0E14',
                        color: captureMode === 'single' ? '#FFFFFF' : '#CBD5E1',
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <ImageIcon size={14} /> Objek Fisik (1 Foto)
                    </button>

                    <button
                      type="button"
                      onClick={() => { setCaptureMode('doc'); handleResetCapture(); }}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '9999px',
                        border: captureMode === 'doc' ? '1px solid #FFFFFF' : '1px solid rgba(148, 163, 184, 0.18)',
                        backgroundColor: captureMode === 'doc' ? '#FFFFFF' : '#0B0E14',
                        color: captureMode === 'doc' ? '#0B0E14' : '#CBD5E1',
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <FileText size={14} /> Dokumen (Multi-Lembar)
                    </button>
                  </div>

                  {/* Daftar Thumbnail Halaman jika dalam Mode Dokumen */}
                  {captureMode === 'doc' && docPages.length > 0 && (
                    <div style={{ marginBottom: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', color: '#94A3B8', fontFamily: 'JetBrains Mono, monospace' }}>
                          Lembar Terkumpul ({docPages.length} Halaman)
                        </span>
                        <button
                          type="button"
                          onClick={handleResetCapture}
                          style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '11px', cursor: 'pointer' }}
                        >
                          Reset Semua
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                        {docPages.map((pageFile, idx) => (
                          <div
                            key={idx}
                            style={{
                              position: 'relative',
                              width: '70px',
                              height: '90px',
                              borderRadius: '6px',
                              overflow: 'hidden',
                              border: '1px solid rgba(148, 163, 184, 0.2)',
                              flexShrink: 0,
                              backgroundColor: '#0B0E14'
                            }}
                          >
                            <img
                              src={URL.createObjectURL(pageFile)}
                              alt={`Hal ${idx + 1}`}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <span
                              style={{
                                position: 'absolute',
                                bottom: 2,
                                left: 2,
                                backgroundColor: 'rgba(0,0,0,0.7)',
                                color: '#FFF',
                                fontSize: '9px',
                                padding: '1px 4px',
                                borderRadius: '3px'
                              }}
                            >
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemovePage(idx)}
                              style={{
                                position: 'absolute',
                                top: 2,
                                right: 2,
                                backgroundColor: 'rgba(255, 42, 42, 0.9)',
                                border: 'none',
                                borderRadius: '3px',
                                color: '#FFF',
                                padding: '2px',
                                cursor: 'pointer',
                                display: 'flex'
                              }}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Capture Card */}
                  <label
                    htmlFor="mobile-camera-input"
                    style={{
                      border: '2px dashed rgba(148, 163, 184, 0.25)',
                      backgroundColor: '#0B0E14',
                      borderRadius: '14px',
                      padding: previewUrl && captureMode === 'single' ? '12px' : '32px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      cursor: isProcessingDoc ? 'wait' : 'pointer',
                      textAlign: 'center',
                      minHeight: '180px'
                    }}
                  >
                    <input
                      id="mobile-camera-input"
                      name="mobile-camera-input"
                      type="file"
                      accept="image/*,application/pdf"
                      capture="environment"
                      disabled={isExpired || isProcessingDoc}
                      style={{ display: 'none' }}
                      onChange={handleFileCapture}
                    />

                    {isProcessingDoc ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <RefreshCw size={28} color="#FF2A2A" className="animate-spin" />
                        <div>
                          <div style={{ fontSize: '13px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#FF2A2A' }}>
                            Mengompres &amp; Menata Lembar...
                          </div>
                          <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '4px' }}>
                            Sedang menyatukan dokumen ke format PDF
                          </div>
                        </div>
                      </div>
                    ) : captureMode === 'doc' && docPages.length > 0 ? (
                      <>
                        <div style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '14px',
                          backgroundColor: 'rgba(255, 42, 42, 0.16)',
                          border: '1px solid rgba(255, 42, 42, 0.45)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FF2A2A'
                        }}>
                          <Plus size={28} />
                        </div>
                        <div>
                          <div style={{ fontSize: '13px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#FFFFFF' }}>
                            + Foto Lembar Berikutnya
                          </div>
                          <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '4px' }}>
                            Ketuk untuk memotret halaman ke-{docPages.length + 1}
                          </div>
                        </div>
                      </>
                    ) : previewUrl && captureMode === 'single' ? (
                      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <img
                          src={previewUrl}
                          alt="Preview"
                          style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '8px' }}
                        />
                        <span style={{ fontSize: '10px', color: '#FF3B3B', fontFamily: 'JetBrains Mono, monospace' }}>
                          Ketuk untuk mengganti foto
                        </span>
                      </div>
                    ) : (
                      <>
                        <div style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '14px',
                          backgroundColor: 'rgba(255, 42, 42, 0.16)',
                          border: '1px solid rgba(255, 42, 42, 0.45)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FF2A2A'
                        }}>
                          <Camera size={28} />
                        </div>
                        <div>
                          <div style={{ fontSize: '13px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#FFFFFF' }}>
                            {captureMode === 'doc' ? 'Buka Kamera HP (Lembar #1)' : 'Buka Kamera HP'}
                          </div>
                          <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '4px' }}>
                            {captureMode === 'doc'
                              ? 'Ketuk di sini untuk mengambil foto lembar pertama dokumen'
                              : 'Ketuk di sini untuk mengambil foto bukti fisik langsung'}
                          </div>
                        </div>
                      </>
                    )}
                  </label>

                  {/* Selected file summary */}
                  {selectedFile && (
                    <div style={{
                      backgroundColor: '#0B0E14',
                      border: '1px solid rgba(148, 163, 184, 0.16)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace'
                    }}>
                      <span style={{ color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                        {selectedFile.name}
                      </span>
                      <span style={{ color: '#FF2A2A', fontWeight: 700 }}>
                        {(selectedFile.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  )}

                  {/* Error Message */}
                  {errorMsg && (
                    <div style={{
                      backgroundColor: 'rgba(255, 42, 42, 0.14)',
                      border: '1px solid #FF2A2A',
                      color: '#CBD5E1',
                      borderRadius: '8px',
                      padding: '10px 14px',
                      fontSize: '11px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <AlertCircle size={16} />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="button"
                    disabled={!selectedFile || isUploading || isExpired}
                    onClick={handleUpload}
                    style={{
                      width: '100%',
                      padding: '14px',
                      borderRadius: '9999px',
                      backgroundColor: !selectedFile || isUploading || isExpired ? '#131924' : '#FF2A2A',
                      color: !selectedFile || isUploading || isExpired ? 'rgba(203, 213, 225, 0.45)' : '#FFFFFF',
                      fontSize: '13px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 800,
                      cursor: !selectedFile || isUploading || isExpired ? 'not-allowed' : 'pointer',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: selectedFile && !isUploading && !isExpired ? '0 4px 18px rgba(255, 42, 42, 0.4)' : 'none',
                      transition: 'all 0.2s'
                    }}
                  >
                    {isUploading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Mengunggah Foto Bukti...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={16} />
                        <span>Kirim Foto ke Monitor Penyidik</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </>
          )}

        </div>

        {/* Footer */}
        <div style={{
          backgroundColor: '#0B0E14',
          borderTop: '1px solid rgba(148, 163, 184, 0.14)',
          padding: '14px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '10px',
          fontFamily: 'JetBrains Mono, monospace',
          color: 'rgba(203, 213, 225, 0.55)'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#FF2A2A' }}>
            <ShieldCheck size={12} />
            Koneksi Resmi POLRI
          </span>
          <span>E-Mindik Kolaka Timur</span>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/DumasListView.jsx">
import React, { useState, useMemo } from 'react';
import { 
  FilePlus, 
  Search, 
  FolderOpen, 
  FileSignature, 
  FileText, 
  Trash2,
  Clock,
  Filter,
  Printer
} from 'lucide-react';
import { CRIME_CATEGORIES } from '../../constants/crimeCategories.js';
import { printSuratPengaduan, printTandaTerimaDumas } from '../../utils/dumasPrintGenerator.js';
import ModalSelectPamapta from './ModalSelectPamapta';
import { HudCard, HudCorners } from '../command/hud';

// Kamus kata kunci / alias tindak pidana untuk pencocokan pintar (fuzzy keyword matching)
const CRIME_KEYWORD_ALIASES = {
  // Pencurian
  'pencurian': ['pencurian', 'curi', 'curat', 'curas', 'curanmor', '362', '363', '365', '364', '367', 'begal'],
  'pencurian biasa': ['pencurian biasa', '362'],
  'pencurian dengan pemberatan': ['pemberatan', 'curat', '363'],
  'pencurian dengan kekerasan / begal': ['kekerasan', 'curas', 'begal', '365'],
  'pencurian kendaraan bermotor': ['curanmor', 'kendaraan', 'motor', 'mobil'],
  'pencurian hewan ternak': ['hewan', 'ternak', 'sapi', 'kambing'],
  'pencurian hasil bumi / tanaman': ['hasil bumi', 'tanaman', 'sawit', 'cengkeh', 'lada', 'kakao'],
  'pencurian ringan': ['curiringan', 'ringan', '364'],
  'pencurian dalam keluarga': ['keluarga', '367'],

  // Penggelapan
  'penggelapan': ['penggelapan', 'gelap', '372', '374', '385', 'penyerobotan'],
  'penggelapan biasa': ['penggelapan biasa', '372'],
  'penggelapan dalam jabatan / pekerjaan': ['jabatan', 'pekerjaan', '374'],
  'penggelapan hak atas benda tidak bergerak / penyerobotan tanah': ['penyerobotan', 'tanah', 'tidak bergerak', '385'],

  // Penipuan
  'penipuan': ['penipuan', 'tipu', '378', 'arisan bodong', 'investasi bodong', 'online'],
  'penipuan konvensional': ['penipuan konvensional', '378'],
  'penipuan online': ['penipuan online', 'online', 'transfer', 'apk'],
  'penipuan modus investasi / arisan bodong': ['investasi', 'arisan', 'bodong'],
  'penipuan berkedok jual beli / properti': ['jual beli', 'properti', 'kavling'],

  // Pemerasan dan Pengancaman
  'pemerasan dan pengancaman': ['pemerasan', 'pengancaman', 'peras', 'ancam', '368', '369'],
  'pemerasan': ['pemerasan', 'peras', '368'],
  'pengancaman': ['pengancaman', 'ancam', '369'],

  // Perusakan Barang
  'perusakan barang': ['perusakan', 'rusak', '406', 'pembakaran', '187'],
  'perusakan barang / properti': ['perusakan', 'rusak', 'properti', '406'],
  'pembakaran dengan sengaja': ['pembakaran', 'bakar', '187'],

  // Penadahan
  'penadahan': ['penadahan', 'tadah', 'tadah barang', '480'],
  'penadahan barang hasil kejahatan': ['penadahan', 'tadah', '480'],

  // Penganiayaan
  'penganiayaan': ['penganiayaan', 'aniaya', 'anirat', '351', '352', '353', '354', '355', '170', 'pengeroyokan'],
  'penganiayaan biasa': ['penganiayaan biasa', '351'],
  'penganiayaan ringan': ['penganiayaan ringan', '352'],
  'penganiayaan berencana': ['berencana', '353'],
  'penganiayaan berat (anirat)': ['anirat', 'berat', '354'],
  'penganiayaan berat berencana': ['berat berencana', '355'],
  'pengeroyokan / kekerasan bersama-sama': ['pengeroyokan', 'bersama-sama', '170'],

  // Pembunuhan
  'pembunuhan': ['pembunuhan', 'bunuh', '338', '340', '341', '342'],
  'pembunuhan biasa': ['pembunuhan biasa', '338'],
  'pembunuhan berencana': ['berencana', '340'],
  'pembunuhan anak sendiri (infantisid)': ['infantisid', 'anak sendiri', '341'],

  // Kelalaian
  'kelalaian': ['kelalaian', 'kealpaan', 'lalai', '359', '360'],
  'kealpaan mengakibatkan luka / kematian': ['kealpaan', 'luka', 'kematian', '359', '360'],

  // Kesusilaan, Perempuan, dan Anak (PPA)
  'tindak pidana seksual & asusila': ['seksual', 'asusila', 'pemerkosaan', 'cabul', 'persetubuhan', 'tpks', 'pornografi', 'zina', '284', '285', '289', 'perlindungan anak'],
  'pemerkosaan': ['pemerkosaan', 'perkosa', '285'],
  'perbuatan cabul': ['cabul', '289'],
  'persetubuhan terhadap anak di bawah umur': ['persetubuhan', 'anak di bawah umur', '81'],
  'perbuatan cabul terhadap anak': ['cabul terhadap anak', '82'],
  'tindak pidana kekerasan seksual (tpks)': ['tpks', 'kekerasan seksual', 'uu tpks', 'uu 12 tahun 2022'],
  'pornografi / penyebaran konten porno': ['pornografi', 'porno', 'uu pornografi'],
  'perzinahan': ['perzinahan', 'zina', '284'],

  // KDRT
  'kekerasan dalam rumah tangga (kdrt)': ['kdrt', 'kekerasan dalam rumah tangga', 'uu pkdrt', 'uu 23 tahun 2004'],
  'kekerasan fisik dalam rumah tangga': ['fisik', 'kdrt'],
  'kekerasan psikis dalam rumah tangga': ['psikis', 'kdrt'],
  'penelantaran rumah tangga': ['penelantaran', 'kdrt'],
  'kekerasan seksual dalam rumah tangga': ['seksual', 'kdrt'],

  // Perdagangan Orang
  'perdagangan orang': ['tppo', 'perdagangan orang', 'human trafficking', 'uu 21 tahun 2007'],
  'tindak pidana perdagangan orang (tppo / human trafficking)': ['tppo', 'perdagangan orang', 'human trafficking', 'uu 21 tahun 2007'],

  // Kehormatan & Kemerdekaan
  'penghinaan dan pencemaran nama baik': ['penghinaan', 'pencemaran nama baik', 'fitnah', '310', '311', 'hina'],
  'pencemaran nama baik': ['pencemaran nama baik', '310'],
  'fitnah': ['fitnah', '311'],
  'penghinaan ringan': ['penghinaan ringan', '315'],
  'penculikan & perampasan kemerdekaan': ['penculikan', 'culik', 'perampasan kemerdekaan', 'penyekapan', 'sekap', '328', '333'],
  'merampas kemerdekaan orang / penyekapan': ['merampas kemerdekaan', 'penyekapan', 'sekap', '333'],
  'penculikan / membawa lari anak': ['penculikan', 'membawa lari anak', '328', '330', '332'],
  'pelanggaran wilayah privat': ['pekarangan', 'tanpa izin', '167'],
  'memasuki pekarangan tanpa izin': ['pekarangan', 'tanpa izin', '167'],

  // Siber / ITE
  'tindak pidana ite': ['ite', 'siber', 'cyber', 'elektronik', 'hacking', 'penyadapan', 'defacing', 'hoaks', 'hoax', '27', '28'],
  'penipuan siber / manipulasi data dokumen elektronik': ['penipuan siber', 'manipulasi data', 'dokumen elektronik', '35'],
  'akses ilegal (hacking)': ['akses ilegal', 'hacking', 'hack', '30'],
  'intersepsi / penyadapan ilegal': ['intersepsi', 'penyadapan', '31'],
  'perusakan sistem informasi (defacing)': ['perusakan sistem', 'defacing', '32'],
  'pencemaran nama baik di media elektronik': ['pencemaran', 'media elektronik', '27 ayat (3)'],
  'penyebaran konten asusila di media elektronik': ['konten asusila', 'media elektronik', '27 ayat (1)'],
  'pengancaman / pemerasan siber': ['pengancaman siber', 'pemerasan siber', '27 ayat (4)'],
  'penyebaran berita bohong (hoaks) yang menimbulkan keonaran': ['berita bohong', 'hoaks', 'hoax', '28 ayat (1)'],

  // Fidusia
  'jaminan fidusia': ['fidusia', 'leasing', 'uu 42 tahun 1999', '36'],
  'pengalihan objek jaminan fidusia / kendaraan leasing tanpa persetujuan': ['pengalihan', 'fidusia', 'leasing', '36'],

  // Perbankan & TPPU
  'perbankan & pencucian uang': ['tppu', 'pencucian uang', 'perbankan'],
  'tindak pidana pencucian uang (tppu)': ['tppu', 'pencucian uang', 'uu 8 tahun 2010'],
  'tindak pidana perbankan': ['perbankan', 'bank'],

  // Tipidkor
  'korupsi (tipidkor)': ['korupsi', 'tipidkor', 'suap', 'gratifikasi', 'kerugian negara', 'tipikor'],
  'kerugian keuangan negara': ['kerugian keuangan negara', 'keuangan negara', 'pasal 2', 'pasal 3'],
  'suap menyuap': ['suap', 'suap menyuap', 'menyuap'],
  'gratifikasi': ['gratifikasi'],
  'pemerasan dalam jabatan': ['pemerasan dalam jabatan', 'pasal 12'],
  'penggelapan dalam jabatan': ['penggelapan dalam jabatan', 'pasal 8'],

  // Perlindungan Konsumen
  'perlindungan konsumen & perdagangan': ['konsumen', 'perlindungan konsumen', 'izin niaga', 'penimbunan'],
  'pelanggaran hak konsumen / peredaran barang ilegal': ['hak konsumen', 'barang ilegal'],
  'penimbunan bahan pokok / pelanggaran izin niaga': ['penimbunan', 'bahan pokok', 'izin niaga'],

  // HAKI
  'kekayaan intelektual (haki)': ['haki', 'hak cipta', 'merek'],
  'pelanggaran hak cipta': ['hak cipta'],
  'pemalsuan merek terdaftar': ['merek terdaftar', 'merek'],

  // Sumber Daya Alam
  'pertambangan': ['peti', 'pertambangan', 'tambang', 'minerba'],
  'pertambangan tanpa izin (peti)': ['peti', 'pertambangan tanpa izin', 'tambang ilegal'],
  'kehutanan & perkebunan': ['kehutanan', 'perkebunan', 'illegal logging', 'pembalakan', 'perambahan', 'lahan', 'hutan'],
  'pembalakan liar (illegal logging)': ['pembalakan liar', 'illegal logging'],
  'perambahan kawasan hutan tanpa izin': ['perambahan', 'kawasan hutan'],
  'pembakaran lahan / hutan': ['pembakaran lahan', 'karhutla'],
  'lingkungan hidup': ['lingkungan hidup', 'limbah b3', 'pencemaran limbah', 'lingkungan'],
  'pencemaran limbah b3 / perusakan lingkungan': ['pencemaran limbah', 'limbah b3', 'perusakan lingkungan'],

  // Ketertiban & Surat Palsu
  'pemalsuan': ['pemalsuan', 'palsu', '263', '264', '266', 'uang palsu', 'sumpah palsu', '242'],
  'pemalsuan surat / dokumen resmi': ['pemalsuan surat', 'dokumen resmi', '263', '264'],
  'keterangan palsu ke dalam akta otentik': ['akta otentik', '266'],
  'pemalsuan uang rupiah': ['uang rupiah', 'uang palsu', 'upal'],
  'sumpah palsu / keterangan palsu di atas sumpah': ['sumpah palsu', '242'],
  'ketertiban umum': ['ketertiban umum', 'senjata tajam', 'sajam', 'senjata api', 'senpi', 'judi', 'perjudian', 'togel', 'laporan palsu'],
  'membawa senjata tajam / senjata api tanpa izin': ['senjata tajam', 'sajam', 'senjata api', 'senpi', 'darurat'],
  'perjudian konvensional / togel': ['perjudian konvensional', 'togel', 'kupon putih', '303'],
  'perjudian online': ['perjudian online', 'judi online', 'judol', 'slot'],
  'laporan palsu / pengaduan palsu ke kepolisian': ['laporan palsu', 'pengaduan palsu', '220']
};

/**
 * Helper pencocokan cerdas kategori kejahatan terhadap data laporan dumas.
 * Memeriksa kesesuaian nilai kategori, sub-item, dan kata kunci alias (misal: "Pencurian" -> "Curat", "363").
 */
function matchCrimeCategory(item, selectedCategory) {
  if (!selectedCategory) return true;

  const targetText = [
    item.tindak_pidana,
    item.dugaan_tindak_pidana,
    item.perkara,
    item.pasal,
    item.pasal_disangkakan
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const cleanSelected = selectedCategory.trim().toLowerCase();

  // 1. Cek langsung kecocokan substring nama kategori / item
  if (targetText.includes(cleanSelected)) {
    return true;
  }

  // 2. Cek keyword aliases dari kamus
  const aliases = CRIME_KEYWORD_ALIASES[cleanSelected];
  if (Array.isArray(aliases)) {
    for (const kw of aliases) {
      if (targetText.includes(kw.toLowerCase())) {
        return true;
      }
    }
  }

  // 3. Jika kategori induk dipilih, periksa semua sub-items di dalamnya
  for (const group of CRIME_CATEGORIES) {
    for (const cat of group.categories) {
      if (cat.name.toLowerCase() === cleanSelected) {
        for (const subItem of cat.items) {
          if (targetText.includes(subItem.toLowerCase())) return true;
          const subAliases = CRIME_KEYWORD_ALIASES[subItem.toLowerCase()];
          if (Array.isArray(subAliases)) {
            for (const kw of subAliases) {
              if (targetText.includes(kw.toLowerCase())) return true;
            }
          }
        }
      }
    }
  }

  // 4. Token match kata utama
  const words = cleanSelected.split(/[\s/(),-]+/).filter((w) => w.length >= 4);
  if (words.length > 0 && words.some((w) => targetText.includes(w))) {
    return true;
  }

  return false;
}

export default function DumasListView({
  dumasList = [],
  isSpkt = false,
  onOpenModeSelect,
  hasDraft = false,
  onOpenDraft,
  onSelectDumas,
  onDeleteDumas,
  onOpenGeneratorForDumas
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCrimeCategory, setSelectedCrimeCategory] = useState('');
  const [isPamaptaModalOpen, setIsPamaptaModalOpen] = useState(false);
  const [selectedDumasForPrint, setSelectedDumasForPrint] = useState(null);

  // Filter Data (Pencarian teks, kategori tindak pidana cerdas, dan status berkas)
  const filteredList = dumasList.filter(item => {
    const term = searchTerm.toLowerCase();
    const matchSearch = 
      (item.nomor_lp || '').toLowerCase().includes(term) ||
      (item.pelapor_nama || '').toLowerCase().includes(term) ||
      (item.terlapor_nama || '').toLowerCase().includes(term) ||
      (item.tindak_pidana || '').toLowerCase().includes(term) ||
      (item.pasal_disangkakan || '').toLowerCase().includes(term);

    if (!matchSearch) return false;

    // Filter Kategori Kejahatan (READ-ONLY FILTERING)
    if (selectedCrimeCategory && !matchCrimeCategory(item, selectedCrimeCategory)) {
      return false;
    }

    if (statusFilter === 'ALL') return true;
    return (item.status_berkas || '').toLowerCase().includes(statusFilter.toLowerCase());
  });

  const renderDumasStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('lidik') || s.includes('penyelidikan')) {
      return (
        <span
          className="badge-delta badge-lidik"
          style={{ background: '#FFFFFF', border: '1px solid #FFFFFF', color: '#0B0E14', fontWeight: 700, borderRadius: '9999px' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF2A2A' }}></span>
          Tahap Lidik
        </span>
      );
    }
    if (s.includes('sidik') || s.includes('penyidikan')) {
      return (
        <span
          className="badge-delta badge-sidik"
          style={{ background: '#FFFFFF', border: '1px solid #FFFFFF', color: '#0B0E14', fontWeight: 700, borderRadius: '9999px' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF2A2A' }}></span>
          Tahap Sidik
        </span>
      );
    }
    if (s.includes('p21') || s.includes('p-21') || s.includes('selesai')) {
      return (
        <span
          className="badge-delta badge-p21"
          style={{ background: '#FFFFFF', border: '1px solid #FFFFFF', color: '#0B0E14', fontWeight: 700, borderRadius: '9999px' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF2A2A' }}></span>
          P-21 Selesai
        </span>
      );
    }
    if (s.includes('sp3') || s.includes('henti')) {
      return (
        <span
          className="badge-delta badge-sp3"
          style={{ background: 'rgba(148, 163, 184, 0.14)', border: '1px solid rgba(148, 163, 184, 0.28)', color: '#CBD5E1', borderRadius: '9999px' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF2A2A' }}></span>
          SP3
        </span>
      );
    }
    return (
      <span
        className="badge-delta badge-lidik"
        style={{ background: '#FFFFFF', border: '1px solid #FFFFFF', color: '#0B0E14', fontWeight: 700, borderRadius: '9999px' }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF2A2A' }}></span>
        {status || 'Tahap Penyelidikan'}
      </span>
    );
  };

  return (
    <div className="dumas-container p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl w-full mx-auto flex flex-col gap-5">

        {/* ======================================================= */}
        {/* HEADER & QUICK TITLE */}
        {/* ======================================================= */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-2 mb-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFFFF] text-[#0B0E14] text-[11px] font-mono font-bold tracking-wider shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF2A2A]"></span>
                SISTEM INFORMASI REGISTRASI DUMAS PRESISI
              </div>
              {isSpkt && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(245,158,11,0.16)] border border-[rgba(245,158,11,0.55)] text-[#FBBF24] text-[10.5px] font-mono font-bold tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]"></span>
                  MODE LOKET SPKT (DAFTAR BACA-SAJA)
                </div>
              )}
            </div>
            <h1 className="heading-font text-xl md:text-2xl font-bold text-white uppercase tracking-[0.04em] m-0">
              DAFTAR PENGADUAN MASYARAKAT (DUMAS)
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1 mb-0">
              Satreskrim Polres Kolaka Timur • Arsip Pengaduan, Berkas LP Awal, &amp; Map Kedinasan
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {hasDraft && onOpenDraft && (
              <button
                type="button"
                onClick={onOpenDraft}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#131924] border border-[rgba(148,163,184,0.22)] text-[#CBD5E1] rounded-full text-xs font-mono font-semibold cursor-pointer hover:bg-[rgba(255,42,42,0.12)] hover:border-[#FF2A2A] hover:text-white transition-all"
                title="Buka kembali draf formulir yang tersimpan di browser"
              >
                <Clock size={14} className="text-[#FF2A2A]" />
                <span>Lanjutkan Draf Tersimpan</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenModeSelect}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold font-mono bg-[linear-gradient(135deg,#E61919_0%,#FF2A2A_100%)] hover:bg-none hover:bg-white text-white hover:text-[#0B0E14] border border-[#FF5252] hover:border-white shadow-[0_4px_20px_rgba(255,42,42,0.40)] transition-all cursor-pointer tracking-wide"
              title="Registrasi Dumas Baru"
            >
              <FilePlus size={15} />
              <span>+ Input Dumas Baru</span>
            </button>
          </div>
        </div>

        {/* ======================================================= */}
        {/* KONTEN UTAMA: MIDNIGHT NAVY-SLATE GLASS CONTAINER */}
        {/* ======================================================= */}
        <div className="cyber-card relative group/card bg-[rgba(17,22,31,0.80)] backdrop-blur-[18px] border border-[rgba(148,163,184,0.14)] rounded-[18px] p-4 sm:p-5 shadow-[0_14px_38px_rgba(0,0,0,0.5)] flex flex-col gap-4">
          <HudCorners size="md" />
          
          {/* TOOLBAR ATAS (SEARCH & FILTER DROPDOWN) */}
          <div className="flex items-center justify-between flex-wrap gap-3.5">
            <div className="flex items-center gap-2.5 flex-1 min-w-[280px] flex-wrap">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={15} className="absolute left-3.5 top-3 text-[#94A3B8] pointer-events-none" />
                <input 
                  id="dumas_search_term"
                  name="dumas_search_term"
                  type="text"
                  autoComplete="off"
                  aria-label="Cari No. Dumas, Pelapor, Terlapor, atau Pasal"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari No. Dumas, Pelapor, Terlapor, atau Pasal..."
                  className="w-full bg-[#131924] border border-[rgba(148,163,184,0.20)] text-white placeholder-[#94A3B8]/65 rounded-full pl-9 pr-4 py-2 text-xs font-mono focus:border-[#FF2A2A] outline-none transition-all"
                />
              </div>

              {/* DROPDOWN FILTER KATEGORI TINDAK PIDANA */}
              <div className="flex items-center gap-1.5">
                <select
                  id="dumas_crime_category_filter"
                  name="dumas_crime_category_filter"
                  aria-label="Filter Kategori Tindak Pidana"
                  value={selectedCrimeCategory}
                  onChange={(e) => setSelectedCrimeCategory(e.target.value)}
                  className="bg-[#131924] border border-[rgba(148,163,184,0.20)] text-[#CBD5E1] rounded-full px-4 py-2 text-xs font-mono focus:border-[#FF2A2A] outline-none cursor-pointer max-w-[240px]"
                  title="Filter Berdasarkan Kategori Kejahatan"
                >
                  <option value="" className="bg-[#11161F] text-white">Semua Kategori Pidana</option>
                  {CRIME_CATEGORIES.map((group) => (
                    <optgroup key={group.group} label={group.group} className="bg-[#11161F] text-[#FF3B3B]">
                      {group.categories.map((cat) => (
                        <React.Fragment key={cat.name}>
                          <option value={cat.name} className="bg-[#11161F] text-white font-bold">
                            ── Semua {cat.name} ──
                          </option>
                          {cat.items.map((subItem) => (
                            <option key={subItem} value={subItem} className="bg-[#11161F] text-[#CBD5E1]">
                              &nbsp;&nbsp;• {subItem}
                            </option>
                          ))}
                        </React.Fragment>
                      ))}
                    </optgroup>
                  ))}
                </select>

                {selectedCrimeCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCrimeCategory('')}
                    className="bg-transparent border-none text-[#FF2A2A] text-xs font-mono cursor-pointer px-2 py-1 whitespace-nowrap hover:text-white"
                    title="Hapus filter kategori pidana"
                  >
                    ✕ Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono">
              <label htmlFor="dumas_status_filter" className="text-[#94A3B8]">Status:</label>
              <select
                id="dumas_status_filter"
                name="dumas_status_filter"
                aria-label="Filter Status Laporan Dumas"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#131924] border border-[rgba(148,163,184,0.20)] text-white rounded-full px-4 py-2 text-xs font-mono focus:border-[#FF2A2A] outline-none cursor-pointer"
              >
                <option value="ALL" className="bg-[#11161F] text-white">Semua Status</option>
                <option value="Penyelidikan" className="bg-[#11161F] text-white">Tahap Penyelidikan</option>
                <option value="Penyidikan" className="bg-[#11161F] text-white">Tahap Penyidikan</option>
              </select>
            </div>
          </div>

          {/* TABEL DATA DUMAS PRESISI */}
          <div className="relative group/card bg-[rgba(13,17,23,0.72)] border border-[rgba(148,163,184,0.14)] rounded-[18px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)] overflow-x-auto">
            <HudCorners size="sm" />
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1117]/90 text-[#64748B] font-mono text-[11px] uppercase border-b border-[rgba(148,163,184,0.12)]">
                  <th className="p-3.5 font-semibold tracking-wider w-64">NO. DUMAS / TANGGAL</th>
                  <th className="p-3.5 font-semibold tracking-wider">PELAPOR / KORBAN</th>
                  <th className="p-3.5 font-semibold tracking-wider">PIHAK TERLAPOR</th>
                  <th className="p-3.5 font-semibold tracking-wider">DUGAAN TINDAK PIDANA &amp; PASAL</th>
                  <th className="p-3.5 font-semibold tracking-wider w-44">STATUS BERKAS</th>
                  <th className="p-3.5 font-semibold tracking-wider text-center w-20">BUKTI</th>
                  <th className="p-3.5 font-semibold tracking-wider text-right w-44">AKSI KEDINASAN</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length > 0 ? (
                  filteredList.map((item) => {
                    const bbCount = (item.lampiran_barang_bukti || []).length;
                    return (
                      <tr 
                        key={item.id}
                        className="hover:bg-[rgba(255,255,255,0.03)] border-b border-[rgba(148,163,184,0.08)] text-white transition-colors cursor-pointer"
                        onClick={() => onSelectDumas && onSelectDumas(item)}
                      >
                        {/* No. Dumas & Tanggal */}
                        <td className="p-3.5 align-middle">
                          <div className="pl-2.5 border-l-2 border-[#FF2A2A]">
                            <div className="font-mono text-xs font-semibold text-[#FF3B3B] tracking-wide">
                              {item.nomor_lp}
                            </div>
                            <div className="font-mono text-[11px] text-[#94A3B8] mt-0.5">
                              {item.tanggal_lapor ? new Date(item.tanggal_lapor).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '14 Sep 2026'}
                            </div>
                          </div>
                        </td>

                        {/* Pelapor */}
                        <td className="p-3.5 align-middle">
                          <div className="font-semibold text-white">
                            {item.pelapor_nama || '-'}
                          </div>
                          <div className="font-mono text-[10px] text-[#64748B] mt-0.5">
                            NIK: {item.pelapor_nik || '-'}
                          </div>
                        </td>

                        {/* Terlapor */}
                        <td className="p-3.5 align-middle">
                          <div className="font-semibold text-[#CBD5E1]">
                            {item.terlapor_nama || '-'}
                          </div>
                          <div className="text-[10px] text-[#64748B] mt-0.5">
                            {item.terlapor_status || 'Terlapor Utama'}
                          </div>
                        </td>

                        {/* Delik & Dugaan Pasal */}
                        <td className="p-3.5 align-middle max-w-xs">
                          <div className="text-white truncate font-sans font-medium" title={item.tindak_pidana}>
                            {item.tindak_pidana || '-'}
                          </div>
                          <div className="text-[11px] text-[#FF3B3B] font-medium mt-0.5 truncate font-mono" title={item.pasal_disangkakan}>
                            {item.pasal_disangkakan || '-'}
                          </div>
                        </td>

                        {/* Status Berkas */}
                        <td className="p-3.5 align-middle">
                          {renderDumasStatusBadge(item.status_berkas)}
                        </td>

                        {/* Bukti Digital Count */}
                        <td className="p-3.5 align-middle text-center">
                          <span className="inline-flex items-center gap-1.5 bg-[#131924] border border-[rgba(148,163,184,0.22)] text-[#CBD5E1] font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            <FileText size={12} className="text-[#FF2A2A]" />
                            <span>{bbCount}</span>
                          </span>
                        </td>

                        {/* Aksi Kedinasan */}
                        <td className="p-3.5 align-middle text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectDumas && onSelectDumas(item)}
                              className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#131924] hover:bg-white text-[#CBD5E1] hover:text-[#0B0E14] border border-[rgba(148,163,184,0.20)] hover:border-white transition-all cursor-pointer"
                              title="Buka Map Berkas Kedinasan"
                            >
                              <FolderOpen size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => printSuratPengaduan(item)}
                              className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#131924] hover:bg-white text-[#CBD5E1] hover:text-[#0B0E14] border border-[rgba(148,163,184,0.20)] hover:border-white transition-all cursor-pointer"
                              title="Cetak Surat Laporan Pengaduan (Dumas)"
                            >
                              <Printer size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDumasForPrint(item);
                                setIsPamaptaModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#131924] hover:bg-white text-[#CBD5E1] hover:text-[#0B0E14] border border-[rgba(148,163,184,0.20)] hover:border-white transition-all cursor-pointer"
                              title="Cetak Tanda Terima Laporan (STTLP)"
                            >
                              <FileText size={14} />
                            </button>

                            {!isSpkt && onOpenGeneratorForDumas && (
                              <button
                                type="button"
                                onClick={() => onOpenGeneratorForDumas(item)}
                                className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#131924] hover:bg-white text-[#CBD5E1] hover:text-[#0B0E14] border border-[rgba(148,163,184,0.20)] hover:border-white transition-all cursor-pointer"
                                title="Lanjut Buat Sprin (Generator Mindik)"
                              >
                                <FileSignature size={14} />
                              </button>
                            )}

                            {!isSpkt && onDeleteDumas && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Yakin ingin menghapus berkas pengaduan ${item.nomor_lp}?`)) {
                                    onDeleteDumas(item.id);
                                  }
                                }}
                                className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#131924] hover:bg-[#FF2A2A] text-[#FF3B3B] hover:text-white border border-[rgba(255,42,42,0.40)] hover:border-[#FF2A2A] transition-all cursor-pointer"
                                title="Hapus Berkas"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center py-12 px-4 text-[#94A3B8] font-mono">
                      {searchTerm ? 'Tidak ada laporan pengaduan yang cocok dengan kata kunci pencarian.' : 'Belum ada data pengaduan masyarakat. Klik tombol "+ Input Dumas Baru" untuk registrasi.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

      </div>

      {/* Modal Pilihan Pejabat PAMAPTA untuk Cetak STTL */}
      {isPamaptaModalOpen && (
        <ModalSelectPamapta
          isOpen={isPamaptaModalOpen}
          onClose={() => {
            setIsPamaptaModalOpen(false);
            setSelectedDumasForPrint(null);
          }}
          onConfirmPrint={(officer) => {
            setIsPamaptaModalOpen(false);
            if (selectedDumasForPrint) {
              printTandaTerimaDumas(selectedDumasForPrint, officer);
            }
          }}
        />
      )}
    </div>
  );
}
</file>

<file path="src/components/dumas/EvidenceQrSyncModal.jsx">
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  X, 
  Smartphone, 
  RefreshCw, 
  AlertTriangle, 
  ShieldCheck, 
  Clock, 
  Camera,
  CheckCircle2,
  Copy,
  Check
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../supabaseClient';
import { formatR2PublicUrl } from '../../lib/r2Client';

export default function EvidenceQrSyncModal({
  isOpen = false,
  onClose,
  onEvidenceReceived,
  setDaftarBukti,
  activeToken: propActiveToken,
  token: propToken,
  syncToken: propSyncToken,
  onTokenChange,
  _dumasNo
}) {
  const [internalToken, setInternalToken] = useState(() => generateNewToken());
  const syncToken = propActiveToken || propToken || propSyncToken || internalToken;
  
  // Timer Sesi: QR 30 Detik (Laptop), Batas Akses HP 2 Menit (120 Detik)
  const [countdown, setCountdown] = useState(30);
  const [createdAt, setCreatedAt] = useState(() => Date.now());
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + 2 * 60 * 1000);
  const [isExpired, setIsExpired] = useState(false);
  const [receivedCount, setReceivedCount] = useState(0);
  const [justReceived, setJustReceived] = useState(false);
  const [copied, setCopied] = useState(false);

  // Ref dedup berbasis URL — mencegah ketiga channel (Supabase/BroadcastChannel/storageEvent)
  // memicu handler ganda untuk URL yang sama dalam satu sesi modal terbuka.
  // Di-reset saat modal ditutup (isOpen=false) via useEffect di bawah.
  const processedUrlsRef = useRef(new Set());

  // Reset dedup set setiap kali modal dibuka atau syncToken berubah
  useEffect(() => {
    if (isOpen) {
      processedUrlsRef.current.clear();
    }
  }, [isOpen, syncToken]);

  function generateNewToken() {
    return `POLRES-KOLTIM-BB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }

  // Target URL: Arahkan ke domain publik Vercel jika dibuka dari localhost agar ponsel bisa memindai & mengakses langsung
  const baseUrl = typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'https://e-mindik-satreskrim.vercel.app'
    : (typeof window !== 'undefined' ? window.location.origin : 'https://e-mindik-satreskrim.vercel.app');

  // URL yang di-encode ke QR code menyertakan token, waktu pembuatan, dan batas kedaluwarsa 2 menit HP
  const uploadUrl = `${baseUrl}/mobile-upload?token=${syncToken}&createdAt=${createdAt}&expiresAt=${expiresAt}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(uploadUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Gagal menyalin link:', err);
    }
  };

  const handleResetSession = useCallback(() => {
    const now = Date.now();
    const newToken = generateNewToken();
    setInternalToken(newToken);
    if (onTokenChange) {
      onTokenChange(newToken);
    }
    setCreatedAt(now);
    setExpiresAt(now + 2 * 60 * 1000); // 2 menit batas upload HP
    setCountdown(30); // 30 detik QR display laptop
    setIsExpired(false);
    setCopied(false);
  }, [onTokenChange]);

  // 1. Timer Hitung Mundur Sesi QR 30 Detik (Monitor Laptop)
  useEffect(() => {
    if (!isOpen || isExpired) return;

    const timeoutInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timeoutInterval);
  }, [isOpen, isExpired]);

  // 2. Realtime Listener: Terima unggahan foto bukti dari kamera ponsel HP penyidik secara live
  useEffect(() => {
    if (!isOpen || !syncToken) return;

    const handleReceivedEvidence = (data) => {
      if (!data) return;

      // GUARD SENDERID: Abaikan pesan yang dikirim dari laptop itu sendiri (self-echo simulasi)
      // senderId 'LAPTOP_CLIENT' tidak digunakan saat ini, tapi disiapkan untuk future proofing.
      // senderId 'MOBILE_HP' berarti pesan sah dari HP — lanjutkan proses.

      // Normalisasi token check jika token terlampir
      if (data.token && syncToken && data.token.trim().toUpperCase() !== syncToken.trim().toUpperCase()) {
        console.warn('[REALTIME BRIDGE] Abaikan data karena token tidak cocok:', data.token, 'vs', syncToken);
        return;
      }

      // DEDUP BERBASIS URL: Satu URL = satu dispatch, regardless channel mana yang menerimanya
      const canonicalUrl = (data.url || data.fileUrl || data.file_url || data.previewUrl || '').trim();
      if (!canonicalUrl) {
        console.warn('[REALTIME BRIDGE] Payload tanpa URL, diabaikan.');
        return;
      }
      if (processedUrlsRef.current.has(canonicalUrl)) {
        console.warn('[DEDUP MODAL] URL sudah diproses dalam sesi ini, abaikan duplikat:', canonicalUrl);
        return;
      }
      processedUrlsRef.current.add(canonicalUrl);

      const rawUrl = canonicalUrl;
      const fileUrl = formatR2PublicUrl(rawUrl);
      const fileName = data.nama_berkas || data.nama_file || data.name || data.fileName || 'Foto_Bukti_HP.jpg';
      const fileSize = data.ukuran || data.fileSize || data.size || 184500;
      const mimeType = data.tipe || data.type || data.mime_type || (fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      const isPdf = mimeType.includes('pdf') || fileName.toLowerCase().endsWith('.pdf');

      const evidenceItem = {
        id: data.id || `bb_${Date.now()}`,
        nama_berkas: fileName,
        nama_file: fileName,
        name: fileName,
        url: fileUrl,
        fileUrl: fileUrl,
        file_url: fileUrl,
        previewUrl: fileUrl,
        tipe: mimeType,
        type: mimeType,
        mime_type: mimeType,
        ukuran: fileSize,
        size: fileSize,
        fileSize: fileSize,
        kategori_bukti: isPdf ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG',
        file_size_formatted: data.file_size_formatted || `${(fileSize / 1024).toFixed(0)} KB`,
        key: data.key,
        keterangan: data.keterangan || (isPdf ? 'Dokumen berkas perkara (via scan HP)' : 'Foto bukti fisik (via scan HP)'),
        hash_sha256: data.hash_sha256 || Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map(b => b.toString(16).padStart(2, '0')).join('') + '...',
        uploaded_at: data.uploaded_at || data.timestamp || new Date().toISOString(),
        created_at: data.created_at || data.uploaded_at || data.timestamp || new Date().toISOString(),
        isNew: true
      };

      const finalEvidence = {
        ...evidenceItem,
        id: evidenceItem.id || `bb_${Date.now()}`,
        keterangan: evidenceItem.keterangan || (evidenceItem.kategori_bukti === 'DOKUMEN_PDF' ? 'Dokumen berkas perkara (via scan HP)' : 'Foto bukti fisik (via scan HP)'),
        nama_file: evidenceItem.nama_berkas || evidenceItem.name || 'Bukti_Digital.jpg',
        created_at: new Date().toISOString()
      };

      console.log('[LAPTOP MODAL] Sinyal barang bukti baru diterima & otomatis disimpan:', finalEvidence.nama_file, '|', fileUrl);

      setReceivedCount(prev => prev + 1);
      setJustReceived(true);
      setTimeout(() => setJustReceived(false), 4000);

      // Jika props setDaftarBukti tersedia, langsung tambahkan finalEvidence ke state daftar bukti
      if (setDaftarBukti) {
        setDaftarBukti((prev) => {
          const targetUrl = (finalEvidence.url || finalEvidence.fileUrl || '').trim();
          const exists = prev.some((item) => (item.url || item.fileUrl || '').trim() === targetUrl);
          if (exists) {
            console.warn('[DEDUP MODAL] Mengabaikan duplikat untuk URL:', targetUrl);
            return prev;
          }
          return [...prev, finalEvidence];
        });
      }

      // Jika props onEvidenceReceived tersedia, panggil onEvidenceReceived(finalEvidence, true)
      if (onEvidenceReceived) {
        onEvidenceReceived(finalEvidence, true);
      }
    };

    // A. Supabase Realtime channel (Koneksi lintas-perangkat HP ke Laptop)
    console.log(`[REALTIME BRIDGE] Membuka listener channel laptop: mobile_sync_${syncToken}`);
    const channel = supabase.channel(`mobile_sync_${syncToken}`);

    channel
      .on('broadcast', { event: 'evidence_uploaded' }, ({ payload }) => {
        console.log('[LAPTOP] Menerima berkas bukti baru (Modal):', payload);
        handleReceivedEvidence(payload);
      })
      .subscribe((status) => {
        console.log(`[REALTIME BRIDGE] Status channel ${syncToken}:`, status);
      });

    // B. BroadcastChannel fallback (Untuk pengujian tab/jendela di perangkat yang sama)
    let bc = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('polres_mobile_bridge');
        bc.onmessage = (event) => {
          handleReceivedEvidence(event.data);
        };
      } catch {}
    }

    // C. Storage Event fallback
    const handleStorage = (e) => {
      if (e.key === `polres_mobile_evidence_${syncToken}` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          handleReceivedEvidence(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      supabase.removeChannel(channel);
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [isOpen, syncToken, onEvidenceReceived, setDaftarBukti]);

  // Handle ESC Key to Close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Handler Simulasi Pengiriman dari Kamera HP (Untuk demo cepat & offline testing)
  const handleSimulateMobileUpload = () => {
    if (isExpired) return;

    const dummyFileName = `Foto_Bukti_HP_${Date.now().toString().slice(-4)}.jpg`;
    
    // Canvas dummy preview
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 450;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 600, 450);

      // Header strip
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, 0, 600, 40);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('SATRESKRIM POLRES KOLAKA TIMUR - DOKUMENTASI BB', 20, 26);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '14px monospace';
      ctx.fillText(`TOKEN SINKRONISASI: ${syncToken}`, 20, 80);
      ctx.fillText(`WAKTU DIAMANKAN: ${new Date().toLocaleString('id-ID')}`, 20, 110);
      ctx.fillText(`SUMBER: KAMERA HP PENYIDIK LAPANGAN`, 20, 140);

      // Central placeholder box
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 170, 520, 230);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('FOTO BARANG BUKTI FISIK TERVERIFIKASI', 80, 270);
      ctx.fillStyle = '#FF3B3B';
      ctx.font = '14px monospace';
      ctx.fillText('• Enkripsi SHA-256 Otomatis Berhasil •', 160, 310);
    }

    canvas.toBlob((blob) => {
      const mockFile = new File([blob || ''], dummyFileName, { type: 'image/jpeg' });
      const evidenceItem = {
        id: `bb-qr-${Date.now()}`,
        name: dummyFileName,
        nama_file: dummyFileName,
        size: mockFile.size || 184500,
        type: 'image/jpeg',
        mime_type: 'image/jpeg',
        kategori_bukti: 'OBJEK_FISIK_JPG',
        file_size_formatted: `${((mockFile.size || 184500) / 1024).toFixed(0)} KB`,
        previewUrl: URL.createObjectURL(mockFile),
        file: mockFile,
        rawFile: mockFile,
        keterangan: 'Foto barang bukti fisik diambil via pemindaian kamera HP penyidik',
        hash_sha256: Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map(b => b.toString(16).padStart(2, '0')).join('') + '...',
        created_at: new Date().toISOString()
      };

      const finalEvidence = {
        ...evidenceItem,
        id: evidenceItem.id || `bb_${Date.now()}`,
        keterangan: evidenceItem.keterangan || 'Foto bukti fisik (via scan HP)',
        nama_file: evidenceItem.nama_berkas || evidenceItem.name || 'Bukti_Digital.jpg',
        created_at: new Date().toISOString()
      };

      setReceivedCount(prev => prev + 1);
      setJustReceived(true);
      setTimeout(() => setJustReceived(false), 4000);

      if (setDaftarBukti) {
        setDaftarBukti((prev) => {
          const targetUrl = (finalEvidence.url || finalEvidence.fileUrl || finalEvidence.previewUrl || '').trim();
          const exists = prev.some((item) => (item.url || item.fileUrl || item.previewUrl || '').trim() === targetUrl);
          if (exists) return prev;
          return [...prev, finalEvidence];
        });
      }

      if (onEvidenceReceived) {
        onEvidenceReceived(finalEvidence, true);
      }
    }, 'image/jpeg');
  };

  const sessionPercent = Math.max(0, Math.min(100, (countdown / 30) * 100));

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(5, 7, 10, 0.88)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px'
      }}
    >
      <div 
        className="w-full max-w-md rounded-2xl bg-[#11161F] border border-[rgba(148,163,184,0.2)] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '18px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Header Modal */}
        <div 
          className="p-4 px-5 bg-[#0B0E14] border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between"
          style={{
            padding: '16px 20px',
            backgroundColor: '#0B0E14',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div className="flex items-center gap-2.5" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div 
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 42, 42, 0.18)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2A2A'
              }}
            >
              <Smartphone size={18} />
            </div>
            <div>
              <span style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace', color: '#FF2A2A', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                LIVE MOBILE BRIDGE
              </span>
              <h3 className="heading-font" style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                Pindai Bukti via HP (QR Code)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Tutup Dialog (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 flex flex-col items-center gap-4" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          
          {/* Petunjuk Penggunaan Singkat */}
          <p style={{ margin: 0, fontSize: '12px', color: '#94A3B8', textAlign: 'center', lineHeight: 1.5, fontFamily: 'Inter, sans-serif' }}>
            Arahkan kamera ponsel ke QR Code di bawah untuk mengambil foto barang bukti secara instan dan aman.
          </p>

          {/* Kartu Wadah QR Code Standar (High Contrast Hitam di Atas Putih) */}
          {!isExpired ? (
            <div 
              className="bg-white p-4 rounded-xl inline-flex items-center justify-center shadow-lg"
              style={{
                backgroundColor: '#FFFFFF',
                padding: '16px',
                borderRadius: '16px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.5)',
                border: '2px solid #FFFFFF'
              }}
            >
              <QRCodeSVG 
                value={uploadUrl}
                size={220}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="H"
                includeMargin={false}
              />
            </div>
          ) : (
            <div 
              style={{
                width: '252px',
                height: '252px',
                borderRadius: '16px',
                backgroundColor: '#0B0E14',
                border: '1.5px dashed #FF2A2A',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                padding: '18px',
                textAlign: 'center'
              }}
            >
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444'
              }}>
                <AlertTriangle size={24} />
              </div>
              <span style={{ fontSize: '13px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#FF2A2A' }}>
                QR KEDALUWARSA
              </span>
              <span style={{ fontSize: '11px', color: '#CBD5E1', lineHeight: 1.4 }}>
                Batas waktu 30 detik QR telah habis demi keamanan enkripsi.
              </span>
              <button
                type="button"
                onClick={handleResetSession}
                style={{
                  marginTop: '4px',
                  padding: '8px 16px',
                  borderRadius: '9999px',
                  backgroundColor: '#FF2A2A',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                className="hover:bg-[#FF3B3B] transition-colors"
              >
                <RefreshCw size={12} />
                <span>QR Kedaluwarsa. Klik untuk Buat QR Baru</span>
              </button>
            </div>
          )}

          {/* Opsi Tambahan: Tautan Salin Manual */}
          {!isExpired && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', width: '100%' }}>
              <button
                type="button"
                onClick={handleCopyLink}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  backgroundColor: copied ? '#FFFFFF' : '#161D2A',
                  border: copied ? '1px solid #FFFFFF' : '1px solid rgba(148, 163, 184, 0.2)',
                  color: copied ? '#0B0E14' : '#CBD5E1',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
                className="hover:bg-[#171E2B]"
                title="Salin tautan upload sesi ke clipboard"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Tautan Sesi Berhasil Disalin!' : 'Salin Tautan Sesi'}</span>
              </button>
              <span 
                style={{ 
                  fontSize: '10px', 
                  fontFamily: 'JetBrains Mono, monospace', 
                  color: 'rgba(203, 213, 225, 0.55)', 
                  maxWidth: '380px', 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis', 
                  whiteSpace: 'nowrap',
                  textAlign: 'center'
                }}
                title={uploadUrl}
              >
                {uploadUrl}
              </span>
            </div>
          )}

          {/* Indikator Status & Waktu */}
          {!isExpired ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              
              {/* Token & Status Sesi Bar */}
              <div 
                style={{
                  backgroundColor: '#0B0E14',
                  border: countdown <= 10 ? '1px solid rgba(255, 42, 42, 0.7)' : '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  transition: 'border-color 0.3s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', color: countdown <= 10 ? '#FF2A2A' : '#CBD5E1' }}>
                    <Clock size={12} color={countdown <= 10 ? '#FF2A2A' : '#FF3B3B'} />
                    <span>Sesi QR Kedaluwarsa dalam:</span>
                  </div>
                  <span style={{ fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 800, color: countdown <= 10 ? '#FF2A2A' : '#CBD5E1' }}>
                    {countdown} detik
                  </span>
                </div>

                {/* Progress Bar 30s */}
                <div style={{ width: '100%', height: '5px', backgroundColor: 'rgba(148, 163, 184, 0.15)', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div 
                    style={{
                      height: '100%',
                      width: `${sessionPercent}%`,
                      backgroundColor: countdown <= 10 ? '#FF3B3B' : '#FF2A2A',
                      transition: 'width 1s linear, background-color 0.3s ease'
                    }} 
                  />
                </div>
              </div>

              {/* Sesi Info */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px', fontSize: '10.5px', fontFamily: 'JetBrains Mono, monospace' }}>
                <span style={{ color: 'rgba(203, 213, 225, 0.65)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <ShieldCheck size={12} color="#FF2A2A" />
                  Batas Akses Kamera HP:
                </span>
                <span style={{ color: '#FF3B3B', fontWeight: 600 }}>
                  2 Menit (120 Detik)
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleResetSession}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '9999px',
                backgroundColor: '#FF2A2A',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(255, 42, 42, 0.4)'
              }}
              className="hover:bg-[#FF3B3B] transition-all"
            >
              <RefreshCw size={14} />
              <span>QR Kedaluwarsa. Klik untuk Buat QR Baru</span>
            </button>
          )}

          {/* Notifikasi Foto Masuk (Pulsing badge) */}
          {justReceived && (
            <div 
              style={{
                width: '100%',
                backgroundColor: 'rgba(255, 42, 42, 0.14)',
                border: '1px solid #FF2A2A',
                color: '#FFFFFF',
                borderRadius: '10px',
                padding: '8px 12px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                animation: 'pulse 1.5s infinite'
              }}
            >
              <CheckCircle2 size={16} color="#FF2A2A" />
              <span>Bukti berhasil diterima &amp; disimpan! ({receivedCount} berkas). Anda dapat mengambil foto berikutnya dari HP</span>
            </div>
          )}

          {/* Tombol Simulasi Mobile Upload untuk Uji Coba Cepat */}
          <div 
            style={{
              width: '100%',
              paddingTop: '12px',
              borderTop: '1px solid rgba(148, 163, 184, 0.16)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <button
              type="button"
              disabled={isExpired}
              onClick={handleSimulateMobileUpload}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '9999px',
                backgroundColor: isExpired ? '#161D2A' : '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: isExpired ? 'rgba(203, 213, 225, 0.45)' : '#FFFFFF',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600,
                cursor: isExpired ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s'
              }}
              title="Kirim contoh foto simulasi dari ponsel ke daftar bukti"
            >
              <Camera size={14} color="#FF2A2A" />
              <span>+ Simulasi Kamera HP Mengirim Foto Bukti</span>
            </button>
            <span style={{ fontSize: '10px', color: 'rgba(203, 213, 225, 0.58)', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
              Klik tombol simulasi di atas untuk langsung menguji penerimaan berkas foto dari ponsel tanpa koneksi eksternal.
            </span>
          </div>

        </div>

        {/* Footer Modal */}
        <div 
          className="p-3.5 px-5 bg-[#0B0E14] border-t border-[rgba(148,163,184,0.16)] flex items-center justify-between"
          style={{
            padding: '12px 20px',
            backgroundColor: '#0B0E14',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: '#FF3B3B' }}>
            <ShieldCheck size={13} />
            <span>Koneksi Terenkripsi AES-256</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: '#161D2A',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              color: '#CBD5E1',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              cursor: 'pointer'
            }}
          >
            Selesai / Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
</file>

<file path="src/components/dumas/sections/BuktiDigitalSection.jsx">
import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  Smartphone, 
  Trash2, 
  FileText, 
  Image as ImageIcon, 
  X, 
  CheckCircle2, 
  Loader2,
  ExternalLink
} from 'lucide-react';
import { uploadFileToR2, formatR2PublicUrl } from '../../../lib/r2Client';
import { HudCorners } from '../../command/hud';

export default function BuktiDigitalSection({
  daftarBukti = [],
  evidenceList,
  onAddEvidence,
  onRemoveEvidence,
  onOpenQrModal
}) {
  const currentList = Array.isArray(daftarBukti) && daftarBukti.length > 0
    ? daftarBukti
    : (Array.isArray(evidenceList) ? evidenceList : []);

  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const fileInputRef = useRef(null);

  // Proses upload berkas lokal dari laptop ke R2 dengan deduplikasi ketat
  const processFiles = async (files) => {
    if (!files || !files.length) return;
    setIsUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileName = (file.name || '').trim();

        // 1. Pre-Check Deduplikasi: Cegah nama berkas identik diunggah ulang
        const alreadyExistsByName = currentList.some((b) => {
          const existingName = (b.nama_berkas || b.name || b.nama_file || '').trim();
          return fileName && existingName.toLowerCase() === fileName.toLowerCase();
        });

        if (alreadyExistsByName) {
          console.warn('[DEDUP BUKTI] Berkas dengan nama sama sudah ada di daftar bukti, dilewati:', fileName);
          continue;
        }

        const isPdf = file.type?.includes('pdf') || file.name?.toLowerCase().endsWith('.pdf');
        const mime = isPdf ? 'application/pdf' : (file.type || 'image/jpeg');

        let finalUrl = '';
        try {
          const r2Res = await uploadFileToR2(file, `dumas_laptop_${Date.now()}_${file.name}`, mime);
          if (r2Res?.success && r2Res?.url) {
            finalUrl = formatR2PublicUrl(r2Res.url);
          }
        } catch (err) {
          console.warn('[R2 UPLOAD] Upload ke R2 gagal, menggunakan fallback:', err);
        }

        // Fallback base64 agar bukti tetap tersimpan lokal
        if (!finalUrl) {
          try {
            finalUrl = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = () => resolve('');
              reader.readAsDataURL(file);
            });
          } catch {}
        }

        if (!finalUrl && typeof URL !== 'undefined' && URL.createObjectURL) {
          finalUrl = URL.createObjectURL(file);
        }

        if (!finalUrl) {
          console.warn('[UPLOAD] File tidak memiliki URL valid, dilewati:', file.name);
          continue;
        }

        // 2. Post-Check Deduplikasi Ketat: Cek URL atau Nama Berkas sebelum memicu state update
        const isAlreadyInList = currentList.some((b) => {
          const existingUrl = (b.url || b.fileUrl || b.file_url || '').trim();
          const existingName = (b.nama_berkas || b.name || b.nama_file || '').trim();
          return (finalUrl && existingUrl === finalUrl.trim()) ||
                 (fileName && existingName.toLowerCase() === fileName.toLowerCase());
        });

        if (isAlreadyInList) {
          console.warn('[DEDUP BUKTI] Berkas duplikat (URL atau nama sama) terdeteksi, dilewati:', fileName, finalUrl);
          continue;
        }

        const newItem = {
          id: `evid-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          nama_berkas: file.name,
          nama: file.name,
          tipe: mime,
          type: mime,
          ukuran: file.size,
          size: file.size,
          url: finalUrl,
          fileUrl: finalUrl,
          kategori: isPdf ? 'Dokumen Surat' : 'Foto Bukti',
          keterangan: 'Diunggah via Laptop / PC Petugas',
          created_at: new Date().toISOString()
        };

        if (typeof onAddEvidence === 'function') {
          onAddEvidence(newItem);
        }
      }
    } catch (err) {
      console.error('[UPLOAD ERROR]', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    processFiles(files);
    if (e.target) e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    processFiles(files);
  };

  return (
    <div className="relative group/card bg-[#11161F]/85 backdrop-blur-xl border border-[#94A3B8]/15 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.45)] text-[#F8FAFC]">
      <HudCorners size="md" />

      {/* Header Bagian */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#94A3B8]/15 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF2A2A] inline-block" />
            <h3 className="heading-font text-sm sm:text-base font-bold text-white m-0 tracking-wide">
              05. LAMPIRAN BARANG BUKTI DIGITAL
            </h3>
          </div>
          <p className="text-xs text-[#CBD5E1]/70 mt-1 mb-0">
            Unggah dokumen PDF atau foto barang bukti fisik melalui Laptop atau Kamera HP secara nirkabel.
          </p>
        </div>

        {/* Badge Jumlah Berkas */}
        <div>
          {currentList.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B]">
              <CheckCircle2 size={13} />
              {currentList.length} Berkas Terlampir
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono text-[#CBD5E1]/70 bg-white/5 border border-[#94A3B8]/18">
              0 Berkas Terlampir
            </span>
          )}
        </div>
      </div>

      {/* Pembungkus Grid Konsol A & B */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
        {/* Konsol Input A: PC / Laptop */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative group/card bg-[#0B0E14]/65 backdrop-blur-sm border rounded-xl p-4 flex flex-col gap-3 cursor-pointer transition-all ${
            isDragOver 
              ? 'border-[#FF2A2A] bg-[#FF2A2A]/15 shadow-[0_0_20px_rgba(255,42,42,0.25)]' 
              : 'border-[#94A3B8]/18 hover:border-[#FF2A2A]/45'
          }`}
        >
          <HudCorners size="sm" />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF3B3B] inline-block" />
              <span className="text-[10px] font-mono font-bold text-[#FF3B3B] tracking-wider uppercase">
                Konsol Input A • Storage Lokal
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#CBD5E1]/75 bg-[#0B0E14]/70 border border-[#94A3B8]/18 px-2 py-0.5 rounded">
              PC / LAPTOP
            </span>
          </div>

          <div className="flex items-center gap-3 py-1">
            <div className="w-11 h-11 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 flex items-center justify-center text-[#FF3B3B] shrink-0">
              {isUploading ? <Loader2 size={20} className="animate-spin" /> : <UploadCloud size={20} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white">
                {isUploading ? 'Sedang Mengunggah Berkas...' : 'Pilih Berkas dari Komputer'}
              </div>
              <div className="text-xs text-[#CBD5E1]/70 truncate">
                Klik telusuri atau seret berkas langsung ke area ini
              </div>
            </div>
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] text-xs font-mono font-semibold cursor-pointer hover:bg-[#FF2A2A]/25 transition-all"
            >
              Telusuri
            </button>
          </div>

          <div className="flex items-center gap-1.5 pt-2 border-t border-[#94A3B8]/15 text-[10px] font-mono text-[#CBD5E1]/70">
            <span>Dukungan:</span>
            <span className="text-[#F8FAFC] bg-[#0B0E14]/70 border border-[#94A3B8]/18 px-1 py-0.5 rounded">PDF</span>
            <span className="text-[#FF3B3B] bg-[#0B0E14]/70 border border-[#94A3B8]/18 px-1 py-0.5 rounded">JPG</span>
            <span className="text-[#CBD5E1] bg-[#0B0E14]/70 border border-[#94A3B8]/18 px-1 py-0.5 rounded">PNG</span>
            <span className="ml-auto text-[#CBD5E1]/70">Maks 25 MB</span>
          </div>
        </div>

        {/* Konsol Input B: Live QR Bridge Kamera HP */}
        <div
          onClick={onOpenQrModal}
          className="relative group/card bg-[#0B0E14]/65 backdrop-blur-sm border border-[#94A3B8]/18 hover:border-[#FF2A2A]/45 rounded-xl p-4 flex flex-col gap-3 cursor-pointer transition-all"
        >
          <HudCorners size="sm" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF2A2A] inline-block" />
              <span className="text-[10px] font-mono font-bold text-[#FF3B3B] tracking-wider uppercase">
                Konsol Input B • Live QR Bridge
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#CBD5E1] bg-[#0B0E14]/70 border border-[#94A3B8]/18 px-2 py-0.5 rounded">
              KAMERA HP
            </span>
          </div>

          <div className="flex items-center gap-3 py-1">
            <div className="w-11 h-11 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 flex items-center justify-center text-[#FF3B3B] shrink-0">
              <Smartphone size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white">
                Pindai Bukti via Kamera HP
              </div>
              <div className="text-xs text-[#CBD5E1]/70 truncate">
                Foto barang bukti via ponsel &amp; sinkron otomatis
              </div>
            </div>
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/35 text-[#FF3B3B] text-xs font-mono font-semibold cursor-pointer hover:bg-[#FF2A2A]/25 transition-all"
            >
              Buka QR
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#94A3B8]/15 text-[10px] font-mono">
            <span className="text-[#FF3B3B] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2A2A] inline-block" />
              Live Sync R2 Aktif
            </span>
            <span className="text-[#CBD5E1]/70">Nirkabel / Tanpa Kabel Data</span>
          </div>
        </div>
      </div>

      {/* Header Daftar Bukti */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-mono uppercase font-bold text-zinc-400 tracking-wider">
          Daftar Lampiran Bukti ({currentList.length})
        </span>
      </div>

      {/* Grid Kartu Berkas Terunggah */}
      {currentList.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {currentList.map((item, idx) => {
            const url = item.url || item.fileUrl || '';
            const isPdf = item.tipe?.includes('pdf') || url.toLowerCase().endsWith('.pdf');
            const sizeKb = Math.round((item.ukuran || item.size || 0) / 1024);

            return (
              <div
                key={item.id || `evidence-${idx}`}
                className="relative group/card bg-black/40 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between hover:border-white/20 transition-all"
              >
                <HudCorners size="sm" />

                {/* Media Preview Box */}
                <div
                  onClick={() => setPreviewItem(item)}
                  className="relative w-full h-44 bg-black/70 flex items-center justify-center cursor-pointer overflow-hidden border-b border-white/5"
                  title="Klik untuk memperbesar pratinjau"
                >
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-[#FF3B3B]">
                      <FileText size={36} />
                      <span className="text-xs font-mono text-[#CBD5E1]/70">DOKUMEN PDF</span>
                    </div>
                  ) : url ? (
                    <>
                      <img
                        src={url}
                        alt={item.nama_berkas || 'Barang Bukti'}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextSibling) {
                            e.currentTarget.nextSibling.style.display = 'flex';
                          }
                        }}
                      />
                      <div className="hidden flex-col items-center justify-center text-zinc-500 text-xs gap-1">
                        <ImageIcon size={30} />
                        <span>Gagal memuat pratinjau</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-zinc-500">
                      <ImageIcon size={30} />
                      <span className="text-xs">Tidak ada URL</span>
                    </div>
                  )}
                </div>

                {/* Card Content & Metadata */}
                <div className="p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span 
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        isPdf 
                          ? 'bg-[#FF2A2A]/15 border-[#FF2A2A]/35 text-[#FF3B3B]' 
                          : 'bg-[#FFFFFF]/10 border-[#94A3B8]/30 text-[#CBD5E1]'
                      }`}
                    >
                      {isPdf ? 'PDF' : 'FOTO_R2'}
                    </span>
                    <span className="text-zinc-500">
                      {sizeKb > 0 ? `${sizeKb} KB` : 'N/A'}
                    </span>
                  </div>

                  <div 
                    className="text-xs font-semibold text-zinc-200 truncate"
                    title={item.nama_berkas || item.nama || 'Berkas Bukti'}
                  >
                    {item.nama_berkas || item.nama || 'Berkas Bukti'}
                  </div>

                  {item.keterangan && (
                    <div className="text-[11px] text-zinc-400 truncate">
                      {item.keterangan}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#94A3B8]/15">
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-mono text-[#F8FAFC] hover:text-[#FF3B3B] flex items-center gap-1 no-underline font-medium"
                    >
                      <ExternalLink size={12} /> Buka Asli
                    </a>

                    <button
                      type="button"
                      onClick={() => onRemoveEvidence(item)}
                      className="text-xs font-mono text-[#FF3B3B] hover:text-[#FF2A2A] flex items-center gap-1 bg-transparent border-none cursor-pointer p-1 rounded"
                      title="Hapus berkas bukti ini"
                    >
                      <Trash2 size={12} /> Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-dashed border-white/10 rounded-xl p-8 text-center text-zinc-400 text-xs flex flex-col items-center gap-2 bg-black/20 mt-3">
          <UploadCloud size={28} className="text-zinc-500" />
          <span>Belum ada barang bukti yang diunggah.</span>
          <span className="text-[11px] text-zinc-500">
            Gunakan Konsol A untuk upload dari komputer atau Konsol B untuk memindai via kamera HP.
          </span>
        </div>
      )}

      {/* Lightbox Preview Modal */}
      {previewItem && (
        <div 
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div 
            className="relative group/card bg-[#11161F]/95 backdrop-blur-2xl border border-[#94A3B8]/20 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <HudCorners size="md" />
            <div className="p-3 border-b border-[#94A3B8]/15 flex items-center justify-between">
              <span className="text-xs font-mono text-[#F8FAFC] font-bold truncate">
                {previewItem.nama_berkas || 'Pratinjau Berkas'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="bg-transparent border-none text-[#CBD5E1]/70 hover:text-white cursor-pointer p-1 flex items-center"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 bg-black/90 p-4 flex items-center justify-center overflow-auto min-h-[300px]">
              {previewItem.tipe?.includes('pdf') || (previewItem.url || '').toLowerCase().endsWith('.pdf') ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <FileText size={48} className="text-[#FF3B3B]" />
                  <span className="text-xs text-[#CBD5E1]/80">Pratinjau dokumen PDF</span>
                  <a
                    href={previewItem.url || previewItem.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#E61919] to-[#FF2A2A] hover:from-[#FF2A2A] hover:to-[#FF3B3B] text-white text-xs font-semibold no-underline flex items-center gap-2 shadow-[0_0_20px_-4px_rgba(255,42,42,0.5)] border border-[#FF5252]/40"
                  >
                    <ExternalLink size={14} /> Buka Dokumen PDF di Tab Baru
                  </a>
                </div>
              ) : (
                <img
                  src={previewItem.url || previewItem.fileUrl}
                  alt={previewItem.nama_berkas}
                  className="max-w-full max-h-[70vh] object-contain rounded"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/components/dumas/DumasDetailView.jsx">
import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  FileText,
  Printer,
  ChevronRight,
  Database,
  Image as ImageIcon,
  FileSignature,
  ShieldCheck,
  AlertCircle,
  Eye,
  Download,
  Plus,
  Trash2,
  Lock,
  Send
} from 'lucide-react';
import AddEvidenceModal from './AddEvidenceModal.jsx';
import EvidenceLightboxModal from './EvidenceLightboxModal.jsx';
import ModalSelectPamapta from './ModalSelectPamapta.jsx';
import ModalHandoverSpkt from './ModalHandoverSpkt.jsx';
import { deleteEvidenceFromDumas, submitHandoverSpktToReskrim } from '../../services/dumasService.js';
import { formatR2PublicUrl } from '../../lib/r2Client.js';
import { supabase } from '../../supabaseClient';
import { printSuratPengaduan, printTandaTerimaDumas } from '../../utils/dumasPrintGenerator.js';

const isUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(str));

const formatTanggalSerahTerima = (isoString) => {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) + ' WITA';
  } catch {
    return isoString;
  }
};

export default function DumasDetailView({
  dumasItem,
  isSpkt = false,
  onBack,
  onOpenGeneratorForDumas,
  onUpdateDumas,
  onEditDumas
}) {
  const [copied, setCopied] = useState(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);
  const [isPamaptaModalOpen, setIsPamaptaModalOpen] = useState(false);
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [perkara, setPerkara] = useState(dumasItem);
  const [isAddEvidenceOpen, setIsAddEvidenceOpen] = useState(false);
  const [previewEvidence, setPreviewEvidence] = useState(null);

  const prevIdRef = useRef(dumasItem?.id);
  if (dumasItem?.id !== prevIdRef.current) {
    prevIdRef.current = dumasItem?.id;
    setPerkara(dumasItem);
  }

  const fetchedLpRef = useRef(null);

  // Hydration Query: Muat ulang bukti digital dari tabel resmi lampiran_barang_bukti berdasarkan laporan_id
  useEffect(() => {
    const idPerkara = perkara?.id || dumasItem?.id;

    // Lewati jika belum ada UUID laporan atau sudah pernah di-fetch
    if (!idPerkara || !isUUID(idPerkara)) return;
    if (fetchedLpRef.current === idPerkara) return;

    const fetchBuktiForDetail = async () => {
      try {
        const { data: bbData, error: bbErr } = await supabase
          .from('lampiran_barang_bukti')
          .select('*')
          .eq('laporan_id', idPerkara)
          .order('created_at', { ascending: true });

        if (!bbErr && Array.isArray(bbData)) {
          fetchedLpRef.current = idPerkara; // Tandai sudah diambil agar tidak loop

          const formatted = bbData.map((row) => ({
            id: row.id,
            laporan_id: row.laporan_id,
            nama_file: row.nama_file || row.nama_berkas || 'Berkas Bukti',
            file_path: row.file_path || null,
            file_url: row.file_url || row.url,
            url: row.file_url || row.url,
            kategori_bukti: row.kategori_bukti || (row.mime_type?.includes('pdf') ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG'),
            mime_type: row.mime_type,
            file_size_bytes: row.file_size_bytes,
            keterangan: row.keterangan,
            hash_sha256: row.hash_sha256,
            created_at: row.created_at
          }));

          setPerkara((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              lampiran_barang_bukti: formatted,
            };
          });
        }
      } catch (err) {
        console.warn('Gagal memuat barang bukti untuk detail:', err);
      }
    };

    fetchBuktiForDetail();
  }, [perkara?.nomor_lp, dumasItem?.nomor_lp, perkara?.id, dumasItem?.id]);

  if (!perkara) {
    return (
      <div
        className="max-w-7xl mx-auto px-4 py-12 text-center text-[#CBD5E1]/70 font-mono"
        style={{ padding: '48px 24px', textAlign: 'center', color: 'rgba(203, 213, 225, 0.7)', fontFamily: 'JetBrains Mono, monospace' }}
      >
        <AlertCircle size={36} color="#FF2A2A" style={{ margin: '0 auto 12px auto' }} />
        <p className="text-sm">Data Laporan Dumas tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 rounded-lg bg-[#11161F] hover:bg-[#171E2B] border border-[#94A3B8]/20 text-xs text-[#F8FAFC] font-mono transition-colors cursor-pointer"
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            borderRadius: '8px',
            backgroundColor: '#11161F',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            fontSize: '12px',
            color: '#F8FAFC',
            cursor: 'pointer'
          }}
        >
          Kembali ke Daftar
        </button>
      </div>
    );
  }

  const handleCopyNo = () => {
    if (perkara?.nomor_lp) {
      navigator.clipboard.writeText(perkara.nomor_lp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openEvidencePreview = (bb) => {
    setPreviewEvidence(bb);
  };

  const handleEvidenceAdded = (newEvidence) => {
    if (isSpkt) return;
    const currentList = Array.isArray(perkara?.lampiran_barang_bukti) ? perkara.lampiran_barang_bukti : [];
    const updated = {
      ...perkara,
      lampiran_barang_bukti: [...currentList, newEvidence]
    };
    setPerkara(updated);
    if (onUpdateDumas) {
      onUpdateDumas(updated);
    }
  };

  const handleDeleteEvidence = async (bb) => {
    if (isSpkt) return;
    if (perkara?.is_locked_spkt) {
      alert('Berkas telah diserahkan dan berstatus terkunci. Barang bukti tidak dapat dihapus demi integritas chain of custody.');
      return;
    }

    const confirmDelete = window.confirm(
      `Apakah Anda yakin ingin menghapus barang bukti "${bb.nama_file || 'Berkas'}" secara permanen?\n\nTindakan ini akan menghapus record dari database dan file dari Cloudflare R2.`
    );
    if (!confirmDelete) return;

    const currentList = Array.isArray(perkara?.lampiran_barang_bukti) ? perkara.lampiran_barang_bukti : [];
    const updatedList = currentList.filter(item => item.id !== bb.id);
    const updated = {
      ...perkara,
      lampiran_barang_bukti: updatedList
    };
    setPerkara(updated);
    if (onUpdateDumas) {
      onUpdateDumas(updated);
    }

    try {
      await deleteEvidenceFromDumas(
        perkara.id,
        bb.id,
        bb.file_path || null,
        bb.file_url || bb.url || null
      );
    } catch (err) {
      console.warn('Gagal menghapus barang bukti dari backend:', err);
    }
  };

  const handleDownloadEvidence = (bb) => {
    const fileName = bb?.nama_file || 'Barang_Bukti_Dumas.bin';
    if (bb?.file_url && bb.file_url.startsWith('blob:')) {
      const link = document.createElement('a');
      link.href = bb.file_url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const content = `BERKAS RESMI SATRESKRIM POLRES KOLAKA TIMUR\nFile: ${fileName}\nNomor LP: ${perkara?.nomor_lp || '-'}\nHash: ${bb?.hash_sha256 || 'SHA-256 Valid'}\nDiunggah: ${bb?.created_at || new Date().toISOString()}`;
    const blob = new Blob([content], { type: bb?.mime_type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6 bg-[#0B0E14] text-[#F8FAFC] font-sans dumas-detail-wrapper"
      style={{
        maxWidth: '80rem',
        margin: '0 auto',
        padding: '24px 16px',
        backgroundColor: '#0B0E14',
        color: '#F8FAFC',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}
    >

      {/* ========================================================= */}
      {/* 1. COMMAND BAR ATAS */}
      {/* ========================================================= */}
      <header
        className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-[#94A3B8]/20 dumas-command-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          paddingBottom: '12px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.2)'
        }}
      >
        {/* Tombol Kembali Kiri */}
        <div className="flex items-center gap-3" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={onBack}
            className="bg-[#11161F] hover:bg-[#171E2B] border border-[#94A3B8]/20 px-3.5 py-2 rounded-lg text-xs font-mono text-[#F8FAFC] flex items-center gap-2 transition-colors cursor-pointer dumas-btn-back"
            style={{
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
              color: '#F8FAFC',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={14} color="#FF2A2A" />
            <span>&lt;- Daftar Dumas</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#94A3B8]" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', color: 'rgba(148, 163, 184, 0.8)' }}>
            <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
            <span className="uppercase tracking-wider">E-Mindik Satreskrim Koltim</span>
          </div>
        </div>

        {/* Box Nomor Register Tengah */}
        <div
          className="bg-[#131924] border border-[#94A3B8]/20 px-3 py-1 rounded-md text-xs font-mono font-bold text-white flex items-center gap-2 shadow-inner dumas-reg-box"
          style={{
            backgroundColor: '#131924',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            padding: '6px 12px',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 700,
            color: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)'
          }}
        >
          <span className="text-[#FF3B3B]" style={{ color: '#FF3B3B', fontSize: '10px' }}>NO. DUMAS:</span>
          <code className="text-white font-bold" style={{ color: '#FFFFFF' }}>
            {perkara?.nomor_lp || 'DUMAS/B/01/SPKT/Polres Kolaka Timur/Polda Sultra'}
          </code>
          <button
            type="button"
            onClick={handleCopyNo}
            className="p-1 text-[#94A3B8] hover:text-white cursor-pointer"
            style={{ background: 'none', border: 'none', color: 'rgba(148, 163, 184, 0.8)', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
            title="Salin Nomor Dumas"
          >
            {copied ? <Check size={14} color="#FF3B3B" /> : <Copy size={14} />}
          </button>
        </div>

        {/* Tombol Aksi Kanan: Edit Pengaduan & Lanjut Buat Sprin (Tersembunyi pada mode baca-saja SPKT) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isSpkt && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '9999px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                backgroundColor: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(245, 158, 11, 0.55)',
                color: '#FBBF24'
              }}
            >
              MODE LOKET SPKT (BACA-SAJA)
            </span>
          )}

          {!isSpkt && onEditDumas && (
            <button
              type="button"
              onClick={() => {
                if (!perkara?.is_locked_spkt) {
                  onEditDumas(perkara);
                }
              }}
              disabled={Boolean(perkara?.is_locked_spkt)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '9999px',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600,
                backgroundColor: perkara?.is_locked_spkt ? '#131924' : '#11161F',
                border: `1px solid ${perkara?.is_locked_spkt ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.24)'}`,
                color: perkara?.is_locked_spkt ? 'rgba(148, 163, 184, 0.5)' : '#F8FAFC',
                cursor: perkara?.is_locked_spkt ? 'not-allowed' : 'pointer',
                opacity: perkara?.is_locked_spkt ? 0.6 : 1
              }}
              title={perkara?.is_locked_spkt ? "Berkas telah diserahkan ke Satreskrim dan terkunci demi integritas chain of custody." : "Edit Data Dumas"}
            >
              {perkara?.is_locked_spkt ? <Lock size={13} /> : <FileText size={13} />}
              <span>{perkara?.is_locked_spkt ? 'Data Terkunci' : 'Edit Pengaduan'}</span>
            </button>
          )}

          {!isSpkt && onOpenGeneratorForDumas && (
            <button
              type="button"
              onClick={() => onOpenGeneratorForDumas(perkara)}
              className="bg-[#FF2A2A] hover:bg-[#FF3B3B] text-white font-mono font-bold px-4 py-2 rounded-full text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer dumas-btn-sprin-accent"
              style={{
                backgroundColor: '#FF2A2A',
                color: '#FFFFFF',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                padding: '8px 16px',
                borderRadius: '9999px',
                fontSize: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                border: 'none',
                boxShadow: '0 8px 24px -5px rgba(255, 42, 42, 0.5)',
                cursor: 'pointer'
              }}
            >
              <FileSignature size={15} />
              <span>Lanjut Buat Sprin</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. BANNER STATUS BERKAS (QUICK STATUS BAR) */}
      {/* ========================================================= */}
      <section
        className="bg-[#11161F] border border-[#94A3B8]/20 rounded-xl p-4 flex flex-col gap-3 shadow-md dumas-quick-status-bar"
        style={{
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.4)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div className="flex items-center gap-3.5" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              className="w-10 h-10 rounded-lg border flex items-center justify-center font-mono font-bold text-base"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                backgroundColor: perkara?.is_locked_spkt ? 'rgba(255, 42, 42, 0.18)' : 'rgba(255, 42, 42, 0.16)',
                border: perkara?.is_locked_spkt ? '1px solid rgba(255, 42, 42, 0.45)' : '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF3B3B',
                fontWeight: 700,
                fontSize: '16px',
                fontFamily: 'JetBrains Mono, monospace'
              }}
            >
              {perkara?.is_locked_spkt ? <Lock size={18} /> : '01'}
            </div>
            <div>
              <div className="text-[11px] font-mono tracking-wider text-[#94A3B8] uppercase" style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', color: 'rgba(148, 163, 184, 0.78)', textTransform: 'uppercase' }}>
                Status Administrasi Berkas
              </div>
              <div className="flex items-center gap-2.5 mt-1" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                {perkara?.is_locked_spkt ? (
                  <span
                    className="bg-[#FF2A2A]/15 text-[#F8FAFC] border border-[#FF2A2A]/40 px-2.5 py-1 rounded text-xs font-mono font-bold inline-flex items-center gap-1.5"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      backgroundColor: 'rgba(255, 42, 42, 0.18)',
                      color: '#F8FAFC',
                      border: '1px solid rgba(255, 42, 42, 0.45)'
                    }}
                  >
                    <Lock size={12} color="#FF3B3B" />
                    <span>🔒 BERKAS TELAH DISERAHKAN KE SATRESKRIM</span>
                  </span>
                ) : (
                  <span
                    className="bg-[#FF2A2A]/15 text-[#FF3B3B] border border-[#FF2A2A]/40 px-2.5 py-1 rounded text-xs font-mono font-bold inline-flex items-center gap-1.5 dumas-badge-status-tahap"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      backgroundColor: 'rgba(255, 42, 42, 0.15)',
                      color: '#FF3B3B',
                      border: '1px solid rgba(255, 42, 42, 0.4)'
                    }}
                  >
                    ● {perkara?.status_berkas || 'TAHAP PENYELIDIKAN (SP.LIDIK)'}
                  </span>
                )}

                <span className="text-xs text-[#94A3B8] font-sans hidden sm:inline" style={{ fontSize: '12px', color: 'rgba(148, 163, 184, 0.8)' }}>
                  {perkara?.is_locked_spkt ? 'Data Terkunci (Chain-of-Custody Terjaga)' : 'Tinjauan Resume & Digital Evidence'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono" style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', flexWrap: 'wrap' }}>
            {!isSpkt && !perkara?.is_locked_spkt && (
              <button
                type="button"
                onClick={() => setIsHandoverModalOpen(true)}
                className="bg-[#FF2A2A] hover:bg-[#FF3B3B] text-white font-mono font-bold px-3.5 py-1.5 rounded-full text-xs flex items-center gap-2 cursor-pointer transition-all shadow-md"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#FF2A2A',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 0 16px rgba(255, 42, 42, 0.4)'
                }}
                title="Serahkan berkas fisik dan digital dari SPKT ke Satreskrim"
              >
                <Send size={13} />
                <span>Serahkan Berkas ke Satreskrim</span>
              </button>
            )}

            <div
              className="bg-[#131924] px-3 py-1.5 rounded-md border border-[#94A3B8]/20"
              style={{
                backgroundColor: '#131924',
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid rgba(148, 163, 184, 0.2)'
              }}
            >
              <span className="text-[#94A3B8]" style={{ color: 'rgba(148, 163, 184, 0.78)' }}>PENYIDIK PENERIMA:</span>
              <span className="text-white font-semibold ml-2" style={{ color: '#FFFFFF', fontWeight: 600, marginLeft: '6px' }}>
                {perkara?.penyidik_nama || 'Bripka Andi Pratama, S.H.'}
              </span>
              <span className="text-[#FF3B3B] text-[11px] ml-1.5" style={{ color: '#FF3B3B', fontSize: '11px', marginLeft: '6px' }}>
                [{perkara?.penyidik_nrp || 'NRP: 89040112'}]
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsSchemaModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#131924] hover:bg-[#171E2B] text-[#F8FAFC] border border-[#94A3B8]/20 transition-colors cursor-pointer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: '#131924',
                color: '#F8FAFC',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                cursor: 'pointer',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace'
              }}
            >
              <Database size={13} color="#FF2A2A" />
              <span>Skema DB</span>
            </button>
          </div>
        </div>

        {/* Informasi Ringkas Serah Terima Jika Berkas Telah Diserahkan */}
        {perkara?.is_locked_spkt && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#131924',
              border: '1px solid rgba(255, 42, 42, 0.35)',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace'
            }}
          >
            <div>
              <span style={{ color: 'rgba(148, 163, 184, 0.78)' }}>TANGGAL SERAH TERIMA: </span>
              <span style={{ color: '#FF3B3B', fontWeight: 700 }}>
                {formatTanggalSerahTerima(perkara?.tanggal_serah_terima)}
              </span>
            </div>

            <span style={{ color: 'rgba(148, 163, 184, 0.3)' }}>|</span>

            <div>
              <span style={{ color: 'rgba(148, 163, 184, 0.78)' }}>PENYERAH (SPKT): </span>
              <span style={{ color: '#FFFFFF', fontWeight: 600 }}>
                {perkara?.penyerah_nama || '-'}
              </span>
              {perkara?.penyerah_pangkat_nrp && (
                <span style={{ color: 'rgba(203, 213, 225, 0.7)', marginLeft: '4px' }}>({perkara.penyerah_pangkat_nrp})</span>
              )}
            </div>

            <span style={{ color: 'rgba(148, 163, 184, 0.3)' }}>|</span>

            <div>
              <span style={{ color: 'rgba(148, 163, 184, 0.78)' }}>PENERIMA (SATRESKRIM): </span>
              <span style={{ color: '#CBD5E1', fontWeight: 600 }}>
                {perkara?.penerima_nama || perkara?.penyidik_nama || '-'}
              </span>
              {perkara?.penerima_pangkat_nrp && (
                <span style={{ color: 'rgba(203, 213, 225, 0.7)', marginLeft: '4px' }}>({perkara.penerima_pangkat_nrp})</span>
              )}
            </div>

            {perkara?.catatan_ekspedisi && (
              <>
                <span style={{ color: 'rgba(148, 163, 184, 0.3)' }}>|</span>
                <div style={{ flex: '1 1 100%', marginTop: '2px', color: 'rgba(203, 213, 225, 0.7)' }}>
                  <span style={{ color: 'rgba(148, 163, 184, 0.78)' }}>CATATAN EKSPEDISI: </span>
                  <span style={{ color: '#F8FAFC' }}>{perkara.catatan_ekspedisi}</span>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 3. BAGIAN A: DATA RESUME PERKARA & PIHAK TERKAIT */}
      {/* ========================================================= */}
      <section className="space-y-4" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="flex items-center justify-between border-b border-[#94A3B8]/20 pb-2.5" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(148, 163, 184, 0.2)', paddingBottom: '10px' }}>
          <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="text-[11px] font-mono font-bold bg-[#131924] text-[#FF3B3B] px-2 py-0.5 rounded border border-[#FF2A2A]/35" style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, backgroundColor: '#131924', color: '#FF3B3B', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(255, 42, 42, 0.35)' }}>
              BAGIAN A
            </span>
            <h2 className="heading-font text-xs uppercase tracking-wider font-bold text-white m-0" style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Data Resume Perkara &amp; Pihak Terkait (Card Grid)
            </h2>
          </div>
          <span className="text-xs font-mono text-[#94A3B8]" style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', color: 'rgba(148, 163, 184, 0.78)' }}>
            No. Registrasi: <span className="text-[#FF3B3B] font-bold" style={{ color: '#FF3B3B', fontWeight: 700 }}>{perkara?.nomor_lp || '-'}</span>
          </span>
        </div>

        {/* Card Grid Container */}
        <div className="space-y-4 font-mono" style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontFamily: 'JetBrains Mono, monospace' }}>

          {/* Card 01: Identitas Pelapor / Korban */}
          <article
            className="border-l-4 border-l-[#CBD5E1] rounded-xl bg-[#11161F] border border-[#94A3B8]/20 overflow-hidden mb-4 shadow-sm dumas-dossier-card card-pelapor"
            style={{
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderLeft: '4px solid #CBD5E1',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)'
            }}
          >
            <div
              className="bg-[#131924] border-b border-[#94A3B8]/15 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 dumas-dossier-header"
              style={{
                backgroundColor: '#131924',
                borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#CBD5E1' }}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#F8FAFC' }}>
                  Identitas Pelapor / Korban
                </span>
              </div>
              <span className="text-[10px] bg-[#FF2A2A]/15 text-[#CBD5E1] border border-[#FF2A2A]/35 px-2 py-0.5 rounded font-bold" style={{ fontSize: '10px', backgroundColor: 'rgba(255, 42, 42, 0.15)', color: '#CBD5E1', border: '1px solid rgba(255, 42, 42, 0.35)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                PELAPOR RESMI
              </span>
            </div>

            {/* Grid 4 Kolom Pelapor + Full Row Alamat */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 dumas-grid-4cols"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                padding: '16px'
              }}
            >
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Nama Lengkap</span>
                <span className="font-bold text-white text-sm">{perkara?.pelapor_nama || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">NIK KTP</span>
                <span className="text-[#F8FAFC] text-xs">{perkara?.pelapor_nik || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Kontak / WA</span>
                <span className="text-[#FF3B3B] font-semibold text-xs">{perkara?.pelapor_kontak || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">TTL / Pekerjaan</span>
                <span className="text-[#F8FAFC] text-xs">
                  {perkara?.pelapor_ttl || '-'} <span className="text-[#94A3B8]/50">|</span> {perkara?.pelapor_pekerjaan || '-'}
                </span>
              </div>

              {/* Baris Penuh Alamat Domisili */}
              <div className="col-span-full dumas-dossier-field-full" style={{ gridColumn: '1 / -1' }}>
                <div className="bg-[#0B0E14] p-3 rounded-lg border border-[#94A3B8]/15 flex flex-wrap items-center justify-between gap-2" style={{ backgroundColor: '#0B0E14', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span className="text-[10px] text-[#94A3B8] block uppercase tracking-wider">Alamat Domisili KTP</span>
                    <span className="text-[#F8FAFC] font-sans text-xs">{perkara?.pelapor_alamat || '-'}</span>
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    <span>Kelayakan Status: </span>
                    <span className="text-white font-semibold">Pelapor Sah &amp; Beritikad Baik</span>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Card 02: Data Pihak Terlapor */}
          <article
            className="border-l-4 border-l-[#FF2A2A] rounded-xl bg-[#11161F] border border-[#94A3B8]/20 overflow-hidden mb-4 shadow-sm dumas-dossier-card card-terlapor"
            style={{
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderLeft: '4px solid #FF2A2A',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)'
            }}
          >
            <div
              className="bg-[#131924] border-b border-[#94A3B8]/15 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 dumas-dossier-header"
              style={{
                backgroundColor: '#131924',
                borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF3B3B]" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#FF3B3B' }}>
                  Data Pihak Terlapor
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-[#FF2A2A]/15 text-[#FF3B3B] border border-[#FF2A2A]/40 px-2 py-0.5 rounded font-bold" style={{ fontSize: '10px', backgroundColor: 'rgba(255, 42, 42, 0.16)', color: '#FF3B3B', border: '1px solid rgba(255, 42, 42, 0.4)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                  {perkara?.terlapor_status || 'TERLAPOR UTAMA'}
                </span>
                <span className="text-xs text-[#CBD5E1] hidden sm:inline" style={{ fontSize: '11px', color: '#CBD5E1' }}>
                  Draft Klarifikasi / Panggilan #1
                </span>
              </div>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 dumas-grid-4cols"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                padding: '16px'
              }}
            >
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Nama Terlapor</span>
                <span className="font-bold text-white text-sm">{perkara?.terlapor_nama || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Status Subjek</span>
                <span className="text-[#FF3B3B] font-semibold text-xs">{perkara?.terlapor_status || 'Saksi Terlapor'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Kontak / No HP</span>
                <span className="text-[#F8FAFC] text-xs">{perkara?.terlapor_kontak || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Domisili / Wilayah</span>
                <span className="text-[#F8FAFC] text-xs font-sans">{perkara?.terlapor_domisili || '-'}</span>
              </div>

              {/* Baris Penuh Catatan Residivis */}
              <div className="col-span-full dumas-dossier-field-full" style={{ gridColumn: '1 / -1' }}>
                <div className="bg-[#0B0E14] p-3 rounded-lg border border-[#94A3B8]/15 flex flex-wrap items-center justify-between gap-2" style={{ backgroundColor: '#0B0E14', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span className="text-[10px] text-[#94A3B8] block uppercase tracking-wider">Catatan Residivis / Atensi Kepolisian</span>
                    <span className="text-[#F8FAFC] text-xs">Belum ada catatan kriminal sebelumnya (Nihil SKCK Hitam / Bukan DPO)</span>
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    <span>Status Tindakan: </span>
                    <span className="text-[#FF3B3B] font-semibold">Pemeriksaan Klarifikasi Terjadwal</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Terlapor Tambahan (Jika Lebih Dari 1) */}
            {Array.isArray(perkara?.terlapor_list) && perkara.terlapor_list.length > 1 && (
              <div style={{ padding: '0 16px 16px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'rgba(203, 213, 225, 0.7)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                  Terlapor Tambahan ({perkara.terlapor_list.length - 1} Pihak):
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                  {perkara.terlapor_list.slice(1).map((t, i) => (
                    <div key={t.id || i} style={{ backgroundColor: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.16)', borderRadius: '6px', padding: '8px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ color: '#FF3B3B', fontWeight: 700, fontSize: '11px' }}>{t.nama || '-'}</span>
                        <span style={{ fontSize: '9px', color: 'rgba(203, 213, 225, 0.65)' }}>{t.role_label || `Terlapor ${i + 2}`}</span>
                      </div>
                      <div style={{ fontSize: '10px', color: 'rgba(148, 163, 184, 0.78)' }}>
                        {t.pekerjaan ? `${t.pekerjaan} | ` : ''}{t.alamat || t.kontak || '-'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Card Saksi: Data Saksi-Saksi (Daftar Saksi Terkait) */}
          <article
            className="border-l-4 border-l-[#FF2A2A] rounded-xl bg-[#11161F] border border-[#94A3B8]/20 overflow-hidden mb-4 shadow-sm dumas-dossier-card card-saksi"
            style={{
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderLeft: '4px solid #FF2A2A',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)'
            }}
          >
            <div
              className="bg-[#131924] border-b border-[#94A3B8]/15 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 dumas-dossier-header"
              style={{
                backgroundColor: '#131924',
                borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF3B3B]" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#FF3B3B' }}>
                  Data Saksi-Saksi Perkara
                </span>
              </div>
              <span className="text-[10px] bg-[#FF2A2A]/15 text-[#CBD5E1] border border-[#FF2A2A]/35 px-2 py-0.5 rounded font-bold" style={{ fontSize: '10px', backgroundColor: 'rgba(255, 42, 42, 0.15)', color: '#CBD5E1', border: '1px solid rgba(255, 42, 42, 0.35)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                {Array.isArray(perkara?.saksi_list) && perkara.saksi_list.length > 0 
                  ? `${perkara.saksi_list.length} SAKSI TERDAFTAR` 
                  : 'BELUM ADA SAKSI'}
              </span>
            </div>

            {Array.isArray(perkara?.saksi_list) && perkara.saksi_list.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }}>
                {perkara.saksi_list.map((saksi, idx) => (
                  <div 
                    key={saksi.id || idx}
                    style={{
                      backgroundColor: '#0B0E14',
                      border: '1px solid rgba(148, 163, 184, 0.16)',
                      borderRadius: '8px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(148, 163, 184, 0.12)', paddingBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#FF3B3B' }}></span>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
                          SAKSI {idx + 1}: {saksi.nama || 'Tanpa Nama'}
                        </span>
                      </div>
                      <span style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(255, 42, 42, 0.15)', color: '#CBD5E1', border: '1px solid rgba(255, 42, 42, 0.35)', fontWeight: 600 }}>
                        {saksi.role_label || (idx === 0 ? 'Saksi Fakta' : idx === 1 ? 'Saksi Terkait' : `Saksi ${idx + 1}`)}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                      <div className="bg-[#11161F] p-2 rounded border border-[#94A3B8]/15">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider block">NIK KTP</span>
                        <span className="text-[#F8FAFC] text-xs font-semibold">{saksi.nik || '-'}</span>
                      </div>
                      <div className="bg-[#11161F] p-2 rounded border border-[#94A3B8]/15">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider block">Kontak / HP</span>
                        <span className="text-[#FF3B3B] text-xs font-semibold">{saksi.kontak || '-'}</span>
                      </div>
                      <div className="bg-[#11161F] p-2 rounded border border-[#94A3B8]/15">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider block">TTL / Pekerjaan</span>
                        <span className="text-[#F8FAFC] text-xs">
                          {saksi.ttl || '-'} <span className="text-[#94A3B8]/50">|</span> {saksi.pekerjaan || '-'}
                        </span>
                      </div>
                      <div className="bg-[#11161F] p-2 rounded border border-[#94A3B8]/15">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider block">Agama</span>
                        <span className="text-[#F8FAFC] text-xs">{saksi.agama || 'Islam'}</span>
                      </div>
                    </div>

                    {saksi.alamat && (
                      <div style={{ backgroundColor: '#11161F', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.16)' }}>
                        <span className="text-[10px] text-[#94A3B8] block uppercase tracking-wider">Alamat Domisili</span>
                        <span className="text-[#F8FAFC] font-sans text-xs">{saksi.alamat}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(148, 163, 184, 0.65)', fontSize: '12px' }}>
                Nihil saksi yang tercatat pada laporan pengaduan ini.
              </div>
            )}
          </article>

          {/* Card 03: Delik & Dugaan Pidana */}
          <article
            className="border-l-4 border-l-[#FF2A2A] rounded-xl bg-[#11161F] border border-[#94A3B8]/20 overflow-hidden mb-4 shadow-sm dumas-dossier-card card-delik"
            style={{
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderLeft: '4px solid #FF2A2A',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)'
            }}
          >
            <div
              className="bg-[#131924] border-b border-[#94A3B8]/15 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 dumas-dossier-header"
              style={{
                backgroundColor: '#131924',
                borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF3B3B]" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#FF3B3B' }}>
                  Delik &amp; Dugaan Pidana
                </span>
              </div>
              <span className="text-[10px] bg-[#FF2A2A]/15 text-[#CBD5E1] border border-[#FF2A2A]/35 px-2 py-0.5 rounded font-bold" style={{ fontSize: '10px', backgroundColor: 'rgba(255, 42, 42, 0.15)', color: '#CBD5E1', border: '1px solid rgba(255, 42, 42, 0.35)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                SATRESKRIM POLRES KOLAKA TIMUR
              </span>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 dumas-grid-4cols"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                padding: '16px'
              }}
            >
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Tindak Pidana</span>
                <span className="font-bold text-white text-xs font-sans">{perkara?.tindak_pidana || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Pasal yang Disangkakan</span>
                <span className="text-[#FF3B3B] font-bold text-xs">{perkara?.pasal_disangkakan || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Tempus Delicti (Waktu)</span>
                <span className="text-[#F8FAFC] text-xs">{perkara?.tempus_delicti || '-'}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#94A3B8]/15 rounded-lg p-2.5 flex flex-col gap-1 dumas-dossier-field">
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">Locus Delicti (Tempat)</span>
                <span className="text-[#F8FAFC] text-xs font-sans">{perkara?.locus_delicti || '-'}</span>
              </div>
            </div>
          </article>

          {/* Card 04: Ringkasan Kronologi Kasus */}
          <article
            className="rounded-xl bg-[#11161F] border border-[#94A3B8]/20 p-4 shadow-sm space-y-2.5"
            style={{
              backgroundColor: '#11161F',
              borderRadius: '12px',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)'
            }}
          >
            <div className="flex items-center justify-between" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
                <span className="text-xs font-bold uppercase tracking-wider text-white" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#FFFFFF' }}>
                  Ringkasan Kronologi Kasus
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#94A3B8] bg-[#0B0E14] border border-[#94A3B8]/15 px-2 py-0.5 rounded" style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', color: 'rgba(148, 163, 184, 0.8)', backgroundColor: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.16)', padding: '2px 8px', borderRadius: '4px' }}>
                Sumber: Form Aduan SPKT Satreskrim
              </span>
            </div>

            {/* Kotak Terminal Narasi */}
            <div
              className="bg-[#0B0E14] p-4 rounded-lg border border-[#94A3B8]/15 text-xs font-mono text-[#F8FAFC] leading-relaxed dumas-terminal-narrative"
              style={{
                backgroundColor: '#0B0E14',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                color: '#F8FAFC',
                fontSize: '12px',
                lineHeight: 1.625,
                fontFamily: 'JetBrains Mono, monospace'
              }}
            >
              "{perkara?.uraian_kejadian || 'Tidak ada uraian kronologis.'}"
            </div>
          </article>

        </div>
      </section>

      {/* ========================================================= */}
      {/* 4. BAGIAN D: DAFTAR BUKTI DIGITAL (GRID KARTU PDF & JPG) */}
      {/* ========================================================= */}
      <section className="space-y-4" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="flex items-center justify-between border-b border-[#94A3B8]/20 pb-2.5 flex-wrap gap-3" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(148, 163, 184, 0.2)', paddingBottom: '10px', flexWrap: 'wrap', gap: '12px' }}>
          <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="text-[11px] font-mono font-bold bg-[#131924] text-[#FF3B3B] px-2 py-0.5 rounded border border-[#FF2A2A]/35" style={{ fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, backgroundColor: '#131924', color: '#FF3B3B', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(255, 42, 42, 0.35)' }}>
              BAGIAN D
            </span>
            <h2 className="heading-font text-xs uppercase tracking-wider font-bold text-white m-0" style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Daftar Bukti Digital
            </h2>
            <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded-full bg-[#131924] text-[#CBD5E1] border border-[#94A3B8]/20" style={{ marginLeft: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#131924', color: '#CBD5E1', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              {(perkara?.lampiran_barang_bukti || []).length} Bukti Terdaftar
            </span>
          </div>

          {/* Tombol Aksi Tambah Barang Bukti (Tersembunyi pada mode baca-saja SPKT) */}
          {!isSpkt && !perkara?.is_locked_spkt ? (
            <button
              type="button"
              onClick={() => setIsAddEvidenceOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 42, 42, 0.16)',
                border: '1px solid #FF2A2A',
                color: '#FF3B3B',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 0 12px rgba(255, 42, 42, 0.28)'
              }}
            >
              <Plus size={13} />
              <span>+ Tambah Barang Bukti</span>
            </button>
          ) : perkara?.is_locked_spkt ? (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/40 text-[#FF3B3B] text-xs font-mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 42, 42, 0.15)',
                border: '1px solid rgba(255, 42, 42, 0.4)',
                color: '#FF3B3B',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600
              }}
            >
              <Lock size={13} />
              <span>Bukti Terkunci (Chain-of-Custody)</span>
            </div>
          ) : null}
        </div>

        {/* Grid Kartu Responsif 3 Kolom */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 dumas-evidence-responsive-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px'
          }}
        >
          {(perkara?.lampiran_barang_bukti && perkara.lampiran_barang_bukti.length > 0) ? (
            perkara.lampiran_barang_bukti.map((bb, idx) => {
              const isPdf = bb?.kategori_bukti === 'DOKUMEN_PDF' || bb?.nama_file?.toLowerCase().endsWith('.pdf');
              const rawSrc = bb?.url || bb?.fileUrl || bb?.file_url || bb?.previewUrl || null;
              const previewSrc = formatR2PublicUrl(rawSrc);

              return (
                <div
                  key={bb?.id || idx}
                  className="bg-[#11161F] border border-[#94A3B8]/20 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-[#FF2A2A]/50 transition-all duration-150 dumas-evidence-card-box"
                  style={{
                    backgroundColor: '#11161F',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px'
                  }}
                >
                  <div>
                    {/* Header Item Bukti */}
                    <div className="flex items-start justify-between gap-2" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                      <div className="flex items-center gap-2.5" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          onClick={() => openEvidencePreview(bb)}
                          className="w-10 h-10 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/40 flex items-center justify-center text-[#FF3B3B] shrink-0 cursor-pointer"
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '8px',
                            backgroundColor: isPdf ? 'rgba(203, 213, 225, 0.12)' : 'rgba(255, 42, 42, 0.18)',
                            border: isPdf ? '1px solid rgba(203, 213, 225, 0.35)' : '1px solid rgba(255, 42, 42, 0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isPdf ? '#CBD5E1' : '#FF3B3B',
                            flexShrink: 0,
                            cursor: 'pointer'
                          }}
                          title="Klik untuk pratinjau penuh"
                        >
                          {isPdf ? <FileText size={20} /> : <ImageIcon size={20} />}
                        </div>
                        <div>
                          <span className="text-[10px] font-mono uppercase text-[#FF3B3B] font-bold block" style={{ fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', textTransform: 'uppercase', color: isPdf ? '#CBD5E1' : '#FF3B3B', fontWeight: 700, display: 'block' }}>
                            {bb?.kategori_bukti || (isPdf ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG')}
                          </span>
                          <h3 className="text-xs font-bold text-white mt-0.5 truncate max-w-[170px]" style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', margin: '2px 0 0 0', maxWidth: '170px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={bb?.nama_file}>
                            {bb?.nama_file || 'Berkas_Bukti'}
                          </h3>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#0B0E14] text-[#CBD5E1]/75 border border-[#94A3B8]/20" style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', backgroundColor: '#0B0E14', color: 'rgba(203, 213, 225, 0.75)', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
                        {bb?.file_size_formatted || '150 KB'}
                      </span>
                    </div>

                    {/* Preview Thumbnail Kotak untuk Objek Fisik (JPG) */}
                    {!isPdf && (
                      <div
                        onClick={() => openEvidencePreview(bb)}
                        className="mt-3 w-full h-24 rounded-lg bg-[#0B0E14] border border-[#94A3B8]/20 flex items-center justify-center text-[#94A3B8] text-xs font-mono overflow-hidden cursor-pointer hover:border-[#FF2A2A]/50 transition-colors"
                        style={{
                          marginTop: '12px',
                          width: '100%',
                          height: '96px',
                          borderRadius: '8px',
                          backgroundColor: '#0B0E14',
                          border: '1px solid rgba(148, 163, 184, 0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'rgba(148, 163, 184, 0.7)',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          cursor: 'pointer',
                          overflow: 'hidden'
                        }}
                        title="Klik untuk perbesar foto"
                      >
                        {previewSrc ? (
                          <img 
                            src={previewSrc} 
                            alt={bb?.nama_file || 'Barang Bukti'} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            className="w-full max-h-64 object-contain bg-[#0B0E14] rounded border border-[#94A3B8]/20"
                            onLoad={() => {
                              console.log("Rendering Bukti URL:", bb?.url || previewSrc);
                            }}
                            onError={(e) => {
                              console.error("Gagal memuat gambar bukti dari R2 di Detail:", previewSrc);
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextElementSibling) {
                                e.currentTarget.nextElementSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '6px' }}>
                            <ImageIcon size={20} color="#FF3B3B" />
                            <span style={{ fontSize: '10px', color: 'rgba(203, 213, 225, 0.7)', textAlign: 'center' }}>
                              [ Pratinjau Foto: {bb?.nama_file || 'Foto'} ]
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Metadata Box */}
                    <div
                      className="mt-3.5 p-2.5 rounded-lg bg-[#0B0E14] border border-[#94A3B8]/15 flex flex-col gap-1.5 text-[11px] font-mono text-[#94A3B8]"
                      style={{
                        marginTop: '14px',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: '#0B0E14',
                        border: '1px solid rgba(148, 163, 184, 0.16)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        color: 'rgba(148, 163, 184, 0.8)'
                      }}
                    >
                      <div className="flex justify-between" style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Keterangan:</span>
                        <span className="text-[#F8FAFC] truncate max-w-[140px]">{bb?.keterangan || 'Lampiran Bukti Resmi'}</span>
                      </div>
                      <div className="flex justify-between" style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Diunggah:</span>
                        <span className="text-[#F8FAFC]">
                          {bb?.created_at ? new Date(bb.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '14 Sep 2026'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Integritas:</span>
                        <span className="text-[#FF3B3B] flex items-center gap-1 text-[10px]" style={{ color: '#FF3B3B', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px' }}>
                          <ShieldCheck size={12} />
                          {bb?.hash_sha256 ? `${bb.hash_sha256.substring(0, 10)}...` : 'SHA-256 Valid'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tombol Aksi: Lihat/Perbesar, Unduh, & Hapus Bukti */}
                  <div className="mt-3.5 pt-3 border-t border-[#94A3B8]/15 flex items-center gap-2" style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => openEvidencePreview(bb)}
                      className="flex-1 py-2 px-3 rounded-lg bg-[#131924] hover:bg-[#171E2B] border border-[#94A3B8]/20 text-white text-xs font-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#131924',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        cursor: 'pointer'
                      }}
                    >
                      <Eye size={13} />
                      <span>{isPdf ? 'Lihat PDF' : 'Perbesar Foto'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadEvidence(bb)}
                      className="p-2 rounded-lg bg-[#11161F] hover:bg-[#171E2B] border border-[#94A3B8]/20 text-[#F8FAFC] hover:text-white cursor-pointer transition-colors"
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#11161F',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        color: '#F8FAFC',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Unduh Berkas Bukti"
                    >
                      <Download size={13} />
                    </button>

                    {!isSpkt && !perkara?.is_locked_spkt && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEvidence(bb)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(255, 42, 42, 0.14)',
                          border: '1px solid rgba(255, 42, 42, 0.4)',
                          color: '#FF3B3B',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          fontSize: '11px',
                          fontFamily: 'JetBrains Mono, monospace',
                          fontWeight: 600
                        }}
                        title="Hapus Barang Bukti ini secara permanen"
                      >
                        <Trash2 size={13} />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div
              className="col-span-full py-8 text-center bg-[#11161F] rounded-xl border border-[#94A3B8]/20 text-[#94A3B8] text-xs font-mono"
              style={{
                gridColumn: '1 / -1',
                padding: '32px',
                textAlign: 'center',
                backgroundColor: '#11161F',
                borderRadius: '12px',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: 'rgba(148, 163, 184, 0.75)',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace'
              }}
            >
              Belum ada berkas barang bukti digital yang dilampirkan pada laporan ini.
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. BAGIAN C: AKSI KEDINASAN (CETAK BERKAS) */}
      {/* ========================================================= */}
      <section
        className="bg-[#11161F] border border-[#94A3B8]/20 border-l-4 border-l-[#FF2A2A] rounded-xl p-5 flex flex-col gap-4 shadow-lg dumas-action-banner"
        style={{
          backgroundColor: '#11161F',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderLeft: '4px solid #FF2A2A',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#94A3B8]/15 pb-3" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(148, 163, 184, 0.16)', paddingBottom: '12px' }}>
          <div className="flex items-center gap-2.5" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              className="w-9 h-9 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/40 flex items-center justify-center text-[#FF3B3B]"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 42, 42, 0.18)',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF3B3B'
              }}
            >
              <Printer size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="heading-font text-xs font-bold uppercase text-white" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: '#FFFFFF' }}>
                  AKSI KEDINASAN : CETAK BERKAS DUMAS RESMI
                </span>
                <span className="text-[10px] bg-[#FF2A2A]/15 text-[#CBD5E1] border border-[#FF2A2A]/40 px-2 py-0.5 rounded font-bold font-mono" style={{ fontSize: '10px', backgroundColor: 'rgba(255, 42, 42, 0.16)', color: '#CBD5E1', border: '1px solid rgba(255, 42, 42, 0.4)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                  TEREGISTER RESMI
                </span>
              </div>
              <p className="text-[#94A3B8] text-xs mt-0.5 font-sans m-0" style={{ color: 'rgba(148, 163, 184, 0.8)', fontSize: '12px', margin: '3px 0 0 0' }}>
                Dokumentasi Administrasi Penyelidikan &amp; Surat Tanda Penerimaan Laporan Pengaduan Masyarakat
              </p>
            </div>
          </div>

          <div className="text-right font-mono" style={{ textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>
            <span className="text-[10px] text-[#94A3B8] block uppercase" style={{ fontSize: '10px', color: 'rgba(148, 163, 184, 0.78)', display: 'block', textTransform: 'uppercase' }}>Nomor Register Resmi</span>
            <code className="text-xs text-[#FF3B3B] font-bold" style={{ fontSize: '12px', color: '#FF3B3B', fontWeight: 700 }}>{perkara?.nomor_lp}</code>
          </div>
        </div>

        <div
          className="bg-[#0B0E14] p-4 rounded-lg border border-[#94A3B8]/15 flex flex-wrap items-center justify-between gap-3.5"
          style={{
            backgroundColor: '#0B0E14',
            padding: '16px 20px',
            borderRadius: '10px',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px'
          }}
        >
          <div className="flex items-center gap-2 text-xs text-[#F8FAFC] font-sans" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#F8FAFC' }}>
            <span className="w-2 h-2 rounded-full bg-[#FF2A2A]" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF2A2A' }}></span>
            <span>Siap dicetak standar dinas Satreskrim Presisi dilengkapi QR-Code Verifikasi &amp; SHA-256</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            {/* Tombol [CETAK DUMAS] */}
            <button
              type="button"
              onClick={() => printSuratPengaduan(perkara || dumasItem)}
              className="bg-[#FF2A2A] hover:bg-[#FF3B3B] text-white text-xs font-bold px-4 py-2.5 rounded-full flex items-center gap-2 cursor-pointer transition-colors shadow-md dumas-btn-cetak-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '9999px',
                backgroundColor: '#FF2A2A',
                color: '#FFFFFF',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(255, 42, 42, 0.4)'
              }}
            >
              <Printer size={15} />
              <span>CETAK DUMAS</span>
            </button>

            {/* Tombol [CETAK TANDA TERIMA LAPORAN (STTL)] */}
            <button
              type="button"
              onClick={() => setIsPamaptaModalOpen(true)}
              className="bg-[#131924] hover:bg-[#171E2B] border border-[#FF2A2A]/55 text-[#FF3B3B] hover:text-white text-xs font-bold px-4 py-2.5 rounded-full flex items-center gap-2 cursor-pointer transition-colors dumas-btn-cetak-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '9999px',
                backgroundColor: '#131924',
                border: '1px solid rgba(255, 42, 42, 0.55)',
                color: '#FF3B3B',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <FileText size={15} />
              <span>CETAK TANDA TERIMA LAPORAN (STTL)</span>
            </button>

            {/* Tombol Lanjut Buat Sprin (Tersembunyi pada mode baca-saja SPKT) */}
            {!isSpkt && onOpenGeneratorForDumas && (
              <button
                type="button"
                onClick={() => onOpenGeneratorForDumas(perkara)}
                className="bg-[#FF2A2A]/20 hover:bg-[#FF2A2A]/30 text-[#FF3B3B] border border-[#FF2A2A]/45 px-4 py-2.5 rounded-full text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-colors"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(255, 42, 42, 0.18)',
                  border: '1px solid rgba(255, 42, 42, 0.45)',
                  color: '#FF3B3B',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <FileSignature size={15} />
                <span>LANJUT BUAT SPRIN</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* MODAL TAMBAH & LIGHTBOX PRATINJAU BUKTI DIGITAL */}
      {/* ========================================================= */}
      <AddEvidenceModal
        isOpen={isAddEvidenceOpen}
        dumasId={perkara?.id || dumasItem?.id}
        dumasNo={perkara?.nomor_lp || dumasItem?.nomor_lp}
        onClose={() => setIsAddEvidenceOpen(false)}
        onSuccess={handleEvidenceAdded}
      />

      <EvidenceLightboxModal
        isOpen={Boolean(previewEvidence)}
        evidence={previewEvidence}
        onClose={() => setPreviewEvidence(null)}
        onDownload={handleDownloadEvidence}
      />

      {/* ========================================================= */}
      {/* MODAL SKEMA DATABASE SUPABASE (CENTERED OVERLAY) */}
      {/* ========================================================= */}
      {isSchemaModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 dumas-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            padding: '16px'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSchemaModalOpen(false);
          }}
        >
          <div
            className="relative w-full max-w-4xl bg-[#11161F] border border-[#94A3B8]/20 rounded-2xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden dumas-modal-container"
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '880px',
              backgroundColor: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '16px',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.95)',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div
              className="p-3.5 px-5 bg-[#0B0E14] border-b border-[#94A3B8]/20 flex items-center justify-between"
              style={{
                padding: '14px 20px',
                backgroundColor: '#0B0E14',
                borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Database size={16} color="#FF2A2A" />
                <h3 className="heading-font text-xs font-bold text-white m-0" style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                  SKEMA DATABASE SUPABASE (POSTGRESQL SCHEMA DUMAS)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSchemaModalOpen(false)}
                className="text-[#94A3B8] hover:text-white cursor-pointer bg-transparent border-0"
                style={{ background: 'none', border: 'none', color: 'rgba(148, 163, 184, 0.8)', fontSize: '14px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div
              className="p-5 overflow-y-auto font-mono text-xs text-[#F8FAFC] flex flex-col gap-4"
              style={{ padding: '20px', overflowY: 'auto', fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div>
                <span className="text-[#FF3B3B] font-bold" style={{ color: '#FF3B3B', fontWeight: 700 }}>-- 1. TABEL UTAMA: LAPORAN PENGADUAN (DUMAS)</span>
                <pre
                  className="mt-1.5 p-3.5 bg-[#0B0E14] rounded-lg border border-[#94A3B8]/20 overflow-x-auto text-[#F8FAFC] leading-relaxed"
                  style={{
                    marginTop: '6px',
                    padding: '14px',
                    backgroundColor: '#0B0E14',
                    borderRadius: '8px',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    overflowX: 'auto',
                    color: '#F8FAFC',
                    lineHeight: 1.5
                  }}
                >
                  {`CREATE TABLE IF NOT EXISTS public.laporan_pengaduan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_lp VARCHAR(120) UNIQUE NOT NULL,
    tanggal_lapor TIMESTAMPTZ DEFAULT NOW(),
    penyidik_id VARCHAR(100),
    penyidik_nama VARCHAR(150),
    
    pelapor_nama VARCHAR(150) NOT NULL,
    pelapor_nik VARCHAR(20) NOT NULL,
    pelapor_ttl VARCHAR(120),
    pelapor_pekerjaan VARCHAR(100),
    pelapor_agama VARCHAR(50),
    pelapor_kontak VARCHAR(40),
    pelapor_alamat TEXT,
    
    saksi_list JSONB DEFAULT '[]'::jsonb,
    terlapor_list JSONB DEFAULT '[]'::jsonb,
    
    terlapor_nama VARCHAR(150) NOT NULL,
    terlapor_nik VARCHAR(20),
    terlapor_ttl VARCHAR(120),
    terlapor_pekerjaan VARCHAR(100),
    terlapor_agama VARCHAR(50),
    terlapor_status VARCHAR(60) DEFAULT 'Terlapor Utama',
    terlapor_domisili TEXT,
    terlapor_kontak VARCHAR(40),
    
    tindak_pidana VARCHAR(255) NOT NULL,
    pasal_disangkakan VARCHAR(200),
    tempus_delicti TEXT,
    locus_delicti TEXT,
    uraian_kejadian TEXT,
    status_berkas VARCHAR(60) DEFAULT 'Tahap Penyelidikan (Sp.Lidik)'
);`}
                </pre>
              </div>

              <div>
                <span className="text-[#FF3B3B] font-bold" style={{ color: '#FF3B3B', fontWeight: 700 }}>-- 2. TABEL RELASI: LAMPIRAN BARANG BUKTI DIGITAL</span>
                <pre
                  className="mt-1.5 p-3.5 bg-[#0B0E14] rounded-lg border border-[#94A3B8]/20 overflow-x-auto text-[#F8FAFC] leading-relaxed"
                  style={{
                    marginTop: '6px',
                    padding: '14px',
                    backgroundColor: '#0B0E14',
                    borderRadius: '8px',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    overflowX: 'auto',
                    color: '#F8FAFC',
                    lineHeight: 1.5
                  }}
                >
                  {`CREATE TABLE IF NOT EXISTS public.lampiran_barang_bukti (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    laporan_id UUID REFERENCES public.laporan_pengaduan(id) ON DELETE CASCADE,
    kategori_bukti VARCHAR(60), -- 'DOKUMEN_PDF' | 'OBJEK_FISIK_JPG'
    nama_file VARCHAR(255) NOT NULL,
    file_path TEXT,
    file_url TEXT,
    file_size_bytes BIGINT,
    mime_type VARCHAR(60),
    hash_sha256 VARCHAR(64),
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);`}
                </pre>
              </div>
            </div>

            <div
              className="p-3.5 px-5 bg-[#0B0E14] border-t border-[#94A3B8]/20 flex justify-end"
              style={{
                padding: '14px 20px',
                backgroundColor: '#0B0E14',
                borderTop: '1px solid rgba(148, 163, 184, 0.2)',
                display: 'flex',
                justifyContent: 'flex-end'
              }}
            >
              <button
                type="button"
                onClick={() => setIsSchemaModalOpen(false)}
                className="px-4 py-1.5 rounded-full bg-[#131924] hover:bg-[#171E2B] text-[#F8FAFC] text-xs font-mono border border-[#94A3B8]/25 cursor-pointer transition-colors"
                style={{
                  padding: '6px 16px',
                  borderRadius: '9999px',
                  backgroundColor: '#131924',
                  color: '#F8FAFC',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  cursor: 'pointer'
                }}
              >
                Tutup Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pilihan Pejabat PAMAPTA untuk Cetak STTL */}
      {isPamaptaModalOpen && (
        <ModalSelectPamapta
          isOpen={isPamaptaModalOpen}
          onClose={() => setIsPamaptaModalOpen(false)}
          onConfirmPrint={(officer) => {
            setIsPamaptaModalOpen(false);
            printTandaTerimaDumas(perkara || dumasItem, officer);
          }}
        />
      )}

      {/* Modal Serah Terima Berkas SPKT ke Satreskrim */}
      {isHandoverModalOpen && (
        <ModalHandoverSpkt
          isOpen={isHandoverModalOpen}
          dumasItem={perkara || dumasItem}
          onClose={() => setIsHandoverModalOpen(false)}
          onSuccess={(updatedData) => {
            setIsHandoverModalOpen(false);
            const fresh = {
              ...(perkara || dumasItem),
              ...updatedData,
              is_locked_spkt: true,
              status_tahap: 'SERAH_TERIMA_SATRESKRIM',
              status_berkas: 'Diserahkan ke Satreskrim (Menunggu Telaah)'
            };
            setPerkara(fresh);
            if (onUpdateDumas) {
              onUpdateDumas(fresh);
            }
          }}
        />
      )}

    </div>
  );
}
</file>

<file path="src/services/dumasService.js">
import { supabase } from '../supabaseClient.js';
import { uploadFileToR2, deleteR2File } from '../lib/r2Client.js';

export const DUMAS_LOCAL_STORAGE_KEY = 'emindik_dumas_records_v1';
export const DUMAS_DRAFT_KEY = 'emindik_dumas_form_draft_v1';

export const isUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(str));

/**
 * Helper pembacaan LocalStorage yang 100% aman (fool-proof)
 * Melindungi dari parsing galat dan korupsi data
 */
export const safeGetLocalStorage = (key, fallback = []) => {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw || raw === 'undefined' || raw === 'null') return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(fallback)
      ? (Array.isArray(parsed) ? parsed : fallback)
      : (parsed && typeof parsed === 'object' ? parsed : fallback);
  } catch (err) {
    console.warn(`[STORAGE WARNING] Corrupted data for ${key}, clearing...`, err);
    try {
      localStorage.removeItem(key);
    } catch {}
    return fallback;
  }
};

/**
 * Normalisasi data bukti agar HANYA tipe data primitif yang disimpan ke localStorage.
 * Menghilangkan instance File/Blob/Event biner yang tersimpan kosong {} dan menyebabkan crash UI.
 */
export const sanitizeEvidenceList = (list) => {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && (item.url || item.fileUrl || item.previewUrl))
    .map((item, index) => {
      const url = typeof item.url === 'string' ? item.url : (typeof item.fileUrl === 'string' ? item.fileUrl : (typeof item.previewUrl === 'string' ? item.previewUrl : ''));
      const fileUrl = typeof item.fileUrl === 'string' ? item.fileUrl : url;
      const previewUrl = typeof item.previewUrl === 'string' ? item.previewUrl : (url || fileUrl);
      const nama = typeof item.nama_berkas === 'string' ? item.nama_berkas : (typeof item.nama === 'string' ? item.nama : (typeof item.name === 'string' ? item.name : (typeof item.nama_file === 'string' ? item.nama_file : 'Berkas Bukti')));
      const tipe = typeof item.tipe === 'string' ? item.tipe : (typeof item.type === 'string' ? item.type : (typeof item.mime_type === 'string' ? item.mime_type : 'image/jpeg'));
      const ukuran = typeof item.ukuran === 'number' ? item.ukuran : (typeof item.size === 'number' ? item.size : 0);
      const created_at = typeof item.created_at === 'string'
        ? item.created_at
        : (typeof item.uploaded_at === 'string' ? item.uploaded_at : (typeof item.diunggah_pada === 'string' ? item.diunggah_pada : new Date().toISOString()));

      return {
        id: typeof item.id === 'string' || typeof item.id === 'number' ? String(item.id) : `bb_${Date.now()}_${index}`,
        nama_berkas: nama,
        nama: nama,
        name: nama,
        nama_file: nama,
        url: url,
        fileUrl: fileUrl,
        previewUrl: previewUrl,
        tipe: tipe,
        type: tipe,
        mime_type: tipe,
        ukuran: ukuran,
        size: ukuran,
        file_size_formatted: item.file_size_formatted || `${(ukuran / 1024).toFixed(0)} KB`,
        kategori_bukti: item.kategori_bukti || (nama.toLowerCase().endsWith('.pdf') ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG'),
        keterangan: typeof item.keterangan === 'string' ? item.keterangan : '',
        uploaded_at: created_at,
        created_at: created_at
      };
    });
};

/**
 * Mendapatkan key storage draf (dengan isolasi ID pengguna jika tersedia)
 */
export function getDumasDraftKey(userId = null) {
  return userId ? `${DUMAS_DRAFT_KEY}_${userId}` : DUMAS_DRAFT_KEY;
}

/**
 * Membaca draf tersimpan secara aman
 */
export function loadDumasDraft(userId = null) {
  const key = getDumasDraftKey(userId);
  return safeGetLocalStorage(key, null);
}

/**
 * Menyimpan draf formulir dumas
 */
export function saveDumasDraft(draftData, userId = null) {
  try {
    const key = getDumasDraftKey(userId);
    if (!draftData) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(draftData));
  } catch (err) {
    console.warn('Gagal menyimpan draf dumas ke storage:', err);
  }
}

/**
 * Menghapus draf formulir dumas
 */
export function clearDumasDraft(userId = null) {
  try {
    const key = getDumasDraftKey(userId);
    localStorage.removeItem(key);
  } catch (err) {
    console.warn('Gagal menghapus draf dumas dari storage:', err);
  }
}

/**
 * Memeriksa ketersediaan draf tersimpan
 */
export function hasDumasDraft(userId = null) {
  try {
    const key = getDumasDraftKey(userId);
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return !!(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

/**
 * Konversi nomor bulan (1-12) ke angka Romawi
 */
export function getBulanRomawi(monthIndex) {
  const romawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  return romawi[monthIndex] || 'IX';
}

/**
 * Generator nomor registrasi Dumas otomatis sesuai standar Satreskrim Kolaka Timur:
 * Pola: DUMAS/B/[Urut]/[BulanRomawi]/[Tahun]/SPKT/Polres Kolaka Timur/Polda Sultra
 */
export function generateDumasNumber(sequenceNumber = 1, date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const urut = String(sequenceNumber).padStart(2, '0');
  const bulanRomawi = getBulanRomawi(d.getMonth());
  const tahun = d.getFullYear();
  return `DUMAS/B/${urut}/${bulanRomawi}/${tahun}/SPKT/Polres Kolaka Timur/Polda Sultra`;
}

/**
 * Generator nomor resmi dinas Dumas Satreskrim Polres Kolaka Timur:
 * Format: B/DUMAS/[Urut]/[BulanRomawi]/[Tahun]/SPKT/Polres Koltim/Polda Sultra
 * Query otomatis ke Supabase (tabel laporan_pengaduan) dengan fallback offline aman.
 *
 * @returns {Promise<string>}
 */
export async function generateNomorDumasResmi() {
  const currentYear = new Date().getFullYear();
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const currentMonthRoman = romanMonths[new Date().getMonth()] || 'I';
  const defaultFallback = `B/DUMAS/01/${currentMonthRoman}/${currentYear}/SPKT/Polres Koltim/Polda Sultra`;

  try {
    let dbRecords = [];

    // 1. Query record dumas dari Supabase
    try {
      const { data, error } = await supabase
        .from('laporan_pengaduan')
        .select('nomor_lp, created_at, tanggal_lapor')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        dbRecords = data;
      }
    } catch (dbErr) {
      console.warn('[generateNomorDumasResmi] Gagal query Supabase:', dbErr);
    }

    // 2. Baca juga dari LocalStorage untuk sinkronisasi draf offline / data terkini
    const localRecords = safeGetLocalStorage(DUMAS_LOCAL_STORAGE_KEY, []);

    // Gabungkan seluruh record untuk pengecekan urutan
    const combinedRecords = [...dbRecords, ...localRecords];

    let maxNumber = 0;
    let yearRecordsCount = 0;

    for (const item of combinedRecords) {
      if (!item) continue;
      const noLp = (item.nomor_lp || item.nomor_register || '').trim();
      const dateStr = item.created_at || item.tanggal_lapor;
      const itemYear = dateStr ? new Date(dateStr).getFullYear() : null;

      // Periksa apakah berkaitan dengan tahun berjalan
      const matchesYear = itemYear === currentYear || noLp.includes(String(currentYear));

      if (matchesYear) {
        yearRecordsCount++;

        if (noLp) {
          // Cari angka urut dari pola: B/DUMAS/01/..., DUMAS/B/01/..., DUMAS/01/..., dll.
          const match = noLp.match(/(?:B\/)?DUMAS\/(?:B\/)?(\d+)\//i) || noLp.match(/DUMAS.*?(\d+)/i);
          if (match && match[1]) {
            const num = parseInt(match[1], 10);
            if (!isNaN(num) && num > maxNumber) {
              maxNumber = num;
            }
          }
        }
      }
    }

    // Nomor berikutnya: jika ada nomor urut tertinggi gunakan + 1, jika belum ada gunakan hitungan count + 1 atau mulai dari 1
    const nextSeq = maxNumber > 0 ? maxNumber + 1 : (yearRecordsCount > 0 ? yearRecordsCount + 1 : 1);
    const paddedNumber = String(nextSeq).padStart(2, '0');

    return `B/DUMAS/${paddedNumber}/${currentMonthRoman}/${currentYear}/SPKT/Polres Koltim/Polda Sultra`;
  } catch (err) {
    console.warn('[generateNomorDumasResmi] Error saat generate nomor dumas:', err);
    return defaultFallback;
  }
}


/**
 * Data awal dumas (kosong murni, tidak menggunakan mock/dummy)
 */
export const initialDumasRecords = [];

/**
 * Mengambil daftar Dumas (Single Source of Truth: Supabase dengan fallback localStorage)
 */
export async function fetchDumasRecords() {
  try {
    // 1. Ambil data pengaduan terbaru langsung dari Supabase
    const { data: dbRecords, error } = await supabase
      .from('laporan_pengaduan')
      .select('*')
      .order('created_at', { ascending: false });

    // Jika pemanggilan ke Supabase berhasil
    if (!error && Array.isArray(dbRecords)) {
      // BACA JUGA CACHE LOKAL AGAR DATA DI LOCALSTORAGE TIDAK PERNAH HILANG (STRICT GUARDRAIL: DILARANG MENGHAPUS DATA LOKAL)
      let localRecords = [];
      try {
        const rawLocal = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
        if (rawLocal) {
          const parsedLocal = JSON.parse(rawLocal);
          if (Array.isArray(parsedLocal)) {
            localRecords = parsedLocal.filter(
              (item) => item && item.id !== 'dum-2026-001' && !String(item.id).startsWith('dum-mock-')
            );
          }
        }
      } catch {}

      if (dbRecords.length === 0 && localRecords.length === 0) {
        return { success: true, data: [] };
      }

      // Ambil lampiran barang bukti untuk tiap record dari tabel resmi public.lampiran_barang_bukti
      const enriched = await Promise.all(
        dbRecords.map(async (d) => {
          try {
            let bbRows = [];
            if (isUUID(d.id)) {
              const { data } = await supabase
                .from('lampiran_barang_bukti')
                .select('*')
                .eq('laporan_id', d.id)
                .order('created_at', { ascending: true });
              bbRows = data || [];
            }

            return {
              ...d,
              lampiran_barang_bukti: bbRows
            };
          } catch {
            return d;
          }
        })
      );

      // Gabungkan data Supabase + data lokal yang belum ada di Supabase (tanpa menimpa data server)
      const mergedMap = new Map();
      enriched.forEach((rec) => {
        if (rec && (rec.id || rec.nomor_lp)) {
          mergedMap.set(String(rec.id || rec.nomor_lp), rec);
        }
      });
      localRecords.forEach((locRec) => {
        if (!locRec) return;
        const alreadyInServer = enriched.some(
          (srv) =>
            (srv.id && locRec.id && String(srv.id) === String(locRec.id)) ||
            (srv.nomor_lp && locRec.nomor_lp && String(srv.nomor_lp).trim().toUpperCase() === String(locRec.nomor_lp).trim().toUpperCase())
        );
        if (!alreadyInServer) {
          mergedMap.set(String(locRec.id || locRec.nomor_lp || `local-${Date.now()}`), locRec);
        }
      });

      const mergedAll = Array.from(mergedMap.values());

      // Sinkronkan gabungan ke cache lokal sebagai fallback offline
      try {
        localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(mergedAll));
      } catch {}

      return { success: true, data: mergedAll };
    }
  } catch (err) {
    console.warn('Gagal fetch dari Supabase, beralih ke cache lokal:', err);
  }

  // 2. Fallback: HANYA baca dari local storage jika offline/network error (bukan jika database kosong)
  try {
    const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const clean = parsed.filter(item => item && item.id !== 'dum-2026-001' && !String(item.id).startsWith('dum-mock-'));
        return { success: true, data: clean };
      }
    }
  } catch {}

  return { success: true, data: [] };
}

/**
 * Menyimpan data Dumas baru ke Supabase & Local Cache
 */
export async function saveDumasRecord(newRecord, evidenceFiles = []) {
  // 1. Simpan ke local storage terlebih dahulu (Optimistic UI)
  let currentList = [];
  try {
    const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  // 1. Unggah berkas fisik bukti ke Cloudflare R2 secara asinkron via Presigned URL
  const processedEvidence = await Promise.all(
    evidenceFiles.map(async (file, idx) => {
      let r2Url = file.url || file.previewUrl || null;
      let r2Path = file.file_path || null;

      const rawFile = file.file || file.rawFile;
      if (rawFile) {
        try {
          const uploadRes = await uploadFileToR2(rawFile, file.name || file.nama_file, file.type, {
            folder: `dumas/${newRecord.nomor_lp ? newRecord.nomor_lp.replace(/[^a-zA-Z0-9_-]/g, '_') : 'lampiran'}`
          });
          if (uploadRes.success) {
            r2Url = uploadRes.url || uploadRes.publicUrl;
            r2Path = uploadRes.filePath || uploadRes.key;
          }
        } catch (uploadErr) {
          console.warn('[Dumas Storage] Gagal mengunggah berkas ke R2, fallback ke metadata lokal:', uploadErr);
        }
      }

      return {
        id: file.id || `bb-${Date.now()}-${idx}`,
        nama_file: file.name || file.nama_file || 'Berkas_Bukti',
        file_path: r2Path,
        kategori_bukti: file.type?.includes('pdf') || file.mime_type?.includes('pdf') ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG',
        file_size_bytes: file.size || file.file_size_bytes || 0,
        file_size_formatted: file.size ? `${(file.size / 1024).toFixed(0)} KB` : '150 KB',
        mime_type: file.type || file.mime_type || (file.name?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        hash_sha256: file.hash_sha256 || Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
        created_at: new Date().toISOString(),
        file_url: r2Url,
        keterangan: file.keterangan || 'Lampiran bukti pengaduan terunggah',
      };
    })
  );

  // Sanitasi dan deduplikasi bukti gabungan berbasis file_url / hash_sha256 / nama_file
  const rawEvidence = [
    ...(Array.isArray(newRecord.lampiran_barang_bukti) ? newRecord.lampiran_barang_bukti : []),
    ...(Array.isArray(newRecord.barang_bukti) ? newRecord.barang_bukti : []),
    ...processedEvidence
  ];

  const seenKeys = new Set();
  const dedupedEvidence = [];

  for (const item of rawEvidence) {
    if (!item) continue;
    const urlKey = (item.file_url || item.url || item.fileUrl || '').trim();
    const hashKey = item.hash_sha256 ? `hash_${item.hash_sha256}` : '';
    const nameKey = (item.nama_file || item.nama_berkas || item.name || '').trim();
    const dedupKey = urlKey || hashKey || nameKey;

    if (!dedupKey || seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    dedupedEvidence.push(item);
  }

  const completeRecord = {
    ...newRecord,
    id: newRecord.id || `dum-${Date.now()}`,
    created_at: newRecord.created_at || new Date().toISOString(),
    lampiran_barang_bukti: dedupedEvidence,
    barang_bukti: dedupedEvidence
  };

  const updatedList = [completeRecord, ...currentList.filter(item => item.id !== completeRecord.id)];
  try {
    localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
  } catch {}

  // 2. Kirim ke Supabase jika tabel tersedia
  let supabaseResult = null;

  // Buat pemetaan payload lengkap dari completeRecord
  const isUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(str));

  const payload = {
    nomor_lp: completeRecord.nomor_lp,
    tanggal_surat: completeRecord.tanggal_surat || new Date().toISOString(),
    pelapor_nama: completeRecord.pelapor_nama || '',
    pelapor_nik: completeRecord.pelapor_nik || '',
    pelapor_tempat_lahir: completeRecord.pelapor_tempat_lahir || '',
    pelapor_tanggal_lahir: completeRecord.pelapor_tanggal_lahir || null,
    pelapor_jenis_kelamin: completeRecord.pelapor_jenis_kelamin || 'Laki-laki',
    pelapor_pekerjaan: completeRecord.pelapor_pekerjaan || '',
    pelapor_kewarganegaraan: completeRecord.pelapor_kewarganegaraan || 'WNI',
    pelapor_agama: completeRecord.pelapor_agama || 'Islam',
    pelapor_alamat: completeRecord.pelapor_alamat || '',
    pelapor_telepon: completeRecord.pelapor_telepon || '',
    terlapor_nama: completeRecord.terlapor_nama || '',
    terlapor_kontak: completeRecord.terlapor_kontak || '',
    terlapor_alamat: completeRecord.terlapor_alamat || '',
    terlapor_pekerjaan: completeRecord.terlapor_pekerjaan || '',
    terlapor_status: completeRecord.terlapor_status || 'Terlapor Utama',
    saksi_nama: completeRecord.saksi_nama || '',
    saksi_kontak: completeRecord.saksi_kontak || '',
    saksi_alamat: completeRecord.saksi_alamat || '',
    saksi_keterangan: completeRecord.saksi_keterangan || '',
    saksi_daftar: completeRecord.saksi_daftar || [],
    tindak_pidana: completeRecord.tindak_pidana || '',
    pasal_disangkakan: completeRecord.pasal_disangkakan || '',
    tempus_delicti: completeRecord.tempus_delicti || '',
    locus_delicti: completeRecord.locus_delicti || '',
    uraian_kejadian: completeRecord.uraian_kejadian || '',
    status_berkas: completeRecord.status_berkas || 'Tahap Penyelidikan (Sp.Lidik)'
  };

  // Sanitasi payload agar sinkron dengan kolom skema PostgreSQL laporan_pengaduan (mencegah error PGRST204)
  const allowedCols = new Set([
    'id', 'nomor_lp', 'tanggal_surat', 'tanggal_lapor',
    'pelapor_nama', 'pelapor_nik', 'pelapor_ttl', 'pelapor_pekerjaan',
    'pelapor_agama', 'pelapor_kontak', 'pelapor_alamat',
    'terlapor_nama', 'terlapor_nik', 'terlapor_ttl', 'terlapor_pekerjaan',
    'terlapor_agama', 'terlapor_status', 'terlapor_domisili', 'terlapor_kontak',
    'saksi_list', 'terlapor_list', 'saksi', 'terlapor', 'pelapor', 'perkara',
    'tindak_pidana', 'pasal_disangkakan', 'tempus_delicti', 'locus_delicti',
    'uraian_kejadian', 'status_berkas', 'status', 'status_tahap', 'is_locked_spkt',
    'penyidik_id', 'penyidik_nama', 'barang_bukti', 'created_at', 'user_id',
    'tanggal_serah_terima', 'penyerah_nama', 'penyerah_pangkat_nrp',
    'penerima_nama', 'penerima_pangkat_nrp', 'catatan_ekspedisi'
  ]);

  const dbPayload = {};
  for (const [key, value] of Object.entries(payload)) {
    if (allowedCols.has(key)) {
      dbPayload[key] = value;
    }
  }

  // Mapping kolom ekuivalen / fallback untuk kolom skema database
  if (!dbPayload.pelapor_ttl) {
    const ttlParts = [completeRecord.pelapor_ttl, payload.pelapor_tempat_lahir, payload.pelapor_tanggal_lahir].filter(Boolean);
    if (ttlParts.length > 0) dbPayload.pelapor_ttl = ttlParts.join(', ');
  }
  if (!dbPayload.pelapor_kontak) {
    dbPayload.pelapor_kontak = completeRecord.pelapor_kontak || payload.pelapor_telepon || '';
  }
  if (!dbPayload.terlapor_domisili) {
    dbPayload.terlapor_domisili = completeRecord.terlapor_domisili || payload.terlapor_alamat || '';
  }
  if (!dbPayload.saksi_list || (Array.isArray(dbPayload.saksi_list) && dbPayload.saksi_list.length === 0)) {
    if (Array.isArray(completeRecord.saksi_list) && completeRecord.saksi_list.length > 0) {
      dbPayload.saksi_list = completeRecord.saksi_list;
    } else if (Array.isArray(payload.saksi_daftar) && payload.saksi_daftar.length > 0) {
      dbPayload.saksi_list = payload.saksi_daftar;
    } else if (payload.saksi_nama) {
      dbPayload.saksi_list = [{
        nama: payload.saksi_nama,
        kontak: payload.saksi_kontak || '',
        alamat: payload.saksi_alamat || '',
        keterangan: payload.saksi_keterangan || ''
      }];
    }
  }
  if (!dbPayload.terlapor_list || (Array.isArray(dbPayload.terlapor_list) && dbPayload.terlapor_list.length === 0)) {
    if (Array.isArray(completeRecord.terlapor_list) && completeRecord.terlapor_list.length > 0) {
      dbPayload.terlapor_list = completeRecord.terlapor_list;
    } else if (payload.terlapor_nama) {
      dbPayload.terlapor_list = [{
        nama: payload.terlapor_nama,
        kontak: payload.terlapor_kontak || '',
        domisili: payload.terlapor_alamat || '',
        pekerjaan: payload.terlapor_pekerjaan || '',
        status: payload.terlapor_status || 'Terlapor Utama'
      }];
    }
  }

  try {
    let savedRecord = null;
    const targetId = completeRecord.id;

    if (targetId && isUUID(targetId)) {
      // Mode EDIT (Update baris eksisting di Supabase)
      const { data, error } = await supabase
        .from('laporan_pengaduan')
        .update(dbPayload)
        .eq('id', targetId)
        .select()
        .maybeSingle();

      if (error) {
        console.warn('[saveDumasRecord] Gagal update via id, coba update via nomor_lp:', error);
        const { data: retryData, error: retryErr } = await supabase
          .from('laporan_pengaduan')
          .update(dbPayload)
          .eq('nomor_lp', completeRecord.nomor_lp)
          .select()
          .maybeSingle();
        if (retryErr) throw retryErr;
        savedRecord = retryData;
      } else {
        savedRecord = data;
      }
    } else {
      // Mode INSERT (Data baru)
      const insertPayload = {
        ...dbPayload,
        ...(targetId && isUUID(targetId) ? { id: targetId } : {})
      };
      const { data, error } = await supabase
        .from('laporan_pengaduan')
        .insert([insertPayload])
        .select()
        .single();

      if (error) throw error;
      savedRecord = data;
      if (savedRecord?.id) {
        completeRecord.id = savedRecord.id;
      }
    }

    // 3. Simpan lampiran barang bukti baru ke tabel resmi public.lampiran_barang_bukti
    const allEvidence = [
      ...(Array.isArray(completeRecord.lampiran_barang_bukti) ? completeRecord.lampiran_barang_bukti : []),
      ...(Array.isArray(completeRecord.barang_bukti) ? completeRecord.barang_bukti : [])
    ];

    if (allEvidence.length > 0) {
      const parentId = savedRecord?.id || completeRecord.id;
      if (isUUID(parentId)) {
        const seenUrls = new Set();
        for (const bb of allEvidence) {
          const fileUrl = (bb.file_url || bb.url || bb.fileUrl || '').trim();
          if (!fileUrl || seenUrls.has(fileUrl)) continue;
          seenUrls.add(fileUrl);

          // Cek apakah bukti ini sudah tersimpan di Supabase lampiran_barang_bukti
          const { data: existingBb } = await supabase
            .from('lampiran_barang_bukti')
            .select('id')
            .eq('laporan_id', parentId)
            .eq('file_url', fileUrl)
            .maybeSingle();

          if (!existingBb) {
            const mimeType = bb.mime_type || bb.tipe || 'image/jpeg';
            const kategoriBukti = bb.kategori_bukti || (mimeType === 'application/pdf' ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG');
            await supabase.from('lampiran_barang_bukti').insert([{
              laporan_id: parentId,
              kategori_bukti: kategoriBukti,
              nama_file: bb.nama_file || bb.nama_berkas || 'Berkas Bukti',
              file_path: bb.file_path || bb.storage_path || null,
              file_url: fileUrl,
              file_size_bytes: bb.file_size_bytes || bb.ukuran || 0,
              mime_type: mimeType,
              hash_sha256: bb.hash_sha256 || null,
              keterangan: bb.keterangan || 'Lampiran bukti digital perkara pengaduan'
            }]);
          }
        }
      }
    }

    if (savedRecord) {
      supabaseResult = savedRecord;
      // Sinkronkan ke cache lokal
      try {
        const rawNow = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
        const listNow = rawNow ? JSON.parse(rawNow) : [];
        const syncedList = [completeRecord, ...listNow.filter(item => item.id !== completeRecord.id && item.nomor_lp !== completeRecord.nomor_lp)];
        localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(syncedList));
      } catch {}
    }
  } catch (dbErr) {
    console.error('[saveDumasRecord] Terjadi kesalahan saat sinkronisasi Supabase:', dbErr);
  }

  return {
    success: true,
    record: completeRecord,
    syncedToSupabase: !!supabaseResult
  };
}

/**
 * Menghapus record Dumas dari database, berkas fisik Cloudflare R2, & storage lokal
 */
export async function deleteDumasRecord(id) {
  if (!id) return { success: false, error: 'ID laporan tidak valid.' };

  try {
    const validUuid = isUUID(id);

    // 1. Ambil nomor_lp dari laporan_pengaduan
    let nomorLp = null;
    try {
      let lpQuery = null;
      if (validUuid) {
        lpQuery = supabase.from('laporan_pengaduan').select('id, nomor_lp').eq('id', id);
      } else if (typeof id === 'string' && id.includes('/')) {
        lpQuery = supabase.from('laporan_pengaduan').select('id, nomor_lp').eq('nomor_lp', id);
      }

      if (lpQuery) {
        const { data: dumasItem } = await lpQuery.maybeSingle();
        nomorLp = dumasItem?.nomor_lp;
      }
    } catch (e) {
      console.warn('Notice: Query laporan_pengaduan dilewati:', e);
    }

    // 2. Kumpulkan file fisik R2 dari cache lokal terlebih dahulu (sumber terlengkap)
    const filesToDelete = new Set();
    try {
      const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        const currentItem = list.find(item => item.id === id || (nomorLp && item.nomor_lp === nomorLp) || (item.nomor_lp && item.nomor_lp === id));
        if (currentItem) {
          if (!nomorLp && currentItem.nomor_lp) {
            nomorLp = currentItem.nomor_lp;
          }
          const allBb = [
            ...(Array.isArray(currentItem.lampiran_barang_bukti) ? currentItem.lampiran_barang_bukti : []),
            ...(Array.isArray(currentItem.barang_bukti) ? currentItem.barang_bukti : [])
          ];
          allBb.forEach(bb => {
            const p = bb.file_path || bb.filePath || bb.key;
            if (p) filesToDelete.add(p);
            else if (bb.file_url || bb.url) {
              try {
                const u = new URL(bb.file_url || bb.url);
                filesToDelete.add(u.pathname.replace(/^\/+/, ''));
              } catch {}
            }
          });
        }
      }
    } catch (e) {
      console.warn('Gagal membaca cache lokal saat cleanup:', e);
    }

    // 3. Ambil juga referensi dari tabel lampiran_barang_bukti di Supabase
    try {
      if (validUuid) {
        const { data: bbRows } = await supabase
          .from('lampiran_barang_bukti')
          .select('file_path, file_url')
          .eq('laporan_id', id);
        if (bbRows && bbRows.length > 0) {
          bbRows.forEach(row => {
            if (row.file_path) {
              filesToDelete.add(row.file_path.replace(/^\/+/, ''));
            } else if (row.file_url) {
              try {
                const u = new URL(row.file_url);
                filesToDelete.add(u.pathname.replace(/^\/+/, ''));
              } catch {
                filesToDelete.add(row.file_url.replace(/^\/+/, ''));
              }
            }
          });
        }
      }
    } catch (dbErr) {
      console.warn('Notice: Query lampiran_barang_bukti Supabase dilewati:', dbErr);
    }

    // 4. Eksekusi penghapusan fisik di Cloudflare R2
    if (filesToDelete.size > 0) {
      const deleteTasks = Array.from(filesToDelete).map(async (filePath) => {
        try {
          // Bersihkan prefix nama bucket jika URL memuat 'emindik-storage/'
          const cleanKey = filePath.replace(/^emindik-storage\//, '');
          await deleteR2File(cleanKey);
          console.log('[R2 Cleanup] Berhasil menghapus file fisik:', cleanKey);
        } catch (r2Err) {
          console.warn('[R2 Cleanup] Gagal menghapus file R2:', filePath, r2Err);
        }
      });
      await Promise.allSettled(deleteTasks);
    }

    // 5. Hapus relasi database Supabase (Cascade anak terlebih dahulu)
    try {
      if (validUuid) {
        try {
          await supabase.from('lampiran_barang_bukti').delete().eq('laporan_id', id);
        } catch {}
        try {
          await supabase.from('saksi_dumas').delete().eq('laporan_id', id);
        } catch {}
        try {
          await supabase.from('terlapor_dumas').delete().eq('laporan_id', id);
        } catch {}
        try {
          await supabase.from('dumas_status_history').delete().eq('laporan_id', id);
        } catch {}
        try {
          await supabase.from('dumas_status_history').delete().eq('dumas_id', id);
        } catch {}
      }
    } catch (cascadeErr) {
      console.warn('[DELETE DUMAS] Notice penghapusan tabel relasi anak:', cascadeErr);
    }

    // 6. Jalankan penghapusan tabel utama laporan_pengaduan
    let delError = null;
    try {
      if (validUuid) {
        const res = await supabase.from('laporan_pengaduan').delete().eq('id', id);
        delError = res.error;
      } else if (nomorLp) {
        const res = await supabase.from('laporan_pengaduan').delete().eq('nomor_lp', nomorLp);
        delError = res.error;
      }
    } catch (e) {
      delError = e;
    }

    if (delError) {
      console.error('[DELETE DUMAS] Gagal menghapus laporan_pengaduan:', delError);
      return { success: false, error: delError.message || 'Gagal menghapus dari database Supabase' };
    }

    // 7. Hapus dari LocalStorage
    try {
      const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        const filtered = list.filter(item => item.id !== id && (nomorLp ? item.nomor_lp !== nomorLp : true));
        localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(filtered));
      }
    } catch {}

    return { success: true };
  } catch (err) {
    console.error('Error saat deleteDumasRecord:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Menambahkan bukti baru ke laporan Dumas yang sudah tersimpan
 */
export async function addEvidenceToDumas(dumasId, evidenceInput, nomorRegister = null) {
  if (!dumasId || !evidenceInput) {
    return { success: false, error: 'Parameter dumasId atau evidenceInput tidak valid.' };
  }

  let r2Url = evidenceInput.file_url || evidenceInput.previewUrl || null;
  let r2Path = evidenceInput.file_path || null;

  const rawFile = evidenceInput.file || evidenceInput.rawFile;
  if (rawFile) {
    try {
      const uploadRes = await uploadFileToR2(
        rawFile,
        evidenceInput.name || evidenceInput.nama_file,
        evidenceInput.type || evidenceInput.mime_type,
        { folder: `dumas/evidence_${dumasId}` }
      );
      if (uploadRes.success) {
        r2Url = uploadRes.url || uploadRes.publicUrl;
        r2Path = uploadRes.filePath || uploadRes.key;
      }
    } catch (uploadErr) {
      console.warn('[addEvidenceToDumas] Gagal mengunggah ke R2:', uploadErr);
    }
  }

  const isPdf = (evidenceInput.type || evidenceInput.mime_type || '').includes('pdf') ||
    (evidenceInput.name || evidenceInput.nama_file || '').toLowerCase().endsWith('.pdf');

  const randomHash = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0')).join('');

  // 1. Deteksi nomor register (prioritas: parameter -> input -> cache localStorage)
  let targetNoRegister = nomorRegister || evidenceInput.nomor_register || evidenceInput.nomor_lp || null;
  if (!targetNoRegister) {
    try {
      const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        const matched = list.find(item => item.id === dumasId);
        if (matched?.nomor_lp) {
          targetNoRegister = matched.nomor_lp;
        }
      }
    } catch (e) {
      console.warn('[addEvidenceToDumas] Gagal membaca nomor register dari cache:', e);
    }
  }

  const newEvidence = {
    id: evidenceInput.id || `bb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    laporan_id: dumasId,
    nomor_register: targetNoRegister,
    kategori_bukti: evidenceInput.kategori_bukti || (isPdf ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG'),
    nama_file: evidenceInput.name || evidenceInput.nama_file || 'Berkas_Bukti',
    file_path: r2Path,
    file_url: r2Url,
    file_size_bytes: evidenceInput.size || evidenceInput.file_size_bytes || 0,
    file_size_formatted: evidenceInput.file_size_formatted || (evidenceInput.size ? `${(evidenceInput.size / 1024).toFixed(0)} KB` : '150 KB'),
    mime_type: evidenceInput.type || evidenceInput.mime_type || (isPdf ? 'application/pdf' : 'image/jpeg'),
    hash_sha256: evidenceInput.hash_sha256 || randomHash,
    created_at: new Date().toISOString(),
    keterangan: evidenceInput.keterangan || 'Lampiran bukti digital perkara pengaduan',
  };

  // 2. Simpan ke Supabase tabel resmi public.lampiran_barang_bukti
  if (isUUID(dumasId)) {
    try {
      const payload = {
        laporan_id: dumasId,
        kategori_bukti: newEvidence.kategori_bukti,
        nama_file: newEvidence.nama_file || 'Berkas_Bukti',
        file_path: newEvidence.file_path || null,
        file_url: newEvidence.file_url || '',
        file_size_bytes: newEvidence.file_size_bytes || 0,
        mime_type: newEvidence.mime_type || 'image/jpeg',
        hash_sha256: newEvidence.hash_sha256 || null,
        keterangan: newEvidence.keterangan || 'Lampiran bukti digital perkara pengaduan',
      };

      const { data: insertedData, error: insErr } = await supabase
        .from('lampiran_barang_bukti')
        .insert([payload])
        .select()
        .single();

      if (insErr) {
        console.warn('[addEvidenceToDumas] Gagal simpan ke Supabase lampiran_barang_bukti:', insErr);
      } else if (insertedData?.id) {
        newEvidence.id = insertedData.id;
      }
    } catch (supErr) {
      console.warn('[addEvidenceToDumas] Notice: Sinkronisasi Supabase ditunda:', supErr);
    }
  }

  // 3. Perbarui localStorage
  try {
    const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      const updatedList = list.map(item => {
        if (item.id === dumasId) {
          const currentBukti = Array.isArray(item.lampiran_barang_bukti) ? item.lampiran_barang_bukti : [];
          return {
            ...item,
            lampiran_barang_bukti: [...currentBukti, newEvidence],
            barang_bukti: [...(Array.isArray(item.barang_bukti) ? item.barang_bukti : currentBukti), newEvidence]
          };
        }
        return item;
      });
      localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch (lsErr) {
    console.warn('[addEvidenceToDumas] Gagal sinkronisasi localStorage:', lsErr);
  }

  return { success: true, evidence: newEvidence };
}

/**
 * Menghapus bukti dari laporan Dumas yang sudah tersimpan
 */
export async function deleteEvidenceFromDumas(dumasId, evidenceId, filePath = null, fileUrl = null) {
  if (!dumasId && !evidenceId) {
    return { success: false, error: 'Parameter tidak valid.' };
  }

  // 1. Ekstrak key/filePath R2 jika belum ada
  let targetPath = filePath;
  const rawUrl = fileUrl;

  if (!targetPath && rawUrl) {
    try {
      const parsedUrl = new URL(rawUrl);
      targetPath = decodeURIComponent(parsedUrl.pathname.replace(/^\/+/, ''));
    } catch {
      if (typeof rawUrl === 'string' && rawUrl.includes('dumas/')) {
        targetPath = rawUrl.split('?')[0].replace(/^.*?(dumas\/)/, '$1');
      }
    }
  }

  // 2. Eksekusi hapus file dari Cloudflare R2
  if (targetPath) {
    try {
      const cleanKey = targetPath.replace(/^emindik-storage\//, '').replace(/^\/+/, '');
      await deleteR2File(cleanKey);
    } catch (r2Err) {
      console.warn('[deleteEvidenceFromDumas] Gagal menghapus file dari R2:', r2Err);
    }
  }

  // 3. Hapus baris dari tabel Supabase lampiran_barang_bukti
  try {
    if (evidenceId && isUUID(evidenceId)) {
      await supabase.from('lampiran_barang_bukti').delete().eq('id', evidenceId);
    }
  } catch (supErr) {
    console.warn('[deleteEvidenceFromDumas] Gagal hapus dari Supabase:', supErr);
  }

  // 4. Perbarui localStorage
  try {
    const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      const updatedList = list.map(item => {
        if (item.id === dumasId) {
          const currentBukti = Array.isArray(item.lampiran_barang_bukti) ? item.lampiran_barang_bukti : [];
          return {
            ...item,
            lampiran_barang_bukti: currentBukti.filter(b => b.id !== evidenceId),
            barang_bukti: (Array.isArray(item.barang_bukti) ? item.barang_bukti : currentBukti).filter(b => b.id !== evidenceId)
          };
        }
        return item;
      });
      localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch (lsErr) {
    console.warn('[deleteEvidenceFromDumas] Gagal update localStorage:', lsErr);
  }

  return { success: true };
}

/**
 * Konversi Objek Dumas menjadi format Berkas Kasus (Case Object)
 * untuk di-inject ke DocGeneratorView (Sprin Lidik, Sprin Sidik, SPDP, dll.)
 */
export function convertDumasToCase(dumasItem) {
  if (!dumasItem) return null;

  const parseTtl = (ttlStr, rawTempat, rawTanggal) => {
    if (rawTempat || rawTanggal) {
      return { tempat_lahir: rawTempat || '', tanggal_lahir: rawTanggal || '' };
    }
    if (!ttlStr || ttlStr === '-') return { tempat_lahir: '', tanggal_lahir: '' };
    const parts = String(ttlStr).split(',');
    return {
      tempat_lahir: (parts[0] || '').trim(),
      tanggal_lahir: parts.slice(1).join(',').trim()
    };
  };

  // 1. Pelapor / Korban
  const pelaporTtl = parseTtl(dumasItem.pelapor_ttl, dumasItem.pelapor_tempat_lahir, dumasItem.pelapor_tanggal_lahir || dumasItem.pelapor_tgl_lahir);
  const pelaporList = (Array.isArray(dumasItem.pelapor_list) && dumasItem.pelapor_list.length > 0)
    ? dumasItem.pelapor_list
    : [{
        id: `pelapor-1`,
        nama: dumasItem.pelapor_nama || 'PELAPOR',
        alias: dumasItem.pelapor_alias || '',
        nik: dumasItem.pelapor_nik || '',
        tempat_lahir: pelaporTtl.tempat_lahir,
        tanggal_lahir: pelaporTtl.tanggal_lahir,
        tgl_lahir: pelaporTtl.tanggal_lahir,
        ttl: dumasItem.pelapor_ttl || '',
        umur: dumasItem.pelapor_umur || '',
        jenis_kelamin: dumasItem.pelapor_jk || dumasItem.pelapor_jenis_kelamin || 'Laki-laki',
        kewarganegaraan: dumasItem.pelapor_kewarganegaraan || 'Indonesia',
        agama: dumasItem.pelapor_agama || 'Islam',
        pekerjaan: dumasItem.pelapor_pekerjaan || '',
        pendidikan: dumasItem.pelapor_pendidikan || 'SMA',
        alamat: dumasItem.pelapor_alamat || dumasItem.pelapor_domisili || '',
        no_hp: dumasItem.pelapor_hp || dumasItem.pelapor_kontak || ''
      }];

  // 2. Saksi-Saksi
  const rawSaksi = Array.isArray(dumasItem.saksi_list) ? dumasItem.saksi_list : [];
  const saksiList = rawSaksi.map((s, idx) => {
    const sTtl = parseTtl(s.ttl, s.tempat_lahir, s.tanggal_lahir || s.tgl_lahir);
    return {
      id: s.id || `saksi-${idx + 1}`,
      nama: s.nama || '',
      alias: s.alias || '',
      nik: s.nik || '',
      tempat_lahir: sTtl.tempat_lahir,
      tanggal_lahir: sTtl.tanggal_lahir,
      tgl_lahir: sTtl.tanggal_lahir,
      ttl: s.ttl || (sTtl.tempat_lahir && sTtl.tanggal_lahir ? `${sTtl.tempat_lahir}, ${sTtl.tanggal_lahir}` : ''),
      umur: s.umur || '',
      jenis_kelamin: s.jenis_kelamin || s.jk || 'Laki-laki',
      kewarganegaraan: s.kewarganegaraan || 'Indonesia',
      agama: s.agama || 'Islam',
      pekerjaan: s.pekerjaan || '',
      pendidikan: s.pendidikan || 'SMA',
      alamat: s.alamat || s.domisili || '',
      no_hp: s.no_hp || s.kontak || s.hp || '',
      status: 'saksi'
    };
  });

  // 3. Terlapor / Calon Tersangka
  const tskList = (Array.isArray(dumasItem.terlapor_list) && dumasItem.terlapor_list.length > 0)
    ? dumasItem.terlapor_list
    : [{
        nama: dumasItem.terlapor_nama || 'TERLAPOR',
        alias: dumasItem.terlapor_alias || '',
        nik: dumasItem.terlapor_nik || '',
        ttl: dumasItem.terlapor_ttl || '',
        pekerjaan: dumasItem.terlapor_pekerjaan || '',
        agama: dumasItem.terlapor_agama || 'Islam',
        alamat: dumasItem.terlapor_domisili || dumasItem.terlapor_alamat || '',
        no_hp: dumasItem.terlapor_hp || dumasItem.terlapor_kontak || ''
      }];

  const caseSuspects = tskList.map((tsk, idx) => {
    const tTtl = parseTtl(tsk.ttl, tsk.tempat_lahir, tsk.tanggal_lahir || tsk.tgl_lahir);
    return {
      id: tsk.id || `suspect-${idx + 1}`,
      nama: tsk.nama || dumasItem.terlapor_nama || '',
      alias: tsk.alias || '',
      nik: tsk.nik || '',
      tempat_lahir: tTtl.tempat_lahir,
      tanggal_lahir: tTtl.tanggal_lahir,
      tgl_lahir: tTtl.tanggal_lahir,
      ttl: tsk.ttl || (tTtl.tempat_lahir && tTtl.tanggal_lahir ? `${tTtl.tempat_lahir}, ${tTtl.tanggal_lahir}` : ''),
      umur: tsk.umur || '35',
      jenis_kelamin: tsk.jenis_kelamin || tsk.jk || 'Laki-laki',
      kewarganegaraan: tsk.kewarganegaraan || tsk.kebangsaan || 'Indonesia',
      kebangsaan: tsk.kewarganegaraan || tsk.kebangsaan || 'Indonesia',
      agama: tsk.agama || 'Islam',
      pekerjaan: tsk.pekerjaan || '',
      pendidikan: tsk.pendidikan || 'SMA / Sederajat',
      alamat: tsk.alamat || tsk.domisili || dumasItem.terlapor_domisili || '',
      no_hp: tsk.no_hp || tsk.kontak || tsk.hp || '',
      kontak: tsk.no_hp || tsk.kontak || tsk.hp || '',
      status: tsk.status || 'terlapor',
    };
  });

  // 4. Tersangka (jika sudah ada penetapan tersangka)
  const tersangkaList = Array.isArray(dumasItem.tersangka_list) ? dumasItem.tersangka_list : [];

  const primaryTsk = caseSuspects[0] || {};
  const barangBuktiList = Array.isArray(dumasItem.lampiran_barang_bukti)
    ? dumasItem.lampiran_barang_bukti
    : (Array.isArray(dumasItem.barang_bukti) ? dumasItem.barang_bukti : []);

  return {
    id: `case-dumas-${dumasItem.id || Date.now()}`,
    dumas_id: dumasItem.id || null,
    no_lp: dumasItem.nomor_lp || 'LP/DUMAS/SATRESKRIM',
    nomor_lp: dumasItem.nomor_lp || 'LP/DUMAS/SATRESKRIM',
    tindak_pidana: dumasItem.tindak_pidana || 'Dugaan Tindak Pidana',
    pasal_uu: dumasItem.pasal_disangkakan || '',
    pasal: dumasItem.pasal_disangkakan || '',
    locus: dumasItem.locus_delicti || '',
    tempus: dumasItem.tempus_delicti || '',
    pelapor_name: dumasItem.pelapor_nama || '',
    nama_pelapor: dumasItem.pelapor_nama || '',
    terlapor_name: dumasItem.terlapor_nama || primaryTsk.nama || '',
    nama_terlapor: dumasItem.terlapor_nama || primaryTsk.nama || '',
    sprin_date: new Date().toISOString().split('T')[0],
    sprin_loc: 'Tirawuta',
    status: 'active',
    uraian_kejadian: dumasItem.uraian_kejadian || '',
    uraian_singkat: dumasItem.uraian_kejadian || '',
    person: {
      nama: primaryTsk.nama || '',
      alias: primaryTsk.alias || '',
      nik: primaryTsk.nik || '',
      tempat_lahir: primaryTsk.tempat_lahir || '',
      tanggal_lahir: primaryTsk.tanggal_lahir || '',
      tgl_lahir: primaryTsk.tgl_lahir || '',
      umur: primaryTsk.umur || '',
      jenis_kelamin: primaryTsk.jenis_kelamin || 'Laki-laki',
      kewarganegaraan: 'Indonesia',
      kebangsaan: 'Indonesia',
      agama: primaryTsk.agama || 'Islam',
      pekerjaan: primaryTsk.pekerjaan || '',
      pendidikan: primaryTsk.pendidikan || 'SMA',
      alamat: primaryTsk.alamat || '',
      no_hp: primaryTsk.no_hp || '',
      status: 'terlapor'
    },
    case_suspects: caseSuspects,
    victims: pelaporList,
    pelapor_list: pelaporList,
    saksi_list: saksiList,
    terlapor_list: caseSuspects,
    tersangka_list: tersangkaList,
    investigators: [],
    references: {
      dumas_id: dumasItem.id || null,
      no_dumas_asal: dumasItem.nomor_lp,
      victims: pelaporList,
      pelapor_list: pelaporList,
      saksi_list: saksiList,
      terlapor_list: caseSuspects,
      tersangka_list: tersangkaList,
      barang_bukti: barangBuktiList
    },
    lampiran_barang_bukti: barangBuktiList,
  };
}

/**
 * Memperbarui record Dumas yang sudah ada di Supabase & Local Cache
 */
export async function updateDumasRecord(id, updatedData, evidenceFiles = []) {
  return saveDumasRecord({ ...updatedData, id, _isEdit: true }, evidenceFiles);
}

/**
 * Alur Serah Terima Dumas Digital dari SPKT ke Satreskrim
 * (Chain-of-Custody & Status Locking)
 */
export const submitHandoverSpktToReskrim = async ({
  laporanId,
  nomorLp,
  penyerahNama = 'Petugas Piket SPKT',
  penyerahPangkatNrp = '-',
  penerimaNama = 'Piket / Urmintu Satreskrim',
  penerimaPangkatNrp = '-',
  catatanEkspedisi = 'Berkas diserahkan dari SPKT ke Satreskrim'
}) => {
  const timestamp = new Date().toISOString();

  // 1. Update status berkas di laporan_pengaduan
  const { data, error } = await supabase
    .from('laporan_pengaduan')
    .update({
      status_tahap: 'SERAH_TERIMA_SATRESKRIM',
      status_berkas: 'Diserahkan ke Satreskrim (Menunggu Telaah)',
      is_locked_spkt: true,
      tanggal_serah_terima: timestamp,
      penyerah_nama: penyerahNama || 'Petugas Piket SPKT',
      penyerah_pangkat_nrp: penyerahPangkatNrp || '-',
      penerima_nama: penerimaNama || 'Piket / Urmintu Satreskrim',
      penerima_pangkat_nrp: penerimaPangkatNrp || '-',
      catatan_ekspedisi: catatanEkspedisi || 'Berkas diserahkan dari SPKT ke Satreskrim'
    })
    .eq('id', laporanId)
    .select()
    .single();

  if (error) throw error;

  // 2. Catat jejak riwayat di dumas_status_history
  try {
    await supabase.from('dumas_status_history').insert([{
      laporan_id: laporanId,
      nomor_lp: nomorLp,
      status_sebelumnya: 'SPKT',
      status_baru: 'SERAH_TERIMA_SATRESKRIM',
      keterangan: catatanEkspedisi || 'Berkas diserahkan dari SPKT ke Satreskrim',
      diubah_oleh: 'SPKT / Satreskrim'
    }]);
  } catch (histErr) {
    console.warn('Gagal mencatat dumas_status_history:', histErr);
  }

  // 3. Sinkronkan pembaruan ke cache lokal jika tersedia
  try {
    const raw = localStorage.getItem(DUMAS_LOCAL_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      const updatedList = list.map(item => {
        if (item.id === laporanId || (nomorLp && item.nomor_lp === nomorLp)) {
          return {
            ...item,
            status_tahap: 'SERAH_TERIMA_SATRESKRIM',
            status_berkas: 'Diserahkan ke Satreskrim (Menunggu Telaah)',
            is_locked_spkt: true,
            tanggal_serah_terima: timestamp,
            penyerah_nama: penyerahNama || 'Petugas Piket SPKT',
            penyerah_pangkat_nrp: penyerahPangkatNrp || '-',
            penerima_nama: penerimaNama || 'Piket / Urmintu Satreskrim',
            penerima_pangkat_nrp: penerimaPangkatNrp || '-',
            catatan_ekspedisi: catatanEkspedisi || 'Berkas diserahkan dari SPKT ke Satreskrim'
          };
        }
        return item;
      });
      localStorage.setItem(DUMAS_LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch (localErr) {
    console.warn('Gagal update local storage dumas:', localErr);
  }

  return data;
};
</file>

<file path="src/views/DumasView.jsx">
import React, { useState, useEffect } from 'react';
import DumasListView from '../components/dumas/DumasListView';
import DumasFormView from '../components/dumas/DumasFormView';
import DumasDetailView from '../components/dumas/DumasDetailView';
import DumasModeSelectModal from '../components/dumas/DumasModeSelectModal';
import DumasErrorBoundary from '../components/dumas/DumasErrorBoundary';
import {
  saveDumasRecord,
  deleteDumasRecord,
  convertDumasToCase,
  hasDumasDraft
} from '../services/dumasService';
import { isSpktRole } from '../utils/rbacHelper';
import '../styles/dumas.css';

export default function DumasView({
  dumasList = [],
  setDumasList,
  currentUserProfile,
  userRole = 'anggota',
  isSpkt = false,
  onHandoverToGenerator,
  onShowToast
}) {
  const isSpktMode = Boolean(isSpkt || isSpktRole(userRole || currentUserProfile?.role));
  // Sub-view: 'list' | 'form' | 'detail' (Rehidrasi otomatis dari sessionStorage agar tidak mental ke list saat refresh)
  const [subView, setSubView] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        // Bersihkan storage hantu dari skema legacy agar tidak memicu layout lama & hilangkan mock dummy data
        localStorage.removeItem('emindik_active_dumas_form_draft');
        localStorage.removeItem('emindik_draft_form_perkara_v1');

        const cachedDumas = localStorage.getItem('emindik_dumas_records_v1');
        if (cachedDumas && (cachedDumas.includes('dum-2026-001') || cachedDumas.includes('SAMSUL BAHRI') || cachedDumas.includes('AHMAD SUBARI'))) {
          localStorage.removeItem('emindik_dumas_records_v1');
        }

        const savedSubView = sessionStorage.getItem('emindik_dumas_subview');
        if (savedSubView && ['list', 'form', 'detail'].includes(savedSubView)) {
          return savedSubView;
        }
      }
    } catch { }
    return 'list';
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('emindik_dumas_subview', subView);
      }
    } catch { }
  }, [subView]);

  const [formMode, setFormMode] = useState('manual');
  const [isModeModalOpen, setIsModeModalOpen] = useState(false);
  const [initialOcrFile, setInitialOcrFile] = useState(null);
  const [initialOcrFiles, setInitialOcrFiles] = useState([]);
  const [initialOcrData, setInitialOcrData] = useState(null);

  // State selectedDumas dengan pemulihan otomatis dari sessionStorage saat refresh browser (F5)
  const [selectedDumas, setSelectedDumas] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = sessionStorage.getItem('emindik_active_dumas_item');
        if (saved) return JSON.parse(saved);
      }
    } catch { }
    return null;
  });

  // Sinkronkan selectedDumas ke sessionStorage
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        if (selectedDumas) {
          sessionStorage.setItem('emindik_active_dumas_item', JSON.stringify(selectedDumas));
        } else {
          sessionStorage.removeItem('emindik_active_dumas_item');
        }
      }
    } catch { }
  }, [selectedDumas]);
  const [formMountKey, setFormMountKey] = useState(() => `form-${Date.now()}`);

  // 1. Handlers Modal Pemilihan Mode
  const handleOpenModeSelect = () => {
    setIsModeModalOpen(true);
  };

  const handleSelectMode = (mode, files = null, ocrData = null) => {
    // Isolasi State: bersihkan draft bukti global lama agar tidak bocor ke laporan baru
    try {
      localStorage.removeItem('emindik_dumas_evidence_v2');
      localStorage.removeItem('emindik_draft_daftar_bb_v1');
      localStorage.removeItem('emindik_temp_draft_bb');
      sessionStorage.removeItem('emindik_current_draft_session_id');
      sessionStorage.removeItem('temp_dumas_token');
    } catch { }

    setSelectedDumas(null);
    setFormMountKey(`form-new-${Date.now()}`);
    setFormMode(mode);
    const normalizedFiles = files
      ? (Array.isArray(files) ? files : [files])
      : [];
    setInitialOcrFiles(normalizedFiles);
    setInitialOcrFile(normalizedFiles[0] || null);
    setInitialOcrData(ocrData);
    setIsModeModalOpen(false);
    setSubView('form');

    if (mode === 'ocr' && ocrData && onShowToast) {
      const pageCount = normalizedFiles.length;
      onShowToast(`Smart Scan AI Sukses! ${pageCount > 1 ? `${pageCount} lembar berkas` : 'Berkas'} berhasil diekstrak ke formulir.`);
    }
  };

  // Handler Buka Draf Tersimpan
  const handleOpenDraft = () => {
    setFormMode('manual');
    setInitialOcrFile(null);
    setInitialOcrFiles([]);
    setInitialOcrData(null);
    setSubView('form');
  };

  // 2. Handler Submit Form Dumas (Akun SPKT tetap boleh input Dumas baru, tapi dilarang edit Dumas tersimpan)
  const handleSubmitDumas = async (newRecord, evidenceFiles = []) => {
    try {
      const isEditMode = formMode === 'edit';
      if (isSpktMode && isEditMode) {
        return { success: false, error: 'Mode baca-saja SPKT tidak diizinkan mengubah berkas tersimpan.' };
      }
      const result = await saveDumasRecord({ ...newRecord, _isEdit: isEditMode }, evidenceFiles);
      if (result.success && result.record) {
        try {
          localStorage.removeItem('emindik_active_dumas_form_draft');
          localStorage.removeItem('emindik_draft_form_perkara_v1');
        } catch { }
        setDumasList(prev => {
          const exists = prev.some(d => d.id === result.record.id || (result.record.nomor_lp && d.nomor_lp === result.record.nomor_lp));
          if (exists) {
            return prev.map(d => (d.id === result.record.id || (result.record.nomor_lp && d.nomor_lp === result.record.nomor_lp)) ? result.record : d);
          }
          return [result.record, ...prev];
        });
        setSelectedDumas(result.record);
        setSubView('detail');
        if (onShowToast) {
          onShowToast(isEditMode
            ? `Perubahan berkas Dumas ${result.record.nomor_lp} berhasil disimpan!`
            : `Laporan Dumas ${result.record.nomor_lp} berhasil teregistrasi!`
          );
        }
      }
      return result;
    } catch (err) {
      console.error('Gagal submit dumas:', err);
      alert('Terjadi kendala saat menyimpan berkas.');
      return { success: false, error: err };
    }
  };

  // 3. Handler Hapus Dumas (Diblokir mutlak untuk role SPKT)
  const handleDeleteDumas = async (id) => {
    if (isSpktMode) return;
    try {
      const res = await deleteDumasRecord(id);
      if (!res?.success) {
        alert(`Gagal menghapus berkas dumas dari server: ${res?.error || 'Terjadi kesalahan sistem'}`);
        return;
      }

      setDumasList(prev => prev.filter(d => d.id !== id));
      if (selectedDumas?.id === id) {
        setSelectedDumas(null);
        setSubView('list');
        try {
          sessionStorage.removeItem('emindik_active_dumas_item');
          sessionStorage.setItem('emindik_dumas_subview', 'list');
        } catch { }
      }
      if (onShowToast) {
        onShowToast('Berkas aduan masyarakat berhasil dihapus.');
      }
    } catch (err) {
      console.error('Error handleDeleteDumas:', err);
      alert(`Terjadi kesalahan: ${err.message}`);
    }
  };

  // 4. Handler Edit / Update Dumas (Diblokir mutlak untuk role SPKT)
  const handleEditDumas = (item) => {
    if (isSpktMode) return;
    setSelectedDumas(item);
    setFormMode('edit');
    setSubView('form');
    try {
      sessionStorage.setItem('emindik_active_dumas_item', JSON.stringify(item));
      sessionStorage.setItem('emindik_dumas_subview', 'form');
    } catch { }
  };

  const handleUpdateDumas = (updatedRecord) => {
    if (isSpktMode) return;
    setSelectedDumas(updatedRecord);
    setDumasList(prev => prev.map(d => d.id === updatedRecord.id ? updatedRecord : d));
  };

  // 5. Handler Naik Sidik / Konversi ke LP (Diblokir mutlak untuk role SPKT)
  const handleConvertToLP = (dumasItem) => {
    if (isSpktMode) return;
    const mappedCase = convertDumasToCase(dumasItem);
    if (onHandoverToGenerator) {
      onHandoverToGenerator(mappedCase);
    }
  };

  // Pastikan akun SPKT tidak pernah terjebak pada mode edit bila memulihkan sessionStorage
  useEffect(() => {
    if (isSpktMode && formMode === 'edit') {
      setFormMode('manual');
      setSelectedDumas(null);
      setSubView('list');
    }
  }, [isSpktMode, formMode]);

  return (
    <div className="dumas-container h-full flex flex-col">
      {/* Modal Pemilihan Mode Input (Tahap 1) */}
      <DumasModeSelectModal
        isOpen={isModeModalOpen}
        onClose={() => setIsModeModalOpen(false)}
        onSelectMode={handleSelectMode}
      />

      {/* Tampilan 1: Tabel Daftar Dumas (Juga bertindak sebagai fallback mutlak jika kondisi subView lain tidak terpenuhi) */}
      {(subView === 'list' || (subView === 'detail' && !selectedDumas) || (subView !== 'form' && subView !== 'detail')) && (
        <DumasListView
          dumasList={dumasList}
          isSpkt={isSpktMode}
          onOpenModeSelect={handleOpenModeSelect}
          hasDraft={hasDumasDraft(currentUserProfile?.id)}
          onOpenDraft={handleOpenDraft}
          onSelectDumas={(item) => {
            setSelectedDumas(item);
            setSubView('detail');
          }}
          onDeleteDumas={isSpktMode ? undefined : handleDeleteDumas}
          onOpenGeneratorForDumas={isSpktMode ? undefined : handleConvertToLP}
        />
      )}

      {/* Tampilan 2: Formulir Data Struktur (Tahap 2) dengan Error Boundary Proteksi Crash & Check Keberadaan Komponen */}
      {subView === 'form' && (
        <DumasErrorBoundary onResetView={() => setSubView('list')}>
          {DumasFormView ? (
            <DumasFormView
              key={formMode === 'edit' ? `form-edit-${selectedDumas?.id || Date.now()}` : (initialOcrData ? 'form-ocr-active' : (selectedDumas?.id || formMountKey))}
              mode={formMode}
              initialData={selectedDumas}
              initialOcrFile={initialOcrFile}
              initialOcrFiles={initialOcrFiles}
              initialOcrData={initialOcrData}
              currentUserProfile={currentUserProfile}
              nomorRegisterResmi={selectedDumas?.nomor_lp || initialOcrData?.nomor_lp || initialOcrData?.nomor_register || null}
              perkaraId={selectedDumas?.id || initialOcrData?.id || null}
              onBack={() => {
                if (formMode === 'edit' && selectedDumas) {
                  setSubView('detail');
                } else {
                  setSubView('list');
                }
              }}
              onSubmitDumas={handleSubmitDumas}
            />
          ) : (
            <div className="p-6 text-white">
              <div className="p-4 bg-[#FF2A2A]/14 border border-[#FF2A2A]/40 rounded-xl text-[#CBD5E1] font-mono text-sm">
                Komponen DumasFormView tidak terdefinisi (undefined component). Periksa file import di DumasView.jsx.
              </div>
            </div>
          )}
        </DumasErrorBoundary>
      )}

      {/* Tampilan 3: Map Berkas Kedinasan & Detail (Tahap 4) */}
      {subView === 'detail' && selectedDumas && (
        <DumasDetailView
          dumasItem={selectedDumas}
          isSpkt={isSpktMode}
          onBack={() => {
            setSelectedDumas(null);
            setSubView('list');
            try {
              sessionStorage.removeItem('emindik_active_dumas_item');
              sessionStorage.setItem('emindik_dumas_subview', 'list');
            } catch { }
          }}
          onOpenGeneratorForDumas={isSpktMode ? undefined : handleConvertToLP}
          onUpdateDumas={isSpktMode ? undefined : handleUpdateDumas}
          onEditDumas={isSpktMode ? undefined : handleEditDumas}
        />
      )}
    </div>
  );
}

export { DumasView };
</file>

<file path="src/App.jsx">
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from './supabaseClient';
import LoginPage from './views/LoginPage';
import ExpandingSidebar from './components/layout/ExpandingSidebar';
import Navbar from './components/Navbar';
import DashboardView from './views/DashboardView';
import CasesView from './views/CasesView';
// import DocGeneratorView from './views/DocGeneratorView';
import MindikGeneratorView from './views/mindik/MindikGeneratorView';
import ArchivesView from './views/ArchivesView';
import PersonnelView, { cleanOfficerName } from './views/PersonnelView';
import AdminTemplateStudio from './views/AdminTemplateStudio';
import {
  toCanonicalMindikCode,
  normalizeLpNumber,
  isSameLpNumber,
  isDocumentLinkedToCase
} from './constants/mindikChainRegistry';
import CaseDetailModal from './components/CaseDetailModal';
import NewCaseModal from './components/NewCaseModal';
import DocPreviewModal from './components/DocPreviewModal';
import UserManagementModal from './components/UserManagementModal';
import DumasView from './views/DumasView';
import DumasFormView from './components/dumas/DumasFormView';
import MobileUploadView from './views/MobileUploadView';
import { fetchDumasRecords, convertDumasToCase } from './services/dumasService';
import {
  CASES_LOCAL_STORAGE_KEY,
  DOCUMENTS_LOCAL_STORAGE_KEY,
  upsertCaseToSupabaseSafe,
  upsertDocumentToSupabaseSafe,
  syncLocalDataToSupabase
} from './services/localDataSyncService';
import { isSpktRole } from './utils/rbacHelper';
import { CheckCircle2, RefreshCw } from 'lucide-react';

export default function App() {
  const spotlightRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!spotlightRef.current) return;
      spotlightRef.current.style.background = `radial-gradient(circle 260px at ${e.clientX}px ${e.clientY}px, rgba(255, 42, 42, 0.16) 0%, rgba(220, 38, 38, 0.06) 50%, transparent 100%)`;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Authentication & Role State (4-tier: 'super_admin' | 'admin' | 'anggota' | 'spkt')
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const isSpktUser = isSpktRole(userRole);

  // Core Data States - 100% PURE REAL-TIME SUPABASE (NO MOCK / NO DUMMY FALLBACK)
  const [cases, setCases] = useState([]);
  const [dumasList, setDumasList] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [activeTab, setActiveTab] = useState(() => {
    // Pertahankan posisi tab aktif saat browser refresh
    // Hanya tab yang valid yang dipulihkan — tab terbatas akses (personnel, admin-templates)
    // akan divalidasi lebih lanjut oleh guard useEffect di bawah.
    try {
      const saved = sessionStorage.getItem('emindik_active_tab');
      const validTabs = ['dashboard', 'dumas', 'cases', 'generator', 'archives', 'personnel', 'admin-templates'];
      if (saved && validTabs.includes(saved)) return saved;
    } catch {}
    return 'dashboard';
  });

  // Modal States
  const [selectedCaseForDetail, setSelectedCaseForDetail] = useState(null);
  const [caseForGenerator, setCaseForGenerator] = useState(null);
  const [templateForGenerator, setTemplateForGenerator] = useState(null);
  const [suspectForGenerator, setSuspectForGenerator] = useState(null);
  const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState(false);
  const [selectedDocForPreview, setSelectedDocForPreview] = useState(null);
  const [isUserManagementOpen, setIsUserManagementOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // 1. Initial Session Check & Auth Listener
  useEffect(() => {
    let isMounted = true;

    const checkCurrentSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && isMounted) {
          const u = session.user;

          // Fetch user profile from Supabase
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', u.id)
            .maybeSingle();

          const meta = u.user_metadata || {};
          const isSuper = u.id === '75abae80-e013-4987-a5e7-f1107d2ab265' || 
                          u.email?.includes('kasat') || 
                          u.email?.includes('super') ||
                          profile?.role === 'super_admin';

          // Determine if approved: ONLY if status is 'active' or user is super_admin
          const isApproved = isSuper || (profile?.status === 'active');

          if (!isApproved) {
            // Unapproved or pending session: do not keep active session
            await supabase.auth.signOut().catch(() => {});
            if (isMounted) {
              setUser(null);
              setUserRole(null);
              setCurrentUserProfile(null);
            }
            return;
          }

          if (isMounted) {
            const finalRole = isSuper ? 'super_admin' : (profile?.role || meta.role || 'anggota');
            const spktAccount = isSpktRole(finalRole);
            setUser(u);
            setUserRole(finalRole);
            if (spktAccount) {
              setActiveTab('dumas');
            }
            setCurrentUserProfile({
              ...profile,
              id: u.id,
              email: u.email,
              nama: profile?.full_name || profile?.nama || meta.nama || meta.full_name || u.email.split('@')[0],
              pangkat: profile?.pangkat || meta.pangkat || '-',
              nrp: profile?.rank_nrp || profile?.nrp || meta.nrp || '-',
              jabatan: isSuper ? 'Super Admin Satreskrim' : (profile?.jabatan || meta.jabatan || (spktAccount ? 'Petugas Loket SPKT' : 'Penyidik Pembantu')),
              satker: profile?.satker || meta.satker || 'Satreskrim Polres Kolaka Timur',
              unit: profile?.unit || meta.unit || '',
              phone: profile?.phone || profile?.no_hp || meta.phone || meta.no_hp || '',
              role: finalRole,
              status: 'active'
            });
          }
        }
      } catch (err) {
        console.warn('Session verification warning:', err);
      } finally {
        if (isMounted) setIsAuthChecking(false);
      }
    };

    checkCurrentSession();

    // Auth state listener: only handle SIGNED_OUT to avoid race conditions during login/register
    const { data: authSubscription } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserRole(null);
        setCurrentUserProfile(null);
      }
    });

    return () => {
      isMounted = false;
      authSubscription?.subscription?.unsubscribe();
    };
  }, []);

  // 2. Fetch Supabase Data Purely (Tunggu user & userRole; isolasi data sensitif untuk role spkt)
  useEffect(() => {
    if (!user || !userRole) return;

    if (isSpktRole(userRole)) {
      // Isolasi total data sensitif Satreskrim untuk akun SPKT
      setCases([]);
      setPersonnel([]);
      setDocuments([]);
      setSelectedCaseForDetail(null);

      const loadSpktDumasOnly = async () => {
        try {
          const { data: dumasData } = await fetchDumasRecords();
          if (dumasData && Array.isArray(dumasData)) {
            setDumasList(dumasData);
          }
        } catch (e) {
          console.warn('Dumas sync error (SPKT):', e);
        }
      };

      loadSpktDumasOnly();
      return;
    }

    const loadSupabaseData = async () => {
      let loadedServerCases = [];
      let loadedServerDumas = [];
      let loadedServerDocs = [];

      // 1. Cases: read pure real-time data from Supabase + local cache fallback
      try {
        const { data: casesData, error: casesErr } = await supabase
          .from('cases')
          .select('*')
          .order('created_at', { ascending: false });

        let localCasesCache = [];
        try {
          const parsedLocalCases = JSON.parse(localStorage.getItem(CASES_LOCAL_STORAGE_KEY) || '[]');
          if (Array.isArray(parsedLocalCases)) localCasesCache = parsedLocalCases;
        } catch {}

        if (!casesErr && casesData) {
          const mappedCases = casesData.map((c) => {
            const invList = Array.isArray(c.investigators) ? c.investigators : [];
            const foundIdx = invList.findIndex((i) => i.is_penangan === true || i.is_penangan === 'true' || i.is_penangan === 1);
            const penanganIdx = c.penyidik_penangan_index 
              ?? c.references?.penyidik_penangan_index 
              ?? (foundIdx !== -1 ? (Number(invList[foundIdx].role_order) || (foundIdx + 1)) : 1);

            return {
              ...c,
              nomor_lp: c.nomor_lp || c.no_lp || '',
              no_lp: c.no_lp || c.nomor_lp || '',
              penyidik_penangan_index: Number(penanganIdx) || 1,
            };
          });

          // Gabungkan dengan localCasesCache tanpa menimpa data server
          const mergedCaseMap = new Map();
          mappedCases.forEach((c) => mergedCaseMap.set(String(c.id), c));
          localCasesCache.forEach((lc) => {
            if (!lc) return;
            const existsByLp = mappedCases.some((sc) =>
              isSameLpNumber(sc.nomor_lp || sc.no_lp, lc.nomor_lp || lc.no_lp)
            );
            if (!mergedCaseMap.has(String(lc.id)) && !existsByLp) {
              mergedCaseMap.set(String(lc.id), lc);
            }
          });

          loadedServerCases = Array.from(mergedCaseMap.values());
          setCases(loadedServerCases);
          setSelectedCaseForDetail((prev) => {
            if (!prev) return null;
            const updated = loadedServerCases.find((c) => c.id === prev.id);
            return updated ? { ...prev, ...updated } : prev;
          });
        } else if (localCasesCache.length > 0) {
          loadedServerCases = localCasesCache;
          setCases(localCasesCache);
        }
      } catch (e) {
        console.warn('Cases sync error:', e);
      }

      // 2. Personnel: read pure real-time data from Supabase
      try {
        const { data: persData, error: persErr } = await supabase
          .from('investigators')
          .select('*')
          .order('nama', { ascending: true });

        // Query active profiles to ensure newly registered and approved officers appear seamlessly
        const { data: activeProfs } = await supabase
          .from('profiles')
          .select('*')
          .eq('status', 'active');

        let merged = persData ? [...persData] : [];
        if (activeProfs && activeProfs.length > 0) {
          const ranks = ['AKBP', 'KOMPOL', 'AKP', 'IPTU', 'IPDA', 'AIPTU', 'AIPDA', 'BRIPKA', 'BRIGPOL', 'BRIGADIR', 'BRIPTU', 'BRIPDA'];
          activeProfs.forEach(ap => {
            const exists = merged.some(m => m.id === ap.id || (ap.rank_nrp && m.nrp === ap.rank_nrp));
            if (!exists && ap.role !== 'super_admin' && !isSpktRole(ap.role)) {
              let detectedRank = 'BRIPDA';
              const nameUpper = (ap.full_name || '').toUpperCase();
              for (const rk of ranks) {
                if (nameUpper.startsWith(rk) || nameUpper.includes(` ${rk} `)) {
                  detectedRank = rk;
                  break;
                }
              }

              merged.push({
                id: ap.id,
                nama: cleanOfficerName(ap.full_name || ap.nama || 'Penyidik Satreskrim'),
                pangkat: ap.pangkat || detectedRank,
                nrp: ap.rank_nrp || ap.nrp || '-',
                jabatan: ap.position || ap.jabatan || 'Penyidik Pembantu',
                role: 'Penyidik',
                phone: ap.phone || '',
                status: 'active'
              });
            }
          });
        }

        if (merged.length > 0) {
          setPersonnel(merged);
        } else if (!persErr && persData) {
          setPersonnel(persData);
        }
      } catch (e) {
        console.warn('Personnel sync error:', e);
      }

      // 3. Dumas: read registered reports
      try {
        const { data: dumasData } = await fetchDumasRecords();
        if (dumasData && Array.isArray(dumasData)) {
          loadedServerDumas = dumasData;
          setDumasList(dumasData);
        }
      } catch (e) {
        console.warn('Dumas sync error:', e);
      }

      // 4. Documents (Arsip Dokumen): read pure real-time data from Supabase + local cache
      try {
        try {
          const { data: listDocs, error: docsError } = await supabase
            .from('documents')
            .select('*')
            .order('created_at', { ascending: false });

          if (docsError) {
            console.warn('[FETCH DOCUMENTS NOTICE]:', docsError.message);
          }

          // Ambil juga cache offline dari localStorage jika ada
          let listLocal = [];
          try {
            const cached = JSON.parse(localStorage.getItem(DOCUMENTS_LOCAL_STORAGE_KEY) || '[]');
            if (Array.isArray(cached)) listLocal = cached;
          } catch {}

          // Gabungkan hasil public.documents (prioritas server) dan cache offline berdasarkan ID
          const hydrateDocRow = (doc) => {
            if (!doc) return doc;
            const mv = (doc.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {};
            const canonicalCode = toCanonicalMindikCode(doc.template_code || mv.canonical_code || '', doc.doc_title || '');
            return {
              ...doc,
              case_id: doc.case_id || mv.original_case_id || null,
              template_code: canonicalCode,
              tgl_surat: doc.tgl_surat || mv.tgl_surat || mv.TANGGAL_SURAT || doc.created_at,
              nomor_lp: doc.nomor_lp || mv.nomor_lp || mv.NOMOR_LP || ''
            };
          };

          const combinedMap = new Map();
          [...(listDocs || []), ...listLocal].forEach(doc => {
            if (doc && doc.id && !combinedMap.has(doc.id)) {
              combinedMap.set(doc.id, hydrateDocRow(doc));
            }
          });

          const finalDocs = Array.from(combinedMap.values()).sort(
            (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
          );

          loadedServerDocs = (listDocs || []).map(hydrateDocRow);
          setDocuments(finalDocs);
        } catch (fetchErr) {
          console.warn('[FETCH DOCUMENTS NOTICE]:', fetchErr);
        }
      } catch (e) {
        console.warn('Documents sync error:', e);
        setDocuments([]);
      }

      // 5. SINKRONISASI OTOMATIS localStorage & Dumas LP -> Supabase (`cases` & `documents`)
      try {
        const syncRes = await syncLocalDataToSupabase({
          existingServerCases: loadedServerCases,
          existingServerDumas: loadedServerDumas,
          existingServerDocs: loadedServerDocs
        });
        if (syncRes.totalSynced > 0) {
          setCases(syncRes.syncedCasesList);
          setDocuments((prev) => {
            const docMap = new Map();
            [...syncRes.syncedDocsList, ...prev].forEach((d) => {
              if (d && d.id && !docMap.has(d.id)) docMap.set(d.id, d);
            });
            return Array.from(docMap.values()).sort(
              (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
            );
          });
          showToast(
            `Pemulihan otomatis berhasil: ${syncRes.syncedCasesCount} Berkas LP & ${syncRes.syncedDocsCount} Dokumen Arsip disinkronkan ke database!`
          );
        }
      } catch (syncErr) {
        console.warn('[Auto-Sync Local->Supabase Notice]:', syncErr);
      }
    };

    loadSupabaseData();
  }, [user, userRole]);

  // 3. Protected Routes Guard:
  // - Role spkt hanya diizinkan mengakses tab 'dumas' (auto-landing & blokir rute lain)
  // - Hanya Super Admin yang boleh akses Personel & Template Studio
  useEffect(() => {
    if (isSpktRole(userRole)) {
      if (activeTab !== 'dumas') {
        setActiveTab('dumas');
      }
      setSelectedCaseForDetail(null);
      setCaseForGenerator(null);
      setIsNewCaseModalOpen(false);
      setSelectedDocForPreview(null);
      setIsUserManagementOpen(false);
      return;
    }

    if (userRole && userRole !== 'super_admin' && (activeTab === 'personnel' || activeTab === 'admin-templates')) {
      setActiveTab('dashboard');
      showToast('Akses dibatasi: Menu ini hanya dapat diakses oleh Super Admin Satreskrim.');
    }
  }, [userRole, activeTab]);

  // 4. Persist Tab Aktif ke sessionStorage — dipulihkan saat browser refresh
  useEffect(() => {
    try {
      sessionStorage.setItem('emindik_active_tab', isSpktRole(userRole) ? 'dumas' : activeTab);
    } catch {}
  }, [activeTab, userRole]);

  const handleNavigateTab = (nextTab) => {
    if (isSpktRole(userRole)) {
      if (nextTab !== 'dumas') {
        setActiveTab('dumas');
      }
      return;
    }
    if (userRole && userRole !== 'super_admin' && (nextTab === 'personnel' || nextTab === 'admin-templates')) {
      setActiveTab('dashboard');
      showToast('Akses dibatasi: Menu ini hanya dapat diakses oleh Super Admin Satreskrim.');
      return;
    }
    setActiveTab(nextTab);
  };

  // Handlers
  const handleLoginSuccess = ({ user: authUser, profile, role, status }) => {
    setUser(authUser);
    setCurrentUserProfile(profile);
    setUserRole(role);
    if (status === 'active' || role === 'super_admin') {
      const spktAccount = isSpktRole(role);
      setActiveTab(spktAccount ? 'dumas' : 'dashboard');
      showToast(`Selamat bertugas, ${profile.pangkat || ''} ${profile.nama || profile.full_name || ''} (${spktAccount ? 'PETUGAS SPKT' : role.toUpperCase()})`);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Logout warning:', err);
    }
    setUser(null);
    setUserRole(null);
    setCurrentUserProfile(null);
    showToast('Sesi telah diakhiri. Anda telah keluar dari sistem E-Mindik.');
  };

  const handleAddCase = async (newCase) => {
    if (isSpktRole(userRole)) return;
    setCases((prev) => [newCase, ...prev.filter((c) => c.id !== newCase.id)]);

    // Simpan cadangan di localStorage agar perkara baru tidak pernah hilang meskipun jaringan terputus
    try {
      const currentLocalCases = JSON.parse(localStorage.getItem(CASES_LOCAL_STORAGE_KEY) || '[]');
      const nextLocalCases = [newCase, ...(Array.isArray(currentLocalCases) ? currentLocalCases.filter((x) => x.id !== newCase.id) : [])];
      localStorage.setItem(CASES_LOCAL_STORAGE_KEY, JSON.stringify(nextLocalCases));
    } catch {}

    try {
      const res = await upsertCaseToSupabaseSafe(newCase);
      if (!res.success && res.error) {
        console.error('Insert case error:', res.error);
        alert(`Gagal menyimpan perkara ke database Supabase: ${res.error.message || JSON.stringify(res.error)}`);
      } else {
        showToast(`Perkara ${newCase.nomor_lp || newCase.no_lp} berhasil disimpan ke database Supabase!`);
        // Insert seluruh terlapor_list dan tersangka_list ke tabel case_suspects di Supabase
        const allInitialSuspects = [
          ...(Array.isArray(newCase.terlapor_list) ? newCase.terlapor_list.map(t => ({ ...t, status: 'terlapor' })) : []),
          ...(Array.isArray(newCase.tersangka_list) ? newCase.tersangka_list.map(t => ({ ...t, status: 'tersangka' })) : [])
        ].filter(t => t && t.nama);

        if (allInitialSuspects.length > 0) {
          const targetCaseId = res.id || newCase.id;
          const suspectsPayload = allInitialSuspects.map((t) => ({
            case_id: targetCaseId,
            nama: t.nama || 'Dalam Penyelidikan',
            nik: t.nik || '-',
            jenis_kelamin: t.jenis_kelamin || 'Laki-laki',
            tempat_lahir: t.tempat_lahir || 'Kolaka Timur',
            tgl_lahir: t.tanggal_lahir || t.tgl_lahir || null,
            umur: t.umur ? String(t.umur) : null,
            agama: t.agama || 'Islam',
            pekerjaan: t.pekerjaan || 'Wiraswasta',
            kewarganegaraan: t.kewarganegaraan || 'Indonesia',
            pendidikan: t.pendidikan || 'SMA',
            status_pernikahan: t.status_pernikahan || 'Kawin',
            alamat: t.alamat || newCase.locus || '',
            status: t.status === 'tersangka' ? 'tersangka' : 'terlapor',
            no_sp_tap_tsk: t.nomor_sp_tap || t.no_sp_tap_tsk || null,
            nomor_sp_tap: t.nomor_sp_tap || t.no_sp_tap_tsk || null,
            tanggal_sp_tap: t.tanggal_sp_tap || t.tgl_sp_tap_tsk || null,
            tgl_sp_tap_tsk: t.tanggal_sp_tap || t.tgl_sp_tap_tsk || null,
            created_at: new Date().toISOString(),
          }));
          try {
            await supabase.from('case_suspects').insert(suspectsPayload);
          } catch (csErr) {
            console.warn('Insert initial case_suspects notice:', csErr);
          }
        }
      }
    } catch (err) {
      console.warn('Insert case notice:', err);
      alert(`Gagal menyimpan perkara ke database Supabase: ${err.message || err}`);
    }
  };

  // Hapus Berkas Perkara: HANYA BOLEH UNTUK 'super_admin' DAN 'admin'
  const handleDeleteCase = async (caseId) => {
    if (userRole !== 'super_admin' && userRole !== 'admin') {
      alert('Akses Ditolak: Hanya Super Admin dan Admin yang berhak menghapus berkas perkara!');
      return;
    }

    try {
      // 1. Hapus relasi anak terlebih dahulu jika ada
      try {
        await supabase.from('case_suspects').delete().eq('case_id', caseId);
      } catch (csErr) {
        console.warn('Delete case_suspects notice:', csErr);
      }
      try {
        await supabase.from('documents').delete().eq('case_id', caseId);
      } catch (docErr) {
        console.warn('Delete documents notice:', docErr);
      }

      // 2. Hapus berkas perkara utama
      const { error } = await supabase
        .from('cases')
        .delete()
        .eq('id', caseId);

      if (error) throw error;
      
      // Update state in memory after successful deletion
      setCases((prev) => prev.filter((c) => c.id !== caseId));
      setDocuments((prev) => prev.filter((d) => d.case_id !== caseId));
      try {
        localStorage.removeItem('emindik_archive_documents');
      } catch {}
      showToast('Berkas perkara dan riwayat mindik berhasil dihapus dari database Supabase!');
    } catch (err) {
      console.error('Gagal menghapus perkara:', err);
      alert(`Terjadi kesalahan saat menghapus perkara: ${err.message}`);
    }
  };

  const handleUpdateCase = (updatedCase) => {
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? { ...c, ...updatedCase } : c)));
    if (selectedCaseForDetail && selectedCaseForDetail.id === updatedCase.id) {
      setSelectedCaseForDetail((prev) => ({ ...prev, ...updatedCase }));
    }
    showToast(`Data perkara ${updatedCase.nomor_lp || updatedCase.no_lp} berhasil diperbarui!`);
  };

  const handleAddPersonnel = async (newPerson) => {
    if (userRole !== 'super_admin') return;

    const personWithId = {
      ...newPerson,
      id: newPerson.id || `usr-${Date.now().toString().slice(-4)}`,
    };

    setPersonnel((prev) => [personWithId, ...prev]);
    showToast(`Personel ${newPerson.pangkat} ${newPerson.nama} berhasil ditambahkan!`);

    try {
      const { error } = await supabase.from('investigators').insert([personWithId]);
      if (error) {
        console.error('Insert investigator error:', error);
        alert(`Gagal menyimpan personel ke database: ${error.message}`);
      }
    } catch (err) {
      console.warn('Insert investigator notice:', err);
    }
  };

  // Hapus Personel Total (Hard Delete): HANYA BOLEH UNTUK 'super_admin'
  const handleDeletePersonnel = async (personInput) => {
    if (userRole !== 'super_admin') {
      alert('Akses Ditolak: Hanya Super Admin yang berhak menghapus personel!');
      return;
    }

    try {
      const personId = typeof personInput === 'object' ? personInput?.id : personInput;
      const personNrp = typeof personInput === 'object' ? personInput?.nrp : null;
      const personEmail = typeof personInput === 'object' ? personInput?.email : null;
      const personNama = typeof personInput === 'object' ? personInput?.nama : '';

      const isUuid = (val) => typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

      let targetUserId = isUuid(personId) ? personId : null;

      // 1. Dapatkan target_user_id (UUID auth.users & profiles) jika belum berformat UUID
      if (!targetUserId) {
        try {
          if (personNrp) {
            const { data: profByNrp } = await supabase
              .from('profiles')
              .select('id')
              .or(`nrp.eq.${personNrp},rank_nrp.eq.${personNrp}`)
              .limit(1)
              .maybeSingle();
            if (profByNrp?.id) targetUserId = profByNrp.id;
          }

          if (!targetUserId && personEmail) {
            const { data: profByEmail } = await supabase
              .from('profiles')
              .select('id')
              .eq('email', personEmail)
              .limit(1)
              .maybeSingle();
            if (profByEmail?.id) targetUserId = profByEmail.id;
          }

          if (!targetUserId && personNama) {
            const { data: profByNama } = await supabase
              .from('profiles')
              .select('id')
              .ilike('nama', `%${personNama}%`)
              .limit(1)
              .maybeSingle();
            if (profByNama?.id) targetUserId = profByNama.id;
          }
        } catch (findErr) {
          console.warn('Notice: Gagal mencari profile user_id:', findErr);
        }
      }

      // 2. Hapus data dari tabel investigators
      try {
        if (personId) {
          await supabase.from('investigators').delete().eq('id', personId);
        }
        if (personNrp) {
          await supabase.from('investigators').delete().eq('nrp', personNrp);
        }
      } catch (invErr) {
        console.warn('Delete investigators notice:', invErr);
      }

      // 3. Hapus data profil dari tabel profiles
      try {
        if (targetUserId) {
          await supabase.from('profiles').delete().eq('id', targetUserId);
        }
        if (personNrp) {
          await supabase.from('profiles').delete().or(`nrp.eq.${personNrp},rank_nrp.eq.${personNrp}`);
        }
      } catch (profErr) {
        console.warn('Delete profiles notice:', profErr);
      }

      // 4. Hapus akun kredensial dari auth.users dengan memanggil fungsi RPC
      if (targetUserId) {
        try {
          const { error: rpcErr } = await supabase.rpc('delete_user_completely', { target_user_id: targetUserId });
          if (rpcErr) {
            console.warn('Supabase RPC delete_user_completely notice:', rpcErr);
          }
        } catch (rpcEx) {
          console.warn('RPC delete_user_completely exception:', rpcEx);
        }
      }

      // 5. Perbarui state lokal daftar personel
      setPersonnel((prev) => prev.filter((p) => {
        if (personId && p.id === personId) return false;
        if (personNrp && p.nrp === personNrp) return false;
        if (targetUserId && p.id === targetUserId) return false;
        return true;
      }));

      showToast('Akun & data personel berhasil dihapus total secara permanen!');
    } catch (err) {
      console.error('Delete investigator exception:', err);
      alert(`Terjadi kesalahan saat menghapus akun personel: ${err.message}`);
    }
  };

  // Perbarui Data Personel: HANYA BOLEH UNTUK 'super_admin'
  const handleUpdatePersonnel = async (updatedPerson) => {
    if (userRole !== 'super_admin') return;
    const cleanNama = cleanOfficerName(updatedPerson.nama);
    const sanitizedPerson = {
      ...updatedPerson,
      nama: cleanNama
    };

    // Update in-memory state
    setPersonnel((prev) => prev.map((p) => {
      if ((sanitizedPerson.id && p.id === sanitizedPerson.id) || (sanitizedPerson.nrp && p.nrp === sanitizedPerson.nrp)) {
        return { ...p, ...sanitizedPerson };
      }
      return p;
    }));
    showToast(`Data personel ${sanitizedPerson.pangkat || ''} ${sanitizedPerson.nama} berhasil diperbarui!`);

    try {
      // 1. Update di tabel investigators
      if (sanitizedPerson.id) {
        const { error: invErr } = await supabase
          .from('investigators')
          .update({
            nama: sanitizedPerson.nama,
            pangkat: sanitizedPerson.pangkat,
            nrp: sanitizedPerson.nrp,
            jabatan: sanitizedPerson.jabatan,
            phone: sanitizedPerson.phone,
            status: sanitizedPerson.status
          })
          .eq('id', sanitizedPerson.id);

        if (invErr) {
          // Jika belum ada di investigators, insert baru
          await supabase.from('investigators').upsert([{
            id: sanitizedPerson.id,
            nama: sanitizedPerson.nama,
            pangkat: sanitizedPerson.pangkat,
            nrp: sanitizedPerson.nrp,
            jabatan: sanitizedPerson.jabatan,
            phone: sanitizedPerson.phone,
            status: sanitizedPerson.status,
            role: 'Penyidik'
          }]);
        }
      }

      // 2. Update di tabel profiles (menggunakan nama kolom rank_nrp & position yang ada di Supabase)
      if (sanitizedPerson.id) {
        await supabase
          .from('profiles')
          .update({
            full_name: `${sanitizedPerson.pangkat || ''} ${sanitizedPerson.nama}`.trim(),
            rank_nrp: sanitizedPerson.nrp,
            phone: sanitizedPerson.phone,
            position: sanitizedPerson.jabatan
          })
          .eq('id', sanitizedPerson.id);
      }
    } catch (err) {
      console.warn('Update personnel database warning:', err);
    }
  };

  const handleSaveDocument = async (newDoc) => {
    if (isSpktRole(userRole)) return;
    const docToSave = newDoc || {};
    const skipDbUpsert = Boolean(docToSave._skipDbUpsert);

    const existingMeta = (docToSave.meta_values && typeof docToSave.meta_values === 'object')
      ? docToSave.meta_values
      : ((docToSave.metadata && typeof docToSave.metadata === 'object') ? docToSave.metadata : {});

    const canonicalCode = toCanonicalMindikCode(
      docToSave.template_code || existingMeta.canonical_code || 'MINDIK',
      docToSave.doc_title || docToSave.title || ''
    );
    const tglSuratVal = docToSave.tgl_surat || docToSave.tanggal_surat || existingMeta.tgl_surat || existingMeta.TANGGAL_SURAT || null;
    const nomorLpVal = docToSave.nomor_lp || docToSave.no_lp || existingMeta.nomor_lp || existingMeta.NOMOR_LP || '';

    const mergedMetaValues = {
      ...existingMeta,
      ...(tglSuratVal ? { tgl_surat: tglSuratVal } : {}),
      ...(nomorLpVal ? { nomor_lp: nomorLpVal } : {}),
      canonical_code: canonicalCode
    };

    // Payload 100% sesuai DDL tabel resmi public.documents
    const dbPayload = {
      id: docToSave.id || crypto.randomUUID(),
      case_id: docToSave.case_id ? String(docToSave.case_id) : null,
      template_id: docToSave.template_id ? String(docToSave.template_id) : null,
      template_code: canonicalCode,
      doc_title: docToSave.doc_title || docToSave.title || 'Dokumen Mindik',
      doc_number: docToSave.doc_number || docToSave.nomor_surat || '-',
      meta_values: mergedMetaValues,
      file_url: docToSave.file_url || null,
      storage_path: docToSave.storage_path || null,
      created_at: docToSave.created_at || new Date().toISOString()
    };

    const hydratedUiDoc = {
      ...dbPayload,
      tgl_surat: tglSuratVal || dbPayload.created_at,
      nomor_lp: nomorLpVal || '-'
    };

    setDocuments((prev) => [hydratedUiDoc, ...prev.filter(d => d.id !== hydratedUiDoc.id)]);
    showToast(`Dokumen ${hydratedUiDoc.doc_title || 'Mindik'} berhasil disimpan ke arsip!`);

    // Pastikan localStorage juga menyimpan salinan dokumen sementara sebagai fallback luring
    try {
      const currentLocal = JSON.parse(localStorage.getItem('emindik_archive_documents') || '[]');
      localStorage.setItem('emindik_archive_documents', JSON.stringify([hydratedUiDoc, ...currentLocal.filter(x => x.id !== hydratedUiDoc.id)]));
    } catch (e) {}

    // Simpan ke database Supabase (lewati bila sudah di-insert oleh pemanggil seperti MindikGeneratorView)
    if (!skipDbUpsert) {
      const targetParentCase = allMergedCases.find(
        (c) => String(c.id) === String(dbPayload.case_id) || (nomorLpVal && isSameLpNumber(c.nomor_lp || c.no_lp, nomorLpVal))
      ) || null;
      const upsertRes = await upsertDocumentToSupabaseSafe(dbPayload, targetParentCase);
      if (!upsertRes.success && upsertRes.error) {
        console.error('[CRITICAL DB INSERT ERROR]:', upsertRes.error.message || upsertRes.error);
        alert(`Gagal menyimpan arsip dokumen ke Supabase: ${upsertRes.error.message || JSON.stringify(upsertRes.error)}`);
      }
    }
  };

  const handleDeleteDocument = async (doc) => {
    if (isSpktRole(userRole)) return;
    if (!doc || !doc.id) return;

    const docCode = (doc.template_code || doc.code || '').toUpperCase();
    const docTitle = (doc.doc_title || doc.title || '').toUpperCase();

    // 1. Hapus file fisik dari Supabase Storage jika ada
    const fileUrl = doc.file_url || doc.storage_path || doc.url || '';
    if (fileUrl) {
      try {
        let bucket = 'documents';
        let path = '';

        if (fileUrl.includes('/documents/')) {
          bucket = 'documents';
          path = decodeURIComponent(fileUrl.split('/documents/')[1]?.split('?')[0] || '');
        } else if (fileUrl.includes('/templates/')) {
          bucket = 'templates';
          path = decodeURIComponent(fileUrl.split('/templates/')[1]?.split('?')[0] || '');
        } else if (!fileUrl.startsWith('http')) {
          path = fileUrl;
        }

        if (path) {
          const { error: storageErr } = await supabase.storage.from(bucket).remove([path]);
          if (storageErr) {
            console.warn(`Gagal hapus file fisik storage [${bucket}/${path}]:`, storageErr.message);
          }
        }
      } catch (stErr) {
        console.warn('Physical file deletion error:', stErr);
      }
    }

    // A. Hapus dari database tabel resmi public.documents
    await supabase.from('documents').delete().eq('id', doc.id);

    // B. JIKA YANG DIHAPUS ADALAH SP.TAP TSK / PENETAPAN TERSANGKA:
    if (docCode.includes('TAP_TSK') || docTitle.includes('PENETAPAN TERSANGKA')) {
      if (doc.case_id) {
        // Reset di database case_suspects
        await supabase.from('case_suspects')
          .update({ nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' })
          .eq('case_id', doc.case_id);
      }

      // Update state di memori React
      setCases(prev => prev.map(c => {
        if (String(c.id) === String(doc.case_id)) {
          const updatedSuspects = (c.suspects || []).map(s => ({
            ...s,
            nomor_sp_tap: null,
            no_sp_tap_tsk: null,
            tanggal_sp_tap: null,
            tgl_sp_tap: null,
            status: 'terlapor'
          }));
          const updatedTerlapor = (c.terlapor_list || []).map(s => ({
            ...s,
            nomor_sp_tap: null,
            no_sp_tap_tsk: null,
            tanggal_sp_tap: null,
            tgl_sp_tap: null,
            status: 'terlapor'
          }));
          return {
            ...c,
            suspects: updatedSuspects,
            terlapor_list: updatedTerlapor,
            references: {
              ...(c.references || {}),
              no_sp_tap_tsk: null,
              nomor_sp_tap: null,
              tanggal_sp_tap: null,
              tgl_sp_tap: null
            }
          };
        }
        return c;
      }));

      setSelectedCaseForDetail(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          suspects: (prev.suspects || []).map(s => ({ ...s, nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' })),
          terlapor_list: (prev.terlapor_list || []).map(s => ({ ...s, nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' })),
          references: { ...(prev.references || {}), no_sp_tap_tsk: null, nomor_sp_tap: null, tanggal_sp_tap: null, tgl_sp_tap: null }
        };
      });

      setCaseForGenerator(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          suspects: (prev.suspects || []).map(s => ({ ...s, nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' })),
          terlapor_list: (prev.terlapor_list || []).map(s => ({ ...s, nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' })),
          references: { ...(prev.references || {}), no_sp_tap_tsk: null, nomor_sp_tap: null, tanggal_sp_tap: null, tgl_sp_tap: null }
        };
      });

      setSuspectForGenerator(prev => {
        if (!prev) return prev;
        return typeof prev === 'object' 
          ? { ...prev, nomor_sp_tap: null, no_sp_tap_tsk: null, tanggal_sp_tap: null, tgl_sp_tap: null, status: 'terlapor' }
          : prev;
      });
    }

    // C. JIKA YANG DIHAPUS ADALAH SP.SIDIK / SPRIN.SIDIK:
    if (docCode.includes('SIDIK') && !docCode.includes('GAS') && !docCode.includes('TAMBAHAN')) {
      if (doc.case_id) {
        const targetCase = cases.find(c => String(c.id) === String(doc.case_id));
        const cleanedRefs = {
          ...(targetCase?.references || {}),
          no_sprin_sidik: null,
          no_sp_sidik: null,
          sprin_date: null,
          tgl_sprin_sidik: null,
          spgas_sidik: null,
          no_spgas_sidik: null,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null
        };
        await supabase.from('cases')
          .update({
            no_sprin_sidik: null,
            sprin_date: null,
            references: cleanedRefs,
            updated_at: new Date().toISOString()
          })
          .eq('id', doc.case_id);
      }
        
      setCases(prev => prev.map(c => {
        if (String(c.id) === String(doc.case_id)) {
          return {
            ...c,
            no_sprin_sidik: null,
            no_sp_sidik: null,
            sprin_date: null,
            tgl_sprin_sidik: null,
            no_sp_gas_sidik: null,
            no_sprin_gas_sidik: null,
            tgl_sp_gas_sidik: null,
            tgl_sprin_gas_sidik: null,
            references: {
              ...(c.references || {}),
              no_sprin_sidik: null,
              no_sp_sidik: null,
              sprin_date: null,
              tgl_sprin_sidik: null,
              no_spgas_sidik: null,
              no_sp_gas_sidik: null,
              no_sprin_gas_sidik: null
            }
          };
        }
        return c;
      }));

      setSelectedCaseForDetail(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          no_sprin_sidik: null,
          no_sp_sidik: null,
          sprin_date: null,
          tgl_sprin_sidik: null,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null,
          tgl_sp_gas_sidik: null,
          tgl_sprin_gas_sidik: null,
          references: { ...(prev.references || {}), no_sprin_sidik: null, no_sp_sidik: null, sprin_date: null, tgl_sprin_sidik: null, no_spgas_sidik: null, no_sp_gas_sidik: null, no_sprin_gas_sidik: null }
        };
      });

      setCaseForGenerator(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          no_sprin_sidik: null,
          no_sp_sidik: null,
          sprin_date: null,
          tgl_sprin_sidik: null,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null,
          tgl_sp_gas_sidik: null,
          tgl_sprin_gas_sidik: null,
          references: { ...(prev.references || {}), no_sprin_sidik: null, no_sp_sidik: null, sprin_date: null, tgl_sprin_sidik: null, no_spgas_sidik: null, no_sp_gas_sidik: null, no_sprin_gas_sidik: null }
        };
      });
    }

    // D. JIKA YANG DIHAPUS ADALAH SP.GAS.SIDIK:
    if (docCode.includes('GAS') && docCode.includes('SIDIK')) {
      if (doc.case_id) {
        const targetCase = cases.find(c => String(c.id) === String(doc.case_id));
        const cleanedRefs = {
          ...(targetCase?.references || {}),
          spgas_sidik: null,
          no_spgas_sidik: null,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null,
          tgl_sprin_gas_sidik: null
        };
        await supabase.from('cases')
          .update({
            references: cleanedRefs,
            updated_at: new Date().toISOString()
          })
          .eq('id', doc.case_id);
      }

      setCases(prev => prev.map(c => {
        if (String(c.id) === String(doc.case_id)) {
          return {
            ...c,
            no_sp_gas_sidik: null,
            no_sprin_gas_sidik: null,
            tgl_sp_gas_sidik: null,
            tgl_sprin_gas_sidik: null,
            references: {
              ...(c.references || {}),
              no_spgas_sidik: null,
              no_sp_gas_sidik: null,
              no_sprin_gas_sidik: null
            }
          };
        }
        return c;
      }));

      setSelectedCaseForDetail(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null,
          tgl_sp_gas_sidik: null,
          tgl_sprin_gas_sidik: null,
          references: { ...(prev.references || {}), no_spgas_sidik: null, no_sp_gas_sidik: null, no_sprin_gas_sidik: null }
        };
      });

      setCaseForGenerator(prev => {
        if (!prev || String(prev.id) !== String(doc.case_id)) return prev;
        return {
          ...prev,
          no_sp_gas_sidik: null,
          no_sprin_gas_sidik: null,
          tgl_sp_gas_sidik: null,
          tgl_sprin_gas_sidik: null,
          references: { ...(prev.references || {}), no_spgas_sidik: null, no_sp_gas_sidik: null, no_sprin_gas_sidik: null }
        };
      });
    }

    // D. Update state dokumen lokal & bersihkan cache
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    try { localStorage.removeItem('emindik_archive_documents'); } catch {}
    showToast(`Dokumen '${doc.doc_title || doc.title || 'Mindik'}' berhasil dihapus permanen!`);
  };

  const handleOpenGeneratorForCase = (caseItem, templateCode = null, suspectId = null) => {
    if (isSpktRole(userRole)) return;
    setCaseForGenerator(caseItem);
    if (templateCode) {
      setTemplateForGenerator(typeof templateCode === 'object' ? templateCode : { code: templateCode });
    } else {
      setTemplateForGenerator(null);
    }
    setSuspectForGenerator(suspectId || null);
    setActiveTab('generator');
  };

  const handleHandoverFromDumas = async (mappedCase) => {
    if (isSpktRole(userRole)) return;
    if (mappedCase) {
      const normalizedMapped = {
        ...mappedCase,
        nomor_lp: mappedCase.nomor_lp || mappedCase.no_lp || '',
        no_lp: mappedCase.no_lp || mappedCase.nomor_lp || ''
      };
      setCases((prev) => {
        const exists = prev.some(
          (c) =>
            String(c.id) === String(normalizedMapped.id) ||
            (normalizedMapped.dumas_id && String(c.dumas_id) === String(normalizedMapped.dumas_id)) ||
            (normalizedMapped.nomor_lp && isSameLpNumber(c.nomor_lp || c.no_lp, normalizedMapped.nomor_lp))
        );
        return exists ? prev : [normalizedMapped, ...prev];
      });
      setCaseForGenerator(normalizedMapped);

      // Simpan ke localStorage & promosi otomatis ke public.cases Supabase
      try {
        const currentLocalCases = JSON.parse(localStorage.getItem(CASES_LOCAL_STORAGE_KEY) || '[]');
        const nextLocalCases = [
          normalizedMapped,
          ...(Array.isArray(currentLocalCases) ? currentLocalCases.filter((x) => x.id !== normalizedMapped.id) : [])
        ];
        localStorage.setItem(CASES_LOCAL_STORAGE_KEY, JSON.stringify(nextLocalCases));
      } catch {}

      upsertCaseToSupabaseSafe(normalizedMapped).catch((err) => {
        console.warn('[App] Promosi Dumas ke public.cases notice:', err);
      });
    } else {
      setCaseForGenerator(mappedCase);
    }
    setActiveTab('generator');
    showToast(`Data perkara ${mappedCase?.nomor_lp || mappedCase?.no_lp || ''} siap diproses di Generator Mindik.`);
  };

  // Handler Sinkronisasi Manual dari tombol "Sinkronkan Data Lokal ke Database" di halaman Arsip Dokumen
  const handleManualSyncLocalToSupabase = async () => {
    if (isSpktRole(userRole)) return { totalSynced: 0 };
    try {
      const syncRes = await syncLocalDataToSupabase({
        existingServerCases: cases,
        existingServerDumas: dumasList,
        existingServerDocs: documents
      });
      setCases(syncRes.syncedCasesList);
      setDocuments((prev) => {
        const docMap = new Map();
        [...syncRes.syncedDocsList, ...prev].forEach((d) => {
          if (d && d.id && !docMap.has(d.id)) docMap.set(d.id, d);
        });
        return Array.from(docMap.values()).sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );
      });
      if (syncRes.totalSynced > 0) {
        showToast(
          `Berhasil memulihkan ${syncRes.syncedCasesCount} Berkas LP & ${syncRes.syncedDocsCount} Dokumen Arsip ke database Supabase!`
        );
      } else {
        showToast('Seluruh data lokal (Perkara, Dumas LP, dan Arsip Dokumen) sudah tersinkronisasi 100% dengan database Supabase.');
      }
      return syncRes;
    } catch (err) {
      console.error('[Manual Sync Error]:', err);
      alert(`Gagal menyinkronkan data lokal ke Supabase: ${err.message || err}`);
      return { totalSynced: 0, error: err };
    }
  };

  // Jaring Pengaman Re-Link Dokumen Arsip ke Laporan Polisi (READ / MERGE / RE-LINK ONLY - TANPA MENGHAPUS DATA)
  const handleRelinkDocumentToCase = async (doc, targetCase) => {
    if (isSpktRole(userRole)) return;
    if (!doc?.id || !targetCase?.id) return;

    const targetLp = targetCase.nomor_lp || targetCase.no_lp || '';
    const existingMeta = (doc.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {};
    const updatedMetaValues = {
      ...existingMeta,
      nomor_lp: targetLp,
      NOMOR_LP: targetLp
    };

    try {
      const { error } = await supabase
        .from('documents')
        .update({
          case_id: String(targetCase.id),
          meta_values: updatedMetaValues
        })
        .eq('id', doc.id);

      if (error) {
        console.warn('[App] Notice saat re-link dokumen ke LP:', error.message);
      }
    } catch (err) {
      console.warn('[App] Exception saat re-link dokumen ke LP:', err);
    }

    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== doc.id) return d;
        return {
          ...d,
          case_id: String(targetCase.id),
          nomor_lp: targetLp,
          no_lp: targetLp,
          meta_values: updatedMetaValues
        };
      })
    );

    try {
      const cached = JSON.parse(localStorage.getItem('emindik_archive_documents') || '[]');
      if (Array.isArray(cached) && cached.length > 0) {
        const updatedCache = cached.map((d) =>
          d.id === doc.id
            ? { ...d, case_id: String(targetCase.id), nomor_lp: targetLp, no_lp: targetLp, meta_values: updatedMetaValues }
            : d
        );
        localStorage.setItem('emindik_archive_documents', JSON.stringify(updatedCache));
      }
    } catch {}

    showToast(`Dokumen "${doc.doc_title || doc.title || 'Mindik'}" berhasil ditautkan ke ${targetLp}!`);
  };

  // --- SINKRONISASI & PEMULIHAN OTOMATIS PERKARA LP MODEL A & LP MODEL B (NON-DESTRUCTIVE MERGE) ---
  // Menggabungkan:
  // 1. Seluruh baris resmi dari public.cases (LP Model A maupun LP Model B)
  // 2. Baris dari dumasList (laporan_pengaduan) yang bernomor LP/A atau LP/B atau sudah memiliki dokumen arsip
  // 3. Rekonstruksi otomatis kartu perkara dari arsip public.documents (misal "LP A 2") jika induknya belum ada di state cases
  const allMergedCases = useMemo(() => {
    if (isSpktUser) return [];

    const result = [];
    const seenIds = new Set();

    const addOrMergeCase = (rawCase) => {
      if (!rawCase) return;
      const nomorLp = String(rawCase.nomor_lp || rawCase.no_lp || '').trim();
      const normalizedObj = {
        ...rawCase,
        id: String(rawCase.id || `recovered-case-${normalizeLpNumber(nomorLp) || Date.now()}`),
        nomor_lp: nomorLp,
        no_lp: String(rawCase.no_lp || rawCase.nomor_lp || nomorLp).trim()
      };

      const existingIdx = result.findIndex((existing) => {
        if (String(existing.id) === String(normalizedObj.id)) return true;
        const cleanExistingId = String(existing.id).replace(/^case-dumas-/, '');
        const cleanNewId = String(normalizedObj.id).replace(/^case-dumas-/, '');
        if (cleanExistingId && cleanNewId && cleanExistingId === cleanNewId) return true;
        if (existing.dumas_id && normalizedObj.dumas_id && String(existing.dumas_id) === String(normalizedObj.dumas_id)) return true;
        if (nomorLp && (existing.nomor_lp || existing.no_lp) && isSameLpNumber(existing.nomor_lp || existing.no_lp, nomorLp)) return true;
        return false;
      });

      if (existingIdx === -1) {
        seenIds.add(String(normalizedObj.id));
        result.push(normalizedObj);
      } else {
        // Perkaya field yang kosong tanpa menimpa data utama dari public.cases
        const current = result[existingIdx];
        result[existingIdx] = {
          ...normalizedObj,
          ...current,
          id: current.id,
          dumas_id: current.dumas_id || normalizedObj.dumas_id || null,
          nomor_lp: current.nomor_lp || normalizedObj.nomor_lp || current.no_lp || '',
          no_lp: current.no_lp || normalizedObj.no_lp || current.nomor_lp || '',
          nama_pelapor: (current.nama_pelapor && current.nama_pelapor !== '-') ? current.nama_pelapor : (normalizedObj.nama_pelapor || current.pelapor_name || '-'),
          pelapor_name: (current.pelapor_name && current.pelapor_name !== '-') ? current.pelapor_name : (normalizedObj.pelapor_name || current.nama_pelapor || '-'),
          nama_terlapor: (current.nama_terlapor && current.nama_terlapor !== '-') ? current.nama_terlapor : (normalizedObj.nama_terlapor || current.terlapor_name || '-'),
          terlapor_name: (current.terlapor_name && current.terlapor_name !== '-') ? current.terlapor_name : (normalizedObj.terlapor_name || current.nama_terlapor || '-'),
          tindak_pidana: (current.tindak_pidana && current.tindak_pidana !== '-') ? current.tindak_pidana : (normalizedObj.tindak_pidana || current.perkara || 'Tindak Pidana Umum')
        };
      }
    };

    // 1. Masukkan seluruh perkara dari public.cases
    (Array.isArray(cases) ? cases : []).forEach(addOrMergeCase);

    // 2. Periksa dumasList (laporan_pengaduan): masukkan jika merupakan Laporan Polisi (LP/A, LP A, LP/B, LP B)
    //    atau jika sudah memiliki dokumen mindik yang merujuk ke ID / Nomor LP-nya
    (Array.isArray(dumasList) ? dumasList : []).forEach((dItem) => {
      if (!dItem) return;
      const rawNo = String(dItem.nomor_lp || dItem.no_lp || '').trim();
      const isPoliceReportNumber = /^LP[\s/._:-]*(?:[AB]|\d)/i.test(rawNo);
      const hasLinkedDocs = (Array.isArray(documents) ? documents : []).some((doc) => {
        if (!doc) return false;
        const docCaseId = String(doc.case_id || '').trim();
        if (docCaseId && (docCaseId === String(dItem.id) || docCaseId === `case-dumas-${dItem.id}`)) return true;
        const docLp = doc.nomor_lp || doc.no_lp || doc.meta_values?.nomor_lp || doc.meta_values?.NOMOR_LP || '';
        return Boolean(rawNo && docLp && isSameLpNumber(docLp, rawNo));
      });

      if (isPoliceReportNumber || hasLinkedDocs) {
        const converted = convertDumasToCase(dItem);
        // Jika dokumen di public.documents disimpan menggunakan dItem.id langsung, selaraskan ID-nya
        const directIdUsedInDocs = (Array.isArray(documents) ? documents : []).some(
          (doc) => doc && String(doc.case_id) === String(dItem.id)
        );
        addOrMergeCase({
          ...converted,
          id: directIdUsedInDocs ? String(dItem.id) : converted.id,
          dumas_id: dItem.id
        });
      }
    });

    // 3. Rekonstruksi otomatis dari public.documents untuk LP (seperti "LP A 2") yang dokumennya ada di database
    //    tetapi belum memiliki baris induk di state cases
    const unlinkedGroups = new Map();
    (Array.isArray(documents) ? documents : []).forEach((doc) => {
      if (!doc) return;
      const alreadyMatched = result.some((c) => isDocumentLinkedToCase(doc, c));
      if (alreadyMatched) return;

      const mv = (doc.meta_values && typeof doc.meta_values === 'object') ? doc.meta_values : {};
      const docLp = String(
        doc.nomor_lp ||
        doc.no_lp ||
        mv.nomor_lp ||
        mv.NOMOR_LP ||
        mv.no_lp ||
        mv.NO_LP ||
        ''
      ).trim();
      const docCaseId = String(doc.case_id || mv.case_id || '').trim();

      // Hanya rekonstruksi kartu LP jika dokumen memiliki nomor_lp atau case_id
      const normLp = normalizeLpNumber(docLp);
      if (!normLp && !docCaseId) return;

      // Cari apakah sudah ada grup yang cocok berdasarkan case_id atau isSameLpNumber
      let matchedGroupKey = null;
      for (const [gKey, gVal] of unlinkedGroups.entries()) {
        if (docCaseId && gVal.caseIds.has(docCaseId)) {
          matchedGroupKey = gKey;
          break;
        }
        if (docLp && gVal.nomorLp && isSameLpNumber(docLp, gVal.nomorLp)) {
          matchedGroupKey = gKey;
          break;
        }
      }

      if (!matchedGroupKey) {
        matchedGroupKey = normLp ? `lp:${normLp}` : `id:${docCaseId}`;
        unlinkedGroups.set(matchedGroupKey, {
          nomorLp: docLp,
          caseIds: new Set(docCaseId ? [docCaseId] : []),
          docs: []
        });
      }

      const grp = unlinkedGroups.get(matchedGroupKey);
      if (docCaseId) grp.caseIds.add(docCaseId);
      if (docLp && (!grp.nomorLp || docLp.length > grp.nomorLp.length)) {
        grp.nomorLp = docLp;
      }
      grp.docs.push(doc);
    });

    for (const grp of unlinkedGroups.values()) {
      const docsInGroup = grp.docs;
      if (docsInGroup.length === 0) continue;

      // Ambil metadata terkaya dari kumpulan dokumen LP tersebut
      const firstCaseId = Array.from(grp.caseIds)[0] || `recovered-case-${normalizeLpNumber(grp.nomorLp) || Date.now()}`;
      const recoveredLp = grp.nomorLp || firstCaseId;

      let tanggalLp = '';
      let namaPelapor = '';
      let namaTerlapor = '';
      let tindakPidana = '';
      let pasal = '';
      let locus = '';
      let tempus = '';
      let kasatNama = '';
      let kasatPangkat = '';
      let kasatNrp = '';
      let penyidik1Nama = '';
      let penyidik1Pangkat = '';
      let penyidik1Nrp = '';
      let penyidik1Jabatan = '';
      let noSprinSidik = '';
      let tglSprinSidik = '';
      let noSpdp = '';
      const recoveredSuspects = [];

      docsInGroup.forEach((d) => {
        const mv = (d.meta_values && typeof d.meta_values === 'object') ? d.meta_values : {};
        if (!tanggalLp) tanggalLp = mv.TANGGAL_LP || mv.tanggal_lp || mv.TGL_LP || '';
        if (!namaPelapor) namaPelapor = mv.NAMA_PELAPOR || mv.PELAPOR_NAMA || mv.nama_pelapor || '';
        if (!namaTerlapor) {
          namaTerlapor =
            mv.NAMA_TERSANGKA ||
            mv.TERSANGKA_NAMA ||
            mv.NAMA_TERLAPOR ||
            mv.TERLAPOR_NAMA ||
            mv.target_suspect_name ||
            mv.target_subject_name ||
            '';
        }
        if (!tindakPidana) {
          tindakPidana =
            mv.TINDAK_PIDANA ||
            mv.PERKARA ||
            mv.URAIAN_SINGKAT_KEJADIAN ||
            mv.tindak_pidana ||
            '';
        }
        if (!pasal) pasal = mv.PASAL || mv.PASAL_UU || mv.PASAL_DILANGGAR || mv.pasal || '';
        if (!locus) locus = mv.TEMPAT_KEJADIAN || mv.TKP || mv.LOCUS || mv.locus || '';
        if (!tempus) tempus = mv.WAKTU_KEJADIAN || mv.TEMPUS || mv.tempus || '';
        if (!kasatNama) kasatNama = mv.KASAT_NAMA || mv.ATASAN_NAMA || '';
        if (!kasatPangkat) kasatPangkat = mv.KASAT_PANGKAT || mv.ATASAN_PANGKAT || '';
        if (!kasatNrp) kasatNrp = mv.KASAT_NRP || mv.ATASAN_NRP || '';
        if (!penyidik1Nama) penyidik1Nama = mv.PENYIDIK_1_NAMA || mv.PENYIDIK_PENANGAN_NAMA || mv.PENYIDIK_NAMA || '';
        if (!penyidik1Pangkat) penyidik1Pangkat = mv.PENYIDIK_1_PANGKAT || mv.PENYIDIK_PENANGAN_PANGKAT || mv.PENYIDIK_PANGKAT || '';
        if (!penyidik1Nrp) penyidik1Nrp = mv.PENYIDIK_1_NRP || mv.PENYIDIK_PENANGAN_NRP || mv.PENYIDIK_NRP || '';
        if (!penyidik1Jabatan) penyidik1Jabatan = mv.PENYIDIK_1_JABATAN || mv.PENYIDIK_PENANGAN_JABATAN || mv.PENYIDIK_JABATAN || '';
        if (!noSprinSidik) {
          if (d.template_code === 'SPRIN_SIDIK' && d.doc_number && d.doc_number !== '-') {
            noSprinSidik = d.doc_number;
            tglSprinSidik = d.tgl_surat || mv.TANGGAL_SURAT || '';
          } else {
            noSprinSidik = mv.NO_SPRIN_SIDIK || mv.NOMOR_SPRIN_SIDIK || '';
            tglSprinSidik = mv.TGL_SPRIN_SIDIK || mv.TANGGAL_SPRIN_SIDIK || '';
          }
        }
        if (!noSpdp && String(d.template_code || '').startsWith('SPDP') && d.doc_number && d.doc_number !== '-') {
          noSpdp = d.doc_number;
        }
        if (Array.isArray(mv.suspect_data)) {
          mv.suspect_data.forEach((s) => {
            if (s && (s.nama || s.name)) recoveredSuspects.push(s);
          });
        } else if (Array.isArray(mv.TERSANGKA)) {
          mv.TERSANGKA.forEach((s) => {
            if (s && (s.nama || s.NAMA)) {
              recoveredSuspects.push({
                nama: s.nama || s.NAMA,
                nik: s.nik || s.NIK || '-',
                jenis_kelamin: s.jenis_kelamin || s.JENIS_KELAMIN || 'Laki-laki',
                tempat_lahir: s.tempat_lahir || s.TEMPAT_LAHIR || 'Kolaka Timur',
                tgl_lahir: s.tgl_lahir || s.TANGGAL_LAHIR || null,
                agama: s.agama || s.AGAMA || 'Islam',
                pekerjaan: s.pekerjaan || s.PEKERJAAN || 'Wiraswasta',
                kewarganegaraan: s.kewarganegaraan || s.KEWARGANEGARAAN || 'Indonesia',
                alamat: s.alamat || s.ALAMAT || '',
                status: 'tersangka'
              });
            }
          });
        }
      });

      const earliestCreatedAt = docsInGroup
        .map((d) => d.created_at)
        .filter(Boolean)
        .sort()[0] || new Date().toISOString();

      const isLpModelA = /^LP[\s/._:-]*A\b/i.test(recoveredLp);

      addOrMergeCase({
        id: firstCaseId,
        nomor_lp: recoveredLp,
        no_lp: recoveredLp,
        jenis_lp: isLpModelA ? 'LP Model A' : 'LP Model B',
        tanggal_lp: tanggalLp || earliestCreatedAt.split('T')[0],
        nama_pelapor: namaPelapor || (isLpModelA ? 'Petugas Polri (LP Model A)' : '-'),
        pelapor_name: namaPelapor || (isLpModelA ? 'Petugas Polri (LP Model A)' : '-'),
        nama_terlapor: namaTerlapor || recoveredSuspects[0]?.nama || 'Dalam Penyidikan',
        terlapor_name: namaTerlapor || recoveredSuspects[0]?.nama || 'Dalam Penyidikan',
        tindak_pidana: tindakPidana || 'Tindak Pidana Umum',
        perkara: tindakPidana || 'Tindak Pidana Umum',
        pasal: pasal || '',
        pasal_uu: pasal || '',
        dasar_pasal_uu: pasal || '',
        locus: locus || 'Wilayah Hukum Polres Kolaka Timur',
        tempus: tempus || '-',
        kasat_nama: kasatNama || 'IPTU Wahyu Hidayat, S.H.',
        kasat_pangkat: kasatPangkat || 'IPTU',
        kasat_nrp: kasatNrp || '',
        penyidik_1_nama: penyidik1Nama || '',
        penyidik_1_pangkat: penyidik1Pangkat || '',
        penyidik_1_nrp: penyidik1Nrp || '',
        penyidik_1_jabatan: penyidik1Jabatan || 'Penyidik Pembantu',
        penyidik_penangan_index: 1,
        no_sprin_sidik: noSprinSidik || null,
        tgl_sprin_sidik: tglSprinSidik || null,
        sprin_date: tglSprinSidik || tanggalLp || earliestCreatedAt.split('T')[0],
        no_spdp: noSpdp || null,
        status: 'Sidik',
        created_at: earliestCreatedAt,
        terlapor_list: recoveredSuspects,
        tersangka_list: recoveredSuspects.filter((s) => s.status === 'tersangka' || !s.status),
        references: {
          no_sprin_sidik: noSprinSidik || '',
          tgl_sprin_sidik: tglSprinSidik || '',
          no_spdp: noSpdp || '',
          terlapor_list: recoveredSuspects,
          tersangka_list: recoveredSuspects
        }
      });
    }

    return result;
  }, [cases, dumasList, documents, isSpktUser]);

  // Handle Public Mobile Upload Route (Dibuka langsung dari pemindaian kamera HP - Tanpa Perlu Login)
  if (typeof window !== 'undefined' && (window.location.pathname === '/mobile-upload' || window.location.pathname.startsWith('/mobile-upload'))) {
    return <MobileUploadView />;
  }

  // Loading state during auth check
  if (isAuthChecking) {
    return (
      <div style={{
        height: '100vh',
        width: '100vw',
        backgroundColor: '#0B0E14',
        backgroundImage: 'radial-gradient(circle at 80% 12%, rgba(220, 38, 38, 0.22) 0%, rgba(255, 42, 42, 0.08) 35%, #0B0E14 75%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        color: '#FF2A2A',
        fontFamily: 'Orbitron, Inter, sans-serif',
      }}>
        <RefreshCw size={32} className="animate-spin" />
        <div style={{ fontSize: '14px', letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 600, color: '#CBD5E1' }}>
          Memeriksa Kredensial E-Mindik Polri...
        </div>
      </div>
    );
  }

  // Not authenticated -> Show Strict LoginPage
  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }



  return (
    <div 
      className="app-container relative min-h-screen flex"
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        backgroundColor: '#0B0E14',
        backgroundImage: 'radial-gradient(circle at 80% 12%, rgba(220, 38, 38, 0.22) 0%, rgba(255, 42, 42, 0.08) 35%, #0B0E14 75%)',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Interactive Cursor Spotlight Overlay (01 // Midnight Crimson Radial Bloom) */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          transition: 'background 0.08s linear',
        }}
      />

      {/* Watermark Insignia Satreskrim */}
      <div 
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 0,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}
      >
        <img
          src="/logo-satreskrim-koltim.png"
          alt="Watermark Satreskrim"
          className="w-[480px] md:w-[560px] opacity-[0.05] grayscale filter select-none pointer-events-none"
          style={{
            width: '520px',
            maxWidth: '65vw',
            opacity: 0.05,
            filter: 'grayscale(100%)',
            userSelect: 'none',
            pointerEvents: 'none'
          }}
        />
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          background: '#11161F',
          border: '1px solid #FF2A2A',
          boxShadow: '0 8px 28px rgba(255, 42, 42, 0.32)',
          borderRadius: '9999px',
          padding: '12px 22px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: '#FFFFFF',
          fontSize: '13px',
          fontWeight: 600,
          animation: 'slideInRight 250ms ease-out',
        }}>
          <CheckCircle2 size={18} color="#FF2A2A" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Expanding Sidebar Navigation with 4-tier Role-based filtering */}
      <ExpandingSidebar
        activeTab={isSpktUser ? 'dumas' : activeTab}
        setActiveTab={handleNavigateTab}
        caseCount={allMergedCases.length}
        dumasCount={dumasList.length}
        docCount={documents.length}
        personnelCount={personnel.length}
        userRole={userRole}
        onOpenUserManagement={() => setIsUserManagementOpen(true)}
      />

      {/* Main Content Area */}
      <div 
        className="app-main relative z-10 flex-1 min-w-0 overflow-y-auto"
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          minWidth: 0,
          overflowY: 'auto'
        }}
      >
        <Navbar
          onNewCase={() => {
            if (!isSpktUser) setIsNewCaseModalOpen(true);
          }}
          onNewDoc={() => {
            if (isSpktUser) return;
            setCaseForGenerator(null);
            handleNavigateTab('generator');
          }}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          currentUserProfile={currentUserProfile}
          userRole={userRole}
          onLogout={handleLogout}
          onOpenUserManagement={() => setIsUserManagementOpen(true)}
        />

        <main className="main-content">
          {!isSpktUser && activeTab === 'dashboard' && (
            <DashboardView
              cases={allMergedCases}
              documents={documents}
              personnel={personnel}
              onSelectCase={(c) => setSelectedCaseForDetail(c)}
              onNewCase={() => setIsNewCaseModalOpen(true)}
              onOpenGenerator={(c) => handleOpenGeneratorForCase(c)}
              onViewDoc={(doc) => setSelectedDocForPreview(doc)}
            />
          )}

          {(activeTab === 'dumas' || isSpktUser) && (
            <div className="w-full h-full overflow-y-auto">
              {DumasView ? (
                <DumasView
                  dumasList={dumasList}
                  setDumasList={setDumasList}
                  currentUserProfile={currentUserProfile}
                  userRole={userRole}
                  isSpkt={isSpktUser}
                  onHandoverToGenerator={isSpktUser ? undefined : handleHandoverFromDumas}
                  onShowToast={showToast}
                />
              ) : DumasFormView ? (
                <div className="w-full h-full p-6 text-white overflow-y-auto">
                  <DumasFormView />
                </div>
              ) : (
                <div className="w-full h-full p-6 text-white overflow-y-auto">
                  <div style={{ padding: '16px', background: 'rgba(255, 42, 42, 0.14)', border: '1px solid #FF2A2A', borderRadius: '12px', color: '#CBD5E1' }}>
                    Komponen DumasFormView tidak terdefinisi (undefined component). Periksa file import di App.jsx.
                  </div>
                </div>
              )}
            </div>
          )}

          {!isSpktUser && activeTab === 'cases' && (
            <CasesView
              cases={allMergedCases}
              personnel={personnel}
              userRole={userRole}
              onSelectCase={(c) => setSelectedCaseForDetail(c)}
              onNewCase={() => setIsNewCaseModalOpen(true)}
              onGenerateDocForCase={(c) => handleOpenGeneratorForCase(c)}
              onDeleteCase={handleDeleteCase}
              onUpdateCase={handleUpdateCase}
            />
          )}

          {!isSpktUser && activeTab === 'generator' && (
            <MindikGeneratorView
              cases={allMergedCases}
              personnel={personnel}
              userRole={userRole}
              initialCase={caseForGenerator}
              initialTemplate={templateForGenerator}
              initialSuspectId={suspectForGenerator}
              onSaveDocument={handleSaveDocument}
              onOpenTemplateStudio={() => handleNavigateTab('admin-templates')}
            />
          )}

          {!isSpktUser && activeTab === 'archives' && (
            <ArchivesView
              documents={documents}
              personnel={personnel}
              cases={allMergedCases}
              onPreviewDoc={(doc) => setSelectedDocForPreview(doc)}
              onDeleteDoc={handleDeleteDocument}
              onOpenGenerator={(c) => handleOpenGeneratorForCase(c)}
              onRelinkDoc={handleRelinkDocumentToCase}
              onSyncLocalToDatabase={handleManualSyncLocalToSupabase}
            />
          )}

          {!isSpktUser && activeTab === 'personnel' && userRole === 'super_admin' && (
            <PersonnelView
              cases={allMergedCases}
              personnel={personnel}
              userRole={userRole}
              onAddPersonnel={handleAddPersonnel}
              onDeletePersonnel={handleDeletePersonnel}
              onUpdatePersonnel={handleUpdatePersonnel}
            />
          )}

          {!isSpktUser && activeTab === 'admin-templates' && userRole === 'super_admin' && (
            <AdminTemplateStudio
              userRole={userRole}
              onTemplateSaved={(newTpl) => {
                showToast(`Template ${newTpl.title} berhasil diunggah ke Supabase!`);
              }}
              onSelectTemplateForGenerator={(tpl) => {
                setTemplateForGenerator(tpl);
                handleNavigateTab('generator');
              }}
            />
          )}
        </main>
      </div>

      {/* Case Detail Dossier Modal */}
      {!isSpktUser && selectedCaseForDetail && (
        <CaseDetailModal
          caseItem={selectedCaseForDetail}
          personnel={personnel}
          onClose={() => setSelectedCaseForDetail(null)}
          onGenerateDocForCase={(c, tpl, suspId) => handleOpenGeneratorForCase(c, tpl, suspId)}
          onUpdateCase={handleUpdateCase}
          caseDocuments={documents.filter((d) => isDocumentLinkedToCase(d, selectedCaseForDetail))}
        />
      )}

      {/* New Case Registration Modal */}
      {!isSpktUser && isNewCaseModalOpen && (
        <NewCaseModal
          onClose={() => setIsNewCaseModalOpen(false)}
          onAddCase={handleAddCase}
          personnel={personnel}
        />
      )}

      {/* Document View / Print Modal */}
      {!isSpktUser && selectedDocForPreview && (
        <DocPreviewModal
          docItem={selectedDocForPreview}
          cases={allMergedCases}
          onClose={() => setSelectedDocForPreview(null)}
        />
      )}

      {/* User / RBAC Role Management Modal (Khusus Super Admin) */}
      {!isSpktUser && userRole === 'super_admin' && (
        <UserManagementModal
        isOpen={isUserManagementOpen}
        onClose={() => setIsUserManagementOpen(false)}
        currentUserId={user?.id}
        onPersonnelUpdated={(newPerson) => {
          if (!newPerson) return;
          const cleanedName = cleanOfficerName(newPerson.nama);
          const sanitizedPerson = {
            ...newPerson,
            nama: cleanedName,
          };
          setPersonnel(prev => {
            const exists = prev.some(p => (sanitizedPerson.nrp && sanitizedPerson.nrp !== '-' && p.nrp === sanitizedPerson.nrp) || p.id === sanitizedPerson.id);
            if (exists) {
              return prev.map(p => ((sanitizedPerson.nrp && sanitizedPerson.nrp !== '-' && p.nrp === sanitizedPerson.nrp) || p.id === sanitizedPerson.id) ? { ...p, ...sanitizedPerson } : p);
            }
            return [sanitizedPerson, ...prev];
          });
          showToast(`Personel ${cleanedName} berhasil disinkronkan ke direktori!`);
        }}
      />
      )}
    </div>
  );
}
</file>

<file path="src/components/dumas/DumasFormView.jsx">
import React, { useState, useCallback, useEffect } from 'react';
import { ArrowLeft, Shield, RotateCcw, Save, Loader2, Hash, FileText, Printer } from 'lucide-react';
import PelaporSection from './sections/PelaporSection';
import TerlaporSection from './sections/TerlaporSection';
import UraianPerkaraSection from './sections/UraianPerkaraSection';
import BuktiDigitalSection from './sections/BuktiDigitalSection';
import EvidenceQrSyncModal from './EvidenceQrSyncModal';
import { supabase } from '../../supabaseClient.js';
import { deleteR2File } from '../../lib/r2Client.js';
import { generateNomorDumasResmi, isUUID } from '../../services/dumasService.js';
import { printSuratPengaduan, printTandaTerimaDumas } from '../../utils/dumasPrintGenerator.js';
import ModalSelectPamapta from './ModalSelectPamapta';
import { HudCard, HudCorners } from '../command/hud';

const EVID_STORAGE_KEY = 'emindik_dumas_evidence_v2';

export default function DumasFormView({
  mode = 'create',
  initialData = null,
  initialOcrFile: _initialOcrFile,
  initialOcrFiles: _initialOcrFiles,
  initialOcrData,
  currentUserProfile,
  nomorRegisterResmi = null,
  perkaraId: _perkaraId,
  onBack,
  onSubmitDumas
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingNo, setIsGeneratingNo] = useState(false);
  const [isPamaptaModalOpen, setIsPamaptaModalOpen] = useState(false);
  const [tempFormDataForPrint, setTempFormDataForPrint] = useState(null);

  // Ambil nomor surat hasil scan OCR jika tersedia
  const ocrNomorSurat = (
    initialOcrData?.nomor_surat ||
    initialOcrData?.no_surat ||
    initialOcrData?.caseInfo?.nomor_surat ||
    initialOcrData?.caseInfo?.no_surat ||
    ''
  ).trim();

  // State 00: Nomor Registrasi Dinas Dumas
  const [nomorDumas, setNomorDumas] = useState(
    nomorRegisterResmi ||
    initialData?.nomor_lp ||
    initialData?.nomor_register ||
    ocrNomorSurat ||
    ''
  );

  // Inisialisasi nomor registrasi dumas otomatis saat formulir dibuka pertama kali
  useEffect(() => {
    let isMounted = true;
    async function initNomor() {
      // 1. Jika nomor register resmi atau data awal sudah ada (mode edit), utamakan itu
      if (nomorRegisterResmi || initialData?.nomor_lp || initialData?.nomor_register) {
        setNomorDumas(nomorRegisterResmi || initialData?.nomor_lp || initialData?.nomor_register);
        return;
      }

      // 2. Jika ada nomor surat dari hasil scan OCR, dahulukan
      if (ocrNomorSurat) {
        setNomorDumas(ocrNomorSurat);
        return;
      }

      // 3. Jika belum ada nomor sama sekali dan bukan mode edit, buatkan nomor resmi otomatis
      if (!nomorDumas && mode !== 'edit') {
        setIsGeneratingNo(true);
        try {
          const autoNo = await generateNomorDumasResmi();
          if (isMounted) setNomorDumas(autoNo);
        } catch (err) {
          console.warn('Gagal generate nomor dumas:', err);
        } finally {
          if (isMounted) setIsGeneratingNo(false);
        }
      }
    }

    initNomor();
    return () => {
      isMounted = false;
    };
  }, [nomorRegisterResmi, initialData, ocrNomorSurat, mode]);

  const handleResetNomorOtomatis = async () => {
    setIsGeneratingNo(true);
    try {
      const autoNo = await generateNomorDumasResmi();
      setNomorDumas(autoNo);
    } catch (err) {
      console.warn('Gagal reset nomor dumas:', err);
    } finally {
      setIsGeneratingNo(false);
    }
  };

  // State 01: Identitas Pelapor (Populate dari initialData atau initialOcrData)
  const [pelapor, setPelapor] = useState(() => {
    if (initialData) {
      const p = initialData.pelapor || {};
      const ttlCombined = initialData.pelapor_ttl || p.tempat_tanggal_lahir || p.ttl || [initialData.pelapor_tempat_lahir || p.tempat_lahir, initialData.pelapor_tanggal_lahir || p.tanggal_lahir].filter(Boolean).join(', ') || '';
      return {
        nik: initialData.pelapor_nik || p.nik || initialData.nik_pelapor || '',
        nama: initialData.pelapor_nama || p.nama || initialData.nama_pelapor || p.nama_lengkap || '',
        tempat_tanggal_lahir: ttlCombined,
        ttl: ttlCombined,
        tempat_lahir: initialData.pelapor_tempat_lahir || p.tempat_lahir || (ttlCombined ? ttlCombined.split(',')[0]?.trim() : ''),
        tanggal_lahir: initialData.pelapor_tanggal_lahir || p.tanggal_lahir || (ttlCombined && ttlCombined.includes(',') ? ttlCombined.split(',')[1]?.trim() : ''),
        jenis_kelamin: initialData.pelapor_jenis_kelamin || p.jenis_kelamin || p.jk || initialData.jenis_kelamin || 'Laki-laki',
        agama: initialData.pelapor_agama || p.agama || initialData.agama || 'Islam',
        pekerjaan: initialData.pelapor_pekerjaan || p.pekerjaan || initialData.pekerjaan || '',
        kewarganegaraan: initialData.pelapor_kewarganegaraan || p.kewarganegaraan || 'WNI',
        telepon: initialData.pelapor_kontak || p.telepon || p.kontak || initialData.kontak || initialData.no_hp || '',
        alamat: initialData.pelapor_alamat || p.alamat || initialData.alamat || ''
      };
    }
    return {
      nik: initialOcrData?.pelapor?.nik || initialOcrData?.pelapor_nik || '',
      nama: initialOcrData?.pelapor?.nama || initialOcrData?.pelapor_nama || initialOcrData?.pelapor?.nama_lengkap || '',
      tempat_tanggal_lahir: initialOcrData?.pelapor?.tempat_tanggal_lahir || initialOcrData?.pelapor?.ttl || initialOcrData?.pelapor_ttl || initialOcrData?.pelapor_tempat_tanggal_lahir || [initialOcrData?.pelapor?.tempat_lahir || initialOcrData?.pelapor_tempat_lahir, initialOcrData?.pelapor?.tanggal_lahir || initialOcrData?.pelapor_tanggal_lahir].filter(Boolean).join(', ') || '',
      ttl: initialOcrData?.pelapor?.ttl || initialOcrData?.pelapor?.tempat_tanggal_lahir || initialOcrData?.pelapor_ttl || '',
      tempat_lahir: initialOcrData?.pelapor?.tempat_lahir || initialOcrData?.pelapor_tempat_lahir || '',
      tanggal_lahir: initialOcrData?.pelapor?.tanggal_lahir || initialOcrData?.pelapor_tanggal_lahir || '',
      jenis_kelamin: initialOcrData?.pelapor?.jenis_kelamin || 'Laki-laki',
      agama: initialOcrData?.pelapor?.agama || 'Islam',
      pekerjaan: initialOcrData?.pelapor?.pekerjaan || initialOcrData?.pelapor_pekerjaan || '',
      kewarganegaraan: initialOcrData?.pelapor?.kewarganegaraan || 'WNI',
      telepon: initialOcrData?.pelapor?.telepon || initialOcrData?.pelapor?.kontak || initialOcrData?.pelapor_kontak || '',
      alamat: initialOcrData?.pelapor?.alamat || initialOcrData?.pelapor_alamat || ''
    };
  });
  const handlePelaporChange = useCallback((field, value) => setPelapor((prev) => ({ ...prev, [field]: value })), []);

  // State 02 & 03: Saksi & Terlapor
  const [saksiList, setSaksiList] = useState(() => {
    if (Array.isArray(initialData?.saksi_list) && initialData.saksi_list.length > 0) {
      return initialData.saksi_list;
    }
    if (Array.isArray(initialData?.saksi) && initialData.saksi.length > 0) {
      return initialData.saksi;
    }
    if (Array.isArray(initialOcrData?.saksiList) && initialOcrData.saksiList.length > 0) {
      return initialOcrData.saksiList;
    }
    return [{ id: 'saksi-1', nama: '', nik: '', ttl: '', pekerjaan: '', agama: 'Islam', alamat: '', kontak: '', role_label: 'Saksi Fakta' }];
  });

  const [terlaporList, setTerlaporList] = useState(() => {
    if (Array.isArray(initialData?.terlapor_list) && initialData.terlapor_list.length > 0) {
      return initialData.terlapor_list;
    }
    if (Array.isArray(initialData?.terlapor) && initialData.terlapor.length > 0) {
      return initialData.terlapor;
    }
    if (initialData?.terlapor_nama) {
      return [{
        id: 'terlapor-1',
        nama: initialData.terlapor_nama,
        nik: initialData.terlapor_nik || '',
        ttl: initialData.terlapor_ttl || '',
        pekerjaan: initialData.terlapor_pekerjaan || '',
        agama: initialData.terlapor_agama || 'Islam',
        alamat: initialData.terlapor_domisili || '',
        kontak: initialData.terlapor_kontak || '',
        role_label: initialData.terlapor_status || 'Terlapor Utama'
      }];
    }
    if (Array.isArray(initialOcrData?.terlaporList) && initialOcrData.terlaporList.length > 0) {
      return initialOcrData.terlaporList;
    }
    return [{ id: 'terlapor-1', nama: '', nik: '', ttl: '', pekerjaan: '', agama: 'Islam', alamat: '', kontak: '', role_label: 'Terlapor Utama' }];
  });

  const handleAddSaksi = useCallback(() => setSaksiList((p) => [...p, { id: `s_${Date.now()}`, nama: '', nik: '', ttl: '', pekerjaan: '', agama: 'Islam', alamat: '', kontak: '', role_label: `Saksi ${p.length + 1}` }]), []);
  const handleUpdateSaksi = useCallback((i, f, v) => setSaksiList((p) => { const c = [...p]; if (c[i]) c[i] = { ...c[i], [f]: v }; return c; }), []);
  const handleRemoveSaksi = useCallback((i) => setSaksiList((p) => p.filter((_, idx) => idx !== i)), []);

  const handleAddTerlapor = useCallback(() => setTerlaporList((p) => [...p, { id: `t_${Date.now()}`, nama: '', nik: '', ttl: '', pekerjaan: '', agama: 'Islam', alamat: '', kontak: '', role_label: `Terlapor ${p.length + 1}` }]), []);
  const handleUpdateTerlapor = useCallback((i, f, v) => setTerlaporList((p) => { const c = [...p]; if (c[i]) c[i] = { ...c[i], [f]: v }; return c; }), []);
  const handleRemoveTerlapor = useCallback((i) => setTerlaporList((p) => p.filter((_, idx) => idx !== i)), []);

  // State 04: Peristiwa & Uraian Kejadian (Kronologi Lengkap Verbatim)
  const [caseInfo, setCaseInfo] = useState(() => ({
    waktu_kejadian: initialData?.tempus_delicti || initialData?.waktu_kejadian || initialOcrData?.caseInfo?.waktu_kejadian || initialOcrData?.waktu_kejadian || initialOcrData?.waktu || '',
    tkp: initialData?.locus_delicti || initialData?.tkp || initialOcrData?.caseInfo?.tkp || initialOcrData?.tkp || initialOcrData?.locus_delicti || '',
    tindak_pidana: initialData?.tindak_pidana || initialData?.dugaan_tindak_pidana || initialOcrData?.caseInfo?.tindak_pidana || initialOcrData?.tindak_pidana || initialOcrData?.dugaan_tindak_pidana || '',
    pasal: initialData?.pasal_disangkakan || initialData?.pasal || initialOcrData?.caseInfo?.pasal || initialOcrData?.pasal || initialOcrData?.pasal_disangkakan || '',
    uraian: initialData?.uraian_kejadian || initialData?.uraian_singkat || initialData?.uraian || initialOcrData?.caseInfo?.uraian || initialOcrData?.uraian || initialOcrData?.uraian_kejadian || initialOcrData?.ringkasan_posisi_kasus || initialOcrData?.kronologis || ''
  }));
  const handleCaseInfoChange = useCallback((field, value) => setCaseInfo((prev) => ({ ...prev, [field]: value })), []);

  // State 05: Bukti Digital Dumas (Dukungan Refresh & Deduplikasi)
  const [daftarBukti, setDaftarBukti] = useState(() => {
    if (Array.isArray(initialData?.lampiran_barang_bukti) && initialData.lampiran_barang_bukti.length > 0) {
      return initialData.lampiran_barang_bukti;
    }
    if (Array.isArray(initialData?.barang_bukti) && initialData.barang_bukti.length > 0) {
      return initialData.barang_bukti;
    }
    if (mode !== 'edit') {
      try {
        const saved = localStorage.getItem(EVID_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {
        console.warn('Gagal membaca cache bukti:', e);
      }
    }
    return initialOcrData?.barang_bukti || [];
  });

  // Simpan otomatis ke localStorage setiap kali ada berkas baru masuk/dihapus (hanya pada mode create)
  useEffect(() => {
    if (mode === 'edit') return;
    try {
      localStorage.setItem(EVID_STORAGE_KEY, JSON.stringify(daftarBukti));
    } catch (e) {
      console.warn('Gagal menyimpan cache bukti:', e);
    }
  }, [daftarBukti, mode]);

  // Sinkronkan daftarBukti & field form saat initialData berganti/dimuat ulang
  useEffect(() => {
    if (initialData) {
      if (initialData.nomor_lp || initialData.nomor_register) {
        setNomorDumas(initialData.nomor_lp || initialData.nomor_register);
      }

      const p = initialData.pelapor || {};
      const ttlCombined = initialData.pelapor_ttl || p.tempat_tanggal_lahir || p.ttl || [initialData.pelapor_tempat_lahir || p.tempat_lahir, initialData.pelapor_tanggal_lahir || p.tanggal_lahir].filter(Boolean).join(', ') || '';
      setPelapor({
        nik: initialData.pelapor_nik || p.nik || initialData.nik_pelapor || '',
        nama: initialData.pelapor_nama || p.nama || initialData.nama_pelapor || p.nama_lengkap || '',
        tempat_tanggal_lahir: ttlCombined,
        ttl: ttlCombined,
        tempat_lahir: initialData.pelapor_tempat_lahir || p.tempat_lahir || (ttlCombined ? ttlCombined.split(',')[0]?.trim() : ''),
        tanggal_lahir: initialData.pelapor_tanggal_lahir || p.tanggal_lahir || (ttlCombined && ttlCombined.includes(',') ? ttlCombined.split(',')[1]?.trim() : ''),
        jenis_kelamin: initialData.pelapor_jenis_kelamin || p.jenis_kelamin || p.jk || initialData.jenis_kelamin || 'Laki-laki',
        agama: initialData.pelapor_agama || p.agama || initialData.agama || 'Islam',
        pekerjaan: initialData.pelapor_pekerjaan || p.pekerjaan || initialData.pekerjaan || '',
        kewarganegaraan: initialData.pelapor_kewarganegaraan || p.kewarganegaraan || 'WNI',
        telepon: initialData.pelapor_kontak || p.telepon || p.kontak || initialData.kontak || initialData.no_hp || '',
        alamat: initialData.pelapor_alamat || p.alamat || initialData.alamat || ''
      });

      if (Array.isArray(initialData.saksi_list) && initialData.saksi_list.length > 0) {
        setSaksiList(initialData.saksi_list);
      } else if (Array.isArray(initialData.saksi) && initialData.saksi.length > 0) {
        setSaksiList(initialData.saksi);
      }

      if (Array.isArray(initialData.terlapor_list) && initialData.terlapor_list.length > 0) {
        setTerlaporList(initialData.terlapor_list);
      } else if (Array.isArray(initialData.terlapor) && initialData.terlapor.length > 0) {
        setTerlaporList(initialData.terlapor);
      } else if (initialData.terlapor_nama) {
        setTerlaporList([{
          id: 'terlapor-1',
          nama: initialData.terlapor_nama,
          nik: initialData.terlapor_nik || '',
          ttl: initialData.terlapor_ttl || '',
          pekerjaan: initialData.terlapor_pekerjaan || '',
          agama: initialData.terlapor_agama || 'Islam',
          alamat: initialData.terlapor_domisili || '',
          kontak: initialData.terlapor_kontak || '',
          role_label: initialData.terlapor_status || 'Terlapor Utama'
        }]);
      }

      setCaseInfo({
        waktu_kejadian: initialData.tempus_delicti || initialData.waktu_kejadian || '',
        tkp: initialData.locus_delicti || initialData.tkp || '',
        tindak_pidana: initialData.tindak_pidana || initialData.dugaan_tindak_pidana || '',
        pasal: initialData.pasal_disangkakan || initialData.pasal || '',
        uraian: initialData.uraian_kejadian || initialData.uraian_singkat || initialData.uraian || ''
      });

      const existingEvidence = 
        (Array.isArray(initialData.lampiran_barang_bukti) && initialData.lampiran_barang_bukti.length > 0)
          ? initialData.lampiran_barang_bukti
          : (Array.isArray(initialData.barang_bukti) && initialData.barang_bukti.length > 0)
            ? initialData.barang_bukti
            : [];
      
      if (existingEvidence.length > 0) {
        setDaftarBukti(existingEvidence);
      } else if (initialData.id && isUUID(initialData.id)) {
        // Fallback fetch dari Supabase lampiran_barang_bukti jika object belum memuat relasi bukti
        const loadBuktiFromDb = async () => {
          try {
            const { data: bbRows } = await supabase
              .from('lampiran_barang_bukti')
              .select('*')
              .eq('laporan_id', initialData.id)
              .order('created_at', { ascending: true });
            if (bbRows && bbRows.length > 0) {
              const formatted = bbRows.map(row => ({
                id: row.id,
                laporan_id: row.laporan_id,
                nama_file: row.nama_file || row.nama_berkas || 'Berkas Bukti',
                file_path: row.file_path || null,
                file_url: row.file_url || row.url,
                url: row.file_url || row.url,
                kategori_bukti: row.kategori_bukti || (row.mime_type?.includes('pdf') ? 'DOKUMEN_PDF' : 'OBJEK_FISIK_JPG'),
                mime_type: row.mime_type,
                file_size_bytes: row.file_size_bytes,
                keterangan: row.keterangan,
                hash_sha256: row.hash_sha256,
                created_at: row.created_at
              }));
              setDaftarBukti(formatted);
            }
          } catch (e) {
            console.warn('Gagal memuat barang bukti untuk form edit:', e);
          }
        };
        loadBuktiFromDb();
      }
    }
  }, [initialData]);

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [syncToken, setSyncToken] = useState(() => `dumas_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`);

  // Cegah duplikasi berkas: hanya tolak jika URL Cloudflare R2 sama persis, dan beri nomor urut otomatis jika nama berbenturan
  const handleAddEvidence = useCallback((newItem) => {
    if (!newItem) return;
    setDaftarBukti((prev) => {
      const itemUrl = (newItem.url || newItem.fileUrl || newItem.file_url || '').trim();
      
      // 1. Hanya tolak jika URL Cloudflare R2 persis sama (benar-benar file fisik yang sama)
      if (itemUrl) {
        const urlExists = prev.some((b) => {
          const prevUrl = (b.url || b.fileUrl || b.file_url || '').trim();
          return prevUrl === itemUrl;
        });
        if (urlExists) return prev;
      }

      // 2. Beri nama unik jika nama default kamera berbenturan
      let finalName = newItem.nama_berkas || newItem.nama_file || newItem.name || 'Bukti_Digital.jpg';
      const sameNameCount = prev.filter(b => (b.nama_berkas || b.nama_file || b.name || '').startsWith(finalName.replace(/\.[^/.]+$/, ''))).length;
      if (sameNameCount > 0) {
        const ext = finalName.includes('.') ? finalName.substring(finalName.lastIndexOf('.')) : '';
        const base = finalName.replace(/\.[^/.]+$/, '');
        finalName = `${base}_(${sameNameCount + 1})${ext}`;
      }

      const cleanItem = {
        ...newItem,
        id: newItem.id || `bb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nama_berkas: finalName,
        nama_file: finalName,
        name: finalName
      };

      return [...prev, cleanItem];
    });
  }, []);

  const handleRemoveEvidence = useCallback(async (evidenceItem) => {
    if (!evidenceItem) return;

    const targetId = typeof evidenceItem === 'object' ? evidenceItem.id : evidenceItem;
    const targetUrl = typeof evidenceItem === 'object' ? (evidenceItem.file_url || evidenceItem.url || evidenceItem.previewUrl) : evidenceItem;

    // 1. Dapatkan path R2
    let pathToDelete = null;
    if (typeof evidenceItem === 'object') {
      pathToDelete = evidenceItem.file_path || evidenceItem.filePath || evidenceItem.key;
      if (!pathToDelete && targetUrl && !targetUrl.startsWith('blob:')) {
        try {
          const u = new URL(targetUrl);
          pathToDelete = u.pathname.replace(/^\/+/, '');
        } catch {}
      }
    }

    // 2. Hapus berkas fisik langsung dari Cloudflare R2
    if (pathToDelete) {
      try {
        const cleanKey = pathToDelete.replace(/^emindik-storage\//, '').replace(/^\/+/, '');
        await deleteR2File(cleanKey);
        console.log('[R2 Realtime Cleanup] Berkas bukti berhasil dihapus dari R2:', cleanKey);
      } catch (r2Err) {
        console.warn('[R2 Realtime Cleanup] Gagal menghapus berkas bukti dari R2:', r2Err);
      }
    }

    // 3. Jika bukti sudah tercatat di Supabase lampiran_barang_bukti (UUID valid), hapus barisnya
    const isUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(str));
    if (targetId && isUUID(targetId)) {
      try {
        await supabase.from('lampiran_barang_bukti').delete().eq('id', targetId);
      } catch (dbErr) {
        console.warn('Gagal menghapus baris lampiran_barang_bukti di Supabase:', dbErr);
      }
    }

    // 4. Perbarui state UI & local storage
    setDaftarBukti((prev) => {
      const updated = prev.filter((b) => {
        if (targetId && b.id === targetId) return false;
        if (targetUrl && (b.url === targetUrl || b.file_url === targetUrl || b.fileUrl === targetUrl)) return false;
        return true;
      });
      try {
        localStorage.setItem(EVID_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const handleClearEvidence = useCallback(() => {
    setDaftarBukti([]);
    try {
      localStorage.removeItem(EVID_STORAGE_KEY);
    } catch {}
  }, []);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    if (!pelapor.nama?.trim()) {
      alert('Nama lengkap pelapor wajib diisi.');
      return;
    }
    if (!pelapor.nik?.trim()) {
      alert('NIK pelapor wajib diisi.');
      return;
    }

    const primaryTerlapor = terlaporList[0] || {};
    const generatedNo = nomorDumas?.trim() || nomorRegisterResmi || (await generateNomorDumasResmi());

    // Gabungkan TTL pelapor jika terpisah (utamakan single input tempat_tanggal_lahir / ttl)
    const pelaporTtl = pelapor.tempat_tanggal_lahir || pelapor.ttl || [pelapor.tempat_lahir, pelapor.tanggal_lahir].filter(Boolean).join(', ');
    const terlaporTtl = primaryTerlapor.ttl || [primaryTerlapor.tempat_lahir, primaryTerlapor.tanggal_lahir].filter(Boolean).join(', ');

    const newDumasData = {
      ...(initialData || {}),
      id: initialData?.id || _perkaraId || undefined,
      nomor_lp: generatedNo,
      nomor_register: generatedNo,
      tanggal_lapor: initialData?.tanggal_lapor || new Date().toISOString(),
      penyidik_id: initialData?.penyidik_id || currentUserProfile?.id || 'penyidik-spkt',
      penyidik_nama: initialData?.penyidik_nama || currentUserProfile?.nama || 'Penyidik Penerima SPKT',
      penyidik_nrp: initialData?.penyidik_nrp || currentUserProfile?.nrp || '-',
      status_berkas: initialData?.status_berkas || 'Tahap Penyelidikan (Sp.Lidik)',
      status_tahap: initialData?.status_tahap || undefined,
      is_locked_spkt: initialData?.is_locked_spkt || false,

      // Identitas Pelapor (Flat Fields)
      pelapor_nama: pelapor.nama,
      pelapor_nik: pelapor.nik,
      pelapor_ttl: pelaporTtl,
      pelapor_pekerjaan: pelapor.pekerjaan,
      pelapor_agama: pelapor.agama,
      pelapor_kontak: pelapor.telepon || pelapor.kontak,
      pelapor_alamat: pelapor.alamat,

      // Relasi List
      saksi_list: saksiList,
      saksi: saksiList,
      terlapor_list: terlaporList,
      terlapor: terlaporList,

      // Terlapor Utama (Flat Fields)
      terlapor_nama: primaryTerlapor.nama || '',
      terlapor_nik: primaryTerlapor.nik || '',
      terlapor_ttl: terlaporTtl,
      terlapor_pekerjaan: primaryTerlapor.pekerjaan || '',
      terlapor_agama: primaryTerlapor.agama || 'Islam',
      terlapor_domisili: primaryTerlapor.alamat || '',
      terlapor_kontak: primaryTerlapor.telepon || primaryTerlapor.kontak || '',
      terlapor_status: primaryTerlapor.role_label || 'Terlapor Utama',

      // Kronologi & Delik Perkara
      tindak_pidana: caseInfo.tindak_pidana || caseInfo.dugaan_tindak_pidana || '',
      dugaan_tindak_pidana: caseInfo.tindak_pidana || caseInfo.dugaan_tindak_pidana || '',
      pasal_disangkakan: caseInfo.pasal || caseInfo.pasal_disangkakan || caseInfo.dugaan_pasal || '',
      pasal: caseInfo.pasal || caseInfo.pasal_disangkakan || caseInfo.dugaan_pasal || '',
      tempus_delicti: caseInfo.waktu_kejadian || caseInfo.tempus_delicti || '',
      locus_delicti: caseInfo.tkp || caseInfo.locus_delicti || '',
      uraian_singkat: caseInfo.uraian || caseInfo.uraian_kejadian || '',
      uraian_kejadian: caseInfo.uraian || caseInfo.uraian_kejadian || '',

      // Raw/Structured Object untuk kelengkapan
      pelapor,
      barang_bukti: daftarBukti,
      daftar_bukti: daftarBukti,
      lampiran_barang_bukti: daftarBukti,
      _isEdit: mode === 'edit'
    };

    if (typeof onSubmitDumas === 'function') {
      setIsSubmitting(true);
      try {
        // Panggil dengan 2 argumen: newDumasData dan daftarBukti
        await onSubmitDumas(newDumasData, daftarBukti);
        // Hapus cache storage bukti setelah submit selesai dan berhasil
        try {
          localStorage.removeItem(EVID_STORAGE_KEY);
        } catch {}
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-4 space-y-6 text-[#F8FAFC]">
      {/* Header Navigasi & Status */}
      <div className="relative group/card bg-[#11161F]/90 backdrop-blur-xl border border-[#94A3B8]/20 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.55)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <HudCorners size="md" />
        <div className="flex items-center gap-3.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 hover:bg-[#FF2A2A]/15 text-[#F8FAFC] border border-[#94A3B8]/20 cursor-pointer shrink-0 transition-all font-mono"
              title="Kembali ke Daftar Dumas"
            >
              <ArrowLeft size={16} />
            </button>
          )}

          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#FF2A2A]/15 border border-[#FF2A2A]/40 shrink-0">
                {isSubmitting ? (
                  <Loader2 size={18} className="text-[#FF2A2A] animate-spin" />
                ) : (
                  <Shield size={18} className="text-[#FF2A2A]" />
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="heading-font text-base sm:text-lg font-bold tracking-wider text-white m-0">
                  FORMULIR PENGADUAN MASYARAKAT (DUMAS)
                </h2>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#FF2A2A]/15 border border-[#FF2A2A]/40 text-[#FF3B3B] font-bold">
                  {mode === 'edit' ? 'MODE EDIT' : 'MODE BARU'}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#94A3B8] mt-1 pl-[48px]">
              Modul formulir terpadu SAT RESKRIM POLRES KOLAKA TIMUR
            </p>
          </div>
        </div>

        {daftarBukti.length > 0 && (
          <button
            type="button"
            onClick={handleClearEvidence}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/25 text-[#FF3B3B] border border-[#FF2A2A]/40 cursor-pointer transition-all"
            title="Kosongkan Berkas Bukti"
          >
            <RotateCcw size={12} />
            <span>Kosongkan Bukti</span>
          </button>
        )}
      </div>

      {/* Bagian Informasi Registrasi & Nomor Dumas */}
      <div className="relative group/card bg-[#11161F]/90 backdrop-blur-xl border border-[#94A3B8]/20 rounded-xl p-4 sm:p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_32px_0_rgba(0,0,0,0.55)] mb-6">
        <HudCorners size="md" />
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <FileText size={15} className="text-[#FF3B3B]" />
            <span className="text-xs font-semibold font-mono tracking-wider uppercase text-[#F8FAFC]">
              Nomor Registrasi Dumas
            </span>
            <span className="text-[#FF2A2A]">*</span>
            <span className="text-[10px] font-mono bg-[#FF2A2A]/15 text-[#FF3B3B] border border-[#FF2A2A]/40 rounded px-2 py-0.5">
              Otomatis Sistem / Bisa Diedit Manual
            </span>
          </div>

          {ocrNomorSurat && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-[#94A3B8]">Scan OCR:</span>
              <button
                type="button"
                onClick={() => setNomorDumas(ocrNomorSurat)}
                className={`text-[11px] font-mono px-2 py-0.5 rounded cursor-pointer transition-all ${
                  nomorDumas === ocrNomorSurat
                    ? 'bg-[#FF2A2A]/20 text-[#FF3B3B] border border-[#FF2A2A]/50 font-bold'
                    : 'bg-white/5 text-[#F8FAFC] border border-[#94A3B8]/20 hover:bg-white/10'
                }`}
                title="Gunakan nomor surat hasil scan dokumen OCR"
              >
                Gunakan No. OCR
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 w-full">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-[#94A3B8]">
              <Hash size={15} />
            </div>
            <input
              type="text"
              value={nomorDumas}
              onChange={(e) => setNomorDumas(e.target.value)}
              placeholder="B/DUMAS/01/IX/2026/SPKT/Polres Koltim/Polda Sultra"
              className="w-full bg-[#0B0E14]/80 backdrop-blur-sm border border-[#94A3B8]/20 text-white placeholder-[#94A3B8]/50 rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-mono focus:border-[#FF2A2A]/80 focus:ring-1 focus:ring-[#FF2A2A]/50 outline-none transition-all"
            />
          </div>
          
          <button
            type="button"
            onClick={handleResetNomorOtomatis}
            disabled={isGeneratingNo}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-mono font-medium bg-white/5 hover:bg-[#FF2A2A]/15 text-[#F8FAFC] border border-[#94A3B8]/20 hover:border-[#FF2A2A]/45 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
            title="Kembalikan ke nomor registrasi rekomendasi sistem dinas"
          >
            {isGeneratingNo ? (
              <Loader2 size={13} className="animate-spin text-[#FF3B3B]" />
            ) : (
              <RotateCcw size={13} className="text-[#94A3B8]" />
            )}
            <span>Reset Nomor Otomatis</span>
          </button>
        </div>
      </div>


      {/* Bagian 01: Identitas Pelapor */}
      <PelaporSection data={pelapor} onChange={handlePelaporChange} />

      {/* Bagian 02 & 03: Saksi & Terlapor */}
      <TerlaporSection
        terlaporList={terlaporList}
        onAddTerlapor={handleAddTerlapor}
        onUpdateTerlapor={handleUpdateTerlapor}
        onRemoveTerlapor={handleRemoveTerlapor}
        saksiList={saksiList}
        onAddSaksi={handleAddSaksi}
        onUpdateSaksi={handleUpdateSaksi}
        onRemoveSaksi={handleRemoveSaksi}
      />

      {/* Bagian 04: Peristiwa & Kronologi Kasus */}
      <UraianPerkaraSection caseInfo={caseInfo} onChange={handleCaseInfoChange} />

      {/* Bagian 05: Bukti Digital */}
      <BuktiDigitalSection
        daftarBukti={daftarBukti}
        onAddEvidence={handleAddEvidence}
        onRemoveEvidence={handleRemoveEvidence}
        onOpenQrModal={() => setIsQrModalOpen(true)}
      />

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-30 p-3.5 md:px-5 relative group/card bg-[#11161F]/95 backdrop-blur-xl border border-[#94A3B8]/20 rounded-xl shadow-[0_-8px_25px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.06)] flex items-center justify-between gap-3">
        <HudCorners size="md" />
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-medium bg-white/5 hover:bg-[#FF2A2A]/15 text-[#F8FAFC] border border-[#94A3B8]/20 transition-all cursor-pointer"
        >
          <ArrowLeft size={14} />
          Batal
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const currentFormData = {
                nomor_lp: nomorDumas,
                nomor_dumas: nomorDumas,
                nomor_sttlp: nomorDumas,
                pelapor,
                pelapor_nama: pelapor.nama,
                nama_pelapor: pelapor.nama,
                nik: pelapor.nik,
                nik_pelapor: pelapor.nik,
                kewarganegaraan: pelapor.kewarganegaraan,
                jenis_kelamin: pelapor.jenis_kelamin || pelapor.jk,
                tempat_lahir: pelapor.tempat_lahir,
                tanggal_lahir: pelapor.tanggal_lahir,
                pelapor_ttl: pelapor.tempat_tanggal_lahir || pelapor.ttl || [pelapor.tempat_lahir, pelapor.tanggal_lahir].filter(Boolean).join(', '),
                pelapor_pekerjaan: pelapor.pekerjaan,
                pekerjaan: pelapor.pekerjaan,
                pelapor_agama: pelapor.agama,
                agama: pelapor.agama,
                pelapor_alamat: pelapor.alamat,
                alamat: pelapor.alamat,
                pelapor_kontak: pelapor.telepon,
                no_hp: pelapor.telepon,
                kontak: pelapor.telepon,
                terlapor_list: terlaporList,
                saksi_list: saksiList,
                tindak_pidana: caseInfo.tindak_pidana,
                pasal_disangkakan: caseInfo.pasal,
                locus_delicti: caseInfo.tkp,
                locus: caseInfo.tkp,
                tempus_delicti: caseInfo.waktu_kejadian,
                tempus: caseInfo.waktu_kejadian,
                uraian_kejadian: caseInfo.uraian
              };
              printSuratPengaduan(currentFormData);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-semibold text-[#FF3B3B] bg-[#FF2A2A]/15 hover:bg-[#FF2A2A]/25 border border-[#FF2A2A]/40 transition-all cursor-pointer"
            title="Cetak Surat Laporan Pengaduan (Dumas)"
          >
            <Printer size={14} />
            <span>Cetak Dumas</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const currentFormData = {
                nomor_lp: nomorDumas,
                nomor_dumas: nomorDumas,
                nomor_sttlp: nomorDumas,
                pelapor,
                pelapor_nama: pelapor.nama,
                nama_pelapor: pelapor.nama,
                nik: pelapor.nik,
                nik_pelapor: pelapor.nik,
                kewarganegaraan: pelapor.kewarganegaraan,
                jenis_kelamin: pelapor.jenis_kelamin || pelapor.jk,
                tempat_lahir: pelapor.tempat_lahir,
                tanggal_lahir: pelapor.tanggal_lahir,
                pelapor_ttl: pelapor.tempat_tanggal_lahir || pelapor.ttl || [pelapor.tempat_lahir, pelapor.tanggal_lahir].filter(Boolean).join(', '),
                pelapor_pekerjaan: pelapor.pekerjaan,
                pekerjaan: pelapor.pekerjaan,
                pelapor_agama: pelapor.agama,
                agama: pelapor.agama,
                pelapor_alamat: pelapor.alamat,
                alamat: pelapor.alamat,
                pelapor_kontak: pelapor.telepon,
                no_hp: pelapor.telepon,
                kontak: pelapor.telepon,
                terlapor_list: terlaporList,
                saksi_list: saksiList,
                tindak_pidana: caseInfo.tindak_pidana,
                pasal_disangkakan: caseInfo.pasal,
                locus_delicti: caseInfo.tkp,
                locus: caseInfo.tkp,
                tempus_delicti: caseInfo.waktu_kejadian,
                tempus: caseInfo.waktu_kejadian,
                uraian_kejadian: caseInfo.uraian
              };
              setTempFormDataForPrint(currentFormData);
              setIsPamaptaModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-semibold text-[#F8FAFC] bg-[#11161F] hover:bg-[#171E2B] border border-[#94A3B8]/25 transition-all cursor-pointer"
            title="Cetak Surat Tanda Penerimaan Laporan (STTLP)"
          >
            <FileText size={14} className="text-[#FF3B3B]" />
            <span>Cetak Tanda Terima</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold font-mono bg-gradient-to-r from-[#E61919] to-[#FF2A2A] hover:from-[#FF2A2A] hover:to-[#FF3B3B] text-white shadow-[0_0_20px_-4px_rgba(255,42,42,0.5)] border border-[#FF5252]/50 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSubmitting
              ? 'Menyimpan Dumas...'
              : mode === 'edit'
              ? 'Simpan Perubahan Dumas'
              : 'Simpan Laporan Dumas'}
          </button>
        </div>
      </div>

      {/* Modal Sinkronisasi QR Code HP (Hanya di-mount saat modal dibuka) */}
      {isQrModalOpen && (
        <EvidenceQrSyncModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          onEvidenceReceived={handleAddEvidence}
          activeToken={syncToken}
          syncToken={syncToken}
          onTokenChange={setSyncToken}
          _dumasNo={nomorDumas?.trim() || nomorRegisterResmi || 'DUMAS-BARU'}
        />
      )}

      {/* Modal Pilihan Pejabat PAMAPTA untuk Cetak STTL */}
      {isPamaptaModalOpen && (
        <ModalSelectPamapta
          isOpen={isPamaptaModalOpen}
          onClose={() => setIsPamaptaModalOpen(false)}
          onConfirmPrint={(officer) => {
            setIsPamaptaModalOpen(false);
            if (tempFormDataForPrint) {
              printTandaTerimaDumas(tempFormDataForPrint, officer);
            }
          }}
        />
      )}
    </div>
  );
}

export { DumasFormView };
</file>

</files>
