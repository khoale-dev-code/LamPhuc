import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { cleanSite, defaultSite, SITE_COLUMNS, type SiteSettings } from './site-settings';
export const getSite = cache(async (): Promise<SiteSettings> => {
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return defaultSite;
  try {
    const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
    const {data,error}=await client.from('portfolio_site').select(SITE_COLUMNS).eq('id',1).maybeSingle();
    if(error||!data)return defaultSite;
    return cleanSite(data as SiteSettings);
  }catch{return defaultSite;}
});
