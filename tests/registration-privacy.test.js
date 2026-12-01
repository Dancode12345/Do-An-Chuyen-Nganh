import test from "node:test";
import assert from "node:assert/strict";
import {buildTournamentPayload} from "../server/tournament-payload.mjs";
test("Payload công khai không trả liên hệ đại diện hoặc đơn vị đăng ký",()=>{
 const data=buildTournamentPayload({tournament:{id:"t"},teams:[{id:"a",name:"A",status:"approved",representative_name:"Private",contact_phone:"0901234567",contact_email:"private@example.test",affiliation:"Private unit"}]});
 const json=JSON.stringify(data);
 for(const secret of ["Private","0901234567","private@example.test"])assert.ok(!json.includes(secret));
});
