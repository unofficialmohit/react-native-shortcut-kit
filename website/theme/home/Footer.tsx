import { normalizeImagePath, useSite } from '@rspress/core/runtime';
import { SocialLinks } from '@rspress/core/theme-original';
import type { CSSProperties } from 'react';

export function HomeFooter() {
  const { title, themeConfig } = useSite().site;
  return (
    <footer className="dw-footer">
      <p className="dw-footer__brand">
        <img src={normalizeImagePath('/logo.svg')} alt="" width="20" height="20" />
        {title}
      </p>
      <p className="dw-footer__note">{themeConfig.footer?.message}</p>
      <SocialLinks socialLinks={themeConfig.socialLinks ?? []} />
      <p className="dw-footer__word" style={{ '--dw-letters': title.length } as CSSProperties} aria-hidden="true">
        {title}
      </p>
    </footer>
  );
}
