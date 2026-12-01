'use client';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || to < 0 || from >= next.length || to >= next.length || from === to) return next;
  const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;
}

// Pointer capture keeps dragging working with mouse, trackpad and touch.
// Only the handle disables native touch scrolling; the rest of the screen scrolls normally.
export function StudioSortable<T>({ items, itemKey, onMove, disabled, render, grid = false }: {
  items: readonly T[]; itemKey: (item: T) => string; onMove: (from: number, to: number) => void;
  disabled?: boolean; render: (item: T, index: number) => ReactNode; grid?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{from:number;to:number;id:number;x:number;y:number;startX:number;startY:number;moved:boolean}|null>(null);
  const frame = useRef(0);
  const [marker, setMarker] = useState<{from:number;to:number}|null>(null);
  const stop = () => { cancelAnimationFrame(frame.current); drag.current=null; setMarker(null); };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => { if (disabled) { cancelAnimationFrame(frame.current); drag.current=null; setMarker(null); } }, [disabled]);
  function locate() {
    const d=drag.current; if(!d || !root.current || !d.moved) return;
    const rows=Array.from(root.current.children) as HTMLElement[];
    let best=d.from, distance=Infinity;
    rows.forEach((row,i)=>{const r=row.getBoundingClientRect();const dx=Math.max(r.left-d.x,0,d.x-r.right);const dy=Math.max(r.top-d.y,0,d.y-r.bottom);const score=dx*dx+dy*dy+Math.abs(d.y-(r.top+r.bottom)/2)*0.001+Math.abs(d.x-(r.left+r.right)/2)*0.001;if(score<distance){best=i;distance=score;}});
    if(best!==d.to){d.to=best;setMarker({from:d.from,to:best});}
  }
  function tick(){const d=drag.current;if(!d)return;if(d.moved){const edge=80;const speed=d.y<edge?-Math.min(18,(edge-d.y)/4):d.y>window.innerHeight-edge?Math.min(18,(d.y-window.innerHeight+edge)/4):0;if(speed){window.scrollBy({top:speed,behavior:'instant'});locate();}}frame.current=requestAnimationFrame(tick);}
  function start(e:PointerEvent<HTMLButtonElement>,from:number){if(disabled||!e.isPrimary||e.button!==0||drag.current)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={from,to:from,id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};frame.current=requestAnimationFrame(tick);}
  function move(e:PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;d.x=e.clientX;d.y=e.clientY;if(!d.moved&&Math.hypot(d.x-d.startX,d.y-d.startY)>5){d.moved=true;setMarker({from:d.from,to:d.to});}locate();}
  function end(e:PointerEvent<HTMLButtonElement>,commit:boolean){const d=drag.current;if(!d||d.id!==e.pointerId)return;stop();if(commit&&d.moved&&d.from!==d.to)onMove(d.from,d.to);}
  return <div ref={root} className={grid?'studio-sort studio-sort-grid':'studio-sort'}>{items.map((item,i)=><div key={itemKey(item)} className="studio-sort-item" data-dragging={marker?.from===i||undefined} data-target={marker?.to===i&&marker.from!==i||undefined}>
    <div className="studio-sort-tools"><button type="button" className="studio-grip" disabled={disabled} aria-label={`Kéo vị trí ${i+1}. Dùng phím mũi tên để di chuyển.`} title="Kéo để đổi thứ tự" onPointerDown={e=>start(e,i)} onPointerMove={move} onPointerUp={e=>end(e,true)} onPointerCancel={e=>end(e,false)} onLostPointerCapture={e=>end(e,false)} onKeyDown={e=>{const offset=['ArrowUp','ArrowLeft'].includes(e.key)?-1:['ArrowDown','ArrowRight'].includes(e.key)?1:0;if(offset){e.preventDefault();if(i+offset>=0&&i+offset<items.length)onMove(i,i+offset);}}}>⠿</button><span className="studio-position">{String(i+1).padStart(2,'0')}</span></div>
    <div className="studio-sort-content">{render(item,i)}</div>
    <div className="studio-sort-arrows"><button type="button" disabled={disabled||i===0} aria-label={`Đưa mục ${i+1} lên`} onClick={()=>onMove(i,i-1)}>↑</button><button type="button" disabled={disabled||i===items.length-1} aria-label={`Đưa mục ${i+1} xuống`} onClick={()=>onMove(i,i+1)}>↓</button></div>
  </div>)}</div>;
}
