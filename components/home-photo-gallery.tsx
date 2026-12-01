'use client';

import { useEffect, useRef, useState } from 'react';
import type { WallPhoto } from '@/lib/photo-wall';
import { MasonryWall } from './masonry-wall';
import { PortfolioPhoto } from './portfolio-photo';

export function HomePhotoGallery({ photos, storageUrl = '' }: { photos: WallPhoto[]; storageUrl?:string }) {
  const [active, setActive] = useState<WallPhoto | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !active) return;
    if (!element.open) element.showModal();
    closeButton.current?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    const element = dialog.current;
    return () => { if (element?.open) element.close(); };
  }, []);

  function close() { dialog.current?.close(); }

  return <>
    <MasonryWall few={photos.length < 7}>
      {photos.map((photo, i) => <figure key={photo.key} className="fp-wall-item">
        <button type="button" className="fp-home-photo-open" aria-haspopup="dialog"
          aria-label={`Enlarge photograph: ${photo.alt}`}
          onClick={event => { opener.current = event.currentTarget; setActive(photo); }}>
          <PortfolioPhoto src={photo.src} alt={photo.alt} storageUrl={storageUrl} eager={i<6} priority={i===0} />
        </button>
        <figcaption><span>{photo.title}</span><span aria-hidden="true">＋</span></figcaption>
      </figure>)}
    </MasonryWall>
    <dialog ref={dialog} className="fp-home-lightbox" aria-label="Full size photograph"
      data-lenis-prevent="" onClose={() => {
        if (dialog.current?.open) return;
        setActive(null);
        opener.current?.focus({ preventScroll: true });
        opener.current = null;
      }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      {active && <div className="fp-home-lightbox-frame">
        <img src={active.src} alt={active.alt} draggable={false} />
        <button ref={closeButton} type="button" className="fp-home-lightbox-close"
          aria-label="Close photograph" onClick={close}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </div>}
    </dialog>
  </>;
}
