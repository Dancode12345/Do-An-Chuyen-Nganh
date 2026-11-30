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
