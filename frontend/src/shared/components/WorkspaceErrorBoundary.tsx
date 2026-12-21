import { Component, type ReactNode } from "react";

/** Keep navigation and other drafts available if a workspace chunk cannot load. */
export class WorkspaceErrorBoundary extends Component<
  { children: ReactNode; onRetry?: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="panel workspace-error" role="alert">
        <h2>Không thể mở giao diện này</h2>
        <p>Kiểm tra kết nối mạng. Bạn có thể thử mở lại giao diện hoặc chọn công cụ khác.</p>
        <p>
          Tải lại trang sẽ xóa dữ liệu đang nhập. Hãy sao chép hoặc tải xuống phần cần giữ trước khi
          tải lại.
        </p>
        {this.props.onRetry && (
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              this.props.onRetry?.();
              this.setState({ failed: false });
            }}
          >
            Thử mở lại
          </button>
        )}
        <button
          className="button button--secondary"
          type="button"
          onClick={() => window.location.reload()}
        >
          Tải lại trang
        </button>
      </section>
    );
  }
}
