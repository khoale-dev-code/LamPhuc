'use client';
import { useState } from 'react';
import { responsivePhoto } from './photo-source';
export function RailPhoto({src,alt,storageUrl,index}:{src:string;alt:string;storageUrl:string;index:number}){
  const [failed,setFailed]=useState('');
  const attrs=failed===src?{src}:responsivePhoto(src,alt,storageUrl,'100vw');
  return <img {...attrs} alt={alt} draggable={false} loading={index<1?'eager':'lazy'}
    fetchPriority={index===0?'high':'auto'} decoding="async" onError={()=>setFailed(src)}/>;
}
