---
name: migrate-legacy-portfolio
description: Audit existing repository files, artwork galleries, image assets, and routes from juleswellner.github.io, and plan a safe migration to the new Astro + TypeScript + Tailwind portfolio on Cloudflare without breaking existing links or losing assets. Use when inventorying the existing repo, mapping categories (Sculpture, Pottery, Tile, About), defining artwork data schemas, or planning redirects.
---

# Migrate Legacy Portfolio

## Workflow
1. **Audit Before Mutating:**
   - Catalog existing HTML/Markdown/template files, image folders, file sizes, and aspect ratios in the repository before deleting or moving anything.
   - Flag oversized master photos, duplicate thumbnails, and broken or unused assets.
2. **Group Multi-Perspective Views:**
   - Group multiple photos of the same sculpture, vessel, or tile work under one artwork record with a single `primaryView` for the mobile feed and an ordered `perspectives` list for additional angles and detail shots.
3. **Define Typed Content Models:**
   - Model `ArtworkPiece` and `ArtworkView` in TypeScript (`slug`, `title`, `category`, `year`, `medium`, `dimensions`, `description`, `primaryView`, `perspectives`).
4. **Preserve URLs & Redirects:**
   - Map legacy page paths to new routes and plan `301` redirects so existing bookmarks and links continue to resolve.
