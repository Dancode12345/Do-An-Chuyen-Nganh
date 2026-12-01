import {useState} from "react";
import PlayerLink from "../components/PlayerLink";
import {ArrowLeft,Trophy,Users,CalendarDays,Shield} from "lucide-react";
import HomeMatch,{TeamMark} from "../components/HomeMatch";
import ExportButton from "../components/ExportButton";
import {SearchField,PortalEmpty} from "../components/PortalSection";
import {useTournament} from "../context/TournamentContext";
import {teamProfile,teamAccent} from "../utils/team-profile";
import {normalizeSearch,fixtureKind} from "../utils/match-center";
import {safeMediaUrl} from "../utils/professional";

function PlayerAvatar({player}){
 const url=safeMediaUrl(player.avatarUrl),[failed,setFailed]=useState("");
 if(!url||url===failed)return null;
 return <span className="club-roster-avatar" aria-hidden="true"><img src={url} loading="lazy" decoding="async" alt="" onError={()=>setFailed(url)}/></span>;
}

function PlayerCards({player}){
 const yellow=player.yellowCards??0,red=player.redCards??0;
 return <span className="club-roster-cards">
   <span className="club-roster-card-count" title={"Thẻ vàng: "+yellow}><i className="club-card-symbol yellow" aria-hidden="true"/><span className="sr-only">Thẻ vàng: </span>{yellow}</span>
   <span className="club-roster-card-count" title={"Thẻ đỏ: "+red}><i className="club-card-symbol red" aria-hidden="true"/><span className="sr-only">Thẻ đỏ: </span>{red}</span>
 </span>;
}

export default function TeamDetail({teamId}){
 const {data}=useTournament();
 const [search,setSearch]=useState(""),[position,setPosition]=useState("all"),[view,setView]=useState("players");
 const team=data.teams.find(t=>t.id===teamId);
 if(!team)return <main className="site-container py-12"><PortalEmpty Icon={Shield} title="Không tìm thấy đội bóng" action={<a href="#/teams" className="site-button site-button-secondary">Về danh sách đội</a>}/></main>;
 const p=teamProfile(team,data.matches),byId=new Map(data.teams.map(t=>[t.id,t]));
 const champion=data.tournament.status==="completed"&&data.tournament.championTeamId===team.id;
 const players=(team.players||[]).filter(x=>(position==="all"||x.position===position)&&normalizeSearch(x.name+" "+x.number).includes(normalizeSearch(search))).sort((a,b)=>a.number-b.number);
 const resultName={T:"Thắng",H:"Hòa",B:"Thua"};
 return <main className="club-detail site-container py-6 sm:py-9" style={{"--club-accent":teamAccent(team.color)}}>
  <a href="#/teams" className="club-back inline-flex items-center gap-2 text-sm font-bold text-pitch"><ArrowLeft size={16} aria-hidden="true"/> Tất cả đội bóng</a>
  <section className="club-detail-hero home-hero relative isolate mt-4 overflow-hidden rounded-2xl p-5 text-white sm:p-8">
    <div className="home-field-lines" aria-hidden="true"/>
    <div className="relative">
      <div className="flex flex-wrap items-center gap-5">
        <div className="club-detail-logo"><TeamMark team={team} size="large"/></div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-limeflash">{team.group?"Bảng "+team.group:"Hồ sơ đội"}</p>
          <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-4xl">{team.name}</h1>
          <p className="mt-2 break-words text-sm text-slate-200">{team.shortName&&team.shortName+" · "}{team.status==="withdrawn"?"Đã rút lui":"Đã duyệt"} · {data.tournament.season}</p>
          {champion&&<span className="club-champion mt-3"><Trophy size={16} aria-hidden="true"/> Nhà vô địch</span>}
        </div>
      </div>
      <div className="club-detail-metrics mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {[[p.played,"Trận","played"],[p.won,"Thắng","win"],[p.drawn,"Hòa","draw"],[p.lost,"Thua","loss"],[p.goalsFor,"Bàn thắng","goals"],[p.goalsAgainst,"Bàn thua","against"]].map(([n,label,tone])=><div key={label} data-tone={tone}><strong>{n}</strong><span>{label}</span></div>)}
      </div>
    </div>
  </section>
  <section className="club-form-panel site-surface mt-4 p-4" aria-label="Phong độ gần đây">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-extrabold text-navypro">Phong độ gần đây</h2>
      {p.form.length>0?<div className="flex flex-wrap gap-2">{p.form.map(x=><a key={x.id} href={"#/match/"+encodeURIComponent(x.id)} data-result={x.result} className="club-form-result" aria-label={resultName[x.result]+": xem chi tiết trận"} title={resultName[x.result]}>{x.result}</a>)}</div>:<span className="text-sm text-slate-500">Chưa có kết quả</span>}
    </div>
    <p className="mt-2 text-xs leading-5 text-slate-500">T: Thắng · H: Hòa · B: Thua. Tính thắng luân lưu theo đội thắng đã lưu.</p>
  </section>
  <nav className="club-detail-nav mt-6" aria-label="Nội dung hồ sơ đội">
    <button type="button" aria-pressed={view==="players"} onClick={()=>setView("players")}><Users size={18} aria-hidden="true"/> Đội hình <span>{p.players}</span></button>
    <button type="button" aria-pressed={view==="matches"} onClick={()=>setView("matches")}><CalendarDays size={18} aria-hidden="true"/> Lịch &amp; kết quả <span>{p.matches.length}</span></button>
  </nav>
  {view==="players"?<section className="club-roster-panel site-surface mt-3 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-extrabold text-navypro">Danh sách cầu thủ ({p.players})</h2>
      <ExportButton name={"doi-"+team.id} rows={[["STT","Họ tên","Số áo","Vị trí","Bàn thắng","Kiến tạo","Thẻ vàng","Thẻ đỏ"],...players.map((x,i)=>[i+1,x.name,x.number,x.position,x.goals??0,x.assists??0,x.yellowCards??0,x.redCards??0])]} label="Xuất danh sách"/>
    </div>
    <div className="club-roster-filters mt-4 grid gap-3 sm:grid-cols-2">
      <SearchField label="Tìm cầu thủ" value={search} onChange={setSearch} placeholder="Tên hoặc số áo"/>
      <label className="text-xs font-bold text-slate-600">Vị trí<select className="site-select mt-1.5 w-full" value={position} onChange={e=>setPosition(e.target.value)}><option value="all">Tất cả vị trí</option>{["Thủ môn","Hậu vệ","Tiền vệ","Tiền đạo"].map(x=><option key={x}>{x}</option>)}</select></label>
    </div>
    <p className="mt-3 text-xs text-slate-500" role="status">Hiển thị {players.length}/{p.players} cầu thủ</p>
    {players.length?<div className="mt-4">
      <div className="club-roster-scroll" tabIndex={0} role="region" aria-label="Bảng danh sách cầu thủ, cuộn ngang để xem đầy đủ">
        <table className="club-roster-table">
          <thead><tr>
            <th scope="col">STT</th><th scope="col" className="club-roster-name">Họ và tên</th><th scope="col">Số áo</th><th scope="col">Vị trí</th><th scope="col">Bàn thắng</th><th scope="col">Kiến tạo</th><th scope="col">Thẻ phạt</th>
          </tr></thead>
          <tbody>{players.map((x,i)=><tr key={x.id}>
            <td className="club-roster-index">{i+1}</td>
            <th scope="row" className="club-roster-name"><span className="club-roster-identity"><PlayerAvatar player={x}/><PlayerLink id={x.id} name={x.name}/></span></th>
            <td><span className="club-roster-number">{x.number}</span></td>
            <td className="club-roster-position">{x.position||"Chưa cập nhật"}</td>
            <td className="club-roster-stat" data-zero={!(x.goals??0)}>{x.goals??0}</td>
            <td className="club-roster-stat" data-zero={!(x.assists??0)}>{x.assists??0}</td>
            <td><PlayerCards player={x}/></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><i className="club-card-symbol yellow" aria-hidden="true"/> Thẻ vàng</span>
        <span className="inline-flex items-center gap-1.5"><i className="club-card-symbol red" aria-hidden="true"/> Thẻ đỏ</span>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">Thống kê cộng dồn các sự kiện đã ghi nhận của trận kết thúc. BTC cập nhật trong biên bản trận đấu; 0 là chưa ghi nhận sự kiện tương ứng.</p>
    </div>:<div className="mt-4"><PortalEmpty Icon={Users} title="Chưa có cầu thủ phù hợp" action={search||position!=="all"?<button type="button" onClick={()=>{setSearch("");setPosition("all");}} className="site-button site-button-secondary">Xóa bộ lọc</button>:null}/></div>}
  </section>:<section className="home-competition-grid club-fixtures site-surface mt-3 p-4 sm:p-6">
    <h2 className="mb-4 text-xl font-extrabold text-navypro">Lịch thi đấu &amp; kết quả</h2>
    {p.matches.length?<div className="grid gap-3 md:grid-cols-2">{p.matches.map(m=><HomeMatch key={m.id} match={m} teams={byId} kind={fixtureKind(m)}/>)}</div>:<PortalEmpty Icon={CalendarDays} title="Chưa có trận đấu"/>}
  </section>}
 </main>;
}
