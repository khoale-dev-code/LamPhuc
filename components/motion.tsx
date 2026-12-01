'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const instance = useRef<Lenis | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposeEngine: (() => void) | undefined;
    let refreshFrame = 0;

    const scheduleRefresh = () => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        instance.current?.resize();
        ScrollTrigger.refresh();
      });
    };

    const configure = () => {
      disposeEngine?.();
      disposeEngine = undefined;
      root.dataset.scrollEngine = 'native';
      root.dataset.scrollReason = preference.matches ? 'reduced-motion' : 'initializing';
      root.dataset.scrollMode = 'idle';
      root.dataset.scrollRaf = 'off';
      root.dataset.scrollTouch = 'native';
      if (preference.matches) return;

      let lenis: Lenis | undefined;
      let progress: gsap.Context | undefined;
      let tick: ((seconds: number) => void) | undefined;
      const update = () => {
        ScrollTrigger.update();
        root.dataset.scrollMode = String(lenis?.isScrolling || 'idle');
      };
      // FotoLP fullscreen menu lock
      let menuLocked = false;
      const syncMenuLock = () => {
        if (!lenis) return;
        const shouldLock = Boolean(document.querySelector('.mh-full-menu[open], .fp-home-lightbox[open]'));
        if (shouldLock === menuLocked) return;
        menuLocked = shouldLock;
        if (shouldLock) lenis.stop();
        else { lenis.start(); lenis.resize(); }
      };
      const dispose = () => {
        document.removeEventListener('fotolp:menu-change', syncMenuLock);
        document.removeEventListener('fotolp:photo-modal', syncMenuLock);
        if (tick) gsap.ticker.remove(tick);
        progress?.revert();
        lenis?.off('scroll', update);
        lenis?.destroy();
        instance.current = null;
        gsap.ticker.lagSmoothing(500, 33);
      };
      try {
        // Lenis warns that syncTouch may be unstable on iOS versions below 16.
        lenis = new Lenis({
          autoRaf: false,
          smoothWheel: true,
          syncTouch: false,
          syncTouchLerp: 0.085,
          lerp: 0.075,
          wheelMultiplier: 1,
          touchMultiplier: 1,
          anchors: true,
          stopInertiaOnNavigate: true,
          prevent: (node) => Boolean(node.closest('[data-lenis-prevent], textarea, select')),
        });
        instance.current = lenis;
        const engine = lenis;
        engine.on('scroll', update);
        document.addEventListener('fotolp:menu-change', syncMenuLock);
        document.addEventListener('fotolp:photo-modal', syncMenuLock);
        syncMenuLock();
        tick = (seconds) => {
          engine.raf(seconds * 1000);
          if (root.dataset.scrollRaf !== 'running') root.dataset.scrollRaf = 'running';
        };
        gsap.ticker.lagSmoothing(0);
        gsap.ticker.add(tick);
        progress = gsap.context(() => {
          const bar = document.querySelector('[data-scroll-progress]');
          if (bar) gsap.fromTo(bar, { scaleX: 0 }, {
            scaleX: 1, ease: 'none',
            scrollTrigger: { start: 0, end: 'max', scrub: true, invalidateOnRefresh: true },
          });
        });
        disposeEngine = dispose;
        root.dataset.scrollEngine = 'lenis';
        root.dataset.scrollReason = 'ready';
        root.dataset.scrollTouch = 'native';
        scheduleRefresh();
      } catch (error) {
        dispose();
        root.dataset.scrollReason = 'init-error';
        root.dataset.scrollRaf = 'off';
        console.error('[FotoLP] Lenis initialization failed:', error);
      }
    };

    configure();
    preference.addEventListener('change', configure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleRefresh) : undefined;
    observer?.observe(document.body);
    window.addEventListener('load', scheduleRefresh);
    return () => {
      preference.removeEventListener('change', configure);
      observer?.disconnect();
      window.removeEventListener('load', scheduleRefresh);
      cancelAnimationFrame(refreshFrame);
      disposeEngine?.();
      for (const key of ['scrollEngine', 'scrollReason', 'scrollMode', 'scrollRaf', 'scrollTouch']) delete root.dataset[key];
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      instance.current?.resize();
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return <>{children}</>;
}

export function MotionScope({ children, revision = '' }: { children: ReactNode; revision?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const element = root.current;
      if (!element) return;
      const nodes = Array.from(element.querySelectorAll<HTMLElement>('[data-reveal]'))
        .filter(node => node.closest('[data-motion-scope]') === element);
      nodes.forEach(node => {
        const photo = node.querySelector<HTMLElement>('[data-photo-motion]');
        const top = node.getBoundingClientRect().top;
        // Keep the first/visible photograph still. Animate subsequent photos without cropping or dimming.
        if (top < window.innerHeight * 0.85) return;
        if (photo) {
          gsap.fromTo(photo, { y: () => Math.min(72, window.innerHeight * 0.12) }, {
            y: 0, ease: 'none',
            scrollTrigger: { trigger: node, start: 'top 100%', end: 'top 45%', scrub: 0.3, invalidateOnRefresh: true },
          });
        } else {
          gsap.from(node, {
            y: 20, duration: 0.55, ease: 'power2.out', clearProps: 'transform',
            scrollTrigger: { trigger: node, start: 'top 95%', once: true },
          });
        }
      });
    });
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(frame); media.revert(); };
  }, { scope: root, dependencies: [revision], revertOnUpdate: true });
  return <div ref={root} data-motion-scope>{children}</div>;
}
