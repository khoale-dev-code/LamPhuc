const types = ['Fashion', 'Portrait', 'Editorial', 'Lifestyle', 'Other'];
export type BookingInput = {
  name: string;
  email: string;
  kind: string;
  date: string | null;
  message: string;
};
export function validateBooking(value: unknown): BookingInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return null;
  const data = value as Record<string, unknown>;
  if (data.website)
    return null;
  const field = (key: string) => typeof data[key] === 'string' ? (data[key] as string).trim() : '';
  const name = field('name'), email = field('email'), kind = field('kind'), date = field('date'), message = field('message');
  if (!name || name.length > 100 || email.length > 254 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) || !types.includes(kind) || message.length < 10 || message.length > 2000)
    return null;
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      return null;
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date || date < '1900-01-01')
      return null;
  }
  return { name, email, kind, date: date || null, message };
}
