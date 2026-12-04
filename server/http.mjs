import { getPool } from "./db.mjs";
import { listTournaments, loadTournament, loadTournamentBundle } from "./tournaments.mjs";

export function json(res,status,body) {
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.end(JSON.stringify(body));
}
export function createApiHandler(endpoint,deps={pool:getPool,list:listTournaments,load:loadTournament,bundle:loadTournamentBundle}) {
  return async (req,res)=>{
    if(req.method!=="GET"){
      res.setHeader("Allow","GET");
      return json(res,405,{ok:false,error:"Phương thức không được hỗ trợ."});
    }
    const url=new URL(req.url||"/","http://localhost");
    const id=url.searchParams.get("id");
    if(endpoint==="tournament" && (!id||!/^[-A-Za-z0-9_]{1,100}$/.test(id))) {
      return json(res,400,{ok:false,error:"Thiếu hoặc sai mã giải đấu."});
    }
    const includeDetail=endpoint==="tournaments"&&url.searchParams.get("include")==="detail";
    const preferred=url.searchParams.get("preferred");
    const preferredId=preferred&&/^[-A-Za-z0-9_]{1,100}$/.test(preferred)?preferred:null;
    try{
      const pool=deps.pool();
      if(endpoint==="status"){
        await pool.query("SELECT 1 FROM tournaments LIMIT 1");
        return json(res,200,{ok:true,service:"football-management-api",databaseConnected:true});
      }
      if(endpoint==="tournaments"){
        const started=performance.now();
        const data=includeDetail?await (deps.bundle||loadTournamentBundle)(pool,preferredId):await deps.list(pool);
        res.setHeader("Server-Timing","db;dur="+(performance.now()-started).toFixed(1));
        return json(res,200,{ok:true,data});
      }
      if(endpoint==="tournament"){
        const started=performance.now();
        const data=await deps.load(pool,id);
        res.setHeader("Server-Timing","db;dur="+(performance.now()-started).toFixed(1));
        return data?json(res,200,{ok:true,data}):json(res,404,{ok:false,error:"Không tìm thấy giải đấu đã công bố."});
      }
      return json(res,404,{ok:false,error:"API không tồn tại."});
    }catch(error){
      // Do not send credentials, SQL or internal exceptions to browsers.
      console.error("API unavailable:",endpoint,error?.code||error?.name||"Error");
      return json(res,503,{ok:false,error:"Chưa thể truy xuất cơ sở dữ liệu.",...(endpoint==="status"?{databaseConnected:false}:{})});
    }
  };
}
