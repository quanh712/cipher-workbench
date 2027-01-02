import { useState } from "react";
import type { InputType } from "../types/cipher";

interface Draft {
  text: string;
  inputType: InputType;
  file: File | null;
  key: string;
}

// Keep the normal shared input until "Dùng để…" creates a second exercise.
// With only two modes, the inactive draft is always the one to restore.
export function useModeDraft(current: Draft) {
  const [other, setOther] = useState<Draft | null>(null);
  return {
    hasOtherDraft: Boolean(other?.text || other?.file || other?.key),
    resetModeDraft: () => setOther(null),
    switchDraft(output?: string): Draft | null {
      if (output === undefined && !other) return null;
      setOther(current);
      return output === undefined
        ? other
        : { text: output, inputType: "text", file: null, key: current.key };
    },
  };
}
