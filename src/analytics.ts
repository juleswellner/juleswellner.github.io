import { swipeStart } from './feed-swipe';
import { shareArrival } from './share-links';
import type PhotoSwipeLightbox from 'photoswipe/lightbox';
import { collectAnalytics, optedOut } from './analytics-preference';

const measurementId = 'G-7VWZR5Z902';
export const enabled = collectAnalytics;
type Fields = Record<string, string | number>;

declare global {
  interface Window {
    dataLayer?: IArguments[];
  }
}

// gtag expects the arguments object, including for events queued before download.
function gtag(..._args: unknown[]) {
  (window.dataLayer ??= []).push(arguments);
}

export function track(name: string, fields: Fields = {}) {
  if (enabled && !optedOut()) gtag('event', name, {
    orientation: matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape',
    ...fields,
  });
}

export function startAnalytics() {
  if (!enabled) return;
  gtag('js', new Date());
  const arrival = shareArrival(new URL(location.href));
  gtag('config', measurementId, arrival ? {
    campaign_source: arrival.method,
    campaign_medium: 'share',
    campaign_name: 'portfolio_share',
    campaign_content: arrival.share_id,
  } : {});
  if (arrival) track('share_landing', arrival);
  observePerformance();

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const name = event.target.closest<HTMLAnchorElement>('a[data-event]')?.dataset.event;
    if (!name) return;
    let last = '';
    if (name.startsWith('contact_')) {
      try {
        last = sessionStorage.getItem('lastArtwork') ?? '';
      } catch { /* Storage is optional in restricted browsers. */ }
    }
    track(name, last ? { last_artwork: last } : {});
  });

  const schedule = () => {
    const load = () => {
      if (optedOut()) return;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 2000 });
    else setTimeout(load, 0);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}

function artworkFields(element: HTMLElement) {
  const d = element.dataset;
  return {
    artwork_slug: d.artworkGallery ?? '',
    artwork_title: d.artworkTitle ?? '',
    artwork_year: d.artworkYear ?? '',
    artwork_category: d.category ?? '',
    feed_position: Number(d.position),
    view_count: Number(d.views),
  };
}

export function observeGallery(lightbox: PhotoSwipeLightbox) {
  if (!enabled) return;
  let clickedAt: number | undefined;
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('[data-artwork-gallery] a')) {
      clickedAt = performance.now();
    }
  }, true);
  let lastVisible: HTMLElement | undefined;
  let firstOpen = true;
  let nextDepth = 25;
  let pending = false;
  const measureDepth = () => {
    pending = false;
    if (document.hidden || lightbox.pswp) return;
    const depth = (scrollY + innerHeight + 1) / document.documentElement.scrollHeight;
    while (nextDepth <= 100 && depth >= nextDepth / 100) {
      track('feed_depth', { depth_percent: nextDepth });
      nextDepth += 25;
    }
  };
  function queueDepth() {
    if (pending || nextDepth > 100) return;
    pending = true;
    requestAnimationFrame(measureDepth);
  }
  window.addEventListener('scroll', queueDepth, { passive: true });
  window.addEventListener('resize', queueDepth);
  queueDepth();

  const seen = new Set<HTMLElement>();
  function impression(card: HTMLElement) {
    lastVisible = card;
    if (seen.has(card)) return;
    seen.add(card);
    track('artwork_impression', artworkFields(card));
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.5 || document.hidden || lightbox.pswp) continue;
        const card = entry.target.closest<HTMLElement>('[data-artwork-gallery]');
        if (card) impression(card);
      }
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-artwork-gallery] img').forEach(img => observer.observe(img));
  }

  let active: ReturnType<typeof artworkFields> | undefined;
  let index = 0;
  let visibleSince = 0;
  let elapsed = 0;
  const visited = new Set<number>();
  const zoomed = new Set<number>();
  const slideFields = () => ({ ...active, view_number: index + 1 });

  function reportReady() {
    const viewer = lightbox.pswp;
    const image = viewer?.currSlide?.content.element;
    if (!active || clickedAt === undefined || !viewer?.opener.isOpen ||
        !(image instanceof HTMLImageElement) || !image.complete || !image.naturalWidth) return;
    track('gallery_ready', { ...slideFields(), opening_ms: Math.round(performance.now() - clickedAt) });
    clickedAt = undefined;
  }
  lightbox.on('openingAnimationEnd', reportReady);
  lightbox.on('loadComplete', reportReady);
  lightbox.on('loadError', ({ content }) => {
    const card = content.data.element?.closest<HTMLElement>('[data-artwork-gallery]');
    track('image_error', {
      ...(card ? artworkFields(card) : {}), image_context: 'viewer', view_number: content.index + 1,
    });
  });

  lightbox.on('afterInit', () => {
    const viewer = lightbox.pswp;
    const card = viewer?.currSlide?.data.element?.closest<HTMLElement>('[data-artwork-gallery]');
    if (!viewer || !card) return;
    impression(card);
    active = artworkFields(card);
    index = viewer.currIndex;
    const swipe = swipeStart(viewer.options.dataSource);
    if (swipe !== undefined) clickedAt = swipe;
    visited.clear();
    visited.add(index);
    zoomed.clear();
    elapsed = 0;
    visibleSince = document.hidden ? 0 : performance.now();
    track('artwork_open', {
      ...(swipe !== undefined ? { open_method: 'swipe_left' } : {}),
      ...slideFields(),
      ...(firstOpen ? { first_open_ms: Math.round(performance.now()) } : {}),
    });
    firstOpen = false;
    reportReady();
    try {
      sessionStorage.setItem('lastArtwork', `${active.artwork_category}/${active.artwork_slug}`);
    } catch { /* Contact clicks still work without attribution. */ }
  });

  lightbox.on('change', () => {
    const next = lightbox.pswp?.currIndex;
    if (!active || next === undefined || index === next) return;
    clickedAt = undefined;
    index = next;
    track('artwork_swipe', slideFields());
    if (visited.has(index)) return;
    visited.add(index);
    if (visited.size === active.view_count) track('artwork_complete', slideFields());
  });

  lightbox.on('zoomPanUpdate', () => {
    if (!active || zoomed.has(index)) return;
    const slide = lightbox.pswp?.currSlide;
    if (slide && slide.index === index && slide.currZoomLevel > slide.zoomLevels.initial * 1.05) {
      zoomed.add(index);
      track('artwork_zoom', slideFields());
    }
  });

  function pause() {
    if (visibleSince) elapsed += performance.now() - visibleSince;
    visibleSince = 0;
  }
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    if (document.hidden) pause();
    else visibleSince = performance.now();
  });
  function finish() {
    if (!active) return;
    pause();
    track('artwork_close', {
      ...slideFields(), viewing_ms: Math.round(elapsed), views_seen: visited.size,
      explored: visited.size > 1 ? 'yes' : 'no',
    });
    active = undefined;
  }
  lightbox.on('close', finish);
  window.addEventListener('pagehide', event => {
    if (lastVisible) track('feed_exit', artworkFields(lastVisible));
    if (!event.persisted) finish();
  });
}

function observePerformance() {
  function imageFailed(image: HTMLImageElement) {
    const card = image.closest<HTMLElement>('[data-artwork-gallery]');
    if (!image.closest('main')) return;
    track('image_error', card
      ? { ...artworkFields(card), image_context: 'feed' }
      : { image_context: 'page' });
  }
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) imageFailed(event.target);
  }, true);
  // A hero may have finished loading before this module ran.
  document.querySelectorAll<HTMLImageElement>('main img').forEach(image => {
    if (image.complete && image.currentSrc && !image.naturalWidth) imageFailed(image);
  });

  void import('web-vitals').then(({ onCLS, onINP, onLCP }) => {
    function report(metric: { name: string; rating: string; value: number }) {
      track('web_vital', {
        vital_name: metric.name,
        vital_rating: metric.rating,
        vital_value: Number(metric.value.toFixed(4)),
      });
    }
    onCLS(report);
    onINP(report);
    onLCP(report);
  }).catch(() => { /* Optional telemetry must not interrupt the page. */ });
}
