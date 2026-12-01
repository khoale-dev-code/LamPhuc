import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProjectSelection } from '@/lib/data';
import type { Project, Photo } from '@/lib/projects';
import { HorizontalGallery, type GalleryImage } from '@/components/horizontal-gallery';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

function projectPhotos(project: Project): Photo[] {
  const gallery = Array.isArray(project.images) ? project.images : [];
  const cover = gallery.find(photo => photo.src === project.cover);
  const photos = [{ src: project.cover, alt: cover?.alt || project.title }, ...gallery];
  return photos.filter((photo, index) => photo.src && photos.findIndex(item => item.src === photo.src) === index);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { projects } = await getProjectSelection(slug);
  const project = projects.find(item => item.slug === slug);
  return project ? { title: project.title, description: project.description || undefined } : { title: 'Project not found' };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { projects, demo } = await getProjectSelection(slug);
  const position = projects.findIndex(item => item.slug === slug);
  if (position === -1) notFound();
  const project = projects[position];
  const next = projects.length > 1 ? projects[(position + 1) % projects.length] : undefined;
  const originals = projectPhotos(project);
  // The sample archive is a set of separate reference photographs, each with its own title.
  // Published projects never pull in images from other projects.
  const sampleArchive = demo && originals.length === 1 && projects.length > 1;
  const sources = sampleArchive ? [project, ...projects.filter(item => item.slug !== slug)] : [project];
  const photos: GalleryImage[] = sources.flatMap(item => projectPhotos(item).map(photo => ({
    ...photo,
    caption: item.title,
  }))).filter((photo, index, all) => all.findIndex(item => item.src === photo.src) === index);
  return (
    <main id="main" className="mh-horizontal-detail" data-lenis-prevent="">
      <h1 className="sr-only">{sampleArchive ? 'Sample archive' : project.title}</h1>
      <HorizontalGallery key={slug} storageUrl={process.env.SUPABASE_URL || ''} photos={photos} title={sampleArchive ? 'Sample archive' : project.title}
        next={next ? { href: `/work/${encodeURIComponent(next.slug)}`, title: next.title } : undefined} />
    </main>
  );
}
