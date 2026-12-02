'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Photo as PhotoData } from '@/lib/projects';
import Lenis from 'lenis';
import gsap from 'gsap';
import { RailPhoto } from './rail-photo';
import { FastLightboxPhoto } from './fast-lightbox-photo';
import { capturePreview } from './photo-source';

export type GalleryImage = PhotoData & { caption: string };
type Props = { storageUrl?: string; photos: GalleryImage[]; title: string; next?: { href: string; title: string } };

export function HorizontalGallery({ photos, title, storageUrl = '' }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const engine = useRef<Lenis | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const active = index === null ? undefined : photos[index];
  const [preview,setPreview]=useState('');

  useEffect(() => {
    const wrapper = rail.current;
    const content = track.current;
    if (!wrapper || !content) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = matchMedia('(hover: none) and (pointer: coarse)');
    let tick: ((seconds: number) => void) | undefined;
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
      wrapper.dataset.detailScrollReason = preference.matches ? 'reduced-motion' : touch.matches ? 'native-touch' : 'initializing';
      if (!preference.matches && !touch.matches) {
        try {
          const lenis = new Lenis({ wrapper, content, eventsTarget: wrapper,
            orientation: 'horizontal', gestureOrientation: 'both',
            smoothWheel: true, syncTouch: false, autoRaf: false,
            lerp: 0.075, wheelMultiplier: 1, autoResize: true,
            overscroll: true, infinite: false });
          engine.current = lenis;
          tick = seconds => lenis.raf(seconds * 1000);
          gsap.ticker.add(tick);
          wrapper.dataset.detailScroll = 'lenis-horizontal';
          wrapper.dataset.detailScrollReason = 'ready';
          // Fade only on initial entry, not while a visitor inspects photographs.
          intro = gsap.fromTo(content, { opacity: 0.72 }, { opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'opacity' });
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
    touch.addEventListener('change', configure);
    return () => {
      document.removeEventListener('fotolp:menu-change', onMenuChange);
      preference.removeEventListener('change', configure);
      touch.removeEventListener('change', configure);
      clean();
      delete wrapper.dataset.detailScroll;
      delete wrapper.dataset.detailScrollReason;
    };
  }, []);

  function settleScroll() {
    if (rail.current) engine.current?.scrollTo(rail.current.scrollLeft, { immediate: true, force: true });
  }

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !active) return;
    if (!element.open) {
      element.showModal();
      closeButton.current?.focus({ preventScroll: true });
    }
  }, [active]);

  function shift(direction: number) {
    const element = rail.current;
    if (!element) return;
    const target = Math.max(0, Math.min(element.scrollWidth - element.clientWidth, element.scrollLeft + direction * element.clientWidth * 0.85));
    if (engine.current) engine.current.scrollTo(target);
    else element.scrollLeft = target;
  }
  function move(direction: number) {
    if(index===null)return;
    const next=Math.max(0,Math.min(photos.length-1,index+direction));
    if(next===index)return;
    const button=track.current?.querySelectorAll<HTMLButtonElement>('.mh-horizontal-open')[next];
    setPreview(button?capturePreview(button):'');setIndex(next);
  }
  function close() { dialog.current?.close(); }

  const tiles=useMemo(()=>photos.map((photo, i) => <figure className="mh-horizontal-photo" key={photo.src}>
          <button type="button" className="mh-horizontal-open" aria-haspopup="dialog"
            aria-label={`Enlarge photograph ${i + 1}: ${photo.alt || photo.caption}`}
            onClick={event => { settleScroll(); opener.current = event.currentTarget; setPreview(capturePreview(event.currentTarget)); setIndex(i); }}>
            <RailPhoto src={photo.src} alt={photo.alt || photo.caption} storageUrl={storageUrl} index={i} />
          </button>
        </figure>), [photos,storageUrl]);

  return <>
    <div ref={rail} className="mh-horizontal-rail" tabIndex={0} role="region"
      aria-label={`${title}: scroll or swipe horizontally to view photographs`}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault(); shift(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}>
      <div ref={track} className="mh-horizontal-track" data-single={photos.length === 1 ? 'true' : undefined}>
        {tiles}
        {!photos.length && <p className="mh-horizontal-empty">No photographs available.</p>}
      </div>
    </div>
    <dialog ref={dialog} className="mh-detail-lightbox" data-lenis-prevent="" aria-label="Full size photograph"
      onClose={() => { setIndex(null); setPreview(''); opener.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      {active && <>
        <button ref={closeButton} type="button" className="mh-lightbox-close fp-lightbox-close-outside" aria-label="Close photograph" onClick={close}>Close</button>
        <div className="mh-lightbox-stage" onClick={event => { if (event.target === event.currentTarget) close(); }}>
          <FastLightboxPhoto key={active.src} src={active.src} alt={active.alt || active.caption} preview={preview} storageUrl={storageUrl}/>
          <a className="fp-lightbox-original" href={active.src} target="_blank" rel="noopener noreferrer">Original</a>
        </div>
      </>}
    </dialog>
  </>;
}
