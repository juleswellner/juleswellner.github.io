import path from 'node:path';

export function viewIdFromSource(source: string): string {
  return path.basename(source)
    .toLowerCase()
    .replace(/\./g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
