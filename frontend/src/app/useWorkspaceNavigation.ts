import { useState, useSyncExternalStore } from "react";
import { getCipherAlgorithms } from "../shared/config/cipherAlgorithms";
import type { CipherMode, CipherAlgorithm } from "../shared/types/cipher";

export type RsaTab = "encrypt" | "signature" | "pem";
interface WorkspaceLocation {
  algorithm: CipherAlgorithm | null;
  showHistory: boolean;
  rsaTab: RsaTab;
  mode: CipherMode;
  rsaTextMode: CipherMode;
}

function readLocation(search: string): WorkspaceLocation {
  const params = new URLSearchParams(search);
  const algorithm = getCipherAlgorithms().find((item) => item.value === params.get("algorithm"));
  const tab = params.get("rsaTab");
  return {
    algorithm: algorithm?.value ?? null,
    mode: params.get("mode") === "decrypt" ? "decrypt" : "encrypt",
    rsaTextMode: params.get("rsaTextMode") === "decrypt" ? "decrypt" : "encrypt",
    showHistory: params.get("view") === "history",
    rsaTab: tab === "signature" || tab === "pem" ? tab : "encrypt",
  };
}

function subscribe(restore: () => void) {
  const update = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("algorithm") && !readLocation(url.search).algorithm) {
      url.searchParams.delete("algorithm");
      url.searchParams.delete("rsaTab");
      url.searchParams.delete("mode");
      url.searchParams.delete("rsaTextMode");
      window.history.replaceState(window.history.state, "", url);
    }
    restore();
  };
  window.addEventListener("popstate", update);
  window.addEventListener("workspace-navigation", update);
  update();
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("workspace-navigation", update);
  };
}

const getSearch = () => window.location.search;
const getServerSearch = () => "";

export function useWorkspaceNavigation() {
  const [invalidAlgorithm, setInvalidAlgorithm] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("algorithm") &&
      !readLocation(window.location.search).algorithm,
  );
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const location = readLocation(search);

  function navigate(patch: Partial<WorkspaceLocation>) {
    if (patch.algorithm !== undefined) setInvalidAlgorithm(false);
    const next = { ...location, ...patch };
    const url = new URL(window.location.href);
    // Only navigation choices belong in the URL. Never serialize workspace drafts.
    if (next.algorithm) url.searchParams.set("algorithm", next.algorithm);
    else url.searchParams.delete("algorithm");
    if (next.showHistory) url.searchParams.set("view", "history");
    else url.searchParams.delete("view");
    if (next.algorithm === "rsa" && next.rsaTab !== "encrypt")
      url.searchParams.set("rsaTab", next.rsaTab);
    else url.searchParams.delete("rsaTab");
    if (next.algorithm && next.algorithm !== "diffie-hellman" && next.mode === "decrypt")
      url.searchParams.set("mode", "decrypt");
    else url.searchParams.delete("mode");
    if (next.algorithm === "rsa" && next.rsaTextMode === "decrypt")
      url.searchParams.set("rsaTextMode", "decrypt");
    else url.searchParams.delete("rsaTextMode");
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    window.dispatchEvent(new Event("workspace-navigation"));
  }

  return { ...location, invalidAlgorithm, navigate };
}
