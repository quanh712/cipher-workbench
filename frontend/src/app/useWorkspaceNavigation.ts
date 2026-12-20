import { useSyncExternalStore } from "react";
import { getCipherAlgorithms } from "../shared/config/cipherAlgorithms";
import type { CipherAlgorithm } from "../shared/types/cipher";

export type RsaTab = "encrypt" | "signature" | "pem";
interface WorkspaceLocation {
  algorithm: CipherAlgorithm;
  showHistory: boolean;
  rsaTab: RsaTab;
}

function readLocation(search: string): WorkspaceLocation {
  const params = new URLSearchParams(search);
  const algorithm = getCipherAlgorithms().find((item) => item.value === params.get("algorithm"));
  const tab = params.get("rsaTab");
  return {
    algorithm: algorithm?.value ?? "caesar",
    showHistory: params.get("view") === "history",
    rsaTab: tab === "signature" || tab === "pem" ? tab : "encrypt",
  };
}

function subscribe(restore: () => void) {
  window.addEventListener("popstate", restore);
  window.addEventListener("workspace-navigation", restore);
  return () => {
    window.removeEventListener("popstate", restore);
    window.removeEventListener("workspace-navigation", restore);
  };
}

const getSearch = () => window.location.search;
const getServerSearch = () => "";

export function useWorkspaceNavigation() {
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const location = readLocation(search);

  function navigate(patch: Partial<WorkspaceLocation>) {
    const next = { ...location, ...patch };
    const url = new URL(window.location.href);
    // Only navigation choices belong in the URL. Never serialize workspace drafts.
    url.searchParams.set("algorithm", next.algorithm);
    if (next.showHistory) url.searchParams.set("view", "history");
    else url.searchParams.delete("view");
    if (next.rsaTab !== "encrypt") url.searchParams.set("rsaTab", next.rsaTab);
    else url.searchParams.delete("rsaTab");
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    window.dispatchEvent(new Event("workspace-navigation"));
  }

  return { ...location, navigate };
}
