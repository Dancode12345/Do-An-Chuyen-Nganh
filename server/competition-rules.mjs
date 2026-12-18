import {groupPlan,runnerCut} from "../src/utils/group-format.js";
import { HttpError } from "./auth.mjs";
import { calculateStandings } from "../src/utils/standings.js";

export function rrPairs(ids,group=null,double=false){
  if(ids.length<2||new Set(ids).size!==ids.length)throw new HttpError(400,"Cần ít nhất hai đội khác nhau.");
  const ring=[...ids];if(ring.length%2)ring.push(null);
  const pairs=[];
  for(let r=1;r<ring.length;r++){
    for(let i=0;i<ring.length/2;i++){
      const a=ring[i],b=ring[ring.length-1-i];
      if(a!==null&&b!==null)pairs.push({homeTeamId:r%2?a:b,awayTeamId:r%2?b:a,stage:group?"group":"league",group,round:"Vòng "+r+(group?" – Bảng "+group:""),leg:1});
    }
    ring.splice(1,0,ring.pop());
  }
  return double?[...pairs,...pairs.map(p=>({...p,homeTeamId:p.awayTeamId,awayTeamId:p.homeTeamId,round:"Lượt về – "+p.round,leg:2}))]:pairs;
}

export function knockoutPairs(ids){
  if(ids.length<2||ids.length>32||(ids.length&(ids.length-1))!==0||new Set(ids).size!==ids.length)throw new HttpError(409,"Loại trực tiếp cần 2, 4, 8, 16 hoặc 32 đội.");
  const round=({2:"Chung kết",4:"Bán kết",8:"Tứ kết",16:"Vòng 16 đội",32:"Vòng 32 đội"})[ids.length];
  const pairs=[];for(let i=0;i<ids.length;i+=2)pairs.push({stage:"knockout",group:null,round,leg:1,homeTeamId:ids[i],awayTeamId:ids[i+1]});
  return pairs;
}

export function initialPairs(tournament,teams,groups){
  if(teams.some(t=>t.status==="pending"))throw new HttpError(409,"Cần duyệt hoặc từ chối tất cả đội chờ duyệt trước khi lập lịch.");
  const approved=teams.filter(t=>t.status==="approved");
  if(approved.length<2||approved.length>32)throw new HttpError(409,"Bản MVP hỗ trợ từ 2 đến 32 đội đã duyệt.");
  if(tournament.format==="group_knockout"){
    if(!groupPlan(groups.length,approved.length)||new Set(groups.map(g=>g.code)).size!==groups.length||approved.some(t=>!groups.some(g=>g.code===t.group_code)))throw new HttpError(409,"Cần từ 2 đến 16 bảng và mọi đội đã duyệt phải được phân bảng.");
    const byGroup=groups.map(g=>approved.filter(t=>t.group_code===g.code).map(t=>t.id));
    if(byGroup.some(ids=>ids.length<2))throw new HttpError(409,"Mỗi bảng cần ít nhất hai đội đã duyệt.");
    const queues=groups.map((g,i)=>rrPairs(byGroup[i],g.code));
    const result=[];
    for(let i=0;i<Math.max(...queues.map(q=>q.length));i++)for(const q of queues)if(q[i])result.push(q[i]);
    return result;
  }
  if(tournament.format==="knockout")return knockoutPairs(approved.map(t=>t.id));
  if(["round_robin","double_round_robin"].includes(tournament.format))return rrPairs(approved.map(t=>t.id),null,tournament.format==="double_round_robin");
  throw new HttpError(400,"Thể thức không hợp lệ.");
}

export function validDate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.slice(0,4)==="0000")throw new HttpError(400,"Ngày thi đấu không hợp lệ.");
  const d=new Date(value+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)throw new HttpError(400,"Ngày thi đấu không hợp lệ.");return value;
}

export function dayAfter(date){return new Date(Date.parse(validDate(date)+"T00:00:00Z")+86400000).toISOString().slice(0,10);}

export function vnDate(value){return new Date(new Date(value).getTime()+7*3600000).toISOString().slice(0,10);}

export function parseTime(value){
  if(typeof value!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))throw new HttpError(400,"Giờ thi đấu không hợp lệ.");
  const [h,m]=value.split(":").map(Number);return h*60+m;
}

export function makeKickoff(date,time){
  validDate(date);parseTime(time);return new Date(date+"T"+time+":00+07:00").toISOString();
}

export function validateDay(date,tournament){
  if((tournament.starts_on&&date<tournament.starts_on)||(tournament.ends_on&&date>tournament.ends_on))throw new HttpError(409,"Lịch vượt ra ngoài thời gian tổ chức giải. Hãy điều chỉnh ngày hoặc thông tin giải.");
}

export function schedulePairs(pairs,tournament,body,earliest=null){
  let day=validDate(body.firstDate);
  if(earliest&&day<earliest)throw new HttpError(409,"Vòng sau phải bắt đầu từ ngày "+earliest+" trở đi.");
  const times=[body.firstTime,body.secondTime].filter(x=>x!==""&&x!=null);
  if(!times.length)throw new HttpError(400,"Cần ít nhất một khung giờ.");
  const minutes=times.map(parseTime);if(minutes.some(m=>m>22*60)||minutes.length===2&&minutes[1]-minutes[0]<120)throw new HttpError(400,"Khung giờ cách nhau ít nhất 120 phút, bắt đầu không muộn hơn 22:00.");
  const venue=typeof body.venue==="string"?body.venue.trim():String(tournament.venue||"").trim();
  if(!venue||venue.length>180)throw new HttpError(400,"Vui lòng nhập địa điểm thi đấu.");
  const result=[];let slot=0,used=new Set(),days=0;
  for(const p of pairs){
    while(slot>=times.length||used.has(p.homeTeamId)||used.has(p.awayTeamId)){
      day=dayAfter(day);slot=0;used=new Set();if(++days>365)throw new HttpError(409,"Lịch vượt giới hạn 366 ngày của bản MVP.");
    }
    validateDay(day,tournament);
    result.push({...p,kickoff:makeKickoff(day,times[slot++]),venue});
    used.add(p.homeTeamId);used.add(p.awayTeamId);
  }
  return result;
}

export function parseResult(match,body){
  if(!["live","finished"].includes(body.status))throw new HttpError(400,"Chỉ lưu trạng thái đang đá hoặc đã kết thúc.");
  if(match.status==="finished"&&body.status!=="finished")throw new HttpError(409,"Không thể chuyển trận đã kết thúc về đang đá.");
  const score=value=>{if(typeof value==="string"&&/^\d{1,2}$/.test(value))value=Number(value);if(typeof value!=="number"||!Number.isInteger(value)||value<0||value>99)throw new HttpError(400,"Tỷ số phải là số nguyên từ 0 đến 99.");return value;};
  const homeScore=score(body.homeScore),awayScore=score(body.awayScore);
  let winnerTeamId=null,homePenalties=null,awayPenalties=null;
  if(body.status==="finished"&&match.stage==="knockout"){
    if(homeScore===awayScore){
      homePenalties=score(body.homePenalties);awayPenalties=score(body.awayPenalties);
      if(homePenalties===awayPenalties)throw new HttpError(400,"Tỷ số luân lưu phải xác định được đội thắng.");
      winnerTeamId=homePenalties>awayPenalties?match.home_team_id:match.away_team_id;
    }else winnerTeamId=homeScore>awayScore?match.home_team_id:match.away_team_id;
  }
  return {status:body.status,homeScore,awayScore,winnerTeamId,homePenalties,awayPenalties};
}

export function validateEvents(match,result,events,players){
  if(!Array.isArray(events)||events.length>100)throw new HttpError(400,"Tối đa 100 sự kiện mỗi trận.");
  const byId=new Map(players.map(p=>[p.id,p]));let h=0,a=0;
  const rows=events.map(e=>{
    if(!e||typeof e!=="object")throw new HttpError(400,"Sự kiện không hợp lệ.");
    const p=byId.get(e.playerId);
    if(!p||![match.home_team_id,match.away_team_id].includes(p.team_id))throw new HttpError(400,"Cầu thủ không thuộc hai đội thi đấu.");
    if(!["goal","own_goal","assist","yellow","red"].includes(e.kind))throw new HttpError(400,"Loại sự kiện không hợp lệ.");
    let minute=e.minute;if(minute===""||minute==null)minute=null;else{if(typeof minute==="string"&&/^\d{1,3}$/.test(minute))minute=Number(minute);if(!Number.isInteger(minute)||minute<0||minute>150)throw new HttpError(400,"Phút thi đấu phải từ 0 đến 150 hoặc để trống.");}
    if(["goal","own_goal"].includes(e.kind)){
      const home=e.kind==="own_goal"?p.team_id===match.away_team_id:p.team_id===match.home_team_id;
      if(home)h++;else a++;
    }
    return {playerId:p.id,teamId:p.team_id,name:p.name,number:p.jersey_number,kind:e.kind,minute};
  });
  if(h>result.homeScore||a>result.awayScore)throw new HttpError(409,"Số bàn thắng đã ghi nhận vượt tỷ số trận đấu.");
  return {rows,needsReview:h!==result.homeScore||a!==result.awayScore};
}

export function sameRank(a,b){return a.points===b.points&&a.goalDifference===b.goalDifference&&a.goalsFor===b.goalsFor&&a.headToHeadPoints===b.headToHeadPoints;}

export function resolveRank(rows,count,choices,reason){
  if(rows.length<count)throw new HttpError(409,"Không đủ đội để xác định thứ hạng.");
  const ties=rows.some((r,i)=>i<count&&rows[i+1]&&sameRank(r,rows[i+1]));
  if(!ties)return rows.slice(0,count).map(r=>r.id);
  if(!Array.isArray(choices)||choices.length!==count||new Set(choices).size!==count||typeof reason!=="string"||!reason.trim()||reason.trim().length>300)throw new HttpError(409,"Đồng hạng chưa phân định. Chọn thứ tự đội và nhập lý do theo điều lệ (tối đa 300 ký tự).");
  for(let i=0;i<count;i++){const choice=rows.find(r=>r.id===choices[i]);if(!choice||!sameRank(choice,rows[i]))throw new HttpError(409,"Chỉ được phân định các đội còn đồng hạng theo điểm, hiệu số, bàn thắng và đối đầu.");}
  return choices;
}

export function advancePairs(tournament,teams,groups,matches,body){
  if(!matches.length||matches.some(m=>m.status!=="finished"))throw new HttpError(409,"Cần xác nhận kết quả toàn bộ các trận hiện tại.");
  const ko=matches.filter(m=>m.stage==="knockout");
  if(ko.some(m=>m.round_name==="Chung kết"))throw new HttpError(409,"Đã có trận chung kết.");
  if(tournament.format==="group_knockout"&&!ko.length){

    const rows=calculateStandings(teams.filter(t=>t.status==="approved").map(t=>({id:t.id,name:t.name,group:t.group_code})),matches.map(m=>({stage:m.stage,status:m.status,homeTeamId:m.home_team_id,awayTeamId:m.away_team_id,homeScore:m.home_score,awayScore:m.away_score})));
    const cut=runnerCut(groups,rows);
    if(!cut)throw new HttpError(409,"Chưa đủ kết quả để xếp hạng các bảng.");
    const ranks=groups.map(g=>resolveRank(rows.filter(r=>r.group===g.code),2,body.rankChoices?.[g.code],body.reason));
    const qualified=new Set(cut.qualified.map(r=>r.group));
    if(cut.needed){
      const picks=body.runnerGroups;
      if(!Array.isArray(picks)||picks.length!==cut.needed||new Set(picks).size!==cut.needed||
        picks.some(code=>!cut.tied.some(r=>r.group===code))||
        typeof body.reason!=="string"||!body.reason.trim()||body.reason.trim().length>300)
        throw new HttpError(409,"Chọn đúng số đội nhì đồng hạng và ghi căn cứ phân định.");
      for(const code of picks)qualified.add(code);
    }
    // Place reciprocal fixtures in opposite halves of a full bracket.
    const ids=[];
    if(qualified.size===groups.length){
      for(const offset of [0,1])for(let i=offset;i<groups.length;i+=2)
        ids.push(ranks[i][0],ranks[i^1][1]);
    }else{
      // Each qualifying runner plays the next group's winner, never its own.
      const remaining=new Set(ranks.map(r=>r[0]));
      groups.forEach((g,i)=>{
        if(!qualified.has(g.code))return;
        const winner=ranks[(i+1)%groups.length][0];
        remaining.delete(winner);
        ids.push(winner,ranks[i][1]);
      });
      ids.push(...remaining);
    }
    return knockoutPairs(ids);
  }
  if(!["group_knockout","knockout"].includes(tournament.format)||!ko.length)throw new HttpError(409,"Giải này không có vòng loại trực tiếp tiếp theo.");
  const order=["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"];
  const index=Math.max(...ko.map(m=>order.indexOf(m.round_name)));
  const last=ko.filter(m=>m.round_name===order[index]).sort((a,b)=>new Date(a.kickoff)-new Date(b.kickoff)||a.id.localeCompare(b.id));
  if(last.some(m=>!m.winner_team_id))throw new HttpError(409,"Chưa xác định được đội thắng.");
  return knockoutPairs(last.map(m=>m.winner_team_id));
}
