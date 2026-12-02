'use client';
import Image from 'next/image';
import { memo, useState } from 'react';
export const StudioThumbnail=memo(function StudioThumbnail({src,alt='',url,eager=false}:{src:string;alt?:string;url:string;eager?:boolean}){
 const [failed,setFailed]=useState('');
 let supported=src.startsWith('/')&&!src.startsWith('//');
 try{const image=new URL(src);const base=new URL(url);supported=image.protocol===base.protocol&&image.hostname===base.hostname&&image.port===base.port&&image.pathname.startsWith('/storage/v1/object/public/');}catch{}
 return supported&&failed!==src?<Image src={src} alt={alt} width={384} height={288} sizes="(max-width: 600px) 46vw, 240px" loading={eager?'eager':'lazy'} onError={()=>setFailed(src)}/>:<img src={src} alt={alt} loading={eager?'eager':'lazy'} decoding="async"/>;
});
// FotoLP Admin polish v1
