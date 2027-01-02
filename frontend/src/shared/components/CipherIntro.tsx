import type { ReactNode } from "react";

interface CipherIntroProps {
  title: string;
  description: string;
  mobileDescription?: string;
  children?: ReactNode;
}

export function CipherIntro({ title, description, mobileDescription, children }: CipherIntroProps) {
  return (
    <header className="cipher-intro">
      <div>
        <h2>{title}</h2>
        {mobileDescription ? (
          <p>
            <span className="wide-copy">{description}</span>
            <span className="compact-copy">{mobileDescription}</span>
          </p>
        ) : (
          <p>{description}</p>
        )}
      </div>
      {children}
    </header>
  );
}
