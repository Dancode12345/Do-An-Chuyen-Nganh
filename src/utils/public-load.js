import {fetchTournamentBundle} from "./api.js";

// Only public, validated snapshots in this tab; never localStorage or manager data.
export function shouldLoadPublicTournament(hash){
 const route=String(hash||"#/").replace(/^#/,"")||"/";
 return route!=="/login"&&route!=="/admin";
}
export function publicSnapshotTtl(data){
 if(data?.tournament?.status==="completed")return 30000;
 if(data?.matches?.some(m=>m.status==="live"))return 5000;
 return 10000;
}
export function createTournamentCache({now=Date.now,maxEntries=6}={}){
 const entries=new Map();
 return {
  read(id){
   const entry=entries.get(id);
   if(!entry||entry.expiresAt<=now()){entries.delete(id);return null;}
   return entry;
  },
  remember(bundle){
   const published=new Map(bundle.tournaments.map(t=>[t.id,t]));
   for(const [id,e] of entries)if(!published.has(id)||e.expiresAt<=now()||published.get(id).status!==e.data.tournament.status)entries.delete(id);
   if(!bundle.data||!published.has(bundle.selectedId)||bundle.data.tournament.id!==bundle.selectedId)return;
   const savedAt=now();
   entries.delete(bundle.selectedId);
   entries.set(bundle.selectedId,{data:bundle.data,savedAt,expiresAt:savedAt+publicSnapshotTtl(bundle.data)});
   while(entries.size>maxEntries)entries.delete(entries.keys().next().value);
  },
  clear(){entries.clear();}
 };
}

// Share one early request across bootstrap and React's development StrictMode replay.
// It has its own deadline; aborting one effect must not cancel another consumer.
export function createStartupBundleLoader({fetchBundle=fetchTournamentBundle,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let entry=null;
 return {
  load(preferred){
   const key=preferred||null;
   if(entry&&entry.key===key&&entry.expiresAt>now())return entry.promise;
   const controller=new AbortController();
   const timer=setTimer(()=>controller.abort(),20000);
   const current={key,expiresAt:now()+20000,promise:null};
   entry=current;
   current.promise=Promise.resolve().then(()=>fetchBundle(key,{signal:controller.signal})).then(result=>{
    current.expiresAt=Math.min(current.expiresAt,now()+5000);
    return result;
   },error=>{if(entry===current)entry=null;throw error;}).finally(()=>clearTimer(timer));
   return current.promise;
  },
  clear(){entry=null;}
 };
}
export const startupBundle=createStartupBundleLoader();
