import { lazy, useState, type FunctionComponent } from "react";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";

/** A fresh lazy instance avoids retaining React's rejected loader promise. */
export function retryableWorkspace<M, K extends keyof M>(load: () => Promise<M>, exportName: K) {
  type Props = M[K] extends (props: infer P) => unknown ? NonNullable<P> & object : never;
  type PanelComponent = FunctionComponent<Props>;
  let failedAsset: URL | undefined;
  let attempt = 0;
  let resolved: { default: PanelComponent } | undefined;
  async function importWorkspace(): Promise<{ default: PanelComponent }> {
    if (resolved) return resolved;
    try {
      if (failedAsset) {
        const url = new URL(failedAsset);
        url.searchParams.set("workspaceRetry", String(++attempt));
        // Network failures can also be cached by the browser module loader.
        // Retry only the same-origin, fingerprinted JS asset named by its error.
        const module = await import(/* @vite-ignore */ url.href);
        if (typeof module[exportName] !== "function")
          throw new Error("Không thể tải lại giao diện. Hãy tải lại trang sau khi giữ bản nháp.");
        resolved = { default: module[exportName] as PanelComponent };
        return resolved;
      }
      const module = await load();
      resolved = { default: module[exportName] as PanelComponent };
      return resolved;
    } catch (error) {
      if (typeof window !== "undefined" && error instanceof Error) {
        const match = error.message.match(/https?:\/\/[^\s)'"<>]+/);
        if (match) {
          const url = new URL(match[0]);
          if (url.origin === window.location.origin && /^\/assets\/[\w-]+\.js$/.test(url.pathname))
            failedAsset = url;
        }
      }
      throw error;
    }
  }
  let SharedPanel = lazy(importWorkspace);
  function RetryableWorkspace(props: Props) {
    const [Panel, setPanel] = useState(() => SharedPanel);
    return (
      <WorkspaceErrorBoundary
        onRetry={() => {
          SharedPanel = lazy(importWorkspace);
          setPanel(() => SharedPanel);
        }}
      >
        <Panel {...props} />
      </WorkspaceErrorBoundary>
    );
  }
  return RetryableWorkspace;
}
