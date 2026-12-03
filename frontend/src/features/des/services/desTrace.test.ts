import { afterEach, describe, expect, it, vi } from "vitest";
import { DES_TRACE_TIMEOUT_MS, firstTraceBlock, loadDesTrace } from "./desTrace";
const base = { inputMode: "text", key: "133457799BBCDFF1", operation: "encrypt" } as const;
describe("first block for backend DES trace", () => {
  it("pads UTF-8 bytes rather than characters", async () => {
    expect(await firstTraceBlock({ ...base, text: "é" })).toBe("C3A9060606060606");
    expect(await firstTraceBlock({ ...base, text: "12345678" })).toBe("3132333435363738");
  });
  it("XORs the first plaintext block with IV for CBC", async () => {
    expect(
      await firstTraceBlock({
        ...base,
        text: "Hello World",
        cipherMode: "CBC",
        iv: "1234567890ABCDEF",
      }),
    ).toBe("5A513A14FF8B9A80");
  });
  it("traces ciphertext directly on decrypt and normalizes HEX", async () => {
    expect(
      await firstTraceBlock({
        ...base,
        operation: "decrypt",
        text: "85e81354 0f0ab405",
        cipherMode: "CBC",
        iv: "1234567890ABCDEF",
      }),
    ).toBe("85E813540F0AB405");
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("DES trace deadlines", () => {
  it("does not start a request for an already cancelled signal", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    controller.abort();
    await expect(loadDesTrace({ ...base, text: "test" }, controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  const request = { ...base, text: "0123456789ABCDEF", format: "hex" } as const;
  it.each(["headers", "body"])(
    "times out stalled %s and aborts the network read",
    async (stage) => {
      vi.useFakeTimers();
      let networkSignal: AbortSignal | undefined;
      vi.stubGlobal(
        "fetch",
        vi.fn((_url, init: RequestInit) => {
          networkSignal = init.signal as AbortSignal;
          return stage === "headers"
            ? new Promise(() => {})
            : Promise.resolve({
                ok: true,
                headers: new Headers({ "Content-Type": "application/json" }),
                json: () => new Promise(() => {}),
              });
        }),
      );
      const result = loadDesTrace(request, new AbortController().signal);
      const assertion = expect(result).rejects.toThrow("120 giây");
      await vi.advanceTimersByTimeAsync(DES_TRACE_TIMEOUT_MS);
      await assertion;
      expect(networkSignal?.aborted).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    },
  );
  it("cancels a pending read immediately and removes its deadline", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    const controller = new AbortController();
    const result = loadDesTrace(request, controller.signal);
    const assertion = expect(result).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await assertion;
    expect(vi.getTimerCount()).toBe(0);
  });
});
