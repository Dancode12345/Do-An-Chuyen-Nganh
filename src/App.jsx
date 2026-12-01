import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import TournamentBar from "./components/TournamentBar";
import PageState from "./components/PageState";
import Login from "./pages/Login";
import {useAuth} from "./context/AuthContext";
import { useTournament } from "./context/TournamentContext";
import Home from "./pages/Home";
import { lazy,Suspense,useEffect,useRef,useState } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { activeSection, routeTitle, isMatchCenterRoute, canonicalRoute } from "./utils/navigation";

const AdminDashboard=lazy(()=>import("./pages/AdminDashboard.jsx"));
const StaffWorkspace=lazy(()=>import("./pages/StaffWorkspace.jsx"));
const PasswordChange=lazy(()=>import("./components/PasswordChange.jsx"));
const MatchCenter=lazy(()=>import("./pages/MatchCenter.jsx"));
const MatchDetail=lazy(()=>import("./pages/MatchDetail.jsx"));
const News=lazy(()=>import("./pages/News.jsx"));
const NewsDetail=lazy(()=>import("./pages/NewsDetail.jsx"));
const Regulations=lazy(()=>import("./pages/Regulations.jsx"));
const Stats=lazy(()=>import("./pages/Stats.jsx"));
const TeamDetail=lazy(()=>import("./pages/TeamDetail.jsx"));
const PlayerDetail=lazy(()=>import("./pages/PlayerDetail.jsx"));
const Teams=lazy(()=>import("./pages/Teams.jsx"));
const RegisterTeam=lazy(()=>import("./pages/RegisterTeam.jsx"));

const getRoute=()=>canonicalRoute(window.location.hash.slice(1)||"/");

export default function App(){
 const [route,setRoute]=useState(getRoute);
 const {user}=useAuth();
 const content=useRef(null);
 const {status,data,error,refresh}=useTournament();
 const privatePage=route==="/login"||route==="/admin";
 useEffect(()=>{
   const update=()=>{
     const raw=window.location.hash.slice(1)||"/",next=canonicalRoute(raw);
     if(raw!==next){const url=new URL(window.location.href);url.hash=next;window.history.replaceState(window.history.state,"",url);}
     setRoute(next);
   };
   update();
   window.addEventListener("hashchange",update);
   return()=>window.removeEventListener("hashchange",update);
 },[]);
 useEffect(()=>{
   window.scrollTo(0,0);
   document.title=route==="/"? "Hệ thống quản lý giải bóng đá truyền thống TN–HS–SV":routeTitle(route)+" | Hệ thống quản lý giải bóng đá truyền thống TN–HS–SV";
 },[route]);
 let page;
 if(route==="/")page=<Home/>;
 else if(route==="/teams")page=<Teams/>;
 else if(route==="/register-team")page=<RegisterTeam/>;
 else if(/^\/teams\/[^/]+$/.test(route))page=<TeamDetail teamId={route.split("/")[2]}/>;
 else if(/^\/players\/[^/]+$/.test(route))page=<PlayerDetail encodedId={route.split("/")[2]}/>;
 else if(isMatchCenterRoute(route))page=<MatchCenter route={route}/>;
 else if(/^\/match\/[^/]+$/.test(route))page=<MatchDetail matchId={route.split("/")[2]}/>;
 else if(route==="/news")page=<News/>;
 else if(/^\/news\/[^/]+$/.test(route))page=<NewsDetail newsId={route.split("/")[2]}/>;
 else if(route==="/regulations")page=<Regulations/>;
 else if(route==="/stats")page=<Stats/>;
 else if(route==="/login")page=<Login/>;
 else if(route==="/admin")page=user?.mustChangePassword?<PasswordChange mandatory/>:["referee","coach"].includes(user?.role)?<StaffWorkspace key={user.id}/>:<AdminDashboard key={user?.id||"guest"}/>;
 return <div className="min-h-screen flex flex-col bg-chalk">
   <button type="button" className="site-skip" onClick={()=>{content.current?.focus({preventScroll:true});content.current?.scrollIntoView({block:"start"});}}>Chuyển đến nội dung chính</button>
   <Navbar route={route}/>
   {!privatePage&&<TournamentBar/>}
   <div ref={content} tabIndex={-1} id="app-content" className="min-w-0 flex-grow scroll-mt-24 focus:outline-none">
     <ErrorBoundary key={privatePage?route:route+":"+(data?.tournament?.id||"")} scope="page"><Suspense fallback={<section className="site-container py-8" role="status"><p className="text-sm text-slate-600">Đang tải giao diện...</p><div className="site-skeleton mt-4 h-40 rounded-xl"/></section>}>{privatePage?page:!activeSection(route)?<PageState status="not_found"/>:status==="ready"&&data?<div key={data.tournament.id}>{page}</div>:<PageState status={status} error={error} onRetry={refresh}/>}</Suspense></ErrorBoundary>
   </div>
   <Footer/>
 </div>;
}
