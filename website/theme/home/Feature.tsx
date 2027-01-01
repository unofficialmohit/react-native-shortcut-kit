import { useFrontmatter } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import Code from 'pixelarticons/svg/code.svg';
import Image from 'pixelarticons/svg/image.svg';
import Inbox from 'pixelarticons/svg/inbox.svg';
import Label from 'pixelarticons/svg/label.svg';
import Reload from 'pixelarticons/svg/reload.svg';
import Smartphone from 'pixelarticons/svg/smartphone.svg';

/** The names that `icon` can have in docs/index.md. All icons: https://pixelarticons.com */
const ICONS: Record<string, string> = {
  code: Code,
  image: Image,
  inbox: Inbox,
  label: Label,
  reload: Reload,
  smartphone: Smartphone,
};

export function HomeFeature() {
  const { features } = useFrontmatter().frontmatter;
  return (
    <section className="dw-features">
      {features?.map(({ icon, title, details, link }) => (
        <Link key={title} href={link} className="dw-card">
          <span
            className="dw-card__icon"
            style={{ maskImage: `url("${ICONS[icon]}")` }}
            aria-hidden="true"
          />
          <h2>{title}</h2>
          <p>{details}</p>
        </Link>
      ))}
    </section>
  );
}
