import { InterfaceIcon } from "./InterfaceIcon";
import { useRef, type KeyboardEvent } from "react";
import { getCipherAlgorithms } from "../config/cipherAlgorithms";
import type { CipherAlgorithm } from "../types/cipher";

interface CipherAlgorithmSelectorProps {
  value: CipherAlgorithm | null;
  disabled: boolean;
  invalid?: boolean;
  onChange: (algorithm: CipherAlgorithm) => void;
}

export function CipherAlgorithmSelector({
  value,
  disabled,
  invalid,
  onChange,
}: CipherAlgorithmSelectorProps) {
  const section = useRef<HTMLElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cipherAlgorithms = getCipherAlgorithms();

  function choose(algorithm: CipherAlgorithm) {
    onChange(algorithm);
    // Arrow-key exploration stays in the tab list. Only a committed choice reveals the tool.
    requestAnimationFrame(() => {
      const panel = document.getElementById(`algorithm-panel-${algorithm}`);
      if (!panel || panel.hidden || !panel.getClientRects().length) return;
      const top = panel.getBoundingClientRect().top;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth";
      if (section.current && window.matchMedia("(max-width: 520px)").matches) {
        section.current.scrollIntoView({ block: "start", behavior });
      } else if (top > window.innerHeight - 300) {
        window.scrollBy({ top: top - Math.min(120, window.innerHeight * 0.2), behavior });
      }
    });
  }

  function selectWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % cipherAlgorithms.length;
    if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + cipherAlgorithms.length) % cipherAlgorithms.length;
    }
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = cipherAlgorithms.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    onChange(cipherAlgorithms[nextIndex].value);
    buttonRefs.current[nextIndex]?.focus();
  }

  return (
    <section ref={section} className="algorithm-section" aria-labelledby="algorithm-title">
      <div className="algorithm-heading">
        <h2 id="algorithm-title" aria-label={value ? undefined : "Chọn thuật toán để bắt đầu"}>
          Chọn thuật toán
        </h2>
        <span>
          <InterfaceIcon name="check" size={16} /> {cipherAlgorithms.length} thuật toán
        </span>
      </div>
      <select
        className="algorithm-select-mobile"
        aria-label="Chọn thuật toán"
        value={value ?? ""}
        disabled={disabled}
        onChange={(event) => choose(event.target.value as CipherAlgorithm)}
      >
        <option value="" disabled>
          Chọn thuật toán…
        </option>
        {cipherAlgorithms.map((algorithm) => (
          <option key={algorithm.value} value={algorithm.value}>
            {algorithm.available ? algorithm.name : `${algorithm.name} (${algorithm.status})`}
          </option>
        ))}
      </select>
      {!value && !invalid && (
        <p className="algorithm-hint">
          Nếu mới bắt đầu, hãy thử Caesar để xem từng chữ cái dịch chuyển như thế nào.
        </p>
      )}
      <div className="algorithm-selector" role="tablist" aria-label="Thuật toán mật mã">
        {cipherAlgorithms.map((algorithm, index) => (
          <button
            ref={(button) => {
              buttonRefs.current[index] = button;
            }}
            className={
              value === algorithm.value
                ? "algorithm-button algorithm-button--active"
                : "algorithm-button"
            }
            id={`algorithm-tab-${algorithm.value}`}
            key={algorithm.value}
            type="button"
            role="tab"
            aria-controls={`algorithm-panel-${algorithm.value}`}
            aria-selected={value === algorithm.value}
            tabIndex={value === algorithm.value || (value === null && index === 0) ? 0 : -1}
            disabled={disabled}
            onClick={() => choose(algorithm.value)}
            onKeyDown={(event) => selectWithKeyboard(event, index)}
          >
            <span className="algorithm-button__name">{algorithm.name}</span>
            <span className="algorithm-button__description">{algorithm.description}</span>
            <span className={algorithm.available ? "visually-hidden" : "algorithm-button__status"}>
              {algorithm.status}
            </span>
            <InterfaceIcon name={value === algorithm.value ? "check" : "next"} size={20} />
          </button>
        ))}
      </div>
    </section>
  );
}
