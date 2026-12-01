export type HomeSettings = {
  title: string; image_path: string | null; grayscale: boolean;
  brightness: number; position_x: number; position_y: number;
};
export const defaultHome: HomeSettings = {title:'FUCCCNGUYN',image_path:null,grayscale:true,brightness:62,position_x:50,position_y:36};
export const HOME_COLUMNS = 'title,image_path,grayscale,brightness,position_x,position_y' as const;
export const HOME_BUCKET = 'fotolp-images';
export function homeImageStyle(s:HomeSettings) {
  return {objectPosition:`${s.position_x}% ${s.position_y}%`,filter:`grayscale(${s.grayscale ? 1 : 0}) brightness(${s.brightness/100})`};
}
