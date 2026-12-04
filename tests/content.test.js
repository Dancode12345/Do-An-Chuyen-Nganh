import test from "node:test";
import assert from "node:assert/strict";
import { mediaUrl,parseNews,parseRule,requireEditableRules,getContent,mutateContent } from "../server/content.mjs";
import { updateTournament } from "../server/tournament-admin.mjs";
const actor={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
const body={title:" Tin mới ",category:"BTC",content:"Thông báo",imageUrl:"",videoUrl:""};
function fake(handler,current={id:"demo",status:"registration"},user=actor){
 const calls=[];
 const client={async query(sql,args=[]){calls.push({sql,args});if(sql.includes("SELECT id,role FROM users"))return {rows:[user]};if(sql.includes("FOR UPDATE OF t"))return {rows:current?[current]:[]};return handler(sql,args);},release(){}};
 return {calls,pool:{connect:async()=>client}};
}
test("Tin tức kiểm tra nội dung và đường dẫn media",()=>{
 assert.equal(parseNews(body).title,"Tin mới");assert.equal(mediaUrl("/gallery/demo.jpg"),"/gallery/demo.jpg");
 for(const v of ["javascript:alert(1)","//evil.test/x","/gallery/../x","https://user:pw@example.com/x"])assert.throws(()=>mediaUrl(v),{status:400});
 assert.throws(()=>parseNews({...body,content:" "}),{status:400});
});
test("Điều lệ kiểm tra thứ tự và khóa khi giải bắt đầu",()=>{
 assert.equal(parseRule({title:"Điều 1",content:"Nội dung",sortOrder:"1"}).sortOrder,1);
 assert.throws(()=>parseRule({title:"Điều 1",content:"Nội dung",sortOrder:-1}),{status:400});
 assert.throws(()=>requireEditableRules("completed"),{status:409});
});
test("Tạo tin nháp và ghi audit trong giao dịch",async()=>{
 const {pool,calls}=fake(sql=>sql.startsWith("INSERT INTO news")?{rows:[{id:"n1"}]}:{rows:[]});
 assert.deepEqual(await mutateContent(pool,actor,{...body,tournamentId:"demo",action:"news_create",isPublished:true}),{id:"n1"});
 assert.match(calls.find(c=>c.sql.startsWith("INSERT INTO news")).sql,/false/);
 assert.ok(calls.some(c=>c.sql.startsWith("INSERT INTO audit_logs")));assert.ok(calls.some(c=>c.sql==="COMMIT"));
});
test("Không đọc hoặc ghi nội dung giải ngoài quyền",async()=>{
 const {pool,calls}=fake(()=>({rows:[]}),null);
 await assert.rejects(getContent(pool,actor,"other"),{status:403});
 await assert.rejects(mutateContent(pool,actor,{...body,tournamentId:"other",action:"news_create"}),{status:403});
 assert.ok(!calls.some(c=>c.sql.startsWith("INSERT INTO news")));
});
test("Không xóa bài đã đăng hoặc chỉnh điều lệ giải đã kết thúc",async()=>{
 const a=fake(sql=>sql.startsWith("SELECT id,is_published")?{rows:[{id:"n",is_published:true}]}:{rows:[]});
 await assert.rejects(mutateContent(a.pool,actor,{tournamentId:"demo",id:"n",action:"news_remove"}),{status:409});
 const b=fake(()=>({rows:[]}),{id:"demo",status:"completed"});
 await assert.rejects(mutateContent(b.pool,actor,{tournamentId:"demo",action:"rule_create",title:"Rule",content:"Text",sortOrder:0}),{status:409});
});
test("Chỉ Admin đánh dấu minh họa giải đã kết thúc và tự động ẩn",async()=>{
 const admin={...actor,role:"admin"};
 await assert.rejects(updateTournament({},actor,{tournamentId:"demo",action:"mark_demo"}),{status:403});
 const a=fake(()=>({rows:[]}),{id:"demo",status:"registration"},admin);
 await assert.rejects(updateTournament(a.pool,admin,{tournamentId:"demo",action:"mark_demo"}),{status:409});
 const b=fake(sql=>sql.startsWith("UPDATE tournaments")?{rows:[{id:"demo",status:"completed",is_demo:true,is_published:false}]}:{rows:[]},{id:"demo",status:"completed"},admin);
 const result=await updateTournament(b.pool,admin,{tournamentId:"demo",action:"mark_demo"});
 assert.equal(result.isDemo,true);assert.equal(result.isPublished,false);
});
