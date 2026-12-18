import { useCallback,useEffect,useState } from "react";
import { useAuth,authRequest } from "../context/AuthContext";
import { useTournament } from "../context/TournamentContext";
import ImageUpload from "./ImageUpload";
import AwardsManager from "./AwardsManager";
const input="mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal";
const btn="rounded border border-slate-300 px-3 py-2 text-sm font-bold text-navypro disabled:opacity-50";
const primary="rounded bg-navypro px-4 py-2 text-sm font-black text-white disabled:opacity-50";
export default function ContentManager({tournaments,selectedId}){
 const t=tournaments.find(t=>t.id===selectedId);
 return <section id="content-manager" className="mt-6 scroll-mt-28 rounded-xl border border-slate-200 bg-white p-5 md:p-6">

   {t?<Workspace key={t.id} tournament={t}/>:<p className="mt-4 rounded bg-slate-50 p-4 text-sm text-slate-500">Chọn giải để quản lý nội dung.</p>}
 </section>;
}
function Workspace({tournament}){
 const {refreshSession}=useAuth(),{refresh}=useTournament();
 const id=tournament.id;
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [tab,setTab]=useState("news"),[editor,setEditor]=useState(null),[form,setForm]=useState({});
 const load=useCallback(async(signal)=>{
   setLoading(true);
   try{const d=await authRequest("/api/manage?resource=content&tournamentId="+encodeURIComponent(id),{signal});if(!signal?.aborted){setData(d);setError("");}return true;}
   catch(e){if(!signal?.aborted){setData(null);setError(e.message);if(e.status===401)refreshSession();}return false;}
   finally{if(!signal?.aborted)setLoading(false);}
 },[id,refreshSession]);
 useEffect(()=>{const c=new AbortController();load(c.signal);return()=>c.abort();},[load,tournament.status]);
 const locked=busy||loading,ruleEditable=!!data&&["draft","registration"].includes(data.tournament.status)&&["draft","registration"].includes(tournament.status),canEdit=tab==="news"||ruleEditable;
 function edit(item){
   setEditor({kind:tab,id:item?.id||null});
   setForm(tab==="news"?{title:item?.title||"",category:item?.category||"BTC",content:item?.content||"",imageUrl:item?.imageUrl||"",videoUrl:item?.videoUrl||""}:{title:item?.title||"",content:item?.content||"",sortOrder:item?.sortOrder??0});
 }
 function field(key,value){setForm(f=>({...f,[key]:value}));}
 async function save(action,body){
   setBusy(true);setError("");setNotice("");
   try{await authRequest("/api/manage?resource=content",{method:"POST",body:{...body,tournamentId:id,action}});const ok=await load();refresh();setNotice(ok?"Đã lưu nội dung.":"Đã lưu, nhưng chưa tải lại được danh sách.");return true;}
   catch(e){setError(e.message);if(e.status===401)refreshSession();if(e.status===403)setData(null);return false;}finally{setBusy(false);}
 }
 const [query,setQuery]=useState(""),[publication,setPublication]=useState("");
 const items=(tab==="news"?data?.news||[]:data?.regulations||[]).filter(item=>
   (!publication||String(item.isPublished)===publication)&&
   [item.title,item.category].join(" ").toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")));
 return <div className="mt-5 space-y-4">
   <div className="op-tabs">{[["news","Tin tức"],["rule","Điều lệ"],...(tournament.status==="completed"?[["awards","Giải thưởng"]]:[])].map(([k,l])=><button type="button" disabled={locked} key={k} onClick={()=>{setTab(k);setQuery("");setPublication("");setEditor(null);}} aria-pressed={tab===k}>{l}</button>)}<button type="button" disabled={locked} className={btn+" ml-auto"} onClick={()=>load()}>Tải lại</button></div>
   {error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
   {notice&&<p role="status" className="rounded bg-green-50 p-3 text-sm font-bold text-green-800">{notice}</p>}
   {loading&&<p className="text-sm text-slate-500">Đang tải...</p>}
   {tab==="awards"?<AwardsManager key={id} tournament={tournament}/>:data&&<>
     <div className="flex flex-wrap justify-between gap-2"><h3 className="font-black text-navypro">{tab==="news"?"Danh sách bài viết":"Điều lệ và thể lệ"}</h3>{canEdit&&<button disabled={locked} type="button" className={primary} onClick={()=>edit(null)}>{tab==="news"?"Tạo bài viết":"Thêm điều lệ"}</button>}</div>
     {tab==="rule"&&<p className="rounded bg-slate-50 p-3 text-sm text-slate-600">{ruleEditable?"Điều lệ là văn bản công bố, không thay đổi thuật toán tính điểm.":"Điều lệ đã khóa sau khi giải bắt đầu."}</p>}
     {editor&&canEdit&&<form className="space-y-3 rounded-lg border bg-slate-50 p-4" onSubmit={async e=>{e.preventDefault();if(await save(editor.kind+(editor.id?"_edit":"_create"),{...form,id:editor.id}))setEditor(null);}}>
       <h4 className="font-black">{editor.id?"Chỉnh sửa":"Tạo mới"}</h4>
       <label className="block text-sm font-bold">Tiêu đề<input required maxLength={160} className={input} value={form.title} onChange={e=>field("title",e.target.value)}/></label>
       {tab==="news"?<div className="grid gap-3 md:grid-cols-2">
         <label className="text-sm font-bold md:col-span-2">Chuyên mục<input required maxLength={60} className={input} value={form.category} onChange={e=>field("category",e.target.value)}/></label>
         <label className="text-sm font-bold">Link ảnh<input maxLength={1000} className={input} value={form.imageUrl} onChange={e=>field("imageUrl",e.target.value)} placeholder="HTTPS hoặc /gallery/..." /></label>
         <ImageUpload key={editor.id||"new"} tournamentId={id} disabled={locked} value={form.imageUrl} onUploaded={v=>field("imageUrl",v)}/>
         <label className="text-sm font-bold">Link video MP4<input maxLength={1000} className={input} value={form.videoUrl} onChange={e=>field("videoUrl",e.target.value)} placeholder="HTTPS hoặc /gallery/..." /></label>
       </div>:<label className="block max-w-xs text-sm font-bold">Thứ tự<input required type="number" min="0" max="999" step="1" className={input} value={form.sortOrder} onChange={e=>field("sortOrder",e.target.value)}/></label>}
       <label className="block text-sm font-bold">Nội dung<textarea required rows={7} maxLength={3000} className={input} value={form.content} onChange={e=>field("content",e.target.value)}/><span className="text-xs font-normal text-slate-500">{form.content.length}/3000 ký tự</span></label>
       {tab==="news"&&<p className="text-xs text-slate-500">Bài mới lưu nháp. Sửa bài đã công bố sẽ cập nhật nội dung công khai.</p>}
       <div className="flex justify-end gap-2"><button disabled={locked} type="button" className={btn} onClick={()=>setEditor(null)}>Hủy</button><button disabled={locked} className={primary}>Lưu nội dung</button></div>
     </form>}
     <div className="op-filters"><input type="search" aria-label="Tìm nội dung" placeholder="Tìm tiêu đề, chuyên mục…" value={query} onChange={e=>setQuery(e.target.value)}/>
     {tab==="news"&&<select aria-label="Trạng thái bài viết" value={publication} onChange={e=>setPublication(e.target.value)}><option value="">Tất cả trạng thái</option><option value="true">Đã công bố</option><option value="false">Nháp / đang ẩn</option></select>}</div>
     <div className="divide-y rounded border">
       {!items.length&&<p className="p-4 text-sm text-slate-500">Chưa có nội dung.</p>}
       {items.map(item=><article className="p-4" key={item.id}><div className="flex flex-wrap items-center justify-between gap-2">{tab==="news"&&item.imageUrl&&<img alt="" loading="lazy" className="h-12 w-20 rounded-lg object-cover" src={item.imageUrl}/>}<div className="min-w-0 flex-1"><h4 className="font-black text-navypro">{tab==="rule"?item.sortOrder+". ":""}{item.title}</h4>{tab==="news"&&<p className="text-xs text-slate-500">{item.category} · {item.createdAt} · <span className="op-badge" data-muted={!item.isPublished}>{item.isPublished?"Đã công bố":"Nháp / đang ẩn"}</span></p>}</div>{canEdit&&<div className="flex flex-wrap gap-2"><button disabled={locked} type="button" className={btn} onClick={()=>edit(item)}>Sửa</button>{tab==="news"&&<button disabled={locked} type="button" className={btn} onClick={()=>save(item.isPublished?"news_unpublish":"news_publish",{id:item.id})}>{item.isPublished?"Ẩn bài":"Công bố"}</button>}{(tab==="rule"||!item.isPublished)&&<button disabled={locked} type="button" className={btn} onClick={()=>{if(window.confirm("Xóa nội dung này?"))save(tab+"_remove",{id:item.id});}}>Xóa</button>}</div>}</div><details className="mt-2 text-xs text-pitch"><summary>Xem nội dung</summary><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{item.content}</p></details></article>)}
     </div>
   </>}
 </div>;
}
