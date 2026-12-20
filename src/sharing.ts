export function openShare(card: HTMLElement, viewer?: HTMLElement, slide?: HTMLElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#share-dialog')!;
  const title = card.dataset.artworkTitle ?? 'Jules Wellner';
  const linkPath = card.dataset.permalink! + (slide ? `${slide.dataset.view}/` : '');
  const url = new URL(linkPath, location.origin).href;
  const photo = (slide ?? card.querySelector('a[data-view]')!) as HTMLAnchorElement;
  const description = `${title} — Jules Wellner`;
  const link = (id: string) => dialog.querySelector<HTMLAnchorElement>(`#share-${id}`)!;
  const facebook = new URL('https://www.facebook.com/sharer/sharer.php');
  facebook.searchParams.set('u', url);
  link('facebook').href = facebook.href;
  const pinterest = new URL('https://www.pinterest.com/pin/create/button/');
  pinterest.search = new URLSearchParams({ url, media: photo.href, description }).toString();
  link('pinterest').href = pinterest.href;
  link('email').href = `mailto:?subject=${encodeURIComponent(description)}&body=${encodeURIComponent(url)}`;
  link('image').href = photo.href;
  link('image').download = `${card.dataset.artworkGallery}-${photo.dataset.view}.jpg`;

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
      await navigator.share({ title, url });
      dialog.close();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      status.textContent = 'Device sharing is unavailable. Copy the link instead.';
    }
  };

  // Keep the dialog inside PhotoSwipe's focus boundary while the viewer is open.
  if (viewer) viewer.append(dialog);
  dialog.onkeydown = event => event.stopPropagation();
  dialog.onclose = () => document.body.append(dialog);
  dialog.showModal();
}

export function closeShare() {
  const dialog = document.querySelector<HTMLDialogElement>('#share-dialog');
  if (dialog?.open) {
    dialog.close();
    document.body.append(dialog);
  }
}
