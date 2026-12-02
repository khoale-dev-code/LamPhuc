'use client';
import { useRef, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAdminFeedback } from './admin-snackbar';
import './studio-password.css';

type PasswordFieldProps = { id: string; label: string; value: string; onChange: (value:string)=>void; autoComplete: 'current-password'|'new-password'; invalid?: boolean };
function PasswordField({id,label,value,onChange,autoComplete,invalid}:PasswordFieldProps){
  const [show,setShow]=useState(false);
  return <div className="spw-field"><label htmlFor={id}>{label}</label><div className="spw-input"><input id={id} name={id} type={show?'text':'password'} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} required value={value} aria-invalid={invalid||undefined} onChange={e=>onChange(e.target.value)}/><button type="button" aria-label={`${show?'Ẩn':'Hiện'} ${label.toLowerCase()}`} aria-pressed={show} onClick={()=>setShow(v=>!v)}>{show?'Ẩn':'Hiện'}</button></div></div>;
}
export function StudioPassword({client,email,userId,onBusy}:{client:SupabaseClient;email:string;userId:string;onBusy:(v:boolean)=>void}){
  const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useAdminFeedback('error'),[notice,setNotice]=useAdminFeedback('success');
  const locked=useRef(false);
  const validLength=next.length>=12, different=!!next&&next!==current, matches=!!confirm&&confirm===next;
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(locked.current)return;
    setNotice('');setError('');
    if(!email||!current||!validLength||!different||!matches){setError('Kiểm tra mật khẩu hiện tại và các yêu cầu mật khẩu mới.');return;}
    locked.current=true;setBusy(true);onBusy(true);
    try{
      // Verify the existing password through Supabase Auth, not local storage.
      const verified=await client.auth.signInWithPassword({email,password:current});
      if(verified.error)throw verified.error;
      if(verified.data.user?.id!==userId)throw new Error('Phiên đăng nhập không khớp. Vui lòng đăng nhập lại.');
      // The extra current_password field is supported by recent Supabase Auth SDKs.
      // Existing SDKs still get the same verified sign-in + updateUser flow.
      const attributes={password:next,current_password:current};
      const result=await client.auth.updateUser(attributes);
      if(result.error)throw result.error;
      setCurrent('');setNext('');setConfirm('');setNotice('Đã đổi mật khẩu thành công.');
    }catch(e){
      const code=typeof e==='object'&&e!==null&&'code' in e?String(e.code):'';
      const text=e instanceof Error?e.message:'Không thể đổi mật khẩu. Vui lòng thử lại.';
      setError(code==='invalid_credentials'?'Mật khẩu hiện tại không đúng.':text);
    }finally{locked.current=false;setBusy(false);onBusy(false);}
  }
  return <section className="studio-card studio-setting spw-card"><div className="spw-account"><div className="spw-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></div><div><p className="spw-eyebrow">BẢO MẬT TÀI KHOẢN</p><h2>Đổi mật khẩu</h2><p className="spw-email">{email}</p></div></div>
    <form onSubmit={submit} aria-busy={busy}><fieldset disabled={busy}>
      <input className="spw-username" type="text" name="username" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true"/>
      <PasswordField id="spw-current" label="Mật khẩu hiện tại" value={current} onChange={setCurrent} autoComplete="current-password"/>
      <div className="spw-divider"/>
      <PasswordField id="spw-new" label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" invalid={!!next&&!validLength}/>
      <PasswordField id="spw-confirm" label="Xác nhận mật khẩu mới" value={confirm} onChange={setConfirm} autoComplete="new-password" invalid={!!confirm&&!matches}/>
      <ul className="spw-checks" aria-label="Yêu cầu mật khẩu">{[[validLength,'Ít nhất 12 ký tự'],[different,'Khác mật khẩu hiện tại'],[matches,'Hai mật khẩu mới trùng khớp']].map(([ok,label])=><li key={String(label)} data-valid={!!ok}><span aria-hidden="true">{ok?'✓':'○'}</span>{label}</li>)}</ul>
      {error&&<p className="cms-error" role="alert">{error}</p>}{notice&&<p className="cms-notice" role="status">{notice}</p>}
      <div className="spw-actions"><button type="submit" className="cms-primary" disabled={busy||!email||!current||!validLength||!different||!matches}>{busy?'Đang cập nhật…':'Cập nhật mật khẩu'}</button></div>
    </fieldset></form>
  </section>;
}
