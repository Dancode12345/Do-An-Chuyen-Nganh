// Sample data only. Never imported by the website or run at deploy time.
const e=(team,number,kind,minute)=>({team,number,kind,minute});
const f=(stage,home,away,homeScore,awayScore,referee,events,extra={})=>({stage,home,away,homeScore,awayScore,referee,events,...extra});
export const mini6Fixtures=[
 f("group","TN","HS",0,3,"trongtai01",[e("HS",9,"goal",7),e("HS",8,"assist",7),e("TN",4,"yellow",13),e("HS",9,"goal",18),e("HS",6,"assist",18),e("HS",8,"goal",32),e("HS",9,"assist",32)]),
 f("group","HS","SV",2,0,"trongtai01",[e("HS",9,"goal",10),e("HS",8,"assist",10),e("SV",4,"yellow",19),e("HS",9,"goal",27),e("HS",6,"assist",27)]),
 f("group","HSS","DK",1,2,"trongtai02",[e("DK",9,"goal",6),e("DK",8,"assist",6),e("HSS",9,"goal",17),e("HSS",8,"assist",17),e("DK",4,"yellow",26),e("DK",8,"goal",34),e("DK",9,"assist",34)]),
 f("group","DK","ST",3,0,"trongtai02",[e("DK",9,"goal",8),e("DK",8,"assist",8),e("ST",4,"yellow",15),e("DK",9,"goal",21),e("DK",6,"assist",21),e("ST",6,"red",30),e("DK",8,"goal",36),e("DK",9,"assist",36)]),
 f("group","ST","HSS",0,2,"trongtai02",[e("HSS",9,"goal",11),e("HSS",8,"assist",11),e("ST",8,"yellow",20),e("HSS",8,"goal",31),e("HSS",9,"assist",31)]),
 f("knockout","HS","HSS",2,1,"trongtai01",[e("HS",9,"goal",8),e("HS",8,"assist",8),e("HSS",9,"goal",22),e("HSS",8,"assist",22),e("HS",4,"yellow",26),e("HS",8,"goal",31),e("HS",9,"assist",31)],{round:"Bán kết"}),
 f("knockout","DK","SV",1,0,"trongtai02",[e("SV",6,"yellow",13),e("DK",9,"goal",24),e("DK",8,"assist",24)],{round:"Bán kết"}),
 f("knockout","HS","DK",1,1,"trongtai01",[e("HS",9,"goal",12),e("HS",8,"assist",12),e("DK",4,"yellow",20),e("DK",9,"goal",29),e("DK",8,"assist",29),e("HS",4,"yellow",35)],{round:"Chung kết",homePenalties:3,awayPenalties:2,pending:true})
];
export const mini6Note="Dữ liệu mô phỏng phục vụ kiểm thử đồ án, không phải kết quả thi đấu thật.";
export function pairMatches(f,home,away){return (f.home===home&&f.away===away)||(f.home===away&&f.away===home);}
export function orientScores(f,home,away){
 if(!pairMatches(f,home,away))throw Error("Cặp đấu không khớp dữ liệu mẫu.");
 const reverse=f.home!==home;
 return {homeScore:reverse?f.awayScore:f.homeScore,awayScore:reverse?f.homeScore:f.awayScore,homePenalties:(reverse?f.awayPenalties:f.homePenalties)??null,awayPenalties:(reverse?f.homePenalties:f.awayPenalties)??null};
}
