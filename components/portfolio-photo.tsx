'use client';
import Image from 'next/image';
import { useState } from 'react';

export function PortfolioPhoto({src,alt='',storageUrl='',eager=false,priority=false}:{src:string;alt?:string;storageUrl?:string;eager?:boolean;priority?:boolean}){
 const [failed,setFailed]=useState(false);
 let supported=src.startsWith('/')&&!src.startsWith('//');
 try{const image=new URL(src);const base=new URL(storageUrl);supported=image.protocol===base.protocol&&image.hostname===base.hostname&&image.port===base.port&&image.pathname.startsWith('/storage/v1/object/public/');}catch{}
 // The gallery CSS uses height:auto and aspect-ratio:auto; natural image ratio replaces the provisional ratio after load.
 return supported&&!failed?<Image src={src} alt={alt} width={1200} height={1500} sizes="(max-width: 300px) 100vw, (max-width: 650px) 50vw, (max-width: 1050px) 34vw, 34vw" loading={eager?'eager':'lazy'} fetchPriority={priority?'high':'auto'} onError={()=>setFailed(true)}/>:<img src={src} alt={alt} loading={eager?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>;
}
