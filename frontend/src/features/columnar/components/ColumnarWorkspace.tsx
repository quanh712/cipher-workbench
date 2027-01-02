import { ExampleButton } from "../../../shared/components/ExampleButton";
import { ConfirmWorkspace } from "../../../shared/components/ConfirmWorkspace";
import { CipherIntro } from "../../../shared/components/CipherIntro";
import { CipherActions } from "../../../shared/components/CipherActions";
import { CipherModeSelector } from "../../../shared/components/CipherModeSelector";
import { CipherInputPanel } from "../../../shared/components/CipherInputPanel";
import { KeyAlignedColumns } from "../../../shared/components/KeyAlignedColumns";
import { Notification } from "../../../shared/components/Notification";
import type { ColumnarCipherController } from "../hooks/useColumnarCipher";
import { ColumnarKeyConfig } from "./ColumnarKeyConfig";
import { ColumnarOutputPanel } from "./ColumnarOutputPanel";

interface ColumnarWorkspaceProps {
  cipher: ColumnarCipherController;
}

export function ColumnarWorkspace({ cipher }: ColumnarWorkspaceProps) {
  async function copyInput() {
    try {
      await navigator.clipboard.writeText(
        cipher.inputType === "text" ? cipher.text : cipher.fileText,
      );
      cipher.setNotice({ kind: "success", message: "Đã sao chép đầu vào." });
    } catch {
      cipher.setNotice({ kind: "error", message: "Không thể sao chép đầu vào." });
    }
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(cipher.result?.text ?? "");
      cipher.setNotice({ kind: "success", message: "Đã sao chép kết quả." });
    } catch {
      cipher.setNotice({ kind: "error", message: "Không thể sao chép kết quả." });
    }
  }

  async function pasteInput() {
    try {
      const text = await navigator.clipboard.readText();
      if (cipher.setText(text)) {
        cipher.setNotice({ kind: "success", message: "Đã dán nội dung từ clipboard." });
      }
    } catch {
      cipher.setNotice({ kind: "error", message: "Không thể đọc nội dung clipboard." });
    }
  }

  return (
    <ConfirmWorkspace
      hasDraft={Boolean(cipher.file || cipher.text || cipher.result || cipher.key)}
      className="cipher-workspace"
    >
      <CipherIntro
        title="Hệ mã hàng"
        description="Mã hóa và giải mã bằng cách hoán vị các cột theo khóa."
      >
        <CipherModeSelector
          value={cipher.mode}
          disabled={cipher.isBusy}
          onChange={cipher.setMode}
        />
      </CipherIntro>

      <div className="helper-row">
        <span>
          Hệ mã hàng chỉ đổi vị trí các ký tự Unicode, giữ nguyên cả dấu, khoảng trắng và xuống
          dòng. Không thêm hoặc xóa ký tự đệm.
        </span>
        <ExampleButton onClick={cipher.loadExample} disabled={cipher.isBusy} />
      </div>

      <KeyAlignedColumns>
        <div className="workspace__input-column">
          <CipherInputPanel
            inputType={cipher.inputType}
            mode={cipher.mode}
            text={cipher.text}
            file={cipher.file}
            fileText={cipher.fileText}
            error={cipher.inputError}
            disabled={cipher.isBusy}
            isReadingFile={cipher.isReadingFile}
            onInputTypeChange={cipher.setInputType}
            onTextChange={cipher.setText}
            onFileChange={cipher.setFile}
            onClear={cipher.resetInput}
            onPaste={pasteInput}
            onCopy={copyInput}
          />

          <ColumnarKeyConfig
            keyValue={cipher.key}
            validation={cipher.keyValidation}
            disabled={cipher.isBusy}
            onKeyChange={cipher.setKey}
          />

          <CipherActions disabled={cipher.isBusy} onReset={cipher.resetAll}>
            <button
              className="button button--primary"
              type="button"
              disabled={!cipher.canSubmit}
              onClick={cipher.processCipher}
            >
              {cipher.isReadingFile
                ? "Đang đọc file…"
                : cipher.isLoading
                  ? "Đang xử lý…"
                  : cipher.mode === "encrypt"
                    ? "Mã hóa"
                    : "Giải mã"}
            </button>
          </CipherActions>
        </div>
        <ColumnarOutputPanel
          key={cipher.result ? "result" : "empty"}
          result={cipher.result}
          mode={cipher.mode}
          processingStatus={cipher.processingStatus}
          disabled={cipher.isBusy}
          onCopy={copyResult}
          onClear={() => {
            const output = cipher.result?.text ?? "";
            const mode = cipher.mode === "encrypt" ? "decrypt" : "encrypt";
            cipher.setInputType("text");
            cipher.setText(output);
            cipher.setMode(mode);
            cipher.clearResult();
          }}
          onDownload={cipher.downloadResult}
        />
      </KeyAlignedColumns>

      {cipher.notice && (
        <Notification notice={cipher.notice} onClose={() => cipher.setNotice(null)} />
      )}
    </ConfirmWorkspace>
  );
}
