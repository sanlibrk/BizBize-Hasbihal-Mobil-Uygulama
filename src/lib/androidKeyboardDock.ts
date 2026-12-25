/** Residual IME inset after any Android platform window resize. Controller
 * height includes the navigation bar in edge-to-edge mode; RN fallback is
 * already net of the system navigation inset. */
export function androidKeyboardDock(imeHeight:number, fallbackHeight:number, safeBottom:number,
  fullFrame:number,currentFrame:number,navHeight:number,progress:number) {
  'worklet';
  const bar=Math.max(0,safeBottom);
  const ime=Math.max(0,imeHeight-bar,fallbackHeight);
  const resized=fullFrame>0&&currentFrame>0?Math.max(0,fullFrame-currentFrame):0;
  const overlap=Math.max(0,ime-resized);
  const drag=Math.max(0,Math.min(1,progress));
  const opened=drag>0?drag:ime>0?1:0;
  return {paddingBottom:Math.max(overlap,Math.max(0,navHeight)*(1-opened)),navigationProgress:opened};
}
