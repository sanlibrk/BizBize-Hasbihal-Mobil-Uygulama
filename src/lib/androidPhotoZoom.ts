export type PhotoZoom={scale:number;x:number;y:number};
export const initialPhotoZoom:PhotoZoom={scale:1,x:0,y:0};
const bounded=(n:number,a:number,b:number)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):0;
export function clampPhotoZoom(value:PhotoZoom,viewport:{width:number;height:number}):PhotoZoom {
  const scale=Number.isFinite(value.scale)?bounded(value.scale,1,4):1;
  const mx=Math.max(0,viewport.width*(scale-1)/2),my=Math.max(0,viewport.height*(scale-1)/2);
  return {scale,x:bounded(value.x,-mx,mx),y:bounded(value.y,-my,my)};
}
export function pinchPhotoZoom(start:PhotoZoom,ratio:number,dx:number,dy:number,viewport:{width:number;height:number}):PhotoZoom {
  const next=Number.isFinite(ratio)&&ratio>0?start.scale*ratio:start.scale;
  return clampPhotoZoom({scale:next,x:start.x+dx,y:start.y+dy},viewport);
}
