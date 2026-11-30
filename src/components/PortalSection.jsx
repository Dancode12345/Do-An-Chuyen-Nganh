import { useState } from "react";
import { Newspaper, Search, X } from "lucide-react";
import { safeMediaUrl } from "../utils/professional";

export function PortalHeader({eyebrow,title,description,children}){
 return <section className="home-hero relative isolate overflow-hidden rounded-2xl p-5 text-white sm:p-7">
   <div className="home-field-lines" aria-hidden="true"/>
   <div className="relative flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-widest text-limeflash">{eyebrow}</p><h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>{description&&<p className="mt-2 break-words text-sm leading-6 text-slate-200">{description}</p>}</div>
    {children&&<div className="flex flex-wrap gap-2">{children}</div>}
   </div>
 </section>;
}
export function SearchField({value,onChange,placeholder="Tìm kiếm...",label="Tìm kiếm"}){
 return <label className="block min-w-0 text-xs font-bold text-slate-600">{label}
 <span className="portal-search mt-1.5">
  <Search size={17} aria-hidden="true" className="portal-search-icon"/>
  <input type="search" className="portal-search-input" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>
  {value&&<button type="button" className="portal-search-clear" onClick={()=>onChange("")} aria-label="Xóa nội dung tìm kiếm"><X size={16}/></button>}
 </span></label>;
}
export function PortalEmpty({Icon=Newspaper,title,children,action}){
 return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-9 text-center">
 <Icon size={29} strokeWidth={1.6} className="mx-auto text-slate-400" aria-hidden="true"/>
 <h2 className="mt-3 font-extrabold text-navypro">{title}</h2>
 {children&&<p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{children}</p>}
 {action&&<div className="mt-4">{action}</div>}
 </div>;
}
export function ArticleImage({src,alt="",detail=false}){
 const url=safeMediaUrl(src);
 const [failed,setFailed]=useState("");
 if(detail&&(!url||url===failed))return null;
 return <div className={detail?"overflow-hidden rounded-xl border border-slate-200 bg-slate-50":"home-news-image relative flex aspect-[16/9] items-center justify-center overflow-hidden"}>
 {url&&failed!==url?<img src={url} alt={alt} decoding="async" loading={detail?"eager":"lazy"} onError={()=>setFailed(url)} className={detail?"mx-auto max-h-[520px] w-full object-contain":"absolute inset-0 h-full w-full object-cover"}/>:<Newspaper size={42} strokeWidth={1.4} className="text-white/60" aria-hidden="true"/>}
 </div>;
}
