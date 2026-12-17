# Chính sách bảo vệ dữ liệu cá nhân — Cipher Workbench

**Phiên bản:** 0.4 · **Cập nhật:** 17/12/2026 · **Ngày hiệu lực:** 17/12/2026.

## 1. Người vận hành và phạm vi

Cipher Workbench là công cụ thực hành mã hóa, giải mã, chữ ký RSA và trao đổi khóa Diffie–Hellman.

- **Cá nhân vận hành:** Trần Quang Anh.
- **Email tiếp nhận yêu cầu về dữ liệu và phản ánh sự cố:** [quanhh0712@gmail.com](mailto:quanhh0712@gmail.com).

Bạn không cần tạo tài khoản hoặc cung cấp họ tên, email, số điện thoại để sử dụng các công cụ. Khi chủ động liên hệ qua email, thông tin trong thư được xử lý như mô tả dưới đây.

## 2. Dữ liệu được xử lý và mục đích

| Nhóm dữ liệu | Mục đích xử lý |
| --- | --- |
| Văn bản, số đầu vào, thuật toán, thao tác và tham số | Thực hiện phép toán trên máy chủ và trả kết quả |
| Nội dung, tên file và tham số đi kèm | Xử lý file, hiển thị xem trước và trả file kết quả |
| Khóa công khai, khóa bí mật hoặc khóa riêng, chữ ký và mật khẩu mở khóa RSA nếu bạn cung cấp | Thực hiện phép toán hoặc đọc khóa được bảo vệ bằng mật khẩu trên máy chủ |
| Thời điểm, thuật toán, thao tác, loại đầu vào, độ dài hoặc kích thước, trạng thái và thời gian xử lý | Hiển thị lịch sử thao tác trên trình duyệt |
| Số đầu vào, khóa công khai, chữ ký và giá trị khôi phục của chữ ký RSA số nguyên khi có | Xem chi tiết và dùng lại dữ liệu xác minh từ lịch sử trình duyệt |
| Lựa chọn giao diện sáng/tối | Ghi nhớ giao diện trên thiết bị |
| Loại lỗi, phương thức và đường dẫn yêu cầu, thời điểm, vị trí mã gặp lỗi; URL có thể gồm chuỗi truy vấn | Theo dõi, chẩn đoán lỗi và hoạt động kỹ thuật của dịch vụ |
| Email người gửi, tên hiển thị nếu có, nội dung và tệp đính kèm trong thư liên hệ | Tiếp nhận, xác minh phù hợp, trả lời yêu cầu và xử lý phản ánh |

**Các phép toán không chạy hoàn toàn trên thiết bị của bạn.** Dữ liệu cần cho yêu cầu được gửi qua HTTPS tới máy chủ. Việc lịch sử không lưu khóa bí mật không có nghĩa khóa chưa được gửi tới máy chủ.

Chỉ sử dụng dữ liệu giả lập và khóa thử nghiệm. Không nhập khóa đang dùng thực tế, mật khẩu tài khoản, giấy tờ định danh, thông tin sức khỏe, tài chính hoặc dữ liệu riêng tư. Không đưa khóa, mật khẩu hay nội dung riêng tư vào URL. Chỉ cung cấp dữ liệu của người khác khi có quyền hợp pháp.

## 3. Lịch sử và dữ liệu trên thiết bị

Lịch sử được ghi **tự động** trong bộ nhớ localStorage của trình duyệt, không đồng bộ giữa các thiết bị. Ứng dụng hiện **không có công tắc tắt lịch sử**.

| Dữ liệu | Thời gian lưu và cách xóa |
| --- | --- |
| Lịch sử thao tác | Hết hạn sau **1 giờ từ khi tạo**, được dọn khi ứng dụng đọc lại lịch sử; giới hạn **100 bản ghi và 256.000 byte**. Bản cũ có thể bị loại sớm hơn khi vượt giới hạn. |
| Lựa chọn sáng/tối | Không tự hết hạn; xóa bằng chức năng xóa dữ liệu website trong cài đặt trình duyệt. |
| File kết quả đã tải xuống | Bạn tự quản lý và xóa trên thiết bị hoặc trong thư mục tải xuống. |

Lịch sử không lưu khóa bí mật, mật khẩu mở khóa hoặc nội dung file tải lên. Chế độ chữ ký RSA số nguyên có các trường bổ sung nêu tại mục 2.

Bạn có thể xóa toàn bộ tại **Lịch sử thao tác**. Chức năng xóa riêng hiện có trong chi tiết chữ ký được hỗ trợ, không có cho mọi loại bản ghi. Bạn cũng có thể xóa dữ liệu website trong cài đặt trình duyệt. Xóa lịch sử không xóa lựa chọn sáng/tối hoặc log máy chủ.

Nếu trang đóng hoặc trình duyệt ngừng hoạt động, dữ liệu hết hạn có thể còn trên thiết bị đến lần ứng dụng đọc và dọn tiếp theo. Người dùng chung hồ sơ trình duyệt có thể xem lịch sử này.

## 4. Bên nhận dữ liệu, hạ tầng và thời gian lưu

### Máy chủ và nhà cung cấp hạ tầng

Website sử dụng **Render**. Máy chủ xử lý được cấu hình tại **Singapore, ngoài Việt Nam**. Dữ liệu cần cho phép toán được truyền tới hạ tầng này; vị trí máy chủ không bảo đảm mọi log, bản sao hoặc dữ liệu hạ tầng đều chỉ được xử lý tại Singapore.

Bản public tắt cơ sở dữ liệu và lịch sử thao tác trên máy chủ. Điều đó không đồng nghĩa dịch vụ không có log kỹ thuật hoặc mọi bản sao trong bộ nhớ, file tạm và hạ tầng đều bị xóa ngay khi trả kết quả.

Người vận hành xác nhận sử dụng gói Render miễn phí và không bật thêm analytics, dịch vụ giám sát, chuyển/lưu log hoặc sao lưu ngoài cấu hình dự án. Các luồng ứng dụng đã rà soát không tích hợp công cụ phân tích quảng cáo hoặc API AI.

Người vận hành xác nhận workspace Render của dự án sử dụng gói **Hobby**. Theo [tài liệu Render](https://render.com/docs/logging), log dịch vụ trong trình xem của gói này được giữ **7 ngày**. Thời hạn này áp dụng cho log khả dụng trong trình xem, không phải cam kết xóa vật lý mọi bản sao kỹ thuật sau đúng 7 ngày. Các xử lý hạ tầng khác phụ thuộc dịch vụ nhà cung cấp.

Máy chủ có log lỗi và access log. Đường dẫn được ghi có thể bao gồm chuỗi truy vấn của URL; không suy từ việc log lỗi giới hạn trường rằng mọi lớp log đều không có dữ liệu khác.

File tải lên được máy chủ đọc để xử lý; framework có cơ chế đóng file khi kết thúc xử lý yêu cầu. Việc đóng file không bảo đảm xóa vật lý mọi bản sao trong bộ nhớ, lưu trữ tạm hoặc hạ tầng. Không có cam kết khôi phục được nội dung phép toán đã gửi.

### Thư liên hệ và hồ sơ yêu cầu

Thư được chuyển qua dịch vụ email của người gửi và hộp thư **Gmail** tiếp nhận. Thời hạn lịch sử trình duyệt 1 giờ không áp dụng cho thư liên hệ. Không có cam kết dữ liệu email chỉ được xử lý tại Việt Nam hoặc Singapore.

Thư liên hệ và hồ sơ yêu cầu được giữ **tối đa 12 tháng sau khi xử lý xong**, để theo dõi kết quả và giải quyết phản hồi liên quan; có thể xóa sớm khi không còn cần thiết hoặc theo yêu cầu hợp lệ. Nếu cần giữ vì tranh chấp hoặc nghĩa vụ pháp luật, chỉ giữ phần cần thiết, ghi căn cứ và xem xét lại hằng tháng.

Phạm vi xóa do người vận hành quản lý gồm thư nhận, thư trả lời, tệp tải về, hồ sơ theo dõi và bản sao liên quan. Thư Gmail đến hạn được xóa vĩnh viễn khỏi Thùng rác. Việc này không bảo đảm bản sao tại nhà cung cấp hoặc hộp thư của người gửi được xóa cùng lúc.

## 5. Quyền của bạn và cách gửi yêu cầu

Theo phạm vi pháp luật áp dụng, bạn có quyền được biết; đồng ý, không đồng ý hoặc rút lại đồng ý; xem, chỉnh sửa, yêu cầu cung cấp hoặc xóa dữ liệu, hạn chế hoặc phản đối xử lý; khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường.

Việc mở trang, đọc chính sách hoặc im lặng không được coi là đồng ý cho mọi hoạt động xử lý. Bạn có thể ngừng gửi yêu cầu mới và xóa dữ liệu trình duyệt; các thao tác đó không xóa log hạ tầng.

Gửi yêu cầu tới **[quanhh0712@gmail.com](mailto:quanhh0712@gmail.com)**, có thể dùng tiêu đề **“Yêu cầu về dữ liệu — Cipher Workbench”**. Nêu quyền muốn thực hiện, khoảng thời gian và thao tác liên quan, cùng thông tin tối thiểu giúp xác định yêu cầu. Không gửi khóa bí mật, mật khẩu, giấy tờ định danh hoặc toàn bộ tài liệu nhạy cảm trong thư ban đầu.

**Trần Quang Anh** chịu trách nhiệm theo dõi hộp thư ít nhất mỗi ngày làm việc, tiếp nhận, xác minh trong mức cần thiết, xử lý và trả lời kết quả. Với dữ liệu trong thư liên hệ, ưu tiên phản hồi về địa chỉ đã gửi thư gốc. Khi có nghi ngờ hợp lý, người vận hành có thể đề nghị thêm thông tin phù hợp để xác minh quyền đối với dữ liệu cụ thể; không mặc định yêu cầu CCCD, mật khẩu hoặc khóa bí mật.

- **Lịch sử chỉ nằm trên trình duyệt:** bạn xem/xóa trên thiết bị của mình theo mục 3. Người vận hành không có bản lịch sử server public để truy xuất thay bạn.
- **Thư liên hệ:** người vận hành kiểm tra dữ liệu và bản sao trong phạm vi quản lý.
- **Log hạ tầng:** kiểm tra dữ liệu còn khả dụng và phối hợp Render khi cần; không cam kết tìm được mọi phép toán hoặc xóa riêng một dòng log.

Nếu dữ liệu không còn hoặc không xác định được bản ghi, kết quả trả lời sẽ nêu phạm vi đã kiểm tra và giới hạn thực tế. Không yêu cầu gửi lại nội dung hoặc khóa đã dùng chỉ để mô tả một lần thử.

### Thời hạn xử lý

Các thời hạn dưới đây theo khoản 2–4 Điều 5 [Nghị định 356/2025/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf), tính từ khi nhận yêu cầu đúng thủ tục.

| Loại yêu cầu | Phản hồi, hướng dẫn | Thực hiện | Nếu cần bên xử lý hoặc bên thứ ba | Gia hạn một lần tối đa |
| --- | --- | --- | --- | --- |
| Rút đồng ý, hạn chế, phản đối xử lý | 2 ngày làm việc | 15 ngày | 20 ngày | Thêm 15 ngày |
| Xem, chỉnh sửa, cung cấp dữ liệu | 2 ngày làm việc | 10 ngày | 15 ngày | Thêm 10 ngày |
| Xóa dữ liệu | 2 ngày làm việc | 20 ngày | 30 ngày | Thêm 20 ngày |

Chỉ thời hạn phản hồi 2 ngày được tính theo ngày làm việc; các mốc còn lại là ngày. Cột cần bên xử lý hoặc bên thứ ba không được cộng tuần tự vào thời hạn thông thường. Nếu cần gia hạn, người vận hành thông báo lý do, hạn mới và phải chứng minh việc gia hạn cần thiết, hợp lý. Các ngoại lệ khi thực hiện quyền được xem xét theo quy định pháp luật áp dụng.

## 6. Bảo vệ dữ liệu và phản ánh sự cố

Ứng dụng public sử dụng HTTPS và giới hạn trường ghi vào lịch sử trình duyệt. Những biện pháp này không bảo đảm an toàn tuyệt đối hoặc mã hóa đầu cuối.

Báo sự cố nghi ngờ lộ hoặc sử dụng sai dữ liệu qua **[quanhh0712@gmail.com](mailto:quanhh0712@gmail.com)**. Nêu thời điểm, biểu hiện và đường dẫn liên quan; không đưa dữ liệu riêng tư vào URL hoặc gửi thêm khóa, mật khẩu để chứng minh sự cố.

Người vận hành tiếp nhận, đánh giá ảnh hưởng, giữ bằng chứng tối thiểu và phối hợp Render/Google khi liên quan. Việc thông báo cho cơ quan có thẩm quyền và người bị ảnh hưởng được xác định theo tình huống và quy định áp dụng. Thời gian khắc phục phụ thuộc nguyên nhân và phạm vi sự cố.

## 7. Cập nhật chính sách

Chính sách được rà soát khi thay đổi loại dữ liệu, mục đích, bên nhận, thời gian lưu hoặc cách thực hiện quyền. Phiên bản, ngày cập nhật và ngày hiệu lực được thể hiện ở đầu tài liệu khi bản công bố được duyệt. Thay đổi cần xin đồng ý theo pháp luật áp dụng phải được xử lý bằng cơ chế phù hợp; việc đăng bản chính sách mới không tự tạo ra sự đồng ý của người dùng.
