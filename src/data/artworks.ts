import { artworkManifest } from '../generated/artwork-manifest';
import type { ArtworkCategory, ArtworkPiece, ArtworkView } from './artwork-types';

export const artworks: ArtworkPiece[] = artworkManifest;

export function getArtworksByCategory(category: ArtworkCategory): ArtworkPiece[] {
  return artworks
    .filter((artwork) => artwork.category === category && artwork.views.length > 0)
    .sort((left, right) => left.order - right.order)
}
