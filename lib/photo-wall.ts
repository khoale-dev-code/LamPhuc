import type { Project } from './projects';

export type WallPhoto = { src: string; alt: string; slug: string; title: string; key: string };

/** Interleave projects rather than exhausting one shoot at a time. */
export function buildPhotoWall(projects: Project[]): WallPhoto[] {
  const queues = projects.map(project => {
    const seen = new Set<string>();
    const candidates = [{ src: project.cover, alt: project.title }, ...(Array.isArray(project.images) ? project.images : [])];
    return candidates.flatMap(photo => {
      if (!photo || typeof photo.src !== 'string') return [];
      const src = photo.src.trim();
      if (!src || seen.has(src) || !(/^https?:\/\//i.test(src) || /^\/(?!\/)/.test(src))) return [];
      seen.add(src);
      return [{ src, alt: photo.alt || project.title, slug: project.slug, title: project.title, key: `${project.slug}:${src}` }];
    });
  });
  const result: WallPhoto[] = [];
  const max = queues.reduce((n, queue) => Math.max(n, queue.length), 0);
  for (let i = 0; i < max; i++) {
    for (const queue of queues) if (queue[i]) result.push(queue[i]);
  }
  return result;
}
