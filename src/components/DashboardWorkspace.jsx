import { useEffect,useState } from "react";
import { Activity,AlertTriangle,ArrowRight,CalendarDays,CheckCircle2,ClipboardList,Clock3,Flag,History,Newspaper,RefreshCw,Shield,Target,Trophy,Users } from "lucide-react";
import { authRequest,useAuth } from "../context/AuthContext";
import { dashboardProgress,dashboardTasks,activityLabel } from "../utils/dashboard";
import { homeKickoffLabel } from "../utils/home";
import { statusText } from "../utils/navigation";

function Metric({Icon,label,value,detail,onClick}){
 return <button type="button" onClick={onClick} className="site-surface dashboard-metric min-w-0 p-4 text-left">
  <div className="flex items-center justify-between gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-pitch"><Icon size={20}/></span><ArrowRight size={16} className="text-slate-400"/></div>
  <p className="mt-3 text-2xl font-extrabold tabular-nums text-navypro sm:text-3xl">{value}</p>
  <p className="mt-1 text-sm font-bold text-navypro">{label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
 </button>;
}
function timeLabel(value){
 const v=typeof value==="string"?value:"";
 const d=homeKickoffLabel({kickoff:v});
 return d.date==="Chưa xác định"?d.date:d.date+" · "+d.time;
}
function Heading({Icon,title,description,action}){
 return <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="flex items-center gap-2 text-lg font-extrabold text-navypro"><Icon size={20} className="shrink-0 text-pitch"/>{title}</h2>{description&&<p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}</div>{action}</div>;
}
export default function DashboardWorkspace({tournament,onGo}){
 const {refreshSession}=useAuth();
 const [state,setState]=useState({data:null,error:"",loading:true}),[version,setVersion]=useState(0);
 const id=tournament.id;
 useEffect(()=>{
  const controller=new AbortController();
  let active=true,timedOut=false;
  setState({data:null,error:"",loading:true});
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},20000);
  authRequest("/api/manage?resource=dashboard&tournamentId="+encodeURIComponent(id),{signal:controller.signal}).then(data=>{
   if(!active)return;
   if(data?.tournamentId!==id||!data.counts||!Array.isArray(data.nextMatches)||!Array.isArray(data.activity))throw Error("Dữ liệu tổng quan không hợp lệ.");
   setState({data,error:"",loading:false});
  }).catch(error=>{
   if(!active)return;
   setState({data:null,error:timedOut?"Hết thời gian kết nối. Vui lòng thử lại.":error.message,loading:false});
   if(error.status===401)refreshSession();
  }).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort();};
 },[id,version,refreshSession]);
 const reload=()=>setVersion(v=>v+1);
 const go=panel=>onGo(panel,id);
 const action=<button type="button" disabled={state.loading} className="site-button site-button-secondary" onClick={reload}><RefreshCw size={16} className={state.loading?"animate-spin":""}/> Cập nhật số liệu</button>;
 if(state.loading)return <section aria-busy="true" className="site-surface mt-5 p-5"><Heading Icon={Activity} title="Tổng quan giải đấu" action={action}/><p role="status" className="mt-3 text-sm text-slate-500">Đang đọc dữ liệu giải đấu...</p><div aria-hidden="true" className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="site-skeleton h-28 rounded-xl"/>)}</div></section>;
 if(state.error)return <section className="site-surface mt-5 p-5"><Heading Icon={Activity} title="Tổng quan giải đấu" action={action}/><p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</p></section>;
 const d=state.data,c=d.counts,tasks=dashboardTasks(d),progress=dashboardProgress(c);
 return <div className="mt-5 space-y-4">
  <section className="site-surface p-4 sm:p-5">
   <Heading Icon={Activity} title="Tổng quan giải đấu" description={"Dữ liệu tại "+timeLabel(d.asOf)+" (giờ Việt Nam) · "+statusText(d.status)} action={action}/>
   {d.isDemo&&<p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-900">Giải minh họa; không sử dụng số liệu này làm kết quả chính thức.</p>}
   {d.status==="completed"&&d.championName&&<div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"><Trophy size={24} className="shrink-0 text-pitch"/><div><p className="text-xs font-bold text-pitch">Nhà vô địch đã xác nhận</p><p className="break-words font-extrabold text-navypro">{d.championName}</p></div></div>}
   <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
    <Metric Icon={Shield} label="Đội đã duyệt" value={c.approved} detail={c.teams+" hồ sơ · "+c.pending+" chờ duyệt"} onClick={()=>go("roster")}/>
    <Metric Icon={Users} label="Cầu thủ đăng ký" value={c.players} detail="Tất cả hồ sơ trong giải" onClick={()=>go("roster")}/>
    <Metric Icon={CalendarDays} label="Trận đã lập" value={c.matches} detail={c.finished+" kết thúc · "+c.live+" đang đá"} onClick={()=>go("competition")}/>
    <Metric Icon={Target} label="Bàn thắng" value={c.goals} detail="Tỷ số trận kết thúc, không tính luân lưu" onClick={()=>go("competition")}/>
   </div>
   <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
    <div className="flex items-center justify-between gap-2"><div><h3 className="text-sm font-bold text-navypro">Tiến độ lịch đã lập</h3><p className="mt-1 text-xs text-slate-500">{c.finished}/{c.matches} trận đã kết thúc</p></div><strong className="text-xl tabular-nums text-pitch">{c.matches?progress+"%":"—"}</strong></div>
    <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Tỷ lệ trận kết thúc trong lịch đã lập" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="rounded-full bg-pitch" style={{width:progress+"%"}}/></div>
    <p className="mt-3 text-xs leading-5 text-slate-600">Sắp tới: {c.upcoming} · Quá giờ chưa đấu: {c.overdue} · Chưa rõ giờ: {c.undated}. Tỷ lệ này chỉ tính các trận đã lập, không dự đoán các vòng chưa sinh lịch.</p>
   </div>
  </section>
  <div className="grid items-start gap-4 xl:grid-cols-2">
   <section className="site-surface min-w-0 p-4 sm:p-5">
    <Heading Icon={ClipboardList} title="Việc cần xử lý" description={tasks.length+" nhóm công việc cần xem xét"}/>
    {tasks.length?<div className="mt-3 divide-y divide-slate-100">{tasks.map(t=><button type="button" key={t.id} onClick={()=>go(t.panel)} className="flex w-full min-w-0 items-start gap-3 rounded-lg px-1 py-3 text-left hover:bg-slate-50"><span className={"grid h-9 w-9 shrink-0 place-items-center rounded-lg "+(t.level==="attention"?"bg-amber-50 text-amber-800":"bg-emerald-50 text-pitch")}>{t.level==="attention"?<AlertTriangle size={17}/>:<Flag size={17}/>}</span><span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold text-navypro">{t.title}</span><span className="mt-1 block break-words text-xs leading-5 text-slate-500">{t.detail}</span></span>{t.count!==null&&<span className="mt-1 shrink-0 text-sm font-extrabold tabular-nums text-navypro">{t.count}</span>}<ArrowRight className="mt-1 shrink-0 text-pitch" size={16}/></button>)}</div>:<div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600"><CheckCircle2 className="mb-2 text-pitch" size={24}/>Chưa phát hiện công việc cần xử lý theo các tiêu chí tổng quan.</div>}
   </section>
   <section className="site-surface min-w-0 p-4 sm:p-5">
    <Heading Icon={Clock3} title="Đang đá & sắp tới" description="Tối đa 6 trận, ưu tiên trận đang diễn ra."/>
    {d.nextMatches.length?<div className="mt-3 divide-y divide-slate-100">{d.nextMatches.map(m=><button type="button" key={m.id} onClick={()=>go("competition")} className="block w-full min-w-0 rounded-lg px-1 py-3 text-left hover:bg-slate-50"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-semibold text-slate-500">{m.round||"Trận đấu"}</span><span className={m.status==="live"?"font-bold text-red-700":"text-slate-500"}>{m.status==="live"?"Đang thi đấu":timeLabel(m.kickoff)}</span></div><div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm font-bold text-navypro"><span className="break-words">{m.homeName}</span><span className="rounded-md bg-slate-100 px-2 py-1 tabular-nums">{m.status==="live"?(m.homeScore??"—")+" : "+(m.awayScore??"—"):"vs"}</span><span className="break-words text-right">{m.awayName}</span></div><p className="mt-1 truncate text-xs text-slate-500" title={m.venue||""}>{m.venue||"Chưa cập nhật sân"}</p></button>)}</div>:<p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Không có trận đang diễn ra hoặc sắp tới trong lịch.</p>}
    <button type="button" onClick={()=>go("competition")} className="site-button site-button-secondary mt-4 w-full">Quản lý lịch & kết quả <ArrowRight size={16}/></button>
   </section>
  </div>
  <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
   <section className="site-surface min-w-0 p-4 sm:p-5">
    <Heading Icon={History} title="Hoạt động gần đây" description="8 thao tác gần nhất trong nhật ký của giải."/>
    {d.activity.length?<div className="mt-4 divide-y divide-slate-100">{d.activity.map(a=><div key={a.id} className="flex items-start gap-3 py-3"><span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><History size={16}/></span><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-navypro">{activityLabel(a.action)}</p><p className="mt-1 break-words text-xs text-slate-500">{a.actor||(a.action==="roster.public_register"?"Khách đăng ký":"Hệ thống / tài khoản không còn")}</p><p className="mt-0.5 text-xs text-slate-500">{timeLabel(a.createdAt)}</p></div></div>)}</div>:<p className="mt-4 text-sm text-slate-500">Chưa có thao tác được ghi vào nhật ký.</p>}
   </section>
   <section className="site-surface min-w-0 p-4 sm:p-5">
    <Heading Icon={Newspaper} title="Nội dung & hồ sơ" description="Tình trạng dữ liệu hiện tại."/>
    <dl className="mt-3 divide-y divide-slate-100">{[["Tin đã công bố",c.publishedNews],["Tin chưa công bố",c.draftNews],["Mục điều lệ",c.regulations],["Bảng đấu",c.groups],["Đội rút lui",c.withdrawn],["Đội bị từ chối",c.rejected]].map(([label,n])=><div key={label} className="flex justify-between gap-3 py-3 text-sm"><dt className="text-slate-600">{label}</dt><dd className="font-extrabold tabular-nums text-navypro">{n}</dd></div>)}</dl>
    <button type="button" className="site-button site-button-secondary mt-3 w-full" onClick={()=>go("content")}>Quản lý nội dung <ArrowRight size={16}/></button>
   </section>
  </div>
 </div>;
}
