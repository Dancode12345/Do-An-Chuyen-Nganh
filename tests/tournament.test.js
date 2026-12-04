import test from "node:test";
import assert from "node:assert/strict";
import { calculateStandings, calculateScorers, validateMatchResult, getNextMatch } from "../src/utils/standings.js";
import { initialTournamentData } from "../src/data/mockData.js";

const teams = [{ id: "a", name: "A", group: "A" }, { id: "b", name: "B", group: "A" }, { id: "c", name: "C", group: "B" }];
const match = { stage: "group", status: "finished", homeTeamId: "a", awayTeamId: "b", homeScore: 2, awayScore: 1 };

test("Bảng xếp hạng chỉ tính trận vòng bảng hợp lệ", () => {
  const rows = calculateStandings(teams, [match, { ...match, stage: "knockout", homeScore: 5 }, { ...match, homeScore: null }, { ...match, awayTeamId: "c" }]);
  assert.equal(rows.find(r => r.id === "a").points, 3);
  assert.equal(rows.find(r => r.id === "a").played, 1);
  assert.equal(rows.find(r => r.id === "b").goalsFor, 1);
  assert.equal(rows.find(r => r.id === "c").played, 0);
});
test("Trận hòa 0-0 hợp lệ; tỷ số trống, âm hoặc thập phân bị từ chối", () => {
  assert.deepEqual(validateMatchResult({ status: "finished", homeScore: "0", awayScore: "0" }), { status: "finished", homeScore: 0, awayScore: 0 });
  for (const homeScore of ["", null, "-1", "1.5", "NaN"]) assert.equal(validateMatchResult({ status: "finished", homeScore, awayScore: 0 }), null);
  assert.deepEqual(validateMatchResult({ status: "scheduled", homeScore: 4, awayScore: 2 }), { status: "scheduled", homeScore: null, awayScore: null });
});
test("Vua phá lưới không tính bàn phản lưới hoặc trận chưa kết thúc", () => {
  const scorers = calculateScorers(teams, [{ ...match, scorers: [{ name: "Test", teamId: "a", goals: 2 }, { name: "Own", teamId: "a", goalType: "OG" }, { name: "Own2", teamId: "b", goalType: "Phản lưới" }] }, { ...match, status: "scheduled", scorers: [{ name: "Test", teamId: "a", goals: 3 }] }]);
  assert.equal(scorers.length, 1);
  assert.equal(scorers[0].goals, 2);
});
test("Không xem trận đã quá giờ là trận sắp diễn ra", () => {
  assert.equal(getNextMatch([{ status: "scheduled", kickoff: "2020-01-01" }], new Date("2026-11-30")), undefined);
});
test("Dữ liệu mẫu có mã duy nhất, đủ 20 trận vòng bảng và 2 bán kết", () => {
  const { teams, matches, news } = initialTournamentData;
  assert.equal(teams.length, 10);
  assert.equal(matches.filter(m => m.stage === "group").length, 20);
  assert.equal(matches.filter(m => m.stage === "knockout").length, 2);
  for (const items of [teams, matches, news]) assert.equal(new Set(items.map(x => x.id)).size, items.length);
  for (const m of matches.filter(m => m.stage === "group")) {
    assert.equal(teams.find(t => t.id === m.homeTeamId).group, teams.find(t => t.id === m.awayTeamId).group);
  }
});
