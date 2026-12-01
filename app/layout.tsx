import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import 'lenis/dist/lenis.css';
import './globals.css';
import './portfolio-v3.css';
import { SmoothScroll } from '@/components/motion';
import { Header, Footer } from '@/components/chrome';
import { getSite } from '@/lib/site-data';
export const dynamic = 'force-dynamic';
export async function generateMetadata():Promise<Metadata>{const site=await getSite();return {title:{default:`${site.brand} — ${site.photographer}`,template:`%s | ${site.brand}`},description:`Photography portfolio · ${site.photographer} · ${site.location}`};}
export default async function RootLayout({children}:{children:ReactNode}){
  const site=await getSite();
  return <html lang="en" translate="no" className="notranslate"><head><meta name="google" content="notranslate" /></head><body id="top" data-wall-columns={site.columns}><a className="skip" href="#main">Skip to content</a><SmoothScroll><Header site={site}/>{children}<Footer site={site}/></SmoothScroll></body></html>;
}
