import { useState } from "react";
import { ArrowLeft,ArrowRight,CalendarDays,Link2,Newspaper } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { ArticleImage,PortalEmpty } from "../components/PortalSection";
import { filterArticles,safeMediaUrl } from "../utils/professional";
import { homeDateLabel } from "../utils/home";
function FormattedContent({text}){
 return <div className="article-copy">{String(text||"").split(/\r?\n/).map((p,index)=>p.trim()?<p key={index}>{p.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part,i)=>part.startsWith("**")&&part.endsWith("**")?<strong key={i}>{part.slice(2,-2)}</strong>:part.startsWith("*")&&part.endsWith("*")&&part.length>1?<em key={i}>{part.slice(1,-1)}</em>:part)}</p>:<div className="h-2" key={index}/>)}</div>;
}
function ArticleVideo({article}){
 const video=safeMediaUrl(article.videoUrl),[failed,setFailed]=useState(false);
 return video&&!failed?<video className="w-full max-h-[520px] rounded-xl bg-black" controls playsInline preload="metadata" src={video} poster={safeMediaUrl(article.imageUrl)||undefined} onError={()=>setFailed(true)}/>:<>{failed&&<p className="mb-3 rounded bg-amber-50 p-3 text-sm text-amber-900">Video chưa phát được.</p>}<ArticleImage detail src={article.imageUrl} alt={article.title}/></>;
}
export default function NewsDetail({newsId}){
 const {data}=useTournament();
 const [feedback,setFeedback]=useState("");
 const a=data.news.find(n=>n.id===newsId);
 if(!a)return <main className="site-container py-10"><PortalEmpty title="Không tìm thấy bài viết" action={<a className="site-button site-button-primary" href="#/news">Về trang tin tức</a>}>Bài viết có thể đã bị ẩn hoặc không thuộc giải đấu đang xem.</PortalEmpty></main>;
 const related=filterArticles(data.news.filter(n=>n.id!==a.id)).sort((x,y)=>Number(y.category===a.category)-Number(x.category===a.category)).slice(0,3);
 async function share(){
 try{await navigator.clipboard.writeText(window.location.href);setFeedback("Đã sao chép liên kết.");}
 catch{setFeedback("Hãy sao chép địa chỉ trang trên thanh địa chỉ trình duyệt.");}
 }
 return <main className="site-container py-5 sm:py-8">
 <a className="inline-flex items-center gap-2 text-sm font-bold text-pitch" href="#/news"><ArrowLeft size={16}/> Tất cả tin tức</a>
 <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
 <article className="site-surface min-w-0 p-5 sm:p-8">
 <p className="site-eyebrow text-pitch">{a.category||"Tin tức"}</p>
 <h1 className="mt-3 break-words text-2xl font-extrabold leading-tight tracking-tight text-navypro sm:text-3xl">{a.title}</h1>
 <div className="my-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
 <div className="min-w-0 text-xs leading-5 text-slate-500"><p className="flex items-center gap-1.5"><CalendarDays size={14}/>{homeDateLabel(a.createdAt)||"Chưa rõ ngày"}</p><p>{data.tournament.organizer||data.tournament.name}</p></div>
 <button type="button" onClick={share} className="site-button site-button-secondary"><Link2 size={16}/> Sao chép liên kết</button>
 </div>
 {feedback&&<p role="status" className="mb-4 text-xs font-semibold text-pitch">{feedback}</p>}
 <ArticleVideo key={a.id} article={a}/>
 <div className="mt-6"><FormattedContent text={a.content}/></div>
 </article>
 <aside className="site-surface min-w-0 p-4 sm:p-5">
 <p className="site-eyebrow">Đọc thêm</p><h2 className="mt-1 flex items-center gap-2 text-lg font-extrabold text-navypro"><Newspaper size={18} className="text-pitch"/> Tin liên quan</h2>
 <div className="mt-3 divide-y divide-slate-100">{related.map(n=><a key={n.id} href={"#/news/"+encodeURIComponent(n.id)} className="block py-3"><p className="text-xs font-bold text-pitch">{n.category}</p><h3 className="mt-1 break-words text-sm font-bold leading-5 text-navypro hover:text-pitch">{n.title}</h3><p className="mt-1 text-xs text-slate-500">{homeDateLabel(n.createdAt)}</p></a>)}</div>
 {!related.length&&<p className="mt-3 text-sm text-slate-500">Chưa có bài viết khác.</p>}
 <a className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-pitch" href="#/news">Xem tất cả <ArrowRight size={16}/></a>
 </aside></div>
 </main>;
}
