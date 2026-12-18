import "./admin-workspace.css";
import {LockKeyhole, Contact, ExternalLink, Menu, X, MapPin, RotateCw} from "lucide-react";
import { useEffect,useState,useCallback } from "react";
import { ShieldCheck,LogOut,Trophy,Users,UserPlus } from "lucide-react";
import { useAuth,authRequest } from "../context/AuthContext";
import { useTournament } from "../context/TournamentContext";
import TournamentManager from "../components/TournamentManager";
import RosterManager from "../components/RosterManager";
import CompetitionManager from "../components/CompetitionManager";
import ContentManager from "../components/ContentManager";
import ExportButton from "../components/ExportButton";
import DashboardWorkspace from "../components/DashboardWorkspace";
import StaffManager from "../components/StaffManager";
import PasswordChange from "../components/PasswordChange";
import {roleLabel} from "../utils/roles";
import { CalendarDays,Newspaper,LayoutDashboard, } from "lucide-react";
import { managedTournamentId } from "../utils/professional";
import { statusText } from "../utils/navigation";

const emptyForm={role:"btc",username:"",displayName:"",password:"",tournamentId:""};
const inputClass="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal";
export default function AdminDashboard(){
  const {user,status,logout,refreshSession}=useAuth();
  const {refresh:refreshPublic,selectedId:publicId}=useTournament();
  const [overview,setOverview]=useState(null);
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [form,setForm]=useState(emptyForm);
  const [assign,setAssign]=useState({});
  const [resetUser,setResetUser]=useState(null),[resetPassword,setResetPassword]=useState("");
  const [requestedManagedId,setManagedId]=useState("");
  const [panel,setPanel]=useState("overview");
  const [drawer,setDrawer]=useState(false);
  const [query,setQuery]=useState(""),[role,setRole]=useState(""),[active,setActive]=useState("");
  const [showCreate,setShowCreate]=useState(false);
  useEffect(()=>{window.scrollTo(0,0)},[panel]);
  const load=useCallback(async(signal)=>{
    if(!user)return;
    setLoading(true);setError("");
    try{
      const data=await authRequest("/api/manage",{signal});
      if(!signal?.aborted)setOverview(data);
    }catch(err){
      if(signal?.aborted)return;
      setError(err.message);
      if(err.status===401)refreshSession();
    }finally{if(!signal?.aborted)setLoading(false);}
  },[user,refreshSession]);
  useEffect(()=>{
    if(!user){setOverview(null);return;}
    const controller=new AbortController();
    load(controller.signal);
    return ()=>controller.abort();
  },[user,load]);
  async function mutate(method,body,message,resource="users"){
    setBusy(true);setError("");setNotice("");
    try{await authRequest("/api/manage?resource="+resource,{method,body});setNotice(message);await load();if(resource==="tournaments")refreshPublic();return true;}
    catch(err){setError(err.message);if(err.status===401)refreshSession();return false;}
    finally{setBusy(false);}
  }
  async function create(event){
    event.preventDefault();
    if(await mutate("POST",form.role==="btc"?form:{...form,action:"create"},"Đã tạo tài khoản "+roleLabel(form.role)+".",form.role==="btc"?"users":"staff"))setForm(emptyForm);
  }
  async function signOut(){
    setBusy(true);setError("");
    try{await logout();window.location.hash="#/login";}
    catch(err){setError(err.message);}finally{setBusy(false);}
  }
  if(status==="loading")return <main className="mx-auto max-w-3xl px-4 py-16 text-center">Đang kiểm tra quyền truy cập...</main>;
  if(!user)return <main className="mx-auto max-w-3xl px-4 py-16 text-center"><ShieldCheck className="mx-auto mb-4 text-pitch" size={40}/><h1 className="text-2xl font-black text-navypro">Bạn cần đăng nhập</h1><p className="mt-3 text-slate-600">Khu vực này chỉ dành cho Admin và ban tổ chức.</p><a href="#/login" className="mt-5 inline-block rounded bg-navypro px-5 py-3 font-bold text-white">Đăng nhập</a></main>;
  const admin=user.role==="admin";
  const tournaments=overview?.tournaments||[];
  const users=overview?.users||[];
  const managedId=managedTournamentId(tournaments,requestedManagedId,publicId);
  const managed=tournaments.find(t=>t.id===managedId);
  const items=[["overview","Tổng quan",LayoutDashboard],["tournaments","Giải đấu",Trophy],["roster","Đội & cầu thủ",Users],["competition","Lịch & kết quả",CalendarDays],["content","Tin tức & điều lệ",Newspaper],["staff","Nhân sự & phân công",Users],["password","Đổi mật khẩu",ShieldCheck],...(admin?[["users","Tài khoản",ShieldCheck]]:[])];
  function go(p,id){if(id)setManagedId(id);setDrawer(false);setPanel(p);}
  const messages=<>
    {error&&<p role="alert" className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}    {notice&&<p role="status" className="mt-4 rounded border border-green-200 bg-green-50 p-3 text-sm font-bold text-green-800">{notice}</p>}
  </>;
  if(panel==="tournaments"){
  return <main className="site-container py-6"><div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)]"><aside className="site-surface p-3 lg:sticky lg:top-24"><p className="px-2 py-2 text-xs font-bold uppercase text-slate-500">Điều hành hệ thống</p><nav aria-label="Quản trị" className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">{items.map(([key,label,Icon])=><button type="button" key={key} aria-pressed={panel===key} onClick={()=>go(key)} className={"admin-nav "+(panel===key?"admin-nav-active":"")}><Icon size={17}/>{label}</button>)}</nav><a href="#/" className="mt-3 block px-2 text-xs font-bold text-pitch">← Trang công khai</a></aside><div className="min-w-0">
    <header className="home-hero rounded-xl p-6 text-white md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-limeflash"><ShieldCheck size={18}/>{admin?"Quản trị viên":"Ban tổ chức"}</p><h1 className="mt-3 text-3xl font-black">Trung tâm quản trị</h1><p className="mt-2 text-sm text-slate-200">Xin chào, {user.displayName}</p></div>
        <button type="button" disabled={busy} onClick={signOut} className="flex items-center gap-2 rounded border border-white/40 px-4 py-2 text-sm font-bold disabled:opacity-50"><LogOut size={17}/> Đăng xuất</button>
      </div>
    </header>
    {messages}
    {panel==="tournaments"&&<TournamentManager canMarkDemo={admin} onContent={id=>go("content",id)} tournaments={tournaments} loading={loading} busy={busy} hasOverview={!!overview} onReload={()=>load()} onSave={(method,body,message)=>mutate(method,body,message,"tournaments")} onRoster={id=>go("roster",id)} onCompetition={id=>go("competition",id)} /> }
  </div></div></main>;
  }
  const shown=users.filter(u=>(!role||u.role===role)&&(!active||String(u.isActive)===active)&&
    (u.displayName+" "+u.username).toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")));
  const navigation=items.map(([key,label,Icon])=>{
    const Symbol=key==="password"?LockKeyhole:key==="staff"?Contact:Icon;
    return <div key={key}>
      {key==="password"&&<p className="op-category">Hệ thống</p>}
      <button className="op-nav" aria-current={panel===key?"page":undefined} onClick={()=>go(key)}><Symbol size={18}/>{label}</button>
    </div>
  });
  return <div className="ops" onKeyDown={e=>{if(e.key==="Escape")setDrawer(false)}}>
    {drawer&&<button className="op-backdrop" aria-label="Đóng menu" onClick={()=>setDrawer(false)}/>}
    <aside className={drawer?"op-side expanded":"op-side"} id="ops-menu">
      <div className="op-brand"><Trophy/><b>Quản lý giải đấu<small>Bóng đá</small></b><button className="op-toggle ml-auto" aria-label="Đóng" onClick={()=>setDrawer(false)}><X/></button></div>
      <nav aria-label="Quản trị"><p className="op-category">Điều hành</p>{navigation}</nav>
      <div className="op-links"><a href="#/" className="op-nav"><ExternalLink size={17}/>Trang công khai</a>
      <button className="op-nav" disabled={busy} onClick={signOut}><LogOut size={17}/>Đăng xuất</button></div>
    </aside>
    <div className="min-w-0">
      <header className="op-top">
        <button className="op-toggle" aria-label="Mở menu" aria-controls="ops-menu" aria-expanded={drawer} onClick={()=>setDrawer(!drawer)}><Menu/></button>
        <Trophy className="hidden sm:block" size={18}/>
        <select aria-label="Giải đang quản lý" value={managedId||""} onChange={e=>setManagedId(e.target.value)} disabled={loading||!tournaments.length}>
          {!tournaments.length&&<option value="">Chưa có giải đấu</option>}
          {tournaments.map(t=><option key={t.id} value={t.id}>{t.name} · {t.season}</option>)}
        </select>
        <button title="Tải lại danh sách giải" aria-label="Tải lại danh sách giải" disabled={loading} onClick={()=>load()} className="ml-auto p-2"><RotateCw size={16} className={loading?"animate-spin":""}/></button>
        <button className="op-profile" onClick={()=>go("password")} title="Đổi mật khẩu"><span className="op-avatar">{user.displayName?.slice(0,1)}</span><span className="hidden sm:block">{user.displayName}<small>{roleLabel(user.role)}</small></span></button>
      </header>
      <main className="op-body">
        {messages}
        <div className="op-title"><h1>{items.find(([k])=>k===panel)?.[1]}</h1>
          {panel==="overview"&&<ExportButton name="giai-dau" rows={[["Tên giải","Mùa giải","Trạng thái","Địa điểm"],...tournaments.map(t=>[t.name,t.season,t.status,t.venue])]}/>}
          {admin&&panel==="users"&&<button className="site-button site-button-primary" onClick={()=>setShowCreate(!showCreate)}><UserPlus size={16}/>{showCreate?"Đóng":"Cấp tài khoản"}</button>}
        </div>

    {panel==="overview"&&<>
      {managed?<><section className="op-hero">
        <div><b>{statusText(managed.status)}</b> {managed.isPublished?"Đã công bố":"Chưa công bố"} {managed.isDemo?"· Minh họa":""}</div>
        <h2>{managed.name}</h2>
        <p><CalendarDays size={15}/>{managed.season}{managed.venue&&<><MapPin size={15}/>{managed.venue}</>}</p>
      </section><DashboardWorkspace key={managed.id} tournament={managed} onGo={go}/></>:<p>{loading?"Đang tải…":"Chọn Giải đấu để quản lý các giải được phân công."}</p>}
      <details className="op-card mt-5"><summary>Thống kê hệ thống · {tournaments.length} giải {admin&&" · "+users.length+" tài khoản"}</summary><div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border bg-white p-5"><Trophy className="text-pitch"/><p className="mt-3 text-sm text-slate-500">Giải đấu có quyền quản lý</p><p className="text-3xl font-black text-navypro">{overview?tournaments.length:"–"}</p></div>
      {admin&&<div className="rounded-lg border bg-white p-5"><Users className="text-pitch"/><p className="mt-3 text-sm text-slate-500">Tài khoản hệ thống</p><p className="text-3xl font-black text-navypro">{overview?users.length:"–"}</p></div>}
    </div>
    <section className="site-surface mt-4 p-5"><h2 className="font-extrabold">Trạng thái giải đấu</h2>{[["draft","Nháp"],["registration","Mở đăng ký"],["in_progress","Đang thi đấu"],["completed","Đã kết thúc"]].map(([k,l])=>{const n=tournaments.filter(t=>t.status===k).length;return <div key={k} className="mt-3"><div className="flex justify-between text-sm"><span>{l}</span><b>{n}</b></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-pitch" style={{width:100*n/Math.max(1,tournaments.length)+"%"}}/></div></div>})}<div className="mt-4 flex flex-wrap gap-2"><button className="site-button site-button-primary" onClick={()=>go("tournaments")}>Quản lý giải đấu</button></div></section></details></>}

    {panel==="staff"&&(managed?<StaffManager key={managed.id} tournament={managed} onChanged={load}/>:<p>Chưa chọn giải đấu.</p>)}
    {panel==="password"&&<div className="op-columns"><PasswordChange workspace/><div className="op-card"><ShieldCheck className="text-pitch mb-3"/><h2 className="font-bold">Bảo mật tài khoản</h2><p className="my-3">{user.displayName} · {roleLabel(user.role)}</p><p className="text-sm text-slate-600">Sử dụng mật khẩu riêng cho tài khoản này. Không chia sẻ mật khẩu với người khác.</p></div></div>}
    {panel==="roster"&&<RosterManager tournaments={tournaments} selectedId={managedId}/>}
    {panel==="competition"&&<CompetitionManager tournaments={tournaments} selectedId={managedId} onChanged={()=>load()}/>}
    {panel==="content"&&<ContentManager tournaments={tournaments} selectedId={managedId}/>}
    {admin&&panel==="users"&&<>
      {showCreate&&      <section className="mt-6 rounded-lg border bg-white p-5">
        <h2 className="flex items-center gap-2 text-xl font-black text-navypro"><UserPlus size={22}/> Cấp tài khoản</h2>
        <form onSubmit={create} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold text-navypro">Vai trò<select className={inputClass} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="btc">Ban tổ chức</option><option value="referee">Trọng tài</option><option value="coach">HLV / Trưởng đội</option></select></label>
          <label className="text-sm font-bold text-navypro">Tên đăng nhập<input required pattern="[A-Za-z0-9_.-]{3,40}" maxLength={40} value={form.username} onChange={e=>setForm({...form,username:e.target.value})} className={inputClass} placeholder="btc2026"/></label>
          <label className="text-sm font-bold text-navypro">Tên hiển thị<input required maxLength={100} value={form.displayName} onChange={e=>setForm({...form,displayName:e.target.value})} className={inputClass} placeholder="Ban tổ chức"/></label>
          <label className="text-sm font-bold text-navypro">Mật khẩu (12–128 ký tự)<input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className={inputClass}/></label>
          {form.role==="coach"?<p className="text-sm text-slate-600">HLV tự chọn giải đang mở đăng ký trực tuyến sau khi đăng nhập.</p>:<label className="text-sm font-bold text-navypro">Phân công giải đấu<select required value={form.tournamentId} onChange={e=>setForm({...form,tournamentId:e.target.value})} className={inputClass}><option value="">Chọn giải</option>{tournaments.map(t=><option key={t.id} value={t.id}>{t.name} — {t.season}</option>)}</select></label>}
          <button disabled={busy||(form.role!=="coach"&&!tournaments.length)} className="rounded bg-pitch px-4 py-3 text-sm font-black text-white disabled:opacity-50 sm:col-span-2">{busy?"Đang xử lý...":"Tạo tài khoản"}</button>
        </form>
      </section>}
      <section className="mt-6 rounded-lg border bg-white p-5">
        <div className="op-tabs">{["","admin","btc","referee","coach"].map(r=><button key={r} aria-pressed={r===role} onClick={()=>setRole(r)}>{r?roleLabel(r):"Tất cả"} <em>{users.filter(u=>!r||u.role===r).length}</em></button>)}</div>
        <div className="op-filters"><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Tìm tài khoản" placeholder="Tìm tên hoặc tên đăng nhập…"/><select aria-label="Trạng thái" value={active} onChange={e=>setActive(e.target.value)}><option value="">Tất cả trạng thái</option><option value="true">Hoạt động</option><option value="false">Đã khóa</option></select></div>
        {!shown.length&&<p>Không có tài khoản phù hợp.</p>}
        <div className="mt-4 space-y-3">
          {shown.map(u=><details key={u.id} className="op-row">
            <summary><span className="op-avatar">{u.displayName.slice(0,1)}</span><b>{u.displayName}<small>@{u.username}</small></b><span>{roleLabel(u.role)}</span><span>{u.role==="admin"?"Toàn hệ thống":(u.tournamentIds?.length||0)+" giải"}</span><span className="op-badge" data-muted={!u.isActive}>{u.isActive?"Hoạt động":"Đã khóa"}</span><strong>Chi tiết</strong></summary><article className="p-4 bg-slate-50">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-black text-navypro">{u.displayName} <span className="font-normal text-slate-500">(@{u.username})</span></p><p className="mt-1 text-xs font-bold text-slate-600">{roleLabel(u.role)} · {u.isActive?"Đang hoạt động":"Đã khóa"}{u.mustChangePassword?" · Chờ đổi mật khẩu":""}</p></div>
              {u.role!=="admin"&&<div className="flex flex-wrap gap-2"><button disabled={busy} type="button" className="site-button site-button-secondary" onClick={()=>{if(u.isActive&&!window.confirm("Khóa tài khoản này và thu hồi các phiên đăng nhập?"))return;mutate(u.role==="btc"?"PATCH":"POST",{userId:u.id,action:"set_active",isActive:!u.isActive},u.isActive?"Đã khóa tài khoản.":"Đã mở khóa tài khoản.",u.role==="btc"?"users":"staff");}}>{u.isActive?"Khóa":"Mở khóa"}</button><button disabled={busy} className="site-button site-button-secondary" type="button" onClick={()=>{setResetUser(u.id);setResetPassword("");}}>Đặt lại mật khẩu</button></div>}
            </div>
            {resetUser===u.id&&<form className="mt-3 flex flex-wrap gap-2" onSubmit={async e=>{e.preventDefault();if(await mutate("POST",{action:"reset_password",userId:u.id,password:resetPassword},"Đã cấp mật khẩu tạm mới.","staff")){setResetPassword("");setResetUser(null);}}}><input aria-label="Mật khẩu tạm mới" className="site-select min-w-0 flex-1" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={resetPassword} onChange={e=>setResetPassword(e.target.value)}/><button disabled={busy} className="site-button site-button-primary">Lưu</button><button type="button" className="site-button site-button-secondary" onClick={()=>{setResetUser(null);setResetPassword("");}}>Hủy</button></form>}
            {u.role==="referee"&&u.isActive&&<form className="mt-3 flex gap-2" onSubmit={async e=>{
              e.preventDefault();
              const tournamentId=new FormData(e.currentTarget).get("tournamentId");
              await mutate("POST",{action:"grant_referee",userId:u.id,tournamentId},"Đã phân công thêm giải cho trọng tài.","staff");
            }}>
              <select required name="tournamentId" aria-label={"Phân công thêm giải cho "+u.displayName} className={inputClass}>
                <option value="">Phân công thêm giải</option>
                {tournaments.filter(t=>!t.isDemo&&t.status!=="completed"&&!u.tournamentIds.includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name} · {t.season}</option>)}
              </select>
              <button disabled={busy} className="site-button site-button-primary">Phân công</button>
            </form>}
            {["coach","referee"].includes(u.role)&&<div className="mt-3 text-sm"><p>{u.role==="coach"?"HLV tự đăng ký giải đang mở. Giải đã liên kết":"Giải được cấp quyền"}:  {u.tournamentIds.map(id=>tournaments.find(t=>t.id===id)?.name||id).join(", ")||"Chưa phân công"}</p><button className="site-button site-button-secondary mt-2" type="button" onClick={()=>go("staff",u.tournamentIds[0])}>Quản lý phân công</button></div>}
            {u.role==="btc"&&<div className="mt-3 border-t pt-3">
              <p className="text-xs font-bold text-slate-500">Giải được phân công</p>
              <div className="mt-2 flex flex-wrap gap-2">{!u.tournamentIds.length&&<span className="text-sm text-slate-500">Chưa có giải</span>}{u.tournamentIds.map(id=><span key={id} className="inline-flex items-center gap-2 rounded bg-slate-100 px-2 py-1 text-xs font-bold text-navypro">{tournaments.find(t=>t.id===id)?.name||id}<button type="button" disabled={busy} aria-label="Thu hồi quyền giải" onClick={()=>{if(window.confirm("Thu hồi quyền quản lý giải này?"))mutate("PATCH",{userId:u.id,action:"unassign",tournamentId:id},"Đã thu hồi quyền giải.");}} className="font-black text-red-700">×</button></span>)}</div>
              <div className="mt-3 flex flex-wrap gap-2"><select aria-label="Chọn giải để phân công" value={assign[u.id]||""} onChange={e=>setAssign({...assign,[u.id]:e.target.value})} className="min-w-0 flex-1 rounded border border-slate-300 px-3 py-2 text-sm"><option value="">Phân công thêm giải</option>{tournaments.filter(t=>!u.tournamentIds.includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name} — {t.season}</option>)}</select><button disabled={busy||!assign[u.id]||u.tournamentIds.includes(assign[u.id])} className="rounded bg-navypro px-3 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={async()=>{if(await mutate("PATCH",{userId:u.id,action:"assign",tournamentId:assign[u.id]},"Đã phân công giải."))setAssign(old=>({...old,[u.id]:""}));}}>Phân công</button></div>
            </div>}
          </article></details>)}
        </div>
      </section>
    </>}

  </main></div></div>;
}
