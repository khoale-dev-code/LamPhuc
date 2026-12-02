import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { replyConfig, sendBookingReply, validEmail } from '@/lib/booking-reply-email';
export const runtime='nodejs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const respond=(reason:string,status:number,state?:string)=>NextResponse.json({reason,state},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
  const origin=request.headers.get('origin');
  if(origin&&origin!==new URL(request.url).origin)return respond('forbidden',403);
  const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!token)return respond('unauthorized',401);
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!key)return respond('server_config',503);
  let claimed=false;
  try{
    const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError}=await db.auth.getUser(token);
    if(authError||!user)return respond('unauthorized',401);
    const {data:admin,error:adminError}=await db.from('portfolio_admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if(adminError)return respond('database_error',503);
    if(!admin)return respond('forbidden',403);
    if(Number(request.headers.get('content-length')??0)>80000)return respond('invalid_input',400);
    let input:unknown;
    try{const raw=await request.text();if(raw.length>80000)return respond('invalid_input',400);input=JSON.parse(raw);}catch{return respond('invalid_input',400);}
    if(!input||typeof input!=='object')return respond('invalid_input',400);
    const {id,bookingId,subject:rawSubject,body:rawBody}=input as Record<string,unknown>;
    if(typeof id!=='string'||!uuid.test(id)||typeof bookingId!=='string'||!uuid.test(bookingId)||typeof rawSubject!=='string'||typeof rawBody!=='string')return respond('invalid_input',400);
    const subject=rawSubject.trim(),body=rawBody.trim();
    if(!subject||subject.length>180||/[\x00-\x1f\x7f]/.test(subject)||!body||body.length>10000||body.includes('\0'))return respond('invalid_input',400);
    // Always use the recipient stored in the booking, never an address supplied by the browser.
    const {data:booking,error:bookingError}=await db.from('bookings').select('email').eq('id',bookingId).maybeSingle();
    if(bookingError)return respond('database_error',503);
    if(!booking)return respond('not_found',404);
    if(!validEmail(booking.email))return respond('invalid_recipient',400);
    const config=replyConfig();
    if(!config)return respond('missing_config',503);
    const {error:claimError}=await db.from('booking_replies').insert({id,booking_id:bookingId,admin_id:user.id,recipient:booking.email,subject,body,state:'pending'});
    if(claimError){
      if(claimError.code!=='23505')return respond('database_error',503);
      const {data:existing,error:existingError}=await db.from('booking_replies').select('booking_id,admin_id,subject,body,state,reason').eq('id',id).maybeSingle();
      if(existingError)return respond('status_unconfirmed',503,'unknown');
      if(!existing||existing.booking_id!==bookingId||existing.admin_id!==user.id||existing.subject!==subject||existing.body!==body)return respond('idempotency_conflict',409,'unknown');
      return respond(existing.reason??'status_unconfirmed',existing.state==='accepted'?200:409,existing.state);
    }
    claimed=true;
    const result=await sendBookingReply(config,id,booking.email,subject,body);
    const {error:finishError}=await db.rpc('fotolp_finish_booking_reply',{p_id:id,p_state:result.state,p_reason:result.reason,p_provider_id:result.providerId});
    if(finishError){console.warn('Booking reply finalization unconfirmed',id);return respond('status_unconfirmed',503,'unknown');}
    return respond(result.reason,result.state==='accepted'?200:502,result.state);
  }catch{return respond(claimed?'status_unconfirmed':'server_error',503,claimed?'unknown':undefined);}
}
