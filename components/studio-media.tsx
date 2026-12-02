'use client';
import { useAdminFeedback } from './admin-snackbar';
import { useDeferredValue,useEffect,useMemo,useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { StudioThumbnail } from './studio-thumbnail';
import type { Photo } from '@/lib/projects';
type MediaRow={slug:string;title:string;cover:string;images:Photo[]};
export function StudioMedia({client,url,onEdit}:{client:SupabaseClient;url:string;onEdit:(slug:string)=>void}){
 const [rows,setRows]=useState<MediaRow[]>([]),[loading,setLoading]=useState(true),[error,setError]=useAdminFeedback('error'),[search,setSearch]=useState(''),[limit,setLimit]=useState(48);
 useEffect(()=>{let active=true;void(async()=>{try{const all:MediaRow[]=[];for(let offset=0;;offset+=100){const {data,error}=await client.from('projects').select('slug,title,cover,images').order('sort_order').order('slug').range(offset,offset+99);if(error)throw error;all.push(...((data??[]) as MediaRow[]));if(!active)return;if(!data||data.length<100)break;}if(active)setRows(all);}catch(e){if(active)setError((e as {message?:string}).message||'Không tải được ảnh.');}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[client]);
 const allPhotos=useMemo(()=>rows.flatMap(row=>{const seen=new Set<string>();return [{src:row.cover,alt:row.title},...(Array.isArray(row.images)?row.images:[])].filter(p=>{if(!p?.src||seen.has(p.src))return false;seen.add(p.src);return true;}).map(p=>({...p,slug:row.slug,title:row.title}));}),[rows]);
 const deferredSearch=useDeferredValue(search);
 const photos=useMemo(()=>allPhotos.filter(p=>`${p.title} ${p.alt}`.toLowerCase().includes(deferredSearch.toLowerCase())),[allPhotos,deferredSearch]);
 return <section className="studio-card"><div className="studio-card-head"><h2>{photos.length} ảnh</h2><input aria-label="Tìm ảnh" placeholder="Tìm theo dự án hoặc tên ảnh…" value={search} onChange={e=>{setSearch(e.target.value);setLimit(48);}}/></div><p className="cms-help">Thư viện ảnh đã gắn vào dự án. Mở dự án để chỉnh thứ tự, thay ảnh bìa hoặc bỏ ảnh.</p>{loading?<p>Đang tải thư viện…</p>:error?<p role="alert" className="cms-error">{error}</p>:<><div className="studio-media-grid">{photos.slice(0,limit).map((p,i)=><article key={`${p.slug}:${p.src}`}><a href={p.src} target="_blank" rel="noopener noreferrer" aria-label={`Mở ảnh gốc: ${p.alt}`}><StudioThumbnail src={p.src} alt={p.alt} url={url} eager={i<4}/></a><button type="button" onClick={()=>onEdit(p.slug)}>{p.title} ↗</button></article>)}</div>{photos.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+48)}>Xem thêm ảnh</button>}{!photos.length&&<p className="studio-empty">Chưa có ảnh phù hợp.</p>}</>}</section>;
}
// FotoLP Admin polish v1
