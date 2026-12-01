export function chooseTournamentId(list,preferred){return list.find(t=>t.id===preferred)?.id??list[0]?.id??null;}

export function isTournamentPayload(value,id){
  return !!value&&value.tournament?.id===id&&["groups","teams","matches","news","regulations"].every(k=>Array.isArray(value[k]))&&value.teams.every(t=>Array.isArray(t.players));
}

export async function fetchApi(path,{signal,fetcher=fetch}={}){
  const response=await fetcher(path,{signal,headers:{Accept:"application/json"},cache:"no-store"});
  let body;
  try{body=await response.json();}catch{throw new Error("Máy chủ không trả về dữ liệu JSON hợp lệ.");}
  if(!response.ok||body?.ok!==true)throw new Error(typeof body?.error==="string"?body.error:"Không thể truy xuất dữ liệu.");
  return body.data;
}


export function isTournamentBundle(value){
  if(!value||!Array.isArray(value.tournaments)||!value.tournaments.every(t=>t&&typeof t.id==="string"&&typeof t.name==="string"))return false;
  if(value.tournaments.length===0)return value.selectedId===null&&value.data===null;
  return typeof value.selectedId==="string"&&value.tournaments.some(t=>t.id===value.selectedId)&&isTournamentPayload(value.data,value.selectedId);
}
export async function fetchTournamentBundle(preferred,{signal,fetcher=fetch}={}){
  const query=new URLSearchParams({include:"detail"});
  if(preferred)query.set("preferred",preferred);
  const result=await fetchApi("/api/tournaments?"+query.toString(),{signal,fetcher});
  if(!isTournamentBundle(result))throw new Error("Dữ liệu giải đấu không hợp lệ.");
  return result;
}
