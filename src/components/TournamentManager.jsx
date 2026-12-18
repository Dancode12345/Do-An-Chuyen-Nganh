import { useState, useRef, useEffect } from "react";
import {ChampionBadge} from "./ChampionHero";
import CompetitionProfileFields from "./CompetitionProfileFields";
import {competitionProfileText,defaultCompetitionProfile,TYPES} from "../utils/competition-profile";
import { Plus, Pencil, Trash2, Eye, EyeOff, Calendar, MapPin, RefreshCw } from "lucide-react";

const formatNames={round_robin:"Vòng tròn một lượt",group_knockout:"Vòng bảng + loại trực tiếp",knockout:"Loại trực tiếp",double_round_robin:"Vòng tròn lượt đi – lượt về"};
const statusNames={draft:"Nháp",registration:"Mở đăng ký",in_progress:"Đang thi đấu",completed:"Đã kết thúc"};
const empty={maxTeams:8,name:"",season:"",organizer:"",venue:"",format:"group_knockout",startsOn:"",endsOn:"",competitionProfile:defaultCompetitionProfile()};
const inputClass="mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal disabled:bg-slate-100";
const secondary="inline-flex items-center justify-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-bold text-navypro hover:bg-slate-50 disabled:opacity-50";
export default function TournamentManager({tournaments,loading,busy,onReload,onSave,hasOverview,onRoster,onCompetition,onContent,canMarkDemo}){
  const dialog=useRef(null);
  const [target,setTarget]=useState(null);
  const [confirmation,setConfirmation]=useState("");
  function askDelete(t){
    setTarget(t);
    setConfirmation("");
  }
  useEffect(()=>{if(target)dialog.current.showModal();},[target]);
  async function removeTournament(event){
    event.preventDefault();
    if(!target||busy||loading||confirmation.trim()!==target.name.trim())return;
    const ok=await onSave("PATCH",{
      action:"delete",tournamentId:target.id,confirmName:confirmation,
      confirmSeason:target.season,confirmStatus:target.status
    },"Đã xóa giải "+target.name+" · "+target.season+".");
    if(ok&&editor?.id===target.id)setEditor(null);
    dialog.current?.close();
  }
  const [editor,setEditor]=useState(null);
  const [form,setForm]=useState(empty);
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  const [sportFilter,setSportFilter]=useState("all");
  const startCreate=()=>{setForm({...empty});setEditor({id:null});};
  const startEdit=t=>{setForm({maxTeams:t.maxTeams??32,name:t.name,season:t.season,organizer:t.organizer||"",venue:t.venue||"",format:t.format,startsOn:t.startsOn||"",endsOn:t.endsOn||"",competitionProfile:t.competitionProfile||defaultCompetitionProfile()});setEditor({id:t.id,status:t.status});};
  const set=(key,value)=>setForm(old=>({...old,[key]:value}));
  async function submit(event){
    event.preventDefault();
    const profile=form.competitionProfile?.type?form.competitionProfile:null;
    const payload={...form,maxTeams:Number(form.maxTeams),competitionProfile:profile};
    const ok=await onSave(editor.id?"PATCH":"POST",editor.id?{...payload,tournamentId:editor.id,action:"edit"}:payload,editor.id?"Đã cập nhật giải đấu.":"Đã tạo giải đấu mới ở trạng thái nháp.");
    if(ok)setEditor(null);
  }
  const sportOptions=[...new Set(tournaments.map(t=>t.competitionProfile?.type||"unclassified"))];
  const visible=tournaments.filter(t=>(filter==="all"||t.status===filter)&&(sportFilter==="all"||(t.competitionProfile?.type||"unclassified")===sportFilter)&&[t.name,t.season,t.organizer,competitionProfileText(t.competitionProfile)].some(v=>String(v||"").toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi"))));
  const action=(t,action,message,confirm)=>{if(!confirm||window.confirm(confirm))onSave("PATCH",{tournamentId:t.id,action},message);};
  return <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 md:p-6">
    <dialog ref={dialog} aria-labelledby="delete-title" onClose={()=>setTarget(null)}
      onCancel={e=>{if(busy)e.preventDefault();}}
      className="m-auto w-11/12 max-w-md rounded-2xl bg-white p-0 text-navypro shadow-xl backdrop:bg-slate-950/60">
      {target&&<form onSubmit={removeTournament} className="space-y-4 p-6">
        <h3 id="delete-title" className="flex items-center gap-2 text-xl font-black text-red-700"><Trash2 size={22}/>Xóa vĩnh viễn giải đấu?</h3>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="break-words font-black">{target.name}</p>
          <p className="text-sm">{target.season} · {statusNames[target.status]} · {target.registeredTeams} đội đăng ký</p>
        </div>
        <p className="text-sm">Toàn bộ đội, cầu thủ, lịch, kết quả, tin tức, hình ảnh và phân công của giải sẽ bị xóa. Tài khoản người dùng vẫn được giữ lại.</p>
        <p className="text-sm font-bold text-red-700">Không thể hoàn tác. Nếu chỉ muốn gỡ khỏi trang công khai, hãy dùng Ẩn giải.</p>
        <label className="block text-sm font-bold">Nhập đúng tên giải để xác nhận
          <input className={inputClass} autoComplete="off" required value={confirmation} disabled={busy} onChange={e=>setConfirmation(e.target.value)}/>
        </label>
        <div className="flex justify-end gap-3">
          <button className={secondary} type="button" disabled={busy} onClick={()=>dialog.current.close()}>Hủy</button>
          <button type="submit" disabled={busy||loading||confirmation.trim()!==target.name.trim()}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-40">{busy?"Đang xóa…":"Xóa vĩnh viễn"}</button>
        </div>
      </form>}
    </dialog>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-black text-navypro">Quản lý giải đấu</h2><p className="mt-1 text-sm text-slate-500">Tạo, chỉnh sửa, mở đăng ký và công bố từng giải.</p></div>
      <div className="flex flex-wrap gap-2"><button type="button" onClick={onReload} disabled={loading||busy} className={secondary}><RefreshCw size={15}/> Tải lại</button><button type="button" onClick={startCreate} disabled={loading||busy||!hasOverview} className="inline-flex items-center gap-2 rounded bg-pitch px-4 py-2.5 text-sm font-black text-white disabled:opacity-50"><Plus size={18}/> Tạo giải đấu</button></div>
    </div>
    {editor&&<form onSubmit={submit} className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 md:p-5">
      <h3 className="text-lg font-black text-navypro">{editor.id?"Chỉnh sửa giải đấu":"Tạo giải đấu mới"}</h3>
      <p className="mt-1 text-xs text-slate-500">{editor.id?"Thể thức không được thay đổi sau khi đã thêm đội, chia bảng hoặc lập lịch.":"Giải mới chưa xuất hiện trên trang công khai cho đến khi mở đăng ký và công bố."}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-bold text-navypro">Tên giải đấu *<input required maxLength={160} value={form.name} onChange={e=>set("name",e.target.value)} className={inputClass} placeholder="Ví dụ: Giải bóng đá phong trào"/></label>
        <label className="text-sm font-bold text-navypro">Mùa giải *<input required maxLength={80} value={form.season} onChange={e=>set("season",e.target.value)} className={inputClass} placeholder="Hè 2027"/></label>
        <label className="text-sm font-bold text-navypro">Đơn vị tổ chức<input maxLength={160} value={form.organizer} onChange={e=>set("organizer",e.target.value)} className={inputClass} placeholder="Ban tổ chức"/></label>
        <label className="text-sm font-bold text-navypro">Địa điểm<input maxLength={180} value={form.venue} onChange={e=>set("venue",e.target.value)} className={inputClass} placeholder="Sân bóng"/></label>
        <label className="text-sm font-bold text-navypro">Số đội đăng ký tối đa *
          <input className={inputClass} type="number" required min={Math.max(2,tournaments.find(t=>t.id===editor.id)?.registeredTeams||0)} max={32} disabled={editor.status==="in_progress"} value={form.maxTeams} onChange={e=>set("maxTeams",e.target.value)}/>
          <span className="text-xs font-normal text-slate-600">2–32 đội. Hồ sơ chờ duyệt cũng giữ suất.</span>
        </label>
        <label className="text-sm font-bold text-navypro">Thể thức thi đấu<select value={form.format} disabled={editor.status==="in_progress"} onChange={e=>set("format",e.target.value)} className={inputClass}>{Object.entries(formatNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="text-sm font-bold text-navypro">Ngày bắt đầu<input type="date" value={form.startsOn} onChange={e=>set("startsOn",e.target.value)} className={inputClass}/></label>
        <label className="text-sm font-bold text-navypro">Ngày kết thúc<input type="date" min={form.startsOn||undefined} value={form.endsOn} onChange={e=>set("endsOn",e.target.value)} className={inputClass}/></label>
      </div>
      <CompetitionProfileFields value={form.competitionProfile} onChange={p=>set("competitionProfile",p)} disabled={busy||editor.status==="in_progress"} allowUnclassified={!!editor.id&&!tournaments.find(t=>t.id===editor.id)?.competitionProfile}/>
      <div className="mt-5 flex flex-wrap justify-end gap-2"><button disabled={busy} type="button" onClick={()=>setEditor(null)} className={secondary}>Hủy</button><button disabled={busy} className="rounded bg-navypro px-5 py-2.5 text-sm font-black text-white disabled:opacity-50">{busy?"Đang lưu...":editor.id?"Lưu thay đổi":"Tạo giải"}</button></div>
    </form>}
    <div className="mt-5 flex flex-wrap gap-2">
      <input aria-label="Tìm kiếm giải đấu" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm tên giải, mùa giải..." className="min-w-0 flex-1 rounded border border-slate-300 px-3 py-2 text-sm"/>
      <select aria-label="Lọc trạng thái" value={filter} onChange={e=>setFilter(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm"><option value="all">Tất cả trạng thái</option>{Object.entries(statusNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      {sportOptions.length>1&&<select aria-label="Lọc loại hình bóng đá" value={sportFilter} onChange={e=>setSportFilter(e.target.value)} className="max-w-full rounded border border-slate-300 px-3 py-2 text-sm"><option value="all">Tất cả loại hình</option>{sportOptions.map(id=><option key={id} value={id}>{id==="unclassified"?"Chưa phân loại":TYPES.find(t=>t.id===id)?.label||id}</option>)}</select>}
    </div>
    {loading&&<p className="mt-4 text-sm text-slate-500">Đang tải dữ liệu...</p>}
    {hasOverview&&!visible.length&&<p className="mt-4 text-sm text-slate-500">Không có giải đấu phù hợp.</p>}
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {visible.map(t=><article key={t.id} className="flex flex-col rounded-lg border border-slate-200 p-4">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-bold text-navypro">{statusNames[t.status]||t.status}</span><span className={"rounded px-2 py-1 text-xs font-bold "+(t.isPublished?"bg-green-50 text-green-800":"bg-amber-50 text-amber-800")}>{t.isPublished?"Đã công bố":"Chưa công bố"}</span>{t.isDemo&&<span className="text-xs font-bold text-amber-700">Minh họa</span>}</div>
        <h3 className="mt-3 text-lg font-black text-navypro">{t.name}</h3>
        <p className="mt-1 text-sm text-slate-500">{t.season} · {formatNames[t.format]||t.format}</p>
        <p className="mt-2 break-words text-xs font-bold text-pitch">{competitionProfileText(t.competitionProfile)||"Chưa phân loại loại hình"}{t.competitionProfile?" · Tối đa "+t.competitionProfile.rosterLimit+" cầu thủ/đội":""}</p>
        {t.venue&&<p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><MapPin size={15}/>{t.venue}</p>}
        {(t.startsOn||t.endsOn)&&<p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Calendar size={15}/>{t.startsOn||"Chưa xác định"} — {t.endsOn||"Chưa xác định"}</p>}
        <p className="mt-2 text-sm font-bold text-pitch">{t.registeredTeams} / {t.maxTeams} đội đăng ký</p>
        {!t.isDemo&&<p className="mt-2 rounded-md bg-slate-50 p-2 text-xs font-semibold text-slate-700">
          {t.status==="draft"||!t.isPublished?"HLV chưa thấy giải · Chưa công bố":
           t.status!=="registration"?"Chỉ hiện với HLV có đội · "+statusNames[t.status]:
           t.hasSchedule?"Chỉ hiện với HLV có đội · Đã lập lịch":
           !t.registrationOnline?"Chỉ hiện với HLV có đội · Chưa bật đăng ký online":
           t.registeredTeams>=t.maxTeams?"Chỉ hiện với HLV có đội · Đã đủ đội":
           "HLV có thể đăng ký · Còn "+(t.maxTeams-t.registeredTeams)+" suất"}
        </p>}
        {t.status==="completed"&&t.championTeamId&&t.championName&&<div className="mt-4"><ChampionBadge name={t.championName} logo={t.championLogo} season={t.season} isDemo={t.isDemo}/></div>}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <button type="button" disabled={busy||loading} onClick={()=>onRoster(t.id)} className="rounded bg-navypro px-3 py-2 text-xs font-black text-white disabled:opacity-50">Đội &amp; cầu thủ</button>
          <button type="button" disabled={busy||loading} onClick={()=>onCompetition(t.id)} className="rounded bg-navypro px-3 py-2 text-xs font-black text-white disabled:opacity-50">Lịch &amp; kết quả</button>
          <button type="button" disabled={busy||loading} onClick={()=>onContent(t.id)} className="rounded bg-navypro px-3 py-2 text-xs font-black text-white disabled:opacity-50">Tin tức &amp; điều lệ</button>
          {canMarkDemo&&t.status==="completed"&&!t.isDemo&&<button type="button" disabled={busy||loading} onClick={()=>action(t,"mark_demo","Đã đánh dấu minh họa và ẩn giải.","Xác nhận đây là giải kiểm thử? Giải sẽ được ẩn và giữ nguyên dữ liệu. Không thể bỏ nhãn từ giao diện.")} className={secondary}>Đánh dấu minh họa</button>}
          {t.status!=="completed"&&<button type="button" disabled={busy||loading} onClick={()=>startEdit(t)} className={secondary}><Pencil size={14}/> Chỉnh sửa</button>}
          {t.status==="draft"&&<button type="button" disabled={busy||loading} onClick={()=>action(t,"open_registration","Đã mở đăng ký.","Mở đăng ký cho giải này?")} className={secondary}>Mở đăng ký</button>}
          {t.status==="registration"&&t.isPublished&&!t.isDemo&&<button type="button" disabled={busy||loading} className={secondary} onClick={()=>action(t,t.registrationOnline?"registration_disable":"registration_enable",t.registrationOnline?"Đã tắt đăng ký trực tuyến.":"Đã bật đăng ký trực tuyến.",t.registrationOnline?"Ngừng nhận đội mới?":"Cho phép khách gửi tên đội vào danh sách chờ duyệt?")}>{t.registrationOnline?"Tắt đăng ký online":"Bật đăng ký online"}</button>}
          {t.status==="registration"&&<button type="button" disabled={busy||loading} onClick={()=>action(t,"start","Đã chuyển giải sang đang thi đấu.","Bắt đầu giải? Hệ thống yêu cầu ít nhất một trận đã được lập lịch.")} className={secondary}>Bắt đầu giải</button>}
          {t.isPublished?<button type="button" disabled={busy||loading} onClick={()=>action(t,"unpublish","Đã ẩn giải khỏi trang công khai.","Ẩn giải khỏi trang công khai? Dữ liệu vẫn được giữ nguyên.")} className={secondary}><EyeOff size={15}/> Ẩn giải</button>:t.status!=="draft"&&<button type="button" disabled={busy||loading} onClick={()=>action(t,"publish","Đã công bố giải đấu.","Công bố giải trên trang chủ?")} className={secondary}><Eye size={15}/> Công bố</button>}
          {t.isPublished&&<a className={secondary} href={"?tournament="+encodeURIComponent(t.id)+"#/"}>Xem công khai</a>}
          <button type="button" disabled={busy||loading} onClick={()=>askDelete(t)}
            aria-label={"Xóa giải "+t.name+" "+t.season}
            className="ml-auto inline-flex items-center gap-1.5 rounded border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
            <Trash2 size={15}/> Xóa giải
          </button>
        </div>
      </article>)}
    </div>
  </section>;
}
