type Point = { identifier: string | number; pageX:number; pageY:number };
export type CameraPinch = { first:string; second:string; distance:number };

// Track a particular pair; joining/leaving fingers must not jump the camera zoom.
export function cameraPinch(previous:CameraPinch | undefined, touches:readonly Point[]):{pinch?:CameraPinch;delta:number} {
  if (touches.length!==2) return {delta:0};
  const [a,b]=touches;
  const aId=String(a.identifier), bId=String(b.identifier);
  const distance=Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY);
  if (!Number.isFinite(distance) || distance<8 || aId===bId) return {delta:0};
  const pinch={first:aId<bId ? aId : bId,second:aId<bId ? bId : aId,distance};
  if (!previous || pinch.first!==previous.first || pinch.second!==previous.second) return {pinch,delta:0};
  return {pinch,delta:Math.log2(distance/previous.distance)*0.25};
}
