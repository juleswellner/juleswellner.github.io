const measurementId = 'G-7VWZR5Z902';
export const enabled = ['juleswellner.com', 'www.juleswellner.com'].includes(location.hostname);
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
  if (enabled) gtag('event', name, {
    orientation: matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape',
    ...fields,
  });
}

export function startAnalytics() {
  if (!enabled) return;
  gtag('js', new Date());
  gtag('config', measurementId);

  const schedule = () => {
    const load = () => {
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
