// Deterministic fictional dataset; never an official tournament record.
import {demoJerseyNumbers} from "./demo14-jerseys.mjs";
export function makeDemo14({originalNumbers=false}={}){
 const tournament={id:"demo-palei-thuen-14-2026",name:"Giải bóng đá truyền thống TN–HS–SV Palei Thuen — Demo 14 đội",season:"Hè 2026",organizer:"Ban tổ chức (minh họa)",venue:"Sân bóng đá Hậu Sanh (minh họa)",format:"group_knockout",status:"completed",startsOn:"2026-07-01",endsOn:"2026-07-24",championTeamId:"lq10-11",isDemo:true};
 const definitions=[
 ["lq10-11","LQ10-11","LQ10-11","LQ10-11.jpg","#10B981"],
 ["k24","Khóa 24","K24","K24.jpg","#0891B2"],
 ["k23","Khóa 23","K23","K23.jpg","#15803D"],
 ["k15","Khóa 15","K15","K15.jpg","#CA8A04"],
 ["k8","Khóa 8","K8","K8.jpg","#D97706"],
 ["k16","Khóa 16","K16","demo14-k16.svg","#2563EB"],
 ["k21","Khóa 21","K21","demo14-k21.svg","#BE123C"],
 ["ftn","FC Thanh Niên","FTN","FTN.jpg","#DC2626"],
 ["fqd","FC Quạ Đen","FQD","QD.jpg","#7C3AED"],
 ["csv","Cựu Sinh Viên","CSV","CSV.jpg","#DB2777"],
 ["k22","Khóa 22","K22","K22.jpg","#9333EA"],
 ["k25","Khóa 25","K25","K25.jpg","#1D4ED8"],
 ["k17","Khóa 17","K17","demo14-k17.svg","#0D9488"],
 ["k18","Khóa 18","K18","demo14-k18.svg","#EA580C"]];
 const teams=definitions.map(([id,name,shortName,logo,color],i)=>({id,name,shortName,logo:"/logodoi/"+logo,color,group:i<7?"A":"B",status:"approved",affiliation:i===0?"Liên quân 10–11":name}));
 const groups=[{code:"A",name:"Bảng A"},{code:"B",name:"Bảng B"}];
 const surnames=["Nguyễn","Trần","Lê","Phạm","Võ","Hoàng","Phan","Đặng","Bùi","Đỗ","Hồ","Ngô","Dương","Huỳnh"];
 const middles=["Minh","Gia","Quang","Đức","Hữu","Thành","Văn","Thanh","Tuấn","Anh","Hải","Nhật","Bảo","Trọng"];
 const given=["An","Bình","Cường","Dũng","Đạt","Hiếu","Huy","Khánh","Khang","Kiên","Lâm","Long","Nam","Phong","Phúc","Quân","Sơn","Tâm","Thắng","Thiện","Tiến","Trí","Trung","Vinh","Khoa","Tùng","Lộc","Hưng"];
 const players=teams.flatMap((team,i)=>Array.from({length:14},(_,j)=>{
  const number=j+1;
  const name=team.id==="lq10-11"&&number===9?"Nguyễn Minh Khôi":team.id==="lq10-11"&&number===10?"Trần Gia Huy":surnames[i]+" "+middles[j]+" "+given[(i*3+j*5)%given.length];
  const position=[1,12].includes(number)?"Thủ môn":[2,3,4,13].includes(number)?"Hậu vệ":[5,6,7,10].includes(number)?"Tiền vệ":"Tiền đạo";
  return {id:team.id+"-p"+String(number).padStart(2,"0"),teamId:team.id,name,number,position};
 }));
 const byTeam=new Map(teams.map(t=>[t.id,t])),rosters=new Map(teams.map(t=>[t.id,players.filter(p=>p.teamId===t.id)]));
 const getPlayer=(tid,n)=>rosters.get(tid)[n-1];
 function pairRounds(ids){
  const ring=[...ids,null],result=[];
  for(let round=0;round<7;round++){
   const pairs=[];
   for(let j=0;j<4;j++){const a=ring[j],b=ring[7-j];if(a&&b)pairs.push((round+j)%2?[b,a]:[a,b]);}
   result.push(pairs);ring.splice(1,0,ring.pop());
  }
  return result;
 }
 function groupScore(home,away){
  const h=teams.indexOf(byTeam.get(home))%7,a=teams.indexOf(byTeam.get(away))%7;
  const low=Math.min(h,a),high=Math.max(h,a);
  let win,lose;
  if(low===0){win=2+high%3;lose=high%2;}
  else if(low===1){win=2+(high%2);lose=high%2;}
  else if((low+high)%3===0){win=lose=(low+high)%2;}
  else if((low+high)%4===0){win=1;lose=2;}
  else{win=2+(high%2);lose=(low+high)%2;}
  return h<a?[win,lose]:[lose,win];
 }
 const matches=[],events=[];
 const date=day=>"2026-07-"+String(day).padStart(2,"0");
 const event=(match,player,kind,minute)=>{const e={id:match.id+"-e"+String(events.length+1).padStart(4,"0"),matchId:match.id,teamId:player.teamId,playerId:player.id,name:player.name,number:player.number,kind,minute,quantity:1};events.push(e);return e;};
 function addMatch({home,away,round,group=null,day,time,score,penalties=null}){
  const i=matches.length;
  const [homeScore,awayScore]=score,stage=group?"group":"knockout";
  const winnerTeamId=stage==="knockout"?(homeScore===awayScore?(penalties[0]>penalties[1]?home:away):homeScore>awayScore?home:away):null;
  const m={id:"m"+String(i+1).padStart(2,"0"),stage,group,round,homeTeamId:home,awayTeamId:away,kickoff:date(day)+"T"+time+":00+07:00",venue:tournament.venue,status:"finished",homeScore,awayScore,winnerTeamId,homePenalties:penalties?.[0]??null,awayPenalties:penalties?.[1]??null,hot:stage==="knockout"||i%5===0,needsReview:false};
  const contributions=new Map();
  function point(p,n){contributions.set(p.id,(contributions.get(p.id)||0)+n);}
  [[home,homeScore,0],[away,awayScore,1]].forEach(([tid,goals,side])=>{
   const attack=[8,9,10,11,14,7,6,5],support=[5,6,7,10,11,8,14];
   for(let g=0;g<goals;g++){
    const n=tid==="lq10-11"?(g<2?9:g===2?10:11):attack[(i*3+g+side)%attack.length];
    const scorer=getPlayer(tid,n),minute=7+g*14+side*5+i%4;
    event(m,scorer,"goal",minute);point(scorer,2);
    if(tid==="lq10-11"||(i+g+side)%5!==0){
     const assistantNumber=tid==="lq10-11"?(n===10?7:10):support[(i+g*2+side)%support.length];
     const assistant=getPlayer(tid,assistantNumber===n?2:assistantNumber);
     event(m,assistant,"assist",minute);point(assistant,1);
    }
   }
   const yellow=getPlayer(tid,2+(i+side)%3);
   event(m,yellow,"yellow",22+side*6+i%8);
   if((i+side)%4===0)event(m,getPlayer(tid,13),"yellow",52+side);
   if((i+side*5)%19===0&&i>0)event(m,getPlayer(tid,4===yellow.number?3:4),"red",68);
  });
  const best=round==="Chung kết"?getPlayer("lq10-11",10):players.filter(p=>[home,away].includes(p.teamId)).sort((a,b)=>(contributions.get(b.id)||0)-(contributions.get(a.id)||0)||Number(b.teamId===winnerTeamId)-Number(a.teamId===winnerTeamId)||a.number-b.number||a.id.localeCompare(b.id))[0];
  m.starName=best.name;m.starTeam=byTeam.get(best.teamId).name;m.starPlayerId=best.id;m.starImage="/gallery/demo14-star.svg";
  matches.push(m);
 }
 const a=pairRounds(teams.slice(0,7).map(t=>t.id)),b=pairRounds(teams.slice(7).map(t=>t.id));
 for(let round=0;round<7;round++)for(let j=0;j<3;j++){
  const day=1+round*3+j;
  for(const [pairs,group,time] of [[a,"A","14:00"],[b,"B","16:00"]]){
   const [home,away]=pairs[round][j];
   addMatch({home,away,group,round:"Vòng "+(round+1)+" – Bảng "+group,day,time,score:groupScore(home,away)});
  }
 }
 // Group winners and runners-up are determined by the fixed score model,
 // then independently verified by the application's standings function in tests.
 addMatch({home:"lq10-11",away:"fqd",round:"Bán kết",day:22,time:"14:00",score:[3,1]});
 addMatch({home:"ftn",away:"k24",round:"Bán kết",day:22,time:"16:00",score:[2,2],penalties:[4,3]});
 addMatch({home:"lq10-11",away:"ftn",round:"Chung kết",day:24,time:"16:00",score:[3,2]});
 // Assign realistic numbers only after the original match/event identities and MVPs
 // have been generated. Keep IDs, names, roles and sporting results unchanged.
 if(!originalNumbers){
  for(const team of teams){const numbers=demoJerseyNumbers(team.id);rosters.get(team.id).forEach((p,i)=>{p.number=numbers[i];});}
  const numberById=new Map(players.map(p=>[p.id,p.number]));
  for(const e of events)e.number=numberById.get(e.playerId);
 }
 const stats=players.map(p=>({...p,team:byTeam.get(p.teamId).name,goals:0,assists:0,yellow:0,red:0}));
 const playerStats=new Map(stats.map(p=>[p.id,p]));
 for(const e of events){const p=playerStats.get(e.playerId);p[e.kind==="goal"?"goals":e.kind==="assist"?"assists":e.kind]+=e.quantity;}
 const scorers=stats.filter(p=>p.goals).sort((a,b)=>b.goals-a.goals||a.id.localeCompare(b.id));
 const assists=stats.filter(p=>p.assists).sort((a,b)=>b.assists-a.assists||a.id.localeCompare(b.id));
 const top=scorers[0],mvp=playerStats.get("lq10-11-p10");
 const goals=matches.reduce((n,m)=>n+m.homeScore+m.awayScore,0);
 const summary={teams:teams.length,players:players.length,groups:groups.length,matches:matches.length,groupMatches:matches.filter(m=>m.stage==="group").length,goals,assists:events.filter(e=>e.kind==="assist").length,yellow:events.filter(e=>e.kind==="yellow").length,red:events.filter(e=>e.kind==="red").length,events:events.length,champion:"LQ10-11",runnerUp:"FC Thanh Niên",third:["FC Quạ Đen","Khóa 24"],goldenBoot:{name:top.name,team:top.team,number:top.number,goals:top.goals},mvp:{name:mvp.name,team:mvp.team,number:mvp.number,goals:mvp.goals,assists:mvp.assists},topAssist:{name:assists[0].name,team:assists[0].team,assists:assists[0].assists}};
 const news=[
 ["n01","Khai mạc giải bóng đá TN–HS–SV: 14 đội sẵn sàng tranh tài","BTC","2026-07-01T08:00:00+07:00","KHAI MẠC","14 ĐỘI • 196 CẦU THỦ","BTC công bố danh sách 14 đội, gồm "+teams.map(t=>t.name).join(", ")+". Mỗi đội đăng ký 14 cầu thủ; giải thi đấu sân 7 người, hai hiệp 35 phút. Các trận vòng bảng diễn ra từ ngày 01 đến 21/07, bán kết 22/07 và chung kết 24/07/2026."],
 ["n02","Công bố kết quả bốc thăm và lịch 42 trận vòng bảng","Lịch thi đấu","2026-07-01T10:00:00+07:00","LỊCH THI ĐẤU","2 BẢNG • 7 VÒNG","Bảng A: "+teams.slice(0,7).map(t=>t.name).join(", ")+".\nBảng B: "+teams.slice(7).map(t=>t.name).join(", ")+".\nMỗi ngày có 2 trận lúc 14:00 và 16:00. Mỗi đội gặp 6 đối thủ một lần; hai đội đứng đầu mỗi bảng vào bán kết."],
 ["n03","Vòng bảng sôi động: các ứng viên bắt đầu cuộc đua","Thi đấu","2026-07-03T19:00:00+07:00","VÒNG BẢNG","VÒNG 1 • KẾT QUẢ",matches.slice(0,6).map(m=>byTeam.get(m.homeTeamId).name+" "+m.homeScore+"–"+m.awayScore+" "+byTeam.get(m.awayTeamId).name).join("\n")+"\nSáu trận đầu tiên đã hoàn thành. Kết quả được cập nhật trong trung tâm giải đấu."],
 ["n04","Nửa chặng đường vòng bảng: cuộc đua vào bán kết","Thi đấu","2026-07-12T19:00:00+07:00","GIỮA MÙA GIẢI","24 TRẬN ĐÃ HOÀN TẤT","Sau 4 vòng đấu, "+matches.slice(0,24).reduce((sum,m)=>sum+m.homeScore+m.awayScore,0)+" bàn thắng được ghi trong 24 trận. Các đội tiếp tục tranh hai suất đi tiếp tại mỗi bảng. BTC nhắc các đội đảm bảo kỷ luật thi đấu và lịch tập trung."],
 ["n05","Xác định bốn đội vào bán kết","Thi đấu","2026-07-21T19:00:00+07:00","BÁN KẾT","4 ĐỘI • 2 CẶP ĐẤU","42 trận vòng bảng đã kết thúc. LQ10-11 (nhất A), Khóa 24 (nhì A), FC Thanh Niên (nhất B) và FC Quạ Đen (nhì B) giành vé đi tiếp.\nBán kết 1: LQ10-11 gặp FC Quạ Đen lúc 14:00 ngày 22/07.\nBán kết 2: FC Thanh Niên gặp Khóa 24 lúc 16:00 cùng ngày."],
 ["n06","LQ10-11 và FC Thanh Niên vào chung kết","Kết quả","2026-07-22T19:00:00+07:00","ĐƯỜNG TỚI CHUNG KẾT","LQ10-11 × FC THANH NIÊN","LQ10-11 thắng FC Quạ Đen 3–1. Ở bán kết còn lại, FC Thanh Niên hòa Khóa 24 2–2 và thắng luân lưu 4–3. Chung kết diễn ra lúc 16:00 ngày 24/07. Hai đội thua bán kết đồng hạng ba, không tổ chức trận tranh hạng ba."],
 ["n07","Tổng kết và vinh danh các giải thưởng cá nhân","Giải thưởng","2026-07-24T18:30:00+07:00","VINH DANH CẦU THỦ",top.goals+" BÀN • VUA PHÁ LƯỚI","Vua phá lưới: "+top.name+" (số "+top.number+", "+top.team+") với "+top.goals+" bàn thắng.\nCầu thủ xuất sắc nhất giải (lựa chọn minh họa của BTC): "+mvp.name+" (số "+mvp.number+", "+mvp.team+"), "+mvp.goals+" bàn và "+mvp.assists+" kiến tạo; đồng thời là cầu thủ xuất sắc trận chung kết.\nDẫn đầu kiến tạo: "+summary.topAssist.name+" — "+summary.topAssist.assists+" kiến tạo.\nToàn giải: "+goals+" bàn, "+summary.assists+" kiến tạo, "+summary.yellow+" thẻ vàng và "+summary.red+" thẻ đỏ. Các chỉ số được tổng hợp từ biên bản trận giả lập."],
 ["n08","LQ10-11 lên ngôi vô địch sau chung kết kịch tính","Tổng kết","2026-07-24T19:00:00+07:00","NHÀ VÔ ĐỊCH","LQ10-11  3–2  FC THANH NIÊN","Trận chung kết khép lại với chiến thắng 3–2 của LQ10-11 trước FC Thanh Niên. LQ10-11 hoàn thành giải với 8 trận thắng, trở thành nhà vô địch trong kịch bản minh họa.\nÁ quân: FC Thanh Niên. Đồng hạng ba: Khóa 24 và FC Quạ Đen.\nGiải hoàn tất "+matches.length+" trận với "+goals+" bàn thắng, toàn bộ kết quả và thống kê được cập nhật. BTC ghi nhận sự tham gia của 14 đội và 196 cầu thủ."]].map(([id,title,category,createdAt,artTitle,artSubtitle,content])=>({id,title,category,createdAt,artTitle,artSubtitle,imageUrl:"/gallery/demo14-"+id+".svg",content:"DỮ LIỆU MINH HỌA — không phải bản tin hoặc kết quả chính thức.\n\n"+content}));
 const regulations=[
 ["Điều 1. Mục đích và phạm vi","Tạo sân chơi giao lưu, nâng cao tinh thần đoàn kết và thể thao lành mạnh cho thanh niên, học sinh, sinh viên. Đây là điều lệ giả lập phục vụ nghiệm thu phần mềm, không thay thế văn bản chính thức."],
 ["Điều 2. Đối tượng và đăng ký","14 đội, mỗi đội có danh sách tối đa 14 cầu thủ trong bộ mẫu. Mỗi cầu thủ đăng ký một đội, số áo từ 1 đến 99 không trùng trong đội. BTC kiểm tra và duyệt hồ sơ trước khi công bố. Các thông tin liên hệ không được công khai."],
 ["Điều 3. Thể thức thi đấu","Chia 2 bảng A và B, mỗi bảng 7 đội, vòng tròn một lượt. Mỗi đội thi đấu 6 trận vòng bảng. Mỗi bảng có 21 trận, tổng cộng 42 trận vòng bảng. Nhất A gặp nhì B, nhất B gặp nhì A ở bán kết; hai đội thắng đá chung kết. Hai đội thua bán kết đồng hạng ba."],
 ["Điều 4. Tính điểm và xếp hạng","Thắng 3 điểm, hòa 1 điểm, thua 0 điểm. Xếp lần lượt theo điểm, hiệu số bàn thắng bại, số bàn thắng và điểm đối đầu giữa các đội còn bằng nhau. Nếu vẫn bằng nhau và ảnh hưởng suất đi tiếp, BTC xác nhận thứ tự theo điều lệ giải; không tự quyết định bằng tên đội. Không cộng bàn luân lưu vào hiệu số."],
 ["Điều 5. Luật thi đấu","Sân 7 người, thời lượng giả lập 2 hiệp 35 phút, nghỉ giữa hiệp 10 phút. Thi đấu theo lịch 14:00 và 16:00, mỗi đội không quá một trận/ngày. Vòng loại trực tiếp hòa sau thời gian chính thức sẽ đá luân lưu trực tiếp để xác định đội thắng. Không tổ chức hiệp phụ hoặc tranh hạng ba trong bộ mẫu."],
 ["Điều 6. Kỷ luật và biên bản","Trọng tài ghi nhận tỷ số, người ghi bàn, kiến tạo, thẻ vàng và thẻ đỏ. BTC xác minh biên bản trước khi xác nhận kết quả. Thẻ đỏ khiến cầu thủ rời sân; các quyết định xử lý tiếp theo do BTC xác nhận. Bàn phản lưới không tính cho vua phá lưới; quả luân lưu phân định thắng thua không tính là bàn trong thống kê."],
 ["Điều 7. Giải thưởng","Trao cúp vô địch, giải á quân, đồng hạng ba, vua phá lưới và cầu thủ xuất sắc nhất giải. Vua phá lưới dựa trên bàn thắng hợp lệ trong tất cả trận đã kết thúc; cầu thủ xuất sắc nhất do BTC bình chọn. Cầu thủ xuất sắc từng trận được ghi trong chi tiết trận đấu."],
 ["Điều 8. Công bố thông tin và tổng kết","Lịch thi đấu, kết quả, bảng xếp hạng, tin tức và danh sách cầu thủ đã duyệt được hiển thị công khai. Khi kết thúc giải, danh sách đăng ký và lịch được khóa theo quy trình hiện tại. Bộ dữ liệu minh họa không được sử dụng làm kết quả thi đấu chính thức."]].map(([title,content],i)=>({id:"rule"+(i+1),title,content,sortOrder:i+1}));
 return {tournament,groups,teams,players,matches,events,news,regulations,summary,scorers,assists};
}

export function validateDemo14(d){
 const fail=message=>{throw Error("Demo 14: "+message);};
 const unique=rows=>new Set(rows.map(r=>r.id)).size===rows.length;
 if(d.teams.length!==14||d.players.length!==196||d.matches.length!==45||d.groups.length!==2||d.news.length!==8||d.regulations.length!==8)fail("Sai số lượng");
 if(![d.teams,d.players,d.matches,d.events,d.news,d.regulations].every(unique))fail("Trùng ID");
 const teams=new Map(d.teams.map(t=>[t.id,t])),players=new Map(d.players.map(p=>[p.id,p])),matches=new Map(d.matches.map(m=>[m.id,m]));
 for(const t of d.teams){const p=d.players.filter(x=>x.teamId===t.id);if(p.length!==14||new Set(p.map(x=>x.number)).size!==14||p.some(x=>!Number.isInteger(x.number)||x.number<1||x.number>99))fail("Sai danh sách "+t.id);}
 const pairs=new Set(),days=new Set(),slots=new Set(),rows=new Map(d.teams.map(t=>[t.id,{id:t.id,points:0,gf:0,ga:0,played:0}]));
 for(const m of d.matches){
  if(!teams.has(m.homeTeamId)||!teams.has(m.awayTeamId)||m.homeTeamId===m.awayTeamId||m.status!=="finished")fail("Trận sai");
  if(!Number.isInteger(m.homeScore)||!Number.isInteger(m.awayScore)||m.homeScore<0||m.awayScore<0)fail("Tỷ số sai");
  const day=m.kickoff.slice(0,10);if(day<d.tournament.startsOn||day>d.tournament.endsOn)fail("Ngoài lịch");
  for(const id of [m.homeTeamId,m.awayTeamId]){const k=id+"|"+day;if(days.has(k))fail("Trùng lịch đội");days.add(k);}
  if(slots.has(m.kickoff))fail("Trùng giờ sân");slots.add(m.kickoff);
  if(m.stage==="group"){
   if(teams.get(m.homeTeamId).group!==m.group||teams.get(m.awayTeamId).group!==m.group||m.winnerTeamId!==null||m.homePenalties!==null||m.awayPenalties!==null)fail("Sai bảng");
   const k=[m.homeTeamId,m.awayTeamId].sort().join("|");if(pairs.has(k))fail("Trùng cặp");pairs.add(k);
   const h=rows.get(m.homeTeamId),a=rows.get(m.awayTeamId);h.played++;a.played++;h.gf+=m.homeScore;h.ga+=m.awayScore;a.gf+=m.awayScore;a.ga+=m.homeScore;
   h.points+=m.homeScore>m.awayScore?3:m.homeScore===m.awayScore?1:0;a.points+=m.awayScore>m.homeScore?3:m.awayScore===m.homeScore?1:0;
  }else{
   const tied=m.homeScore===m.awayScore;
   if(m.group!==null||(tied?(!Number.isInteger(m.homePenalties)||!Number.isInteger(m.awayPenalties)||m.homePenalties===m.awayPenalties):(m.homePenalties!==null||m.awayPenalties!==null)))fail("Sai luân lưu");
   const expected=(tied?m.homePenalties>m.awayPenalties:m.homeScore>m.awayScore)?m.homeTeamId:m.awayTeamId;
   if(m.winnerTeamId!==expected)fail("Sai đội thắng");
  }
  const star=players.get(m.starPlayerId);if(!star||![m.homeTeamId,m.awayTeamId].includes(star.teamId)||star.name!==m.starName||teams.get(star.teamId).name!==m.starTeam)fail("Sai cầu thủ xuất sắc");
  for(const [tid,score] of [[m.homeTeamId,m.homeScore],[m.awayTeamId,m.awayScore]]){
   const goals=d.events.filter(e=>e.matchId===m.id&&e.teamId===tid&&e.kind==="goal").reduce((n,e)=>n+e.quantity,0);
   if(goals!==score)fail("Biên bản lệch tỷ số "+m.id);
  }
 }
 if(pairs.size!==42||[...rows.values()].some(r=>r.played!==6))fail("Thiếu trận vòng bảng");
 for(const [code,expected] of [["A",["lq10-11","k24"]],["B",["ftn","fqd"]]]){
  const ranked=[...rows.values()].filter(x=>teams.get(x.id).group===code).sort((a,b)=>b.points-a.points||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf);
  if(ranked.slice(0,2).map(x=>x.id).join(",")!==expected.join(",")||ranked[1].points===ranked[2].points)fail("Sai suất đi tiếp");
 }
 const semis=d.matches.filter(m=>m.round==="Bán kết"),final=d.matches.filter(m=>m.round==="Chung kết");
 if(semis.length!==2||final.length!==1||semis.map(m=>m.homeTeamId+"|"+m.awayTeamId).join(",")!=="lq10-11|fqd,ftn|k24"||new Set(semis.map(m=>m.winnerTeamId)).size!==2||!semis.every(m=>[final[0].homeTeamId,final[0].awayTeamId].includes(m.winnerTeamId))||final[0].winnerTeamId!==d.tournament.championTeamId)fail("Sai nhánh đấu");
 for(const e of d.events){const m=matches.get(e.matchId),p=players.get(e.playerId);if(!m||!p||p.teamId!==e.teamId||p.name!==e.name||p.number!==e.number||![m.homeTeamId,m.awayTeamId].includes(e.teamId)||!["goal","assist","yellow","red"].includes(e.kind)||!Number.isInteger(e.minute)||e.minute<1||e.minute>70||e.quantity!==1)fail("Sai sự kiện");}
 const goalCount=d.events.filter(e=>e.kind==="goal").length;
 if(goalCount!==d.summary.goals||d.scorers.reduce((n,p)=>n+p.goals,0)!==goalCount||d.scorers[0].goals<=d.scorers[1].goals||d.scorers[0].id!=="lq10-11-p09")fail("Sai vua phá lưới");
 if(d.summary.mvp.name!==final[0].starName||d.summary.mvp.assists!==d.assists[0].assists)fail("Sai MVP/kiến tạo");
 return d.summary;
}
