import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { calculateStandings } from "../utils/standings";
import { chooseTournamentId, fetchApi, isTournamentPayload } from "../utils/api";

const TournamentContext = createContext(null);
const initialState = { status: "loading", tournaments: [], selectedId: null, data: null, error: "" };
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

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let tournaments = [];
    let selectedId = null;
    const timeout = setTimeout(() => {
      if (!active) return;
      active = false;
      controller.abort();
      setState({status:"error", tournaments, selectedId, data:null, error:"Hết thời gian kết nối. Vui lòng tải lại."});
    }, 25000);
    setState(previous => ({...previous, status:"loading", data:null, error:""}));
    (async () => {
      try {
        tournaments = await fetchApi("/api/tournaments", {signal:controller.signal});
        if (!Array.isArray(tournaments) || !tournaments.every(t => typeof t.id === "string" && typeof t.name === "string")) throw new Error("Danh sách giải không hợp lệ.");
        if (!active) return;
        selectedId = chooseTournamentId(tournaments, requestedId);
        rememberTournament(selectedId);
        if (!selectedId) {
          setState({status:"empty", tournaments, selectedId:null, data:null, error:""});
          return;
        }
        setState({status:"loading", tournaments, selectedId, data:null, error:""});
        const data = await fetchApi("/api/tournament?id="+encodeURIComponent(selectedId), {signal:controller.signal});
        if (!active) return;
        if (!isTournamentPayload(data,selectedId)) throw new Error("Dữ liệu giải đấu không hợp lệ.");
        setState({status:"ready", tournaments, selectedId, data, error:""});
      } catch(error) {
        if (!active) return;
        setState({status:"error", tournaments:Array.isArray(tournaments)?tournaments:[], selectedId, data:null, error:error instanceof Error ? error.message : "Không thể kết nối API."});
      } finally {
        clearTimeout(timeout);
      }
    })();
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [requestedId, version]);

  const chooseTournament = (id) => {
    if (id === state.selectedId || !state.tournaments.some(item => item.id === id)) return;
    setState(previous => ({...previous, status:"loading", selectedId:id, data:null, error:""}));
    setRequestedId(id);
    // Re-run even if a formerly requested ID was unavailable and defaulted to another.
    setVersion(v=>v+1);
  };
  const refresh = () => {
    setState(previous => ({...previous, status:"loading", data:null, error:""}));
    setVersion(v=>v+1);
  };
  const { data } = state;
  const standings = useMemo(() => {
    if (!data || data.tournament.format === "knockout") return [];
    const league = formatsWithLeague.has(data.tournament.format);
    const teams = league ? data.teams.map(t=>({...t,group:null})) : data.teams.filter(t=>t.group);
    return calculateStandings(teams, data.matches.filter(m=>league?m.stage==="league":m.stage==="group"));
  }, [data]);
  return <TournamentContext.Provider value={{...state, standings, chooseTournament, refresh}}>
    {children}
  </TournamentContext.Provider>;
}

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) throw new Error("useTournament must be used inside TournamentProvider");
  return context;
};
