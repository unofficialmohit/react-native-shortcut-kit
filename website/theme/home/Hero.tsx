import { normalizeImagePath, useFrontmatter, useSite } from '@rspress/core/runtime';

import { Button } from '../Button';

/** The title on the left, and lower on the right what it means and where to go. */
export function HomeHero() {
  const { hero } = useFrontmatter().frontmatter;
  const { title } = useSite().site;
  if (!hero) return null;
  return (
    <header className="dw-hero">
      <div className="dw-hero__title">
        <p className="dw-hero__brand">
          <img src={normalizeImagePath('/logo.svg')} alt="" width="28" height="28" />
          {title}
        </p>
        <h1>{hero.name}</h1>
      </div>
      <div className="dw-hero__text">
        <p>{hero.tagline}</p>
        <div className="dw-hero__actions">
          {hero.actions?.map(({ text, link, theme }) => (
            <Button key={link} href={link} theme={theme}>
              {text}
            </Button>
          ))}
        </div>
      </div>
    </header>
  );
}
