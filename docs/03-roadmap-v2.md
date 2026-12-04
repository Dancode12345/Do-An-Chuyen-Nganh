# V2.0 — triển khai có cổng kiểm thử

## 01 — Chuẩn hóa dữ liệu
Mã nguồn có bộ kiểm tra chỉ đọc từng giải: tỷ số từng đội, phản lưới, định danh, số áo, sự kiện, lịch cùng giờ, kết quả loại trực tiếp, nhà vô địch và danh hiệu. Giải vòng tròn đối chiếu nhà vô địch theo bảng điểm và cho phép phân định đồng hạng đúng tiêu chí. Không tự thay đổi biên bản. Cảnh báo khác số áo lịch sử không phải lỗi ghi đè. Lệnh `npm run db:audit:stats` kiểm tra toàn bộ; `npm run db:audit:stats -- --tournament ID` lọc theo giải; `--json` xuất báo cáo; `--strict` báo lỗi cả khi có cảnh báo. Không yêu cầu migration. Nghiệm thu: chạy `npm run db:check`, `npm run db:audit:stats`, `npm run check` và đối chiếu lỗi với biên bản gốc. Kiểm tra trùng giờ bắt đầu không thay thế kiểm tra trùng khoảng thời gian sân.

## 02–09
02. Thống kê và hồ sơ cầu thủ: đã bổ sung route #/players/:id, liên kết từ đội hình/bảng thống kê/diễn biến, bộ lọc 4 chỉ số, xuất CSV, lịch sử sự kiện, danh hiệu đã công bố. Không suy đoán số lần ra sân. Hạng theo toàn giải giữ nguyên khi lọc đội. Cần chạy npm run check và nghiệm thu trình duyệt.
03. Điều lệ và vinh danh: đã nâng cấp trang điều lệ công khai thành tài liệu đọc toàn văn với mục lục, tìm kiếm, điều hướng không đổi hash, mở/thu gọn, thông tin áp dụng, in A4 toàn văn. Nội dung gốc, quyền sửa và vòng đời giải giữ nguyên; chưa bổ sung quản lý phiên bản/ngày công bố hoặc đại sảnh vinh danh. Cần nghiệm thu trên trình duyệt và bản in.
04. Dashboard quản trị.
05. Đăng ký và duyệt hồ sơ.
06. Thuật toán nhiều bảng, suất miễn đấu, nhiều sân.
07. Kỷ luật và báo cáo.
08. Bảo mật, hiệu năng, kiểm thử tích hợp.
09. Render: nghiệm thu, sao lưu, triển khai.
