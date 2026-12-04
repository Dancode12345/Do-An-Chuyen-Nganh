import { TeamMark } from "./HomeMatch";
import { rankStandings,recentForm } from "../utils/match-center";
const formStyle={T:"bg-emerald-100 text-emerald-900",H:"bg-slate-100 text-slate-700",B:"bg-red-100 text-red-800"};
const formLabel={T:"Thắng",H:"Hòa",B:"Thua"};
export default function StandingTable({standings=[],teams=[],matches=[],label="Bảng xếp hạng"}){
 const byId=new Map(teams.map(t=>[t.id,t]));
 const rows=rankStandings(standings);
 return <div className="min-w-0">
   <div tabIndex={0} role="region" aria-label={label+" (có thể cuộn ngang)"} className="center-table-scroll overflow-x-auto rounded-xl border border-slate-200">
     <table className="center-standings w-full min-w-[680px] text-left text-sm">
       <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600"><tr>
         <th scope="col" className="w-10 px-3 py-3 text-center">#</th><th scope="col" className="px-3 py-3">Đội bóng</th>
         {[["ST","Số trận"],["T","Thắng"],["H","Hòa"],["B","Bại"],["BT","Bàn thắng"],["BB","Bàn bại"],["HS","Hiệu số"],["Đ","Điểm"]].map(([key,full])=><th scope="col" key={key} className={"px-2 py-3 text-center "+(key==="Đ"?"bg-emerald-50 text-pitch":"")} title={full}><span aria-label={full}>{key}</span></th>)}
         <th scope="col" className="px-3 py-3 text-center">Phong độ</th>
       </tr></thead>
       <tbody>{rows.map(r=>{
         const team=byId.get(r.id),form=recentForm(r,matches,teams);
         return <tr className="border-b border-slate-100 last:border-0 hover:bg-slate-50" key={r.id}>
           <td className="px-3 py-3 text-center font-bold tabular-nums text-slate-600">{r.rank}{r.joint&&<span title="Đồng hạng chưa phân định" className="text-amber-800">*</span>}</td>
           <td className="px-3 py-3"><a href={"#/teams/"+encodeURIComponent(r.id)} className="flex min-w-[130px] items-center gap-2 font-bold leading-tight text-navypro hover:text-pitch"><TeamMark team={team||r} size="small"/><span className="max-w-[220px] break-words">{r.name}{team?.status==="withdrawn"&&<span className="block text-xs font-normal text-slate-500">Đã rút lui</span>}</span></a></td>
           {[r.played,r.won,r.drawn,r.lost,r.goalsFor,r.goalsAgainst,r.goalDifference].map((n,i)=><td key={i} className="px-2 py-3 text-center tabular-nums text-slate-700">{i===6&&n>0?"+":""}{n}</td>)}
           <td className="bg-emerald-50/60 px-2 py-3 text-center text-base font-extrabold tabular-nums text-pitch">{r.points}</td>
           <td className="px-3 py-3"><div className="flex items-center justify-center gap-1">{form.length?form.map(f=><a key={f.id} href={"#/match/"+encodeURIComponent(f.id)} title={formLabel[f.result]+" · Xem trận"} aria-label={formLabel[f.result]+" — xem trận đấu"} className={"grid h-6 w-6 shrink-0 place-items-center rounded text-[10px] font-bold "+formStyle[f.result]}>{f.result}</a>):<span className="text-slate-400">—</span>}</div></td>
         </tr>;
       })}{!rows.length&&<tr><td colSpan={11} className="p-8 text-center text-sm text-slate-500">Chưa có đội bóng trong bảng này.</td></tr>}</tbody>
     </table>
   </div>
   {rows.some(r=>r.joint)&&<p className="mt-2 text-xs leading-5 text-amber-800">* Đồng hạng theo các tiêu chí hiện có. Thứ tự đi tiếp chính thức căn cứ vào quyết định của ban tổ chức.</p>}
 </div>;
}
