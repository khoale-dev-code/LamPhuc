import type { Metadata } from 'next';
import { AdminPanel } from '@/components/admin-panel';
import './admin.css';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title:'Portfolio Studio',robots:{index:false,follow:false}};
function isPublicKey(key: string): boolean {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    const parts = key.split('.');
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role === 'anon';
  } catch { return false; }
}
export default function AdminPage() {
  const url=process.env.SUPABASE_URL;
  const key=process.env.SUPABASE_PUBLISHABLE_KEY;
  return <main id="main" className="cms" data-lenis-prevent="">
    {url && key && isPublicKey(key) ? <AdminPanel url={url} publishableKey={key} /> : <section className="cms-login"><h1>Portfolio Studio</h1><p>Chưa kết nối Supabase hoặc publishable key không hợp lệ. Cấu hình SUPABASE_URL và SUPABASE_PUBLISHABLE_KEY (publishable/anon key, không dùng secret key) trong .env.local rồi khởi động lại Next.js.</p><a href="/work">← Về portfolio</a></section>}
  </main>;
}
