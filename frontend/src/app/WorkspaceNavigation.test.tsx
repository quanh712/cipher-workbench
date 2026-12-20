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
