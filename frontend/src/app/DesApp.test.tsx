import { beforeEach as beforeWorkspaceTest } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

beforeWorkspaceTest(() => window.history.replaceState(null, "", "/?algorithm=caesar"));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("DES app registration", () => {
  it("prioritizes the real API when both DES flags are enabled", async () => {
    vi.stubEnv("VITE_ENABLE_HILL", "true");
    vi.stubEnv("VITE_ENABLE_DES", "true");
    vi.stubEnv("VITE_ENABLE_DES_DEMO", "true");
    vi.resetModules();
    const { App: ApiApp } = await import("./App");
    render(<ApiApp />);
    expect(screen.getByRole("tab", { name: /Hill.*Khả dụng/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /DES.*Khả dụng/ }));
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(await screen.findByLabelText("Định dạng DES")).toBeInTheDocument();
    expect(screen.getByLabelText("Chế độ mã khối DES")).toHaveValue("ECB");
  });
  it("keeps DES hidden by default", () => {
    vi.stubEnv("VITE_ENABLE_DES_DEMO", "false");
    render(<App />);
    expect(screen.queryByRole("tab", { name: /DES/ })).not.toBeInTheDocument();
  });

  it("enables labeled demo, preserves drafts across tabs and includes global reset", async () => {
    vi.stubEnv("VITE_ENABLE_DES_DEMO", "true");
    vi.resetModules();
    const { App: DemoApp } = await import("./App");
    render(<DemoApp />);
    fireEvent.click(screen.getByRole("tab", { name: /DES.*Demo/ }));
    expect(await screen.findByLabelText("Nội dung đầu vào DES")).toHaveValue("");
    fireEvent.input(screen.getByLabelText("Nội dung đầu vào DES"), {
      target: { value: "DES draft" },
    });
    fireEvent.input(screen.getByLabelText("Khóa DES"), { target: { value: "any key" } });
    fireEvent.click(screen.getByRole("button", { name: "Mã hóa" }));
    await screen.findByText("Đã nhận kết quả mô phỏng.");
    fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
    fireEvent.click(screen.getByRole("tab", { name: /DES.*Demo/ }));
    expect(await screen.findByLabelText("Nội dung đầu vào DES")).toHaveValue("DES draft");
    expect(screen.getByLabelText("Khóa DES")).toHaveValue("any key");
    expect(screen.getByLabelText("Nội dung kết quả DES")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Đặt lại tất cả/ }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Chọn thuật toán để bắt đầu" })).toBeVisible(),
    );
    fireEvent.click(screen.getByRole("button", { name: /DES/ }));
    expect(await screen.findByLabelText("Nội dung đầu vào DES")).toHaveValue("");
    expect(screen.getByLabelText("Khóa DES")).toHaveValue("");
  });
});
