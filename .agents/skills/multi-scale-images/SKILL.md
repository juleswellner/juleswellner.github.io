---
name: multi-scale-images
description: Design and implement multi-scale responsive images, srcset and sizes attributes, modern formats (AVIF/WebP), layout-shift prevention, and mobile bandwidth budgets for an image-heavy sculpture portfolio. Use when creating image pipelines, responsive image components, or optimizing cellular load times.
---

# Multi-Scale Images

## Target Scales
Support distinct image scales matched to viewing context and cellular bandwidth:
- `400w`: Lightweight mobile feed / low-bandwidth cellular
- `800w`: High-DPR mobile feed card (`2x`/`3x` screens) and tablet grid
- `1400w`: Desktop gallery views and full-screen mobile perspective slides
- `2400w`: Deep zoom / detail inspection of surface texture, clay, glaze, and stone

## Implementation Rules
1. **Zero Layout Shift:** Set explicit `width`, `height`, and `aspect-ratio` on every image container so layout never jumps as images load.
2. **Format & Size Selection:** Serve modern compressed formats (`AVIF` / `WebP` with standard fallback) and accurate `sizes` descriptors so mobile devices do not download desktop-sized files.
3. **Above-the-Fold vs. Lazy:** Mark the first visible feed image(s) with `loading="eager"` and `fetchpriority="high"`, and lazy-load offscreen images while preloading adjacent perspective angles once a viewer opens.
4. **Cellular Budget:** Keep feed thumbnails and cards tightly compressed so scrolling through multiple works on mobile stays fast and data-conscious.
