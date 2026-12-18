import {groupLimit,groupPlan} from "../utils/group-format";
import { useCallback,useEffect,useState } from "react";
import { Users,Plus,Pencil,Trash2,RefreshCw,Check,Flag } from "lucide-react";
import { authRequest,useAuth } from "../context/AuthContext";
import { useTournament } from "../context/TournamentContext";
import ExportButton from "./ExportButton";
import ImageUpload from "./ImageUpload";
import {PlayerPhotoThumb} from "./PlayerPhotoInput";
import {readCompetitionProfile} from "../utils/competition-profile";

const input="mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal";
const btn="inline-flex items-center justify-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-bold text-navypro hover:bg-slate-50 disabled:opacity-50";
const primary="inline-flex items-center justify-center gap-2 rounded bg-navypro px-4 py-2.5 text-sm font-black text-white disabled:opacity-50";
const states={pending:"Chờ duyệt",approved:"Đã duyệt",rejected:"Từ chối",withdrawn:"Rút lui"};
const positions=["Thủ môn","Hậu vệ","Tiền vệ","Tiền đạo"];
const emptyTeam={name:"",shortName:"",logo:"",color:"#17A964",group:"",representative:"",phone:"",email:"",affiliation:""};
const emptyPlayer={name:"",number:"",position:"",avatarUrl:""};

export default function RosterManager({tournaments,selectedId,onSelect}){
  const tournament=tournaments.find(t=>t.id===selectedId);
  return <section id="roster-manager" className="mt-6 scroll-mt-28 rounded-xl border border-slate-200 bg-white p-5 md:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-xl font-black text-navypro"><Users size={23}/> Đội bóng và cầu thủ</h2><p className="mt-1 text-sm text-slate-500">Quản lý danh sách tham dự theo từng giải đấu.</p></div>
      <label className="w-full max-w-md text-xs font-bold text-slate-600">Chọn giải đấu<select value={tournament?.id||""} onChange={e=>onSelect(e.target.value)} className={input}><option value="">Chọn giải cần quản lý</option>{tournaments.map(t=><option key={t.id} value={t.id}>{t.name} — {t.season}</option>)}</select></label>
    </div>
    {tournament?<RosterWorkspace key={tournament.id} tournament={tournament}/>:<p className="mt-5 rounded bg-slate-50 p-4 text-sm text-slate-500">Chọn giải để xem hoặc nhập danh sách đăng ký.</p>}
  </section>;
}
function RosterWorkspace({tournament}){
  const {refreshSession}=useAuth();
  const {refresh:refreshPublic}=useTournament();
  const id=tournament.id;
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [groupForm,setGroupForm]=useState({code:"",name:""});
  const [teamForm,setTeamForm]=useState(emptyTeam);
  const [teamEditor,setTeamEditor]=useState(null);
  const [activeTeam,setActiveTeam]=useState("");
  const [playerForm,setPlayerForm]=useState(emptyPlayer);
  const [playerEditor,setPlayerEditor]=useState(null);
  const [search,setSearch]=useState("");
  const load=useCallback(async(signal)=>{
    setLoading(true);setError("");
    try{const result=await authRequest("/api/manage?resource=roster&tournamentId="+encodeURIComponent(id),{signal});if(!signal?.aborted)setData(result);}
    catch(err){if(!signal?.aborted){setData(null);setError(err.message);if(err.status===401)refreshSession();}}
    finally{if(!signal?.aborted)setLoading(false);}
  },[id,refreshSession]);
  useEffect(()=>{const controller=new AbortController();load(controller.signal);return()=>controller.abort();},[load,tournament.status]);
  async function save(body,message){
    setBusy(true);setError("");setNotice("");
    try{await authRequest("/api/manage?resource=roster",{method:"POST",body:{...body,tournamentId:id}});setNotice(message);await load();refreshPublic();return true;}
    catch(err){setError(err.message);if(err.status===401)refreshSession();if(err.status===403)setData(null);return false;}
    finally{setBusy(false);}
  }
  function chooseTeam(id){setActiveTeam(id);setPlayerEditor(null);setPlayerForm(emptyPlayer);}
  const groups=data?.groups||[];
  const teams=data?.teams||[];
  const current=teams.find(t=>t.id===activeTeam);
  const profile=readCompetitionProfile(data?.tournament?.competitionProfile);
  const editable=!!data&&["draft","registration"].includes(data.tournament.status)&&["draft","registration"].includes(tournament.status);
  const structureEditable=editable&&!data?.hasSchedule;
  const locked=busy||loading;
  const exportRows=[["Đội","Trạng thái","Bảng","Số áo","Cầu thủ","Vị trí"],...teams.flatMap(t=>t.players.length?t.players.map(p=>[t.name,t.status,t.group,p.number,p.name,p.position]):[[t.name,t.status,t.group,"","",""]])];
  const visible=teams.filter(t=>(t.name+" "+t.shortName).toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi")));
  const grouped=tournament.format==="group_knockout";
  const approved=teams.filter(t=>t.status==="approved"),understrength=profile?approved.filter(t=>t.players.length<profile.playersPerSide||t.players.length>profile.rosterLimit):[];
  const [requested,setRequested]=useState(null);
  const capacity=data?.tournament?.maxTeams??tournament.maxTeams??32;
  const limit=groupLimit(capacity);
  const minimum=Math.max(2,groups.length);
  const basis=approved.length>=4?approved.length:capacity;
  const suggested=Math.min(limit,Math.max(2,Math.ceil(basis/4)));
  const target=Math.max(minimum,Math.min(limit,requested??(groups.length>=2?groups.length:suggested)));
  const preview=groupPlan(target,basis);
  const assigned=approved.some(t=>t.group);
  const pending=teams.some(t=>t.status==="pending");
  const canDraw=structureEditable&&!tournament.isDemo&&grouped&&groups.length>=2&&approved.length>=2*groups.length&&approved.length<=32&&!pending;
  const nextCode=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find(code=>!groups.some(g=>g.code===code));
  const playerEditable=editable&&current&&!["rejected","withdrawn"].includes(current.status);
  function teamEdit(t){setTeamEditor({id:t.id,hasMatches:t.hasMatches});setTeamForm({name:t.name,shortName:t.shortName,logo:t.logo||"",color:t.color||"#17A964",group:t.group||"",representative:t.representative||"",phone:t.phone||"",email:t.email||"",affiliation:t.affiliation||""});}
  async function submitTeam(e){e.preventDefault();if(await save({...teamForm,action:teamEditor.id?"team_edit":"team_create",teamId:teamEditor.id},teamEditor.id?"Đã cập nhật đội bóng.":"Đã thêm đội ở trạng thái chờ duyệt.")){setTeamEditor(null);setTeamForm(emptyTeam);}}
  async function submitPlayer(e){e.preventDefault();if(await save({...playerForm,...(!playerEditor.id&&!playerForm.avatarUrl?{avatarUrl:undefined}:{}),action:playerEditor.id?"player_edit":"player_create",teamId:current.id,playerId:playerEditor.id},"Đã lưu hồ sơ cầu thủ.")){setPlayerEditor(null);setPlayerForm(emptyPlayer);}}
  return <div className="mt-5 space-y-5"><div className="flex justify-end"><ExportButton name={"danh-sach-"+id} rows={exportRows}/></div>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3">
      <span className="text-sm font-black text-navypro">{tournament.name} — {tournament.season}</span><button type="button" className={btn} disabled={locked} onClick={()=>load()}><RefreshCw size={15}/> Tải lại danh sách</button>
    </div>
    {error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
    {notice&&<p role="status" className="rounded bg-green-50 p-3 text-sm font-bold text-green-800">{notice}</p>}
    {loading&&<p className="text-sm text-slate-500">Đang tải danh sách...</p>}
    {!data?null:<>
      {!editable&&<p className="rounded bg-amber-50 p-3 text-sm text-amber-900">Giải đã bắt đầu hoặc kết thúc: chỉ xem danh sách, không sửa hồ sơ đăng ký.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[[teams.length,"Đội đăng ký"],[teams.filter(t=>t.status==="approved").length,"Đã duyệt"],[teams.reduce((n,t)=>n+t.players.length,0),"Cầu thủ"],[groups.length,"Bảng đấu"]].map(([value,label])=><div key={label} className="rounded border p-3"><p className="text-xs font-bold text-slate-500">{label}</p><p className="mt-1 text-2xl font-black text-navypro">{value}</p></div>)}
      </div>
      {editable&&data.hasSchedule&&<p className="rounded bg-amber-50 p-3 text-sm">Đã lập lịch: danh sách đội/bảng được khóa. Tải lại danh sách sau khi xóa lịch nếu cần thay đổi. Vẫn được bổ sung cầu thủ trước khi giải bắt đầu.</p>}
      {grouped&&<section className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-black text-navypro"><Flag size={18}/> Bảng đấu · {groups.length} bảng</h3>
          <span className="text-sm font-bold text-pitch">{approved.length} đội đã duyệt</span>
        </div>
        {structureEditable&&limit>=2&&<div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold">Tổng số bảng
              <select className={input} disabled={locked} value={target} onChange={e=>setRequested(Number(e.target.value))}>
                {Array.from({length:Math.max(0,limit-minimum+1)},(_,i)=>minimum+i).map(n=><option key={n} value={n}>{n} bảng{n===suggested?" · Gợi ý":""}</option>)}
              </select>
            </label>
            {target>groups.length&&<button type="button" className={primary} disabled={locked} onClick={async()=>{
              if(await save({action:"group_create",totalGroups:target},"Đã tạo đủ "+target+" bảng."))setRequested(null);
            }}><Plus size={16}/>Tạo thêm {target-groups.length} bảng</button>}
            {target===groups.length&&canDraw&&<button type="button" className={primary} disabled={locked} onClick={()=>{
              if(window.confirm(assigned?"Bốc thăm lại sẽ thay toàn bộ phân bảng của các đội đã duyệt. Tiếp tục?":"Bốc thăm và lưu kết quả cho "+approved.length+" đội?"))
                save({action:"group_draw",redraw:assigned},"Đã bốc thăm và phân bảng.");
            }}>{assigned?"Bốc thăm lại":"Bốc thăm tự động"}</button>}
          </div>
          <p className="mt-3 text-sm font-bold text-navypro">Dự kiến với {basis} đội {approved.length<4?"(theo giới hạn giải)":"đã duyệt"}</p>
          {basis>=target*2?<p className="mt-1 text-sm">Số đội từng bảng: {preview.sizes.join(" / ")} · {preview.matches} trận vòng bảng</p>:<p className="text-sm text-amber-900">Cần thêm {target*2-basis} đội để mỗi bảng có ít nhất 2 đội.</p>}
          <p className="mt-1 text-sm font-bold text-pitch">{preview.rule}</p>
          {preview.runners===target&&basis>=target*2&&basis<target*3&&<p className="mt-1 text-xs text-amber-900">Bảng chỉ có 2 đội sẽ có cả hai đội đi tiếp. Hãy cân nhắc giảm số bảng.</p>}
          {preview.runners<target&&<p className="mt-1 text-xs">So sánh đội nhì theo điểm, hiệu số rồi bàn thắng bình quân mỗi trận. Nếu bằng nhau ở suất cuối, BTC phân định theo điều lệ.</p>}
          <p className="mt-2 text-xs text-slate-600">Gợi ý {suggested} bảng cho {basis} đội. Muốn giảm số bảng, hãy xóa bảng trống.</p>
          {pending&&<p className="mt-2 text-sm text-amber-900">Xử lý hết hồ sơ chờ duyệt trước khi bốc thăm.</p>}
          {approved.length<target*2&&<p className="mt-2 text-sm text-amber-900">Cần ít nhất {target*2} đội đã duyệt để bốc thăm.</p>}
        </div>}
        {limit<2&&<p className="text-sm">Hãy tăng giới hạn giải lên ít nhất 4 đội để chia 2 bảng.</p>}
        {!structureEditable&&<p className="mt-2 text-sm">Đã khóa phân bảng vì giải đã có lịch hoặc đã bắt đầu.</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {groups.map(g=>{
            const members=approved.filter(t=>t.group===g.code);
            return <div key={g.code} className="rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2 text-sm font-bold text-navypro">
                <span>{g.name} · {members.length} đội</span>
                {structureEditable&&!teams.some(t=>t.group===g.code)&&<button type="button" disabled={locked} aria-label={"Xóa bảng "+g.code} onClick={()=>{if(window.confirm("Xóa bảng chưa có đội?"))save({action:"group_remove",code:g.code},"Đã xóa bảng trống.").then(ok=>{if(ok)setRequested(null);});}} className="text-red-700"><Trash2 size={15}/></button>}
              </div>
              {members.map(t=><p key={t.id} className="mt-2 break-words border-t pt-2 text-sm">{t.name}</p>)}
              {members.length<2&&<p className="mt-2 text-xs text-amber-800">Thiếu {2-members.length} đội đã duyệt</p>}
            </div>;
          })}
        </div>
        {structureEditable&&groups.length<limit&&<form className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end" onSubmit={async e=>{e.preventDefault();if(await save({action:"group_create",...groupForm},"Đã tạo bảng đấu.")){setGroupForm({code:"",name:""});setRequested(null);}}}>
          <label className="text-sm font-bold">Mã bảng<input required maxLength={12} value={groupForm.code} onChange={e=>setGroupForm({...groupForm,code:e.target.value.toUpperCase()})} className={input} placeholder={nextCode}/></label>
          <label className="text-sm font-bold">Tên bảng<input required maxLength={60} value={groupForm.name} onChange={e=>setGroupForm({...groupForm,name:e.target.value})} className={input} placeholder={"Bảng "+nextCode}/></label>
          <button className={primary} disabled={locked}><Plus size={16}/> Thêm bảng</button>
        </form>}
      </section>}
      <section className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-black text-navypro">Danh sách đội bóng</h3>{structureEditable&&<button type="button" disabled={locked} className={primary} onClick={()=>{setTeamForm(emptyTeam);setTeamEditor({id:null});}}><Plus size={17}/> Thêm đội</button>}</div>
        {editable&&understrength.length>0&&<p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{understrength.length} đội đã duyệt chưa đủ điều kiện quân số ({profile.playersPerSide}–{profile.rosterLimit} cầu thủ). Cần bổ sung trước khi bắt đầu giải.</p>}
        {editable&&teamEditor&&<form onSubmit={submitTeam} className="mt-4 rounded bg-slate-50 p-4">
          <h4 className="font-black text-navypro">{teamEditor.id?"Chỉnh sửa đội bóng":"Đăng ký đội mới"}</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold">Tên đội *<input required maxLength={120} value={teamForm.name} onChange={e=>setTeamForm({...teamForm,name:e.target.value})} className={input}/></label>
            <label className="text-sm font-bold">Tên viết tắt *<input required maxLength={24} value={teamForm.shortName} onChange={e=>setTeamForm({...teamForm,shortName:e.target.value})} className={input}/></label>
            <label className="text-sm font-bold">Logo (không bắt buộc)<input maxLength={1000} value={teamForm.logo} onChange={e=>setTeamForm({...teamForm,logo:e.target.value})} className={input} placeholder="/logodoi/... hoặc https://..."/></label>
            <ImageUpload key={teamEditor.id||"new"} tournamentId={id} disabled={locked} value={teamForm.logo} onUploaded={logo=>setTeamForm(f=>({...f,logo}))}/>
            <label className="text-sm font-bold">Màu nhận diện<input type="color" value={teamForm.color} onChange={e=>setTeamForm({...teamForm,color:e.target.value})} className="mt-1 block h-10 w-full rounded border bg-white"/></label>
            <div className="sm:col-span-2 rounded border border-slate-200 bg-white p-3"><h5 className="text-sm font-bold text-navypro">Thông tin liên hệ nội bộ</h5><p className="mt-1 text-xs text-slate-500">Chỉ người có quyền giải được xem; không đưa vào CSV công khai.</p><div className="mt-3 grid gap-3 sm:grid-cols-2">{[["representative","Người đại diện",100,"text"],["phone","Số điện thoại",32,"tel"],["email","Email",254,"email"],["affiliation","Đơn vị",120,"text"]].map(([key,label,maxLength,type])=><label key={key} className="text-sm font-bold">{label}<input type={type} maxLength={maxLength} value={teamForm[key]} onChange={e=>setTeamForm(f=>({...f,[key]:e.target.value}))} className={input}/></label>)}</div></div>
            {grouped&&<label className="text-sm font-bold sm:col-span-2">Bảng đấu<select disabled={teamEditor.hasMatches} value={teamForm.group} onChange={e=>setTeamForm({...teamForm,group:e.target.value})} className={input}><option value="">Chưa chia bảng</option>{groups.map(g=><option key={g.code} value={g.code}>{g.name}</option>)}</select></label>}
          </div>
          <div className="mt-4 flex justify-end gap-2"><button type="button" disabled={locked} onClick={()=>setTeamEditor(null)} className={btn}>Hủy</button><button disabled={locked} className={primary}>Lưu đội</button></div>
        </form>}
        <input className="mt-4 w-full rounded border px-3 py-2 text-sm" aria-label="Tìm đội bóng" placeholder="Tìm đội bóng..." value={search} onChange={e=>setSearch(e.target.value)}/>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr><th className="p-3">Đội bóng</th><th className="p-3">Bảng</th><th className="p-3">Cầu thủ</th><th className="p-3">Trạng thái</th><th className="p-3">Thao tác</th></tr></thead>
          <tbody>{visible.map(t=><tr key={t.id} className="border-t"><td className="p-3"><p className="font-black text-navypro">{t.name}</p><p className="text-xs text-slate-500">{t.shortName}</p>{(t.representative||t.phone)&&<p className="mt-1 break-words text-xs text-slate-600">{[t.representative,t.phone].filter(Boolean).join(" · ")}</p>}</td><td className="p-3">{t.group||"—"}</td><td className="p-3">{t.players.length}{understrength.some(x=>x.id===t.id)&&<p className="text-xs font-medium text-amber-800">{t.players.length<profile.playersPerSide?"Thiếu "+(profile.playersPerSide-t.players.length)+" cầu thủ":"Vượt giới hạn"}</p>}</td><td className="p-3 font-bold">{states[t.status]||t.status}</td><td className="p-3"><div className="flex flex-wrap gap-2">
            <button type="button" className={btn} disabled={locked} onClick={()=>{chooseTeam(t.id);document.getElementById("roster-players")?.scrollIntoView({behavior:"smooth",block:"start"});}}><Users size={14}/> Cầu thủ</button>
            {editable&&<><button type="button" className={btn} disabled={locked} onClick={()=>teamEdit(t)}><Pencil size={14}/> Sửa</button>{structureEditable&&!t.hasMatches&&<select aria-label={"Trạng thái "+t.name} disabled={locked} value={t.status} className="rounded border px-2 py-1 text-xs" onChange={e=>{const status=e.target.value;if(window.confirm("Đổi trạng thái đội thành "+states[status]+"?"))save({action:"team_status",teamId:t.id,status},"Đã cập nhật trạng thái đội.");}}>{Object.entries(states).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>}</>}
          </div></td></tr>)}</tbody>
        </table>{!visible.length&&<p className="p-4 text-center text-sm text-slate-500">Chưa có đội phù hợp.</p>}</div>
      </section>
      <section id="roster-players" className="scroll-mt-28 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-black text-navypro">Hồ sơ cầu thủ</h3>{playerEditable&&<button type="button" className={primary} disabled={locked||!!profile&&current.players.length>=profile.rosterLimit} onClick={()=>{setPlayerEditor({id:null});setPlayerForm(emptyPlayer);}}><Plus size={17}/> Thêm cầu thủ</button>}</div>
        <label className="mt-3 block max-w-lg text-sm font-bold">Chọn đội<select className={input} value={activeTeam} onChange={e=>chooseTeam(e.target.value)}><option value="">Chọn đội bóng</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name} ({t.shortName})</option>)}</select></label>
        {current&&(current.representative||current.phone||current.email||current.affiliation)&&<div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3"><h4 className="text-sm font-bold text-navypro">Liên hệ nội bộ — {current.name}</h4><dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">{[["Đại diện",current.representative],["Điện thoại",current.phone],["Email",current.email],["Đơn vị",current.affiliation]].map(([label,value])=><div key={label} className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="break-words">{value||"—"}</dd></div>)}</dl></div>}
        {current&&profile&&<p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Đã có {current.players.length}/{profile.rosterLimit} cầu thủ. Cần ít nhất {profile.playersPerSide} cầu thủ trước khai mạc.</p>}
        {current&&playerEditable&&playerEditor&&<form className="mt-4 rounded bg-slate-50 p-4" onSubmit={submitPlayer}>
          <h4 className="font-black text-navypro">{playerEditor.id?"Sửa cầu thủ":"Thêm cầu thủ"}</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-bold">Họ và tên *<input required maxLength={100} value={playerForm.name} onChange={e=>setPlayerForm({...playerForm,name:e.target.value})} className={input}/></label>
            <label className="text-sm font-bold">Số áo *<input required type="number" min="1" max="99" step="1" value={playerForm.number} onChange={e=>setPlayerForm({...playerForm,number:e.target.value})} className={input}/></label>
            <label className="text-sm font-bold">Vị trí<select value={playerForm.position} onChange={e=>setPlayerForm({...playerForm,position:e.target.value})} className={input}><option value="">Chưa xác định</option>{positions.map(p=><option key={p} value={p}>{p}</option>)}</select></label>
          </div>
          <div className="mt-3"><p className="mb-2 text-sm font-bold">Ảnh đại diện (tùy chọn)</p><p className="mb-2 text-xs text-slate-500">Chỉ tải ảnh đã được cầu thủ hoặc người có quyền đồng ý công khai. Ảnh chỉ hiển thị khi đội được duyệt và giải công bố.</p><ImageUpload key={playerEditor.id||"new-player"} tournamentId={id} disabled={locked} value={playerForm.avatarUrl} onUploaded={avatarUrl=>setPlayerForm(f=>({...f,avatarUrl}))}/>{playerForm.avatarUrl&&<button type="button" className={btn+" mt-2"} disabled={locked} onClick={()=>setPlayerForm(f=>({...f,avatarUrl:""}))}>Gỡ ảnh</button>}</div>
          <div className="mt-4 flex justify-end gap-2"><button type="button" className={btn} disabled={locked} onClick={()=>setPlayerEditor(null)}>Hủy</button><button className={primary} disabled={locked}><Check size={16}/> Lưu cầu thủ</button></div>
        </form>}
        {current?<div className="mt-4 divide-y rounded border">{current.players.map(p=><article key={p.id} className="flex flex-wrap items-center gap-3 p-3"><PlayerPhotoThumb player={p}/><span className="w-10 text-lg font-black text-pitch">#{p.number}</span><div className="min-w-0 flex-1"><p className="font-black text-navypro">{p.name}</p><p className="text-xs text-slate-500">{p.position||"Chưa xác định"}</p></div>{playerEditable&&<><button type="button" className={btn} disabled={locked} onClick={()=>{setPlayerEditor({id:p.id});setPlayerForm({name:p.name,number:String(p.number),position:p.position||"",avatarUrl:p.avatarUrl||""});}}><Pencil size={14}/> Sửa</button><button type="button" className={btn} disabled={locked} onClick={()=>{if(window.confirm("Xóa hồ sơ cầu thủ này?"))save({action:"player_remove",teamId:current.id,playerId:p.id},"Đã xóa hồ sơ chưa có sự kiện.");}}><Trash2 size={14}/> Xóa</button></>}</article>)}{!current.players.length&&<p className="p-4 text-sm text-slate-500">Chưa đăng ký cầu thủ.</p>}</div>:<p className="mt-4 text-sm text-slate-500">Chọn đội để xem danh sách cầu thủ.</p>}
      </section>
    </>}
  </div>;
}
