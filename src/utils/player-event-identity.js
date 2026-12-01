// Do not assign historical events to a current roster entry by name alone.
export function identity(team,event,sequence){
 const name=String(event.name||"").trim();
 const player=event.playerId?(team.players||[]).find(p=>p.id===event.playerId):null;
 const number=Number.isInteger(event.number)&&event.number>=1&&event.number<=99?event.number:null;
 const key=event.playerId?["player",team.id,event.playerId]:number!==null?["legacy",team.id,name.normalize("NFC").toLocaleLowerCase("vi"),number]:["unresolved",team.id,event.id??null,sequence];
 return {id:JSON.stringify(key),playerId:player?.id??null,teamId:team.id,name:player?.name||name,number:player?.number??number,team:team.name,logo:team.logo,avatarUrl:player?.avatarUrl??null};
}
