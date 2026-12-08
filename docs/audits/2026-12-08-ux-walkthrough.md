# Phụ lục walkthrough UX — 08/12/2026

Liên quan: [báo cáo tổng hợp](2026-12-08-performance-security-ux.md). Ký hiệu **O** = observed: browser thực, test đã chạy hoặc đọc code; **I** = inferred từ ý định sử dụng. Không phải phỏng vấn người dùng thật. Các personas là giả thuyết để tìm workflow gaps, không phải kết luận nghiên cứu thị trường.

Mỗi bước bên dưới ghi **mong đợi / thực tế / cơ sở / phần thiếu**; “không” nghĩa là không tìm thêm thành phần cần thiết tại bước đó trong phạm vi intent. Failure được kiểm qua browser response mock, unit recovery và public browser tests; không giả định tất cả lỗi hosting có cùng biểu hiện.

## Vòng 1 — Người mới, desktop, muốn làm một phép mã hóa

**G1:** Tôi muốn thử Caesar với ví dụ rồi lấy kết quả để hiểu cách dịch chữ.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Mở trang lần đầu | Thấy bài thử ngay / browser nhận trang chờ Render 503 trước app / O live snapshot / thiếu hướng dẫn sản phẩm trong thời gian ingress chờ; F02 |
| Bắt đầu với trang trống | Biết nhập gì / có mô tả, nút ví dụ, khóa và trạng thái trống / O snapshot / không |
| Chạy và đọc | `ABC`, khóa 3 → `DEF` / đúng / O live và E2E classical / không |
| Nếu xử lý lỗi | Hiểu cần thử lại / form và thông báo lỗi có trong recovery tests / O test, I áp dụng cho lần dùng này / không thêm |
| Rời đi rồi quay lại | Biết bản nháp còn không / cảnh báo trước reload, draft không tự persist / O E2E reload/reset / không, đây là đánh đổi privacy đã giải thích |

**G3:** Intent gap: builder thấy ứng dụng sau khi tải ↔ tôi trải nghiệm cả thời gian chờ trước khi ứng dụng tồn tại. Giả định ngầm: server đang thức; khi sai, tôi chỉ thấy trang Render. Các phần thiếu theo từng bước đã nằm ở cột cuối G2.

**G4:** F02 = thời gian đến tác vụ / deploy·frontend / S2 friction (P1 vận hành nếu cần dùng ngay) / O. Phát hiện mới: F02.

## Vòng 2 — Giảng viên quen công cụ, desktop, cần chia sẻ đúng bài

**G1:** Khi chuẩn bị buổi học DH, tôi muốn gửi link đúng thuật toán để học viên vào cùng chỗ và quay lại bài đó.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Mở bài DH | Chọn bài từ giao diện / có DH sau lazy load / O browser / không |
| Chuẩn bị bài từ trạng thái trống | Có ví dụ và hướng dẫn / q, α, số mũ riêng và thứ tự thực hành có mô tả / O snapshot / không |
| Gửi link cho lớp | Link chứa bài đã chọn / URL vẫn `/`, app mặc định Caesar / O browser + App.tsx:98; I nhu cầu giảng dạy / thiếu deep link; F04 |
| Nếu lớp gặp lỗi | Sửa hoặc retry không mất dữ liệu / recovery có sẵn, pending có thể cancel / O code và tests / không thêm |
| Quay lại link đã lưu, dùng Back | Đúng bài trước đó / selection không được ánh xạ URL/history / O code, I kỳ vọng / thiếu state điều hướng không nhạy cảm; F04 |

**G3:** Intent gap: builder thấy lựa chọn trong phiên ↔ tôi cần một địa chỉ bài học có thể chia sẻ. Giả định: chỉ một người thao tác liên tục trên một tab; khi sai, mỗi người phải tự tìm thuật toán. Thiếu theo G2.

**G4:** F04 = khả năng chia sẻ/quay lại / wiring·frontend / S2 / O hành vi, I mức cần thiết. Phát hiện mới: F04.

## Vòng 3 — Học viên gấp, mobile, muốn đối chiếu bài DH và Caesar

**G1:** Tôi muốn tạo khóa chung, mã hóa một chuỗi ngắn, rồi xem lại mình đã làm đúng dữ liệu nào.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Vào bài trên điện thoại | Chọn bài nhanh / select mobile thay dãy tab lớn / O browser 375 px / chỉ deep link đã ghi F04 |
| Chưa có dữ liệu | Biết điều kiện trước / mô tả tham số và ví dụ, vùng kết quả trống có hướng dẫn / O snapshot / không |
| Thiết lập, dùng khóa chung | Hai bên khớp, `ABC` được mã hóa / q23 α5 XA6 XB15 thành công; khóa chung 2, kết quả `CDE` / O live / không |
| Đối chiếu lịch sử | Biết độ dài chuỗi đã chạy / DH Caesar ghi null inputLength trong khi Caesar thường ghi 3 / O localStorage metadata / thiếu số lượng, F05 |
| Nếu lỗi hoặc quay lại | Giữ draft giữa thuật toán, biết reload sẽ mất draft / E2E bảo vệ draft đã qua; thử chuyển lại Caesar vẫn có ABC và khóa 3 / O E2E + browser / không thêm |

**G3:** Intent gap: builder thấy request thành công ↔ tôi cần đối chiếu lần chạy. Giả định: mọi đầu vào text đều có tên `text`; DH dùng `data`, phá metadata. Thiếu theo G2.

**G4:** F05 = đối chiếu kết quả / wiring·data / S2 / O. Phát hiện mới: F05. F02 vẫn tác động khi server ngủ, không đếm lại.

## Vòng 4 — Người hoài nghi, desktop, chỉ muốn học với dữ liệu thử

**G1:** Tôi muốn biết dữ liệu đi đâu và xóa dấu vết trước khi dùng máy chung.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Trước khi nhập | Biết dữ liệu có gửi server không / notice ngay trước form nói rõ, chỉ dùng khóa/dữ liệu thử / O browser / không |
| Trang trống và privacy | Đọc chính sách rồi trở lại / dialog không phá draft, có E2E desktop/mobile / O E2E / không |
| Thử dữ liệu và xem lịch sử | Không giữ bí mật lâu dài / history allowlist, TTL một giờ, không lưu private key/upload / O code + E2E / không |
| Khi không thể lưu lịch sử | Không mất kết quả mà có cảnh báo / UxRecovery test quota/storage error qua / O test / không |
| Xóa và quay lại | Biết xóa gì / reset all có confirm và nói lịch sử còn; lịch sử có nút xóa riêng / O code + E2E / không |

**G3:** Intent gap: builder thấy tiện ích tính toán ↔ tôi cần kiểm soát dữ liệu; khoảng cách này đã được notice và phân biệt reset/history giải quyết trong các luồng kiểm tra. Giả định: người dùng đọc notice; nếu bỏ qua vẫn có rủi ro dùng nhầm dữ liệu thật (I), chưa đủ bằng chứng cần thêm màn hình chặn. Thiếu theo G2: không có gap mới.

**G4:** Không có gap mới; F02 vẫn có thể cản đọc notice trước app. Chưa tính dry vì vẫn còn lens returning-after-failure chưa được đi riêng.

## Vòng 5 — Quay lại sau lỗi, mobile, muốn tiếp tục công việc

**G1:** Sau một lần máy chủ bận, tôi muốn sửa/thử lại mà không phải nhập lại bài.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Vào lại cùng phiên | Draft còn / chuyển DH → Caesar giữ ABC và 3 / O browser / không |
| Không có kết quả mới | Hiểu cần chạy / nút và status phân biệt trạng thái / O snapshot / không |
| Server bận | Báo lỗi dễ hiểu và giữ đầu vào / mock browser 503 chỉ trong tab audit, form giữ dữ liệu / O browser / không |
| Retry | Bỏ mock rồi chạy lại được / request thật trả DEF / O browser / không |
| Dữ liệu số bất thường | Báo lỗi số / probe local DH >4300 chữ số trả INTERNAL_ERROR thay 422 / O TestClient; UI đã có guard nên chủ yếu API caller / thiếu lỗi đầu vào đúng, F01 |
| Bị ngắt rồi quay lại | Hủy reload giữ draft, download fail không phá kết quả preview / O E2E + UxRecovery tests / không thêm |

**G3:** Intent gap: builder thấy exception kỹ thuật ↔ tôi cần biết sửa đầu vào hay thử lại server. Giả định: số đầu vào luôn trong độ dài mà Python chuyển được; khi sai, thông báo khiến người gọi hiểu nhầm. Thiếu theo G2.

**G4:** F01 = phục hồi khi input sai / backend / S2, security Medium / O. Phát hiện mới: F01. F03 (response copies) là phân tích hiệu năng code trong báo cáo chính, không tự tạo thêm UX gap chưa đo được.

## Vòng 6 — Người dùng thường xuyên, desktop thường lệ, file và ký số

**G1:** Tôi muốn tải một file thử, nhận file kết quả rồi kiểm chứng chữ ký khi quay lại.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Mở đúng khu vực | Chọn RSA/file / có control riêng; thiếu deeplink đã là F04 / O E2E/code / không mới |
| Chưa chọn file/khóa | Biết cần gì / kiểm tra form và ví dụ PEM có sẵn / O E2E / không |
| Làm và xuất | Preview/download, ký rồi verify TXT cùng nội dung / 17 public E2E gồm các luồng này đều qua / O test / không |
| Download lỗi | Giữ preview và các draft khác / public E2E workspace download failure + unit recovery qua / O test / không |
| Reload rồi quay lại | Có thể verify lịch sử mà không private key / E2E signature history và PEM draft qua / O test / không |

**G3:** Intent gap: builder thấy thao tác trên form ↔ tôi cần hoàn tất vòng xuất và kiểm chứng; luồng đã nối được. Giả định: file thử là UTF-8 TXT; file không hợp lệ có kiểm tra thay vì âm thầm nhận. Thiếu theo G2: không mới.

**G4:** Zero new gaps; không nhân đôi F04 hoặc các rủi ro privacy đã nêu. Dry = 1. Đây là vòng dựa trên suite đã chạy, không khẳng định đã tự click từng control file trên production.

## Vòng 7 — Người mới, mobile tối, muốn hiểu bài hơn là chỉ lấy kết quả

**G1:** Tôi muốn xem hai bên tạo cùng khóa và đọc công thức để hiểu bài học.

**G2:**

| Bước của tôi | Mong đợi / thực tế / cơ sở / thiếu |
|---|---|
| Mở và chọn bài | Dễ đọc trên mobile / select, notice, theme tối hoạt động / O browser / chỉ F02/F04 đã có |
| Khi chưa có kết quả | Có điểm bắt đầu / ví dụ, hướng dẫn tham số và trạng thái trống / O snapshots DH / không |
| Đọc sau chạy | Kết quả, phân tích, cảnh báo tính giáo dục / DH success, vùng phân tích, Caesar khóa chung và status có / O live snapshot + ảnh / không |
| Nếu sai hoặc gián đoạn | Có thông báo, có thể thử lại, không tự persist private draft / O code + browser failure vòng 5 + suite / chỉ F01 đã biết |
| Quay lại học tiếp | Draft trong phiên và cảnh báo khi rời / O E2E và browser chuyển bài; I có cần bookmark / chỉ F04 đã biết |

**G3:** Intent gap: builder thấy output đúng ↔ tôi cần hiểu bước tính; phân tích theo thuật toán đã có. Giả định: bài minh họa, không phải ứng dụng bảo mật thực tế; warning đang nói rõ. Thiếu theo G2: không mới.

**G4:** Zero new gaps, lens khác vòng 6. Dry = 2.

## Lens gate và bằng chứng hội tụ

Cả bảy vòng được rà theo bốn câu hỏi: diễn đạt bằng việc người dùng muốn làm; gap gắn vào bước cụ thể của Cipher Workbench; có empty/failure/return; không dùng cảm giác “đủ tốt” làm điều kiện dừng. Các nhánh chỉ dựa suy luận được đánh I, E2E/code phân biệt với live.

- Personas/situations đã thử: người mới desktop thực hiện một phép tính; giảng viên desktop chia sẻ bài; học viên mobile gấp đối chiếu; người hoài nghi desktop xem quyền riêng tư; người dùng mobile quay lại sau lỗi; người dùng thường xuyên desktop làm file/ký số; người mới mobile tối tìm hiểu công thức.
- Hai vòng cuối: vòng 6 (power regular/file) và vòng 7 (first-timer/mobile/read), mỗi vòng zero new gaps.
- Axes chưa khám phá trong tập lens đã định: không — đã có first-timer/power regular, rushed/skeptical/returning-after-failure, mobile deadline/desktop routine, thực hiện một việc/chia sẻ/đọc hiểu/đối chiếu.
- Hội tụ chỉ có nghĩa không tìm thêm workflow gap trong các tình huống và bằng chứng này; không suy thành đã thử mọi tổ hợp input, thiết bị hay người dùng.

Low-confidence cần kiểm chứng sản phẩm: mức độ cần thiết của deep link với lớp học (F04), ảnh hưởng heap/INP thực tế của response copies (F03 trong báo cáo tổng hợp). Các lỗi DH 500 và metadata history đã có tái hiện cụ thể.
