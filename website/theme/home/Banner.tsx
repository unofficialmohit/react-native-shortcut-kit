import { useFrontmatter } from '@rspress/core/runtime';

import { Button } from '../Button';

type Text = { title: string; text: string; link: string; linkText: string };

/** One dark banner for the second most important way into the docs: `banner` in docs/index.md. */
export function Banner() {
  const banner = useFrontmatter().frontmatter.banner as Text | undefined;
  if (!banner) return null;
  return (
    <section className="dw-banner">
      <h2>{banner.title}</h2>
      <p>{banner.text}</p>
      <Button href={banner.link}>{banner.linkText}</Button>
    </section>
  );
}
