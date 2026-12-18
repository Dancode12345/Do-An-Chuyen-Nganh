import { useState } from "react";
import { Trophy, CalendarDays, MapPin, Users, Building2, Search, ArrowRight, ChevronLeft, ClipboardList } from "lucide-react";
import { competitionProfileLabels, rosterLimitFor } from "../utils/competition-profile";
import { registrationState, searchKey, visibleCoachTournaments } from "../utils/coach-directory";

const formats = {
  round_robin: "Vòng tròn một lượt", double_round_robin: "Vòng tròn hai lượt",
  group_knockout: "Vòng bảng + loại trực tiếp", knockout: "Loại trực tiếp"
};
const tabs = [["all","Tất cả"],["open","Đang mở đăng ký"],["mine","Đã tham gia"]];
const date = value => value?.split("-").reverse().join("/");
function period(t) {
  const start = date(t.starts_on), end = date(t.ends_on);
  if (start && end) return start + " – " + end;
  return start ? "Từ " + start : end ? "Đến " + end : "Chưa có ngày thi đấu";
}
function Info({icon:Icon,children}) {
  return <div className="flex items-start gap-2 text-sm text-slate-600">
    <Icon size={16} className="mt-0.5 shrink-0 text-pitch" aria-hidden="true"/>
    <span className="min-w-0 break-words">{children}</span>
  </div>;
}
export default function CoachDirectory({tournaments,teams,busy,onTeam,renderForm}) {
  const [filter,setFilter]=useState("all"), [query,setQuery]=useState(""), [selected,setSelected]=useState("");
  const entries=visibleCoachTournaments(tournaments).map(t=>({t,...registrationState(t),tags:competitionProfileLabels(t.competition_profile)}))
    .sort((a,b)=>Number(b.category==="open")-Number(a.category==="open"));
  const current=entries.find(e=>e.t.id===selected && e.category==="open");
  const filtered=entries.filter(({t,category,tags})=>(filter==="all"||category===filter) &&
    searchKey([t.name,t.season,t.venue,t.organizer,formats[t.format],...tags].join(" ")).includes(searchKey(query)));
  function move(id) {
    setSelected(id);
    requestAnimationFrame(()=>document.getElementById("coach-directory")?.focus());
  }
  return <section id="coach-directory" tabIndex={-1} className="site-surface scroll-mt-24 p-4 outline-none sm:p-6">
    {current ? <>
      <button type="button" disabled={busy} onClick={()=>{if(window.confirm("Quay lại danh sách? Thông tin chưa gửi sẽ bị xóa."))move("");}} className="mb-4 flex items-center gap-1 text-sm font-bold text-pitch"><ChevronLeft size={16}/>Danh sách giải</button>
      <div className="mb-4 rounded-xl bg-navypro p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-wider text-limeflash">Đăng ký đội · {current.t.season}</p>
        <h2 className="my-2 break-words text-xl font-black">{current.t.name}</h2>
        <p className="text-sm">{period(current.t)} · {current.t.venue||"Chưa có địa điểm"}</p>
        <p className="mt-2 text-sm">{[...current.tags,"Tối đa "+rosterLimitFor(current.t.competition_profile)+" cầu thủ/đội","Còn "+current.left+" suất"].join(" · ")}</p>
      </div>
      {renderForm(current.t,()=>setSelected(""))}
    </> : <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-black text-navypro"><Trophy size={22} className="text-pitch"/>Khám phá giải đấu</h2>
          <p className="mt-1 text-sm text-slate-600">Giải đang nhận đăng ký và các giải có đội của bạn.</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 focus-within:border-pitch sm:w-72">
          <Search size={17} className="shrink-0 text-slate-500"/>
          <input type="search" aria-label="Tìm giải đấu" placeholder="Tên giải, địa điểm, loại sân…" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 text-sm outline-none"/>
        </label>
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        {tabs.map(([id,name])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}
          className={"rounded-full px-3 py-2 text-xs font-bold "+(filter===id?"bg-pitch text-white":"bg-slate-100 text-slate-700 hover:bg-slate-200")}>
          {name} · {entries.filter(e=>id==="all"||e.category===id).length}
        </button>)}
      </div>
      {!filtered.length&&<p role="status" className="rounded-lg bg-slate-50 p-5 text-sm">{!entries.length?"Chưa có giải đang nhận đăng ký hoặc có đội của bạn.":"Không có giải phù hợp với bộ lọc."}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map(({t,category,tags,label,left,open})=>{
          const team=teams.find(x=>x.tournament_id===t.id);
          return <article key={t.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className={"h-1 "+(category==="open"?"bg-pitch":team?"bg-blue-600":"bg-slate-300")}/>
            <div className="flex flex-1 flex-col p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className={"rounded-md px-2.5 py-1 "+(open?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900")}>{label}</span>
                {team&&<span className="rounded-md bg-blue-50 px-2 py-1 text-blue-800">Đội của tôi</span>}
                <span className="ml-auto break-words text-slate-500">{t.season}</span>
              </div>
              <h3 className="mt-3 break-words text-lg font-black leading-snug text-navypro">{t.name}</h3>
              <div className="my-3 flex flex-wrap gap-1.5">{tags.map((tag,i)=><span key={i} className="break-words rounded bg-slate-100 px-2 py-1 text-xs font-bold text-navypro">{tag}</span>)}</div>
              <div className="mb-5 space-y-2">
                <Info icon={CalendarDays}>{period(t)}</Info>
                <Info icon={MapPin}>{t.venue||"Chưa công bố địa điểm"}</Info>
                <Info icon={Building2}>{t.organizer||"Chưa cập nhật đơn vị tổ chức"}</Info>
                <Info icon={ClipboardList}>{formats[t.format]||"Chưa có thể thức"}</Info>
                <Info icon={Users}>Tối đa {rosterLimitFor(t.competition_profile)} cầu thủ/đội</Info>
              </div>
              <div className="mt-auto border-t border-slate-100 pt-4">
                <div className="flex flex-wrap justify-between gap-1 text-sm font-bold text-navypro">
                  <span>{t.registered_teams}/{t.max_teams} đội đăng ký</span>
                  {category==="open"&&<span className="text-pitch">Còn {left} suất</span>}
                </div>
                <div className="mb-4 mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={"h-full rounded-full "+(open?"bg-pitch":"bg-slate-400")} style={{width:Math.min(100,100*t.registered_teams/t.max_teams)+"%"}}/>
                </div>
                {team?<button type="button" className="site-button site-button-secondary w-full" onClick={()=>onTeam(team)}>Xem hồ sơ · {team.name}</button>
                :category==="open"?<button type="button" disabled={busy} className="site-button site-button-primary w-full" onClick={()=>move(t.id)}>Đăng ký đội <ArrowRight size={16}/></button>
                :<p className="rounded-lg bg-slate-50 p-3 text-center text-sm font-bold text-slate-600">{label==="Đã lập lịch"?"Đã khóa đăng ký vì giải đã có lịch thi đấu.":label==="Chưa mở đăng ký online"?"BTC chưa bật hoặc đã tắt đăng ký trực tuyến.":"Không nhận thêm hồ sơ."}</p>}
              </div>
            </div>
          </article>;
        })}
      </div>
    </>}
  </section>;
}
