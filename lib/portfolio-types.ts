export type PortfolioCategory = { slug: string; name: string; sort_order: number };
export const defaultCategories: PortfolioCategory[] = ['Fashion','Portrait','Editorial','Lifestyle','Lookbook','Catalog'].map((name,i) => ({slug:name.toLowerCase(),name,sort_order:(i+1)*10}));
export function makeSlug(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70).replace(/-+$/g,'');
}
