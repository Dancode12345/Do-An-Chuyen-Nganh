import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { calculateStandings } from "../utils/standings";
import { fetchTournamentBundle } from "../utils/api";
import {createLiveRefreshLoop,isLiveRefreshRoute,liveRefreshDelay} from "../utils/live-refresh";
import {createTournamentCache,shouldLoadPublicTournament,startupBundle} from "../utils/public-load.js";

const TournamentContext = createContext(null);
const initialState = { status: "loading", tournaments: [], selectedId: null, data: null, error: "", syncing:false,lastSyncedAt:null };
const formatsWithLeague = new Set(["round_robin", "double_round_robin"]);
function initialTournamentId() {
  return new URLSearchParams(window.location.search).get("tournament");
}
function rememberTournament(id) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("tournament", id);
  else url.searchParams.delete("tournament");
  window.history.replaceState(window.history.state, "", url);
}
export function TournamentProvider({ children }) {
  const [requestedId, setRequestedId] = useState(initialTournamentId);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(initialState);
  const [publicEnabled,setPublicEnabled]=useState(()=>shouldLoadPublicTournament(window.location.hash));
  const cache=useRef(null);
  if(!cache.current)cache.current=createTournamentCache();
  useEffect(()=>{
    const update=()=>{const enabled=shouldLoadPublicTournament(window.location.hash);if(!enabled)startupBundle.clear();setPublicEnabled(enabled);};
    window.addEventListener("hashchange",update);
    return ()=>window.removeEventListener("hashchange",update);
  },[]);

  const stopCurrent=useRef(null);
  useEffect(() => {
    if(!publicEnabled)return;
    let active=true,controller=null,timeout=null,cacheExpiry=null,latest=null,failed=false;
    let preferred=requestedId;
    const canPoll=()=>document.visibilityState==="visible"&&isLiveRefreshRoute(window.location.hash);
    async function load(initial){
      if(!active)return;
      const request=new AbortController();
      controller=request;
      let timedOut=false;
      const cached=initial&&version>0?cache.current.read(preferred):null;
      if(cached){
        latest=cached.data;
        setState(previous=>({...previous,status:"ready",selectedId:preferred,data:cached.data,error:"",syncing:true,lastSyncedAt:cached.savedAt}));
        cacheExpiry=setTimeout(()=>{
          if(active&&controller===request)setState(previous=>({...previous,status:"loading",data:null,syncing:true,lastSyncedAt:null}));
        },Math.max(0,cached.expiresAt-Date.now()));
      }else if(initial)setState(previous=>({...previous,status:"loading",data:null,error:"",syncing:false,lastSyncedAt:null}));
      else setState(previous=>({...previous,syncing:true}));
      timeout=setTimeout(()=>{timedOut=true;request.abort();},25000);
      try{
        const bundle=initial&&version===0?await startupBundle.load(preferred):await fetchTournamentBundle(preferred,{signal:request.signal});
        if(!active)return;
        if(request.signal.aborted)throw new Error("Hết thời gian kết nối.");
        cache.current.remember(bundle);
        const {tournaments,selectedId,data}=bundle;
        const changed=!!latest&&latest.tournament.id!==selectedId;
        latest=data;failed=false;preferred=selectedId;
        rememberTournament(selectedId);
        if(changed&&isLiveRefreshRoute(window.location.hash))window.location.hash="#/";
        setState({status:selectedId?"ready":"empty",tournaments,selectedId,data,error:"",syncing:false,lastSyncedAt:Date.now()});
      }catch(error){
        if(!active)return;
        failed=true;cache.current.clear();startupBundle.clear();
        // Fail closed: do not continue displaying a possibly unpublished or stale result.
        // Keep the last successful snapshot only inside the effect to decide when to retry.
        setState(previous=>({...previous,status:"error",data:null,syncing:false,error:timedOut?"Hết thời gian kết nối. Vui lòng tải lại.":error instanceof Error?error.message:"Không thể kết nối API."}));
      }finally{
        clearTimeout(timeout);timeout=null;clearTimeout(cacheExpiry);cacheExpiry=null;
        if(controller===request)controller=null;
      }
    }
    const loop=createLiveRefreshLoop({load,enabled:canPoll,delay:()=>liveRefreshDelay(latest,failed)});
    let wasEnabled=canPoll();
    const environmentChanged=()=>{
      const enabled=canPoll();
      if(enabled===wasEnabled)return;
      wasEnabled=enabled;
      loop.sync(enabled);
    };
    document.addEventListener("visibilitychange",environmentChanged);
    window.addEventListener("hashchange",environmentChanged);
    const stop=()=>{
      if(!active)return;
      active=false;loop.stop();clearTimeout(timeout);clearTimeout(cacheExpiry);controller?.abort();
      document.removeEventListener("visibilitychange",environmentChanged);
      window.removeEventListener("hashchange",environmentChanged);
    };
    stopCurrent.current=stop;
    loop.start();
    return ()=>{stop();if(stopCurrent.current===stop)stopCurrent.current=null;};
  }, [requestedId, version, publicEnabled]);

  const chooseTournament = (id) => {
    if (id === state.selectedId || !state.tournaments.some(item => item.id === id)) return;
    stopCurrent.current?.();
    const cached=cache.current.read(id);
    setState(previous => ({...previous,status:cached?"ready":"loading",selectedId:id,data:cached?.data||null,error:"",syncing:!!cached,lastSyncedAt:cached?.savedAt??null}));
    rememberTournament(id);
    setRequestedId(id);
    setVersion(v=>v+1);
  };
  const refresh = () => {
    stopCurrent.current?.();
    cache.current.clear();startupBundle.clear();
    if(state.selectedId)setRequestedId(state.selectedId);
    setState(previous => ({...previous,status:"loading",data:null,error:"",syncing:false,lastSyncedAt:null}));
    setVersion(v=>v+1);
  };
  const { data } = state;
  const standings = useMemo(() => {
    if (!data || data.tournament.format === "knockout") return [];
    const league = formatsWithLeague.has(data.tournament.format);
    const teams = league ? data.teams.map(t=>({...t,group:null})) : data.teams.filter(t=>t.group);
    return calculateStandings(teams, data.matches.filter(m=>league?m.stage==="league":m.stage==="group"));
  }, [data]);
  return <TournamentContext.Provider value={{...state, standings, chooseTournament, refresh, autoRefreshMs:liveRefreshDelay(data)}}>
    {children}
  </TournamentContext.Provider>;
}

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) throw new Error("useTournament must be used inside TournamentProvider");
  return context;
};
