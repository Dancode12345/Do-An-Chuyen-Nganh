import {useState,useRef} from "react";
import {Upload} from "lucide-react";
import {authRequest} from "../context/AuthContext";
async function compact(file){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("Chọn JPG, PNG hoặc WebP tối đa 8 MB.");
 const im=await createImageBitmap(file);
 try{
 const scale=Math.min(1,960/Math.max(im.width,im.height)),c=document.createElement("canvas");
 c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
 const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
 for(const q of [.85,.65,.45,.25]){const data=c.toDataURL("image/jpeg",q).split(",")[1];if(data&&data.length<=245760)return data;}
 throw Error("Không thể nén ảnh dưới 180 KB.");
 }finally{im.close();}
}
export default function ImageUpload({tournamentId,onUploaded,disabled,value}){
 const input=useRef(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function upload(e){
 const file=e.target.files?.[0];e.target.value="";if(!file)return;
 setBusy(true);setMessage("");
 try{const image=await compact(file);const d=await authRequest("/api/media",{method:"POST",body:{tournamentId,image}});onUploaded(d.url);setMessage("Đã tải ảnh. Hãy lưu biểu mẫu.");}catch(e){setMessage(e.message);}finally{setBusy(false);}
 }
 return <div className="rounded-lg border bg-white p-3"><div className="flex flex-wrap items-center gap-2">{value?.startsWith("/api/media?id=")&&<img src={value} alt="Ảnh đã tải" className="h-14 w-14 object-contain"/>}<button type="button" disabled={busy||disabled} onClick={()=>input.current.click()} className="site-button site-button-secondary"><Upload size={16}/>{busy?"Đang tải...":"Tải ảnh từ máy"}</button><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} disabled={busy||disabled}/></div><p className="mt-2 text-xs text-slate-500">JPG, PNG, WebP tối đa 8 MB, nén JPEG 960 px / 180 KB.</p>{message&&<p role="status" className="mt-2 text-xs font-bold">{message}</p>}</div>;
}
