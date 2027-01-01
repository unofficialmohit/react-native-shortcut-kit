import { EditLink as DefaultEditLink, HomeLayout as DefaultHomeLayout } from '@rspress/core/theme-original';
import { usePage } from '@rspress/core/runtime';

import { Banner } from './home/Banner';
import { Showcase } from './home/Showcase';

export * from '@rspress/core/theme-original';
export { Button } from './Button';
export { HomeFeature } from './home/Feature';
export { HomeFooter } from './home/Footer';
export { HomeHero } from './home/Hero';

/** A changelog from plugins/changelog.ts is no file of the website, so its link would lead nowhere. */
export function EditLink(props: { isOutline?: boolean }) {
  return usePage().page.routePath === '/changelog' ? null : <DefaultEditLink {...props} />;
}

export function HomeLayout() {
  return (
    <DefaultHomeLayout
      afterFeatures={
        <>
          <Showcase />
          <Banner />
        </>
      }
    />
  );
}
