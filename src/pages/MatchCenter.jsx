import { useState } from "react";
import MatchCard from "../components/MatchCard";
import StandingsGroups from "../components/StandingsGroups";
import { useTournament } from "../context/TournamentContext";
import { calculateScorers } from "../utils/standings";

export default function MatchCenter() {
  const [tab, setTab] = useState("matches");
  const { data } = useTournament();
  const rounds = [...new Set(data.matches.map((match) => match.round))];

  const sortedScorers = calculateScorers(data.teams, data.matches).slice(0, 10);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-6">
      <div>
        <p className="text-sm font-black uppercase text-pitch">MATCH CENTER</p>
        <h1 className="text-4xl font-black text-navypro">Trung tâm giải đấu</h1>
        {data.tournament.isDemo && <p className="text-sm font-bold text-amber-600 italic mt-2">⚠️ Dữ liệu mẫu, chưa xác minh đầy đủ.</p>}
      </div>

      {/* THANH CHUYỂN TAB ĐỒNG CẤP */}
      <div className="mt-6 inline-flex rounded border border-slate-200 bg-white p-1 shadow-sm">
        <button 
          onClick={() => setTab("matches")} 
          className={`rounded px-4 py-2 text-sm font-black transition-colors ${tab === "matches" ? "bg-navypro text-white" : "text-slate-600 hover:text-navypro"}`}
        >
          Lịch thi đấu & Kết quả
        </button>
        <button 
          onClick={() => setTab("standings")} 
          className={`rounded px-4 py-2 text-sm font-black transition-colors ${tab === "standings" ? "bg-navypro text-white" : "text-slate-600 hover:text-navypro"}`}
        >
          Bảng xếp hạng
        </button>
        <button 
          onClick={() => setTab("scorers")} 
          className={`rounded px-4 py-2 text-sm font-black transition-colors ${tab === "scorers" ? "bg-navypro text-white" : "text-slate-600 hover:text-navypro"}`}
        >
          Vua phá lưới
        </button>
      </div>

      {/* TAB LỊCH THI ĐẤU */}
      {tab === "matches" && (
        <div className="mt-8 grid gap-8">
          {!rounds.length && <p className="text-slate-500">Chưa có lịch thi đấu.</p>}
          {rounds.map((round) => (
            <section key={round}>
              <h2 className="mb-4 text-2xl font-black text-navypro">{round}</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {data.matches
                  .filter((match) => match.round === round)
                  .map((match) => (
                    <MatchCard key={match.id} match={match} teams={data.teams} />
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === "standings" && <div className="mt-8"><StandingsGroups /></div>}

      {/* TAB VUA PHÁ LƯỚI ĐỘNG */}
      {tab === "scorers" && (
        <div className="mt-8 max-w-3xl w-full space-y-3">
          <h2 className="text-2xl font-black text-navypro mb-4">Danh hiệu chiếc giày vàng</h2>
          
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm w-full">
            <table className="w-full text-left text-sm">
              <thead className="bg-navypro text-xs uppercase text-white">
                <tr>
                  <th className="px-6 py-3.5 text-center w-20">Hạng</th>
                  <th className="px-4 py-3.5">Cầu thủ</th>
                  <th className="px-4 py-3.5">Đội bóng</th>
                  <th className="px-6 py-3.5 text-center w-32">Bàn thắng</th>
                </tr>
              </thead>
              <tbody>
                {sortedScorers.length > 0 ? (
                  sortedScorers.map((player, index) => (
                    <tr 
                      key={player.id} 
                      className="border-t border-slate-100 odd:bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-center font-black">
                        {index === 0 && <span className="text-xl">🥇</span>}
                        {index === 1 && <span className="text-xl">🥈</span>}
                        {index === 2 && <span className="text-xl">🥉</span>}
                        {index > 2 && <span className="text-slate-500">{index + 1}</span>}
                      </td>
                      <td className="px-4 py-4 font-black text-navypro">
                        <div className="flex items-center gap-2">
                          <span className="text-base bg-slate-100 p-1.5 rounded-full">{player.avatar}</span>
                          <div>
                            <div>{player.number != null ? `${player.name} (${player.number})` : player.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-600">
                        {player.team}
                      </td>
                      <td className="px-6 py-4 text-center text-lg font-black text-amber-600 bg-amber-50/25">
                        {player.goals}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-slate-400 font-medium">
                      Chưa có dữ liệu bàn thắng nào được ghi nhận.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}