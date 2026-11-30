import { Database, RefreshCw } from "lucide-react";
import { useTournament } from "../context/TournamentContext";

export default function TournamentBar() {
  const { tournaments, selectedId, status, chooseTournament, refresh } = useTournament();
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        <label className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm font-bold text-navypro">
          <span>Giải đấu:</span>
          <select aria-label="Chọn giải đấu" className="max-w-full min-w-0 rounded border border-slate-300 bg-white px-3 py-2 text-sm" value={selectedId||""} disabled={!tournaments.length} onChange={event=>{chooseTournament(event.target.value);window.location.hash="#/";}}>
            {!tournaments.length && <option value="">Chưa có giải đấu</option>}
            {tournaments.map(t=><option key={t.id} value={t.id}>{t.name} — {t.season}{t.isDemo?" (minh họa)":""}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <span role="status" className={`flex items-center gap-1.5 text-xs font-bold ${status==="ready"?"text-green-700":status==="error"?"text-red-700":"text-slate-500"}`}>
            <Database size={15}/>{status==="ready"?"Dữ liệu từ PostgreSQL":status==="error"?"Mất kết nối":status==="empty"?"Chưa có giải":"Đang tải dữ liệu"}
          </span>
          <button type="button" disabled={status==="loading"} onClick={refresh} className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-bold text-navypro disabled:opacity-50">
            <RefreshCw size={15}/> Tải lại
          </button>
        </div>
      </div>
      {status==="ready"&&tournaments.find(t=>t.id===selectedId)?.isDemo&&<p className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold text-amber-900">Dữ liệu minh họa / kiểm thử, không phải kết quả chính thức.</p>}
    </div>
  );
}
