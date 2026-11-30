import { useTournament } from "../context/TournamentContext";
import { calculateScorers } from "../utils/standings";

export default function Stats() {
  const { data } = useTournament();

  const topScorers = calculateScorers(data.teams, data.matches).slice(0, 10);
  const topAssists = data.teams.flatMap(team=>team.players.map(player=>({...player,team:team.name}))).filter(p=>p.assists>0).sort((a,b)=>b.assists-a.assists||a.name.localeCompare(b.name,"vi")).slice(0,10);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-6">
      <p className="text-sm font-black uppercase text-pitch">Player Stats</p>
      <h1 className="text-4xl font-black text-navypro">Thống kê cá nhân</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <StatsList title="Vua phá lưới" rows={topScorers} field="goals" suffix="bàn" />
        <StatsList title="Vua kiến tạo" rows={topAssists} field="assists" suffix="kiến tạo" />
      </div>
    </main>
  );
}

function StatsList({ title, rows, field, suffix }) {
  return (
    <section className="rounded border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-2xl font-black text-navypro">{title}</h2>
      <div className="mt-4 grid gap-3">
        {rows.length === 0 && <p className="text-sm text-slate-500">Chưa có dữ liệu được xác nhận.</p>}
        {rows.map((player, index) => (
          <div key={player.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 rounded bg-slate-50 p-3">
            <span className="grid h-9 w-9 place-items-center rounded bg-navypro text-sm font-black text-white">{index + 1}</span>
            <div>
              <p className="font-black text-navypro">{player.name}</p>
              <span className="text-xs font-bold text-slate-500">
                {player.team}
                {player.number != null ? ` · #${player.number}` : ""}
                {player.position ? ` · ${player.position}` : ""}
              </span>
            </div>
            <span className="rounded bg-limeflash px-3 py-1 text-sm font-black text-navypro">{player[field]} {suffix}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
