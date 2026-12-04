import {useRef,useState} from "react";
import {ArrowLeft,CheckCircle2,Users,Shield,Upload,Trash2,Plus,Phone,ClipboardList} from "lucide-react";
import {useTournament} from "../context/TournamentContext";
import {authRequest} from "../context/AuthContext";
import {compactImage} from "../utils/image-compress";
import PlayerPhotoInput,{PlayerPhotoRosterPreview} from "../components/PlayerPhotoInput";
import {competitionProfileText,readCompetitionProfile,rosterLimitFor} from "../utils/competition-profile";

const initial={name:"",shortName:"",color:"#17A964",affiliation:"",representative:"",phone:"",email:""};
const positions=["Thủ môn","Hậu vệ","Tiền vệ","Tiền đạo"];
const input="site-select mt-1.5 w-full";
function Field({label,required=false,...props}){
 return <label className="block min-w-0 text-sm font-bold text-navypro">{label}{required&&<span className="text-red-700"> *</span>}<input className={input} required={required} {...props}/></label>;
}
function Section({number,title,description,children}){
 return <section className="site-surface p-4 sm:p-6"><div className="mb-4 flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 font-extrabold text-pitch">{number}</span><div><h2 className="font-extrabold text-navypro sm:text-lg">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></div>{children}</section>;
}
export default function RegisterTeam(){
 const {data}=useTournament(),t=data.tournament;
 const profile=readCompetitionProfile(t.competitionProfile),maxPlayers=rosterLimitFor(profile);
 const [form,setForm]=useState(initial),[logo,setLogo]=useState(""),[imageBusy,setImageBusy]=useState(false),[imageError,setImageError]=useState("");
 const [players,setPlayers]=useState([]),[playerConsent,setPlayerConsent]=useState(false),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState(null);
 const fileInput=useRef(null),counter=useRef(0),sending=useRef(false),processing=useRef(false);
 const field=key=>({value:form[key],onChange:e=>setForm(old=>({...old,[key]:e.target.value}))});
 function addPlayer(){setPlayers(rows=>rows.length>=maxPlayers?rows:[...rows,{key:++counter.current,name:"",number:"",position:"",avatarImage:""}]);setPlayerConsent(false);}
 function editPlayer(key,prop,value){setPlayers(rows=>rows.map(p=>p.key===key?{...p,[prop]:value}:p));setPlayerConsent(false);}
 function photoBusy(value){if(value&&(processing.current||sending.current))return false;processing.current=value;setImageBusy(value);return true;}
 function editPhoto(key,patch){setPlayers(rows=>rows.map(p=>p.key===key?{...p,...patch}:p));setPlayerConsent(false);}
 async function chooseLogo(e){
  const file=e.target.files?.[0];e.target.value="";if(!file||processing.current||sending.current)return;
  processing.current=true;setImageBusy(true);setImageError("");
  try{setLogo(await compactImage(file));}catch(err){setImageError(err.message||"Không thể xử lý ảnh.");}
  finally{processing.current=false;setImageBusy(false);}
 }
 async function submit(e){
  e.preventDefault();if(sending.current||processing.current||!confirm||!t.registrationOnline)return;
  if(players.length>maxPlayers){setError("Giải chỉ nhận tối đa "+maxPlayers+" cầu thủ mỗi đội.");return;}
  const numbers=players.map(p=>Number(p.number));
  if(new Set(numbers).size!==numbers.length){setError("Số áo cầu thủ không được trùng nhau.");return;}
  if(players.length&&!playerConsent){setError("Vui lòng xác nhận quyền cung cấp hồ sơ cầu thủ.");return;}
  sending.current=true;setBusy(true);setError("");
  try{
   const response=await authRequest("/api/register",{method:"POST",body:{tournamentId:t.id,...form,logoImage:logo,players:players.map(({name,number,position,avatarImage})=>({name,number,position,avatarImage:avatarImage||""})),playerConsent,confirm}});
   setResult(response);setForm(initial);setLogo("");setPlayers([]);setConfirm(false);setPlayerConsent(false);
  }catch(err){setError(err.message);}finally{sending.current=false;setBusy(false);}
 }
 return <main className="site-container py-6 sm:py-9">
 <a href="#/teams" className="inline-flex items-center gap-2 text-sm font-bold text-pitch"><ArrowLeft size={16}/> Đội bóng</a>
 <header className="home-hero mt-4 rounded-2xl p-5 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-widest text-limeflash">Hồ sơ tham dự giải</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Đăng ký đội bóng</h1><p className="mt-2 break-words text-sm text-slate-200">{t.name} · {t.season}</p>{profile&&<p className="mt-2 break-words text-sm font-bold text-limeflash">{competitionProfileText(profile)} · {profile.playersPerSide} cầu thủ trên sân / đội</p>}<p className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold">{t.registrationOnline?"Đang nhận đăng ký":"Đã đóng đăng ký"}</p></header>
 {result?<section className="site-surface mx-auto mt-5 max-w-2xl p-6" role="status"><CheckCircle2 size={36} className="text-pitch"/><h2 className="mt-3 text-xl font-extrabold">Đã gửi hồ sơ đăng ký</h2><p className="mt-2 text-sm leading-6 text-slate-600">Đội đang chờ BTC xác minh và phê duyệt. Hãy lưu mã yêu cầu để liên hệ BTC. Không cần gửi lại hồ sơ.</p><p className="mt-4 break-all rounded-lg bg-slate-50 p-3 text-sm">Mã yêu cầu: <b>{result.id}</b></p><a href="#/teams" className="site-button site-button-primary mt-4">Về danh sách đội</a></section>:!t.registrationOnline?<p className="site-surface mt-5 p-5 text-sm text-amber-900">Giải chưa mở hoặc đã đóng đăng ký trực tuyến.</p>:
 <form className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]" onSubmit={submit}>
 <fieldset disabled={busy} className="min-w-0 space-y-4">
 <Section number="01" title="Thông tin đội bóng" description="Các thông tin nhận diện sẽ được công bố khi BTC duyệt.">
  <div className="grid gap-4 sm:grid-cols-2"><Field label="Tên đội bóng" required maxLength={120} placeholder="Ví dụ: FC Thanh Niên" {...field("name")}/><Field label="Tên viết tắt" required maxLength={24} placeholder="FC TN" {...field("shortName")}/><Field label="Đơn vị / lớp / câu lạc bộ (không bắt buộc)" maxLength={120} placeholder="Tên lớp, khoa hoặc đơn vị" {...field("affiliation")}/><label className="text-sm font-bold text-navypro">Màu nhận diện<span className="mt-1.5 flex items-center gap-3 rounded-lg border border-slate-300 bg-white p-2"><input type="color" aria-label="Màu nhận diện" className="h-8 w-12 cursor-pointer" {...field("color")}/><span className="font-mono text-xs text-slate-600">{form.color}</span></span></label></div>
  <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><h3 className="text-sm font-extrabold text-navypro">Logo đội bóng (không bắt buộc)</h3><div className="mt-3 flex flex-wrap items-center gap-4"><span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white text-slate-400">{logo?<img src={"data:image/jpeg;base64,"+logo} alt="Xem trước logo đội" className="h-full w-full object-contain p-1"/>:<Shield size={38}/>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2"><button type="button" className="site-button site-button-secondary" disabled={imageBusy||busy} onClick={()=>fileInput.current?.click()}><Upload size={17}/>{imageBusy?"Đang xử lý...":logo?"Đổi logo":"Tải logo từ máy"}</button>{logo&&<button type="button" className="site-button site-button-secondary" disabled={imageBusy||busy} onClick={()=>{setLogo("");setImageError("");}}><Trash2 size={16}/> Xóa</button>}</div><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={imageBusy||busy} onChange={chooseLogo}/><p className="mt-2 text-xs leading-5 text-slate-500">JPG, PNG, WebP tối đa 8 MB. Logo được nén và lưu khi gửi đăng ký; ảnh trong suốt sẽ có nền trắng.</p></div></div>{imageError&&<p role="alert" className="mt-3 text-sm text-red-700">{imageError}</p>}</div>
 </Section>
 <Section number="02" title="Thông tin người đại diện" description="Chỉ Admin và BTC có quyền quản lý giải được xem. Không hiển thị liên hệ trên trang công khai.">
 <div className="grid gap-4 sm:grid-cols-2"><Field label="Họ tên người đại diện" required maxLength={100} autoComplete="name" {...field("representative")}/><Field label="Số điện thoại" required type="tel" maxLength={32} autoComplete="tel" placeholder="09xxxxxxxx" {...field("phone")}/><div className="sm:col-span-2"><Field label="Email (không bắt buộc)" type="email" maxLength={254} autoComplete="email" {...field("email")}/></div></div>
 </Section>
 <Section number="03" title="Danh sách cầu thủ" description={"Không bắt buộc khi gửi hồ sơ; có thể để BTC bổ sung trước khi giải bắt đầu. Tối đa "+maxPlayers+" cầu thủ, số áo từ 1 đến 99."+(profile?" Cần ít nhất "+profile.playersPerSide+" cầu thủ trước khai mạc.":"")}>
 <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-600">{players.length}/{maxPlayers} cầu thủ</span><button type="button" disabled={imageBusy||players.length>=maxPlayers} className="site-button site-button-secondary" onClick={addPlayer}><Plus size={16}/> Thêm cầu thủ</button></div>
 {!players.length&&<p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Chưa có cầu thủ đăng ký.</p>}
 <div className="mt-3 space-y-3">{players.map((p,i)=><div key={p.key} className="rounded-lg border border-slate-200 p-3"><div className="mb-2 flex items-center justify-between"><b className="text-xs text-pitch">Cầu thủ {i+1}</b><button type="button" className="rounded p-2 text-red-700 hover:bg-red-50" aria-label={"Xóa cầu thủ "+(i+1)} disabled={imageBusy} onClick={()=>{setPlayers(rows=>rows.filter(x=>x.key!==p.key));setPlayerConsent(false);}}><Trash2 size={16}/></button></div><div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_85px_minmax(0,1fr)]"><Field label="Họ và tên" required maxLength={100} value={p.name} onChange={e=>editPlayer(p.key,"name",e.target.value)}/><Field label="Số áo" required type="number" min={1} max={99} step={1} value={p.number} onChange={e=>editPlayer(p.key,"number",e.target.value)}/><label className="text-sm font-bold">Vị trí<select className={input} value={p.position} onChange={e=>editPlayer(p.key,"position",e.target.value)}><option value="">Chưa xác định</option>{positions.map(position=><option key={position}>{position}</option>)}</select></label></div><div className="mt-3"><PlayerPhotoInput player={p} disabled={busy||imageBusy} onBusy={photoBusy} onChange={patch=>editPhoto(p.key,patch)}/></div></div>)}</div>
 {players.length>0&&<label className="mt-4 flex items-start gap-2 text-sm leading-6"><input type="checkbox" required checked={playerConsent} onChange={e=>setPlayerConsent(e.target.checked)} className="mt-1.5"/>Tôi có quyền cung cấp thông tin cầu thủ và đã thông báo rằng tên, số áo, vị trí và ảnh chân dung (nếu có) có thể được công bố sau khi đội được duyệt.</label>}
 </Section>
 <section className="site-surface p-4 sm:p-6"><h2 className="font-extrabold text-navypro">Xác nhận và gửi hồ sơ</h2><label className="mt-3 flex items-start gap-2 text-sm leading-6"><input type="checkbox" required checked={confirm} onChange={e=>setConfirm(e.target.checked)} className="mt-1.5"/>Tôi có quyền đăng ký đội, đồng ý để BTC sử dụng thông tin liên hệ cho việc tổ chức giải và hiểu rằng hồ sơ cần được phê duyệt.</label>{error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button disabled={busy||imageBusy||!confirm||(players.length>0&&!playerConsent)} className="site-button site-button-primary mt-4 w-full">{busy?"Đang gửi hồ sơ...":"Gửi hồ sơ đăng ký"}</button></section>
 </fieldset>
 <aside className="site-surface min-w-0 p-5 lg:sticky lg:top-24"><h2 className="flex items-center gap-2 font-extrabold"><ClipboardList size={19} className="text-pitch"/> Xem trước hồ sơ</h2><div className="mt-4 overflow-hidden rounded-xl border bg-slate-50 text-center"><div className="h-1.5" style={{background:form.color}}/><div className="p-4"><div className="mx-auto grid h-20 w-20 place-items-center rounded-xl border bg-white text-slate-400">{logo?<img src={"data:image/jpeg;base64,"+logo} alt="" className="h-full w-full object-contain p-1"/>:<Shield size={32}/>}</div><p className="mt-3 break-words font-extrabold text-navypro">{form.name||"Tên đội bóng"}</p><p className="mt-1 break-words text-xs text-slate-500">{form.shortName||"Tên viết tắt"}</p><p className="mt-3 text-sm font-bold text-pitch">{players.length} cầu thủ</p></div></div><div className="mt-4"><PlayerPhotoRosterPreview players={players}/></div><h3 className="mt-5 text-sm font-extrabold">Quy trình xét duyệt</h3><ol className="mt-3 space-y-3 text-sm text-slate-600">{["Gửi hồ sơ đội bóng","BTC xác minh và phê duyệt","Bổ sung hồ sơ hoặc phân bảng","Công bố đội tham dự"].map((label,i)=><li key={label} className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-pitch">{i+1}</span>{label}</li>)}</ol><p className="mt-4 border-t pt-3 text-xs leading-5 text-slate-500">Không cần tài khoản quản trị. Việc gửi hồ sơ không đồng nghĩa với được chấp nhận tham dự. {profile?.ageCategory!=="open"&&profile?"BTC kiểm tra điều kiện tuổi theo điều lệ trước khi xác nhận.":""}</p></aside>
 </form>}
 </main>;
}
