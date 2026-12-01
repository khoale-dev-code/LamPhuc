'use client';
import { useState, type FormEvent } from 'react';
import { profile } from '@/lib/projects';
import { Arrow } from './chrome';
export function Booking({ enabled }: {
  enabled: boolean;
}) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending')
      return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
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
    }
  }
  return <section id="booking" className="booking-section">
    <div className="shell booking-grid">
      <div data-reveal>
        <p className="micro">03 / Inquiries</p>
        <h2>Let’s make<br />something<span className="outline">.</span>
        </h2>
        <p className="booking-copy">Have an idea, a campaign or a story in mind? Tell me about your project.</p>
        <a className="text-link" href={profile.instagram} target="_blank" rel="noreferrer">DM on Instagram <Arrow diagonal />
        </a>
      </div>
      <div>{enabled ? <form className="booking-form" onSubmit={submit}>
        <div className="form-row">
          <label>Your name<input name="name" required maxLength={100} autoComplete="name" placeholder="Full name" />
          </label>
          <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" />
          </label>
        </div>
        <div className="form-row">
          <label>Project type<select name="kind" required defaultValue="">
            <option value="" disabled>Select one</option>{['Fashion', 'Portrait', 'Editorial', 'Lifestyle', 'Other'].map(x => <option key={x}>{x}</option>)}</select>
          </label>
          <label>Preferred date (optional)<input name="date" type="date" />
          </label>
        </div>
        <label>Tell me more<textarea name="message" required minLength={10} maxLength={2000} rows={4} placeholder="Concept, location, timeline…" />
        </label>
        <div className="honeypot" aria-hidden="true">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <p className="form-note">Your details are used to respond to your inquiry.</p>
        <button className="button button-light" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send inquiry'} <Arrow diagonal />
        </button>
        <p role="status" aria-live="polite">{message}</p>
      </form> : <div className="booking-offline">
        <p className="micro">Direct contact</p>
        <p>Share your shoot concept, preferred date and location directly via Instagram.</p>
        <a className="button button-light" href={profile.instagram} target="_blank" rel="noreferrer">Start a conversation <Arrow diagonal />
        </a>
        <p className="form-note">Online inquiry form is not connected yet.</p>
      </div>}</div>
    </div>
  </section>;
}
