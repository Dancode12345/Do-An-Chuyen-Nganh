import {useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,ArrowRight,ArrowUp,BookOpen,CalendarDays,ChevronDown,ClipboardList,FileText,Info,ListTree,LockKeyhole,MapPin,Printer,ShieldCheck} from "lucide-react";
import {useTournament} from "../context/TournamentContext";
import {PortalEmpty,SearchField} from "../components/PortalSection";
import {matchesText} from "../utils/professional";
import {homeDateLabel,homeFormatLabel} from "../utils/home";
import {competitionProfileText} from "../utils/competition-profile";
import {regulationSections,splitRuleContent,ruleDocumentState} from "../utils/regulation-document";
import "../regulation-document.css";

function RuleBody({content}){
 return <div className="rd-copy">{splitRuleContent(content).map((block,i)=><p key={i}>{block}</p>)}</div>;
}
function DocumentFacts({t,number}){
 const start=homeDateLabel(t.startsOn),end=homeDateLabel(t.endsOn);
 const period=start&&end?start+" – "+end:start||end||"Chưa cập nhật";
 const classification=competitionProfileText(t.competitionProfile);
 return <dl className="rd-facts">
  <div><dt>Đơn vị tổ chức</dt><dd>{t.organizer||"Chưa cập nhật"}</dd></div>
  <div><dt>Mùa giải</dt><dd>{t.season||"Chưa cập nhật"}</dd></div>
  <div><dt>Thể thức thi đấu</dt><dd>{homeFormatLabel(t.format)}</dd></div>
  <div><dt>Địa điểm</dt><dd>{t.venue||"Chưa cập nhật"}</dd></div>
  <div><dt>Thời gian giải đấu</dt><dd>{period}</dd></div>
  <div><dt>Phạm vi văn bản</dt><dd>{number} mục{classification?" · "+classification:""}</dd></div>
 </dl>;
}

export default function Regulations(){
 const {data}=useTournament(),t=data.tournament;
 const [query,setQuery]=useState(""),[collapsed,setCollapsed]=useState(()=>new Set()),[active,setActive]=useState(null),[jump,setJump]=useState(null);
 const sections=useMemo(()=>regulationSections(data.regulations),[data.regulations]);
 const rules=useMemo(()=>sections.filter(r=>matchesText(query,r.title,r.content)),[sections,query]);
 const state=ruleDocumentState(t,sections.length);
 const elements=useRef(new Map());
 const activeRule=rules.find(r=>r.id===active)||rules[0];
 const activeIndex=rules.findIndex(r=>r.id===activeRule?.id);
 function toggle(id){setCollapsed(old=>{const next=new Set(old);next.has(id)?next.delete(id):next.add(id);return next;});}
 function go(id){
  setCollapsed(old=>{const next=new Set(old);next.delete(id);return next;});
  setActive(id);setJump({id});
 }
 function search(value){setQuery(value);setCollapsed(new Set());setActive(null);}
 // Hash routing is retained: navigating the contents never changes the URL hash.
 useEffect(()=>{
  if(!jump)return;const el=elements.current.get(jump.id);if(!el)return;
  const frame=requestAnimationFrame(()=>{
   const header=document.querySelector(".site-header");
   const offset=Math.max(0,header?.getBoundingClientRect().bottom||0)+16;
   const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   window.scrollTo({top:Math.max(0,window.scrollY+el.getBoundingClientRect().top-offset),behavior:reduced?"auto":"smooth"});
   el.querySelector("button")?.focus({preventScroll:true});
  });
  return()=>cancelAnimationFrame(frame);
 },[jump]);
 useEffect(()=>{
  if(!rules.length)return;
  let frame=0;
  function update(){
   frame=0;
   const boundary=Math.max(0,document.querySelector(".site-header")?.getBoundingClientRect().bottom||0)+32;
   let nearest=rules[0].id;
   for(const r of rules){const el=elements.current.get(r.id);if(el&&el.getBoundingClientRect().top<=boundary)nearest=r.id;else break;}
   setActive(old=>old===nearest?old:nearest);
  }
  function onScroll(){if(!frame)frame=requestAnimationFrame(update);}
  window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);onScroll();
  return()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);if(frame)cancelAnimationFrame(frame);};
 },[rules]);
 return <main className="site-container regulation-page rd-page py-5 sm:py-8">
  <div className="regulation-screen">
   <section className="rd-hero home-hero relative isolate overflow-hidden rounded-2xl text-white">
    <div className="home-field-lines" aria-hidden="true"/>
    <div className="rd-hero-inner">
     <div className="rd-hero-icon" aria-hidden="true"><BookOpen size={34} strokeWidth={1.6}/></div>
     <div className="rd-hero-title"><p>VĂN BẢN GIẢI ĐẤU</p><h1>Điều lệ &amp; thể lệ</h1><span>{t.name} · {t.season}</span></div>
     <div className="rd-hero-actions">
      <button type="button" disabled={!sections.length} onClick={()=>window.print()} className="rd-print-button"><Printer size={18} aria-hidden="true"/> In / lưu PDF</button>
      <span>{sections.length} mục trong văn bản</span>
     </div>
    </div>
   </section>
   <div className="rd-status-strip site-surface mt-4">
    <div className="rd-status-main"><span className="rd-status-icon"><FileText size={21} aria-hidden="true"/></span><div><strong>{state.label}</strong><p>{state.note}</p></div></div>
    {sections.length>0&&<span className="rd-status-tag">{state.locked?<LockKeyhole size={14}/>:<Info size={14}/>} {state.locked?"Đã khóa chỉnh sửa":"Có thể cập nhật"}</span>}
   </div>
   <div className="rd-layout mt-5">
    <aside className="rd-sidebar" aria-label="Điều hướng văn bản">
     <div className="site-surface rd-contents">
      <div className="rd-contents-head"><span className="rd-sidebar-icon"><ListTree size={20} aria-hidden="true"/></span><div><h2>Mục lục</h2><p>{sections.length} mục điều lệ</p></div></div>
      <div className="rd-search"><SearchField label="Tìm trong văn bản" value={query} onChange={search} placeholder="VD: xếp hạng, kỷ luật..."/><p className="rd-search-count" role="status">{rules.length}/{sections.length} mục phù hợp</p></div>
      <nav className="rd-toc" aria-label="Mục lục điều lệ">
       {rules.map(r=><button key={r.id} type="button" aria-current={activeRule?.id===r.id?"location":undefined} onClick={()=>go(r.id)}><span className="rd-toc-index">{String(r.index).padStart(2,"0")}</span><span className="rd-toc-title">{r.title}</span><ArrowRight size={14} aria-hidden="true" className="rd-toc-arrow"/></button>)}
       {!rules.length&&<p className="rd-toc-empty">Không có mục phù hợp.</p>}
      </nav>
      <div className="rd-sidebar-foot"><button type="button" disabled={!rules.length} onClick={()=>go(rules[0].id)}><ArrowUp size={15}/> Đến đầu nội dung</button></div>
     </div>
     <div className="rd-sidebar-note"><ShieldCheck size={19} aria-hidden="true"/><div><strong>Thông tin áp dụng</strong><p>Điều lệ là nội dung BTC quản lý. Việc sửa văn bản không tự thay đổi thuật toán tính điểm hoặc lập lịch.</p></div></div>
    </aside>
    <div className="rd-main min-w-0">
     <section className="site-surface rd-paper">
      <header className="rd-paper-head">
       <div className="rd-paper-kicker"><span/><span>HỒ SƠ GIẢI ĐẤU</span><span/></div>
       <h2>ĐIỀU LỆ &amp; THỂ LỆ THI ĐẤU</h2>
       <p className="rd-paper-name">{t.name}</p>
       <div className="rd-paper-season"><CalendarDays size={14} aria-hidden="true"/>{t.season||"Chưa cập nhật mùa giải"}</div>
       <DocumentFacts t={t} number={sections.length}/>
      </header>
      <div className="rd-reading-toolbar">
       <div className="rd-reading-label"><ClipboardList size={18} aria-hidden="true"/><div><strong>Nội dung điều lệ</strong><p>{query.trim()?"Kết quả tìm kiếm":"Toàn văn giải đấu"} · {rules.length} mục</p></div></div>
       <div className="rd-reading-actions"><button type="button" className="home-filter" disabled={!rules.length} onClick={()=>setCollapsed(new Set())}>Mở tất cả</button><button type="button" className="home-filter" disabled={!rules.length} onClick={()=>setCollapsed(new Set(sections.map(r=>r.id)))}>Thu gọn</button></div>
      </div>
      {rules.length?<div className="rd-articles">{rules.map(r=>{
       const open=!collapsed.has(r.id);
       return <section id={r.anchor} key={r.id} ref={node=>{if(node)elements.current.set(r.id,node);else elements.current.delete(r.id);}} className="rd-article" data-active={activeRule?.id===r.id?"true":undefined}>
        <h3><button type="button" className="rd-article-toggle" aria-expanded={open} aria-controls={r.anchor+"-body"} onClick={()=>toggle(r.id)}><span className="rd-article-number">{String(r.index).padStart(2,"0")}</span><span className="rd-article-title">{r.prefix&&r.heading!==r.title?<><small>{r.prefix}</small><strong>{r.heading}</strong></>:<strong>{r.title}</strong>}</span><ChevronDown size={20} aria-hidden="true" className={open?"rd-chevron rd-chevron-open":"rd-chevron"}/></button></h3>
        <div id={r.anchor+"-body"} className="rd-article-body" hidden={!open}><RuleBody content={r.content}/></div>
       </section>;
      })}</div>:<div className="rd-empty"><PortalEmpty Icon={BookOpen} title={sections.length?"Không tìm thấy nội dung":"Chưa công bố điều lệ"} action={sections.length?<button className="site-button site-button-secondary" type="button" onClick={()=>search("")}>Xóa từ khóa</button>:null}>{sections.length?"Thử từ khóa khác hoặc xóa bộ lọc để đọc toàn văn.":"Ban tổ chức sẽ bổ sung nội dung văn bản."}</PortalEmpty></div>}
      {!!rules.length&&<footer className="rd-paper-footer"><p><Info size={15} aria-hidden="true"/> {query.trim()?"Bản in luôn bao gồm toàn bộ văn bản, không phụ thuộc bộ lọc.":"Nội dung hiển thị nguyên văn theo dữ liệu của giải."}</p><div className="rd-page-nav"><button className="home-filter" type="button" disabled={activeIndex<=0} onClick={()=>go(rules[activeIndex-1].id)}><ArrowLeft size={15}/> Mục trước</button><button className="home-filter" type="button" disabled={activeIndex<0||activeIndex>=rules.length-1} onClick={()=>go(rules[activeIndex+1].id)}>Mục sau <ArrowRight size={15}/></button></div></footer>}
     </section>
     <div className="rd-bottom-note"><MapPin size={16} aria-hidden="true"/> <span>{t.venue||"Địa điểm chưa cập nhật"} · {t.season||"Mùa giải chưa cập nhật"}</span><a href="#/match-center">Xem lịch thi đấu <ArrowRight size={15}/></a></div>
    </div>
   </div>
  </div>
  <div className="regulation-print rd-print">
   <header className="rd-print-header">
    <p className="rd-print-organizer">{t.organizer||"Đơn vị tổ chức: chưa cập nhật"}</p>
    <h1>ĐIỀU LỆ &amp; THỂ LỆ THI ĐẤU</h1>
    <p className="rd-print-name">{t.name}</p>
    <p>{t.season}</p>
    {state.demo&&<p className="rd-print-demo">TÀI LIỆU MINH HỌA — KHÔNG THAY THẾ ĐIỀU LỆ CHÍNH THỨC</p>}
    <DocumentFacts t={t} number={sections.length}/>
   </header>
   <nav className="rd-print-toc" aria-label="Mục lục bản in"><h2>MỤC LỤC</h2><ol>{sections.map(r=><li key={r.id}>{r.title}</li>)}</ol></nav>
   {sections.map(r=><section className="rd-print-article" key={r.id}><h2>{r.title}</h2><RuleBody content={r.content}/></section>)}
   <p className="rd-print-end">— Hết văn bản —</p>
  </div>
 </main>;
}
