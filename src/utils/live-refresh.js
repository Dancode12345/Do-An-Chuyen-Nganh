import {activeSection} from "./navigation.js";

export function liveRefreshDelay(data,failed=false){
 const status=data?.tournament?.status;
 if(status!=="in_progress"&&status!=="registration")return null;
 if(failed)return 60000;
 if(status==="registration")return 60000;
 return data.matches.some(m=>m.status==="live")?15000:30000;
}

export function isLiveRefreshRoute(hash){
 const route=String(hash||"#/").replace(/^#/,"")||"/";
 return route!=="/register-team"&&["/","/teams","/match-center","/news","/regulations","/stats"].includes(activeSection(route));
}

export function createLiveRefreshLoop({load,enabled,delay,setTimer=setTimeout,clearTimer=clearTimeout}){
 let stopped=false,busy=false,timer=null;
 function clear(){if(timer!==null){clearTimer(timer);timer=null;}}
 function schedule(){
  clear();
  if(stopped||busy||!enabled())return;
  const ms=delay();
  if(ms===null)return;
  timer=setTimer(()=>{timer=null;return run(false);},ms);
 }
 async function run(initial=false){
  if(stopped||busy||(!initial&&(!enabled()||delay()===null)))return;
  clear();busy=true;
  try{await load(initial);}finally{busy=false;schedule();}
 }
 function sync(immediate=false){
  clear();
  if(stopped||busy||!enabled()||delay()===null)return;
  if(immediate)return run(false);
  schedule();
 }
 function stop(){stopped=true;clear();}
 return {start:()=>run(true),sync,stop};
}
