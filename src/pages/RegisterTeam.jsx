import { useState } from "react";
import { ArrowLeft,CheckCircle2,Users } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { authRequest } from "../context/AuthContext";
export default function RegisterTeam(){
 const {data}=useTournament(),t=data.tournament;
 const [name,setName]=useState(""),[shortName,setShortName]=useState(""),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState(null);
 async function submit(e){
  e.preventDefault();setBusy(true);setError("");
  try{setResult(await authRequest("/api/register",{method:"POST",body:{tournamentId:t.id,name,shortName,confirm}}));}
  catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <main className="site-container py-6 sm:py-10"><a href="#/teams" className="inline-flex items-center gap-2 text-sm font-bold text-pitch"><ArrowLeft size={16}/> Đội bóng</a><section className="site-surface mx-auto mt-4 max-w-xl p-5 sm:p-8"><Users size={30} className="text-pitch"/><h1 className="mt-3 text-2xl font-extrabold text-navypro">Đăng ký đội bóng</h1><p className="mt-2 text-sm text-slate-600">{t.name} · {t.season}</p>
 {result?<div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5"><CheckCircle2 size={28} className="text-pitch"/><h2 className="mt-2 font-extrabold text-pitch">Đã gửi yêu cầu</h2><p className="mt-2 text-sm">Đội đang chờ BTC duyệt. Hãy liên hệ BTC để xác minh và bổ sung hồ sơ cầu thủ.</p><p className="mt-2 break-all text-xs text-slate-600">Mã yêu cầu: {result.id}</p><a href="#/teams" className="site-button site-button-secondary mt-4">Về danh sách đội</a></div>:!t.registrationOnline?<p className="mt-6 rounded bg-amber-50 p-4 text-sm text-amber-900">Giải chưa mở hoặc đã đóng đăng ký trực tuyến.</p>:<form onSubmit={submit} className="mt-6 space-y-4"><p className="text-sm leading-6 text-slate-600">Chỉ đăng ký tên đội và tên viết tắt. BTC sẽ xác minh và duyệt trước khi công bố, không cần nhập thông tin cá nhân tại đây.</p><label className="block text-sm font-bold">Tên đội<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} className="site-select mt-1 w-full" placeholder="Tên đội bóng"/></label><label className="block text-sm font-bold">Tên viết tắt<input required maxLength={24} value={shortName} onChange={e=>setShortName(e.target.value)} className="site-select mt-1 w-full" placeholder="VD: CNTT1"/></label><label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" required checked={confirm} onChange={e=>setConfirm(e.target.checked)} className="mt-1.5"/> Tôi xác nhận có quyền đăng ký tên đội này và hiểu yêu cầu phải được BTC duyệt.</label>{error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button disabled={busy||!confirm} className="site-button site-button-primary w-full">{busy?"Đang gửi...":"Gửi đăng ký"}</button></form>}</section></main>;
}
