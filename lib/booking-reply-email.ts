import 'server-only';
export type ReplyResult = {state:'accepted'|'failed'|'unknown'; reason:string; providerId:string|null};
export function validEmail(value:string){return value.length<=254 && /^[^\s@<>,;\x00-\x1f\x7f]+@[^\s@<>,;\x00-\x1f\x7f]+\.[^\s@<>,;\x00-\x1f\x7f]+$/.test(value);}
export function replyConfig(){
  const key=process.env.RESEND_API_KEY?.trim();
  const from=process.env.BOOKING_EMAIL_FROM?.trim();
  const replyTo=(process.env.BOOKING_REPLY_TO?.trim()||process.env.BOOKING_EMAIL_TO?.trim());
  if(!key||!from||!replyTo||!validEmail(replyTo)||/[\r\n]/.test(from))return null;
  return {key,from,replyTo};
}
export async function sendBookingReply(config:NonNullable<ReturnType<typeof replyConfig>>,id:string,to:string,subject:string,body:string):Promise<ReplyResult>{
  try{
    const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${config.key}`,'Content-Type':'application/json','Idempotency-Key':`fotolp-reply-${id}`},body:JSON.stringify({from:config.from,to:[to],reply_to:config.replyTo,subject,text:body}),cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!res.ok){
      const reason=res.status===401?'invalid_key':res.status===403?'sender_or_permission':res.status===429?'rate_limit':res.status===409?'idempotency_conflict':res.status>=500?'provider_unavailable':'provider_rejected';
      return {state:res.status>=500||res.status===409||res.status===408?'unknown':'failed',reason,providerId:null};
    }
    const data=await res.json() as {id?:unknown};
    if(typeof data.id!=='string'||!data.id)return {state:'unknown',reason:'status_unconfirmed',providerId:null};
    return {state:'accepted',reason:'accepted',providerId:data.id};
  }catch{return {state:'unknown',reason:'network_or_timeout',providerId:null};}
}
