'use client';

import { useEffect, useRef } from 'react';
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
    const update = () => {
      const bottom = section.getBoundingClientRect().bottom;
      section.dataset.header = bottom > 80 ? 'hidden' : 'visible';
    };
    update();
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; update(); });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  useGSAP(() => {
    const section = root.current;
    if (!section) return;
    const media = gsap.matchMedia(section);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Separate animation layers so the entrance and scroll timeline never
      // compete for the same transform or opacity property.
      const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });
      if (image) entrance.fromTo('.fp-intro-image', { scale: 1.09 }, { scale: 1, duration: 1.35 }, 0);
      entrance.fromTo('.fp-intro-wordmark', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .85 }, .1);
      entrance.fromTo('.fp-intro-hint', { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .55 }, .4);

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

  return (
    <section ref={root} className="fp-intro" data-header="hidden" aria-label="Portfolio introduction">
      {image && <div className="fp-intro-plane" aria-hidden="true">
        <PortfolioPhoto className="fp-intro-image" src={image} alt="" storageUrl={storageUrl} sizes="100vw" style={homeImageStyle(settings)} eager priority />
      </div>}
      <div className="fp-intro-shade" aria-hidden="true" />
      <div className="fp-intro-center">
        <h1 className="fp-intro-heading">
          <a href="#photo-wall" className="fp-intro-wordmark" aria-label={`${title} — enter photo archive`}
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
