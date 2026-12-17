export type ArtworkCategory = 'sculpture' | 'pottery' | 'tile';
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
  category: ArtworkCategory;
  order: number;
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
  order: number;
  title?: string;
  description?: string;
  date?: string;
  medium?: string;
  dimensions?: ArtworkDimensions;
  primaryView: string;
  views: ArtworkView[];
}
