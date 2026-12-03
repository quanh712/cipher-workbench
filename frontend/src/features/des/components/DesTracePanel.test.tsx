import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { loadDesTrace } from "../services/desTrace";
import { DesTracePanel } from "./DesTracePanel";

vi.mock("../services/desTrace", () => ({ loadDesTrace: vi.fn() }));
afterEach(() => vi.resetAllMocks());

it("stops the active trace, retries with a fresh signal, and cancels on leaving", () => {
  vi.mocked(loadDesTrace).mockImplementation(() => new Promise(() => {}));
  const { unmount } = render(
    <DesTracePanel
      request={{ inputMode: "text", operation: "encrypt", text: "test", key: "133457799BBCDFF1" }}
    />,
  );
  const firstSignal = vi.mocked(loadDesTrace).mock.calls[0][1];
  fireEvent.click(screen.getByRole("button", { name: "Dừng chờ" }));
  expect(firstSignal.aborted).toBe(true);
  expect(screen.getByRole("alert")).toHaveTextContent("Kết quả mã hóa hoặc giải mã vẫn được giữ");
  fireEvent.click(screen.getByRole("button", { name: "Thử lại phân tích" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(loadDesTrace).toHaveBeenCalledTimes(2);
  const secondSignal = vi.mocked(loadDesTrace).mock.calls[1][1];
  expect(secondSignal.aborted).toBe(false);
  unmount();
  expect(secondSignal.aborted).toBe(true);
});
