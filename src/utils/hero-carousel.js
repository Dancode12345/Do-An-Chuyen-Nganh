export function heroSlides(hasChampion,hasNews){
 const overview={id:"overview",label:"Giới thiệu giải"};
 const highlight={id:hasChampion?"champion":"match",label:hasChampion?"Nhà vô địch":"Trận nổi bật"};
 const news={id:"story",label:hasNews?"Tin nổi bật":"Thống kê mùa giải"};
 return hasChampion?[highlight,overview,news]:[overview,highlight,news];
}

export function nextHeroIndex(index,delta,count){
 if(!Number.isInteger(count)||count<1)return 0;
 const from=Number.isInteger(index)?index:0,step=Number.isInteger(delta)?delta:0;
 return ((from+step)%count+count)%count;
}

export function swipeDirection(start,end){
 if(!start||!end)return 0;
 const dx=end.x-start.x,dy=end.y-start.y;
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)<48||Math.abs(dx)<1.4*Math.abs(dy))return 0;
 return dx<0?1:-1;
}

// Explicit opt-in can override the device preference for this component.
export const HERO_AUTOPLAY_MS=5000;
export function heroMotionMode(systemReduced,explicitOptIn=false){return explicitOptIn||!systemReduced?"full":"reduced";}

export function canAutoAdvance({visible=true,focused=false,touching=false,paused=false,reducedMotion=false,count=3}={}){return count>1&&visible&&!focused&&!touching&&!paused&&!reducedMotion;}

export function scheduleHeroAdvance({auto,ids,index,onAdvance,setTimer=setTimeout,clearTimer=clearTimeout}){
 if(!auto||ids.length<2)return ()=>{};
 const timer=setTimer(()=>onAdvance(ids[nextHeroIndex(index,1,ids.length)]),HERO_AUTOPLAY_MS);
 return ()=>clearTimer(timer);
}
