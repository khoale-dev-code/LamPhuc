'use client';
import { useEffect, useState } from 'react';
import { fullPhoto } from './photo-source';
import '../app/photo-performance.css';

type Props={src:string;alt:string;preview:string;storageUrl:string};
export function FastLightboxPhoto({src,alt,preview,storageUrl}:Props){
  const [display,setDisplay]=useState(preview || '');
  useEffect(()=>{
    let cancelled=false;
    // Paint the cached gallery image before requesting a larger rendition.
    const timer=window.setTimeout(()=>{
      const target=Math.min(1920,Math.ceil(window.innerWidth*Math.min(window.devicePixelRatio||1,2)));
      if(preview){
        const cached=new URL(preview,location.href);
        if(cached.href===new URL(src,location.href).href || (cached.pathname.endsWith('/_next/image') && Number(cached.searchParams.get('w'))>=target))return;
      }
      const next=fullPhoto(src,alt,storageUrl,target);
      if(!preview){setDisplay(next);return;}
      if(new URL(next,location.href).href===new URL(preview,location.href).href)return;
      const image=new window.Image();
      image.decoding='async';
      image.src=next;
      void image.decode().then(()=>{if(!cancelled)setDisplay(next);}).catch(()=>{/* Preserve the visible photograph. */});
    },preview?120:0);
    return()=>{cancelled=true;window.clearTimeout(timer);};
  },[src,alt,preview,storageUrl]);
  return display ? <img src={display} alt={alt} draggable={false} decoding="async"
    onError={()=>{if(display!==src)setDisplay(preview&&display!==preview?preview:src);}} /> : <div className="fp-lightbox-pending" role="status">Loading photograph</div>;
}
