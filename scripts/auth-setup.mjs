import { createPool } from "../server/db.mjs";
import { validUsername,normalizeUsername,validPassword,hashPassword } from "../server/auth.mjs";
const username=normalizeUsername(process.env.ADMIN_USERNAME||"admin");
const displayName=(process.env.ADMIN_DISPLAY_NAME||"Quản trị viên").trim();
const password=process.env.ADMIN_PASSWORD;
if(!validUsername(username)||!displayName||displayName.length>100||!validPassword(password)){
  console.error("Cần ADMIN_USERNAME hợp lệ và ADMIN_PASSWORD từ 12–128 ký tự. Không dùng mật khẩu mặc định.");
  process.exitCode=1;
}else{
  const pool=createPool();
  try{
    const existing=await pool.query("SELECT role FROM users WHERE lower(username)=$1",[username]);
    if(existing.rowCount){
      if(existing.rows[0].role!=="admin")throw new Error("Tên đăng nhập đã được dùng cho tài khoản khác.");
      console.log("Admin đã tồn tại. Không thay đổi mật khẩu hay quyền.");
    }else{
      const hash=await hashPassword(password);
      const result=await pool.query("INSERT INTO users(username,display_name,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT DO NOTHING RETURNING username",[username,displayName,hash]);
      if(!result.rowCount)throw new Error("Tài khoản đã được tạo bởi tiến trình khác. Hãy kiểm tra lại.");
      console.log("Đã tạo Admin:",result.rows[0].username);
    }
  }catch(error){console.error("Không thể tạo Admin:",error.code||error.message);process.exitCode=1;}finally{await pool.end();}
}
