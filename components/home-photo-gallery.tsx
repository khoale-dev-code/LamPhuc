'use client';
import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { WallPhoto } from '@/lib/photo-wall';
import { MasonryWall } from './masonry-wall';
import { PortfolioPhoto } from './portfolio-photo';
import { capturePreview } from './photo-source';
import { FastLightboxPhoto } from './fast-lightbox-photo';

type OpenPhoto=(photo:WallPhoto,button:HTMLButtonElement)=>void;
const PhotoTiles=memo(function PhotoTiles({photos,storageUrl,onOpen}:{photos:WallPhoto[];storageUrl:string;onOpen:OpenPhoto}){
  const few=photos.length<7;
  const sizes=photos.length===1
    ? '(max-width: 760px) 96vw, 720px'
    : photos.length===2
      ? '(max-width: 300px) 96vw, (max-width: 1260px) 48vw, 600px'
      : '(max-width: 300px) 96vw, (max-width: 650px) 48vw, 33vw';
  return <div className="fp-home-editorial-wall fp-home-natural-wall" data-count={photos.length}>
    <MasonryWall few={few} stagger>
      {photos.map(photo=><figure key={photo.key} className="fp-wall-item">
        <button type="button" className="fp-home-photo-open" aria-haspopup="dialog" aria-label={`Enlarge photograph: ${photo.alt}`}
          onClick={event=>onOpen(photo,event.currentTarget)}>
          <PortfolioPhoto src={photo.src} alt={photo.alt} storageUrl={storageUrl} sizes={sizes}/>
        </button>
        <figcaption><span>{photo.title}</span></figcaption>
      </figure>)}
    </MasonryWall>
  </div>;
});

export function HomePhotoGallery({photos,storageUrl=''}:{photos:WallPhoto[];storageUrl?:string}){
  const [active,setActive]=useState<{photo:WallPhoto;preview:string}|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const open=useCallback<OpenPhoto>((photo,button)=>{
    opener.current=button;setActive({photo,preview:capturePreview(button)});
  },[]);
  useLayoutEffect(()=>{
    const element=dialog.current;
    if(!element||!active)return;
    if(!element.open)element.showModal();
    document.dispatchEvent(new Event('fotolp:photo-modal'));
    closeButton.current?.focus({preventScroll:true});
    return()=>{if(element.open)element.close();document.dispatchEvent(new Event('fotolp:photo-modal'));};
  },[active]);
  return <>
    <PhotoTiles photos={photos} storageUrl={storageUrl} onOpen={open}/>
    <dialog ref={dialog} className="fp-home-lightbox fp-fast-lightbox" data-lenis-prevent="" aria-label="Full size photograph"
      onClose={()=>{if(dialog.current?.open)return;document.dispatchEvent(new Event('fotolp:photo-modal'));setActive(null);opener.current?.focus({preventScroll:true});opener.current=null;}}
      onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close();}}>
      {active&&<div className="fp-home-lightbox-frame">
        <FastLightboxPhoto key={active.photo.key} src={active.photo.src} alt={active.photo.alt} preview={active.preview} storageUrl={storageUrl}/>
        <button ref={closeButton} type="button" className="fp-home-lightbox-close" aria-label="Close photograph" onClick={()=>dialog.current?.close()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5"/></svg>
        </button>
        <a className="fp-lightbox-original" href={active.photo.src} target="_blank" rel="noopener noreferrer">Original</a>
      </div>}
    </dialog>
  </>;
}
