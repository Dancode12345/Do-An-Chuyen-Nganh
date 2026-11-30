import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { initialTournamentData } from "../data/mockData";
import { calculateStandings, getNextMatch, validateMatchResult } from "../utils/standings";

const STORAGE_KEY = "he-thong-quan-ly-giai-bong-da:v2";
const TournamentContext = createContext(null);

const readStoredData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw);
      if (stored?.tournament && ["teams","matches","news","regulations"].every(key => Array.isArray(stored[key])) && stored.teams.every(team => Array.isArray(team.players))) return stored;
    }
  } catch (error) {
    console.warn("Không thể đọc dữ liệu thử nghiệm:", error);
  }
  return initialTournamentData;
};
export function TournamentProvider({ children }) {
  const [data, setData] = useState(readStoredData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn("Không thể lưu dữ liệu thử nghiệm:", error);
    }
  }, [data]);

  const standings = useMemo(() => calculateStandings(data.teams, data.matches), [data.teams, data.matches]);
  const nextMatch = useMemo(() => getNextMatch(data.matches), [data.matches]);

  const updateMatch = (matchId, payload) => {
    const result = validateMatchResult(payload);
    if (!result || !data.matches.some(match => match.id === matchId)) return false;
    setData((current) => ({
      ...current,
      matches: current.matches.map((match) =>
        match.id === matchId
          ? {
              ...match,
              ...result
            }
          : match
      )
    }));
    return true;
  };

  const addNews = (article) => {
    setData((current) => ({
      ...current,
      news: [
        {
          id: `n-${Date.now()}`,
          category: "BTC",
          createdAt: new Date().toISOString().slice(0, 10),
          ...article
        },
        ...current.news
      ]
    }));
  };

  const addTeam = (team) => {
    setData((current) => ({
      ...current,
      teams: [
        ...current.teams,
        {
          id: team.shortName.toLowerCase().replace(/\s+/g, "-"),
          logo: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=400&q=80",
          color: "#17A964",
          players: [],
          ...team,
          logo: team.logo.trim() || "/logodoi/BTT.jpg"
        }
      ]
    }));
  };

  const addPlayer = (teamId, player) => {
    setData((current) => ({
      ...current,
      teams: current.teams.map((team) =>
        team.id === teamId
          ? {
              ...team,
              players: [
                ...team.players,
                {
                  id: `p-${Date.now()}`,
                  goals: 0,
                  assists: 0,
                  ...player,
                  number: Number(player.number)
                }
              ]
            }
          : team
      )
    }));
  };

  const updatePlayerStats = (teamId, playerId, stats) => {
    setData((current) => ({
      ...current,
      teams: current.teams.map((team) =>
        team.id === teamId
          ? {
              ...team,
              players: team.players.map((player) =>
                player.id === playerId
                  ? {
                      ...player,
                      goals: Math.max(0, Number(stats.goals)),
                      assists: Math.max(0, Number(stats.assists))
                    }
                  : player
              )
            }
          : team
      )
    }));
  };

  const resetData = () => setData(initialTournamentData);

  const value = {
    data,
    standings,
    nextMatch,
    updateMatch,
    addNews,
    addTeam,
    addPlayer,
    updatePlayerStats,
    resetData
  };

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
}

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) throw new Error("useTournament must be used inside TournamentProvider");
  return context;
};
