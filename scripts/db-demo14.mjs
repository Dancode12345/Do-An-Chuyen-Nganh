import {makeDemo14,validateDemo14} from "./demo14-data.mjs";
import {createPool} from "../server/db.mjs";
const d=makeDemo14(),summary=validateDemo14(d),id=d.tournament.id;
function print(){
 console.table([{...summary,goldenBoot:summary.goldenBoot.name+" ("+summary.goldenBoot.goals+" bàn)",mvp:summary.mvp.name,topAssist:summary.topAssist.name+" ("+summary.topAssist.assists+" KT)",third:summary.third.join(" / ")}]);
 console.log("Giải:",d.tournament.name,"|",d.tournament.startsOn,"→",d.tournament.endsOn);
 console.log("Vua phá lưới:",summary.goldenBoot,"| MVP:",summary.mvp);
 console.log("Tin tức:",d.news.length,"| Điều lệ:",d.regulations.length);
}
if(process.argv.includes("--preview"))print();
else{
 const pool=createPool();let client;
 try{
  client=await pool.connect();await client.query("BEGIN");
  const t=d.tournament;
  const created=await client.query("INSERT INTO tournaments(id,name,season,organizer,venue,format,status,is_published,is_demo,starts_on,ends_on,registration_online) VALUES($1,$2,$3,$4,$5,$6,'completed',true,true,$7::date,$8::date,false) ON CONFLICT(id) DO NOTHING RETURNING id",[id,t.name,t.season,t.organizer,t.venue,t.format,t.startsOn,t.endsOn]);
  if(!created.rowCount){
   await client.query("COMMIT");
   console.log("Giải demo 14 đội đã tồn tại. Không ghi đè hoặc nhân đôi dữ liệu.");
  }else{
   await client.query('INSERT INTO tournament_groups(tournament_id,code,name) SELECT $1,x.code,x.name FROM jsonb_to_recordset($2::jsonb) AS x(code text,name text)',[id,JSON.stringify(d.groups)]);
   await client.query('INSERT INTO teams(tournament_id,id,name,short_name,logo,color,group_code,status,affiliation) SELECT $1,x.id,x.name,x."shortName",x.logo,x.color,x."group",x.status,x.affiliation FROM jsonb_to_recordset($2::jsonb) AS x(id text,name text,"shortName" text,logo text,color text,"group" text,status text,affiliation text)',[id,JSON.stringify(d.teams)]);
   await client.query('INSERT INTO players(tournament_id,id,team_id,name,jersey_number,position) SELECT $1,x.id,x."teamId",x.name,x.number,x.position FROM jsonb_to_recordset($2::jsonb) AS x(id text,"teamId" text,name text,number integer,position text)',[id,JSON.stringify(d.players)]);
   await client.query('INSERT INTO matches(tournament_id,id,stage,group_code,round_name,home_team_id,away_team_id,kickoff,venue,status,home_score,away_score,winner_team_id,home_penalties,away_penalties,hot,star_name,star_team,star_image,needs_review) SELECT $1,x.id,x.stage,x."group",x.round,x."homeTeamId",x."awayTeamId",x.kickoff,x.venue,x.status,x."homeScore",x."awayScore",x."winnerTeamId",x."homePenalties",x."awayPenalties",x.hot,x."starName",x."starTeam",x."starImage",false FROM jsonb_to_recordset($2::jsonb) AS x(id text,stage text,"group" text,round text,"homeTeamId" text,"awayTeamId" text,kickoff timestamptz,venue text,status text,"homeScore" integer,"awayScore" integer,"winnerTeamId" text,"homePenalties" integer,"awayPenalties" integer,hot boolean,"starName" text,"starTeam" text,"starImage" text)',[id,JSON.stringify(d.matches)]);
   await client.query('INSERT INTO match_events(tournament_id,id,match_id,team_id,player_id,recorded_name,jersey_number,minute,event_kind,quantity,source,source_note) SELECT $1,x.id,x."matchId",x."teamId",x."playerId",x.name,x.number,x.minute,x.kind,x.quantity,\'legacy_demo\',\'Sự kiện giả lập đã kiểm tra khớp tỷ số; không phải biên bản thật.\' FROM jsonb_to_recordset($2::jsonb) AS x(id text,"matchId" text,"teamId" text,"playerId" text,name text,number integer,minute integer,kind text,quantity integer)',[id,JSON.stringify(d.events)]);
   await client.query('INSERT INTO news(tournament_id,id,title,content,category,image_url,is_published,created_at) SELECT $1,x.id,x.title,x.content,x.category,x."imageUrl",true,x."createdAt" FROM jsonb_to_recordset($2::jsonb) AS x(id text,title text,content text,category text,"imageUrl" text,"createdAt" timestamptz)',[id,JSON.stringify(d.news)]);
   await client.query('INSERT INTO regulations(tournament_id,id,title,content,sort_order) SELECT $1,x.id,x.title,x.content,x."sortOrder" FROM jsonb_to_recordset($2::jsonb) AS x(id text,title text,content text,"sortOrder" integer)',[id,JSON.stringify(d.regulations)]);
   await client.query("UPDATE tournaments SET champion_team_id=$2 WHERE id=$1",[id,t.championTeamId]);
   await client.query("INSERT INTO audit_logs(tournament_id,action,entity_id,details) VALUES($1,'demo.seed_completed',$1,$2::jsonb)",[id,JSON.stringify(summary)]);
   await client.query("COMMIT");
   console.log("Đã nhập giải DEMO riêng, không sửa các giải hiện có.");print();
  }
  console.log("Mở http://127.0.0.1:5173/?tournament="+id+"#/ để xem.");
 }catch(error){await client?.query("ROLLBACK").catch(()=>{});console.error("Nhập demo thất bại:",error.message);process.exitCode=1;}
 finally{client?.release();await pool.end();}
}
