import { ChevronDown, Trophy } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { statusText } from "../utils/navigation";
import {competitionProfileText} from "../utils/competition-profile";

export default function TournamentBar(){
  const {tournaments,selectedId,chooseTournament}=useTournament();
  const selected=tournaments.find(t=>t.id===selectedId);
  return <section aria-label="Giải đấu đang theo dõi" className="site-tournament-bar">
    <div className="site-container flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-pitch sm:grid" aria-hidden="true"><Trophy size={20}/></span>
        <div className="min-w-0 flex-1">
          <label htmlFor="tournament-select" className="site-eyebrow block">Giải đấu đang theo dõi</label>
          <div className="relative mt-1 max-w-[680px]">
            <select id="tournament-select" value={selectedId||""} disabled={!tournaments.length} onChange={e=>{chooseTournament(e.target.value);window.location.hash="#/";}} className="site-select w-full appearance-none pr-10 font-semibold text-navypro">
              {!tournaments.length&&<option value="">Chưa có giải đấu</option>}
              {tournaments.map(t=><option key={t.id} value={t.id}>{t.name} — {t.season}{t.competitionProfile?" · "+competitionProfileText(t.competitionProfile):""}{t.isDemo?" (minh họa)":""}</option>)}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true"/>
          </div>
        </div>
      </div>
      {selected&&<span className="w-fit shrink-0 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 md:self-center">{statusText(selected.status)}</span>}
    </div>
  </section>;
}
