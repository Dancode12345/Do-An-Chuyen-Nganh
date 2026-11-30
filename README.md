# HỆ THỐNG QUẢN LÝ GIẢI BÓNG ĐÁ

Ứng dụng React + Vite + Tailwind CSS. Dữ liệu mẫu giải truyền thống TN–HS–SV mùa hè 2026 dùng để kiểm tra giao diện và nghiệp vụ.

## Chạy dự án

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị. Trang thống kê: /#/stats. Trang quản trị /#/admin tạm khóa đến khi có xác thực máy chủ. Frontend chỉ đọc dữ liệu công bố từ API PostgreSQL; không dùng localStorage hoặc mockData làm nguồn dữ liệu.

## Kiểm thử

```bash
npm test
npm run build
```

Bảng xếp hạng chỉ tính trận vòng bảng đã kết thúc và tỷ số hợp lệ; thứ tự xét điểm, hiệu số, bàn thắng, điểm đối đầu trong nhóm bằng nhau. Nếu vẫn bằng nhau, tên đội chỉ dùng để sắp xếp hiển thị; quy tắc phân hạng cuối cần BTC xác nhận.

## Hạn chế cần xử lý

- Backend đọc PostgreSQL và giao diện chọn giải đã có; chưa có API ghi, phân quyền hay tạo giải từ giao diện quản trị.
- Hồ sơ cầu thủ, kết quả bán kết/chung kết, sự kiện bàn thắng và kiến tạo cần đối chiếu biên bản thực tế; không tự tạo dữ liệu lịch sử thiếu căn cứ.
- Thống kê ghi bàn lấy từ sự kiện trận đã kết thúc, chưa liên kết đầy đủ hồ sơ cầu thủ; một số trận có chi tiết bàn thắng chưa khớp tỷ số.
- Tệp ảnh/video chưa có được thay bằng trạng thái không có hoặc ảnh mặc định; chưa di chuyển tài nguyên lớn ra dịch vụ lưu trữ.
- Chưa có kiểm thử giao diện tự động; tiếp tục xác nhận và xử lý cảnh báo npm audit.

## Quy trình phát triển

Sử dụng nhánh develop, kiểm thử từng thay đổi trước khi tích hợp vào main.

## Backend và PostgreSQL

Sau khi cấu hình DATABASE_URL trong .env.local (không commit), chạy `npm run db:setup`, `npm run db:seed`, `npm run db:check`.

Mở hai terminal: `npm run dev:api` (127.0.0.1:3001) và `npm run dev` (Vite). Vite proxy /api tới backend. Vercel dùng các function trong api/ với DATABASE_URL ở Environment Variables.

API chỉ đọc: GET /api/status, GET /api/tournaments, GET /api/tournament?id=tnhssv-2026. Danh sách và chi tiết chỉ công bố giải is_published=true; frontend đã đọc API; chưa có API ghi/xác thực. Khi API lỗi, website hiện thông báo và nút Thử lại; không dùng dữ liệu mẫu thay thế.

Chạy `npm test` và `npm run build` trước khi triển khai. API trực tuyến cần cấu hình DATABASE_URL riêng trên Vercel.

Chọn giải tại thanh phía dưới menu. URL giữ mã giải bằng tham số tournament; nút Tải lại truy vấn PostgreSQL qua API. Dữ liệu mẫu chỉ còn dùng để seed và kiểm thử, không được nhập vào Context. Cấu hình DATABASE_URL tại Vercel cho môi trường Preview trước khi kiểm tra bản develop; không commit .env.local và không merge main trước khi kiểm thử.
