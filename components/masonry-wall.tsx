'use client';
import { Children, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import '../app/photo-performance.css';

// Assign columns once per width change. Late image sizes only shift the
// following items in the same column; they never reshuffle the whole wall.
function PackedMasonryWall({children,few,stagger=false}:{children:ReactNode;few:boolean;stagger?:boolean}){
  const root=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const wall=root.current;
    if(!wall || typeof ResizeObserver==='undefined' || mobileColumns()>0)return;
    const items=Array.from(wall.querySelectorAll<HTMLElement>(':scope > .fp-wall-item'));
    if(!items.length)return;
    const index=new Map<Element,number>(items.map((item,i)=>[item,i]));
    let heights:number[]=[], columns:number[]=[], count=0, gap=0, cell=0, lastWidth=0;
    let frame=0, widthDirty=false, changed=new Set<number>();
    const offset=(i:number)=>stagger?Math.min(i*gap*.75,30):0;
    const setHeight=(bottoms:number[])=>{
      const height=`${Math.max(0,Math.max(...bottoms)-gap)}px`;
      if(wall.style.height!==height)wall.style.height=height;
    };
    const rebuild=()=>{
      const width=wall.clientWidth;
      if(!width)return;
      lastWidth=width;
      const style=getComputedStyle(wall);
      count=Math.max(1,Math.min(items.length,Number(style.getPropertyValue('--fp-packed-cols'))||1));
      gap=parseFloat(style.columnGap)||0;
      cell=(width-gap*(count-1))/count;
      items.forEach(item=>{item.style.width=`${cell}px`;});
      heights=items.map(item=>item.getBoundingClientRect().height);
      const bottoms=Array.from({length:count},(_,i)=>offset(i));
      columns=items.map((item,i)=>{
        const col=bottoms.indexOf(Math.min(...bottoms));
        item.style.left=`${col*(cell+gap)}px`;
        item.style.top=`${bottoms[col]}px`;
        bottoms[col]+=heights[i]+gap;
        return col;
      });
      setHeight(bottoms);
    };
    const flush=()=>{
      frame=0;
      if(widthDirty){widthDirty=false;changed.clear();rebuild();return;}
      if(!changed.size||!count)return;
      const bottoms=Array.from({length:count},(_,i)=>offset(i));
      items.forEach((item,i)=>{
        const col=columns[i];
        if(changed.has(col)){
          const top=`${bottoms[col]}px`;
          if(item.style.top!==top)item.style.top=top;
        }
        bottoms[col]+=heights[i]+gap;
      });
      setHeight(bottoms);changed.clear();
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(flush);};
    wall.dataset.masonry='packed';
    rebuild();
    const observer=new ResizeObserver(entries=>{
      for(const entry of entries){
        if(entry.target===wall){
          if(Math.abs(wall.clientWidth-lastWidth)>0.5){widthDirty=true;schedule();}
          continue;
        }
        const i=index.get(entry.target);
        if(i===undefined||columns[i]===undefined)continue;
        const h=entry.borderBoxSize?.[0]?.blockSize??entry.contentRect.height;
        if(Math.abs(h-heights[i])>0.5){heights[i]=h;changed.add(columns[i]);schedule();}
      }
    });
    observer.observe(wall);items.forEach(item=>observer.observe(item));
    // Toolbar height changes on iOS must not cause a full wall re-measure.
    // Width and individual image changes are already handled by ResizeObserver.
    return()=>{
      observer.disconnect();cancelAnimationFrame(frame);
      delete wall.dataset.masonry;wall.style.removeProperty('height');
      items.forEach(item=>{for(const key of ['width','left','top'])item.style.removeProperty(key);});
    };
  },[children,few,stagger]);
  return <div ref={root} className="fp-photo-wall" data-few={few?'true':'false'} aria-label="Photographs">{children}</div>;
}

// Native columns on touch devices: no image observers, animation frames, or
// absolute-position recalculations. Column membership changes only at a breakpoint.
const mobileQueries=['(hover: none) and (pointer: coarse)','(max-width: 300px)','(max-width: 650px)','(max-width: 1050px)','(min-width: 1800px)'];
function mobileColumns(){
  if(typeof window==='undefined'||!window.matchMedia(mobileQueries[0]).matches)return 0;
  if(window.matchMedia(mobileQueries[1]).matches)return 1;
  if(window.matchMedia(mobileQueries[2]).matches)return 2;
  if(window.matchMedia(mobileQueries[3]).matches)return 3;
  return window.matchMedia(mobileQueries[4]).matches?5:4;
}
function subscribeMobile(callback:()=>void){
  const queries=mobileQueries.map(query=>window.matchMedia(query));
  queries.forEach(query=>query.addEventListener('change',callback));
  return()=>queries.forEach(query=>query.removeEventListener('change',callback));
}
const serverColumns=()=>0;
export function MasonryWall({children,few,stagger=false}:{children:ReactNode;few:boolean;stagger?:boolean}){
  const mobile=useSyncExternalStore(subscribeMobile,mobileColumns,serverColumns);
  if(!mobile)return <PackedMasonryWall few={few} stagger={stagger}>{children}</PackedMasonryWall>;
  const tiles=Children.toArray(children);
  const count=Math.max(1,Math.min(mobile,few?3:mobile,tiles.length));
  const columns=Array.from({length:count},()=>[] as ReactNode[]);
  tiles.forEach((tile,index)=>columns[index%count].push(tile));
  return <div className="fp-photo-wall" data-masonry="native-columns" data-few={few?'true':'false'} data-stagger={stagger?'true':'false'} aria-label="Photographs">
    {columns.map((column,index)=><div className="fp-native-column" key={index} style={{paddingTop:stagger?Math.min(index*7,21):0}}>{column}</div>)}
  </div>;
}
