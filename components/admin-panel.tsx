'use client';
import { AdminSnackbarProvider, useAdminFeedback, useAdminSnackbar } from './admin-snackbar';
import { useDeferredValue, useEffect, useMemo, useState, type FormEvent } from 'react';
import { StudioPassword } from './studio-password';
import { createClient, type Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { StudioSortable, moveItem } from './studio-sortable';
import { HomeSettingsPanel } from './home-settings-panel';
import { StudioThumbnail } from './studio-thumbnail';
import { StudioSitePanel } from './studio-site-panel';
import { StudioMedia } from './studio-media';
import { StudioBookings, useBookingAlerts } from './studio-bookings';
import { uploadStudioImage } from './studio-upload';
import { demoProjects } from '@/lib/projects';
import type { Project, Photo } from '@/lib/projects';
import { makeSlug, type PortfolioCategory } from '@/lib/portfolio-types';

function StudioMobileIcon({name}:{name:string}) {
  const paths:Record<string,string>={projects:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',media:'M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M15 8h.01',categories:'M3 7h18 M3 12h18 M3 17h18',bookings:'M3 5h18v14H3z M3 6l9 7 9-7',more:'M5 12h.01 M12 12h.01 M19 12h.01'};
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]??paths.more}/></svg>;
}

type Draft = Project & { published: boolean };
type Summary = Omit<Draft,'images'|'description'>;
type Tab = 'projects'|'categories'|'media'|'appearance'|'contact'|'settings'|'home'|'bookings';
const normalizeProjects=(rows:unknown):Summary[]=>((rows??[]) as (Omit<Summary,'category'>&{category:string|null})[]).map(p=>({...p,category:p.category??''}));
const projectColumns='slug,title,category,cover,sort_order,published' as const;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const blank = (category = ''): Draft => ({ slug:'',title:'',category,description:'',cover:'',images:[],sort_order:0,published:false });
const types: Record<string,string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
const message = (e: unknown) => e instanceof Error ? e.message : typeof e === 'object' && e !== null && 'message' in e ? String(e.message) : String(e);

function createAdminClient(url: string, publishableKey: string) {
  return createClient(url, publishableKey);
}

type AdminClient = ReturnType<typeof createAdminClient>;
type AdminBrowser = Window & { __fotoLPAdminClientsV1?: Map<string, AdminClient> };

// Browser-only cache survives React Strict Mode and Next.js Fast Refresh.
function getAdminBrowserClient(url: string, publishableKey: string): AdminClient {
  const browser = window as AdminBrowser;
  const clients = browser.__fotoLPAdminClientsV1 ??= new Map<string, AdminClient>();
  const key = JSON.stringify([url, publishableKey]);
  const existing = clients.get(key);
  if (existing) return existing;
  const client = createAdminClient(url, publishableKey);
  clients.set(key, client);
  return client;
}

export function AdminPanel({url,publishableKey}:{url:string;publishableKey:string}) {
  return <AdminSnackbarProvider><AdminPanelContent url={url} publishableKey={publishableKey}/></AdminSnackbarProvider>;
}

function AdminPanelContent({url,publishableKey}:{url:string;publishableKey:string}) {
  return <AdminBootstrap key={JSON.stringify([url,publishableKey])} url={url} publishableKey={publishableKey}/>;
}

function AdminBootstrap({url,publishableKey}:{url:string;publishableKey:string}) {
  const [client,setClient] = useState<AdminClient | null>(null);
  const [initError,setInitError] = useAdminFeedback('error');
  useEffect(() => {
    try { setClient(getAdminBrowserClient(url,publishableKey)); }
    catch (error) { setInitError(message(error)); }
  },[url,publishableKey]);
  if (!client) return <section className="cms-login">{initError?<p role="alert" className="cms-error">{initError}</p>:<p>Đang kết nối Studio…</p>}</section>;
  return <AdminWorkspace client={client} url={url} publishableKey={publishableKey}/>;
}

function AdminWorkspace({client,url,publishableKey}:{client:AdminClient;url:string;publishableKey:string}) {
  const [session,setSession]=useState<Session|null>(null);
  const [ready,setReady]=useState(false);
  const [allowed,setAllowed]=useState(false);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [cats,setCats]=useState<PortfolioCategory[]>([]);
  const [projects,setProjects]=useState<Summary[]>([]);
  const [draft,setDraft]=useState<Draft>(blank());
  const [editing,setEditing]=useState<string|null>(null);
  const [categoryEdit,setCategoryEdit]=useState<string|null>(null);
  const [categoryName,setCategoryName]=useState('');
  const [categoryOrder,setCategoryOrder]=useState(70);
  const [tab,setTab]=useState<Tab>('projects');
  const [mobileMore,setMobileMore]=useState(false);
  const [view,setView]=useState<'grid'|'list'>('grid');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('');
  const [publication,setPublication]=useState('');
  const [uploadProgress,setUploadProgress]=useState<Record<string,{name:string;percent:number}>>({});
  const [homeDirty,setHomeDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const notifyAdmin=useAdminSnackbar();
  const [notice,setNotice]=useAdminFeedback('success');
  const [error,setError]=useAdminFeedback('error');
  const [progress,setProgress]=useState('');
  const [editorOpen,setEditorOpen]=useState(false);
  const [deleteTarget,setDeleteTarget]=useState<PortfolioCategory|null>(null);
  const [transfer,setTransfer]=useState('');
  const uid=session?.user.id;
  const bookingAlerts=useBookingAlerts(client,!!uid&&allowed);
  useEffect(()=>{
    setMobileMore(false);
    if(window.matchMedia('(max-width: 760px)').matches) window.scrollTo({top:0,behavior:'instant'});
  },[tab]);
  useEffect(()=>{if(editorOpen||deleteTarget)setMobileMore(false);},[editorOpen,deleteTarget]);
  // Errors are announced by the snackbar without moving the user's scroll position.
  useEffect(()=>{if(editorOpen||deleteTarget){const frame=requestAnimationFrame(()=>document.querySelector('.studio-editor')?.scrollIntoView({block:'start',behavior:'instant'}));return()=>cancelAnimationFrame(frame);}},[editorOpen,editing,categoryEdit,deleteTarget]);

  useEffect(()=>{
    let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,next)=>{if(active){setSession(next);setReady(true);}});
    void client.auth.getSession().then(({data,error})=>{if(active){setSession(data.session);setReady(true);if(error)setError(error.message);}});
    return ()=>{active=false;subscription.unsubscribe();};
  },[client]);
  useEffect(()=>{
    let active=true;
    setAllowed(false);setCats([]);setProjects([]);setDraft(blank());setEditing(null);setCategoryEdit(null);setEditorOpen(false);setDeleteTarget(null);
    if(!uid) {setBusy(false);return;}
    setBusy(true);
    void (async()=>{
      try {
        const auth=await client.from('portfolio_admins').select('user_id').eq('user_id',uid).maybeSingle();
        if(auth.error) throw auth.error;
        if(!auth.data) throw new Error('Tài khoản chưa được cấp quyền quản trị.');
        const result=await Promise.all([client.from('portfolio_categories').select('*').order('sort_order').order('name'),client.from('projects').select(projectColumns).order('sort_order').order('title')]);
        if(result[0].error) throw result[0].error;
        if(result[1].error) throw result[1].error;
        if(active){setCats(result[0].data??[]);setProjects(normalizeProjects(result[1].data));setDraft(blank());setAllowed(true);setError('');}
      }catch(e){if(active)setError(message(e));}finally{if(active)setBusy(false);}
    })();
    return ()=>{active=false;};
  },[client,uid]);

  async function refresh(){
    const [c,p]=await Promise.all([client.from('portfolio_categories').select('*').order('sort_order').order('name'),client.from('projects').select(projectColumns).order('sort_order').order('title')]);
    if(c.error)throw c.error;if(p.error)throw p.error;
    setCats(c.data??[]);setProjects(normalizeProjects(p.data));
    return (c.data??[]) as PortfolioCategory[];
  }
  async function run(task:()=>Promise<void>){if(busy)return;setBusy(true);setNotice('');setError('');try{await task();}catch(e){setError(message(e));}finally{setBusy(false);setProgress('');setUploadProgress({});}}
  function login(e:FormEvent){e.preventDefault();void run(async()=>{const {error}=await client.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setPassword('');});}
  function logout(){if(editorOpen&&!confirm('Bỏ thay đổi dự án/danh mục chưa lưu và đăng xuất?'))return;if(homeDirty&&!confirm('Bỏ thay đổi thiết lập chưa lưu và đăng xuất?'))return;void run(async()=>{const {error}=await client.auth.signOut();if(error)throw error;setAllowed(false);setSession(null);setPassword('');setNotice('Đã đăng xuất.');});}
  const field=<K extends keyof Draft,>(key:K,value:Draft[K])=>setDraft(d=>({...d,[key]:value}));
  function newProject(){if(editorOpen&&!confirm('Bỏ thay đổi chưa lưu và tạo dự án mới?'))return;setEditing(null);setDraft(blank());setNotice('');setEditorOpen(true);notifyAdmin('info','Đang tạo dự án mới. Chưa lưu vào portfolio.');}
  function selectProject(p:Summary){if(editorOpen&&!confirm('Bỏ thay đổi chưa lưu và mở dự án khác?'))return;void run(async()=>{const {data,error}=await client.from('projects').select('*').eq('slug',p.slug).single();if(error)throw error;const row=data as Draft;const images=Array.isArray(row.images)?row.images.filter((p,i,a)=>p?.src&&a.findIndex(x=>x?.src===p.src)===i):[];if(row.cover&&!images.some(photo=>photo.src===row.cover))images.unshift({src:row.cover,alt:row.title});setEditing(row.slug);setDraft({...row,category:row.category??'',images});setEditorOpen(true);});}
  function reorderPhoto(from:number,to:number){if(from===to)return;setDraft(d=>({...d,images:moveItem(d.images,from,to)}));notifyAdmin('info','Đã đổi thứ tự ảnh trong bản nháp. Bấm Lưu dự án.');}
  function reorderRows(kind:'projects'|'categories',from:number,to:number){void run(async()=>{const rows=kind==='projects'?projects:cats;const order=moveItem<Summary|PortfolioCategory>(rows,from,to).map(row=>row.slug);const {error}=await client.rpc('fotolp_studio_reorder',{kind,ordered_slugs:order});if(error)throw error;await refresh();if(editing&&kind==='projects')setDraft(d=>({...d,sort_order:(order.indexOf(editing)+1)*10}));if(categoryEdit&&kind==='categories')setCategoryOrder((order.indexOf(categoryEdit)+1)*10);setNotice('Đã lưu thứ tự hiển thị.');});}
  function removePhoto(i:number){setDraft(d=>{const images=d.images.filter((_,index)=>index!==i);return {...d,images,cover:images.some(p=>p.src===d.cover)?d.cover:images[0]?.src??''};});notifyAdmin('info','Đã bỏ ảnh khỏi bản nháp. Bấm Lưu dự án để áp dụng.');}
  async function upload(files:File[]){
    if(!files.length)return;
    await run(async()=>{
      setUploadProgress({});
      for(const f of files){if(!types[f.type])throw new Error(`Định dạng không hỗ trợ: ${f.name}`);if(!f.size||f.size>MAX_IMAGE_BYTES)throw new Error(`${f.name}: tối đa 10 MB mỗi ảnh.`);}
      for(let i=0;i<files.length;i+=3){
        const batch=files.slice(i,i+3);setProgress(`Đang tải ${i+1}–${i+batch.length}/${files.length} ảnh`);
        const results=await Promise.allSettled(batch.map(async f=>{const path=`cms/${crypto.randomUUID()}.${types[f.type]}`;const bucket=client.storage.from('fotolp-images');setUploadProgress(p=>({...p,[path]:{name:f.name,percent:0}}));await uploadStudioImage(client,url,publishableKey,f,path,percent=>setUploadProgress(p=>({...p,[path]:{name:f.name,percent}})));return {src:bucket.getPublicUrl(path).data.publicUrl,alt:f.name.replace(/\.[^.]+$/,'')} as Photo;}));
        const uploaded=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);setDraft(d=>({...d,cover:d.cover||uploaded[0]?.src||'',images:[...d.images,...uploaded]}));
        const failed=results.find(r=>r.status==='rejected');if(failed)throw new Error(`Một số ảnh chưa tải được. Ảnh thành công vẫn được giữ: ${message(failed.reason)}`);
      }
      setNotice('Ảnh đã tải lên. Bấm Lưu dự án để cập nhật portfolio.');
    });
  }
  function saveProject(e:FormEvent){e.preventDefault();void run(async()=>{
    const title=draft.title.trim();if(!title||title.length>150)throw new Error('Nhập tên dự án (1–150 ký tự).');
    if(draft.category&&!cats.some(c=>c.name===draft.category))throw new Error('Danh mục không còn tồn tại.');
    if(!draft.cover||!draft.images.some(p=>p.src===draft.cover))throw new Error('Thêm ảnh và chọn ảnh bìa.');
    const slug=editing??`${(makeSlug(title)||'project').slice(0,58).replace(/-+$/g,'')}-${crypto.randomUUID().slice(0,8)}`;
    // Assign the position only when creating; editing must not overwrite a saved drag order.
    const row={slug,title,category:draft.category||null,description:draft.description,cover:draft.cover,images:draft.images,published:draft.published};
    let sortOrder = draft.sort_order;
    if (!editing) {
      const {data:first,error}=await client.from('projects').select('sort_order').order('sort_order',{ascending:true}).limit(1).maybeSingle();
      if(error)throw error;
      sortOrder=Math.min(0,first?.sort_order??0)-10;
      if(sortOrder < -2147483648)throw new Error('Hãy sắp xếp lại danh sách dự án trước khi thêm mới.');
    }
    const result=editing?await client.from('projects').update(row).eq('slug',editing).select('slug,sort_order').single():await client.from('projects').insert({...row,sort_order:sortOrder}).select('slug,sort_order').single();
    if(result.error)throw result.error;
    if(!result.data)throw new Error('Không nhận được dữ liệu dự án đã lưu.');
    setEditing(slug);setDraft({...row,category:row.category??'',sort_order:result.data.sort_order});await refresh();setEditorOpen(false);setNotice(editing?'Đã cập nhật dự án.':draft.published?'Đã tạo và xuất bản dự án.':'Đã tạo dự án mới (bản nháp).');
  });}
  function deleteProject(){if(!editing||!confirm('Xóa dự án này khỏi portfolio? File ảnh trong Storage vẫn được giữ.'))return;void run(async()=>{const {error}=await client.from('projects').delete().eq('slug',editing).select('slug').single();if(error)throw error;await refresh();setEditing(null);setEditorOpen(false);setNotice('Đã xóa dự án.');});}
  function saveCategory(e:FormEvent){e.preventDefault();void run(async()=>{
    const name=categoryName.trim();const slug=categoryEdit??makeSlug(name);if(!name||!slug||name.length>40||['work','contact','admin'].includes(slug))throw new Error('Tên danh mục không hợp lệ hoặc trùng tên điều hướng.');
    const row={slug,name,sort_order:categoryOrder};const old=cats.find(c=>c.slug===categoryEdit);
    const result=categoryEdit?await client.from('portfolio_categories').update(row).eq('slug',categoryEdit).select('slug').single():await client.from('portfolio_categories').insert(row).select('slug').single();if(result.error)throw result.error;
    if(old){setDraft(d=>d.category===old.name?{...d,category:name}:d);setFilter(v=>v===old.name?name:v);}
    await refresh();setCategoryEdit(null);setCategoryName('');setEditorOpen(false);setNotice(categoryEdit?'Đã cập nhật danh mục.':'Đã tạo danh mục mới.');
  });}
  function editCategory(c?:PortfolioCategory){if(editorOpen&&!confirm('Bỏ thay đổi chưa lưu và mở danh mục khác?'))return;setDeleteTarget(null);setCategoryEdit(c?.slug??null);setCategoryName(c?.name??'');setCategoryOrder(c?.sort_order??Math.max(0,...cats.map(c=>c.sort_order))+10);setEditorOpen(true);if(!c)notifyAdmin('info','Đang tạo danh mục mới. Chưa lưu.');}
  function deleteCategory(){if(!deleteTarget)return;const c=deleteTarget;const target=cats.find(x=>x.slug===transfer);void run(async()=>{const {error}=await client.rpc('fotolp_studio_delete_category',{source_slug:c.slug,target_slug:target?.slug??null});if(error)throw error;await refresh();setDraft(d=>d.category===c.name?{...d,category:target?.name??''}:d);setFilter(v=>v===c.name?'':v);setDeleteTarget(null);setTransfer('');setEditorOpen(false);setCategoryEdit(null);setCategoryName('');setNotice('Đã xóa danh mục. Các dự án và ảnh được giữ nguyên.');});}
  function changeTab(next:Tab){if(next===tab)return;if(homeDirty&&!confirm('Bỏ thay đổi thiết lập chưa lưu?'))return;if(editorOpen&&!confirm('Bỏ thay đổi chưa lưu và đổi trang quản trị?'))return;setTab(next);setEditorOpen(false);setDeleteTarget(null);setNotice('');setError('');}
  const deferredQuery=useDeferredValue(query);
  const visible=useMemo(()=>projects.filter(p=>(!deferredQuery||p.title.toLowerCase().includes(deferredQuery.trim().toLowerCase()))&&(!filter||(filter==='__none__'?!p.category:p.category===filter))&&(!publication||(publication==='published'?p.published:!p.published))),[projects,deferredQuery,filter,publication]);
  const status=<div className="studio-feedback" aria-live="polite">{error&&<p role="alert" className="cms-error">{error}</p>}{notice&&<p className="cms-notice">✓ {notice}</p>}{progress?<p className="cms-notice">{progress}</p>:busy&&<p className="cms-notice">Đang xử lý…</p>}</div>;
  if(!ready)return <section className="cms-login"><p>Đang kiểm tra đăng nhập…</p></section>;
  if(!session)return <StudioLogin email={email} password={password} busy={busy} status={status} onEmail={setEmail} onPassword={setPassword} onSubmit={login}/>;
  if(!allowed)return <section className="cms-login"><h1>Studio.</h1>{busy?<p>Đang xác minh quyền…</p>:status}<button type="button" onClick={logout} disabled={busy}>Đăng xuất</button></section>;
  const tabs: {id:Tab;label:string;icon:string}[]=[{id:'projects',label:'Dự án',icon:'▦'},{id:'media',label:'Thư viện ảnh',icon:'▧'},{id:'categories',label:'Danh mục',icon:'≡'},{id:'bookings',label:bookingAlerts.count?`Booking (${bookingAlerts.count>99?'99+':bookingAlerts.count})`:'Booking',icon:'✉'},{id:'appearance',label:'Giao diện',icon:'⌂'},{id:'contact',label:'Liên hệ',icon:'✉'},{id:'settings',label:'Cài đặt',icon:'⚙'}];
  const title=tab==='home'?'Intro':tabs.find(t=>t.id===tab)?.label??'Studio';
  const filtering=!!(query||deferredQuery||filter||publication);
  function openMediaProject(slug:string){const p=projects.find(p=>p.slug===slug);if(p){setTab('projects');selectProject(p);}}
  const mobileTabs = tabs.filter(t=>['projects','media','bookings'].includes(t.id));
  const moreActive = !mobileTabs.some(t=>t.id===tab);
  return <div className="studio-shell studio-v3 studio-ios" data-editor={editorOpen||!!deleteTarget}>
    <header className="studio-mobile-header"><strong>FUCCCNGUYN<span>.</span></strong><a href="/" target="_blank" rel="noreferrer">Xem web <span aria-hidden="true">↗</span></a></header>
    <nav className="studio-mobile-nav" aria-label="Quản trị trên điện thoại" onKeyDown={e=>{if(e.key==='Escape')setMobileMore(false);}}>
      {mobileMore&&<div className="studio-mobile-sheet" id="studio-mobile-more"><div className="studio-mobile-sheet-heading"><strong>Quản lý Studio</strong><button type="button" aria-label="Đóng menu" onClick={()=>setMobileMore(false)}>×</button></div>{tabs.filter(t=>!mobileTabs.some(m=>m.id===t.id)).map(t=><button key={t.id} type="button" disabled={busy} aria-pressed={tab===t.id||(tab==='home'&&t.id==='appearance')} onClick={()=>{setMobileMore(false);changeTab(t.id);}}><span>{t.label}</span><span aria-hidden="true">›</span></button>)}<div className="studio-mobile-account"><small>{session.user.email}</small><button type="button" disabled={busy} onClick={()=>{setMobileMore(false);logout();}}>Đăng xuất</button></div></div>}
      <div className="studio-mobile-tabs">{mobileTabs.map(t=><button key={t.id} type="button" disabled={busy} aria-pressed={tab===t.id} onClick={()=>{setMobileMore(false);changeTab(t.id);}}><StudioMobileIcon name={t.id}/><span>{t.id==='media'?'Ảnh':t.label}</span></button>)}<button type="button" aria-expanded={mobileMore} aria-controls={mobileMore?'studio-mobile-more':undefined} data-active={moreActive} onClick={()=>setMobileMore(v=>!v)}><StudioMobileIcon name="more"/><span>Khác</span></button></div>
    </nav>
    <aside className="studio-sidebar"><div className="studio-brand"><strong>FUCCCNGUYN<span>.</span></strong></div><div className="studio-sidebar-meta"><span>Studio Admin</span><small>{session.user.email}</small></div><nav aria-label="Quản trị">{tabs.map((t,i)=><div key={t.id}>{(i===0||t.id==='appearance')&&<p className="studio-nav-section">{i===0?'WORKSPACE':'WEBSITE'}</p>}<button disabled={busy} type="button" aria-pressed={tab===t.id||(tab==='home'&&t.id==='appearance')} onClick={()=>changeTab(t.id)}><span aria-hidden="true">{t.icon}</span> {t.label}</button></div>)}</nav><div className="studio-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer">Xem website ↗</a><button type="button" disabled={busy} onClick={logout}>Đăng xuất</button></div></aside>
    <section className="studio-main"><header className="studio-heading"><div className="studio-heading-copy"><h1>{title}</h1><p className="studio-heading-description">{tab==='projects'?'Quản lý và xuất bản bộ ảnh của bạn.':tab==='categories'?'Danh mục là bộ lọc tùy chọn trên Projects.':tab==='media'?'Ảnh đã sử dụng trong các bộ ảnh.':tab==='bookings'?'Quản lý yêu cầu chụp ảnh và theo dõi khách hàng.':tab==='contact'?'Thông tin liên hệ hiển thị công khai.':tab==='settings'?'Quản lý tài khoản Studio.':'Tùy chỉnh portfolio.'}</p></div>{(tab==='projects'||tab==='categories')&&!editorOpen&&<button className="cms-primary studio-create" disabled={busy} type="button" onClick={()=>tab==='projects'?newProject():editCategory()}>+ {tab==='projects'?'Dự án mới':'Danh mục mới'}</button>}</header>{status}
    {bookingAlerts.notice&&<div className="bi-alert" role="status"><strong>Có yêu cầu booking mới.</strong><div className="bi-actions"><button type="button" disabled={busy} onClick={()=>{setMobileMore(false);changeTab('bookings');}}>Xem Booking</button><button type="button" onClick={bookingAlerts.dismiss}>Ẩn</button></div></div>}
    {tab==='bookings'&&bookingAlerts.error&&<p className="cms-error" role="alert">{bookingAlerts.error}</p>}
    {tab==='projects'?<>{!editorOpen&&<section className="studio-card studio-library"><div className="studio-toolbar"><input type="search" placeholder="Tìm kiếm dự án…" aria-label="Tìm dự án" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Lọc danh mục" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tất cả danh mục</option><option value="__none__">Không phân loại</option>{cats.map(c=><option key={c.slug} value={c.name}>{c.name}</option>)}</select><select aria-label="Lọc trạng thái" value={publication} onChange={e=>setPublication(e.target.value)}><option value="">Mọi trạng thái</option><option value="published">Đã xuất bản</option><option value="draft">Bản nháp</option></select><div className="studio-view"><button type="button" aria-label="Dạng lưới" aria-pressed={view==='grid'} onClick={()=>setView('grid')}>▦</button><button type="button" aria-label="Dạng danh sách" aria-pressed={view==='list'} onClick={()=>setView('list')}>☰</button></div></div><div className="studio-library-meta"><span>{visible.length} / {projects.length} dự án</span><span>{filtering?'Bỏ bộ lọc để kéo thả':'Kéo ⠿ để đổi vị trí · tự lưu'}</span>{filtering&&<button type="button" onClick={()=>{setQuery('');setFilter('');setPublication('');}}>Xóa lọc</button>}</div>{visible.length?<div className={view==='grid'?'studio-projects-grid':'studio-projects-list'}><StudioSortable grid={view==='grid'} items={visible} itemKey={p=>p.slug} disabled={busy||filtering} onMove={(from,to)=>reorderRows('projects',from,to)} render={(p,i)=><div className="studio-project-row"><button type="button" className="studio-cover-button" disabled={busy} onClick={()=>selectProject(p)} aria-label={`Sửa ${p.title}`}>{p.cover?<StudioThumbnail key={p.cover} src={p.cover} url={url} eager={i<4}/>:<div className="studio-placeholder"/>}</button><div className="studio-row-text"><strong>{p.title}</strong><small>{p.category||'Không phân loại'}</small></div><span className="studio-status" data-live={p.published}>{p.published?'Public':'Nháp'}</span><button type="button" disabled={busy} onClick={()=>selectProject(p)}>Sửa</button></div>}/></div>:<p className="studio-empty">{filtering?'Không tìm thấy dự án.':'Chưa có dự án. Bấm Dự án mới để bắt đầu.'}</p>}</section>}
    {editorOpen&&<section className="studio-card studio-editor"><div className="studio-card-head"><h2>{editing?'Chỉnh sửa dự án':'Dự án mới'}</h2><button disabled={busy} type="button" onClick={()=>{if(confirm('Đóng trình chỉnh sửa? Thay đổi chưa lưu sẽ bị bỏ.'))setEditorOpen(false);}}>Đóng ×</button></div><form className="cms-form" onSubmit={saveProject}><fieldset disabled={busy}><label>Tên dự án<input required maxLength={150} value={draft.title} onChange={e=>field('title',e.target.value)}/></label><label>Danh mục (tùy chọn)<select value={draft.category} onChange={e=>field('category',e.target.value)}><option value="">Không phân loại</option>{cats.map(c=><option key={c.slug} value={c.name}>{c.name}</option>)}</select></label><details className="studio-more"><summary>Thêm mô tả (tùy chọn)</summary><label>Mô tả<textarea rows={3} value={draft.description} onChange={e=>field('description',e.target.value)}/></label></details><label className="cms-upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)void upload(Array.from(e.dataTransfer.files));}}><strong>＋ Thêm ảnh</strong><span>Chọn hoặc kéo file vào đây · tối đa 10 MB/ảnh</span><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void upload(files);}}/></label>{Object.keys(uploadProgress).length>0&&<div className="studio-upload-progress" aria-live="polite">{Object.entries(uploadProgress).map(([id,item])=><div key={id}><span>{item.name} · {item.percent}%</span><progress max={100} value={item.percent}/></div>)}</div>}<div className="studio-card-head"><h2>Ảnh trong dự án ({draft.images.length})</h2><span>Kéo ⠿ để sắp xếp · lưu khi bấm Lưu dự án</span></div><p className="cms-help">Ảnh bìa luôn đứng đầu trang chi tiết. Thứ tự các ảnh còn lại theo thứ tự bên dưới.</p><StudioSortable grid items={draft.images} itemKey={p=>p.src} disabled={busy} onMove={reorderPhoto} render={(photo,i)=><div className="studio-photo"><StudioThumbnail key={photo.src} src={photo.src} alt={photo.alt} url={url} eager={i<4}/><details className="studio-more"><summary>Mô tả ảnh</summary><label><span className="sr-only">Mô tả ảnh</span><input value={photo.alt} onChange={e=>setDraft(d=>({...d,images:d.images.map((p,j)=>j===i?{...p,alt:e.target.value}:p)}))}/></label></details><div className="cms-photo-actions"><button type="button" onClick={()=>{if(draft.cover===photo.src)return;field('cover',photo.src);notifyAdmin('info','Đã chọn ảnh bìa. Chưa lưu dự án.');}} aria-pressed={draft.cover===photo.src}>{draft.cover===photo.src?'★ Ảnh bìa':'Đặt bìa'}</button><button className="studio-danger" type="button" onClick={()=>removePhoto(i)}>Bỏ ảnh</button></div></div>}/><label className="cms-check"><input type="checkbox" checked={draft.published} onChange={e=>field('published',e.target.checked)}/> Xuất bản lên website</label><div className="studio-save"><button className="cms-primary" type="submit">{busy?'Đang xử lý…':draft.published?'Lưu và xuất bản':'Lưu bản nháp'}</button>{editing&&<button className="studio-danger" type="button" onClick={deleteProject}>Xóa dự án</button>}</div></fieldset></form></section>}</>:tab==='categories'?<><section className="studio-card"><div className="studio-card-head"><h2>Danh mục dự án</h2><span>Kéo ⠿ để đổi thứ tự · tự lưu</span></div>{cats.length===0?<p className="studio-empty">Chưa có danh mục.</p>:<StudioSortable items={cats} itemKey={c=>c.slug} disabled={busy||editorOpen||!!deleteTarget} onMove={(from,to)=>reorderRows('categories',from,to)} render={c=><div className="studio-category-row"><div className="studio-row-text"><strong>{c.name}</strong><small>/{c.slug} · {projects.filter(p=>p.category===c.name).length} dự án</small></div><button type="button" disabled={busy} onClick={()=>editCategory(c)}>Sửa</button><button className="studio-danger" type="button" disabled={busy} onClick={()=>{if(editorOpen&&!confirm('Bỏ thay đổi chưa lưu?'))return;setEditorOpen(false);setDeleteTarget(c);setTransfer('');}}>Xóa</button></div>}/>}</section>
    {editorOpen&&<section className="studio-card studio-editor"><div className="studio-card-head"><h2>{categoryEdit?'Sửa danh mục':'Thêm danh mục'}</h2><button type="button" disabled={busy} onClick={()=>setEditorOpen(false)}>Đóng ×</button></div><form className="cms-form" onSubmit={saveCategory}><fieldset disabled={busy}><label>Tên danh mục<input autoFocus required maxLength={40} placeholder="Lookbook, Catalog, Campaign…" value={categoryName} onChange={e=>setCategoryName(e.target.value)}/></label><p className="cms-help">Đổi tên không đổi đường dẫn cũ. Danh mục trống được ẩn khỏi bộ lọc public.</p><button type="submit" className="cms-primary">Lưu danh mục ↗</button></fieldset></form></section>}
    {deleteTarget&&<section className="studio-card studio-editor studio-delete"><h2>Xóa “{deleteTarget.name}”?</h2><p>{projects.filter(p=>p.category===deleteTarget.name).length} dự án trong danh mục này. Không xóa ảnh hay dự án.</p>{projects.some(p=>p.category===deleteTarget.name)&&<label>Chuyển toàn bộ dự án sang<select value={transfer} onChange={e=>setTransfer(e.target.value)}><option value="">Không phân loại</option>{cats.filter(c=>c.slug!==deleteTarget.slug).map(c=><option value={c.slug} key={c.slug}>{c.name}</option>)}</select></label>}<div className="studio-save"><button className="studio-danger" type="button" disabled={busy} onClick={deleteCategory}>Xác nhận xóa</button><button type="button" disabled={busy} onClick={()=>setDeleteTarget(null)}>Hủy</button></div></section>}</>:tab==='bookings'?<StudioBookings key={uid} client={client} revision={bookingAlerts.revision} live={bookingAlerts.live} onRefresh={bookingAlerts.reload}/>:tab==='media'?<StudioMedia client={client} url={url} onEdit={openMediaProject}/>:tab==='appearance'?<><StudioSitePanel key="appearance" client={client} mode="appearance" onBusy={setBusy} onDirty={setHomeDirty}/><section className="studio-card studio-legacy"><p>Intro xuất hiện đầu trang chủ. Thay đổi ảnh nền và tên hiển thị tại đây.</p><button disabled={busy} type="button" onClick={()=>changeTab('home')}>Chỉnh sửa Intro</button></section></>:tab==='contact'?<StudioSitePanel key="contact" client={client} mode="contact" onBusy={setBusy} onDirty={setHomeDirty}/>:tab==='home'?<><button type="button" disabled={busy} onClick={()=>changeTab('appearance')}>← Giao diện</button><HomeSettingsPanel client={client} fallbackImage={projects.find(p=>p.published)?.cover??demoProjects[0]?.cover??''} onBusy={setBusy} onDirty={setHomeDirty}/></>:<StudioPassword key={uid} client={client} email={session.user.email??''} userId={session.user.id} onBusy={setBusy}/>}
    <footer className="studio-foot">FUCCCNGUYN / Creative Studio</footer></section></div>;
}

// FotoLP Studio login: start
function StudioLogin({email,password,busy,status,onEmail,onPassword,onSubmit}:{
  email:string; password:string; busy:boolean; status:import('react').ReactNode;
  onEmail:(value:string)=>void; onPassword:(value:string)=>void;
  onSubmit:(event:FormEvent)=>void;
}) {
  const [visible,setVisible]=useState(false);
  return <section className="fl-login" lang="vi" translate="no">
    <div className="fl-login-art" aria-hidden="true">
      <div className="fl-login-art-caption"><span>FUCCCNGUYN</span><p>Every frame<br/>has a story.</p><small>SAIGON, VIETNAM</small></div>
    </div>
    <div className="fl-login-panel">
      <header className="fl-login-header"><Link className="fl-login-brand" href="/">FUCCCNGUYN<span>.</span></Link><Link className="fl-login-back" href="/">Xem portfolio <span aria-hidden="true">↗</span></Link></header>
      <div className="fl-login-content">
        <div className="fl-login-eyebrow"><span aria-hidden="true"/> PRIVATE ACCESS</div>
        <h1>Đăng nhập.</h1>
        <p className="fl-login-intro">Quản lý dự án, hình ảnh và portfolio của bạn.</p>
        <form className="fl-login-form" onSubmit={onSubmit} aria-busy={busy}>
          <label htmlFor="fl-login-email">Email<input id="fl-login-email" name="email" type="email" required autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={email} onChange={e=>onEmail(e.target.value)}/></label>
          <label htmlFor="fl-login-password">Mật khẩu</label>
          <div className="fl-login-password"><input id="fl-login-password" name="password" type={visible?'text':'password'} required autoComplete="current-password" autoCapitalize="none" spellCheck={false} placeholder="Nhập mật khẩu" value={password} onChange={e=>onPassword(e.target.value)}/><button type="button" className="fl-login-eye" aria-label={visible?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?'Ẩn':'Hiện'}</button></div>
          <button type="submit" className="fl-login-submit" disabled={busy}>{busy?'Đang đăng nhập…':'Đăng nhập'}{busy?<span className="fl-login-spinner" aria-hidden="true"/>:<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>}</button>
          {status}
        </form>
        <p className="fl-login-private"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg> Chỉ dành cho tài khoản được cấp quyền.</p>
      </div>
      <footer className="fl-login-footer"><span>© Lâm Phúc</span><span>Portfolio management</span></footer>
    </div>
  </section>;
}
// FotoLP Studio login: end
// FotoLP Admin polish v1
