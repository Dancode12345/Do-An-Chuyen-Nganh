import { AlertTriangle, CheckCircle2, ChevronDown, RefreshCw, Trophy, Radio } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { statusText } from "../utils/navigation";
import {competitionProfileText} from "../utils/competition-profile";

const connection={
  ready:{label:"Đã đồng bộ",detail:"Dữ liệu từ PostgreSQL",style:"text-emerald-700"},
  loading:{label:"Đang tải",detail:"Đang kết nối hệ thống",style:"text-slate-500"},
  empty:{label:"Chưa có giải",detail:"Chưa có giải được công bố",style:"text-slate-600"},
  error:{label:"Mất kết nối",detail:"Hãy thử tải lại dữ liệu",style:"text-red-700"}
};
export default function TournamentBar(){
  const {tournaments,selectedId,status,chooseTournament,refresh,syncing,lastSyncedAt,autoRefreshMs}=useTournament();
  const selected=tournaments.find(t=>t.id===selectedId);
  const info=connection[status]||connection.loading;
  const syncedTime=lastSyncedAt?new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(lastSyncedAt):"";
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
      <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
        {selected&&<span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">{statusText(selected.status)}</span>}
        <span role="status" title={status==="ready"&&autoRefreshMs?"Tự đồng bộ khi xem trang công khai; giờ Việt Nam":info.detail} className={"inline-flex items-center gap-1.5 text-xs font-semibold "+info.style}>
          {status==="ready"?<CheckCircle2 size={16} aria-hidden="true"/>:status==="error"?<AlertTriangle size={16} aria-hidden="true"/>:<span aria-hidden="true" className="h-2 w-2 rounded-full bg-current"/>}
          <span>{syncing?"Đang đồng bộ":info.label}<span className="hidden lg:inline"> · {status==="ready"&&syncedTime?syncedTime:info.detail}</span></span>
        </span>
        {status==="ready"&&autoRefreshMs&&<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-pitch" title="Tự cập nhật khi xem trang công khai, trừ trang đăng ký"><Radio size={14} aria-hidden="true"/> Tự cập nhật · {autoRefreshMs/100}s</span>}
        <button type="button" disabled={status==="loading"||syncing} onClick={refresh} className="site-button site-button-secondary" aria-label="Tải lại dữ liệu giải đấu"><RefreshCw size={16} className={status==="loading"||syncing?"animate-spin":""} aria-hidden="true"/> Tải lại</button>
      </div>
    </div>
    {status==="ready"&&selected?.isDemo&&<div className="border-t border-amber-100 bg-amber-50 text-amber-900"><div className="site-container flex items-center gap-2 py-2.5 text-xs font-semibold"><AlertTriangle size={15} className="shrink-0" aria-hidden="true"/><span>Dữ liệu minh họa / kiểm thử, không phải kết quả chính thức.</span></div></div>}
  </section>;
}
