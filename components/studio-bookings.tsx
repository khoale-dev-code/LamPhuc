'use client';
import { useAdminFeedback, useAdminSnackbar } from './admin-snackbar';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import './studio-bookings.css';

type BookingStatus = 'new' | 'read' | 'contacted' | 'confirmed' | 'completed' | 'closed';
type Booking = { id:string; name:string; email:string; kind:string; date:string|null; message:string; status:BookingStatus; created_at:string; email_notification:string };
const labels: Record<BookingStatus,string> = { new:'Mới', read:'Đã đọc', contacted:'Đã liên hệ', confirmed:'Đã xác nhận', completed:'Hoàn thành', closed:'Đã đóng' };
const emailLabels: Record<string,string> = { not_sent:'Chưa gửi (dữ liệu cũ)', pending:'Đang xử lý', accepted:'Resend đã tiếp nhận', failed:'Lỗi / chưa xác nhận gửi', not_configured:'Chưa cấu hình email' };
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
    const channel=client.channel(`fotolp-bookings-${crypto.randomUUID?.()??Math.random().toString(36).slice(2)}`)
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
  return <section className="studio-card booking-inbox">
    <div className="bi-toolbar"><div><h2>Hộp thư booking</h2><p className="bi-muted">{live?'Realtime đang kết nối':'Kiểm tra định kỳ mỗi 60 giây khi mở Admin'}</p></div><button type="button" onClick={onRefresh} disabled={loading}>Làm mới</button></div>
    <div className="bi-filter"><label>Trạng thái<select value={filter} onChange={e=>{setFilter(e.target.value as BookingStatus|'all');setPage(0);setSelected(null);}}><option value="all">Tất cả yêu cầu</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><span>{total} yêu cầu</span></div>
    {error&&<p className="cms-error" role="alert">{error}</p>}{notice&&<p className="cms-notice" role="status">{notice}</p>}
    <div className="bi-layout" data-detail={!!detail}>
      <div className="bi-list" aria-busy={loading}>
        {loading&&!rows.length?<p className="bi-muted">Đang tải...</p>:!rows.length&&!error?<p className="bi-muted">Chưa có yêu cầu trong mục này.</p>:rows.map(row=><button type="button" className="bi-row" key={row.id} aria-pressed={selected===row.id} onClick={()=>{setSelected(row.id);setNotice('');}}><span className="bi-row-top"><strong>{row.name}</strong><span className="bi-state" data-new={row.status==='new'}>{labels[row.status]??row.status}</span></span><span className="bi-kind">{row.kind} · {dateOnly(row.date)}</span><span className="bi-excerpt">{row.message}</span><time dateTime={row.created_at}>{dateTime(row.created_at)}</time></button>)}
        {total>pageSize&&<div className="bi-pages"><button type="button" disabled={page===0||loading} onClick={()=>{setPage(n=>n-1);setSelected(null);}}>Trước</button><span>{page+1} / {Math.ceil(total/pageSize)}</span><button type="button" disabled={(page+1)*pageSize>=total||loading} onClick={()=>{setPage(n=>n+1);setSelected(null);}}>Tiếp</button></div>}
      </div>
      {detail?<article className="bi-detail"><button className="bi-back" type="button" onClick={()=>setSelected(null)}>Về hộp thư</button><h3>{detail.name}</h3><a className="bi-email" href={`mailto:${encodeURIComponent(detail.email)}`}>{detail.email}</a><dl><div><dt>Loại dự án</dt><dd>{detail.kind}</dd></div><div><dt>Ngày mong muốn</dt><dd>{dateOnly(detail.date)}</dd></div><div><dt>Ngày gửi (VN)</dt><dd>{dateTime(detail.created_at)}</dd></div><div><dt>Email thông báo</dt><dd>{emailLabels[detail.email_notification]??detail.email_notification}</dd></div></dl><h4>Nội dung yêu cầu</h4><p className="bi-message">{detail.message}</p><label>Cập nhật trạng thái<select value={detail.status} disabled={saving} onChange={e=>void changeStatus(detail,e.target.value as BookingStatus)}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><div className="bi-actions">{detail.status==='new'&&<button type="button" disabled={saving} onClick={()=>void changeStatus(detail,'read')}>Đánh dấu đã đọc</button>}<a className="bi-reply" href={`mailto:${encodeURIComponent(detail.email)}?subject=${encodeURIComponent('Re: '+detail.kind+' booking enquiry')}`}>Trả lời qua email</a></div></article>:<div className="bi-detail bi-placeholder">Chọn một yêu cầu để xem chi tiết.</div>}
    </div>
  </section>;
}
