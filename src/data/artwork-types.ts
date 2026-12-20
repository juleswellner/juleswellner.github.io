export type ArtworkCategory = 'sculpture' | 'studies' | 'pottery' | 'tile';
export type ArtworkImageFormat = 'avif' | 'webp' | 'jpeg';

export interface ArtworkDimensions {
  width?: number;
  height?: number;
  depth?: number;
  unit?: string;
}

export interface ArtworkSourceView {
  id: string;
  source: string;
  alt: string;
}

export interface ArtworkSourceRecord {
  slug: string;
  title?: string;
  description?: string;
  date?: string;
  medium?: string;
  dimensions?: ArtworkDimensions;
  primaryView: string;
  published?: boolean;
  views: ArtworkSourceView[];
}

export interface ArtworkImageSource {
  src: string;
  width: number;
}

export type ArtworkResponsiveSources = Record<ArtworkImageFormat, ArtworkImageSource[]>;

export interface ArtworkView {
  id: string;
  alt: string;
  width: number;
  height: number;
  fallbackSrc: string;
  variants: ArtworkResponsiveSources;
}

export interface ArtworkPiece {
  slug: string;
  category: ArtworkCategory;
  title?: string;
  description?: string;
  date?: string;
  medium?: string;
  dimensions?: ArtworkDimensions;
  primaryView: string;
  views: ArtworkView[];
}

// Base the card URL on the fingerprinted photo so edits invalidate social caches.
export function socialImage(view: ArtworkView): string {
  const source = view.variants.jpeg.find(image => image.width >= 1200) ?? view.variants.jpeg.at(-1);
  if (!source) throw new Error(`Missing social image for ${view.id}`);
  return source.src.replace('/generated/artwork/', '/social/');
}
