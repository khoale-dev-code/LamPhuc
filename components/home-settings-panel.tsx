'use client';
import { useAdminFeedback, useAdminSnackbar } from './admin-snackbar';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {defaultHome, HOME_BUCKET, HOME_COLUMNS, homeImageStyle, type HomeSettings} from '@/lib/home-settings';
import '../app/admin/home-settings.css';

const extensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
const explain=(e:unknown)=>e instanceof Error?e.message:typeof e==='object'&&e!==null&&'message' in e?String(e.message):String(e);
export function HomeSettingsPanel({client,fallbackImage,onBusy,onDirty}:{client:SupabaseClient;fallbackImage:string;onBusy:(value:boolean)=>void;onDirty:(value:boolean)=>void}) {
  const notifyAdmin=useAdminSnackbar();
  const [saved,setSaved]=useState<HomeSettings|null>(null);
  const [draft,setDraft]=useState<HomeSettings>(defaultHome);
  const [file,setFile]=useState<File|null>(null);
  const [preview,setPreview]=useState('');
  const [device,setDevice]=useState<'desktop'|'mobile'>('desktop');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useAdminFeedback('error');
  const [notice,setNotice]=useAdminFeedback('success');
  const [reload,setReload]=useState(0);
  const input=useRef<HTMLInputElement>(null);
  const saving=useRef(false);
  // Keep uploaded path for a retry if saving settings fails after upload.
  const uploaded=useRef<{file:File;path:string}|null>(null);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');
    void (async()=>{try{
      const {data,error}=await client.from('portfolio_home').select(HOME_COLUMNS).eq('id',1).single();
      if(error)throw error;
      if(active){setSaved(data as HomeSettings);setDraft(data as HomeSettings);}
    }catch(e){if(active)setError('Không tải được cấu hình intro. Kiểm tra migration 05-home-settings.sql. '+explain(e));}
    finally{if(active)setLoading(false);}})();
    return ()=>{active=false;};
  },[client,reload]);
  useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return ()=>URL.revokeObjectURL(url);},[file]);
  const dirty=!!saved&&(!!file||JSON.stringify(saved)!==JSON.stringify(draft));
  useEffect(()=>{onDirty(dirty);return ()=>onDirty(false);},[dirty,onDirty]);
  function field<K extends keyof HomeSettings>(key:K,value:HomeSettings[K]){setDraft(s=>({...s,[key]:value}));setNotice('');}
  function pick(f?:File){if(!f||busy)return;setError('');if(!extensions[f.type]){setError('Chỉ hỗ trợ JPG, PNG, WebP và AVIF.');return;}if(f.size>10*1024*1024||!f.size){setError('Ảnh phải có dung lượng tối đa 10 MB.');return;}setFile(f);uploaded.current=null;setNotice('');notifyAdmin('info','Đã chọn ảnh nền. Bấm Lưu để áp dụng.');}
  function reset(){if(!saved)return;setDraft(saved);setFile(null);uploaded.current=null;setNotice('');setError('');notifyAdmin('info','Đã hoàn tác thay đổi chưa lưu.');}
  async function save(e:FormEvent){
    e.preventDefault();if(!saved||saving.current)return;
    const title=draft.title.trim();if(!title||title.length>40){setError('Tên hiển thị phải từ 1 đến 40 ký tự.');return;}
    saving.current=true;setBusy(true);onBusy(true);setError('');setNotice('');
    try{
      let path=draft.image_path;
      if(file){
        if(uploaded.current?.file===file)path=uploaded.current.path;
        else{path=`cms/home/${crypto.randomUUID()}.${extensions[file.type]}`;const {error}=await client.storage.from(HOME_BUCKET).upload(path,file,{contentType:file.type,cacheControl:'31536000',upsert:false});if(error)throw error;uploaded.current={file,path};}
      }
      const row={...draft,title,image_path:path};
      const {data,error}=await client.from('portfolio_home').update(row).eq('id',1).select(HOME_COLUMNS).single();
      if(error)throw error;
      setSaved(data as HomeSettings);setDraft(data as HomeSettings);setFile(null);uploaded.current=null;setNotice('Đã lưu intro. Xem thay đổi tại /intro.');
    }catch(e){setError(explain(e));}finally{saving.current=false;setBusy(false);onBusy(false);}
  }
  if(loading)return <section className="studio-card" role="status">Đang tải intro…</section>;
  if(!saved)return <section className="studio-card"><p className="cms-error" role="alert">{error}</p><button type="button" onClick={()=>setReload(n=>n+1)}>Thử lại</button></section>;
  const src=(file?preview:'')||(draft.image_path?client.storage.from(HOME_BUCKET).getPublicUrl(draft.image_path).data.publicUrl:fallbackImage);
  return <section className="studio-home-layout">
    <div className="studio-card studio-home-preview-card">
      <div className="studio-card-head"><h2>Xem trước</h2><div className="studio-home-switch"><button type="button" aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}>Desktop</button><button type="button" aria-pressed={device==='mobile'} onClick={()=>setDevice('mobile')}>Mobile</button></div></div>
      <div className="studio-home-preview" data-device={device}>{src&&<img src={src} alt="" style={homeImageStyle(draft)}/>}<strong style={{fontSize:`clamp(12px, ${Math.min(device==='desktop'?6.6:9.6,145/Math.max(1,draft.title.length))}cqw, 72px)`}}>{draft.title||'FUCCCNGUYN'}</strong></div>
      <p className="cms-help">{draft.image_path||file?'Ảnh nền tùy chỉnh':'Ảnh nền tự động từ portfolio'} · Ảnh xem trước mô phỏng tỷ lệ màn hình.</p>
      <a href="/intro" target="_blank" rel="noreferrer" className="studio-home-link">Mở intro đã lưu ↗</a>
    </div>
    <div className="studio-card">
      <div className="studio-card-head"><h2>Nội dung intro</h2>{dirty&&<span>Chưa lưu</span>}</div>
      <form onSubmit={save}><fieldset disabled={busy}>
        <label>Tên hiển thị<input required maxLength={40} value={draft.title} onChange={e=>field('title',e.target.value)}/></label>
        <div className="studio-home-upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();pick(e.dataTransfer.files[0]);}}><button type="button" onClick={()=>input.current?.click()}>＋ Thay ảnh nền</button><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value='';}}/><p className="cms-help">{file?file.name:'Kéo ảnh vào đây hoặc chọn file · tối đa 10 MB'}</p><button type="button" onClick={()=>{setFile(null);uploaded.current=null;field('image_path',null);}}>Dùng ảnh tự động</button></div>
        <label className="cms-check"><input type="checkbox" checked={draft.grayscale} onChange={e=>field('grayscale',e.target.checked)}/> Hiển thị đen trắng</label>
        <label>Độ sáng · {draft.brightness}%<input type="range" min={20} max={100} value={draft.brightness} onChange={e=>field('brightness',Number(e.target.value))}/></label>
        <label>Vị trí ngang · {draft.position_x}%<input type="range" min={0} max={100} value={draft.position_x} onChange={e=>field('position_x',Number(e.target.value))}/></label>
        <label>Vị trí dọc · {draft.position_y}%<input type="range" min={0} max={100} value={draft.position_y} onChange={e=>field('position_y',Number(e.target.value))}/></label>
        <p className="cms-help">Tên chỉ thay đổi trên trang mở đầu; logo và menu Work giữ nguyên.</p>
        <div aria-live="polite">{error&&<p className="cms-error" role="alert">{error}</p>}{notice&&<p className="cms-notice">{notice}</p>}{busy&&<p>Đang tải ảnh và lưu cấu hình…</p>}</div>
        <div className="studio-save"><button className="cms-primary" type="submit" disabled={!dirty||busy}>Lưu intro</button><button type="button" disabled={!dirty||busy} onClick={reset}>Hoàn tác</button></div>
      </fieldset></form>
    </div>
  </section>;
}
