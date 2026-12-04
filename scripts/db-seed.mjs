import { initialTournamentData as data } from "../src/data/mockData.js";
import { createPool } from "../server/db.mjs";
const pool = createPool();
const id = "tnhssv-2026";
let client;
let events = 0;
try {
  client = await pool.connect();
  await client.query("BEGIN");
  const result = await client.query(
    "INSERT INTO tournaments(id,name,season,organizer,venue,format,status,is_published,is_demo) VALUES($1,$2,$3,$4,$5,'group_knockout','in_progress',true,true) ON CONFLICT(id) DO NOTHING RETURNING id",
    [id,"Giải bóng đá truyền thống TN–HS–SV",data.tournament.season,data.tournament.organizer,data.tournament.venue]
  );
  if (!result.rowCount) {
    await client.query("COMMIT");
    console.log("Giải mẫu đã tồn tại. Bỏ qua để không ghi đè dữ liệu đã chỉnh sửa.");
  } else {
    for (const code of new Set(data.teams.map(t => t.group).filter(Boolean))) {
      await client.query("INSERT INTO tournament_groups(tournament_id,code,name) VALUES($1,$2,$3)",[id,code,"Bảng "+code]);
    }
    for (const team of data.teams) {
      await client.query("INSERT INTO teams(tournament_id,id,name,short_name,logo,color,group_code) VALUES($1,$2,$3,$4,$5,$6,$7)",[id,team.id,team.name,team.shortName,team.logo || "/logodoi/BTT.jpg",team.color || "#17A964",team.group || null]);
      for (const player of team.players || []) {
        await client.query("INSERT INTO players(tournament_id,id,team_id,name,jersey_number,position) VALUES($1,$2,$3,$4,$5,$6)",[id,player.id,team.id,player.name,player.number,player.position || ""]);
      }
    }
    const groups = new Map(data.teams.map(t => [t.id,t.group]));
    for (const match of data.matches) {
      const stage = match.stage || "group";
      const star = match.starPlayer || {};
      await client.query(
        "INSERT INTO matches(tournament_id,id,stage,group_code,round_name,home_team_id,away_team_id,kickoff,venue,status,home_score,away_score,hot,star_name,star_team,star_image,highlight_video,highlight_poster,needs_review) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,true)",
        [id,match.id,stage,stage==="group"?groups.get(match.homeTeamId):null,match.round,match.homeTeamId,match.awayTeamId,match.kickoff,data.tournament.venue,match.status,match.homeScore??null,match.awayScore??null,Boolean(match.hot),star.name??null,star.team??null,star.image??null,match.highlightVideo??null,match.highlightPoster??null]
      );
      for (const [i,s] of (match.scorers || []).entries()) {
        const kind = /^(og|phản lưới|phản lưới nhà|own goal|own_goal)$/i.test(String(s.goalType || "").trim()) || /\(og\)/i.test(s.name||"") ? "own_goal" : "goal";
        await client.query("INSERT INTO match_events(tournament_id,id,match_id,team_id,recorded_name,jersey_number,minute,event_kind,quantity,source,source_note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'legacy_demo',$10)",
          [id,match.id+"-goal-"+i,match.id,s.teamId,String(s.name||"Chưa xác định").trim(),s.number??null,s.minute??null,kind,s.goals??1,kind==="own_goal"?"Đội ghi trong dữ liệu gốc; cần đối chiếu biên bản.":"Dữ liệu mẫu chưa xác minh, không suy diễn danh tính cầu thủ."]);
        events++;
      }
      for (const [i,card] of (match.cards || []).entries()) {
        if (!["yellow","red"].includes(card.type)) throw new Error("Loại thẻ không hợp lệ: "+match.id);
        await client.query("INSERT INTO match_events(tournament_id,id,match_id,team_id,recorded_name,jersey_number,minute,event_kind,quantity,source,source_note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,1,'legacy_demo',$9)",
          [id,match.id+"-card-"+i,match.id,card.teamId,String(card.name||"Chưa xác định").trim(),card.number??null,card.minute??null,card.type,"Dữ liệu mẫu cần đối chiếu biên bản."]);
        events++;
      }
    }
    for (const article of data.news) {
      await client.query("INSERT INTO news(tournament_id,id,title,content,category,image_url,video_url,is_published,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,true,$8::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')",
        [id,article.id,article.title,article.content||"",article.category||"BTC",article.imageUrl??null,article.videoUrl??null,article.createdAt]);
    }
    for (const [i,rule] of data.regulations.entries()) {
      await client.query("INSERT INTO regulations(tournament_id,id,title,content,sort_order) VALUES($1,$2,$3,$4,$5)",[id,"r"+(i+1),rule.title,rule.content,i]);
    }
    await client.query("COMMIT");
    console.log("Đã nhập:",data.teams.length,"đội,",data.matches.length,"trận,",events,"bản ghi sự kiện,",data.news.length,"tin tức,",data.regulations.length,"điều lệ.");
    console.log("Dữ liệu mẫu chưa xác minh được đánh dấu needs_review; không tự thêm kết quả chung kết hoặc hồ sơ cầu thủ.");
  }
} catch(error) {
  if(client) await client.query("ROLLBACK").catch(()=>{});
  console.error("Nhập dữ liệu thất bại:",error.message);
  process.exitCode=1;
} finally {
  client?.release();
  await pool.end();
}
