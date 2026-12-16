import { useEffect, useState } from "react";
import { pendingApiRequests, cancelPendingApiRequests } from "../services/browserHistoryFetch";

export function ServerWaitStatus({ active = true }: { active?: boolean }) {
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      if (!active || !pendingApiRequests()) {
        clearTimeout(timer);
        timer = undefined;
        setWaiting(false);
      } else if (!timer) timer = setTimeout(() => setWaiting(true), 5000);
    };
    window.addEventListener("api-pending-change", update);
    update();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("api-pending-change", update);
    };
  }, [active]);
  return waiting ? (
    <p className="server-wait" role="status">
      Yêu cầu đang mất nhiều thời gian. Dừng chờ sẽ giữ bài đang làm; máy chủ có thể vẫn tiếp tục xử
      lý.
      <button className="button button--secondary" type="button" onClick={cancelPendingApiRequests}>
        Dừng chờ
      </button>
    </p>
  ) : null;
}
