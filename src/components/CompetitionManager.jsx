import {groupPlan,runnerCut} from "../utils/group-format";
import { useState,useEffect,useCallback } from "react";
import { CalendarDays, Trophy, RefreshCw, Plus, Trash2 } from "lucide-react";
import { useAuth,authRequest } from "../context/AuthContext";
import { useTournament } from "../context/TournamentContext";
import { calculateStandings } from "../utils/standings";
import ExportButton from "./ExportButton";
import ChampionHero from "./ChampionHero";
const input="mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal";
const btn="inline-flex items-center gap-2 rounded border border-slate-300 px-3 py-2 text-xs font-bold text-navypro disabled:opacity-50";
const primary="inline-flex items-center gap-2 rounded bg-navypro px-4 py-2.5 text-sm font-black text-white disabled:opacity-50";
const labels={scheduled:"Chưa đấu",live:"Đang đá",finished:"Kết thúc"};
const kinds={goal:"Bàn thắng",own_goal:"Phản lưới nhà",assist:"Kiến tạo",yellow:"Thẻ vàng",red:"Thẻ đỏ"};
const vn=value=>value?new Date(new Date(value).getTime()+7*3600000).toISOString().slice(0,16):"";
function tomorrow(date){return date?new Date(Date.parse(date+"T00:00:00Z")+86400000).toISOString().slice(0,10):"";}
export default function CompetitionManager({tournaments,selectedId,onChanged}){
  const tournament=tournaments.find(t=>t.id===selectedId);
  return <section id="competition-manager" className="mt-6 scroll-mt-28 rounded-xl border border-slate-200 bg-white p-5 md:p-6">

    {tournament?<Workspace key={tournament.id} tournament={tournament} onChanged={onChanged}/>:<p className="mt-4 rounded bg-slate-50 p-4 text-sm text-slate-500">Chọn giải cần lập lịch.</p>}
  </section>;
}
function Workspace({tournament,onChanged}){
  const {refreshSession}=useAuth();const {refresh}=useTournament();
  const id=tournament.id;
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [schedule,setSchedule]=useState({firstDate:tournament.startsOn||"",firstTime:"14:00",secondTime:"16:00",venue:tournament.venue||""});
  const [editor,setEditor]=useState(null),[form,setForm]=useState({}),[events,setEvents]=useState([]),[filter,setFilter]=useState("all"),[rankChoices,setRankChoices]=useState({}),[reason,setReason]=useState(""),[champion,setChampion]=useState("");
  const load=useCallback(async(signal)=>{
    setLoading(true);setError("");
    try{const result=await authRequest("/api/manage?resource=competition&tournamentId="+encodeURIComponent(id),{signal});if(!signal?.aborted)setData(result);}
    catch(e){if(!signal?.aborted){setData(null);setError(e.message);if(e.status===401)refreshSession();}}
    finally{if(!signal?.aborted)setLoading(false);}
  },[id,refreshSession]);
  useEffect(()=>{const controller=new AbortController();load(controller.signal);return()=>controller.abort();},[load,tournament.status]);
  async function save(action,body,message){
    setBusy(true);setError("");setNotice("");
    try{const result=await authRequest("/api/manage?resource=competition",{method:"POST",body:{...body,action,tournamentId:id}});await load();setNotice(message+(result?.count?" ("+result.count+" trận)":""));refresh();if(action==="complete")await onChanged();return true;}
    catch(e){setError(e.message);if(e.status===401)refreshSession();if(e.status===403)setData(null);return false;}finally{setBusy(false);}
  }
  const matches=data?.matches||[],teams=data?.teams||[],groups=data?.groups||[];
  const status=data?.tournament.status||tournament.status;
  const readonly=tournament.isDemo||status==="completed";
  const locked=busy||loading;
  const byId=new Map(teams.map(t=>[t.id,t]));
  const name=id=>byId.get(id)?.shortName||byId.get(id)?.name||id;
  const done=matches.filter(m=>m.status==="finished").length;
  const allFinished=matches.length>0&&done===matches.length;
  const isLeague=["round_robin","double_round_robin"].includes(tournament.format);
  const ko=matches.filter(m=>m.stage==="knockout"),hasFinal=ko.some(m=>m.round==="Chung kết");
  const canGenerate=!readonly&&status==="registration"&&!matches.length;
  const canAdvance=!readonly&&status==="in_progress"&&allFinished&&!isLeague&&!hasFinal;
  const canFinish=!readonly&&status==="in_progress"&&allFinished&&(isLeague||hasFinal);
  const standings=calculateStandings(teams.filter(t=>t.status==="approved").map(t=>({...t,group:isLeague?null:t.group})),matches);
  const latest=matches.filter(m=>m.kickoff).map(m=>vn(m.kickoff).slice(0,10)).sort().at(-1);
  const nextDate=canAdvance?tomorrow(latest):"";
  const selected=matches.find(m=>m.id===editor?.id);
  const eligible=selected?teams.filter(t=>[selected.homeTeamId,selected.awayTeamId].includes(t.id)).flatMap(t=>t.players.map(p=>({...p,teamName:t.shortName}))).sort((a,b)=>a.teamName.localeCompare(b.teamName)||a.number-b.number):[];
  const editResult=m=>{
    setEditor({id:m.id,type:"result"});setForm({status:m.status==="scheduled"?"finished":m.status,homeScore:String(m.homeScore??0),awayScore:String(m.awayScore??0),homePenalties:String(m.homePenalties??""),awayPenalties:String(m.awayPenalties??"")});
    setEvents((data.events||[]).filter(e=>e.matchId===m.id&&e.playerId).map(e=>({playerId:e.playerId,kind:e.kind,minute:e.minute==null?"":String(e.minute)})));
  };
  const editDate=m=>{setEditor({id:m.id,type:"date"});const local=vn(m.kickoff);setForm({date:local.slice(0,10),time:local.slice(11,16),venue:m.venue||tournament.venue||""});};
  const same=(a,b)=>a&&b&&a.points===b.points&&a.goalDifference===b.goalDifference&&a.goalsFor===b.goalsFor&&a.headToHeadPoints===b.headToHeadPoints;
  const groupTies=canAdvance&&!ko.length&&tournament.format==="group_knockout"?groups.filter(g=>{const r=standings.filter(t=>t.group===g.code);return same(r[0],r[1])||same(r[1],r[2]);}):[];
  const leagueTie=canFinish&&isLeague&&same(standings[0],standings[1]);
  const [runnerGroups,setRunnerGroups]=useState([]);
  const plan=tournament.format==="group_knockout"&&!ko.length?groupPlan(groups.length,standings.length):null;
  const cut=canAdvance&&plan?runnerCut(groups,standings):null;
  const finalWinner=matches.find(m=>m.round==="Chung kết")?.winnerTeamId;
  const [view,setView]=useState("all"),[day,setDay]=useState("");
  const days=[...new Set(matches.filter(m=>m.kickoff).map(m=>vn(m.kickoff).slice(0,10)))].sort();
  const visible=matches.filter(m=>(filter==="all"||m.status===filter)&&(!day||vn(m.kickoff).startsWith(day))&&
    (view!=="results"||m.status==="finished")&&(view!=="knockout"||m.stage==="knockout"));
  function setField(key,value){setForm(old=>({...old,[key]:value}));}
  function setEvent(i,key,value){setEvents(old=>old.map((e,j)=>i===j?{...e,[key]:value}:e));}
  async function generate(e){e.preventDefault();const firstDate=schedule.firstDate||(canAdvance?nextDate:tournament.startsOn);if(await save(canAdvance?"advance":"generate",{...schedule,firstDate,rankChoices,reason,runnerGroups:cut?.needed?runnerGroups:[]},"Đã tạo lịch")){setSchedule(old=>({...old,firstDate:""}));setRankChoices({});setRunnerGroups([]);setReason("");}}
  return <div className="mt-5 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 p-3"><span className="text-sm font-black text-navypro">{tournament.name} — {tournament.season}</span><button type="button" className={btn} disabled={locked} onClick={()=>load()}><RefreshCw size={15}/> Tải lại</button></div>
    {error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
    {notice&&<p role="status" className="rounded bg-green-50 p-3 text-sm font-bold text-green-800">{notice}</p>}
    {loading&&<p className="text-sm text-slate-500">Đang tải...</p>}
    {data&&<>
      {tournament.isDemo&&<p className="rounded bg-amber-50 p-3 text-sm text-amber-900">Dữ liệu lịch sử minh họa được giữ ở chế độ chỉ đọc.</p>}
      <ChampionHero tournament={data.tournament} teams={teams} matches={matches} admin/>
      <div className="op-tabs">
       {[["all","Lịch thi đấu",matches.length],["results","Kết quả",done],...(tournament.format!=="knockout"?[["rank","Bảng xếp hạng"]]:[]),
         ...(matches.some(m=>m.stage==="knockout")?[["knockout","Loại trực tiếp"]]:[])].map(([k,label,n])=>
        <button key={k} aria-pressed={view===k} onClick={()=>{setView(k);setFilter("all");setDay("")}}>{label}{n!=null&&<em>{n}</em>}</button>)}
      </div>
      {!readonly&&status==="draft"&&<p className="rounded bg-amber-50 p-3 text-sm">Mở đăng ký ở mục Quản lý giải đấu trước khi sinh lịch.</p>}
      {(canGenerate||canAdvance)&&<form onSubmit={generate} className="rounded-lg border bg-slate-50 p-4">
        <h3 className="font-black text-navypro">{canAdvance?"Tạo vòng loại trực tiếp tiếp theo":"Tự động sinh lịch thi đấu"}</h3>
        {plan&&<p className="my-2 rounded bg-emerald-50 p-3 text-sm font-bold text-pitch">{groups.length} bảng · {plan.rule} {plan.runners<groups.length?"Xét đội nhì theo điểm, hiệu số và bàn thắng bình quân mỗi trận.":""}</p>}
        <p className="mt-1 text-xs text-slate-500">Mỗi đội tối đa một trận/ngày; hai khung giờ cách nhau tối thiểu 120 phút. Loại trực tiếp ghép theo thứ tự đăng ký; vòng bảng ghép vòng tròn. Có thể để trống giờ thứ hai.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-bold">Ngày bắt đầu<input className={input} type="date" required min={nextDate||tournament.startsOn||undefined} max={tournament.endsOn||undefined} value={schedule.firstDate||nextDate||tournament.startsOn||""} onChange={e=>setSchedule({...schedule,firstDate:e.target.value})}/></label>
          <label className="text-sm font-bold">Giờ 1<input className={input} type="time" required value={schedule.firstTime} onChange={e=>setSchedule({...schedule,firstTime:e.target.value})}/></label>
          <label className="text-sm font-bold">Giờ 2<input className={input} type="time" value={schedule.secondTime} onChange={e=>setSchedule({...schedule,secondTime:e.target.value})}/></label>
          <label className="text-sm font-bold">Sân thi đấu<input className={input} required maxLength={180} value={schedule.venue} onChange={e=>setSchedule({...schedule,venue:e.target.value})}/></label>
        </div>
        {groupTies.map(g=><div key={g.code} className="mt-3 rounded border border-amber-200 bg-amber-50 p-3"><p className="text-sm font-bold text-amber-900">{g.name}: còn đồng hạng. Xác nhận thứ tự theo điều lệ.</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{[0,1].map(i=><label key={i} className="text-sm font-bold">Hạng {i+1}<select className={input} required value={rankChoices[g.code]?.[i]||""} onChange={e=>setRankChoices(old=>({...old,[g.code]:[0,1].map(j=>i===j?e.target.value:old[g.code]?.[j]||"")}))}><option value="">Chọn đội</option>{standings.filter(r=>r.group===g.code&&same(r,standings.filter(x=>x.group===g.code)[i])).map(r=><option key={r.id} value={r.id}>{name(r.id)}</option>)}</select></label>)}</div></div>)}
        {!!cut?.needed&&<fieldset className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <legend className="text-sm font-bold">Chọn {cut.needed} suất nhì bảng còn đồng hạng</legend>
          {cut.tied.map(r=><label key={r.group} className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={runnerGroups.includes(r.group)} onChange={e=>setRunnerGroups(e.target.checked?[...runnerGroups,r.group]:runnerGroups.filter(code=>code!==r.group))}/>
            Nhì bảng {r.group} · {r.points} điểm · HS {r.goalDifference} · {r.goalsFor} bàn / {r.played} trận
          </label>)}
        </fieldset>}
        {(groupTies.length>0||!!cut?.needed)&&<label className="mt-3 block text-sm font-bold">Căn cứ phân định đồng hạng<input className={input} required maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
        <button className={primary+" mt-4"} disabled={locked}><CalendarDays size={17}/>{canAdvance?"Tạo vòng tiếp theo":"Sinh lịch"}</button>
      </form>}
      {!readonly&&status==="registration"&&matches.length>0&&<div className="flex flex-wrap items-center gap-3 rounded bg-amber-50 p-3 text-sm"><span className="flex-1">Lịch đã lập. Hoàn thiện cầu thủ rồi nhấn Bắt đầu giải ở mục Quản lý giải đấu.</span><button type="button" className={btn} disabled={locked} onClick={()=>{if(window.confirm("Xóa toàn bộ lịch chưa thi đấu của giải này?"))save("reset",{},"Đã xóa lịch");}}>Xóa lịch để lập lại</button></div>}
      {canFinish&&<div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <h3 className="font-black text-green-900">Hoàn tất giải đấu</h3>
        {!isLeague&&finalWinner&&<p className="mt-2 text-sm">Đội thắng chung kết: {name(finalWinner)}</p>}
        {leagueTie&&<label className="mt-2 block text-sm font-bold">Đội vô địch (đồng hạng)<select className={input} value={champion} onChange={e=>setChampion(e.target.value)}><option value="">Chọn đội</option>{standings.filter(r=>same(r,standings[0])).map(r=><option key={r.id} value={r.id}>{name(r.id)}</option>)}</select></label>}
        {leagueTie&&<label className="mt-2 block text-sm font-bold">Căn cứ phân định<input className={input} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
        <button type="button" disabled={locked||leagueTie&&(!champion||!reason.trim())} className={primary+" mt-3"} onClick={()=>{if(window.confirm("Xác nhận đội vô địch và khóa kết quả giải?"))save("complete",{championTeamId:champion,reason},"Đã kết thúc giải.");}}><Trophy size={17}/> Kết thúc giải</button>
      </div>}
      {editor&&selected&&!readonly&&<form onSubmit={async e=>{e.preventDefault();if(await save(editor.type==="date"?"reschedule":"result",{...form,matchId:selected.id,...(editor.type==="result"?{events}:{})},"Đã lưu trận đấu"))setEditor(null);}} className="rounded-lg border border-slate-300 bg-slate-50 p-4">
        <h3 className="font-black text-navypro">{editor.type==="date"?"Đổi lịch":"Cập nhật kết quả"}: {name(selected.homeTeamId)} – {name(selected.awayTeamId)}</h3>
        {editor.type==="date"?<div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-bold">Ngày<input required type="date" className={input} value={form.date} onChange={e=>setField("date",e.target.value)}/></label>
          <label className="text-sm font-bold">Giờ<input required type="time" className={input} value={form.time} onChange={e=>setField("time",e.target.value)}/></label>
          <label className="text-sm font-bold">Sân<input required className={input} value={form.venue} onChange={e=>setField("venue",e.target.value)}/></label>
        </div>:<>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-bold">{name(selected.homeTeamId)}<input required type="number" min="0" max="99" step="1" className={input} value={form.homeScore} onChange={e=>setField("homeScore",e.target.value)}/></label>
            <label className="text-sm font-bold">{name(selected.awayTeamId)}<input required type="number" min="0" max="99" step="1" className={input} value={form.awayScore} onChange={e=>setField("awayScore",e.target.value)}/></label>
            <label className="text-sm font-bold">Trạng thái<select className={input} value={form.status} onChange={e=>setField("status",e.target.value)}>{selected.status!=="finished"&&<option value="live">Đang đá</option>}<option value="finished">Kết thúc</option></select></label>
          </div>
          {selected.stage==="knockout"&&form.status==="finished"&&form.homeScore!==""&&form.awayScore!==""&&Number(form.homeScore)===Number(form.awayScore)&&<div className="mt-3 grid grid-cols-2 gap-3"><label className="text-sm font-bold">Luân lưu đội nhà<input required className={input} type="number" min="0" max="99" value={form.homePenalties} onChange={e=>setField("homePenalties",e.target.value)}/></label><label className="text-sm font-bold">Luân lưu đội khách<input required className={input} type="number" min="0" max="99" value={form.awayPenalties} onChange={e=>setField("awayPenalties",e.target.value)}/></label></div>}
          <div className="mt-4 border-t pt-3"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-black">Sự kiện trận đấu</h4><button type="button" disabled={locked||!eligible.length||events.length>=100} className={btn} onClick={()=>setEvents(old=>[...old,{playerId:"",kind:"goal",minute:""}])}><Plus size={15}/> Thêm sự kiện</button></div><p className="mt-2 text-xs text-slate-500">Chỉ chọn cầu thủ đã đăng ký. Sau trận, nhập bàn thắng, kiến tạo, thẻ vàng và thẻ đỏ theo biên bản; mỗi thẻ là một sự kiện. Khi lưu trạng thái Đã kết thúc, các sự kiện được cộng vào thống kê cầu thủ. Nếu thiếu chi tiết bàn thắng, hệ thống vẫn đánh dấu cần bổ sung. Hoàn tất biên bản trước khi chuyển vòng hoặc kết thúc giải.</p>
            {events.map((event,i)=><div key={i} className="mt-2 grid gap-2 sm:grid-cols-[2fr_1fr_90px_auto] sm:items-end"><label className="text-xs font-bold">Cầu thủ<select required className={input} value={event.playerId} onChange={e=>setEvent(i,"playerId",e.target.value)}><option value="">Chọn cầu thủ</option>{eligible.map(p=><option key={p.id} value={p.id}>{p.teamName} #{p.number} — {p.name}</option>)}</select></label><label className="text-xs font-bold">Loại<select className={input} value={event.kind} onChange={e=>setEvent(i,"kind",e.target.value)}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="text-xs font-bold">Phút<input className={input} type="number" min="0" max="150" value={event.minute} onChange={e=>setEvent(i,"minute",e.target.value)}/></label><button type="button" className={btn} aria-label="Xóa sự kiện" onClick={()=>setEvents(old=>old.filter((_,j)=>j!==i))}><Trash2 size={15}/></button></div>)}
          </div>
        </>}
        <div className="mt-4 flex justify-end gap-2"><button type="button" className={btn} disabled={locked} onClick={()=>setEditor(null)}>Hủy</button><button className={primary} disabled={locked}>Lưu trận đấu</button></div>
      </form>}
      {view!=="rank"&&<>
      {days.length>0&&<div className="op-days"><button aria-pressed={!day} onClick={()=>setDay("")}>Tất cả ngày</button>
        {days.map(d=><button key={d} aria-pressed={day===d} onClick={()=>setDay(d)} title={d}>
        <small>{new Date(d+"T12:00:00Z").toLocaleDateString("vi-VN",{weekday:"short",timeZone:"Asia/Ho_Chi_Minh"})}</small>{d.split("-").reverse().join("/")}</button>)}</div>}
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-black text-navypro">Danh sách trận đấu</h3><ExportButton name={"lich-thi-dau-"+id} label="Xuất lịch & kết quả" rows={[["Vòng","Ngày giờ VN","Sân","Đội nhà","Đội khách","Bàn nhà","Bàn khách","Luân lưu nhà","Luân lưu khách","Trạng thái"],...matches.map(m=>[m.round,vn(m.kickoff),m.venue,name(m.homeTeamId),name(m.awayTeamId),m.homeScore,m.awayScore,m.homePenalties,m.awayPenalties,labels[m.status]])]}/><select aria-label="Trạng thái trận" disabled={view==="results"} className="rounded border px-3 py-2 text-sm" value={view==="results"?"finished":filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr>{["Vòng","Ngày giờ (VN)","Cặp đấu","Tỷ số","Trạng thái","Thao tác"].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead><tbody>{visible.map(m=><tr key={m.id} className="border-t"><td className="p-3">{m.round}</td><td className="p-3">{vn(m.kickoff).replace("T"," ")}<p className="text-xs text-slate-500">{m.venue}</p></td><td className="p-3 font-black text-navypro">{name(m.homeTeamId)} – {name(m.awayTeamId)}</td><td className="p-3 font-black">{m.homeScore??"–"} : {m.awayScore??"–"}{m.homePenalties!=null&&<p className="text-xs">Luân lưu {m.homePenalties} : {m.awayPenalties}</p>}</td><td className="p-3"><span className="op-badge" data-muted={m.status==="finished"}>{labels[m.status]}</span>{m.needsReview&&<p className="text-xs text-amber-700">Thiếu chi tiết</p>}</td><td className="p-3"><div className="flex flex-wrap gap-2">{!readonly&&m.status==="scheduled"&&["registration","in_progress"].includes(status)&&<button type="button" disabled={locked} className={btn} onClick={()=>editDate(m)}>Đổi lịch</button>}{!readonly&&status==="in_progress"&&<button type="button" disabled={locked} className={btn} onClick={()=>editResult(m)}>Nhập kết quả</button>}</div></td></tr>)}</tbody></table>{!visible.length&&<p className="p-4 text-center text-sm text-slate-500">Chưa có trận phù hợp.</p>}</div></>}
      {view==="rank"&&tournament.format!=="knockout"&&<div className="overflow-x-auto"><h3 className="mb-3 font-black text-navypro">Bảng xếp hạng</h3><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50"><tr>{["Bảng","Đội","Trận","Thắng","Hòa","Thua","HS","Điểm"].map(t=><th key={t} className="p-2">{t}</th>)}</tr></thead><tbody>{standings.map(r=><tr key={r.id} className="border-t"><td className="p-2">{r.group||"—"}</td><td className="p-2 font-bold">{name(r.id)}</td><td className="p-2">{r.played}</td><td className="p-2">{r.won}</td><td className="p-2">{r.drawn}</td><td className="p-2">{r.lost}</td><td className="p-2">{r.goalDifference}</td><td className="p-2 font-black">{r.points}</td></tr>)}</tbody></table></div>}
    </>}
  </div>;
}
