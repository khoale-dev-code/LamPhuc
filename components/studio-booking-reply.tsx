'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {useAdminSnackbar} from './admin-snackbar';
import './studio-booking-reply.css';
type Booking={id:string;name:string;email:string;kind:string};
type History={id:string;recipient:string;subject:string;body:string;state:string;reason:string|null;created_at:string;provider_id:string|null};
const errors:Record<string,string>={missing_config:'Thiếu cấu hình Resend hoặc email nhận phản hồi trên server.',sender_or_permission:'Resend từ chối quyền gửi (403). Cần xác minh tên miền gửi và kiểm tra API key. Bạn có thể mở Gmail thay thế.',invalid_key:'API key Resend không hợp lệ.',rate_limit:'Đã vượt giới hạn gửi. Kiểm tra quota Resend.',invalid_recipient:'Email khách hàng không hợp lệ.',invalid_input:'Kiểm tra tiêu đề và nội dung email.',unauthorized:'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.',forbidden:'Tài khoản không có quyền gửi email.',database_error:'Không truy cập được lịch sử. Kiểm tra migration SQL.',not_found:'Booking không còn tồn tại.',provider_rejected:'Resend từ chối email. Kiểm tra Resend Logs.',status_unconfirmed:'Chưa xác nhận kết quả gửi. Kiểm tra Resend Logs trước khi gửi lại.'};
const stateLabels:Record<string,string>={accepted:'Resend đã tiếp nhận',failed:'Gửi thất bại',pending:'Đang xử lý / chưa xác nhận',unknown:'Chưa xác nhận kết quả'};
const pageSize=10;
function requestId(){const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const s=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`;}
export function StudioBookingReply({client,booking,onSent}:{client:SupabaseClient;booking:Booking;onSent:()=>void}){
  const notify=useAdminSnackbar();
  const defaultSubject=`Re: ${booking.kind} booking enquiry`.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,180);
  const [open,setOpen]=useState(false),[subject,setSubject]=useState(defaultSubject),[body,setBody]=useState('');
  const [sending,setSending]=useState(false),[error,setError]=useState(''),[uncertain,setUncertain]=useState(false);
  const [history,setHistory]=useState<History[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(0),[loading,setLoading]=useState(true),[historyError,setHistoryError]=useState('');
  const lock=useRef(false),ticket=useRef(0),active=useRef(true),formRef=useRef<HTMLFormElement>(null);
  const refresh=useCallback(async()=>{
    const n=++ticket.current;setLoading(true);setHistoryError('');
    try{const {data,count,error}=await client.from('booking_replies').select('id,recipient,subject,body,state,reason,created_at,provider_id',{count:'exact'}).eq('booking_id',booking.id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*pageSize,(page+1)*pageSize-1);
      if(n!==ticket.current||!active.current)return;if(error)throw error;setHistory((data??[]) as History[]);setTotal(count??0);
    }catch{if(n===ticket.current&&active.current)setHistoryError('Không tải được lịch sử. Kiểm tra migration 09 và quyền Admin.');}
    finally{if(n===ticket.current&&active.current)setLoading(false);}
  },[client,booking.id,page]);
  useEffect(()=>{active.current=true;void refresh();return()=>{active.current=false;++ticket.current;};},[refresh]);
  const showComposer=()=>{setOpen(true);requestAnimationFrame(()=>formRef.current?.scrollIntoView({block:'nearest'}));};
  const gmail=`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(booking.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailto=`mailto:${encodeURIComponent(booking.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  async function send(){
    if(lock.current||uncertain||!subject.trim()||!body.trim()||historyError||loading)return;
    if(history.some(item=>item.state==='pending'||item.state==='unknown')&&!window.confirm('Có lần gửi trước chưa được xác nhận. Chỉ tiếp tục nếu đã kiểm tra Resend Logs và tránh gửi trùng.'))return;
    if(!window.confirm(`Gửi email này đến ${booking.email}?`))return;
    lock.current=true;setSending(true);setError('');
    let requested=false;
    try{
      const {data:{session},error}=await client.auth.getSession();if(error||!session)throw new Error(errors.unauthorized);
      const id=requestId();requested=true;
      const res=await fetch('/api/admin/bookings/reply',{method:'POST',headers:{Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({id,bookingId:booking.id,subject,body}),cache:'no-store'});
      const result=await res.json() as {state?:string;reason?:string};
      if(res.ok&&result.state==='accepted'){
        if(active.current){setBody('');setOpen(false);setUncertain(false);}
        notify('success','Resend đã tiếp nhận email. Đã lưu lịch sử và cập nhật booking nếu cần.');onSent();
      }else{
        const unknown=result.state==='unknown'||result.state==='pending'||(!result.reason&&res.status>=500);
        if(active.current)setUncertain(unknown);
        requested=false;
        throw new Error(unknown?errors.status_unconfirmed:errors[result.reason??'']??'Không gửi được email. Kiểm tra Resend Logs.');
      }
    }catch(err){const msg=requested?errors.status_unconfirmed:err instanceof Error?err.message:'Không gửi được email.';if(active.current){setError(msg);if(requested)setUncertain(true);}notify('error',msg);}
    finally{lock.current=false;if(active.current){setSending(false);if(page!==0)setPage(0);else void refresh();}}
  }
  return <section className="br-panel" aria-label="Trả lời và lịch sử email">
    <div className="br-title"><div><p className="br-kicker">EMAIL / REPLY</p><h3>Trả lời khách</h3><p>Soạn email và lưu lịch sử ngay trong Admin.</p></div></div>
    {!open?<button type="button" className="br-primary" onClick={showComposer}>Soạn email</button>:<form ref={formRef} className="br-form" onSubmit={e=>{e.preventDefault();void send();}}>
      <div className="br-recipient"><span>Người nhận</span><strong>{booking.email}</strong></div>
      <label>Tiêu đề<input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={180} required disabled={sending||uncertain}/></label>
      <label>Nội dung<textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={10000} rows={7} required disabled={sending||uncertain} placeholder="Nhập nội dung trả lời khách hàng…"/></label>
      <div className="br-tools"><button className="bi-secondary" type="button" disabled={sending||uncertain||!!body.trim()} onClick={()=>setBody(`Chào ${booking.name},\n\nCảm ơn bạn đã quan tâm đến dịch vụ chụp ảnh của mình. Mình đã nhận được yêu cầu ${booking.kind} của bạn.\n\nMình mong được trao đổi thêm về ý tưởng, thời gian và địa điểm chụp.\n\nTrân trọng,\nLâm Phúc`)}>Dùng mẫu trả lời</button><span>{body.length}/10000</span></div>
      <p className="br-hint">Sau khi Resend tiếp nhận email, booking mới hoặc đã đọc sẽ chuyển sang Đã liên hệ.</p>
      {error&&<p className="br-error" role="alert">{error}</p>}
      {uncertain&&<button className="bi-secondary" type="button" onClick={()=>{if(window.confirm('Bạn đã kiểm tra Resend Logs và chắc chắn email trước chưa được gửi?')){setUncertain(false);setError('');}}}>Đã kiểm tra log, cho phép soạn lại</button>}
      <div className="br-actions"><button className="br-primary" type="submit" disabled={sending||uncertain||loading||!!historyError||!subject.trim()||!body.trim()}>{sending?'Đang gửi…':'Gửi email'}</button><button className="bi-secondary" type="button" disabled={sending} onClick={()=>setOpen(false)}>Đóng bản soạn</button></div>
    </form>}
    <div className="br-fallback"><a href={gmail} target="_blank" rel="noopener noreferrer">Mở Gmail</a><a href={mailto}>Ứng dụng email</a></div>
    <p className="br-hint">Email gửi ngoài Admin không tự lưu lịch sử hoặc đổi trạng thái.</p>
    <div className="br-history-head"><h4>Lịch sử gửi email <span>{total}</span></h4><button className="bi-secondary" type="button" onClick={()=>void refresh()} disabled={loading||sending}>Làm mới</button></div>
    {historyError?<p className="br-error" role="alert">{historyError}</p>:loading&&!history.length?<p className="br-hint">Đang tải lịch sử…</p>:!history.length?<p className="br-hint">Chưa có email nào được gửi từ Admin.</p>:<div className="br-history">{history.map(item=><details key={item.id}><summary><span className="br-history-subject">{item.subject}</span><span className="br-history-state" data-state={item.state}>{stateLabels[item.state]??item.state}</span><time>{new Date(item.created_at).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'})}</time></summary><div className="br-history-body"><p>Đến: {item.recipient}</p><p className="br-text">{item.body}</p>{item.state!=='accepted'&&<p className="br-hint">{errors[item.reason??'']??'Kiểm tra Resend Logs trước khi gửi lại.'}</p>}{item.provider_id&&<p className="br-hint">Mã Resend: {item.provider_id}</p>}</div></details>)}</div>}
    {total>pageSize&&<div className="bi-pages"><button type="button" disabled={page===0||loading||sending} onClick={()=>setPage(p=>p-1)}>Trước</button><span>{page+1} / {Math.ceil(total/pageSize)}</span><button type="button" disabled={(page+1)*pageSize>=total||loading||sending} onClick={()=>setPage(p=>p+1)}>Sau</button></div>}
  </section>;
}
