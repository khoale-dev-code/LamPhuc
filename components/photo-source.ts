import { getImageProps } from 'next/image';

export function responsivePhoto(src:string, alt:string, storageUrl:string, sizes:string) {
  let supported = src.startsWith('/') && !src.startsWith('//');
  try {
    const image = new URL(src), base = new URL(storageUrl);
    supported = image.origin === base.origin && image.pathname.startsWith('/storage/v1/object/public/');
  } catch { /* Local photographs remain supported. */ }
  if (!supported) return {src, srcSet:undefined, sizes:undefined};
  const {props} = getImageProps({src, alt, width:1200, height:1500, sizes});
  return {src:props.src, srcSet:props.srcSet, sizes:props.sizes};
}

export function fullPhoto(src:string, alt:string, storageUrl:string, target:number) {
  const responsive = responsivePhoto(src,alt,storageUrl,'100vw');
  const options = (responsive.srcSet || '').split(', ').flatMap(entry=>{
    const match = entry.match(/^(.+) (\d+)w$/);
    return match ? [{url:match[1],width:Number(match[2])}] : [];
  }).sort((a,b)=>a.width-b.width);
  return (options.find(item=>item.width>=target) ?? options[options.length-1])?.url ?? responsive.src;
}

export function capturePreview(button:HTMLElement):string {
  const image = button.querySelector('img');
  return image?.complete && image.naturalWidth > 0 ? (image.currentSrc || image.src) : '';
}
