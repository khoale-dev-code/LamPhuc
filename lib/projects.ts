export type Category = string;
export type Photo = { src: string; alt: string };
export type Project = {
  slug: string;
  title: string;
  category: Category;
  cover: string;
  description: string;
  images: Photo[];
  sort_order: number;
};
export const categories = ['All', 'Fashion', 'Portrait', 'Editorial', 'Lifestyle'] as const;

// Reference photographs supplied for the layout preview, not verified client work.
const samples: { slug: string; title: string; category: Category; alt: string }[] = [
  { slug: 'sample-open-air', title: 'Open Air', category: 'Lifestyle', alt: 'Low-angle group portrait against a blue sky' },
  { slug: 'sample-ensemble', title: 'Ensemble', category: 'Editorial', alt: 'Studio group portrait with tailored outfits and sunglasses' },
  { slug: 'sample-outside', title: 'Outside', category: 'Fashion', alt: 'Fashion portrait beside a chain-link fence' },
  { slug: 'sample-playback', title: 'Playback', category: 'Portrait', alt: 'Portrait with a camcorder against a blue backdrop' },
  { slug: 'sample-pop', title: 'Pop', category: 'Portrait', alt: 'Wide-angle portrait in a dark hoodie with a lollipop' },
];
export const demoProjects: Project[] = samples.map(({ slug, title, category, alt }, i) => {
  const cover = `/images/gallery-v3/sample-${String(i + 1).padStart(2, '0')}.png`;
  return { slug, title, category, cover, description: '', images: [{ src: cover, alt }], sort_order: i };
});
export const profile = { name: 'Lâm Phúc', instagram: 'https://www.instagram.com/fucccnguyn/', behance: 'https://www.behance.net/lmphcnguyn', location: 'Saigon, Vietnam' };
