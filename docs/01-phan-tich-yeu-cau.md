# Bước 2. Khảo sát và phân tích yêu cầu hệ thống

**Đề tài:** HỆ THỐNG QUẢN LÝ GIẢI BÓNG ĐÁ (Football Tournament Management System)  
**Trạng thái:** đặc tả yêu cầu dự kiến cho MVP; chưa phải chứng nhận chức năng đã triển khai.  
**Mã nguồn nền:** `946d8de`, nhánh develop, ngày 30/11/2026.

## 1. Khảo sát hiện trạng và vấn đề

Ứng dụng hiện tại là cổng thông tin React/Vite/Tailwind CSS cho giải bóng đá truyền thống TN–HS–SV. Dữ liệu mẫu mùa hè 2026 có 10 đội, 20 trận vòng bảng và hai trận bán kết. Cổng thông tin đã có trang chủ, danh sách và chi tiết đội, lịch và kết quả, bảng xếp hạng, chi tiết trận, thống kê ghi bàn, tin tức và điều lệ. Bản phát triển có trang quản trị thử nghiệm và lưu dữ liệu bằng localStorage; bản production tạm khóa quản trị khi chưa có xác thực phía máy chủ.

Qua phân tích cấu trúc mã nguồn, dữ liệu đang gắn với một giải cố định; việc nhập thông tin ở một trình duyệt không đồng bộ sang trình duyệt khác. Chưa có máy chủ nghiệp vụ, cơ sở dữ liệu, tài khoản và phân quyền thật, chức năng tạo giải, lập lịch theo cấu hình hoặc hồ sơ cầu thủ đầy đủ. Một số tỷ số và sự kiện lịch sử cần được đối chiếu biên bản. Các nhận xét này xuất phát từ mã nguồn và kết quả kiểm thử đã cung cấp, không phải phỏng vấn BTC hay khảo sát thực địa mới.

Việc xây dựng hệ thống quản lý tập trung nhằm giảm nhập liệu trùng, tránh xung đột lịch đấu, đảm bảo bảng xếp hạng nhất quán và cho phép lưu lịch sử từng giải. Hệ thống phục vụ những giải bóng đá cấp tỉnh, xã/phường, trường học và giải truyền thống; quy mô MVP hướng tới các giải phong trào, không mặc định đáp ứng quy định chuyên nghiệp hoặc mọi điều lệ liên đoàn.

## 2. Mục tiêu và phạm vi

Mục tiêu tổng quát: phát triển cổng thông tin hiện có thành ứng dụng quản lý nhiều giải độc lập; BTC có thể tổ chức một giải từ tạo giải, quản lý đội và cầu thủ, lập lịch, nhập kết quả, công bố bảng xếp hạng đến kết thúc giải. Khán giả tra cứu mà không cần tài khoản.

Mỗi giải trong MVP là một kỳ tổ chức cụ thể, có tên, mùa/năm, địa điểm, thể thức, điều lệ, thời gian và trạng thái. Dữ liệu giải này không được lẫn với giải khác. Nếu cần chuỗi giải nhiều năm, có thể thêm thực thể series riêng về sau. Giải TN–HS–SV 2026 được giữ làm dữ liệu minh họa; không tự bổ sung kết quả thực tế chưa được xác nhận.

### Phân mức

- P0 (bắt buộc): quản lý giải, đội, đăng ký cầu thủ, lịch, kết quả, xếp hạng, tin tức, điều lệ, đăng nhập và phân quyền phía server, lưu dữ liệu tập trung và cổng thông tin công khai.
- P1 (sau P0, nếu đủ thời gian): tài khoản trưởng đội/trọng tài, đăng ký trực tuyến và duyệt hồ sơ, biên bản trọng tài riêng, thống kê thẻ/kiến tạo chi tiết, báo cáo xuất file, quản lý truyền thông riêng.
- Ngoài phạm vi hai ngày: phát video trực tiếp, quản lý tài chính, thanh toán, ứng dụng điện thoại riêng, hệ thống nhiều đơn vị tổ chức độc lập với quản trị phân cấp phức tạp.

## 3. Tác nhân và phân quyền

| Tác nhân | Mức | Nhiệm vụ |
| --- | --- | --- |
| Admin | P0 | Quản lý tài khoản, cấp/thu hồi vai trò BTC, quản trị tất cả giải. |
| BTC | P0 | Quản lý giải được phân công; đăng ký đội/cầu thủ, tạo lịch, nhập/xác nhận kết quả, công bố thông tin. |
| Khán giả/người xem | P0 | Tra cứu các giải và nội dung công khai, không có quyền ghi. |
| Trưởng đội/HLV | P1 | Đăng ký đội, gửi hồ sơ cầu thủ thuộc đội; chờ BTC phê duyệt. |
| Trọng tài | P1 | Xem trận được phân công, gửi kết quả và biên bản; BTC xác nhận. |
| Ban truyền thông | P1 | Quản lý nội dung truyền thông trong phạm vi được cấp quyền. |
| Cầu thủ | Tra cứu P0; tài khoản P1 | Xem thông tin công khai của mình; hồ sơ riêng chỉ khi được phân quyền. |

Trong MVP, BTC đảm nhiệm chức năng nhập đăng ký, kết quả và tin tức. Admin có toàn quyền nhưng không được bỏ qua kiểm tra hợp lệ dữ liệu. Người chưa đăng nhập chỉ dùng API đọc dữ liệu công khai; việc ẩn nút trên giao diện không thay thế kiểm tra quyền máy chủ.

## 4. Thể thức thi đấu và quy tắc nghiệp vụ

| Mã | Thể thức | Phạm vi |
| --- | --- | --- |
| RR | Vòng tròn một lượt | P0: mỗi cặp đội gặp nhau một lần, xếp hạng theo điểm. |
| GROUP_KO | Vòng bảng kết hợp loại trực tiếp | P0: chia bảng, đấu vòng tròn trong bảng, chọn đội đi tiếp và lập trận loại trực tiếp. |
| KO | Loại trực tiếp | P0: lập cặp theo hạt giống/thứ tự bốc thăm; bản đầu có số đội là lũy thừa của 2, số lẻ hoặc suất miễn đấu xử lý ở P1. |
| RR_DOUBLE | Vòng tròn lượt đi – lượt về | P1: mỗi cặp gặp hai lượt, đổi đội nhà/khách. |

BR01. Mỗi giải có mã duy nhất và trạng thái nháp, mở đăng ký, đang thi đấu, hoàn thành. Chỉ nội dung đã công bố mới xuất hiện trên cổng người xem. Giải hoàn thành không sửa kết quả thông thường; nếu có điều chỉnh, Admin/BTC cần quyền phù hợp và ghi nhận lý do.

BR02. Một đội chỉ đăng ký một lần vào cùng giải. Một cầu thủ chỉ thuộc một đội đăng ký trong cùng giải; số áo từ 1 đến 99, không trùng trong danh sách đội tại giải (giả định MVP cần BTC xác nhận).

BR03. Trận đấu phải thuộc đúng giải, hai đội khác nhau, cùng đăng ký hợp lệ; nếu vòng bảng thì cùng bảng. Không lập trùng cặp vòng tròn một lượt, không cho một đội thi đấu trùng khung giờ. BTC kiểm tra sân và khung giờ trước công bố.

BR04. Tỷ số là số nguyên không âm. Trận chưa đấu không có tỷ số. Trận đã kết thúc cần đủ tỷ số. Trận loại trực tiếp hòa phải có cơ chế xác định đội thắng theo điều lệ (ví dụ tỷ số luân lưu); không lấy tổng bàn luân lưu cộng vào tỷ số thông thường.

BR05. Vòng bảng: thắng 3 điểm, hòa 1, thua 0 theo điều lệ mẫu; ưu tiên điểm, hiệu số, bàn thắng, điểm đối đầu trong nhóm bằng nhau. Khi chưa phân hạng được, BTC quyết định theo điều lệ; tên đội chỉ là thứ tự hiển thị tạm thời. Chỉ trận vòng bảng đã xác nhận được tính vào bảng xếp hạng; trận loại trực tiếp không được cộng điểm vòng bảng.

BR06. Thống kê bàn thắng tính từ sự kiện trận đã xác nhận; bàn phản lưới không tính vào vua phá lưới. Nếu thiếu sự kiện, ghi nhận là thiếu dữ liệu chứ không suy đoán cầu thủ ghi bàn. Mâu thuẫn giữa số bàn và tỷ số phải được cảnh báo; cần cho phép trường hợp tỷ số xử thua/thiếu biên bản có lý do.

BR07. Khi kết thúc vòng bảng, BTC xác nhận đội đi tiếp. Với mô hình hai bảng, ví dụ bán kết A1–B2 và B1–A2; đội thắng vào chung kết. Trường hợp nhiều bảng khác hoặc đội lẻ cần quy tắc cấu hình hoặc xác nhận thủ công, không ngầm áp dụng công thức trên.

BR08. Quyền truy cập và mọi truy vấn ghi phải kiểm tra phạm vi giải ở backend. Cơ sở dữ liệu lưu khóa ngoại, ràng buộc duy nhất và giao dịch cho các thao tác có nhiều bản ghi.

## 5. Yêu cầu chức năng

| Mã | Yêu cầu | Tác nhân | Mức | Điều kiện nghiệm thu |
| --- | --- | --- | --- | --- |
| FR01 | Đăng nhập/đăng xuất | Admin, BTC | P0 | Tài khoản hợp lệ vào đúng trang; sai mật khẩu bị từ chối; đăng xuất hết hiệu lực phiên. |
| FR02 | Quản lý tài khoản, vai trò | Admin | P0 | Tạo/khóa tài khoản BTC, cấp quyền giải; BTC không được tự cấp Admin. |
| FR03 | Quản lý giải đấu | Admin, BTC | P0 | Tạo, sửa, chọn giải, thiết lập thể thức và trạng thái; dữ liệu các giải tách biệt. |
| FR04 | Quản lý đội tham dự | Admin, BTC | P0 | Thêm/sửa/duyệt hoặc ngừng đăng ký, không trùng đội trong giải. |
| FR05 | Quản lý cầu thủ | Admin, BTC | P0 | Nhập hồ sơ, đội và số áo, kiểm tra trùng; không tự tạo hồ sơ lịch sử. |
| FR06 | Chia bảng và lập lịch | Admin, BTC | P0 | Chia bảng/nhập danh sách; sinh cặp RR một lượt, tạo cặp KO; chọn giờ và sân; kiểm tra trùng lịch. |
| FR07 | Quản lý trận đấu | Admin, BTC | P0 | Nhập trạng thái, tỷ số, sự kiện; từ chối tỷ số sai; trận KO hòa cần đội thắng hợp lệ. |
| FR08 | Xếp hạng và đội đi tiếp | Admin, BTC, người xem | P0 | BXH tự tính theo kết quả đã xác nhận; loại trận KO; chọn đội đi tiếp và công bố. |
| FR09 | Thống kê cá nhân | Người xem, BTC | P0 | Vua phá lưới từ sự kiện có căn cứ, loại OG; báo chưa có dữ liệu khi thiếu. |
| FR10 | Tin tức, điều lệ | Admin, BTC, người xem | P0 | BTC đăng/sửa công bố; người xem đọc nội dung an toàn. |
| FR11 | Cổng tra cứu | Người xem | P0 | Chọn giải, xem đội, lịch, kết quả, BXH, tin tức và điều lệ đã công bố; không đăng nhập. |
| FR12 | Kết thúc và lưu lịch sử | Admin, BTC | P0 | Công bố nhà vô địch có căn cứ, chuyển trạng thái hoàn thành; tra cứu lại giải cũ. |
| FR13 | Đăng ký đội trực tuyến | Trưởng đội, BTC | P1 | Gửi hồ sơ đúng đội, BTC duyệt/từ chối. |
| FR14 | Phân công và biên bản trọng tài | Trọng tài, BTC | P1 | Trọng tài chỉ gửi biên bản cho trận được phân công. |
| FR15 | Báo cáo tổng kết, xuất file | BTC | P1 | Xuất dữ liệu giải theo phạm vi đã chọn. |

## 6. Yêu cầu phi chức năng

- NFR01 – Bảo mật: mật khẩu băm; phiên/JWT có hạn và được xác minh; bí mật ở biến môi trường máy chủ; không đưa thông tin kết nối CSDL vào mã frontend; kiểm tra quyền với từng API ghi và từng giải; chống XSS/SQL injection bằng render an toàn, truy vấn tham số và kiểm tra đầu vào. Không lưu mật khẩu hoặc token quản trị trong localStorage.
- NFR02 – Toàn vẹn: dùng ràng buộc CSDL, không để bản ghi mồ côi, giao dịch khi sinh lịch/cập nhật nhiều bản ghi; không sửa lịch sử mà không xác định lý do.
- NFR03 – Hiệu năng: danh sách giải, đội, trận, bảng xếp hạng có phản hồi mục tiêu dưới 2 giây trong điều kiện demo thông thường; cần đo mới được khẳng định đạt. Video dung lượng lớn nên lưu riêng.
- NFR04 – Dễ sử dụng: giữ giao diện và nhận diện hiện tại; responsive, tiếng Việt, thông báo lỗi rõ, dùng được trên máy tính và điện thoại.
- NFR05 – Bảo trì: phân chia frontend, API, dịch vụ nghiệp vụ và CSDL; ghi hướng dẫn chạy; có test cho các quy tắc chính.
- NFR06 – Riêng tư: chỉ công khai dữ liệu cần thiết và được phép của cầu thủ; không công khai ngày sinh đầy đủ, số giấy tờ, số điện thoại hoặc thông tin nhạy cảm. Không thu thập hồ sơ nhạy cảm nếu không cần.
- NFR07 – Triển khai: dùng môi trường develop/preview trước main; biến môi trường riêng; có hướng dẫn sao lưu dữ liệu và khôi phục. Kiểm tra npm audit trước khi phát hành.

## 7. Sơ đồ chức năng và tác nhân

Sơ đồ dưới đây là sơ đồ khái quát tương tác tác nhân – chức năng (Mermaid), không phải ký pháp UML đầy đủ. File usecase.puml cung cấp ký pháp Use Case UML để dựng hình trong báo cáo.

```mermaid
flowchart LR
  A["Admin"]
  B["Ban tổ chức"]
  V["Người xem"]
  subgraph S["Hệ thống quản lý giải bóng đá - MVP"]
    U1["Đăng nhập / đăng xuất"]
    U2["Quản lý tài khoản"]
    U3["Quản lý giải"]
    U4["Quản lý đội và cầu thủ"]
    U5["Chia bảng / lập lịch"]
    U6["Quản lý trận / kết quả"]
    U7["Xếp hạng / thống kê"]
    U8["Tin tức / điều lệ"]
    U9["Tra cứu giải"]
    U10["Kết thúc giải"]
  end
  A --> U1
  A --> U2
  A --> U3
  B --> U1
  B --> U3
  B --> U4
  B --> U5
  B --> U6
  B --> U7
  B --> U8
  B --> U10
  V --> U7
  V --> U9
  V --> U8
```

## 8. Đặc tả các Use Case trọng tâm

### UC01. Đăng nhập
Tác nhân: Admin/BTC. Tiền điều kiện: tài khoản hoạt động. Luồng chính: nhập tên đăng nhập/mật khẩu; máy chủ kiểm tra thông tin, cấp phiên, trả vai trò và phạm vi giải; giao diện điều hướng đúng trang. Luồng thay thế: sai thông tin/tài khoản khóa thì thông báo chung, không cấp phiên; hết hạn thì yêu cầu đăng nhập lại. Hậu điều kiện: có phiên hợp lệ và quyền được kiểm tra ở server.

### UC02. Tạo giải
Tác nhân: Admin/BTC có quyền. Tiền điều kiện: đăng nhập. Luồng chính: nhập tên, mùa, địa điểm, ngày tổ chức và thể thức; kiểm tra dữ liệu; tạo giải nháp; thiết lập điều lệ và mở đăng ký. Ngoại lệ: thiếu trường bắt buộc hoặc thể thức không hỗ trợ thì từ chối. Hậu điều kiện: giải có ID riêng; người xem chỉ thấy sau khi công bố.

### UC03. Đăng ký đội và cầu thủ
Tác nhân: BTC/Admin. Tiền điều kiện: giải cho phép đăng ký. Luồng chính: chọn giải, thêm đội hoặc chọn đội đã tồn tại; nhập danh sách cầu thủ, số áo; kiểm tra trùng; duyệt đăng ký. Ngoại lệ: trùng đội, cầu thủ đã thuộc đội khác trong giải, số áo sai hoặc hết hạn đăng ký thì thông báo. Hậu điều kiện: danh sách đội/cầu thủ được lưu đúng giải, đủ điều kiện lập lịch.

### UC04. Chia bảng và lập lịch
Tác nhân: BTC/Admin. Tiền điều kiện: giải có đủ đội hợp lệ và đã chọn thể thức. Luồng chính: phân bảng nếu có, xác nhận thứ tự đội; sinh cặp vòng tròn hoặc tạo cặp loại trực tiếp; đặt ngày giờ và sân; kiểm tra xung đột; lưu lịch và công bố. Ngoại lệ: thiếu đội, số đội KO ngoài phạm vi, cặp trùng hoặc lịch xung đột thì yêu cầu điều chỉnh. Hậu điều kiện: lịch đấu thuộc giải hiện tại, mỗi trận liên kết hai đội hợp lệ.

### UC05. Cập nhật kết quả
Tác nhân: BTC/Admin. Tiền điều kiện: trận đã được lập và người nhập có quyền trên giải. Luồng chính: chọn trận, nhập tỷ số, sự kiện và trạng thái; kiểm tra dữ liệu; nếu KO hòa nhập kết quả luân lưu/đội thắng theo điều lệ; xác nhận; hệ thống lưu và tính lại bảng xếp hạng nếu là vòng bảng. Ngoại lệ: tỷ số âm/trống, thiếu đội thắng KO, dữ liệu mâu thuẫn hoặc không có quyền; thông báo và không ghi dữ liệu không hợp lệ. Hậu điều kiện: kết quả có thể tra cứu; xếp hạng và thống kê phản ánh dữ liệu đã xác nhận.

### UC06. Tra cứu thông tin
Tác nhân: người xem. Tiền điều kiện: giải đã công bố. Luồng chính: mở cổng thông tin, chọn giải, chọn đội/lịch/kết quả/BXH/thống kê/tin tức/điều lệ; hệ thống đọc đúng phạm vi giải. Ngoại lệ: không có dữ liệu thì hiển thị thông báo; giải nháp hoặc ID sai thì không công khai dữ liệu. Hậu điều kiện: chỉ đọc dữ liệu, không sửa.

### UC07. Kết thúc giải
Tác nhân: BTC/Admin. Tiền điều kiện: các trận quyết định đã xác nhận và đội vô địch xác định được. Luồng chính: kiểm tra giải; công bố vô địch, kết quả và tổng kết; chuyển trạng thái hoàn thành; giữ dữ liệu để tra cứu. Ngoại lệ: còn trận quyết định chưa có kết quả hoặc chưa giải quyết đồng hạng thì không kết thúc. Hậu điều kiện: giải được lưu lịch sử.

## 9. Quy trình nghiệp vụ tổng thể

```mermaid
flowchart TD
  A["Tạo giải / thiết lập điều lệ"] --> B["Đăng ký đội và cầu thủ"]
  B --> C["Chốt danh sách"]
  C --> D{"Thể thức"}
  D -->|Vòng tròn| E["Lập lịch toàn giải"]
  D -->|Vòng bảng + loại trực tiếp| F["Chia bảng và lập lịch vòng bảng"]
  D -->|Loại trực tiếp| G["Lập cặp loại trực tiếp"]
  E --> H["Nhập, kiểm tra, xác nhận kết quả"]
  F --> H
  H --> I["Tính BXH và thống kê"]
  I --> J{"Có vòng loại trực tiếp?"}
  J -->|Có| G
  J -->|Không| L["Xác nhận kết quả cuối"]
  G --> K["Xác nhận đội thắng / trận tiếp theo"]
  K --> L
  L --> M["Kết thúc giải và lưu lịch sử"]
```

## 10. Tiêu chí chốt bước 2 và chuyển bước 3

- [x] Xác định tên, hiện trạng, mục tiêu và phạm vi MVP.
- [x] Phân loại tác nhân và trách nhiệm P0/P1.
- [x] Xác định thể thức, quy tắc nghiệp vụ và yêu cầu chức năng/phi chức năng.
- [x] Lập sơ đồ chức năng, đặc tả Use Case và quy trình nghiệp vụ.
- [ ] Đối chiếu quy chế thực tế và mẫu báo cáo giảng viên (nếu có); quy tắc số áo, đối đầu và KO là giả định thiết kế.
- [ ] Thiết kế ERD, lược đồ SQL và các ràng buộc ở bước 3.

**Lưu ý khi làm báo cáo:** Phần này mô tả yêu cầu và phương án dự kiến. Chương triển khai và kiểm thử chỉ đánh dấu đạt khi mã nguồn, dữ liệu và bằng chứng chạy thật xác nhận. Không ghi kết quả phỏng vấn, khảo sát định lượng hoặc số liệu thử nghiệm chưa thực hiện.
