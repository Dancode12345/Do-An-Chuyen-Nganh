export function registrationState(t) {
  const left = Math.max(0, t.max_teams - t.registered_teams);
  let label = "Đang nhận đội";
  if (t.is_demo || !t.is_published || t.status === "draft") label = "Chưa công bố";
  else if (t.status === "completed") label = "Đã kết thúc";
  else if (t.status === "in_progress") label = "Đang thi đấu";
  else if (t.has_schedule) label = "Đã lập lịch";
  else if (t.status !== "registration" || !t.registration_online) label = "Chưa mở đăng ký online";
  else if (!left) label = "Đã đủ đội";
  const open = label === "Đang nhận đội";
  return { label, left, open, category: t.has_team ? "mine" : open ? "open" : "closed" };
}

export function visibleCoachTournaments(tournaments) {
  return tournaments.filter(t => t.is_published && !t.is_demo && t.status !== "draft"
    && (t.has_team || registrationState(t).open));
}

export function searchKey(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replaceAll("đ","d").trim();
}
