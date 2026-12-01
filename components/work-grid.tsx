'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { Project } from '@/lib/projects';
import { MotionScope } from './motion';
import { Photo } from './photo';

gsap.registerPlugin(useGSAP);

function HoverPreview({ project }: { project: Project }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: .22, ease: 'power2.out' });
    gsap.fromTo('.mh-preview-content', { y: 18 }, { y: 0, duration: .36, ease: 'power3.out' });
  }, { scope: root, dependencies: [project.slug], revertOnUpdate: true });
  return createPortal(<div ref={root} className="mh-preview" aria-hidden="true">
    <div className="mh-preview-content">
      <h2>{project.title}</h2>
      <Photo src={project.cover} alt="" priority />
    </div>
  </div>, document.body);
}

export function WorkGrid({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState<string | null>(null);
  const preview = projects.find(project => project.slug === active);
  const revision = projects.map(project => project.slug).join(',');
  useEffect(() => { setActive(null); }, [revision]);
  useEffect(() => {
    if (!active) return;
    const close = () => setActive(null);
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('blur', close);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('blur', close);
      window.removeEventListener('keydown', key);
    };
  }, [active]);
  const dismiss = (slug: string) => setActive(current => current === slug ? null : current);
  return <MotionScope revision={revision}>
    <div className="mh-feed">
      {projects.map((project, index) => <figure key={project.slug} className="mh-frame" data-reveal>
        <Link href={`/work/${encodeURIComponent(project.slug)}`} aria-label={`View ${project.title}`} className="mh-photo-link"
          onPointerEnter={event => {
            if (event.pointerType === 'mouse' && matchMedia('(hover: hover) and (pointer: fine)').matches) setActive(project.slug);
          }}
          onPointerLeave={() => dismiss(project.slug)} onBlur={() => dismiss(project.slug)} onClick={() => setActive(null)}>
          <div className="mh-photo" data-photo-motion>
            <Photo src={project.cover} alt={project.images.find(photo => photo.src === project.cover)?.alt || project.title} priority={index < 2} />
          </div>
          <span className="mh-caption">{project.title}</span>
        </Link>
      </figure>)}
      {!projects.length && <p className="mh-demo">No projects in this selection.</p>}
    </div>
    {preview && <HoverPreview key={preview.slug} project={preview} />}
  </MotionScope>;
}
