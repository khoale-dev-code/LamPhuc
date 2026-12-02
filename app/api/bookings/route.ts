import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateBooking } from '@/lib/booking-validation';
import { bookingEmailConfigured, notifyBooking } from '@/lib/booking-email';
export const runtime = 'nodejs';
const respond = (error: string, status: number) => NextResponse.json({ error }, { status });
export async function POST(request: Request) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key)
    return respond('Online booking is not configured. Please use Instagram.', 503);
  if (!request.headers.get('content-type')?.includes('application/json'))
    return respond('Expected JSON.', 415);
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respond('Origin not allowed.', 403);
  const reader = request.body?.getReader();
  if (!reader)
    return respond('Invalid request.', 400);
  let size = 0;
  const decoder = new TextDecoder();
  let raw = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done)
        break;
      size += value.byteLength;
      if (size > 16000) {
        await reader.cancel();
        return respond('Request too large.', 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  }
  catch {
    return respond('Invalid request.', 400);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  }
  catch {
    return respond('Invalid request.', 400);
  }
  const booking = validateBooking(data);
  if (!booking)
    return respond('Please check all fields.', 400);
  try {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: saved, error } = await client.from('bookings')
      .insert({ ...booking, email_notification: bookingEmailConfigured() ? 'pending' : 'not_configured' })
      .select('id').single();
    if (error || !saved) throw error || new Error('Booking insert failed');
    // The enquiry is already committed. Never report an email failure as a failed booking.
    try {
      const notification = await notifyBooking(saved.id, booking);
      const { error: notifyError } = await client.from('bookings').update({ email_notification: notification }).eq('id', saved.id);
      if (notifyError) console.warn('Could not record booking email status');
    } catch {
      console.warn('Booking saved, but notification status could not be recorded');
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  catch (error) {
    console.error('Booking insert failed', error instanceof Error ? error.name : 'Database error');
    return respond('Could not send inquiry. Please try again or use Instagram.', 500);
  }
}
