import { useState } from "react";
import { ShieldCheck,Eye,EyeOff,ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
export default function Login(){
  const {user,status,error:sessionError,login,refreshSession}=useAuth();
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [show,setShow]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function submit(event){
    event.preventDefault();setPending(true);setError("");
    try{await login(username,password);setPassword("");window.location.hash="#/admin";}
    catch(err){setError(err.message);}finally{setPending(false);}
  }
  return <main className="mx-auto max-w-6xl px-4 py-12 lg:px-6">
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg md:grid-cols-2">
      <section className="home-hero flex min-h-[280px] flex-col justify-between gap-10 p-8 text-white md:p-10">
        <div className="flex items-center gap-3"><span className="site-brand-mark"><img src="/brand-logo-transparent.webp" alt="" width={44} height={44}/></span><span className="text-sm font-black tracking-wide">QUẢN LÝ GIẢI BÓNG ĐÁ</span></div>
        <div><ShieldCheck size={42} className="mb-4 text-limeflash"/><h1 className="text-3xl font-black leading-tight">Điều hành giải đấu.<br/>Quản lý tập trung.</h1><p className="mt-4 text-sm leading-6 text-slate-200">Khu vực dành cho Admin, ban tổ chức, trọng tài và HLV/trưởng đội. Khán giả có thể tiếp tục theo dõi thông tin công khai.</p></div>
        <a href="#/" className="text-sm font-bold text-limeflash">← Về trang chủ</a>
      </section>
      <section className="p-8 md:p-10">
        <p className="text-xs font-black uppercase tracking-widest text-pitch">Khu vực quản trị</p>
        <h2 className="mt-2 text-3xl font-black text-navypro">Đăng nhập</h2>
        <p className="mt-2 text-sm text-slate-500">Sử dụng tài khoản được cấp bởi Admin hoặc ban tổ chức.</p>
        {status==="loading"?<p className="mt-8 text-sm text-slate-600">Đang kiểm tra phiên đăng nhập...</p>:user?<a href="#/admin" className="mt-8 inline-flex items-center gap-2 rounded bg-navypro px-5 py-3 font-bold text-white">Vào khu vực làm việc <ArrowRight size={18}/></a>:<>
          {status==="error"&&<div className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-900">{sessionError} <button onClick={refreshSession} className="font-bold underline">Thử lại</button></div>}
          <form onSubmit={submit} className="mt-7 space-y-5">
            <label className="block text-sm font-bold text-navypro">Tên đăng nhập<input autoComplete="username" required maxLength={40} value={username} onChange={e=>setUsername(e.target.value)} className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-3 font-normal" placeholder="Nhập tên đăng nhập"/></label>
            <label className="block text-sm font-bold text-navypro">Mật khẩu<div className="mt-2 flex rounded-lg border border-slate-300"><input autoComplete="current-password" required maxLength={128} type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} className="min-w-0 flex-1 rounded-lg px-3 py-3 font-normal" placeholder="Nhập mật khẩu"/><button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?"Ẩn mật khẩu":"Hiện mật khẩu"} className="px-3 text-slate-500">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></label>
            {error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
            <button disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-navypro px-4 py-3 font-black text-white disabled:opacity-50">{pending?"Đang đăng nhập...":"Đăng nhập"}<ArrowRight size={18}/></button>
          </form>
        </>}
      </section>
    </div>
  </main>;
}
