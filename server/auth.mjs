import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const SESSION_SECONDS = 8 * 60 * 60;
const COOKIE = "football_session";
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const keyHash = value => createHash("sha256").update(value).digest("hex");

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function normalizeUsername(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}
export function validUsername(value) {
  return /^[a-z0-9_.-]{3,40}$/.test(normalizeUsername(value));
}
export function validPassword(value) {
  return typeof value === "string" && value.length >= 12 && value.length <= 128 && Buffer.byteLength(value,"utf8") <= 512;
}
export async function hashPassword(password) {
  if (!validPassword(password)) throw new HttpError(400, "Mật khẩu phải dài từ 12 đến 128 ký tự.");
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64, SCRYPT_OPTIONS);
  return "scrypt$"+salt.toString("hex")+"$"+key.toString("hex");
}
export async function verifyPassword(password, encoded) {
  if (typeof password !== "string" || password.length > 128 || Buffer.byteLength(password,"utf8") > 512) return false;
  const parts = typeof encoded === "string" ? encoded.split("$") : [];
  const valid = parts.length===3 && parts[0]==="scrypt" && /^[0-9a-f]{32}$/.test(parts[1]) && /^[0-9a-f]{128}$/.test(parts[2]);
  const salt = valid ? Buffer.from(parts[1],"hex") : Buffer.alloc(16);
  const expected = valid ? Buffer.from(parts[2],"hex") : Buffer.alloc(64);
  const actual = await derive(password, salt, 64, SCRYPT_OPTIONS);
  return timingSafeEqual(actual,expected) && valid;
}
export function readSessionToken(req) {
  const cookie = req.headers?.cookie;
  if (typeof cookie !== "string") return null;
  const matches = cookie.split(";").map(v=>v.trim()).filter(v=>v.startsWith(COOKIE+"="));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(COOKIE.length+1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
function localRequest(req) {
  return !process.env.VERCEL && !process.env.RENDER && /^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(String(req.headers?.host||""));
}
export function sessionCookie(req, token, age=SESSION_SECONDS) {
  return COOKIE+"="+token+"; Path=/api; HttpOnly; SameSite=Strict; Max-Age="+age+(localRequest(req)?"":"; Secure");
}
export function requireSameOrigin(req) {
  if (req.headers?.["sec-fetch-site"] === "cross-site") throw new HttpError(403,"Yêu cầu không hợp lệ.");
  const origin=req.headers?.origin;
  if (origin===undefined) return; // JSON-only writes; non-browser tools may omit Origin.
  const host=String(req.headers?.host||"");
  const allowed=localRequest(req)
    ? new Set(["http://127.0.0.1:5173","http://localhost:5173","http://"+host])
    : new Set(["https://"+host]);
  if(typeof origin!=="string" || !allowed.has(origin)) throw new HttpError(403,"Nguồn yêu cầu không hợp lệ.");
}
export async function readJson(req,maxBytes=16384) {
  requireSameOrigin(req);
  if (!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.["content-type"]||""))) throw new HttpError(415,"Chỉ chấp nhận application/json.");
  if(Number(req.headers?.["content-length"]||0)>maxBytes) throw new HttpError(413,"Dữ liệu quá lớn.");
  let body=req.body;
  try {
    if(body===undefined) {
      const chunks=[];let size=0;
      for await (const chunk of req) {
        const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
        size+=buf.length;
        if(size>maxBytes)throw new HttpError(413,"Dữ liệu quá lớn.");
        chunks.push(buf);
      }
      body=Buffer.concat(chunks).toString("utf8");
    }
    if(Buffer.isBuffer(body))body=body.toString("utf8");
    if(typeof body==="string") {
      if(Buffer.byteLength(body)>maxBytes)throw new HttpError(413,"Dữ liệu quá lớn.");
      body=JSON.parse(body);
    }
    if(!body||typeof body!=="object"||Array.isArray(body))throw new HttpError(400,"Dữ liệu JSON không hợp lệ.");
    if(Buffer.byteLength(JSON.stringify(body))>maxBytes)throw new HttpError(413,"Dữ liệu quá lớn.");
    return body;
  }catch(error){
    if(error instanceof HttpError)throw error;
    throw new HttpError(400,"Dữ liệu JSON không hợp lệ.");
  }
}
export function publicUser(row) {
  return {id:row.id,username:row.username,displayName:row.display_name,role:row.role,...(row.must_change_password?{mustChangePassword:true}:{})};
}
export async function getSessionUser(pool,req) {
  const token=readSessionToken(req);
  if(!token)return null;
  const {rows}=await pool.query(
    "SELECT u.id,u.username,u.display_name,u.role,COALESCE((to_jsonb(u)->>'must_change_password')::boolean,false) AS must_change_password FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.is_active=true",
    [keyHash(token)]
  );
  return rows[0]?publicUser(rows[0]):null;
}
export async function requireUser(pool,req,{allowPasswordChange=false}={}) {
  const user=await getSessionUser(pool,req);
  if(!user)throw new HttpError(401,"Vui lòng đăng nhập.");
  if(user.mustChangePassword&&!allowPasswordChange)throw new HttpError(403,"Cần đổi mật khẩu tạm trước khi sử dụng hệ thống.");
  return user;
}
export function requireAdmin(user) {
  if(user.role!=="admin")throw new HttpError(403,"Chỉ quản trị viên được thực hiện thao tác này.");
}
export function requireManager(user){
  if(!["admin","btc"].includes(user?.role)||user.mustChangePassword)throw new HttpError(403,"Chỉ Admin hoặc BTC được quản lý giải.");
}
export async function requireTournamentAccess(pool,user,tournamentId) {
  requireManager(user);
  if(typeof tournamentId!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(tournamentId))throw new HttpError(400,"Mã giải đấu không hợp lệ.");
  const {rows}=await pool.query("SELECT id FROM tournaments t WHERE t.id=$1 AND ($2::text='admin' OR EXISTS (SELECT 1 FROM tournament_memberships m WHERE m.tournament_id=t.id AND m.user_id=$3::uuid))",[tournamentId,user.role,user.id]);
  if(!rows.length)throw new HttpError(403,"Bạn không có quyền quản lý giải đấu này.");
  return rows[0];
}
async function consumeLoginLimit(pool,key,limit){
  const {rows}=await pool.query(
    "INSERT INTO auth_login_limits(key_hash,attempts,expires_at) VALUES($1,1,now()+interval '15 minutes') ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN auth_login_limits.expires_at<=now() THEN 1 ELSE LEAST(auth_login_limits.attempts+1,1000000) END, expires_at=CASE WHEN auth_login_limits.expires_at<=now() THEN now()+interval '15 minutes' ELSE auth_login_limits.expires_at END RETURNING attempts",
    [keyHash(key)]
  );
  if(rows[0].attempts>limit)throw new HttpError(429,"Quá nhiều lần thử đăng nhập. Hãy thử lại sau 15 phút.");
}
export async function login(pool,req,body) {
  const username=normalizeUsername(body.username);
  const password=body.password;
  if(!validUsername(username)||typeof password!=="string"||!password.length||password.length>128||Buffer.byteLength(password,"utf8")>512)throw new HttpError(400,"Tên đăng nhập hoặc mật khẩu không hợp lệ.");
  // Use platform-supplied IP on Vercel; local proxy shares loopback.
  const ip=process.env.VERCEL?String(req.headers?.["x-vercel-forwarded-for"]||req.socket?.remoteAddress||"unknown").split(",")[0].trim():String(req.socket?.remoteAddress||"local");
  await consumeLoginLimit(pool,"ip:"+ip,60);
  await consumeLoginLimit(pool,"user:"+username,10);
  const {rows}=await pool.query("SELECT id,username,display_name,role,password_hash,is_active,COALESCE((to_jsonb(users)->>'must_change_password')::boolean,false) AS must_change_password FROM users WHERE lower(username)=$1",[username]);
  const row=rows[0];
  const verified=await verifyPassword(password,row?.password_hash);
  if(!verified||!row?.is_active)throw new HttpError(401,"Tên đăng nhập hoặc mật khẩu không đúng.");
  const oldToken=readSessionToken(req);
  const token=randomBytes(32).toString("base64url");
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    // Lock the account while issuing a session; account suspension uses the same row lock.
    const active=await client.query("SELECT id,password_hash,COALESCE((to_jsonb(users)->>'must_change_password')::boolean,false) AS must_change_password FROM users WHERE id=$1 AND is_active=true FOR UPDATE",[row.id]);
    if(!active.rowCount||active.rows[0].password_hash!==row.password_hash)throw new HttpError(401,"Tài khoản hoặc mật khẩu đã thay đổi. Vui lòng đăng nhập lại.");
    row.must_change_password=active.rows[0].must_change_password;
    if(oldToken)await client.query("DELETE FROM user_sessions WHERE token_hash=$1",[keyHash(oldToken)]);
    await client.query("DELETE FROM user_sessions WHERE user_id=$1 AND expires_at<=now()",[row.id]);
    await client.query("INSERT INTO user_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+($3::int * interval '1 second'))",[keyHash(token),row.id,SESSION_SECONDS]);
    await client.query("COMMIT");
  }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}finally{client.release();}
  return {user:publicUser(row),token};
}
export async function logout(pool,req) {
  const token=readSessionToken(req);
  if(token)await pool.query("DELETE FROM user_sessions WHERE token_hash=$1",[keyHash(token)]);
}

export async function changePassword(pool,req,body){
  const user=await requireUser(pool,req,{allowPasswordChange:true});
  if(!validPassword(body.newPassword)||body.newPassword===body.currentPassword)throw new HttpError(400,"Mật khẩu mới phải khác mật khẩu cũ và dài 12–128 ký tự.");
  const next=await hashPassword(body.newPassword),token=readSessionToken(req);
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const {rows:[row]}=await client.query("SELECT id,password_hash FROM users WHERE id=$1 AND is_active=true FOR UPDATE",[user.id]);
    const {rows:[session]}=await client.query("SELECT user_id FROM user_sessions WHERE token_hash=$1 AND user_id=$2 AND expires_at>now()",[keyHash(token),user.id]);
    if(!row||!session)throw new HttpError(401,"Phiên đăng nhập đã hết hạn.");
    if(!await verifyPassword(body.currentPassword,row.password_hash))throw new HttpError(400,"Mật khẩu hiện tại không đúng.");
    const {rows:[schema]}=await client.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='users' AND column_name='must_change_password') AS ready");
    if(schema.ready)await client.query("UPDATE users SET password_hash=$2,must_change_password=false WHERE id=$1",[user.id,next]);
    else await client.query("UPDATE users SET password_hash=$2 WHERE id=$1",[user.id,next]);
    await client.query("DELETE FROM user_sessions WHERE user_id=$1",[user.id]);
    await client.query("INSERT INTO audit_logs(user_id,action,entity_id) VALUES($1,'user.password_change',$2)",[user.id,user.id]);
    await client.query("COMMIT");
    return null;
  }catch(e){await client.query("ROLLBACK").catch(()=>{});throw e;}finally{client.release();}
}
