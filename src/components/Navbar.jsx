import { BarChart3, BookOpen, CalendarDays, ChevronRight, House, LogIn, Menu, Newspaper, ShieldCheck, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { activeSection } from "../utils/navigation";
import {roleLabel} from "../utils/roles";

const navItems=[
  {label:"Trang chủ",path:"/",Icon:House},
  {label:"Đội bóng",path:"/teams",Icon:Users},
  {label:"Giải đấu",path:"/match-center",Icon:CalendarDays},
  {label:"Tin tức",path:"/news",Icon:Newspaper},
  {label:"Điều lệ",path:"/regulations",Icon:BookOpen},
  {label:"Thống kê",path:"/stats",Icon:BarChart3}
];

export default function Navbar({route}){
  const [open,setOpen]=useState(false);
  const toggleRef=useRef(null);
  const {user}=useAuth();
  const current=activeSection(route);
  const accountPath=user?"/admin":"/login";
  const AccountIcon=user?ShieldCheck:LogIn;
  useEffect(()=>setOpen(false),[route]);
  useEffect(()=>{
    if(!open)return;
    const onKey=e=>{if(e.key==="Escape"){setOpen(false);toggleRef.current?.focus();}};
    const media=window.matchMedia("(min-width:1280px)");
    const onResize=e=>{if(e.matches)setOpen(false);};
    window.addEventListener("keydown",onKey);
    media.addEventListener("change",onResize);
    return()=>{window.removeEventListener("keydown",onKey);media.removeEventListener("change",onResize);};
  },[open]);
  function accountLink(mobile=false){
    return <a href={"#"+accountPath} aria-current={current===accountPath?"page":undefined} onClick={()=>setOpen(false)} className={"site-button site-button-primary "+(mobile?"w-full justify-center":"shrink-0")}>
      <AccountIcon size={17} aria-hidden="true"/>{user?["coach","referee"].includes(user.role)?roleLabel(user.role):"Quản trị":"Đăng nhập"}
    </a>;
  }
  return <header className="site-header">
    <nav aria-label="Điều hướng chính" className="site-container flex min-h-[76px] items-center justify-between gap-3 py-3">
      <a href="#/" onClick={()=>setOpen(false)} className="flex min-w-0 items-center gap-3" aria-label="Hệ Thống Quản Lý Giải Bóng Đá - Trang chủ">
        <span className="site-brand-mark" aria-hidden="true"><img src="/brand-logo-transparent.webp" alt="" width={44} height={44}/></span>
        <span className="min-w-0">
          <span className="block text-sm font-extrabold leading-tight tracking-tight text-navypro sm:text-base">HỆ THỐNG QUẢN LÝ<br className="sm:hidden"/> GIẢI BÓNG ĐÁ</span>
          <span className="mt-1 block text-xs font-medium text-slate-500">Cổng thông tin &amp; điều hành</span>
        </span>
      </a>
      <div className="hidden shrink-0 items-center gap-2 xl:flex">
        {navItems.map(({path,label,Icon})=><a key={path} href={"#"+path} aria-current={current===path?"page":undefined} className={"site-nav-link "+(current===path?"site-nav-active":"")}><Icon size={16} aria-hidden="true"/>{label}</a>)}
      </div>
      <div className="hidden xl:block">{accountLink()}</div>
      <button type="button" ref={toggleRef} onClick={()=>setOpen(v=>!v)} aria-label={open?"Đóng menu":"Mở menu"} aria-expanded={open} aria-controls="mobile-navigation" className="site-button site-button-secondary h-11 w-11 shrink-0 justify-center p-0 xl:hidden">{open?<X size={21}/>:<Menu size={21}/>}</button>
    </nav>
    <div id="mobile-navigation" hidden={!open} className="border-t border-slate-200 bg-white xl:hidden">
      <div className="site-container grid gap-1 py-3">
        {navItems.map(({path,label,Icon})=><a key={path} href={"#"+path} aria-current={current===path?"page":undefined} onClick={()=>setOpen(false)} className={"site-nav-link site-mobile-link "+(current===path?"site-nav-active":"")}><Icon size={18} aria-hidden="true"/><span className="flex-1">{label}</span><ChevronRight size={16} aria-hidden="true"/></a>)}
        <div className="mt-2 border-t border-slate-100 pt-3">{accountLink(true)}</div>
      </div>
    </div>
  </header>;
}
