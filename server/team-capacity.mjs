import { HttpError } from "./auth.mjs";

export function parseMaxTeams(value = 32) {
  if (!Number.isInteger(value) || value < 2 || value > 32)
    throw new HttpError(400, "Số đội tối đa phải là số nguyên từ 2 đến 32.");
  return value;
}

export function requireFreeSlot(tournament, active) {
  if (active >= (tournament.max_teams ?? 32))
    throw new HttpError(409, "Giải đã đủ đội đăng ký. Vui lòng liên hệ BTC.");
}

// Writers hold the tournament row lock before counting, including re-submissions.
export async function countSlots(client, id) {
  const { rows: [row] } = await client.query(
    "SELECT count(*)::int AS used FROM teams WHERE tournament_id=$1 AND status IN ('pending','approved')", [id]
  );
  return row.used;
}

export async function checkTransition(client, tournament, before, after) {
  const holdsSlot = status => ["pending", "approved"].includes(status);
  if (!holdsSlot(before) && holdsSlot(after))
    requireFreeSlot(tournament, await countSlots(client, tournament.id));
}
