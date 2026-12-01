'use client';

import { useEffect, useRef, useState } from 'react';
import type { Photo as PhotoData } from '@/lib/projects';
import Lenis from 'lenis';
import gsap from 'gsap';

export type GalleryImage = PhotoData & { caption: string };
type Props = { photos: GalleryImage[]; title: string; next?: { href: string; title: string } };

export function HorizontalGallery({ photos, title }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const engine = useRef<Lenis | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const active = index === null ? undefined : photos[index];

  useEffect(() => {
    const wrapper = rail.current;
    const content = track.current;
    if (!wrapper || !content) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let tick: ((seconds: number) => void) | undefined;
    let resize: ResizeObserver | undefined;
    let fallback = false;
    let intro: gsap.core.Tween | undefined;

    // Native horizontal gestures remain available if motion is reduced or Lenis fails.
    const nativeWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || !event.cancelable || wrapper.scrollWidth <= wrapper.clientWidth) return;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? wrapper.clientWidth : 1;
      wrapper.scrollLeft += event.deltaY * unit;
    };
    const clean = () => {
      if (tick) gsap.ticker.remove(tick);
      tick = undefined;
      resize?.disconnect();
      resize = undefined;
      intro?.kill();
      gsap.set(content, { clearProps: 'opacity' });
      engine.current?.destroy();
      engine.current = null;
      if (fallback) wrapper.removeEventListener('wheel', nativeWheel);
      fallback = false;
    };
    const configure = () => {
      clean();
      wrapper.dataset.detailScroll = 'native';
      wrapper.dataset.detailScrollReason = preference.matches ? 'reduced-motion' : 'initializing';
      if (!preference.matches) {
        try {
          const lenis = new Lenis({ wrapper, content, eventsTarget: wrapper,
            orientation: 'horizontal', gestureOrientation: 'both',
            smoothWheel: true, syncTouch: false, autoRaf: false,
            lerp: 0.075, wheelMultiplier: 1, autoResize: true,
            overscroll: true, infinite: false });
          engine.current = lenis;
          tick = seconds => lenis.raf(seconds * 1000);
          gsap.ticker.add(tick);
          if (typeof ResizeObserver !== 'undefined') {
            resize = new ResizeObserver(() => lenis.resize());
            resize.observe(content);
            resize.observe(wrapper);
          }
          wrapper.dataset.detailScroll = 'lenis-horizontal';
          wrapper.dataset.detailScrollReason = 'ready';
          // Fade only on initial entry, not while a visitor inspects photographs.
          intro = gsap.fromTo(content, { opacity: 0.72 }, { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' });
          return;
        } catch (error) {
          clean();
          wrapper.dataset.detailScrollReason = 'init-error';
          console.error('[FotoLP] Horizontal Lenis initialization failed:', error);
        }
      }
      wrapper.addEventListener('wheel', nativeWheel, { passive: false });
      fallback = true;
    };
    const onMenuChange = () => {
      if (document.querySelector('.mh-full-menu[open]')) {
        engine.current?.scrollTo(wrapper.scrollLeft, { immediate: true, force: true });
      }
    };
    configure();
    document.addEventListener('fotolp:menu-change', onMenuChange);
    preference.addEventListener('change', configure);
    return () => {
      document.removeEventListener('fotolp:menu-change', onMenuChange);
      preference.removeEventListener('change', configure);
      clean();
      delete wrapper.dataset.detailScroll;
      delete wrapper.dataset.detailScrollReason;
    };
  }, []);

  function settleScroll() {
    if (rail.current) engine.current?.scrollTo(rail.current.scrollLeft, { immediate: true, force: true });
  }

  useEffect(() => {
    const element = dialog.current;
    if (!element || !active) return;
    if (!element.open) element.showModal();
    closeButton.current?.focus({ preventScroll: true });
    const stage = element.querySelector('.mh-lightbox-stage');
    if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(stage, { opacity: 0, scale: 0.985 },
      { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out', clearProps: 'opacity,transform' });
    return () => { tween.kill(); gsap.set(stage, { clearProps: 'opacity,transform' }); };
  }, [active]);

  function shift(direction: number) {
    const element = rail.current;
    if (!element) return;
    const target = Math.max(0, Math.min(element.scrollWidth - element.clientWidth, element.scrollLeft + direction * element.clientWidth * 0.85));
    if (engine.current) engine.current.scrollTo(target);
    else element.scrollLeft = target;
  }
  function move(direction: number) {
    setIndex(current => current === null ? null : Math.max(0, Math.min(photos.length - 1, current + direction)));
  }
  function close() { dialog.current?.close(); }

  return <>
    <div ref={rail} className="mh-horizontal-rail" tabIndex={0} role="region"
      aria-label={`${title}: scroll or swipe horizontally to view photographs`}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault(); shift(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}>
      <div ref={track} className="mh-horizontal-track" data-single={photos.length === 1 ? 'true' : undefined}>
        {photos.map((photo, i) => <figure className="mh-horizontal-photo" key={photo.src}>
          <button type="button" className="mh-horizontal-open" aria-haspopup="dialog"
            aria-label={`Enlarge photograph ${i + 1}: ${photo.alt || photo.caption}`}
            onClick={event => { settleScroll(); opener.current = event.currentTarget; setIndex(i); }}>
            <img src={photo.src} alt={photo.alt || photo.caption} draggable={false}
              loading={i < 3 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async" />
          </button>
        </figure>)}
        {!photos.length && <p className="mh-horizontal-empty">No photographs available.</p>}
      </div>
    </div>
    <dialog ref={dialog} className="mh-detail-lightbox" data-lenis-prevent="" aria-label="Full size photograph"
      onClose={() => { setIndex(null); opener.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      {active && <>
        <button ref={closeButton} type="button" className="mh-lightbox-close" aria-label="Close photograph" onClick={close}>×</button>
        <div className="mh-lightbox-stage" onClick={event => { if (event.target === event.currentTarget) close(); }}>
          <img src={active.src} alt={active.alt || active.caption} draggable={false} />
        </div>
      </>}
    </dialog>
  </>;
}
