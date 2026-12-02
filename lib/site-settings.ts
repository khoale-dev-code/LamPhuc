export type SiteSettings = {
  brand: string; photographer: string; location: string; email: string;
  instagram: string; behance: string; contact_note: string; columns: number;
  booking_form_enabled: boolean; instagram_dm_enabled: boolean; gmail_enabled: boolean;
};
export const SITE_COLUMNS = 'brand,photographer,location,email,instagram,behance,contact_note,columns,booking_form_enabled,instagram_dm_enabled,gmail_enabled' as const;
export const defaultSite: SiteSettings = {
  brand: 'FUCCCNGUYN', photographer: 'Lâm Phúc', location: 'Saigon, Vietnam', email: '',
  instagram: 'https://www.instagram.com/fucccnguyn/', behance: 'https://www.behance.net/lmphcnguyn',
  contact_note: 'Portfolio and booking enquiries welcome.', columns: 4,
  booking_form_enabled: true, instagram_dm_enabled: true, gmail_enabled: true,
};
export function socialUrl(value: string, host: string): string {
  try { const url = new URL(value); return url.protocol === 'https:' && (url.hostname === host || url.hostname === `www.${host}`) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function cleanSite(value: Partial<SiteSettings>): SiteSettings {
  const str = (v: unknown, fallback: string, max: number) => typeof v === 'string' ? v.trim().slice(0, max) || fallback : fallback;
  const email = str(value.email, '', 254);
  return { brand: str(value.brand,defaultSite.brand,40), photographer: str(value.photographer,defaultSite.photographer,100), location: str(value.location,'',100),
    email: /^[a-zA-Z0-9.!#$%&\x27*+\/=^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email) ? email : '',
    instagram: socialUrl(str(value.instagram,defaultSite.instagram,500),'instagram.com') || defaultSite.instagram,
    behance: socialUrl(str(value.behance,defaultSite.behance,500),'behance.net') || defaultSite.behance,
    contact_note: str(value.contact_note,'',500), columns: [3,4,5].includes(Number(value.columns)) ? Number(value.columns) : 4,
    booking_form_enabled: value.booking_form_enabled !== false, instagram_dm_enabled: value.instagram_dm_enabled !== false, gmail_enabled: value.gmail_enabled !== false };
}
