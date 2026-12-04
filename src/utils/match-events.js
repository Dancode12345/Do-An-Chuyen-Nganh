// Display only recorded events; never invent goals, minutes, or disciplinary records.
export function matchEventQuantity(e){return Number.isSafeInteger(e.count)&&e.count>0?e.count:0;}

export function eventMinuteLabel(minute){return Number.isInteger(minute)&&minute>=0?minute+"'":"—";}

export function goalSummaries(events,match){
 const groups=new Map();
 for(const e of events){
  const count=matchEventQuantity(e);
  if(!count||!["goal","own_goal"].includes(e.kind)||![match.homeTeamId,match.awayTeamId].includes(e.teamId))continue;
  const own=e.kind==="own_goal";
  const beneficiary=own?(e.teamId===match.homeTeamId?match.awayTeamId:match.homeTeamId):e.teamId;
  // Legacy rows without an ID are grouped only with a known recorded name and shirt.
  const number=Number.isInteger(e.number)&&e.number>0?e.number:null;
  const name=typeof e.name==="string"&&e.name.trim()?e.name.trim():"Chưa rõ cầu thủ";
  const identity=e.playerId?["id",e.playerId]:number!==null&&e.name?.trim()?["recorded",name,number]:["event",e.key??e.id??groups.size];
  const key=JSON.stringify([beneficiary,e.teamId,e.kind,identity]);
  const group=groups.get(key)||{key,teamId:e.teamId,beneficiaryTeamId:beneficiary,kind:e.kind,name,number,total:0,goals:[]};
  group.total+=count;group.goals.push({key:e.key??e.id??group.goals.length,minute:e.minute,count});groups.set(key,group);
 }
 return [...groups.values()].map(g=>({...g,goals:g.goals.slice().sort((a,b)=>(Number.isInteger(a.minute)?a.minute:Infinity)-(Number.isInteger(b.minute)?b.minute:Infinity))}));
}

export function matchEventMatches(e,filter){return filter==="all"||filter==="goal"&&["goal","own_goal"].includes(e.kind)||filter==="card"&&["yellow","red"].includes(e.kind)||filter==="assist"&&e.kind==="assist";}
