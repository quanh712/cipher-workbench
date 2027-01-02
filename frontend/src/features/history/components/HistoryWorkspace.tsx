import {
  deleteBrowserHistory,
  getHistoryStorageWarning,
  HISTORY_KEY,
  HISTORY_TTL,
  readBrowserHistory,
} from "../services/browserHistory";
import { useEffect, useLayoutEffect, useState } from "react";
import { getCipherAlgorithms } from "../../../shared/config/cipherAlgorithms";
import type { CipherAlgorithm } from "../../../shared/types/cipher";
import {
  type HistoryItem,
  dhHistoryOperations,
  type HistoryOperation,
} from "../services/historyApi";

import { type VerificationDraft } from "../services/signatureHistoryApi";
import { SignatureHistoryDialog } from "./SignatureHistoryDialog";

function lengthLabel(value: number | null, source: HistoryItem["source"]): string {
  if (value === null) return "—";
  return `${value.toLocaleString("vi-VN")} ${source === "text" ? "ký tự" : "byte"}`;
}

function timeLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("vi-VN");
}

export type Operation = "" | HistoryOperation | "sign" | "verify";
const operationLabels = {
  encrypt: "Mã hóa",
  decrypt: "Giải mã",
  sign: "Ký",
  verify: "Kiểm tra chữ ký",
  ...dhHistoryOperations,
};

function operationsFor(cipher: CipherAlgorithm | "", includeDh: boolean) {
  return (Object.keys(operationLabels) as Exclude<Operation, "">[]).filter((value) => {
    if (value === "encrypt" || value === "decrypt") return true;
    if (value === "sign" || value === "verify") return !cipher || cipher === "rsa";
    return includeDh && (!cipher || cipher === "diffie-hellman");
  });
}

export interface HistoryFilters {
  cipher: CipherAlgorithm | "";
  operation: Operation;
}

export function HistoryWorkspace({
  onReuse,
  initialFilters,
  onFiltersChange,
}: {
  onReuse?: (draft: VerificationDraft) => void;
  initialFilters?: HistoryFilters;
  onFiltersChange?: (filters: HistoryFilters) => void;
} = {}) {
  const [cipher, setCipher] = useState<CipherAlgorithm | "">(initialFilters?.cipher ?? "");
  const [operation, setOperation] = useState<Operation>(initialFilters?.operation ?? "");
  // All operations share one bounded local store. Filter and paginate a single
  // snapshot so a delete, expiry or new operation updates every view together.
  const [rows, setRows] = useState(readBrowserHistory);
  const [limit, setLimit] = useState(20);
  const [selected, setSelected] = useState<number | null>(null);
  const [deleteMessage, setDeleteMessage] = useState("");
  const hasHistory = rows.length > 0;

  function refresh() {
    const next = readBrowserHistory();
    setRows(next);
    if (next.length) setDeleteMessage("");
    setSelected((id) =>
      next.some((row) => row.id === id && (row.operation === "sign" || row.operation === "verify"))
        ? id
        : null,
    );
  }
  useLayoutEffect(() => {
    const storageChanged = (event: StorageEvent) => {
      if (event.key === null || event.key === HISTORY_KEY) refresh();
    };
    window.addEventListener("browser-history-change", refresh);
    window.addEventListener("storage", storageChanged);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("browser-history-change", refresh);
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (!rows.length) return;
    const expiry = Math.min(...rows.map((row) => Date.parse(row.createdAt))) + HISTORY_TTL;
    const timer = window.setTimeout(refresh, Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [rows]);
  const cipherAlgorithms = getCipherAlgorithms();
  const includeDh = cipherAlgorithms.some(({ value }) => value === "diffie-hellman");
  const operations = operationsFor(cipher, includeDh);
  const filtered = rows
    .filter(
      (row) =>
        (includeDh || row.cipher !== "diffie-hellman") &&
        (!cipher || row.cipher === cipher) &&
        (!operation || row.operation === operation),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id);
  const items = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  return (
    <section className="history" aria-labelledby="history-title">
      <div className="history__heading">
        <div>
          <h2 id="history-title">Lịch sử thao tác</h2>
          <p>
            Lịch sử được lưu trong hồ sơ trình duyệt này tối đa 1 giờ. Bản ghi có thể bị xóa sớm hơn
            nếu vượt giới hạn lưu trữ. Lịch sử không lưu khóa bí mật hay nội dung file; bạn cần chọn
            lại file nếu muốn thực hiện lại thao tác. Các bản ghi thông thường chỉ lưu thông tin
            thao tác, không khôi phục bản rõ hoặc bản mã. Hãy sao chép hoặc tải kết quả trước khi
            đóng trang.
          </p>
        </div>
      </div>

      {!hasHistory && <p className="history__message">Chưa có lịch sử thao tác.</p>}
      {getHistoryStorageWarning() && <p role="status">{getHistoryStorageWarning()}</p>}
      <div className="history__actions">
        <button className="button button--secondary" type="button" onClick={refresh}>
          Làm mới lịch sử
        </button>
        <button
          type="button"
          className="button button--secondary"
          disabled={!hasHistory}
          onClick={() => {
            if (!window.confirm("Xóa toàn bộ lịch sử trên trình duyệt này? Không thể hoàn tác."))
              return;
            if (deleteBrowserHistory()) {
              setSelected(null);
              setDeleteMessage("Đã xóa toàn bộ lịch sử.");
              setLimit(20);
            } else setDeleteMessage("Không thể xóa lịch sử. Vui lòng thử lại.");
          }}
        >
          Xóa toàn bộ lịch sử
        </button>
      </div>
      {deleteMessage && <p role="status">{deleteMessage}</p>}
      <div className="history__filters">
        <label>
          Thuật toán
          <select
            value={cipher}
            onChange={(event) => {
              const nextCipher = event.target.value as CipherAlgorithm | "";
              setLimit(20);
              setCipher(nextCipher);
              const nextOperation =
                operation && !operationsFor(nextCipher, includeDh).includes(operation)
                  ? ""
                  : operation;
              setOperation(nextOperation);
              onFiltersChange?.({ cipher: nextCipher, operation: nextOperation });
            }}
          >
            <option value="">Tất cả</option>
            {cipherAlgorithms.map(({ value, name }) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Thao tác
          <select
            value={operation}
            onChange={(event) => {
              setLimit(20);
              const nextOperation = event.target.value as Operation;
              setOperation(nextOperation);
              onFiltersChange?.({ cipher, operation: nextOperation });
            }}
          >
            <option value="">Tất cả</option>
            {operations.map((value) => (
              <option key={value} value={value}>
                {operationLabels[value]}
              </option>
            ))}
          </select>
        </label>
        {(cipher || operation) && (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setCipher("");
              setOperation("");
              setLimit(20);
              onFiltersChange?.({ cipher: "", operation: "" });
            }}
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      {hasHistory && !items.length && (
        <p className="history__message">Chưa có thao tác nào khớp bộ lọc.</p>
      )}
      {items.length > 0 && (
        <ol className="history__list" aria-label="Các thao tác gần đây">
          {items.map((item) => (
            <li className="history__item" key={item.id}>
              <div className="history__item-main">
                <span
                  className={`history__status ${item.succeeded ? "history__status--ok" : "history__status--error"}`}
                >
                  {item.succeeded
                    ? "Thành công"
                    : item.httpStatus === 0
                      ? "Mất kết nối / đã dừng chờ"
                      : `Lỗi ${item.httpStatus}`}
                </span>
                <strong>
                  {item.cipher === "diffie-hellman"
                    ? "Diffie–Hellman"
                    : (cipherAlgorithms.find(({ value }) => value === item.cipher)?.name ??
                      item.cipher)}
                </strong>
                <span>
                  {item.operation === "encrypt"
                    ? "Mã hóa"
                    : item.operation === "decrypt"
                      ? "Giải mã"
                      : item.operation === "sign"
                        ? "Ký"
                        : item.operation === "verify"
                          ? "Kiểm tra chữ ký"
                          : item.operation && item.operation in dhHistoryOperations
                            ? dhHistoryOperations[
                                item.operation as keyof typeof dhHistoryOperations
                              ]
                            : "Chưa xác định"}
                </span>
                <span className="history__status">
                  {item.operation === "sign" || item.operation === "verify"
                    ? "Chữ ký riêng"
                    : item.cipher === "diffie-hellman"
                      ? "Lịch sử Diffie–Hellman"
                      : "Lịch sử chung"}
                </span>
                {item.cipher === "diffie-hellman" &&
                  (item.dhSide === "A" || item.dhSide === "B") && <span>Bên {item.dhSide}</span>}
                <time dateTime={item.createdAt}>{timeLabel(item.createdAt)}</time>
              </div>
              {(item.operation === "sign" || item.operation === "verify") && (
                <div className="history__item-details">
                  {"valid" in item && item.valid !== null && (
                    <span>{item.valid ? "Chữ ký hợp lệ" : "Chữ ký không hợp lệ"}</span>
                  )}
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => setSelected(item.id)}
                  >
                    Xem chi tiết
                  </button>
                </div>
              )}
              <div className="history__item-details">
                <span>
                  {item.operation === "sign" || item.operation === "verify"
                    ? "Chữ ký RSA"
                    : item.cipher === "diffie-hellman" &&
                        item.operation &&
                        item.operation in dhHistoryOperations
                      ? "Thông tin thao tác"
                      : item.cipher === "rsa" && item.rsaInput === "number"
                        ? "Số nguyên"
                        : item.source === "text"
                          ? item.cipher === "rsa" && item.rsaInput !== "text"
                            ? "Dữ liệu RSA"
                            : "Văn bản"
                          : item.responseMode === "file"
                            ? "Tải file"
                            : item.responseMode === "content"
                              ? "Xem trước file"
                              : "File"}
                </span>
                {!(
                  item.cipher === "diffie-hellman" &&
                  item.operation &&
                  item.operation in dhHistoryOperations
                ) && (
                  <>
                    <span>Đầu vào: {lengthLabel(item.inputLength, item.source)}</span>
                    <span>Đầu ra: {lengthLabel(item.outputLength, item.source)}</span>
                  </>
                )}
                <span>{item.durationMs.toLocaleString("vi-VN")} ms</span>
              </div>
            </li>
          ))}
        </ol>
      )}

      {hasMore && (
        <button
          className="button button--secondary history__more"
          type="button"
          onClick={() => setLimit((n) => n + 20)}
        >
          Tải thêm
        </button>
      )}
      {selected !== null && (
        <SignatureHistoryDialog
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
          onDeleted={refresh}
          onReuse={onReuse}
        />
      )}
    </section>
  );
}
