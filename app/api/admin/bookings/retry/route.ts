import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { bookingEmailConfigured, notifyBookingDetailed } from '@/lib/booking-email';
import type { BookingInput } from '@/lib/booking-validation';
export const runtime = 'nodejs';
const reply = (reason: string, status: number, state?: string) => NextResponse.json({reason,state},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply('forbidden',403);
  const token = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return reply('unauthorized',401);
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return reply('server_config',503);
  try {
    const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError} = await db.auth.getUser(token);
    if (authError || !user) return reply('unauthorized',401);
    const {data:admin,error:adminError} = await db.from('portfolio_admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if (adminError) return reply('database_error',503);
    if (!admin) return reply('forbidden',403);
    const id = new URL(request.url).searchParams.get('id') ?? '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return reply('invalid_id',400);
    if (!bookingEmailConfigured()) return reply('missing_config',503,'not_configured');
    // Atomic claim prevents two admins from sending the same enquiry concurrently.
    const {data:row,error:claimError} = await db.from('bookings').update({email_notification:'pending'})
      .eq('id',id).in('email_notification',['failed','not_sent','not_configured'])
      .select('name,email,kind,date,message').maybeSingle();
    if (claimError) return reply('database_error',503);
    if (!row) return reply('not_retryable',409);
    const result = await notifyBookingDetailed(id,row as BookingInput);
    const {data:saved,error:saveError} = await db.from('bookings').update({email_notification:result.state}).eq('id',id).eq('email_notification','pending').select('id').maybeSingle();
    if (saveError || !saved) return reply('status_unconfirmed',503);
    return reply(result.reason,result.state==='accepted'?200:502,result.state);
  } catch { return reply('server_error',503); }
}
