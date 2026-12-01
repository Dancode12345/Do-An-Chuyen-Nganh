import { normalizeSearch } from "./match-center.js";

export function matchesText(query,...values){
 const tokens=normalizeSearch(query).split(" ").filter(Boolean);
 const text=normalizeSearch(values.filter(v=>v!=null).join(" "));
 return tokens.every(t=>text.includes(t));
}

export function filterArticles(articles,{query="",category="",order="new"}={}){
 return articles.filter(a=>(!category||a.category===category)&&matchesText(query,a.title,a.category,a.content)).sort((a,b)=>{
 const cmp=String(a.createdAt||"").localeCompare(String(b.createdAt||""));
 return (order==="old"?cmp:-cmp)||String(a.id).localeCompare(String(b.id));
 });
}

export function rankMetric(rows,field){
 const result=rows.filter(p=>Number.isSafeInteger(p[field])&&p[field]>0).sort((a,b)=>b[field]-a[field]||a.name.localeCompare(b.name,"vi")||String(a.id).localeCompare(String(b.id)));
 let rank=0;
 return result.map((row,i)=>{if(i===0||row[field]!==result[i-1][field])rank=i+1;return {...row,rank};});
}

export function assistRows(teams,matches){
 const byTeam=new Map(teams.map(t=>[t.id,t])),rows=new Map();
 for(const m of matches){
 if(m.status!=="finished")continue;
 for(const e of m.assists||[]){
 const name=String(e.name||"").trim(),team=byTeam.get(e.teamId),quantity=e.quantity??1;
 if(!team||![m.homeTeamId,m.awayTeamId].includes(e.teamId)||!name||!Number.isSafeInteger(quantity)||quantity<=0)continue;
 if(!e.playerId&&name.includes("Cầu thủ"))continue;
 const id=JSON.stringify([e.teamId,e.playerId||name.normalize("NFC").toLocaleLowerCase("vi")]);
 const player=e.playerId?(team.players||[]).find(p=>p.id===e.playerId):null;
 const row=rows.get(id)||{id,playerId:e.playerId??null,teamId:team.id,name:player?.name||name,team:team.name,logo:team.logo,avatarUrl:player?.avatarUrl??null,number:player?.number??e.number??null,assists:0};
 row.assists+=quantity;rows.set(id,row);
 }}
 return [...rows.values()];
}

export function teamDiscipline(teams,matches){
 const rows=new Map(teams.map(t=>[t.id,{id:t.id,name:t.name,yellow:0,red:0}]));
 for(const m of matches){
 if(m.status!=="finished")continue;
 for(const e of m.cards||[]){
 const row=rows.get(e.teamId),q=e.quantity??1;
 if(row&&[m.homeTeamId,m.awayTeamId].includes(e.teamId)&&["yellow","red"].includes(e.type)&&Number.isSafeInteger(q)&&q>0)row[e.type]+=q;
 }}
 return [...rows.values()];
}

export function safeMediaUrl(value){
 if(typeof value!=="string"||value!==value.trim()||/[\u0000-\u0020\\]/.test(value))return "";
 if(/^\/(?!\/)/.test(value))return value;
 try{const url=new URL(value);if(url.protocol==="https:"&&!url.username&&!url.password)return value;}catch{}
 return "";
}

export function managedTournamentId(tournaments,requested,publicId){
 return [requested,publicId].find(id=>id&&tournaments.some(t=>t.id===id))||tournaments[0]?.id||"";
}
