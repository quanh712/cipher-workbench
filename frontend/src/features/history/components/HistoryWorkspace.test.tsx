import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HistoryWorkspace } from "./HistoryWorkspace";
import { appendBrowserHistory, HISTORY_KEY, HISTORY_TTL } from "../services/browserHistory";
const row = {
  id: 1,
  createdAt: "",
  cipher: "caesar" as const,
  operation: "encrypt" as const,
  source: "text" as const,
  responseMode: null,
  inputLength: 5,
  outputLength: 5,
  httpStatus: 200,
  succeeded: true,
  durationMs: 1,
};
beforeEach(() => {
  localStorage.removeItem(HISTORY_KEY);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
it("shows local metadata and filters without any server request", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  appendBrowserHistory({ ...row, createdAt: new Date().toISOString() });
  render(<HistoryWorkspace />);
  expect(await screen.findByText("Thành công")).toBeVisible();
  expect(screen.getByText(/tối đa 1 giờ/)).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText("Thuật toán"), "affine");
  expect(await screen.findByText("Chưa có thao tác nào khớp bộ lọc.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" })).toBeEnabled();
  expect(fetch).not.toHaveBeenCalled();
});
it("disables bulk deletion when browser history is empty", async () => {
  render(<HistoryWorkspace />);
  await screen.findByText("Chưa có lịch sử thao tác.");
  const button = screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" });
  expect(button).toBeDisabled();
  await userEvent.click(button);
  expect(window.confirm).not.toHaveBeenCalled();
});
it("clears browser history and retires the confirmation when another tab adds a row", async () => {
  appendBrowserHistory({ ...row, createdAt: new Date().toISOString() });
  render(<HistoryWorkspace />);
  await screen.findByText("Thành công");
  await userEvent.click(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" }));
  expect(await screen.findByText("Chưa có lịch sử thao tác.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" })).toBeDisabled();
  expect(screen.getByText("Đã xóa toàn bộ lịch sử.")).toBeVisible();
  act(() => {
    appendBrowserHistory({ ...row, id: 2, createdAt: new Date().toISOString() });
    window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_KEY }));
  });
  expect(screen.getByText("Thành công")).toBeVisible();
  expect(screen.queryByText("Đã xóa toàn bộ lịch sử.")).not.toBeInTheDocument();
});
it("removes stale rows while the history screen remains open", async () => {
  vi.useFakeTimers();
  appendBrowserHistory({
    ...row,
    createdAt: new Date(Date.now() - HISTORY_TTL + 1500).toISOString(),
  });
  render(<HistoryWorkspace />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(screen.getByText("Thành công")).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000);
  });
  expect(screen.queryByText("Thành công")).not.toBeInTheDocument();
  expect(screen.getByText("Chưa có lịch sử thao tác.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" })).toBeDisabled();
});

it("keeps history when bulk deletion is canceled", async () => {
  appendBrowserHistory({ ...row, createdAt: new Date().toISOString() });
  vi.mocked(window.confirm).mockReturnValue(false);
  render(<HistoryWorkspace />);
  await screen.findByText("Thành công");
  await userEvent.click(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" }));
  expect(screen.getByText("Thành công")).toBeVisible();
  expect(localStorage.getItem(HISTORY_KEY)).toContain('"id":1');
});

it("closes an open signature when a different tab clears storage", async () => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  const signature = {
    ...row,
    createdAt: new Date().toISOString(),
    cipher: "rsa" as const,
    operation: "sign" as const,
    processingState: "completed",
    valid: null,
    payload: { result: { mode: "raw-integer" }, numeric_input: { m: "12345" } },
  };
  appendBrowserHistory(signature);
  render(<HistoryWorkspace />);
  await userEvent.click(screen.getByRole("button", { name: "Xem chi tiết" }));
  expect(await screen.findByText("12345")).toBeVisible();
  act(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
  });
  expect(screen.queryByText("12345")).not.toBeInTheDocument();
  expect(screen.getByText("Chưa có lịch sử thao tác.")).toBeVisible();
});

it("updates a paginated snapshot across tabs without losing the active filter", async () => {
  const createdAt = new Date().toISOString();
  const rows = Array.from({ length: 21 }, (_, id) => ({ ...row, createdAt, id }));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(rows));
  render(<HistoryWorkspace initialFilters={{ cipher: "caesar", operation: "encrypt" }} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(20);
  await userEvent.click(screen.getByRole("button", { name: "Tải thêm" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(21);
  act(() => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        { ...row, createdAt, operation: "decrypt" },
        { ...row, id: 55, createdAt, succeeded: false, httpStatus: 422 },
      ]),
    );
    window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_KEY }));
  });
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("Lỗi 422")).toBeVisible();
  act(() => {
    appendBrowserHistory({ ...row, id: 56, createdAt });
  });
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

it("does not recursively prune expired history when writes are blocked", () => {
  render(<HistoryWorkspace />);
  localStorage.setItem(
    HISTORY_KEY,
    JSON.stringify([{ ...row, createdAt: new Date(0).toISOString() }]),
  );
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_KEY }));
  });
  expect(write).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/không cho lưu lịch sử/)).toBeVisible();
});
