import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

afterEach(() => vi.unstubAllEnvs());

describe("workspace URLs", () => {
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
    expect(await screen.findByRole("heading", { name: "Caesar" })).toBeVisible();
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
