import { fireEvent, render, screen } from "@testing-library/react";
import { Suspense, useState } from "react";
import { expect, it, vi } from "vitest";
import { retryableWorkspace } from "./retryableWorkspace";

it("retries a failed panel repeatedly without remounting drafts in its siblings", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error("offline"))
    .mockRejectedValueOnce(new Error("still offline"))
    .mockResolvedValue({ Panel: ({ title }: { title: string }) => <h2>{title}</h2> });
  // Keep the import's static type while simulating transient loader failures.
  const Panel = retryableWorkspace(
    load as () => Promise<{ Panel: (props: { title: string }) => React.ReactNode }>,
    "Panel",
  );
  function OtherDraft() {
    const [draft, setDraft] = useState("");
    return (
      <input
        aria-label="Other draft"
        value={draft}
        onChange={(event) => setDraft(event.currentTarget.value)}
      />
    );
  }
  render(
    <>
      <OtherDraft />
      <Suspense fallback={<p>Loading</p>}>
        <Panel title="Recovered panel" />
      </Suspense>
    </>,
  );
  fireEvent.change(screen.getByLabelText("Other draft"), { target: { value: "keep me" } });
  fireEvent.click(await screen.findByRole("button", { name: "Thử mở lại" }));
  expect(await screen.findByRole("heading", { name: "Không thể mở giao diện này" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Thử mở lại" }));
  expect(await screen.findByRole("heading", { name: "Recovered panel" })).toBeVisible();
  expect(screen.getByLabelText("Other draft")).toHaveValue("keep me");
  expect(load).toHaveBeenCalledTimes(3);
  vi.restoreAllMocks();
});
