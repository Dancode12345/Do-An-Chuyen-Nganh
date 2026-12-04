import {useMemo,useState} from "react";
import {ArrowRight,Newspaper,RotateCcw,SlidersHorizontal} from "lucide-react";
import {useTournament} from "../context/TournamentContext";
import {PortalEmpty,SearchField} from "../components/PortalSection";
import {NewsCard,NewsHeading,NewsBriefPanel} from "../components/NewsEditorial";
import {filterArticles} from "../utils/professional";
import {editorialNewsLayout} from "../utils/news-editorial";

export default function News(){
 const {data}=useTournament();
 const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[order,setOrder]=useState("new"),[limit,setLimit]=useState(9);
 const categories=useMemo(()=>[...new Set(data.news.map(a=>a.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi")),[data.news]);
 const filtered=useMemo(()=>filterArticles(data.news,{query,category,order}),[data.news,query,category,order]);
 const active=!!query.trim()||!!category||order!=="new";
 const {lead,briefs,cards,shown,hasMore}=editorialNewsLayout(filtered,{spotlight:!active,limit});
 function reset(){setQuery("");setCategory("");setOrder("new");setLimit(9);}
 function chooseCategory(value){setCategory(value);setLimit(9);}
 return <main className="ed-news site-container py-5 sm:py-8">
  <section className="ed-masthead home-hero relative isolate overflow-hidden rounded-2xl text-white">
   <div className="home-field-lines" aria-hidden="true"/>
   <div className="ed-masthead-inner">
    <div className="min-w-0"><p className="ed-kicker">TRUNG TÂM TIN TỨC</p><h1>Tin tức &amp; hoạt động</h1><p className="ed-tournament">{data.tournament.name} · {data.tournament.season}</p></div>
    <div className="ed-masthead-icon" aria-hidden="true"><Newspaper size={38} strokeWidth={1.5}/></div>
   </div>
  </section>
  <section className="ed-filters site-surface mt-5" aria-label="Tìm kiếm tin tức">
   <div className="ed-tabs" role="group" aria-label="Chuyên mục tin tức">
    <button type="button" aria-pressed={!category} onClick={()=>chooseCategory("")}>Tất cả</button>
    {categories.map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>chooseCategory(c)}>{c}</button>)}
   </div>
   <div className="ed-search">
    <SearchField value={query} onChange={v=>{setQuery(v);setLimit(9);}} label="Tìm bài viết" placeholder="Tiêu đề, chuyên mục, nội dung..."/>
    <label className="block min-w-0 text-xs font-bold text-slate-600">Sắp xếp<select className="site-select mt-1.5 w-full" value={order} onChange={e=>{setOrder(e.target.value);setLimit(9);}}><option value="new">Mới nhất</option><option value="old">Cũ nhất</option></select></label>
   </div>
   <div className="ed-filter-foot"><p role="status"><SlidersHorizontal size={14} aria-hidden="true"/> Hiển thị {shown}/{filtered.length} bài viết{active?" · "+data.news.length+" bài đã công bố":""}</p>{active&&<button type="button" className="ed-reset" onClick={reset}><RotateCcw size={14} aria-hidden="true"/> Xóa bộ lọc</button>}</div>
  </section>
  {lead&&<section className="ed-section"><NewsHeading eyebrow="Tiêu điểm" title="Tin nổi bật"/>
   <div className="ed-spotlight" data-single={!briefs.length?"true":undefined}><NewsCard article={lead} featured/>{!!briefs.length&&<NewsBriefPanel title="Tin mới" articles={briefs}/>}</div>
  </section>}
  {!!cards.length&&<section className="ed-section"><NewsHeading eyebrow={lead?"Tạp chí giải đấu":"Tin tức"} title={lead?"Các bài viết khác":"Danh sách bài viết"}><span className="text-xs text-slate-500">{filtered.length} bài viết</span></NewsHeading><div className="ed-grid">{cards.map(a=><NewsCard key={a.id} article={a}/>)}</div></section>}
  {!filtered.length&&<section className="site-surface mt-5 p-4"><PortalEmpty Icon={Newspaper} title={data.news.length?"Không tìm thấy bài viết":"Chưa có tin tức"} action={active?<button type="button" className="site-button site-button-secondary" onClick={reset}>Xóa bộ lọc</button>:null}>{data.news.length?"Thử tìm từ khóa hoặc chuyên mục khác.":"Ban tổ chức chưa công bố bài viết cho giải đấu này."}</PortalEmpty></section>}
  {hasMore&&<div className="mt-6 text-center"><button type="button" className="site-button site-button-secondary ed-more" onClick={()=>setLimit(n=>n+9)}>Xem thêm bài viết <ArrowRight size={16} aria-hidden="true"/></button></div>}
 </main>;
}
