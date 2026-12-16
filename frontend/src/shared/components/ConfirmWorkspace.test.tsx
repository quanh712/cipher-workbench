import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmWorkspace } from "./ConfirmWorkspace";

describe("exercise replacement", () => {
  it("runs on an empty exercise and allows cancelling replacement of an existing exercise", () => {
    const replace = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <ConfirmWorkspace>
        <textarea aria-label="Bài" defaultValue="" />
        <button onClick={replace}>Tạo ví dụ</button>
      </ConfirmWorkspace>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Bài"), { target: { value: "keep me" } });
    fireEvent.click(screen.getByRole("button"));
    expect(confirm).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Bài")).toHaveValue("keep me");
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button"));
    expect(replace).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });
});
