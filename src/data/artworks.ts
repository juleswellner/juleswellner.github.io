import { artworkManifest } from '../generated/artwork-manifest';
import type { ArtworkCategory, ArtworkPiece, ArtworkView } from './artwork-types';

export const artworks: ArtworkPiece[] = artworkManifest;

export function getArtworksByCategory(category: ArtworkCategory): ArtworkPiece[] {
  return artworks
    .filter((artwork) => artwork.category === category && artwork.views.length > 0)
    .sort((left, right) => {
      if (left.date !== undefined && right.date !== undefined) {
        const dateOrder = right.date.localeCompare(left.date);
        if (dateOrder !== 0) return dateOrder;
      } else if (left.date !== undefined) {
        return -1;
      } else if (right.date !== undefined) {
        return 1;
      }

      return left.slug.localeCompare(right.slug);
    })
}
