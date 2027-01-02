import { beforeEach as beforeWorkspaceTest } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { useCaesarCipher } from "../features/caesar/hooks/useCaesarCipher";
import { caesarApi } from "../features/caesar/services/caesarApi";
import { useRsaCipher } from "../features/rsa/hooks/useRsaCipher";
import { createRsaGateway } from "../features/rsa/test/createRsaGateway";
import { Notification } from "../shared/components/Notification";
import { HISTORY_KEY } from "../features/history/services/browserHistory";

beforeWorkspaceTest(() => window.history.replaceState(null, "", "/?algorithm=caesar"));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.removeItem(HISTORY_KEY);
});
it("warns for drafts in hidden workspaces and stops warning after they are cleared", () => {
  const { unmount } = render(<App />);
  const leavingWouldLoseWork = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(leavingWouldLoseWork()).toBe(false);
  fireEvent.input(screen.getByRole("textbox", { name: "Nội dung đầu vào" }), {
    target: { value: "Bản nháp chưa lưu" },
  });
  expect(leavingWouldLoseWork()).toBe(true);
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère.*Khả dụng/ }));
  expect(leavingWouldLoseWork()).toBe(true);
  fireEvent.click(screen.getByRole("tab", { name: /Caesar.*Khả dụng/ }));
  fireEvent.input(screen.getByRole("textbox", { name: "Nội dung đầu vào" }), {
    target: { value: "" },
  });
  expect(leavingWouldLoseWork()).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  expect(leavingWouldLoseWork()).toBe(true);
  unmount();
  expect(leavingWouldLoseWork()).toBe(false);
});
it("keeps a completed file preview available after download failure", async () => {
  vi.spyOn(caesarApi, "previewFile").mockResolvedValue({ success: true, result: "DEF" });
  vi.spyOn(caesarApi, "downloadFile").mockRejectedValue(new Error("offline"));
  const { result } = renderHook(() => useCaesarCipher());
  act(() => {
    result.current.setInputType("file");
    result.current.setKey("3");
  });
  await act(async () => result.current.setFile(new File(["ABC"], "input.txt")));
  await act(async () => result.current.processCipher());
  await act(async () => result.current.downloadResult());
  expect(result.current.result?.text).toBe("DEF");
  expect(result.current.processingStatus).toBe("success");
  expect(result.current.notice?.kind).toBe("error");
});
it("retains the generated RSA key when visiting history", async () => {
  const gateway = createRsaGateway();
  const { result, rerender } = renderHook(({ active }) => useRsaCipher(gateway, active), {
    initialProps: { active: true },
  });
  act(() => result.current.loadExample());
  await act(async () => result.current.generateKey());
  const key = result.current.key;
  expect(key).not.toBeNull();
  rerender({ active: false });
  rerender({ active: true });
  expect(result.current.key).toEqual(key);
});
it("keeps errors readable until explicitly dismissed", async () => {
  vi.useFakeTimers();
  const close = vi.fn();
  render(<Notification notice={{ kind: "error", message: "Thử tải lại" }} onClose={close} />);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText("Thử tải lại")).toBeVisible();
});
it("preserves drafts when reset is cancelled and clears them only after confirmation", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  fireEvent.click(screen.getByRole("button", { name: "Mã hóa" }));
  expect(
    await screen.findByText(
      (_, element) => element?.tagName === "PRE" && element.textContent === "Khoor Zruog",
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère.*Khả dụng/ }));
  fireEvent.click(screen.getByRole("tab", { name: /Caesar.*Khả dụng/ }));
  expect(screen.getByRole("tabpanel", { name: "Văn bản" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Lịch sử thao tác" }));
  fireEvent.click(screen.getByRole("button", { name: "Công cụ" }));
  expect(screen.getByRole("tabpanel", { name: "Văn bản" })).toBeVisible();
  vi.mocked(window.confirm).mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "Đặt lại tất cả" }));
  expect(window.confirm).toHaveBeenCalledOnce();
  expect(screen.getByRole("textbox", { name: "Nội dung đầu vào" })).toHaveValue("Hello World");
  expect(screen.getByRole("tabpanel", { name: "Văn bản" })).toBeVisible();
  vi.mocked(window.confirm).mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Đặt lại tất cả" }));
  expect(screen.getByRole("heading", { name: "Chọn thuật toán để bắt đầu" })).toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  expect(screen.getByRole("textbox", { name: "Nội dung đầu vào" })).toHaveValue("");
  expect(screen.queryByText("Khoor Zruog")).not.toBeInTheDocument();
  const unload = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(unload);
  expect(unload.defaultPrevented).toBe(false);
});
it("reports a history storage failure beside a successful result", async () => {
  render(<App />);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("full");
  });
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  fireEvent.click(screen.getByRole("button", { name: "Mã hóa" }));
  expect(
    await screen.findByText(
      (_, element) => element?.tagName === "PRE" && element.textContent === "Khoor Zruog",
    ),
  ).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("không cho lưu lịch sử");
});

it("shows the Caesar alphabet only for a valid key, including zero", () => {
  render(<App />);
  const key = screen.getByRole("textbox", { name: "Khóa Caesar" });
  const map = () => screen.queryByRole("region", { name: "Bảng ánh xạ chữ cái" });
  expect(map()).toBeNull();
  fireEvent.input(key, { target: { value: "0" } });
  expect(map()).toBeVisible();
  expect(screen.getByRole("heading", { name: "Khóa 0 · A → A" })).toBeVisible();
  fireEvent.input(key, { target: { value: "z" } });
  expect(map()).toBeNull();
  expect(screen.getByText("Nhập khóa hợp lệ để xem bảng dịch chuyển.")).toBeVisible();
});

it("protects a key-only draft after switching away and back", () => {
  render(<App />);
  const key = () => screen.getByRole("textbox", { name: "Khóa Caesar" });
  fireEvent.input(key(), { target: { value: "19" } });
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère/ }));
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  const button = screen.getByRole("button", { name: "Tạo ví dụ" });
  vi.mocked(window.confirm).mockReturnValueOnce(false);
  fireEvent.click(button);
  expect(window.confirm).toHaveBeenCalledOnce();
  expect(key()).toHaveValue("19");
  fireEvent.click(button);
  expect(key()).toHaveValue("3");
});

it("does not ask to overwrite a restored key after the user has cleared it", () => {
  render(<App />);
  const key = () => screen.getByRole("textbox", { name: "Khóa Caesar" });
  fireEvent.input(key(), { target: { value: "19" } });
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère/ }));
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  fireEvent.input(key(), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  expect(window.confirm).not.toHaveBeenCalled();
  expect(key()).toHaveValue("3");
});

it("restores both input drafts when navigating after reusing a result", async () => {
  vi.spyOn(caesarApi, "processText").mockResolvedValue({ success: true, result: "Khoor Zruog" });
  render(<App />);
  const input = () => screen.getByRole("textbox", { name: "Nội dung đầu vào" });
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  fireEvent.click(screen.getByRole("button", { name: "Mã hóa" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Dùng để giải mã" })).toBeEnabled(),
  );
  fireEvent.click(screen.getByRole("button", { name: "Dùng để giải mã" }));
  expect(input()).toHaveValue("Khoor Zruog");
  fireEvent.input(input(), { target: { value: "Edited" } });
  await act(async () => window.history.back());
  await waitFor(() => expect(input()).toHaveValue("Hello World"));
  await act(async () => window.history.forward());
  await waitFor(() => expect(input()).toHaveValue("Edited"));
});
