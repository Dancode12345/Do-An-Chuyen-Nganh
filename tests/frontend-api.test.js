import test from "node:test";
import assert from "node:assert/strict";
import { chooseTournamentId, isTournamentPayload, fetchApi } from "../src/utils/api.js";
import { calculateStandings } from "../src/utils/standings.js";

test("Chọn đúng giải theo URL hoặc giải mặc định khi ID không tồn tại",()=>{
  const list=[{id:"a"},{id:"b"}];
  assert.equal(chooseTournamentId(list,"b"),"b");
  assert.equal(chooseTournamentId(list,"other"),"a");
  assert.equal(chooseTournamentId([],null),null);
});
test("Không dùng payload sai giải hoặc thiếu danh sách",()=>{
  const d={tournament:{id:"a"},groups:[],teams:[{players:[]}],matches:[],news:[],regulations:[]};
  assert.equal(isTournamentPayload(d,"a"),true);
  assert.equal(isTournamentPayload(d,"b"),false);
  assert.equal(isTournamentPayload({...d,teams:[{}]},"a"),false);
  assert.equal(isTournamentPayload({...d,news:null},"a"),false);
});
test("API client nhận dữ liệu thật và từ chối HTTP lỗi / JSON sai",async()=>{
  const fetcher=async()=>({ok:true,json:async()=>({ok:true,data:[{id:"a"}]})});
  assert.deepEqual(await fetchApi("/api/tournaments",{fetcher}),[{id:"a"}]);
  await assert.rejects(fetchApi("/api/tournaments",{fetcher:async()=>({ok:false,json:async()=>({ok:false,error:"Lỗi kết nối"})})}),/Lỗi kết nối/);
  await assert.rejects(fetchApi("/api/tournaments",{fetcher:async()=>({ok:true,json:async()=>{throw new Error("not json");}})}),/JSON/);
});
test("Bảng xếp hạng vòng tròn chung tính trận league nhưng không tính knockout",()=>{
  const teams=[{id:"a",name:"A",group:null},{id:"b",name:"B",group:null}];
  const match={stage:"league",status:"finished",homeTeamId:"a",awayTeamId:"b",homeScore:2,awayScore:1};
  const rows=calculateStandings(teams,[match,{...match,stage:"knockout"}]);
  assert.equal(rows[0].points,3);
  assert.equal(rows[0].played,1);
});
