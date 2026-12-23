import type PhotoSwipeLightbox from 'photoswipe/lightbox';
import type { DataSource } from 'photoswipe/lightbox';

export function swipeStart(source?: DataSource) {
  if (source && 'swipeStartedAt' in source && typeof source.swipeStartedAt === 'number') {
    return source.swipeStartedAt;
  }
}

export function enableFeedSwipe(lightbox: PhotoSwipeLightbox, cards: HTMLElement[], onEntered: () => void) {
  // Touch events stay targeted at the starting element even if pointer capture is lost.
  let gesture: { x: number; y: number; horizontal: boolean; time: number; ready: boolean } | undefined;
  document.addEventListener('touchstart', event => {
    if (event.touches.length > 1) gesture = undefined;
  }, { capture: true, passive: true });

  for (const card of cards) {
    const link = card.querySelector<HTMLAnchorElement>('a[data-view]');
    if (!link || Number(card.dataset.views) < 2) continue;
    link.style.touchAction = 'pan-y pinch-zoom';
    link.addEventListener('touchstart', event => {
      gesture = undefined;
      if (event.touches.length !== 1 || lightbox.shouldOpen) return;
      const { clientX: x, clientY: y } = event.touches[0];
      if (x > window.innerWidth - 12 || x < 12) return;
      gesture = { x, y, horizontal: false, time: event.timeStamp, ready: false };
    }, { passive: true });
    link.addEventListener('touchcancel', () => { gesture = undefined; });
    link.addEventListener('touchmove', event => {
      if (!gesture || event.touches.length !== 1) return;
      const dx = gesture.x - event.touches[0].clientX;
      const dy = Math.abs(gesture.y - event.touches[0].clientY);
      // Claim deliberate leftward movement before native panning takes over.
      // Never use page scroll drift (e.g. inertia from a prior flick) as a veto.
      if (!gesture.horizontal) {
        if (dy > 16 && dy > Math.abs(dx)) {
          gesture = undefined;
          return;
        }
        if (dx < 10 || dx < 1.3 * dy) return;
        gesture.horizontal = true;
      }
      if (event.cancelable) event.preventDefault();
      if (!gesture.ready && dx >= 24) {
        gesture.ready = true;
        lightbox.preload(1, { gallery: card });
      }
    }, { passive: false });
    link.addEventListener('touchend', event => {
      const start = gesture;
      gesture = undefined;
      if (!start || event.touches.length) return;
      const dx = start.x - event.changedTouches[0].clientX;
      const dy = Math.abs(start.y - event.changedTouches[0].clientY);
      const elapsed = event.timeStamp - start.time;
      // A quick flick needs less travel than a deliberate drag.
      const minDistance = elapsed <= 250 ? 32 : 44;
      if (dx < minDistance || dx < 1.3 * dy || lightbox.shouldOpen) return;
      // Suppress the compatibility click only for a completed swipe.
      if (event.cancelable) event.preventDefault();
      const source = { gallery: card, swipeStartedAt: performance.now() };
      // Reuse the responsive slide that preload() already prepared for this gesture.
      const previous = lightbox.options.preloadFirstSlide;
      if (start.ready) lightbox.options.preloadFirstSlide = false;
      lightbox.loadAndOpen(1, source);
      lightbox.options.preloadFirstSlide = previous;
    });
  }

  lightbox.on('beforeOpen', () => {
    const viewer = lightbox.pswp;
    if (!viewer) return;
    const swipe = swipeStart(viewer.options.dataSource) !== undefined;
    if (!swipe && !navigator.maxTouchPoints) return;

    // PhotoSwipe only binds input after its built-in opening animation ends.
    // Open synchronously and run an interruptible visual transition instead.
    viewer.options.showAnimationDuration = 0;
    if (swipe) viewer.options.preloaderDelay = 300;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    viewer.on('afterInit', () => {
      const slide = viewer.currSlide;
      const thumb = slide?.data.element?.closest('[data-artwork-gallery]')?.querySelector('img');
      if (!slide || !thumb) return;
      const timing = { duration: 240, easing: 'ease-out' };
      const animations: Animation[] = [];
      const layer = slide.container;
      if (swipe) {
        animations.push(layer.animate([{ translate: '100vw 0' }, { translate: '0 0' }], timing));
        animations.push(thumb.animate([{ transform: 'none' }, { transform: 'translateX(-25%)' }], timing));
      } else if (slide.index === 0) {
        const bounds = thumb.getBoundingClientRect();
        const scale = Math.min(bounds.width / slide.width, bounds.height / slide.height);
        const x = bounds.left + (bounds.width - slide.width * scale) / 2;
        const y = bounds.top + (bounds.height - slide.height * scale) / 2;
        const from = `translate3d(${x}px, ${y}px, 0) scale(${scale / (slide.currentResolution || slide.zoomLevels.initial)})`;
        animations.push(layer.animate([{ transform: from }, { transform: layer.style.transform }], timing));
      } else {
        return;
      }
      for (const overlay of viewer.element?.querySelectorAll('.pswp__view-dots-indicator, .pswp__artwork-meta') ?? []) {
        animations.push(overlay.animate([{ opacity: 0 }, { opacity: 0 }], timing));
      }
      if (viewer.bg) animations.push(viewer.bg.animate([{ opacity: 0 }, { opacity: viewer.options.bgOpacity }], timing));
      // Give a slow second image a short head start without blocking viewer input.
      const image = slide.content.element;
      let delay: number | undefined;
      if (swipe && image instanceof HTMLImageElement && !image.complete) {
        for (const animation of animations) animation.pause();
        const resume = () => {
          if (delay === undefined) return;
          clearTimeout(delay);
          delay = undefined;
          for (const animation of animations) animation.play();
        };
        delay = window.setTimeout(resume, 200);
        image.decode().then(resume, resume);
      }
      const finish = () => {
        clearTimeout(delay);
        delay = undefined;
        for (const animation of animations) animation.cancel();
        viewer.off('pointerDown', finish);
        viewer.off('close', finish);
        onEntered();
      };
      animations[0].onfinish = finish;
      viewer.on('pointerDown', finish);
      viewer.on('close', finish);
    });
  });
}
