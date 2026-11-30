import test from "node:test";
import assert from "node:assert/strict";
import {matchesText,filterArticles,rankMetric,assistRows,teamDiscipline,safeMediaUrl,managedTournamentId} from "../src/utils/professional.js";
test("Tìm tin tức tiếng Việt không dấu, lọc chuyên mục và không đổi thứ tự nguồn",()=>{
 const news=[{id:"a",title:"Giải Sư phạm",category:"BTC",createdAt:"2027-01-01"},{id:"b",title:"Giải Sư phạm",category:"BTC",createdAt:"2027-01-03"},{id:"c",title:"Điều lệ",category:"Khác",createdAt:"2027-01-02"}];
 assert.deepEqual(filterArticles(news,{query:"giai su pham",category:"BTC"}).map(r=>r.id),["b","a"]);
 assert.deepEqual(filterArticles(news,{order:"old"}).map(r=>r.id),["a","c","b"]);assert.equal(news[0].id,"a");
 assert.equal(matchesText("doi bong","Đội","bóng"),true);
});
test("Đồng hạng theo chỉ số, bỏ giá trị không hợp lệ",()=>{
 const r=rankMetric([{id:"a",name:"A",goals:3},{id:"b",name:"B",goals:3},{id:"c",name:"C",goals:1},{id:"d",name:"D",goals:0}],"goals");
 assert.deepEqual(r.map(p=>p.rank),[1,1,3]);
});
test("Kiến tạo và thẻ chỉ tính trận hoàn tất đúng đội và số lượng hợp lệ",()=>{
 const teams=[{id:"a",name:"A"},{id:"b",name:"B"},{id:"c",name:"C"}];
 const m={status:"finished",homeTeamId:"a",awayTeamId:"b",assists:[{teamId:"a",name:"An",playerId:"p",quantity:2},{teamId:"a",name:"An",playerId:"p",quantity:1},{teamId:"c",name:"C",quantity:9},{teamId:"b",name:"B",quantity:-1}],cards:[{teamId:"b",type:"yellow",quantity:2},{teamId:"c",type:"red",quantity:1}]};
 assert.equal(assistRows(teams,[m,{...m,status:"live"}])[0].assists,3);
 assert.equal(assistRows(teams,[m]).length,1);
 assert.deepEqual(teamDiscipline(teams,[m,{...m,status:"live"}]).map(r=>[r.yellow,r.red]),[[0,0],[2,0],[0,0]]);
});
test("Ảnh và video chỉ cho đường dẫn nội bộ hoặc HTTPS",()=>{
 for(const url of ["javascript:alert(1)","//bad.test/x","https://u:p@bad.test/x","/\\bad.test"," data:image/png,x"])assert.equal(safeMediaUrl(url),"");
 assert.equal(safeMediaUrl("/api/media?id=123"),"/api/media?id=123");
 assert.equal(safeMediaUrl("https://example.org/a.jpg"),"https://example.org/a.jpg");
});
test("Chọn giải quản trị chỉ trong danh sách có quyền",()=>{
 const ts=[{id:"a"},{id:"b"}];
 assert.equal(managedTournamentId(ts,"b","a"),"b");
 assert.equal(managedTournamentId(ts,"other","b"),"b");
 assert.equal(managedTournamentId(ts,"other","other"),"a");
 assert.equal(managedTournamentId([],"other","b"),"");
});
