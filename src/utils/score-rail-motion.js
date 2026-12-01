// Pure ping-pong motion; all positions are in CSS pixels.
export const SCORE_RAIL_SPEED=72;
export const SCORE_RAIL_EDGE_HOLD_MS=900;
export function advanceScoreRail(position,max,direction,distance){
 const end=Number.isFinite(max)?Math.max(0,max):0;
 const current=Number.isFinite(position)?Math.min(end,Math.max(0,position)):0;
 const sign=direction===-1?-1:1;
 const step=Number.isFinite(distance)?Math.max(0,distance):0;
 if(end<=1||step===0)return {position:current,direction:sign,hitEdge:false};
 const next=current+sign*step;
 if(next>=end)return {position:end,direction:-1,hitEdge:true};
 if(next<=0)return {position:0,direction:1,hitEdge:true};
 return {position:next,direction:sign,hitEdge:false};
}
