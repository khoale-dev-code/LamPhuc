import type { NextConfig } from 'next';
const remotePatterns: NonNullable<NonNullable<NextConfig['images']>['remotePatterns']> = [];
try {
  const url = new URL(process.env.SUPABASE_URL || '');
  if (url.protocol === 'https:' || url.protocol === 'http:') {
    remotePatterns.push({protocol:url.protocol==='https:'?'https':'http',hostname:url.hostname,port:url.port,pathname:'/storage/v1/object/public/**'});
  }
} catch { /* Local demo works without Supabase. */ }
const config: NextConfig = { poweredByHeader: false, images:{remotePatterns,formats:['image/webp'],minimumCacheTTL:604800} };
export default config;
