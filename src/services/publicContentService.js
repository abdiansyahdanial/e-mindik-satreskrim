import { supabase } from '../supabaseClient';

export const CONTENT_BUCKET = 'public-content';
export const DEFAULT_UNITS = [
  ['URBIN_OPS', 'URBIN OPS', 'supporting', 1], ['URIDENT', 'URIDENT', 'supporting', 2], ['URMIN', 'URMIN', 'supporting', 3],
  ['PIDUM', 'PIDUM', 'operational', 1], ['TIPIDTER', 'TIPIDTER', 'operational', 2], ['TIPIDKOR', 'TIPIDKOR', 'operational', 3], ['PPA', 'PPA', 'operational', 4],
].map(([code, name, group_type, display_order]) => ({ code, name, group_type, display_order, status: 'published' }));

const signedUrl = async (path) => {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(CONTENT_BUCKET).createSignedUrl(path, 60 * 60);
  return error ? null : data?.signedUrl || null;
};
const withUrl = async (item, imageKey) => ({ ...item, image_url: await signedUrl(item[imageKey]) });
const sort = (items, dateKey) => [...(items || [])].sort((a, b) =>
  (a.display_order - b.display_order)
  || String(b[dateKey] || '').localeCompare(String(a[dateKey] || ''))
  || String(b.created_at || '').localeCompare(String(a.created_at || ''))
);

export async function getPublicContent() {
  const [gallery, news, units] = await Promise.all([
    supabase.from('public_gallery').select('*').eq('status', 'published').order('display_order').order('activity_date', { ascending: false }),
    supabase.from('public_news').select('*').eq('status', 'published').order('display_order').order('published_date', { ascending: false }).order('created_at', { ascending: false }).limit(6),
    supabase.from('public_organization_units').select('*').eq('status', 'published').order('group_type').order('display_order'),
  ]);
  return {
    gallery: gallery.error ? [] : await Promise.all(sort(gallery.data, 'activity_date').map(x => withUrl(x, 'image_path'))),
    news: news.error ? [] : await Promise.all(sort(news.data, 'published_date').map(x => withUrl(x, 'cover_image_path'))),
    units: units.error || !units.data?.length ? DEFAULT_UNITS : await Promise.all(units.data.map(x => withUrl(x, 'logo_path'))),
  };
}

export async function assertSuperAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Sesi tidak tersedia.');
  const { data, error } = await supabase.from('profiles').select('role,status').eq('id', user.id).maybeSingle();
  if (error || data?.role !== 'super_admin' || data?.status !== 'active') throw new Error('Akses hanya untuk Super Admin.');
  return user;
}

export async function getAdminContent(table) { await assertSuperAdmin(); const { data, error } = await supabase.from(table).select('*').order('display_order'); if (error) throw error; return data || []; }
export async function saveContent(table, record) { await assertSuperAdmin(); const payload = { ...record, updated_at: new Date().toISOString() }; if (table === 'public_organization_units') delete payload.published_at; if ((table === 'public_gallery' || table === 'public_news') && payload.status === 'published' && !payload.published_at) payload.published_at = new Date().toISOString(); const q = payload.id ? supabase.from(table).update(payload).eq('id', payload.id) : supabase.from(table).insert(payload); const { data, error } = await q.select().single(); if (error) throw error; return data; }
export async function deleteContent(table, item) { await assertSuperAdmin(); const { error } = await supabase.from(table).delete().eq('id', item.id); if (error) throw error; const path = item.image_path || item.cover_image_path || item.logo_path; if (path) await supabase.storage.from(CONTENT_BUCKET).remove([path]); }
export async function uploadPublicImage(file, folder = 'images') { await assertSuperAdmin(); if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Gunakan gambar JPEG, PNG, atau WebP.'); if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran gambar maksimum 5 MB.'); const ext = file.name.split('.').pop().toLowerCase(); const path = `${folder}/${crypto.randomUUID()}.${ext}`; const { error } = await supabase.storage.from(CONTENT_BUCKET).upload(path, file, { contentType: file.type, upsert: false }); if (error) throw error; return path; }
