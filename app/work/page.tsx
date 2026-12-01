import Link from 'next/link';
import { getProjectIndex, getCategories } from '@/lib/data';
import { getSite } from '@/lib/site-data';
import { MasonryWall } from '@/components/masonry-wall';
import { PortfolioPhoto } from '@/components/portfolio-photo';
import '../photo-wall.css';
import './project-wall.css';
import './project-transition.css';
export const dynamic='force-dynamic';
export default async function WorkPage({searchParams}:{searchParams:Promise<{view?:string|string[]}>}){
  const {view}=await searchParams;
  const [{projects,demo,unavailable},categories,site]=await Promise.all([getProjectIndex(),getCategories(),getSite()]);
  const filters=categories.filter(c=>projects.some(p=>p.category===c.name));
  const category=typeof view==='string'?filters.find(c=>c.slug===view):undefined;
  const selected=category?projects.filter(p=>p.category===category.name):projects;
  return <main id="main" className="fp-photo-home fp-project-wall fp3-projects" data-count={selected.length}>
    <div className="fp3-work-heading"><h1>Projects</h1><span>{selected.length} {selected.length===1?'project':'projects'}</span></div>
    {(filters.length>1||(filters.length===1&&projects.some(p=>p.category!==filters[0].name)))&&<nav className="fp3-filters" aria-label="Filter projects"><Link href="/work" aria-current={!category?'page':undefined}>All</Link>{filters.map(c=><Link href={`/work?view=${encodeURIComponent(c.slug)}`} aria-current={category?.slug===c.slug?'page':undefined} key={c.slug}>{c.name}</Link>)}</nav>}
    {selected.length?<MasonryWall few={selected.length<7}>{selected.map((p,i)=><figure className="fp-wall-item" key={p.slug}><Link href={`/work/${encodeURIComponent(p.slug)}`} prefetch={i < 2 ? true : undefined} aria-label={`View project: ${p.title}`}><PortfolioPhoto src={p.cover} alt={p.title} storageUrl={process.env.SUPABASE_URL||''} eager={i<4} priority={i===0}/><span className="fp-project-card-caption"><span>{p.title}{p.category&&<small>{p.category}</small>}</span></span></Link></figure>)}</MasonryWall>:<section className="fp-wall-empty"><p>{unavailable?'The portfolio is temporarily unavailable.':'New work coming soon.'}</p><a href={site.behance} target="_blank" rel="noreferrer">view Behance ↗</a></section>}
    {demo&&selected.length>0&&<p className="fp-wall-credit">Sample archive · reference images</p>}
  </main>;
}
