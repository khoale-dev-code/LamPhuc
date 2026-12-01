import type { SupabaseClient } from '@supabase/supabase-js';

/** TUS retries interrupted transfers within the current upload. No secret key on the client. */
export async function uploadStudioImage(client:SupabaseClient,url:string,key:string,file:File,path:string,onProgress:(percent:number)=>void):Promise<void>{
  const {data,error}=await client.auth.getSession();
  if(error||!data.session)throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  const origin=new URL(url); if(/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname))origin.hostname=origin.hostname.replace('.supabase.co','.storage.supabase.co');
  const {Upload}=await import('tus-js-client');
  await new Promise<void>((resolve,reject)=>{
    const upload=new Upload(file,{endpoint:`${origin.origin}/storage/v1/upload/resumable`,retryDelays:[0,1000,3000,5000,10000],headers:{authorization:`Bearer ${data.session!.access_token}`,apikey:key},metadata:{bucketName:'fotolp-images',objectName:path,contentType:file.type,cacheControl:'31536000'},uploadDataDuringCreation:true,chunkSize:6*1024*1024,storeFingerprintForResuming:false,removeFingerprintOnSuccess:true,onError:reject,onProgress:(sent,total)=>onProgress(total?Math.min(100,Math.round(sent/total*100)):0),onSuccess:()=>resolve()});
    upload.start();
  });
}
