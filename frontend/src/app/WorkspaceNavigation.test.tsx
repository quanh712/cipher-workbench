import { appendBrowserHistory } from "../features/history/services/browserHistory";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

afterEach(() => vi.unstubAllEnvs());

describe("workspace URLs", () => {
  it.each(["/", "/?source=bookmark#intro"])(
    "opens the chooser at %s without selecting an algorithm or adding history",
    async (path) => {
      window.history.replaceState({ visit: "initial" }, "", path);
      const historyLength = window.history.length;
      render(<App />);
      await waitFor(() =>
        expect(new URLSearchParams(window.location.search).get("algorithm")).toBe(null),
      );
      expect(screen.getByRole("heading", { name: "Chọn thuật toán để bắt đầu" })).toBeVisible();
      expect(screen.queryByRole("textbox", { name: "Nội dung đầu vào" })).not.toBeInTheDocument();
      expect(screen.getByRole("tab", { name: /Caesar/ })).toHaveAttribute("aria-selected", "false");
      expect(screen.getByRole("tab", { name: /Caesar/ })).toHaveAttribute("tabindex", "0");
      expect(screen.getByRole("combobox", { name: "Chọn thuật toán", hidden: true })).toHaveValue(
        "",
      );
      expect(window.history.length).toBe(historyLength);
      expect(window.history.state).toEqual({ visit: "initial" });
      const original = new URL(path, window.location.origin);
      expect(window.location.hash).toBe(original.hash);
      expect(new URLSearchParams(window.location.search).get("source")).toBe(
        original.searchParams.get("source"),
      );
    },
  );

  it("opens a shared RSA PEM link without making a cryptographic request", async () => {
    vi.stubEnv("VITE_ENABLE_RSA", "true");
    window.history.replaceState(null, "", "/?algorithm=rsa&rsaTab=pem");
    const fetch = vi.spyOn(globalThis, "fetch");
    render(<App />);
    expect(await screen.findByRole("tab", { name: "Chữ ký PEM" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
  });

  it("opens shared history and returns to the selected tool", async () => {
    window.history.replaceState(null, "", "/?algorithm=vigenere&view=history");
    render(<App />);
    expect(await screen.findByRole("heading", { name: /Lịch sử thao tác/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Công cụ" }));
    expect(await screen.findByRole("heading", { name: "Vigenère" })).toBeVisible();
    expect(window.location.search).toBe("?algorithm=vigenere");
  });

  it("supports Back/Forward and retains drafts outside the URL", async () => {
    vi.stubEnv("VITE_ENABLE_RSA", "true");
    window.history.replaceState(null, "", "/?algorithm=caesar");
    render(<App />);
    fireEvent.input(screen.getByRole("textbox", { name: "Nội dung đầu vào" }), {
      target: { value: "PRIVATE_DRAFT" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /^RSA/ }));
    fireEvent.click(await screen.findByRole("tab", { name: "Chữ ký PEM" }));
    expect(window.location.search).toBe("?algorithm=rsa&rsaTab=pem");
    await act(async () => window.history.back());
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Mã hóa / Giải mã" })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );
    await act(async () => window.history.back());
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nội dung đầu vào" })).toHaveValue(
        "PRIVATE_DRAFT",
      ),
    );
    await act(async () => window.history.forward());
    await waitFor(() => expect(window.location.search).toBe("?algorithm=rsa"));
    expect(await screen.findByRole("tab", { name: "Mã hóa / Giải mã" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(window.location.href).not.toContain("PRIVATE_DRAFT");
  });

  it.each(["unknown", "rsa"])("falls back for unavailable algorithm %s", async (algorithm) => {
    vi.stubEnv("VITE_ENABLE_RSA", "false");
    window.history.replaceState(null, "", `/?algorithm=${algorithm}&rsaTab=unknown&view=invalid`);
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Chọn thuật toán để bắt đầu" }),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("không khả dụng");
    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get("algorithm")).toBe(null),
    );
  });

  it("keeps the selected tool when closing a direct policy link", async () => {
    mockDialogs();
    window.history.replaceState(null, "", "/?algorithm=vigenere#chinh-sach-bao-mat");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?algorithm=vigenere");
    expect(await screen.findByRole("heading", { name: "Vigenère" })).toBeVisible();
  });
});

it("returns home without losing drafts and exposes history before choosing", async () => {
  window.history.replaceState(null, "", "/");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Lịch sử thao tác" }));
  expect(await screen.findByRole("heading", { name: /Lịch sử thao tác/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Công cụ" }));
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  fireEvent.input(screen.getByRole("textbox", { name: "Nội dung đầu vào" }), {
    target: { value: "DRAFT" },
  });
  fireEvent.click(screen.getByRole("link", { name: "Cipher Workbench" }));
  expect(window.location.search).toBe("");
  expect(screen.queryByRole("textbox", { name: "Nội dung đầu vào" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  expect(screen.getByRole("textbox", { name: "Nội dung đầu vào" })).toHaveValue("DRAFT");
});

it("selects the first tool from the original selector with the keyboard", async () => {
  window.history.replaceState(null, "", "/");
  render(<App />);
  fireEvent.keyDown(screen.getByRole("tab", { name: /Caesar/ }), { key: "ArrowRight" });
  expect(window.location.search).toBe("");
  expect(screen.getByRole("tab", { name: /Vigenère/ })).toHaveFocus();
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère/ }));
  expect(await screen.findByRole("heading", { name: "Vigenère" })).toBeVisible();
  expect(window.location.search).toBe("?algorithm=vigenere");
});

it("starts the mobile selector with a placeholder and opens the chosen tool below it", async () => {
  window.history.replaceState(null, "", "/");
  render(<App />);
  const select = screen.getByRole("combobox", { name: "Chọn thuật toán", hidden: true });
  fireEvent.change(select, { target: { value: "caesar" } });
  expect(await screen.findByRole("heading", { name: "Caesar" })).toBeVisible();
  expect(select).toHaveValue("caesar");
  expect(
    select.compareDocumentPosition(screen.getByRole("heading", { name: "Caesar" })) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("keeps both history filters when returning from tools", async () => {
  window.history.replaceState(null, "", "/?algorithm=caesar&view=history");
  render(<App />);
  const cipher = await screen.findByRole("combobox", { name: "Thuật toán" });
  fireEvent.change(cipher, { target: { value: "caesar" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Thao tác" }), {
    target: { value: "decrypt" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Công cụ" }));
  fireEvent.click(screen.getByRole("button", { name: "Lịch sử thao tác" }));
  expect(await screen.findByRole("combobox", { name: "Thuật toán" })).toHaveValue("caesar");
  expect(screen.getByRole("combobox", { name: "Thao tác" })).toHaveValue("decrypt");
  fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
  fireEvent.click(screen.getByRole("button", { name: "Công cụ" }));
  fireEvent.click(screen.getByRole("button", { name: "Lịch sử thao tác" }));
  expect(await screen.findByRole("combobox", { name: "Thuật toán" })).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Thao tác" })).toHaveValue("");
});

it.each(["caesar", "vigenere", "playfair", "affine", "columnar", "hill", "des"])(
  "opens the decrypt mode from a shared %s link without restoring inputs",
  async (algorithm) => {
    vi.stubEnv("VITE_ENABLE_DES", "true");
    vi.stubEnv("VITE_ENABLE_HILL", "true");
    window.history.replaceState(null, "", `/?algorithm=${algorithm}&mode=decrypt`);
    render(<App />);
    expect(await screen.findByRole("radio", { name: /Giải mã/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("textbox", {
        name:
          algorithm === "des"
            ? "Nội dung đầu vào DES"
            : algorithm === "hill"
              ? "Văn bản đầu vào"
              : "Nội dung đầu vào",
      }),
    ).toHaveValue("");
  },
);

it("keeps modes in Back/Forward, retains drafts, and leaves private fields out of URLs", async () => {
  window.history.replaceState(null, "", "/?algorithm=caesar");
  render(<App />);
  fireEvent.input(screen.getByRole("textbox", { name: "Nội dung đầu vào" }), {
    target: { value: "PRIVATE_DRAFT" },
  });
  fireEvent.click(screen.getByRole("radio", { name: /Giải mã/ }));
  expect(window.location.search).toBe("?algorithm=caesar&mode=decrypt");
  await act(async () => window.history.back());
  await waitFor(() =>
    expect(screen.getByRole("radio", { name: /Mã hóa/ })).toHaveAttribute("aria-checked", "true"),
  );
  await act(async () => window.history.forward());
  await waitFor(() =>
    expect(screen.getByRole("radio", { name: /Giải mã/ })).toHaveAttribute("aria-checked", "true"),
  );
  fireEvent.click(screen.getByRole("tab", { name: /Vigenère/ }));
  expect(window.location.search).toBe("?algorithm=vigenere");
  fireEvent.click(screen.getByRole("tab", { name: /Caesar/ }));
  expect(window.location.search).toBe("?algorithm=caesar&mode=decrypt");
  expect(screen.getByRole("textbox", { name: "Nội dung đầu vào" })).toHaveValue("PRIVATE_DRAFT");
  expect(window.location.href).not.toContain("PRIVATE_DRAFT");
});

it("clears decrypt navigation when a sample resets its mode", async () => {
  window.history.replaceState(null, "", "/?algorithm=playfair&mode=decrypt");
  render(<App />);
  await screen.findByRole("radio", { name: /Giải mã/ });
  fireEvent.click(screen.getByRole("button", { name: "Tạo ví dụ" }));
  expect(screen.getByRole("radio", { name: /Mã hóa/ })).toHaveAttribute("aria-checked", "true");
  expect(window.location.search).toBe("?algorithm=playfair");
});

it("opens the two RSA decrypt selections independently from a link", async () => {
  vi.stubEnv("VITE_ENABLE_RSA", "true");
  window.history.replaceState(null, "", "/?algorithm=rsa&mode=decrypt&rsaTextMode=decrypt");
  render(<App />);
  const modes = await screen.findAllByRole("radio", { name: /Giải mã/ });
  await waitFor(() => {
    expect(modes).toHaveLength(2);
    modes.forEach((mode) => expect(mode).toHaveAttribute("aria-checked", "true"));
  });
});

function mockDialogs() {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value() {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value() {
      this.removeAttribute("open");
    },
  });
}

it("lets users cancel signature reuse and preserves an independent PEM draft on acceptance", async () => {
  mockDialogs();
  vi.stubEnv("VITE_ENABLE_RSA", "true");
  window.history.replaceState(null, "", "/?algorithm=rsa&rsaTab=pem");
  appendBrowserHistory({
    id: 1,
    createdAt: new Date().toISOString(),
    cipher: "rsa",
    operation: "sign",
    source: "text",
    responseMode: "content",
    inputLength: 2,
    outputLength: 4,
    httpStatus: 200,
    succeeded: true,
    durationMs: 12,
    valid: null,
    processingState: "completed",
    payload: {
      numeric_input: { m: "88" },
      signature: "1024",
      public_key: { e: "17", n: "3233" },
      result: { mode: "raw-integer" },
    },
  });
  render(<App />);
  const click = async (name: string) =>
    fireEvent.click(await screen.findByRole("button", { name }));
  const message = () => screen.getByRole("textbox", { name: "Thông điệp gốc m (số)" });
  const pem = { name: "Nội dung ký / kiểm tra" };
  fireEvent.input(await screen.findByRole("textbox", pem), { target: { value: "PEM draft" } });
  fireEvent.click(screen.getByRole("tab", { name: "Chữ ký số nguyên" }));
  fireEvent.input(message(), { target: { value: "76" } });
  const reuse = async () => {
    await click("Lịch sử thao tác");
    await click("Xem chi tiết");
    await click("Dùng lại để kiểm tra chữ ký");
  };
  vi.mocked(window.confirm).mockReturnValueOnce(false);
  await reuse();
  expect(screen.getByRole("dialog")).toBeVisible();
  await click("Đóng");
  await click("Công cụ");
  expect(message()).toHaveValue("76");
  await reuse();
  expect(message()).toHaveValue("88");
  fireEvent.click(screen.getByRole("tab", { name: "Chữ ký PEM" }));
  expect(screen.getByRole("textbox", pem)).toHaveValue("PEM draft");
});
