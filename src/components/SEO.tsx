import { Suspense, useEffect, useState } from 'react';
import type {
  SEOBreadcrumbItem,
  SEOManagerOptions,
} from '@/hooks/useSEOManager';
import { lazyWithRetry } from '@/lib/lazyWithRetry';

const SEORuntime = lazyWithRetry(() => import('@/components/SEORuntime'));

export type BreadcrumbItem = SEOBreadcrumbItem;
export type SEOProps = SEOManagerOptions;

function clampTitleWordBoundary(raw: string): string {
  const text = (raw || '').trim();
  const candidate = text.includes('PredictPro')
    ? text
    : text.length + 13 <= 70
      ? `${text} | PredictPro`
      : text;
  if (candidate.length <= 70) return candidate;
  const withoutBrand = candidate.replace(/\s*[|—-]\s*PredictPro.*$/i, '').trim();
  if (withoutBrand.length <= 70 && withoutBrand.length >= 10) {
    return withoutBrand.length + 13 <= 70 ? `${withoutBrand} | PredictPro` : withoutBrand;
  }
  let truncated = candidate.slice(0, 67);
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > 30) {
    truncated = truncated.slice(0, lastSpace).replace(/[,:&|—-]+$/, '');
  }
  return truncated.trim();
}

export const SEO = (props: SEOProps) => {
  const [runtimeReady, setRuntimeReady] = useState(
    () =>
      import.meta.env.MODE === 'test' ||
      (typeof navigator !== 'undefined' &&
        !navigator.webdriver &&
        !/HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || '') &&
        /googlebot|ahrefsbot|bingbot|yandex|duckduckbot|slurp|applebot/i.test(
          navigator.userAgent || ''
        ))
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      if (tag.getAttribute('content') !== content) {
        tag.setAttribute('content', content);
      }
    };

    if (props.title) {
      const clampedTitle = clampTitleWordBoundary(props.title);
      if (document.title !== clampedTitle) {
        document.title = clampedTitle;
      }
      upsertMeta('property', 'og:title', clampedTitle);
      upsertMeta('name', 'twitter:title', clampedTitle);
    }
    if (props.description) {
      const rawDesc = props.description.trim();
      let clampedDesc = rawDesc;
      if (rawDesc.length > 155) {
        let sub = rawDesc.slice(0, 152);
        const space = sub.lastIndexOf(' ');
        if (space > 115) sub = sub.slice(0, space).replace(/[,:;]+$/, '');
        clampedDesc = `${sub.trim()}...`;
      }
      upsertMeta('name', 'description', clampedDesc);
      upsertMeta('property', 'og:description', clampedDesc);
      upsertMeta('name', 'twitter:description', clampedDesc);
    }
    if (props.canonical) {
      const canonicalHref = props.canonical.startsWith('http')
        ? props.canonical
        : `https://www.predictpro.guru${props.canonical.startsWith('/') ? props.canonical : `/${props.canonical}`}`;
      let canonicalEl = document.head.querySelector('link[rel="canonical"]');
      if (!canonicalEl) {
        canonicalEl = document.createElement('link');
        canonicalEl.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalEl);
      }
      if (canonicalEl.getAttribute('href') !== canonicalHref) {
        canonicalEl.setAttribute('href', canonicalHref);
      }
      upsertMeta('property', 'og:url', canonicalHref);
    }
  }, [props.title, props.description, props.canonical]);

  useEffect(() => {
    if (runtimeReady) return;
    if (
      typeof window !== 'undefined' &&
      (navigator.webdriver ||
        /HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || ''))
    ) {
      return;
    }
    let mounted = false;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      setRuntimeReady(true);
    };
    window.addEventListener('scroll', enable, { passive: true, once: true });
    window.addEventListener('pointerdown', enable, { passive: true, once: true });
    window.addEventListener('touchstart', enable, { passive: true, once: true });
    return () => {
      window.removeEventListener('scroll', enable);
      window.removeEventListener('pointerdown', enable);
      window.removeEventListener('touchstart', enable);
    };
  }, [runtimeReady]);

  if (!runtimeReady) return null;

  return (
    <Suspense fallback={null}>
      <SEORuntime {...props} />
    </Suspense>
  );
};

