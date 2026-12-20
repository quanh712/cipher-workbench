import { useWorkspaceNavigation } from "./useWorkspaceNavigation";
import { WorkspaceErrorBoundary } from "../shared/components/WorkspaceErrorBoundary";
import { useBeforeUnload } from "../shared/hooks/useBeforeUnload";
import { PrivacyPolicy } from "../shared/components/PrivacyPolicy";
import { getHistoryStorageWarning } from "../features/history/services/browserHistory";
import { useDiffieHellman } from "../features/diffieHellman/hooks/useDiffieHellman";
import type { DiffieHellmanGateway } from "../features/diffieHellman/services/diffieHellmanGateway";
import { deferredDesApi, deferredRsaApi } from "./deferredGateways";
import { useDesCipher } from "../features/des/hooks/useDesCipher";
import { useRsaCipher } from "../features/rsa/hooks/useRsaCipher";
import { createDesDemoGateway } from "../features/des/demo/createDesDemoGateway";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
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
import { CipherMark } from "../shared/components/CipherMark";
import { WorkbenchBackground } from "../shared/components/WorkbenchBackground";
import { getCipherAlgorithms } from "../shared/config/cipherAlgorithms";
import type { CipherAlgorithm } from "../shared/types/cipher";

const DiffieHellmanWorkspace = lazy(() =>
  import("../features/diffieHellman/components/DiffieHellmanWorkspace").then((module) => ({
    default: module.DiffieHellmanWorkspace,
  })),
);
const DesWorkspace = lazy(() =>
  import("../features/des/components/DesWorkspace").then((module) => ({
    default: module.DesWorkspace,
  })),
);
const AffineWorkspace = lazy(() =>
  import("../features/affine/components/AffineWorkspace").then((module) => ({
    default: module.AffineWorkspace,
  })),
);
const ColumnarWorkspace = lazy(() =>
  import("../features/columnar/components/ColumnarWorkspace").then((module) => ({
    default: module.ColumnarWorkspace,
  })),
);
const HillWorkspace = lazy(() =>
  import("../features/hill/components/HillWorkspace").then((module) => ({
    default: module.HillWorkspace,
  })),
);
const PlayfairWorkspace = lazy(() =>
  import("../features/playfair/components/PlayfairWorkspace").then((module) => ({
    default: module.PlayfairWorkspace,
  })),
);
const VigenereWorkspace = lazy(() =>
  import("../features/vigenere/components/VigenereWorkspace").then((module) => ({
    default: module.VigenereWorkspace,
  })),
);
const RsaWorkspace = lazy(() =>
  import("../features/rsa/components/RsaWorkspace").then((module) => ({
    default: module.RsaWorkspace,
  })),
);
const HistoryWorkspace = lazy(() =>
  import("../features/history/components/HistoryWorkspace").then((module) => ({
    default: module.HistoryWorkspace,
  })),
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
  const [storageWarning, setStorageWarning] = useState(getHistoryStorageWarning);
  useEffect(() => {
    const update = () => setStorageWarning(getHistoryStorageWarning());
    window.addEventListener("browser-history-change", update);
    return () => window.removeEventListener("browser-history-change", update);
  }, []);
  const cipher = useCaesarCipher();
  const vigenere = useVigenereCipher();
  const playfair = usePlayfairCipher();
  const affine = useAffineCipher(affineApi);
  const columnar = useColumnarCipher(columnarApi);
  const { algorithm, showHistory, rsaTab, invalidAlgorithm, navigate } = useWorkspaceNavigation();
  const [verification, setVerification] = useState<VerificationDraft | undefined>();
  const hill = useHillCipher(hillApi, algorithm === "hill" && !showHistory);
  const des = useDesCipher(desGateway, algorithm === "des" && !showHistory);
  const rsa = useRsaCipher(deferredRsaApi, algorithm === "rsa" && !showHistory);
  const diffieHellman = useDiffieHellman(
    import.meta.env.VITE_ENABLE_DIFFIE_HELLMAN === "true" ? diffieHellmanGateway : null,
    algorithm === "diffie-hellman" && !showHistory,
  );
  useBeforeUnload(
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
  const hillOpened = useRef(algorithm === "hill");
  const [opened, setOpened] = useState<CipherAlgorithm[]>(algorithm ? [algorithm] : []);
  // A shared URL can select a lazy panel after prerender hydration.
  // Remember that visit too, so later navigation keeps its in-memory draft.
  if (algorithm && !opened.includes(algorithm)) setOpened([...opened, algorithm]);
  const [resetVersion, setResetVersion] = useState(0);
  const [reuseVersion, setReuseVersion] = useState(0);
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
    navigate({ algorithm: null, showHistory: false, rsaTab: "encrypt" });
    cipher.resetAll();
    vigenere.resetAll();
    playfair.resetAll();
    affine.resetAll();
    columnar.resetAll();
    hill.resetAll();
    des.resetAll();
    rsa.resetAll();
    diffieHellman.resetAll();
    hillOpened.current = false;
  }

  function changeAlgorithm(nextAlgorithm: CipherAlgorithm) {
    if (isLoading || nextAlgorithm === algorithm) return;
    setVerification(undefined);
    setOpened((current) =>
      current.includes(nextAlgorithm) ? current : [...current, nextAlgorithm],
    );
    if (nextAlgorithm === "hill" && !hillOpened.current) {
      const drafts = { caesar: cipher, vigenere, playfair, affine, columnar, des };
      const current =
        !algorithm || algorithm === "hill" || algorithm === "rsa" || algorithm === "diffie-hellman"
          ? null
          : drafts[algorithm];
      hill.seedText(current?.inputType === "text" ? current.text : "");
      hillOpened.current = true;
    }
    navigate({ algorithm: nextAlgorithm });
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
        key={reuseVersion}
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
      <AppHeader
        disabled={isLoading}
        onReset={resetWorkspace}
        onHome={() => navigate({ algorithm: null, showHistory: false, rsaTab: "encrypt" })}
      />
      <main className="page">
        <header className="hero">
          <WorkbenchBackground variant="hex" />
          <div className="hero__title">
            <h1 className="brand-lockup">
              <CipherMark busy={isLoading || diffieHellman.isBusy} />
              <span>Mã hóa &amp; giải mã</span>
            </h1>
          </div>
          <p>
            {algorithm === "diffie-hellman"
              ? "Thử thiết lập bí mật chung giữa hai bên bằng Diffie–Hellman."
              : algorithm === "rsa"
                ? "Thử sinh khóa RSA và xem cách mã hóa từng khối số."
                : "Chọn thuật toán, nhập văn bản hoặc tải file để bắt đầu."}
          </p>
        </header>
        <div className="workspace">
          {storageWarning && (
            <p role="alert">{storageWarning} Hãy sao chép hoặc tải kết quả để giữ lại.</p>
          )}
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
          {showHistory && historyAvailable && (
            <WorkspaceErrorBoundary>
              <Suspense fallback={<p role="status">Đang tải lịch sử…</p>}>
                <HistoryWorkspace
                  onReuse={(draft) => {
                    rsa.setKeySource("manual");
                    rsa.setManualKey("n", draft.n);
                    rsa.setManualKey("e", draft.e);
                    rsa.setManualKey("d", "");
                    setVerification(draft);
                    setReuseVersion((n) => n + 1);
                    setOpened((current) =>
                      current.includes("rsa") ? current : [...current, "rsa"],
                    );
                    navigate({ algorithm: "rsa", showHistory: false, rsaTab: "signature" });
                  }}
                />
              </Suspense>
            </WorkspaceErrorBoundary>
          )}
          {!showHistory && !algorithm && (
            <section className="algorithm-home" aria-labelledby="choose-algorithm-title">
              <h2 id="choose-algorithm-title">Chọn thuật toán để bắt đầu</h2>
              <p>Tìm hiểu từng thuật toán bằng văn bản, file và khóa thử nghiệm.</p>
              {invalidAlgorithm && (
                <p role="status">
                  Thuật toán trong liên kết không khả dụng. Hãy chọn lại bên dưới.
                </p>
              )}
              <div className="algorithm-home__grid">
                {cipherAlgorithms.map((item) => (
                  <button
                    type="button"
                    className="algorithm-home__card"
                    key={item.value}
                    disabled={isLoading}
                    onClick={() => changeAlgorithm(item.value)}
                  >
                    <strong>{item.name}</strong>
                    <span>{item.description}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          <div hidden={showHistory || !algorithm}>
            <aside className="practice-notice" aria-label="Lưu ý trước khi nhập dữ liệu">
              <strong>Chỉ dùng dữ liệu và khóa thử nghiệm.</strong> Đây là công cụ học tập. Văn bản,
              nội dung file và khóa bạn dùng để thực hiện thao tác được gửi tới máy chủ.{" "}
              <a href="#chinh-sach-bao-mat" aria-haspopup="dialog">
                Đọc chính sách bảo mật
              </a>
              .
            </aside>
            {algorithm && (
              <CipherAlgorithmSelector
                value={algorithm}
                disabled={isLoading}
                onChange={changeAlgorithm}
              />
            )}
            {[...cipherAlgorithms]
              .sort((a, b) => Number(b.value === algorithm) - Number(a.value === algorithm))
              .map(({ value: panelAlgorithm }) => (
                <div
                  id={`algorithm-panel-${panelAlgorithm}`}
                  key={`${panelAlgorithm}-${resetVersion}`}
                  role="tabpanel"
                  aria-labelledby={`algorithm-tab-${panelAlgorithm}`}
                  hidden={algorithm !== panelAlgorithm}
                >
                  <WorkspaceErrorBoundary>
                    <Suspense fallback={<p role="status">Đang tải giao diện…</p>}>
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
