// Web Mercator as used by the existing web map. All marker math is local.
import type { Coordinate } from '../types';
export const tileEdge=256;
const MAX_LAT=85.05112878;
export function worldPixel(point:Coordinate, zoom:number) {
  const lat=Math.max(-MAX_LAT,Math.min(MAX_LAT,point.latitude))*Math.PI/180;
  const world=tileEdge*2**zoom;
  return {x:((point.longitude+180)/360)*world,y:(.5-Math.log(Math.tan(lat)+1/Math.cos(lat))/(2*Math.PI))*world};
}
export function coordinateAt(x:number,y:number,zoom:number):Coordinate {
  const world=tileEdge*2**zoom;
  const lon=((x/world*360)%360+360)%360-180;
  const lat=Math.atan(Math.sinh(Math.PI-2*Math.PI*Math.max(0,Math.min(world,y))/world))*180/Math.PI;
  return {latitude:lat,longitude:lon};
}
export function viewportPosition(point:Coordinate, center:Coordinate,zoom:number,width:number,height:number) {
  const p=worldPixel(point,zoom), c=worldPixel(center,zoom), world=tileEdge*2**zoom;
  const dx=((p.x-c.x+world/2)%world+world)%world-world/2;
  return {x:width/2+dx,y:height/2+p.y-c.y};
}
export function viewportTiles(center:Coordinate,zoom:number,width:number,height:number) {
  if(width<=0||height<=0)return [];
  const c=worldPixel(center,zoom),n=2**zoom,left=c.x-width/2,top=c.y-height/2;
  const tiles:{id:string;x:number;y:number;url:string}[]=[];
  for(let tx=Math.floor(left/tileEdge);tx<=Math.floor((left+width-1)/tileEdge);tx++) {
    for(let ty=Math.floor(top/tileEdge);ty<=Math.floor((top+height-1)/tileEdge);ty++) {
      if(ty<0||ty>=n)continue;
      const wrapped=((tx%n)+n)%n;
      tiles.push({id:`${zoom}/${tx}/${ty}`,x:tx*tileEdge-left,y:ty*tileEdge-top,url:`https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`});
    }
  }
  return tiles;
}
