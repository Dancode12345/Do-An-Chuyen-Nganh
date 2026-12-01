import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import TournamentBar from "./components/TournamentBar";
import PageState from "./components/PageState";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import StaffWorkspace from "./pages/StaffWorkspace";
import PasswordChange from "./components/PasswordChange";
import {useAuth} from "./context/AuthContext";
import { useTournament } from "./context/TournamentContext";
import Home from "./pages/Home";
import MatchCenter from "./pages/MatchCenter";
import MatchDetail from "./pages/MatchDetail";
import News from "./pages/News";
import NewsDetail from "./pages/NewsDetail";
import Regulations from "./pages/Regulations";
import Stats from "./pages/Stats";
import TeamDetail from "./pages/TeamDetail";
import PlayerDetail from "./pages/PlayerDetail";
import Teams from "./pages/Teams";
import RegisterTeam from "./pages/RegisterTeam";
import { useEffect, useRef, useState } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { activeSection, routeTitle, isMatchCenterRoute, canonicalRoute } from "./utils/navigation";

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
     <ErrorBoundary key={privatePage?route:route+":"+(data?.tournament?.id||"")} scope="page">{privatePage?page:!activeSection(route)?<PageState status="not_found"/>:status==="ready"&&data?<div key={data.tournament.id}>{page}</div>:<PageState status={status} error={error} onRetry={refresh}/>}</ErrorBoundary>
   </div>
   <Footer/>
 </div>;
}
