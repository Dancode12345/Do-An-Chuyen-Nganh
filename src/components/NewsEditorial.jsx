import {ArrowRight,CalendarDays,Play,Newspaper} from "lucide-react";
import {ArticleImage} from "./PortalSection";
import {homeDateLabel} from "../utils/home";
import {safeMediaUrl} from "../utils/professional";
import "../news-editorial.css";

export function NewsMetadata({article}){
 return <div className="ed-meta"><span className="ed-category">{article.category||"Tin tức"}</span><span className="ed-date"><CalendarDays size={13} aria-hidden="true"/>{homeDateLabel(article.createdAt)||"Chưa rõ ngày"}</span></div>;
}
function NewsMedia({article}){
 return <div className="ed-media"><ArticleImage src={article.imageUrl}/>{safeMediaUrl(article.videoUrl)&&<span className="ed-video"><Play size={12} fill="currentColor" aria-hidden="true"/> Video</span>}</div>;
}
export function NewsCard({article,featured=false}){
 return <article className={"ed-card"+(featured?" ed-featured":"")}>
  <a href={"#/news/"+encodeURIComponent(article.id)} className="ed-card-link">
   <NewsMedia article={article}/>
   <div className="ed-copy">
    <NewsMetadata article={article}/>
    <h3 className="ed-title">{article.title}</h3>
    <p className="ed-excerpt">{article.content}</p>
    <span className="ed-read">Đọc bài viết <span className="ed-arrow"><ArrowRight size={17} aria-hidden="true"/></span></span>
   </div>
  </a>
 </article>;
}
export function NewsBrief({article}){
 return <a className="ed-brief" href={"#/news/"+encodeURIComponent(article.id)}>
   <NewsMedia article={article}/>
   <div className="ed-brief-copy"><NewsMetadata article={article}/><h3>{article.title}</h3><span className="ed-brief-read">Đọc tin <ArrowRight size={13} aria-hidden="true"/></span></div>
 </a>;
}
export function NewsBriefPanel({title,articles,children}){
 return <aside className="ed-brief-panel"><div className="ed-brief-heading"><Newspaper size={19} aria-hidden="true"/><h2>{title}</h2></div><div className="ed-brief-list">{articles.map(a=><NewsBrief key={a.id} article={a}/>)}</div>{children}</aside>;
}
export function NewsHeading({title,eyebrow,children}){
 return <div className="ed-heading"><div><p>{eyebrow}</p><h2>{title}</h2></div>{children}</div>;
}
