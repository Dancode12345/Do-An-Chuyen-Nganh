import {useRef,useState} from "react";
import {Camera,Upload,Trash2,UserRound} from "lucide-react";
import {compactPlayerImage} from "../utils/image-compress";
import {safeMediaUrl} from "../utils/professional";
const photoSrc=p=>p.avatarImage?"data:image/jpeg;base64,"+p.avatarImage:p.removeAvatar?"":safeMediaUrl(p.avatarUrl);
export function PlayerPhotoThumb({player,large=false}){
 const src=photoSrc(player),[failed,setFailed]=useState("");
 return <span className={(large?"h-28 w-20 sm:h-32 sm:w-24":"h-12 w-10")+" grid shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-400"}>{src&&src!==failed?<img src={src} alt={player.name?"Ảnh "+player.name:"Ảnh cầu thủ"} className="h-full w-full object-cover" loading={large?"eager":"lazy"} decoding="async" onError={()=>setFailed(src)}/>:<UserRound size={large?32:20}/>}</span>;
}
export default function PlayerPhotoInput({player,disabled,onChange,onBusy}){
 const ref=useRef(null),working=useRef(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function choose(e){
  const file=e.target.files?.[0];e.target.value="";
  if(!file||disabled||working.current)return;
  if(onBusy?.(true)===false)return;
  working.current=true;setBusy(true);setError("");
  try{const avatarImage=await compactPlayerImage(file);onChange({avatarImage,removeAvatar:false});}
  catch(err){setError(err.message||"Không thể xử lý ảnh.");}
  finally{working.current=false;setBusy(false);onBusy?.(false);}
 }
 const has=!!photoSrc(player);
 return <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 sm:gap-4">
  <PlayerPhotoThumb player={player} large/>
  <div className="min-w-0 flex-1 space-y-2">
   <p className="flex items-center gap-2 text-sm font-bold text-navypro"><Camera size={16}/> Ảnh cầu thủ <span className="text-xs font-normal text-slate-500">(không bắt buộc)</span></p>
   <div className="flex flex-wrap gap-2">
    <button type="button" className="site-button site-button-secondary" disabled={disabled||busy} onClick={()=>ref.current?.click()}><Upload size={15}/>{busy?"Đang xử lý...":has?"Thay ảnh":"Tải ảnh từ máy"}</button>
    {has&&<button type="button" className="site-button site-button-secondary" disabled={disabled||busy} onClick={()=>{setError("");onChange({avatarImage:"",removeAvatar:true});}}><Trash2 size={15}/> Gỡ ảnh</button>}
   </div>
   <input ref={ref} type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={disabled||busy} onChange={choose}/>
   <p className="text-xs leading-5 text-slate-500">JPG, PNG, WebP tối đa 8 MB. Tự nén ảnh; nên dùng chân dung 3:4.</p>
   {error&&<p role="alert" className="text-xs text-red-700">{error}</p>}
  </div>
 </div>;
}
export function PlayerPhotoRosterPreview({players}){
 if(!players.length)return null;
 const total=players.filter(p=>!!photoSrc(p)).length;
 return <div className="rounded-xl border border-slate-200 p-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-extrabold text-navypro">Xem trước danh sách cầu thủ</h3><span className="text-xs text-slate-500">{total}/{players.length} có ảnh</span></div>
  <div className="mt-2 grid gap-2">{players.map((p,i)=><div key={p.key??p.id??i} className="flex items-center gap-2 rounded-lg bg-slate-50 p-2"><PlayerPhotoThumb player={p}/><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-navypro">{p.name||"Cầu thủ "+(i+1)}</p><p className="text-xs text-slate-500">#{p.number||"–"} · {p.position||"Chưa xác định"}</p></div></div>)}</div>
 </div>;
}
