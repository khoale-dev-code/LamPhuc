'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { defaultSite, type SiteSettings } from '@/lib/site-settings';

export function Arrow({diagonal=false}:{diagonal?:boolean}) {return <span className="arrow" aria-hidden="true">{diagonal?'↗':'→'}</span>;}
function hidden(path:string){return path==='/intro'||path==='/admin'||path.startsWith('/admin/');}
const links=[{href:'/',label:'Home'},{href:'/work',label:'Projects'},{href:'/contact',label:'Contact'}];
function Social({site}:{site:SiteSettings}){return <div className="fp3-social">
  <a href={site.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg></a>
  <a href={site.behance} target="_blank" rel="noopener noreferrer" aria-label="Behance"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 5h5a3.5 3.5 0 0 1 0 7H3V5Zm0 7h6a3.5 3.5 0 0 1 0 7H3v-7Zm13-5h5m-7 9h8v-1a4 4 0 0 0-8 0v1a4 4 0 0 0 7.5 2"/></svg></a>
</div>;}
export function Header({site=defaultSite}:{site?:SiteSettings}){
  const pathname=usePathname(); const [open,setOpen]=useState(false); const root=useRef<HTMLElement>(null); const toggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{setOpen(false);},[pathname]);
  useEffect(()=>{if(!open)return;const close=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false);};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus();}};const media=matchMedia('(min-width: 761px)');const desktop=()=>{if(media.matches)setOpen(false);};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);media.addEventListener('change',desktop);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key);media.removeEventListener('change',desktop);};},[open]);
  if(hidden(pathname))return null;
  return <header ref={root} className="fp3-header">
    <Link href="/" className="fp3-brand" onClick={()=>setOpen(false)}>{site.brand}</Link>
    <button ref={toggle} className="fp3-toggle" type="button" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="fp3-nav" onClick={()=>setOpen(v=>!v)}><span/><span/></button>
    <nav className="fp3-nav" id="fp3-nav" data-open={open} aria-label="Main navigation">{links.map(({href,label})=>{const active=href==='/work'?pathname.startsWith('/work'):pathname===href;return <Link key={href} href={href} aria-current={active?'page':undefined} onClick={()=>setOpen(false)}>{label}</Link>;})}<Social site={site}/></nav>
  </header>;
}
export function Footer({site=defaultSite}:{site?:SiteSettings}){const path=usePathname();if(hidden(path)||path.startsWith('/work/')||path==='/contact')return null;return <footer className="fp3-footer"><span>© {new Date().getFullYear()} {site.photographer}</span><Link href="/contact">Contact</Link><Social site={site}/><a href="#top">Back to top ↑</a></footer>;}
