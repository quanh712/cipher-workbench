import { useLayoutEffect, useRef, type ComponentPropsWithRef } from "react";

/** Confirm replacing an exercise without storing any of its contents outside the page. */
export function ConfirmWorkspace({
  hasDraft,
  children,
  className,
  ref,
  ...props
}: ComponentPropsWithRef<"div"> & { hasDraft?: boolean }) {
  const root = useRef<HTMLDivElement | null>(null);
  const defaults = useRef(new WeakMap<Element, string>());
  useLayoutEffect(() => {
    if (hasDraft !== undefined) return;
    root.current?.querySelectorAll("input, select").forEach((element) => {
      if (!defaults.current.has(element))
        defaults.current.set(element, (element as HTMLInputElement).value);
    });
  });
  return (
    <div
      {...props}
      ref={(element) => {
        root.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      className={className}
      onClickCapture={(event) => {
        const button = (event.target as HTMLElement).closest("button");
        if (!button) return;
        const label = button.textContent?.trim() ?? "";
        if (!/^(Đặt lại|Tạo ví dụ)/.test(label)) return;
        const scope = button.closest("[data-confirm-scope]") ?? event.currentTarget;
        const hasContent =
          hasDraft ??
          (Array.from(scope.querySelectorAll("textarea, input, select")).some((element) => {
            const input = element as HTMLInputElement;
            if (input.type === "radio" || input.type === "checkbox") return false;
            if (input.tagName === "TEXTAREA" || input.type === "file") return Boolean(input.value);
            return input.value !== (defaults.current.get(element) ?? "");
          }) ||
            Array.from(scope.querySelectorAll(".output:not(.output--empty)")).some((element) =>
              Boolean(element.textContent?.trim()),
            ));
        if (
          (button.dataset.confirmReset || hasContent) &&
          !window.confirm(
            label.startsWith("Đặt lại")
              ? (button.dataset.confirmReset ??
                  "Đặt lại sẽ xóa nội dung, cấu hình và kết quả trong phần đang đặt lại. Tiếp tục?")
              : "Tạo ví dụ sẽ thay nội dung, cấu hình và kết quả trong phần đang đặt lại. Tiếp tục?",
          )
        ) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {children}
    </div>
  );
}
