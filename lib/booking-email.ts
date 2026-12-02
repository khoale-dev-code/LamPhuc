import type { BookingInput } from './booking-validation';

export type NotificationState = 'not_configured' | 'accepted' | 'failed';
export function bookingEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.BOOKING_EMAIL_FROM?.trim() && process.env.BOOKING_EMAIL_TO?.trim());
}

// Called only by the server route, after the enquiry is committed.
export async function notifyBooking(id: string, booking: BookingInput): Promise<NotificationState> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.BOOKING_EMAIL_FROM?.trim();
  const to = process.env.BOOKING_EMAIL_TO?.trim();
  if (!key || !from || !to) return 'not_configured';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `fotolp-booking-${id}` },
      body: JSON.stringify({
        from, to: [to], reply_to: booking.email,
        subject: 'FotoLP - New booking enquiry',
        text: [ 'A new enquiry has been saved in your FotoLP Booking Inbox.', '',
          `Name: ${booking.name}`, `Email: ${booking.email}`, `Project: ${booking.kind}`,
          `Preferred date: ${booking.date || 'Not specified'}`, '', booking.message, '',
          `Reference: ${id}`, 'Open your FotoLP website /admin to manage this enquiry.' ].join('\n'),
      }),
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.warn('Booking notification rejected', response.status);
      return 'failed';
    }
    return 'accepted'; // Provider acceptance is not a delivery receipt.
  } catch {
    console.warn('Booking notification request failed or timed out');
    return 'failed';
  }
}
