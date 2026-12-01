import { getPool } from "./db.mjs";
import {REGISTRATION_BODY_LIMIT} from "../src/utils/player-photo-limits.js";
import { json } from "./http.mjs";
import { HttpError,readJson,getSessionUser,requireUser,sessionCookie,login,logout,requireManager,changePassword } from "./auth.mjs";
import { getManagementOverview,createOrganizer,updateOrganizer } from "./management.mjs";
import { createTournament,updateTournament } from "./tournament-admin.mjs";
import { getRoster,mutateRoster } from "./roster.mjs";
import { getCompetition,mutateCompetition } from "./competition.mjs";
import { getContent,mutateContent } from "./content.mjs";
import { getTournamentDashboard } from "./dashboard.mjs";
import {getSeasonAwards,saveSeasonAwards} from "./awards.mjs";
import {getStaffManagement,mutateStaff,getWorkspace,mutateWorkspace} from "./staff.mjs";

export function createAuthHandler(endpoint,poolFactory=getPool) {
  return async(req,res)=>{
    const method=req.method;
    const url=new URL(req.url||"/","http://localhost");
    const action=url.searchParams.get("action");
    const supported=endpoint==="auth"?["GET","POST"]:["GET","POST","PATCH"];
    if(!supported.includes(method)){
      res.setHeader("Allow",supported.join(", "));
      return json(res,405,{ok:false,error:"Phương thức không được hỗ trợ."});
    }
    try{
      const workspace=endpoint==="manage"&&method==="POST"&&url.searchParams.get("resource")==="workspace";
      const body=method==="GET"?null:await readJson(req,workspace?REGISTRATION_BODY_LIMIT:16384);
      const pool=poolFactory();
      if(endpoint==="auth"){
        if(method==="GET"&&!action)return json(res,200,{ok:true,data:await getSessionUser(pool,req)});
        if(method==="POST"&&action==="login"){
          const {user,token}=await login(pool,req,body);
          res.setHeader("Set-Cookie",sessionCookie(req,token));
          return json(res,200,{ok:true,data:user});
        }
        if(method==="POST"&&action==="change_password"){
          await changePassword(pool,req,body);
          res.setHeader("Set-Cookie",sessionCookie(req,"",0));
          return json(res,200,{ok:true,data:null});
        }
        if(method==="POST"&&action==="logout"){
          await logout(pool,req);
          res.setHeader("Set-Cookie",sessionCookie(req,"",0));
          return json(res,200,{ok:true,data:null});
        }
        throw new HttpError(400,"Thao tác xác thực không hợp lệ.");
      }
      const user=await requireUser(pool,req);
      const resource=url.searchParams.get("resource")||"overview";
      if(resource==="workspace"){
        if(method==="GET")return json(res,200,{ok:true,data:await getWorkspace(pool,user)});
        if(method==="POST")return json(res,200,{ok:true,data:await mutateWorkspace(pool,user,body)});
        throw new HttpError(405,"Phương thức không hợp lệ.");
      }
      requireManager(user);
      if(resource==="staff"){
        if(method==="GET")return json(res,200,{ok:true,data:await getStaffManagement(pool,user,url.searchParams.get("tournamentId"))});
        if(method==="POST")return json(res,200,{ok:true,data:await mutateStaff(pool,user,body)});
        throw new HttpError(405,"Phương thức không hợp lệ.");
      }
      if(method==="GET"&&resource==="awards")return json(res,200,{ok:true,data:await getSeasonAwards(pool,user,url.searchParams.get("tournamentId"))});
      if(method==="POST"&&resource==="awards")return json(res,200,{ok:true,data:await saveSeasonAwards(pool,user,body)});
      if(method==="GET"&&resource==="dashboard")return json(res,200,{ok:true,data:await getTournamentDashboard(pool,user,url.searchParams.get("tournamentId"))});
      if(method==="GET"&&resource==="overview")return json(res,200,{ok:true,data:await getManagementOverview(pool,user)});
      if(method==="POST"&&resource==="users")return json(res,201,{ok:true,data:await createOrganizer(pool,user,body)});
      if(method==="PATCH"&&resource==="users")return json(res,200,{ok:true,data:await updateOrganizer(pool,user,body)});
      if(method==="POST"&&resource==="tournaments")return json(res,201,{ok:true,data:await createTournament(pool,user,body)});
      if(method==="PATCH"&&resource==="tournaments")return json(res,200,{ok:true,data:await updateTournament(pool,user,body)});
      if(method==="GET"&&resource==="roster")return json(res,200,{ok:true,data:await getRoster(pool,user,url.searchParams.get("tournamentId"))});
      if(method==="POST"&&resource==="roster")return json(res,200,{ok:true,data:await mutateRoster(pool,user,body)});
      if(method==="GET"&&resource==="competition")return json(res,200,{ok:true,data:await getCompetition(pool,user,url.searchParams.get("tournamentId"))});
      if(method==="POST"&&resource==="competition")return json(res,200,{ok:true,data:await mutateCompetition(pool,user,body)});
      if(method==="GET"&&resource==="content")return json(res,200,{ok:true,data:await getContent(pool,user,url.searchParams.get("tournamentId"))});
      if(method==="POST"&&resource==="content")return json(res,200,{ok:true,data:await mutateContent(pool,user,body)});
      throw new HttpError(404,"Chức năng quản trị không tồn tại.");
    }catch(error){
      if(error instanceof HttpError){
        if(error.status===429)res.setHeader("Retry-After","900");
        return json(res,error.status,{ok:false,error:error.message});
      }
      console.error("Protected API unavailable:",endpoint,error?.code||error?.name||"Error");
      return json(res,503,{ok:false,error:"Máy chủ chưa thể xử lý yêu cầu."});
    }
  };
}
