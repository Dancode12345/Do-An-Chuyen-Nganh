import {useEffect,useState} from "react";
import {Award,RefreshCw} from "lucide-react";
import {authRequest,useAuth} from "../context/AuthContext";
import {useTournament} from "../context/TournamentContext";

const initial={mvpPlayerId:"",goalkeeperPlayerId:"",confirmTopScorers:false};
export default function AwardsManager({tournament}){
 const {refreshSession}=useAuth(),{refresh}=useTournament();
 const [data,setData]=useState(null),[form,setForm]=useState(initial),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[version,setVersion]=useState(0);
 const id=tournament.id;
 useEffect(()=>{
  const c=new AbortController();setLoading(true);setError("");setData(null);
  authRequest("/api/manage?resource=awards&tournamentId="+encodeURIComponent(id),{signal:c.signal}).then(d=>{
   if(c.signal.aborted)return;
   if(d?.tournamentId!==id||!Array.isArray(d.players)||!Array.isArray(d.leaders))throw Error("Dữ liệu giải thưởng không hợp lệ.");
   setData(d);setForm({mvpPlayerId:d.awards.mvpPlayerId||"",goalkeeperPlayerId:d.awards.goalkeeperPlayerId||"",confirmTopScorers:!!d.awards.topScorerIds?.length});
  }).catch(e=>{if(!c.signal.aborted){setError(e.message);if(e.status===401)refreshSession();}}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
  return()=>c.abort();
 },[id,version,refreshSession]);
 async function save(e){
  e.preventDefault();if(busy||!data?.schemaReady||data.status!=="completed")return;
  if(!window.confirm("Xác nhận công bố các giải thưởng đã chọn?"))return;
  setBusy(true);setError("");setNotice("");
  try{await authRequest("/api/manage?resource=awards",{method:"POST",body:{tournamentId:id,...form}});setNotice("Đã lưu giải thưởng chính thức.");setVersion(v=>v+1);refresh();}
  catch(e){setError(e.message);if(e.status===401)refreshSession();if(e.status===403)setData(null);}
  finally{setBusy(false);}
 }
 const field=(key,value)=>setForm(f=>({...f,[key]:value}));
 const select=(key,label,players)=><label className="block text-sm font-bold">{label}<select className="site-select mt-2 w-full" value={form[key]} onChange={e=>field(key,e.target.value)} disabled={busy}><option value="">Chưa công bố</option>{players.map(p=><option key={p.id} value={p.id}>{p.name} · #{p.number} · {p.team}</option>)}</select></label>;
 return <section className="rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-lg font-extrabold"><Award size={21} className="text-pitch"/> Giải thưởng mùa giải</h3><button type="button" className="site-button site-button-secondary" disabled={busy||loading} onClick={()=>setVersion(v=>v+1)}><RefreshCw size={16}/> Tải lại</button></div>
  <p className="text-sm text-slate-600">Nhà vô địch và á quân lấy từ kết quả đã xác nhận. Danh hiệu cá nhân do BTC công bố; không tự suy diễn từ MVP từng trận.</p>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
  {notice&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-pitch">{notice}</p>}
  {loading?<p className="text-sm text-slate-500">Đang tải giải thưởng…</p>:data&&!data.schemaReady?<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Cần chạy npm run db:setup một lần để bật chức năng này.</p>:data&&data.status!=="completed"?<p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Chỉ xác nhận sau khi giải kết thúc.</p>:data&&<form className="space-y-4" onSubmit={save}>
   <div className="grid gap-4 lg:grid-cols-2">{select("mvpPlayerId","Cầu thủ xuất sắc toàn giải",data.players)}{select("goalkeeperPlayerId","Thủ môn xuất sắc",data.players.filter(p=>p.position==="Thủ môn"))}</div>
   <div className="rounded-lg border border-slate-200 p-3">
    <p className="font-bold text-sm">Vua phá lưới</p>
    {data.leaders.length?<><p className="mt-1 text-sm text-slate-600">{data.leaders.map(l=>{const p=data.players.find(p=>p.id===l.id);return p?.name+" ("+p?.team+" · "+l.goals+" bàn)";}).join("; ")}</p><label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={form.confirmTopScorers} onChange={e=>field("confirmTopScorers",e.target.checked)} disabled={busy}/> Xác nhận tất cả cầu thủ đồng dẫn đầu theo biên bản là vua phá lưới.</label></>:<p className="mt-2 text-sm text-slate-500">{data.review?"Biên bản còn thiếu hoặc chưa xác minh; không thể công bố tự động.":"Chưa có cầu thủ ghi bàn hợp lệ."}</p>}
   </div>
   <p className="text-xs text-slate-500">Bỏ chọn hoặc chọn “Chưa công bố” rồi lưu để thu hồi danh hiệu tương ứng. Thao tác được ghi nhật ký.</p>
   <button className="site-button site-button-primary" disabled={busy||form.confirmTopScorers&&!data.leaders.length}>{busy?"Đang lưu…":"Xác nhận & công bố"}</button>
  </form>}
 </section>;
}
