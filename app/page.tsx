import Link from 'next/link';
import { getPortfolio } from '@/lib/data';
import { getHomeSettings } from '@/lib/home-data';
import { PortfolioIntro } from '@/components/portfolio-intro';
import { HomePhotoGallery } from '@/components/home-photo-gallery';
import { buildPhotoWall } from '@/lib/photo-wall';
import './photo-wall.css';
import './home-lightbox.css';
import './intro-return.css';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [{ projects, demo, unavailable }, { settings, image }] = await Promise.all([getPortfolio(), getHomeSettings()]);
  const cover = projects.find(p => p.slug === 'sample-playback') ?? projects[0];
  const photos = buildPhotoWall(projects);
  return <main id="main">
    <PortfolioIntro settings={settings} image={image || cover?.cover} storageUrl={process.env.SUPABASE_URL || ""} />
    <noscript><style>{"body:has(.fp-intro) .fp3-header{opacity:1!important;visibility:visible!important;transform:none!important;pointer-events:auto!important}"}</style></noscript>
    <section id="photo-wall" className="fp-photo-home" aria-label="Photographic archive" tabIndex={-1}>
    <h2 className="sr-only">Photographic archive</h2>
    {photos.length ? <HomePhotoGallery photos={photos} storageUrl={process.env.SUPABASE_URL||''} /> : <section className="fp-wall-empty">
      <p>{unavailable ? 'The portfolio is temporarily unavailable.' : 'New work coming soon.'}</p>
      <Link href="/contact">contact ↗</Link>
    </section>}
    {demo && photos.length > 0 && <p className="fp-wall-credit">Sample archive · reference images</p>}
    </section>
  </main>;
}
