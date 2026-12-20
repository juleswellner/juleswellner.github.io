import { track } from './analytics';

interface ShareTarget {
  type: 'website' | 'event' | 'artwork' | 'perspective';
  title: string;
  path: string;
  image: string;
  viewer?: HTMLElement;
  fields?: Record<string, string>;
}

export function shareArtwork(card: HTMLElement, viewer?: HTMLElement, slide?: HTMLElement) {
  const photo = slide ?? card.querySelector('a[data-view]');
  if (!(photo instanceof HTMLAnchorElement) || !card.dataset.permalink) return;
  openShare({
    type: slide ? 'perspective' : 'artwork',
    title: card.dataset.artworkTitle ?? 'Artwork',
    path: card.dataset.permalink + (slide ? `${photo.dataset.view}/` : ''),
    image: photo.href,
    viewer,
    fields: {
      artwork_slug: card.dataset.artworkGallery ?? '',
      artwork_category: card.dataset.category ?? '',
      artwork_title: card.dataset.artworkTitle ?? '',
      view_id: photo.dataset.view ?? '',
    },
  });
}

export function openShare({ title, path, image, type, viewer, fields }: ShareTarget) {
  const dialog = document.querySelector<HTMLDialogElement>('#share-dialog')!;
  const url = new URL(path, location.origin).href;
  const params = { content_type: type, item_id: path, ...fields };
  track('share_menu_open', params);
  const record = (method: string, event = 'share') => {
    track(event, { ...params, method });
    if (type === 'website') track('share_website', { method });
  };
  const description = type === 'website' ? title : `${title} — Jules Wellner`;
  const link = (id: string) => dialog.querySelector<HTMLAnchorElement>(`#share-${id}`)!;
  const facebook = new URL('https://www.facebook.com/sharer/sharer.php');
  facebook.searchParams.set('u', url);
  link('facebook').href = facebook.href;
  const pinterest = new URL('https://www.pinterest.com/pin/create/button/');
  pinterest.search = new URLSearchParams({ url, media: new URL(image, location.origin).href, description }).toString();
  link('pinterest').href = pinterest.href;
  link('email').href = `mailto:?subject=${encodeURIComponent(description)}&body=${encodeURIComponent(url)}`;
  link('image').href = image;
  link('image').download = `${fields?.artwork_slug ?? 'jules-wellner'}-${fields?.view_id ?? type}.jpg`;
  link('facebook').onclick = () => record('facebook', 'share_intent');
  link('pinterest').onclick = () => record('pinterest', 'pinterest_save_click');
  link('email').onclick = () => record('email', 'share_intent');
  link('image').onclick = () => record('download', 'photo_download_click');

  const native = dialog.querySelector<HTMLButtonElement>('#share-native')!;
  const copy = dialog.querySelector<HTMLButtonElement>('#share-copy')!;
  const input = dialog.querySelector<HTMLInputElement>('#share-url')!;
  const status = dialog.querySelector<HTMLElement>('#share-status')!;
  dialog.querySelector<HTMLElement>('#share-title')!.textContent = `Share ${title}`;
  input.value = url;
  status.textContent = '';
  input.onclick = () => input.select();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      record('clipboard', 'copy_link');
      status.textContent = 'Link copied.';
    } catch {
      input.focus();
      input.select();
      status.textContent = 'Copy the selected link using your device’s copy command.';
    }
  };
  native.hidden = typeof navigator.share !== 'function';
  native.onclick = async () => {
    try {
      await navigator.share({ title: description, url });
      record('native');
      dialog.close();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      status.textContent = 'Device sharing is unavailable. Copy the link instead.';
    }
  };

  // File sharing lets image-only apps receive the photograph. Wait for a
  // deliberate request before downloading a larger image on mobile.
  const sendPhoto = dialog.querySelector<HTMLButtonElement>('#share-photo')!;
  const fileName = link('image').download;
  const sample = new File([''], fileName, { type: 'image/jpeg' });
  sendPhoto.hidden = native.hidden || !navigator.canShare?.({ files: [sample] });
  const controller = new AbortController();
  sendPhoto.disabled = false;
  sendPhoto.onclick = async () => {
    sendPhoto.disabled = true;
    status.textContent = 'Preparing photo…';
    try {
      const response = await fetch(image, { signal: controller.signal });
      if (!response.ok) throw new Error('Image unavailable');
      const file = new File([await response.blob()], fileName, { type: 'image/jpeg' });
      if (controller.signal.aborted) return;
      await navigator.share({ files: [file] });
      record('native_photo');
      dialog.close();
    } catch (error) {
      if (controller.signal.aborted) return;
      status.textContent = error instanceof DOMException && error.name === 'AbortError'
        ? '' : 'Photo sharing is unavailable. Download the photo instead.';
    } finally {
      sendPhoto.disabled = false;
    }
  };

  // Keep the dialog inside PhotoSwipe's focus boundary while the viewer is open.
  if (viewer) viewer.append(dialog);
  dialog.onkeydown = event => event.stopPropagation();
  dialog.onclose = () => {
    controller.abort();
    document.body.append(dialog);
  };
  dialog.showModal();
}

export function closeShare() {
  const dialog = document.querySelector<HTMLDialogElement>('#share-dialog');
  if (dialog?.open) {
    dialog.close();
    document.body.append(dialog);
  }
}
