import { useState } from "react";
import { ArrowRight, Trophy, Flag } from "lucide-react";
import StandingTable from "./StandingTable";
import { useTournament } from "../context/TournamentContext";
import { homeStandingsGroups } from "../utils/home";
export default function StandingsGroups(){
 const {data,standings}=useTournament();
 const [group,setGroup]=useState("all");
 const groups=homeStandingsGroups(data,standings);
 if(data.tournament.format==="knockout")return <section className="site-surface p-8 text-center"><Trophy size={32} className="mx-auto text-pitch"/><h2 className="mt-3 font-extrabold text-navypro">Giải loại trực tiếp</h2><p className="mt-2 text-sm text-slate-600">Thể thức này không sử dụng bảng xếp hạng tính điểm.</p><a href="#/match-center/bracket" className="site-button site-button-primary mt-4">Xem sơ đồ thi đấu <ArrowRight size={16}/></a></section>;
 const selected=group==="all"?groups:groups.filter(g=>g.code===group);
 return <div className="space-y-5">
   <section className="site-surface p-4 sm:p-5">
     <div className="flex flex-wrap items-center justify-between gap-3">
       <div><h2 className="text-lg font-extrabold text-navypro">Bảng xếp hạng</h2><p className="mt-1 text-sm text-slate-500">Thắng 3 điểm · Hòa 1 điểm · Thua 0 điểm</p></div>
       {groups.length>1&&<div aria-label="Chọn bảng" className="flex flex-wrap gap-2">{[{code:"all",name:"Tất cả"},...groups].map(g=><button key={g.code} type="button" aria-pressed={group===g.code} className={"home-filter "+(group===g.code?"home-filter-active":"")} onClick={()=>setGroup(g.code)}>{g.name}</button>)}</div>}
     </div>
     <p className="mt-3 text-xs leading-5 text-slate-600">Xếp theo điểm, hiệu số, bàn thắng, đối đầu. Phong độ gồm tối đa 5 trận vòng bảng hoặc vòng tròn đã kết thúc, từ trái sang phải (cũ đến mới). T: thắng, H: hòa, B: thua.</p>
   </section>
   {!selected.length&&<div className="site-surface p-8 text-center text-sm text-slate-500">Chưa có bảng đấu được thiết lập.</div>}
   {selected.map(g=><section className="site-surface min-w-0 p-4 sm:p-5" key={g.code||"league"}>
     <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-pitch"><Flag size={18} aria-hidden="true"/></span><h3 className="font-extrabold text-navypro">{g.name}</h3></div><span className="text-xs font-semibold text-slate-500">{g.rows.length} đội bóng</span></div>
     <StandingTable standings={g.rows} teams={data.teams} matches={data.matches} label={g.name}/>
   </section>)}
 </div>;
}
