import type { SiteSettings } from './site-settings';

export function instagramHandle(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) || url.username || url.password) return '';
    const match = /^\/([a-zA-Z0-9._]{1,30})\/?$/.exec(url.pathname);
    const handle = match?.[1] ?? '';
    const reserved = ['accounts', 'direct', 'explore', 'p', 'reel', 'reels', 'stories', 'about', 'developer', 'web', 'legal'];
    return handle && !reserved.includes(handle.toLowerCase()) ? handle : '';
  } catch { return ''; }
}

export function contactLinks(site: SiteSettings) {
  const handle = instagramHandle(site.instagram);
  const subject = `Photography booking - ${site.brand}`;
  const body = ['Hello,', '', 'I would like to enquire about a photography booking.', '', 'Name:', 'Project type:', 'Preferred date:', 'Location:', 'Estimated budget:', 'Project details:', '', 'Thank you!'].join('\r\n');
  const email = site.gmail_enabled ? site.email : '';
  // Encode all fields separately; no visitor data is transmitted by this page.
  const gmail = email ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : '';
  const mailto = email ? `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : '';
  return { instagram: site.instagram_dm_enabled && handle ? `https://ig.me/m/${encodeURIComponent(handle)}` : '', gmail, mailto };
}
