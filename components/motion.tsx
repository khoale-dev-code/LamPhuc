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
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touch = window.matchMedia('(hover: none) and (pointer: coarse)');
    const excluded = pathname === '/admin' || pathname.startsWith('/admin/') || /^\/work\/[^/]+/.test(pathname);
    let dispose: (() => void) | undefined;
    ScrollTrigger.config({ ignoreMobileResize: true });
    const configure = () => {
      dispose?.();
      dispose = undefined;
      root.dataset.scrollEngine = 'native';
      root.dataset.scrollReason = reduced.matches ? 'reduced-motion' : touch.matches ? 'native-touch' : excluded ? 'route-native' : 'initializing';
      root.dataset.scrollMode = 'idle';
      root.dataset.scrollRaf = 'off';
      root.dataset.scrollTouch = 'native';
      // No virtual-scroll listeners, ticker or body observer on touch-only devices.
      // The detail route owns its separate horizontal engine.
      if (reduced.matches || touch.matches || excluded) return;
      let engine: Lenis | undefined;
      let observer: ResizeObserver | undefined;
      let progress: gsap.Context | undefined;
      let tick: ((seconds: number) => void) | undefined;
      let refreshTimer = 0;
      let locked = false;
      let lastScroll = 0;
      let bodyWidth = 0, bodyHeight = 0;
      const refreshWhenIdle = () => {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
          if (locked) return;
          if (performance.now() - lastScroll < 180) { refreshWhenIdle(); return; }
          engine?.resize();
          ScrollTrigger.refresh();
        }, 220);
      };
      const update = () => {
        lastScroll = performance.now();
        ScrollTrigger.update();
        const mode = String(engine?.isScrolling || 'idle');
        if (root.dataset.scrollMode !== mode) root.dataset.scrollMode = mode;
      };
      const syncLock = () => {
        const next = Boolean(document.querySelector('.mh-full-menu[open], .fp-home-lightbox[open], .mh-detail-lightbox[open]'));
        if (next === locked) return;
        locked = next;
        if (locked) { window.clearTimeout(refreshTimer); engine?.stop(); }
        else { engine?.start(); refreshWhenIdle(); }
      };
      const clean = () => {
        window.clearTimeout(refreshTimer);
        observer?.disconnect();
        window.removeEventListener('load', refreshWhenIdle);
        document.removeEventListener('fotolp:menu-change', syncLock);
        document.removeEventListener('fotolp:photo-modal', syncLock);
        if (tick) gsap.ticker.remove(tick);
        progress?.revert();
        engine?.off('scroll', update);
        engine?.destroy();
      };
      try {
        engine = new Lenis({ autoRaf: false, smoothWheel: true, syncTouch: false,
          lerp: 0.075, wheelMultiplier: 1, anchors: true, stopInertiaOnNavigate: true,
          prevent: node => Boolean(node.closest('[data-lenis-prevent], textarea, select, .mh-horizontal-rail')) });
        const lenis = engine;
        lenis.on('scroll', update);
        tick = seconds => lenis.raf(seconds * 1000);
        gsap.ticker.add(tick);
        document.addEventListener('fotolp:menu-change', syncLock);
        document.addEventListener('fotolp:photo-modal', syncLock);
        syncLock();
        progress = gsap.context(() => {
          const bar = document.querySelector('[data-scroll-progress]');
          if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none',
            scrollTrigger: { start: 0, end: 'max', scrub: true, invalidateOnRefresh: true } });
        });
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(entries => {
            const rect = entries[0]?.contentRect;
            if (!rect) return;
            if (Math.abs(rect.width - bodyWidth) < 1 && Math.abs(rect.height - bodyHeight) < 1) return;
            bodyWidth = rect.width; bodyHeight = rect.height;
            refreshWhenIdle();
          });
          observer.observe(document.body);
        }
        window.addEventListener('load', refreshWhenIdle, { passive: true });
        dispose = clean;
        root.dataset.scrollEngine = 'lenis';
        root.dataset.scrollReason = 'ready';
        root.dataset.scrollRaf = 'running';
        refreshWhenIdle();
      } catch (error) {
        clean();
        root.dataset.scrollReason = 'init-error';
        console.error('[FotoLP] Lenis initialization failed:', error);
      }
    };
    configure();
    reduced.addEventListener('change', configure);
    touch.addEventListener('change', configure);
    return () => {
      reduced.removeEventListener('change', configure);
      touch.removeEventListener('change', configure);
      dispose?.();
      for (const key of ['scrollEngine', 'scrollReason', 'scrollMode', 'scrollRaf', 'scrollTouch']) delete root.dataset[key];
    };
  }, [pathname]);
  return <>{children}</>;
}

export function MotionScope({ children, revision = '' }: { children: ReactNode; revision?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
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
    const frame = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? requestAnimationFrame(() => ScrollTrigger.refresh()) : 0;
    return () => { cancelAnimationFrame(frame); media.revert(); };
  }, { scope: root, dependencies: [revision], revertOnUpdate: true });
  return <div ref={root} data-motion-scope>{children}</div>;
}
