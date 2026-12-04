export function editorialNewsLayout(articles,{spotlight=true,limit=9}={}){
 const count=Number.isSafeInteger(limit)&&limit>0?limit:9;
 const visible=articles.slice(0,count),lead=spotlight?visible[0]||null:null,briefs=lead?visible.slice(1,4):[];
 return {lead,briefs,cards:visible.slice(lead?1+briefs.length:0),shown:visible.length,hasMore:articles.length>visible.length};
}
