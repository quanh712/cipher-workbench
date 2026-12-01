import { useLayoutEffect } from "react";

// Drafts stay in memory, including after copying/downloading a result. Never
// persist plaintext or private keys just to protect against accidental reloads.
export function useBeforeUnload(hasDraft: boolean) {
  useLayoutEffect(() => {
    if (!hasDraft) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDraft]);
}
