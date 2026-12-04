# Rà soát phần dư trong dự án — 2026-12-04

## Kết quả dọn theo yêu cầu tiếp theo

Đã hoàn tất dọn trong monorepo. Các mục rà soát phía dưới được giữ làm bằng
chứng trạng thái trước khi dọn; dung lượng và đường dẫn dòng ở đó là số liệu cũ.

- Xóa 167.006.208 byte dung lượng cấp phát (~159,27 MiB), gồm ba thư mục fixture
  pytest trong `output/`, cache pytest/Ruff backend, `.playwright-cli/`, kết quả
  E2E và FE dist cũ. Đây là số liệu file local đã xóa, không phải chênh lệch dung
  lượng toàn máy sau khi Docker tạo build cache phục vụ xác minh.
- `output/` giảm từ khoảng 129 MiB xuống 15 MiB; giữ báo cáo, ảnh audit và metadata
  phát hành. Giữ `artifacts/reports/` và các tài liệu untracked có từ trước.
- Bổ sung ignore Git cho `/output/`, `/.playwright-cli/`; loại `output/`,
  `.playwright-cli/`, `artifacts/` khỏi Docker context ở gốc.
- Bổ sung COPY và whitelist cho `scripts/prerender.mjs` trong Docker frontend cũ;
  cập nhật label source sang monorepo.
- Xóa `validateNumber()`, `validateText()`, `analyzeAffine()` không có caller
  production; chuyển test sang `decimal()` và `analyzeAffineSnapshot()` đang dùng.
- Xóa constant backend `PORT` chỉ còn được test kiểm giá trị, và assertion đó.
- Xóa `frontend/nginx/preview.conf` không có tham chiếu trong repo.
- Đổi metadata package thành `cipher-workbench-frontend` và
  `cipher-workbench-backend`, cập nhật mô tả BE và lockfile tương ứng. Không đổi
  phiên bản dependency.
- Giữ `HISTORY_RETENTION_DAYS` trong recipe phục hồi vì image legacy vẫn có thể
  đọc nó; thêm chú thích rõ backend monorepo hiện cố định năm giờ và bỏ qua biến.
- Giữ `frontend/paseo.json` vì đây có thể là marker của công cụ bên ngoài repo.
  Giữ backup Hill, OpenSpec, skills, hai repo legacy, private env, DB và volume.

Kết quả xác minh sau sửa:

| Kiểm tra | Kết quả |
| --- | --- |
| Frontend ESLint | Pass |
| TypeScript typecheck | Pass |
| Frontend Vitest | 67 file, 608 test pass |
| Frontend build + SSR prerender | Pass |
| Docker frontend legacy, target `build`, output `cacheonly` | Pass, gồm npm ci và prerender |
| Backend Ruff toàn repo | Pass |
| `uv lock --check --offline` | Pass, 44 package; lockfile khớp metadata mới |
| Backend config + history access/retention | 34 test pass |
| `git diff --check` | Pass |

Test backend ban đầu dùng `/tmp` bị chặn bởi quy tắc SQLite không nhận filesystem
tmpfs; đã chạy lại với thư mục fixture trên filesystem workspace và toàn bộ 34
test liên quan qua. Dữ liệu fixture và cache sinh lại khi xác minh được dọn sau
đó. FE dist sinh lại để kiểm build cũng được dọn. Có một cảnh báo deprecation
httpx từ Starlette hiện hữu, không ảnh hưởng kết quả. Không chạy full backend
suite hay E2E trong lượt dọn này.

Không commit, deploy, khởi động lại dịch vụ, xóa image/volume phục hồi hoặc sửa
các repo sibling. Docker build kiểm tra chỉ tạo cache, không xuất image triển khai.

## Kết luận

Có đầu ra kiểm thử/cache, cấu hình cũ và một số hàm không còn được ứng dụng gọi.
Chưa phát hiện file TS/TSX/CSS trong `frontend/src` bị bỏ rơi hoàn toàn khỏi hai
entry point ứng dụng. Các module backend ngoài luồng HTTP đều có lý do tồn tại:
CLI phục hồi dữ liệu hoặc worker PEM chạy subprocess.

Đây là rà soát tĩnh mã nguồn, cấu hình, tài liệu, tham chiếu và dung lượng local.
Không xóa file, sửa ứng dụng, thay đổi Docker/volume hoặc deploy.
Các kết luận về build Docker legacy dưới đây dựa trên đối chiếu đầu vào; không
chạy build hay khởi động stack phục hồi.

## Các phần nên xử lý

### 1. Đầu ra local chưa được ignore đầy đủ

Tại thời điểm kiểm tra, monorepo có:

| Vị trí | Dung lượng `du -sh` | Nhận định |
| --- | ---: | --- |
| `output/` | 129 MiB | Báo cáo audit, ảnh, metadata release và nhiều thư mục pytest tạm |
| `backend/.pytest_cache/` | 44 MiB | Cache và dữ liệu kiểm thử có thể tái tạo |
| `.playwright-cli/` | 344 KiB | Snapshot/log thao tác trình duyệt |
| `frontend/test-results/` | 464 KiB | Kết quả kiểm thử có thể tái tạo |
| `frontend/dist/` | 544 KiB | Build có thể tái tạo |

`.gitignore:8–21` đã bỏ qua cache/build chuẩn nhưng chưa bỏ qua `output/` và
`.playwright-cli/`; cả hai xuất hiện trong `git status` dạng untracked.
`.dockerignore:1–19` cũng chưa loại hai thư mục này, cùng `artifacts/`, nên chúng
chưa bị loại khỏi build context ở cấp cấu hình. Điều này không đồng nghĩa tất cả
được đưa vào image cuối: Dockerfile public chỉ copy app, virtualenv và FE dist.

Nên dọn cache và thư mục pytest tạm trước; chọn giữ báo cáo/ảnh/metadata cần truy
vết rồi mới dọn phần còn lại của `output/`. Không xóa hàng loạt các file SQLite
theo phần mở rộng: phải phân biệt fixture pytest với DB/snapshot phục hồi thật.

`artifacts/reports/` (~528 KiB), `security_best_practices_report.md` và một số tài
liệu audit/pháp lý đang untracked là sản phẩm công việc trước đó, chưa đủ cơ sở
coi là rác. Cần lưu hoặc sắp xếp theo mục đích của chúng.

### 2. Dockerfile frontend legacy đã lệch với lệnh build hiện tại

- `frontend/package.json:10`: `build` gọi `node scripts/prerender.mjs`.
- `frontend/Dockerfile:10–20`: copy source/config/fixtures rồi chạy build, không
  copy `scripts/prerender.mjs`.
- `frontend/.dockerignore:1–19`: whitelist cũng không cho `scripts/` vào context.

Vì vậy recipe build image FE riêng thiếu file bắt buộc ở bước prerender, ngay cả
khi các bước trước thành công. Dockerfile public tại gốc copy toàn bộ `frontend/`
nên không mắc lỗi thiếu script này.

Đây là công cụ recovery theo `frontend/AGENTS.md`, không phải pipeline public.
Nên sửa đủ cả COPY và whitelist nếu vẫn duy trì khả năng rebuild phục hồi; nếu
chỉ phục hồi bằng image pin sẵn, ghi rõ giới hạn đó trong hướng dẫn.

### 3. Cấu hình retention cũ không còn tác dụng

- `frontend/.env.sqlite.example:16`: `HISTORY_RETENTION_DAYS=30`.
- `frontend/docker-compose.sqlite.yml:44`: vẫn truyền biến này vào backend.
- `backend/app/config.py`: thời hạn server được cố định bằng
  `HISTORY_RETENTION_SECONDS = 5 * 60 * 60`.
- `backend/tests/integration/test_history_access_retention.py:53–57`: chủ ý test
  rằng biến retention legacy không thể kéo dài thời hạn.

Mẫu cấu hình hiện tạo ấn tượng có thể chỉnh số ngày lưu dù backend mới không đọc.
Vì stack recovery có thể dùng image cũ, nên phân biệt hướng dẫn theo revision
image trước khi bỏ biến. Không sửa/xóa env riêng của legacy runtime.
Lịch sử public trên browser có thời hạn riêng một giờ; không đổi thành năm giờ.

### 4. Hàm chỉ còn được test gọi

Đã kiểm tra references qua TypeScript language service và đối chiếu bằng tìm kiếm:

- `frontend/src/features/rsa/utils/validation.ts:34`: `validateNumber()`.
- `frontend/src/features/rsa/utils/validation.ts:38`: `validateText()`.
- `frontend/src/features/affine/utils/analysis.ts:106`: `analyzeAffine()`.

Hai validator RSA chỉ xuất hiện ở định nghĩa và `validation.test.ts`; hook hiện
tại import `decimal`/`validateParameters` và quản lý luồng nhập liệu riêng.
`analyzeAffine()` chỉ được `analysis.test.ts` gọi, trong khi UI gọi
`analyzeAffineSnapshot()` từ `AffineOutputPanel.tsx:24`.

Đây là ứng viên dọn hoặc chuyển test sang API ứng dụng đang sử dụng. Không nên
xóa nguyên file: các file này vẫn chứa logic production. Các helper có caller
trong chính file và các constant được test truy cập đã được loại khỏi danh sách
dead code; không nhầm “không có caller bên ngoài” với “không được dùng”.

### 5. Metadata và cấu hình nhỏ còn sót

- `backend/app/config.py:14`: `PORT = 8000` chỉ còn được
  `backend/tests/unit/test_config.py:16` kiểm giá trị, không có consumer trong
  source ứng dụng; cổng chạy thực được lệnh uvicorn/Docker quản lý.
- `backend/pyproject.toml:2–4`: tên `caesar-cipher-be`, mô tả
  `Caesar Cipher Week 1 MVP` chưa phản ánh dự án chín thuật toán.
- `frontend/package.json:2`: còn tên `caesar-cipher-fe`.
- `frontend/Dockerfile:26`: label source còn trỏ repo FE cũ.
- `frontend/nginx/preview.conf`: không tìm thấy tham chiếu trong repository,
  Dockerfile hay workflow. Là ứng viên archive/xóa sau khi xác nhận không có
  công cụ ngoài repo dùng trực tiếp.
- `frontend/paseo.json` chỉ chứa `{}`; không có cấu hình dự án thực tế. Có thể
  giữ nếu công cụ cần marker này; chưa đủ cơ sở kết luận xóa không ảnh hưởng.

Metadata là vấn đề bảo trì mức thấp, không phải lỗi thuật toán.

## Những phần cũ được giữ có chủ đích

- Hai repo sibling `cipher-workbench-fe/` và `cipher-workbench-be/`: bản phục hồi
  được AGENTS và `docs/LOCAL_MIGRATION.md` yêu cầu giữ. Repo FE cũ còn thay đổi
  chưa commit; không được coi cả thư mục là phần dư để xóa.
- Env riêng, signing keys, DB, backup, Docker volumes/image phục hồi: giữ nguyên.
- `backend/app/history/continuity.py`, `postgres_source.py`, chuỗi Alembic
  PostgreSQL và `asyncpg`: vẫn phục vụ migration/recovery, có hướng dẫn CLI và
  test. Không phải dead code chỉ vì public runtime không dùng database.
- `backend/app/services/pem_worker.py`: được gọi qua subprocess.
- `backend/cipher_workbench-be-hill-openspec-backup-20260930/`: có hai bộ tài liệu
  nhiều file trùng hash (~220 KiB tổng thư mục), nhưng là backup có checksum.
  `docs/README.md` yêu cầu không xóa archive/backup; chỉ ghi nhận trùng lặp.
- `backend/openspec/`, `frontend/.agents/skills/`, các tài liệu rollout/spec cũ:
  có vai trò truy vết/công cụ và được quy ước tài liệu cho phép giữ.
- React/React DOM cùng Preact: runtime có alias compatibility và test/tooling;
  không kết luận dependency thừa chỉ từ việc production dùng Preact.

Repo FE cũ có `node_modules/` ~238 MiB có thể cài lại, nhưng việc dọn sẽ ảnh
hưởng khả năng chạy ngay bản recovery. Không đưa vào lượng rác nên xóa ngay.

## Xác minh đã thực hiện

- Đọc AGENTS, README và hướng dẫn migration/deploy/tổ chức tài liệu.
- Kiểm kê file tracked/untracked, dung lượng, symlink và file trùng hash.
- Lập đồ thị import FE từ `main.tsx` và `entry-server.tsx`, gồm dynamic import và
  CSS import: không có file source ứng dụng mồ côi theo phép kiểm tra này.
- Kiểm tra TypeScript với `noUnusedLocals` và `noUnusedParameters`: không có
  diagnostic unused declaration tương ứng. Export dư được kiểm riêng như trên.
- Đối chiếu module BE ngoài đồ thị import HTTP với subprocess và CLI recovery.
- `npm run lint`: pass.
- `.venv/bin/ruff check app`: pass; kiểm riêng F401/F841 cũng pass.
- Kiểm tra link Markdown tương đối trong README, docs và handoff (không gồm
  audit/legal/security lịch sử): không phát hiện đường dẫn file bị thiếu.
- Không chạy lại toàn bộ unit/E2E hoặc nghiệm thu production: không sửa behavior
  và nhiệm vụ là rà soát phần dư. Rà soát tĩnh không chứng minh mọi nhánh logic
  hoặc selector CSS đều được sử dụng ở runtime.

Thứ tự đề xuất: dọn cache/fixture tạm và bổ sung ignore → xử lý recipe build FE
legacy → làm rõ config retention → dọn hàm test-only/export dư và metadata.
