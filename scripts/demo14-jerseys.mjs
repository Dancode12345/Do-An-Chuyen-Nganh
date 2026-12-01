// Stable fictional shirt numbers; only the known 14-team demo may be renumbered.
export function demoJerseyNumbers(teamId){
 if(teamId==="lq10-11")return [1,4,5,15,6,8,21,7,9,10,19,23,28,27];
 const used=new Set([1]);
 const pools={def:[2,3,4,5,13,15,18,20,23,24,26,27,28,32,44],mid:[6,8,10,14,16,17,18,20,21,23,24,25,26,28,35,40],attack:[7,9,11,17,19,21,22,27,29,30,33,37,45,49],keeper:[12,16,22,25,30,33,35,39]};
 return Array.from({length:14},(_,i)=>{
  const slot=i+1;if(slot===1)return 1;
  const pool=pools[slot===12?"keeper":[2,3,4,13].includes(slot)?"def":[5,6,7,10].includes(slot)?"mid":"attack"].filter(n=>!used.has(n));
  let h=2166136261;
  for(const ch of teamId+"|jersey-v1|"+slot)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
  const n=pool[h%pool.length];used.add(n);return n;
 });
}

export function planDemoJerseys(original,target,rows,events){
 if(rows.length!==original.players.length||target.players.length!==original.players.length)throw Error("Danh sách demo không đúng bộ mẫu; không cập nhật.");
 const expected=new Map(original.players.map(p=>[p.id,p])),next=new Map(target.players.map(p=>[p.id,p])),current=new Map(),changes=[];
 for(const row of rows){
  const before=expected.get(row.id),after=next.get(row.id);
  if(!before||!after||current.has(row.id)||row.team_id!==before.teamId||row.name!==before.name||row.position!==before.position||![before.number,after.number].includes(row.jersey_number))throw Error("Hồ sơ cầu thủ demo đã khác bộ mẫu; không ghi đè: "+row.id);
  current.set(row.id,row);
  if(row.jersey_number!==after.number)changes.push({id:row.id,team_id:row.team_id,name:row.name,old_number:row.jersey_number,new_number:after.number,temp_number:79+before.number});
 }
 for(const event of events){
  const row=current.get(event.player_id);
  if(event.source!=="legacy_demo"||!row||row.team_id!==event.team_id||row.name!==event.recorded_name||row.jersey_number!==event.jersey_number)throw Error("Biên bản không còn khớp bộ demo; không ghi đè.");
 }
 return changes;
}
