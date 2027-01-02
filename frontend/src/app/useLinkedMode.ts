import { useEffect } from "react";
import type { CipherMode } from "../shared/types/cipher";

/** Restore only the navigation choice; drafts remain in their existing controllers. */
export function useLinkedMode<
  T extends {
    mode: CipherMode;
    isLoading?: boolean;
    isBusy?: boolean;
    setMode: (mode: CipherMode, output?: string) => void;
    resetAll: () => void;
    loadExample: () => void;
  },
>(
  controller: T,
  active: boolean,
  mode: CipherMode,
  navigate: (mode: CipherMode) => void,
  exampleResetsMode = true,
): T & { resetDraft: () => void } {
  useEffect(() => {
    if (active && controller.mode !== mode) controller.setMode(mode);
    // Controller functions are recreated on each render. Apply URL changes only;
    // local actions below update both the controller and navigation together.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, mode, controller.mode, controller.isLoading, controller.isBusy]);

  return {
    ...controller,
    resetDraft: controller.resetAll,
    setMode(next: CipherMode, output?: string) {
      controller.setMode(next, output);
      navigate(next);
    },
    resetAll() {
      controller.resetAll();
      navigate("encrypt");
    },
    loadExample() {
      controller.loadExample();
      if (exampleResetsMode) navigate("encrypt");
    },
  };
}
