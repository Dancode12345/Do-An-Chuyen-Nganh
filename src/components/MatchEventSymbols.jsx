import { ArrowUpRight,CornerDownLeft,Clock3 } from "lucide-react";

export function Football({size=17,className=""}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true"><circle cx="12" cy="12" r="10" fill="white" stroke="currentColor" strokeWidth="1.45"/><path d="m12 7 4.7 3.5-1.8 5.5H9.1l-1.8-5.5Z" fill="currentColor"/><path d="m12 7 0-5M16.7 10.5l4.8-1.6M14.9 16l3 4M9.1 16l-3 4M7.3 10.5 2.5 8.9" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="m9 2.5 3 2 3-2m5.6 3.8-.5 3.1 1.7 2.5m-.9 5.3-3 .8-.9 2.8m-9 0-.9-2.8-3-.8M2.2 12l1.7-2.5-.5-3.2" fill="currentColor"/></svg>;
}
export function GoalBalls({count=1,own=false}){
 const n=Number.isSafeInteger(count)&&count>0?count:0,shown=Math.min(n,24);
 return <span className={"match-goal-balls"+(own?" own-goal":"")} aria-label={n+" "+(own?"bàn phản lưới":"bàn thắng")} title={n+" "+(own?"bàn phản lưới":"bàn thắng")}>
   {Array.from({length:shown},(_,i)=><Football key={i} size={15}/>)}
   {n>shown&&<span className="text-xs font-bold">+{n-shown}</span>}
 </span>;
}
export function EventSymbol({kind}){
 return <span className="match-event-symbol" data-kind={kind} aria-hidden="true">
   {kind==="goal"?<Football size={21}/>:kind==="own_goal"?<Football size={21}/>:kind==="assist"?<ArrowUpRight size={20} strokeWidth={2.2}/>:kind==="yellow"||kind==="red"?<i className={"match-card-symbol "+kind}/>:<Clock3 size={17}/>}
 </span>;
}
export function ShirtNumber({number}){
 return <span className="match-shirt-number" aria-label={number!=null?"Số áo "+number:"Chưa rõ số áo"} title="Số áo">{number??"—"}</span>;
}
