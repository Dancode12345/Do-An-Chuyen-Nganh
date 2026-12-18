
import {Eye,EyeOff} from "lucide-react";
import {useState} from "react";
import {authRequest,useAuth} from "../context/AuthContext";
const input="site-select mt-2 w-full";
export default function PasswordChange({mandatory=false,workspace=false}){
 const [visible,setVisible]=useState({});
 const {refreshSession,logout}=useAuth();
 const [form,setForm]=useState({currentPassword:"",newPassword:"",confirm:""});
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function submit(e){
  e.preventDefault();setError("");
  if(form.newPassword!==form.confirm){setError("Mật khẩu xác nhận không khớp.");return;}
  setBusy(true);
  try{await authRequest("/api/auth?action=change_password",{method:"POST",body:{currentPassword:form.currentPassword,newPassword:form.newPassword}});setForm({currentPassword:"",newPassword:"",confirm:""});refreshSession();window.location.hash="#/login";}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <section className="site-surface mx-auto my-5 max-w-xl p-6"><h1 className="text-xl font-black text-navypro">{mandatory?"Đổi mật khẩu trước khi tiếp tục":"Đổi mật khẩu"}</h1><p className="mt-2 text-sm text-slate-600">Mật khẩu mới từ 12–128 ký tự, khác mật khẩu hiện tại. Sau khi lưu, đăng nhập lại bằng mật khẩu mới.</p><form className="mt-4 space-y-3" onSubmit={submit}>{[["currentPassword","Mật khẩu hiện tại"],["newPassword","Mật khẩu mới"],["confirm","Xác nhận mật khẩu mới"]].map(([k,label])=><label className="block text-sm font-bold" key={k}>{label}<span className="relative block"><input className={input+(workspace?" pr-12":"")} type={visible[k]?"text":"password"} required autoComplete={k==="currentPassword"?"current-password":"new-password"} minLength={k==="currentPassword"?1:12} maxLength={128} value={form[k]} onChange={e=>setForm(x=>({...x,[k]:e.target.value}))}/>{workspace&&<button type="button" className="absolute right-0 top-0 h-full px-3 text-slate-500" aria-label={(visible[k]?"Ẩn ":"Hiện ")+label} aria-pressed={!!visible[k]} onClick={()=>setVisible(old=>({...old,[k]:!old[k]}))}>{visible[k]?<EyeOff size={17}/>:<Eye size={17}/>}</button>}</span></label>)}{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{workspace&&<button type="button" disabled={busy} className="site-button site-button-secondary mr-2" onClick={()=>{setForm({currentPassword:"",newPassword:"",confirm:""});setError("");setVisible({})}}>Hủy</button>}<button disabled={busy} className="site-button site-button-primary">Lưu mật khẩu mới</button>{mandatory&&<button type="button" disabled={busy} className="site-button site-button-secondary ml-2" onClick={async()=>{try{await logout();window.location.hash="#/login";}catch(e){setError(e.message);}}}>Đăng xuất</button>}</form></section>;
}
