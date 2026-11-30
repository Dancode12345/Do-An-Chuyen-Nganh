import { useMemo,useState } from "react";
import { BookOpen,ChevronDown,Printer,CalendarDays,ShieldCheck } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { PortalHeader,PortalEmpty,SearchField } from "../components/PortalSection";
import { matchesText } from "../utils/professional";
import { homeFormatLabel } from "../utils/home";

export default function Regulations(){
 const {data}=useTournament(),t=data.tournament;
 const [query,setQuery]=useState(""),[open,setOpen]=useState(()=>new Set(data.regulations.slice(0,1).map(r=>r.id)));
 const rules=useMemo(()=>data.regulations.map((r,i)=>({...r,index:i+1})).filter(r=>matchesText(query,r.title,r.content)),[data.regulations,query]);
 function toggle(id){setOpen(previous=>{const next=new Set(previous);next.has(id)?next.delete(id):next.add(id);return next;});}
 return <main className="site-container regulation-page py-5 sm:py-8">
 <div className="regulation-screen">
 <PortalHeader eyebrow="Văn bản giải đấu" title="Điều lệ & thể lệ" description={t.name+" · "+t.season}>
 <button type="button" disabled={!data.regulations.length} onClick={()=>window.print()} className="site-button border-white/30 bg-white/10 text-white"><Printer size={17}/> In điều lệ</button>
 </PortalHeader>
 <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
 <div className="min-w-0">
 <section className="site-surface p-4 sm:p-5">
 <SearchField label="Tìm trong điều lệ" value={query} onChange={setQuery} placeholder="Ví dụ: cầu thủ, thi đấu, kỷ luật..."/>
 <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-xs text-slate-500">{rules.length}/{data.regulations.length} mục</p><div className="flex gap-2"><button type="button" className="home-filter" onClick={()=>setOpen(new Set(rules.map(r=>r.id)))}>Mở tất cả</button><button type="button" className="home-filter" onClick={()=>setOpen(new Set())}>Thu gọn</button></div></div>
 </section>
 <section className="site-surface mt-4 overflow-hidden">
 {rules.length?rules.map(r=><section className="border-b border-slate-100 last:border-0" key={r.id}>
 <h2><button type="button" aria-expanded={open.has(r.id)} aria-controls={"rule-"+r.index} onClick={()=>toggle(r.id)} className="flex w-full min-w-0 items-center gap-3 p-4 text-left sm:p-5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-sm font-extrabold text-pitch">{String(r.index).padStart(2,"0")}</span><span className="min-w-0 flex-1 break-words text-base font-extrabold text-navypro">{r.title}</span><ChevronDown size={19} aria-hidden="true" className={"shrink-0 text-slate-500 "+(open.has(r.id)?"rotate-180":"")}/></button></h2>
 <div id={"rule-"+r.index} hidden={!open.has(r.id)} className="whitespace-pre-wrap break-words px-5 pb-5 text-sm leading-7 text-slate-700 sm:px-7">{r.content}</div>
 </section>):<div className="p-4"><PortalEmpty Icon={BookOpen} title={data.regulations.length?"Không tìm thấy nội dung":"Chưa công bố điều lệ"}>{data.regulations.length?"Thử một từ khóa khác.":"Ban tổ chức sẽ bổ sung văn bản khi có thông tin chính thức."}</PortalEmpty></div>}
 </section>
 </div>
 <aside className="site-surface p-5">
 <ShieldCheck size={24} className="text-pitch"/><h2 className="mt-3 font-extrabold text-navypro">Thông tin áp dụng</h2><p className="mt-3 text-xs font-bold text-slate-500">Đơn vị tổ chức</p><p className="mt-1 break-words text-sm font-semibold">{t.organizer||"Chưa cập nhật"}</p><p className="mt-3 text-xs font-bold text-slate-500">Thể thức</p><p className="mt-1 text-sm font-semibold">{homeFormatLabel(t.format)}</p><p className="mt-3 text-xs font-bold text-slate-500">Mùa giải</p><p className="mt-1 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays size={15}/>{t.season}</p><p className="mt-4 border-t pt-3 text-xs leading-5 text-slate-500">Văn bản do ban tổ chức công bố. Việc thay đổi nội dung không tự thay đổi thuật toán xếp hạng hoặc lịch thi đấu.</p>
 </aside></div></div>
 <div className="regulation-print">
 <h1>ĐIỀU LỆ & THỂ LỆ GIẢI ĐẤU</h1><p>{t.name} — {t.season}</p><p>Đơn vị tổ chức: {t.organizer||"Chưa cập nhật"}</p>
 {data.regulations.map((r,i)=><section key={r.id}><h2>{i+1}. {r.title}</h2><p>{r.content}</p></section>)}
 </div></main>;
}
