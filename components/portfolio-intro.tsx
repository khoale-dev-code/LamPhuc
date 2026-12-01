'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PortfolioPhoto } from './portfolio-photo';
import { homeImageStyle, type HomeSettings } from '@/lib/home-settings';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function PortfolioIntro({ settings, image, storageUrl = '' }: { settings: HomeSettings; image?: string | null; storageUrl?: string }) {
  const root = useRef<HTMLElement>(null);
  const title = settings.title.trim() || 'FUCCCNGUYN';

  // Keep navigation out of the photograph until the archive comes into view.
  // This also works when reduced motion disables the animation.
  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      const next = entry.boundingClientRect.bottom > 80 ? 'hidden' : 'visible';
      if (section.dataset.header !== next) section.dataset.header = next;
    }, { rootMargin: '-80px 0px 0px 0px', threshold: 0 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useGSAP(() => {
    const section = root.current;
    if (!section) return;
    const media = gsap.matchMedia(section);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Separate animation layers so the entrance and scroll timeline never
      // compete for the same transform or opacity property.
      const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });
      if (image && !window.matchMedia('(hover: none) and (pointer: coarse)').matches) entrance.fromTo('.fp-intro-image', { scale: 1.09 }, { scale: 1, duration: 1.35 }, 0);
      entrance.fromTo('.fp-intro-wordmark', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .85 }, .1);
      entrance.fromTo('.fp-intro-hint', { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .55 }, .4);

    });
    media.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
      const transition = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
      });
      if (image) transition.to('.fp-intro-plane', { yPercent: 9, duration: 1 }, 0); else transition.to({}, { duration: 1 }, 0);
      transition.to('.fp-intro-center', { y: -36, opacity: 0, duration: .7 }, 0);
      transition.to('.fp-intro-cue', { opacity: 0, duration: .35 }, 0);
    });
    return () => media.revert();
  }, { scope: root });

  function enterArchive(event: MouseEvent<HTMLAnchorElement>) {
    if (!window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = document.getElementById('photo-wall');
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section ref={root} className="fp-intro" data-header="hidden" aria-label="Portfolio introduction">
      {image && <div className="fp-intro-plane" aria-hidden="true">
        <PortfolioPhoto className="fp-intro-image" src={image} alt="" storageUrl={storageUrl} sizes="100vw" style={homeImageStyle(settings)} eager priority />
      </div>}
      <div className="fp-intro-shade" aria-hidden="true" />
      <div className="fp-intro-center">
        <h1 className="fp-intro-heading">
          <a href="#photo-wall" onClick={enterArchive} className="fp-intro-wordmark" aria-label={`${title} — enter photo archive`}
            style={title.length > 16 ? { fontSize: `clamp(18px, ${Math.min(7.4, 138 / title.length)}vw, 128px)` } : undefined}>
            {title}
          </a>
        </h1>
      </div>
      <div className="fp-intro-cue">
        <a className="fp-intro-hint" href="#photo-wall">Explore work <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
