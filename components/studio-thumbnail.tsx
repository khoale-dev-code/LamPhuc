'use client';
import Image from 'next/image';
import { useState } from 'react';
export function StudioThumbnail({src,alt='',url}:{src:string;alt?:string;url:string}){
 const [failed,setFailed]=useState(false);
 let supported=src.startsWith('/')&&!src.startsWith('//');
 try{const image=new URL(src);const base=new URL(url);supported=image.protocol===base.protocol&&image.hostname===base.hostname&&image.port===base.port&&image.pathname.startsWith('/storage/v1/object/public/');}catch{}
 return supported&&!failed?<Image src={src} alt={alt} width={384} height={288} sizes="(max-width: 600px) 46vw, 240px" loading="lazy" onError={()=>setFailed(true)}/>:<img src={src} alt={alt} loading="lazy" decoding="async"/>;
}
