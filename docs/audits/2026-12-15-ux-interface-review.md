# Rà soát thao tác và độ đồng bộ giao diện — 15/12/2026

## Phạm vi và phương pháp

- Bản local của nhánh `fix/audit-findings-20261208`, gồm các sửa nội dung Humanizer và bỏ chú thích footer chưa commit. Đây không phải kiểm tra bản production hiện tại.
- Surface brief: **Operate** — người học thử thuật toán, đối chiếu phép tính, mang kết quả ra ngoài và quay lại bài đang làm. Giữ nhận diện hiện có, không đề xuất thay toàn bộ thiết kế.
- Áp dụng `ux-workflow-check` qua 6 vòng theo mục đích người dùng; áp dụng playbook **audit** của Impeccable để kiểm tra implementation và độ nhất quán. Không chạy quy trình critique hai assessment.
- Chromium headless; desktop 1440×1000, các viewport 320, 375, 720 và 768 px. Sáng/tối, thao tác bàn phím, DOM/accessibility semantics, mã nguồn và screenshot. Viewport mobile là mô phỏng, chưa phải điện thoại vật lý hoặc thao tác chạm thật.
- Frontend Vite cổng 18115, API FastAPI public không database cổng 18116. Build public mới được phục vụ cùng API ở 18117 để kiểm tra asset và first paint.
- Impeccable context đã không chạy được ở lượt trước. Lần gọi detector thực tế `impeccable detect frontend/src --json` trả `Permission denied` (126). Không có kết quả detector; không xem đây là bằng chứng giao diện sạch. Đọc context/source trực tiếp; không tìm thấy PRODUCT.md hoặc DESIGN.md.
- Chỉ thêm báo cáo và bằng chứng local trong lượt này; không sửa source, không commit/deploy. Các thay đổi có từ trước được giữ nguyên.

## Kết luận và điểm sức khỏe

**Implementation integrity: đạt về tính thống nhất tổng thể, còn các lệch cục bộ.** Các hệ mã dùng chung input/output, trạng thái, màu và chế độ sáng/tối. RSA/DH có cấu trúc riêng phù hợp thao tác từng bước. Cần sửa các vấn đề U1–U7 bên dưới; không có cơ sở để redesign.

| Chiều đánh giá | Điểm /4 | Bằng chứng và giới hạn |
|---|---:|---|
| Accessibility | 3 | Tab/Enter, Home/End, phím mũi tên hoạt động trong luồng đã đi; focus rõ; dialog trả focus. Chưa dùng NVDA/VoiceOver hoặc quét đầy đủ WCAG. |
| Performance | 4 | Build thành công; entry JS 119,47 kB trước gzip; test first-paint, lazy RSA, cache asset đều qua. Đây là kiểm tra local, chưa đo mạng di động thực. |
| Theming | 3 | Shared tokens và sáng/tối hoạt động; một số control và liên kết còn theo UA stylesheet thay vì quy ước chung (U6). |
| Responsive | 3 | 9 thuật toán không tràn ngang tại 320/375/768 px trong trạng thái đã đi; vùng nhập khóa/control nhỏ còn lệch (U7). |
| Implementation integrity | 3 | Shared components có hệ thống; còn U1–U5. Detector không chạy được, điểm dựa vào rà thủ công. |
| **Tổng** | **16/20** | **Good — cần sửa các điểm yếu, không phải chứng nhận WCAG hay bảo đảm mọi tổ hợp đầu vào.** |

7 phát hiện: **0 P0, 1 P1, 4 P2, 2 P3**. Chưa gặp lỗi chặn toàn bộ luồng chính trong các ca đã kiểm chứng.

## Các phát hiện và hướng sửa

### U1 — P1: Có thể mất bài khi bấm Đặt lại hoặc Tạo ví dụ

- **UX:** S2 friction; loại bảo toàn công việc; layer frontend; **[observed]**.
- **Vị trí:** `frontend/src/shared/components/CipherActions.tsx:19`, `frontend/src/features/caesar/hooks/useCaesarCipher.ts:190`, `:204`; các handler tương tự trong workspace và RSA.
- **Tái hiện:** nhập `Bài tập của tôi`, bấm Tạo ví dụ → thành `Hello World`. Bấm Đặt lại → văn bản, khóa, kết quả biến mất; không có confirm/undo. Đã đếm sự kiện dialog khi reset Caesar: 0. Đặt lại tất cả trên header lại có xác nhận.
- **Tác động:** người học có thể mất bài đang đối chiếu chỉ vì muốn xem mẫu hoặc bấm nhầm nút cạnh Mã hóa. Lịch sử thường chỉ giữ metadata, không phục hồi bài được.
- **Sửa:** thống nhất guard khi thao tác thay thế/xóa cả bài có dữ liệu; không hỏi ở trạng thái trống. Giải thích rõ phần nào bị thay thế. Không lưu tự động khóa bí mật để giải quyết vấn đề này. Undo chỉ dùng cho dữ liệu có thể giữ an toàn trong bộ nhớ.
- **Nhóm:** error prevention / consistency. Không khẳng định vi phạm WCAG cụ thể. Gợi ý `$impeccable harden`.

### U2 — P2: Muốn thử giải mã lại phải tự chuyển kết quả trước khi đổi chế độ

- **UX:** S2; loại liên kết hành trình; layer frontend; **[observed]** về hành vi, **[inferred]** về nhu cầu thêm shortcut.
- **Vị trí:** `frontend/src/features/caesar/hooks/useCaesarCipher.ts:46`, `frontend/src/features/caesar/components/OutputPanel.tsx`; shared result actions ở các hệ mã tương tự.
- **Tái hiện:** `Hello World` + 3 → `Khoor Zruog`; bấm Giải mã → input vẫn `Hello World`, kết quả cũ bị xóa. Nếu chưa sao chép bản mã, phải chạy lại hoặc lấy từ nơi đã xuất.
- **Tác động:** người học muốn kiểm tra tính đảo ngược phải nhớ thứ tự sao chép → đổi chế độ → dán; dễ giải mã nhầm chính bản rõ.
- **Sửa:** action tùy chọn “Dùng kết quả để giải mã/mã hóa” chuyển dữ liệu và giữ khóa trong cùng bước, không tự gửi yêu cầu. Với Playfair/Hill cần nêu rõ dùng bản thô hay bản lọc; RSA cần giữ metadata gói bản mã. Chưa đề xuất dùng một handler chung bất chấp khác biệt thuật toán.
- **Nhóm:** efficiency / recognition. `$impeccable onboard` hoặc `$impeccable harden`.

### U3 — P2: Tổng ký tự không khớp các nhóm khi có emoji

- **UX:** S2; loại tính đúng đắn của phần giải thích; layer frontend; **[observed]**.
- **Vị trí:** `frontend/src/features/caesar/components/OutputPanel.tsx:151`; status chiều dài cũng dùng `.length`.
- **Tái hiện:** input `A😀`, khóa 3. Phân tích hiển thị Tổng ký tự = 3, Chữ hoa = 1, Chữ thường = 0, Ký tự giữ nguyên = 1. Các nhóm cộng thành 2.
- **Nguyên nhân:** tổng dùng UTF-16 `String.length`, nhóm dùng `Array.from` theo code point.
- **Sửa:** thống nhất đơn vị code point với nhóm đã có; rà các nhãn “ký tự” ở result/history và các thuật toán khác, không thay giới hạn byte của server. Chưa kết luận mọi bộ đếm khác đều có cùng lỗi.
- **Nhóm:** match with real world / implementation integrity. `$impeccable harden`.

### U4 — P2: Vùng làm bài bị đẩy xuống khá xa trước thao tác đầu tiên

- **UX:** S2; loại phân cấp thông tin; layer frontend; **[observed]** về bố cục, **[inferred]** về ảnh hưởng đến tốc độ bắt đầu.
- **Vị trí:** `frontend/src/app/styles.css:502–523`, hero/view switch/practice notice trong `frontend/src/app/App.tsx`.
- **Bằng chứng:** desktop 1440×1000 phải qua hero, khu vực làm việc, thông báo và lưới 9 thuật toán (3 hàng, mỗi card tối thiểu 96 px); vùng nhập đầu tiên bắt đầu khoảng y=1080 trong screenshot Caesar. Mobile 375 px đã chuyển sang select nhưng input vẫn ở dưới màn hình đầu.
- **Tác động:** người quay lại muốn xử lý một đoạn văn phải cuộn qua phần chọn/giới thiệu lặp lại. Đây không phải lý do xóa thông báo dữ liệu gửi tới máy chủ.
- **Sửa:** compact bộ chọn khi đã chọn thuật toán, giảm khoảng cách giới thiệu; giữ lựa chọn đổi thuật toán và thông báo dữ liệu rõ ràng. Dùng ảnh trước/sau ở cùng viewport để đánh giá thay vì chỉ giảm padding hàng loạt.
- **Nhóm:** hierarchy / efficiency. `$impeccable layout`.

### U5 — P2: Dừng chờ xuất hiện xa nút đang xử lý

- **UX:** S2; loại phục hồi khi chờ lâu; layer frontend; **[observed]**.
- **Vị trí:** `frontend/src/shared/components/ServerWaitStatus.tsx:22`, được đặt ở đầu `.workspace` trong App.
- **Tái hiện:** mô phỏng chậm Caesar 9 giây ở 375×812. Sau 5 giây nút Dừng chờ có trong DOM, nhưng top = −1222,8 px, bottom = −1178,8 px khi người dùng ở scrollY=1540. Screenshot vùng nhìn chỉ có “Đang xử lý…”, không thấy Dừng chờ.
- **Điểm vẫn tốt:** cuộn lên và bấm Dừng chờ hoạt động; `Hello World` được giữ, thông báo giải thích server có thể vẫn xử lý yêu cầu cũ.
- **Sửa:** đặt trạng thái chờ lâu và action hủy chờ gần action gửi đang active; có thể giữ banner tổng quát để thông báo, nhưng không dùng banner đầu trang làm lối thoát duy nhất. Giữ đúng nghĩa dừng chờ ở client.
- **Nhóm:** status visibility / user control. `$impeccable harden` + `$impeccable layout`.

### U6 — P3: Một số control chưa theo cùng kiểu hiển thị

- **UX:** S3 polish; loại đồng bộ control; layer frontend; **[observed]**.
- **Vị trí:** `.algorithm-select-mobile` tại `frontend/src/app/styles.css:2090`, `.practice-notice a`, các select riêng của DES/RSA/DH.
- **Bằng chứng:** bộ chọn thuật toán mobile là khung vuông theo UA; select DES/RSA/DH có border/radius/background riêng. Liên kết policy trong thông báo theo màu UA (light `rgb(0,0,238)`, dark `rgb(158,158,255)`), footer lại theo `--text`.
- **Tác động:** cảm giác một vài phần chưa hoàn thiện dù chức năng dùng được. Không xem native select là lỗi; giữ native interaction và chỉ đồng bộ lớp trình bày.
- **Sửa:** một bộ token/class control với border, radius, background, typography và focus chung; style link theo cùng quy ước có gạch chân. Không đổi các mẫu tab có nhiệm vụ khác nhau chỉ để giống hình thức.
- **Nhóm:** theming / consistency. `$impeccable polish`.

### U7 — P3: Kích thước vùng nhập/chọn trên mobile chưa đồng đều

- **UX:** S3; loại độ thuận tiện thao tác; layer frontend; **[observed]** về kích thước, **[inferred]** về trải nghiệm ngón tay.
- **Vị trí:** media query `frontend/src/app/styles.css:2114`; key controls và các select/summary riêng trong RSA/DH.
- **Đo tại 375 px:** nút thường ≥44 px; key Caesar/Vigenère/Playfair/DES cao 39 px, Affine 41 px, ô Hill khoảng 38,8 px; chọn độ dài DH 40 px; summary giải thích RSA 22 px. Input DH cao 44 px. Summary có vùng trống xung quanh, không kết luận vi phạm WCAG 2.5.8 chỉ từ chiều cao.
- **Sửa:** thống nhất control tương tác chính tối thiểu 44 px trên pointer coarse, thêm padding cho summary phù hợp; giữ ma trận đủ gọn trên 320 px. Kiểm tra cả chiều rộng và khoảng cách, không chỉ kéo cao từng nút.
- **Nhóm:** responsive / consistency. `$impeccable adapt`, rồi `$impeccable polish`.

## Walkthrough theo mục đích người dùng

Các bảng dưới là G2: kỳ vọng / thực tế / căn cứ / phần còn thiếu ở **từng bước**. S1 = chặn, S2 = gây vướng, S3 = hoàn thiện. Các vòng đều được kiểm lại theo 4 lens: dùng mục đích người học; phát hiện gắn với bước cụ thể; có trạng thái trống/lỗi/quay lại; không dùng cảm giác “đủ tốt” để kết thúc.

### Vòng 1 — người mới, desktop, muốn hiểu một bài Caesar

**G1:** Khi mới học phép dịch chữ, tôi muốn nhập một ví dụ và giải mã lại để biết mình hiểu đúng.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Vào trang chưa có dữ liệu | Nhận ra nơi bắt đầu | [observed] có Tạo ví dụ, input/output trống; input dưới fold desktop | U4: điểm bắt đầu gọn hơn |
| Gõ bài, thử khóa sai rồi sửa | Biết cần sửa gì | [observed] khóa `abc` chặn gửi; sửa 3 dùng được | Không |
| Chạy và đọc kết quả | Thấy bản mã và phân tích | [observed] Hello World → Khoor Zruog, tab Phân tích mở được | Không |
| Thử giải mã ngược | Dùng ngay kết quả vừa nhận | [observed] đổi chế độ xóa kết quả, giữ input cũ | U2 |
| Xem mẫu khác/đặt lại | Không mất bài ngoài ý muốn | [observed] ghi đè/xóa ngay | U1 |
| Sang lịch sử rồi quay lại | Tiếp tục cùng bài | [observed] draft giữ; hủy reload giữ bài trong public test | Không |

**G3:** Builder nhìn thành hai chế độ độc lập ↔ người học sống trong một vòng làm thử rồi kiểm chứng. Giả định ngầm: đã copy trước đổi chế độ (vi phạm → mất bản mã); Tạo ví dụ chỉ bấm lúc trống (vi phạm → ghi đè bài). Phần thiếu theo bước đã liệt kê đầy đủ ở cột cuối.

**G4:** U1 / bảo toàn công việc / frontend / S2 / observed; U2 / liên kết bước / frontend / S2 / observed + inferred nhu cầu; U4 / phân cấp / frontend / S2 / observed + inferred tác động. Lens 4/4 đạt. **3 gap mới.**

### Vòng 2 — người dùng quen, mobile, đang vội xuất kết quả bài tập

**G1:** Tôi muốn đổi hệ mã, làm nhanh và tải bản kết quả để nộp.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Mở màn hẹp khi chưa làm bài | Chọn đúng thuật toán nhanh | [observed] native select đủ 9 lựa chọn, không tràn 320/375 px | U6: style select |
| Nhập/chọn khóa | Vùng thao tác đều và dễ nhắm | [observed] control 38,8–44 px tùy hệ mã | U7 |
| Chạy mẫu và mở phân tích | Kết quả vẫn đọc được trên điện thoại | [observed] 7 hệ mã text trả 200; RSA mobile suite cũng đi qua number/text/sign/PEM | Không |
| Gặp sai dữ liệu rồi sửa | Giữ được bài | [observed] DES wrong padding/UTF-8 và RSA invalid input có ca phục hồi; không cần nhập lại mọi thứ | Không |
| Tải kết quả, rời đi rồi trở lại Công cụ | Có file thật và giữ bản đang mở | [observed] download text/JSON; draft và key giữ khi đi qua lịch sử | Không |

**G3:** Builder nhìn thành responsive là không tràn ↔ người dùng cần các vùng nhập và chọn có nhịp thao tác quen thuộc. Giả định: mọi control nhỏ đều dễ chạm (vi phạm → thao tác thiếu nhất quán); control native đã tự đồng bộ hình thức (vi phạm → các vùng nhìn như nhiều kiểu ghép lại).

**G4:** U6 / control style / frontend / S3 / observed; U7 / kích thước control / frontend / S3 / observed + inferred tác động. U4 lặp lại. Lens 4/4 đạt. **2 gap mới.**

### Vòng 3 — người học hoài nghi, desktop, muốn đối chiếu Unicode và phép tính

**G1:** Tôi muốn biết thuật toán thực sự đổi ký tự nào và vì sao số liệu phân tích đúng.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Mở phân tích chưa xử lý | Biết cần làm gì trước | [observed/source] empty analysis hướng dẫn mã hóa/giải mã trước | Không |
| Nhập A😀 rồi xử lý | Tổng và nhóm đếm nhất quán | [observed] tổng 3, nhóm 1+0+1 | U3 |
| So sánh Playfair/Hill | Phân biệt chuẩn hóa và ký tự đệm | [observed] result/raw/filter và analysis có; integration padding qua các ca riêng | Không |
| Kiểm tra DES/RSA/DH | Đối chiếu giá trị từng bước | [observed] DES vector 85E813540F0AB405; RSA trace suite; DH 8/19 và K=2 hai bên | Không |
| Nhập khóa không hợp lệ, sửa rồi quay lại | Không đánh đồng lỗi khóa với lỗi thuật toán | [observed] các ca RSA/Hill invalid, retry và giữ draft đã đi | Không |

**G3:** Builder nhìn chuỗi như số đơn vị UTF-16 ↔ người học đối chiếu các nhóm ký tự trong cùng bảng. Giả định tổng và nhóm cùng đơn vị (vi phạm → số liệu tự mâu thuẫn). Không đề xuất giữ Unicode đã bị Playfair loại bỏ vì đó là hành vi thuật toán có giải thích.

**G4:** U3 / đơn vị thống kê / frontend / S2 / observed. Lens 4/4 đạt. **1 gap mới.**

### Vòng 4 — quay lại sau thất bại, mobile mạng chậm

**G1:** Tôi muốn dừng chờ khi máy chủ chậm và thử lại mà không làm mất bài.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Bắt đầu từ bài mới | Biết input nào đang được dùng | [observed] Tạo ví dụ, input/key rõ | Không |
| Gửi rồi mạng lỗi | Có lời giải thích, giữ input | [observed] route abort, thông báo tiếng Việt; Hello World giữ | Không |
| Thử lại | Không phải viết lại | [observed] bỏ route abort, mã hóa thành công | Không |
| Gửi với độ trễ 9 giây | Có lối dừng tại chỗ đang nhìn | [observed] Dừng chờ xuất hiện trên đầu trang, nằm ngoài viewport | U5 |
| Dừng, trở lại và tiếp tục | Không bị kẹt pending hoặc mất bài | [observed] dừng hoạt động, notice giải thích; input giữ | Không |

**G3:** Builder nhìn một trạng thái chờ chung của ứng dụng ↔ người dùng sống ở đúng vùng vừa gửi bài và muốn thoát khỏi đó. Giả định nhìn thấy banner đầu trang (vi phạm → không tìm ra lối dừng).

**G4:** U5 / khám phá lối dừng / frontend / S2 / observed. U1 còn liên quan khi người dùng muốn reset. Lens 4/4 đạt. **1 gap mới.** Toàn bộ biến thể của các trục bắt buộc đã được đi: mới/quen, vội/hoài nghi/quay lại sau lỗi, desktop/mobile, hiểu công cụ/làm một việc/đối chiếu đầy đủ.

### Vòng 5 — người dùng quen, desktop, thao tác bằng bàn phím để làm một bài duy nhất

**G1:** Tôi muốn làm và kiểm tra bài mà không phải tìm chuột hoặc mất vị trí đang làm.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Đến bài trống, gõ ABC | Thứ tự focus hợp lý | [observed] textarea → Khóa Caesar → Mã hóa → Đặt lại; outline solid | Không |
| Thử khóa sai rồi nhập 3 | Biết tại sao chưa gửi được | [observed vòng 1/4 + source] validation chặn gửi, sửa phục hồi | Không mới |
| Enter để xử lý | Cùng kết quả như chuột | [observed] ABC → DEF | Không |
| Arrow/Home/End đổi thuật toán | Không bị kẹt focus | [observed] ArrowRight chọn Vigenère, Home/End chọn đầu/cuối | Không |
| Mở policy, Esc, quay lại | Trả đúng focus và giữ bài | [observed] footer link được focus lại, ABC giữ sau lịch sử | Không |
| Thu viewport 720×500 rồi tiếp tục | Reflow không làm mất điều khiển | [observed] không tràn ngang; đây là reflow, không phải zoom trình duyệt 200% thật | Không mới |

**G3:** Builder nhìn nhóm control ↔ người dùng cần đường thao tác liên tục và điểm quay lại rõ. Giả định được kiểm: focus có thể thấy, modal không giữ focus sau đóng; nếu sai sẽ mất vị trí. Trong đường đã đi, hai giả định này giữ đúng. Phần thiếu mới: không; U1–U7 vẫn là các đề xuất đã ghi.

**G4:** Không gap mới; tái gặp U1/U2/U4 trong cùng luồng. Layer frontend, mức giữ nguyên bảng trên; basis observed. Lens 4/4 đạt. **0 gap mới — dry 1.**

### Vòng 6 — người mới quay lại sau gián đoạn, mobile, phải mang kết quả ra ngoài

**G1:** Tôi muốn biết file nào đã làm, tải đúng kết quả, rồi tiếp tục bản nháp khi quay lại.

| Bước | Kỳ vọng | Thực tế và căn cứ | Phần thiếu |
|---|---|---|---|
| Có DRAFT, chuyển nguồn File | Không mất bản gõ | [observed] nguồn text và file tách biệt | Không |
| Chọn wrong.csv rồi audit.txt | Báo lỗi nguồn sai, thay lại được | [observed] file không đúng extension bị chặn, file ABC dùng được | Không |
| Chạy và tải kết quả | Có nội dung thật, tên đúng | [observed] audit.encrypted.txt chứa DEF | Không |
| Sang lịch sử và chọn bộ lọc không có kết quả | Không hiểu nhầm bài đã biến mất | [observed] Vigenère/giải mã cho empty state rõ | Không |
| Quay về Công cụ, đổi nguồn và sao chép/dán | Giữ file và bản gõ | [observed] audit.txt còn; DRAFT còn; sao chép → xóa text → Dán trả DRAFT trong browser test | Không |
| Rời/reload và quay lại | Được cảnh báo trước khi bỏ draft | [observed public test] hủy beforeunload giữ bài; chấp nhận reload xóa draft; history metadata vẫn có | Không mới; không yêu cầu tự lưu nội dung nhạy cảm |

**G3:** Builder nhìn text/file/history là các vùng tách biệt ↔ người dùng cần mang kết quả ra ngoài và tiếp tục bài sau gián đoạn. Giả định được kiểm: history không thay thế file đã xuất; draft chỉ sống trong phiên trang. UI đã nói giới hạn; nếu bỏ qua vẫn có nguy cơ nhưng không coi việc chỉ lưu metadata là lỗi cần đổi.

**G4:** Không gap mới; U1/U2/U5 là các rủi ro đã ghi khi thay bài/đổi mode/chờ. Layer frontend, mức giữ nguyên; basis observed. Lens 4/4 đạt. **0 gap mới — dry 2.**

## Bằng chứng hội tụ

```text
Personas / situations tried:
  P1 người mới / desktop / hiểu bài Caesar;
  P2 người dùng quen / vội / mobile / xuất kết quả;
  P3 người học hoài nghi / desktop / đối chiếu Unicode và phép tính;
  P4 quay lại sau lỗi / mobile mạng chậm / dừng chờ và thử lại;
  P5 người dùng quen / bàn phím desktop / làm một bài duy nhất;
  P6 người mới quay lại sau gián đoạn / mobile / file và xuất kết quả.
Last 2 rounds: different lenses [P5, P6] / each zero new gaps.
Unexplored axes: none within the skill's persona axes.
```

Không có nghĩa đã thử mọi tổ hợp input, mọi browser hoặc mọi người dùng khuyết tật. Chưa kiểm screen reader thật, cảm ứng thật, iOS/Safari, bộ gõ/keyboard ảo và mạng production. Các nhận định về nhu cầu shortcut, mức gây vướng do cuộn và độ thuận tiện ngón tay là suy luận có ghi nhãn, nên đối chiếu với người học khi chọn giải pháp.

## Ma trận thao tác và kiểm thử

| Phạm vi | Đã kiểm chứng | Giới hạn |
|---|---|---|
| Caesar, Vigenère, Playfair, Affine, Columnar | Mẫu, text encrypt/decrypt, key validation, file preview/download; phân tích; các vector và Unicode theo suite | Không duyệt mọi độ dài/khóa; bộ đếm U3 xác nhận ở Caesar |
| Hill | Ma trận, keyword, cấp 3/4, random key, phép tính, decrypt/padding, lỗi/khôi phục mạng; mobile encrypt HELP → DPLE | Suite cũ mobile cần đổi selector; test file kỳ vọng 5 MiB không hợp public 16 KiB |
| DES | ECB/CBC text/hex, UTF-8, file/BOM, warnings, lỗi và retry; trace 16 vòng và CBC reversed keys; mobile vector 85E813540F0AB405 | Ca trace tổng hợp thất bại khi sang Hill chưa có khóa; không phải lỗi trace DES |
| RSA | Sinh/nhập khóa, số/văn bản, block UTF-8/file, trace, chữ ký số nguyên, PEM text/file và khóa mã hóa, mismatch/tamper, retry; desktop/mobile | Không dùng khóa thật; chữ ký và gói ciphertext có dữ liệu mẫu |
| Diffie–Hellman | Exchange mẫu, manual params, keypair A/B, shared secret A/B, Caesar bằng K mod 26, lịch sử metadata | Có check layout mobile; chưa chạy toàn bộ suite resilience/timeout riêng của fixture |
| Chung | 9 thuật toán tại 320/375/768; sáng/tối; keyboard; empty/error/return; reset, warning reload; policy; copy/paste; download; history filter/delete/expiry/reuse | Chỉ Chromium mô phỏng, không chứng nhận accessibility đầy đủ |

### Kết quả suite và phân biệt lỗi kiểm thử

- **Public: 17/17 kịch bản qua**, gồm 13 kịch bản thao tác với API thật qua Vite và 4 kịch bản trên build public mới. Bốn ca build kiểm first paint, asset lazy/cache, SPA/API routing và phục hồi khi chunk tải lỗi. Không dùng số test unit ở lượt trước làm kết quả lượt này.
- **RSA mở rộng:** 17 ca qua lần đầu; 1 ca gặp ENOENT khi ghi trace do nhiều suite dùng chung output. Chạy lại riêng ca chữ ký mobile với output riêng: **qua**, tổng 18 ca độc lập được kiểm chứng. Không báo ENOENT là lỗi sản phẩm.
- **Classical/history:** 25 qua, 3 thất bại: assertion cũ `Key Matrix 5×5`, regex `lưu tối đa 1 giờ`, và chọn tab Playfair đang ẩn ở 375 px. Hai assertion text cần cập nhật theo copy hiện có; mobile cần dùng combobox. Public tests đã kiểm lại history thực tế.
- **Hill:** 8 qua; 4 thất bại trước khi dừng, 1 bị ngắt, 5 chưa chạy. Ba ca mobile mắc selector tab đang ẩn; ca file desktop chạy lại riêng xác nhận lệch kỳ vọng 5 MiB với public 16 KiB. Đã đi riêng mobile encrypt/layout, không tuyên bố toàn bộ suite Hill xanh.
- **DES:** 8 ca qua trước khi dừng; các ca mobile mắc selector tab đang ẩn; hai ca desktop bị ảnh hưởng trace ENOENT. Rerun riêng: CBC trace **qua**; ca phân tích DES→Hill thất bại tại nút giải mã Hill đang disabled do chưa nạp khóa Hill. Các bước trace DES phía trước đã qua. Không tuyên bố toàn bộ suite DES xanh.
- Các suite ban đầu chạy đồng thời và dùng chung `test-results/` gây va chạm trace. Những ca cần xác minh được chạy lại ở thư mục output riêng. Dev server có lần dừng và được mở lại; beforeunload của browser audit được xử lý trước khi tiếp tục. Các lỗi môi trường này không được tính thành gap UX.
- Build public thành công, entry JS 119,47 kB trước gzip (39,87 kB gzip). `git diff --check` qua. Không viết test mới trong lượt audit.

Bằng chứng local: `output/playwright/ux-audit-20261215/` (được ignore), gồm ảnh desktop/mobile các thuật toán, ảnh trạng thái chờ, log suite, các trace chạy lại và file `audit.encrypted.txt`. Log/screenshot có trạng thái mẫu của phiên kiểm thử, không phải dữ liệu thật của người dùng. Không đưa generated artifacts vào commit.

## Thứ tự thực hiện đề xuất

1. **U1 — `$impeccable harden`:** guard thay/xóa toàn bài khi có dữ liệu; thống nhất header/workspace/example.
2. **U3, U5 — `$impeccable harden`:** sửa đơn vị thống kê và đặt lối dừng cạnh thao tác đang chờ; thêm kiểm chứng regression có ý nghĩa cho hai hành vi.
3. **U2 — `$impeccable onboard`:** thêm luồng dùng kết quả cho chiều ngược lại, bảo toàn raw/padding/metadata tương ứng.
4. **U4 — `$impeccable layout`:** làm gọn khu chọn thuật toán để tới bài sớm hơn, giữ thông báo dữ liệu.
5. **U6, U7 — `$impeccable adapt`:** đồng bộ select/link/control và vùng thao tác mobile; kiểm 320, 375, 768, desktop sáng/tối.
6. Đồng bộ các E2E cũ với copy, mobile selector và public limits; nạp khóa Hill rõ ràng trong test tổng hợp. Dùng output riêng khi chạy các suite song song.
7. **`$impeccable polish`** sau cùng: so ảnh trước/sau, rà focus/trạng thái và chạy lại audit sau các sửa đổi.

Có thể xử lý các nhóm theo thứ tự trên hoặc gom vào một đợt. Chưa có thay đổi triển khai nào trong báo cáo này.

## Triển khai theo phương án đã xác nhận — 15/12/2026

- Giữ lưới thuật toán và bố cục đầu trang (Q4).
- Xác nhận trước Đặt lại/Tạo ví dụ khi phần đang thao tác có dữ liệu; hủy xác nhận giữ bài. Không lưu thêm dữ liệu vào trình duyệt.
- Thay Xóa kết quả bằng Dùng để giải mã/mã hóa ở các luồng đối xứng, RSA số/văn bản và Caesar dùng khóa DH. Dùng bản đang hiển thị, chuyển sang Văn bản, giữ khóa, đổi chiều, xóa kết quả cũ và không tự chạy. Chữ ký giữ thao tác riêng.
- Sửa bộ đếm Caesar theo code point; thống nhất các bộ đếm kết quả tương ứng.
- Đưa Dừng chờ về vùng thao tác, giữ ngưỡng 5 giây và đầu vào khi hủy chờ.
- Đồng bộ native select, focus liên kết/summary và vùng chạm tối thiểu 44 px trên mobile.
- Cập nhật unit test và các E2E liên quan nhãn mới, bộ chọn mobile, thông báo giới hạn Hill và xác nhận thay ví dụ PEM.

Kiểm chứng: 617 test frontend và 17 E2E public với API thật qua; lint, typecheck và build public qua. Trình duyệt kiểm tra cả 9 thuật toán tại 320/375/1440 px không tràn ngang. Kiểm tra trực tiếp chuyển chiều và dừng chờ bằng phản hồi API mô phỏng; ảnh local trong `output/playwright/ux-fix-*.png`. Không commit hay deploy trong lượt triển khai này.
