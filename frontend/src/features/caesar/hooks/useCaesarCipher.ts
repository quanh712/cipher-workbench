import { useMemo, useRef, useState } from "react";
import { caesarApi } from "../services/caesarApi";
import type {
  CipherMode,
  CipherResultSnapshot,
  InputType,
  NoticeState,
  ProcessingStatus,
} from "../types/cipher";
import { normalizeKey } from "../utils/caesar";
import { parseKey, validateInput } from "../utils/validation";
import { saveBlob } from "../../../shared/utils/download";
import { useModeDraft } from "../../../shared/hooks/useModeDraft";
import { useTextFile } from "../../../shared/hooks/useTextFile";

function userFacingError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Không thể kết nối tới máy chủ. Vui lòng thử lại.";
}

export function useCaesarCipher() {
  const [mode, setModeState] = useState<CipherMode>("encrypt");
  const [inputType, setInputTypeState] = useState<InputType>("text");
  const [text, setTextState] = useState("");
  const { file, fileText, reading, error, selectFile } = useTextFile();
  const isReadingFile = inputType === "file" && reading;
  const [key, setKeyState] = useState("");
  const [result, setResult] = useState<CipherResultSnapshot | null>(null);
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

  const parsedKey = useMemo(() => parseKey(key, inputType), [inputType, key]);
  const validationError = useMemo(
    () => validateInput(inputType, text, file),
    [file, inputType, text],
  );
  const inputError = validationError ?? (inputType === "file" ? error : null);
  const keyError = key.trim() !== "" && parsedKey === null ? "Khóa phải là số nguyên." : null;
  const canSubmit = !isReadingFile && !isLoading && !inputError && parsedKey !== null;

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

  async function processCipher() {
    if (!canSubmit || parsedKey === null || requestInFlight.current) return;

    const requestMode = mode;
    const requestInputType = inputType;
    const requestFile = file;
    const requestSource = requestInputType === "text" ? text : fileText;
    const requestKeyValue = key;
    const requestKeyToken = parsedKey.toString();
    const requestNormalizedKey = normalizeKey(parsedKey);

    requestInFlight.current = true;
    setResult(null);
    setIsLoading(true);
    setProcessingStatus("loading");
    setNotice(null);

    try {
      const response =
        requestInputType === "text"
          ? await caesarApi.processText(requestMode, {
              text: requestSource,
              keyToken: requestKeyToken,
            })
          : await caesarApi.previewFile({
              file: requestFile!,
              rawKey: requestKeyValue,
              action: requestMode,
            });

      setResult({
        text: response.result,
        source: requestSource,
        mode: requestMode,
        inputType: requestInputType,
        fileName: requestFile?.name,
        file: requestFile ?? undefined,
        keyValue: requestKeyValue,
        normalizedKey: requestNormalizedKey,
      });
      setProcessingStatus("success");
      setNotice({
        kind: "success",
        message: requestMode === "encrypt" ? "Mã hóa thành công." : "Giải mã thành công.",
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
        const download = await caesarApi.downloadFile({
          file: snapshot.file!,
          rawKey: snapshot.keyValue,
          action: snapshot.mode,
        });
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
    if (inputType === "text") {
      setTextState("");
    } else {
      void selectFile(null);
    }
    clearDerivedState();
  }

  async function updateFile(nextFile: File | null) {
    if (isLoading) return;
    clearDerivedState();
    await selectFile(nextFile);
  }

  function loadExample() {
    if (isLoading) return;
    void selectFile(null);
    setInputTypeState("text");
    setTextState("Hello World");
    setKeyState("3");
    clearDerivedState();
  }

  function clearResult() {
    if (isLoading) return;
    clearDerivedState();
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
    setFile: updateFile,
    key,
    setKey,
    normalizedKey: parsedKey === null ? null : normalizeKey(parsedKey),
    result,
    clearResult,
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
    resetAll,
    loadExample,
  };
}

export type CaesarCipherController = ReturnType<typeof useCaesarCipher>;
