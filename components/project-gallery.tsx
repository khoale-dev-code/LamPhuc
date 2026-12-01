'use client';

import { useEffect, useRef, useState } from 'react';
import type { Photo as PhotoData } from '@/lib/projects';
import { Photo } from './photo';

export function ProjectGallery({ photos, title }: { photos: PhotoData[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = index !== null;
  const active = index === null ? null : photos[index];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (isOpen && !element.open) element.showModal();
    if (!isOpen && element.open) element.close();
  }, [isOpen]);

  function move(step: number) {
    setIndex(current => current === null ? null : (current + step + photos.length) % photos.length);
  }

  return (
    <>
      <div className="detail-gallery">
        {photos.map((photo, i) => (
          <figure key={`${photo.src}-${i}`} data-reveal>
            <button className="gallery-frame" data-photo-motion type="button" onClick={() => setIndex(i)} aria-label={`View full image ${i + 1}: ${photo.alt || title}`}>
              <Photo src={photo.src} alt={photo.alt || title} priority={i === 0} />
            </button>
            <figcaption><span>{String(i + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span><button type="button" onClick={() => setIndex(i)}>View full image ↗</button></figcaption>
          </figure>
        ))}
      </div>
      <dialog ref={dialog} className="photo-viewer" aria-label={`${title} image viewer`} data-lenis-prevent onClose={() => setIndex(null)} onKeyDown={event => {
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
        if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
      }}>
        {active && (
          <div className="viewer-layout">
            <div className="viewer-top"><span>{title}</span><button type="button" onClick={() => dialog.current?.close()} aria-label="Close image viewer">Close ×</button></div>
            <div className="viewer-image"><img src={active.src} alt={active.alt || title} /></div>
            <div className="viewer-controls">
              <button type="button" onClick={() => move(-1)} disabled={photos.length < 2} aria-label="Previous image">← Prev</button>
              <span aria-live="polite">{(index ?? 0) + 1} / {photos.length}</span>
              <button type="button" onClick={() => move(1)} disabled={photos.length < 2} aria-label="Next image">Next →</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
