import { useFrontmatter } from '@rspress/core/runtime';
import { getCustomMDXComponent, Link } from '@rspress/core/theme-original';

import Samples from '../../fragments/samples.mdx';

type Text = { title: string; text: string; link: string; linkText: string };

/** What the project looks like in code: text from `showcase` in docs/index.md, code from fragments/samples.mdx. */
export function Showcase() {
  const showcase = useFrontmatter().frontmatter.showcase as Text | undefined;
  if (!showcase) return null;
  return (
    <section className="dw-showcase">
      <div className="dw-showcase__text">
        <h2>{showcase.title}</h2>
        <p>{showcase.text}</p>
        <Link href={showcase.link}>{showcase.linkText}</Link>
      </div>
      <div className="dw-showcase__code rp-doc">
        <Samples components={getCustomMDXComponent()} />
      </div>
    </section>
  );
}
