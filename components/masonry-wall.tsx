'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import '../app/photo-performance.css';

// Batch geometry reads/writes only when image sizes or viewport width change.
// No implicit 1px grid tracks, and no state updates during ordinary scrolling.
export function MasonryWall({children,few,stagger=false}:{children:ReactNode;few:boolean;stagger?:boolean}){
  const root=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const wall=root.current;
    if(!wall || typeof ResizeObserver==='undefined')return;
    const items=Array.from(wall.querySelectorAll<HTMLElement>(':scope > .fp-wall-item'));
    if(!items.length)return;
    let frame=0, lastWidth=0;
    const sizes=new Map<Element,number>();
    wall.dataset.masonry='packed';
    const layout=()=>{
      frame=0;
      const width=wall.clientWidth;
      if(!width)return;
      lastWidth=width;
      const style=getComputedStyle(wall);
      const count=Math.max(1,Math.min(items.length,Number(style.getPropertyValue('--fp-packed-cols'))||1));
      const gap=parseFloat(style.columnGap)||0;
      const cell=(width-gap*(count-1))/count;
      const bottoms=Array.from({length:count},(_,i)=>stagger?Math.min(i*gap*.75,30):0);
      // Batch all writes, then reads, then final positioning writes.
      items.forEach(item=>{item.style.width=`${cell}px`;});
      const heights=items.map(item=>item.getBoundingClientRect().height);
      items.forEach((item,i)=>{
        const column=bottoms.indexOf(Math.min(...bottoms));
        item.style.left=`${column*(cell+gap)}px`;
        item.style.top=`${bottoms[column]}px`;
        bottoms[column]+=heights[i]+gap;
        sizes.set(item,heights[i]);
      });
      wall.style.height=`${Math.max(0,Math.max(...bottoms)-gap)}px`;
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(layout);};
    layout();
    const observer=new ResizeObserver(entries=>{
      if(entries.some(e=>e.target===wall?Math.abs(wall.clientWidth-lastWidth)>0.5:Math.abs(e.contentRect.height-(sizes.get(e.target)??-1))>0.5))schedule();
    });
    observer.observe(wall);items.forEach(item=>observer.observe(item));
    window.addEventListener('resize',schedule,{passive:true});
    return()=>{
      observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);
      delete wall.dataset.masonry;wall.style.removeProperty('height');
      items.forEach(item=>{for(const key of ['width','left','top'])item.style.removeProperty(key);});
    };
  },[children,stagger]);
  return <div ref={root} className="fp-photo-wall" data-few={few?'true':'false'} aria-label="Photographs">{children}</div>;
}
