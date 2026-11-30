# Checklist phát hành

## Local
- Dừng máy chủ, git pull origin develop, npm run db:setup (migration idempotent, không chạy seed).
- npm run check, npm run db:check, npm run dev. Xác nhận /api/status databaseConnected=true.
- Kiểm tra 360, 768, 1440 px, bàn phím, trạng thái trống, ảnh lỗi.
- Tạo giải kiểm thử mới ở DB riêng; mở đăng ký, công bố, bật online, gửi đội từ cửa sổ ẩn danh. Kiểm tra pending không xuất hiện công khai; BTC duyệt rồi kiểm tra xuất hiện. Tắt đăng ký. Tải ảnh logo và bài viết, lưu, kiểm tra ảnh nháp không đọc được từ cửa sổ ẩn danh, ảnh công bố đọc được. Kiểm tra tài khoản BTC ngoài phạm vi bị 403. Kiểm tra CSV, lịch, tỷ số, luân lưu và vô địch.

## Vercel Preview
- Kết nối repo, chọn framework Vite, Node 24 nếu có, build npm run build, output dist. Cấu hình DATABASE_URL ở Preview; ưu tiên DB riêng. Không dùng VITE_DATABASE_URL hay công khai khóa. Chạy migration trên DB Preview trước khi mở bản mới.
- Triển khai develop, kiểm tra /api/status, các trang, login/logout, API đăng ký và ảnh. Kiểm tra ảnh vẫn còn sau deploy lại.
- Chỉ merge main sau khi kiểm thử đạt; cấu hình DATABASE_URL Production và migration trước phát hành. Giữ bản sao lưu DB trước migration.

## Giới hạn
Chưa có CAPTCHA/xác thực người đăng ký, chưa upload video, giới hạn kho ảnh 100/giải; không có UI dọn kho. Kiểm thử unit không thay thế kiểm thử browser/Neon/Vercel thật. Không đưa tỷ số thử nghiệm thành kết quả chính thức.
