import type { ReactNode } from 'react';
import type { SiteSettings } from '@/lib/site-settings';
import { contactLinks } from '@/lib/contact-links';

export function ContactChannels({ site, booking }: { site: SiteSettings; booking: ReactNode }) {
  const links = contactLinks(site);
  const hasDirect = Boolean(links.instagram || links.gmail);
  if (!booking && !hasDirect) return null;
  return <section className="fp-contact-channels" aria-label="Booking and direct contact">
    <p className="fp-channels-eyebrow">GET IN TOUCH</p>
    {booking}
    {hasDirect && <>
      {booking && <p className="fp-channels-divider"><span>or contact directly</span></p>}
      <div className="fp-channels-grid" data-single={!(links.instagram && links.gmail)}>
        {links.instagram && <div className="fp-channel">
          <a className="fp-channel-main" href={links.instagram} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg>
            <strong>Instagram</strong><span>Direct message</span>
          </a>
          <a className="fp-channel-fallback" href={site.instagram} target="_blank" rel="noopener noreferrer">Open profile</a>
        </div>}
        {links.gmail && <div className="fp-channel">
          <a className="fp-channel-main" href={links.gmail} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><path d="m3 6 9 7 9-7"/></svg>
            <strong>Gmail</strong><span>Compose an email</span>
          </a>
          <a className="fp-channel-fallback" href={links.mailto}>Open email app</a>
        </div>}
      </div>
      <p className="fp-channels-note">Choose the way you prefer to get in touch.</p>
    </>}
  </section>;
}
