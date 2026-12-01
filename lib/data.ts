import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import { demoProjects, type Project } from './projects';
import { defaultCategories, type PortfolioCategory } from './portfolio-types';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
const demoEnabled = process.env.FOTOLP_DEMO_FALLBACK !== 'false';
export const bookingEnabled = Boolean(url && process.env.SUPABASE_SECRET_KEY);

type Portfolio = { projects: Project[]; demo: boolean; unavailable: boolean };
function fallback(unavailable = false): Portfolio {
  return { projects: demoEnabled ? demoProjects : [], demo: demoEnabled, unavailable };
}
function publicClient() {
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

export const getPortfolio = cache(async (): Promise<Portfolio> => {
  try {
    const client = publicClient();
    if (!client) return fallback();
    const { data, error } = await client.from('projects')
      .select('slug,title,category,cover,description,images,sort_order')
      .eq('published', true).order('sort_order').order('slug');
    if (error) throw error;
    const projects = ((data ?? []) as (Omit<Project,'category'> & {category:string|null})[]).map(project=>({...project,category:project.category??''}));
    // Never mix temporary reference photos with published CMS projects.
    return projects.length ? { projects, demo: false, unavailable: false } : fallback();
  } catch (error) {
    console.error('Portfolio query failed', error);
    return fallback(true);
  }
});

function includeDemoCategories(categories: PortfolioCategory[]): PortfolioCategory[] {
  const result = [...categories];
  for (const item of defaultCategories) {
    // Keep user-managed categories, including their ordering and slug.
    if (result.some(category => category.name === item.name)) continue;
    if (!demoProjects.some(project => project.category === item.name)) continue;
    let slug = item.slug;
    while (result.some(category => category.slug === slug)) slug = `demo-${slug}`;
    result.push({ ...item, slug });
  }
  return result;
}

export const getCategories = cache(async (): Promise<PortfolioCategory[]> => {
  try {
    const client = publicClient();
    if (!client) return defaultCategories;
    const { data, error } = await client.from('portfolio_categories')
      .select('slug,name,sort_order').order('sort_order').order('name');
    if (error) throw error;
    const categories = (data ?? []) as PortfolioCategory[];
    const { demo } = await getPortfolio();
    return demo ? includeDemoCategories(categories) : categories;
  } catch (error) {
    console.error('Category query failed', error);
    return defaultCategories;
  }
});
