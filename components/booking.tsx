'use client';
import { useRef, useState, type FormEvent } from 'react';
import { profile } from '@/lib/projects';
export function Booking({ enabled }: {
  enabled: boolean;
}) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const submitting = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current)
      return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    submitting.current = true;
    setStatus('sending');
    setMessage('');
    try {
      const response = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || 'Unable to send.');
      form.reset();
      setStatus('sent');
      setMessage('Your inquiry has been received. Thank you.');
    }
    catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      submitting.current = false;
    }
  }
  return <section id="booking" className="booking-section">
    <div className="shell booking-grid">
      <div data-reveal>
        <p className="micro">03 / Inquiries</p>
        <h2>Let’s make<br />something<span className="outline">.</span>
        </h2>
        <p className="booking-copy">Have an idea, a campaign or a story in mind? Tell me about your project.</p>
        <a className="text-link" href={profile.instagram} target="_blank" rel="noreferrer">DM on Instagram
        </a>
      </div>
      <div>{enabled ? <form className="booking-form" onSubmit={submit} aria-busy={status === 'sending'}>
        <div className="form-row">
          <label>Your name<input name="name" disabled={status === 'sending'} required maxLength={100} autoComplete="name" placeholder="Full name" />
          </label>
          <label>Email<input name="email" disabled={status === 'sending'} type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" />
          </label>
        </div>
        <div className="form-row">
          <label>Project type<select name="kind" disabled={status === 'sending'} required defaultValue="">
            <option value="" disabled>Select one</option>{['Fashion', 'Portrait', 'Editorial', 'Lifestyle', 'Other'].map(x => <option key={x}>{x}</option>)}</select>
          </label>
          <label>Preferred date (optional)<input name="date" disabled={status === 'sending'} type="date" />
          </label>
        </div>
        <label>Tell me more<textarea name="message" disabled={status === 'sending'} required minLength={10} maxLength={2000} rows={4} placeholder="Concept, location, timeline…" />
        </label>
        <div className="honeypot" aria-hidden="true">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <p className="form-note">Your details are stored to manage your enquiry and may be emailed to the photographer.</p>
        <button type="submit" className="button button-light" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send inquiry'}
        </button>
        <p role="status" aria-live="polite" aria-atomic="true" data-result={status}>{message}</p>
      </form> : <div className="booking-offline">
        <p className="micro">Direct contact</p>
        <p>Share your shoot concept, preferred date and location directly via Instagram.</p>
        <a className="button button-light" href={profile.instagram} target="_blank" rel="noreferrer">Start a conversation
        </a>
        <p className="form-note">Online inquiry form is not connected yet.</p>
      </div>}</div>
    </div>
  </section>;
}
