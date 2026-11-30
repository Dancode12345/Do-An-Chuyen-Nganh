import { getPool } from "./db.mjs";
import { listTournaments, loadTournament } from "./tournaments.mjs";

export function json(res,status,body) {
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.end(JSON.stringify(body));
}
export function createApiHandler(endpoint,deps={pool:getPool,list:listTournaments,load:loadTournament}) {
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
    try{
      const pool=deps.pool();
      if(endpoint==="status"){
        await pool.query("SELECT 1 FROM tournaments LIMIT 1");
        return json(res,200,{ok:true,service:"football-management-api",databaseConnected:true});
      }
      if(endpoint==="tournaments"){
        return json(res,200,{ok:true,data:await deps.list(pool)});
      }
      if(endpoint==="tournament"){
        const data=await deps.load(pool,id);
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
