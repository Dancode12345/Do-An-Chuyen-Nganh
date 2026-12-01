import test from "node:test";
import assert from "node:assert/strict";
import {TYPES,normalizeCompetitionProfile,readCompetitionProfile,competitionProfileText,rosterLimitFor,sameCompetitionProfile} from "../src/utils/competition-profile.js";
import {parseTournamentFields,createTournament,updateTournament} from "../server/tournament-admin.mjs";
import {registerTeam} from "../server/registration.mjs";
import {mutateRoster} from "../server/roster.mjs";
import {buildTournamentPayload} from "../server/tournament-payload.mjs";
const profile={type:"futsal",playersPerSide:5,ageCategory:"under",ageLimit:15,division:"female",audience:"student",rosterLimit:12};
const fields={name:"Futsal U15",season:"2027",organizer:"BTC",venue:"Nhà thi đấu",format:"group_knockout",startsOn:"2027-06-01",endsOn:"2027-06-30"};
const actor={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
function fakePool(handler){
 const calls=[];
 const client={async query(sql,args=[]){calls.push({sql,args});if(sql.includes("SELECT id,role FROM users"))return {rows:[actor]};return handler(sql,args);},release(){}};
 return {pool:{connect:async()=>client},calls};
}
test("Các loại hình và nhóm U độc lập với thể thức thi đấu",()=>{
 for(const type of TYPES){
  const p=normalizeCompetitionProfile({...profile,type:type.id,playersPerSide:type.side??6,customType:"Bóng đá đường phố"});
  assert.equal(p.playersPerSide,type.side??6);assert.equal(p.ageLimit,15);
 }
 assert.match(competitionProfileText(profile),/Futsal.*U15.*Nữ.*Sinh viên/);
 assert.equal(parseTournamentFields({...fields,competitionProfile:profile}).format,"group_knockout");
 assert.equal(readCompetitionProfile({}),null);assert.equal(rosterLimitFor(null),32);
 assert.ok(sameCompetitionProfile(profile,{...profile,ageLimit:"15",rosterLimit:"12",playersPerSide:"5"}));
 for(const ageLimit of [6,9,11,13,15,17,19,21,23,35,50,99])assert.equal(normalizeCompetitionProfile({...profile,ageLimit}).ageLimit,ageLimit);
});
test("Chặn cấu hình sai số người, độ tuổi, hạng mục và danh sách",()=>{
 for(const extra of [{type:"invalid"},{playersPerSide:7},{ageLimit:0},{ageLimit:100},{ageCategory:"bad"},{division:"bad"},{audience:"bad"},{rosterLimit:4},{rosterLimit:33},{rosterLimit:12.5},{type:"custom",customType:""}]){
  assert.throws(()=>parseTournamentFields({...fields,competitionProfile:{...profile,...extra}}),{status:400});
 }
});
test("Tạo giải lưu cấu hình trong cùng giao dịch, trả đúng thông tin công khai",async()=>{
 const {pool,calls}=fakePool((sql,args)=>sql.startsWith("INSERT INTO tournaments")?{rows:[{id:"new",status:"draft",competition_profile:JSON.parse(args[7])}]}:{rows:[]});
 const result=await createTournament(pool,actor,{...fields,competitionProfile:profile});
 assert.equal(result.competitionProfile.type,"futsal");
 assert.equal(JSON.parse(calls.find(x=>x.sql.startsWith("INSERT INTO tournaments")).args[7]).rosterLimit,12);
 const publicData=buildTournamentPayload({tournament:{id:"new",competition_profile:{...profile,privateKey:"ignore"}}});
 assert.equal(publicData.tournament.competitionProfile.ageLimit,15);
 assert.ok(!JSON.stringify(publicData).includes("privateKey"));
 assert.ok(calls.some(x=>x.sql==="COMMIT"));
});
test("Không đổi cấu hình đã có đội",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[{id:"t",status:"registration",format:"group_knockout",competition_profile:profile}]}:sql.includes("AS has_teams")?{rows:[{has_teams:true,has_matches:false,largest_roster:8}]}:{rows:[]});
 await assert.rejects(updateTournament(pool,actor,{...fields,tournamentId:"t",action:"edit",competitionProfile:{...profile,rosterLimit:14}}),{status:409});
 assert.ok(!calls.some(x=>x.sql.startsWith("UPDATE tournaments")));
});
test("Đăng ký online vượt giới hạn bị từ chối trước khi ghi đội",async()=>{
 const {pool,calls}=fakePool(sql=>sql.startsWith("SELECT id,status")?{rows:[{id:"t",status:"registration",is_published:true,is_demo:false,registration_online:true,competition_profile:{...profile,rosterLimit:5}}]}:{rows:[]});
 await assert.rejects(registerTeam(pool,{tournamentId:"t",name:"Đội A",shortName:"A",representative:"A",phone:"0901234567",confirm:true,playerConsent:true,players:Array.from({length:6},(_,i)=>({name:"Cầu thủ "+i,number:i+1}))}),{status:400});
 assert.ok(calls.some(x=>x.sql==="ROLLBACK"));assert.ok(!calls.some(x=>x.sql.startsWith("INSERT INTO teams")));
});
test("BTC thêm cầu thủ vượt giới hạn bị từ chối",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[{id:"t",status:"registration",format:"group_knockout",competition_profile:profile}]}:sql.startsWith("SELECT id,name,short_name")?{rows:[{id:"a",status:"approved"}]}:sql.startsWith("SELECT count(*)::int AS total FROM players")?{rows:[{total:12}]}:{rows:[]});
 await assert.rejects(mutateRoster(pool,actor,{tournamentId:"t",action:"player_create",teamId:"a",name:"A",number:1}),{status:409});
 assert.ok(!calls.some(x=>x.sql.startsWith("INSERT INTO players")));
});
test("Không bắt đầu giải phân loại nếu đội chưa đủ cầu thủ",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[{id:"t",status:"registration",format:"group_knockout",competition_profile:profile}]}:sql.startsWith("SELECT count(*)::int AS total FROM matches")?{rows:[{total:1}]}:sql.startsWith("SELECT EXISTS")?{rows:[{found:false}]}:sql.includes("HAVING count(p.id)")?{rows:[{name:"Đội A",total:4}]}:{rows:[]});
 await assert.rejects(updateTournament(pool,actor,{tournamentId:"t",action:"start"}),{status:409});
 assert.ok(!calls.some(x=>x.sql.startsWith("UPDATE tournaments")));
});
