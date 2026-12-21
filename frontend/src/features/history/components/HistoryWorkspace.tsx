import {
  deleteBrowserHistory,
  getHistoryStorageWarning,
  historyExpired,
  readBrowserHistory,
} from "../services/browserHistory";
import { useEffect, useRef, useState } from "react";
import { getCipherAlgorithms } from "../../../shared/config/cipherAlgorithms";
import type { CipherAlgorithm } from "../../../shared/types/cipher";
import {
  getHistory,
  getDhHistory,
  type HistoryItem,
  HistoryApiError,
  dhHistoryOperations,
  type HistoryOperation,
} from "../services/historyApi";

import {
  getSignatureHistory,
  type SignatureHistoryItem,
  type VerificationDraft,
} from "../services/signatureHistoryApi";
import { SignatureHistoryDialog } from "./SignatureHistoryDialog";

function errorMessage(error: unknown): string {
  return error instanceof HistoryApiError
    ? error.message
    : "Không thể tải lịch sử. Vui lòng thử lại.";
}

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

type Row = (HistoryItem | SignatureHistoryItem) & { origin: "common" | "private" | "dh" };
type Stream = { items: Row[]; cursor: string | null; error: string | null; loading: boolean };
const emptyStream: Stream = { items: [], cursor: null, error: null, loading: true };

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
  const [streams, setStreams] = useState<Record<string, Stream>>({
    common: emptyStream,
    dh: emptyStream,
    sign: emptyStream,
    verify: emptyStream,
  });
  const [clock, setClock] = useState(Date.now());
  const [hasHistory, setHasHistory] = useState(() => readBrowserHistory().length > 0);
  useEffect(() => {
    const updateHistory = () => setHasHistory(readBrowserHistory().length > 0);
    const timer = window.setInterval(() => {
      setClock(Date.now());
      updateHistory();
    }, 1000);
    window.addEventListener("browser-history-change", updateHistory);
    window.addEventListener("storage", updateHistory);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("browser-history-change", updateHistory);
      window.removeEventListener("storage", updateHistory);
    };
  }, []);
  const [deleteMessage, setDeleteMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const controllers = useRef<AbortController[]>([]);
  const cipherAlgorithms = getCipherAlgorithms();
  const includeDh = cipherAlgorithms.some(({ value }) => value === "diffie-hellman");
  const operations = operationsFor(cipher, includeDh);
  const dhOperation = operation in dhHistoryOperations;
  const dhEnabled =
    cipherAlgorithms.some(({ value }) => value === "diffie-hellman") &&
    (!cipher || cipher === "diffie-hellman") &&
    operation !== "sign" &&
    operation !== "verify";
  const commonEnabled =
    cipher !== "diffie-hellman" && !dhOperation && operation !== "sign" && operation !== "verify";
  const signatureEnabled =
    (!cipher || cipher === "rsa") &&
    (operation === "" || operation === "sign" || operation === "verify");
  const keys = [
    ...(commonEnabled ? ["common"] : []),
    ...(dhEnabled ? ["dh"] : []),
    ...(signatureEnabled
      ? operation === "sign"
        ? ["sign"]
        : operation === "verify"
          ? ["verify"]
          : ["sign", "verify"]
      : []),
  ];
  async function load(key: string, cursor?: string, signal?: AbortSignal) {
    setStreams((current) => ({
      ...current,
      [key]: { ...current[key], loading: true, error: null },
    }));
    try {
      const page =
        key === "common" || key === "dh"
          ? await (key === "dh" ? getDhHistory : getHistory)(
              {
                cipher: key === "dh" ? "diffie-hellman" : cipher || undefined,
                operation:
                  operation && operation !== "sign" && operation !== "verify"
                    ? operation
                    : undefined,
                ...(cursor ? { cursor } : {}),
              },
              signal,
            )
          : await getSignatureHistory(key as "sign" | "verify", cursor, signal);
      if (signal?.aborted) return;
      setStreams((current) => {
        const previous = cursor ? current[key].items : [];
        const ids = new Set(previous.map((item) => item.id));
        const incoming = page.items
          .filter((item) => !ids.has(item.id))
          .map((item) => ({
            ...item,
            origin:
              key === "common"
                ? ("common" as const)
                : key === "dh"
                  ? ("dh" as const)
                  : ("private" as const),
          }));
        return {
          ...current,
          [key]: {
            items: [...previous, ...incoming],
            cursor: page.nextCursor,
            error: null,
            loading: false,
          },
        };
      });
    } catch (error) {
      if (!signal?.aborted)
        setStreams((current) => ({
          ...current,
          [key]: {
            ...current[key],
            error: error instanceof Error ? error.message : errorMessage(error),
            loading: false,
            ...(error instanceof HistoryApiError && error.status === 404
              ? { items: [], cursor: null }
              : {}),
          },
        }));
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    controllers.current.forEach((value) => value.abort());
    controllers.current = [controller];
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setStreams({ common: emptyStream, dh: emptyStream, sign: emptyStream, verify: emptyStream });
      keys.forEach((key) => void load(key, undefined, controller.signal));
    });
    return () => controllers.current.forEach((value) => value.abort());
    // Each filter change starts a fresh snapshot of all relevant sources.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cipher, operation, retry]);
  const loading = keys.some((key) => streams[key].loading);
  // Hold rows below the oldest loaded row of an unfinished stream. This avoids
  // showing older records before newer records still waiting on another cursor.
  const boundary = Math.max(
    ...keys
      .filter((key) => !streams[key].error && streams[key].cursor && streams[key].items.length)
      .map((key) => Date.parse(streams[key].items.at(-1)!.createdAt)),
    -Infinity,
  );
  const items = keys
    .flatMap((key) =>
      streams[key].items.filter(
        (item) => key !== "common" || !dhEnabled || item.cipher !== "diffie-hellman",
      ),
    )
    .filter((item) => !historyExpired(item, clock) && Date.parse(item.createdAt) >= boundary)
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        b.id - a.id ||
        a.origin.localeCompare(b.origin),
    );
  const hasMore = keys.some((key) => streams[key].cursor);
  function loadMore() {
    const controller = new AbortController();
    controllers.current.push(controller);
    keys
      .filter((key) => streams[key].cursor && !streams[key].loading)
      .forEach((key) => void load(key, streams[key].cursor!, controller.signal));
  }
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

      {getHistoryStorageWarning() && <p role="status">{getHistoryStorageWarning()}</p>}
      <div className="history__actions">
        <button
          className="button button--secondary"
          type="button"
          onClick={() => setRetry((n) => n + 1)}
        >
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
              setRetry((n) => n + 1);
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
      </div>

      {loading && (
        <p className="history__message" role="status">
          Đang tải lịch sử…
        </p>
      )}
      {keys.map(
        (key) =>
          streams[key].error && (
            <p key={key} className="history__message history__message--error" role="alert">
              {key === "common"
                ? "Lịch sử chung"
                : key === "dh"
                  ? "Lịch sử Diffie–Hellman"
                  : "Lịch sử chữ ký riêng"}
              : {streams[key].error}{" "}
              <button
                type="button"
                disabled={streams[key].loading}
                onClick={() => {
                  const controller = new AbortController();
                  controllers.current.push(controller);
                  void load(key, streams[key].cursor || undefined, controller.signal);
                }}
              >
                Thử lại
              </button>
            </p>
          ),
      )}
      {!loading && keys.every((key) => !streams[key].error) && items.length === 0 && (
        <p className="history__message">
          {hasHistory ? "Chưa có thao tác nào khớp bộ lọc." : "Chưa có lịch sử thao tác."}
        </p>
      )}

      {items.length > 0 && (
        <ol className="history__list" aria-label="Các thao tác gần đây">
          {items.map((item) => (
            <li className="history__item" key={`${item.origin}-${item.id}`}>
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
                  {item.origin === "private"
                    ? "Chữ ký riêng"
                    : item.cipher === "diffie-hellman"
                      ? "Lịch sử Diffie–Hellman"
                      : "Lịch sử chung"}
                </span>
                <time dateTime={item.createdAt}>{timeLabel(item.createdAt)}</time>
              </div>
              {item.origin === "private" && (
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
                  {item.origin === "private"
                    ? "Chữ ký RSA"
                    : item.cipher === "diffie-hellman" &&
                        item.operation &&
                        item.operation in dhHistoryOperations
                      ? "Thông tin thao tác"
                      : item.source === "text"
                        ? "Văn bản"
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
          disabled={loading}
          onClick={() => void loadMore()}
        >
          {loading ? "Đang tải…" : "Tải thêm"}
        </button>
      )}
      {selected !== null && (
        <SignatureHistoryDialog
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
          onDeleted={() => setRetry((n) => n + 1)}
          onReuse={onReuse}
        />
      )}
    </section>
  );
}
