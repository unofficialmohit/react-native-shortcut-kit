import { Link } from '@rspress/core/theme-original';
import type { ReactNode } from 'react';

import './styles/button.css';

const ICONS = {
  // corner-down-right and arrow-bar-right from Pixelarticons
  brand: 'M6 16h14v-2H6zm-2-2h2V4H4zM16 10h-2v8h2zm2 2h-2v2h2zm0 4h-2v2h2zm-2 2h-2v2h2z',
  alt: 'M20 4v16h2V4zM2 11v2h16v-2zm12 2v2h2v-2zm-2 2v2h2v-2zm-2 2v2h2v-2zm4-8v2h2V9zm-2-2v2h2V7zm-2-2v2h2V5z',
};

type Props = {
  children?: ReactNode;
  href?: string;
  theme?: keyof typeof ICONS;
  className?: string;
};

/** A link with a label and a square icon, filled with the accent from the left on hover. */
export function Button({ children, href, theme = 'brand', className = '' }: Props) {
  return (
    <Link href={href} className={`dw-button dw-button--${theme} ${className}`}>
      <span>{children}</span>
      <span className="dw-button__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d={ICONS[theme]} />
        </svg>
      </span>
    </Link>
  );
}
