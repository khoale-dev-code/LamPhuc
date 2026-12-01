'use client';
import { getImageProps } from 'next/image';
import { useState } from 'react';

// Generate responsive URLs without imposing an invented photo aspect ratio.
// The actual image determines its geometry; the lightbox uses the original URL.
export function RailPhoto({src,alt,storageUrl,index}:{src:string;alt:string;storageUrl:string;index:number}) {
  const [failed,setFailed] = useState(false);
  let supported = src.startsWith('/') && !src.startsWith('//');
  try {
    const image = new URL(src); const base = new URL(storageUrl);
    supported = image.origin === base.origin && image.pathname.startsWith('/storage/v1/object/public/');
  } catch { /* Local assets are also supported. */ }
  let responsive: {src:string;srcSet?:string;sizes?:string} = {src};
  if (supported && !failed) {
    const {props} = getImageProps({src,alt,width:1200,height:1500,sizes:'100vw'});
    responsive = {src:props.src,srcSet:props.srcSet,sizes:props.sizes};
  }
  return <img {...responsive} alt={alt} draggable={false}
    loading={index < 2 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}
    decoding="async" onError={()=>setFailed(true)} />;
}
