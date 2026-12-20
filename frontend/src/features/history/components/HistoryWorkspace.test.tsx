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
it("clears browser history", async () => {
  appendBrowserHistory({ ...row, createdAt: new Date().toISOString() });
  render(<HistoryWorkspace />);
  await screen.findByText("Thành công");
  await userEvent.click(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" }));
  expect(await screen.findByText("Chưa có lịch sử thao tác.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Xóa toàn bộ lịch sử" })).toBeDisabled();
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
