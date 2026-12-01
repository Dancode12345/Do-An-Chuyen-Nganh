import { useState } from "react";
import { ArrowLeft,ArrowRight,Link2,Newspaper } from "lucide-react";
import { NewsMetadata,NewsBriefPanel } from "../components/NewsEditorial";
import { useTournament } from "../context/TournamentContext";
import { ArticleImage,PortalEmpty } from "../components/PortalSection";
import { filterArticles,safeMediaUrl } from "../utils/professional";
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
 return <main className="ed-news site-container py-5 sm:py-8">
  <nav className="ed-breadcrumb" aria-label="Điều hướng bài viết"><a href="#/news"><ArrowLeft size={16} aria-hidden="true"/> Tất cả tin tức</a><span aria-hidden="true">/</span><span>{a.category||"Bài viết"}</span></nav>
  <div className="ed-reader-grid">
   <article className="ed-reader site-surface min-w-0">
    <header className="ed-reader-head">
     <NewsMetadata article={a}/><h1>{a.title}</h1>
     <div className="ed-byline"><div className="ed-source"><span className="ed-source-icon"><Newspaper size={19} aria-hidden="true"/></span><div className="min-w-0"><strong>{data.tournament.organizer||data.tournament.name}</strong><span>Thông tin giải đấu</span></div></div><button type="button" onClick={share} className="site-button site-button-secondary ed-share"><Link2 size={16} aria-hidden="true"/> Sao chép liên kết</button></div>
     {feedback&&<p role="status" className="mt-3 text-xs font-semibold text-pitch">{feedback}</p>}
    </header>
    <div className="ed-reader-media"><ArticleVideo key={a.id} article={a}/></div>
    <div className="ed-reader-copy"><FormattedContent text={a.content}/></div>
    <footer className="ed-reader-footer"><span className="text-xs font-semibold text-slate-500">{a.category||"Tin tức"}</span><a href="#/news" className="ed-return">Xem thêm tin tức <ArrowRight size={15} aria-hidden="true"/></a></footer>
   </article>
   <NewsBriefPanel title="Tin liên quan" articles={related}>{!related.length&&<p className="py-3 text-sm text-slate-500">Chưa có bài viết khác.</p>}<a className="ed-return mt-3 self-start" href="#/news">Xem tất cả <ArrowRight size={16} aria-hidden="true"/></a></NewsBriefPanel>
  </div>
 </main>;
}
