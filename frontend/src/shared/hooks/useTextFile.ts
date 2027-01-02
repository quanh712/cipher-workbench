import { useRef, useState } from "react";
import { FILE_READ_ERROR, readTextFile, validateTextFile } from "../utils/textFileValidation";

interface Preview {
  file: File | null;
  fileText: string;
  reading: boolean;
  error: string | null;
}

const empty: Preview = { file: null, fileText: "", reading: false, error: null };

export function useTextFile(maximum?: number) {
  const [preview, setPreview] = useState(empty);
  const revision = useRef(0);

  async function selectFile(file: File | null) {
    const version = ++revision.current;
    if (!file || validateTextFile(file, maximum)) {
      setPreview({ ...empty, file });
      return;
    }
    setPreview({ ...empty, file, reading: true });
    try {
      const fileText = await readTextFile(file);
      if (version === revision.current) setPreview({ ...empty, file, fileText });
    } catch {
      if (version === revision.current) setPreview({ ...empty, file, error: FILE_READ_ERROR });
    }
  }

  return { ...preview, selectFile };
}
