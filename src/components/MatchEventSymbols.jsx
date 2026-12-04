import { ArrowUpRight,CornerDownLeft,Clock3 } from "lucide-react";

// User-supplied football image; cropped for use as a compact icon.
export function Football({size=17,className=""}){
 return <img src="/football-ball.webp" width={size} height={size} alt="" aria-hidden="true" className={className} style={{width:size,height:size,display:"inline-block",objectFit:"contain",borderRadius:"50%",flexShrink:0}}/>;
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
