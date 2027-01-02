import { useLinkedMode } from "./useLinkedMode";
import { retryableWorkspace } from "../shared/components/retryableWorkspace";
import type { HistoryFilters } from "../features/history/components/HistoryWorkspace";
import { useWorkspaceNavigation } from "./useWorkspaceNavigation";
import { WorkspaceErrorBoundary } from "../shared/components/WorkspaceErrorBoundary";
import { useBeforeUnload } from "../shared/hooks/useBeforeUnload";
import { PrivacyPolicy, PrivacyPolicyLink } from "../shared/components/PrivacyPolicy";
import { getHistoryStorageWarning } from "../features/history/services/browserHistory";
import { useDiffieHellman } from "../features/diffieHellman/hooks/useDiffieHellman";
import type { DiffieHellmanGateway } from "../features/diffieHellman/services/diffieHellmanGateway";
import { deferredDesApi, deferredRsaApi } from "./deferredGateways";
import { useDesCipher } from "../features/des/hooks/useDesCipher";
import { useRsaCipher } from "../features/rsa/hooks/useRsaCipher";
import { createDesDemoGateway } from "../features/des/demo/createDesDemoGateway";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAffineCipher } from "../features/affine/hooks/useAffineCipher";
import { affineApi } from "../features/affine/services/affineApi";
import { CaesarWorkspace } from "../features/caesar/components/CaesarWorkspace";
import { useCaesarCipher } from "../features/caesar/hooks/useCaesarCipher";
import { useColumnarCipher } from "../features/columnar/hooks/useColumnarCipher";
import { columnarApi } from "../features/columnar/services/columnarApi";
import { useHillCipher } from "../features/hill/hooks/useHillCipher";
import { hillApi } from "../features/hill/services/hillApi";
import { usePlayfairCipher } from "../features/playfair/hooks/usePlayfairCipher";
import { useVigenereCipher } from "../features/vigenere/hooks/useVigenereCipher";
import type { VerificationDraft } from "../features/history/services/signatureHistoryApi";
import { CipherAlgorithmSelector } from "../shared/components/CipherAlgorithmSelector";
import { AppHeader } from "../shared/components/AppHeader";
import { InterfaceIcon } from "../shared/components/InterfaceIcon";
import { WorkbenchBackground } from "../shared/components/WorkbenchBackground";
import { getCipherAlgorithms } from "../shared/config/cipherAlgorithms";
import type { CipherAlgorithm } from "../shared/types/cipher";

const DiffieHellmanWorkspace = retryableWorkspace(
  () => import("../features/diffieHellman/components/DiffieHellmanWorkspace"),
  "DiffieHellmanWorkspace",
);
const DesWorkspace = retryableWorkspace(
  () => import("../features/des/components/DesWorkspace"),
  "DesWorkspace",
);
const AffineWorkspace = retryableWorkspace(
  () => import("../features/affine/components/AffineWorkspace"),
  "AffineWorkspace",
);
const ColumnarWorkspace = retryableWorkspace(
  () => import("../features/columnar/components/ColumnarWorkspace"),
  "ColumnarWorkspace",
);
const HillWorkspace = retryableWorkspace(
  () => import("../features/hill/components/HillWorkspace"),
  "HillWorkspace",
);
const PlayfairWorkspace = retryableWorkspace(
  () => import("../features/playfair/components/PlayfairWorkspace"),
  "PlayfairWorkspace",
);
const VigenereWorkspace = retryableWorkspace(
  () => import("../features/vigenere/components/VigenereWorkspace"),
  "VigenereWorkspace",
);
const RsaWorkspace = retryableWorkspace(
  () => import("../features/rsa/components/RsaWorkspace"),
  "RsaWorkspace",
);
const HistoryWorkspace = retryableWorkspace(
  () => import("../features/history/components/HistoryWorkspace"),
  "HistoryWorkspace",
);

const desGateway =
  import.meta.env.VITE_ENABLE_DES === "true"
    ? deferredDesApi
    : import.meta.env.VITE_ENABLE_DES_DEMO === "true"
      ? createDesDemoGateway()
      : null;

export function App({
  diffieHellmanGateway = null,
}: { diffieHellmanGateway?: DiffieHellmanGateway | null } = {}) {
  // Prerendered controls must not accept choices before hydration attaches handlers.
  useLayoutEffect(() => {
    document.getElementById("root")?.removeAttribute("inert");
    document.getElementById("app-loading")?.remove();
  }, []);
  const [storageWarning, setStorageWarning] = useState(getHistoryStorageWarning);
  useEffect(() => {
    const update = () => setStorageWarning(getHistoryStorageWarning());
    window.addEventListener("browser-history-change", update);
    return () => window.removeEventListener("browser-history-change", update);
  }, []);
  const { algorithm, showHistory, rsaTab, mode, rsaTextMode, invalidAlgorithm, navigate } =
    useWorkspaceNavigation();
  const modeNavigation = (next: typeof mode) => navigate({ mode: next });
  const cipher = useLinkedMode(
    useCaesarCipher(),
    algorithm === "caesar",
    mode,
    modeNavigation,
    false,
  );
  const vigenere = useLinkedMode(
    useVigenereCipher(),
    algorithm === "vigenere",
    mode,
    modeNavigation,
    false,
  );
  const playfair = useLinkedMode(
    usePlayfairCipher(),
    algorithm === "playfair",
    mode,
    modeNavigation,
  );
  const affine = useLinkedMode(
    useAffineCipher(affineApi),
    algorithm === "affine",
    mode,
    modeNavigation,
  );
  const columnar = useLinkedMode(
    useColumnarCipher(columnarApi),
    algorithm === "columnar",
    mode,
    modeNavigation,
  );
  const [historyFilters, setHistoryFilters] = useState<HistoryFilters>({
    cipher: "",
    operation: "",
  });
  const [verification, setVerification] = useState<VerificationDraft | undefined>();
  const hill = useLinkedMode(
    useHillCipher(hillApi, algorithm === "hill" && !showHistory),
    algorithm === "hill",
    mode,
    modeNavigation,
  );
  const des = useLinkedMode(
    useDesCipher(desGateway, algorithm === "des" && !showHistory),
    algorithm === "des",
    mode,
    modeNavigation,
  );
  const rsaController = useRsaCipher(deferredRsaApi, algorithm === "rsa" && !showHistory);
  useEffect(() => {
    if (algorithm === "rsa") {
      if (rsaController.modes.number !== mode) rsaController.setMode("number", mode);
      if (rsaController.modes.text !== rsaTextMode) rsaController.setMode("text", rsaTextMode);
    }
    // URL changes restore navigation; the controller methods are render-local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algorithm, mode, rsaTextMode]);
  const rsa = {
    ...rsaController,
    setMode(task: "number" | "text", next: typeof mode) {
      rsaController.setMode(task, next);
      navigate(task === "number" ? { mode: next } : { rsaTextMode: next });
    },
    resetAll() {
      rsaController.resetAll();
      navigate({ mode: "encrypt", rsaTextMode: "encrypt" });
    },
    loadExample() {
      rsaController.loadExample();
      navigate({ mode: "encrypt", rsaTextMode: "encrypt" });
    },
  };
  const diffieHellman = useDiffieHellman(
    import.meta.env.VITE_ENABLE_DIFFIE_HELLMAN === "true" ? diffieHellmanGateway : null,
    algorithm === "diffie-hellman" && !showHistory,
  );
  useBeforeUnload(
    cipher.hasOtherDraft ||
      vigenere.hasOtherDraft ||
      playfair.hasOtherDraft ||
      [cipher, vigenere, playfair, columnar, des].some((draft) =>
        Boolean(draft.text || draft.file || draft.key || draft.result),
      ) ||
      Boolean(affine.text || affine.file || affine.a || affine.b || affine.result) ||
      Boolean(
        hill.text || hill.file || hill.keyword || hill.matrix.flat().some(Boolean) || hill.result,
      ) ||
      Boolean(
        des.iv ||
        rsa.file ||
        rsa.key ||
        rsa.originalLength ||
        Object.values(rsa.draft).some(Boolean) ||
        Object.values(rsa.manualKey).some(Boolean) ||
        Object.values(rsa.inputs).some((input) => Object.values(input).some(Boolean)) ||
        Object.values(rsa.results).some(Boolean) ||
        Object.values(diffieHellman.draft).some(Boolean) ||
        diffieHellman.result,
      ),
  );
  const [opened, setOpened] = useState<CipherAlgorithm[]>(algorithm ? [algorithm] : []);
  // A shared URL can select a lazy panel after prerender hydration.
  // Remember that visit too, so later navigation keeps its in-memory draft.
  if (algorithm && !opened.includes(algorithm)) setOpened([...opened, algorithm]);
  const [resetVersion, setResetVersion] = useState(0);
  const signatureDraft = useRef<boolean>(null);
  const returnTarget = useRef<HTMLElement | null>(null);
  const wasHistory = useRef(showHistory);
  useLayoutEffect(() => {
    if (wasHistory.current && !showHistory && !verification && algorithm) {
      const panel = document.getElementById(`algorithm-panel-${algorithm}`);
      const target = returnTarget.current;
      if (target && panel?.contains(target) && target.getClientRects().length) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", behavior: "instant" });
      } else panel?.scrollIntoView?.({ block: "start", behavior: "instant" });
    }
    wasHistory.current = showHistory;
  }, [showHistory, algorithm, verification]);
  const cipherAlgorithms = getCipherAlgorithms();
  const historyAvailable = true;
  const isLoading =
    cipher.isLoading ||
    vigenere.isLoading ||
    playfair.isLoading ||
    affine.isBusy ||
    columnar.isBusy ||
    hill.isBusy ||
    des.isBusy;

  function resetWorkspace() {
    if (
      !window.confirm(
        "Đặt lại tất cả? Văn bản, file, khóa và kết quả đang mở ở mọi thuật toán sẽ bị xóa. Lịch sử thao tác vẫn được giữ. Thao tác này không thể hoàn tác.",
      )
    )
      return;
    setOpened([]);
    setResetVersion((n) => n + 1);
    setVerification(undefined);
    cipher.resetDraft();
    vigenere.resetDraft();
    playfair.resetDraft();
    affine.resetDraft();
    columnar.resetDraft();
    hill.resetDraft();
    des.resetDraft();
    rsaController.resetAll();
    diffieHellman.resetAll();
    navigate({
      algorithm: null,
      showHistory: false,
      rsaTab: "encrypt",
      mode: "encrypt",
      rsaTextMode: "encrypt",
    });
  }

  function changeAlgorithm(nextAlgorithm: CipherAlgorithm) {
    if (isLoading || nextAlgorithm === algorithm) return;
    setVerification(undefined);
    setOpened((current) =>
      current.includes(nextAlgorithm) ? current : [...current, nextAlgorithm],
    );
    if (nextAlgorithm === "hill" && !opened.includes("hill")) {
      const drafts = { caesar: cipher, vigenere, playfair, affine, columnar, des };
      const current =
        !algorithm || algorithm === "hill" || algorithm === "rsa" || algorithm === "diffie-hellman"
          ? null
          : drafts[algorithm];
      if (current?.inputType === "text" && current.text)
        hill.seedText(
          current.text,
          cipherAlgorithms.find((item) => item.value === algorithm)?.name ?? "bài trước",
        );
    }
    const drafts = { caesar: cipher, vigenere, playfair, affine, columnar, hill, des };
    const nextMode =
      nextAlgorithm === "rsa"
        ? rsa.modes.number
        : nextAlgorithm === "diffie-hellman"
          ? "encrypt"
          : drafts[nextAlgorithm].mode;
    navigate({ algorithm: nextAlgorithm, mode: nextMode, rsaTextMode: rsa.modes.text });
  }

  const workspaces: Record<CipherAlgorithm, ReactNode> = {
    caesar: <CaesarWorkspace cipher={cipher} />,
    playfair: <PlayfairWorkspace cipher={playfair} />,
    vigenere: <VigenereWorkspace cipher={vigenere} />,
    affine: <AffineWorkspace cipher={affine} />,
    columnar: <ColumnarWorkspace cipher={columnar} />,
    hill: <HillWorkspace cipher={hill} />,
    des: <DesWorkspace cipher={des} />,
    rsa: (
      <RsaWorkspace
        signatureDraftRef={signatureDraft}
        cipher={rsa}
        verification={verification}
        activeTab={rsaTab}
        onTabChange={(tab) => navigate({ rsaTab: tab })}
      />
    ),
    "diffie-hellman": <DiffieHellmanWorkspace cipher={diffieHellman} />,
  };

  return (
    <>
      <WorkbenchBackground />
      <header className="masthead">
        <AppHeader
          disabled={isLoading}
          onReset={resetWorkspace}
          onHome={() =>
            navigate({
              algorithm: null,
              showHistory: false,
              rsaTab: "encrypt",
              mode: "encrypt",
              rsaTextMode: "encrypt",
            })
          }
        />
        {historyAvailable && (
          <div className="view-switch" role="group" aria-label="Khu vực làm việc">
            <button
              type="button"
              className={!showHistory ? "view-switch__active" : ""}
              aria-pressed={!showHistory}
              onClick={() => navigate({ showHistory: false })}
            >
              Công cụ
            </button>
            <button
              type="button"
              className={showHistory ? "view-switch__active" : ""}
              aria-pressed={showHistory}
              onClick={() => {
                setVerification(undefined);
                navigate({ showHistory: true });
              }}
            >
              Lịch sử thao tác
            </button>
          </div>
        )}
        <div className="hero">
          <WorkbenchBackground variant="hex" />
          <h1>Mã hóa &amp; giải mã</h1>
          <p>
            {showHistory ? (
              "Xem và lọc các thao tác đã lưu trên trình duyệt này."
            ) : algorithm === "diffie-hellman" ? (
              "Thử thiết lập bí mật chung giữa hai bên bằng Diffie–Hellman."
            ) : algorithm === "rsa" ? (
              "Thử sinh khóa RSA và xem cách mã hóa từng khối số."
            ) : (
              <>
                <span className="wide-copy">
                  Chọn thuật toán, nhập văn bản hoặc tải file để bắt đầu.
                </span>
                <span className="compact-copy">Nhập văn bản hoặc tải file để thực hành.</span>
              </>
            )}
          </p>
        </div>
      </header>
      <main className="page">
        <div className="workspace">
          {storageWarning && !showHistory && (
            <div className="notice notice--error storage-warning" role="alert">
              <span>{storageWarning} Hãy sao chép hoặc tải kết quả để giữ lại.</span>
              <button
                type="button"
                aria-label="Đóng cảnh báo lưu lịch sử"
                onClick={() => setStorageWarning("")}
              >
                ×
              </button>
            </div>
          )}
          {showHistory && historyAvailable && (
            <WorkspaceErrorBoundary>
              <Suspense fallback={<p role="status">Đang tải lịch sử…</p>}>
                <HistoryWorkspace
                  initialFilters={historyFilters}
                  onFiltersChange={setHistoryFilters}
                  onReuse={(draft) => {
                    const replacesDraft =
                      signatureDraft.current ||
                      Object.values(rsa.manualKey).some(Boolean) ||
                      Object.values(rsa.results).some(Boolean) ||
                      rsa.key;
                    if (
                      replacesDraft &&
                      !window.confirm(
                        "Dùng lại chữ ký sẽ thay nội dung chữ ký số nguyên, thay khóa nhập tay, xóa d và kết quả mã hóa, giải mã RSA. Nháp PEM vẫn được giữ. Tiếp tục?",
                      )
                    )
                      return;
                    rsa.setKeySource("manual");
                    rsa.setManualKey("n", draft.n);
                    rsa.setManualKey("e", draft.e);
                    rsa.setManualKey("d", "");
                    setVerification({ ...draft });
                    setOpened((current) =>
                      current.includes("rsa") ? current : [...current, "rsa"],
                    );
                    navigate({
                      algorithm: "rsa",
                      showHistory: false,
                      rsaTab: "signature",
                      mode: rsa.modes.number,
                      rsaTextMode: rsa.modes.text,
                    });
                  }}
                />
              </Suspense>
            </WorkspaceErrorBoundary>
          )}
          <div hidden={showHistory}>
            <aside className="practice-notice" aria-label="Lưu ý trước khi nhập dữ liệu">
              <InterfaceIcon name="shield" />
              <div>
                <strong>Chỉ dùng dữ liệu và khóa thử nghiệm.</strong> Văn bản, nội dung file và khóa
                được gửi tới máy chủ khi bạn thực hiện thao tác. <PrivacyPolicyLink />.
              </div>
            </aside>
            <CipherAlgorithmSelector
              value={algorithm}
              disabled={isLoading}
              invalid={invalidAlgorithm}
              onChange={changeAlgorithm}
            />
            {!algorithm && invalidAlgorithm && (
              <p role="status">Thuật toán trong liên kết không khả dụng. Hãy chọn lại bên trên.</p>
            )}
            {[...cipherAlgorithms]
              .sort((a, b) => Number(b.value === algorithm) - Number(a.value === algorithm))
              .map(({ value: panelAlgorithm }) => (
                <div
                  id={`algorithm-panel-${panelAlgorithm}`}
                  key={`${panelAlgorithm}-${resetVersion}`}
                  onFocusCapture={(event) => {
                    if (event.target instanceof HTMLElement) returnTarget.current = event.target;
                  }}
                  role="tabpanel"
                  aria-labelledby={`algorithm-tab-${panelAlgorithm}`}
                  hidden={algorithm !== panelAlgorithm}
                >
                  <WorkspaceErrorBoundary>
                    <Suspense
                      fallback={
                        <p className="workspace-loading" role="status">
                          Đang tải giao diện…
                        </p>
                      }
                    >
                      {algorithm === panelAlgorithm ||
                      (["rsa", "diffie-hellman"].includes(panelAlgorithm) &&
                        opened.includes(panelAlgorithm))
                        ? workspaces[panelAlgorithm]
                        : null}
                    </Suspense>
                  </WorkspaceErrorBoundary>
                </div>
              ))}
          </div>
        </div>
      </main>
      <PrivacyPolicy />
    </>
  );
}
