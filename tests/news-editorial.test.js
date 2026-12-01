import test from "node:test";
import assert from "node:assert/strict";
import {editorialNewsLayout} from "../src/utils/news-editorial.js";
test("Tin nổi bật, tin mới và danh sách không trùng bài; phân trang nhất quán",()=>{
 for(let n=0;n<=25;n++)for(const spotlight of [true,false])for(const limit of [1,3,9,18]){
  const source=Array.from({length:n},(_,i)=>({id:String(i)}));
  const out=editorialNewsLayout(source,{spotlight,limit});
  assert.deepEqual([...(out.lead?[out.lead]:[]),...out.briefs,...out.cards],source.slice(0,limit));
  assert.equal(out.hasMore,n>limit);assert.equal(out.shown,Math.min(n,limit));
  if(!spotlight){assert.equal(out.lead,null);assert.equal(out.briefs.length,0);}
 }
});
