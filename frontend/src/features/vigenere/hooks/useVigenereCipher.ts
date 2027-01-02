import { useMemo, useRef, useState } from "react";
import { CipherApiError } from "../../../shared/services/cipherApi";
import type { CipherMode, InputType, NoticeState } from "../../../shared/types/cipher";
import { saveBlob } from "../../../shared/utils/download";
import { useModeDraft } from "../../../shared/hooks/useModeDraft";
import { useTextFile } from "../../../shared/hooks/useTextFile";
import { vigenereApi } from "../services/vigenereApi";
import type { ProcessingStatus, VigenereResultSnapshot } from "../types/cipher";
import { validateVigenereInput, validateVigenereKey } from "../utils/validation";

function userFacingError(error: unknown) {
  return error instanceof CipherApiError
    ? error.message
    : "Không thể kết nối tới máy chủ. Vui lòng thử lại.";
}

export function useVigenereCipher() {
  const [mode, setModeState] = useState<CipherMode>("encrypt");
  const [inputType, setInputTypeState] = useState<InputType>("text");
  const [text, setTextState] = useState("");
  const { file, fileText, reading, error, selectFile } = useTextFile();
  const isReadingFile = inputType === "file" && reading;
  const [key, setKeyState] = useState("");
  const [result, setResult] = useState<VigenereResultSnapshot | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>("idle");
  const { hasOtherDraft, switchDraft, resetModeDraft } = useModeDraft({
    text,
    inputType,
    file,
    key,
  });
  const requestInFlight = useRef(false);

  const validationError = useMemo(
    () => validateVigenereInput(inputType, text, file),
    [file, inputType, text],
  );
  const inputError = validationError ?? (inputType === "file" ? error : null);
  const keyError = useMemo(() => validateVigenereKey(key), [key]);
  const canSubmit = !isReadingFile && !isLoading && !inputError && !keyError;

  function clearDerivedState() {
    setResult(null);
    setProcessingStatus("idle");
    setNotice(null);
  }

  function setMode(nextMode: CipherMode, output?: string) {
    if (isLoading || nextMode === mode) return;
    const draft = switchDraft(output);
    if (draft) {
      setTextState(draft.text);
      setInputTypeState(draft.inputType);
      setKeyState(draft.key);
      void selectFile(draft.file);
    }
    setModeState(nextMode);
    clearDerivedState();
  }

  function setInputType(nextType: InputType) {
    if (isLoading || nextType === inputType) return;
    setInputTypeState(nextType);
    clearDerivedState();
  }

  function setText(nextText: string) {
    if (isLoading) return;
    setTextState(nextText);
    clearDerivedState();
  }

  function setKey(nextKey: string) {
    if (isLoading) return;
    setKeyState(nextKey);
    clearDerivedState();
  }

  async function setFile(nextFile: File | null) {
    if (isLoading) return;
    clearDerivedState();
    await selectFile(nextFile);
  }

  async function processCipher() {
    if (!canSubmit || requestInFlight.current) return;

    const snapshotMode = mode;
    const snapshotInputType = inputType;
    const snapshotText = text;
    const snapshotFile = file;
    const snapshotFileText = fileText;
    const snapshotKey = key;

    requestInFlight.current = true;
    setResult(null);
    setIsLoading(true);
    setProcessingStatus("loading");
    setNotice(null);

    try {
      const snapshotSource = snapshotInputType === "file" ? snapshotFileText : snapshotText;
      const response =
        snapshotInputType === "text"
          ? await vigenereApi.processText(snapshotMode, snapshotText, snapshotKey)
          : await vigenereApi.previewFile(snapshotMode, snapshotFile!, snapshotKey);

      setResult({
        text: response.result,
        source: snapshotSource,
        mode: snapshotMode,
        inputType: snapshotInputType,
        file: snapshotFile ?? undefined,
        keyValue: snapshotKey,
        normalizedKey: snapshotKey.toUpperCase(),
      });
      setProcessingStatus("success");
      setNotice({
        kind: "success",
        message: snapshotMode === "encrypt" ? "Mã hóa thành công." : "Giải mã thành công.",
      });
    } catch (error) {
      setResult(null);
      setProcessingStatus("error");
      setNotice({ kind: "error", message: userFacingError(error) });
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
    }
  }

  async function downloadResult() {
    const snapshot = result;
    if (!snapshot || isLoading || requestInFlight.current) return;

    requestInFlight.current = true;
    setIsLoading(true);
    setNotice(null);
    try {
      if (snapshot.inputType === "text") {
        const suffix = snapshot.mode === "encrypt" ? "encrypted" : "decrypted";
        saveBlob(
          new Blob([snapshot.text], { type: "text/plain;charset=utf-8" }),
          `ket-qua.${suffix}.txt`,
        );
      } else {
        const download = await vigenereApi.downloadFile(
          snapshot.mode,
          snapshot.file!,
          snapshot.keyValue,
        );
        saveBlob(download.blob, download.filename);
      }
      setNotice({ kind: "success", message: "Đã tải kết quả." });
    } catch (error) {
      setNotice({ kind: "error", message: userFacingError(error) });
    } finally {
      requestInFlight.current = false;
      setIsLoading(false);
    }
  }

  function resetInput() {
    if (isLoading) return;
    if (inputType === "text") setTextState("");
    else {
      void selectFile(null);
    }
    clearDerivedState();
  }

  function loadExample() {
    if (isLoading) return;
    void selectFile(null);
    setInputTypeState("text");
    setTextState("Attack at dawn!");
    setKeyState("LEMON");
    clearDerivedState();
  }

  function clearResult() {
    if (!isLoading) clearDerivedState();
  }

  function resetAll() {
    if (isLoading) return;
    resetModeDraft();
    void selectFile(null);
    setModeState("encrypt");
    setInputTypeState("text");
    setTextState("");
    setKeyState("");
    clearDerivedState();
  }

  return {
    mode,
    setMode,
    inputType,
    setInputType,
    text,
    setText,
    file,
    fileText,
    setFile,
    key,
    setKey,
    result,
    notice,
    setNotice,
    isLoading,
    processingStatus,
    inputError,
    isReadingFile,
    hasOtherDraft,
    keyError,
    canSubmit,
    processCipher,
    downloadResult,
    resetInput,
    loadExample,
    clearResult,
    resetAll,
    clearDerivedState,
  };
}

export type VigenereCipherController = ReturnType<typeof useVigenereCipher>;
