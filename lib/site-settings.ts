export type SiteSettings = {
  brand: string; photographer: string; location: string; email: string;
  instagram: string; behance: string; contact_note: string; columns: number;
};
export const SITE_COLUMNS = 'brand,photographer,location,email,instagram,behance,contact_note,columns' as const;
export const defaultSite: SiteSettings = {
  brand: 'FUCCCNGUYN', photographer: 'Lâm Phúc', location: 'Saigon, Vietnam', email: '',
  instagram: 'https://www.instagram.com/fucccnguyn/', behance: 'https://www.behance.net/lmphcnguyn',
  contact_note: 'Portfolio and booking enquiries welcome.', columns: 4,
};
export function socialUrl(value: string, host: string): string {
  try { const url = new URL(value); return url.protocol === 'https:' && (url.hostname === host || url.hostname === `www.${host}`) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function cleanSite(value: Partial<SiteSettings>): SiteSettings {
  const str = (v: unknown, fallback: string, max: number) => typeof v === 'string' ? v.trim().slice(0, max) || fallback : fallback;
  const email = str(value.email, '', 254);
  return { brand: str(value.brand,defaultSite.brand,40), photographer: str(value.photographer,defaultSite.photographer,100), location: str(value.location,'',100),
    email: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : '',
    instagram: socialUrl(str(value.instagram,defaultSite.instagram,500),'instagram.com') || defaultSite.instagram,
    behance: socialUrl(str(value.behance,defaultSite.behance,500),'behance.net') || defaultSite.behance,
    contact_note: str(value.contact_note,'',500), columns: [3,4,5].includes(Number(value.columns)) ? Number(value.columns) : 4 };
}
