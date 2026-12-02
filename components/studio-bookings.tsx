'use client';
import { useAdminFeedback, useAdminSnackbar } from './admin-snackbar';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import './studio-bookings.css';
import { StudioBookingReply } from './studio-booking-reply';

type BookingStatus = 'new' | 'read' | 'contacted' | 'confirmed' | 'completed' | 'closed';
type Booking = { id:string; name:string; email:string; kind:string; date:string|null; message:string; status:BookingStatus; created_at:string; email_notification:string };
const labels: Record<BookingStatus,string> = { new:'Mới', read:'Đã đọc', contacted:'Đã liên hệ', confirmed:'Đã xác nhận', completed:'Hoàn thành', closed:'Đã đóng' };
const emailLabels: Record<string,string> = { not_sent:'Chưa gửi', pending:'Đang xử lý / chưa xác nhận', accepted:'Resend đã tiếp nhận', failed:'Gửi thất bại / chưa xác nhận', not_configured:'Chưa cấu hình email' };
const columns = 'id,name,email,kind,date,message,status,created_at,email_notification';
const pageSize=25;
function dateTime(value:string){return new Date(value).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});}
function dateOnly(value:string|null){return value?value.split('-').reverse().join('/'):'Chưa chọn ngày';}

// One subscription for the whole authenticated workspace, not one per tab.
export function useBookingAlerts(client:SupabaseClient, enabled:boolean){
  const notifyAdmin=useAdminSnackbar();
  const [count,setCount]=useState<number|null>(null);
  const [revision,setRevision]=useState(0);
  const [live,setLive]=useState(false);
  const [notice,setNotice]=useState(false);
  const [error,setError]=useState('');
  const sequence=useRef(0);
  const refresh=useCallback(async()=>{
    if(!enabled)return;
    const ticket=++sequence.current;
    try {
      const {count,error}=await client.from('bookings').select('id',{count:'exact',head:true}).eq('status','new');
      if(ticket!==sequence.current)return;
      if(error)throw error;
      setCount(count??0);setError('');
    } catch {if(ticket===sequence.current){setCount(null);setError('Không đọc được Booking. Kiểm tra migration và quyền Admin.');}}
  },[client,enabled]);
  const reload=useCallback(()=>{setRevision(v=>v+1);void refresh();},[refresh]);
  useEffect(()=>{
    if(!enabled){++sequence.current;setCount(null);setLive(false);setNotice(false);setError('');return;}
    let active=true;
    const update=()=>{if(active)reload();};
    const channel=client.channel(`fotolp-bookings-${globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2)}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'bookings'},()=>{if(active){setNotice(true);notifyAdmin('info','Có yêu cầu booking mới. Mở Booking để xem chi tiết.');update();}})
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'bookings'},update)
      .subscribe(status=>{if(active){setLive(status==='SUBSCRIBED');if(status==='SUBSCRIBED')update();}});
    update();
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')update();},60000);
    const visible=()=>{if(document.visibilityState==='visible')update();};
    document.addEventListener('visibilitychange',visible);
    return ()=>{active=false;++sequence.current;window.clearInterval(timer);document.removeEventListener('visibilitychange',visible);void client.removeChannel(channel);};
  },[client,enabled,reload,notifyAdmin]);
  return {count,revision,live,notice,error,reload,dismiss:()=>setNotice(false)};
}

export function StudioBookings({client,revision,live,onRefresh}:{client:SupabaseClient;revision:number;live:boolean;onRefresh:()=>void}){
  const [rows,setRows]=useState<Booking[]>([]);
  const [filter,setFilter]=useState<BookingStatus|'all'>('all');
  const [page,setPage]=useState(0);
  const [total,setTotal]=useState(0);
  const [selected,setSelected]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [retrying,setRetrying]=useState(false);
  const retryLock=useRef(false);
  const detailHeading=useRef<HTMLHeadingElement>(null);
  const listHeading=useRef<HTMLHeadingElement>(null);
  const [error,setError]=useAdminFeedback('error');
  const [notice,setNotice]=useAdminFeedback('success');
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');
    void(async()=>{try {
      let query=client.from('bookings').select(columns,{count:'exact'}).order('created_at',{ascending:false}).order('id',{ascending:false});
      if(filter!=='all')query=query.eq('status',filter);
      const {data,count,error}=await query.range(page*pageSize,(page+1)*pageSize-1);
      if(!active)return;
      if(error)throw error;
      const next=(data??[]) as Booking[];
      setRows(next);setTotal(count??0);
      setSelected(id=>next.some(row=>row.id===id)?id:null);
      if(page>0 && !next.length)setPage(n=>Math.max(0,n-1));
    }catch{if(active)setError('Không tải được yêu cầu. Kiểm tra kết nối hoặc migration.');}finally{if(active)setLoading(false);}})();
    return ()=>{active=false;};
  },[client,filter,page,revision]);
  async function changeStatus(row:Booking,status:BookingStatus){
    if(saving||row.status===status)return;
    setSaving(true);setError('');setNotice('');
    try{
      const {data,error}=await client.from('bookings').update({status}).eq('id',row.id).eq('status',row.status).select('id').maybeSingle();
      if(error||!data)throw new Error('Status update failed');
      setRows(old=>old.map(item=>item.id===row.id?{...item,status}:item));setNotice('Đã lưu trạng thái.');
    }catch{setError('Không lưu được trạng thái. Có thể yêu cầu đã được thay đổi ở nơi khác.');}
    finally{setSaving(false);onRefresh();}
  }
  const detail=rows.find(row=>row.id===selected);
  const selectRow=(id:string)=>{setSelected(id);setNotice('');setError('');};
  function closeDetail(){setSelected(null);requestAnimationFrame(()=>listHeading.current?.focus({preventScroll:true}));}
  useEffect(()=>{if(selected&&window.matchMedia('(max-width: 900px)').matches){detailHeading.current?.focus({preventScroll:true});detailHeading.current?.closest('article')?.scrollIntoView({block:'start',behavior:'instant'});}},[selected]);
  async function retryEmail(row:Booking){
    if(retryLock.current)return;
    if(!window.confirm('Kiểm tra Resend Logs trước khi gửi lại. Nếu email trước đã được tiếp nhận, có thể phát sinh email trùng. Tiếp tục?'))return;
    retryLock.current=true;setRetrying(true);setError('');setNotice('');
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError||!session)throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
      const res=await fetch('/api/admin/bookings/retry?id='+encodeURIComponent(row.id),{method:'POST',headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store'});
      const result=await res.json() as {reason?:string;state?:string};
      if(res.ok&&result.state==='accepted'){setRows(old=>old.map(item=>item.id===row.id?{...item,email_notification:'accepted'}:item));setNotice('Resend đã tiếp nhận email thông báo. Kiểm tra hộp thư photographer.');}
      else throw new Error(retryMessages[result.reason??'']??'Chưa xác nhận gửi email. Kiểm tra Resend Logs trước khi thử lại.');
    }catch(err){setError(err instanceof Error?err.message:'Không gửi lại được email.');}
    finally{retryLock.current=false;setRetrying(false);onRefresh();}
  }
  const canRetry=detail&&['not_sent','failed','not_configured'].includes(detail.email_notification);
  return <section className="studio-card booking-inbox booking-inbox-v2" data-detail={!!detail}>
    <header className="bi-head"><div><p className="bi-kicker">STUDIO / INBOX</p><h2 ref={listHeading} tabIndex={-1}>Hộp thư booking</h2><p className="bi-muted"><span className="bi-live-dot" data-live={live}/>{live?'Realtime đã kết nối':'Đồng bộ mỗi 60 giây'}</p></div><button className="bi-secondary" type="button" onClick={onRefresh} disabled={loading||retrying}>Làm mới</button></header>
    <div className="bi-controls"><div className="bi-tabs" aria-label="Lọc booking">{([['all','Tất cả'],['new','Mới'],['contacted','Đã liên hệ']] as const).map(([key,label])=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>{setFilter(key);setPage(0);setSelected(null);}}>{label}</button>)}</div><label className="bi-filter-select"><span className="bi-sr">Lọc trạng thái</span><select value={filter} onChange={e=>{setFilter(e.target.value as BookingStatus|'all');setPage(0);setSelected(null);}}><option value="all">Mọi trạng thái</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><span className="bi-muted">{total} yêu cầu</span></div>
    {error&&<p className="cms-error bi-feedback" role="alert">{error}</p>}{notice&&<p className="cms-notice bi-feedback" role="status">{notice}</p>}
    <div className="bi-layout" data-detail={!!detail}>
      <div className="bi-list" aria-busy={loading}>
        {loading&&!rows.length?<p className="bi-empty">Đang tải hộp thư…</p>:!rows.length&&!error?<p className="bi-empty">Chưa có yêu cầu trong mục này.</p>:rows.map(row=><button type="button" className="bi-row" key={row.id} aria-pressed={selected===row.id} onClick={()=>selectRow(row.id)}><span className="bi-avatar" aria-hidden="true">{initials(row.name)}</span><span className="bi-row-content"><span className="bi-row-top"><strong>{row.name}</strong><span className="bi-state" data-new={row.status==='new'}>{labels[row.status]??row.status}</span></span><span className="bi-kind">{row.kind} · {dateOnly(row.date)}</span><span className="bi-excerpt">{row.message}</span><time dateTime={row.created_at}>{dateTime(row.created_at)}</time></span></button>)}
        {total>pageSize&&<div className="bi-pages"><button type="button" disabled={page===0||loading} onClick={()=>{setPage(n=>n-1);setSelected(null);}}>Trước</button><span>{page+1} / {Math.ceil(total/pageSize)}</span><button type="button" disabled={(page+1)*pageSize>=total||loading} onClick={()=>{setPage(n=>n+1);setSelected(null);}}>Tiếp</button></div>}
      </div>
      {detail?<article className="bi-detail"><button className="bi-secondary bi-back" type="button" onClick={closeDetail}>Về hộp thư</button><div className="bi-person"><span className="bi-avatar bi-avatar-large" aria-hidden="true">{initials(detail.name)}</span><div><span className="bi-state" data-new={detail.status==='new'}>{labels[detail.status]??detail.status}</span><h3 ref={detailHeading} tabIndex={-1}>{detail.name}</h3><a className="bi-email" href={`mailto:${encodeURIComponent(detail.email)}`}>{detail.email}</a></div></div><dl className="bi-meta"><div><dt>Loại dự án</dt><dd>{detail.kind}</dd></div><div><dt>Ngày mong muốn</dt><dd>{dateOnly(detail.date)}</dd></div><div className="bi-wide"><dt>Ngày gửi (VN)</dt><dd>{dateTime(detail.created_at)}</dd></div></dl><div className="bi-block"><h4>Nội dung yêu cầu</h4><p className="bi-message">{detail.message}</p></div><div className="bi-notification" data-state={detail.email_notification}><div><h4>Email thông báo</h4><p>{emailLabels[detail.email_notification]??detail.email_notification}</p><small>{detail.email_notification==='accepted'?'Đã được nhà cung cấp tiếp nhận, chưa phải xác nhận đã vào hộp thư.':detail.email_notification==='pending'?'Kiểm tra Resend Logs nếu trạng thái này kéo dài.':'Gửi lại đến email photographer đã thiết lập trên server.'}</small></div>{canRetry&&<button type="button" className="bi-secondary" disabled={retrying||saving} onClick={()=>void retryEmail(detail)}>{retrying?'Đang gửi…':'Gửi lại email'}</button>}</div><div className="bi-block"><label htmlFor="bi-status-v2">Trạng thái booking</label><select id="bi-status-v2" value={detail.status} disabled={saving} onChange={e=>void changeStatus(detail,e.target.value as BookingStatus)}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div><div className="bi-actions"><StudioBookingReply key={detail.id} client={client} booking={detail} onSent={onRefresh}/>{detail.status==='new'&&<button className="bi-secondary" type="button" disabled={saving} onClick={()=>void changeStatus(detail,'read')}>Đánh dấu đã đọc</button>}</div></article>:<div className="bi-detail bi-placeholder"><span className="bi-empty-icon" aria-hidden="true">✉</span><h3>Chọn một yêu cầu</h3><p className="bi-muted">Thông tin khách hàng sẽ hiển thị tại đây.</p></div>}
    </div>
  </section>;
}
function initials(name:string){return name.trim().split(/\s+/).slice(-2).map(part=>Array.from(part)[0]??'').join('').toUpperCase()||'?';}
const retryMessages:Record<string,string>={missing_config:'Thiếu cấu hình Resend trên server. Kiểm tra 3 biến môi trường và khởi động lại.',invalid_key:'API key Resend không hợp lệ hoặc hết hạn.',sender_or_permission:'Resend từ chối quyền gửi. Kiểm tra API key, domain gửi và email nhận thử nghiệm.',invalid_email_config:'Thông tin email không hợp lệ hoặc tên miền chưa xác minh. Xem Resend Logs.',rate_limit:'Resend đang giới hạn gửi. Kiểm tra quota rồi thử lại.',idempotency_conflict:'Yêu cầu gửi trùng hoặc thông tin gửi đã thay đổi. Kiểm tra Resend Logs.',provider_unavailable:'Dịch vụ Resend tạm thời không phản hồi.',network_or_timeout:'Kết nối bị gián đoạn. Kiểm tra Resend Logs trước khi gửi lại.',not_retryable:'Yêu cầu đang gửi, đã được tiếp nhận hoặc không còn tồn tại.',status_unconfirmed:'Chưa xác nhận được trạng thái lưu. Kiểm tra Resend Logs; không gửi lặp.',unauthorized:'Phiên đăng nhập không hợp lệ. Đăng nhập lại.',forbidden:'Tài khoản không có quyền gửi lại email.',database_error:'Không truy cập được dữ liệu booking.',server_config:'Thiếu cấu hình Supabase trên server.'};
