import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword,verifyPassword,validPassword,validUsername,normalizeUsername,readSessionToken,sessionCookie,requireSameOrigin,requireAdmin,requireTournamentAccess,getSessionUser,readJson } from "../server/auth.mjs";
import { createAuthHandler } from "../server/auth-http.mjs";
const user={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
test("Mật khẩu được băm scrypt với salt riêng; xác minh đúng và sai",async()=>{
 const p="Example-test-1234!";
 const first=await hashPassword(p),second=await hashPassword(p);
 assert.notEqual(first,second);assert.ok(!first.includes(p));
 assert.equal(await verifyPassword(p,first),true);assert.equal(await verifyPassword("incorrect",first),false);
 assert.equal(await verifyPassword(p,null),false);
});
test("Kiểm tra tên tài khoản, độ dài mật khẩu",()=>{
 assert.equal(normalizeUsername(" BTC_01 "),"btc_01");assert.equal(validUsername("BTC_01"),true);assert.equal(validUsername("bad name"),false);
 assert.equal(validPassword("short"),false);assert.equal(validPassword("long-enough-123"),true);
});
test("Cookie có HttpOnly, SameSite và Secure khi không phải local",()=>{
 const req={headers:{host:"example.com"}},token="a".repeat(43);
 const cookie=sessionCookie(req,token);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert.match(cookie,/; Secure/);
 assert.match(sessionCookie(req,"",0),/Max-Age=0/);
 assert.equal(readSessionToken({headers:{cookie:"football_session="+token}}),token);
 assert.equal(readSessionToken({headers:{cookie:"football_session=wrong"}}),null);
 assert.equal(readSessionToken({headers:{cookie:"football_session="+token+"; football_session="+token}}),null);
});
test("Chặn nguồn cross-site và body không phải JSON",async()=>{
 assert.throws(()=>requireSameOrigin({headers:{host:"example.com",origin:"https://evil.example"}}),{status:403});
 assert.throws(()=>requireSameOrigin({headers:{"sec-fetch-site":"cross-site"}}),{status:403});
 await assert.rejects(readJson({headers:{"content-type":"text/plain"},body:"{}"}),{status:415});
 const body=await readJson({headers:{"content-type":"application/json"},body:{action:"logout"}});assert.equal(body.action,"logout");
});
test("BTC không có quyền Admin hoặc giải chưa được phân công",async()=>{
 assert.throws(()=>requireAdmin(user),{status:403});
 assert.doesNotThrow(()=>requireAdmin({role:"admin"}));
 await assert.rejects(requireTournamentAccess({query:async()=>({rows:[]})},user,"other"),{status:403});
 const grant=await requireTournamentAccess({query:async(sql,args)=>{assert.deepEqual(args,["demo","btc",user.id]);return {rows:[{id:"demo"}]};}},user,"demo");
 assert.equal(grant.id,"demo");
});
test("Phiên đăng nhập kiểm tra hash token, hạn và trạng thái tài khoản",async()=>{
 const token="a".repeat(43);
 const req={headers:{cookie:"football_session="+token}};
 const u=await getSessionUser({query:async(sql,args)=>{assert.match(sql,/expires_at>now/);assert.match(sql,/is_active=true/);assert.equal(args[0].length,64);assert.notEqual(args[0],token);return {rows:[{id:user.id,role:"btc",username:"btc",display_name:"BTC",password_hash:"never expose"}]};}},req);
 assert.deepEqual(u,{id:user.id,username:"btc",displayName:"BTC",role:"btc"});
 assert.equal(await getSessionUser({query:async()=>({rows:[]})},req),null);
});
test("API quản trị từ chối truy cập không có phiên",async()=>{
 let body;const res={setHeader(){},end(v){body=JSON.parse(v);}};
 await createAuthHandler("manage",()=>({}))({method:"GET",url:"/api/manage",headers:{}},res);
 assert.equal(res.statusCode,401);assert.equal(body.ok,false);
});
test("API quản trị từ chối BTC tạo tài khoản",async()=>{
 let body;const res={setHeader(){},end(v){body=JSON.parse(v);}};
 const pool={query:async()=>({rows:[{id:user.id,username:"btc",display_name:"BTC",role:"btc"}]})};
 await createAuthHandler("manage",()=>pool)({method:"POST",url:"/api/manage?resource=users",headers:{cookie:"football_session="+"a".repeat(43),"content-type":"application/json"},body:{}},res);
 assert.equal(res.statusCode,403);assert.equal(body.ok,false);
});
