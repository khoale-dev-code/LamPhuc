import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {defaultHome, HOME_BUCKET, HOME_COLUMNS, type HomeSettings} from './home-settings';
export async function getHomeSettings():Promise<{settings:HomeSettings;image:string|null}> {
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
  const fallback={settings:defaultHome,image:null};
  if(!url||!key)return fallback;
  try {
    const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
    const {data,error}=await client.from('portfolio_home').select(HOME_COLUMNS).eq('id',1).maybeSingle();
    if(error||!data)return fallback;
    const settings=data as HomeSettings;
    return {settings,image:settings.image_path?client.storage.from(HOME_BUCKET).getPublicUrl(settings.image_path).data.publicUrl:null};
  }catch{return fallback;}
}
