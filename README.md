# HỆ THỐNG QUẢN LÝ GIẢI BÓNG ĐÁ

Nền tảng quản lý giải bóng đá trực tuyến, hỗ trợ đăng ký đội bóng, quản lý lịch thi đấu, cập nhật kết quả, bảng xếp hạng và thống kê.

Website: https://do-an-chuyen-nganh-duydan.vercel.app/

Ứng dụng React + Vite + Tailwind CSS. Dữ liệu mẫu giải truyền thống TN–HS–SV mùa hè 2026 dùng để kiểm tra giao diện và nghiệp vụ.

## Chạy dự án

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị. Trang thống kê: /#/stats. Trang đăng nhập /#/login và quản trị /#/admin sử dụng phiên xác thực máy chủ. Frontend chỉ đọc dữ liệu công bố từ API PostgreSQL; không dùng localStorage hoặc mockData làm nguồn dữ liệu.

## Kiểm thử

```bash
npm test
npm run build
```

Bảng xếp hạng chỉ tính trận vòng bảng đã kết thúc và tỷ số hợp lệ; thứ tự xét điểm, hiệu số, bàn thắng, điểm đối đầu trong nhóm bằng nhau. Nếu vẫn bằng nhau, tên đội chỉ dùng để sắp xếp hiển thị; quy tắc phân hạng cuối cần BTC xác nhận.

## Hạn chế cần xử lý

- Đã có API đọc dữ liệu, đăng nhập và phân quyền Admin/BTC; đã tạo/sửa/công bố giải, quản lý đội bóng/cầu thủ và bảng đấu; chưa có API ghi lịch thi đấu.
- Hồ sơ cầu thủ, kết quả bán kết/chung kết, sự kiện bàn thắng và kiến tạo cần đối chiếu biên bản thực tế; không tự tạo dữ liệu lịch sử thiếu căn cứ.
- Thống kê ghi bàn lấy từ sự kiện trận đã kết thúc, chưa liên kết đầy đủ hồ sơ cầu thủ; một số trận có chi tiết bàn thắng chưa khớp tỷ số.
- Tệp ảnh/video chưa có được thay bằng trạng thái không có hoặc ảnh mặc định; chưa di chuyển tài nguyên lớn ra dịch vụ lưu trữ.
- Chưa có kiểm thử giao diện tự động; tiếp tục xác nhận và xử lý cảnh báo npm audit.

## Quy trình phát triển

Sử dụng nhánh develop, kiểm thử từng thay đổi trước khi tích hợp vào main.

## Backend và PostgreSQL

Sau khi cấu hình DATABASE_URL trong .env.local (không commit), chạy `npm run db:setup`, `npm run db:seed`, `npm run db:check`.

Chỉ mở một terminal và chạy `npm run dev`. Vite phục vụ cả giao diện và API trên http://127.0.0.1:5173 (các API nằm dưới /api). Máy chủ tự đọc DATABASE_URL từ .env.local; không cần chạy dev:api. Ctrl+C dừng máy chủ. `npm run dev:api` vẫn có thể dùng riêng để gỡ lỗi API tại 127.0.0.1:3001. `npm run preview` cũng tích hợp API để xem bản build trên máy cá nhân. Vercel dùng các function trong api/ với DATABASE_URL ở Environment Variables, không phụ thuộc middleware Vite.

API chỉ đọc: GET /api/status, GET /api/tournaments, GET /api/tournament?id=tnhssv-2026. Danh sách và chi tiết chỉ công bố giải is_published=true; frontend đã đọc API; xác thực và quản lý tài khoản dùng /api/auth và /api/manage; đã có API ghi giải đấu và danh sách đăng ký, chưa có API ghi trận đấu. Khi API lỗi, website hiện thông báo và nút Thử lại; không dùng dữ liệu mẫu thay thế.

Chạy `npm test` và `npm run build` trước khi triển khai. API trực tuyến cần cấu hình DATABASE_URL riêng trên Vercel.

Chọn giải tại thanh phía dưới menu. URL giữ mã giải bằng tham số tournament; nút Tải lại truy vấn PostgreSQL qua API. Dữ liệu mẫu chỉ còn dùng để seed và kiểm thử, không được nhập vào Context. Cấu hình DATABASE_URL tại Vercel cho môi trường Preview trước khi kiểm tra bản develop; không commit .env.local và không merge main trước khi kiểm thử.


## Tạo tài khoản quản trị và đăng nhập

Chạy lại npm run db:setup để thêm bảng auth_login_limits (không xóa dữ liệu cũ).
Admin được tạo bằng npm run auth:setup với biến môi trường ADMIN_USERNAME (mặc định admin), ADMIN_PASSWORD (bắt buộc, 12–128 ký tự) và ADMIN_DISPLAY_NAME (tùy chọn). Không commit mật khẩu hoặc chuỗi kết nối. Dùng Read-Host -AsSecureString ở PowerShell và chỉ đặt ADMIN_PASSWORD trong môi trường tiến trình tạm thời, xóa sau khi chạy lệnh. Lệnh không đổi mật khẩu tài khoản đã tồn tại.
Truy cập /#/login trên Vite (127.0.0.1:5173), API và giao diện dùng chung cổng khi chạy npm run dev. Admin tạo/khóa BTC và phân công/thu hồi giải từ /#/admin. BTC có thể tạo giải mới (được tự động phân công) và quản lý các giải được phân công. Khán giả không cần tài khoản. Phiên 8 giờ, cookie HttpOnly/SameSite=Strict/Secure trên môi trường HTTPS; token được băm trong CSDL; mật khẩu scrypt. Hạn chế đăng nhập theo tài khoản/IP được lưu trong PostgreSQL (15 phút). Đây chưa phải kiểm thử bảo mật hoàn chỉnh; cần thử đăng nhập, đăng xuất, khóa tài khoản, quyền giải và Vercel HTTPS trước khi phát hành.

## Quản lý nhiều giải đấu

Từ /#/admin chọn Tạo giải đấu. Giải mới ở trạng thái nháp, không công bố. Chọn Mở đăng ký, sau đó Công bố để hiển thị trên cổng công khai. Admin quản lý tất cả giải; BTC được tạo giải và chỉ chỉnh sửa các giải thuộc quyền. Ẩn giải không xóa dữ liệu. Thể thức không được đổi sau khi có đội/bảng/trận; bắt đầu giải yêu cầu ít nhất một trận có giờ. Kết thúc giải và quản lý nghiệp vụ sẽ bổ sung ở các bước sau. API POST/PATCH /api/manage?resource=tournaments kiểm tra phiên, phạm vi và ghi audit_logs trong giao dịch. Không yêu cầu migration mới sau bước xác thực.

## Quản lý đội bóng, cầu thủ và bảng đấu

Trong /#/admin, chọn Đội & cầu thủ ở thẻ giải. Thao tác chỉ dành cho giải nháp hoặc mở đăng ký. Tạo bảng (nếu thể thức vòng bảng), thêm đội ở trạng thái chờ duyệt, chỉnh sửa/phân bảng, duyệt hoặc từ chối. Đội có lịch không được đổi bảng/trạng thái. Nhập cầu thủ theo tên, số áo 1–99, vị trí; số áo duy nhất trong đội. Xóa hồ sơ chỉ khi chưa có sự kiện. Các đội đã duyệt hiển thị công khai khi giải được công bố; đội rút lui có nhãn riêng. Giải đang thi đấu (kể cả giải mẫu 2026) chỉ đọc danh sách. MVP chưa xác minh danh tính liên đội bằng mã cầu thủ quốc gia, không suy đoán trùng người dựa trên tên. GET/POST /api/manage?resource=roster xác thực phiên, khóa giải khi thao tác và ghi audit trong giao dịch. Không yêu cầu migration.

## Lịch thi đấu và kết quả

Chạy lại npm run db:setup để thêm champion_team_id (không xóa dữ liệu, vẫn 13 bảng). Trong trang quản trị chọn Lịch & kết quả. Mở đăng ký và duyệt/từ chối hết đội, sinh lịch (tối đa 32 đội, hai khung giờ/ngày, khoảng cách 120 phút, mỗi đội một trận/ngày). Vòng bảng hỗ trợ 2–16 bảng, mỗi bảng tối thiểu hai đội. Hệ thống cũng hỗ trợ vòng tròn một hoặc hai lượt và loại trực tiếp với số đội là lũy thừa của 2. Có thể đổi lịch chưa thi đấu hoặc xóa toàn bộ lịch trước khi bắt đầu. Bắt đầu giải, nhập tỷ số và sự kiện theo cầu thủ đã đăng ký; chi tiết thiếu được đánh dấu needs_review. Sinh vòng sau khi mọi trận hiện tại kết thúc, xử lý đồng hạng bằng lựa chọn có căn cứ. Kết thúc khi có nhà vô địch; khóa cập nhật. Dữ liệu mẫu 2026 chỉ đọc nghiệp vụ thi đấu. Không tạo tỷ số hoặc hồ sơ lịch sử giả. API GET/POST /api/manage?resource=competition bảo vệ theo phiên và phạm vi giải, ghi audit. Chưa có kiểm thử end-to-end với Neon hoặc giao diện tại máy người dùng.

## Quản trị nội dung và đánh dấu giải minh họa

Chọn Tin tức & điều lệ trong trang quản trị. Tin mới lưu nháp, có thể công bố, sửa, ẩn và xóa bài đang ẩn. Điều lệ chỉ sửa trước khi bắt đầu giải; văn bản không cấu hình thuật toán. Chưa hỗ trợ upload trực tiếp, chỉ dùng link HTTPS hoặc tệp nội bộ. Admin có thể đánh dấu giải đã kết thúc là minh họa, tự động ẩn giải, giữ nguyên dữ liệu; không có chức năng bỏ nhãn từ giao diện. Khi công bố lại, nhãn minh họa hiện trên mọi trang công khai. Không cần migration mới. Kiểm tra npm test, npm run build, npm audit, quyền BTC và bản Vercel Preview trước khi phát hành.

## Nâng cấp UI/UX — Giai đoạn 1

Giữ React, Tailwind, API và schema hiện tại. Thống nhất khung giao diện bằng các lớp site-* trong src/styles.css; menu desktop/mobile, biểu tượng cúp trung tính cho nền tảng nhiều giải, favicon, bộ chọn giải có trạng thái, footer theo dữ liệu giải, màn hình tải/lỗi/không có giải/đường dẫn sai, trạng thái menu chi tiết, hỗ trợ bàn phím và reduced motion. Thông tin liên hệ cũ không còn gắn cố định cho mọi giải; sẽ cấu hình riêng khi có trường liên hệ. Giai đoạn sau nâng cấp Home và các màn hình nghiệp vụ. Không thay đổi dữ liệu PostgreSQL hoặc thêm thư viện. Kiểm tra npm test, npm run build và các kích thước 360/768/1280/1440px trước khi triển khai.

## Nâng cấp UI/UX — Giai đoạn 2: Trang chủ

Trang chủ sử dụng tên, mùa giải, thể thức, địa điểm và nhà vô địch từ PostgreSQL; hero gradient với họa tiết sân CSS (không cần ảnh bên ngoài), thẻ tổng quan, trận nổi bật và đếm ngược, bộ lọc sắp tới/đang đá/kết quả/chờ cập nhật, bảng điểm theo bảng thực tế, thống kê ghi bàn và tin tức. Trận quá giờ chưa có kết quả nằm ở Chờ cập nhật, không được gọi là sắp tới. Bàn thắng tổng hợp từ tỷ số trận đã kết thúc hợp lệ, không tính luân lưu; cá nhân lấy từ sự kiện đã ghi nhận. Không thay đổi schema, API, nghiệp vụ thi đấu hay cấu hình npm run dev. Các bài kiểm thử logic mới nằm trong tests/home.test.js; kiểm tra giao diện trên điện thoại và desktop khi chạy local.

## Nâng cấp UI/UX — Giai đoạn 3: Trung tâm giải đấu

Trang /#/match-center hiển thị lịch theo ngày Việt Nam, lọc trạng thái/ngày/vòng/đội, tìm không dấu và tải thêm từng 12 trận. Các đường dẫn /#/match-center/standings, /#/match-center/bracket, /#/match-center/scorers và /#/match-center/recent (cùng upcoming/live/pending) cho phép vào đúng chuyên mục. Bảng điểm có số trận, thắng/hòa/thua, BT/BB, hiệu số, điểm và phong độ 5 trận hợp lệ; đánh dấu đồng hạng theo tiêu chí đã lưu, không tự quyết định đội đi tiếp. Sơ đồ loại trực tiếp dùng tên vòng chuẩn và dữ liệu lịch sử; chỉ đánh dấu đội thắng đã được lưu, chỉ liên kết vòng trước khi khớp duy nhất, và không tạo lịch giả cho vòng chưa lập. Vòng tròn không có sơ đồ loại trực tiếp. Không sửa PostgreSQL, API hoặc npm run dev. Kiểm tra tests/match-center.test.js và npm run build; kiểm tra desktop/mobile khi chạy local.

## UI/UX giai đoạn 4–6 và xuất CSV

Danh sách đội lọc theo tên không dấu, bảng, trạng thái; hồ sơ đội có phong độ, thành tích, cầu thủ và xuất CSV. Chi tiết trận có timeline và thống kê từ biên bản, không giả lập số liệu. Quản trị chuyển sang sidebar theo phân hệ, giữ API phân quyền; tổng quan trạng thái giải và xuất CSV. Các chỉ số đội tính thắng luân lưu theo winner_team_id; bàn thắng không cộng luân lưu. CSV UTF-8 BOM, vô hiệu hóa công thức đầu ô. Chưa xác nhận build thực tế tại máy người dùng.

## Giai đoạn 7A — Đăng ký đội trực tuyến

Chạy npm run db:setup một lần sau khi cập nhật để bổ sung registration_online và index audit. Không chạy db:seed. Admin/BTC mở đăng ký, công bố giải thật rồi bật Đăng ký online. Khách chỉ gửi tên đội và tên viết tắt, không cần nhập dữ liệu cá nhân; đội chờ duyệt, BTC xác minh, chia bảng và bổ sung cầu thủ. Tự tắt khi lập lịch, bắt đầu hoặc ẩn giải. Giới hạn 32 đội pending/approved, 128 bản ghi đội tổng, 4 đăng ký thành công/10 phút/giải; chưa có CAPTCHA hoặc xác thực danh tính, nên dùng có giám sát. API POST /api/register dùng chung npm run dev và Vercel. Chạy npm test và npm run build trước khi triển khai.

## Giai đoạn 7B — Tải ảnh

Chạy npm run db:setup để thêm bảng tournament_media (14 bảng). Admin/BTC có thể tải logo và ảnh tin tức từ máy; JPG/PNG/WebP nén JPEG 960px/180KB, tối đa 100 ảnh mỗi giải, lưu PostgreSQL. Sau khi tải cần lưu biểu mẫu. Ảnh chưa công bố chỉ người có quyền giải đọc được; ảnh công khai phải được tham chiếu bởi đội công khai hoặc tin đã đăng. Chưa hỗ trợ upload video hoặc quản lý xóa kho ảnh. Kiểm tra npm test và npm run build.

## Giai đoạn 8 — Chuẩn bị phát hành

Tải mã trang theo nhu cầu bằng React.lazy, bổ sung xuất lịch/kết quả CSV, lệnh npm run check (test/build/audit), cấu hình Vercel và checklist tại docs/02-checklist-phat-hanh.md. Chạy migration db:setup trước khi chạy bản mới; không seed lại. Chưa xác nhận triển khai thật hoặc kiểm thử trên trình duyệt người dùng.

## Khắc phục màn hình trắng khi khởi động

Khôi phục import trực tiếp các trang React để ưu tiên tương thích, giữ nguyên chức năng đăng ký và ảnh tải lên. Bổ sung thông báo khởi tạo, bootstrap bắt lỗi tải module và ErrorBoundary cho toàn ứng dụng/trang. Nếu gặp lỗi, dừng máy chủ, npm run dev -- --force, mở trình duyệt thường tại http://127.0.0.1:5173/ và Ctrl+F5. Kiểm tra /api/status và Console nếu còn lỗi. Không seed lại DB; migration db:setup cần chạy một lần nếu chưa cập nhật cấu trúc giai đoạn 7.

## Nâng cấp Professional — Trung tâm nội dung và thống kê

Đồng bộ trang Tin tức, Điều lệ và Thống kê với design system navy/xanh sân cỏ; tìm không dấu, lọc chuyên mục, ngày mới/cũ, bài liên quan, sao chép liên kết và ảnh dự phòng nội bộ không phụ thuộc Unsplash. Điều lệ có tìm kiếm, mở/thu gọn, in toàn bộ văn bản đã công bố bằng hộp thoại trình duyệt (không cần thư viện PDF). Thống kê có tổng quan, bộ lọc cầu thủ/đội, đồng hạng, CSV, số liệu từ tỷ số/sự kiện đã kết thúc, cảnh báo biên bản thiếu. Quản trị dùng cùng giải đang chọn khi chuyển phân hệ; mặc định giải công khai nếu có quyền, nếu không chọn giải đầu tiên được phân công. Sửa khoảng cách icon ô tìm đội. Giữ logo cúp, schema, API, xác thực và npm run dev. Chạy npm run check và kiểm thử browser sau cập nhật.

## V3.1 — Dashboard điều hành chuyên sâu

Tổng quan quản trị sử dụng GET /api/manage?resource=dashboard&tournamentId=... (Admin/BTC có quyền giải và tài khoản còn hoạt động). Một truy vấn PostgreSQL chỉ đọc trả thống kê, 6 trận đang diễn ra/sắp tới, 8 thao tác audit gần nhất, không trả details hoặc thông tin xác thực. Tỷ lệ hoàn thành chỉ tính lịch đã lập. Việc cần xử lý là gợi ý dựa trên trạng thái hiện tại, không tự thay đổi dữ liệu; giải kết thúc chỉ xem hồ sơ/biên bản. Nút cập nhật số liệu đọc lại snapshot hiện tại, chưa tự đồng bộ liên tục. Giữ lựa chọn phân hệ quản trị khi tải lại dữ liệu công khai. Không thay đổi schema, không cài thêm dependency. Chạy npm run check và kiểm thử API trên DB thật, tài khoản BTC đúng/sai phạm vi, dashboard các trạng thái và giao diện nhỏ.

## Sports Portal — Trang chủ

Trang chủ bố trí theo phong cách cổng tin bóng đá: dải tỷ số cuộn ngang, banner sân vận động SVG tự thiết kế, logo cúp vàng, lối tắt, bản tin lớn và tin mới, bảng xếp hạng đồng hạng, đội bóng và highlights từ video đã lưu. Không chèn kết quả, tin hoặc video giả; không lấy ảnh tin của giải khác. Hiệu ứng CSS nhẹ, hỗ trợ prefers-reduced-motion; không autoplay video hoặc carousel. Không sửa API, schema, quản trị hay lệnh npm run dev. Dải tỷ số hiển thị dữ liệu lần tải hiện tại, chưa phải tự cập nhật Live Score. Kiểm tra npm run check và kích thước 360/768/1440px.

## Hồ sơ đăng ký trực tuyến mở rộng

Sau khi pull, dừng server và chạy npm run db:setup một lần. Migration bổ sung bốn cột liên hệ trong teams (vẫn 14 bảng, dữ liệu cũ giữ nguyên). Khách gửi tên đội, tên viết tắt, màu, logo tùy chọn, đơn vị tùy chọn, tên người đại diện và điện thoại bắt buộc, email tùy chọn, tối đa 32 cầu thủ tùy chọn. Logo được xử lý ngay trong trình duyệt (JPG/PNG/WebP thành JPEG, 960px/180KB); lưu ảnh + đội pending + cầu thủ trong một giao dịch sau kiểm tra giải mở, trùng tên, hạn mức; không mở POST /api/media công khai. Liên hệ chỉ trả trong API roster có quyền, không xuất CSV mặc định hoặc audit. Tên/số áo/vị trí cầu thủ có thể công khai sau duyệt, cần xác nhận quyền cung cấp. Giữ giới hạn đăng ký và ảnh hiện có, chưa có CAPTCHA/xác thực đại diện. Kiểm thử bằng npm run check, npm run dev; không seed lại DB.

## Giải demo hoàn chỉnh 14 đội (LQ10-11 vô địch)

`npm run db:demo14 -- --preview` xem thống kê giả lập, không ghi DB. Sau `npm run db:setup`, chạy `npm run db:demo14` để tạo giải `demo-palei-thuen-14-2026` riêng biệt. Lệnh dùng giao dịch, tự bỏ qua nếu ID đã tồn tại, không sửa giải cũ. Mở `http://127.0.0.1:5173/?tournament=demo-palei-thuen-14-2026#/`. 14 đội, 196 cầu thủ giả lập, 42 trận vòng bảng + 2 bán kết + chung kết, 135 bàn, 361 sự kiện, 8 tin và 8 điều lệ. LQ10-11 vô địch 3–2 FC Thanh Niên; vua phá lưới Nguyễn Minh Khôi 16 bàn, MVP Trần Gia Huy. Giải đã kết thúc, cờ is_demo=true, đăng ký online tắt. Logo 10 đội có sẵn và 4 logo SVG minh họa, ảnh tin và cầu thủ là đồ họa minh họa; không giả video hoặc ảnh chân dung, không nhập số điện thoại/email thật. Giải thưởng toàn giải nằm trong bài tin tổng kết, MVP từng trận nằm trong matches; không có bảng giải thưởng riêng. Không chạy db:seed để nhập bộ mẫu này. Chỉ dùng DB thử nghiệm hoặc chấp nhận công bố giải minh họa trên DB đang kết nối; có thể ẩn giải từ quản trị.

## Champion Hero — Vinh danh nhà vô địch

Giải completed có championTeamId hợp lệ tự hiển thị banner cúp vàng lớn trên trang chủ, trung tâm giải đấu và Lịch & kết quả quản trị. Thẻ giải và dashboard có khối vinh danh gọn. Sử dụng logo WebP nền trong suốt sẵn có, tên và logo đội thực tế; thống kê thành tích từ trận đã kết thúc, không cộng bàn luân lưu; tỷ số chung kết chỉ khi có một trận chung kết phù hợp. Cầu thủ dẫn đầu ghi bàn có thể đồng hạng; MVP hiển thị đúng là cầu thủ xuất sắc chung kết, không suy diễn là MVP toàn giải. Giải chưa kết thúc giữ banner cũ. API tổng quan quản trị bổ sung tên/logo đội vô địch từ cùng giải, không thay đổi quyền hoặc schema. Không cần migration. Kiểm thử npm run check và responsive.

## Tối ưu tải dữ liệu công khai

Trang công khai gọi một GET `/api/tournaments?include=detail&preferred=...` thay vì hai request liên tiếp. Backend lấy danh sách giải công bố và chi tiết giải được chọn bằng một câu SQL, cùng snapshot PostgreSQL; API danh sách và chi tiết cũ vẫn tương thích. Không dùng cache dữ liệu giải ở trình duyệt hoặc máy chủ, không trả đội chưa duyệt, liên hệ riêng, tin chưa công bố hay sự kiện trận ẩn. Pool giữ kết nối nhàn rỗi tối đa 30 giây thay vì 10 giây; không gửi ping định kỳ. Server-Timing db cho biết thời gian xử lý truy vấn gồm chờ pool; kiểm tra bằng F12 Network. Cold start Neon, tốc độ mạng và ảnh tải riêng vẫn có thể làm lần đầu chậm. Không thay đổi schema, dữ liệu hoặc npm run dev. Chạy npm run check và thử API trên Neon thực tế để xác nhận.

## Slider trang chủ (3 slide)

Giải đã kết thúc và có nhà vô địch: Nhà vô địch → Giới thiệu giải → Tin nổi bật (hoặc thống kê nếu chưa có tin). Giải khác: Giới thiệu giải → Trận nổi bật → Tin nổi bật/thống kê. Dữ liệu thuộc giải đang chọn; không gọi thêm API. Điều hướng qua ba dấu chấm, hai nút mũi tên, phím trái/phải và vuốt ngang trên màn hình cảm ứng. Tự chuyển mỗi 5 giây, không dừng chỉ vì rê chuột. Tạm dừng khi tab ẩn, slider ngoài màn hình, focus bàn phím, thao tác vuốt hoặc chế độ reduced motion. Nhấn lại chấm đang chọn để dừng/tiếp tục. Các slide giữ chung chiều cao, slide ẩn không nhận focus; hỗ trợ reduced motion. Chỉ thay đổi trang chủ; không thay đổi schema hoặc dữ liệu. Kiểm tra npm run check và thử trình duyệt desktop/mobile.

Bản tinh chỉnh slider: chỉ còn ba dấu chấm tròn bên trong đáy khung, bỏ hai mũi tên và dòng đếm. Hiệu ứng chuyển mờ/trượt 650ms. Banner vô địch dùng ảnh cúp WebP 172×384 px nền trong suốt lấy từ ảnh gốc 1254×1254, dung lượng 12.1 KB; giữ bản cũ làm dự phòng và logo cỡ nhỏ. Không thêm API, thư viện hoặc migration.

### Thu gọn banner trang chủ

Giới hạn ảnh cúp trong khung vuông bằng absolute inset và object-fit: contain; ảnh dọc HD không còn quyết định chiều cao layout. Cúp trang chủ tối đa 280px (mobile 170px), giảm khoảng cách nội dung, giữ 3 dấu chấm trong khung, autoplay 5 giây và ảnh HD. Không cắt nội dung hoặc áp chiều cao cố định cho toàn banner; tên giải dài và màn hình nhỏ vẫn được phép xuống dòng.

### Chuyển động banner tự động

Slider lặp vòng mỗi 5 giây ngay cả khi chuột đang nằm trên banner. Một timer duy nhất cho slide đang chọn, dọn khi đổi slide hoặc rời trang. Chấm đang chọn có thể dừng/tiếp tục; chọn chấm khác tiếp tục tự chạy. Cúp vàng lơ lửng 9px theo chu kỳ 3,2 giây; nội dung và thẻ thông tin đi lên nhẹ khi hiện slide. Chuyển cảnh mờ, trượt và scale nhẹ 650ms. Không đổi kích thước khung, ảnh, API hay dữ liệu. Giữ hỗ trợ prefers-reduced-motion.

### Motion v2: bật hiệu ứng riêng cho website

Nếu thiết bị báo prefers-reduced-motion, mặc định giảm hiệu ứng và dừng autoplay. Bật riêng qua liên kết `Bật hiệu ứng trang chủ` ở cuối trang hoặc URL `http://127.0.0.1:5173/?tournament=demo-palei-thuen-14-2026&motion=on#/`. Xóa motion để dùng cài đặt thiết bị. Bỏ phụ thuộc IntersectionObserver; tab đang mở tự chuyển sau 5 giây trừ khi dừng chủ động, vuốt, focus bàn phím nội dung hoặc giảm chuyển động. Cúp nổi 14px; chuyển cảnh 700ms. Giữ kích thước banner, 3 chấm và dữ liệu. F12 kiểm tra `document.querySelector('.hero-carousel')?.dataset` (motion, autoplay, activeSlide, carouselVersion). Khi chạy, activeSlide đổi mỗi 5 giây. Không đổi API/schema.

## Live Score — tự đồng bộ dữ liệu công khai

Khi xem trang công khai của giải đang thi đấu, hệ thống tự tải dữ liệu cùng giải mỗi 15 giây nếu có trận live, 30 giây nếu chưa có trận live; giải mở đăng ký mỗi 60 giây. Giải kết thúc và giải nháp không poll. Tạm dừng khi tab ẩn, trang quản trị, đăng nhập hoặc biểu mẫu đăng ký; trở lại trang công khai thì đồng bộ ngay nếu đang theo dõi giải có poll. Một request tại một thời điểm, hẹn lần kế tiếp sau khi hoàn thành, hủy khi đổi giải. Thành công giữ nội dung và trạng thái UI, không thay bằng skeleton, bảng điểm/ghi bàn tính theo quy tắc hiện có (chỉ trận kết thúc). Lỗi đồng bộ không giữ dữ liệu cũ công khai; tự thử lại sau 60 giây đối với giải đang poll. Hiển thị giờ đồng bộ cuối cùng theo giờ VN. Live Score lấy tỷ số BTC nhập, không tự suy đoán tỷ số, chưa phải WebSocket/SSE. Không thêm API, thư viện hoặc migration. Kiểm thử `npm run check` và mở hai cửa sổ (quản trị + công khai) để xác nhận thực tế.

## Giải thưởng chính thức và ảnh cầu thủ

Sau khi pull chạy `npm run db:setup` một lần: bổ sung `players.avatar_url` và `tournaments.season_awards` (không xóa dữ liệu, vẫn 14 bảng). Trong Tin tức & điều lệ của giải đã kết thúc có tab Giải thưởng. BTC được phân quyền chọn MVP, thủ môn (đúng vị trí), xác nhận toàn bộ cầu thủ đồng dẫn đầu nếu đủ biên bản có liên kết cầu thủ; lưu có nhật ký và chỉ công khai danh hiệu hợp lệ của giải đã kết thúc. Chưa xác nhận thì không tự trao giải. Hồ sơ cầu thủ hỗ trợ ảnh nội bộ tùy chọn, gỡ ảnh và kiểm tra quyền media theo giải/đội. Chỉ tải ảnh có quyền công khai; không tạo ảnh giả. Ảnh đại diện chỉnh trong giai đoạn đăng ký như hồ sơ hiện hành. Đọc công khai vẫn tương thích schema trước migration, ghi tính năng mới cần migration.

## Phân loại bóng đá và điều kiện tham dự

Sau khi pull chạy `npm run db:setup` một lần để thêm `tournaments.competition_profile` (JSONB, mặc định rỗng, giữ 14 bảng). Quản trị → Giải đấu → Tạo giải đấu: chọn sân 3–11 người, futsal, bãi biển, đi bộ, bóng đá người khiếm thị/thị lực hạn chế, khuyết chi, xe lăn điện hoặc loại hình tùy chỉnh; số cầu thủ trên sân cố định với preset có số người, biến thể khác BTC nhập 2–11. Độc lập với thể thức vòng tròn/vòng bảng/loại trực tiếp. Có U tùy chọn (3–99), lão tướng từ tuổi tùy chọn, nam/nữ/hỗn hợp/không quy định, đối tượng TN–HS–SV, trường học, sinh viên, CLB, cơ quan, địa phương hoặc tùy chỉnh. Số đăng ký tối đa do BTC đặt từ số người trên sân đến 32, không phải giới hạn chính thức FIFA. Đăng ký online và thêm cầu thủ quản trị đều kiểm tra giới hạn bên server. Khi bắt đầu giải mới có phân loại, đội đã duyệt phải đủ số cầu thủ đã cấu hình. Hồ sơ online vẫn có thể gửi trước chưa có danh sách. Tuổi/hạng mục phải được BTC xác minh theo điều lệ; chưa thu ngày sinh hoặc tự xác minh giới tính/đối tượng. Không tự gán loại hình cho giải cũ. Chỉ phân loại giải chưa bắt đầu, chưa lập lịch; giải đã có cấu hình và đội thì không đổi cấu hình tham dự. Với giải cũ chưa phân loại và đã có đội nhưng chưa lập lịch, có thể bổ sung nếu không vượt giới hạn hiện tại. API công khai vẫn đọc được dữ liệu cũ trước migration; cần migration để ghi cấu hình mới. Chưa triển khai luật riêng futsal/beach/para (thời gian, điểm, thay người, lỗi tổng hợp, điều kiện đặc thù), vẫn dùng lịch và tính điểm chung. Kiểm tra `npm run check` và thử tạo sân 5/7/11, futsal U15 nữ, giới hạn đăng ký và bắt đầu giải.

## Deploy Render (một Web Service)

Giữ nguyên Neon PostgreSQL và các route API hiện tại. Trên máy có `.env.local`, chạy `git pull origin develop` rồi `npm run db:setup` một lần để bổ sung schema mới; không seed lại. Trong Render chọn Web Service, repo `Dancode12345/Do-An-Chuyen-Nganh`, branch `develop`, Node, root directory để trống, region gần Neon, Compute Free (hoặc gói tự chọn). Build Command: `npm ci --include=dev && npm run build`. Start Command: `npm start`. Environment Variables: `DATABASE_URL` lấy từ Neon hoặc `.env.local`, không dùng tiền tố VITE_, không commit giá trị thật. Node 22.12+ hoặc Node 24 LTS. Render tự cung cấp PORT; không cần tạo Postgres mới. Server production chỉ phục vụ dist, giữ nguyên query/API/auth cùng origin và hỗ trợ byte ranges cho video. Cookie Secure trên Render; giữ nguyên giới hạn đăng nhập hiện tại. Vercel và npm run dev không đổi. Health check có thể dùng `/` (không gọi database liên tục), kiểm tra thủ công `/api/status` phải trả `databaseConnected:true`. Kiểm tra đăng nhập, giải công khai, một thao tác quản trị an toàn và đăng ký trên giải thử. Gói Free có giới hạn tài nguyên và cold start; phù hợp demo, không cam kết luôn hoạt động. `npm run build` rồi `npm start` cũng dùng để thử bản production trên localhost:3000. Không tự chạy migration khi start và không ghi dữ liệu demo khi deploy.

## Số áo demo 14 đội

Bộ mẫu mới phân bổ số áo giả lập theo vị trí, cố định qua mỗi lần chạy, không trùng trong đội; giữ #9 Nguyễn Minh Khôi và #10 Trần Gia Huy. Với giải demo đã nhập, chạy `npm run db:demo14:jerseys` để xem trước từ Neon (chỉ đọc), sau đó `npm run db:demo14:jerseys -- --apply` để áp dụng. Lệnh chỉ sửa đúng giải `demo-palei-thuen-14-2026` có `is_demo=true` và trạng thái completed; kiểm tra danh tính và số áo gốc/mới, biên bản giả lập khớp cầu thủ trước khi ghi. Cập nhật số áo trong `players` và `match_events` trong một giao dịch có nhật ký, giữ nguyên ID, kết quả, sự kiện và tin vinh danh. Nếu đã áp dụng, chạy lại không đổi thêm. Nếu dữ liệu không còn đúng bộ mẫu, dừng an toàn. Không chạy seed lại, không cần migration. Số áo là dữ liệu minh họa, không phải số áo chính thức của người thật.


## Phân quyền mở rộng — Admin, BTC, Trọng tài, HLV / Trưởng đội

Trước khi dùng tính năng mới, sao lưu database và chạy **npm run db:setup** một lần với DATABASE_URL đúng database (18 bảng). Không chạy seed. Migration giữ nguyên tài khoản, giải, cầu thủ, kết quả cũ; mở rộng CHECK role và thêm must_change_password, referee_assignments, coach_assignments, match_reports, match_lineups. Khách không cần tài khoản. Tài khoản cũ không bị ép đổi mật khẩu; tài khoản mới sau migration phải đổi mật khẩu tạm 12–128 ký tự trước khi truy cập API nghiệp vụ. Mật khẩu băm scrypt, đổi hoặc đặt lại sẽ thu hồi phiên. Không tạo sẵn tài khoản hoặc công bố mật khẩu trong Git.

- Admin → Tài khoản: cấp BTC, trọng tài, HLV; khóa, mở khóa, đặt lại mật khẩu; phân công BTC theo giải. Không tạo Admin mới từ UI.
- Admin/BTC → Nhân sự & phân công: chọn giải; cấp tài khoản trọng tài/HLV, phân công một trọng tài phụ trách mỗi trận và một HLV phụ trách mỗi đội, thu hồi quyền giải. Admin và BTC có thể thêm trọng tài đang hoạt động vào giải mình quản lý trước khi có lịch, sau đó giao trận cụ thể. Khóa/reset toàn hệ thống do Admin.
- Trọng tài đăng nhập cùng /#/login, tự chuyển tới khu vực làm việc /#/admin: chọn trận được giao, xem đội hình, gửi biên bản gồm tỷ số, luân lưu (nếu cần), bàn thắng, kiến tạo, thẻ. Không cập nhật kết quả công khai khi gửi. BTC/Admin duyệt hoặc trả lại kèm lý do tại Nhân sự & phân công → Duyệt biên bản. Duyệt trong giao dịch, tái sử dụng quy tắc kiểm tra tỷ số và sự kiện; báo cáo chưa đủ chi tiết có cảnh báo. Trận đã phân công trọng tài không thể nhập kết quả kết thúc trực tiếp nếu chưa thu hồi phân công; biên bản pending/approved khóa ghi trực tiếp. BTC vẫn có thể nhập tỷ số live trước khi biên bản được gửi.
- HLV đăng nhập bằng tài khoản đang hoạt động dù chưa có giải. HLV tự đăng ký một đội cho mỗi giải đã công bố, đang mở đăng ký trực tuyến, chưa lập lịch, còn suất và chưa có đội của HLV. Khi gửi thành công, hệ thống liên kết tài khoản với giải và đội trong cùng giao dịch. Tên, logo, màu, liên hệ và cầu thủ lưu vào teams/players, chờ BTC duyệt. Chỉnh sửa hồ sơ hợp lệ đưa đội về chờ duyệt; khóa khi đã lập lịch. HLV không có quyền đội hình theo trận, không nhập tỷ số. Admin/BTC giữ chức năng đội hình nếu cần; dữ liệu cũ giữ nguyên. Trọng tài chỉ gửi biên bản trận được giao, gồm tỷ số, sự kiện và ghi chú vi phạm tối đa 1000 ký tự, BTC duyệt. Chạy `npm run db:setup` trước khi dùng phiên bản mới để thêm cột `tournaments.max_teams`. Giải cũ mặc định 32 đội. BTC chọn 2–32 đội khi tạo giải. Đội chờ duyệt hoặc đã duyệt giữ suất, đội bị từ chối hoặc rút lui trả lại suất.
- Kiểm thử âm tính: HLV không vào API quản trị hoặc sửa đội khác; trọng tài không gửi trận không được phân công; BTC không tạo BTC/Admin hoặc quản lý giải khác; mật khẩu tạm chặn API; thu hồi phân công chặn lần ghi sau. Chạy npm test và npm run build, rồi thử end-to-end bằng database kiểm thử và tài khoản riêng. Không coi build thành công là kiểm thử phân quyền hoàn chỉnh.


## Kịch bản kiểm thử nhanh giải sân 5 – 6 đội

Dùng cho dữ liệu mô phỏng, không chạy trên giải thi đấu thật. Website luôn lấy kết quả từ PostgreSQL; các script không được import vào frontend, không tự chạy khi deploy.

1. Tạo giải sân 5, vòng bảng + loại trực tiếp; mở đăng ký, công bố và bật đăng ký trực tuyến. Tạo tài khoản BTC, trọng tài và HLV. Đăng ký FC Hậu Sanh bằng HLV.
2. Dùng `npm run db:mini6 -- <UUID giải>` để xem trước; thêm `--apply` để bổ sung đội còn thiếu. Duyệt 6 đội, chia bảng A (HS, SV, TN) và B (DK, HSS, ST).
3. Sinh 6 trận vòng bảng, phân công `trongtai01` phụ trách A và `trongtai02` phụ trách B. Bắt đầu giải, dùng UI trọng tài gửi biên bản SV thắng TN 1–0, BTC duyệt.
4. `npm run db:mini6:results -- <UUID giải> --extend-end` xem trước toàn bộ 8 biên bản còn lại. Nếu đúng giải kiểm thử, thêm `--apply` mới ghi dữ liệu. `--extend-end` chỉ cho phép kéo ngày kết thúc đến ngày chung kết nếu cần. Script dùng quy tắc sinh vòng, kiểm tra tỷ số và sự kiện hiện có; tự xử lý chiều đội nhà/khách, giữ trận đã duyệt, sinh bán kết/chung kết, lưu 7 biên bản đã duyệt và 1 biên bản chung kết chờ duyệt. Nếu giải đã có 9 trận, chỉ in trạng thái, không ghi lại. Nhật ký ghi rõ dữ liệu mô phỏng; các bản ghi gắn tài khoản nhân sự mẫu không chứng minh người đó thực sự thao tác.
5. BTC tải lại website, kiểm tra BXH, thống kê; duyệt biên bản chung kết hòa 1–1, luân lưu HS thắng DK 3–2, rồi kết thúc giải và thiết lập vinh danh.

Không chạy lại seed toàn DB. Đây là fixture tiện ích chạy cục bộ, không thay cho kiểm thử API phân quyền thực tế. Kiểm thử mã nguồn: `npm test` và `npm run build`.

### Ảnh cầu thủ khi đăng ký đội

HLV và biểu mẫu đăng ký công khai có thể tải ảnh riêng cho từng thành viên (không bắt buộc), xem trước, đổi hoặc gỡ ảnh. Ảnh JPG/PNG/WebP đầu vào tối đa 8 MB được nén JPEG tối đa 480 px / 60 KiB; logo vẫn dùng giới hạn cũ. Giới hạn request 3 MiB đủ cho tối đa 32 ảnh cầu thủ và một logo; tối đa 1.200 ảnh mỗi giải. Backend lưu ảnh vào `tournament_media` cùng giao dịch đăng ký, lưu `players.avatar_url` và không nhận URL ảnh tùy ý từ client. HLV chỉ đọc ảnh của đội được phân công; hồ sơ chưa duyệt không công khai ảnh. Các quy tắc khóa hồ sơ khi đã lập lịch/kết thúc giải vẫn giữ nguyên. Gỡ ảnh bỏ liên kết công khai (không tự xóa blob dùng chung). Cần đồng ý cung cấp/công bố ảnh của cầu thủ trước khi gửi.


## Chia nhiều bảng và xét suất đi tiếp

Trong **Đội & cầu thủ → Bảng đấu**, chọn tổng số bảng rồi tạo thêm các bảng còn thiếu hoặc đặt tên từng bảng. Hệ thống gợi ý khoảng 4 đội mỗi bảng. Khi đã xử lý hết đơn chờ duyệt, BTC có thể bốc thăm cân bằng hoặc xếp thủ công. Bốc thăm lại thay toàn bộ phân bảng của đội đã duyệt sau khi xác nhận. Khi giải đã có lịch, hệ thống khóa thao tác này.

Mỗi cặp trong bảng gặp nhau một lần. Với 2, 4, 8 hoặc 16 bảng, hai đội đầu mỗi bảng đi tiếp. Các số bảng khác lấy toàn bộ đội nhất và bổ sung đội nhì tốt nhất cho đủ 4, 8 hoặc 16 suất. Ví dụ, 3 bảng lấy 3 đội nhất và 1 đội nhì. Xét đội nhì theo điểm, hiệu số, bàn thắng bình quân mỗi trận theo thứ tự đó. Nếu hòa tại suất cuối, BTC chọn đội và ghi căn cứ theo điều lệ. Hai đội cùng bảng không gặp lại ngay ở lượt loại trực tiếp đầu tiên.
