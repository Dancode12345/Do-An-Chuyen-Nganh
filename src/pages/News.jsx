import { useMemo,useState } from "react";
import { ArrowRight, CalendarDays, Newspaper } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { ArticleImage,PortalHeader,PortalEmpty,SearchField } from "../components/PortalSection";
import { filterArticles } from "../utils/professional";
import { homeDateLabel } from "../utils/home";

function NewsCard({article,featured=false}){
 return <article className="site-surface home-news min-w-0 overflow-hidden">
 <a href={"#/news/"+encodeURIComponent(article.id)} className={"h-full "+(featured?"grid sm:grid-cols-2":"flex flex-col")}>
 <ArticleImage src={article.imageUrl}/>
 <div className="flex min-w-0 flex-col p-4 sm:p-5">
  <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-md bg-emerald-50 px-2 py-1 font-bold text-pitch">{article.category||"Tin tức"}</span><span className="inline-flex items-center gap-1 text-slate-500"><CalendarDays size={13}/>{homeDateLabel(article.createdAt)||"Chưa rõ ngày"}</span></div>
  <h2 className={"mt-3 break-words font-extrabold leading-snug text-navypro "+(featured?"text-xl sm:text-2xl":"text-base sm:text-lg")}>{article.title}</h2>
  <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-600">{article.content}</p>
  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-pitch">Đọc bài viết <ArrowRight size={16}/></span>
 </div></a></article>;
}
export default function News(){
 const {data}=useTournament();
 const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[order,setOrder]=useState("new"),[limit,setLimit]=useState(9);
 const categories=useMemo(()=>[...new Set(data.news.map(a=>a.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi")),[data.news]);
 const filtered=useMemo(()=>filterArticles(data.news,{query,category,order}),[data.news,query,category,order]);
 const active=!!query.trim()||!!category||order!=="new";
 const featured=!active&&filtered.length>0;
 const cards=filtered.slice(featured?1:0,limit);
 function reset(){setQuery("");setCategory("");setOrder("new");setLimit(9);}
 return <main className="site-container py-5 sm:py-8">
 <PortalHeader eyebrow="Thông tin chính thức" title="Tin tức & hoạt động" description={data.tournament.name+" · "+data.tournament.season}/>
 <section className="site-surface mt-5 p-4 sm:p-5">
 <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
 <SearchField value={query} onChange={v=>{setQuery(v);setLimit(9);}} label="Tìm bài viết" placeholder="Tiêu đề, chuyên mục, nội dung..."/>
 <label className="text-xs font-bold text-slate-600">Chuyên mục<select className="site-select mt-1.5 w-full" value={category} onChange={e=>{setCategory(e.target.value);setLimit(9);}}><option value="">Tất cả chuyên mục</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label className="text-xs font-bold text-slate-600">Sắp xếp<select className="site-select mt-1.5 w-full" value={order} onChange={e=>{setOrder(e.target.value);setLimit(9);}}><option value="new">Mới nhất</option><option value="old">Cũ nhất</option></select></label>
 </div>
 <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-xs text-slate-500">{filtered.length}/{data.news.length} bài viết</p>{active&&<button type="button" className="text-xs font-bold text-pitch underline" onClick={reset}>Xóa bộ lọc</button>}</div>
 </section>
 {featured&&<section className="mt-6"><h2 className="mb-3 text-lg font-extrabold text-navypro">Bài viết mới nhất</h2><NewsCard article={filtered[0]} featured/></section>}
 {cards.length>0&&<section className="mt-6"><h2 className="mb-3 text-lg font-extrabold text-navypro">{featured?"Các bài viết khác":"Kết quả tìm kiếm"}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(a=><NewsCard key={a.id} article={a}/>)}</div></section>}
 {!filtered.length&&<section className="site-surface mt-5 p-4"><PortalEmpty Icon={Newspaper} title={data.news.length?"Không tìm thấy bài viết":"Chưa có tin tức"} action={active?<button className="site-button site-button-secondary" onClick={reset}>Xóa bộ lọc</button>:null}>{data.news.length?"Thử tìm từ khóa hoặc chuyên mục khác.":"Ban tổ chức chưa công bố bài viết cho giải đấu này."}</PortalEmpty></section>}
 {filtered.length>limit&&<div className="mt-6 text-center"><button type="button" className="site-button site-button-secondary" onClick={()=>setLimit(n=>n+9)}>Xem thêm bài viết <ArrowRight size={16}/></button></div>}
 </main>;
}
