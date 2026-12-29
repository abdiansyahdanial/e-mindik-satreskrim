import { toCanonicalMindikCode, normalizeCanonicalTemplateCode } from './mindikChainRegistry.js';

/**
 * Master Data Preset Dokumen Mindik Satreskrim
 * Berisi konfigurasi default fields, tipe data, status wajib, dan placeholder resmi.
 */

export const MINDIK_PRESETS = {
  SPRIN_LIDIK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Lidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGAS_LIDIK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Lidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPRIN_SIDIK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sidik/..../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPRIN_SIDIK_MORE_5: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sidik/..../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGAS_SIDIK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Sidik/..../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGAS_SIDIK_MORE_5: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Sidik/..../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPRIN_SIDIK_TAMBAHAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sidik.Tambahan/.... .a/I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGAS_SIDIK_TAMBAHAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Sidik.Tambahan/.... .a/I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPRIN_SIDIK_LANJUTAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sidik.Lanjutan/.... .a/I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGAS_SIDIK_LANJUTAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Sidik.Lanjutan/.... .a/I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPGL_SAKSI_1: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "S.Pgl/Saksi.1/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_PANGGILAN", label: "Tempat Menghadap", type: "text", default: "Ruang Unit Idik Satreskrim", required: true }
  ],
  SPGL_TSK_1: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "S.Pgl/Tsk.1/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_PANGGILAN", label: "Tempat Menghadap", type: "text", default: "Ruang Unit Idik Satreskrim", required: true }
  ],
  SPGL_SAKSI_2: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "S.Pgl/Saksi.2/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_PANGGILAN", label: "Tempat Menghadap", type: "text", default: "Ruang Unit Idik Satreskrim", required: true }
  ],
  SPGL_TSK_2: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "S.Pgl/Tsk.2/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_PANGGILAN", label: "Tempat Menghadap", type: "text", default: "Ruang Unit Idik Satreskrim", required: true }
  ],
  HAK_KORBAN: [
    { tag: "HARI_BA", label: "Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA", label: "Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA", label: "Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA", label: "Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA", label: "Jam Berita Acara", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_1_BA", label: "Saksi 1 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_1_BA", label: "Saksi 1 - Alamat", type: "text", default: "…......", required: true },
    { tag: "KERJA_SAKSI_1_BA", label: "Saksi 1 - Pekerjaan", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_2_BA", label: "Saksi 2 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_2_BA", label: "Saksi 2 - Alamat", type: "text", default: "Aspolres Kolaka Timur", required: true },
    { tag: "KERJA_SAKSI_2_BA", label: "Saksi 2 - Pekerjaan", type: "text", default: "Polri", required: true }
  ],
  HAK_PEREMPUAN: [
    { tag: "HARI_BA", label: "Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA", label: "Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA", label: "Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA", label: "Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA", label: "Jam Berita Acara", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_1_BA", label: "Saksi 1 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_1_BA", label: "Saksi 1 - Alamat", type: "text", default: "…......", required: true },
    { tag: "KERJA_SAKSI_1_BA", label: "Saksi 1 - Pekerjaan", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_2_BA", label: "Saksi 2 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_2_BA", label: "Saksi 2 - Alamat", type: "text", default: "Aspolres Kolaka Timur", required: true },
    { tag: "KERJA_SAKSI_2_BA", label: "Saksi 2 - Pekerjaan", type: "text", default: "Polri", required: true }
  ],
  HAK_SAKSI: [
    { tag: "HARI_BA", label: "Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA", label: "Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA", label: "Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA", label: "Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA", label: "Jam Berita Acara", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_1_BA", label: "Saksi 1 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_1_BA", label: "Saksi 1 - Alamat", type: "text", default: "…......", required: true },
    { tag: "KERJA_SAKSI_1_BA", label: "Saksi 1 - Pekerjaan", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_2_BA", label: "Saksi 2 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_2_BA", label: "Saksi 2 - Alamat", type: "text", default: "Aspolres Kolaka Timur", required: true },
    { tag: "KERJA_SAKSI_2_BA", label: "Saksi 2 - Pekerjaan", type: "text", default: "Polri", required: true }
  ],
  SPRIN_BAWA_SAKSI_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Bawa.Saksi/......../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Sprin - Masa Berlaku Surat", type: "date", default: "", required: true },
    { tag: "HARI_BA_BAWA", label: "BA - Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA_BAWA", label: "BA - Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA_BAWA", label: "BA - Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA_BAWA", label: "BA - Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA_BAWA", label: "BA - Jam Berita Acara", type: "text", default: "…......", required: true }
  ],
  BA_CARI_SAKSI: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Cari.Saksi/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "HARI_BA", label: "Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA", label: "Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA", label: "Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA", label: "Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA", label: "Jam Berita Acara", type: "text", default: "…......", required: true }
  ],
  SPRIN_BAWA_TSK_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Bawa.Tsk/......../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Sprin - Masa Berlaku Surat", type: "date", default: "", required: true },
    { tag: "HARI_BA_BAWA", label: "BA - Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA_BAWA", label: "BA - Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA_BAWA", label: "BA - Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA_BAWA", label: "BA - Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA_BAWA", label: "BA - Jam Berita Acara", type: "text", default: "…......", required: true }
  ],
  SPRIN_SITA_UMUM: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sita/...../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  BA_PENYITAAN: [
    { tag: "TANGGAL_SURAT", label: "Tanggal BA Penyitaan", type: "date", default: "", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Penutupan BA", type: "text", default: "Tirawuta", required: true },
    { tag: "LOKASI_SITA", label: "Lokasi Pelaksanaan Penyitaan", type: "text", default: "", required: true },
    { tag: "JAM_BA_SITA", label: "Jam Penyitaan (WITA)", type: "text", default: "10.00", required: true }
  ],
  SURAT_TANDA_PENERIMAAN: [
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat Tanda Penerimaan", type: "date", default: "", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  PERMOHONAN_PERSETUJUAN_SITA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "TANGGAL_RESUME", label: "Tanggal Resume / Laporan Singkat", type: "date", default: "", required: false }
  ],
  SPRIN_BUNGKUS_SEGEL: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sita/Bungkus.Segel/        /I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  IZIN_SITA_PN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  MOHON_TITIP_RAWAT_BB: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  SPRIN_TITIP_RAWAT_BB: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Sita/Titip.Rawat/...... .a/I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Dah/Badan.Pakaian/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Sprin - Masa Berlaku Surat", type: "date", default: "", required: false },
    { tag: "TANGGAL_GELEDAH", label: "BA - Tanggal Penggeledahan", type: "date", default: "", required: true },
    { tag: "JAM_GELEDAH", label: "BA - Jam Penggeledahan (WITA)", type: "time", default: "10:00", required: true },
    { tag: "URAIAN_HASIL_GELEDAH", label: "BA - Uraian Hasil Penggeledahan", type: "textarea", default: "", required: true }
  ],
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Dah/Rumah/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Sprin - Masa Berlaku Surat", type: "date", default: "", required: false },
    { tag: "LOKASI_GELEDAH", label: "Lokasi / Objek Penggeledahan", type: "text", default: "", required: true },
    { tag: "TANGGAL_GELEDAH", label: "BA - Tanggal Penggeledahan", type: "date", default: "", required: true },
    { tag: "JAM_GELEDAH", label: "BA - Jam Penggeledahan (WITA)", type: "time", default: "10:00", required: true },
    { tag: "URAIAN_HASIL_GELEDAH", label: "BA - Uraian Hasil Penggeledahan", type: "textarea", default: "", required: true }
  ],
  SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "LOKASI_GELEDAH", label: "Lokasi Penggeledahan", type: "text", default: "", required: true }
  ],
  SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "LOKASI_GELEDAH", label: "Lokasi Penggeledahan", type: "text", default: "", required: true }
  ],
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Dah/Rumah.Tap/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Sprin - Masa Berlaku Surat", type: "date", default: "", required: false },
    { tag: "NO_TAP_IZIN_GELEDAH", label: "No. Penetapan Izin PN", type: "text", default: "", required: false },
    { tag: "TGL_TAP_IZIN_GELEDAH", label: "Tgl. Penetapan Izin PN", type: "date", default: "", required: false },
    { tag: "LOKASI_GELEDAH", label: "Lokasi / Objek Penggeledahan", type: "text", default: "", required: true },
    { tag: "TANGGAL_GELEDAH", label: "BA - Tanggal Penggeledahan", type: "date", default: "", required: true },
    { tag: "JAM_GELEDAH", label: "BA - Jam Penggeledahan (WITA)", type: "time", default: "10:00", required: true },
    { tag: "URAIAN_HASIL_GELEDAH", label: "BA - Uraian Hasil Penggeledahan", type: "textarea", default: "", required: true }
  ],
  TAP_TSK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "S.Tap.Tsk/..../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Penetapan", type: "text", default: "Tirawuta", required: true },
    { tag: "TANGGAL_RESUME", label: "Tanggal Resume", type: "date", default: "... Januari 2026", required: true },
    { tag: "TANGGAL_GELAR_PERKARA", label: "Tanggal Gelar Perkara", type: "date", default: "... Januari 2026", required: true }
  ],
  PEMBERITAHUAN_TAP_TSK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "….... (SELAKU TERSANGKA)", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Tempat", required: true }
  ],
  PEMBERITAHUAN_TAP_TSK_JPU: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  SPDP_TSK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  SPDP_TERLAPOR: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  SPDP_TANPA_TERSANGKA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true }
  ],
  SPDP_KORPORASI: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "NAMA_KORPORASI", label: "Nama Korporasi", type: "text", default: "", required: true },
    { tag: "TEMPAT_TGL_AKTA_KORPORASI", label: "Tempat/Tgl Pendirian & No. Akta Korporasi", type: "text", default: "" },
    { tag: "TEMPAT_KEDUDUKAN_KORPORASI", label: "Tempat Kedudukan Korporasi", type: "text", default: "" },
    { tag: "KEBANGSAAN_KORPORASI", label: "Kebangsaan Korporasi", type: "text", default: "Indonesia" },
    { tag: "JENIS_KORPORASI", label: "Jenis Korporasi", type: "text", default: "" },
    { tag: "BENTUK_USAHA_KORPORASI", label: "Bentuk Kegiatan / Usaha Korporasi", type: "text", default: "" },
    { tag: "PENANGGUNG_JAWAB_KORPORASI", label: "Penanggung Jawab Korporasi", type: "text", default: "" },
    { tag: "NO_SP_TAP_TSK", label: "No. S.Tap Tersangka Korporasi", type: "text", default: "" },
    { tag: "TGL_SP_TAP_TSK", label: "Tgl. S.Tap Tersangka Korporasi", type: "date", default: "" }
  ],
  PENGIRIMAN_KEMBALI_SPDP_P20: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "TUJUAN_SURAT_TITLE", label: "Tujuan Surat (Title Case)", type: "text", default: "Kepala Kejaksaan Negeri Kolaka" },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "NO_SPDP", label: "Nomor SPDP Sebelumnya", type: "text", default: "" },
    { tag: "TGL_SPDP", label: "Tanggal SPDP Sebelumnya", type: "date", default: "" },
    { tag: "HARI_SPDP_LAMA", label: "Hari SPDP Sebelumnya", type: "text", default: "" },
    { tag: "NO_SURAT_P20", label: "Nomor Surat P-20 Kejari", type: "text", default: "" },
    { tag: "TGL_SURAT_P20", label: "Tanggal Surat P-20 Kejari", type: "date", default: "" },
    { tag: "TEMPAT_KEJADIAN", label: "Tempat Kejadian (Locus)", type: "text", default: "" },
    { tag: "WAKTU_KEJADIAN", label: "Waktu Kejadian (Tempus)", type: "text", default: "" },
    { tag: "PERKEMBANGAN_SPDP_1", label: "Perkembangan Penyidikan 1", type: "text", default: "" },
    { tag: "PERKEMBANGAN_SPDP_2", label: "Perkembangan Penyidikan 2", type: "text", default: "" },
    { tag: "PERKEMBANGAN_SPDP_3", label: "Perkembangan Penyidikan 3", type: "text", default: "" },
    { tag: "RTL_SPDP_1", label: "Rencana Tindak Lanjut 1", type: "text", default: "" },
    { tag: "RTL_SPDP_2", label: "Rencana Tindak Lanjut 2", type: "text", default: "" },
    { tag: "RTL_SPDP_3", label: "Rencana Tindak Lanjut 3", type: "text", default: "" }
  ],
  SPDP_LANJUTAN_TSK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "NO_SPDP", label: "Nomor SPDP Awal", type: "text", default: "" },
    { tag: "TGL_SPDP", label: "Tanggal SPDP Awal", type: "date", default: "" },
    { tag: "NO_TAP_HENTI_SIDIK", label: "No. S.Tap Penghentian Penyidikan", type: "text", default: "" },
    { tag: "TGL_TAP_HENTI_SIDIK", label: "Tgl. S.Tap Penghentian Penyidikan", type: "date", default: "" },
    { tag: "NO_SP_HENTI_SIDIK", label: "No. Sprin Penghentian Penyidikan", type: "text", default: "" },
    { tag: "TGL_SP_HENTI_SIDIK", label: "Tgl. Sprin Penghentian Penyidikan", type: "date", default: "" },
    { tag: "NAMA_PN", label: "Pengadilan Negeri Praperadilan", type: "text", default: "Kolaka" },
    { tag: "NO_PUTUSAN_PRAPID", label: "Nomor Putusan Praperadilan", type: "text", default: "" },
    { tag: "TGL_PUTUSAN_PRAPID", label: "Tanggal Putusan Praperadilan", type: "date", default: "" },
    { tag: "NO_TAP_CABUT_HENTI_SIDIK", label: "No. S.Tap Pencabutan Penghentian", type: "text", default: "" },
    { tag: "TGL_TAP_CABUT_HENTI_SIDIK", label: "Tgl. S.Tap Pencabutan Penghentian", type: "date", default: "" },
    { tag: "NO_SP_CABUT_HENTI_SIDIK", label: "No. Sprin Pencabutan Penghentian", type: "text", default: "" },
    { tag: "TGL_SP_CABUT_HENTI_SIDIK", label: "Tgl. Sprin Pencabutan Penghentian", type: "date", default: "" },
    { tag: "NO_SPRIN_SIDIK_LANJUTAN", label: "No. Sprin Penyidikan Lanjutan", type: "text", default: "" },
    { tag: "TGL_SPRIN_SIDIK_LANJUTAN", label: "Tgl. Sprin Penyidikan Lanjutan", type: "date", default: "" },
    { tag: "NO_SPRIN_GAS_LANJUTAN", label: "No. SP.Gas Penyidikan Lanjutan", type: "text", default: "" },
    { tag: "TGL_SPRIN_GAS_LANJUTAN", label: "Tgl. SP.Gas Penyidikan Lanjutan", type: "date", default: "" }
  ],
  SPDP_LANJUTAN_KORPORASI: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SPDP/….../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "NAMA_KORPORASI", label: "Nama Korporasi", type: "text", default: "", required: true },
    { tag: "TEMPAT_TGL_AKTA_KORPORASI", label: "Tempat/Tgl Pendirian & No. Akta Korporasi", type: "text", default: "" },
    { tag: "TEMPAT_KEDUDUKAN_KORPORASI", label: "Tempat Kedudukan Korporasi", type: "text", default: "" },
    { tag: "KEBANGSAAN_KORPORASI", label: "Kebangsaan Korporasi", type: "text", default: "Indonesia" },
    { tag: "JENIS_KORPORASI", label: "Jenis Korporasi", type: "text", default: "" },
    { tag: "BENTUK_USAHA_KORPORASI", label: "Bentuk Kegiatan / Usaha Korporasi", type: "text", default: "" },
    { tag: "PENANGGUNG_JAWAB_KORPORASI", label: "Penanggung Jawab Korporasi", type: "text", default: "" },
    { tag: "NO_SP_TAP_TSK", label: "No. S.Tap Tersangka Korporasi", type: "text", default: "" },
    { tag: "TGL_SP_TAP_TSK", label: "Tgl. S.Tap Tersangka Korporasi", type: "date", default: "" },
    { tag: "NO_SPDP", label: "Nomor SPDP Awal", type: "text", default: "" },
    { tag: "TGL_SPDP", label: "Tanggal SPDP Awal", type: "date", default: "" },
    { tag: "NO_TAP_HENTI_SIDIK", label: "No. S.Tap Penghentian Penyidikan", type: "text", default: "" },
    { tag: "TGL_TAP_HENTI_SIDIK", label: "Tgl. S.Tap Penghentian Penyidikan", type: "date", default: "" },
    { tag: "NO_SP_HENTI_SIDIK", label: "No. Sprin Penghentian Penyidikan", type: "text", default: "" },
    { tag: "TGL_SP_HENTI_SIDIK", label: "Tgl. Sprin Penghentian Penyidikan", type: "date", default: "" },
    { tag: "NAMA_PN", label: "Pengadilan Negeri Praperadilan", type: "text", default: "Kolaka" },
    { tag: "NO_PUTUSAN_PRAPID", label: "Nomor Putusan Praperadilan", type: "text", default: "" },
    { tag: "TGL_PUTUSAN_PRAPID", label: "Tanggal Putusan Praperadilan", type: "date", default: "" },
    { tag: "NO_TAP_CABUT_HENTI_SIDIK", label: "No. S.Tap Pencabutan Penghentian", type: "text", default: "" },
    { tag: "TGL_TAP_CABUT_HENTI_SIDIK", label: "Tgl. S.Tap Pencabutan Penghentian", type: "date", default: "" },
    { tag: "NO_SP_CABUT_HENTI_SIDIK", label: "No. Sprin Pencabutan Penghentian", type: "text", default: "" },
    { tag: "TGL_SP_CABUT_HENTI_SIDIK", label: "Tgl. Sprin Pencabutan Penghentian", type: "date", default: "" },
    { tag: "NO_SPRIN_SIDIK_LANJUTAN", label: "No. Sprin Penyidikan Lanjutan", type: "text", default: "" },
    { tag: "TGL_SPRIN_SIDIK_LANJUTAN", label: "Tgl. Sprin Penyidikan Lanjutan", type: "date", default: "" },
    { tag: "NO_SPRIN_GAS_LANJUTAN", label: "No. SP.Gas Penyidikan Lanjutan", type: "text", default: "" },
    { tag: "TGL_SPRIN_GAS_LANJUTAN", label: "Tgl. SP.Gas Penyidikan Lanjutan", type: "date", default: "" }
  ],
  SPRIN_KAP_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Kap/......./I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_KAP", label: "BA - Tempat Penangkapan", type: "text", default: "Kab. Kolaka Timur", required: true }
  ],
  SPGAS_KAP: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Gas.Kap/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Kap", type: "date", default: "", required: true }
  ],
  SPRIN_BAWA_LEWAT_KAP: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Bawa.Hadap/......./I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "MASA_BERLAKU", label: "Masa Berlaku Surat", type: "date", default: "", required: true }
  ],
  BA_HAK_TSK: [
    { tag: "HARI_BA", label: "Hari Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TANGGAL_BA", label: "Tanggal Berita Acara", type: "text", default: "…......", required: true },
    { tag: "BULAN_BA", label: "Bulan Berita Acara", type: "text", default: "…......", required: true },
    { tag: "TAHUN_BA", label: "Tahun Berita Acara", type: "text", default: "2026", required: true },
    { tag: "JAM_BA", label: "Jam Berita Acara", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_1_BA", label: "Saksi 1 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_1_BA", label: "Saksi 1 - Alamat", type: "text", default: "…......", required: true },
    { tag: "KERJA_SAKSI_1_BA", label: "Saksi 1 - Pekerjaan", type: "text", default: "…......", required: true },
    { tag: "NAMA_SAKSI_2_BA", label: "Saksi 2 - Nama", type: "text", default: "…......", required: true },
    { tag: "ALAMAT_SAKSI_2_BA", label: "Saksi 2 - Alamat", type: "text", default: "Aspolres Kolaka Timur", required: true },
    { tag: "KERJA_SAKSI_2_BA", label: "Saksi 2 - Pekerjaan", type: "text", default: "Polri", required: true }
  ],
  SPRIN_LEPAS_KAP_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Kap.Lepas/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NO_SPRIN_KAP", label: "Rujukan - No. SP.Kap", type: "text", default: "", required: false },
    { tag: "TGL_SPRIN_KAP", label: "Rujukan - Tgl. SP.Kap", type: "text", default: "", required: false },
    { tag: "SAAT_PENANGKAPAN", label: "Sprin - Waktu Ditangkap", type: "text", default: "... Januari 2026, Pukul …. WITA", required: false },
    { tag: "TANGGAL_LEPAS_KAP", label: "BA - Tanggal Pelepasan", type: "date", default: "", required: true },
    { tag: "JAM_LEPAS_KAP", label: "BA - Jam Pelepasan (WITA)", type: "time", default: "10:00", required: true },
    { tag: "NAMA_SAKSI_1", label: "Saksi 1 BA - Nama", type: "text", default: "", required: false },
    { tag: "TTL_SAKSI_1", label: "Saksi 1 BA - TTL", type: "text", default: "", required: false },
    { tag: "PEKERJAAN_SAKSI_1", label: "Saksi 1 BA - Pekerjaan", type: "text", default: "", required: false },
    { tag: "KEWARGANEGARAAN_SAKSI_1", label: "Saksi 1 BA - Kewarganegaraan", type: "text", default: "Indonesia", required: false },
    { tag: "AGAMA_SAKSI_1", label: "Saksi 1 BA - Agama", type: "text", default: "Islam", required: false },
    { tag: "ALAMAT_SAKSI_1", label: "Saksi 1 BA - Alamat", type: "text", default: "", required: false },
    { tag: "NAMA_SAKSI_2", label: "Saksi 2 BA - Nama", type: "text", default: "", required: false },
    { tag: "TTL_SAKSI_2", label: "Saksi 2 BA - TTL", type: "text", default: "", required: false },
    { tag: "PEKERJAAN_SAKSI_2", label: "Saksi 2 BA - Pekerjaan", type: "text", default: "", required: false },
    { tag: "KEWARGANEGARAAN_SAKSI_2", label: "Saksi 2 BA - Kewarganegaraan", type: "text", default: "Indonesia", required: false },
    { tag: "AGAMA_SAKSI_2", label: "Saksi 2 BA - Agama", type: "text", default: "Islam", required: false },
    { tag: "ALAMAT_SAKSI_2", label: "Saksi 2 BA - Alamat", type: "text", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "TEMPAT_HAN_PU", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "TEMPAT_HAN_PN1", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "TEMPAT_HAN_PN2", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  VER_LUKA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/VER/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "DIREKTUR/KEPALA RUMAH SAKIT ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Tempat", required: true },
    { tag: "WAKTU_LAPOR", label: "Waktu Laporan", type: "text", default: "Hari ...... tanggal ...... 2026, Pukul ...... WITA", required: false },
    { tag: "KONDISI_KORBAN", label: "Kondisi yang Dialami", type: "text", default: "[pada bagian/berupa*] ……… akibat tindakan ……… yang ia alami pada tanggal ……. bertempat di …… yang diduga dilakukan oleh terlapor …….", required: false },
    { tag: "PETUGAS_PENERIMA", label: "Nama Petugas Penerima", type: "text", default: "….....................", required: false }
  ],
  VER_PSIKIATRI: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/VEP/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "DIREKTUR/KEPALA RUMAH SAKIT ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Tempat", required: true },
    { tag: "WAKTU_LAPOR", label: "Waktu Laporan", type: "text", default: "Hari ...... tanggal ...... 2026, Pukul ...... WITA", required: false },
    { tag: "KONDISI_KORBAN", label: "Kondisi yang Dialami", type: "text", default: "tindakan ……… yang ia alami pada tanggal ……. bertempat di …… yang diduga dilakukan oleh terlapor …….", required: false },
    { tag: "PETUGAS_PENERIMA", label: "Nama Petugas Penerima", type: "text", default: "….....................", required: false }
  ],
  SPRIN_HAN_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Han/......./I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_HAN", label: "Sprin - Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  MINTA_PANJANG_HAN_40_KN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/PU/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SPRIN_PANJANG_HAN_40_KN_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Panjang.Han/PU/......./I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "PANJANG_HAN_KN", label: "Sprin - Surat Panjang KN", type: "text", default: "B-…./P.3.12/Eoh.1/…./2026, tanggal …. Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_HAN", label: "Sprin - Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  MINTA_PANJANG_HAN_30_KPN1: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/PN.1/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SPRIN_PANJANG_HAN_30_KPN1_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Panjang.Han/PN.1/.../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "PANJANG_HAN_KN", label: "Sprin - Surat Panjang KN", type: "text", default: "B-…./P.3.12/Eoh.1/…./2026, tanggal …. Januari 2026", required: true },
    { tag: "TAP_HAN_PN_1", label: "Sprin - Surat Ketetapan PN1", type: "text", default: "…./PenPid.B-HAN/2026/PN Kka, tanggal …. Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_HAN", label: "Sprin - Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  MINTA_PANJANG_HAN_30_KPN2: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/PN.2/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KETUA PENGADILAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SPRIN_PANJANG_HAN_30_KPN2_DAN_BA: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Panjang.Han/PN.2/.../I/RES.0.0/2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "PANJANG_HAN_KN", label: "Sprin - Surat Panjang KN", type: "text", default: "B-…./P.3.12/Eoh.1/…./2026, tanggal …. Januari 2026", required: true },
    { tag: "TAP_HAN_PN_1", label: "Sprin - Surat Panjang PN1", type: "text", default: "…./PenPid.B-HAN/2026/PN Kka, tanggal …. Januari 2026", required: true },
    { tag: "TAP_HAN_PN_2", label: "Sprin - Surat Panjang PN2", type: "text", default: "…./PenPid.B-HAN/2026/PN Kka, tanggal …. Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_HAN", label: "Sprin - Tempat Penahanan", type: "text", default: "Rumah Tahanan Negara Polres Kolaka Timur", required: true }
  ],
  SPRIN_KELUAR_HAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Keluar.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TEMPAT_KELUAR_HAN", label: "Tempat Pengeluaran Tahanan", type: "text", default: "Tirawuta", required: true },
    { tag: "TANGGAL_KELUAR_HAN_DATE", label: "Tanggal Pengeluaran Tahanan", type: "date", default: "", required: false }
  ],
  SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Uang.Jaminan/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NOMINAL_UANG_JAMINAN", label: "Nominal Uang Jaminan (Rp)", type: "text", default: "", required: true },
    { tag: "NAMA_PENJAMIN", label: "Nama Penjamin", type: "text", default: "", required: false }
  ],
  SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Uang.Tanggungan/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NOMINAL_UANG_TANGGUNGAN", label: "Nominal Uang Tanggungan (Rp)", type: "text", default: "", required: true },
    { tag: "NAMA_PENJAMIN", label: "Nama Penjamin", type: "text", default: "", required: true }
  ],
  SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Tangguh.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_MOHON_TANGGUH_HAN", label: "Tanggal Permohonan Penangguhan", type: "date", default: "", required: false },
    { tag: "HARI_WAJIB_LAPOR", label: "Hari Wajib Lapor", type: "text", default: "Senin dan Kamis", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Cabut/Tangguh.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "KET_JAMINAN_CABUT_TANGGUH", label: "Keterangan Uang Jaminan / Tanggungan", type: "text", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Alih/Jenis.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "JENIS_HAN_ASAL", label: "Jenis Penahanan Asal", type: "text", default: "Rutan", required: true },
    { tag: "JENIS_HAN_TUJUAN", label: "Jenis Penahanan Tujuan", type: "text", default: "Penahanan Rumah", required: true },
    { tag: "TEMPAT_HAN_TUJUAN", label: "Tempat Penahanan Tujuan", type: "text", default: "", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "DIREKTUR/KEPALA RUMAH SAKIT ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "NAMA_RUMAH_SAKIT", label: "Nama Rumah Sakit", type: "text", default: "", required: true }
  ],
  SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Bantar.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NAMA_RUMAH_SAKIT", label: "Nama Rumah Sakit", type: "text", default: "", required: true },
    { tag: "URAIAN_BANTAR_HAN", label: "Uraian Pembantaran", type: "textarea", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "DIREKTUR/KEPALA RUMAH SAKIT ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Cabut/Bantar.Han/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "URAIAN_CABUT_BANTAR", label: "Uraian Pencabutan Pembantaran", type: "textarea", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  SPRIN_DAN_BA_PENAHANAN_LANJUTAN: [
    { tag: "NOMOR_SURAT", label: "Sprin - Nomor Surat", type: "text", default: "SP.Han.Lanjutan/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Sprin - Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Sprin - Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "DASAR_HAN_LANJUTAN", label: "Dasar Penahanan Lanjutan", type: "text", default: "", required: false },
    { tag: "ALASAN_HAN_LANJUTAN", label: "Alasan Penahanan Lanjutan", type: "text", default: "dibantarkan penahanannya", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KELUARGA TERSANGKA ...", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI: [
    { tag: "NOMOR_SURAT", label: "Nomor BA", type: "text", default: "BA.Kabur/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal BA", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "KRONOLOGIS_MELARIKAN_DIRI", label: "Kronologis Melarikan Diri", type: "textarea", default: "", required: true }
  ],
  SPRIN_PENGHENTIAN_PENYIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Cabut.Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NO_PUTUSAN_PRAPID", label: "Nomor Putusan Praperadilan / Dasar Pencabutan", type: "text", default: "", required: false },
    { tag: "TGL_PUTUSAN_PRAPID", label: "Tanggal Putusan Praperadilan", type: "date", default: "", required: false }
  ],
  SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap.Cabut.Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NO_PUTUSAN_PRAPID", label: "Nomor Putusan Praperadilan / Dasar Pencabutan", type: "text", default: "", required: false },
    { tag: "TGL_PUTUSAN_PRAPID", label: "Tanggal Putusan Praperadilan", type: "date", default: "", required: false }
  ],
  SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_GELAR_BERSAMA_PU", label: "Tanggal Gelar Bersama PU", type: "date", default: "", required: false },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Henti.Sidik/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_GELAR_BERSAMA_PU", label: "Tanggal Gelar Bersama PU", type: "date", default: "", required: false },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "TGL_GELAR_BERSAMA_PU", label: "Tanggal Gelar Bersama PU", type: "date", default: "", required: false },
    { tag: "ALASAN_PENGHENTIAN_SIDIK", label: "Alasan Penghentian Penyidikan", type: "text", default: "", required: false }
  ],
  SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Henti.Lidik/KR/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Henti.Lidik/KR/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "SP.Henti.Sidik/KR/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Ketetapan", type: "text", default: "S.Tap/Henti.Sidik/KR/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Ketetapan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  PEMBERITAHUAN_SP3_KE_KN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Kolaka", required: true },
    { tag: "TGL_KESEPAKATAN_RJ", label: "Tanggal Kesepakatan RJ", type: "date", default: "", required: false },
    { tag: "TGL_SP_HENTI_SIDIK", label: "Tanggal SP3", type: "date", default: "", required: false },
    { tag: "TGL_TAP_HENTI_SIDIK", label: "Tanggal S.Tap SP3", type: "date", default: "", required: false }
  ],
  PERMOHONAN_TAP_HENTI_SIDIK_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KAPOLRES KOLAKA TIMUR", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_KESEPAKATAN_RJ", label: "Tanggal Kesepakatan RJ", type: "date", default: "", required: false },
    { tag: "TGL_SP_HENTI_SIDIK", label: "Tanggal Mulai Henti Sidik", type: "date", default: "", required: false }
  ],
  NOTA_DINAS_PERSETUJUAN_GELAR_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Nota Dinas", type: "text", default: "B/ND-..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Nota Dinas", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Kepada", type: "text", default: "KAPOLRES KOLAKA TIMUR", required: true },
    { tag: "TGL_KESEPAKATAN_DAMAI", label: "Tanggal Kesepakatan Damai", type: "date", default: "", required: false },
    { tag: "TGL_KESEPAKATAN_RJ", label: "Tanggal Kesepakatan RJ", type: "date", default: "", required: false },
    { tag: "TGL_PERMOHONAN_KORBAN", label: "Tanggal Permohonan Pelapor/Korban", type: "date", default: "", required: false },
    { tag: "TGL_PERMOHONAN_TERSANGKA", label: "Tanggal Permohonan Tersangka", type: "date", default: "", required: false }
  ],
  NOTA_DINAS_UNDANGAN_GELAR_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Nota Dinas", type: "text", default: "B/ND-..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Nota Dinas", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_DISPOSISI_KAPOLRES", label: "Tanggal Disposisi Kapolres", type: "date", default: "", required: false },
    { tag: "TANGGAL_GELAR_PERKARA", label: "Tanggal Gelar Perkara", type: "date", default: "", required: true },
    { tag: "HARI_GELAR_PERKARA", label: "Hari Gelar Perkara", type: "text", default: "", required: false },
    { tag: "JAM_GELAR_PERKARA", label: "Jam Gelar Perkara", type: "text", default: "11.00 WITA", required: false },
    { tag: "TEMPAT_GELAR_PERKARA", label: "Tempat Gelar Perkara", type: "text", default: "Ruangan Satreskrim Polres Kolaka Timur", required: false },
    { tag: "PIMPINAN_GELAR_PERKARA", label: "Pimpinan Gelar Perkara", type: "text", default: "Kasat Reskrim Polres Kolaka Timur", required: false }
  ],
  NOTA_DINAS_PENGIRIMAN_LHGP_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Nota Dinas", type: "text", default: "B/ND-..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Nota Dinas", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Kepada", type: "text", default: "KAPOLRES KOLAKA TIMUR", required: true },
    { tag: "NO_ND_UNDANGAN_GELAR", label: "No. ND Undangan Gelar", type: "text", default: "", required: false },
    { tag: "TGL_ND_UNDANGAN_GELAR", label: "Tgl. ND Undangan Gelar", type: "date", default: "", required: false },
    { tag: "NO_LHGP_RJ", label: "Nomor LHGP Khusus RJ", type: "text", default: "", required: false },
    { tag: "TGL_LHGP_RJ", label: "Tanggal LHGP Khusus RJ", type: "date", default: "", required: false }
  ],
  LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor LHGP", type: "text", default: "LHGP/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal LHGP", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NO_ND_UNDANGAN_GELAR", label: "Nomor ND Undangan Gelar", type: "text", default: "", required: false },
    { tag: "TGL_ND_UNDANGAN_GELAR", label: "Tanggal ND Undangan Gelar", type: "date", default: "", required: false }
  ],
  LEMBAR_DISPOSISI_KAPOLRES_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Agenda / Disposisi", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Disposisi", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_DISPOSISI_KAPOLRES", label: "Tanggal Disposisi Kapolres", type: "date", default: "", required: false },
    { tag: "ISI_DISPOSISI_KAPOLRES", label: "Isi Disposisi Kapolres", type: "textarea", default: "ACC / Laksanakan gelar perkara khusus sesuai ketentuan Perpol No. 8 Tahun 2021.", required: false }
  ],
  SARAN_PENDAPAT_ABSEN_GELAR_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Dokumen", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Gelar", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat", type: "text", default: "Tirawuta", required: true },
    { tag: "TANGGAL_GELAR_PERKARA", label: "Tanggal Gelar Perkara", type: "date", default: "", required: false },
    { tag: "JAM_GELAR_PERKARA", label: "Jam Gelar Perkara", type: "text", default: "11.00 WITA", required: false },
    { tag: "TEMPAT_GELAR_PERKARA", label: "Tempat Gelar Perkara", type: "text", default: "Ruangan Satreskrim Polres Kolaka Timur", required: false },
    { tag: "PIMPINAN_GELAR_PERKARA", label: "Pimpinan Gelar Perkara", type: "text", default: "Kasat Reskrim Polres Kolaka Timur", required: false }
  ],
  PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Agenda Surat", type: "text", default: "09/CABUT-LP/I/RES.0.0./2026/Satreskrim", required: false },
    { tag: "TANGGAL_SURAT", label: "Tanggal Permohonan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Surat", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_PERMOHONAN_KORBAN", label: "Tanggal Permohonan Pelapor/Korban", type: "date", default: "", required: false },
    { tag: "ALASAN_CABUT_LP_RJ", label: "Alasan Pencabutan Laporan", type: "textarea", default: "Telah tercapai kesepakatan damai dan penyelesaian perkara secara kekeluargaan melalui Keadilan Restoratif.", required: false }
  ],
  PERMOHONAN_PENGHENTIAN_PERKARA_TSK: [
    { tag: "NOMOR_SURAT", label: "Nomor Agenda Surat", type: "text", default: "10/MOHON-HENTI/I/RES.0.0./2026/Satreskrim", required: false },
    { tag: "TANGGAL_SURAT", label: "Tanggal Permohonan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Surat", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_PERMOHONAN_TERSANGKA", label: "Tanggal Permohonan Tersangka", type: "date", default: "", required: false },
    { tag: "ALASAN_PERMOHONAN_TSK_RJ", label: "Alasan Permohonan Tersangka", type: "textarea", default: "Telah terjadi perdamaian dengan pihak Pelapor/Korban serta pemulihan kerugian.", required: false }
  ],
  SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat Kesepakatan", type: "text", default: "11/DAMAI/I/RES.0.0./2026/Satreskrim", required: false },
    { tag: "TANGGAL_SURAT", label: "Tanggal Kesepakatan Damai", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Kesepakatan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_KESEPAKATAN_DAMAI", label: "Tanggal Kesepakatan Damai", type: "date", default: "", required: false }
  ],
  SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat Kesepakatan RJ", type: "text", default: "12/RJ/I/RES.0.0./2026/Satreskrim", required: false },
    { tag: "TANGGAL_SURAT", label: "Tanggal Kesepakatan RJ", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Kesepakatan", type: "text", default: "Tirawuta", required: true },
    { tag: "TGL_KESEPAKATAN_RJ", label: "Tanggal Kesepakatan RJ", type: "date", default: "", required: false }
  ],
  SAMPUL_BERKAS_PERKARA: [
    { tag: "NOMOR_SURAT", label: "Nomor Berkas Perkara", type: "text", default: "BP/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Pembuatan", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "URAIAN_PERKARA", label: "Uraian Singkat Perkara", type: "text", default: "Telah terjadi dugaan Tindak Pidana …........", required: true }
  ],
  PENGANTAR_BP_TAHAP1: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/      /I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "rumah tahanan Negara ..... cabang ..... (Satker)", required: true }
  ],
  TANDA_TERIMA_TAHAP1: [
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Kolaka", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "… Januari 2026", required: true }
  ],
  PENGANTAR_BP_KEMBALI_P19: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/      .a/I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "rumah tahanan Negara ..... cabang ..... (Satker)", required: true },
    { tag: "SURAT_P19", label: "Nomor P19 KN", type: "text", default: "B-......../P.3.12/Ft.1/01/2026, tanggal …. Januari 2026", required: true }
  ],
  TANDA_TERIMA_KEMBALI_P19: [
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Kolaka", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "… Januari 2026", required: true }
  ],
  PENGANTAR_TAHAP2: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/      .b/I/RES.0.0./2026/Satreskrim", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "KEPALA KEJAKSAAN NEGERI KOLAKA", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Surat", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_HAN", label: "Tempat Penahanan", type: "text", default: "rumah tahanan Negara ..... cabang ..... (Satker)", required: true },
    { tag: "NO_P21_KN", label: "Nomor P21 KN", type: "text", default: "B-......../P.3.12/Ft.1/01/2026, tanggal …. Januari 2026", required: true }
  ],
  BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II: [
    { tag: "NOMOR_SURAT", label: "Nomor BA Tahap II", type: "text", default: "BA.Serah.TahapII/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Kolaka", required: true },
    { tag: "TEMPAT_TAHAP_2", label: "Tempat Penyerahan Tahap II", type: "text", default: "Kolaka", required: true },
    { tag: "NO_P21_KN", label: "Nomor Surat P-21 KN", type: "text", default: "B-......../P.3.12/Eoh.1/01/2026", required: false }
  ],
  SURAT_UNDANGAN_KLARIFIKASI: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Kepada / Yang Diundang", type: "text", default: "", required: false },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: false },
    { tag: "STATUS_DIUNDANG", label: "Status Pihak Diundang", type: "text", default: "Pelapor", required: true },
    { tag: "TANGGAL_KLARIFIKASI", label: "Tanggal Klarifikasi", type: "date", default: "", required: true },
    { tag: "JAM_KLARIFIKASI", label: "Jam Klarifikasi", type: "time", default: "09:00", required: true },
    { tag: "TEMPAT_KLARIFIKASI", label: "Tempat Klarifikasi", type: "text", default: "Ruang Unit Idik Satreskrim Polres Kolaka Timur", required: true },
    { tag: "DOKUMEN_DIBAWA_KLARIFIKASI", label: "Dokumen yang Dibawa", type: "textarea", default: "", required: false }
  ],
  SP2HP_PENYELIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SP2HP/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "{NAMA_PELAPOR} (Pelapor)", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "PERKEMBANGAN_LIDIK_1", label: "Perkembangan Lidik 1", type: "text", default: "", required: false },
    { tag: "RTL_LIDIK_1", label: "Rencana Tindak Lanjut 1", type: "text", default: "", required: false }
  ],
  SP2HP_PENYIDIKAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/SP2HP/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "{NAMA_PELAPOR} (Pelapor)", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true },
    { tag: "PERKEMBANGAN_SIDIK_1", label: "Perkembangan Sidik 1", type: "text", default: "", required: false },
    { tag: "RTL_SIDIK_1", label: "Rencana Tindak Lanjut 1", type: "text", default: "", required: false }
  ],
  DAFTAR_PENCARIAN_ORANG_DPO: [
    { tag: "NOMOR_SURAT", label: "Nomor DPO", type: "text", default: "DPO/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal DPO", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "CIRI_KHUSUS_DPO", label: "Ciri-ciri Khusus DPO", type: "textarea", default: "", required: false }
  ],
  SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/DPO/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "PARA KAPOLDA / KAPOLRES JAJARAN", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  BERITA_ACARA_PENCARIAN_ORANG_DPO: [
    { tag: "NOMOR_SURAT", label: "Nomor BA Pencarian DPO", type: "text", default: "BA.Cari.DPO/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "URAIAN_CARI_DPO", label: "Uraian Pencarian DPO", type: "textarea", default: "", required: false }
  ],
  BERITA_ACARA_PENYERAHAN_DIRI_DPO: [
    { tag: "NOMOR_SURAT", label: "Nomor BA Penyerahan Diri", type: "text", default: "BA.Serah.Diri/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "KONDISI_FISIK_SERAH_DIRI", label: "Kondisi Fisik Saat Menyerahkan Diri", type: "text", default: "sehat jasmani dan rohani", required: true },
    { tag: "URAIAN_SERAH_DIRI", label: "Uraian Penyerahan Diri DPO", type: "textarea", default: "", required: false }
  ],
  PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO: [
    { tag: "NOMOR_SURAT", label: "Nomor Pencabutan DPO", type: "text", default: "DPO/Cabut/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Pencabutan DPO", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "ALASAN_CABUT_DPO", label: "Alasan Pencabutan DPO", type: "text", default: "telah tertangkap", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/DPO/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "PARA KAPOLDA / KAPOLRES JAJARAN", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  DAFTAR_PENCARIAN_BARANG_DPB: [
    { tag: "NOMOR_SURAT", label: "Nomor DPB", type: "text", default: "DPB/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal DPB", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NAMA_BARANG_DPB", label: "Nama Barang Dicari", type: "text", default: "", required: false }
  ],
  SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/DPB/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "PARA KAPOLDA / KAPOLRES JAJARAN", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  BERITA_ACARA_PENCARIAN_BARANG_DPB: [
    { tag: "NOMOR_SURAT", label: "Nomor BA Pencarian DPB", type: "text", default: "BA.Cari.DPB/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "URAIAN_CARI_DPB", label: "Uraian Pencarian DPB", type: "textarea", default: "", required: false }
  ],
  BERITA_ACARA_PENYERAHAN_BARANG_DPB: [
    { tag: "NOMOR_SURAT", label: "Nomor BA Penyerahan DPB", type: "text", default: "BA.Serah.DPB/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "URAIAN_SERAH_DPB", label: "Uraian Penyerahan Barang DPB", type: "textarea", default: "", required: false }
  ],
  PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB: [
    { tag: "NOMOR_SURAT", label: "Nomor Pencabutan DPB", type: "text", default: "DPB/Cabut/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Pencabutan DPB", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true }
  ],
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN: [
    { tag: "NOMOR_SURAT", label: "Nomor Surat", type: "text", default: "B/DPB/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Surat", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "TUJUAN_SURAT", label: "Tujuan Surat", type: "text", default: "PARA KAPOLDA / KAPOLRES JAJARAN", required: true },
    { tag: "ALAMAT_TUJUAN", label: "Alamat Tujuan", type: "text", default: "Tempat", required: true }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Tsk/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Tersangka", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Saksi/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Saksi", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Korban/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Korban", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Disabilitas/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Penyandang Disabilitas", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Perempuan/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Korban", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Hak.Lansia/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "STATUS_PIHAK_HAK", label: "Status Pihak Penerima Hak", type: "text", default: "Korban", required: true },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Langkah Pemenuhan Hak", type: "textarea", default: "", required: false }
  ],
  BA_PEMULIHAN_HAK: [
    { tag: "NOMOR_SURAT", label: "Nomor Berita Acara", type: "text", default: "BA.Pulih.Hak/..../I/RES.0.0./2026/Satreskrim/Polres Koltim/Polda Sultra", required: true },
    { tag: "TANGGAL_SURAT", label: "Tanggal Berita Acara", type: "date", default: "... Januari 2026", required: true },
    { tag: "TEMPAT_SURAT", label: "Tempat Dikeluarkan", type: "text", default: "Tirawuta", required: true },
    { tag: "NO_SPRIN_PULIH_HAK", label: "No. Sprin Pemulihan Hak", type: "text", default: "", required: false },
    { tag: "TGL_SPRIN_PULIH_HAK", label: "Tgl. Sprin Pemulihan Hak", type: "date", default: "", required: false },
    { tag: "URAIAN_PEMENUHAN_HAK", label: "Uraian Pemulihan Hak", type: "textarea", default: "", required: false }
  ]
};

/**
 * Daftar Judul Otomatis untuk Setiap Kode Preset Mindik
 */
export const MINDIK_PRESET_TITLES = {
  SPRIN_LIDIK: "Surat Perintah Penyelidikan (SP.Lidik)",
  SPGAS_LIDIK: "Surat Perintah Tugas Penyelidikan (SP.Gas.Lidik)",
  SPRIN_SIDIK: "Surat Perintah Penyidikan (Sprin.Sidik)",
  SPRIN_SIDIK_MORE_5: "Surat Perintah Penyidikan (Lebih dari 5 Penyidik)",
  SPGAS_SIDIK: "Surat Perintah Tugas Penyidikan (SP.Gas.Sidik)",
  SPGAS_SIDIK_MORE_5: "Surat Perintah Tugas Penyidikan (Lebih dari 5 Penyidik)",
  SPRIN_SIDIK_TAMBAHAN: "Surat Perintah Penyidikan Tambahan",
  SPGAS_SIDIK_TAMBAHAN: "Surat Perintah Tugas Penyidikan Tambahan",
  SPRIN_SIDIK_LANJUTAN: "Surat Perintah Penyidikan Lanjutan",
  SPGAS_SIDIK_LANJUTAN: "Surat Perintah Tugas Penyidikan Lanjutan",
  SPGL_SAKSI_1: "Surat Panggilan Saksi Ke-1",
  SPGL_TSK_1: "Surat Panggilan Tersangka Ke-1",
  SPGL_SAKSI_2: "Surat Panggilan Saksi Ke-2",
  SPGL_TSK_2: "Surat Panggilan Tersangka Ke-2",
  HAK_KORBAN: "Berita Acara Pemberitahuan Hak Korban",
  HAK_PEREMPUAN: "Berita Acara Pemberitahuan Hak Perempuan",
  HAK_SAKSI: "Berita Acara Pemberitahuan Hak Saksi",
  SPRIN_BAWA_SAKSI_DAN_BA: "Sprin & BA Membawa Saksi (S-5.2 & S-5.3)",
  BA_CARI_SAKSI: "Berita Acara Pencarian Saksi (S-5.16)",
  SPRIN_BAWA_TSK_DAN_BA: "Sprin & BA Membawa Tersangka (S-5.7 & S-5.8)",
  SPRIN_SITA_UMUM: "Surat Perintah Penyitaan Umum",
  BA_PENYITAAN: "Berita Acara Penyitaan (S-17.2)",
  SURAT_TANDA_PENERIMAAN: "Surat Tanda Penerimaan Barang Bukti (S-17.1)",
  PERMOHONAN_PERSETUJUAN_SITA: "Surat Permohonan Persetujuan Penyitaan ke Ketua PN (S-17.3)",
  SPRIN_BUNGKUS_SEGEL: "Sprin & BA Pembungkusan & Penyegelan BB (S-17.7 & S-17.8)",
  IZIN_SITA_PN: "Permohonan Izin Sita ke Pengadilan Negeri",
  MOHON_TITIP_RAWAT_BB: "Permohonan Penitipan / Perawatan Barang Bukti",
  SPRIN_TITIP_RAWAT_BB: "Surat Perintah Penitipan Rawat Barang Bukti",
  SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN: "Sprin & BA Penggeledahan Badan/Pakaian (S-6.6 & S-6.7)",
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK: "Sprin & BA Penggeledahan Rumah/Bangunan Mendesak (S-15 & S-15.2)",
  SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN: "Permintaan Persetujuan Penggeledahan ke KPN (S-15.3)",
  SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN: "Permintaan Izin Penggeledahan ke KPN (S-15.5)",
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN: "Sprin & BA Penggeledahan Rumah/Bangunan Setelah Izin PN (S-15.7 & S-15.2)",
  TAP_TSK: "Surat Ketetapan Penetapan Tersangka",
  PEMBERITAHUAN_TAP_TSK: "Pemberitahuan Penetapan Tersangka ke Tersangka (S-4.1)",
  PEMBERITAHUAN_TAP_TSK_JPU: "Pemberitahuan Penetapan Tersangka ke Penuntut Umum (S-4.1)",
  SPDP_TSK: "Surat Pemberitahuan Dimulainya Penyidikan (Tersangka)",
  SPDP_TERLAPOR: "Surat Pemberitahuan Dimulainya Penyidikan (Terlapor)",
  SPDP_TANPA_TERSANGKA: "SPDP Tanpa Tersangka (Dalam Lidik) (S-2.1)",
  SPDP_KORPORASI: "SPDP dengan Tersangka Korporasi (S-2)",
  PENGIRIMAN_KEMBALI_SPDP_P20: "Surat Pengiriman Kembali SPDP (Setelah P-20) (S-2.2)",
  SPDP_LANJUTAN_TSK: "SPDP Penyidikan Lanjutan (Tersangka Orang) (S-2.3)",
  SPDP_LANJUTAN_KORPORASI: "SPDP Penyidikan Lanjutan (Tersangka Korporasi) (S-2.3)",
  SPRIN_KAP_DAN_BA: "Surat Perintah Penangkapan & Berita Acara Penangkapan",
  SPGAS_KAP: "Surat Perintah Tugas Penangkapan (S-6.2)",
  SPRIN_BAWA_LEWAT_KAP: "Sprin & BA Membawa Tersangka Lewat Waktu Penangkapan (S-5.14 & S-5.15)",
  BA_HAK_TSK: "Berita Acara Pemberitahuan Hak Tersangka",
  SPRIN_LEPAS_KAP_DAN_BA: "Sprin & BA Pelepasan Penangkapan (S-6.12 & S-6.13)",
  SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA: "Pemberitahuan Pelepasan Penangkapan ke Keluarga (S-6.14)",
  SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA: "Pemberitahuan Penangkapan ke Keluarga (S-6.8)",
  SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA: "Pemberitahuan Penangkapan & Penahanan ke Keluarga (S-7.5)",
  SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA: "Pemberitahuan Penahanan ke Keluarga (S-7.4)",
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA: "Pemberitahuan Perpanjangan Han PU ke Keluarga (S-8.4)",
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA: "Pemberitahuan Perpanjangan Han PN 1 ke Keluarga (S-8.8)",
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA: "Pemberitahuan Perpanjangan Han PN 2 ke Keluarga (S-8.12)",
  VER_LUKA: "Surat Permintaan Visum et Repertum (S-48)",
  VER_PSIKIATRI: "Surat Permintaan Visum et Psikiatrikum (S-48)",
  SPRIN_HAN_DAN_BA: "Surat Perintah Penahanan & Berita Acara Penahanan",
  MINTA_PANJANG_HAN_40_KN: "Permohonan Perpanjangan Penahanan 40 Hari ke Kejari",
  SPRIN_PANJANG_HAN_40_KN_DAN_BA: "Surat Perintah Perpanjangan Penahanan 40 Hari Kejari & BA",
  MINTA_PANJANG_HAN_30_KPN1: "Permohonan Perpanjangan Penahanan 30 Hari KPN Ke-1",
  SPRIN_PANJANG_HAN_30_KPN1_DAN_BA: "Surat Perintah Perpanjangan Penahanan 30 Hari KPN 1 & BA",
  MINTA_PANJANG_HAN_30_KPN2: "Permohonan Perpanjangan Penahanan 30 Hari KPN Ke-2",
  SPRIN_PANJANG_HAN_30_KPN2_DAN_BA: "Surat Perintah Perpanjangan Penahanan 30 Hari KPN 2 & BA",
  SPRIN_KELUAR_HAN: "Surat Perintah Pengeluaran Tahanan & BA",
  SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN: "Ketetapan Uang Jaminan Penangguhan Penahanan (S-9)",
  SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN: "Ketetapan Uang Tanggungan Penangguhan Penahanan (S-9.1)",
  SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN: "Sprin & BA Penangguhan Penahanan (S-9.2 & S-9.3)",
  SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA: "Pemberitahuan Penangguhan Penahanan ke Keluarga (S-9.4)",
  SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN: "Sprin & BA Pencabutan Penangguhan Penahanan (S-9.5 & S-9.6)",
  SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA: "Pemberitahuan Pencabutan Penangguhan ke Keluarga (S-9.7)",
  SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN: "Sprin & BA Pengalihan Jenis Penahanan (S-10 & S-10.1)",
  SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA: "Pemberitahuan Pengalihan Jenis Penahanan ke Keluarga (S-10.2)",
  SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS: "Permohonan Rawat Inap Tersangka ke Rumah Sakit (S-12)",
  SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN: "Sprin & BA Pembantaran Penahanan (S-12.1 & S-12.2)",
  SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA: "Pemberitahuan Pembantaran Penahanan ke Keluarga (S-12.3)",
  SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP: "Surat Pengambilan Tahanan Selesai Rawat Inap (S-12.4)",
  SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN: "Sprin & BA Pencabutan Pembantaran Penahanan (S-12.5 & S-12.6)",
  SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA: "Pemberitahuan Pencabutan Pembantaran ke Keluarga (S-12.7)",
  SPRIN_DAN_BA_PENAHANAN_LANJUTAN: "Sprin & BA Penahanan Lanjutan (S-13 & S-13.1)",
  SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA: "Pemberitahuan Penahanan Lanjutan ke Keluarga (S-13.2)",
  BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI: "Berita Acara Tersangka Melarikan Diri (S-7.1)",
  SPRIN_PENGHENTIAN_PENYIDIKAN: "Sprin Penghentian Penyidikan (S-1.5)",
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN: "S.Tap Penghentian Penyidikan (S-1.6)",
  SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU: "Pemberitahuan Penghentian Penyidikan ke PU (S-1.7)",
  SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: "Sprin Pencabutan Penghentian Penyidikan (S-1.8)",
  SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: "S.Tap Pencabutan Penghentian Penyidikan (S-1.9)",
  SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: "Sprin Penghentian Penyidikan Gelar Bersama PU (S-1.5)",
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: "S.Tap Penghentian Penyidikan Gelar Bersama PU (S-1.6)",
  SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU: "Pemberitahuan Penghentian Penyidikan Gelar Bersama PU (S-1.7)",
  SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF: "Sprin Penghentian Penyelidikan / RJ (A.15)",
  SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ: "S.Tap Penghentian Penyelidikan / RJ (A.15.1)",
  SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF: "Sprin Penghentian Penyidikan / RJ (A.16)",
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ: "S.Tap Penghentian Penyidikan / RJ (A.16.1)",
  PEMBERITAHUAN_SP3_KE_KN: "Surat Pemberitahuan Penghentian Penyidikan kepada Kejaksaan Negeri (RJ) (S-1.7)",
  PERMOHONAN_TAP_HENTI_SIDIK_RJ: "Surat Permohonan Penetapan Penghentian Penyidikan (RJ)",
  NOTA_DINAS_PERSETUJUAN_GELAR_RJ: "Nota Dinas Persetujuan Gelar Perkara Khusus (RJ)",
  NOTA_DINAS_UNDANGAN_GELAR_RJ: "Nota Dinas Undangan Gelar Perkara Khusus (RJ)",
  NOTA_DINAS_PENGIRIMAN_LHGP_RJ: "Nota Dinas Pengiriman LHGP Khusus (RJ)",
  LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ: "Laporan Hasil Gelar Perkara Khusus (RJ)",
  LEMBAR_DISPOSISI_KAPOLRES_RJ: "Lembar Disposisi Kapolres (Gelar Perkara Khusus RJ)",
  SARAN_PENDAPAT_ABSEN_GELAR_RJ: "Saran Pendapat & Absen Gelar Perkara Khusus",
  PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN: "Surat Permohonan Penghentian Proses Hukum / Pencabutan Laporan (Pelapor/Korban)",
  PERMOHONAN_PENGHENTIAN_PERKARA_TSK: "Surat Permohonan Penghentian Proses Hukum (Tersangka)",
  SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK: "Surat Kesepakatan Damai Para Pihak",
  SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ: "Surat Kesepakatan Penyelesaian Perkara (Keadilan Restoratif)",
  SAMPUL_BERKAS_PERKARA: "Sampul Berkas Perkara (BP)",
  PENGANTAR_BP_TAHAP1: "Surat Pengantar Pengiriman Berkas Perkara (Tahap I)",
  TANDA_TERIMA_TAHAP1: "Tanda Terima Berkas Perkara Tahap I",
  PENGANTAR_BP_KEMBALI_P19: "Surat Pengantar Pengiriman Kembali Berkas Perkara Tahap I (P-19)",
  TANDA_TERIMA_KEMBALI_P19: "Tanda Terima Pengembalian Berkas Perkara (P-19)",
  PENGANTAR_TAHAP2: "Surat Pengantar Pengiriman Tsk dan BB Tahap II",
  BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II: "BA Penyerahan Tersangka & Barang Bukti Tahap II (S-50.4)",
  SURAT_UNDANGAN_KLARIFIKASI: "Surat Undangan Klarifikasi (A.6)",
  SP2HP_PENYELIDIKAN: "SP2HP Penyelidikan (S-51.1)",
  SP2HP_PENYIDIKAN: "SP2HP Penyidikan (S-51.1)",
  DAFTAR_PENCARIAN_ORANG_DPO: "Daftar Pencarian Orang (DPO) (S-23)",
  SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN: "Surat Bantuan Pencarian DPO ke Satker Lain (S-23.1)",
  BERITA_ACARA_PENCARIAN_ORANG_DPO: "Berita Acara Pencarian Orang (DPO) (S-23.2)",
  BERITA_ACARA_PENYERAHAN_DIRI_DPO: "Berita Acara Penyerahan Diri (DPO) (S-23.3)",
  PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO: "Pencabutan Daftar Pencarian Orang (DPO) (S-23.5)",
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN: "Pemberitahuan Pencabutan DPO ke Satker Lain (S-23.6)",
  DAFTAR_PENCARIAN_BARANG_DPB: "Daftar Pencarian Barang (DPB) (S-24)",
  SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN: "Surat Bantuan Pencarian Barang (DPB) ke Satker Lain (S-24.1)",
  BERITA_ACARA_PENCARIAN_BARANG_DPB: "Berita Acara Pencarian Barang (DPB) (S-24.2)",
  BERITA_ACARA_PENYERAHAN_BARANG_DPB: "Berita Acara Penyerahan Barang DPB (S-24.3)",
  PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB: "Pencabutan Daftar Pencarian Barang (DPB) (S-24.4)",
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN: "Pemberitahuan Pencabutan DPB ke Satker Lain (S-24.5)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA: "BA Pemberitahuan & Pembacaan Hak Tersangka (S-38.3)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI: "BA Pemberitahuan & Pembacaan Hak Saksi (S-38.3)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN: "BA Pemberitahuan & Pembacaan Hak Korban (S-38.3)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS: "BA Pemberitahuan & Pembacaan Hak Penyandang Disabilitas (S-38.3)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN: "BA Pemberitahuan & Pembacaan Hak Perempuan (S-38.3)",
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA: "BA Pemberitahuan & Pembacaan Hak Orang Lanjut Usia (S-38.3)",
  BA_PEMULIHAN_HAK: "Berita Acara Pemulihan Hak (Pasca Praperadilan) (S-38.3)"
};

export { normalizeCanonicalTemplateCode };

/**
 * Normalisasi kode preset menggunakan Single Source of Truth toCanonicalMindikCode
 */
export function normalizePresetCode(code, title = '') {
  if (!code || typeof code !== 'string') return '';
  return toCanonicalMindikCode(code, title);
}

/**
 * Mendapatkan array field preset berdasarkan kode template
 */
export function getMindikPreset(code) {
  const norm = normalizePresetCode(code);
  return MINDIK_PRESETS[norm] || null;
}

/**
 * Mendapatkan judul template resmi dari kode preset
 */
export function getPresetTitle(code) {
  const norm = normalizePresetCode(code);
  return MINDIK_PRESET_TITLES[norm] || '';
}

/**
 * Mengubah array preset menjadi format dynamic_fields yang siap dimasukkan ke form state TemplateStudio
 */
export function convertPresetToDynamicFields(presetItems, baseTimestamp = Date.now()) {
  if (!Array.isArray(presetItems)) return [];
  return presetItems.map((item, idx) => ({
    id: baseTimestamp + idx,
    field_key: (item.tag || item.key || '').replace(/[{}]/g, '').replace(/\s+/g, '_').toUpperCase(),
    field_label: item.label || item.tag || '',
    field_type: item.type || 'text',
    default_value: item.default !== undefined ? item.default : (item.default_value || ''),
    is_required: Boolean(item.required !== undefined ? item.required : item.is_required)
  }));
}


export const MINDIK_CATEGORY_TABS = [
  { id: 'ALL', label: 'Semua' },
  { id: 'LIDIK', label: 'Penyelidikan' },
  { id: 'SP_SIDIK', label: 'SP Sidik' },
  { id: 'SPDP', label: 'SPDP' },
  { id: 'TERSANGKA', label: 'Tersangka' },
  { id: 'SITA_GELEDAH', label: 'Sita / Geledah' },
  { id: 'SAKSI_KORBAN', label: 'Saksi / Korban' },
  { id: 'HAK', label: 'Pemenuhan & Pemulihan Hak' },
  { id: 'PENAHANAN', label: 'Penahanan' },
  { id: 'PENGHENTIAN', label: 'Penghentian / SP3 & RJ' },
  { id: 'BERKAS_PERKARA', label: 'Berkas Perkara' }
];

export const MINDIK_CODE_TO_CATEGORY = {
  // LIDIK (2)
  SPRIN_LIDIK: 'LIDIK',
  SPGAS_LIDIK: 'LIDIK',
  SURAT_UNDANGAN_KLARIFIKASI: 'LIDIK',
  SP2HP_PENYELIDIKAN: 'LIDIK',

  // SP SIDIK (9)
  SPRIN_SIDIK: 'SP_SIDIK',
  SPRIN_SIDIK_MORE_5: 'SP_SIDIK',
  SPGAS_SIDIK: 'SP_SIDIK',
  SPGAS_SIDIK_MORE_5: 'SP_SIDIK',
  SPRIN_SIDIK_TAMBAHAN: 'SP_SIDIK',
  SPGAS_SIDIK_TAMBAHAN: 'SP_SIDIK',
  SPRIN_SIDIK_LANJUTAN: 'SP_SIDIK',
  SPGAS_SIDIK_LANJUTAN: 'SP_SIDIK',
  SP2HP_PENYIDIKAN: 'SP_SIDIK',

  // SPDP (7)
  SPDP_TSK: 'SPDP',
  SPDP_TERLAPOR: 'SPDP',
  SPDP_TANPA_TERSANGKA: 'SPDP',
  SPDP_KORPORASI: 'SPDP',
  PENGIRIMAN_KEMBALI_SPDP_P20: 'SPDP',
  SPDP_LANJUTAN_TSK: 'SPDP',
  SPDP_LANJUTAN_KORPORASI: 'SPDP',

  // TERSANGKA (6)
  TAP_TSK: 'TERSANGKA',
  PEMBERITAHUAN_TAP_TSK: 'TERSANGKA',
  PEMBERITAHUAN_TAP_TSK_JPU: 'TERSANGKA',
  SPGL_TSK_1: 'TERSANGKA',
  SPGL_TSK_2: 'TERSANGKA',
  SPRIN_BAWA_TSK_DAN_BA: 'TERSANGKA',
  DAFTAR_PENCARIAN_ORANG_DPO: 'TERSANGKA',
  SURAT_BANTUAN_PENCARIAN_DPO_SATKER_LAIN: 'TERSANGKA',
  BERITA_ACARA_PENCARIAN_ORANG_DPO: 'TERSANGKA',
  BERITA_ACARA_PENYERAHAN_DIRI_DPO: 'TERSANGKA',
  PENCABUTAN_DAFTAR_PENCARIAN_ORANG_DPO: 'TERSANGKA',
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPO_SATKER_LAIN: 'TERSANGKA',

  // SITA / GELEDAH & DPB (19)
  SPRIN_SITA_UMUM: 'SITA_GELEDAH',
  BA_PENYITAAN: 'SITA_GELEDAH',
  SURAT_TANDA_PENERIMAAN: 'SITA_GELEDAH',
  PERMOHONAN_PERSETUJUAN_SITA: 'SITA_GELEDAH',
  SPRIN_BUNGKUS_SEGEL: 'SITA_GELEDAH',
  IZIN_SITA_PN: 'SITA_GELEDAH',
  MOHON_TITIP_RAWAT_BB: 'SITA_GELEDAH',
  SPRIN_TITIP_RAWAT_BB: 'SITA_GELEDAH',
  SPRIN_DAN_BA_PENGGELEDAHAN_BADAN_PAKAIAN: 'SITA_GELEDAH',
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_MENDESAK: 'SITA_GELEDAH',
  SURAT_PERMINTAAN_PERSETUJUAN_PENGGELEDAHAN_KPN: 'SITA_GELEDAH',
  SURAT_PERMINTAAN_IZIN_PENGGELEDAHAN_KPN: 'SITA_GELEDAH',
  SPRIN_DAN_BA_PENGGELEDAHAN_RUMAH_IZIN_PN: 'SITA_GELEDAH',
  DAFTAR_PENCARIAN_BARANG_DPB: 'SITA_GELEDAH',
  SURAT_BANTUAN_PENCARIAN_BARANG_DPB_SATKER_LAIN: 'SITA_GELEDAH',
  BERITA_ACARA_PENCARIAN_BARANG_DPB: 'SITA_GELEDAH',
  BERITA_ACARA_PENYERAHAN_BARANG_DPB: 'SITA_GELEDAH',
  PENCABUTAN_DAFTAR_PENCARIAN_BARANG_DPB: 'SITA_GELEDAH',
  SURAT_PEMBERITAHUAN_PENCABUTAN_DPB_SATKER_LAIN: 'SITA_GELEDAH',

  // SAKSI / KORBAN (9)
  SPGL_SAKSI_1: 'SAKSI_KORBAN',
  SPGL_SAKSI_2: 'SAKSI_KORBAN',
  SPRIN_BAWA_SAKSI_DAN_BA: 'SAKSI_KORBAN',
  BA_CARI_SAKSI: 'SAKSI_KORBAN',
  HAK_SAKSI: 'SAKSI_KORBAN',
  HAK_KORBAN: 'SAKSI_KORBAN',
  HAK_PEREMPUAN: 'SAKSI_KORBAN',
  VER_LUKA: 'SAKSI_KORBAN',
  VER_PSIKIATRI: 'SAKSI_KORBAN',

  // PEMENUHAN & PEMULIHAN HAK - S-38.3 (7)
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_TERSANGKA: 'HAK',
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI: 'HAK',
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_KORBAN: 'HAK',
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_DISABILITAS: 'HAK',
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_PEREMPUAN: 'HAK',
  BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_ORANG_LANJUT_USIA: 'HAK',
  BA_PEMULIHAN_HAK: 'HAK',

  // PENAHANAN (20)
  SPRIN_KAP_DAN_BA: 'PENAHANAN',
  SPGAS_KAP: 'PENAHANAN',
  SPRIN_BAWA_LEWAT_KAP: 'PENAHANAN',
  BA_HAK_TSK: 'PENAHANAN',
  SPRIN_LEPAS_KAP_DAN_BA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PELEPASAN_PENANGKAPAN_KELUARGA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENANGKAPAN_KELUARGA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENANGKAPAN_DAN_PENAHANAN_KELUARGA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENAHANAN_KELUARGA: 'PENAHANAN',
  SPRIN_HAN_DAN_BA: 'PENAHANAN',
  MINTA_PANJANG_HAN_40_KN: 'PENAHANAN',
  SPRIN_PANJANG_HAN_40_KN_DAN_BA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PU_KELUARGA: 'PENAHANAN',
  MINTA_PANJANG_HAN_30_KPN1: 'PENAHANAN',
  SPRIN_PANJANG_HAN_30_KPN1_DAN_BA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN1_KELUARGA: 'PENAHANAN',
  MINTA_PANJANG_HAN_30_KPN2: 'PENAHANAN',
  SPRIN_PANJANG_HAN_30_KPN2_DAN_BA: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PERPANJANGAN_HAN_PN2_KELUARGA: 'PENAHANAN',
  SPRIN_KELUAR_HAN: 'PENAHANAN',
  SURAT_KETETAPAN_UANG_JAMINAN_PENANGGUHAN_PENAHANAN: 'PENAHANAN',
  SURAT_KETETAPAN_UANG_TANGGUNGAN_PENANGGUHAN_PENAHANAN: 'PENAHANAN',
  SPRIN_DAN_BA_PENANGGUHAN_PENAHANAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENANGGUHAN_PENAHANAN_KELUARGA: 'PENAHANAN',
  SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENCABUTAN_PENANGGUHAN_KELUARGA: 'PENAHANAN',
  SPRIN_DAN_BA_PENGALIHAN_JENIS_PENAHANAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENGALIHAN_JENIS_PENAHANAN_KELUARGA: 'PENAHANAN',
  SURAT_PERMOHONAN_RAWAT_INAP_TERSANGKA_RS: 'PENAHANAN',
  SPRIN_DAN_BA_PEMBANTARAN_PENAHANAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PEMBANTARAN_PENAHANAN_KELUARGA: 'PENAHANAN',
  SURAT_PENGAMBILAN_TAHANAN_SELESAI_RAWAT_INAP: 'PENAHANAN',
  SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENCABUTAN_PEMBANTARAN_KELUARGA: 'PENAHANAN',
  SPRIN_DAN_BA_PENAHANAN_LANJUTAN: 'PENAHANAN',
  SURAT_PEMBERITAHUAN_PENAHANAN_LANJUTAN_KELUARGA: 'PENAHANAN',
  BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI: 'PENAHANAN',

  // BERKAS PERKARA (6)
  SAMPUL_BERKAS_PERKARA: 'BERKAS_PERKARA',
  PENGANTAR_BP_TAHAP1: 'BERKAS_PERKARA',
  TANDA_TERIMA_TAHAP1: 'BERKAS_PERKARA',
  PENGANTAR_BP_KEMBALI_P19: 'BERKAS_PERKARA',
  TANDA_TERIMA_KEMBALI_P19: 'BERKAS_PERKARA',
  PENGANTAR_TAHAP2: 'BERKAS_PERKARA',
  BERITA_ACARA_PENYERAHAN_TERSANGKA_DAN_BARANG_BUKTI_TAHAP_II: 'BERKAS_PERKARA',

  // PENGHENTIAN PENYIDIKAN (SP3) & KEADILAN RESTORATIF (RJ) (14)
  SP_HENTI_SIDIK: 'PENGHENTIAN',
  TAP_HENTI_SIDIK: 'PENGHENTIAN',
  SPRIN_PENGHENTIAN_PENYIDIKAN: 'PENGHENTIAN',
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN: 'PENGHENTIAN',
  SURAT_PEMBERITAHUAN_PENGHENTIAN_PENYIDIKAN_PU: 'PENGHENTIAN',
  SPRIN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: 'PENGHENTIAN',
  SURAT_KETETAPAN_PENCABUTAN_PENGHENTIAN_PENYIDIKAN: 'PENGHENTIAN',
  SPRIN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: 'PENGHENTIAN',
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_GELAR_BERSAMA_PU: 'PENGHENTIAN',
  SURAT_PEMBERITAHUAN_PENGHENTIAN_SIDIK_GELAR_PU: 'PENGHENTIAN',
  SPRIN_PENGHENTIAN_PENYELIDIKAN_KEADILAN_RESTORATIF: 'PENGHENTIAN',
  SURAT_KETETAPAN_PENGHENTIAN_PENYELIDIKAN_RJ: 'PENGHENTIAN',
  SPRIN_PENGHENTIAN_PENYIDIKAN_KEADILAN_RESTORATIF: 'PENGHENTIAN',
  SURAT_KETETAPAN_PENGHENTIAN_PENYIDIKAN_RJ: 'PENGHENTIAN',
  PEMBERITAHUAN_SP3_KE_KN: 'PENGHENTIAN',
  PERMOHONAN_TAP_HENTI_SIDIK_RJ: 'PENGHENTIAN',
  NOTA_DINAS_PERSETUJUAN_GELAR_RJ: 'PENGHENTIAN',
  NOTA_DINAS_UNDANGAN_GELAR_RJ: 'PENGHENTIAN',
  NOTA_DINAS_PENGIRIMAN_LHGP_RJ: 'PENGHENTIAN',
  LAPORAN_HASIL_GELAR_PERKARA_KHUSUS_RJ: 'PENGHENTIAN',
  LEMBAR_DISPOSISI_KAPOLRES_RJ: 'PENGHENTIAN',
  SARAN_PENDAPAT_ABSEN_GELAR_RJ: 'PENGHENTIAN',
  PERMOHONAN_PENGHENTIAN_CABUT_LP_KORBAN: 'PENGHENTIAN',
  PERMOHONAN_PENGHENTIAN_PERKARA_TSK: 'PENGHENTIAN',
  SURAT_KESEPAKATAN_DAMAI_PARA_PIHAK: 'PENGHENTIAN',
  SURAT_KESEPAKATAN_PENYELESAIAN_PERKARA_RJ: 'PENGHENTIAN'
};

