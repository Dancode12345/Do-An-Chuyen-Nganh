import test from "node:test";
import assert from "node:assert/strict";
import {mediaId,decodeImage,assertMediaAccess} from "../server/media.mjs";
test("Đường dẫn ảnh chỉ nhận UUID nội bộ",()=>{
 const id="11111111-1111-4111-8111-111111111111";
 assert.equal(mediaId("/api/media?id="+id),id);
 assert.equal(mediaId("/api/media?id="+id+"&x=1"),null);
});
test("Từ chối SVG, ảnh sai định dạng và quá dung lượng",()=>{
 for(const v of ["",Buffer.from("<svg/>").toString("base64"),"A".repeat(245764)])assert.throws(()=>decodeImage(v),{status:400});
});
test("Không sử dụng ảnh của giải khác",async()=>{
 await assert.rejects(assertMediaAccess({query:async()=>({rowCount:0})},"a","/api/media?id=11111111-1111-4111-8111-111111111111"),{status:400});
});
