import type { ComponentProps } from "react";
import { InterfaceIcon } from "./InterfaceIcon";

export function ExampleButton(props: Pick<ComponentProps<"button">, "onClick" | "disabled">) {
  return (
    <button type="button" className="button button--secondary example-button" {...props}>
      <InterfaceIcon name="example" size={16} />
      Tạo ví dụ
    </button>
  );
}
