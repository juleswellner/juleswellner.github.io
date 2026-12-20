const codes = { facebook: 'f', pinterest: 'p', email: 'e', clipboard: 'c', native: 'n' } as const;
type Method = keyof typeof codes;
const methods = Object.keys(codes) as Method[];

export function createShareLink(path: string, method: Method) {
  const url = new URL(path, location.origin);
  // Twelve bytes encode to 16 base64url characters without padding.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
  url.searchParams.set('s', codes[method] + id);
  return { url: url.href, id };
}

export function shareArrival(url: URL) {
  const query = url.searchParams;
  const token = query.get('s');
  if (token && /^[a-z][A-Za-z0-9_-]{16}$/.test(token)) {
    const method = methods.find(value => codes[value] === token[0]);
    if (method) return { method, share_id: token.slice(1), item_id: url.pathname };
  }

  // Accept previously issued UTM links.
  const method = methods.find(value => value === query.get('utm_source'));
  const id = query.get('utm_content');
  if (method && id && /^[0-9a-f]{24}$/.test(id) &&
      query.get('utm_medium') === 'share' && query.get('utm_campaign') === 'portfolio_share') {
    return { method, share_id: id, item_id: url.pathname };
  }
}
