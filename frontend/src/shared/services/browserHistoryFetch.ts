import { appendBrowserHistory } from "../../features/history/services/browserHistory";
import type { BrowserHistoryRow } from "../../features/history/services/browserHistory";
import type { CipherAlgorithm } from "../types/cipher";

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const decimal = (value: unknown) =>
  typeof value === "string" && /^\d{1,128}$/.test(value) ? value : undefined;
// Weak keys keep parsed payloads request-scoped and out of persistent history.
const parsedResponses = new WeakMap<
  Response,
  { bytes: number; value: unknown; invalid: boolean }
>();
export async function readApiJson(response: Response, maxBytes = Infinity): Promise<unknown> {
  const cached = parsedResponses.get(response);
  if (!cached) {
    if (maxBytes === Infinity) return response.json();
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error("Response too large");
    return JSON.parse(text);
  }
  if (cached.bytes > maxBytes || cached.invalid) throw new Error("Invalid JSON response");
  return cached.value;
}
let sequence = 0;
export type HistoryContext =
  | { source: "file"; inputLength: number; dhSide?: never }
  | { dhSide: "A" | "B"; source?: never; inputLength?: never };
/** Record only an allowlist: no request objects, keys, traces or uploaded content are persisted. */
async function recordedFetch(
  url: string,
  init: RequestInit = {},
  context?: HistoryContext,
): Promise<Response> {
  const started = Date.now();
  let failure: unknown;
  let response: Response;
  let responseBytes: number | null = null;
  let body: Record<string, unknown> = {};
  try {
    response = await abortable(fetch(url, init), init.signal);
    const bytes = await abortable(response.arrayBuffer(), init.signal);
    responseBytes = bytes.byteLength;
    response = new Response([204, 205, 304].includes(response.status) ? null : bytes, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
    if (response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      let value: unknown;
      let invalid = false;
      try {
        value = JSON.parse(new TextDecoder().decode(bytes));
        body = object(value);
      } catch {
        invalid = true;
        body = { success: false };
      }
      parsedResponses.set(response, { bytes: bytes.byteLength, value, invalid });
    }
    init.signal?.throwIfAborted();
  } catch (error) {
    failure = error;
    response = new Response(null, { status: 503 });
  }
  const [, algorithm, endpoint] = /^\/api\/([^/]+)\/([^/?]+)/.exec(url) ?? [];
  const recognized = [
    "caesar",
    "affine",
    "vigenere",
    "playfair",
    "columnar",
    "hill",
    "des",
    "rsa",
    "dh",
  ];
  if (!recognized.includes(algorithm)) {
    if (failure) throw failure;
    return response;
  }
  let request: Record<string, unknown> = {};
  const form = init.body instanceof FormData ? init.body : null;
  if (typeof init.body === "string") {
    try {
      request = object(JSON.parse(init.body));
    } catch {
      /* metadata remains empty */
    }
  }
  const dhOperations: Record<string, string> = {
    params: "validate_params",
    "params/random": "generate_params",
    keypair: "generate_keypair",
    "shared-secret": "derive_shared_secret",
    exchange: "exchange",
  };
  const dhPath = url.replace(/^\/api\/dh\//, "").split("?")[0];
  const operation =
    algorithm === "dh"
      ? dhPath === "caesar"
        ? (form?.get("action") ?? request.action)
        : dhOperations[dhPath]
      : endpoint === "file"
        ? form?.get("action")
        : endpoint;
  if (
    ![
      "encrypt",
      "decrypt",
      "sign",
      "verify",
      "validate_params",
      "generate_params",
      "generate_keypair",
      "derive_shared_secret",
      "exchange",
    ].includes(String(operation))
  ) {
    if (failure) throw failure;
    return response;
  }
  const result = object(body.result);
  const file = form?.get("file");
  const responseMode = form?.get("response_mode");
  const row = {
    id: Date.now() * 1000 + (sequence++ % 1000),
    createdAt: new Date().toISOString(),
    cipher: (algorithm === "dh" ? "diffie-hellman" : algorithm) as CipherAlgorithm,
    operation,
    source: context?.source ?? (form ? "file" : "text"),
    responseMode: responseMode === "file" || responseMode === "content" ? responseMode : null,
    inputLength:
      context?.inputLength ??
      (file instanceof File
        ? file.size
        : typeof request.text === "string"
          ? request.text.length
          : ((algorithm === "dh" && dhPath === "caesar") ||
                (algorithm === "rsa" && request.inputType === "text")) &&
              typeof request.data === "string"
            ? request.data.length
            : null),
    outputLength:
      typeof body.result === "string"
        ? context?.source === "file" || form
          ? new TextEncoder().encode(body.result).byteLength
          : body.result.length
        : responseMode === "file"
          ? responseBytes
          : null,
    httpStatus: failure ? 0 : response.status,
    succeeded: !failure && response.ok && body.success !== false,
    durationMs: Math.max(0, Date.now() - started),
  } as BrowserHistoryRow;
  if (
    algorithm === "rsa" &&
    (operation === "encrypt" || operation === "decrypt") &&
    (request.inputType === "number" || request.inputType === "text")
  )
    row.rsaInput = request.inputType;
  if (algorithm === "dh" && (context?.dhSide === "A" || context?.dhSide === "B"))
    row.dhSide = context.dhSide;
  if (algorithm === "rsa" && (operation === "sign" || operation === "verify")) {
    const key = object(result.publicKey);
    const payload: Record<string, unknown> = {
      result: { mode: result.mode === "raw-integer" ? "raw-integer" : "standard" },
    };
    if (!form && result.mode === "raw-integer") {
      payload.numeric_input = { m: decimal(request.m) };
      payload.public_key = { e: decimal(key.e), n: decimal(key.n) };
      payload.signature = decimal(result.signature);
      payload.result = { mode: "raw-integer", recoveredMessage: decimal(result.recoveredMessage) };
    }
    if (result.mode !== "raw-integer") {
      row.inputLength =
        file instanceof File
          ? file.size
          : typeof request.text === "string"
            ? new TextEncoder().encode(request.text).byteLength
            : null;
      payload.result = { mode: "standard", inputLengthUnit: "bytes" };
    }
    Object.assign(row, {
      valid: typeof result.valid === "boolean" ? result.valid : null,
      processingState: row.succeeded ? "completed" : "failed",
      payload,
    });
  }
  appendBrowserHistory(row);
  if (failure) throw failure;
  return response;
}

// Bound both transport and response-body waits; stale promises cannot update callers.
export const API_TIMEOUT_MS = 120_000;
function abortable<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return promise;
  return new Promise<T>((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(signal.reason ?? new Error("Đã dừng chờ yêu cầu."));
    };
    if (signal.aborted) {
      void promise.catch(() => {});
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}
const requests = new Set<AbortController>();
export function cancelPendingApiRequests() {
  for (const controller of requests)
    controller.abort(
      new Error("Đã dừng chờ. Bạn có thể thử lại; máy chủ có thể vẫn đang xử lý yêu cầu trước."),
    );
}
let pending = 0;
export function pendingApiRequests() {
  return pending;
}
export async function browserHistoryFetch(
  url: string,
  init: RequestInit = {},
  context?: HistoryContext,
): Promise<Response> {
  const controller = new AbortController();
  const forwardAbort = () => controller.abort(init.signal?.reason);
  if (init.signal?.aborted) forwardAbort();
  else init.signal?.addEventListener("abort", forwardAbort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new Error("Máy chủ phản hồi quá lâu. Vui lòng thử lại.")),
    API_TIMEOUT_MS,
  );
  requests.add(controller);
  pending++;
  window.dispatchEvent(new Event("api-pending-change"));
  try {
    return await recordedFetch(url, { ...init, signal: controller.signal }, context);
  } catch (error) {
    if (controller.signal.aborted) throw controller.signal.reason;
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại sau ít phút.", { cause: error });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", forwardAbort);
    requests.delete(controller);
    pending--;
    window.dispatchEvent(new Event("api-pending-change"));
  }
}
