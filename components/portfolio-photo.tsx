'use client';
import { useState, type CSSProperties } from 'react';
import { responsivePhoto } from './photo-source';

const defaultSizes = '(max-width: 300px) 100vw, (max-width: 650px) 48vw, (max-width: 1050px) 32vw, 34vw';
type Props = {src:string;alt?:string;storageUrl?:string;eager?:boolean;priority?:boolean;sizes?:string;className?:string;style?:CSSProperties};
export function PortfolioPhoto({src,alt='',storageUrl='',eager=false,priority=false,sizes=defaultSizes,className,style}:Props){
  const [failed,setFailed]=useState('');
  const attrs=failed===src?{src}:responsivePhoto(src,alt,storageUrl,sizes);
  return <img {...attrs} alt={alt} className={className} style={style} draggable={false}
    loading={eager?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"
    onError={()=>{if(failed!==src)setFailed(src);}} />;
}
