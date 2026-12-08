# Kiểm tra hiệu năng, bảo mật và UX — 08/12/2026

## Kết luận

Bản kiểm tra: `813a48ece0f0a84d2f9a122ff118784be2485a24`. `/api/release` production khớp revision này. Chưa phát hiện lỗ hổng mức Critical/High trong phạm vi đã kiểm tra. Có **5 phát hiện**: một vấn đề trải nghiệm khi khởi động lạnh (P1) và bốn vấn đề P2. Không sửa mã ứng dụng, commit, push hoặc deploy trong lượt audit.

Ưu tiên: sửa validation số DH; quyết định yêu cầu sẵn sàng của hosting; sau đó giảm sao chép response, bổ sung liên kết đến thuật toán và sửa metadata lịch sử.

## Cập nhật sau sửa — 08/12/2026

Theo quyết định của người dùng, **giữ cấu hình khởi động/hosting hiện tại**: chấp nhận cold start Render Free (finding 02). Liên kết mở từng thuật toán (finding 04) là cải tiến tùy chọn, chưa triển khai.

- **01 đã sửa:** chặn decimal DH quá 39 chữ số trước `int`, kiểm tra q tối đa 128 bit bằng chuỗi. Operand 39 chữ số vẫn đi qua validation miền trong core để giữ mã lỗi riêng của khóa. `bits` chỉ nhận token 16/32/64/128, tránh cùng lỗi chuyển số quá dài. JSON và multipart đều được regression test; lỗi dữ liệu trả 422 theo field.
- **03 đã sửa phần sao chép/parse thừa:** đọc body dưới deadline một lần, parse JSON một lần, chia sẻ parsed result cho adapter qua WeakMap theo Response. Bỏ vòng `text → Response` và parse lại ở adapter; còn một Response chứa bytes để giữ tương thích download/Response. DH giữ giới hạn byte khi đọc JSON. Không lưu cache parsed vào localStorage; history vẫn chỉ lưu allowlist metadata. Chưa đo heap/INP trên thiết bị thật, không đưa ra phần trăm tăng tốc.
- **05 đã sửa:** DH Caesar và RSA `inputType=text` lấy độ dài `data`; không lấy nội dung số RSA/DH làm text metadata. Text giữ quy ước `.length` (UTF-16 code units) hiện tại; file/PEM tiếp tục dùng byte UTF-8.

**Xác minh bản sửa:** frontend format/lint/typecheck/build qua, **616 tests qua**; backend Ruff qua, **1.766 tests qua**, coverage **90,49%**, 20 tests PostgreSQL skipped vì thiếu TEST_DATABASE_URL; **17/17 E2E** qua trên container vừa build từ mã sửa. Có regression cho response JSON 1 MiB, UTF-8 byte limit, malformed JSON, download byte/header/metadata, timeout/cancel và các field DH quá dài. Probe HTTP trên container mới xác nhận q 4.301 chữ số trả 422/Q_OUT_OF_RANGE/field=q.

Lượt backend đầy đủ đầu tiên gặp lỗi fixture do thư mục cha của basetemp chưa được tạo; đã tạo parent rồi chạy lại toàn bộ thành công. Ba warnings của dependencies chưa làm test thất bại. Artifact bản sửa: `output/playwright/fixes-20261208/` (ignored). Chưa commit, push hoặc deploy public; container local tại `127.0.0.1:18081` đã được cập nhật để nghiệm thu.

## Phạm vi và phương pháp

- Rà mã frontend TypeScript/Preact, backend Python/FastAPI, Docker/Compose, công cụ deploy và GitHub Actions trong monorepo chính. Hai repo sibling là bản phục hồi, không dùng làm chuẩn đánh giá tính năng đang chạy.
- Production: truy cập trang, headers/revision, Caesar, trao đổi DH và Caesar qua khóa chung; giao diện mobile sáng/tối; mô phỏng HTTP 503 chỉ trong browser audit rồi bỏ mock và thử lại. Không tải lớn, khai thác gây gián đoạn hay stress test trên public.
- Local: build/typecheck, lint, unit tests, release-tool tests, 17 browser tests với container/API thật; probe input bất thường bằng TestClient; đọc các nhánh upload/download, giới hạn tài nguyên, lưu lịch sử, PEM worker và release gates.
- Lighthouse CLI, Chromium, mobile giả lập 412×823, simulated throttling CPU ×4, RTT 150 ms. Đây là **một mẫu lab khi server đã sẵn sàng**, không phải p75 người dùng thực hay INP đo thực địa.
- Npm audit và OSV batch cho 42 distribution Python của môi trường local. Không có advisory trả về tại thời điểm chạy. Đây không phải chứng nhận không còn lỗ hổng; chưa quét OS packages/SBOM của image production.
- Artifact cục bộ: `output/playwright/audit-20261208/` (ignored). Báo cáo này và phụ lục UX được lưu trong `docs/audits/`.

## Số đo

| Hạng mục | Kết quả | Giới hạn diễn giải |
|---|---:|---|
| Lighthouse performance | 98/100 | Mobile, warm server, một lần đo |
| Lighthouse accessibility | 100/100 | Trang đầu; không thay audit WCAG thủ công toàn ứng dụng |
| Lighthouse best practices | 100/100 | Các kiểm tra tự động Lighthouse |
| FCP / LCP | 1,0 s / 1,0 s | Lab, simulated mobile |
| Speed Index / TBT / CLS | 1,2 s / 160 ms / 0 | TBT không phải INP |
| Root document server time | 200 ms | Lighthouse |
| GET `/`, `/api/health`, `/api/release` | 165 / 168 / 154 ms | Mẫu urllib từ máy audit, gồm network/TLS |
| Tải khởi đầu | ~132 KB transfer | HTML ~12,6 KB, JS ~40,3 KB, hai font ~78,3 KB, favicon ~1,2 KB; số thập phân |
| JS entry production | 119.229 byte decoded | Các thuật toán lớn tải khi chọn |
| Caesar 64 KiB | 20,5 ms; response 65.564 byte | Local TestClient, không gồm network production |
| Playfair 64 KiB | 39,1 ms; response 131.100 byte | Trường hợp filler expansion |
| DH Caesar 1 MiB | 9,9 ms; response 1.048.632 byte | Chỉ local, cho thấy response lớn vẫn có thể đi qua |
| Sinh nhóm DH 128 bit | 76,3 ms | Một mẫu ngẫu nhiên, không phải thời gian tối đa |
| Hill 16 KiB | 48 ms; response 270.511 byte, 8.192 blocks | Local; trace làm response lớn hơn input ~16,5 lần |

Build local thường không có flags môi trường production; số bundle local chỉ dùng để kiểm tra build, số transfer bên trên lấy trực tiếp production. Không so nhầm hai cấu hình.

## Các phát hiện theo ưu tiên

### 01 — [P2 / bảo mật Medium] DH chuyển chuỗi số không giới hạn trước khi kiểm tra miền giá trị

- **Rule:** FASTAPI-VALID-001, giới hạn chi phí xử lý đầu vào.
- **Vị trí:** `backend/app/api/dh_schemas.py:218–225`, hàm `decimal`; gọi từ các route trong `backend/app/api/routes_dh.py`.
- **Bằng chứng [observed]:** `value = int(raw)` chạy trước giới hạn bit. Gửi local `POST /api/dh/params` với `q = "9" * 4301` hoặc 10.000 chữ số trả **500 INTERNAL_ERROR**; 39 chữ số vượt miền trả 422 đúng. Python chặn chuyển số hơn 4.300 chữ số và phát sinh ValueError chưa được chuyển thành lỗi dữ liệu.
- **Ảnh hưởng:** client không cần xác thực có thể tạo lỗi server và log traceback bằng request vài KB; người dùng nhận sai loại lỗi. Chưa thấy crash process, rò dữ liệu hay bypass giới hạn tài nguyên, vì vậy không xếp High/DoS nghiêm trọng.
- **Sửa:** giới hạn chiều dài ASCII decimal trước regex/conversion, áp miền 128-bit cho mọi operand, giữ giới hạn q thủ công; trả lỗi 422 theo field. Dùng chính sách tương tự RSA (`rsa_schemas.py:231` đã có length guard). Thêm regression cho q/alpha/privateKey/publicKey với 39, 40, 4.301 chữ số và các route DH dùng parser chung.
- **Giảm thiểu hiện có:** giới hạn body/rate/concurrency public và log đã bỏ nội dung dữ liệu. Không cần bỏ giới hạn an toàn `int` của Python.
- **Độ chắc chắn:** đã tái hiện ở source hiện tại; không gửi payload này lên production.

### 02 — [P1 / hiệu năng, UX] Lần vào đầu có thể nhận trang chờ 503 trước khi thấy ứng dụng

- **Vị trí:** `docs/DEPLOYMENT.md` phần Free plan; bootstrap Render; footer tại `frontend/src/shared/components/PrivacyPolicy.tsx:45`.
- **Bằng chứng [observed]:** lần browser mở production lúc 12:03:49 UTC nhận `503`, title **Render - Application loading**; snapshot sau đó vẫn đang khởi động. Lần điều hướng kiểm tra lúc 12:04:30 đã trả ứng dụng. Khoảng quan sát này không phải phép đo chính xác toàn bộ cold start: browser đã ở trang chờ rồi mới được điều hướng lại.
- **Ảnh hưởng:** người học mở link trước giờ thực hành có thể phải chờ hàng chục giây trước khi thấy bất kỳ hướng dẫn trong app. Điểm Lighthouse 98 không mô tả tình huống này.
- **Sửa/đánh đổi:** nếu cần vào dùng ngay, chuyển web service sang compute không sleep; hoặc tách frontend tĩnh và hiển thị trạng thái API đang khởi động (cần thiết kế origin/CORS lại). Nếu tiếp tục Free, ghi nhận đây là hạn chế chấp nhận được và báo chờ ngay tại nơi chia sẻ link. Footer hiện có hữu ích khi app đã tải, nhưng không hiển thị trên trang chờ của Render.
- **Không phải lỗi thuật toán hoặc sự cố deploy đã được chứng minh.** Render mô tả Free service sleep sau 15 phút không traffic và có thể mất khoảng một phút để khởi động: [Render Free documentation](https://render.com/docs/free#spinning-down-on-idle).
- **Gợi ý:** `$impeccable harden` cho thông điệp phục hồi; lựa chọn hosting là quyết định vận hành riêng.

### 03 — [P2 / hiệu năng Low] Middleware lịch sử đọc, tái tạo và parse response nhiều lần

- **Vị trí:** `frontend/src/shared/services/browserHistoryFetch.ts:27–34`, `100–107`; caller lại parse trong `cipherApi.ts` hoặc `diffieHellmanApi.ts`.
- **Bằng chứng [observed code]:** đọc `arrayBuffer()` → tạo Response → đọc `text()` → tạo Response → `JSON.parse()` để lấy metadata; sau đó adapter đọc/parse lại. DH Caesar chấp nhận ít nhất response 1 MiB trong probe local; Hill sinh 8.192 trace blocks ngay tại giới hạn public.
- **Ảnh hưởng [inferred]:** tăng cấp phát, GC và thời gian main thread với payload lớn trên máy yếu. Chưa đo được mức tăng heap/INP riêng do đoạn này, không quy nó thành bottleneck đã định lượng; warm page hiện vẫn nhanh.
- **Sửa:** đưa metadata recording đến adapter đã parse response; đọc dữ liệu một lần, giữ return type hiện có hoặc dùng cấu trúc parsed result rõ ràng. Download chỉ cần status/bytes, không cần tái tạo nội dung để ghi lịch sử. Giữ nguyên abort/deadline và allowlist tránh lưu plaintext/khóa.
- **Xác minh sau sửa:** profile heap/main thread với 1–5 MiB DH và trace Hill, kiểm tra retry/abort/file download, không chỉ so bundle size.
- **Gợi ý:** `$impeccable optimize`.

### 04 — [P2 / UX] Không có liên kết mở thẳng thuật toán hoặc điều hướng Back giữa các khu vực

- **Vị trí:** `frontend/src/app/App.tsx:98–100`, `168–183`.
- **Bằng chứng [observed]:** đổi Caesar → DH → Caesar vẫn cùng URL `/`; thuật toán và lịch sử chỉ là state trong memory, mặc định là Caesar. Không có hash/query mapping cho lựa chọn thuật toán. Hash chính sách riêng tư là trường hợp khác.
- **Ảnh hưởng [inferred từ nhu cầu học/chia sẻ]:** giảng viên không gửi được link mở đúng bài DH/Hill cho lớp; người học quay lại bookmark phải tìm lại thuật toán. Đây là workflow gap, không phải lỗi mất dữ liệu vì draft cố ý chỉ ở memory và có cảnh báo reload.
- **Sửa:** URL chỉ chứa lựa chọn không nhạy cảm như `?algorithm=hill` và khu vực đang xem; xử lý popstate/hashchange và giá trị không hợp lệ. Tuyệt đối không đưa nội dung, khóa, file hoặc private draft vào URL.
- **Gợi ý:** `$impeccable harden`. Ưu tiên có thể hạ nếu việc chia sẻ bài học không nằm trong nhu cầu sản phẩm.

### 05 — [P2 / UX Low] Lịch sử bỏ trống độ dài đầu vào của Caesar qua DH

- **Vị trí:** `frontend/src/shared/services/browserHistoryFetch.ts:125–131`; payload DH dùng `data`, không phải `text`.
- **Bằng chứng [observed live]:** cùng chuỗi `ABC`, Caesar thông thường lưu `inputLength: 3, outputLength: 3`; Caesar qua DH lưu `inputLength: null, outputLength: 3, succeeded: true`.
- **Ảnh hưởng:** khi người học đối chiếu hai lần chạy, thông tin lịch sử không nhất quán. Các thao tác DH thuần số như exchange để null là hợp lý; không tính chúng là lỗi.
- **Sửa:** chỉ lấy số lượng ký tự của `request.data` khi đúng DH Caesar/text, không lưu nội dung; thêm kiểm tra tương tự RSA text (cũng dùng payload `data`) trước khi mở rộng kết luận sang RSA. Xác định rõ đơn vị ký tự/UTF-8 bytes, giữ quy tắc file hiện có.
- **Gợi ý:** `$impeccable clarify` cho đơn vị hiển thị, sửa wiring metadata ở adapter.

## Những bảo vệ đã xác minh và cần giữ

- Production 404 cho `/docs`, `/openapi.json`, `/api/history`; API trả `Cache-Control: no-store`. Frontend có CSP script self + hash, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'none'`; có nosniff, DENY và referrer/permissions policy.
- Static serving resolve path và kiểm tra containment; asset fingerprint cache immutable; không đổi missing API thành HTML fallback.
- PublicResourceGuard có giới hạn rate toàn process, tối đa 4 thao tác đồng thời, body idle/total timeout; budgets riêng cho classical, DES, Hill. Giới hạn toàn process cố ý không tin proxy IP. Một client có thể tiêu hao ngân sách chung: đây là rủi ro vận hành còn lại của demo nhỏ, chưa có bằng chứng WAF/per-client quota tại edge; không coi CORS là auth.
- PEM RSA dùng disposable process có deadline/CPU/memory limits. Các thuật toán còn lại dùng threadpool/input bounds; cancel browser không đồng nghĩa dừng computation server. Chưa đo worst-case mọi số DH hay mixed load; không khẳng định chống DoS hoàn toàn.
- History public chỉ giữ metadata allowlist, bounded 100 dòng/256.000 byte, TTL một giờ; private key và nội dung file không được tự động lưu. Không có file env private đang được Git track trong snapshot kiểm tra. Không đọc/ghi credential cá nhân trong lượt audit.
- Container chạy user không phải root, Compose bind loopback/read-only/cap-drop/no-new-privileges. CI pin Actions bằng SHA, audit dependency, production dùng digest đã nghiệm thu và kiểm tra provenance/tree.
- Giá trị mật mã nhỏ, DES và việc minh họa private keys là chủ đích học tập đã có cảnh báo trước nhập dữ liệu; không đánh đồng chúng với lỗ hổng triển khai production cryptography.

## Đánh giá giao diện kỹ thuật

**Implementation integrity: đạt trong phạm vi đã xem.** Các thuật toán có form/trace đặc thù, state và cảnh báo phù hợp công cụ học tập, tokens sáng/tối và cấu trúc điều khiển nhất quán. Detector báo 6 cảnh báo: 5 border accent, 1 fallback Inter. Đây là tín hiệu thẩm mỹ, không phải bằng chứng workflow hỏng hay lỗi bảo mật; không đưa thành 6 lỗi sản phẩm. Hai link privacy nhỏ hơn 24 px là inline text/được tách khoảng cách, không kết luận vi phạm touch target chỉ dựa chiều cao.

| Chiều đánh giá | Điểm /4 | Cơ sở |
|---|---:|---|
| Accessibility | 3 | Lighthouse trang đầu 100; labels/keyboard/status có triển khai; chưa kiểm toàn bộ với screen reader |
| Performance | 3 | Warm nhanh; cold start và response allocations còn cần xử lý |
| Theming | 4 | Sáng/tối hoạt động trong các state đã xem, CSS tokens nhất quán |
| Responsive | 3 | Mobile 375 px/desktop và e2e mobile qua; chưa thử thiết bị cảm ứng thật/zoom mọi màn |
| Implementation integrity | 4 | Không có shortcut chức năng được detector xác nhận |
| **Tổng** | **17/20 — Good** | Điểm chuyên gia theo phạm vi, không chứng nhận WCAG toàn bộ |

Không phát hiện tràn ngang trang ở viewport mobile đã kiểm tra. Đã nhìn ảnh kết quả Caesar sáng và DH tối; không suy từ viewport giả lập thành kiểm chứng gesture trên thiết bị thật. Global reduced-motion CSS có kỹ thuật 0.01ms; canvas có nhánh riêng reduced/coarse/hidden. Nên rà lại motion theo trạng thái khi polish, nhưng chưa thấy bằng chứng mất phản hồi thiết yếu để ghi thành một finding mới.

## Kiểm thử

- Frontend lint, build/typecheck: qua; 608 tests / 67 files qua.
- Backend Ruff: qua; **1.732 tests qua**, 20 tests PostgreSQL skipped do không cấu hình TEST_DATABASE_URL; coverage **90,47%** đạt ngưỡng 90%. Hai deprecation warnings của thư viện, không phải lỗi test.
- Public E2E với container local/API thật: **17/17 qua** (18,6 s), bao phủ cả chín thuật toán, upload/download, PEM/signature, history TTL, draft/reload/reset và mobile selector.
- Công cụ deploy: **12/12 tests qua**.
- Lượt backend đầu dùng `/tmp` (tmpfs) có 11 failed/97 errors do chính sách SQLite chỉ nhận filesystem local được allowlist. Chạy lại toàn bộ bằng `.venv/bin/pytest --basetemp=.pytest_cache/audit20261208/tmp` trên ổ ext4 đã qua. Đây là hạn chế của lệnh test mặc định trên máy có `/tmp` tmpfs, không phải regression production. Nên bổ sung hướng dẫn basetemp trong tài liệu local khi phù hợp.
- `npm audit`: 0 advisories; OSV batch cho 42 Python distributions: 0 findings. Kiểm tra dependency có sẵn trong CI nhưng scan này không bao phủ OS packages image.

Các log và JSON chi tiết nằm trong artifact directory nêu trên. Phụ lục [walkthrough UX](2026-12-08-ux-walkthrough.md) ghi personas, lỗi, nhánh phục hồi và bằng chứng hội tụ.

## Hành động đề xuất

1. Sửa finding 01, thêm regression input DH bất thường.
2. Chốt mức sẵn sàng cần có và xử lý finding 02 nếu thời gian chờ không chấp nhận được.
3. `$impeccable optimize`: xử lý finding 03 rồi profile payload lớn.
4. `$impeccable harden` và `$impeccable clarify`: xử lý findings 04–05, thử Back/bookmark và history metadata.
5. `$impeccable polish`: kiểm lại keyboard, motion và giao diện sau các sửa đổi; chạy lại `$impeccable audit` để đối chiếu điểm.

Các nhóm có thể triển khai riêng hoặc cùng một lượt tùy ưu tiên. Báo cáo chỉ đề xuất, chưa thực hiện các thay đổi đó.
