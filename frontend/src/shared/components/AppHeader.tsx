import { InterfaceIcon } from "./InterfaceIcon";
import { useTheme } from "../hooks/useTheme";
import { ThemeToggle } from "./ThemeToggle";
import { CipherMark } from "./CipherMark";

interface AppHeaderProps {
  disabled: boolean;
  onReset: () => void;
  onHome?: () => void;
}

export function AppHeader({ disabled, onReset, onHome }: AppHeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="nav" aria-label="Điều hướng chính">
      <div className="nav__inner">
        <a
          className="logo brand-lockup"
          href="/"
          onClick={(event) => {
            event.preventDefault();
            if (disabled) return;
            onHome?.();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label="Cipher Workbench"
        >
          <CipherMark busy={disabled} />
          <span className="brand-name">
            <span className="brand-name__cipher">Cipher</span> <span>Workbench</span>
          </span>
        </a>
        <div className="nav__actions">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <button className="refresh-button" type="button" onClick={onReset} disabled={disabled}>
            <InterfaceIcon name="reset" size={16} />
            Đặt lại tất cả
          </button>
        </div>
      </div>
    </nav>
  );
}
