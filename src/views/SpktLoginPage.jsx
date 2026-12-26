import React, { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Mail, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { isSpktRole } from '../utils/rbacHelper';
import polresLogo from '../assets/logo-polres-kolaka-timur.webp';
import spktLogo from '../assets/logo-spkt.webp';
import satreskrimLogo from '../assets/logo-satreskrim-spkt.webp';
import './SpktLoginPage.css';

export default function SpktLoginPage({ onLoginSuccess, onBackHome, onOpenPersonnelLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const signOutQuietly = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.warn('SPKT sign-out notice:', error);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Silakan masukkan email dan kata sandi.');
      return;
    }

    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (authError) throw authError;

      const authUser = authData?.user;
      if (!authUser) throw new Error('LOGIN_FAILED');

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();
      if (profileError || !profile) {
        await signOutQuietly();
        setErrorMessage('Profil akun tidak dapat diverifikasi. Silakan hubungi administrator.');
        return;
      }

      if (profile.status !== 'active') {
        await signOutQuietly();
        setErrorMessage('Akun Anda belum aktif atau belum disetujui oleh administrator.');
        return;
      }

      if (!isSpktRole(profile.role)) {
        await signOutQuietly();
        setErrorMessage('Akun ini tidak memiliki akses Portal Input Dumas SPKT. Gunakan Portal Personel.');
        return;
      }

      const userMeta = authUser.user_metadata || {};
      onLoginSuccess({
        user: authUser,
        profile: {
          ...profile,
          id: authUser.id,
          email: authUser.email,
          nama: profile.full_name || profile.nama || userMeta.nama || authUser.email.split('@')[0],
          pangkat: profile.pangkat || userMeta.pangkat || '-',
          nrp: profile.rank_nrp || profile.nrp || userMeta.nrp || '-',
          jabatan: profile.jabatan || profile.position || userMeta.jabatan || 'Petugas Loket SPKT',
          satker: profile.satker || userMeta.satker || 'Satreskrim Polres Kolaka Timur',
          unit: profile.unit || userMeta.unit || '',
          phone: profile.phone || profile.no_hp || userMeta.phone || userMeta.no_hp || '',
          role: profile.role,
          status: 'active'
        },
        role: profile.role,
        status: 'active'
      });
    } catch (error) {
      console.error('SPKT login error:', error);
      const rawMessage = String(error?.message || '').toLowerCase();
      setErrorMessage(
        rawMessage.includes('network') || rawMessage.includes('fetch') || rawMessage.includes('timeout')
          ? 'Gangguan koneksi jaringan. Silakan periksa internet Anda dan coba kembali.'
          : 'Email atau kata sandi tidak cocok.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="spkt-login-page">
      <div className="spkt-login-wrap">
        <header className="spkt-login-top">
          <div className="spkt-login-brand">
            <img src={polresLogo} alt="Lambang Polres Kolaka Timur" width="44" height="60" />
            <div><strong>Polres Kolaka Timur</strong><small>Sentra Pelayanan Kepolisian Terpadu</small></div>
          </div>
          <button className="spkt-login-nav" type="button" onClick={onBackHome}>← Beranda</button>
        </header>

        <main className="spkt-login-layout">
          <section className="spkt-login-card" aria-labelledby="spkt-login-title">
            <header className="spkt-login-card-header">
              <div className="spkt-login-marks">
                <img src={spktLogo} alt="Lambang Sentra Pelayanan Kepolisian Terpadu" width="76" height="100" />
                <img src={satreskrimLogo} alt="Logo Satreskrim Polres Kolaka Timur" width="76" height="100" />
              </div>
              <p>Akses Petugas SPKT</p>
              <h1 id="spkt-login-title">Portal Input Dumas</h1>
              <span>masuk untuk membuka formulir Input Dumas.</span>
            </header>

            <form onSubmit={handleSubmit} noValidate>
              <div className="spkt-login-field">
                <label htmlFor="spkt-email">email</label>
                <div className="spkt-login-control">
                  <Mail aria-hidden="true" size={16} />
                  <input id="spkt-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Masukkan email" autoComplete="email" spellCheck="false" disabled={loading} required />
                </div>
              </div>
              <div className="spkt-login-field">
                <label htmlFor="spkt-password">Kata sandi</label>
                <div className="spkt-login-control spkt-login-password">
                  <LockKeyhole aria-hidden="true" size={16} />
                  <input id="spkt-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" autoComplete="current-password" disabled={loading} required />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-controls="spkt-password" aria-pressed={showPassword} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} disabled={loading}>
                    {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                  </button>
                </div>
              </div>
              <button className="spkt-login-submit" type="submit" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" aria-hidden="true" size={17} /> : <LogIn aria-hidden="true" size={17} />}
                <span>{loading ? 'Memverifikasi akses…' : 'Masuk ke Portal SPKT'}</span>
              </button>
              <p className="spkt-login-status" role="alert" aria-live="assertive">{errorMessage}</p>
            </form>
          </section>
        </main>

        <footer className="spkt-login-bottom"><span>SPKT · Polres Kolaka Timur</span><button type="button" onClick={onOpenPersonnelLogin}>Masuk Portal Personel →</button></footer>
      </div>
    </div>
  );
}
