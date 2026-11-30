import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import TournamentBar from "./components/TournamentBar";
import PageState from "./components/PageState";
const Login=lazy(()=>import("./pages/Login"));
const AdminDashboard=lazy(()=>import("./pages/AdminDashboard"));
import { useTournament } from "./context/TournamentContext";
const Home=lazy(()=>import("./pages/Home"));
const MatchCenter=lazy(()=>import("./pages/MatchCenter"));
const MatchDetail=lazy(()=>import("./pages/MatchDetail"));
const News=lazy(()=>import("./pages/News"));
const NewsDetail=lazy(()=>import("./pages/NewsDetail"));
const Regulations=lazy(()=>import("./pages/Regulations"));
const Stats=lazy(()=>import("./pages/Stats"));
const TeamDetail=lazy(()=>import("./pages/TeamDetail"));
const Teams=lazy(()=>import("./pages/Teams"));
const RegisterTeam=lazy(()=>import("./pages/RegisterTeam"));
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { activeSection, routeTitle, isMatchCenterRoute } from "./utils/navigation";

const getRoute=()=>window.location.hash.slice(1)||"/";

export default function App(){
 const [route,setRoute]=useState(getRoute);
 const content=useRef(null);
 const {status,data,error,refresh}=useTournament();
 const privatePage=route==="/login"||route==="/admin";
 useEffect(()=>{
   const update=()=>setRoute(getRoute());
   window.addEventListener("hashchange",update);
   return()=>window.removeEventListener("hashchange",update);
 },[]);
 useEffect(()=>{
   window.scrollTo(0,0);
   document.title=routeTitle(route)+" | Hệ thống quản lý giải bóng đá";
 },[route]);
 let page;
 if(route==="/")page=<Home/>;
 else if(route==="/teams")page=<Teams/>;
 else if(route==="/register-team")page=<RegisterTeam/>;
 else if(/^\/teams\/[^/]+$/.test(route))page=<TeamDetail teamId={route.split("/")[2]}/>;
 else if(isMatchCenterRoute(route))page=<MatchCenter route={route}/>;
 else if(/^\/match\/[^/]+$/.test(route))page=<MatchDetail matchId={route.split("/")[2]}/>;
 else if(route==="/news")page=<News/>;
 else if(/^\/news\/[^/]+$/.test(route))page=<NewsDetail newsId={route.split("/")[2]}/>;
 else if(route==="/regulations")page=<Regulations/>;
 else if(route==="/stats")page=<Stats/>;
 else if(route==="/login")page=<Login/>;
 else if(route==="/admin")page=<AdminDashboard/>;
 return <div className="min-h-screen flex flex-col bg-chalk">
   <button type="button" className="site-skip" onClick={()=>{content.current?.focus({preventScroll:true});content.current?.scrollIntoView({block:"start"});}}>Chuyển đến nội dung chính</button>
   <Navbar route={route}/>
   {!privatePage&&<TournamentBar/>}
   <div ref={content} tabIndex={-1} id="app-content" className="min-w-0 flex-grow scroll-mt-24 focus:outline-none">
     <Suspense fallback={<PageState status="loading"/>}>{privatePage?page:!activeSection(route)?<PageState status="not_found"/>:status==="ready"&&data?<div key={data.tournament.id}>{page}</div>:<PageState status={status} error={error} onRetry={refresh}/>}</Suspense>
   </div>
   <Footer/>
 </div>;
}
