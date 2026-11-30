import StandingTable from "./StandingTable";
import { useTournament } from "../context/TournamentContext";

export default function StandingsGroups() {
  const { data, standings } = useTournament();
  if (data.tournament.format === "knockout") return <p className="rounded border border-slate-200 bg-white p-5 text-sm text-slate-600">Giải loại trực tiếp không sử dụng bảng xếp hạng tính điểm. Xem lịch và kết quả để theo dõi đội đi tiếp.</p>;
  const grouped = data.tournament.format === "group_knockout";
  const groups = grouped ? [...new Set([...data.groups.map(g=>g.code),...standings.map(row=>row.group).filter(Boolean)])].map(code=>({code,name:data.groups.find(g=>g.code===code)?.name||"Bảng "+code})) : [{code:null,name:"Bảng xếp hạng chung"}];
  if (!groups.length) return <p className="rounded border border-slate-200 bg-white p-5 text-sm text-slate-600">Chưa có bảng đấu.</p>;
  return (
    <div className={`grid grid-cols-1 gap-8 items-start ${groups.length>1?"xl:grid-cols-2":""}`}>
      {groups.map((group,index)=>(
        <section key={group.code||"league"} className="space-y-3 min-w-0">
          <h3 className="text-base font-black text-white bg-navypro px-4 py-2.5 rounded shadow-sm flex items-center gap-2 uppercase tracking-wide">
            <span className={`w-2.5 h-2.5 rounded-full ${index%2?"bg-cyan-300":"bg-limeflash"}`}/>{group.name}
          </h3>
          <StandingTable standings={grouped?standings.filter(row=>row.group===group.code):standings}/>
        </section>
      ))}
    </div>
  );
}
