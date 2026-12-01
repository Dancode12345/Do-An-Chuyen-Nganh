import {TeamMark} from "./HomeMatch";
import {Football,ShirtNumber} from "./MatchEventSymbols";
import "../scorer-table.css";
export default function ScorerTable({rows,field="goals",maximum}){
 return <div className="scorer-scroll" role="region" tabIndex={0} aria-label="Bảng thành tích cầu thủ"><table className="scorer-table"><thead><tr><th scope="col">Hạng</th><th scope="col">Cầu thủ</th><th scope="col">Số áo</th><th scope="col">Đội bóng</th><th scope="col">{field==="goals"?"Bàn thắng":"Kiến tạo"}</th></tr></thead><tbody>{rows.map(p=><tr key={p.id} data-leader={p.rank===1?"true":undefined}><td><span className="scorer-rank" data-rank={p.rank}>{p.rank}</span></td><th scope="row">{p.name}</th><td><ShirtNumber number={p.number}/></td><td>{p.teamId?<a className="scorer-team" href={"#/teams/"+encodeURIComponent(p.teamId)}><TeamMark team={{logo:p.logo}} size="small"/>{p.team}</a>:p.team}</td><td><div className="scorer-value">{field==="goals"&&<Football size={20}/>}<strong>{p[field]}</strong></div><div className="scorer-bar" aria-hidden="true"><i style={{width:100*p[field]/Math.max(1,maximum||p[field])+"%"}}/></div></td></tr>)}</tbody></table></div>;
}
